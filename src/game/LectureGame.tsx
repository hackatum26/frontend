import { useEffect, useReducer, useState, type Dispatch } from 'react'
import { CARDS, LECTURE, type Card } from './questions.ts'
import {
  MAX_HEARTS,
  currentCard,
  initialState,
  isReview,
  reducer,
  timeLimit,
  type Action,
  type GameState,
  type Rating,
} from './gameState.ts'
import './LectureGame.css'

const SHAPES = ['▲', '◆', '●', '■']
const TILE_COLORS = ['red', 'blue', 'yellow', 'green']

const CHOICE_RATINGS: { rating: Rating; label: string; hint: string }[] = [
  { rating: 'again', label: 'Guessed', hint: 'show again' },
  { rating: 'good', label: 'Good', hint: 'knew it' },
  { rating: 'easy', label: 'Easy', hint: '+5 XP' },
]

const FLASHCARD_RATINGS: { rating: Rating; label: string; hint: string }[] = [
  { rating: 'again', label: 'Again', hint: 'show again' },
  { rating: 'hard', label: 'Hard', hint: '+5 XP' },
  { rating: 'good', label: 'Good', hint: '+10 XP' },
  { rating: 'easy', label: 'Easy', hint: '+15 XP' },
]

export default function LectureGame() {
  const [state, dispatch] = useReducer(reducer, undefined, initialState)
  const [now, setNow] = useState(() => Date.now())

  const inRound = state.phase === 'question' || state.phase === 'feedback'
  const card = inRound ? currentCard(state) : null
  const timedCard = state.phase === 'question' && card && card.kind !== 'flashcard' ? card : null

  // Kahoot countdown: tick while a timed question is open, time out at zero.
  useEffect(() => {
    if (!timedCard) return
    const limit = timeLimit(timedCard)
    const id = window.setInterval(() => {
      const t = Date.now()
      setNow(t)
      if (t - state.startedAt >= limit) dispatch({ type: 'answer', choice: null, at: t })
    }, 100)
    return () => window.clearInterval(id)
  }, [timedCard, state.startedAt])

  useKeyboard(state, dispatch)

  return (
    <section className="game">
      {inRound && <StatusBar state={state} />}

      {state.phase === 'intro' && <Intro onStart={() => dispatch({ type: 'start', at: Date.now() })} />}

      {card && card.kind !== 'flashcard' && (
        <ChoiceRound
          card={card}
          state={state}
          remaining={timeLimit(card) - Math.max(0, now - state.startedAt)}
          dispatch={dispatch}
        />
      )}

      {card && card.kind === 'flashcard' && (
        <FlashcardRound card={card} state={state} dispatch={dispatch} />
      )}

      {(state.phase === 'finished' || state.phase === 'gameover') && (
        <Summary state={state} onRestart={() => dispatch({ type: 'start', at: Date.now() })} />
      )}
    </section>
  )
}

function useKeyboard(state: GameState, dispatch: Dispatch<Action>) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const at = Date.now()
      const digit = Number(e.key) - 1
      let handled = true

      if (state.phase === 'intro' && e.key === 'Enter') {
        dispatch({ type: 'start', at })
      } else if (state.phase === 'question') {
        const card = currentCard(state)
        if (card.kind !== 'flashcard' && digit >= 0 && digit < (card.options?.length ?? 0)) {
          dispatch({ type: 'answer', choice: digit, at })
        } else if (card.kind === 'flashcard' && !state.flipped && (e.key === ' ' || e.key === 'Enter')) {
          dispatch({ type: 'flip' })
        } else if (card.kind === 'flashcard' && state.flipped && FLASHCARD_RATINGS[digit]) {
          dispatch({ type: 'rate', rating: FLASHCARD_RATINGS[digit].rating, at })
        } else {
          handled = false
        }
      } else if (state.phase === 'feedback') {
        if (state.result?.correct && CHOICE_RATINGS[digit]) {
          dispatch({ type: 'rate', rating: CHOICE_RATINGS[digit].rating, at })
        } else if (!state.result?.correct && e.key === 'Enter') {
          dispatch({ type: 'next', at })
        } else {
          handled = false
        }
      } else {
        handled = false
      }

      if (handled) e.preventDefault()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [state, dispatch])
}

