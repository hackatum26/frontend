import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { QUIZ_PATHS } from './quizRoute.ts'
import {
  BLOOM_LEVELS,
  LECTURES,
  cardsById,
  getLecture,
  pickSessionCards,
  type BloomLevel,
  type Card,
} from './questions.ts'
import { setCurrentLecture, useCurrentLecture } from './currentLecture.ts'
import {
  POINTS_PER_CORRECT,
  streakBonus,
  SESSION_SIZE,
  currentCard,
  isReview,
  loadSession,
  reducer,
  saveSession,
  timeLimit,
  type Action,
  type GameState,
  type Result,
} from './gameState.ts'
import { recordResult } from './progress.ts'
import { addPoints } from './rewards.ts'
import { loadJson, saveJson } from './storage.ts'
import Mascot from './Mascot.tsx'
import { mascotLine, type Mood } from './mascotLines.ts'
import { CardAnswer, CardMeta, FlipCard } from './ui.tsx'
import './LectureGame.css'

const SHAPES = ['▲', '◆', '●', '■']
const TILE_COLORS = ['red', 'blue', 'yellow', 'green']
const LEVELS_KEY = 'dbquest.levels.v1'

type Act = (action: Action) => void

function loadLevels(): BloomLevel[] {
  const saved = loadJson<BloomLevel[]>(LEVELS_KEY)
  const valid = saved?.filter((l) => BLOOM_LEVELS.some((b) => b.id === l))
  return valid && valid.length > 0 ? valid : BLOOM_LEVELS.map((l) => l.id)
}

export default function LectureGame() {
  const [state, setState] = useState<GameState>(loadSession)
  const stateRef = useRef(state)
  const [levels, setLevels] = useState<BloomLevel[]>(loadLevels)
  const lectureId = useCurrentLecture()
  const [now, setNow] = useState(() => Date.now())

  // Runs the reducer, saves the session and records the result for the My Cards tab.
  const act = useCallback<Act>((action) => {
    const prev = stateRef.current
    const next = reducer(prev, action)
    if (next === prev) return
    stateRef.current = next
    setState(next)
    saveSession(next)
    if (prev.phase === 'question' && next.phase === 'feedback' && next.result) {
      recordResult(currentCard(prev).id, next.result.correct)
      // Points also go into the wallet for the Mascots tab.
      if (next.result.correct) addPoints(next.result.points)
    }
  }, [])

  const startNew = useCallback(() => {
    act({
      type: 'start',
      lectureId,
      cardIds: pickSessionCards(lectureId, levels, SESSION_SIZE),
      at: Date.now(),
    })
  }, [act, levels, lectureId])

  const resume = useCallback(() => {
    // Show the paused session's lecture in My Cards too.
    setCurrentLecture(stateRef.current.lectureId)
    act({ type: 'resume', at: Date.now() })
  }, [act])

  const inRound = state.phase === 'question' || state.phase === 'feedback'
  const card = inRound ? currentCard(state) : null
  const timedCard = state.phase === 'question' && card && card.kind !== 'flashcard' ? card : null

  // Countdown: tick while a timed question is open, time out at zero.
  useEffect(() => {
    if (!timedCard) return
    const limit = timeLimit(timedCard)
    const id = window.setInterval(() => {
      const t = Date.now()
      setNow(t)
      if (t - state.startedAt >= limit) act({ type: 'answer', choice: null, at: t })
    }, 100)
    return () => window.clearInterval(id)
  }, [timedCard, state.startedAt, act])

  useKeyboard(state, act, startNew, resume)

  const changeLevels = (next: BloomLevel[]) => {
    setLevels(next)
    saveJson(LEVELS_KEY, next)
  }

  return (
    <section className="game">
      {inRound && <StatusBar state={state} onPause={() => act({ type: 'pause' })} />}

      {(state.phase === 'intro' || state.phase === 'paused') && (
        <Intro
          state={state}
          lectureId={lectureId}
          levels={levels}
          onLevelsChange={changeLevels}
          onStart={startNew}
          onResume={resume}
          act={act}
        />
      )}

      {card && card.kind !== 'flashcard' && (
        <ChoiceRound
          card={card}
          state={state}
          remaining={timeLimit(card) - Math.max(0, now - state.startedAt)}
          act={act}
        />
      )}

      {card && card.kind === 'flashcard' && <FlashcardRound card={card} state={state} act={act} />}

      {state.phase === 'finished' && (
        <Summary state={state} onNewLesson={() => act({ type: 'quit' })} />
      )}
    </section>
  )
}

