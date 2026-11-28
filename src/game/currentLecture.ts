import { useSyncExternalStore } from 'react'
import { LECTURES, lecturesById } from './questions.ts'
import { loadJson, saveJson } from './storage.ts'

// The lecture picked in the Quiz tab is also the one shown in My Cards, and the other way round.

const KEY = 'dbquest.lecture.v1'

function load(): string {
  const saved = loadJson<string>(KEY)
  return saved && lecturesById.has(saved) ? saved : LECTURES[0].id
}

let current = load()
const listeners = new Set<() => void>()

export function setCurrentLecture(id: string): void {
  if (id === current || !lecturesById.has(id)) return
  current = id
  saveJson(KEY, id)
  listeners.forEach((l) => l())
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function useCurrentLecture(): string {
  return useSyncExternalStore(subscribe, () => current)
}
