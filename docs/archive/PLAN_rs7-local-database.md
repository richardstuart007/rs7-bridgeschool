# PLAN_rs7-local-database — rs7-bridgeschool

## Title
Point the local environment at the new rs7 local database

## Plan
- [x] 1. User creates the local database `rs7_bridgeschool` in pgAdmin as a copy of `local_bridgeschool`:
  CREATE DATABASE rs7_bridgeschool TEMPLATE local_bridgeschool;
- [x] 2. Verify (read-only, local) that `rs7_bridgeschool` has the same tables and row counts as `local_bridgeschool`
- [x] 3. `.env.locallocal` line 4 — POSTGRES_URL database `local_bridgeschool` → `rs7_bridgeschool`
- [x] 4. `.env.locallocal` line 8 — delete `POSTGRES_DATABASE=bridgeschool` (nothing reads it; rs7-shared has no such line)

Not changed: `.env` (overwritten by the locallocal/localprod scripts) and `.env.localprod` (still the OLD live production database — left alone until the rs7 production database step).

## Changes
### Database (local, run by the user)
- Created `rs7_bridgeschool` from template `local_bridgeschool`. Checked on local: 14 tables, identical row counts. `tdb_database.db_name` is `'localhost'` (the server label, not the database name), so no data change is needed.

### .env.locallocal
- POSTGRES_URL now points at `rs7_bridgeschool` instead of `local_bridgeschool`
- Removed `POSTGRES_DATABASE=bridgeschool` (unused; matches rs7-shared)

## Testing
- [ ] Open .env.locallocal: line 4 ends in `/rs7_bridgeschool`, and there is no POSTGRES_DATABASE line
- [ ] After #reinstall (step 4 of the rs7 order), start with the locallocal environment and log in: it works against rs7_bridgeschool
- [ ] In pgAdmin, check that new rows (for example a new tss_sessions row from that login) land in rs7_bridgeschool, not local_bridgeschool
