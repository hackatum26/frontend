import type { Mood } from './mascotLines.ts'

const LABEL: Record<Mood, string> = {
  idle: 'Fenn the fox waits for your answer',
  happy: 'Fenn the fox cheers',
  sad: 'Fenn the fox looks sad',
}

/** Fenn, the default mascot: a round little fox drawn in SVG. */
export default function FoxMascot({ mood, size }: { mood: Mood; size: number }) {
  const happy = mood === 'happy'
  const sad = mood === 'sad'

  return (
    <svg
      className="fox"
      width={size}
      height={size}
      viewBox="0 0 100 100"
      role="img"
      aria-label={LABEL[mood]}
    >
      <ellipse className="fox-shadow" cx="50" cy="95" rx="28" ry="3.5" />

      <g className="fox-figure">
        {/* ears: perked up, wiggling when happy, drooping when sad */}
        <g className="fox-ear fox-ear-left">
          <path className="fox-fur" d="M20 44 L24 8 L48 30 Z" />
          <path className="fox-ear-inner" d="M26 36 L28 18 L40 30 Z" />
          <path className="fox-dark" d="M24 8 L27 17 L32 15 Z" />
        </g>
        <g className="fox-ear fox-ear-right">
          <path className="fox-fur" d="M80 44 L76 8 L52 30 Z" />
          <path className="fox-ear-inner" d="M74 36 L72 18 L60 30 Z" />
          <path className="fox-dark" d="M76 8 L73 17 L68 15 Z" />
        </g>

        {/* head */}
        <ellipse className="fox-fur" cx="50" cy="58" rx="36" ry="31" />
        {/* forehead stripe */}
        <path className="fox-fur-light" d="M44 30 Q50 26 56 30 L52 44 Q50 46 48 44 Z" />
        {/* white cheeks and muzzle */}
        <path
          className="fox-white"
          d="M15 62 Q30 56 50 70 Q70 56 85 62 Q80 88 50 89 Q20 88 15 62 Z"
        />

        {/* eyes */}
        {happy && (
          <>
            <path className="fox-line" d="M30 55 Q36 47 42 55" />
            <path className="fox-line" d="M58 55 Q64 47 70 55" />
          </>
        )}
        {mood === 'idle' && (
          <g className="fox-eyes-blink">
            <ellipse className="fox-eye" cx="36" cy="53" rx="4" ry="5" />
            <ellipse className="fox-eye" cx="64" cy="53" rx="4" ry="5" />
            <circle className="fox-glint" cx="37.5" cy="51" r="1.5" />
            <circle className="fox-glint" cx="65.5" cy="51" r="1.5" />
          </g>
        )}
        {sad && (
          <>
            <path className="fox-line thin" d="M29 44 L41 47" />
            <path className="fox-line thin" d="M71 44 L59 47" />
            <ellipse className="fox-eye" cx="36" cy="55" rx="3.5" ry="4" />
            <ellipse className="fox-eye" cx="64" cy="55" rx="3.5" ry="4" />
            <circle className="fox-glint" cx="37" cy="53.5" r="1.2" />
            <circle className="fox-glint" cx="65" cy="53.5" r="1.2" />
            <path className="fox-tear" d="M67 61 Q64 67 67 69 Q70 67 67 61 Z" />
          </>
        )}

        {/* blush */}
        {happy && (
          <>
            <ellipse className="fox-blush" cx="26" cy="66" rx="5" ry="3" />
            <ellipse className="fox-blush" cx="74" cy="66" rx="5" ry="3" />
          </>
        )}

        {/* nose */}
        <ellipse className="fox-dark" cx="50" cy="70" rx="4.5" ry="3.2" />

        {/* mouth */}
        {happy && (
          <>
            <path className="fox-mouth" d="M41 75 Q50 88 59 75 Z" />
            <path className="fox-tongue" d="M46 80.5 Q50 85 54 80.5 Q50 78.5 46 80.5 Z" />
          </>
        )}
        {mood === 'idle' && <path className="fox-line thin" d="M44 76 Q47 79 50 76 Q53 79 56 76" />}
        {sad && <path className="fox-line thin" d="M43 81 Q50 75 57 81" />}
      </g>
    </svg>
  )
}
