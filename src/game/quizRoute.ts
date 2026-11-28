// The Quiz feature lives under /quiz/* (BrowserRouter). The map feature owns location.hash,
// so Quiz never navigates with the hash. When leaving the map for Quiz, the map's hash is
// remembered and restored on the way back.

export const QUIZ_PATH = '/quiz'

/** Sub-tab paths inside the Quiz tab. */
export const QUIZ_PATHS = {
  play: QUIZ_PATH,
  cards: `${QUIZ_PATH}/cards`,
  market: `${QUIZ_PATH}/market`,
  leaderboard: `${QUIZ_PATH}/leaderboard`,
  mascots: `${QUIZ_PATH}/mascots`,
} as const

export type QuizTab = keyof typeof QUIZ_PATHS

export function isQuizPath(pathname: string): boolean {
  return pathname === QUIZ_PATH || pathname.startsWith(`${QUIZ_PATH}/`)
}

let mapHash = ''

/** Call before leaving the map for Quiz. */
export function rememberMapHash(): void {
  mapHash = window.location.hash
}

/** Where to go when leaving Quiz for the map again. */
export function mapUrl(): string {
  return `/${mapHash}`
}
