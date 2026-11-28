/**
 * Mock backend. Everything runs in the browser: no request leaves the page.
 *
 * The fake upload is for the lecture Software Engineering: uploading a PDF for it marks it as uploaded
 * and offers to show its branch in the map. Which courses were uploaded is kept in browser storage,
 * so this survives a reload.
 */

import type { MapData } from './types'

/** The lecture the fake upload is for: Software Engineering. */
export const HIDDEN_COURSE = 'se'
export const HIDDEN_COURSE_TITLE = 'Software Engineering'
/** Its branch in the map (node "se"), shown right after the upload. */
export const HIDDEN_ROOT = 'se'

const KEY = 'mock.uploadedCourses'

function uploaded(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || '[]') as unknown
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []
  } catch {
    return []
  }
}

/** True once the hidden course was uploaded. */
export const isHiddenCourseUnlocked = (): boolean => uploaded().includes(HIDDEN_COURSE)

function markUploaded(course: string): void {
  try {
    localStorage.setItem(KEY, JSON.stringify([...new Set([...uploaded(), course])]))
  } catch {
    // storage blocked: the unlock only lasts until the page is reloaded
  }
}

/**
 * Removes the Software Engineering branch (node HIDDEN_ROOT and everything below it) from the map data
 * until it was uploaded, so the lecture only appears after the fake upload.
 */
export function hideUntilUploaded(data: MapData): MapData {
  if (isHiddenCourseUnlocked()) return data
  const hidden = new Set<string>([HIDDEN_ROOT])
  let grew = true
  while (grew) {
    grew = false
    for (const n of data.nodes) {
      if (n.parent && hidden.has(n.parent) && !hidden.has(n.id)) {
        hidden.add(n.id)
        grew = true
      }
    }
  }
  const visible = (id: string) => !hidden.has(id)
  return {
    ...data,
    nodes: data.nodes.filter((n) => visible(n.id)).map((n) => ({ ...n, uses: (n.uses ?? []).filter(visible) })),
    related: (data.related ?? []).filter((r) => visible(r.from) && visible(r.to)),
    lectures: (data.lectures ?? []).map((l) => ({
      ...l,
      boxes: l.boxes.filter(visible),
      entries: l.entries.filter((e) => visible(e.box)),
    })),
  }
}

/** Hides the hidden course again (for repeating the demo). */
export function resetMockUploads(): void {
  try {
    localStorage.removeItem(KEY)
  } catch {
    // ignore
  }
}

export interface MockUploadResult {
  course: string
  kind: string
  filename: string
  /** True when this upload made the hidden course appear. */
  unlocked: boolean
}

/**
 * "Uploads" one PDF into the queue bucket (queue/{course}/{kind}/{file}). Like the real pipeline, a
 * file for an unknown course id is rejected. Resolves after a short delay so the UI shows progress.
 */
export async function mockUpload(course: string, kind: string, file: File, knownCourses: string[]): Promise<MockUploadResult> {
  await new Promise((r) => setTimeout(r, 400))
  if (!knownCourses.includes(course)) {
    throw new Error(`Unknown course id "${course}": the file was moved to queue/_rejected/.`)
  }
  const unlocked = course === HIDDEN_COURSE && !isHiddenCourseUnlocked()
  markUploaded(course)
  return { course, kind, filename: file.name, unlocked }
}
