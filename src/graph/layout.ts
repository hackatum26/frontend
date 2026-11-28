import dagre from '@dagrejs/dagre'
import { type Edge, type Node } from '@xyflow/react'
import type { TopicNode as TopicNodeData } from '@/api/types'

export const NODE_WIDTH = 260
export const NODE_HEIGHT = 60

/** React Flow's `Node<T>` requires T to satisfy Record<string, unknown>; the
 * shared TopicNode contract type in src/api/types.ts stays a plain interface
 * for the backend's sake, so the index signature is added only here. */
export type FlowTopicData = TopicNodeData & Record<string, unknown>
export type FlowTopicNode = Node<FlowTopicData, 'topic'>

export type EdgeKind = 'parent' | 'relation-strong' | 'relation-weak'

export interface LayoutEdgeInput {
  id: string
  source: string
  target: string
  kind: EdgeKind
}

/**
 * Lays out the currently-visible topics as a left-to-right tree with dagre.
 * Only `parent` edges feed the ranker — relation edges are drawn afterwards
 * on top of whatever position the tree assigns, so a relation link never
 * distorts the containment layout.
 */
export function layoutTopics(
  topics: TopicNodeData[],
  edges: LayoutEdgeInput[],
): { nodes: FlowTopicNode[]; edges: Edge[] } {
  const g = new dagre.graphlib.Graph()
  g.setGraph({ rankdir: 'TB', nodesep: 32, ranksep: 70 })
  g.setDefaultEdgeLabel(() => ({}))

  for (const t of topics) g.setNode(t.id, { width: NODE_WIDTH, height: NODE_HEIGHT })
  for (const e of edges) {
    if (e.kind === 'parent') g.setEdge(e.source, e.target)
  }

  dagre.layout(g)

  const nodes: FlowTopicNode[] = topics.map((t) => {
    const pos = g.node(t.id)
    return {
      id: t.id,
      type: 'topic',
      position: { x: pos.x - NODE_WIDTH / 2, y: pos.y - NODE_HEIGHT / 2 },
      data: t as FlowTopicData,
    }
  })

  const flowEdges: Edge[] = edges.map((e) => {
    if (e.kind === 'parent') {
      return {
        id: e.id,
        source: e.source,
        target: e.target,
        sourceHandle: 'out',
        targetHandle: 'in',
        type: 'smoothstep',
      }
    }
    const strong = e.kind === 'relation-strong'
    return {
      id: e.id,
      source: e.source,
      target: e.target,
      sourceHandle: 'rel-out',
      targetHandle: 'rel-in',
      type: 'straight',
      style: {
        strokeDasharray: strong ? '6 3' : '2 4',
        opacity: strong ? 0.6 : 0.35,
      },
    }
  })

  return { nodes, edges: flowEdges }
}
