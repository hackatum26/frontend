import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { QUIZ_PATHS } from './quizRoute.ts'
import { COURSES, bloomIndex, cardsById, cardsOfCourse, firstLectureOf, getLecture, type Card } from './questions.ts'
import {
  REVIEW_DAYS,
  needsPractice,
  recordResult,
  resetProgress,
  reviewText,
  statusOf,
  useProgress,
  type CardStatus,
} from './progress.ts'
import { setCurrentLecture, useCurrentLecture } from './currentLecture.ts'
import Mascot from './Mascot.tsx'
import { mascotLine, type Mood } from './mascotLines.ts'
import { CardAnswer, CardMeta, FlipCard } from './ui.tsx'
import './LectureGame.css'
import './ReviewDeck.css'

type Filter = 'all' | CardStatus

const FILTERS: { id: Filter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'wrong', label: 'Wrong' },
  { id: 'due', label: 'Due for review' },
  { id: 'correct', label: 'Correct' },
  { id: 'new', label: 'Not seen yet' },
]

const STATUS_LABEL: Record<CardStatus, string> = {
  correct: 'Correct',
  wrong: 'Wrong',
  due: 'Due',
  new: 'New',
}

function byBloom(a: Card, b: Card) {
  return bloomIndex(a.bloom) - bloomIndex(b.bloom)
}

export default function ReviewDeck() {
  const progress = useProgress()
  const lecture = getLecture(useCurrentLecture())
  // One chip per course: its cards are those of all its lectures.
  const cards = cardsOfCourse(lecture.course)
  const [filter, setFilter] = useState<Filter>('all')
  const [practiceIds, setPracticeIds] = useState<string[] | null>(null)

  if (practiceIds) {
    return <Practice ids={practiceIds} onExit={() => setPracticeIds(null)} />
  }

  const withStatus = cards.map((card) => ({ card, status: statusOf(progress, card.id) }))
  const count = (s: CardStatus) => withStatus.filter((c) => c.status === s).length
  const toPractice = withStatus.filter((c) => needsPractice(c.status)).map((c) => c.card)
  const shown = withStatus.filter((c) => filter === 'all' || c.status === filter)
  const seen = cards.length - count('new')

  let mood: Mood = 'idle'
  let message = `Play a ${lecture.course} lesson in the Quiz tab, and your results will show up here.`
  if (toPractice.length > 0) {
    message = `${toPractice.length} ${toPractice.length === 1 ? 'card needs' : 'cards need'} practice or a review. Let’s go!`
  } else if (seen > 0) {
    mood = 'happy'
    message = 'Nothing wrong or due. You’re all caught up!'
  }

  const resetLecture = () => {
    const ok = window.confirm(`Reset your card results for ${lecture.course}? This cannot be undone.`)
    if (ok) resetProgress(cards.map((c) => c.id))
  }

  return (
    <section className="game deck">
      <div className="lecture-tabs" role="group" aria-label="Lecture">
        {COURSES.map((course) => {
          const wrongInCourse = cardsOfCourse(course).filter((c) => needsPractice(statusOf(progress, c.id))).length
          const active = course === lecture.course
          return (
            <button
              key={course}
              type="button"
              className={active ? 'chip active' : 'chip'}
              aria-pressed={active}
              onClick={() => {
                if (!active) setCurrentLecture(firstLectureOf(course))
                setFilter('all')
              }}
            >
              {course}
              {wrongInCourse > 0 && (
                <span className="chip-count chip-wrong" aria-label={`${wrongInCourse} to practice`}>
                  {wrongInCourse}
                </span>
              )}
            </button>
          )
        })}
      </div>

      <div className="deck-head">
        <div>
          <p className="eyebrow">{lecture.course}</p>
          <h1 className="intro-title">My Cards</h1>
        </div>
        <Mascot mood={mood} message={message} size={88} />
      </div>

      <div className="deck-counts">
        <div className="deck-count good">
          <span className="value">{count('correct')}</span>
          <span className="label">correct</span>
        </div>
        <div className="deck-count due">
          <span className="value">{count('due')}</span>
          <span className="label">due for review</span>
        </div>
        <div className="deck-count bad">
          <span className="value">{count('wrong')}</span>
          <span className="label">wrong</span>
        </div>
        <div className="deck-count">
          <span className="value">{count('new')}</span>
          <span className="label">not seen yet</span>
        </div>
      </div>

      <p className="repetition-note">
        🔁 Learning a card once isn’t enough. Every card you know comes back for a review. Due
        cards are expired products in your <Link to={QUIZ_PATHS.market}>Market</Link>.
      </p>

      <div className="deck-actions">
        <button
          type="button"
          className="btn btn-danger btn-large"
          disabled={toPractice.length === 0}
          onClick={() => setPracticeIds([...toPractice].sort(byBloom).map((c) => c.id))}
        >
          Practice wrong &amp; due cards ({toPractice.length})
        </button>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => setPracticeIds([...cards].sort(byBloom).map((c) => c.id))}
        >
          Study all {cards.length} cards
        </button>
      </div>

      <div className="filters" role="group" aria-label="Filter cards">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            className={filter === f.id ? 'chip active' : 'chip'}
            aria-pressed={filter === f.id}
            onClick={() => setFilter(f.id)}
          >
            {f.label}
            <span className="chip-count">{f.id === 'all' ? cards.length : count(f.id)}</span>
          </button>
        ))}
      </div>

      <div className="card-list">
        {shown.length === 0 && <p className="empty">No cards here yet.</p>}
        {shown.map(({ card, status }) => {
          const stats = progress[card.id]
          return (
            <details key={card.id} className={`deck-card status-${status}`}>
              <summary>
                <span className={`status-pill ${status}`}>{STATUS_LABEL[status]}</span>
                <span className="deck-card-prompt">{card.prompt}</span>
              </summary>
              <div className="deck-card-body">
                <CardMeta card={card} />
                <div className="deck-card-answer">
                  <CardAnswer card={card} />
                </div>
                {stats && (
                  <p className="deck-card-stats">
                    ✓ {stats.correct} right · ✗ {stats.wrong} wrong
                    {stats.status === 'correct' &&
                      (status === 'due' ? ' · 🕒 review due now' : ` · next review ${reviewText(stats)}`)}
                  </p>
                )}
              </div>
            </details>
          )
        })}
      </div>

      {seen > 0 && (
        <button type="button" className="link reset" onClick={resetLecture}>
          Reset results for this course
        </button>
      )}
    </section>
  )
}

