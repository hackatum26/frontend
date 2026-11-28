import { useEffect, useState, type CSSProperties } from 'react'
import { Link, useNavigate, type NavigateFunction } from 'react-router'
import { QUIZ_PATHS } from '../quizRoute.ts'
import Mascot from '../Mascot.tsx'
import { setCurrentLecture } from '../currentLecture.ts'
import { MASCOT_PACKS, packsById } from '../mascotPacks.ts'
import type { Mood } from '../mascotLines.ts'
import { timeTravel, useProgress, type ProgressMap } from '../progress.ts'
import { getLecture } from '../questions.ts'
import { balanceOf, useRewards } from '../rewards.ts'
import { DEPARTMENTS, MAX_LEVEL, UPCOMING, type DepartmentDef } from './departments.ts'
import {
  CAP_HOURS,
  assignManager,
  build,
  collect,
  departmentRate,
  managerBonus,
  pendingCoins,
  resetMarket,
  shelvesOf,
  skipHours,
  totalRate,
  upgrade,
  upgradeCheck,
  useMarket,
  type BuiltDepartment,
  type Shelves,
} from './marketState.ts'
import '../LectureGame.css'
import '../MascotShop.css'
import './Market.css'

function formatDuration(hours: number): string {
  const totalMinutes = Math.ceil(hours * 60)
  const h = Math.floor(totalMinutes / 60)
  const m = totalMinutes % 60
  return h > 0 ? `${h}h ${m}m` : `${m}m`
}

/** Opens another Quiz sub-tab with this department's lecture selected. */
function goTo(navigate: NavigateFunction, tab: 'play' | 'cards', lectureId: string) {
  setCurrentLecture(lectureId)
  navigate(QUIZ_PATHS[tab])
}