function useKeyboard(state: GameState, act: Act, startNew: () => void, resume: () => void) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const at = Date.now()
      const digit = Number(e.key) - 1
      let handled = true

      if (state.phase === 'intro' && e.key === 'Enter') {
        startNew()
      } else if (state.phase === 'paused' && e.key === 'Enter') {
        resume()
      } else if ((state.phase === 'question' || state.phase === 'feedback') && e.key === 'Escape') {
        act({ type: 'pause' })
      } else if (state.phase === 'question') {
        const card = currentCard(state)
        if (card.kind !== 'flashcard' && digit >= 0 && digit < (card.options?.length ?? 0)) {
          act({ type: 'answer', choice: digit, at })
        } else if (card.kind === 'flashcard' && !state.flipped && (e.key === ' ' || e.key === 'Enter')) {
          act({ type: 'flip' })
        } else if (card.kind === 'flashcard' && state.flipped && (digit === 0 || digit === 1)) {
          act({ type: 'grade', knew: digit === 1 })
        } else {
          handled = false
        }
      } else if (state.phase === 'feedback' && e.key === 'Enter') {
        act({ type: 'next', at })
      } else {
        handled = false
      }

      if (handled) e.preventDefault()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [state, act, startNew, resume])
}

// ---------- Intro: pick Bloom levels, or resume a paused session ----------

interface IntroProps {
  state: GameState
  lectureId: string
  levels: BloomLevel[]
  onLevelsChange: (levels: BloomLevel[]) => void
  onStart: () => void
  onResume: () => void
  act: Act
}

/** Mocked: the lecture carousel shows every lecture with at least this many questions. */
const MOCK_MIN_QUESTIONS = 18

