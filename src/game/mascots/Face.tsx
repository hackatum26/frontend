import type { Mood } from '../mascotLines.ts'

interface FaceProps {
  mood: Mood
  /** Horizontal center of the face. */
  cx?: number
  eyeY: number
  mouthY: number
  /** Distance from the center to each eye. */
  gap: number
  /** Eye size multiplier. */
  eye?: number
}

/** Shared eyes and mouth for the drawn mascots: curious, happy or sad. */
export default function Face({ mood, cx = 50, eyeY, mouthY, gap, eye = 1 }: FaceProps) {
  const lx = cx - gap
  const rx = cx + gap
  const r = 4 * eye

  if (mood === 'happy') {
    return (
      <>
        <path className="m-stroke" d={`M${lx - r - 1} ${eyeY + 1} Q${lx} ${eyeY - r - 3} ${lx + r + 1} ${eyeY + 1}`} />
        <path className="m-stroke" d={`M${rx - r - 1} ${eyeY + 1} Q${rx} ${eyeY - r - 3} ${rx + r + 1} ${eyeY + 1}`} />
        <ellipse className="m-blush" cx={lx - 4} cy={eyeY + 9} rx="5" ry="3" />
        <ellipse className="m-blush" cx={rx + 4} cy={eyeY + 9} rx="5" ry="3" />
        <path className="m-face" d={`M${cx - 7} ${mouthY - 2} Q${cx} ${mouthY + 11} ${cx + 7} ${mouthY - 2} Z`} />
        <ellipse className="m-tongue" cx={cx} cy={mouthY + 4} rx="3.2" ry="2" />
      </>
    )
  }

  if (mood === 'sad') {
    return (
      <>
        <path className="m-stroke thin" d={`M${lx - 6} ${eyeY - r - 6} L${lx + 4} ${eyeY - r - 3}`} />
        <path className="m-stroke thin" d={`M${rx + 6} ${eyeY - r - 6} L${rx - 4} ${eyeY - r - 3}`} />
        <ellipse className="m-face" cx={lx} cy={eyeY + 1} rx={r * 0.85} ry={r} />
        <ellipse className="m-face" cx={rx} cy={eyeY + 1} rx={r * 0.85} ry={r} />
        <circle className="m-glint" cx={lx + 1} cy={eyeY - 0.5} r={r * 0.3} />
        <circle className="m-glint" cx={rx + 1} cy={eyeY - 0.5} r={r * 0.3} />
        <path className="m-tear" d={`M${rx + 3} ${eyeY + 6} Q${rx} ${eyeY + 12} ${rx + 3} ${eyeY + 14} Q${rx + 6} ${eyeY + 12} ${rx + 3} ${eyeY + 6} Z`} />
        <path className="m-stroke thin" d={`M${cx - 6} ${mouthY + 4} Q${cx} ${mouthY - 2} ${cx + 6} ${mouthY + 4}`} />
      </>
    )
  }

  return (
    <>
      <g className="m-blink">
        <ellipse className="m-face" cx={lx} cy={eyeY} rx={r} ry={r * 1.25} />
        <ellipse className="m-face" cx={rx} cy={eyeY} rx={r} ry={r * 1.25} />
        <circle className="m-glint" cx={lx + 1.5} cy={eyeY - 2} r={r * 0.38} />
        <circle className="m-glint" cx={rx + 1.5} cy={eyeY - 2} r={r * 0.38} />
      </g>
      <path className="m-stroke thin" d={`M${cx - 5} ${mouthY} Q${cx} ${mouthY + 4} ${cx + 5} ${mouthY}`} />
    </>
  )
}