function Intro({ onStart }: { onStart: () => void }) {
  return (
    <div className="intro">
      <p className="eyebrow">{LECTURE.course}</p>
      <h1 className="intro-title">{LECTURE.title}</h1>
      <p className="intro-text">{LECTURE.intro}</p>

      <ul className="modes">
        <li>
          <span className="mode-icon" aria-hidden="true">⏱️</span>
          <strong>Answer fast</strong>
          <span>Quicker answers and streaks earn more points.</span>
        </li>
        <li>
          <span className="mode-icon" aria-hidden="true">❤️</span>
          <strong>Three hearts</strong>
          <span>Each wrong answer or timeout costs a heart. Keep your streak going.</span>
        </li>
        <li>
          <span className="mode-icon" aria-hidden="true">🃏</span>
          <strong>Rate your cards</strong>
          <span>Cards you miss or rate “Again” come back a few cards later.</span>
        </li>
      </ul>

      <button type="button" className="btn btn-primary btn-large" onClick={onStart}>
        Start lesson · {CARDS.length} cards
      </button>
      <p className="key-hint">Keyboard: 1–4 to answer or rate, Space to flip, Enter to continue</p>
    </div>
  )
}

function StatusBar({ state }: { state: GameState }) {
  const progress = state.mastered.length / CARDS.length
  return (
    <header className="status">
      <div
        className="progress"
        role="progressbar"
        aria-label="Cards mastered"
        aria-valuemin={0}
        aria-valuemax={CARDS.length}
        aria-valuenow={state.mastered.length}
      >
        <div className="progress-fill" style={{ width: `${progress * 100}%` }} />
      </div>
      <div className="stats">
        <span className="stat hearts" aria-label={`${state.hearts} of ${MAX_HEARTS} hearts left`}>
          {Array.from({ length: MAX_HEARTS }, (_, i) => (
            <span key={i} className={i < state.hearts ? 'heart' : 'heart lost'} aria-hidden="true">
              ❤️
            </span>
          ))}
        </span>
        <span className={state.streak >= 2 ? 'stat streak hot' : 'stat streak'} title="Streak">
          🔥 {state.streak}
        </span>
        <span className="stat" title="XP">⚡ {state.xp} XP</span>
        <span className="stat score" title="Points">{state.score.toLocaleString()} pts</span>
      </div>
    </header>
  )
}

function CardMeta({ card, review }: { card: Card; review: boolean }) {
  return (
    <div className="card-meta">
      <span className="badge">{card.topic}</span>
      {review && <span className="badge badge-review">Review</span>}
    </div>
  )
}

interface ChoiceRoundProps {
  card: Card
  state: GameState
  remaining: number
  dispatch: Dispatch<Action>
}

function ChoiceRound({ card, state, remaining, dispatch }: ChoiceRoundProps) {
  const answered = state.phase === 'feedback'
  const result = state.result
  const limit = timeLimit(card)
  const shown = answered ? 0 : Math.max(0, remaining)
  const options = card.options ?? []

  return (
    <div className="round" key={`${state.pos}`}>
      <CardMeta card={card} review={isReview(state)} />

      {!answered && (
        <div className="timer" aria-label={`${Math.ceil(shown / 1000)} seconds left`}>
          <div
            className={shown < 5000 ? 'timer-fill urgent' : 'timer-fill'}
            style={{ width: `${(shown / limit) * 100}%` }}
          />
          <span className="timer-count">{Math.ceil(shown / 1000)}</span>
        </div>
      )}

      <h2 className="prompt">{card.prompt}</h2>
      {card.code && <pre className="code">{card.code}</pre>}

      <div className={card.kind === 'truefalse' ? 'tiles tiles-two' : 'tiles'}>
        {options.map((option, i) => {
          let tileState = ''
          if (answered) {
            if (i === card.answer) tileState = 'correct'
            else if (i === result?.choice) tileState = 'wrong'
            else tileState = 'dim'
          }
          return (
            <button
              key={option}
              type="button"
              className={`tile tile-${TILE_COLORS[i]} ${tileState}`}
              disabled={answered}
              onClick={() => dispatch({ type: 'answer', choice: i, at: Date.now() })}
            >
              <span className="tile-shape" aria-hidden="true">{SHAPES[i]}</span>
              <span className="tile-text">{option}</span>
              {tileState === 'correct' && <span className="tile-mark" aria-label="correct">✓</span>}
              {tileState === 'wrong' && <span className="tile-mark" aria-label="your answer">✗</span>}
            </button>
          )
        })}
      </div>

      {answered && result && (
        <div className={result.correct ? 'feedback good' : 'feedback bad'} role="status">
          <div className="feedback-head">
            <strong>
              {result.correct
                ? 'Correct!'
                : result.choice === null
                  ? 'Time’s up!'
                  : 'Not quite.'}
            </strong>
            {result.correct ? (
              <span className="reward">
                +{result.points} pts · +{result.xp} XP
              </span>
            ) : (
              <span className="reward">−1 ❤️ · this card comes back later</span>
            )}
          </div>
          {!result.correct && (
            <p className="feedback-answer">
              Correct answer: <strong>{options[card.answer ?? 0]}</strong>
            </p>
          )}
          <p className="explanation">{card.explanation}</p>

          {result.correct ? (
            <>
              <p className="rate-label">How well did you know it?</p>
              <RatingButtons
                ratings={CHOICE_RATINGS}
                onRate={(rating) => dispatch({ type: 'rate', rating, at: Date.now() })}
              />
            </>
          ) : (
            <button
              type="button"
              className="btn btn-danger"
              onClick={() => dispatch({ type: 'next', at: Date.now() })}
            >
              Continue
            </button>
          )}
        </div>
      )}
    </div>
  )
}

