# PLAN_add-author-to-export — rs7-bridgeschool

## Title
Add the author to the export

## Plan
- [x] `QUIZ_EXPORT_VERSION` stays at 3 (agreed with `#code`). The user is responsible for the consuming apps accepting the new fields, so `rs7-bridgequiz-native` is not looked at (user, 2026-12-19)
- [x] `src/ui/owner/quizExport/action.ts`: each exported `trf_reference` row gains `wh_title`, the author's full name (e.g. "Pete Hollands"), read from `twh_who` where `wh_who = rf_who`. `rf_who` is read for the lookup but not exported
  - Read `twh_who` with `table_fetch`, `skipCache: true`
- [x] `action.ts`: each exported `trf_reference` row also gains `rf_type` (`youtube`, `pdf` or `webdoc`), `rf_pubtype` (`Learn` or `Solution`) and `rf_link`, all as stored (user, 2026-12-19). `qq_points` is not added
  - Example row: `{ "rf_rfid": 121, "rf_sbid": 78, "rf_desc": "BEG 01 Introduction Questions", "rf_type": "pdf", "rf_pubtype": "Solution", "rf_link": "https://www.nzbridge.co.nz/...", "wh_title": "NZ Bridge" }`
- [x] `action.ts`: no data checks, export the data as it is so bad data is seen and found (user, 2026-12-19). This replaces the earlier "missing author fails the export" step:
  - A reference with no matching author is exported with `wh_title` null
  - Remove the orphan guard: a question whose `qq_rfid` has no reference is exported as stored
  - Remove the mixed-subject guard (linked and unlinked questions in one subject)
  - Remove the filter that silently drops questions with no answers
  - Remove the "set has no questions" failure
  - Keep the failures that are not about data: database read errors, duplicate or empty set titles and file names in `QUIZ_EXPORT_SETS`, and the file size limit (agreed with `#code`)
- [x] `action.ts` and `QuizExport.tsx`: list the bad data as warnings on the Quiz Export tab after an export (user, 2026-12-19). Warnings never stop the export or change the files
  - `build_QuizExport` returns `warnings: string[]`, each naming the set, the problem and the record ids
  - Warn on: question with no answers; different number of answers and points (`qq_points` is read for this only, not exported); duplicate answers in a question; question whose reference doesn't exist or belongs to another subject; subject with both linked and unlinked questions; reference with no author; subject with no questions; set with no questions
  - Tab: a "Bad data" box under the export result, open when there are warnings, with the count in its title; "No bad data found" when there are none
  - The warnings are also written to the log as one `W` entry
- [x] `action.ts`: export every reference of an exported subject, not only those with questions. A subject's questions can have many references, and Notes references have no questions on purpose (user, 2026-12-19), so they give no warning. On local this adds the 20 NZB Notes references. A subject with no questions at all stays out, but is listed as a warning (agreed with `#code`)
- [x] Level `Random` (WBF) stays out, as today: `QUIZ_EXPORT_EXCLUDED_LEVELS` is unchanged (proposed, unless the user wants WBF in the app)
- [x] `src/ui/admin/reference/form-action.ts`: require an author when a reference is saved. In `validateReference`, a blank `rf_who` gives "Choose an author"; otherwise `table_check` on `twh_who` (`wh_who = rf_who`) must find it, else "Author not found"
- [x] `src/ui/admin/reference/form.tsx`: Who dropdown gets `includeBlank={true}`, so a new reference starts blank and the author must be chosen, not defaulted to the first in the list (proposed; same as Reference on the question form). Show the `rf_who` error under the dropdown
- [x] `action.ts`: update the header (set file format, notes, change history) and the `buildSetFile` header and column comments
- [x] Write `docs/CONSUMABLES.md`, for developers of apps that read the exported files (user, 2026-12-19). Covers:
  - Where the files are (R2 address), the list file and the set files, and how to find the sets from the list file
  - Every field of `texp_set`, `tsb_subject`, `trf_reference` and `tqq_questions`: type, meaning, when it is null, and an example
  - How the tables link: a subject has many references, and each question links to one of them. A reference with no questions is study material (Notes), not a quiz. How quizzes are formed (one per reference that has questions, or one per subject when `qq_rfid` is 0) and their order
  - How to present a subject: one lesson, with its `Learn` references first, then the quiz, then its `Solution` references (they contain the answers, so show them after the quiz)
  - Rules: `qq_ans[0]` is the correct answer, so shuffle before showing; `rf_type` `youtube` can be a video on R2; `exp_title` is the stable key
  - The data is exported unchecked, so an app must cope with a null author, a question whose reference is not in the file, and a question with no answers
  - `exp_version` and a change history, starting with `rf_type`, `rf_pubtype`, `rf_link` and `wh_title`
