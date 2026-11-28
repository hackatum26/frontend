export type CardKind = 'choice' | 'truefalse' | 'flashcard'

export interface Card {
  id: string
  kind: CardKind
  topic: string
  /** Question text, or the front of a flashcard. */
  prompt: string
  code?: string
  /** Answer options for choice and true/false cards. */
  options?: string[]
  /** Index of the correct option. */
  answer?: number
  /** Explanation shown after answering, or the back of a flashcard. */
  explanation: string
}

export const LECTURE = {
  course: 'Databases 101',
  title: 'Lecture 4: The Kingdom of Relatia',
  intro:
    'Archmage Tabula keeps the whole kingdom in tables: dragons, knights, potions and gold. Help her keep the data correct before the dragons notice.',
}

const TRUE_FALSE = ['True', 'False']

export const CARDS: Card[] = [
  {
    id: 'pk',
    kind: 'choice',
    topic: 'Keys',
    prompt:
      'The royal librarian records every dragon in the Dragons table. Which column should be the PRIMARY KEY so two dragons are never mixed up?',
    options: ['dragon_id', 'name', 'color', 'wingspan_m'],
    answer: 0,
    explanation:
      'A primary key must be unique and should never change. Two dragons can both be called "Ember", and colors or wingspans repeat, so use a dedicated ID.',
  },
  {
    id: 'atomicity',
    kind: 'truefalse',
    topic: 'Transactions',
    prompt:
      'Wizard Ada moves 100 gold from the Treasury to the Guild in one transaction. The server crashes halfway. Thanks to atomicity, the Treasury has lost the 100 gold but the Guild never received it.',
    options: TRUE_FALSE,
    answer: 1,
    explanation:
      'False. Atomicity means all or nothing: either both updates happen or neither does. After the crash, the half-finished transaction is rolled back and the gold stays in the Treasury.',
  },
  {
    id: 'acid',
    kind: 'flashcard',
    topic: 'Transactions',
    prompt: 'ACID: what do the four letters stand for?',
    explanation:
      'Atomicity: all or nothing.\nConsistency: every transaction leaves the data valid.\nIsolation: concurrent transactions do not interfere with each other.\nDurability: committed data survives a crash.',
  },
  {
    id: 'fk',
    kind: 'choice',
    topic: 'Keys',
    prompt:
      'The Quests table has a column knight_id that must match an existing knight_id in the Knights table. What is knight_id in Quests?',
    options: ['A foreign key', 'A primary key', 'An index', 'A trigger'],
    answer: 0,
    explanation:
      'A foreign key references the primary key of another table. The database then refuses quests for knights that do not exist (referential integrity).',
  },
  {
    id: 'select',
    kind: 'choice',
    topic: 'SQL',
    prompt:
      'The innkeeper wants every potion that costs less than 10 coins. Which query does that?',
    options: [
      'SELECT * FROM potions WHERE price < 10;',
      'SELECT potions WHERE price < 10;',
      'GET * FROM potions IF price < 10;',
      'FILTER potions BY price < 10;',
    ],
    answer: 0,
    explanation:
      'The pattern is SELECT columns FROM table WHERE condition. The * selects every column.',
  },
  {
    id: '1nf',
    kind: 'truefalse',
    topic: 'Normalization',
    prompt:
      'The bard stores all instruments in one cell: "lute, flute, drum". The Bards table is in first normal form (1NF).',
    options: TRUE_FALSE,
    answer: 1,
    explanation:
      'False. 1NF requires atomic values: one value per cell. Move the instruments into a separate table with one row per bard and instrument.',
  },
  {
    id: 'lost-update',
    kind: 'flashcard',
    topic: 'Concurrency',
    prompt:
      'Two goblins read the treasure chest (50 gold) at the same time. Each adds 10 and writes the result back. The chest now holds 60 instead of 70. What is this anomaly called?',
    explanation:
      'A lost update: the second write overwrites the first one. Isolation prevents it, through locks such as SELECT ... FOR UPDATE or a stricter isolation level.',
  },
  {
    id: 'index',
    kind: 'choice',
    topic: 'Performance',
    prompt:
      'The royal census has 10 million villagers, and searching by last_name takes forever. What is the best fix?',
    options: [
      'Create an index on last_name',
      'Add more columns to the table',
      'Delete half of the villagers',
      'Use SELECT DISTINCT',
    ],
    answer: 0,
    explanation:
      'An index (usually a B-tree) lets the database find matching rows in logarithmic time instead of scanning every row. The trade-off is slightly slower writes and extra storage.',
  },
  {
    id: 'left-join',
    kind: 'choice',
    topic: 'SQL',
    prompt:
      'List every knight, including knights who have never been on a quest (their quest columns should show NULL). Which join do you need?',
    code: 'SELECT k.name, q.title\nFROM knights k\n???? quests q ON q.knight_id = k.knight_id;',
    options: ['LEFT JOIN', 'INNER JOIN', 'CROSS JOIN', 'RIGHT JOIN'],
    answer: 0,
    explanation:
      'A LEFT JOIN keeps every row from the left table (knights) and fills in NULL where no quest matches. An INNER JOIN would drop knights without quests.',
  },
  {
    id: 'durability',
    kind: 'choice',
    topic: 'Transactions',
    prompt:
      'Dragon fire knocks out the castle server. After the reboot, the coronation that was committed one second before the fire is still recorded. Which ACID property made sure of that?',
    options: ['Atomicity', 'Consistency', 'Isolation', 'Durability'],
    answer: 3,
    explanation:
      'Durability: once a transaction is committed, it survives crashes. Databases write it to a log on disk (write-ahead log) before confirming the commit.',
  },
]
