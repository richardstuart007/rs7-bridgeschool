import { SessionStorageKeyPrefix } from 'rs7-shared/constants'
//
//  Browser storage prefix — every key this app writes to localStorage, sessionStorage or a
//  cookie starts with this (rs7_bs_), so the user can see which keys belong to their projects.
//  Built from rs7-shared's umbrella prefix rs7_ plus this project's code bs_.
//
export const STORAGE_PREFIX = `${SessionStorageKeyPrefix}bs_`
//
//  Session cookie (holds co_ssid). Renamed from 'BridgeCookie' on 2026-12-15 — users with only
//  the old cookie are signed out once.
//
export const COOKIE_NAME = `${STORAGE_PREFIX}bridge_cookie`
export const Default_owner = 'Richard'
export const Default_fedcountry = 'ZZ'
export type ProviderType = 'email' | 'github' | 'google' | 'facebook'
export const Guest_richard_email = process.env.GUEST_RICHARD_EMAIL ?? ''
export const Guest_nzbridge_email = process.env.GUEST_NZBRIDGE_EMAIL ?? ''
//
//  Quiz Export — prefix on every file name written to QUIZ_EXPORT_FOLDER (set files and the
//  list file), so the files are recognisably this project's
//
export const QUIZ_EXPORT_FILENAME_PREFIX = 'rs7-bridgeschool-'
//
//  Quiz Export (/owner) — the question sets published for the bridgequiz-native app. One file
//  per set (exp_filename) in QUIZ_EXPORT_FOLDER. A set takes every tsb_subject row of sb_owner
//  at sb_level (null = every level), minus QUIZ_EXPORT_EXCLUDED_LEVELS. Keep exp_title and
//  exp_filename stable from one export to the next — the app uses the title to replace an older
//  copy on the phone.
//
export type QuizExport_Set = {
  exp_title: string
  exp_filename: string
  sb_owner: string
  sb_level: string | null
}
export const QUIZ_EXPORT_SETS: QuizExport_Set[] = [
  { exp_title: 'International', exp_filename: `${QUIZ_EXPORT_FILENAME_PREFIX}international.json`, sb_owner: 'Richard', sb_level: null },
  { exp_title: 'NZB Beginners', exp_filename: `${QUIZ_EXPORT_FILENAME_PREFIX}nzb-beginners.json`, sb_owner: 'NZBridge', sb_level: 'Beginner' },
  { exp_title: 'NZB Improvers', exp_filename: `${QUIZ_EXPORT_FILENAME_PREFIX}nzb-improvers.json`, sb_owner: 'NZBridge', sb_level: 'Improver' },
  { exp_title: 'NZB Intermediate', exp_filename: `${QUIZ_EXPORT_FILENAME_PREFIX}nzb-intermediate.json`, sb_owner: 'NZBridge', sb_level: 'Intermediate' }
]
//
//  qq_rfid value meaning "not linked to a reference" (the column's default). Such questions
//  belong to their subject as a whole — a subject-level quiz, not split by reference.
//
export const QQ_RFID_NONE = 0
//
//  The one way a pass is stored, in the bidding (qq_rounds) and as an answer (qq_ans)
//
export const BID_PASS = 'PASS'
//
//  Quiz Export — sb_level values never exported, in any set (hardcoded for now, agreed 2026-12-18)
//
export const QUIZ_EXPORT_EXCLUDED_LEVELS = ['Random']
//
//  Quiz Export — every set file must be under this size (3 MB)
//
export const QUIZ_EXPORT_MAX_BYTES = 3 * 1024 * 1024
//
//  Quiz Export — set file format version, written as texp_set.exp_version in every file
//
export const QUIZ_EXPORT_VERSION = 3
//
//  Quiz Export — folder (relative to the project root) the files are written to. It is data,
//  not code: excluded from git (.gitignore) and outside public/, so this site never serves it.
//  The owner uploads its files by hand to Cloudflare R2 (QUIZ_EXPORT_R2_URL), which is the
//  only copy apps read. Each export replaces every .json file in it.
//
export const QUIZ_EXPORT_FOLDER = 'exported_data/quizsets'
//
//  Quiz Export — public Cloudflare R2 address the uploaded files are served from (the apps
//  read <QUIZ_EXPORT_R2_URL>/<file>): the quizsets folder of the "blob" bucket, the same
//  bucket as rs7-bridgeschool-native's videos. r2.dev is rate-limited — connect a custom domain
//  before production; only this value (and the native app's own constant) then changes.
//  '' would make the tab show "not set yet".
//
export const QUIZ_EXPORT_R2_URL: string = 'https://pub-13d8924a0e08436b9490bcbee03bb453.r2.dev/quizsets'
//
//  Quiz Export — the list file in QUIZ_EXPORT_FOLDER the app reads to find the sets
//
export const QUIZ_EXPORT_LIST_FILENAME = `${QUIZ_EXPORT_FILENAME_PREFIX}sets.json`
