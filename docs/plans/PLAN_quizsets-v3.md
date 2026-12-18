# PLAN_quizsets-v3 — rs7-bridgeschool

## Title
Quiz Export v3 — question-set files for rs7-bridgequiz-native, exported to exported_data/quizsets and published via Cloudflare R2

## Background (agreed in discussion, 2026-12-18)

- Replaces the v2 export (`exports/quiz.json`) completely. Each run writes one v3 set file per set plus
  `sets.json` into `public/quizsets/`. Vercel serves them at https://rs7-bridgeschool.vercel.app/quizsets/
  after a `#commit` push. The app's "Get more" screen reads `sets.json` and downloads sets.
- DB check (local and prod identical, 2026-12-18): NZBridge has levels Beginner (10 subjects, 109 q),
  Improver (10, 37), Intermediate (13, 232) and **no Advanced**. Richard has Intermediate (4, 85),
  Advanced (8, 284), Random (3, 55).
- Agreed sets:

  | exp_title | exp_filename | sb_owner | sb_level |
  |---|---|---|---|
  | International | international.json | Richard | all levels except excluded (Random) |
  | NZB Beginners | nzb-beginners.json | NZBridge | Beginner |
  | NZB Improvers | nzb-improvers.json | NZBridge | Improver |
  | NZB Intermediate | nzb-intermediate.json | NZBridge | Intermediate |

- Agreed constants:
  - `QUIZ_EXPORT_EXCLUDED_LEVELS = ['Random']`: excluded from every set, hardcoded for now
  - `QUIZ_EXPORT_MAX_BYTES = 3 MB`: each set file must be under this
- `exp_audience` is derived from the levels of the set's exported subjects. It uses the `LEVELS`
  labels in `LEVELS` order, joined with ", ". International gives "Intermediate, Advanced" and
  NZB Beginners gives "Beginner". **Superseded by step 9:** the field is now `sb_level`, an array of
  raw `sb_level` values in `LEVELS` order, e.g. `["Intermediate", "Advanced"]`.
- Order:
  - Subjects within a set: `LEVELS` order, then `sb_subject`.
  - References: the subject order, then `rf_ref` within each subject. The order of `trf_reference`
    is the app's quiz order.
- One `exp_exported_at` per run, shared by every set file and `sets.json`.

## Plan
- [x] 1. `src/root/constants/constants_other.ts`:
  - Remove `QUIZ_EXPORT_SUBJECTS`, `QUIZ_EXPORT_FILENAME`, `QUIZ_EXPORT_FOLDER` and `QUIZ_EXPORT_PATH`.
  - Add:
    - `QUIZ_EXPORT_SETS`: an array of `{ exp_title, exp_filename, sb_owner, sb_level }`. `sb_level` is null for "all levels".
    - `QUIZ_EXPORT_EXCLUDED_LEVELS = ['Random']`
    - `QUIZ_EXPORT_MAX_BYTES = 3 * 1024 * 1024`
    - `QUIZ_EXPORT_VERSION = 3`
    - `QUIZSETS_FOLDER = 'public/quizsets'`
    - `QUIZSETS_LIST_FILENAME = 'sets.json'`
  - Add comments explaining each one.
