export const COOKIE_NAME = 'BridgeCookie'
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
