import { useEffect, useState } from 'react'
import { ArrowLeft } from 'lucide-react'
import { Link, useParams } from 'react-router'
import { getTopic } from '@/api/client'
import type { TopicDetail } from '@/api/types'
import { Badge } from '@/components/ui/badge'
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'

export function TopicPage() {
  const { topicId } = useParams<{ topicId: string }>()
  const [detail, setDetail] = useState<TopicDetail | null>(null)

  useEffect(() => {
    if (!topicId) return
    setDetail(null)
    getTopic(topicId).then(setDetail)
  }, [topicId])

  if (!detail) {
    return (
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-3 p-8">
        <Skeleton className="h-6 w-1/3" />
        <Skeleton className="h-8 w-2/3" />
        <Skeleton className="h-24 w-full" />
      </div>
    )
  }

  return (
    <div className="mx-auto w-full max-w-2xl p-8 text-left">
      <Button asChild variant="ghost" size="sm" className="mb-4 -ml-2">
        <Link to={`/map/${detail.id}`}>
          <ArrowLeft className="size-3.5" /> Back to map
        </Link>
      </Button>

      <Breadcrumb>
        <BreadcrumbList>
          {detail.path.map((p, i) => (
            <span key={p.id} className="contents">
              {i > 0 && <BreadcrumbSeparator />}
              <BreadcrumbItem>
                {i === detail.path.length - 1 ? (
                  <BreadcrumbPage>{p.title}</BreadcrumbPage>
                ) : (
                  <BreadcrumbLink asChild>
                    <Link to={`/map/${p.id}`}>{p.title}</Link>
                  </BreadcrumbLink>
                )}
              </BreadcrumbItem>
            </span>
          ))}
        </BreadcrumbList>
      </Breadcrumb>

      <h1 className="mt-3 mb-1 text-3xl! leading-tight!">{detail.title}</h1>
      <p className="text-muted-foreground mb-6">{detail.summary}</p>

      <p className="mb-8 text-base leading-relaxed">{detail.body}</p>

      {detail.lectures.length > 0 && (
        <section className="mb-6">
          <h2 className="text-muted-foreground mb-2 text-xs! font-medium! tracking-wide uppercase">In the lectures</h2>
          <div className="flex flex-wrap gap-1.5">
            {detail.lectures.map((l) => (
              <Badge key={l.id} variant="secondary" className="font-normal">
                {l.courseTitle} · {l.number} {l.title}
              </Badge>
            ))}
          </div>
        </section>
      )}

      {detail.sources.length > 0 && (
        <section className="mb-6">
          <h2 className="text-muted-foreground mb-2 text-xs! font-medium! tracking-wide uppercase">Sources</h2>
          <ul className="flex flex-col gap-1 text-sm">
            {detail.sources.map((s) => (
              <li key={s.id} className="text-muted-foreground">
                {s.title}
                {s.fromPage != null && <> · S. {s.fromPage}–{s.toPage}</>}
              </li>
            ))}
          </ul>
        </section>
      )}

      {detail.related.length > 0 && (
        <section>
          <h2 className="text-muted-foreground mb-2 text-xs! font-medium! tracking-wide uppercase">Related</h2>
          <div className="flex flex-wrap gap-1.5">
            {detail.related.map((r) => (
              <Link
                key={r.id}
                to={`/map/${r.id}`}
                className="rounded-full border border-dashed px-2 py-0.5 text-xs hover:bg-accent"
                style={{ opacity: r.strength === 'strong' ? 1 : 0.65 }}
              >
                {r.title}
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
