'use client'

//==============================================================================================
//  1) DESCRIPTION
//    QuizExport — /owner "Quiz Export" tab: a Help popover and an Export button that writes
//    every QUIZ_EXPORT_SETS set file plus the list file to QUIZ_EXPORT_FOLDER, then shows the
//    result (database, absolute folder, per-set table), any bad data found, and the exact JSON
//    text written to each file (read-only, for copying), or the error.
//
//  2) NOTES
//    No upload — the owner uploads the folder's files to Cloudflare R2 by hand; apps read them
//    from QUIZ_EXPORT_R2_URL only. The boxes show what was written locally, never R2's copy.
//
//  3) CHANGE HISTORY
//    2026-12-18 — v3: result panel shows one row per set; R2 wording replaced by
//                 commit-and-push
//    2026-12-18 — subject preview removed; after export, each written file's exact JSON is
//                 shown in a read-only MyTextarea (sets.json first)
//    2026-12-18 — QUIZSETS_* constants renamed QUIZ_EXPORT_*
//    2026-12-18 — commit-and-push wording replaced by upload-to-R2 (QUIZ_EXPORT_R2_URL, or
//                 "not set yet" while empty)
//    2026-12-18 — help text rewritten as numbered steps naming the exported_data/quizsets
//                 folder
//    2026-12-18 — help moved to MyHelp items showing the absolute folder; output in
//                 collapsible MyBox sections; absolute folder path shown
//    2026-12-19 — "Bad data" box lists the export's warnings; help item added for it
//==============================================================================================

import { useEffect, useState } from 'react'
import MyBox from 'rs7-shared/MyBox'
import { MyButton } from 'rs7-shared/MyButton'
import { HelpItem, MyHelp } from 'rs7-shared/MyHelp'
import { MyTextarea } from 'rs7-shared/MyTextarea'
import { QUIZ_EXPORT_LIST_FILENAME, QUIZ_EXPORT_R2_URL } from '@/src/root/constants/constants_other'
import {
  build_QuizExport,
  fetch_QuizExportFolder,
  QuizExport_Result
} from '@/src/ui/owner/quizExport/action'

const functionName = 'QuizExport'

