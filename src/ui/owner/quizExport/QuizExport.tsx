'use client'

//==============================================================================================
//  1) DESCRIPTION
//    QuizExport — /owner "Quiz Export" tab: shows the fixed QUIZ_EXPORT_SUBJECTS list (grouped
//    by LEVELS, read-only) and an Export button that builds quiz.json and writes it to the
//    project's QUIZ_EXPORT_FOLDER, then shows the path/DB/counts/size/exported_at or the error.
//
//  2) NOTES
//    No upload — the written file is copied to R2 (Quiz/quiz.json) by hand.
//==============================================================================================

import { useEffect, useState } from 'react'
import { MyButton } from 'rs7-shared/MyButton'
import { LEVELS } from '@/src/root/constants/colours'
import { QUIZ_EXPORT_PATH } from '@/src/root/constants/constants_other'
import {
  build_QuizExport,
  fetch_QuizExportSubjects,
  QuizExport_Result,
  QuizExport_Subject
} from '@/src/ui/owner/quizExport/action'

const functionName = 'QuizExport'

export default function QuizExport() {
  const [subjects, setSubjects] = useState<QuizExport_Subject[]>([])
  const [missingSubjects, setMissingSubjects] = useState<string[]>([])
  const [loadError, setLoadError] = useState<string>('')

  const [exporting, setExporting] = useState<boolean>(false)
  const [exportResult, setExportResult] = useState<QuizExport_Result | null>(null)

  useEffect(() => {
    async function load() {
      const subjectsResult = await fetch_QuizExportSubjects(functionName)
      if (!subjectsResult.ok) {
        setLoadError(subjectsResult.error ?? 'Subjects not loaded')
        return
      }
      setSubjects(subjectsResult.subjects)
      setMissingSubjects(subjectsResult.missingSubjects)
    }
    load()
  }, [])

  //
  //  Derived display values
  //
  const levelGroups = LEVELS.map(level => ({
    key: level.key,
    label: level.label,
    subjects: subjects.filter(s => s.sb_level === level.key)
  })).filter(group => group.subjects.length > 0)
  const totalQuestions = subjects.reduce((sum, s) => sum + s.sb_cntquestions, 0)
  const showLoadError = loadError !== ''
  const showMissing = missingSubjects.length > 0
  const missingText = missingSubjects.join(', ')
  const buttonLabel = exporting ? 'Exporting...' : 'Export'
  const showResultOk = exportResult !== null && exportResult.ok
  const showResultError = exportResult !== null && !exportResult.ok
  const resultError = exportResult?.error ?? ''
  const resultSubjects = exportResult?.subjectCount ?? 0
  const resultReferences = exportResult?.referenceCount ?? 0
  const resultQuestions = exportResult?.questionCount ?? 0
  const resultSize = formatBytes(exportResult?.bytes ?? 0)
  const resultExportedAt = exportResult?.exported_at ?? ''
  const resultFilePath = exportResult?.filePath ?? ''
  const resultDbName = exportResult?.db_name ?? ''
  const exportPath = QUIZ_EXPORT_PATH

  return (
    <div className='space-y-4 text-sm'>
      <p className='text-gray-600'>
        Exports these subjects to {exportPath} in this project for the bridgequiz-native app.
        Upload that file to R2 at Quiz/quiz.json (Content-Type application/json).
      </p>

      {showLoadError && <p className='text-red-600'>{loadError}</p>}
      {showMissing && (
        <p className='text-orange-600'>Listed subjects not found in the database: {missingText}</p>
      )}

      {levelGroups.map(group => (
        <div key={group.key}>
          <h3 className='font-bold'>{group.label}</h3>
          <ul className='ml-4'>
            {group.subjects.map(s => (
              <li key={s.sb_sbid}>
                {s.sb_title} <span className='text-gray-500'>({s.sb_cntquestions})</span>
              </li>
            ))}
          </ul>
        </div>
      ))}
      <p className='text-gray-600'>
        {subjects.length} subjects, {totalQuestions} questions (sb_cntquestions)
      </p>

      <MyButton onClick={handleExport} disabled={exporting}>
        {buttonLabel}
      </MyButton>

      {showResultOk && (
        <div className='text-green-700'>
          <p>
            Wrote {resultFilePath} from database {resultDbName}: {resultSubjects} subjects,{' '}
            {resultReferences} references, {resultQuestions} questions, {resultSize}
          </p>
          <p>exported_at {resultExportedAt}</p>
        </div>
      )}
      {showResultError && <p className='text-red-600'>{resultError}</p>}
    </div>
  )

  //----------------------------------------------------------------------------------------------
  //  handleExport — builds and writes quiz.json on the server and records the result
  //----------------------------------------------------------------------------------------------
  async function handleExport() {
    setExporting(true)
    setExportResult(null)
    const result = await build_QuizExport(functionName)
    setExportResult(result)
    setExporting(false)
  }
}

//----------------------------------------------------------------------------------------------
//  formatBytes — human-readable file size
//  Params:  bytes — size in bytes
//  Returns: e.g. '812 B' or '45.3 KB'
//----------------------------------------------------------------------------------------------
function formatBytes(bytes: number): string {
  const text = bytes < 1024 ? `${bytes} B` : `${(bytes / 1024).toFixed(1)} KB`
  return text
}
