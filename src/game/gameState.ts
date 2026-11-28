import { cardsById, lecturesById, type Card } from './questions.ts'
import { loadJson, removeKey, saveJson } from './storage.ts'

export const SESSION_SIZE = 10
/** Base points per correct answer; multiplied by the current streak. */
export const POINTS_PER_CORRECT = 10
/** How many cards later a missed card comes back. */
const REQUEUE_GAP = 3
const SESSION_KEY = 'dbquest.session.v2'

export type Phase = 'intro' | 'question' | 'feedback' | 'paused' | 'finished'

interface QueueItem {
  cardId: string
  review: boolean
}

export interface Result {
  correct: boolean
  /** The option picked, or null for a timeout or a flashcard. */
  choice: number | null
  /** Points earned for this answer: base points + streak bonus. */
  points: number
  /** The streak bonus part of `points`. */
  bonus: number
  /** Streak including this answer (0 after a wrong answer). */
  streak: number
}

/** Bonus on top of the base points: 10 for every correct answer in a row before this one. */
export function streakBonus(streakBefore: number): number {
  return POINTS_PER_CORRECT * streakBefore
}

export interface GameState {
  version: 2
  lectureId: string
  phase: Phase
  /** Where to go back to when resuming a paused session. */
  pausedFrom: 'question' | 'feedback'
  cardIds: string[]
  queue: QueueItem[]
  pos: number
  startedAt: number
  flipped: boolean
  points: number
  streak: number
  bestStreak: number
  answered: number
  correct: number
  mastered: string[]
  missed: string[]
  result: Result | null
}

export type Action =
  | { type: 'start'; lectureId: string; cardIds: string[]; at: number }
  | { type: 'answer'; choice: number | null; at: number }
  | { type: 'flip' }
  | { type: 'grade'; knew: boolean }
  | { type: 'next'; at: number }
  | { type: 'pause' }
  | { type: 'resume'; at: number }
  | { type: 'quit' }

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
    version: 2,
    lectureId: '',
    phase: 'intro',
    pausedFrom: 'question',
    cardIds: [],
    queue: [],
    pos: 0,
    startedAt: 0,
    flipped: false,
    points: 0,
    streak: 0,
    bestStreak: 0,
    answered: 0,
    correct: 0,
    mastered: [],
    missed: [],
    result: null,
  }
}

function addUnique(list: string[], id: string) {
  return list.includes(id) ? list : [...list, id]
}

function requeue(state: GameState, cardId: string): QueueItem[] {
  const queue = [...state.queue]
  queue.splice(Math.min(state.pos + 1 + REQUEUE_GAP, queue.length), 0, { cardId, review: true })
  return queue
}

/**
 * Score an answer. Right: 10 points + a streak bonus of 10 per correct answer in a row before it.
 * Wrong: the streak resets and the card comes back later.
 */
function resolve(state: GameState, card: Card, correct: boolean, choice: number | null): GameState {
  const base: GameState = { ...state, phase: 'feedback', answered: state.answered + 1 }
  if (correct) {
    const streak = state.streak + 1
    const bonus = streakBonus(state.streak)
    const points = POINTS_PER_CORRECT + bonus
    return {
      ...base,
      streak,
      bestStreak: Math.max(state.bestStreak, streak),
      points: state.points + points,
      correct: state.correct + 1,
      mastered: addUnique(state.mastered, card.id),
      result: { correct, choice, points, bonus, streak },
    }
  }
  return {
    ...base,
    streak: 0,
    queue: requeue(state, card.id),
    missed: addUnique(state.missed, card.id),
    result: { correct, choice, points: 0, bonus: 0, streak: 0 },
  }
}

export function reducer(state: GameState, action: Action): GameState {
  switch (action.type) {
    case 'start':
      if (action.cardIds.length === 0) return state
      return {
        ...initialState(),
        phase: 'question',
        lectureId: action.lectureId,
        startedAt: action.at,
        cardIds: action.cardIds,
        queue: action.cardIds.map((cardId) => ({ cardId, review: false })),
      }

    case 'answer': {
      if (state.phase !== 'question') return state
      const card = currentCard(state)
      if (card.kind === 'flashcard') return state
      return resolve(state, card, action.choice === card.answer, action.choice)
    }

    case 'flip':
      if (state.phase !== 'question' || state.flipped) return state
      if (currentCard(state).kind !== 'flashcard') return state
      return { ...state, flipped: true }

    case 'grade': {
      if (state.phase !== 'question' || !state.flipped) return state
      return resolve(state, currentCard(state), action.knew, null)
    }

    case 'next': {
      if (state.phase !== 'feedback') return state
      const pos = state.pos + 1
      if (pos >= state.queue.length) return { ...state, pos, phase: 'finished' }
      return { ...state, pos, phase: 'question', startedAt: action.at, flipped: false, result: null }
    }

    case 'pause':
      if (state.phase !== 'question' && state.phase !== 'feedback') return state
      return { ...state, phase: 'paused', pausedFrom: state.phase }

    case 'resume':
      if (state.phase !== 'paused') return state
      // A paused question restarts with a fresh timer.
      return state.pausedFrom === 'question'
        ? { ...state, phase: 'question', startedAt: action.at, flipped: false }
        : { ...state, phase: 'feedback' }

    case 'quit':
      return initialState()
  }
}

// ---------- Saving and restoring a session ----------

function isActive(state: GameState) {
  return state.phase === 'question' || state.phase === 'feedback' || state.phase === 'paused'
}

export function saveSession(state: GameState): void {
  if (isActive(state)) saveJson(SESSION_KEY, state)
  else removeKey(SESSION_KEY)
}

/** Restores an unfinished session as paused, so the timer doesn't run out while you were away. */
export function loadSession(): GameState {
  const saved = loadJson<GameState>(SESSION_KEY)
  const valid =
    saved?.version === 2 &&
    lecturesById.has(saved.lectureId) &&
    isActive(saved) &&
    Array.isArray(saved.queue) &&
    saved.pos < saved.queue.length &&
    saved.queue.every((q) => cardsById.has(q.cardId))
  if (!saved || !valid) return initialState()
  if (saved.phase === 'paused') return saved
  return { ...saved, phase: 'paused', pausedFrom: saved.phase === 'feedback' ? 'feedback' : 'question' }
}