export default function QuizExport() {
  const [exporting, setExporting] = useState<boolean>(false)
  const [exportResult, setExportResult] = useState<QuizExport_Result | null>(null)
  const [exportFolderAbs, setExportFolderAbs] = useState<string>('')

  //
  //  Absolute export folder, for the help text — read once when the tab opens
  //
  useEffect(() => {
    async function loadFolder() {
      const folderAbs = await fetch_QuizExportFolder(functionName)
      setExportFolderAbs(folderAbs)
    }
    loadFolder()
  }, [])

  //
  //  Help items — built here because they show the fetched absolute folder
  //
  const helpItems: HelpItem[] = [
    {
      heading: 'What it does',
      body: `Builds the question-set files for the bridgequiz-native app: one file per set in QUIZ_EXPORT_SETS, plus the list file ${QUIZ_EXPORT_LIST_FILENAME}.`
    },
    {
      heading: 'Where the files go',
      body: `Export writes them to ${exportFolderAbs} (not in git). Every .json file already in that folder is replaced. The result and file boxes shown after the export are exactly what was written.`
    },
    {
      heading: 'Which database',
      body: 'The files come from the database this server is running against, named in the result. Use localprod for the copy you publish.'
    },
    {
      heading: 'Bad data',
      body: 'Bad data does not stop the export. It is exported as it is, and listed in the Bad data box after the export so you can fix it and export again.'
    },
    {
      heading: 'Publish',
      body: `Upload the files by hand to Cloudflare R2 at ${QUIZ_EXPORT_R2_URL}, replacing the old ones. Apps read them only from there. No commit or deploy is needed.`
    }
  ]

  //
  //  Derived display values
  //
  const buttonLabel = exporting ? 'Exporting...' : 'Export'
  const showResultOk = exportResult !== null && exportResult.ok
  const showResultError = exportResult !== null && !exportResult.ok
  const resultError = exportResult?.error ?? ''
  const resultFolder = exportResult?.folder ?? ''
  const resultDbName = exportResult?.db_name ?? ''
  const resultExportedAt = exportResult?.exp_exported_at ?? ''
  const resultRows = (exportResult?.sets ?? []).map(s => ({
    key: s.exp_filename,
    exp_title: s.exp_title,
    exp_filename: s.exp_filename,
    subjectCount: s.subjectCount,
    referenceCount: s.referenceCount,
    questionCount: s.questionCount,
    size: formatBytes(s.bytes),
    exp_exported_at: resultExportedAt
  }))
  const resultFiles = (exportResult?.files ?? []).map(f => ({
    key: f.exp_filename,
    heading: `${resultFolder}/${f.exp_filename}`,
    json: f.json
  }))
  const removedFiles = exportResult?.removedFiles ?? []
  const showRemoved = removedFiles.length > 0
  const removedText = removedFiles.join(', ')
  const warnings = exportResult?.warnings ?? []
  const showWarnings = showResultOk && warnings.length > 0
  const showNoWarnings = showResultOk && warnings.length === 0
  const warningsTitle = `Bad data (${warnings.length})`

  return (
    <div className='space-y-4 text-sm'>
      <div className='flex items-center gap-2'>
        <MyHelp items={helpItems} title='Quiz Export Help' label='Help' />
        <MyButton onClick={handleExport} disabled={exporting}>
          {buttonLabel}
        </MyButton>
      </div>

      {showResultOk && (
        <MyBox title='Export result' collapsible>
          <div className='space-y-2 text-green-700'>
            <p>Database: {resultDbName}</p>
            <p>
              Folder: <span className='font-mono select-text'>{resultFolder}</span>
            </p>
            <table className='text-left'>
              <thead>
                <tr>
                  <th className='pr-4'>exp_title</th>
                  <th className='pr-4'>File</th>
                  <th className='pr-4 text-right'>Subjects</th>
                  <th className='pr-4 text-right'>References</th>
                  <th className='pr-4 text-right'>Questions</th>
                  <th className='pr-4 text-right'>Size</th>
                  <th>exp_exported_at</th>
                </tr>
              </thead>
              <tbody>
                {resultRows.map(row => (
                  <tr key={row.key}>
                    <td className='pr-4'>{row.exp_title}</td>
                    <td className='pr-4'>{row.exp_filename}</td>
                    <td className='pr-4 text-right'>{row.subjectCount}</td>
                    <td className='pr-4 text-right'>{row.referenceCount}</td>
                    <td className='pr-4 text-right'>{row.questionCount}</td>
                    <td className='pr-4 text-right'>{row.size}</td>
                    <td>{row.exp_exported_at}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {showRemoved && <p className='text-orange-600'>Removed old files: {removedText}</p>}
          </div>
        </MyBox>
      )}
      {showWarnings && (
        <MyBox title={warningsTitle} collapsible>
          <ul className='list-disc pl-5 space-y-1 text-orange-600'>
            {warnings.map(warning => (
              <li key={warning}>{warning}</li>
            ))}
          </ul>
        </MyBox>
      )}
      {showNoWarnings && <p className='text-green-700'>No bad data found</p>}
      {showResultError && <p className='text-red-600'>{resultError}</p>}

      {resultFiles.map(file => (
        <MyBox key={file.key} title={file.heading} collapsible defaultOpen={false}>
          <MyTextarea
            readOnly
            value={file.json}
            overrideClass='h-96 w-full font-mono'
            aria-label={file.heading}
          />
        </MyBox>
      ))}
    </div>
  )

  //----------------------------------------------------------------------------------------------
  //  handleExport — builds and writes every set file and the list file on the server, and records
  //  the result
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
