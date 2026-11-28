import type { Mood } from '../mascotLines.ts'
import Face from './Face.tsx'

const LABEL: Record<Mood, string> = {
  idle: 'Sprout the plant waits for your answer',
  happy: 'Sprout the plant cheers',
  sad: 'Sprout the plant wilts',
}

/** Sprout, a little plant in a clay pot. */
export default function SproutMascot({ mood, size }: { mood: Mood; size: number }) {
  return (
    <svg className="drawn sprout" width={size} height={size} viewBox="0 0 100 100" role="img" aria-label={LABEL[mood]}>
      <ellipse className="m-shadow" cx="50" cy="96" rx="22" ry="3" />
      <g>
        <path className="sprout-stem" d="M50 62 Q48 50 50 38" />

        <g className="m-part-left" style={{ transformOrigin: '50px 46px' }}>
          <path className="sprout-leaf" d="M50 46 Q32 26 14 36 Q30 54 50 46 Z" />
          <path className="sprout-vein" d="M48 45 Q34 39 21 37" />
        </g>
        <g className="m-part-right" style={{ transformOrigin: '50px 46px' }}>
          <path className="sprout-leaf" d="M50 46 Q68 26 86 36 Q70 54 50 46 Z" />
          <path className="sprout-vein" d="M52 45 Q66 39 79 37" />
        </g>
        <g className="sprout-top" style={{ transformOrigin: '50px 38px' }}>
          <path className="sprout-leaf light" d="M50 38 Q41 22 50 8 Q59 22 50 38 Z" />
          {mood === 'happy' && (
            <g className="sprout-flower">
              <circle cx="50" cy="6" r="3.5" />
              <circle cx="45" cy="9.5" r="3.5" />
              <circle cx="55" cy="9.5" r="3.5" />
              <circle cx="47" cy="14" r="3.5" />
              <circle cx="53" cy="14" r="3.5" />
              <circle className="sprout-flower-center" cx="50" cy="10.5" r="3" />
            </g>
          )}
        </g>

        <path className="sprout-pot" d="M30 66 L70 66 L64 94 L36 94 Z" />
        <rect className="sprout-rim" x="25" y="58" width="50" height="10" rx="4" />
        <Face mood={mood} eyeY={77} mouthY={86} gap={10} eye={0.8} />
      </g>
    </svg>
  )
}
