# PLAN_vercel-domain-redirects — rs7-bridgeschool

## Title
vercel-domain-redirects — redirect the old bridgeschool domains to rs7-bridgeschool.vercel.app (in next.config.mjs — Vercel domain redirects need Pro)

## Plan
- [x] 1) User: in Vercel → rs7-bridgeschool → Settings → Domains, make sure these four old domains are attached to this project as plain domains (no redirect setting — that needs Pro). If one is attached to another Vercel project, remove it there first.
  - next-bridgeschool.vercel.app
  - nextjs-bridgeschool.vercel.app
  - nextjs14-bridgeschool.vercel.app
  - nextjs15-bridgeschool.vercel.app
  - Result (2026-12-10): all four attached. nextjs-, nextjs14-, nextjs15-bridgeschool.vercel.app on Production; next-bridgeschool.vercel.app already has a Vercel domain redirect 307 → rs7-bridgeschool.vercel.app (handled at Vercel's edge, before the app runs)
- [x] 2) next.config.mjs redirects(): keep the existing one-block-per-host style; change the three existing destinations from https://next-bridgeschool.vercel.app/:path* to https://rs7-bridgeschool.vercel.app/:path* (permanent: true, 308). NO fourth block for next-bridgeschool.vercel.app — Vercel's 307 already handles it and a code rule would never be reached. npx tsc --noEmit + npm run build
- [x] 3) .claude/CLAUDE.md "## Production": add a line — the four old domains are attached to the Vercel project; next-bridgeschool.vercel.app redirects via Vercel's domain setting (307), the three nextjs* domains via next.config.mjs redirects() (308) — new Vercel domain redirects need Pro
- [ ] 4) Commit + push (deploys), then user tests: each of the four old URLs (one with a path, e.g. /login) lands on rs7-bridgeschool.vercel.app at the same path; rs7-bridgeschool.vercel.app itself does not redirect

## Changes
### Vercel (user)
- Step 1: all four old domains already attached to rs7-bridgeschool; next-bridgeschool.vercel.app already had a Vercel 307 → rs7-bridgeschool.vercel.app

### next.config.mjs
- redirects(): destination of the three nextjs* host rules changed from https://next-bridgeschool.vercel.app/:path* to https://rs7-bridgeschool.vercel.app/:path* — one hop instead of two, no dependence on the old domain's Vercel redirect. Still permanent (308). No rule added for next-bridgeschool.vercel.app (Vercel handles it first)
- npx tsc --noEmit and npm run build pass

### .claude/CLAUDE.md
- "## Production": added "Old domains" line — which redirect via Vercel (307) and which via next.config.mjs (308); new Vercel domain redirects need Pro

### Deploy (step 4)
- Commit ce109a9 "Redirect old nextjs* domains straight to rs7-bridgeschool.vercel.app" (next.config.mjs + .claude/CLAUDE.md) pushed to main to deploy; plan file left for #commit

## Testing
- [ ] After this change is deployed: https://nextjs-bridgeschool.vercel.app/login lands on https://rs7-bridgeschool.vercel.app/login
- [ ] https://nextjs14-bridgeschool.vercel.app and https://nextjs15-bridgeschool.vercel.app land on https://rs7-bridgeschool.vercel.app
- [ ] https://next-bridgeschool.vercel.app/login lands on https://rs7-bridgeschool.vercel.app/login (Vercel's 307 — works already)
- [ ] https://rs7-bridgeschool.vercel.app itself loads normally, no redirect loop
- [ ] Optional: browser DevTools → Network on a nextjs* URL shows a single 308 straight to rs7 (not 308 then 307)
