import { Link, useLocation } from 'react-router'
import LectureGame from './LectureGame.tsx'
import MascotShop from './MascotShop.tsx'
import ReviewDeck from './ReviewDeck.tsx'
import LeaderboardView from './market/LeaderboardView.tsx'
import MarketView from './market/MarketView.tsx'
import { needsPractice, statusOf, useProgress } from './progress.ts'
import { QUIZ_PATHS, type QuizTab } from './quizRoute.ts'
import { balanceOf, useRewards } from './rewards.ts'
import './QuizApp.css'

const TABS: { id: QuizTab; label: string }[] = [
  { id: 'play', label: 'Play' },
  { id: 'cards', label: 'My Cards' },
  { id: 'market', label: 'Market' },
  { id: 'leaderboard', label: 'Leaderboard' },
  { id: 'mascots', label: 'Mascots' },
]

function tabFromPath(pathname: string): QuizTab {
  const path = pathname.replace(/\/+$/, '')
  return TABS.find((t) => QUIZ_PATHS[t.id] === path)?.id ?? 'play'
}

/**
 * The Quiz tab: quiz, cards, market, leaderboard and mascots as sub-tabs.
 * It is laid over the map (which stays mounted underneath) and scrolls on its own.
 */
export default function QuizApp() {
  const tab = tabFromPath(useLocation().pathname)
  const progress = useProgress()
  // Wrong and due cards: everything waiting to be practiced.
  const wrongCount = Object.keys(progress).filter((id) => needsPractice(statusOf(progress, id))).length
  const balance = balanceOf(useRewards())

  return (
    <div className="quiz-shell">
      <div className="quiz-app">
        <nav className="tabs" aria-label="Quiz">
          {TABS.map((t) => (
            <Link
              key={t.id}
              to={QUIZ_PATHS[t.id]}
              className={t.id === tab ? 'tab active' : 'tab'}
              aria-current={t.id === tab ? 'page' : undefined}
            >
              {t.label}
              {t.id === 'cards' && wrongCount > 0 && (
                <span className="tab-badge" aria-label={`${wrongCount} cards to practice or review`}>
                  {wrongCount}
                </span>
              )}
              {t.id === 'mascots' && (
                <span className="tab-coins" aria-label={`${balance} points`}>
                  🪙 {balance}
                </span>
              )}
            </Link>
          ))}
        </nav>
        {tab === 'play' && <LectureGame />}
        {tab === 'cards' && <ReviewDeck />}
        {tab === 'market' && <MarketView />}
        {tab === 'leaderboard' && <LeaderboardView />}
        {tab === 'mascots' && <MascotShop />}
      </div>
    </div>
  )
}
