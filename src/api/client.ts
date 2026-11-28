/**
 * The one data seam. The app's content is the JSON in `public/data/`, generated
 * from `ML-resources/` by the commands in README.md — see types.ts for its shape.
 * A real backend replaces these two functions and nothing else.
 */
import { hideUntilUploaded } from './mock'
import { addBiologyMockup } from './mockBiology'
import type { MapData, Questions, TagRegistry } from './types'

async function load<T>(name: string): Promise<T> {
  const res = await fetch(`${import.meta.env.BASE_URL}data/${name}`)
  if (!res.ok) throw new Error(`${name}: ${res.status} ${res.statusText}`)
  return (await res.json()) as T
}

let mapData: Promise<MapData> | undefined
let questions: Promise<Questions> | undefined
let tags: Promise<TagRegistry> | undefined

/** Software Engineering stays hidden until its fake upload (see mock.ts); the Biology branch is a hardcoded mockup (mockBiology.ts). */
export const getMapData = (): Promise<MapData> => (mapData ??= load<MapData>('map-data.json').then(hideUntilUploaded).then(addBiologyMockup))
/** Drop the derived/cached map snapshot. Call after mock upload/reset state changes. */
export const invalidateMapData = (): void => { mapData = undefined }
/** The tag vocabulary shared by every field: loaded at boot, before the feature's modules. */
export const getTags = (): Promise<TagRegistry> => (tags ??= load<TagRegistry>('tags.json'))
/** 1.3 MB of exam text: fetched on the first question opened, not at boot. */
export const getQuestions = (): Promise<Questions> => (questions ??= load<Questions>('questions.json'))

// ── backend API (backend/api-def/*.yaml) ──

/**
 * Where the backend runs. Set VITE_API_URL in a `.env.local` file to change it, e.g.
 *   VITE_API_URL=https://my-tunnel.trycloudflare.com
 * Cloudflare quick-tunnel addresses change on every restart, so prefer the env variable.
 */
export const API_URL = (
  (import.meta.env.VITE_API_URL as string | undefined) ?? 'https://pty-portions-grande-acceptance.trycloudflare.com'
).replace(/\/+$/, '')

/** POST /api/v1/documents/upload → 200 (backend/api-def/fileupload.yaml). */
export interface UploadResponse {
  lecture_id: string
  filename: string
  content_type: 'application/pdf'
  status: 'uploaded'
}

/** A failed upload with a message that can be shown to the user. `status` is 0 if the server wasn't reached. */
export class UploadError extends Error {
  readonly status: number
  constructor(message: string, status: number) {
    super(message)
    this.name = 'UploadError'
    this.status = status
  }
}

/** Reads `detail` from the API's error responses (400/404/502: string, 422: list of validation errors). */
async function errorMessage(res: Response): Promise<string> {
  try {
    const body = (await res.json()) as { detail?: unknown }
    if (typeof body.detail === 'string') return body.detail
    if (Array.isArray(body.detail)) {
      return body.detail
        .map((d: { loc?: unknown[]; msg?: string }) => [d.loc?.slice(1).join('.'), d.msg].filter(Boolean).join(': '))
        .join('; ')
    }
  } catch {
    // not JSON: fall through to the status text
  }
  return `${res.status} ${res.statusText || 'Upload failed'}`
}

/** Uploads one PDF for a lecture. The API accepts exactly one file per request. */
export async function uploadLectureDocument(
  lectureId: string,
  category: string,
  file: File,
  signal?: AbortSignal,
): Promise<UploadResponse> {
  const body = new FormData()
  body.append('lecture_id', lectureId)
  body.append('category', category)
  body.append('file', file, file.name)

  let res: Response
  try {
    res = await fetch(`${API_URL}/api/v1/documents/upload`, { method: 'POST', body, signal })
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') throw err
    // The browser reports a blocked CORS response the same way as a network error.
    throw new UploadError(
      'No answer from the server: either the backend/tunnel is down, or it blocks this page (CORS: the backend must allow this origin).',
      0,
    )
  }
  if (!res.ok) throw new UploadError(await errorMessage(res), res.status)
  return (await res.json()) as UploadResponse
}