- [x] 2. `src/ui/owner/quizExport/action.ts`, v3 rewrite:
  - `fetch_QuizExportSets`: per set, read that set's subjects (owner, level, excluded levels; `skipCache`) in the agreed order, for the tab display.
  - `build_QuizExport`, all-or-nothing:
    - Take one timestamp for the run.
    - Build each set in memory, keeping today's rules:
      - drop questions with no answers
      - keep only subjects and references that have exported questions
      - columns and values exactly as stored, no aliases
      - `tqq_questions` in `qq_sbid, qq_seq` order
    - Output `{ texp_set: { exp_version, exp_title, exp_audience, exp_exported_at }, tsb_subject, trf_reference, tqq_questions }`.
    - Validate every set: no orphan `qq_rfid`, size under the limit, `exp_title` and `exp_filename` non-empty and unique, at least 1 question. Any failure means nothing is written.
    - Only then: write every set file and `sets.json` (a `texp_set` array: each file's `texp_set` row plus `exp_filename`), and delete any other `.json` in `public/quizsets/`.
    - Log one `I` line per run.
    - Return per-set results: `exp_title`, `exp_filename`, counts, bytes, `exp_exported_at`.
  - Update the header: remove the R2 wording.
- [x] 3. `src/ui/owner/quizExport/QuizExport.tsx`:
  - List the subjects grouped by set (title, audience, subjects with `sb_cntquestions`).
  - The result panel shows one row per set: `exp_title`, file name, subject/reference/question counts, size, `exp_exported_at`. Also show the DB name.
  - Replace the R2 wording with "written to public/quizsets/; commit and push to publish".
  - Update the header.
  - Before writing the result rows, check for an existing shared table component.
- [x] 4. Delete `exports/quiz.json` (and the then-empty `exports/` folder).
- [x] 5. `.claude/CLAUDE.md`:
  - Add a note on the Quiz Export / `public/quizsets/` publishing flow.
  - Add to `## Outstanding items`: an optional public `/quizsets` web page listing the sets.
- [x] 6. `npx tsc --noEmit`
- [ ] 7. User runs the export on /owner, from prod (`localprod`) for real publishing, then checks the 5 files in the `exported_data/quizsets/` folder: 4 set files plus `rs7-bridgeschool-sets.json`, matching titles and `exp_exported_at`, each under 3 MB. (Reworded in step 14; the files are no longer committed.)
- [ ] 8. User creates the Cloudflare R2 storage and uploads the 5 files. Set `QUIZ_EXPORT_R2_URL` to its public address (a code change), then confirm `<QUIZ_EXPORT_R2_URL>/rs7-bridgeschool-sets.json` opens in a browser. Tell the rs7-bridgequiz-native session:
  - the R2 base address; the list file is `rs7-bridgeschool-sets.json`, and every file name starts with `rs7-bridgeschool-`
  - the built-in set is `rs7-bridgeschool-international.json` (copy it to its `src/data/quiz.json`)
  - the sets are International / NZB Beginners / NZB Improvers / NZB Intermediate (no NZB Advanced)
  - `texp_set.sb_level` is an array, replacing `exp_audience`
  - the subject-level quiz rule (`qq_rfid` 0, `trf_reference` empty for the NZB sets)
- [x] 9. (User feedback, 2026-12-18) Rename the output field `exp_audience` to `sb_level`, the DD name of the value it holds, in every output: each set file's `texp_set`, every `sets.json` row, the action's types, helpers and results, and the /owner tab. Use the raw `sb_level` values, not `LEVELS` labels, as an **array** in `LEVELS` order, e.g. `["Intermediate", "Advanced"]` or `["Beginner"]` (agreed 2026-12-18). The `exp_version`/`exp_title`/`exp_filename`/`exp_exported_at` fields and the result-panel count names stay unchanged. Tell the native session about the change.
- [x] 10. (User testing, 2026-12-18) The /owner Quiz Export tab can't scroll: the sets list fills the screen and the Export button sits off-screen with no way to reach it. Cause: the root layout's `<body>` is `overflow-hidden flex flex-col h-dvh`, and the /owner layout adds no scroll area. Fix: in `src/app/owner/layout.tsx`, wrap `<OwnerLayout>` in `<div className='flex-1 min-h-0 overflow-y-auto'>`, so every /owner tab scrolls.
- [x] 11. (User testing, 2026-12-18) "I do not want a preview, I want an exact JSON output." Proposed:
  - Remove the per-set subject preview list (and `fetch_QuizExportSets` with its types).
  - The tab shows the intro text, the Export button and the result table.
  - After a successful export, show the exact text written to each file (`sets.json` first, then each set file) in a read-only `MyTextarea`, ready to copy.
  - `build_QuizExport` returns each file's JSON text alongside its counts.
- [x] 12. (User testing, 2026-12-18) "The file name I prefer to be called rs7-bridgeschool-???". Proposed: prefix every set file name with `rs7-bridgeschool-`, e.g. `rs7-bridgeschool-international.json`, `rs7-bridgeschool-nzb-beginners.json`, `rs7-bridgeschool-nzb-improvers.json`, `rs7-bridgeschool-nzb-intermediate.json`, via a `QUIZSETS_FILENAME_PREFIX` constant. Still to agree: whether `sets.json` also becomes `rs7-bridgeschool-sets.json`. The app fetches that name directly. Waiting for `#code`.
  - User: "naming conventions are really important". Proposed full naming pass for this change, so every name follows one pattern (old → new):
    - Files: `sets.json` → `rs7-bridgeschool-sets.json`, and each set file → `rs7-bridgeschool-<set>.json`.
    - Constants: the `QUIZ_EXPORT_` prefix for all of them, replacing the mix of `QUIZSETS_` and `QUIZ_EXPORT_`.
      - `QUIZSETS_FOLDER` → `QUIZ_EXPORT_FOLDER`
      - `QUIZSETS_LIST_FILENAME` → `QUIZ_EXPORT_LIST_FILENAME`
      - new `QUIZ_EXPORT_FILENAME_PREFIX = 'rs7-bridgeschool-'`
    - Type: `QuizExportSet` → `QuizExport_Set`, to match the other `QuizExport_*` types.
    - The folder `public/quizsets` (URL `/quizsets/`) and the JSON field names stay unchanged.
    - Agreed and implemented 2026-12-18.
- [x] 13. (User testing, 2026-12-18) Local export failed: "set NZB Beginners: 109 questions have a qq_rfid not in trf_reference". Cause, checked on local and prod: all 378 NZBridge questions have `qq_rfid = 0`, meaning they are not linked to any reference. Each NZB subject has two `trf_reference` rows, `…N` (notes) and `…Q` (questions), both PDF/webdoc and neither a video. The web app already handles this: a quiz can be by `qq_sbid` (the whole subject) as well as by `qq_rfid`. International is not affected: its only `qq_rfid = 0` questions are 19 in Points Schmoints, which is Random and excluded. Options, to be decided by the user:
  - A: a data fix (manual SQL) linking each NZB question to its subject's `…Q` reference.
  - B: export subject-level quizzes as they are, and change the native app to support them.
  - **User chose B, no data change (2026-12-18).** A subject-level quiz is a subject whose questions are not split by a reference. Proposed export changes:
    - Treat a question with `qq_rfid = 0` as part of its subject's quiz.
    - The orphan check only applies when `qq_rfid` is not 0: a linked question must still have its reference in `trf_reference`.
    - A subject with both linked and unlinked questions fails the export, naming the subject. There are none today, on local or prod.
    - At least 1 question per set still applies.
    - `trf_reference` holds only the references used by exported questions, so the NZB sets get `[]`.
    - The quiz order in the app comes from the `tsb_subject` order, which is already the quiz order. A subject with references gives one quiz per reference, in `trf_reference` order. A subject with none is one quiz, titled `sb_title`.
    - `exp_version` stays 3, because no file has been published yet.
    - Update the header and NOTES.
    - Update the note for the native session with the new rule.
    - Implemented 2026-12-18. The "not linked" value is the new named constant `QQ_RFID_NONE = 0`.
- [x] 14. (User, 2026-12-18) The user doesn't want database updates to go live only by export plus commit. Alternatives are being discussed:
  - A: a published snapshot stored in a DB table and served by an API route
  - B: a live API route that builds the JSON from the DB on each request
  - C: object storage (R2 / Vercel Blob) uploaded by the Export button
  - **User chose C (2026-12-18).** Reasons: the output is known and can be edited independently, it's controllable from local or prod, it's simple, and it needs no Postgres access. Existing R2 bucket (rs7-bridgeschool-native videos): `https://pub-13d8924a0e08436b9490bcbee03bb453.r2.dev`. Open decisions:
    - which bucket and folder
    - which upload library
    - credentials in `.env.*`
    - a guard for local vs prod
    - whether `public/quizsets/` is still written
    - whether stale files are removed from the bucket
    - the Cache-Control value
  - **User clarified (2026-12-18):** the same model as the videos. The user creates the R2 storage and uploads the files by hand, and the app stores only the reference (base URL), as rs7-bridgeschool-native does with `R2_BASE_URL`. So there is no upload code, no package, no keys and no bucket credentials. Proposed:
    - Export writes the 5 files to a local, gitignored folder for the user to drag into R2, instead of `public/quizsets/`, which is removed.
    - The read-only boxes stay.
    - A named constant holds the R2 public URL of the quizsets folder, shown on the tab.
    - The native app keeps its own base-URL constant.
    - Still to agree: the bucket or folder, and the local folder name.
  - **Agreed (2026-12-18):**
    - The user creates the R2 storage and will send its public URL later.
    - Option a, a local folder in the project: "logically where I look to check it; it exists until I delete it".
  - Changes:
    - `src/root/constants/constants_other.ts`:
      - `QUIZ_EXPORT_FOLDER` becomes `'quizsets'`, a project-root folder that holds data and is excluded from git. This supersedes the `exports/quizsets` suggestion. The `.gitignore` line becomes `/quizsets/`. The user chose root ("#code use root").
      - New `QUIZ_EXPORT_R2_URL`: the public R2 address of the uploaded files, `''` until the user sends it. The tab shows "not set yet" while it is empty.
      - Comments updated: no Vercel, upload by hand.
    - `.gitignore`: add the export folder, so it is never committed.
    - `src/ui/owner/quizExport/action.ts`:
      - Logic unchanged: it writes the 5 files to `QUIZ_EXPORT_FOLDER` and removes any other `.json` there.
      - Header and NOTES updated: the files are uploaded to R2 by hand, and the app reads them from `QUIZ_EXPORT_R2_URL`; there is no commit or deploy.
      - CHANGE HISTORY entry added.
    - `src/ui/owner/quizExport/QuizExport.tsx`: the intro text says the files go to `exports/quizsets/` (not in git) and are uploaded by hand to R2 at `QUIZ_EXPORT_R2_URL`. Header updated.
    - Delete `public/quizsets/`. It is untracked and holds only the earlier local test export.
    - `.claude/CLAUDE.md`:
      - Rewrite the Quiz Export section for the R2 flow.
      - Remove the Outstanding item for a public `/quizsets` web page, which no longer applies because the files aren't on this site.
    - Reword steps 7 and 8 as: export (from prod for real publishing), upload the 5 files to R2, confirm the list-file URL opens, then tell the native session the R2 URL, the file names, `sb_level` and the subject-level rule.
    - Implemented 2026-12-18.
- [x] 15. (User testing, 2026-12-18) "Since it is an export button, the folder should be called exported_data, and it should be referred to in the Quiz Export tab's help text." Proposed:
  - `QUIZ_EXPORT_FOLDER = 'exported_data/quizsets'`, a sub-folder, so a future export can sit beside it without its files being deleted by the "remove other .json" clean-up.
  - `.gitignore` `/quizsets/` → `/exported_data/`.
  - Help text names the folder explicitly.
  - Delete the root `quizsets/` folder if it exists.
  - Update the comments, CLAUDE.md and the plan steps that name it.
  - Agreed: `exported_data/quizsets` ("#code exported_data/quizsets"). Implemented 2026-12-18.

## Changes
### src/root/constants/constants_other.ts
- Removed `QUIZ_EXPORT_SUBJECTS`, `QUIZ_EXPORT_FILENAME`, `QUIZ_EXPORT_FOLDER` and `QUIZ_EXPORT_PATH`. They were used only by the Quiz Export files.
- Added the `QuizExportSet` type and `QUIZ_EXPORT_SETS`, holding the 4 agreed sets.
- Added `QUIZ_EXPORT_EXCLUDED_LEVELS` (`['Random']`), `QUIZ_EXPORT_MAX_BYTES` (3 MB), `QUIZ_EXPORT_VERSION` (3), `QUIZSETS_FOLDER` (`public/quizsets`) and `QUIZSETS_LIST_FILENAME` (`sets.json`), each with a comment.

### src/ui/owner/quizExport/action.ts
- v3 rewrite. `fetch_QuizExportSubjects` is replaced by `fetch_QuizExportSets`, which returns each set's subjects and `exp_audience` for the tab.
- `build_QuizExport` now works all-or-nothing:
  - Checks the set definitions: titles and file names non-empty and unique, and no clash with `sets.json`.
  - Builds every set in memory with one `exp_exported_at`.
  - Only then writes the set files and `sets.json` and removes any other `.json` in `public/quizsets/`.
  - Returns per-set results and `removedFiles`.
- New helpers:
  - `fetchSetSubjects` selects by `sb_owner`, by `sb_level` (if set) and with `sb_level NOT IN QUIZ_EXPORT_EXCLUDED_LEVELS`. Its order is `LEVELS`, then `sb_subject`.
  - `levelIndex` gives a level's position in `LEVELS`.
  - `buildAudience` builds `exp_audience` from the `LEVELS` labels of the set's exported subjects.
  - `checkSetDefinitions` validates the set definitions.
  - `buildSetFile` builds one set and checks it: at least 1 question, no orphan `qq_rfid`, size under the limit.
- References are read in `rf_ref` order, then stable-sorted into the subjects' quiz order.
- The `where` array is typed with `ColumnValuePair` from `rs7-shared/structures`.
- Header rewritten: the R2 wording is removed and a CHANGE HISTORY entry added.

### src/ui/owner/quizExport/QuizExport.tsx
- Subjects are listed by set (heading = title and file name, audience line, subjects with level and `sb_cntquestions`, set total) instead of by level.
- The result panel shows the folder and DB name, then a table with one row per set: `exp_title`, file, subjects, references, questions, size, `exp_exported_at`. Removed old files are listed in orange.
- The R2 wording is replaced by commit-and-push text.
- Header updated with a CHANGE HISTORY entry.
- Shared component check: rs7-shared exports no table component, and no other `/owner` file has a `<thead>`, so the table is a plain one written in this file.

### exports/quiz.json
- Deleted with `git rm` (the v2 export). The `exports/` folder is now gone.

### .claude/CLAUDE.md
- Added a "Quiz Export — question sets for rs7-bridgequiz-native" section under Architecture.
- Added an `## Outstanding items` section with the optional `/quizsets` web page.

### Step 9 — exp_audience → sb_level
- `src/ui/owner/quizExport/action.ts`:
  - The `exp_audience: string` field in `QuizExport_SetSubjects`, `QuizExport_SetResult` and the `texp_set` type is now `sb_level: string[]`.
  - `buildAudience` (joined `LEVELS` labels) is replaced by `buildSbLevel`. It returns the distinct raw `sb_level` values of the set's subjects in `LEVELS` order; unknown levels go after.
  - The `sets.json` rows now carry `sb_level`.
  - Header text updated and a CHANGE HISTORY entry added.
- `src/ui/owner/quizExport/QuizExport.tsx`:
  - The audience line is now `sb_level: Intermediate, Advanced` (`sbLevelText`).
  - Header text updated.
- `npx tsc --noEmit` passes again.

### Step 10 — /owner scroll
- `src/app/owner/layout.tsx`: `<OwnerLayout>` is wrapped in `<div className='flex-1 min-h-0 overflow-y-auto'>`, so every /owner tab scrolls inside the root `<body>`, which is `overflow-hidden h-dvh`. The header now has NOTES and a CHANGE HISTORY entry.

### Step 11 — exact JSON output instead of a preview
- `src/ui/owner/quizExport/action.ts`:
  - Removed `fetch_QuizExportSets` and its `QuizExport_SetSubjects` / `QuizExport_SetsResult` types.
  - Added `QuizExport_File` (`exp_filename`, `json`). `QuizExport_Result.files` holds the exact text written to each file, in write order: `sets.json` first, then each set file.
  - Helpers reordered by first use: `checkSetDefinitions`, `buildSetFile`, `fetchSetSubjects`, `levelIndex`, `buildSbLevel`.
  - Header updated.
- `src/ui/owner/quizExport/QuizExport.tsx`:
  - The subject preview and the load-on-open are removed.
  - The tab is now the intro text, the Export button, the result table, and then a heading plus a read-only rs7-shared `MyTextarea` (`h-96 w-full font-mono`) for each written file.
  - Header updated.
- `npx tsc --noEmit` passes.

### Step 12 — rs7-bridgeschool- file names and naming pass
- `src/root/constants/constants_other.ts`:
  - New `QUIZ_EXPORT_FILENAME_PREFIX = 'rs7-bridgeschool-'`. Each `QUIZ_EXPORT_SETS` `exp_filename` is built from it, e.g. `rs7-bridgeschool-international.json`.
  - `QUIZSETS_FOLDER` → `QUIZ_EXPORT_FOLDER`.
  - `QUIZSETS_LIST_FILENAME` → `QUIZ_EXPORT_LIST_FILENAME`, whose value is now `rs7-bridgeschool-sets.json`.
  - Type `QuizExportSet` → `QuizExport_Set`.
- `src/ui/owner/quizExport/action.ts`, `QuizExport.tsx`: uses renamed; comments say "the list file" instead of `sets.json`; CHANGE HISTORY entries added.
- `.claude/CLAUDE.md`: the Quiz Export section and Outstanding items use the new file names.
- `npx tsc --noEmit` passes.

### Step 13 — subject-level quizzes (qq_rfid = 0), no data change
- `src/root/constants/constants_other.ts`: new `QQ_RFID_NONE = 0`, the `qq_rfid` value meaning "not linked to a reference". No existing constant covered it; `form-validate.ts` uses an inline `> 0`, which is left untouched.
- `src/ui/owner/quizExport/action.ts`, `buildSetFile`:
  - The orphan check skips questions with `qq_rfid = QQ_RFID_NONE`.
  - New mixed-subject guard: a subject with both linked and unlinked questions fails the export, naming the subjects.
  - The header's Throws line, the main header NOTES (the quiz rule) and the CHANGE HISTORY are updated.
- Verified beforehand with a read-only scratch script on local, applying the same rules:
  - International: 10 subjects, 19 references, 368 questions, 291 KB
  - NZB Beginners: 4 subjects, 0 references, 109 questions, 55 KB
  - NZB Improvers: 3 subjects, 0 references, 37 questions, 25 KB
  - NZB Intermediate: 13 subjects, 0 references, 232 questions, 130 KB
  - No mixed subjects on local or prod.
- `npx tsc --noEmit` passes.

### Step 14 — publish via Cloudflare R2 by hand; export to the root quizsets/ folder
- `src/root/constants/constants_other.ts`:
  - `QUIZ_EXPORT_FOLDER` changed from `'public/quizsets'` to `'quizsets'` (project root).
  - New `QUIZ_EXPORT_R2_URL: string = ''`, the public R2 address the apps read, to be filled in once the storage exists.
  - Comments updated.
- `.gitignore`: `/quizsets/` added, with a comment. Confirmed with `git check-ignore`.
- `src/ui/owner/quizExport/action.ts`: logic unchanged. The header DESCRIPTION now describes uploading to R2 by hand (no commit or deploy, never served by this site), and a CHANGE HISTORY entry is added.
- `src/ui/owner/quizExport/QuizExport.tsx`:
  - The intro text says the files are written to the `quizsets` folder (not in git) and are published by uploading them to R2 at `QUIZ_EXPORT_R2_URL`, shown as "(R2 address not set yet)" while it is empty.
  - The header NOTES say the boxes show what was written locally, never R2's copy. A CHANGE HISTORY entry is added.
- `public/quizsets/` deleted. It was untracked and held only the earlier local test export.
- `.claude/CLAUDE.md`:
  - The Quiz Export section is rewritten for the root folder and the R2 flow, including the subject-level rule.
  - The Outstanding item for a `/quizsets` web page is replaced by "set `QUIZ_EXPORT_R2_URL` once the R2 storage exists".
- Plan steps 7 and 8 reworded for the R2 flow.
- `npx tsc --noEmit` passes.

### Step 15 — folder renamed to exported_data/quizsets, help text
- `src/root/constants/constants_other.ts`: `QUIZ_EXPORT_FOLDER` changed from `'quizsets'` to `'exported_data/quizsets'`.
- `.gitignore`: `/quizsets/` → `/exported_data/`. Confirmed with `git check-ignore`.
- `src/ui/owner/quizExport/action.ts`: header DESCRIPTION and CHANGE HISTORY name `exported_data/quizsets`.
- `src/ui/owner/quizExport/QuizExport.tsx`: the help text is now a short line plus three numbered steps:
  1. Export writes to `exported_data/quizsets` (not in git), shown in monospace, replacing every .json there.
  2. Check them there or in the boxes.
  3. Upload them by hand to Cloudflare R2.
  - A CHANGE HISTORY entry is added.
- `.claude/CLAUDE.md`: the Quiz Export section names `exported_data/quizsets/` and notes that other exports can sit beside it.
- There was no root `quizsets/` folder to remove.
- `npx tsc --noEmit` passes.

### Step 8 (part) — QUIZ_EXPORT_R2_URL set
- The user created the `quizsets` folder in the R2 `blob` bucket and uploaded the local export (made 2026-12-18 13:02 NZ). Fetching https://pub-13d8924a0e08436b9490bcbee03bb453.r2.dev/quizsets/rs7-bridgeschool-sets.json returned the 4 sets (992 bytes, matching local).
- `src/root/constants/constants_other.ts`: `QUIZ_EXPORT_R2_URL = 'https://pub-13d8924a0e08436b9490bcbee03bb453.r2.dev/quizsets'`. The comment notes the shared bucket and the r2.dev rate limit.
- `.claude/CLAUDE.md`:
  - The Quiz Export section shows the R2 address.
  - The Outstanding item "set `QUIZ_EXPORT_R2_URL`" is replaced by "connect a custom domain to the `blob` bucket before production".
- `npx tsc --noEmit` passes.

### Check
- `npx tsc --noEmit` passes.
- `src/proxy.ts`'s matcher skips paths that contain a dot, so `/quizsets/*.json` is public with no session needed.

## Testing
- [ ] Open /owner, Quiz Export tab. Confirm the page scrolls, and the help text shows the numbered steps, naming the `exported_data/quizsets` folder (not in git) and the R2 address https://pub-13d8924a0e08436b9490bcbee03bb453.r2.dev/quizsets.
- [ ] Check the other /owner tabs (Logging, Cache, Session Storage) still look and scroll as before.
- [ ] Click Export. Confirm it succeeds; the result line says "Wrote exported_data/quizsets from database …", naming the database you are on; and the table shows 4 rows: International 10/19/368, NZB Beginners 4/0/109, NZB Improvers 3/0/37, NZB Intermediate 13/0/232 (subjects/references/questions on local), each well under 3 MB, with the same `exp_exported_at`.
- [ ] Confirm `exported_data/quizsets/` (next to `src/`) holds the 5 files: `rs7-bridgeschool-sets.json`, `rs7-bridgeschool-international.json`, `rs7-bridgeschool-nzb-beginners.json`, `rs7-bridgeschool-nzb-improvers.json`, `rs7-bridgeschool-nzb-intermediate.json`.
- [ ] Confirm `public/` has no `quizsets` folder, and that `git status` does not list `exported_data/`.
- [ ] Below the table, confirm 5 read-only boxes headed `exported_data/quizsets/…`, with the same content as the files on disk.
- [ ] In the `rs7-bridgeschool-sets.json` box, confirm 4 `texp_set` rows with `exp_version` 3, `exp_title`, `sb_level` (array), `exp_exported_at` and `exp_filename`, matching each set file's `texp_set`.
- [ ] In the `rs7-bridgeschool-international.json` box, confirm:
  - `sb_level` is `["Intermediate", "Advanced"]`
  - there are no Random subjects and no 0-question subjects (Doubles, Minor Suit Structure)
  - `trf_reference` starts with the Intermediate subjects' videos
  - `qq_ans` and null values look as stored
- [ ] In an NZB box (e.g. `rs7-bridgeschool-nzb-improvers.json`), confirm `trf_reference` is `[]`, `tsb_subject` lists only subjects with questions (NZBIMP01–03), and every question has `qq_rfid` 0.
- [ ] Put a dummy `old.json` in `exported_data/quizsets/` and export again. Confirm it is removed and listed as "Removed old files".
- [ ] Put a dummy file in `exported_data/` itself (outside `quizsets`) and export again. Confirm it is left alone.
- [ ] Open https://pub-13d8924a0e08436b9490bcbee03bb453.r2.dev/quizsets/rs7-bridgeschool-sets.json and one set file, and confirm they match the files you uploaded.
