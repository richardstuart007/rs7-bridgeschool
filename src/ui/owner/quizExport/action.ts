'use server'

//==============================================================================================
//  1) DESCRIPTION
//    Quiz Export server actions — read the fixed QUIZ_EXPORT_SUBJECTS list and build quiz.json
//    (format version 2) for the bridgequiz-native app. Nothing is uploaded; the file is
//    written to QUIZ_EXPORT_FOLDER in this project and the owner copies it to R2
//    (Quiz/quiz.json) by hand.
//
//    Exports:
//      fetch_QuizExportSubjects — the listed subjects found in tsb_subject, plus any not found
//      build_QuizExport         — writes quiz.json; returns path, DB name, counts, size,
//                                 exported_at, or an error
//
//  2) NOTES
//    The JSON format is fixed by the app: exactly 5 subject columns, 3 reference columns and
//    12 question columns, values exactly as stored (null stays null, qq_ans never reordered —
//    qq_ans[0] is the correct answer). The app runs one quiz per reference (video), so every
//    exported question's qq_rfid must appear in references — otherwise the export fails and no
//    file is written. All reads pass skipCache so the export always sees live data.
//    Writing to disk only works where the server has a writable project folder — /owner is
//    dev-only, so that is always the local machine.
//==============================================================================================

import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { table_fetch } from 'rs7-shared/table_fetch'
import { write_logging } from 'rs7-shared/write_logging'
import {
  Default_owner,
  QUIZ_EXPORT_FILENAME,
  QUIZ_EXPORT_FOLDER,
  QUIZ_EXPORT_PATH,
  QUIZ_EXPORT_SUBJECTS
} from '@/src/root/constants/constants_other'

export type QuizExport_Subject = {
  sb_sbid: number
  sb_owner: string
  sb_subject: string
  sb_title: string
  sb_level: string
  sb_cntquestions: number
}

export type QuizExport_SubjectsResult = {
  ok: boolean
  subjects: QuizExport_Subject[]
  missingSubjects: string[]
  error?: string
}

export type QuizExport_Result = {
  ok: boolean
  filePath: string
  db_name: string
  subjectCount: number
  referenceCount: number
  questionCount: number
  bytes: number
  exported_at: string
  missingSubjects: string[]
  error?: string
}

type QuizExport_Reference = {
  rf_rfid: number
  rf_sbid: number
  rf_desc: string
}

type QuizExport_Question = {
  qq_qqid: number
  qq_sbid: number
  qq_rfid: number
  qq_seq: number
  qq_detail: string
  qq_ans: string[]
  qq_rounds: string[][] | null
  qq_north: string[] | null
  qq_east: string[] | null
  qq_south: string[] | null
  qq_west: string[] | null
  qq_help: string | null
}

const SUBJECT_COLUMNS = ['sb_sbid', 'sb_owner', 'sb_subject', 'sb_title', 'sb_level', 'sb_cntquestions']
const REFERENCE_COLUMNS = ['rf_rfid', 'rf_sbid', 'rf_desc']
const QUESTION_COLUMNS = [
  'qq_qqid',
  'qq_sbid',
  'qq_rfid',
  'qq_seq',
  'qq_detail',
  'qq_ans',
  'qq_rounds',
  'qq_north',
  'qq_east',
  'qq_south',
  'qq_west',
  'qq_help'
]

