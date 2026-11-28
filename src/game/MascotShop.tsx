import { useState } from 'react'
import Mascot from './Mascot.tsx'
import { MASCOT_PACKS, type MascotPack } from './mascotPacks.ts'
import { POINTS_PER_CORRECT } from './gameState.ts'
import {
  addPoints,
  balanceOf,
  buyPack,
  resetRewards,
  selectPack,
  unlockPackForFree,
  useRewards,
} from './rewards.ts'
import './LectureGame.css'
import './MascotShop.css'

export default function MascotShop() {
  const rewards = useRewards()
  const balance = balanceOf(rewards)
  const [notice, setNotice] = useState<string | null>(null)

  const buy = (pack: MascotPack) => {
    setNotice(buyPack(pack.id) ? `${pack.name} unlocked! It’s now your mascot.` : 'Not enough points yet.')
  }

  return (
    <section className="game shop">
      <div className="shop-head">
        <div>
          <p className="eyebrow">Rewards</p>
          <h1 className="intro-title">Mascots</h1>
        </div>
        <div className="wallet" aria-label={`${balance} points to spend`}>
          <span aria-hidden="true">🪙</span> {balance} points
        </div>
      </div>
      <p className="intro-text">
        Earn points in the Quiz: {POINTS_PER_CORRECT} for every correct answer, plus a streak bonus of{' '}
        {POINTS_PER_CORRECT} for every correct answer in a row before it. Keep your streak going to earn
        faster, then spend the points on new mascots.
      </p>

      {notice && (
        <p className="shop-notice" role="status">
          {notice}
        </p>
      )}

      <div className="pack-grid">
        {MASCOT_PACKS.map((pack) => {
          const owned = rewards.owned.includes(pack.id)
          const active = rewards.active === pack.id
          const missing = pack.price - balance
          return (
            <article
              key={pack.id}
              className={['pack', owned ? '' : 'locked', active ? 'active' : ''].join(' ')}
            >
              <div className="pack-preview">
                <Mascot mood="happy" pack={pack.id} size={120} />
                {!owned && (
                  <span className="pack-lock" aria-hidden="true">
                    🔒
                  </span>
                )}
              </div>
              <h2>{pack.name}</h2>
              <p className="pack-desc">{pack.description}</p>
              <p className="pack-bonus">
                🏪 As a Market manager: +{Math.round(pack.managerBonus * 100)}% store revenue
              </p>

              {active && <span className="pack-status">✓ Your mascot</span>}
              {owned && !active && (
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => {
                    selectPack(pack.id)
                    setNotice(`${pack.name} is now your mascot.`)
                  }}
                >
                  Use this mascot
                </button>
              )}
              {!owned && (
                <>
                  <button
                    type="button"
                    className="btn btn-primary"
                    disabled={missing > 0}
                    onClick={() => buy(pack)}
                  >
                    Unlock for 🪙 {pack.price.toLocaleString()}
                  </button>
                  {missing > 0 && (
                    <p className="pack-missing">
                      You need {missing.toLocaleString()} more points.
                    </p>
                  )}
                </>
              )}
            </article>
          )
        })}
      </div>

      {import.meta.env.DEV && (
        <div className="dev-tools">
          <p>
            <strong>Testing tools</strong> · only visible while running <code>npm run dev</code>
          </p>
          <div className="dev-buttons">
            <button
              type="button"
              className="btn btn-small"
              onClick={() => {
                unlockPackForFree('pingu')
                setNotice('Pingu pack unlocked for free (test).')
              }}
            >
              Unlock Pingu pack for free
            </button>
            <button
              type="button"
              className="btn btn-small"
              onClick={() => {
                addPoints(20000)
                setNotice('Added 20000 points (test).')
              }}
            >
              +20000 points
            </button>
            <button
              type="button"
              className="btn btn-small"
              onClick={() => {
                if (window.confirm('Lock all mascots again and set points to 0?')) {
                  resetRewards()
                  setNotice('Mascots and points reset (test).')
                }
              }}
            >
              Reset mascots and points
            </button>
          </div>
        </div>
      )}
    </section>
  )
}
