import type { Mood } from '../mascotLines.ts'
import Face from './Face.tsx'

const LABEL: Record<Mood, string> = {
  idle: 'Miso the cat waits for your answer',
  happy: 'Miso the cat cheers',
  sad: 'Miso the cat looks sad',
}

/** Miso, a round grey tabby cat. */
export default function CatMascot({ mood, size }: { mood: Mood; size: number }) {
  return (
    <svg className="drawn cat" width={size} height={size} viewBox="0 0 100 100" role="img" aria-label={LABEL[mood]}>
      <ellipse className="m-shadow" cx="50" cy="95" rx="28" ry="3.5" />
      <g>
        <g className="m-part-left" style={{ transformOrigin: '32px 38px' }}>
          <path className="cat-fur" d="M18 46 L24 10 L45 30 Z" />
          <path className="cat-inner" d="M24 38 L27 20 L38 30 Z" />
        </g>
        <g className="m-part-right" style={{ transformOrigin: '68px 38px' }}>
          <path className="cat-fur" d="M82 46 L76 10 L55 30 Z" />
          <path className="cat-inner" d="M76 38 L73 20 L62 30 Z" />
        </g>

        <ellipse className="cat-fur" cx="50" cy="58" rx="35" ry="30" />
        <path className="cat-stripe" d="M43 30 Q44 35 43 40" />
        <path className="cat-stripe" d="M50 29 L50 40" />
        <path className="cat-stripe" d="M57 30 Q56 35 57 40" />
        <path className="cat-stripe" d="M16 56 L24 57" />
        <path className="cat-stripe" d="M84 56 L76 57" />

        <ellipse className="cat-muzzle" cx="50" cy="71" rx="15" ry="10" />
        <Face mood={mood} eyeY={54} mouthY={75} gap={15} />
        <path className="cat-nose" d="M46.5 66.5 L53.5 66.5 L50 70.5 Z" />

        <path className="cat-whisker" d="M33 69 L15 65" />
        <path className="cat-whisker" d="M33 73 L15 75" />
        <path className="cat-whisker" d="M67 69 L85 65" />
        <path className="cat-whisker" d="M67 73 L85 75" />
      </g>
    </svg>
  )
}
