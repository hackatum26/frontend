import type { Lecture } from '../cards.ts'

const TRUE_FALSE = ['True', 'False']

export const databases: Lecture = {
  id: 'sotwareengineering',
  course: 'Software Engineering',
  title: 'Lecture 4: Software Patterns',
  intro:
    'Archmage Tabula keeps the whole kingdom in tables: dragons, knights, potions and gold. Help her keep the data correct before the dragons notice.',
  cards: [
    // ---------- Remember ----------
    {
      id: 'acid',
      kind: 'flashcard',
      bloom: 'remember',
      topic: 'Transactions',
      prompt: 'ACID: what do the four letters stand for?',
      explanation:
        'Atomicity: all or nothing.\nConsistency: every transaction leaves the data valid.\nIsolation: concurrent transactions do not interfere with each other.\nDurability: committed data survives a crash.',
    },
    {
      id: 'fk',
      kind: 'choice',
      bloom: 'remember',
      topic: 'Keys',
      prompt:
        'The Quests table has a column knight_id that must match an existing knight_id in the Knights table. What is knight_id in Quests?',
      options: ['A foreign key', 'A primary key', 'An index', 'A trigger'],
      answer: 0,
      explanation:
        'A foreign key references the primary key of another table. The database then refuses quests for knights that do not exist (referential integrity).',
    },
    {
      id: 'delete',
      kind: 'choice',
      bloom: 'remember',
      topic: 'SQL',
      prompt:
        'A batch of potions has spoiled. Which SQL command removes those rows from the Potions table but keeps the table itself?',
      options: ['DELETE', 'DROP', 'REMOVE', 'ERASE'],
      answer: 0,
      explanation:
        'DELETE FROM potions WHERE ... removes rows. DROP TABLE would destroy the whole table, structure included. REMOVE and ERASE are not SQL commands.',
    },

    // ---------- Understand ----------
    {
      id: 'atomicity',
      kind: 'truefalse',
      bloom: 'understand',
      topic: 'Transactions',
      prompt:
        'Wizard Ada moves 100 gold from the Treasury to the Guild in one transaction. The server crashes halfway. Thanks to atomicity, the Treasury has lost the 100 gold but the Guild never received it.',
      options: TRUE_FALSE,
      answer: 1,
      explanation:
        'False. Atomicity means all or nothing: either both updates happen or neither does. After the crash, the half-finished transaction is rolled back and the gold stays in the Treasury.',
    },
    {
      id: 'durability',
      kind: 'choice',
      bloom: 'understand',
      topic: 'Transactions',
      prompt:
        'Dragon fire knocks out the castle server. After the reboot, the coronation that was committed one second before the fire is still recorded. Which ACID property made sure of that?',
      options: ['Atomicity', 'Consistency', 'Isolation', 'Durability'],
      answer: 3,
      explanation:
        'Durability: once a transaction is committed, it survives crashes. Databases write it to a log on disk (write-ahead log) before confirming the commit.',
    },
    {
      id: 'null',
      kind: 'truefalse',
      bloom: 'understand',
      topic: 'SQL',
      prompt: 'To find all knights without a horse, the stable master writes WHERE horse = NULL. This query returns those knights.',
      options: TRUE_FALSE,
      answer: 1,
      explanation:
        'False. NULL means "unknown", so horse = NULL is never true, not even for NULL values. Use WHERE horse IS NULL instead.',
    },

    // ---------- Apply ----------
    {
      id: 'pk',
      kind: 'choice',
      bloom: 'apply',
      topic: 'Keys',
      prompt:
        'The royal librarian records every dragon in the Dragons table. Which column should be the PRIMARY KEY so two dragons are never mixed up?',
      options: ['dragon_id', 'name', 'color', 'wingspan_m'],
      answer: 0,
      explanation:
        'A primary key must be unique and should never change. Two dragons can both be called "Ember", and colors or wingspans repeat, so use a dedicated ID.',
    },
    {
      id: 'select',
      kind: 'choice',
      bloom: 'apply',
      topic: 'SQL',
      prompt: 'The innkeeper wants every potion that costs less than 10 coins. Which query does that?',
      options: [
        'SELECT * FROM potions WHERE price < 10;',
        'SELECT potions WHERE price < 10;',
        'GET * FROM potions IF price < 10;',
        'FILTER potions BY price < 10;',
      ],
      answer: 0,
      explanation: 'The pattern is SELECT columns FROM table WHERE condition. The * selects every column.',
    },
    {
      id: 'left-join',
      kind: 'choice',
      bloom: 'apply',
      topic: 'SQL',
      prompt:
        'List every knight, including knights who have never been on a quest (their quest columns should show NULL). Which join do you need?',
      code: 'SELECT k.name, q.title\nFROM knights k\n???? quests q ON q.knight_id = k.knight_id;',
      options: ['LEFT JOIN', 'INNER JOIN', 'CROSS JOIN', 'RIGHT JOIN'],
      answer: 0,
      explanation:
        'A LEFT JOIN keeps every row from the left table (knights) and fills in NULL where no quest matches. An INNER JOIN would drop knights without quests.',
    },

    // ---------- Analyze ----------
    {
      id: '1nf',
      kind: 'truefalse',
      bloom: 'analyze',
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
      bloom: 'analyze',
      topic: 'Concurrency',
      prompt:
        'Two goblins read the treasure chest (50 gold) at the same time. Each adds 10 and writes the result back. The chest now holds 60 instead of 70. What went wrong, and what is this anomaly called?',
      explanation:
        'A lost update: the second write overwrites the first one. Isolation prevents it, through locks such as SELECT ... FOR UPDATE or a stricter isolation level.',
    },
    {
      id: 'update-anomaly',
      kind: 'choice',
      bloom: 'analyze',
      topic: 'Normalization',
      prompt:
        'Every row in Quests also stores the knight’s castle. Sir Bram moves to a new castle: 3 of his 5 quest rows get updated, 2 do not. Now the kingdom has two answers to "Where does Sir Bram live?". What is the root cause?',
      options: [
        'Redundant data: the castle belongs in the Knights table',
        'A missing index on castle',
        'A deadlock between two transactions',
        'The Quests table has too few columns',
      ],
      answer: 0,
      explanation:
        'This is an update anomaly. The castle is stored many times, so the copies can drift apart. Normalize: store the castle once in Knights and reference the knight from Quests.',
    },

    // ---------- Evaluate ----------
    {
      id: 'index',
      kind: 'choice',
      bloom: 'evaluate',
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
      id: 'isolation-levels',
      kind: 'choice',
      bloom: 'evaluate',
      topic: 'Concurrency',
      prompt:
        'The treasury report must be exact to the last coin while goblins keep updating balances. The tavern’s "most popular potions" display may be a few seconds out of date. Which isolation levels make the most sense?',
      options: [
        'Treasury: SERIALIZABLE, tavern display: READ COMMITTED',
        'Both: READ UNCOMMITTED, it is the fastest',
        'Treasury: READ UNCOMMITTED, tavern display: SERIALIZABLE',
        'Neither needs transactions',
      ],
      answer: 0,
      explanation:
        'Stricter isolation costs performance, so use it where correctness matters. SERIALIZABLE protects the treasury from anomalies; READ COMMITTED is good enough and cheaper for a display that tolerates slightly old data.',
    },
    {
      id: 'nosql',
      kind: 'choice',
      bloom: 'evaluate',
      topic: 'Data models',
      prompt:
        'The raven post logs 50,000 tracking pings per second. Each ping is a small JSON blob whose fields vary by raven breed, and pings are almost never joined with other data. Which storage fits best?',
      options: [
        'A document store (e.g. MongoDB)',
        'A strictly normalized schema with 12 joined tables',
        'One spreadsheet per day',
        'A single text file on the king’s laptop',
      ],
      answer: 0,
      explanation:
        'A document store handles flexible JSON and high write rates well. Normalized relational schemas shine when data is structured and queried with joins, which is not the case here.',
    },

    // ---------- Create ----------
    {
      id: 'many-to-many',
      kind: 'flashcard',
      bloom: 'create',
      topic: 'Schema design',
      prompt:
        'Design the tables: a knight can join many guilds, and a guild has many knights. Which tables and keys do you need?',
      explanation:
        'A many-to-many relationship needs a junction table. Its primary key combines both foreign keys, so a knight cannot join the same guild twice.',
      answerCode:
        'knights(knight_id PK, name)\nguilds(guild_id PK, name)\nmemberships(\n  knight_id FK -> knights,\n  guild_id  FK -> guilds,\n  joined_at,\n  PRIMARY KEY (knight_id, guild_id)\n)',
    },
    {
      id: 'group-by',
      kind: 'flashcard',
      bloom: 'create',
      topic: 'SQL',
      prompt: 'Write a query: how many quests has each knight done? Only show knights with more than 3 quests.',
      explanation:
        'GROUP BY builds one group per knight and COUNT(*) counts the rows in each group. HAVING filters groups after aggregation; WHERE could not use COUNT.',
      answerCode:
        'SELECT knight_id, COUNT(*) AS quest_count\nFROM quests\nGROUP BY knight_id\nHAVING COUNT(*) > 3;',
    },
    {
      id: 'check-constraint',
      kind: 'flashcard',
      bloom: 'create',
      topic: 'Integrity',
      prompt: 'Make sure no potion can ever be stored with a negative price. Write the SQL.',
      explanation:
        'A CHECK constraint lets the database itself reject invalid rows, no matter which program writes them.',
      answerCode: 'ALTER TABLE potions\nADD CONSTRAINT price_not_negative\nCHECK (price >= 0);',
    },
  ],
}