function Intro({ state, lectureId, levels, onLevelsChange, onStart, onResume, act }: IntroProps) {
  const paused = state.phase === 'paused'
  const lecture = getLecture(lectureId)
  const available = lecture.cards.filter((c) => levels.includes(c.bloom)).length
  const sessionSize = Math.min(available, SESSION_SIZE)
  const courseLectures = LECTURES.filter((l) => l.course === lecture.course)
  const [lectureIndex, setLectureIndex] = useState(() => Math.max(0, courseLectures.findIndex((l) => l.id === lectureId)))

  const stepLecture = (direction: number) => {
    if (courseLectures.length === 0) return
    const nextIndex = (lectureIndex + direction + courseLectures.length) % courseLectures.length
    setLectureIndex(nextIndex)
    setCurrentLecture(courseLectures[nextIndex]!.id)
  }

  const toggle = (level: BloomLevel) => {
    const next = levels.includes(level) ? levels.filter((l) => l !== level) : [...levels, level]
    // Keep the levels in Bloom order.
    onLevelsChange(BLOOM_LEVELS.map((l) => l.id).filter((id) => next.includes(id)))
  }

  return (
    <div className="intro">
      {paused && (
        <div className="resume-card">
          <Mascot mood="idle" message="Welcome back! Shall we pick up where you left off?" size={96} />
          <div className="resume-row">
            <span>
              {getLecture(state.lectureId).course} · Question {state.mastered.length + 1} of{' '}
              {state.cardIds.length} · 🔥 {state.streak} · {state.points} points
            </span>
            <div className="resume-actions">
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => act({ type: 'quit' })}
              >
                Discard
              </button>
              <button type="button" className="btn btn-primary" onClick={onResume}>
                Continue
              </button>
            </div>
          </div>
        </div>
      )}

      <fieldset className="lecture-picker course-picker">
        <legend>Choose a course</legend>
        <div className="course-grid">
          {['Machine Learning', 'I2DL', 'NLP', 'AI in Medicine I', 'Software Engineering', 'Human Genomics'].map((course) => {
            const selected = course === lecture.course
            return (
              <button
                key={course}
                type="button"
                className={selected ? 'course-option selected' : 'course-option'}
                aria-pressed={selected}
                onClick={() => {
                  if (selected) return
                  const firstLecture = LECTURES.find((l) => l.course === course)
                  if (firstLecture) setCurrentLecture(firstLecture.id)
                }}
              >
                {course}
              </button>
            )
          })}
        </div>
      </fieldset>

      <fieldset className="lecture-picker">
        <legend>Choose a lecture</legend>
        <div className="lecture-carousel">
          <button
            type="button"
            className="carousel-arrow"
            aria-label="Previous lecture"
            onClick={() => stepLecture(-1)}
            disabled={courseLectures.length < 2}
          >
            ←
          </button>
          <div className="lecture-carousel-cards">
            {Array.from({ length: Math.min(2, courseLectures.length) }, (_, offset) => {
              const index = (lectureIndex + offset) % courseLectures.length
              const l = courseLectures[index]!
              const selected = l.id === lectureId
              return (
                <button
                  key={l.id}
                  type="button"
                  className={selected ? 'lecture selected' : 'lecture'}
                  aria-pressed={selected}
                  onClick={() => setCurrentLecture(l.id)}
                >
                  <strong className="lecture-title">{l.title}</strong>
                  <span className="level-count">{Math.max(MOCK_MIN_QUESTIONS, l.cards.length)} questions</span>
                </button>
              )
            })}
          </div>
          <button
            type="button"
            className="carousel-arrow"
            aria-label="Next lecture"
            onClick={() => stepLecture(1)}
            disabled={courseLectures.length < 2}
          >
            →
          </button>
        </div>
      </fieldset>

      <div className="lecture-intro">
        <p className="eyebrow">{lecture.course}</p>
        <h1 className="intro-title">{lecture.title}</h1>
        <p className="intro-text">{lecture.intro}</p>
      </div>

      <fieldset className="levels">
        <legend>Choose your difficulty (Bloom levels)</legend>
        <div className="level-grid">
          {BLOOM_LEVELS.map((level, i) => {
            const selected = levels.includes(level.id)
            const count = lecture.cards.filter((c) => c.bloom === level.id).length
            return (
              <button
                key={level.id}
                type="button"
                className={selected ? `level bloom-${i + 1} selected` : `level bloom-${i + 1}`}
                aria-pressed={selected}
                onClick={() => toggle(level.id)}
              >
                <span className="level-head">
                  <span className="level-num">{i + 1}</span>
                  <strong>{level.label}</strong>
                  <span className="level-check" aria-hidden="true">{selected ? '✓' : ''}</span>
                </span>
                <span className="level-desc">{level.description}</span>
                <span className="level-count">{count} questions</span>
              </button>
            )
          })}
        </div>
        <div className="level-shortcuts">
          <button type="button" className="link" onClick={() => onLevelsChange(['remember', 'understand'])}>
            Easy
          </button>
          <button type="button" className="link" onClick={() => onLevelsChange(['apply', 'analyze'])}>
            Medium
          </button>
          <button type="button" className="link" onClick={() => onLevelsChange(['evaluate', 'create'])}>
            Hard
          </button>
          <button
            type="button"
            className="link"
            onClick={() => onLevelsChange(BLOOM_LEVELS.map((l) => l.id))}
          >
            All
          </button>
        </div>
      </fieldset>

      <ul className="rules">
        <li>
          ✅ {POINTS_PER_CORRECT} points for every correct answer
        </li>
        <li>
          🔥 Streak bonus
        </li>
        <li>
          🪙 Spend your points on new mascots in the{' '}
          <Link to={QUIZ_PATHS.mascots}>Mascots</Link> tab
        </li>
        <li>💥 A wrong answer or a timeout resets your streak</li>
        <li>🔁 Missed cards come back later and land in “My Cards”</li>
      </ul>

      <button
        type="button"
        className={paused ? 'btn btn-secondary btn-large' : 'btn btn-primary btn-large'}
        onClick={onStart}
        disabled={sessionSize === 0}
      >
        {sessionSize === 0
          ? 'Pick at least one level'
          : `${paused ? 'Start a new lesson' : 'Start lesson'} · ${sessionSize} questions`}
      </button>
      <p className="key-hint">
        Keyboard: 1–4 to answer, Space to flip, Enter to continue, Esc to pause
      </p>
    </div>
  )
}

