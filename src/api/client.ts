/**
 * The one data seam. The app's content is the JSON in `public/data/`, generated
 * from `ML-resources/` by the commands in README.md — see types.ts for its shape.
 * A real backend replaces these two functions and nothing else.
 */
import type { MapData, Questions, TagRegistry } from './types'

async function load<T>(name: string): Promise<T> {
  const res = await fetch(`${import.meta.env.BASE_URL}data/${name}`)
  if (!res.ok) throw new Error(`${name}: ${res.status} ${res.statusText}`)
  return (await res.json()) as T
}

let mapData: Promise<MapData> | undefined
let questions: Promise<Questions> | undefined
let tags: Promise<TagRegistry> | undefined

export const getMapData = (): Promise<MapData> => (mapData ??= load<MapData>('map-data.json'))
/** The tag vocabulary shared by every field: loaded at boot, before the feature's modules. */
export const getTags = (): Promise<TagRegistry> => (tags ??= load<TagRegistry>('tags.json'))
/** 1.3 MB of exam text: fetched on the first question opened, not at boot. */
export const getQuestions = (): Promise<Questions> => (questions ??= load<Questions>('questions.json'))