export default function MarketView() {
  const market = useMarket()
  const progress = useProgress()
  const rewards = useRewards()
  const balance = balanceOf(rewards)
  const [now, setNow] = useState(() => Date.now())
  const [selectedId, setSelectedId] = useState(DEPARTMENTS[0].id)
  const [notice, setNotice] = useState<string | null>(null)

  // Let the till count up live.
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(id)
  }, [])

  const rate = totalRate(market, progress)
  const pending = pendingCoins(market, progress, now)
  const cap = rate * CAP_HOURS
  const builtCount = Object.keys(market.departments).length
  const builtShelves = DEPARTMENTS.filter((d) => market.departments[d.id]).map((d) => shelvesOf(d, progress, now))
  const emptyShelves = builtShelves.reduce((sum, sh) => sum + sh.empty, 0)
  const expiredShelves = builtShelves.reduce((sum, sh) => sum + sh.expired, 0)
  const unlearnedShelves = builtShelves.reduce((sum, sh) => sum + sh.unlearned, 0)

  let mood: Mood = 'happy'
  let message = 'Business is booming!'
  if (builtCount === 0) {
    mood = 'idle'
    message = 'Welcome to your supermarket! Build your first department to start earning.'
  } else if (emptyShelves > 0) {
    mood = 'sad'
    message = `${emptyShelves} ${emptyShelves === 1 ? 'shelf is' : 'shelves are'} empty! Practice your wrong cards to restock.`
  } else if (expiredShelves > 0) {
    mood = 'sad'
    message = `${expiredShelves} ${expiredShelves === 1 ? 'product has' : 'products have'} expired! Review your due cards to keep the shelves fresh.`
  } else if (unlearnedShelves > 0) {
    mood = 'idle'
    message = `${unlearnedShelves} ${unlearnedShelves === 1 ? 'shelf is' : 'shelves are'} still empty. Learn the cards in the Quiz to stock them!`
  } else if (cap > 0 && pending >= cap) {
    message = 'The till is full! Collect your revenue.'
  }

  const selected = DEPARTMENTS.find((d) => d.id === selectedId) ?? DEPARTMENTS[0]

  return (
    <section className="game market">
      <div className="shop-head">
        <div>
          <p className="eyebrow">Tycoon</p>
          <h1 className="intro-title">Your Supermarket</h1>
        </div>
        <div className="market-currencies">
          <div className="wallet" title="Quiz points: the only way to build and upgrade">
            <span aria-hidden="true">🪙</span> {balance.toLocaleString()} <small>points</small>
          </div>
          <div className="revenue-pill" title="Store revenue: your store's score">
            <span aria-hidden="true">💵</span> {market.revenue.toLocaleString()} <small>revenue</small>
          </div>
        </div>
      </div>

      <details className="how-it-works" open={builtCount === 0}>
        <summary>How your store works</summary>
        <ol>
          <li>
            <span className="how-icon" aria-hidden="true">🎓</span>
            <strong>Learn</strong>
            <span>Answer Quiz questions to earn 🪙 points. Only points can build your store.</span>
          </li>
          <li>
            <span className="how-icon" aria-hidden="true">🏗️</span>
            <strong>Build</strong>
            <span>Spend points on departments. Upgrades also need you to know the lecture’s cards.</span>
          </li>
          <li>
            <span className="how-icon" aria-hidden="true">🧺</span>
            <strong>Restock</strong>
            <span>
              Every shelf is one card. A wrong answer empties it. Products also expire: review each card
              again after 1, 3, 7, 14 and 30 days.
            </span>
          </li>
          <li>
            <span className="how-icon" aria-hidden="true">💵</span>
            <strong>Revenue</strong>
            <span>Full shelves sell more. Revenue is your store’s score and can’t be spent.</span>
          </li>
        </ol>
      </details>

      <Mascot mood={mood} message={message} size={80} />

      <div className="till">
        <div className="till-top">
          <span className="till-amount">
            💵 {Math.floor(pending).toLocaleString()} <small>in the till</small>
          </span>
          <span className="till-rate">+{Math.round(rate)} / hour</span>
        </div>
        <div className="progress" aria-hidden="true">
          <div
            className="progress-fill till-fill"
            style={{ width: `${cap > 0 ? Math.min(100, (pending / cap) * 100) : 0}%` }}
          />
        </div>
        <div className="till-bottom">
          <span>
            {rate === 0
              ? builtCount === 0
                ? 'Build a department to start earning.'
                : 'No shelves are stocked yet, so nothing is sold. Learn the cards in the Quiz!'
              : pending >= cap
                ? `The till is full (max ${CAP_HOURS} hours). Collect to keep earning!`
                : `Full in ${formatDuration((cap - pending) / rate)}`}
          </span>
          <button
            type="button"
            className="btn btn-primary"
            disabled={pending < 1}
            onClick={() => setNotice(`Added 💵 ${collect().toLocaleString()} to your store revenue!`)}
          >
            Collect
          </button>
        </div>
      </div>

      {notice && (
        <p className="shop-notice" role="status">
          {notice}
        </p>
      )}

      <div className="floor" aria-label="Store floor">
        {DEPARTMENTS.map((def) => (
          <DepartmentTile
            key={def.id}
            def={def}
            built={market.departments[def.id]}
            progress={progress}
            selected={def.id === selected.id}
            onSelect={() => setSelectedId(def.id)}
          />
        ))}
        {UPCOMING.map((u) => (
          <div key={u.name} className="dept upcoming">
            <span className="dept-emoji" aria-hidden="true">
              {u.emoji}
            </span>
            <strong>{u.name}</strong>
            <span className="dept-sub">Opens with a future lecture</span>
          </div>
        ))}
        <div className="entrance" aria-hidden="true">
          🚪 Entrance
        </div>
      </div>

      <DepartmentPanel
        def={selected}
        built={market.departments[selected.id]}
        progress={progress}
        balance={balance}
        owned={rewards.owned}
        departments={market.departments}
        onNotice={setNotice}
      />

      {import.meta.env.DEV && (
        <div className="dev-tools">
          <p>
            <strong>Testing tools</strong> · only visible while running <code>npm run dev</code>
          </p>
          <div className="dev-buttons">
            <button type="button" className="btn btn-small" onClick={() => skipHours(1)}>
              Skip 1 hour
            </button>
            <button type="button" className="btn btn-small" onClick={() => skipHours(CAP_HOURS)}>
              Skip {CAP_HOURS} hours
            </button>
            <button
              type="button"
              className="btn btn-small"
              onClick={() => {
                timeTravel(1)
                setNotice('Cards are now 1 day older (test): some may be due for review.')
              }}
            >
              Age cards by 1 day
            </button>
            <button
              type="button"
              className="btn btn-small"
              onClick={() => {
                if (window.confirm('Tear down the whole supermarket? Spent points are not refunded.')) {
                  resetMarket()
                  setNotice('Market reset (test).')
                }
              }}
            >
              Reset market
            </button>
          </div>
        </div>
      )}
    </section>
  )
}