// ---------- During a round ----------

function StatusBar({ state, onPause }: { state: GameState; onPause: () => void }) {
  const total = state.cardIds.length
  return (
    <header className="status">
      <div className="status-top">
        <button type="button" className="btn btn-ghost btn-small" onClick={onPause} title="Pause (Esc)">
          ⏸ Pause
        </button>
        <div
          className="progress"
          role="progressbar"
          aria-label="Questions answered correctly"
          aria-valuemin={0}
          aria-valuemax={total}
          aria-valuenow={state.mastered.length}
        >
          <div className="progress-fill" style={{ width: `${(state.mastered.length / total) * 100}%` }} />
        </div>
      </div>
      <div className="stats">
        <span className={state.streak >= 2 ? 'stat streak hot' : 'stat streak'} title="Streak">
          🔥 {state.streak}
        </span>
        {state.streak >= 1 &&
          (state.phase === 'feedback' && state.result?.correct ? (
            <span className="stat multiplier" title="Streak bonus for the next correct answer">
              NEXT +{streakBonus(state.streak)}
            </span>
          ) : (
            <span className="stat multiplier" title="Streak bonus if this answer is correct">
              NOW +{streakBonus(state.streak)}
            </span>
          ))}
        <span className="stat score">{state.points} points</span>
      </div>
    </header>
  )
}

function moodFor(state: GameState): Mood {
  if (state.phase !== 'feedback' || !state.result) return 'idle'
  return state.result.correct ? 'happy' : 'sad'
}

function RoundMascot({ state }: { state: GameState }) {
  const mood = moodFor(state)
  const seed = state.answered + state.pos
  return <Mascot mood={mood} message={mascotLine(mood, seed)} size={110} variant={state.answered} />
}

function Feedback({ card, result, act }: { card: Card; result: Result; act: Act }) {
  let title = 'Correct!'
  if (!result.correct) {
    if (card.kind === 'flashcard') title = 'No problem, practice makes perfect.'
    else if (result.choice === null) title = 'Time’s up!'
    else title = 'Not quite.'
  }

  return (
    <div className={result.correct ? 'feedback good' : 'feedback bad'} role="status">
      <div className="feedback-head">
        <strong>{title}</strong>
        <span className="reward">
          {result.correct
            ? `+${result.points} points (${POINTS_PER_CORRECT} for the correct answer` +
              (result.bonus > 0 ? ` + ${result.bonus} streak bonus)` : ')')
            : 'Streak lost · this card comes back later'}
        </span>
      </div>
      {card.kind !== 'flashcard' && (
        <>
          {!result.correct && card.options && card.answer !== undefined && (
            <p className="feedback-answer">
              Correct answer: <strong>{card.options[card.answer]}</strong>
            </p>
          )}
          <p className="explanation">{card.explanation}</p>
        </>
      )}
      <button
        type="button"
        className={result.correct ? 'btn btn-primary' : 'btn btn-danger'}
        onClick={() => act({ type: 'next', at: Date.now() })}
      >
        Continue
      </button>
    </div>
  )
}

