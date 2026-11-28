import { useRewards } from '../rewards.ts'
import Leaderboard from './Leaderboard.tsx'
import { useMarket } from './marketState.ts'
import '../LectureGame.css'
import './Market.css'

/** The Leaderboard tab: all supermarkets ranked by store revenue. */
export default function LeaderboardView() {
  const market = useMarket()
  const rewards = useRewards()

  return (
    <section className="game market">
      <div>
        <p className="eyebrow">Tycoon</p>
        <h1 className="intro-title">Leaderboard</h1>
      </div>
      <p className="intro-text">
        Who runs the best supermarket? Revenue only flows from stocked shelves, so the more you learn
        and review, the higher you climb.
      </p>
      <Leaderboard
        revenue={market.revenue}
        departments={Object.keys(market.departments).length}
        mascot={rewards.active}
      />
      <a className="btn btn-secondary" href="#market">
        Go to your supermarket
      </a>
    </section>
  )
}
