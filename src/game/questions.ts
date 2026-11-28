import { bloomIndex, type BloomLevel, type Card, type Lecture } from './cards.ts'
import { databases } from './lectures/databases.ts'
import { humanGenomics } from './lectures/humanGenomics.ts'
import { aiMedicine, i2dl, nlp, softwareEngineering } from './lectures/mockedCourses.ts'
import { machineLearningLectures } from './lectures/machineLearning.ts'

export {
  BLOOM_LEVELS,
  bloomIndex,
  bloomLabel,
  type BloomLevel,
  type Card,
  type CardKind,
  type Lecture,
} from './cards.ts'

/** All lectures. To add one, create a file in ./lectures and list it here. */
export const LECTURES: Lecture[] = [
  ...machineLearningLectures,
  databases,
  i2dl,
  nlp,
  aiMedicine,
  softwareEngineering,
  humanGenomics,
]

export const lecturesById = new Map(LECTURES.map((l) => [l.id, l]))

/** Every course once, in the order of LECTURES (a course can have several lectures). */
export const COURSES: string[] = [...new Set(LECTURES.map((l) => l.course))]

/** The lectures of a course, in order. */
export const lecturesOfCourse = (course: string): Lecture[] => LECTURES.filter((l) => l.course === course)

/** All cards of a course, across its lectures. */
export const cardsOfCourse = (course: string): Card[] => lecturesOfCourse(course).flatMap((l) => l.cards)

/** The first lecture of a course (what opens when you pick the course). */
export const firstLectureOf = (course: string): string => lecturesOfCourse(course)[0]?.id ?? LECTURES[0].id

export const cardsById = new Map<string, Card>(LECTURES.flatMap((l) => l.cards.map((c) => [c.id, c])))

const lectureIdByCard = new Map(LECTURES.flatMap((l) => l.cards.map((c) => [c.id, l.id])))

export function lectureOfCard(cardId: string): string | undefined {
  return lectureIdByCard.get(cardId)
}

export function getLecture(id: string): Lecture {
  return lecturesById.get(id) ?? LECTURES[0]
}

/** Up to `size` random cards of a lecture from the chosen levels, ordered from easy to hard. */
export function pickSessionCards(lectureId: string, levels: BloomLevel[], size: number): string[] {
  const pool = getLecture(lectureId).cards.filter((c) => levels.includes(c.bloom))
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[pool[i], pool[j]] = [pool[j], pool[i]]
  }
  return pool
    .slice(0, size)
    .sort((a, b) => bloomIndex(a.bloom) - bloomIndex(b.bloom))
    .map((c) => c.id)
}