- [x] `.claude/CLAUDE.md`, Quiz Export section: point to `docs/CONSUMABLES.md`, to be updated whenever the file structure changes
- [x] `src/ui/admin/questions/answers/form-action.ts`: saving splits any answer that contains a comma, because `qq_ans` is built as unquoted `{a,b,c}` text. Pass the `validqq_ans` array itself to `table_update` and remove `qq_ansValue`. `qq_points` stays as is (digits only)
- [x] User runs on local (SQL given in chat): NZB Q references (20) changed from `rf_pubtype` `Learn` to `Solution`; Notes stay `Learn`
- [x] Run `npx tsc --noEmit`
- [x] `src/ui/admin/questions/table.tsx`: add number filters above the Seq (`qq_seq`) and ID (`qq_qqid`) columns, exact match, blank = no filter, combined with the other filters (user, 2026-12-19)
  - The Ref filter already has this number input. Extract it as one small component in `src/ui/admin/questions/` and use it for Seq, ID and Ref, with no change to how Ref works (agreed with `#code`)
- [x] Run `npx tsc --noEmit` again
- [x] `src/ui/admin/questions/bidding/form.tsx`: React "unique key" console error (user, 2026-12-19). Each round row is wrapped in `<>`, which can't take a key. Replace it with `<div key={label} className='contents'>`, as the Hands form already does, and drop the key on the row label inside it
- [x] Run `npx tsc --noEmit` again (bidding form)

## Changes
### src/ui/owner/quizExport/action.ts
- Each `trf_reference` row gains `rf_type`, `rf_pubtype`, `rf_link` and `wh_title` (author name from `twh_who`, null when there is no match); `twh_who` is read once per run (`fetchWhos`)
- Every reference of an exported subject is exported, with or without questions
- Data checks no longer fail the export or drop questions: the no-answers filter and the orphan, mixed-subject and empty-set failures are removed
- New `buildWarnings` lists bad data; `build_QuizExport` returns `warnings` and logs them as one `W` entry
- Version stays at 3; headers updated
### src/ui/owner/quizExport/QuizExport.tsx
- "Bad data (n)" box lists the warnings, or "No bad data found"; help item added
### src/ui/admin/reference/form-action.ts
- An author is required: "Choose an author" if blank, "Author not found" if not in `twh_who`
### src/ui/admin/reference/form.tsx
- Who dropdown starts blank for a new reference; its error shows under the dropdown
### src/ui/admin/questions/answers/form-action.ts
- `qq_ans` is passed as an array, so a comma inside an answer no longer splits it
### src/ui/admin/questions/NumberFilter.tsx
- New: the number box used above Seq, ID and Ref, moved out of the Ref filter unchanged
### src/ui/admin/questions/table.tsx
- Exact-match filters above Seq (`qq_seq`) and ID (`qq_qqid`); Ref uses the same component
### src/ui/admin/questions/bidding/form.tsx
- Each round row has a keyed `contents` wrapper instead of `<>`, which removes the React "unique key" console error; layout unchanged
### docs/CONSUMABLES.md
- New: the file structure, for developers of apps that read the sets
### .claude/CLAUDE.md
- Quiz Export section: no data checks, all references exported, pointer to `docs/CONSUMABLES.md`
### Database (local, SQL run by the user)
- NOQUIZ, the 13 NZB subjects with no questions and Minor_Suit_Structure deleted with their references; two history rows corrected
- Eight questions with answers split at a comma repaired
- Duplicate answers in questions 451 and 811 corrected through the Answers popup
- 20 NZB Q references changed from `Learn` to `Solution`

## Testing
- [ ] /owner, Quiz Export tab: export from local. References show 19, 8, 6 and 26
- [ ] The tab says "No bad data found" (questions 811 and 451 are fixed)
- [ ] In the NZB Beginners file box, a reference has `rf_type`, `rf_pubtype`, `rf_link` and `wh_title`
- [ ] Maintenance, References, add one: Who starts blank, and saving without it shows "Choose an author"
- [ ] Edit an existing reference: its author is already selected and it saves
- [ ] Questions, Answers popup for question 1179: save without changes, reopen, and it still has 2 answers ("No, it must be 5/4 minimum" in one piece)
- [ ] Maintenance, Questions: type 303 above ID and only that question shows; clear it and all questions return
- [ ] Choose owner Richard and subject TwoWayCheckback, type 5 above Seq: only question 224 shows
- [ ] The Ref filter still works, including its comparison dropdown
- [ ] Open the Bidding popup for question 303: the grid looks the same and there is no "unique key" error
- [ ] Read docs/CONSUMABLES.md and confirm it suits the app developers
