import Mascot from '../Mascot.tsx'
import { RIVALS } from './leaderboard.ts'

const MEDALS = ['🥇', '🥈', '🥉']

interface Row {
  id: string
  name: string
  storeName: string
  mascot: string
  revenue: number
  departments: number
  isYou: boolean
}

interface LeaderboardProps {
  /** Your collected store revenue. */
  revenue: number
  departments: number
  mascot: string
}

/** Ranks the stores by total revenue (💵). */
export default function Leaderboard({ revenue, departments, mascot }: LeaderboardProps) {
  const you: Row = {
    id: 'you',
    name: 'You',
    storeName: 'Your Supermarket',
    mascot,
    revenue,
    departments,
    isYou: true,
  }
  // On a tie you rank above the others.
  const rows: Row[] = [you, ...RIVALS.map((r) => ({ ...r, isYou: false }))].sort(
    (a, b) => b.revenue - a.revenue || Number(b.isYou) - Number(a.isYou),
  )
  const yourRank = rows.findIndex((r) => r.isYou)
  const ahead = yourRank > 0 ? rows[yourRank - 1] : null

  return (
    <div className="leaderboard">
      <div className="leaderboard-head">
        <h2>🏆 Leaderboard</h2>
        <span className="leaderboard-sub">Ranked by 💵 store revenue</span>
      </div>

      <ol className="leaderboard-list">
        {rows.map((row, i) => (
          <li key={row.id} className={row.isYou ? 'lb-row you' : 'lb-row'}>
            <span className="lb-rank" aria-label={`Rank ${i + 1}`}>
              {MEDALS[i] ?? i + 1}
            </span>
            <span className="lb-avatar">
              <Mascot mood={i === 0 ? 'happy' : 'idle'} pack={row.mascot} size={40} />
            </span>
            <span className="lb-name">
              <strong>{row.name}</strong>
              <span>
                {row.storeName} · {row.departments} {row.departments === 1 ? 'department' : 'departments'}
              </span>
            </span>
            <span className="lb-revenue">💵 {row.revenue.toLocaleString()}</span>
          </li>
        ))}
      </ol>

      <p className="leaderboard-hint">
        {ahead
          ? `💡 ${(ahead.revenue - revenue).toLocaleString()} more revenue to overtake ${ahead.name}. Keep your shelves stocked: practice wrong cards and review due ones!`
          : '👑 You run the best supermarket in the course. Keep reviewing your cards to stay on top!'}
      </p>
    </div>
  )
}