// ---------- Anki-style practice ----------

type Rating = 'again' | 'hard' | 'good' | 'easy'

const RATINGS: { rating: Rating; label: string; hint: string }[] = [
  { rating: 'again', label: 'Again', hint: 'see it again soon' },
  { rating: 'hard', label: 'Hard', hint: 'end of the deck' },
  { rating: 'good', label: 'Good', hint: 'review later' },
  { rating: 'easy', label: 'Easy', hint: 'review much later' },
]

/** How many cards later an "Again" card comes back. */
const AGAIN_GAP = 2

function Practice({ ids, onExit }: { ids: string[]; onExit: () => void }) {
  const [queue, setQueue] = useState(ids)
  const [flipped, setFlipped] = useState(false)
  const [reaction, setReaction] = useState<{ mood: Mood; message: string } | null>(null)
  const [ratings, setRatings] = useState(0)

  const total = ids.length
  const learned = total - new Set(queue).size
  const card = queue.length > 0 ? cardsById.get(queue[0])! : null

  const rate = (rating: Rating) => {
    if (!card || !flipped) return
    const [current, ...rest] = queue
    const seed = ratings + 1
    if (rating === 'again') {
      recordResult(current, false)
      rest.splice(Math.min(AGAIN_GAP, rest.length), 0, current)
      setReaction({ mood: 'sad', message: mascotLine('sad', seed) })
    } else if (rating === 'hard') {
      rest.push(current)
      setReaction({ mood: 'idle', message: 'Almost! It comes back at the end of the deck.' })
    } else {
      recordResult(current, true, rating === 'easy' ? 2 : 1)
      setReaction({ mood: 'happy', message: mascotLine('happy', seed) })
    }
    setRatings(seed)
    setQueue(rest)
    setFlipped(false)
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const digit = Number(e.key) - 1
      if (e.key === 'Escape') onExit()
      else if (!card) return
      else if (!flipped && (e.key === ' ' || e.key === 'Enter')) setFlipped(true)
      else if (flipped && RATINGS[digit]) rate(RATINGS[digit].rating)
      else return
      e.preventDefault()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  return (
    <section className="game deck">
      <div className="status-top">
        <button type="button" className="btn btn-ghost btn-small" onClick={onExit}>
          ← My Cards
        </button>
        <div
          className="progress"
          role="progressbar"
          aria-label="Cards learned"
          aria-valuemin={0}
          aria-valuemax={total}
          aria-valuenow={learned}
        >
          <div className="progress-fill" style={{ width: `${(learned / total) * 100}%` }} />
        </div>
        <span className="practice-left">{queue.length} left</span>
      </div>

      {card ? (
        <div className="round" key={`${card.id}-${ratings}`}>
          <CardMeta card={card} />
          <FlipCard
            flipped={flipped}
            onFlip={() => setFlipped(true)}
            front={
              <>
                <span className="face-text">{card.prompt}</span>
                {card.code && <pre className="code face-code">{card.code}</pre>}
                {card.options && card.kind === 'choice' && (
                  <ol className="face-options">
                    {card.options.map((o) => (
                      <li key={o}>{o}</li>
                    ))}
                  </ol>
                )}
              </>
            }
            back={<CardAnswer card={card} />}
          />

          <Mascot
            mood={reaction?.mood ?? 'idle'}
            message={reaction?.message ?? 'Answer in your head first, then flip the card.'}
            size={96}
            variant={ratings}
          />

          {flipped ? (
            <div className="ratings">
              {RATINGS.map((r, i) => (
                <button
                  key={r.rating}
                  type="button"
                  className={`btn rating rating-${r.rating}`}
                  onClick={() => rate(r.rating)}
                >
                  <span className="rating-label">
                    <kbd>{i + 1}</kbd> {r.label}
                  </span>
                  <span className="rating-hint">{r.hint}</span>
                </button>
              ))}
            </div>
          ) : (
            <button type="button" className="btn btn-primary" onClick={() => setFlipped(true)}>
              Show answer
            </button>
          )}
        </div>
      ) : (
        <div className="summary">
          <Mascot mood="happy" size={150} message={`Deck done! You learned all ${total} ${total === 1 ? 'card' : 'cards'}.`} />
          <button type="button" className="btn btn-primary btn-large" onClick={onExit}>
            Back to My Cards
          </button>
        </div>
      )}
    </section>
  )
}
