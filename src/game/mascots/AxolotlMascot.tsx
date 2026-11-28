import type { Mood } from '../mascotLines.ts'
import Face from './Face.tsx'

const LABEL: Record<Mood, string> = {
  idle: 'Lumi the axolotl waits for your answer',
  happy: 'Lumi the axolotl cheers',
  sad: 'Lumi the axolotl looks sad',
}

/** Lumi, a pink axolotl with feathery gills. */
export default function AxolotlMascot({ mood, size }: { mood: Mood; size: number }) {
  return (
    <svg className="drawn axolotl" width={size} height={size} viewBox="0 0 100 100" role="img" aria-label={LABEL[mood]}>
      <ellipse className="m-shadow" cx="50" cy="94" rx="30" ry="3.5" />
      <g>
        <g className="m-part-left" style={{ transformOrigin: '22px 56px' }}>
          <path className="axo-gill" d="M22 47 L7 36" />
          <path className="axo-gill" d="M19 56 L3 55" />
          <path className="axo-gill" d="M22 65 L8 75" />
        </g>
        <g className="m-part-right" style={{ transformOrigin: '78px 56px' }}>
          <path className="axo-gill" d="M78 47 L93 36" />
          <path className="axo-gill" d="M81 56 L97 55" />
          <path className="axo-gill" d="M78 65 L92 75" />
        </g>

        <ellipse className="axo-skin" cx="50" cy="60" rx="34" ry="28" />
        <ellipse className="axo-belly" cx="50" cy="75" rx="20" ry="9" />
        <circle className="axo-spot" cx="35" cy="40" r="2.2" />
        <circle className="axo-spot" cx="62" cy="37" r="2.6" />
        <circle className="axo-spot" cx="70" cy="46" r="1.8" />
        <circle className="axo-spot" cx="42" cy="35" r="1.5" />

        <Face mood={mood} eyeY={56} mouthY={68} gap={17} />
      </g>
    </svg>
  )
}
