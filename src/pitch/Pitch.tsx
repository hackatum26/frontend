// The pitch deck at /pitch: the slides of the 3-minute pitch on a 1920×1080 stage scaled to the
// window, with the real app running live (and clickable) on the map, summary, quiz and upload slides.
//
// Keys: → / Space / PageDown next · ← / PageUp back · N speaker notes · F full screen.
// While you click around inside a live app, the keys go to the app: click the slide outside the
// app frame (or use the buttons bottom right) to page on.
import { useEffect, useLayoutEffect, useState, type CSSProperties, type ReactNode } from 'react'
import {
  BookOpen, FileUp, Gamepad2, Globe, Sparkles, Star, Store, Zap,
} from 'lucide-react'
import './pitch.css'

const FONTS =
  'https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@300..700&family=Inter:wght@400;600;700&display=swap'

/** Stagger index for the arrival animation. */
const i = (n: number) => ({ '--i': n }) as CSSProperties

// ───────── live app frame ─────────

interface LiveProps {
  /** Path of the app to show, e.g. "/quiz" or "/?view=lectures#lec/ml/2.1". */
  src: string
  /** Mounted only once the slide was shown, so the app isn't loaded four times at start. */
  load: boolean
}

/** The app in a browser-like frame. It fills the slide next to the text; the app runs at 1445×1067 and is scaled by 0.9. */
function LiveApp({ src, load }: LiveProps) {
  const [key, setKey] = useState(0)
  return (
    <div className="live fade-in" style={i(2)}>
      <div className="live-bar">
        <span className="live-dots" aria-hidden="true"><i /><i /><i /></span>
        <span className="live-url">localhost:5173{src.replace(/^\/\?/, '/?')}</span>
        <button type="button" className="live-reset" title="Reload this view" onClick={() => setKey((k) => k + 1)}>↻</button>
        <span className="live-badge">● Live</span>
      </div>
      <div className="live-view">
        {load && <iframe key={key} src={src} title="Lecture Graph, live" />}
      </div>
    </div>
  )
}

// ───────── drawings ─────────

function CoverNet() {
  const hub: [number, number] = [420, 410]
  const nodes: [number, number, number][] = [
    [240, 250, 10], [600, 220, 12], [660, 470, 10], [510, 640, 11], [280, 580, 9], [150, 420, 7],
    [370, 120, 7], [700, 330, 6], [730, 640, 7], [440, 780, 6], [160, 700, 6], [560, 80, 6], [340, 330, 6],
  ]
  const spokes = [0, 1, 2, 3, 4, 12]
  const links: [number, number][] = [[0, 6], [0, 5], [1, 11], [1, 7], [2, 7], [2, 8], [3, 9], [3, 8], [4, 10], [4, 5], [12, 0], [6, 11]]
  return (
    <svg className="cover-net" viewBox="0 0 792 824" aria-hidden="true">
      <defs>
        <radialGradient id="pitch-glow">
          <stop offset="0" stopColor="#93A8FF" stopOpacity="0.5" />
          <stop offset="1" stopColor="#93A8FF" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx={hub[0]} cy={hub[1]} r="230" fill="url(#pitch-glow)" />
      <g className="net-dim" stroke="#93A8FF" strokeOpacity="0.3" strokeWidth="2">
        {links.map(([a, b]) => <line key={`${a}-${b}`} x1={nodes[a]![0]} y1={nodes[a]![1]} x2={nodes[b]![0]} y2={nodes[b]![1]} />)}
      </g>
      <g className="net-hot" stroke="#93A8FF" strokeOpacity="0.75" strokeWidth="3">
        {spokes.map((n) => <line key={n} x1={hub[0]} y1={hub[1]} x2={nodes[n]![0]} y2={nodes[n]![1]} />)}
      </g>
      <g className="net-nodes" fill="#93A8FF">
        {nodes.map(([x, y, r]) => <circle key={`${x}-${y}`} cx={x} cy={y} r={r} />)}
      </g>
      <circle cx={hub[0]} cy={hub[1]} r="34" fill="#93A8FF" fillOpacity="0.35" />
      <circle cx={hub[0]} cy={hub[1]} r="20" fill="#E4E9FF" />
    </svg>
  )
}

// ───────── slides ─────────

interface Slide {
  id: string
  dark?: boolean
  accent?: boolean
  notes: string
  render: (loadLive: boolean) => ReactNode
}

