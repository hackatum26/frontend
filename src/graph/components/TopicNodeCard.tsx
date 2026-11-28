import { Handle, Position, type NodeProps } from '@xyflow/react'
import { cn } from '@/lib/utils'
import { NODE_HEIGHT, NODE_WIDTH, type FlowTopicNode } from '../layout'

interface Props extends NodeProps<FlowTopicNode> {
  selected: boolean
}

/** Extra props threaded in via the node's `data` aren't allowed by Node<T>'s shape,
 * so expanded/root state is read back out through the id-keyed sets passed as
 * `nodeTypes` closures in MapCanvas instead — see `createTopicNodeType`. */
export function createTopicNodeType(expanded: ReadonlySet<string>, rootId: string | undefined) {
  return function TopicNodeCard({ data, selected }: Props) {
    const isExpanded = expanded.has(data.id)
    const isRoot = data.id === rootId
    const isLeaf = data.childCount === 0

    return (
      <div
        style={{ width: NODE_WIDTH, minHeight: NODE_HEIGHT }}
        className={cn(
          'rounded-lg border bg-card px-3 py-2 text-left shadow-sm transition-colors',
          'flex flex-col justify-center gap-0.5',
          selected ? 'border-primary ring-2 ring-ring' : 'border-border',
          isRoot && 'bg-primary text-primary-foreground border-primary',
        )}
      >
        {/* Top/bottom handles carry the parent tree (top-to-bottom layout);
            left/right carry relation edges, so a relation between two
            same-rank siblings doesn't have to loop around the card. */}
        <Handle type="target" position={Position.Top} id="in" className="!bg-muted-foreground" />
        <Handle type="target" position={Position.Left} id="rel-in" className="!bg-muted-foreground/60" />
        <div className="flex items-center justify-between gap-2">
          <span className="truncate text-sm font-medium">{data.title}</span>
          {!isLeaf && (
            <span
              className={cn(
                'shrink-0 rounded-full px-1.5 text-xs tabular-nums',
                isRoot ? 'bg-primary-foreground/20' : 'bg-muted text-muted-foreground',
              )}
            >
              {isExpanded ? '−' : `+${data.childCount}`}
            </span>
          )}
        </div>
        <Handle type="source" position={Position.Bottom} id="out" className="!bg-muted-foreground" />
        <Handle type="source" position={Position.Right} id="rel-out" className="!bg-muted-foreground/60" />
      </div>
    )
  }
}
