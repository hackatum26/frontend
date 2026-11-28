export interface Upgrade {
  /** Quiz points (🪙) needed for this upgrade. */
  cost: number
  /** Share of the course's cards you must have answered correctly (0.5 = 50%). */
  mastery: number
}

export interface DepartmentDef {
  id: string
  name: string
  emoji: string
  /** Product icon shown on stocked shelves. */
  product: string
  /** Each department runs on one course: the cards of all its lectures are the shelves. */
  course: string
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
    id: 'checkout',
    name: 'Checkout',
    emoji: '🛒',
    product: '🛍️',
    course: 'Machine Learning',
    description: 'Predicts the queues and what customers will buy next. Runs on your machine learning knowledge.',
    buildCost: 100,
    upgrades: [
      { cost: 400, mastery: 0.5 },
      { cost: 1200, mastery: 1 },
    ],
    incomePerHour: [20, 50, 120],
    color: '#1cb0f6',
  },
  {
    id: 'bakery',
    name: 'Bakery',
    emoji: '🥖',
    product: '🥐',
    course: 'I2DL',
    description: 'Bakes layer after layer, like a deep network. Runs on your I2DL knowledge.',
    buildCost: 100,
    upgrades: [
      { cost: 400, mastery: 0.5 },
      { cost: 1200, mastery: 1 },
    ],
    incomePerHour: [20, 50, 120],
    color: '#f59e0b',
  },
  {
    id: 'produce',
    name: 'Produce',
    emoji: '🥦',
    product: '🍎',
    course: 'NLP',
    description: 'Labels every fruit and answers the customers’ questions. Runs on your NLP knowledge.',
    buildCost: 100,
    upgrades: [
      { cost: 400, mastery: 0.5 },
      { cost: 1200, mastery: 1 },
    ],
    incomePerHour: [20, 50, 120],
    color: '#58cc02',
  },
  {
    id: 'pharmacy',
    name: 'Pharmacy',
    emoji: '💊',
    product: '💊',
    course: 'AI in Medicine I',
    description: 'Checks prescriptions and keeps customers healthy. Runs on your AI in Medicine knowledge.',
    buildCost: 100,
    upgrades: [
      { cost: 400, mastery: 0.5 },
      { cost: 1200, mastery: 1 },
    ],
    incomePerHour: [20, 50, 120],
    color: '#ef4444',
  },
  {
    id: 'electronics',
    name: 'Electronics',
    emoji: '💻',
    product: '🔌',
    course: 'Software Engineering',
    description: 'Sells and repairs gadgets and keeps the store’s software running. Runs on your software engineering knowledge.',
    buildCost: 100,
    upgrades: [
      { cost: 400, mastery: 0.5 },
      { cost: 1200, mastery: 1 },
    ],
    incomePerHour: [20, 50, 120],
    color: '#8b5cf6',
  },
  {
    id: 'deli',
    name: 'Deli',
    emoji: '🧬',
    product: '🧀',
    course: 'Human Genomics',
    description: 'Fresh food matched to each customer’s DNA. Runs on your human genomics knowledge.',
    buildCost: 100,
    upgrades: [
      { cost: 400, mastery: 0.5 },
      { cost: 1200, mastery: 1 },
    ],
    incomePerHour: [20, 50, 120],
    color: '#ec4899',
  },
]

export const departmentsById = new Map(DEPARTMENTS.map((d) => [d.id, d]))