//----------------------------------------------------------------------------------
//  fetch_QuizExportSubjects — reads the QUIZ_EXPORT_SUBJECTS rows for Default_owner
//  Params:  caller — logging caller identity
//  Returns: { ok, subjects (ordered sb_level, sb_title), missingSubjects, error? }
//----------------------------------------------------------------------------------
export async function fetch_QuizExportSubjects(
  caller: string = ''
): Promise<QuizExport_SubjectsResult> {
  const functionName = 'fetch_QuizExportSubjects'
  try {
    const subjectsResult = await table_fetch({
      caller: caller || functionName,
      table: 'tsb_subject',
      columns: SUBJECT_COLUMNS,
      whereColumnValuePairs: [
        { column: 'sb_owner', value: Default_owner },
        { column: 'sb_subject', value: QUIZ_EXPORT_SUBJECTS, operator: 'IN' }
      ],
      orderBy: 'sb_level, sb_title',
      skipCache: true
    })
    if (!subjectsResult.ok) throw new Error(subjectsResult.error ?? 'table_fetch failed')
    const subjects = (subjectsResult.data as QuizExport_Subject[]) ?? []
    //
    //  Listed subjects with no tsb_subject row — shown as a warning on the tab
    //
    const missingSubjects = QUIZ_EXPORT_SUBJECTS.filter(
      sb_subject => !subjects.some(s => s.sb_subject === sb_subject)
    )
    const result: QuizExport_SubjectsResult = { ok: true, subjects, missingSubjects }
    return result
  } catch (error) {
    const msg = 'Quiz export subjects not loaded: ' + (error as Error).message
    write_logging({
      lg_caller: caller,
      lg_functionname: functionName,
      lg_msg: msg,
      lg_severity: 'E'
    })
    const result: QuizExport_SubjectsResult = {
      ok: false,
      subjects: [],
      missingSubjects: [],
      error: msg
    }
    return result
  }
}