interface RoundProps {
  card: Card
  state: GameState
  act: Act
}

function ChoiceRound({ card, state, remaining, act }: RoundProps & { remaining: number }) {
  const answered = state.phase === 'feedback'
  const result = state.result
  const limit = timeLimit(card)
  const shown = answered ? 0 : Math.min(limit, Math.max(0, remaining))
  const options = card.options ?? []

  return (
    <div className="round" key={state.pos}>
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
              onClick={() => act({ type: 'answer', choice: i, at: Date.now() })}
            >
              <span className="tile-shape" aria-hidden="true">{SHAPES[i]}</span>
              <span className="tile-text">{option}</span>
              {tileState === 'correct' && <span className="tile-mark" aria-label="correct">✓</span>}
              {tileState === 'wrong' && <span className="tile-mark" aria-label="your answer">✗</span>}
            </button>
          )
        })}
      </div>

      <RoundMascot state={state} />
      {answered && result && <Feedback card={card} result={result} act={act} />}
    </div>
  )
}

function FlashcardRound({ card, state, act }: RoundProps) {
  const answered = state.phase === 'feedback'
  return (
    <div className="round" key={state.pos}>
      <CardMeta card={card} review={isReview(state)} />
      <p className="eyebrow">Flashcard · answer in your head, then flip</p>

      <FlipCard
        flipped={state.flipped}
        onFlip={() => act({ type: 'flip' })}
        front={<span className="face-text">{card.prompt}</span>}
        back={<CardAnswer card={card} />}
      />

      <RoundMascot state={state} />

      {answered && state.result && <Feedback card={card} result={state.result} act={act} />}
      {!answered && state.flipped && (
        <div className="grade">
          <p className="rate-label">Did you know it?</p>
          <div className="ratings">
            <button
              type="button"
              className="btn rating rating-again"
              onClick={() => act({ type: 'grade', knew: false })}
            >
              <span className="rating-label">
                <kbd>1</kbd> Didn’t know
              </span>
            </button>
            <button
              type="button"
              className="btn rating rating-good"
              onClick={() => act({ type: 'grade', knew: true })}
            >
              <span className="rating-label">
                <kbd>2</kbd> Knew it
              </span>
            </button>
          </div>
        </div>
      )}
      {!answered && !state.flipped && (
        <button type="button" className="btn btn-primary" onClick={() => act({ type: 'flip' })}>
          Show answer
        </button>
      )}
    </div>
  )
}

// ---------- End of a lesson ----------

function Summary({ state, onNewLesson }: { state: GameState; onNewLesson: () => void }) {
  const accuracy = state.answered ? Math.round((state.correct / state.answered) * 100) : 0
  const missed = state.missed.map((id) => cardsById.get(id)!).filter(Boolean)

  return (
    <div className="summary">
      <Mascot
        mood={state.missed.length === 0 ? 'happy' : 'idle'}
        variant={state.answered}
        size={150}
        message={
          state.missed.length === 0
            ? `Perfect lesson! You finished ${getLecture(state.lectureId).course} without a single miss.`
            : `Lesson complete! You finished ${getLecture(state.lectureId).course}.`
        }
      />

      <div className="summary-stats">
        <div className="summary-stat">
          <span className="value">{state.points}</span>
          <span className="label">points</span>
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

      {missed.length > 0 && (
        <div className="missed">
          <h2>Missed this lesson</h2>
          <ul>
            {missed.map((c) => (
              <li key={c.id}>{c.prompt}</li>
            ))}
          </ul>
          <Link className="btn btn-secondary" to={QUIZ_PATHS.cards}>
            Practice them in My Cards
          </Link>
        </div>
      )}

      <button type="button" className="btn btn-primary btn-large" onClick={onNewLesson}>
        New lesson
      </button>
    </div>
  )
}
