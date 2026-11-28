/**
 * Preliminary contract between this frontend and the ingestion backend.
 * Proposed by the frontend; the OpenAPI spec is expected to follow these shapes.
 * See GLOSSARY.md for what the words mean.
 */

export type FieldId = string
export type TopicId = string
export type CourseId = string
export type LectureId = string
export type SourceId = string

/** How closely two Topics are related, when neither is the other's parent. */
export type RelationStrength = 'strong' | 'weak'

// GET /fields
export interface FieldSummary {
  id: FieldId
  title: string
  topicCount: number
}

/** A Topic as it appears in the map: enough to draw and label a node, no body. */
export interface TopicNode {
  id: TopicId
  title: string
  /** null for the Field's root Topic. Exactly one parent otherwise. */
  parentId: TopicId | null
  /** Depth from the root, 0 for the root. The map uses it to decide what opens expanded. */
  depth: number
  /** Number of direct children, so a collapsed node can show a count without fetching them. */
  childCount: number
  /** One line, shown on hover and at the top of the detail panel. */
  summary: string
}

export interface Relation {
  from: TopicId
  to: TopicId
  strength: RelationStrength
}

// GET /fields/{fieldId}/map
export interface FieldMap {
  field: FieldSummary
  rootId: TopicId
  topics: TopicNode[]
  relations: Relation[]
}

/** Where a Topic shows up in a Course's material. */
export interface LectureRef {
  id: LectureId
  courseId: CourseId
  courseTitle: string
  /** As the course numbers it, e.g. "2.1". */
  number: string
  title: string
}

/** A place in a Source that a Topic was derived from. */
export interface SourceRef {
  id: SourceId
  title: string
  /** 1-based, inclusive. Absent when the Source has no pages. */
  fromPage?: number
  toPage?: number
}

export interface RelatedTopic {
  id: TopicId
  title: string
  strength: RelationStrength
}

// GET /topics/{topicId}
export interface TopicDetail {
  id: TopicId
  title: string
  summary: string
  /** Markdown. The panel shows the first section, the full page shows all of it. */
  body: string
  path: { id: TopicId; title: string }[]
  lectures: LectureRef[]
  sources: SourceRef[]
  related: RelatedTopic[]
}

// GET /fields/{fieldId}/search?q=
export interface SearchHit {
  topicId: TopicId
  title: string
  /** Matching text with the query in context, plain text. */
  snippet: string
}

export type IngestionStatus = 'queued' | 'processing' | 'ready' | 'failed'

// GET /fields/{fieldId}/sources, POST /fields/{fieldId}/sources (multipart)
export interface SourceStatus {
  id: SourceId
  title: string
  status: IngestionStatus
  /** Set when status is 'failed'. */
  error?: string
  /** Topics derived from this Source so far. */
  topicCount: number
}
