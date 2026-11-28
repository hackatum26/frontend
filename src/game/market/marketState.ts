import { useSyncExternalStore } from 'react'
import { packsById } from '../mascotPacks.ts'
import { getProgress, statusOf, type ProgressMap } from '../progress.ts'
import { getLecture } from '../questions.ts'
import { getRewards, spendPoints } from '../rewards.ts'
import { loadJson, saveJson } from '../storage.ts'
import { DEPARTMENTS, MAX_LEVEL, departmentsById, type DepartmentDef, type Upgrade } from './departments.ts'

// Two currencies on purpose:
//  - Points (🪙) come only from the Quiz and are the only way to build, upgrade and buy mascots.
//  - Revenue (💵) is what the store earns. It is a score for how well the store runs and
//    can't be spent, so the store can never pay for its own growth: learning stays the focus.

/** The till fills up for at most this many hours, so you need to come back to collect. */
export const CAP_HOURS = 8
const HOUR = 3_600_000
const KEY = 'dbquest.market.v1'

export interface BuiltDepartment {
  level: number
  /** Mascot pack id of the manager, or null. */
  manager: string | null
}

export interface MarketState {
  departments: Record<string, BuiltDepartment>
  /** Revenue already earned but not collected yet. */
  banked: number
  /** All revenue collected so far: the store's score. */
  revenue: number
  /** When `banked` was last brought up to date. */
  lastTick: number
}

function initial(): MarketState {
  return { departments: {}, banked: 0, revenue: 0, lastTick: Date.now() }
}

function load(): MarketState {
  const saved = loadJson<MarketState>(KEY)
  if (!saved || typeof saved.lastTick !== 'number') return initial()
  const departments: Record<string, BuiltDepartment> = {}
  for (const [id, d] of Object.entries(saved.departments ?? {})) {
    if (!departmentsById.has(id)) continue
    departments[id] = {
      level: Math.min(Math.max(1, Number(d.level) || 1), MAX_LEVEL),
      manager: d.manager && packsById.has(d.manager) ? d.manager : null,
    }
  }
  return {
    departments,
    banked: Number(saved.banked) || 0,
    revenue: Number(saved.revenue) || 0,
    lastTick: saved.lastTick,
  }
}

let market = load()
const listeners = new Set<() => void>()

function commit(next: MarketState) {
  market = next
  saveJson(KEY, next)
  listeners.forEach((l) => l())
}

// ---------- Calculations (pure) ----------

export interface Shelves {
  total: number
  /** Empty shelves = cards of the lecture you got wrong. */
  empty: number
  /** Expired shelves = cards you knew but that are due for a review (spaced repetition). */
  expired: number
  /** Cards you haven't learned yet: their shelves are still empty. */
  unlearned: number
  /** Cards you know and that aren't due yet. */
  correct: number
  /** Shelves that sell: only cards you currently know (same as `correct`). */
  stocked: number
  /** Share of the lecture's cards you currently know (correct and not due). */
  mastery: number
}

export function shelvesOf(def: DepartmentDef, progress: ProgressMap, now = Date.now()): Shelves {
  const cards = getLecture(def.lectureId).cards
  const statuses = cards.map((c) => statusOf(progress, c.id, now))
  const empty = statuses.filter((s) => s === 'wrong').length
  const expired = statuses.filter((s) => s === 'due').length
  const unlearned = statuses.filter((s) => s === 'new').length
  const correct = statuses.filter((s) => s === 'correct').length
  return {
    total: cards.length,
    empty,
    expired,
    unlearned,
    correct,
    stocked: correct,
    mastery: cards.length ? correct / cards.length : 0,
  }
}

export function managerBonus(built: BuiltDepartment): number {
  return built.manager ? (packsById.get(built.manager)?.managerBonus ?? 0) : 0
}

