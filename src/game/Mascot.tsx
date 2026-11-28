import type { ComponentType } from 'react'
import FoxMascot from './FoxMascot.tsx'
import AxolotlMascot from './mascots/AxolotlMascot.tsx'
import CatMascot from './mascots/CatMascot.tsx'
import SproutMascot from './mascots/SproutMascot.tsx'
import type { Mood } from './mascotLines.ts'
import { packsById } from './mascotPacks.ts'
import { packPhotos } from './mascotPhotos.ts'
import { useRewards } from './rewards.ts'
import './Mascot.css'

/** Drawn mascots by pack ID. Unknown packs fall back to the fox. */
const DRAWINGS: Record<string, ComponentType<{ mood: Mood; size: number }>> = {
  fox: FoxMascot,
  cat: CatMascot,
  sprout: SproutMascot,
  axolotl: AxolotlMascot,
}

const MOOD_TEXT: Record<Mood, string> = {
  idle: 'waits for your answer',
  happy: 'cheers',
  sad: 'is upset',
}

interface MascotProps {
  mood: Mood
  message?: string
  size?: number
  /** Picks which picture to show; keep it stable while one card is on screen. */
  variant?: number
  /** Show a specific pack instead of the one the player picked (used in the shop). */
  pack?: string
}

/** The player's mascot. Which one depends on the pack picked in the Mascots tab. */
export default function Mascot({ mood, message, size = 96, variant = 0, pack }: MascotProps) {
  const rewards = useRewards()
  const packId = pack ?? rewards.active
  const info = packsById.get(packId)
  // Photo packs show their pictures; while a mood has none yet, the fox stands in.
  const pictures = info?.photos ? packPhotos(packId, mood) : []
  const Drawing = DRAWINGS[packId] ?? FoxMascot

  return (
    <div className={`mascot mascot-${mood}`}>
      {pictures.length > 0 ? (
        // Re-mount on change so the reaction animation plays every time.
        <div
          className="mascot-art mascot-photo"
          style={{ width: size, height: size }}
          key={`${packId}-${mood}-${variant % pictures.length}`}
        >
          <img src={pictures[variant % pictures.length]} alt={`${info?.name ?? 'Mascot'} ${MOOD_TEXT[mood]}`} />
        </div>
      ) : (
        <div className="mascot-art mascot-drawing" key={`${packId}-${mood}`}>
          <Drawing mood={mood} size={size} />
        </div>
      )}
      {message && (
        <p className="mascot-bubble" aria-live="polite">
          {message}
        </p>
      )}
    </div>
  )
}