const SLIDES: Slide[] = [
  {
    id: 'cover',
    dark: true,
    notes: '[0:00–0:05] Hi, we’re the team behind Lecture Graph. Remember one line from the next three minutes: upload once, learn everything.',
    render: () => (
      <div className="cover">
        <CoverNet />
        <div className="cover-copy">
          <div className="brand in">
            <p>THE NEXUS</p>
            <img src="/pitch/nexus-mascot.png" alt="" />
          </div>
          <h1 className="in" style={i(1)}>Upload once.<br />Learn everything.</h1>
          <p className="lede in" style={i(2)}>The AI study companion that builds itself from your lectures.</p>
        </div>
      </div>
    ),
  },
  {
    id: 'problem',
    notes:
      '[0:05–0:30] Meet Lena. It’s 11 p.m., her exam is tomorrow, and she’s on slide 147 of 212. She has read these slides three times. She still can’t explain how one concept connects to what she learned in week two. That’s not a Lena problem. Re-reading feels like studying, but it’s passive, and passive learning doesn’t stick. Courses keep adding content; students drown in it, and engagement drops.',
    render: () => (
      <div className="split">
        <div className="copy copy-problem">
          <p className="eyebrow eyebrow-lg in">THE PROBLEM</p>
          <div className="problems">
            <h2 className="in" style={i(1)}>Fragmented lecture content.</h2>
            <h2 className="in" style={i(2)}>Disconnected knowledge.</h2>
            <h2 className="in" style={i(3)}>Unmotivated, passive learning.</h2>
          </div>
        </div>
        <div className="stack stack-right fade-in" style={i(2)}>
          <div className="sheet sheet-back2" />
          <div className="sheet sheet-back1" />
          <div className="sheet sheet-front">
            <div className="sheet-top"><span>Lecture 9 · Machine Learning</span><span>147 / 212</span></div>
            <h3>Kernel methods</h3>
            <div className="bar" style={{ width: '100%' }} />
            <div className="bar" style={{ width: '88%' }} />
            <div className="bar" style={{ width: '94%' }} />
            <div className="bar" style={{ width: '62%' }} />
            <div className="progress"><div /></div>
          </div>
          <p className="tag tag-dark pop" style={{ ...i(4), left: 760, top: 36 }}>11:04 pm</p>
          <p className="tag tag-accent pop" style={{ ...i(5), left: 80, top: 603 }}>3rd time reading</p>
        </div>
      </div>
    ),
  },
  {
    id: 'solution',
    notes:
      '[0:30–1:00] Lecture Graph turns every lecture into an active study companion, automatically. Three things in one place. A knowledge map that shows how every concept connects. Structured summaries, linked like Wikipedia. And a quiz game that brings students back on their own. Lecturers upload the slides; everything else builds itself. Students stop re-reading and start understanding.',
    render: () => (
      <>
        <p className="eyebrow eyebrow-lg in">THE SOLUTION</p>
        <h2 className="one-line in" style={i(1)}>Every lecture becomes a map, a wiki and a game.</h2>
        <div className="trio trio-high">
          {[
            { icon: <Globe />, n: '01', t: 'Knowledge map' },
            { icon: <BookOpen />, n: '02', t: 'Linked summaries' },
            { icon: <Gamepad2 />, n: '03', t: 'Gamified quiz' },
          ].map((f, k) => (
            <div key={f.n} className="feature in" style={i(2 + k)}>
              <div className="badge">{f.icon}</div>
              <p className="num">{f.n}</p>
              <h3>{f.t}</h3>
            </div>
          ))}
        </div>
      </>
    ),
  },
  {
    id: 'map',
    dark: true,
    notes:
      '[1:00–1:20] LIVE. The map is the big picture. Every important concept from the course is a node; every line is a real connection. Click a concept and you instantly see what it builds on and what builds on it, across lectures and even across courses. No more scrolling through 212 slides to find one idea.',
    render: (load) => (
      <div className="split split-live">
        <div className="copy">
          <p className="eyebrow in">01 · KNOWLEDGE MAP</p>
          <h2 className="in" style={i(1)}>See how every concept connects.</h2>
          <p className="lede in" style={i(2)}>Across lectures, across courses. Click any concept.</p>
        </div>
        <LiveApp src="/?view=map" load={load} />
      </div>
    ),
  },
  {
    id: 'summaries',
    notes:
      '[1:20–1:40] LIVE. Every lecture also gets a structured summary. Key terms are cross-linked: hover over one, and a short explanation pops up right where you need it, with one click into the map. Each lecture gets its own glossary, generated automatically. It’s the lecture as a wiki.',
    render: (load) => (
      <div className="split split-live">
        <div className="copy">
          <p className="eyebrow in">02 · LINKED SUMMARIES</p>
          <h2 className="in" style={i(1)}>Every lecture, written like a wiki.</h2>
          <p className="lede in" style={i(2)}>Hover any term for the gist. Glossary included.</p>
        </div>
        <LiveApp src="/?view=lectures#lec/ml/2.1" load={load} />
      </div>
    ),
  },
  {
    id: 'quiz',
    dark: true,
    notes:
      '[1:40–2:00] LIVE. Then the game. Think Kahoot meets Duolingo: quick questions from simple recall up to real application, streaks that multiply your points, and spaced repetition that brings back exactly what you got wrong. Points buy perks: mascots, skins, upgrades for your own supermarket. Lena isn’t cramming at 11 p.m. anymore. She plays ten minutes a day.',
    render: (load) => (
      <div className="split split-live">
        <div className="copy">
          <p className="eyebrow in">03 · GAMIFIED QUIZ</p>
          <h2 className="in" style={i(1)}>Kahoot energy. Duolingo habit.</h2>
          <p className="lede in" style={i(2)}>Earn points for right answers. Spend them on perks.</p>
          <div className="mini-hud in" style={i(3)}>
            <span><Zap /> Streaks</span><span><Star /> Points</span><span><Store /> Perks</span>
          </div>
        </div>
        <LiveApp src="/quiz" load={load} />
      </div>
    ),
  },
  {
    id: 'engine',
    accent: true,
    notes:
      '[2:00–2:30] Here’s what makes it work at scale. Everything runs on agentic AI in the background. A lecturer uploads a new slide deck. The agents read it, place every new concept in the knowledge map, write the summary and glossary, and generate fresh quiz questions at every difficulty level. Nobody edits, tags or writes anything by hand. Upload once; everything updates itself.',
    render: () => (
      <>
        <p className="eyebrow in">THE ENGINE · AGENTIC AI</p>
        <h2 className="in" style={i(1)}>Upload once. Everything updates itself.</h2>
        <div className="pipe">
          <svg className="pipe-lines fade-in" style={i(3)} viewBox="0 0 1664 600" aria-hidden="true">
            <defs>
              <marker id="pitch-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto">
                <path d="M0 0 L10 5 L0 10 z" fill="#F7F5F0" />
              </marker>
            </defs>
            {[[360, 300, 512, 300], [960, 300, 1136, 115], [960, 300, 1136, 300], [960, 300, 1136, 485]].map(([x1, y1, x2, y2]) => (
              <line key={`${x2}-${y2}`} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#F7F5F0" strokeWidth="4" markerEnd="url(#pitch-arrow)" />
            ))}
          </svg>
          <div className="node in" style={{ ...i(2), left: 0, top: 190, width: 360, height: 220 }}>
            <FileUp />
            <h3>New lecture</h3>
            <p className="node-sub">slides.pdf</p>
          </div>
          <div className="node agents in" style={{ ...i(3), left: 520, top: 120, width: 440, height: 360 }}>
            <Sparkles />
            <h3>AI agents</h3>
            <p className="node-sub">Read · Link · Write · Ask</p>
          </div>
          {[
            { icon: <Globe />, t: 'Knowledge map', s: 'updated', top: 40 },
            { icon: <BookOpen />, t: 'Summary + glossary', s: 'written', top: 225 },
            { icon: <Gamepad2 />, t: 'Quiz questions', s: 'generated', top: 410 },
          ].map((o, k) => (
            <div key={o.t} className="node out in" style={{ ...i(4 + k), left: 1144, top: o.top, width: 520, height: 150 }}>
              {o.icon}
              <div><h3>{o.t}</h3><p className="node-sub">{o.s}</p></div>
            </div>
          ))}
        </div>
      </>
    ),
  },
  {
    id: 'upload',
    dark: true,
    notes:
      '[optional, ~20s] LIVE. Let’s prove it. I pick “Software Engineering”, drop in its slides and press Ingest. A moment later, Software Engineering is in the wiki: click “Show in the map” and its whole branch is there. (To repeat the demo: “Reset the demo” at the bottom of the upload page.)',
    render: (load) => (
      <div className="split split-live">
        <div className="copy">
          <p className="eyebrow in">TRY IT · LIVE</p>
          <h2 className="in" style={i(1)}>Drop in a lecture. Watch it appear.</h2>
          <p className="lede in" style={i(2)}>Software Engineering: from PDF to map in seconds.</p>
        </div>
        <LiveApp src="/?view=upload" load={load} />
      </div>
    ),
  },
  {
    id: 'finale',
    notes:
      '[2:30–3:00] For you, that means three things. It scales: every course, every semester, with no content team behind it. It needs zero maintenance: new material flows in on its own. And it drives engagement, because students come back for a game, not a PDF. We have a complete, working prototype today; you just saw it live. Our ask: pilot Lecture Graph in one course this semester, and watch what your students do with it. Upload once. Learn everything.',
    render: () => (
      <>
        <p className="eyebrow eyebrow-lg in">WHAT WE BUILT</p>
        <h2 className="wide in" style={i(1)}>From a pile of PDFs to a study world you want to be in.</h2>
        <img className="finale-mascot pop" style={i(3)} src="/pitch/nexus-mascot.png" alt="The Nexus mascot" />
        <p className="finale-tag in" style={i(4)}>Upload once. Learn everything!</p>
      </>
    ),
  },
]

