import { useEffect, useState } from 'react'
import Home from './Home.tsx'
import LectureGame from './game/LectureGame.tsx'
import './App.css'

const TABS = [
  { id: 'home', label: 'Home' },
  { id: 'quest', label: 'DB Quest' },
] as const

type TabId = (typeof TABS)[number]['id']

function readTab(): TabId {
  return window.location.hash === '#quest' ? 'quest' : 'home'
}

function App() {
  const [tab, setTab] = useState<TabId>(readTab)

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
          </a>
        ))}
      </nav>
      {tab === 'home' ? <Home /> : <LectureGame />}
    </>
  )
}

export default App
