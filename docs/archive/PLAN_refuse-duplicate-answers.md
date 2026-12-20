# PLAN_refuse-duplicate-answers — rs7-bridgeschool

## Title
Answers popup: refuse duplicates and always store PASS. Bidding popup: follow the real auction rules

## Plan
### Answers popup — `src/ui/admin/questions/answers/form-action.ts`
- [x] Before saving, refuse a question that has the same answer twice, with the message "Duplicate answer: 2D" shown under the answers like the existing errors. Nothing is saved
  - Blank answer rows are ignored
  - Capitals and leading or trailing spaces are ignored when comparing
- [x] An answer that is only the word pass, in any capitals or with spaces around it, is saved as `PASS`. Longer answers such as "Pass, you like clubs" and all other answers are saved as typed

### Bidding popup — `src/ui/admin/questions/bidding/form-action.ts`
The list of allowed bids is already right (1C to 7NT, PASS, X, XX, ?) and stays as it is. Only the order rules change:
- [x] Three passes end the auction only after a bid has been made. With no bid yet, the fourth player can still bid, and four passes are allowed (passed out)
- [x] Up to three blanks are allowed at the start, for a dealer other than North. A blank in the middle is still refused
- [x] X is allowed only when the last call other than PASS is a bid by the other side
- [x] XX is allowed only when the last call other than PASS is an X by the other side
- [x] `?` must be the last entry

### Quiz display — `src/ui/dashboard/quiz-question/bidding.tsx`
- [x] Show XX as "XX". It is cut to its first character now, so a redouble appears as "X" (15 questions on local)

### Finish
- [x] Add the changes to the change history in the headers of the files changed
- [x] Run `npx tsc --noEmit`
- [x] User runs the SQL given in chat on local: back up `tqq_questions` to `bk9_tqq_questions`, then change the 145 "Pass", "pass" and "Pass " answers to `PASS`

## Changes
### src/root/constants/constants_other.ts
- New `BID_PASS` constant, so both popups use one value for a pass

### src/ui/admin/questions/answers/form-action.ts
- The same answer twice is refused, ignoring capitals and outer spaces
- An answer that is only the word pass is saved as `PASS`

### src/ui/admin/questions/bidding/form-action.ts
- Three passes end the auction only after a bid, four when nobody has bid
- Up to three blanks allowed at the start, for a dealer other than North
- X and XX allowed only over the other side's bid or X
- Nothing allowed after `?`

### src/ui/admin/questions/bidding/form.tsx
- Uses `BID_PASS` when P is typed

### src/ui/dashboard/quiz-question/bidding.tsx
- A redouble shows as XX instead of X

### Checks
- `npx tsc --noEmit` passed
- The new checks gave the right result on 27 made-up auctions, and accept all 693 auctions and all 781 questions' answers on local

## Testing
- [ ] Answers popup: enter the same answer twice (2D and 2d). It shows "Duplicate answer: 2d" and doesn't save
- [ ] Answers popup: enter "pass" and save. Reopen it and the answer is PASS
- [ ] Bidding popup: PASS PASS PASS 1NT saves
- [ ] Bidding popup: leave North blank and start with East 1H. It saves, and reopens with North still blank
- [ ] Bidding popup: 1H PASS X is refused with "No bid to double"
- [ ] Bidding popup: 1H XX is refused with "No X to redouble"
- [ ] Bidding popup: 1H ? 2H is refused with "No bids after ?"
- [ ] Quiz: a question with a redouble in the bidding shows XX
