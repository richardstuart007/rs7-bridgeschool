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
//  Quiz Export (/owner) — the sb_subject values (owner Default_owner) exported to quiz.json for
//  the bridgequiz-native app. Mirrors the subjects behind bridgeschool-native's VIDEOS
//  catalogue — keep the two in step by hand when a video is added or removed there.
//
export const QUIZ_EXPORT_SUBJECTS = [
  'BergenRaises',
  'Cue1st2ndControls',
  'Lebensohl',
  'MichaelsCueBid',
  'Quantitative4NT',
  'Redoubles',
  'TwoWayCheckback'
]
//
//  Quiz Export — output file name (same as the R2 object name Quiz/quiz.json) and the folder,
//  relative to the project root, it is written to (committed to git as an export history)
//
export const QUIZ_EXPORT_FILENAME = 'quiz.json'
export const QUIZ_EXPORT_FOLDER = 'exports'
export const QUIZ_EXPORT_PATH = `${QUIZ_EXPORT_FOLDER}/${QUIZ_EXPORT_FILENAME}`
