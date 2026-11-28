/** Other players on the leaderboard. Hardcoded for now; later they can come from a server. */
export interface Rival {
  id: string
  name: string
  storeName: string
  /** Mascot pack shown as the player's avatar. */
  mascot: string
  /** Total store revenue (💵). */
  revenue: number
  /** Departments built, shown as extra info. */
  departments: number
}

export const RIVALS: Rival[] = [
  {
    id: 'mila',
    name: 'Mila',
    storeName: 'Fresh Query Market',
    mascot: 'axolotl',
    revenue: 1850,
    departments: 2,
  },
  {
    id: 'jonas',
    name: 'Jonas',
    storeName: 'Corner Byte',
    mascot: 'cat',
    revenue: 920,
    departments: 2,
  },
  {
    id: 'aylin',
    name: 'Aylin',
    storeName: 'Gradient Grocery',
    mascot: 'sprout',
    revenue: 340,
    departments: 1,
  },
]
