# PLAN_rs7-production — rs7-bridgeschool

## Title
rs7-production — move rs7-bridgeschool onto its own production (relink Vercel project, keep Neon verceldb)

## Plan
- [x] P2) Ready check
  - Commit and push the .eslintrc.json deletion ("Remove .eslintrc.json - ESLint not used in rs7"); confirm git status clean and main not ahead/behind
  - Table of every env var the code reads (src, scripts, auth.ts, next.config.mjs, node_modules/rs7-shared/src, plus next-auth's own) vs .env.localprod — flag read-but-missing and present-but-never-read
  - Remove never-read vars from .env.localprod (at least POSTGRES_USER, POSTGRES_PASSWORD, POSTGRES_HOST, POSTGRES_DATABASE)
- [x] P3) Production database — KEEP verceldb
  - Confirm POSTGRES_URL in .env.localprod points at verceldb (host + database name only)
  - Read-only SELECT: connects and lists its tables
- [x] P4) Vercel — relink
  - STOP: user disconnects next-bridgeschool and connects richardstuart007/rs7-bridgeschool (production branch main) in Vercel → Settings → Git
  - Give the env var names Production must have; user checks them; POSTGRES_URL host + database match .env.localprod
- [x] P5) Crons — none (no vercel.json). Nothing to do.
- [x] P6) First deployment
  - git commit --allow-empty -m "Trigger first rs7 production deployment" ; git push
  - User watches Vercel → Deployments until Ready (ask for build log if it fails)
- [x] P7) Test production — STOP, user checks:
  - rs7-bridgeschool.vercel.app loads, styled
  - pages show production data
  - sign in with GitHub, Google, Facebook, and a guest account
  - deployment source is richardstuart007/rs7-bridgeschool, not next-bridgeschool
- [x] P8) Record it — .claude/CLAUDE.md "## Production" section (Vercel project + URL, GitHub repo, Neon host + database name via Vercel Storage, no crons, production env var NAMES and which are local-only)
- [x] P9) #commit — STOP: run secrets check and report, wait for user to type #commit
  git check-ignore .env .env.locallocal .env.localprod
  git status --short

## Testing
- [ ] rs7-bridgeschool.vercel.app loads, styled, with production data
- [ ] Sign in with GitHub, Google, Facebook and a guest account
- [ ] Vercel deployment source is richardstuart007/rs7-bridgeschool
- [ ] .claude/CLAUDE.md "## Production" section reads correctly and contains no secrets

## Changes
### .eslintrc.json
- P2: deletion committed and pushed (577e054 "Remove .eslintrc.json - ESLint not used in rs7"); main level with origin

### .env.localprod
- P2: removed POSTGRES_USER, POSTGRES_PASSWORD, POSTGRES_HOST, POSTGRES_DATABASE — never read by the code or rs7-shared

### Env var audit (P2)
- Read and present: POSTGRES_URL, POSTGRES_DATABASE_LOCATION, NEXT_PUBLIC_APPENV_ISDEV, NEXT_PUBLIC_APPENV_DBHANDLER, NEXT_PUBLIC_APPENV_LOG_I, AUTH_SECRET, NEXTAUTH_URL (local only), GITHUB/GOOGLE/FACEBOOK_CLIENT_ID/SECRET, GUEST_RICHARD/NZBRIDGE_EMAIL/PASSWORD
- Read but missing: CUSTOM_ENV (next.config.mjs passes it through; nothing uses it), NEXT_PUBLIC_APPENV_LOG_D (rs7-shared write_logging; unset = debug logging off) — both harmless
- System only: NODE_ENV, PATH

### Vercel (P4–P6)
- P4: user relinked Vercel project rs7-bridgeschool from next-bridgeschool to richardstuart007/rs7-bridgeschool (production branch main)
- P5: no vercel.json, no crons
- P6: empty commit 8f3782a "Trigger first rs7 production deployment" pushed to main

### Production test (P7)
- User confirmed: site loads styled, production data shows, GitHub / Google / Facebook / guest sign-in all work, deployment source is rs7-bridgeschool

### .claude/CLAUDE.md
- P8: added "## Production" section — Vercel project + URL, GitHub repo, Neon host + database (via Vercel Storage), no crons, production env var names, local-only vars

### Secrets check (P9)
- git check-ignore: .env, .env.locallocal, .env.localprod all ignored
- git status --short: only .claude/CLAUDE.md (modified) and docs/plans/ (new) — no env files

### Production database (P3)
- POSTGRES_URL → host ep-dry-dew-a48su4hd-pooler.us-east-1.aws.neon.tech, database verceldb; connected, 14 public tables (tdb_database, ths_history, tow_owner, tqq_questions, trf_reference, trt_reftype, tsb_subject, tss_sessions, tuf_friends, tuo_usersowner, tup_userspwd, tus_users, twh_who, xlg_logging)
