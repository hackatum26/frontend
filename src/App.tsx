import { useEffect, useState } from 'react'
import Home from './Home.tsx'
import LectureGame from './game/LectureGame.tsx'
import ReviewDeck from './game/ReviewDeck.tsx'
import MascotShop from './game/MascotShop.tsx'
import MarketView from './game/market/MarketView.tsx'
import LeaderboardView from './game/market/LeaderboardView.tsx'
import { needsPractice, statusOf, useProgress } from './game/progress.ts'
import { balanceOf, useRewards } from './game/rewards.ts'
import './App.css'

const TABS = [
  { id: 'home', label: 'Home' },
  { id: 'quiz', label: 'Quiz' },
  { id: 'cards', label: 'My Cards' },
  { id: 'market', label: 'Market' },
  { id: 'leaderboard', label: 'Leaderboard' },
  { id: 'mascots', label: 'Mascots' },
] as const

type TabId = (typeof TABS)[number]['id']

function readTab(): TabId {
  const hash = window.location.hash.slice(1)
  return TABS.find((t) => t.id === hash)?.id ?? 'home'
}

function App() {
  const [tab, setTab] = useState<TabId>(readTab)
  const progress = useProgress()
  // Wrong and due cards: everything waiting to be practiced.
  const wrongCount = Object.keys(progress).filter((id) => needsPractice(statusOf(progress, id))).length
  const balance = balanceOf(useRewards())

  useEffect(() => {
    const onHashChange = () => setTab(readTab())
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  return (
    <>
      <nav className="tabs" aria-label="Main">
        {TABS.map((t) => (
          <a
            key={t.id}
            href={`#${t.id}`}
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
          </a>
        ))}
      </nav>
      {tab === 'home' && <Home />}
      {tab === 'quiz' && <LectureGame />}
      {tab === 'cards' && <ReviewDeck />}
      {tab === 'market' && <MarketView />}
      {tab === 'leaderboard' && <LeaderboardView />}
      {tab === 'mascots' && <MascotShop />}
    </>
  )
}

export default App
