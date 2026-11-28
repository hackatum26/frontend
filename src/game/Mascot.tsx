import FoxMascot from './FoxMascot.tsx'
import { DEFAULT_PACK } from './mascotPacks.ts'
import type { Mood } from './mascotLines.ts'
import { useRewards } from './rewards.ts'
import './Mascot.css'

// Pingu pack: every picture in these folders is picked up automatically.
// To add one, drop a .jpg/.png into src/assets/pingu/<happy|sad|neutral>/.
function urls(modules: Record<string, string>): string[] {
  return Object.keys(modules)
    .sort()
    .map((path) => modules[path])
}

const PINGU_PICTURES: Record<Mood, string[]> = {
  idle: urls(import.meta.glob<string>('../assets/pingu/neutral/*.{jpg,jpeg,png,webp}', { eager: true, import: 'default' })),
  happy: urls(import.meta.glob<string>('../assets/pingu/happy/*.{jpg,jpeg,png,webp}', { eager: true, import: 'default' })),
  sad: urls(import.meta.glob<string>('../assets/pingu/sad/*.{jpg,jpeg,png,webp}', { eager: true, import: 'default' })),
}

const PINGU_ALT: Record<Mood, string> = {
  idle: 'Pingu waits for your answer',
  happy: 'Pingu cheers',
  sad: 'Pingu is upset',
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
  const pictures = PINGU_PICTURES[mood]
  const usePingu = packId === 'pingu' && pictures.length > 0

  return (
    <div className={`mascot mascot-${mood}`}>
      {usePingu ? (
        // Re-mount on change so the reaction animation plays every time.
        <div
          className="mascot-art mascot-photo"
          style={{ width: size, height: size }}
          key={`${mood}-${variant % pictures.length}`}
        >
          <img src={pictures[variant % pictures.length]} alt={PINGU_ALT[mood]} />
        </div>
      ) : (
        <div className="mascot-art mascot-drawing" key={`${DEFAULT_PACK}-${mood}`}>
          <FoxMascot mood={mood} size={size} />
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
