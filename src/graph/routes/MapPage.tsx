import { useEffect } from 'react'
import { Maximize2, Minimize2 } from 'lucide-react'
import { useNavigate, useParams } from 'react-router'
import { Button } from '@/components/ui/button'
import { MapCanvas } from '../components/MapCanvas'
import { TopicPanel } from '../components/TopicPanel'
import { useFieldMap } from '../useFieldMap'

export function MapPage() {
  const { topicId = null } = useParams<{ topicId?: string }>()
  const navigate = useNavigate()
  const { map, loading, error, visibleTopics, visibleEdges, expanded, toggleExpand, expandAll, collapseAll, reveal } =
    useFieldMap()

  // A deep link straight to a nested topic (e.g. opened from a shared URL)
  // needs its ancestors expanded, or the selected node stays hidden.
  useEffect(() => {
    if (topicId) reveal(topicId)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [topicId, map])

  function handleNodeClick(id: string) {
    const topic = map?.topics.find((t) => t.id === id)
    if (topic && topic.childCount > 0) toggleExpand(id)
    navigate(`/map/${id}`)
  }

  if (loading) return <div className="text-muted-foreground flex flex-1 items-center justify-center text-sm">Loading field…</div>
  if (error || !map) return <div className="flex flex-1 items-center justify-center text-sm text-destructive">{error ?? 'Field not found.'}</div>

  return (
    <div className="relative flex flex-1 flex-col">
      <div className="absolute top-3 left-3 z-10 flex gap-2">
        <Button variant="outline" size="sm" onClick={expandAll}>
          <Maximize2 className="size-3.5" /> Expand all
        </Button>
        <Button variant="outline" size="sm" onClick={collapseAll}>
          <Minimize2 className="size-3.5" /> Collapse
        </Button>
      </div>

      <MapCanvas
        topics={visibleTopics}
        edges={visibleEdges}
        expanded={expanded}
        rootId={map.rootId}
        selectedId={topicId}
        onNodeClick={handleNodeClick}
      />

      <TopicPanel
        topicId={topicId}
        onOpenChange={(open) => !open && navigate('/map')}
        onSelectRelated={(id) => navigate(`/map/${id}`)}
      />
    </div>
  )
}
