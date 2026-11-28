import { UploadCloud } from 'lucide-react'
import { FIELD } from '@/data/databases-field'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'

/**
 * Placeholder only: no auth, no real upload, no ingestion backend yet.
 * Fleshed out once the ingestion API exists — see src/api/types.ts.
 */
export function AdminPage() {
  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-4 p-8 text-left">
      <div className="flex items-center gap-2">
        <h1 className="text-2xl!">Professor admin</h1>
        <Badge variant="outline">unauthenticated — demo only</Badge>
      </div>
      <p className="text-muted-foreground text-sm">
        Upload Sources for the <strong>{FIELD.title}</strong> field. Ingestion isn't wired up yet — this is a
        placeholder for where that flow will live.
      </p>

      <label className="border-border text-muted-foreground flex flex-col items-center gap-2 rounded-lg border-2 border-dashed px-6 py-12 text-sm">
        <UploadCloud className="size-6" />
        Drop slides or a lecture script here
        <input type="file" multiple disabled className="hidden" />
        <Button type="button" size="sm" variant="outline" disabled>
          Choose files
        </Button>
      </label>
    </div>
  )
}
