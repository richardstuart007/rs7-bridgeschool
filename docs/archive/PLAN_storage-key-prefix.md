# PLAN_storage-key-prefix — rs7-bridgeschool

## Title
Prefix browser storage keys with rs7_

Standing rule (user, 2026-12-14): every key this app writes to browser storage (localStorage,
sessionStorage, cookies) must start with `rs7_`, so they can be found easily. Keys written by
rs7-shared helpers (`rs7_shr_...`) are already prefixed and are left alone.

## Old → new keys (to agree before #code)

| # | Where | Storage | Old key | New key | Status |
|---|---|---|---|---|---|
| 1 | src/app/admin/maint/linkcheck/page.tsx:18 (`STORAGE_KEY`) | localStorage | `linkcheck-status` | `rs7_bs_linkcheck_status` | proposed by user |
| 2 | src/root/constants/constants_other.ts:1 (`COOKIE_NAME`) | cookie (httpOnly, holds `co_ssid`) | `BridgeCookie` | `rs7_bs_bridge_cookie` | agreed 2026-12-14 (user: "all local storage needs to be named RS7_") — signs every user out once |

Case: lowercase `rs7_`, matching rs7-shared's `SessionStorageKeyPrefix = 'rs7_'` and the existing
`rs7_shr_` keys (user wrote "RS7_" in chat; lowercase assumed — confirm).

Not changed: NextAuth's own cookies (`authjs.*`, written by next-auth, not by this code);
rs7-shared's `rs7_shr_*` sessionStorage keys.

## Decisions to agree
- **Prefix constant name:** `STORAGE_PREFIX` (user's proposal). rs7-bridge-tracker and next-bridge
  call theirs `SESSION_STORAGE_PREFIX`; mirroring that name would read wrongly here, since this
  project's keys are localStorage/cookie, not sessionStorage. Recommend `STORAGE_PREFIX`.
- **Project code:** `bs_`. No other project uses it (`br_` is taken by bridge-tracker/next-bridge).
- **File:** src/root/constants/constants_other.ts. It already holds `COOKIE_NAME`. No prefix
  constant exists anywhere in this project yet.
- **Where `STORAGE_KEY` lives:** keep it local in linkcheck/page.tsx. It is used by one page only,
  and bridge-tracker keeps its page-specific keys local (`HomePageClient.tsx` `SESSION_KEY`) too.
- **Cookie (row 2):** rename — agreed. Every signed-in user's `BridgeCookie` is ignored once and
  they must sign in again; the old cookie stays in browsers until it expires.

## Plan
- [x] Agree the old → new table and the decisions above
- [x] constants_other.ts: `import { SessionStorageKeyPrefix } from 'rs7-shared/constants'` and add
      `export const STORAGE_PREFIX = `${SessionStorageKeyPrefix}bs_`` with a comment block
- [x] linkcheck/page.tsx: `STORAGE_KEY` becomes `${STORAGE_PREFIX}linkcheck_status`; update the
      header NOTES if they name the key
- [x] constants_other.ts: `COOKIE_NAME` becomes `${STORAGE_PREFIX}bridge_cookie`
- [x] npx tsc --noEmit

Side effect accepted: the link checker's saved ticks are lost once, the first time after the change.

## Changes
### src/root/constants/constants_other.ts
- Added `STORAGE_PREFIX` = `${SessionStorageKeyPrefix}bs_` (rs7_bs_), imported from
  rs7-shared/constants (no imports of its own, so safe in middleware and client code)
- `COOKIE_NAME` changed from 'BridgeCookie' to `${STORAGE_PREFIX}bridge_cookie`
  (rs7_bs_bridge_cookie); every signed-in user is signed out once

### src/app/admin/maint/linkcheck/page.tsx
- `STORAGE_KEY` changed from 'linkcheck-status' to `${STORAGE_PREFIX}linkcheck_status`
  (rs7_bs_linkcheck_status); kept local to the page
- Header: added 3) CHANGE HISTORY entry for the rename

### Verification
- npx tsc --noEmit passes

## Testing
- [ ] Open the app: if you were signed in, you are sent to sign in again (old BridgeCookie no longer read)
- [ ] Sign in; in DevTools > Application > Cookies, confirm the cookie rs7_bs_bridge_cookie exists and /dashboard loads
- [ ] Sign out; confirm rs7_bs_bridge_cookie is removed and /dashboard redirects to login
- [ ] Open /admin/maint/linkcheck, mark a link OK; in DevTools > Application > Local Storage confirm the key rs7_bs_linkcheck_status
- [ ] Reload the link check page; the tick is still there. Press Reset; the key is removed
- [ ] Optional: delete the old BridgeCookie cookie and linkcheck-status localStorage key by hand
