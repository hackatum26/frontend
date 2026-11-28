import { useEffect, useState } from 'react'
import { Search } from 'lucide-react'
import { NavLink, Route, Routes } from 'react-router'
import { Button } from '@/components/ui/button'
import { SearchCommand } from '@/graph/components/SearchCommand'
import { ThemeToggle } from '@/graph/components/ThemeToggle'
import { AdminPage } from '@/graph/routes/AdminPage'
import { MapPage } from '@/graph/routes/MapPage'
import { TopicPage } from '@/graph/routes/TopicPage'
import { cn } from '@/lib/utils'

// Merge note: this nav will fold into the Kahoot branch's `TABS` array in
// App.tsx (general-ui merges first) — one entry per feature, shared tokens
// in index.css, each feature keeps its own route tree under its own prefix.
const NAV = [
  { to: '/map', label: 'Map' },
  { to: '/admin', label: 'Admin' },
] as const

function isTypingTarget(el: EventTarget | null): boolean {
  return el instanceof HTMLElement && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable)
}

function App() {
  const [searchOpen, setSearchOpen] = useState(false)

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === '/' && !isTypingTarget(e.target)) {
        e.preventDefault()
        setSearchOpen(true)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  return (
    <div className="flex h-screen flex-col">
      <header className="flex items-center gap-4 border-b px-4 py-2">
        <span className="font-medium">Lecture Graph</span>
        <nav className="flex gap-1">
          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                cn(
                  'rounded-md px-2.5 py-1 text-sm',
                  isActive ? 'bg-accent text-accent-foreground' : 'text-muted-foreground hover:text-foreground',
                )
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
        <Button
          variant="outline"
          size="sm"
          className="text-muted-foreground ml-auto justify-start gap-2"
          onClick={() => setSearchOpen(true)}
        >
          <Search className="size-3.5" /> Search… <kbd className="ml-2 text-xs opacity-60">/</kbd>
        </Button>
        <ThemeToggle />
      </header>

      <Routes>
        <Route path="/" element={<MapPage />} />
        <Route path="/map" element={<MapPage />} />
        <Route path="/map/:topicId" element={<MapPage />} />
        <Route path="/topic/:topicId" element={<TopicPage />} />
        <Route path="/admin" element={<AdminPage />} />
        <Route path="*" element={<MapPage />} />
      </Routes>

      <SearchCommand open={searchOpen} onOpenChange={setSearchOpen} />
    </div>
  )
}

export default App
