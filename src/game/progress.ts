import { useSyncExternalStore } from 'react'
import { cardsById } from './questions.ts'
import { loadJson, saveJson } from './storage.ts'

/** Long-term result per card, shared by the quiz and the My Cards tab. */
export interface CardProgress {
  status: 'correct' | 'wrong'
  correct: number
  wrong: number
  lastSeen: number
}

export type CardStatus = 'new' | CardProgress['status']
export type ProgressMap = Record<string, CardProgress>

const KEY = 'dbquest.progress.v1'

function load(): ProgressMap {
  const saved = loadJson<ProgressMap>(KEY) ?? {}
  // Drop entries for cards that no longer exist.
  return Object.fromEntries(Object.entries(saved).filter(([id]) => cardsById.has(id)))
}

let progress: ProgressMap = load()
const listeners = new Set<() => void>()

function commit(next: ProgressMap) {
  progress = next
  saveJson(KEY, next)
  listeners.forEach((l) => l())
}

export function recordResult(cardId: string, correct: boolean): void {
  const prev = progress[cardId]
  commit({
    ...progress,
    [cardId]: {
      status: correct ? 'correct' : 'wrong',
      correct: (prev?.correct ?? 0) + (correct ? 1 : 0),
      wrong: (prev?.wrong ?? 0) + (correct ? 0 : 1),
      lastSeen: Date.now(),
    },
  })
}

/** Forgets the results of the given cards (or of all cards). */
export function resetProgress(cardIds?: string[]): void {
  if (!cardIds) return commit({})
  commit(Object.fromEntries(Object.entries(progress).filter(([id]) => !cardIds.includes(id))))
}

export function statusOf(map: ProgressMap, cardId: string): CardStatus {
  return map[cardId]?.status ?? 'new'
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function useProgress(): ProgressMap {
  return useSyncExternalStore(subscribe, () => progress)
}