/** Revenue per hour: base income × share of stocked shelves × (1 + manager bonus). */
export function departmentRate(def: DepartmentDef, built: BuiltDepartment, progress: ProgressMap): number {
  const { total, stocked } = shelvesOf(def, progress)
  const share = total ? stocked / total : 0
  return def.incomePerHour[built.level - 1] * share * (1 + managerBonus(built))
}

export function totalRate(state: MarketState, progress: ProgressMap): number {
  return DEPARTMENTS.reduce((sum, def) => {
    const built = state.departments[def.id]
    return built ? sum + departmentRate(def, built, progress) : sum
  }, 0)
}

/** Revenue waiting in the till right now, capped at CAP_HOURS of income. */
export function pendingCoins(state: MarketState, progress: ProgressMap, now: number): number {
  const rate = totalRate(state, progress)
  const hours = Math.max(0, now - state.lastTick) / HOUR
  const cap = Math.max(rate * CAP_HOURS, state.banked)
  return Math.min(state.banked + rate * hours, cap)
}

export interface UpgradeCheck {
  next: Upgrade | null
  enoughCoins: boolean
  enoughMastery: boolean
}

export function upgradeCheck(
  def: DepartmentDef,
  built: BuiltDepartment,
  progress: ProgressMap,
  balance: number,
): UpgradeCheck {
  const next = built.level < MAX_LEVEL ? def.upgrades[built.level - 1] : null
  if (!next) return { next: null, enoughCoins: false, enoughMastery: false }
  return {
    next,
    enoughCoins: balance >= next.cost,
    enoughMastery: shelvesOf(def, progress).mastery >= next.mastery,
  }
}

// ---------- Actions ----------

/** Brings the banked coins up to date, so a change doesn't count backwards in time. */
function settled(now = Date.now()): MarketState {
  return { ...market, banked: pendingCoins(market, getProgress(), now), lastTick: now }
}

/** Adds the revenue in the till to the store's total. It can't be spent. Returns the amount. */
export function collect(): number {
  const s = settled()
  const amount = Math.floor(s.banked)
  commit({ ...s, banked: s.banked - amount, revenue: s.revenue + amount })
  return amount
}

export function build(id: string): boolean {
  const def = departmentsById.get(id)
  if (!def || market.departments[id]) return false
  if (!spendPoints(def.buildCost)) return false
  const s = settled()
  commit({ ...s, departments: { ...s.departments, [id]: { level: 1, manager: null } } })
  return true
}

export function upgrade(id: string): boolean {
  const def = departmentsById.get(id)
  const built = market.departments[id]
  if (!def || !built) return false
  const check = upgradeCheck(def, built, getProgress(), Infinity)
  if (!check.next || !check.enoughMastery) return false
  if (!spendPoints(check.next.cost)) return false
  const s = settled()
  commit({ ...s, departments: { ...s.departments, [id]: { ...built, level: built.level + 1 } } })
  return true
}

/** The department a mascot manages, if any. */
export function departmentManagedBy(state: MarketState, packId: string): string | null {
  return Object.entries(state.departments).find(([, d]) => d.manager === packId)?.[0] ?? null
}

/**
 * Puts an owned mascot in charge of a department (or removes the manager with null).
 * One mascot manages one department: a mascot that already manages another one can't be picked.
 */
export function assignManager(departmentId: string, packId: string | null): boolean {
  const built = market.departments[departmentId]
  if (!built) return false
  if (packId) {
    if (!getRewards().owned.includes(packId)) return false
    const current = departmentManagedBy(market, packId)
    if (current && current !== departmentId) return false
  }
  const s = settled()
  commit({ ...s, departments: { ...s.departments, [departmentId]: { ...built, manager: packId } } })
  return true
}

// ---------- Testing helpers (only shown in development) ----------

export function skipHours(hours: number): void {
  commit({ ...market, lastTick: market.lastTick - hours * HOUR })
}

export function resetMarket(): void {
  commit(initial())
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function useMarket(): MarketState {
  return useSyncExternalStore(subscribe, () => market)
}
