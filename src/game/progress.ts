import { useSyncExternalStore } from 'react'
import { cardsById } from './questions.ts'
import { loadJson, saveJson } from './storage.ts'

/**
 * Spaced repetition: knowing a card once isn't enough. After each correct answer the card
 * moves up one box and is due for review again after a longer pause. A wrong answer
 * sends it back to the start.
 */
export const REVIEW_DAYS = [1, 3, 7, 14, 30]
const DAY = 86_400_000

/** Long-term result per card, shared by the Quiz, My Cards and the Market. */
export interface CardProgress {
  status: 'correct' | 'wrong'
  correct: number
  wrong: number
  lastSeen: number
  /** Repetition box: 0 after a wrong answer, 1–5 after correct answers in a row. */
  box: number
  /** When the card needs a review (correct cards only). */
  due: number
}

/** `due`: you knew it, but it's time to review it again. */
export type CardStatus = 'new' | 'correct' | 'wrong' | 'due'
export type ProgressMap = Record<string, CardProgress>

const KEY = 'dbquest.progress.v1'

function load(): ProgressMap {
  const saved = loadJson<ProgressMap>(KEY) ?? {}
  const result: ProgressMap = {}
  for (const [id, p] of Object.entries(saved)) {
    // Drop entries for cards that no longer exist.
    if (!cardsById.has(id)) continue
    // Results saved before the review schedule existed start in box 1.
    const box = typeof p.box === 'number' ? p.box : p.status === 'correct' ? 1 : 0
    const due = typeof p.due === 'number' ? p.due : p.lastSeen + (box > 0 ? REVIEW_DAYS[box - 1] * DAY : 0)
    result[id] = { ...p, box, due }
  }
  return result
}

let progress: ProgressMap = load()
const listeners = new Set<() => void>()

function commit(next: ProgressMap) {
  progress = next
  saveJson(KEY, next)
  listeners.forEach((l) => l())
}

/**
 * Saves an answer. A correct answer moves the card `step` boxes up (2 for "Easy"),
 * a wrong answer moves it back to box 0.
 */
export function recordResult(cardId: string, correct: boolean, step = 1): void {
  const prev = progress[cardId]
  const now = Date.now()
  const box = correct ? Math.min((prev?.box ?? 0) + step, REVIEW_DAYS.length) : 0
  commit({
    ...progress,
    [cardId]: {
      status: correct ? 'correct' : 'wrong',
      correct: (prev?.correct ?? 0) + (correct ? 1 : 0),
      wrong: (prev?.wrong ?? 0) + (correct ? 0 : 1),
      lastSeen: now,
      box,
      due: correct ? now + REVIEW_DAYS[box - 1] * DAY : now,
    },
  })
}

/** Forgets the results of the given cards (or of all cards). */
export function resetProgress(cardIds?: string[]): void {
  if (!cardIds) return commit({})
  commit(Object.fromEntries(Object.entries(progress).filter(([id]) => !cardIds.includes(id))))
}

export function getProgress(): ProgressMap {
  return progress
}

export function statusOf(map: ProgressMap, cardId: string, now = Date.now()): CardStatus {
  const p = map[cardId]
  if (!p) return 'new'
  if (p.status === 'wrong') return 'wrong'
  return p.due <= now ? 'due' : 'correct'
}

/** Wrong and due cards are the ones to practice. */
export function needsPractice(status: CardStatus): boolean {
  return status === 'wrong' || status === 'due'
}

/** "today", "tomorrow", "in 3 days" */
export function reviewText(p: CardProgress, now = Date.now()): string {
  const days = Math.ceil((p.due - now) / DAY)
  if (days <= 0) return 'today'
  if (days === 1) return 'tomorrow'
  return `in ${days} days`
}

// ---------- Testing helper (only shown in development) ----------

/** Moves all review dates `days` earlier, as if time had passed. */
export function timeTravel(days: number): void {
  const shifted: ProgressMap = {}
  for (const [id, p] of Object.entries(progress)) {
    shifted[id] = { ...p, due: p.due - days * DAY, lastSeen: p.lastSeen - days * DAY }
  }
  commit(shifted)
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function useProgress(): ProgressMap {
  return useSyncExternalStore(subscribe, () => progress)
}