// ---------- Store floor ----------

function Stars({ level }: { level: number }) {
  return (
    <span className="stars" aria-label={`Level ${level} of ${MAX_LEVEL}`}>
      {'★'.repeat(level)}
      <span className="stars-empty">{'★'.repeat(MAX_LEVEL - level)}</span>
    </span>
  )
}

/** A shelf unit: one slot per card. Stocked, expired (review due), empty (wrong) or not learned yet. */
function ShelfRack({ def, shelves }: { def: DepartmentDef; shelves: Shelves }) {
  const slots = [
    ...Array<'stocked'>(shelves.stocked).fill('stocked'),
    ...Array<'expired'>(shelves.expired).fill('expired'),
    ...Array<'empty'>(shelves.empty).fill('empty'),
    ...Array<'unlearned'>(shelves.unlearned).fill('unlearned'),
  ]
  return (
    <div
      className="rack"
      role="img"
      aria-label={`${shelves.stocked} stocked, ${shelves.expired} expired, ${shelves.empty} empty, ${shelves.unlearned} not learned yet`}
    >
      {slots.map((kind, i) => (
        <span key={i} className={`slot ${kind}`} aria-hidden="true">
          {kind === 'stocked' || kind === 'expired' ? def.product : ''}
        </span>
      ))}
    </div>
  )
}

interface TileProps {
  def: DepartmentDef
  built: BuiltDepartment | undefined
  progress: ProgressMap
  selected: boolean
  onSelect: () => void
}

function DepartmentTile({ def, built, progress, selected, onSelect }: TileProps) {
  const shelves = shelvesOf(def, progress)
  const classes = ['dept', built ? 'built' : 'plot', selected ? 'selected' : ''].join(' ')

  return (
    <button
      type="button"
      className={classes}
      style={{ '--dept-color': def.color } as CSSProperties}
      onClick={onSelect}
      aria-pressed={selected}
    >
      {built && <span className="awning" aria-hidden="true" />}
      <span className="dept-emoji" aria-hidden="true">
        {def.emoji}
      </span>
      <strong>{def.name}</strong>
      {built ? (
        <>
          <Stars level={built.level} />
          {shelves.empty > 0 && (
            <span className="dept-status bad">
              ⚠️ {shelves.empty} empty {shelves.empty === 1 ? 'shelf' : 'shelves'}
            </span>
          )}
          {shelves.expired > 0 && (
            <span className="dept-status warn">🕒 {shelves.expired} expired</span>
          )}
          {shelves.unlearned > 0 && (
            <span className="dept-status new">📭 {shelves.unlearned} not learned yet</span>
          )}
          {shelves.stocked === shelves.total && (
            <span className="dept-status good">✅ All shelves stocked</span>
          )}
          <span className="dept-sub">💵 +{Math.round(departmentRate(def, built, progress))} / hour</span>
          {built.manager && (
            <span className="dept-manager" title={`Manager: ${packsById.get(built.manager)?.name}`}>
              <Mascot mood={shelves.stocked < shelves.total ? 'sad' : 'idle'} pack={built.manager} size={36} />
            </span>
          )}
        </>
      ) : (
        <>
          <span className="dept-sub">Empty plot</span>
          <span className="dept-status build">🏗️ Build for 🪙 {def.buildCost}</span>
        </>
      )}
    </button>
  )
}

