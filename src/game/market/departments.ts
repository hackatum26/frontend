export interface Upgrade {
  /** Quiz points (🪙) needed for this upgrade. */
  cost: number
  /** Share of the lecture's cards you must have answered correctly (0.5 = 50%). */
  mastery: number
}

export interface DepartmentDef {
  id: string
  name: string
  emoji: string
  /** Product icon shown on stocked shelves. */
  product: string
  /** Each department runs on one lecture: its cards are the shelves. */
  lectureId: string
  description: string
  buildCost: number
  /** Upgrades to level 2 and level 3. */
  upgrades: Upgrade[]
  /** Revenue (💵) per hour at level 1, 2 and 3 (with full shelves, without a manager). */
  incomePerHour: number[]
  /** Awning color of the department tile. */
  color: string
}

export const MAX_LEVEL = 3

export const DEPARTMENTS: DepartmentDef[] = [
  {
    id: 'warehouse',
    name: 'Warehouse',
    emoji: '📦',
    product: '📦',
    lectureId: 'databases',
    description: 'Stores, sorts and finds every product in the store. Runs on your database knowledge.',
    buildCost: 100,
    upgrades: [
      { cost: 400, mastery: 0.5 },
      { cost: 1200, mastery: 1 },
    ],
    incomePerHour: [20, 50, 120],
    color: '#8b5cf6',
  },
  {
    id: 'checkout',
    name: 'Checkout',
    emoji: '🛒',
    product: '🛍️',
    lectureId: 'machine-learning',
    description: 'Predicts the queues and what customers will buy next. Runs on your machine learning knowledge.',
    buildCost: 100,
    upgrades: [
      { cost: 400, mastery: 0.5 },
      { cost: 1200, mastery: 1 },
    ],
    incomePerHour: [20, 50, 120],
    color: '#1cb0f6',
  },
]

export const departmentsById = new Map(DEPARTMENTS.map((d) => [d.id, d]))

/** Departments that arrive with future lectures (shown as locked plots). */
export const UPCOMING = [
  { emoji: '🥖', name: 'Bakery' },
  { emoji: '🥦', name: 'Produce' },
]
