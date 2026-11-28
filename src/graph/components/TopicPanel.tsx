import { useEffect, useState } from 'react'
import { X } from 'lucide-react'
import { Link } from 'react-router'
import { getTopic } from '@/api/client'
import type { TopicDetail } from '@/api/types'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'

interface Props {
  topicId: string | null
  onOpenChange: (open: boolean) => void
  onSelectRelated: (topicId: string) => void
}

/**
 * A docked inspector panel, not a modal dialog: no overlay, no focus trap —
 * the map stays fully pannable/zoomable while this is open, per the "keep
 * scrolling through the graph" requirement.
 */
export function TopicPanel({ topicId, onOpenChange, onSelectRelated }: Props) {
  const [detail, setDetail] = useState<TopicDetail | null>(null)
  const open = !!topicId

  useEffect(() => {
    if (!topicId) return
    setDetail(null)
    let cancelled = false
    getTopic(topicId).then((d) => {
      if (!cancelled) setDetail(d)
    })
    return () => {
      cancelled = true
    }
  }, [topicId])

  useEffect(() => {
    if (!open) return
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onOpenChange(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, onOpenChange])

  return (
    <aside
      className={cn(
        'bg-background absolute inset-y-0 right-0 z-20 flex w-full flex-col border-l shadow-lg transition-transform duration-300 sm:max-w-sm',
        open ? 'translate-x-0' : 'translate-x-full',
      )}
      aria-hidden={!open}
      inert={!open || undefined}
    >
      <Button
        variant="ghost"
        size="icon"
        className="absolute top-3 right-3 z-10"
        onClick={() => onOpenChange(false)}
        aria-label="Close"
      >
        <X className="size-4" />
      </Button>

      {!detail ? (
        <div className="flex flex-col gap-3 p-6">
          <Skeleton className="h-5 w-2/3" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-4/5" />
        </div>
      ) : (
        <ScrollArea className="h-full">
          <div className="flex flex-col gap-4 p-6 text-left">
            <div>
              <div className="text-muted-foreground text-xs">
                {detail.path.slice(0, -1).map((p) => p.title).join(' / ') || 'Field root'}
              </div>
              <h2 className="text-xl font-semibold">{detail.title}</h2>
              <p className="text-muted-foreground text-sm">{detail.summary}</p>
            </div>

            <p className="text-sm leading-relaxed">{detail.body}</p>

            {detail.lectures.length > 0 && (
              <div className="flex flex-col gap-1.5">
                <h3 className="text-muted-foreground text-xs font-medium tracking-wide uppercase">In the lectures</h3>
                <div className="flex flex-wrap gap-1.5">
                  {detail.lectures.map((l) => (
                    <Badge key={l.id} variant="secondary" className="font-normal">
                      {l.courseTitle} · {l.number}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            {detail.sources.length > 0 && (
              <div className="flex flex-col gap-1.5">
                <h3 className="text-muted-foreground text-xs font-medium tracking-wide uppercase">Sources</h3>
                <ul className="flex flex-col gap-1 text-sm">
                  {detail.sources.map((s) => (
                    <li key={s.id} className="text-muted-foreground">
                      {s.title}
                      {s.fromPage != null && <> · S. {s.fromPage}–{s.toPage}</>}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {detail.related.length > 0 && (
              <div className="flex flex-col gap-1.5">
                <h3 className="text-muted-foreground text-xs font-medium tracking-wide uppercase">Related</h3>
                <div className="flex flex-wrap gap-1.5">
                  {detail.related.map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => onSelectRelated(r.id)}
                      className="rounded-full border border-dashed px-2 py-0.5 text-xs hover:bg-accent"
                      style={{ opacity: r.strength === 'strong' ? 1 : 0.65 }}
                    >
                      {r.title}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <Separator />
            <Button asChild variant="outline" size="sm" className="self-start">
              <Link to={`/topic/${detail.id}`}>Open full page</Link>
            </Button>
          </div>
        </ScrollArea>
      )}
    </aside>
  )
}