// ───────── deck ─────────

const W = 1920
const H = 1080

const slideFromHash = (): number => {
  const n = Number.parseInt(location.hash.slice(1), 10)
  return Number.isFinite(n) ? Math.min(Math.max(n - 1, 0), SLIDES.length - 1) : 0
}

export default function Pitch() {
  const [index, setIndex] = useState(slideFromHash)
  const [visited, setVisited] = useState<Set<number>>(() => new Set([slideFromHash()]))
  const [scale, setScale] = useState(1)
  const [notes, setNotes] = useState(false)

  useEffect(() => {
    document.title = 'Lecture Graph – Pitch'
    if (!document.querySelector(`link[href="${FONTS}"]`)) {
      const link = document.createElement('link')
      link.rel = 'stylesheet'
      link.href = FONTS
      document.head.appendChild(link)
    }
  }, [])

  useLayoutEffect(() => {
    const fit = () => setScale(Math.min(window.innerWidth / W, window.innerHeight / H))
    fit()
    window.addEventListener('resize', fit)
    return () => window.removeEventListener('resize', fit)
  }, [])

  const go = (n: number) => {
    const next = Math.min(Math.max(n, 0), SLIDES.length - 1)
    setIndex(next)
    setVisited((v) => (v.has(next) ? v : new Set(v).add(next)))
    history.replaceState(null, '', `#${next + 1}`)
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      if (['ArrowRight', 'PageDown', ' '].includes(e.key)) { e.preventDefault(); go(index + 1) }
      else if (['ArrowLeft', 'PageUp'].includes(e.key)) { e.preventDefault(); go(index - 1) }
      else if (e.key === 'Home') go(0)
      else if (e.key === 'End') go(SLIDES.length - 1)
      else if (e.key === 'n' || e.key === 'N') setNotes((s) => !s)
      else if (e.key === 'f' || e.key === 'F') {
        if (document.fullscreenElement) void document.exitFullscreen()
        else void document.documentElement.requestFullscreen()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  return (
    <div className="pitch">
      <div className="stage" style={{ width: W, height: H, transform: `translate(-50%, -50%) scale(${scale})` }}>
        {SLIDES.map((s, n) => (
          <section
            key={s.id}
            className={['slide', s.dark ? 'dark' : '', s.accent ? 'accent' : '', s.id === 'cover' ? 'is-cover' : ''].filter(Boolean).join(' ')}
            hidden={n !== index}
            aria-label={`Slide ${n + 1} of ${SLIDES.length}`}
          >
            {s.render(visited.has(n))}
            <p className="footnote">Team StudyWiki</p>
          </section>
        ))}
      </div>

      <nav className="pitch-nav" aria-label="Slides">
        <button type="button" onClick={() => go(index - 1)} disabled={index === 0} aria-label="Previous slide">←</button>
        <span>{index + 1} / {SLIDES.length}</span>
        <button type="button" onClick={() => go(index + 1)} disabled={index === SLIDES.length - 1} aria-label="Next slide">→</button>
        <button type="button" onClick={() => setNotes((s) => !s)} aria-pressed={notes} title="Speaker notes (N)">Notes</button>
      </nav>

      {notes && (
        <aside className="pitch-notes" aria-label="Speaker notes">
          {SLIDES[index]!.notes}
        </aside>
      )}
    </div>
  )
}
