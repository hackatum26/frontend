export type CardKind = 'choice' | 'truefalse' | 'flashcard'

export const BLOOM_LEVELS = [
  { id: 'remember', label: 'Remember', description: 'Recall facts and terms' },
  { id: 'understand', label: 'Understand', description: 'Explain what a concept means' },
  { id: 'apply', label: 'Apply', description: 'Use a concept in a new situation' },
  { id: 'analyze', label: 'Analyze', description: 'Break a problem down and find the cause' },
  { id: 'evaluate', label: 'Evaluate', description: 'Judge options and pick the best one' },
  { id: 'create', label: 'Create', description: 'Design or write something new' },
] as const

export type BloomLevel = (typeof BLOOM_LEVELS)[number]['id']

export function bloomIndex(level: BloomLevel): number {
  return BLOOM_LEVELS.findIndex((l) => l.id === level)
}

export function bloomLabel(level: BloomLevel): string {
  return BLOOM_LEVELS[bloomIndex(level)].label
}

export interface Card {
  /** Must be unique across all lectures (progress is stored by this ID). */
  id: string
  kind: CardKind
  bloom: BloomLevel
  topic: string
  /** Question text, or the front of a flashcard. */
  prompt: string
  code?: string
  /** Answer options for choice and true/false cards. */
  options?: string[]
  /** Index of the correct option. */
  answer?: number
  /** Explanation shown after answering, or the back of a flashcard. */
  explanation: string
  /** Code shown on the back of a flashcard (model answer). */
  answerCode?: string
}

export interface Lecture {
  id: string
  course: string
  title: string
  intro: string
  cards: Card[]
}
