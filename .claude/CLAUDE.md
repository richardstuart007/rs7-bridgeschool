# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
# Type check (no test suite exists)
npx tsc --noEmit

# Format
npm run prettier

# Check formatting
npm run prettier:check

# Development — two environments, each copies a different .env file
npm run locallocal   # port 4030, local DB
npm run localprod    # port 4032, prod DB

# Build / start
npm run build
npm run start
```

No test runner is configured. Use `npx tsc --noEmit` to verify correctness after changes.

## Architecture

### Stack
- Next.js App Router (React 19, TypeScript strict mode)
- Neon/Postgres database via `rs7-shared` package
- NextAuth v5 (beta) with Credentials, GitHub, and Google providers
- Tailwind CSS, Chart.js, Zod validation

### `rs7-shared` package
A private shared package (`github:richardstuart007/rs7-shared`) that provides all direct DB access. This repo never calls the DB directly — it always goes through these imports:
- `table_fetch`, `fetchFiltered`, `fetchTotalPages` — reads
- `table_write`, `table_update`, `table_delete`, `table_check` — writes
- `write_Logging` — application logging to DB (use `lg_severity: 'E'` for errors, `'I'` for info)
- `cache_get`, `cache_set`, `cache_clearUser` — per-user server-side cache (cache key = SQL string)
- `sql` from `rs7-shared/db` — low-level query access; used only in `fetch_SessionInfo` for joins not covered by the table helpers
- UI components: `MyButton`, `MyInput`, `MyDropdown`, `MyTextarea`, `MyConfirmDialog`, `MyPagination`
- `Filter` type from `rs7-shared/structures` — used to build `fetchFiltered` calls

### Authentication & Session
- `src/root/auth.ts` — NextAuth config; exports `auth`, `signIn`, `signOut`
- `src/proxy.ts` — Next.js middleware; protects `/dashboard` and `/admin` routes by checking the `co_ssid` session cookie, not the NextAuth session
- `src/lib/cookie/` — cookie read/write/delete for `co_ssid`
- `src/lib/dataAuth/` — sign-in logic, guest user setup
- `src/lib/authServer_au_ssid.ts` — server helper; reads `au_ssid` from the NextAuth session token
- `src/context/UserContext.tsx` — client-side React context holding `structure_ContextInfo` (`cx_ssid`, `cx_usid`, `cx_dbName`, `cx_shrink`, `cx_detail`)

### Session info fetch & cache
`src/lib/tables/tableSpecific/fetch_SessionInfo.ts` is the standard way to get the current user's DB session row. It:
1. Reads `co_ssid` via `getAuthServer_au_ssid()`
2. Checks `cache_get` — logs `CACHE_HIT`
3. On miss, joins `tss_sessions` + `tus_users`, logs `CACHE_MISS` then `CACHE_SAV`
4. Returns `structure_SessionsInfo`

Cache is cleared per-user via `src/lib/tables/cache/userCache_purge.ts` (wraps `cache_clearUser`). Call this after any user record update.

### Route structure
| Prefix | Access |
|---|---|
| `/` | Public |
| `/login`, `/register` | Public (redirect to dashboard if logged in) |
| `/dashboard/*` | Requires session cookie |
| `/admin/*` | Requires session cookie |

Routes are defined as constants in `src/root/constants/constants_validroutes.ts`.

### Admin module pattern
Every subject under `src/ui/admin/<subject>/` follows this file structure:

| File | Exports | Role |
|---|---|---|
| `form-action.ts` | `Action` (server action), `StateSetup` type | Form submission handler |
| `form-validate.ts` | subject-specific validate fn | Business rule validation |
| `form.tsx` | default `Form` | Form component (`'use client'`) |
| `formPopup.tsx` | default `FormPopup` | Modal wrapper around `Form` |
| `table.tsx` | default `Table` | Paginated data table (`'use client'`) |

Server actions always use `write_Logging` (not `console.error`) for errors. Log messages include both a consequence string and `(error as Error).message`.

Before any delete, use `table_check` to verify no FK references exist in dependent tables. If found, surface the message to the user rather than proceeding.

### Table components
All tables use `ROWS_PER_PAGE = 50` from `src/lib/tableUtils.ts` for pagination. Filters are built as `Filter[]` (from `rs7-shared/structures`) and passed to `fetchFiltered`. Tables always pass `skipCache: true` on admin maintenance fetches.

### Dashboard quiz flow
`src/ui/dashboard/quiz/QuizServer.tsx` (server component) fetches questions and session settings, then passes them to `QuizClient.tsx` (client component). The split keeps DB access server-side while the interactive quiz runs client-side.

### Data & types
- `src/lib/tables/definitions.ts` — DB row types (`table_Reference`, `table_Subject`, `table_Questions`, `table_Users`, `table_Sessions`, `table_Usershistory`, etc.)
- `src/lib/tables/structures.ts` — non-row types (`structure_ContextInfo`, `structure_SessionsInfo`, `ColumnValuePair`, `TableColumnValuePairs`, etc.)
- `src/lib/tables/tableSpecific/` — narrow DB helpers (fetch a single value, update a count, etc.)
- Table names follow the pattern `t<prefix>_<name>` (e.g. `tsb_subject`, `trf_reference`)
- Column names are prefixed with the table prefix (e.g. `sb_owner`, `rf_rfid`)

### DB copy / backup tools
`src/lib/copytables/envs.ts` — defines the three environments (`Local-Local`, `Local-Dev`, `Local-Prod`) used by the admin copy/backup UI.
`src/lib/copytables/tables.ts` — splits tables into `basetables` (reference/content data) and `transtables` (user/transactional data).
These are consumed by `CopyTable` and `BackupTable` components imported from `rs7-shared`.

### MyButton height on tablet/desktop

`MyButton`'s default class includes `md:h-8`, which overrides any bare `h-*` value in `overrideClass` at the `md` breakpoint. Whenever a custom height is set on `MyButton`, always include the matching `md:h-*` variant in `overrideClass` to prevent the default from winning on tablet and desktop:

```tsx
overrideClass='h-16 md:h-16 w-16 ...'
```

Without `md:h-16`, the button will render correctly on mobile but collapse to 32px on iPad/desktop.

### Quiz Export — question sets for rs7-bridgequiz-native
The /owner "Quiz Export" tab (`src/ui/owner/quizExport/`, dev-only) writes version 3 set files to `exported_data/quizsets/`. That folder is data, not code: `/exported_data/` is git-ignored and outside `public/`, so this site never serves it. Other exports can sit beside it in `exported_data/`, since each export only clears its own folder.
- One file per `QUIZ_EXPORT_SETS` entry. The entries live in `constants_other.ts`. Each set is a `sb_owner` plus an optional `sb_level`, and `QUIZ_EXPORT_EXCLUDED_LEVELS` levels are never exported.
- `rs7-bridgeschool-sets.json` lists the sets. Every file name starts with `QUIZ_EXPORT_FILENAME_PREFIX` (`rs7-bridgeschool-`).
- Questions with `qq_rfid = QQ_RFID_NONE` (0) form a subject-level quiz. A subject mixing linked and unlinked questions fails the export.

Each run overwrites every `.json` file in `exported_data/quizsets/` and removes the rest. **Publishing:**
1. Export, from prod for real publishing.
2. Upload the files by hand to Cloudflare R2 at `QUIZ_EXPORT_R2_URL`: https://pub-13d8924a0e08436b9490bcbee03bb453.r2.dev/quizsets, the `quizsets` folder of the `blob` bucket, shared with the native app's videos.

Apps read the files only from R2. There is no commit or deploy, and nothing is read from the database when a phone downloads. The app's built-in set is `exported_data/quizsets/rs7-bridgeschool-international.json`, which the native project copies into its own `src/data/quiz.json`. Keep `exp_title` and `exp_filename` stable: the app replaces an older copy on the phone by title.

### Environment
Two `.env` variants exist (`.env.locallocal`, `.env.localprod`) — the former `localdev` environment no longer exists. The dev scripts copy the right one to `.env` before starting. Required variables: `POSTGRES_URL`, `AUTH_SECRET`, `GITHUB_CLIENT_ID/SECRET`, `GOOGLE_CLIENT_ID/SECRET`, `GUEST_*_EMAIL/PASSWORD`.

## Production

- **Vercel project:** `rs7-bridgeschool` — https://rs7-bridgeschool.vercel.app. Relinked 2026-12-10 from the old repo `richardstuart007/next-bridgeschool` (same Vercel project, so domain and env vars carried over). Production branch `main`; every push to `main` deploys.
- **GitHub repo:** `richardstuart007/rs7-bridgeschool` (public). `rs7-shared` installs from the public `github:richardstuart007/rs7-shared`, no token needed.
- **Database:** Neon, host `ep-dry-dew-a48su4hd-pooler.us-east-1.aws.neon.tech`, database `verceldb`. Created through Vercel's Storage integration, which manages its env vars in Vercel — leave them alone. Shared with the old bridgeschool app (which no longer deploys). `.env.localprod` points at the same database.
- **Old domains:** `next-bridgeschool.vercel.app`, `nextjs-bridgeschool.vercel.app`, `nextjs14-bridgeschool.vercel.app`, `nextjs15-bridgeschool.vercel.app` are all attached to the Vercel project. `next-bridgeschool.vercel.app` redirects to rs7-bridgeschool.vercel.app via Vercel's domain setting (307); the three `nextjs*` domains via `redirects()` in `next.config.mjs` (308). New Vercel domain redirects need Pro, so further ones go in `next.config.mjs`.
- **Crons:** none (no `vercel.json`).
- **Sign-in:** next-auth with GitHub, Google, Facebook (OAuth callback URLs are for the live domain) plus guest accounts. `trustHost: true` in `src/root/auth.ts`.
- **Production env vars (names only):** `POSTGRES_URL`, `POSTGRES_DATABASE_LOCATION`, `NEXT_PUBLIC_APPENV_DBHANDLER` (`VERCEL_PG`), `NEXT_PUBLIC_APPENV_ISDEV`, `NEXT_PUBLIC_APPENV_LOG_I`, `AUTH_SECRET`, `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `FACEBOOK_CLIENT_ID`, `FACEBOOK_CLIENT_SECRET`, `GUEST_RICHARD_EMAIL`, `GUEST_RICHARD_PASSWORD`, `GUEST_NZBRIDGE_EMAIL`, `GUEST_NZBRIDGE_PASSWORD`.
- **Local-only:** `NEXTAUTH_URL` (localhost; not needed in Vercel because of `trustHost`). Optional, unset everywhere: `NEXT_PUBLIC_APPENV_LOG_D` (debug logging), `CUSTOM_ENV` (passed through by next.config.mjs, unused). System: `NODE_ENV`.

## Outstanding items

- Connect a custom domain to the R2 `blob` bucket before production (r2.dev is rate-limited), then update `QUIZ_EXPORT_R2_URL` and the native apps' own R2 base-URL constants (from PLAN_quizsets-v3, 2026-12-18).
