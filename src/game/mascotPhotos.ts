import type { Mood } from './mascotLines.ts'

// Photo packs: every picture in src/assets/<pack id>/<happy|sad|neutral>/ is picked up
// automatically. To add a picture, drop a .jpg/.png/.webp into the right folder.

const FOLDER_TO_MOOD: Record<string, Mood> = {
  neutral: 'idle',
  happy: 'happy',
  sad: 'sad',
}

const modules = import.meta.glob<string>('../assets/*/{happy,sad,neutral}/*.{jpg,jpeg,png,webp}', {
  eager: true,
  import: 'default',
})

const photosByPack: Record<string, Record<Mood, string[]>> = {}

for (const path of Object.keys(modules).sort()) {
  const match = path.match(/\/assets\/([^/]+)\/(happy|sad|neutral)\//)
  if (!match) continue
  const [, packId, folder] = match
  photosByPack[packId] ??= { idle: [], happy: [], sad: [] }
  photosByPack[packId][FOLDER_TO_MOOD[folder]].push(modules[path])
}

/** Pictures of a photo pack for one mood (empty if there are none yet). */
export function packPhotos(packId: string, mood: Mood): string[] {
  return photosByPack[packId]?.[mood] ?? []
}
