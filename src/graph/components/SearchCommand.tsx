import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import { searchTopics } from '@/api/client'
import type { SearchHit } from '@/api/types'
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command'
import { FIELD_ID } from '../useFieldMap'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function SearchCommand({ open, onOpenChange }: Props) {
  const [query, setQuery] = useState('')
  const [hits, setHits] = useState<SearchHit[]>([])
  const navigate = useNavigate()

  useEffect(() => {
    if (!query.trim()) {
      setHits([])
      return
    }
    let cancelled = false
    const id = setTimeout(() => {
      searchTopics(FIELD_ID, query).then((results) => {
        if (!cancelled) setHits(results)
      })
    }, 120)
    return () => {
      cancelled = true
      clearTimeout(id)
    }
  }, [query])

  function select(topicId: string) {
    onOpenChange(false)
    setQuery('')
    navigate(`/map/${topicId}`)
  }

  return (
    <CommandDialog open={open} onOpenChange={onOpenChange} title="Search topics" description="Search the field by topic title or text">
      <CommandInput placeholder="Search topics…" value={query} onValueChange={setQuery} />
      <CommandList>
        <CommandEmpty>{query.trim() ? 'No topics found.' : 'Type to search.'}</CommandEmpty>
        <CommandGroup heading="Topics">
          {hits.map((hit) => (
            <CommandItem key={hit.topicId} value={hit.topicId} onSelect={() => select(hit.topicId)}>
              <div className="flex flex-col">
                <span className="font-medium">{hit.title}</span>
                <span className="text-muted-foreground text-xs">{hit.snippet}</span>
              </div>
            </CommandItem>
          ))}
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  )
}
