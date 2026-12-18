# PLAN_maintenance-linking-fixes — rs7-bridgeschool

## Title
Fix the maintenance linking bugs, reference required

## Plan
- [x] Question form ([form.tsx](../../src/ui/admin/questions/detail/form.tsx)) — Reference
      `MySelectTable` gets `includeBlank={true}`, so a new question shows a blank choice until the
      editor picks a reference (today the first reference is pre-shown, and posted, without the
      editor choosing it). A subject with no references still posts 0, which validation now rejects
- [x] Question validation ([form-validate.ts](../../src/ui/admin/questions/detail/form-validate.ts))
      — a reference is required: `qq_rfid = QQ_RFID_NONE` (0) is rejected with an error on the
      Reference field; the existence check also requires the reference to belong to the question's
      subject (`rf_sbid = qq_sbid`), so the validate record gains `qq_sbid`
- [x] Question action ([form-action.ts](../../src/ui/admin/questions/detail/form-action.ts)) —
      on update, read the question's current `qq_rfid` before saving; if it changed, recount
      `rf_cntquestions` for both the old and the new reference (add path already recounts)
- [x] Reference delete ([reference/table.tsx](../../src/ui/admin/reference/table.tsx)) — before
      deleting, `table_check` `tqq_questions` for `qq_rfid = rf_rfid`; if any exist, show the
      message and don't delete (same pattern as the subject delete)
- [x] `fetch_OwnerSubject(owner, subject, caller)` argument order (agreed 2026-12-19, found during
      #code) — question form passes `(functionName, owner, subject)`, so a new question's
      `qq_sbid` stays 0 and its Reference list is empty (every new question saved unlinked — the
      most likely cause of the 378 unlinked NZB questions); reference form-action does the same,
      so `row` is null and every reference add/edit throws. Fix both calls; the reference action
      reports "subject not found" when `row` is null instead of crashing
- [x] Conventions check (headers + CHANGE HISTORY, 3-line comments, no calculation in JSX);
      npx tsc --noEmit

- [x] Question form stuck on "Loading...." (raised 2026-12-19 during testing) — Admin → Questions
      → Add with the page's Owner/Subject filters blank opens the form with an empty owner/subject;
      `getSubject` returns early without `setLoading(false)`, so the form never renders. Fix: set
      loading false on that early return, so the Owner/Subject dropdowns show

- [x] Answers popup heading shows the question text (`qq_detail`) next to the question number
      (raised 2026-12-19 during testing; agreed: Answers popup only, no shared component — Hands and
      Bidding stay as they are). In `answers/form.tsx` the "ID: {qq_qqid}" line becomes
      "ID: {qq_qqid} — {qq_detail}", full text wrapped (newlines kept), nothing truncated

## Not in this plan
- The quiz export keeps accepting `qq_rfid = 0` (subject-level quizzes); only maintenance now
  requires a reference.
- `MySelectTable` (rs7-shared): with `includeBlank` false and 2+ options, when the state value
  matches no option the browser shows (and the form posts) the first option while the caller's
  state keeps the old value. Being fixed in rs7-shared (first option selected by default); this
  project picks it up when rs7-shared is reinstalled.

## Changes
### src/ui/admin/questions/detail/form.tsx
- Reference `MySelectTable` now `includeBlank={true}`; `qq_rfid` state starts as `''` (the blank
  entry) instead of 0 when the question has no reference.
- `fetch_OwnerSubject` called as `(owner, subject, functionName)` — a new question's `qq_sbid` is
  now found, so its Reference list shows that subject's references.
- CHANGE HISTORY lines added.

### src/ui/admin/questions/detail/form-validate.ts
- Record gains `qq_sbid`. `qq_rfid = QQ_RFID_NONE` → "Choose a reference". Otherwise the
  `trf_reference` check matches `rf_rfid` and `rf_sbid = qq_sbid` → "Reference must belong to the
  question's subject". CHANGE HISTORY added.

### src/ui/admin/questions/detail/form-action.ts
- Subject read on the server (`fetch_OwnerSubject(qq_owner, qq_subject, functionName)`) before
  validation, for add and update; "Subject not found" returned if missing. The add path reuses it
  (its own subject fetch removed).
- Update path reads the current `qq_rfid` (`table_fetch`, skipCache) and, when it changes,
  recounts `rf_cntquestions` for the old and new reference. CHANGE HISTORY added.

### src/ui/admin/reference/table.tsx
- Delete runs `table_check` on `tqq_questions` (`qq_rfid = rf_rfid`) first; if questions exist it
  shows the message (cleared after 5 s) and doesn't delete — same pattern as the subject delete.
  New `message` state and a message line under the confirm dialog (`showMessage` computed above
  the return). CHANGE HISTORY added.

### src/ui/admin/reference/form-action.ts
- `fetch_OwnerSubject` called as `(rf_owner, rf_subject, functionName)`; a missing subject returns
  "Subject not found" instead of throwing. CHANGE HISTORY added.

### Checks
- No other component renders these shapes; the delete check mirrors `subject/table.tsx`.
- npx tsc --noEmit passes.

### src/ui/admin/questions/detail/form.tsx (loading fix)
- `getSubject`'s early return (owner or subject blank) now calls `setLoading(false)`, so a form
  opened with blank Owner/Subject filters shows its Owner/Subject dropdowns instead of staying on
  "Loading....". CHANGE HISTORY line added. npx tsc --noEmit passes.

### src/ui/admin/questions/answers/form.tsx
- Heading label shows `idHeading` — "ID: {qq_qqid} — {qq_detail}" (just "ID: {qq_qqid}" when the
  question has no text), computed above the return; the label gets `whitespace-pre-wrap` so the
  full question wraps with its line breaks. CHANGE HISTORY added. npx tsc --noEmit passes.

## Testing
- [ ] Admin → References: add a new reference to any subject — it saves (before this it failed
      with "Database Error: Failed to Update.")
- [ ] Admin → References: edit an existing reference's description — it saves
- [ ] Admin → Questions: add a question to a subject with 2+ references — the Reference dropdown
      lists that subject's references and starts blank
- [ ] Save it without choosing a reference — "Choose a reference" shows under Reference, nothing
      is saved
- [ ] Choose a reference and save — the question is saved with that qq_rfid, and that reference's
      question count goes up by 1
- [ ] Add a question to a subject with exactly 1 reference — that reference is shown and used
      without choosing
- [ ] Edit a question and move it to the subject's other reference — the old reference's count
      goes down by 1 and the new one's goes up by 1
- [ ] Admin → References: delete a reference that has questions — it is not deleted and a red
      message appears under the table
- [ ] Delete a reference with no questions — it is deleted
- [ ] Admin → Questions with the Owner and Subject filters blank → Add: the form opens (no endless
      "Loading...."), Owner shows the first owner, the Subject dropdown appears with the first
      subject, and the Reference dropdown lists that subject's references, starting blank
- [ ] Admin → Questions → Answers on a question: the heading reads "ID: <number> — <question>",
      with a long question wrapped in full and its line breaks kept
- [ ] Change Owner in that form — Subject switches to the new owner's first subject and Reference
      to its references
