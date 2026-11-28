import { useEffect, useMemo, useState } from 'react'
import { getFieldMap } from '@/api/client'
import type { FieldMap, TopicNode } from '@/api/types'
import type { EdgeKind, LayoutEdgeInput } from './layout'

export const FIELD_ID = 'databases'

interface State {
  map: FieldMap | null
  loading: boolean
  error: string | null
}

/** Every ancestor chain up to the root must be expanded for a topic to be visible. */
function computeVisible(topics: TopicNode[], rootId: string, expanded: ReadonlySet<string>): Set<string> {
  const visible = new Set<string>([rootId])
  const byDepth = [...topics].sort((a, b) => a.depth - b.depth)
  for (const t of byDepth) {
    if (t.id === rootId) continue
    if (t.parentId && visible.has(t.parentId) && expanded.has(t.parentId)) {
      visible.add(t.id)
    }
  }
  return visible
}

/**
 * Loads the field's map once and tracks which topics are expanded. Exposes
 * only the currently-visible topics and edges — the map, the layout, and the
 * expand/collapse interaction all live here so the page component stays thin.
 */
export function useFieldMap() {
  const [state, setState] = useState<State>({ map: null, loading: true, error: null })
  const [expanded, setExpanded] = useState<Set<string>>(new Set())

  useEffect(() => {
    let cancelled = false
    getFieldMap(FIELD_ID)
      .then((map) => {
        if (cancelled) return
        setExpanded(new Set([map.rootId]))
        setState({ map, loading: false, error: null })
      })
      .catch((err: unknown) => {
        if (cancelled) return
        setState({ map: null, loading: false, error: err instanceof Error ? err.message : 'Failed to load field' })
      })
    return () => {
      cancelled = true
    }
  }, [])

  const topicsById = useMemo(() => {
    const m = new Map<string, TopicNode>()
    if (state.map) for (const t of state.map.topics) m.set(t.id, t)
    return m
  }, [state.map])

  const visibleIds = useMemo(() => {
    if (!state.map) return new Set<string>()
    return computeVisible(state.map.topics, state.map.rootId, expanded)
  }, [state.map, expanded])

  const visibleTopics = useMemo(
    () => (state.map ? state.map.topics.filter((t) => visibleIds.has(t.id)) : []),
    [state.map, visibleIds],
  )

  const visibleEdges = useMemo<LayoutEdgeInput[]>(() => {
    if (!state.map) return []
    const edges: LayoutEdgeInput[] = []
    for (const t of state.map.topics) {
      if (t.parentId && visibleIds.has(t.id) && visibleIds.has(t.parentId)) {
        edges.push({ id: `parent-${t.parentId}-${t.id}`, source: t.parentId, target: t.id, kind: 'parent' })
      }
    }
    for (const r of state.map.relations) {
      if (visibleIds.has(r.from) && visibleIds.has(r.to)) {
        const kind: EdgeKind = r.strength === 'strong' ? 'relation-strong' : 'relation-weak'
        edges.push({ id: `rel-${r.from}-${r.to}`, source: r.from, target: r.to, kind })
      }
    }
    return edges
  }, [state.map, visibleIds])

  function toggleExpand(topicId: string) {
    setExpanded((prev) => {
      const next = new Set(prev)
      if (next.has(topicId)) next.delete(topicId)
      else next.add(topicId)
      return next
    })
  }

  function expandAll() {
    if (!state.map) return
    setExpanded(new Set(state.map.topics.filter((t) => t.childCount > 0).map((t) => t.id)))
  }

  function collapseAll() {
    if (!state.map) return
    setExpanded(new Set([state.map.rootId]))
  }

  /** Expands every ancestor of a topic, so a deep link to a nested topic
   * (e.g. loaded straight from a URL) renders its node instead of leaving it
   * hidden under a collapsed parent. */
  function reveal(topicId: string) {
    const topic = topicsById.get(topicId)
    if (!topic) return
    setExpanded((prev) => {
      const next = new Set(prev)
      let parentId = topic.parentId
      while (parentId) {
        next.add(parentId)
        parentId = topicsById.get(parentId)?.parentId ?? null
      }
      return next
    })
  }

  return {
    ...state,
    topicsById,
    visibleTopics,
    visibleEdges,
    expanded,
    toggleExpand,
    expandAll,
    collapseAll,
    reveal,
  }
}
