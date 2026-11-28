import type { Card, Lecture } from '../cards.ts'

const BLOOM_LEVELS = ['remember', 'understand', 'apply', 'analyze', 'evaluate', 'create'] as const

function mockLecture(id: string, course: string, title: string, withQuestions = true): Lecture {
  const cards: Card[] = Array.from({ length: withQuestions ? 18 : 0 }, (_, index) => {
    const number = index + 1
    return {
      id: `${id}-${number}`,
      kind: 'flashcard',
      bloom: BLOOM_LEVELS[index % BLOOM_LEVELS.length],
      topic: course,
      prompt: `${course}: question ${number}`,
      explanation: 'This question is ready to be replaced with course content.',
    }
  })

  return {
    id,
    course,
    title,
    intro: `${course} lecture material.`,
    cards,
  }
}

export const i2dl = mockLecture('i2dl', 'I2DL', 'Lecture 1: Introduction')
export const nlp = mockLecture('nlp', 'NLP', 'Lecture 1: Introduction')
export const aiMedicine = mockLecture('ai-medicine-i', 'AI in Medicine I', 'Lecture 1: Introduction')
export const softwareEngineering = mockLecture('software-engineering', 'Software Engineering', 'Lecture 1: Introduction', false)
