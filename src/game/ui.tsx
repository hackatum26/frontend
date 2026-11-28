import type { ReactNode } from 'react'
import { BLOOM_LEVELS, bloomIndex, type BloomLevel, type Card } from './questions.ts'

export function BloomBadge({ level }: { level: BloomLevel }) {
  const index = bloomIndex(level)
  const info = BLOOM_LEVELS[index]
  return (
    <span className={`badge badge-bloom bloom-${index + 1}`} title={info.description}>
      {info.label}
      <span className="bloom-dots" aria-label={`difficulty ${index + 1} of ${BLOOM_LEVELS.length}`}>
        {'●'.repeat(index + 1)}
        {'○'.repeat(BLOOM_LEVELS.length - index - 1)}
      </span>
    </span>
  )
}

export function CardMeta({ card, review = false }: { card: Card; review?: boolean }) {
  return (
    <div className="card-meta">
      <BloomBadge level={card.bloom} />
      <span className="badge">{card.topic}</span>
      {review && <span className="badge badge-review">Second try</span>}
    </div>
  )
}

/** The answer side of a card: correct option (if any), explanation and model code. */
export function CardAnswer({ card }: { card: Card }) {
  return (
    <>
      {card.options && card.answer !== undefined && (
        <span className="face-answer">{card.options[card.answer]}</span>
      )}
      <span className="face-text">{card.explanation}</span>
      {card.answerCode && <pre className="code face-code">{card.answerCode}</pre>}
    </>
  )
}

interface FlipCardProps {
  front: ReactNode
  back: ReactNode
  flipped: boolean
  onFlip: () => void
}

/** Anki-style card that flips on click. */
export function FlipCard({ front, back, flipped, onFlip }: FlipCardProps) {
  return (
    <button
      type="button"
      className={flipped ? 'flashcard flipped' : 'flashcard'}
      onClick={onFlip}
      aria-label={flipped ? 'Answer shown' : 'Flip card to show the answer'}
    >
      <span className="flashcard-inner">
        <span className="flashcard-face front">
          <span className="face-label">Question</span>
          {front}
          <span className="face-hint">Click or press Space to flip</span>
        </span>
        <span className="flashcard-face back">
          <span className="face-label">Answer</span>
          {back}
        </span>
      </span>
    </button>
  )
}
