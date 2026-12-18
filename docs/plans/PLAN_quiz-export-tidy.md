# PLAN_quiz-export-tidy — rs7-bridgeschool

## Title
Tidy /owner Quiz Export tab: MyHelp, MyBox, absolute folder path

## Plan
- [x] action.ts — add server action `fetch_QuizExportFolder(caller)` returning
      `path.join(process.cwd(), QUIZ_EXPORT_FOLDER)` (path only, no disk access), with the standard
      helper header; list it under Exports in the main header
- [x] action.ts — `build_QuizExport` returns the absolute path in `folder` (success and error
      results; the log line uses it too); update its header Returns text; add CHANGE HISTORY line
- [x] QuizExport.tsx — `useEffect` (inner named async function) calls `fetch_QuizExportFolder` on
      open and stores the result in state
- [x] QuizExport.tsx — replace the inline help `<div>` with `MyHelp` (`import { HelpItem, MyHelp }
      from 'rs7-shared/MyHelp'`), items built after the hooks: What it does / Where the files go /
      Which database / Publish (texts as agreed in the handoff); placed as
      `<div className='flex items-center gap-2'><MyHelp items={helpItems} title='Quiz Export Help'
      label='Help' /><MyButton …>Export</MyButton></div>`
- [x] QuizExport.tsx — success output in `<MyBox title='Export result' collapsible>`: Database,
      Folder (absolute, monospace, selectable, no copy button), the per-set table, the "Removed old
      files" line only when any were removed
- [x] QuizExport.tsx — each exported file in `<MyBox key title={heading} collapsible
      defaultOpen={false}>` around the existing read-only MyTextarea
- [x] QuizExport.tsx — error stays a red line; remove unused `r2UrlText`/`exportFolder`; CHANGE
      HISTORY line: "help moved to MyHelp items showing the absolute folder; output in collapsible
      MyBox sections; absolute folder path shown"
- [x] Conventions check (no calculation in JSX, function declarations, headers, 3-line comments);
      npx tsc --noEmit

## Changes
### src/ui/owner/quizExport/action.ts
- New server action `fetch_QuizExportFolder(caller)` — returns `path.join(process.cwd(),
  QUIZ_EXPORT_FOLDER)`; no disk access. `caller` is unused (nothing logged) and marked with
  `void caller` because `noUnusedParameters` is on. Listed under Exports in the main header.
- `build_QuizExport` gets `folder` from `fetch_QuizExportFolder`, so its result (success and error)
  and its log line carry the absolute path; the write step reuses it instead of re-joining.
  Header Returns text and CHANGE HISTORY updated.

### src/ui/owner/quizExport/QuizExport.tsx
- `useEffect` with inner `loadFolder()` fetches the absolute folder into `exportFolderAbs` state.
- Inline help paragraph/list replaced by `MyHelp` (4 items built after the hooks: What it does,
  Where the files go, Which database, Publish), placed beside the Export button.
- Success output wrapped in `MyBox title='Export result' collapsible` (open by default): Database,
  Folder (monospace, selectable), the per-set table, the "Removed old files" line when any.
- Each exported file is a closed `MyBox` (title = folder/filename) around the read-only MyTextarea.
- Error line unchanged. Removed `exportFolder`, `r2UrlText`, and the `QUIZ_EXPORT_FOLDER` import.
  CHANGE HISTORY line added.
- No other component in the project renders this result-table/file-box shape; nothing to reuse.

## Testing
- [ ] Open /owner → Quiz Export. The Help button opens a popover with 4 items, and "Where the files
      go" shows the full C:\…\exported_data\quizsets path
- [ ] Click Export: an open "Export result" box shows Database, the full Folder path (selectable)
      and the per-set table
- [ ] Below it, five closed file boxes, one per file; each opens to show its JSON
- [ ] Export still writes the same 5 files to exported_data\quizsets
