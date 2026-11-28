/**
 * Mock implementation of the contract in ./types.ts, backed by the hand-written
 * fixture in src/data. This is the one seam a real backend replaces later —
 * every caller in src/graph goes through these functions, never the fixture
 * directly.
 */
import { COURSES, FIELD, LECTURES, RELATIONS, SOURCES, TOPICS, type RawTopic } from '@/data/databases-field'
import type {
  FieldMap,
  FieldSummary,
  SearchHit,
  SourceRef,
  TopicDetail,
  TopicNode,
} from './types'

const topicsById = new Map(TOPICS.map((t) => [t.id, t]))
const coursesById = new Map(COURSES.map((c) => [c.id, c]))
const lecturesById = new Map(LECTURES.map((l) => [l.id, l]))
const sourcesById = new Map(SOURCES.map((s) => [s.id, s]))

const childrenOf = new Map<string, RawTopic[]>()
for (const t of TOPICS) {
  if (t.parentId === null) continue
  const list = childrenOf.get(t.parentId) ?? []
  list.push(t)
  childrenOf.set(t.parentId, list)
}

const depthOf = new Map<string, number>()
function depth(id: string): number {
  const cached = depthOf.get(id)
  if (cached !== undefined) return cached
  const topic = topicsById.get(id)
  const d = topic?.parentId ? depth(topic.parentId) + 1 : 0
  depthOf.set(id, d)
  return d
}

const relatedOf = new Map<string, { id: string; strength: 'strong' | 'weak' }[]>()
for (const r of RELATIONS) {
  const a = relatedOf.get(r.from) ?? []
  a.push({ id: r.to, strength: r.strength })
  relatedOf.set(r.from, a)
  const b = relatedOf.get(r.to) ?? []
  b.push({ id: r.from, strength: r.strength })
  relatedOf.set(r.to, b)
}

/** Simulated network latency, so loading states are visible in the demo. */
function delay<T>(value: T, ms = 150): Promise<T> {
  return new Promise((resolve) => setTimeout(() => resolve(value), ms))
}

function toNode(t: RawTopic): TopicNode {
  return {
    id: t.id,
    title: t.title,
    parentId: t.parentId,
    depth: depth(t.id),
    childCount: childrenOf.get(t.id)?.length ?? 0,
    summary: t.summary,
  }
}

export async function listFields(): Promise<FieldSummary[]> {
  return delay([{ id: FIELD.id, title: FIELD.title, topicCount: TOPICS.length }])
}

export async function getFieldMap(fieldId: string): Promise<FieldMap> {
  if (fieldId !== FIELD.id) throw new Error(`Unknown field: ${fieldId}`)
  return delay({
    field: { id: FIELD.id, title: FIELD.title, topicCount: TOPICS.length },
    rootId: TOPICS[0].id,
    topics: TOPICS.map(toNode),
    relations: RELATIONS.map((r) => ({ from: r.from, to: r.to, strength: r.strength })),
  })
}

function path(id: string): { id: string; title: string }[] {
  const topic = topicsById.get(id)
  if (!topic) return []
  const parent = topic.parentId ? path(topic.parentId) : []
  return [...parent, { id: topic.id, title: topic.title }]
}

export async function getTopic(topicId: string): Promise<TopicDetail> {
  const t = topicsById.get(topicId)
  if (!t) throw new Error(`Unknown topic: ${topicId}`)

  const source = sourcesById.get(t.source.id)
  const sources: SourceRef[] = source
    ? [{ id: source.id, title: source.title, fromPage: t.source.fromPage, toPage: t.source.toPage }]
    : []

  return delay({
    id: t.id,
    title: t.title,
    summary: t.summary,
    body: t.body,
    path: path(t.id),
    lectures: t.lectureIds.flatMap((id) => {
      const l = lecturesById.get(id)
      if (!l) return []
      return [{ id: l.id, courseId: l.courseId, courseTitle: coursesById.get(l.courseId)?.title ?? l.courseId, number: l.number, title: l.title }]
    }),
    sources,
    related: (relatedOf.get(t.id) ?? []).flatMap(({ id, strength }) => {
      const r = topicsById.get(id)
      return r ? [{ id: r.id, title: r.title, strength }] : []
    }),
  })
}

export async function searchTopics(fieldId: string, query: string): Promise<SearchHit[]> {
  if (fieldId !== FIELD.id) return delay([])
  const q = query.trim().toLowerCase()
  if (!q) return delay([])

  const hits: SearchHit[] = []
  for (const t of TOPICS) {
    const haystack = `${t.title} ${t.summary} ${t.body}`.toLowerCase()
    const at = haystack.indexOf(q)
    if (at === -1) continue
    const start = Math.max(0, at - 30)
    const snippet = `${start > 0 ? '…' : ''}${haystack.slice(start, at + q.length + 40).trim()}…`
    hits.push({ topicId: t.id, title: t.title, snippet })
  }
  return delay(hits.slice(0, 20))
}