interface FlashcardRoundProps {
  card: Card
  state: GameState
  dispatch: Dispatch<Action>
}

function FlashcardRound({ card, state, dispatch }: FlashcardRoundProps) {
  return (
    <div className="round" key={`${state.pos}`}>
      <CardMeta card={card} review={isReview(state)} />
      <p className="eyebrow">Flashcard · try to recall before flipping</p>

      <button
        type="button"
        className={state.flipped ? 'flashcard flipped' : 'flashcard'}
        onClick={() => dispatch({ type: 'flip' })}
        aria-label={state.flipped ? 'Answer shown' : 'Flip card to show the answer'}
      >
        <span className="flashcard-inner">
          <span className="flashcard-face front">
            <span className="face-label">Question</span>
            <span className="face-text">{card.prompt}</span>
            <span className="face-hint">Click or press Space to flip</span>
          </span>
          <span className="flashcard-face back">
            <span className="face-label">Answer</span>
            <span className="face-text">{card.explanation}</span>
          </span>
        </span>
      </button>

      {state.flipped ? (
        <>
          <p className="rate-label">How well did you remember it?</p>
          <RatingButtons
            ratings={FLASHCARD_RATINGS}
            onRate={(rating) => dispatch({ type: 'rate', rating, at: Date.now() })}
          />
        </>
      ) : (
        <button type="button" className="btn btn-primary" onClick={() => dispatch({ type: 'flip' })}>
          Show answer
        </button>
      )}
    </div>
  )
}

function RatingButtons({
  ratings,
  onRate,
}: {
  ratings: { rating: Rating; label: string; hint: string }[]
  onRate: (rating: Rating) => void
}) {
  return (
    <div className="ratings">
      {ratings.map((r, i) => (
        <button
          key={r.rating}
          type="button"
          className={`btn rating rating-${r.rating}`}
          onClick={() => onRate(r.rating)}
        >
          <span className="rating-label">
            <kbd>{i + 1}</kbd> {r.label}
          </span>
          <span className="rating-hint">{r.hint}</span>
        </button>
      ))}
    </div>
  )
}

function Summary({ state, onRestart }: { state: GameState; onRestart: () => void }) {
  const won = state.phase === 'finished'
  const accuracy = state.answered ? Math.round((state.correct / state.answered) * 100) : 0
  const reviewCards = CARDS.filter((c) => state.struggled.includes(c.id))

  return (
    <div className="summary">
      <div className="summary-icon" aria-hidden="true">{won ? '🏆' : '💔'}</div>
      <h1 className="intro-title">{won ? 'Lesson complete!' : 'Out of hearts'}</h1>
      <p className="intro-text">
        {won
          ? 'The kingdom’s data is safe. Archmage Tabula is impressed.'
          : `You mastered ${state.mastered.length} of ${CARDS.length} cards. The dragons got this round. Try again!`}
      </p>

      <div className="summary-stats">
        <div className="summary-stat">
          <span className="value">{state.score.toLocaleString()}</span>
          <span className="label">points</span>
        </div>
        <div className="summary-stat">
          <span className="value">{state.xp}</span>
          <span className="label">XP</span>
        </div>
        <div className="summary-stat">
          <span className="value">{accuracy}%</span>
          <span className="label">accuracy</span>
        </div>
        <div className="summary-stat">
          <span className="value">🔥 {state.bestStreak}</span>
          <span className="label">best streak</span>
        </div>
      </div>

      {reviewCards.length > 0 && (
        <div className="review-deck">
          <h2>Cards to review</h2>
          {reviewCards.map((c) => (
            <details key={c.id} className="review-card">
              <summary>
                <span className="badge">{c.topic}</span> {c.prompt}
              </summary>
              {c.options && c.answer !== undefined && (
                <p className="feedback-answer">
                  Answer: <strong>{c.options[c.answer]}</strong>
                </p>
              )}
              <p className="explanation">{c.explanation}</p>
            </details>
          ))}
        </div>
      )}

      <button type="button" className="btn btn-primary btn-large" onClick={onRestart}>
        {won ? 'Play again' : 'Try again'}
      </button>
    </div>
  )
}
