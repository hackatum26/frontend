import { useEffect, useMemo } from 'react'
import {
  Background,
  BackgroundVariant,
  Controls,
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
  type NodeMouseHandler,
} from '@xyflow/react'
import '@xyflow/react/style.css'
import type { TopicNode } from '@/api/types'
import { layoutTopics, type LayoutEdgeInput } from '../layout'
import { createTopicNodeType } from './TopicNodeCard'

interface Props {
  topics: TopicNode[]
  edges: LayoutEdgeInput[]
  expanded: ReadonlySet<string>
  rootId: string | undefined
  selectedId: string | null
  onNodeClick: (topicId: string) => void
}

function Canvas({ topics, edges, expanded, rootId, selectedId, onNodeClick }: Props) {
  const { nodes, edges: flowEdges } = useMemo(() => layoutTopics(topics, edges), [topics, edges])
  const nodeTypes = useMemo(() => ({ topic: createTopicNodeType(expanded, rootId) }), [expanded, rootId])
  const { fitView } = useReactFlow()

  // Re-fit whenever the set of visible topics changes (expand/collapse), so a
  // newly revealed branch is never left off-screen.
  useEffect(() => {
    const id = requestAnimationFrame(() => fitView({ padding: 0.3, duration: 200 }))
    return () => cancelAnimationFrame(id)
  }, [topics.length, fitView])

  const selectedNodes = useMemo(
    () => nodes.map((n) => ({ ...n, selected: n.id === selectedId })),
    [nodes, selectedId],
  )

  const handleNodeClick: NodeMouseHandler = (_event, node) => onNodeClick(node.id)

  return (
    <ReactFlow
      nodes={selectedNodes}
      edges={flowEdges}
      nodeTypes={nodeTypes}
      onNodeClick={handleNodeClick}
      fitView
      fitViewOptions={{ padding: 0.3 }}
      minZoom={0.2}
      maxZoom={1.5}
      nodesDraggable={false}
      nodesConnectable={false}
      elementsSelectable
    >
      <Background variant={BackgroundVariant.Dots} gap={20} size={1} />
      <Controls showInteractive={false} />
    </ReactFlow>
  )
}

export function MapCanvas(props: Props) {
  return (
    <ReactFlowProvider>
      <Canvas {...props} />
    </ReactFlowProvider>
  )
}