//----------------------------------------------------------------------------------
//  build_QuizExport — builds quiz.json (version 2) from the QUIZ_EXPORT_SUBJECTS list and
//  writes it to QUIZ_EXPORT_FOLDER/QUIZ_EXPORT_FILENAME under the project root
//  Params:  caller — logging caller identity
//  Returns: { ok, filePath (relative to the project root), db_name, subjectCount,
//             referenceCount, questionCount, bytes, exported_at, missingSubjects, error? }
//----------------------------------------------------------------------------------
export async function build_QuizExport(caller: string = ''): Promise<QuizExport_Result> {
  const functionName = 'build_QuizExport'
  const exported_at = new Date().toISOString()
  const filePath = QUIZ_EXPORT_PATH
  try {
    //
    //  Database name (same read as nav-side.tsx) — shows which DB the file came from
    //
    const dbResult = await table_fetch({
      caller: functionName,
      table: 'tdb_database',
      whereColumnValuePairs: [{ column: 'db_dbid', value: 1 }],
      skipCache: true
    })
    if (!dbResult.ok) throw new Error(dbResult.error ?? 'table_fetch failed')
    const db_name: string = dbResult.data?.[0]?.db_name ?? 'unknown'

    const subjectsResult = await fetch_QuizExportSubjects(functionName)
    if (!subjectsResult.ok) throw new Error(subjectsResult.error ?? 'subjects not loaded')
    const { subjects, missingSubjects } = subjectsResult
    const sbids = subjects.map(s => s.sb_sbid)
    //
    //  Questions for the found subjects, sorted qq_sbid then qq_seq
    //
    let questions: QuizExport_Question[] = []
    if (sbids.length > 0) {
      const questionsResult = await table_fetch({
        caller: functionName,
        table: 'tqq_questions',
        columns: QUESTION_COLUMNS,
        whereColumnValuePairs: [{ column: 'qq_sbid', value: sbids, operator: 'IN' }],
        orderBy: 'qq_sbid, qq_seq',
        skipCache: true
      })
      if (!questionsResult.ok) throw new Error(questionsResult.error ?? 'table_fetch failed')
      questions = (questionsResult.data as QuizExport_Question[]) ?? []
    }
    //
    //  Drop questions with no answers (same filter as QuizServer)
    //
    questions = questions.filter(q => Array.isArray(q.qq_ans) && q.qq_ans.length > 0)
    //
    //  Exactly the 12 question columns, values as stored
    //
    const exportQuestions = questions.map(q => ({
      qq_qqid: q.qq_qqid,
      qq_sbid: q.qq_sbid,
      qq_rfid: q.qq_rfid,
      qq_seq: q.qq_seq,
      qq_detail: q.qq_detail,
      qq_ans: q.qq_ans,
      qq_rounds: q.qq_rounds,
      qq_north: q.qq_north,
      qq_east: q.qq_east,
      qq_south: q.qq_south,
      qq_west: q.qq_west,
      qq_help: q.qq_help
    }))
    //
    //  Only subjects that end up with at least 1 question — exactly the 5 subject columns
    //
    const exportSubjects = subjects
      .filter(s => exportQuestions.some(q => q.qq_sbid === s.sb_sbid))
      .map(s => ({
        sb_sbid: s.sb_sbid,
        sb_owner: s.sb_owner,
        sb_subject: s.sb_subject,
        sb_title: s.sb_title,
        sb_level: s.sb_level
      }))
    //
    //  References (videos) of the found subjects, sorted rf_sbid then rf_ref
    //
    let references: QuizExport_Reference[] = []
    if (sbids.length > 0) {
      const referencesResult = await table_fetch({
        caller: functionName,
        table: 'trf_reference',
        columns: REFERENCE_COLUMNS,
        whereColumnValuePairs: [{ column: 'rf_sbid', value: sbids, operator: 'IN' }],
        orderBy: 'rf_sbid, rf_ref',
        skipCache: true
      })
      if (!referencesResult.ok) throw new Error(referencesResult.error ?? 'table_fetch failed')
      references = (referencesResult.data as QuizExport_Reference[]) ?? []
    }
    //
    //  Only references used by at least 1 exported question — exactly the 3 reference columns
    //
    const exportReferences = references
      .filter(r => exportQuestions.some(q => q.qq_rfid === r.rf_rfid))
      .map(r => ({
        rf_rfid: r.rf_rfid,
        rf_sbid: r.rf_sbid,
        rf_desc: r.rf_desc
      }))
    //
    //  Integrity guard — every question must sit under an exported reference, else no file
    //
    const orphanQqids = exportQuestions
      .filter(q => !exportReferences.some(r => r.rf_rfid === q.qq_rfid))
      .map(q => q.qq_qqid)
    if (orphanQqids.length > 0) {
      throw new Error(
        `${orphanQqids.length} questions have a qq_rfid not in references (qq_qqid ${orphanQqids.join(', ')})`
      )
    }
    const quiz = {
      exported_at,
      subjects: exportSubjects,
      references: exportReferences,
      questions: exportQuestions
    }
    const json = JSON.stringify(quiz, null, 2)
    const bytes = Buffer.byteLength(json, 'utf8')
    //
    //  Write (overwrite) the file in the project folder
    //
    const folderAbs = path.join(process.cwd(), QUIZ_EXPORT_FOLDER)
    await mkdir(folderAbs, { recursive: true })
    await writeFile(path.join(folderAbs, QUIZ_EXPORT_FILENAME), json, 'utf8')

    const msg = `QUIZ EXPORT | ${db_name} | ${exportSubjects.length} subjects, ${exportReferences.length} references, ${exportQuestions.length} questions, ${bytes} bytes → ${filePath}`
    write_logging({
      lg_caller: caller,
      lg_functionname: functionName,
      lg_msg: msg,
      lg_severity: 'I'
    })

    const result: QuizExport_Result = {
      ok: true,
      filePath,
      db_name,
      subjectCount: exportSubjects.length,
      referenceCount: exportReferences.length,
      questionCount: exportQuestions.length,
      bytes,
      exported_at,
      missingSubjects
    }
    return result
  } catch (error) {
    const msg = 'Quiz export not built: ' + (error as Error).message
    write_logging({
      lg_caller: caller,
      lg_functionname: functionName,
      lg_msg: msg,
      lg_severity: 'E'
    })
    const result: QuizExport_Result = {
      ok: false,
      filePath,
      db_name: '',
      subjectCount: 0,
      referenceCount: 0,
      questionCount: 0,
      bytes: 0,
      exported_at,
      missingSubjects: [],
      error: msg
    }
    return result
  }
}
