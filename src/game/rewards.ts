import { useSyncExternalStore } from 'react'
import { DEFAULT_PACK, packsById } from './mascotPacks.ts'
import { loadJson, saveJson } from './storage.ts'

/** Points wallet and unlocked mascot packs, kept across lessons and lectures. */
export interface Rewards {
  earned: number
  spent: number
  owned: string[]
  active: string
}

const KEY = 'dbquest.rewards.v1'
const INITIAL: Rewards = { earned: 0, spent: 0, owned: [DEFAULT_PACK], active: DEFAULT_PACK }

function load(): Rewards {
  const saved = loadJson<Partial<Rewards>>(KEY)
  if (!saved) return INITIAL
  const owned = [DEFAULT_PACK, ...(saved.owned ?? []).filter((id) => id !== DEFAULT_PACK && packsById.has(id))]
  const active = saved.active && owned.includes(saved.active) ? saved.active : DEFAULT_PACK
  return {
    earned: Number(saved.earned) || 0,
    spent: Number(saved.spent) || 0,
    owned,
    active,
  }
}

let rewards = load()
const listeners = new Set<() => void>()

function commit(next: Rewards) {
  rewards = next
  saveJson(KEY, next)
  listeners.forEach((l) => l())
}

export function balanceOf(r: Rewards): number {
  return r.earned - r.spent
}

export function addPoints(points: number): void {
  commit({ ...rewards, earned: rewards.earned + points })
}

/** Spends points (e.g. in the Market). Returns false if there aren't enough. */
export function spendPoints(points: number): boolean {
  if (balanceOf(rewards) < points) return false
  commit({ ...rewards, spent: rewards.spent + points })
  return true
}

export function getRewards(): Rewards {
  return rewards
}

/** Pays for a pack and switches to it. Returns false if there aren't enough points. */
export function buyPack(id: string): boolean {
  const pack = packsById.get(id)
  if (!pack) return false
  if (rewards.owned.includes(id)) return true
  if (balanceOf(rewards) < pack.price) return false
  commit({ ...rewards, spent: rewards.spent + pack.price, owned: [...rewards.owned, id], active: id })
  return true
}

export function selectPack(id: string): void {
  if (rewards.owned.includes(id) && rewards.active !== id) commit({ ...rewards, active: id })
}

// ---------- Testing helpers (only shown in development) ----------

export function unlockPackForFree(id: string): void {
  if (!packsById.has(id)) return
  const owned = rewards.owned.includes(id) ? rewards.owned : [...rewards.owned, id]
  commit({ ...rewards, owned, active: id })
}

export function resetRewards(): void {
  commit(INITIAL)
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function useRewards(): Rewards {
  return useSyncExternalStore(subscribe, () => rewards)
}
