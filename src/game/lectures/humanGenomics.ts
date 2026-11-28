import type { Card, Lecture } from '../cards.ts'

const BLOOM_LEVELS = ['remember', 'understand', 'apply', 'analyze', 'evaluate', 'create'] as const

const cards: Card[] = Array.from({ length: 18 }, (_, index) => {
  const bloom = BLOOM_LEVELS[index % BLOOM_LEVELS.length]
  const number = index + 1

  return {
    id: `human-genomics-${number}`,
    kind: 'flashcard',
    bloom,
    topic: 'Human Genomics',
    prompt: `Human Genomics question ${number}`,
    explanation: 'This question is ready to be replaced with lecture content.',
  }
})

export const humanGenomics: Lecture = {
  id: 'human-genomics',
  course: 'Human Genomics',
  title: 'Human Genomics',
  intro: 'Human genomics lecture material.',
  cards,
}
