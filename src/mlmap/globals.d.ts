import type { MapData, Questions } from '@/api/types'

// Set by src/main.tsx before the feature's modules are imported: data.ts and
// markdown.ts read these at module scope, exactly as in the reference app.
declare global {
  interface Window {
    MAP_DATA: MapData
    QUESTIONS?: Questions
  }
}

export {}
