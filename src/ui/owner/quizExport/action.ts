'use server'

//==============================================================================================
//  1) DESCRIPTION
//    Quiz Export server actions — build the version 3 question-set files for the
//    bridgequiz-native app, one per QUIZ_EXPORT_SETS entry, plus the list file, and
//    write them to QUIZ_EXPORT_FOLDER (exported_data/quizsets, not in git). The owner uploads
//    them by hand to Cloudflare R2; apps read them only from QUIZ_EXPORT_R2_URL. No commit or
//    deploy is involved, and this site never serves the files.
//
//    Exports:
//      fetch_QuizExportFolder — the absolute path of QUIZ_EXPORT_FOLDER (no disk access)
//      build_QuizExport — writes every set file and the list file; returns DB name,
//                         exp_exported_at, per-set counts/size, each file's exact JSON text,
//                         removed files, or an error
//
//  2) NOTES
//    Set file: { texp_set: { exp_version, exp_title, sb_level, exp_exported_at },
//    tsb_subject, trf_reference, tqq_questions }. texp_set is a one-row "table" in JSON form
//    only — not a database table. Columns are exactly as stored, no aliases (null stays null,
//    qq_ans never reordered — qq_ans[0] is the correct answer). Quizzes: tsb_subject is in
//    quiz order (LEVELS order, then sb_subject). A subject whose questions are linked to
//    references (qq_rfid not QQ_RFID_NONE) gives one quiz per reference, in trf_reference order
//    (rf_ref within the subject); a subject whose questions are not linked (qq_rfid =
//    QQ_RFID_NONE) is one subject-level quiz. A subject mixing the two fails the export.
//    trf_reference holds only references with exported questions. Every set is built and
//    checked in memory first; if any set fails, no file is written or removed. On success every
//    set file and the list file are overwritten and any other .json in the folder is removed.
//    One exp_exported_at per run, so the list file always matches the set files. All reads
//    pass skipCache. Writing to disk only works where the server has a writable project
//    folder — /owner is dev-only, so that is always the local machine.
//
//  3) CHANGE HISTORY
//    2026-12-18 — v3: replaces the single v2 exports/quiz.json with one file per set plus
//                 sets.json in public/quizsets; fetch_QuizExportSubjects replaced by
//                 fetch_QuizExportSets
//    2026-12-18 — texp_set.exp_audience (joined LEVELS labels) replaced by sb_level, an
//                 array of the set's sb_level values in LEVELS order
//    2026-12-18 — fetch_QuizExportSets (tab preview) removed; build_QuizExport also returns
//                 files: each written file's exact JSON text, sets.json first
//    2026-12-18 — file names prefixed QUIZ_EXPORT_FILENAME_PREFIX (rs7-bridgeschool-), list
//                 file is rs7-bridgeschool-sets.json; QUIZSETS_* constants renamed QUIZ_EXPORT_*
//    2026-12-18 — subject-level quizzes: questions with qq_rfid = QQ_RFID_NONE are exported
//                 (not orphans); a subject mixing linked and unlinked questions fails
//    2026-12-18 — QUIZ_EXPORT_FOLDER moved from public/quizsets to exported_data/quizsets
//                 (git-ignored); files are published by uploading them to Cloudflare R2 by hand
//    2026-12-18 — fetch_QuizExportFolder added; build_QuizExport's folder is now the absolute
//                 path, not QUIZ_EXPORT_FOLDER as written
//==============================================================================================

