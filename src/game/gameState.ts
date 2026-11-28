import { CARDS, type Card } from './questions.ts'

export const MAX_HEARTS = 3
/** How many cards later a missed card comes back (Anki "again"). */
const REQUEUE_GAP = 3

export type Phase = 'intro' | 'question' | 'feedback' | 'gameover' | 'finished'
export type Rating = 'again' | 'hard' | 'good' | 'easy'

interface QueueItem {
  cardId: string
  review: boolean
}

export interface Result {
  correct: boolean
  choice: number | null
  points: number
  xp: number
}

export interface GameState {
  phase: Phase
  queue: QueueItem[]
  pos: number
  startedAt: number
  flipped: boolean
  hearts: number
  score: number
  xp: number
  streak: number
  bestStreak: number
  answered: number
  correct: number
  mastered: string[]
  struggled: string[]
  result: Result | null
}

export type Action =
  | { type: 'start'; at: number }
  | { type: 'answer'; choice: number | null; at: number }
  | { type: 'flip' }
  | { type: 'rate'; rating: Rating; at: number }
  | { type: 'next'; at: number }
  | { type: 'restart' }

const cardsById = new Map(CARDS.map((c) => [c.id, c]))

export function timeLimit(card: Card): number {
  return card.kind === 'truefalse' ? 12_000 : 20_000
}

export function currentCard(state: GameState): Card {
  return cardsById.get(state.queue[state.pos].cardId)!
}

export function isReview(state: GameState): boolean {
  return state.queue[state.pos]?.review ?? false
}

export function initialState(): GameState {
  return {
    phase: 'intro',
    queue: CARDS.map((c) => ({ cardId: c.id, review: false })),
    pos: 0,
    startedAt: 0,
    flipped: false,
    hearts: MAX_HEARTS,
    score: 0,
    xp: 0,
    streak: 0,
    bestStreak: 0,
    answered: 0,
    correct: 0,
    mastered: [],
    struggled: [],
    result: null,
  }
}

/** Kahoot-style: up to 1000 points, half of it for speed, plus a streak bonus. */
function speedPoints(elapsed: number, limit: number, streak: number, review: boolean) {
  const base = 1000 * (1 - Math.min(elapsed / limit, 1) / 2)
  const streakBonus = Math.min(Math.max(streak - 1, 0), 5) * 100
  return Math.round((base + streakBonus) * (review ? 0.5 : 1))
}

const FLASHCARD_REWARD: Record<Exclude<Rating, 'again'>, { xp: number; points: number }> = {
  hard: { xp: 5, points: 300 },
  good: { xp: 10, points: 600 },
  easy: { xp: 15, points: 800 },
}

function addUnique(list: string[], id: string) {
  return list.includes(id) ? list : [...list, id]
}

function requeue(state: GameState, cardId: string): QueueItem[] {
  const queue = [...state.queue]
  const at = Math.min(state.pos + 1 + REQUEUE_GAP, queue.length)
  queue.splice(at, 0, { cardId, review: true })
  return queue
}

function advance(state: GameState, at: number): GameState {
  if (state.hearts <= 0) return { ...state, phase: 'gameover' }
  const pos = state.pos + 1
  if (pos >= state.queue.length) return { ...state, pos, phase: 'finished' }
  return { ...state, pos, phase: 'question', startedAt: at, flipped: false, result: null }
}

function scoreCorrect(state: GameState, points: number, xp: number): GameState {
  const streak = state.streak + 1
  return {
    ...state,
    streak,
    bestStreak: Math.max(state.bestStreak, streak),
    score: state.score + points,
    xp: state.xp + xp,
    answered: state.answered + 1,
    correct: state.correct + 1,
  }
}

export function reducer(state: GameState, action: Action): GameState {
  switch (action.type) {
    case 'start':
      return { ...initialState(), phase: 'question', startedAt: action.at }

    case 'restart':
      return initialState()

    case 'answer': {
      if (state.phase !== 'question') return state
      const card = currentCard(state)
      if (card.kind === 'flashcard') return state
      const review = isReview(state)

      if (action.choice === card.answer) {
        const xp = review ? 5 : 10
        const points = speedPoints(action.at - state.startedAt, timeLimit(card), state.streak + 1, review)
        return {
          ...scoreCorrect(state, points, xp),
          phase: 'feedback',
          result: { correct: true, choice: action.choice, points, xp },
        }
      }
      return {
        ...state,
        phase: 'feedback',
        hearts: state.hearts - 1,
        streak: 0,
        answered: state.answered + 1,
        queue: requeue(state, card.id),
        struggled: addUnique(state.struggled, card.id),
        result: { correct: false, choice: action.choice, points: 0, xp: 0 },
      }
    }

    case 'flip':
      if (state.phase !== 'question' || currentCard(state).kind !== 'flashcard') return state
      return { ...state, flipped: true }

    case 'rate': {
      const card = currentCard(state)

      if (card.kind === 'flashcard') {
        if (state.phase !== 'question' || !state.flipped) return state
        if (action.rating === 'again') {
          return advance(
            {
              ...state,
              streak: 0,
              answered: state.answered + 1,
              queue: requeue(state, card.id),
              struggled: addUnique(state.struggled, card.id),
            },
            action.at,
          )
        }
        const reward = FLASHCARD_REWARD[action.rating]
        const factor = isReview(state) ? 0.5 : 1
        const next = scoreCorrect(state, Math.round(reward.points * factor), reward.xp)
        return advance({ ...next, mastered: addUnique(next.mastered, card.id) }, action.at)
      }

      // A choice card answered correctly: the player rates how sure they were.
      if (state.phase !== 'feedback' || !state.result?.correct) return state
      if (action.rating === 'again') {
        return advance(
          { ...state, queue: requeue(state, card.id), struggled: addUnique(state.struggled, card.id) },
          action.at,
        )
      }
      const bonusXp = action.rating === 'easy' ? 5 : 0
      return advance(
        { ...state, xp: state.xp + bonusXp, mastered: addUnique(state.mastered, card.id) },
        action.at,
      )
    }

    case 'next':
      if (state.phase !== 'feedback' || state.result?.correct) return state
      return advance(state, action.at)
  }
}