// ---------- Details of the selected department ----------

interface PanelProps {
  def: DepartmentDef
  built: BuiltDepartment | undefined
  progress: ProgressMap
  balance: number
  owned: string[]
  departments: Record<string, BuiltDepartment>
  onNotice: (text: string) => void
}

function DepartmentPanel({ def, built, progress, balance, owned, departments, onNotice }: PanelProps) {
  const navigate = useNavigate()
  const lecture = getLecture(def.lectureId)
  const shelves = shelvesOf(def, progress)

  if (!built) {
    const missing = def.buildCost - balance
    return (
      <div className="dept-panel">
        <h2>
          {def.emoji} {def.name}
        </h2>
        <p>{def.description}</p>
        <p className="dept-lecture">Runs on: {lecture.course}</p>
        <button
          type="button"
          className="btn btn-primary btn-large"
          disabled={missing > 0}
          onClick={() => onNotice(build(def.id) ? `${def.name} built!` : 'Not enough points yet.')}
        >
          Build for 🪙 {def.buildCost}
        </button>
        {missing > 0 && (
          <p className="pack-missing">
            You need {missing} more points. <Link to={QUIZ_PATHS.play} onClick={() => setCurrentLecture(def.lectureId)}>Earn them in Play</Link>.
          </p>
        )}
      </div>
    )
  }

  const check = upgradeCheck(def, built, progress, balance)
  const bonus = managerBonus(built)

  return (
    <div className="dept-panel">
      <div className="dept-panel-head">
        <h2>
          {def.emoji} {def.name}
        </h2>
        <Stars level={built.level} />
      </div>
      <p>{def.description}</p>
      <p className="dept-lecture">Runs on: {lecture.course}</p>

      <div className="dept-stats">
        <div>
          <span className="value">+{Math.round(departmentRate(def, built, progress))}</span>
          <span className="label">💵 revenue / hour</span>
        </div>
        <div>
          <span className="value">
            {shelves.stocked}/{shelves.total}
          </span>
          <span className="label">shelves stocked</span>
        </div>
        <div>
          <span className="value">{Math.round(shelves.mastery * 100)}%</span>
          <span className="label">cards known</span>
        </div>
      </div>
      <p className="dept-formula">
        {def.incomePerHour[built.level - 1]} base × {shelves.stocked}/{shelves.total} stocked
        {bonus > 0 && ` × ${1 + bonus} manager bonus`}
      </p>

      {/* Restock */}
      <div className={shelves.stocked < shelves.total ? 'dept-box warn' : 'dept-box'}>
        <h3>
          🧺 Shelves: {shelves.stocked} of {shelves.total} stocked
        </h3>
        <p className="dept-explain">
          Every shelf holds one {lecture.course} card. A wrong answer empties its shelf. And because
          learning once isn’t enough, products expire: each card needs a review after 1, 3, 7, 14 and
          30 days. Empty and expired shelves sell nothing.
        </p>
        <ShelfRack def={def} shelves={shelves} />
        <div className="rack-legend" aria-hidden="true">
          <span>
            <span className="slot stocked">{def.product}</span> stocked
          </span>
          <span>
            <span className="slot expired">{def.product}</span> expired (review due)
          </span>
          <span>
            <span className="slot empty" /> empty (answered wrong)
          </span>
          <span>
            <span className="slot unlearned" /> empty (not learned yet)
          </span>
        </div>
        {shelves.stocked < shelves.total ? (
          <p className="restock-hint">
            {shelves.empty + shelves.expired > 0
              ? 'Practice your wrong and due cards to refill the shelves'
              : 'Learn the cards in the Quiz to stock the shelves'}
            {shelves.empty + shelves.expired > 0 && shelves.unlearned > 0 && ', and learn the new ones in the Quiz'}.
          </p>
        ) : (
          <p>All shelves are stocked. Review your cards when they’re due to keep them fresh!</p>
        )}
        <div className="dept-actions">
          {shelves.empty + shelves.expired > 0 && (
            <button type="button" className="btn btn-danger" onClick={() => goTo(navigate, 'cards', def.lectureId)}>
              Restock: practice wrong &amp; due cards
            </button>
          )}
          <button type="button" className="btn btn-secondary" onClick={() => goTo(navigate, 'play', def.lectureId)}>
            Play a {lecture.course} quiz
          </button>
        </div>
      </div>

      {/* Upgrade */}
      <div className="dept-box">
        <h3>⬆️ Upgrade</h3>
        {check.next ? (
          <>
            <p>
              Level {built.level + 1}: 💵 {def.incomePerHour[built.level]} base revenue / hour
            </p>
            <ul className="checklist">
              <li className={check.enoughCoins ? 'ok' : ''}>
                {check.enoughCoins ? '✓' : '✗'} 🪙 {check.next.cost.toLocaleString()} quiz points (you have{' '}
                {balance.toLocaleString()})
              </li>
              <li className={check.enoughMastery ? 'ok' : ''}>
                {check.enoughMastery ? '✓' : '✗'} Know {Math.round(check.next.mastery * 100)}% of the{' '}
                {lecture.course} cards (now {Math.round(shelves.mastery * 100)}%)
              </li>
            </ul>
            <button
              type="button"
              className="btn btn-primary"
              disabled={!check.enoughCoins || !check.enoughMastery}
              onClick={() =>
                onNotice(upgrade(def.id) ? `${def.name} upgraded to level ${built.level + 1}!` : 'Upgrade not possible yet.')
              }
            >
              Upgrade for 🪙 {check.next.cost.toLocaleString()}
            </button>
          </>
        ) : (
          <p>Maximum level reached. 🏆</p>
        )}
      </div>

      {/* Manager */}
      <div className="dept-box">
        <h3>🧑‍💼 Manager</h3>
        <p>
          Each mascot manages exactly one department and boosts its revenue. To move a mascot, first
          remove it from its current department.
        </p>
        <div className="managers">
          {MASCOT_PACKS.filter((p) => owned.includes(p.id)).map((pack) => {
            const managesId = Object.entries(departments).find(([, d]) => d.manager === pack.id)?.[0]
            const here = managesId === def.id
            const elsewhere = managesId && !here ? DEPARTMENTS.find((d) => d.id === managesId)?.name : null
            return (
              <button
                key={pack.id}
                type="button"
                className={['manager', here ? 'selected' : '', elsewhere ? 'busy' : ''].join(' ')}
                aria-pressed={here}
                disabled={!!elsewhere}
                title={elsewhere ? `${pack.name} already manages the ${elsewhere}` : undefined}
                onClick={() => {
                  if (!assignManager(def.id, here ? null : pack.id)) return
                  onNotice(here ? `${pack.name} left the ${def.name}.` : `${pack.name} now manages the ${def.name}!`)
                }}
              >
                <Mascot mood={here ? 'happy' : 'idle'} pack={pack.id} size={48} />
                <span className="manager-name">{pack.name}</span>
                <span className="manager-bonus">+{Math.round(pack.managerBonus * 100)}% revenue</span>
                {here && <span className="manager-note">Click to remove</span>}
                {elsewhere && <span className="manager-note">🔒 Already manages {elsewhere}</span>}
              </button>
            )
          })}
        </div>
        <p className="dept-hint">
          More managers with bigger bonuses are in the <Link to={QUIZ_PATHS.mascots}>Mascots</Link> tab.
        </p>
      </div>
    </div>
  )
}