import { mkdir, readdir, unlink, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { ColumnValuePair } from 'rs7-shared/structures'
import { table_fetch } from 'rs7-shared/table_fetch'
import { write_logging } from 'rs7-shared/write_logging'
import { LEVELS } from '@/src/root/constants/colours'
import {
  QUIZ_EXPORT_EXCLUDED_LEVELS,
  QUIZ_EXPORT_MAX_BYTES,
  QUIZ_EXPORT_SETS,
  QUIZ_EXPORT_VERSION,
  QQ_RFID_NONE,
  QUIZ_EXPORT_FOLDER,
  QUIZ_EXPORT_LIST_FILENAME,
  QuizExport_Set
} from '@/src/root/constants/constants_other'

export type QuizExport_Subject = {
  sb_sbid: number
  sb_owner: string
  sb_subject: string
  sb_title: string
  sb_level: string
  sb_cntquestions: number
}

export type QuizExport_File = {
  exp_filename: string
  json: string
}

export type QuizExport_SetResult = {
  exp_title: string
  exp_filename: string
  sb_level: string[]
  subjectCount: number
  referenceCount: number
  questionCount: number
  bytes: number
}

export type QuizExport_Result = {
  ok: boolean
  folder: string
  db_name: string
  exp_exported_at: string
  sets: QuizExport_SetResult[]
  files: QuizExport_File[]
  removedFiles: string[]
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

type texp_set = {
  exp_version: number
  exp_title: string
  sb_level: string[]
  exp_exported_at: string
}

type QuizExport_SetFile = {
  texp_set: texp_set
  tsb_subject: Omit<QuizExport_Subject, 'sb_cntquestions'>[]
  trf_reference: QuizExport_Reference[]
  tqq_questions: QuizExport_Question[]
}

type QuizExport_BuiltSet = {
  set: QuizExport_Set
  json: string
  result: QuizExport_SetResult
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
//  fetch_QuizExportFolder — the absolute path export writes to: the server's project folder
//  joined with QUIZ_EXPORT_FOLDER; reads the path only, never touches the disk
//  Params:  caller — logging caller identity (kept for the standard server-action signature)
//  Returns: e.g. C:\claude\rs7\rs7-bridgeschool\exported_data\quizsets
//----------------------------------------------------------------------------------
export async function fetch_QuizExportFolder(caller: string = ''): Promise<string> {
  //
  //  Nothing is logged here, so caller is unused (noUnusedParameters is on)
  //
  void caller
  const folderAbs = path.join(process.cwd(), QUIZ_EXPORT_FOLDER)
  return folderAbs
}

//----------------------------------------------------------------------------------
//  build_QuizExport — builds every QUIZ_EXPORT_SETS file (version 3) and the list file, then
//  writes them to QUIZ_EXPORT_FOLDER and removes any other .json there; all or nothing
//  Params:  caller — logging caller identity
//  Returns: { ok, folder (absolute path of QUIZ_EXPORT_FOLDER), db_name, exp_exported_at,
//             sets (per-set counts/size), files (each file's exact JSON text, the list file
//             first), removedFiles, error? }
//----------------------------------------------------------------------------------
export async function build_QuizExport(caller: string = ''): Promise<QuizExport_Result> {
  const functionName = 'build_QuizExport'
  const exp_exported_at = new Date().toISOString()
  const folder = await fetch_QuizExportFolder(functionName)
  try {
    //
    //  Database name (same read as nav-side.tsx) — shows which DB the files came from
    //
    const dbResult = await table_fetch({
      caller: functionName,
      table: 'tdb_database',
      whereColumnValuePairs: [{ column: 'db_dbid', value: 1 }],
      skipCache: true
    })
    if (!dbResult.ok) throw new Error(dbResult.error ?? 'table_fetch failed')
    const db_name: string = dbResult.data?.[0]?.db_name ?? 'unknown'
    //
    //  Set definitions — titles and file names must be non-empty and unique
    //
    checkSetDefinitions()
    //
    //  Build and check every set in memory — any failure throws before anything is written
    //
    const builtSets: QuizExport_BuiltSet[] = []
    for (const set of QUIZ_EXPORT_SETS) {
      const builtSet = await buildSetFile(set, exp_exported_at, functionName)
      builtSets.push(builtSet)
    }
    //
    //  List file — each set file's own texp_set row plus exp_filename
    //
    const setsList = {
      texp_set: builtSets.map(b => ({
        exp_version: QUIZ_EXPORT_VERSION,
        exp_title: b.result.exp_title,
        sb_level: b.result.sb_level,
        exp_exported_at,
        exp_filename: b.result.exp_filename
      }))
    }
    const setsListJson = JSON.stringify(setsList, null, 2)
    //
    //  Write (overwrite) every set file and the list file, then remove any other .json file
    //
    const folderAbs = folder
    await mkdir(folderAbs, { recursive: true })
    for (const builtSet of builtSets) {
      await writeFile(path.join(folderAbs, builtSet.set.exp_filename), builtSet.json, 'utf8')
    }
    await writeFile(path.join(folderAbs, QUIZ_EXPORT_LIST_FILENAME), setsListJson, 'utf8')
    const keepFiles = [...QUIZ_EXPORT_SETS.map(s => s.exp_filename), QUIZ_EXPORT_LIST_FILENAME]
    const folderFiles = await readdir(folderAbs)
    const removedFiles = folderFiles.filter(f => f.endsWith('.json') && !keepFiles.includes(f))
    for (const removedFile of removedFiles) {
      await unlink(path.join(folderAbs, removedFile))
    }

    const sets = builtSets.map(b => b.result)
    //
    //  The exact text written to each file, in write order with the list file first, for the tab
    //
    const files: QuizExport_File[] = [
      { exp_filename: QUIZ_EXPORT_LIST_FILENAME, json: setsListJson },
      ...builtSets.map(b => ({ exp_filename: b.set.exp_filename, json: b.json }))
    ]
    const setsText = sets
      .map(s => `${s.exp_filename} ${s.subjectCount}/${s.referenceCount}/${s.questionCount} ${s.bytes}b`)
      .join(', ')
    const msg = `QUIZ EXPORT | ${db_name} | ${exp_exported_at} | ${setsText} → ${folder}`
    write_logging({
      lg_caller: caller,
      lg_functionname: functionName,
      lg_msg: msg,
      lg_severity: 'I'
    })

    const result: QuizExport_Result = {
      ok: true,
      folder,
      db_name,
      exp_exported_at,
      sets,
      files,
      removedFiles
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
      folder,
      db_name: '',
      exp_exported_at,
      sets: [],
      files: [],
      removedFiles: [],
      error: msg
    }
    return result
  }
}

//----------------------------------------------------------------------------------
//  checkSetDefinitions — every QUIZ_EXPORT_SETS entry needs a non-empty, unique exp_title
//  and exp_filename (exp_filename must not clash with the list file)
//  Throws:  an Error naming the first problem found
//----------------------------------------------------------------------------------
function checkSetDefinitions(): void {
  const titles = QUIZ_EXPORT_SETS.map(s => s.exp_title.trim())
  const filenames = QUIZ_EXPORT_SETS.map(s => s.exp_filename.trim())
  if (titles.some(t => t === '')) throw new Error('a set has an empty exp_title')
  if (filenames.some(f => f === '')) throw new Error('a set has an empty exp_filename')
  if (new Set(titles).size !== titles.length) throw new Error('exp_title values are not unique')
  if (new Set(filenames).size !== filenames.length) throw new Error('exp_filename values are not unique')
  if (filenames.includes(QUIZ_EXPORT_LIST_FILENAME)) {
    throw new Error(`a set uses the list file name ${QUIZ_EXPORT_LIST_FILENAME}`)
  }
}

//----------------------------------------------------------------------------------
//  buildSetFile — builds and checks one set file in memory (nothing written)
//  Params:  set             — the QUIZ_EXPORT_SETS entry
//           exp_exported_at — the run's timestamp
//           caller          — logging caller identity
//  Returns: { set, json (the file text), result (title, filename, sb_level, counts, bytes) }
//  Throws:  if the set has no questions, a linked qq_rfid is not in trf_reference, a subject
//           mixes linked and unlinked questions, or the file is not under
//           QUIZ_EXPORT_MAX_BYTES
//----------------------------------------------------------------------------------
async function buildSetFile(
  set: QuizExport_Set,
  exp_exported_at: string,
  caller: string
): Promise<QuizExport_BuiltSet> {
  const subjects = await fetchSetSubjects(set, caller)
  const sbids = subjects.map(s => s.sb_sbid)
  //
  //  Questions for the set's subjects, sorted qq_sbid then qq_seq
  //
  let questions: QuizExport_Question[] = []
  if (sbids.length > 0) {
    const questionsResult = await table_fetch({
      caller,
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
  //  Drop questions with no answers (same filter as QuizServer), then exactly the 12 question
  //  columns, values as stored
  //
  const tqq_questions: QuizExport_Question[] = questions
    .filter(q => Array.isArray(q.qq_ans) && q.qq_ans.length > 0)
    .map(q => ({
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
  if (tqq_questions.length === 0) throw new Error(`set ${set.exp_title} has no questions`)
  //
  //  Only subjects with at least 1 question (quiz order kept) — exactly the 5 subject columns
  //
  const exportSubjects = subjects.filter(s => tqq_questions.some(q => q.qq_sbid === s.sb_sbid))
  const tsb_subject = exportSubjects.map(s => ({
    sb_sbid: s.sb_sbid,
    sb_owner: s.sb_owner,
    sb_subject: s.sb_subject,
    sb_title: s.sb_title,
    sb_level: s.sb_level
  }))
  //
  //  References (videos) of the set's subjects, read in rf_ref order, then stable-sorted into
  //  the subjects' quiz order — this order is the app's quiz order
  //
  let references: QuizExport_Reference[] = []
  if (sbids.length > 0) {
    const referencesResult = await table_fetch({
      caller,
      table: 'trf_reference',
      columns: REFERENCE_COLUMNS,
      whereColumnValuePairs: [{ column: 'rf_sbid', value: sbids, operator: 'IN' }],
      orderBy: 'rf_ref',
      skipCache: true
    })
    if (!referencesResult.ok) throw new Error(referencesResult.error ?? 'table_fetch failed')
    references = (referencesResult.data as QuizExport_Reference[]) ?? []
  }
  const sortedReferences = [...references].sort(
    (a, b) => sbids.indexOf(a.rf_sbid) - sbids.indexOf(b.rf_sbid)
  )
  //
  //  Only references used by at least 1 exported question — exactly the 3 reference columns
  //
  const trf_reference: QuizExport_Reference[] = sortedReferences
    .filter(r => tqq_questions.some(q => q.qq_rfid === r.rf_rfid))
    .map(r => ({
      rf_rfid: r.rf_rfid,
      rf_sbid: r.rf_sbid,
      rf_desc: r.rf_desc
    }))
  //
  //  Integrity guard — a question linked to a reference (qq_rfid not QQ_RFID_NONE) must sit
  //  under an exported reference, else no files. Unlinked questions belong to their subject's
  //  subject-level quiz.
  //
  const orphanQqids = tqq_questions
    .filter(q => q.qq_rfid !== QQ_RFID_NONE && !trf_reference.some(r => r.rf_rfid === q.qq_rfid))
    .map(q => q.qq_qqid)
  if (orphanQqids.length > 0) {
    throw new Error(
      `set ${set.exp_title}: ${orphanQqids.length} questions have a qq_rfid not in trf_reference (qq_qqid ${orphanQqids.join(', ')})`
    )
  }
  //
  //  Mixed-subject guard — a subject's quiz is either split by reference (every question
  //  linked) or subject-level (none linked); a mix fails the export, naming the subjects
  //
  const mixedSubjects = tsb_subject
    .filter(s => {
      const subjectQuestions = tqq_questions.filter(q => q.qq_sbid === s.sb_sbid)
      const hasLinked = subjectQuestions.some(q => q.qq_rfid !== QQ_RFID_NONE)
      const hasUnlinked = subjectQuestions.some(q => q.qq_rfid === QQ_RFID_NONE)
      const isMixed = hasLinked && hasUnlinked
      return isMixed
    })
    .map(s => s.sb_subject)
  if (mixedSubjects.length > 0) {
    throw new Error(
      `set ${set.exp_title}: subjects with both reference-linked and unlinked questions (${mixedSubjects.join(', ')})`
    )
  }
  const sb_level = buildSbLevel(exportSubjects)
  const setFile: QuizExport_SetFile = {
    texp_set: {
      exp_version: QUIZ_EXPORT_VERSION,
      exp_title: set.exp_title,
      sb_level,
      exp_exported_at
    },
    tsb_subject,
    trf_reference,
    tqq_questions
  }
  const json = JSON.stringify(setFile, null, 2)
  const bytes = Buffer.byteLength(json, 'utf8')
  //
  //  Size guard — every set file must be under QUIZ_EXPORT_MAX_BYTES
  //
  if (bytes >= QUIZ_EXPORT_MAX_BYTES) {
    throw new Error(`set ${set.exp_title} is ${bytes} bytes, limit ${QUIZ_EXPORT_MAX_BYTES}`)
  }
  const builtSet: QuizExport_BuiltSet = {
    set,
    json,
    result: {
      exp_title: set.exp_title,
      exp_filename: set.exp_filename,
      sb_level,
      subjectCount: tsb_subject.length,
      referenceCount: trf_reference.length,
      questionCount: tqq_questions.length,
      bytes
    }
  }
  return builtSet
}

//----------------------------------------------------------------------------------
//  fetchSetSubjects — reads one set's tsb_subject rows (sb_owner, sb_level if set, never
//  QUIZ_EXPORT_EXCLUDED_LEVELS) in quiz order: LEVELS order, then sb_subject
//  Params:  set    — the QUIZ_EXPORT_SETS entry
//           caller — logging caller identity
//  Returns: the subjects, in quiz order
//----------------------------------------------------------------------------------
async function fetchSetSubjects(set: QuizExport_Set, caller: string): Promise<QuizExport_Subject[]> {
  const whereColumnValuePairs: ColumnValuePair[] = [
    { column: 'sb_owner', value: set.sb_owner },
    { column: 'sb_level', value: QUIZ_EXPORT_EXCLUDED_LEVELS, operator: 'NOT IN' }
  ]
  if (set.sb_level !== null) {
    whereColumnValuePairs.push({ column: 'sb_level', value: set.sb_level })
  }
  const subjectsResult = await table_fetch({
    caller,
    table: 'tsb_subject',
    columns: SUBJECT_COLUMNS,
    whereColumnValuePairs,
    orderBy: 'sb_subject',
    skipCache: true
  })
  if (!subjectsResult.ok) throw new Error(subjectsResult.error ?? 'table_fetch failed')
  const subjects = (subjectsResult.data as QuizExport_Subject[]) ?? []
  //
  //  Stable sort by LEVELS position keeps the sb_subject order within each level; a level not
  //  in LEVELS sorts last
  //
  const levelKeys = LEVELS.map(l => l.key)
  const sortedSubjects = [...subjects].sort(
    (a, b) => levelIndex(levelKeys, a.sb_level) - levelIndex(levelKeys, b.sb_level)
  )
  return sortedSubjects
}

//----------------------------------------------------------------------------------
//  levelIndex — sort position of an sb_level in LEVELS
//  Params:  levelKeys — LEVELS keys in order
//           sb_level  — the subject's level
//  Returns: its index, or levelKeys.length if not found (sorts last)
//----------------------------------------------------------------------------------
function levelIndex(levelKeys: string[], sb_level: string): number {
  const index = levelKeys.indexOf(sb_level)
  const position = index === -1 ? levelKeys.length : index
  return position
}

//----------------------------------------------------------------------------------
//  buildSbLevel — the set's sb_level list: the distinct sb_level values of its subjects, as
//  stored, in LEVELS order (levels not in LEVELS are added after)
//  Params:  subjects — the set's subjects
//  Returns: e.g. ['Intermediate', 'Advanced'], or [] when there are no subjects
//----------------------------------------------------------------------------------
function buildSbLevel(subjects: QuizExport_Subject[]): string[] {
  const subjectLevels = [...new Set(subjects.map(s => s.sb_level))]
  const knownLevels = LEVELS.map(l => l.key).filter(key => subjectLevels.includes(key))
  const unknownLevels = subjectLevels.filter(sb_level => !LEVELS.some(l => l.key === sb_level))
  const sb_level = [...knownLevels, ...unknownLevels]
  return sb_level
}
