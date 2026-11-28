/**
 * Hand-written fixture standing in for the ingestion backend.
 * Shape matches src/api/types.ts. Content is written by hand, not extracted
 * from a real Source — say "pre-ingested" when demoing this field.
 */

export interface RawCourse {
  id: string
  title: string
}

export interface RawLecture {
  id: string
  courseId: string
  number: string
  title: string
}

export interface RawSource {
  id: string
  title: string
}

export interface RawTopic {
  id: string
  title: string
  parentId: string | null
  summary: string
  body: string
  lectureIds: string[]
  source: { id: string; fromPage: number; toPage: number }
}

export type RawStrength = 'strong' | 'weak'
export interface RawRelation {
  from: string
  to: string
  strength: RawStrength
}

export const FIELD = { id: 'databases', title: 'Databases' }

export const COURSES: RawCourse[] = [
  { id: 'db101', title: 'Databases 101' },
  { id: 'bigdata', title: 'Big Data Systems' },
]

export const LECTURES: RawLecture[] = [
  { id: 'db101-l1', courseId: 'db101', number: '1', title: 'Introduction & Data Modelling' },
  { id: 'db101-l2', courseId: 'db101', number: '2', title: 'Relational Algebra & SQL' },
  { id: 'db101-l3', courseId: 'db101', number: '3', title: 'Normalization' },
  { id: 'db101-l4', courseId: 'db101', number: '4', title: 'The Kingdom of Relatia' },
  { id: 'db101-l5', courseId: 'db101', number: '5', title: 'Concurrency Control' },
  { id: 'db101-l6', courseId: 'db101', number: '6', title: 'Indexing & Query Optimization' },
  { id: 'bigdata-l1', courseId: 'bigdata', number: '1', title: 'Distributed Databases' },
  { id: 'bigdata-l2', courseId: 'bigdata', number: '2', title: 'NoSQL Systems' },
]

export const SOURCES: RawSource[] = [
  { id: 'src-l1-slides', title: 'L1 Slides — Introduction & Data Modelling' },
  { id: 'src-l2-slides', title: 'L2 Slides — Relational Algebra & SQL' },
  { id: 'src-l3-slides', title: 'L3 Slides — Normalization' },
  { id: 'src-l4-script', title: 'L4 Script — The Kingdom of Relatia' },
  { id: 'src-l5-slides', title: 'L5 Slides — Concurrency Control' },
  { id: 'src-l6-slides', title: 'L6 Slides — Indexing & Query Optimization' },
  { id: 'src-bd-l1-slides', title: 'Big Data L1 Slides — Distributed Databases' },
  { id: 'src-bd-l2-slides', title: 'Big Data L2 Slides — NoSQL Systems' },
]

export const TOPICS: RawTopic[] = [
  {
    id: 'databases',
    title: 'Databases',
    parentId: null,
    summary: 'Organized, persistent storage of data that many programs and people can read and change safely at once.',
    body: 'A database keeps data structured, queryable, and durable, so applications do not have to reinvent storage, search, or consistency themselves. This field covers how data is modelled, how it is queried, how concurrent changes stay safe, how it is stored and found quickly, and how it scales across machines.',
    lectureIds: ['db101-l1'],
    source: { id: 'src-l1-slides', fromPage: 1, toPage: 3 },
  },

  // --- Data Modelling ---------------------------------------------------
  {
    id: 'data-modelling',
    title: 'Data Modelling',
    parentId: 'databases',
    summary: 'Deciding what the data looks like before deciding how to store it.',
    body: 'Data modelling turns a real-world domain — knights, quests, potions — into a precise structure of entities, attributes, and relationships that a database can enforce. Get the model wrong and every later query, constraint, and index is built on sand.',
    lectureIds: ['db101-l1'],
    source: { id: 'src-l1-slides', fromPage: 4, toPage: 6 },
  },
  {
    id: 'er-model',
    title: 'Entity-Relationship Model',
    parentId: 'data-modelling',
    summary: 'Drawing entities as boxes and relationships as lines before writing any SQL.',
    body: 'The ER model describes a domain as entities (things with attributes, like Knight or Dragon) connected by relationships (like Slays), each with a cardinality — one-to-one, one-to-many, or many-to-many. It is a diagramming tool, not a database feature: every ER diagram is translated into tables before it runs.',
    lectureIds: ['db101-l1'],
    source: { id: 'src-l1-slides', fromPage: 7, toPage: 14 },
  },
  {
    id: 'relational-model',
    title: 'Relational Model',
    parentId: 'data-modelling',
    summary: 'Data as a set of tables, each table a set of rows with no implied order.',
    body: 'In the relational model every piece of data lives in a table (formally a relation): a fixed set of named, typed columns and an unordered set of rows. All structure comes from the tables and their keys — there are no pointers between rows, only matching column values.',
    lectureIds: ['db101-l1'],
    source: { id: 'src-l1-slides', fromPage: 15, toPage: 20 },
  },
  {
    id: 'keys',
    title: 'Keys',
    parentId: 'data-modelling',
    summary: 'The columns a database uses to tell rows apart and to link tables together.',
    body: 'A key is a column, or set of columns, that identifies a row or links it to a row in another table. Keys are what make the relational model’s "no pointers, just matching values" idea actually work.',
    lectureIds: ['db101-l1'],
    source: { id: 'src-l1-slides', fromPage: 21, toPage: 22 },
  },
  {
    id: 'primary-key',
    title: 'Primary Key',
    parentId: 'keys',
    summary: 'The column, or columns, that uniquely identify a row and never change.',
    body: 'A primary key must be unique for every row and should never change once set. Two dragons can share a name, a color, or a wingspan, so a table needs a dedicated id column — not a "natural" attribute — to tell them apart.',
    lectureIds: ['db101-l1', 'db101-l4'],
    source: { id: 'src-l1-slides', fromPage: 21, toPage: 21 },
  },
  {
    id: 'foreign-key',
    title: 'Foreign Key',
    parentId: 'keys',
    summary: 'A column in one table that must match a primary key in another.',
    body: 'A foreign key references the primary key of another table, and the database refuses rows that point at an id which does not exist. This constraint, called referential integrity, is what stops a Quest from ever pointing at a Knight who was never recorded.',
    lectureIds: ['db101-l1', 'db101-l4'],
    source: { id: 'src-l1-slides', fromPage: 22, toPage: 22 },
  },
  {
    id: 'candidate-key',
    title: 'Candidate Key',
    parentId: 'keys',
    summary: 'Any column set that could have been the primary key, but wasn’t picked.',
    body: 'A table can have several column sets that are each unique and minimal on their own — each is a candidate key. One is chosen as the primary key; the rest are usually still enforced as unique constraints.',
    lectureIds: ['db101-l1'],
    source: { id: 'src-l1-slides', fromPage: 23, toPage: 23 },
  },
  {
    id: 'normalization',
    title: 'Normalization',
    parentId: 'data-modelling',
    summary: 'Splitting tables up so that every fact is stored exactly once.',
    body: 'Normalization is a sequence of design rules that remove redundancy from a table by splitting it into smaller, related tables. The point is not purity for its own sake: a duplicated fact is a fact that can go out of sync with itself.',
    lectureIds: ['db101-l3'],
    source: { id: 'src-l3-slides', fromPage: 1, toPage: 5 },
  },
  {
    id: '1nf',
    title: 'First Normal Form',
    parentId: 'normalization',
    summary: 'Every column holds one indivisible value, no lists or repeating groups.',
    body: 'A table is in 1NF when every cell holds a single, atomic value — no comma-separated lists of phone numbers crammed into one column. Anything else has to be pulled out into its own row or table before further normalization makes sense.',
    lectureIds: ['db101-l3'],
    source: { id: 'src-l3-slides', fromPage: 6, toPage: 9 },
  },
  {
    id: '2nf',
    title: 'Second Normal Form',
    parentId: 'normalization',
    summary: 'No column depends on only part of a multi-column key.',
    body: '2NF builds on 1NF by requiring that every non-key column depend on the whole primary key, not just a piece of it. It only matters for tables with a composite key — a single-column key table that’s in 1NF is automatically in 2NF.',
    lectureIds: ['db101-l3'],
    source: { id: 'src-l3-slides', fromPage: 10, toPage: 14 },
  },
  {
    id: '3nf',
    title: 'Third Normal Form',
    parentId: 'normalization',
    summary: 'No column depends on another non-key column instead of the key.',
    body: '3NF removes transitive dependencies: a non-key column must depend on the key, the whole key, and nothing but the key. If a student’s department name is stored alongside a department id it derives from, that name belongs in its own table.',
    lectureIds: ['db101-l3'],
    source: { id: 'src-l3-slides', fromPage: 15, toPage: 19 },
  },
  {
    id: 'bcnf',
    title: 'Boyce-Codd Normal Form',
    parentId: 'normalization',
    summary: 'A stricter 3NF that closes a few edge cases 3NF misses.',
    body: 'BCNF requires that every determinant — every column set that other columns depend on — be a candidate key. A handful of tables pass 3NF but fail BCNF, usually ones with overlapping candidate keys, and splitting them further removes the last of the redundancy.',
    lectureIds: ['db101-l3'],
    source: { id: 'src-l3-slides', fromPage: 20, toPage: 24 },
  },

  // --- Relational Algebra & SQL ------------------------------------------
  {
    id: 'relational-algebra-sql',
    title: 'Relational Algebra & SQL',
    parentId: 'databases',
    summary: 'The formal operations on tables, and the language that expresses them.',
    body: 'Relational algebra defines the handful of operations — selecting rows, picking columns, joining tables — that any query is built from. SQL is the language that lets you write those operations down and have a database execute them.',
    lectureIds: ['db101-l2'],
    source: { id: 'src-l2-slides', fromPage: 1, toPage: 2 },
  },
  {
    id: 'relational-algebra',
    title: 'Relational Algebra',
    parentId: 'relational-algebra-sql',
    summary: 'A small, closed set of operations that every query can be built from.',
    body: 'Relational algebra gives a handful of operators — selection, projection, join, union, difference — that each take tables in and produce a table out. Any SQL query, however complex, is really a tree of these operators underneath.',
    lectureIds: ['db101-l2'],
    source: { id: 'src-l2-slides', fromPage: 3, toPage: 8 },
  },
  {
    id: 'selection-projection',
    title: 'Selection & Projection',
    parentId: 'relational-algebra',
    summary: 'Keeping some rows (selection) versus keeping some columns (projection).',
    body: 'Selection filters which rows survive, based on a condition (the innkeeper’s "price < 10"). Projection chooses which columns survive, discarding the rest. SQL spells these out as WHERE and the column list after SELECT.',
    lectureIds: ['db101-l2'],
    source: { id: 'src-l2-slides', fromPage: 9, toPage: 12 },
  },
  {
    id: 'join',
    title: 'Join',
    parentId: 'relational-algebra',
    summary: 'Combining rows from two tables that match on a key.',
    body: 'A join lines up rows from two tables wherever a foreign key matches a primary key, producing wider rows that carry both tables’ columns. Variants — inner, left, right, full — differ only in what happens to rows on one side that have no match.',
    lectureIds: ['db101-l2'],
    source: { id: 'src-l2-slides', fromPage: 13, toPage: 20 },
  },
  {
    id: 'set-operations',
    title: 'Set Operations',
    parentId: 'relational-algebra',
    summary: 'Union, intersection, and difference, applied to tables instead of sets.',
    body: 'Because a table is formally a set of rows, ordinary set operations apply: union combines two same-shaped tables and removes duplicates, intersection keeps only rows in both, difference keeps rows in one but not the other.',
    lectureIds: ['db101-l2'],
    source: { id: 'src-l2-slides', fromPage: 21, toPage: 24 },
  },
  {
    id: 'sql-basics',
    title: 'SQL Basics',
    parentId: 'relational-algebra-sql',
    summary: 'SELECT, FROM, WHERE — the shape every query shares.',
    body: 'A SQL query names the columns to return, the table (or tables) to read from, and a condition to filter by: `SELECT * FROM potions WHERE price < 10;`. Every more advanced feature — joins, grouping, subqueries — is layered on this same skeleton.',
    lectureIds: ['db101-l2'],
    source: { id: 'src-l2-slides', fromPage: 25, toPage: 30 },
  },
  {
    id: 'select-queries',
    title: 'SELECT Queries',
    parentId: 'sql-basics',
    summary: 'Reading data back out: which columns, from where, filtered how.',
    body: 'A SELECT statement is read in a different order than it’s written: the FROM and WHERE clauses run first to produce a working set of rows, and the SELECT list is applied last to pick which columns of that set are returned.',
    lectureIds: ['db101-l2'],
    source: { id: 'src-l2-slides', fromPage: 31, toPage: 34 },
  },
  {
    id: 'aggregation-group-by',
    title: 'Aggregation & GROUP BY',
    parentId: 'sql-basics',
    summary: 'Collapsing many rows into one summary value per group.',
    body: 'Aggregate functions like COUNT, SUM, and AVG collapse a set of rows into a single value. GROUP BY runs that collapse separately per distinct value of a column, so "total gold per guild" becomes one row per guild instead of one number overall.',
    lectureIds: ['db101-l2'],
    source: { id: 'src-l2-slides', fromPage: 35, toPage: 40 },
  },
  {
    id: 'subqueries',
    title: 'Subqueries',
    parentId: 'sql-basics',
    summary: 'A query nested inside another query, used as if it were a table or a value.',
    body: 'A subquery runs first and its result is fed into the outer query — as a filter list in WHERE, as a computed column, or as a table in FROM. They let a query ask "compared to what?" without a separate round trip to the database.',
    lectureIds: ['db101-l2'],
    source: { id: 'src-l2-slides', fromPage: 41, toPage: 45 },
  },
  {
    id: 'views',
    title: 'Views',
    parentId: 'relational-algebra-sql',
    summary: 'A saved query that behaves like a table whenever you read from it.',
    body: 'A view stores a SELECT statement under a name; querying the view re-runs that statement live. It’s a way to hide a complicated join behind a simple name, without duplicating the data itself.',
    lectureIds: ['db101-l2'],
    source: { id: 'src-l2-slides', fromPage: 46, toPage: 48 },
  },

  // --- Transactions -------------------------------------------------------
  {
    id: 'transactions',
    title: 'Transactions',
    parentId: 'databases',
    summary: 'A group of changes that must happen all together, or not at all.',
    body: 'A transaction bundles several reads and writes into one unit, so that a crash or a conflicting transaction can never leave the database in a half-finished state. Everything in this branch exists to make that guarantee hold even when many transactions run at once.',
    lectureIds: ['db101-l4'],
    source: { id: 'src-l4-script', fromPage: 1, toPage: 3 },
  },
  {
    id: 'acid',
    title: 'ACID',
    parentId: 'transactions',
    summary: 'The four guarantees a transaction makes: Atomicity, Consistency, Isolation, Durability.',
    body: 'ACID is a checklist for what "safe transaction" means. Atomicity: all or nothing. Consistency: every transaction leaves the data in a valid state. Isolation: concurrent transactions don’t see each other’s half-finished work. Durability: once committed, a crash can’t undo it.',
    lectureIds: ['db101-l4'],
    source: { id: 'src-l4-script', fromPage: 4, toPage: 6 },
  },
  {
    id: 'atomicity',
    title: 'Atomicity',
    parentId: 'acid',
    summary: 'A transaction happens completely, or it is rolled back as if it never started.',
    body: 'When wizard Ada moves 100 gold from the Treasury to the Guild and the server crashes halfway, atomicity is what guarantees the half-finished transfer is rolled back rather than left stuck: the Treasury keeps its gold, the Guild receives nothing, and no gold vanishes.',
    lectureIds: ['db101-l4'],
    source: { id: 'src-l4-script', fromPage: 7, toPage: 9 },
  },
  {
    id: 'consistency',
    title: 'Consistency',
    parentId: 'acid',
    summary: 'Every transaction moves the database from one valid state to another.',
    body: 'Consistency says a transaction can’t leave behind data that breaks the rules the schema promises — a foreign key pointing nowhere, a balance that went negative when it shouldn’t. It’s the one ACID letter enforced by the schema’s constraints, not by the transaction engine alone.',
    lectureIds: ['db101-l4'],
    source: { id: 'src-l4-script', fromPage: 10, toPage: 11 },
  },
  {
    id: 'isolation',
    title: 'Isolation',
    parentId: 'acid',
    summary: 'Concurrent transactions behave as if they ran one after another.',
    body: 'Isolation is the guarantee that two transactions running at the same time don’t see each other’s uncommitted changes. How strictly that’s enforced is tunable — see Isolation Levels — trading strictness for throughput.',
    lectureIds: ['db101-l4', 'db101-l5'],
    source: { id: 'src-l4-script', fromPage: 12, toPage: 14 },
  },
  {
    id: 'durability',
    title: 'Durability',
    parentId: 'acid',
    summary: 'Once a transaction commits, it survives even a crash right after.',
    body: 'Durability means a committed change is written somewhere that outlives a crash — typically a write-ahead log flushed to disk before the commit is acknowledged. The database can replay that log to recover exactly what was promised.',
    lectureIds: ['db101-l4'],
    source: { id: 'src-l4-script', fromPage: 15, toPage: 16 },
  },
  {
    id: 'concurrency-control',
    title: 'Concurrency Control',
    parentId: 'transactions',
    summary: 'The machinery that keeps simultaneous transactions from corrupting each other.',
    body: 'Concurrency control is how a database turns "isolation" from a promise into an implementation — by locking data, or by detecting conflicts after the fact. Both approaches trade correctness against how many transactions can run at once.',
    lectureIds: ['db101-l5'],
    source: { id: 'src-l5-slides', fromPage: 1, toPage: 3 },
  },
  {
    id: 'two-phase-locking',
    title: 'Two-Phase Locking',
    parentId: 'concurrency-control',
    summary: 'A transaction acquires all the locks it needs before releasing any.',
    body: 'Two-phase locking splits a transaction into a growing phase, where it only acquires locks, and a shrinking phase, where it only releases them, never both at once. This ordering is what guarantees the transaction schedule is serializable.',
    lectureIds: ['db101-l5'],
    source: { id: 'src-l5-slides', fromPage: 4, toPage: 9 },
  },
  {
    id: 'deadlocks',
    title: 'Deadlocks',
    parentId: 'concurrency-control',
    summary: 'Two transactions each wait on a lock the other one holds, forever.',
    body: 'A deadlock happens when transaction A holds a lock transaction B wants, and B holds a lock A wants — neither can proceed. Databases resolve this by detecting the cycle and aborting one transaction, rather than by trying to prevent it outright.',
    lectureIds: ['db101-l5'],
    source: { id: 'src-l5-slides', fromPage: 10, toPage: 13 },
  },
  {
    id: 'optimistic-concurrency-control',
    title: 'Optimistic Concurrency Control',
    parentId: 'concurrency-control',
    summary: 'Let transactions run freely, and check for conflicts only at commit time.',
    body: 'Instead of locking data up front, optimistic concurrency control lets every transaction read and compute freely, then checks at commit time whether anything it read was changed in the meantime. If so, it aborts and retries — a bet that conflicts are rare.',
    lectureIds: ['db101-l5'],
    source: { id: 'src-l5-slides', fromPage: 14, toPage: 18 },
  },
  {
    id: 'isolation-levels',
    title: 'Isolation Levels',
    parentId: 'transactions',
    summary: 'How much a transaction is allowed to see of other transactions’ unfinished work.',
    body: 'Isolation levels are a dial between correctness and speed: the stricter the level, the fewer anomalies are possible but the less concurrency the database allows. Most systems default to something weaker than full isolation because it’s faster and usually safe enough.',
    lectureIds: ['db101-l5'],
    source: { id: 'src-l5-slides', fromPage: 19, toPage: 20 },
  },
  {
    id: 'read-committed',
    title: 'Read Committed',
    parentId: 'isolation-levels',
    summary: 'A transaction only ever sees changes that have already been committed.',
    body: 'Read committed stops a transaction from reading another transaction’s uncommitted changes (a "dirty read"), but it can still see different results if it reads the same row twice and someone else committed a change in between.',
    lectureIds: ['db101-l5'],
    source: { id: 'src-l5-slides', fromPage: 21, toPage: 22 },
  },
  {
    id: 'repeatable-read',
    title: 'Repeatable Read',
    parentId: 'isolation-levels',
    summary: 'Reading the same row twice in one transaction always gives the same answer.',
    body: 'Repeatable read guarantees that once a transaction has read a row, that row won’t appear to change for the rest of the transaction. It still permits phantom reads: a query re-run can return new rows that didn’t exist the first time.',
    lectureIds: ['db101-l5'],
    source: { id: 'src-l5-slides', fromPage: 23, toPage: 24 },
  },
  {
    id: 'serializable',
    title: 'Serializable',
    parentId: 'isolation-levels',
    summary: 'The strictest level: transactions behave exactly as if run one at a time.',
    body: 'Serializable isolation guarantees the outcome of running transactions concurrently is identical to some one-at-a-time order of them. It rules out every anomaly, at the cost of the most blocking or the most aborted-and-retried transactions.',
    lectureIds: ['db101-l5'],
    source: { id: 'src-l5-slides', fromPage: 25, toPage: 26 },
  },

  // --- Indexing & Storage --------------------------------------------------
  {
    id: 'indexing-storage',
    title: 'Indexing & Storage',
    parentId: 'databases',
    summary: 'How a database finds a row quickly instead of scanning every row.',
    body: 'Without help, finding one row means reading the whole table. Indexes trade extra storage and slower writes for much faster reads; the query optimizer decides when that trade is worth it.',
    lectureIds: ['db101-l6'],
    source: { id: 'src-l6-slides', fromPage: 1, toPage: 2 },
  },
  {
    id: 'btree-index',
    title: 'B-Tree Index',
    parentId: 'indexing-storage',
    summary: 'A sorted, balanced tree that finds any row in a handful of steps.',
    body: 'A B-tree index keeps keys sorted across a balanced tree of nodes, so a lookup, a range scan, or an ordered read are all fast. It’s the default index type in almost every relational database, because it handles both equality and range queries well.',
    lectureIds: ['db101-l6'],
    source: { id: 'src-l6-slides', fromPage: 3, toPage: 9 },
  },
  {
    id: 'hash-index',
    title: 'Hash Index',
    parentId: 'indexing-storage',
    summary: 'Maps a key straight to its row with a hash function, no ordering.',
    body: 'A hash index is faster than a B-tree for a plain equality lookup, since it jumps straight to the right bucket, but it can’t answer a range query (“between 10 and 20”) at all, because hashing destroys order.',
    lectureIds: ['db101-l6'],
    source: { id: 'src-l6-slides', fromPage: 10, toPage: 13 },
  },
  {
    id: 'query-optimization',
    title: 'Query Optimization',
    parentId: 'indexing-storage',
    summary: 'Picking the fastest way to execute a query out of many equivalent ones.',
    body: 'The same SQL query can be executed many different ways — different join orders, different index choices — all producing the same result at very different speeds. Query optimization is the process of picking among them.',
    lectureIds: ['db101-l6'],
    source: { id: 'src-l6-slides', fromPage: 14, toPage: 16 },
  },
  {
    id: 'query-plans',
    title: 'Query Plans',
    parentId: 'query-optimization',
    summary: 'The concrete, step-by-step execution strategy the database picks for a query.',
    body: 'A query plan is a tree of physical operations — a table scan here, an index lookup there, a join algorithm at the top — that together compute the query’s result. "Explain" tools show this plan so a developer can see why a query is slow.',
    lectureIds: ['db101-l6'],
    source: { id: 'src-l6-slides', fromPage: 17, toPage: 20 },
  },
  {
    id: 'cost-based-optimization',
    title: 'Cost-Based Optimization',
    parentId: 'query-optimization',
    summary: 'Estimating how expensive each candidate plan would be, and picking the cheapest.',
    body: 'A cost-based optimizer uses statistics about the data — table sizes, value distributions — to estimate how many rows each step of a candidate plan would touch, then picks the plan with the lowest estimated cost.',
    lectureIds: ['db101-l6'],
    source: { id: 'src-l6-slides', fromPage: 21, toPage: 25 },
  },
  {
    id: 'buffer-management',
    title: 'Buffer Management',
    parentId: 'indexing-storage',
    summary: 'Keeping the most useful pages of data in memory instead of reading disk every time.',
    body: 'A buffer manager caches disk pages in memory and decides which ones to evict when space runs out, usually by some variant of least-recently-used. Almost all of a database’s performance tuning comes down to making this cache hit more often.',
    lectureIds: ['db101-l6'],
    source: { id: 'src-l6-slides', fromPage: 26, toPage: 28 },
  },

  // --- Distributed Databases -------------------------------------------------
  {
    id: 'distributed-databases',
    title: 'Distributed Databases',
    parentId: 'databases',
    summary: 'Spreading one database across several machines instead of one.',
    body: 'When data or traffic outgrows one machine, it’s split across several — which immediately raises new problems single-machine databases never had: what happens when machines disagree, or one of them is unreachable.',
    lectureIds: ['bigdata-l1'],
    source: { id: 'src-bd-l1-slides', fromPage: 1, toPage: 3 },
  },
  {
    id: 'replication',
    title: 'Replication',
    parentId: 'distributed-databases',
    summary: 'Keeping copies of the same data on several machines.',
    body: 'Replication stores the same data on multiple machines, so a copy survives if one fails and reads can be spread across them. The catch is keeping the copies in sync, and deciding how stale a copy is allowed to be before a read uses it.',
    lectureIds: ['bigdata-l1'],
    source: { id: 'src-bd-l1-slides', fromPage: 4, toPage: 10 },
  },
  {
    id: 'sharding',
    title: 'Sharding',
    parentId: 'distributed-databases',
    summary: 'Splitting one big table across machines by key, so each holds only a slice.',
    body: 'Sharding partitions a table by some key (say, user id) so each machine only stores and serves a slice of the rows. It scales storage and write throughput, at the cost of making any query that spans shards much more expensive.',
    lectureIds: ['bigdata-l1'],
    source: { id: 'src-bd-l1-slides', fromPage: 11, toPage: 16 },
  },
  {
    id: 'cap-theorem',
    title: 'CAP Theorem',
    parentId: 'distributed-databases',
    summary: 'A distributed system can’t have consistency, availability, and partition tolerance all at once.',
    body: 'CAP says that when the network splits (a partition), a distributed database must choose: answer every request and risk returning stale or conflicting data (availability), or refuse some requests to guarantee every answer is correct (consistency). Partition tolerance isn’t optional in a real network, so this is really a C-vs-A trade-off.',
    lectureIds: ['bigdata-l1'],
    source: { id: 'src-bd-l1-slides', fromPage: 17, toPage: 22 },
  },
  {
    id: 'consensus',
    title: 'Consensus',
    parentId: 'distributed-databases',
    summary: 'Getting several machines to agree on one value, even if some fail or messages are lost.',
    body: 'Consensus algorithms let a set of machines agree on a single value — who the leader is, what the next log entry is — despite failures and unreliable networks. They’re the building block underneath replication that stays correct, and underneath distributed transactions.',
    lectureIds: ['bigdata-l1'],
    source: { id: 'src-bd-l1-slides', fromPage: 23, toPage: 25 },
  },
  {
    id: 'paxos',
    title: 'Paxos',
    parentId: 'consensus',
    summary: 'The original consensus algorithm — correct, but notoriously hard to understand.',
    body: 'Paxos was the first widely used consensus algorithm proven correct under failures, built around proposers and acceptors negotiating in rounds. It’s famous for being right but hard to explain, which is part of why Raft exists.',
    lectureIds: ['bigdata-l1'],
    source: { id: 'src-bd-l1-slides', fromPage: 26, toPage: 29 },
  },
  {
    id: 'raft',
    title: 'Raft',
    parentId: 'consensus',
    summary: 'A consensus algorithm designed to be as easy to understand as Paxos is hard.',
    body: 'Raft reaches the same guarantees as Paxos but splits the problem into separate, easier pieces — leader election, log replication, safety — explicitly designed for understandability. It’s what most modern distributed databases actually implement.',
    lectureIds: ['bigdata-l1'],
    source: { id: 'src-bd-l1-slides', fromPage: 30, toPage: 34 },
  },

  // --- NoSQL ---------------------------------------------------------------
  {
    id: 'nosql',
    title: 'NoSQL',
    parentId: 'databases',
    summary: 'Databases that trade the relational model’s guarantees for scale or flexibility.',
    body: 'NoSQL is an umbrella for databases that drop some piece of the relational model — fixed schemas, joins, or full ACID transactions — in exchange for easier horizontal scaling or a data shape that fits one access pattern better.',
    lectureIds: ['bigdata-l2'],
    source: { id: 'src-bd-l2-slides', fromPage: 1, toPage: 2 },
  },
  {
    id: 'document-stores',
    title: 'Document Stores',
    parentId: 'nosql',
    summary: 'Each record is a self-contained document (usually JSON), not a row in a fixed table.',
    body: 'A document store keeps each record as a nested document with no fixed schema across records, so related data that would need a join in a relational table can be embedded in one document instead.',
    lectureIds: ['bigdata-l2'],
    source: { id: 'src-bd-l2-slides', fromPage: 3, toPage: 7 },
  },
  {
    id: 'key-value-stores',
    title: 'Key-Value Stores',
    parentId: 'nosql',
    summary: 'The simplest model: look up an opaque value by its key, nothing else.',
    body: 'A key-value store offers just get and put by key, with no structure imposed on the value at all. That simplicity is what makes it easy to shard and scale to huge sizes, usually as a cache or a building block under something richer.',
    lectureIds: ['bigdata-l2'],
    source: { id: 'src-bd-l2-slides', fromPage: 8, toPage: 11 },
  },
  {
    id: 'column-stores',
    title: 'Column Stores',
    parentId: 'nosql',
    summary: 'Data laid out column-by-column on disk instead of row-by-row.',
    body: 'A column store groups each column’s values together on disk, so a query that only touches a few columns of a wide table reads far less data. This favors analytical queries over many rows at once over looking up single records.',
    lectureIds: ['bigdata-l2'],
    source: { id: 'src-bd-l2-slides', fromPage: 12, toPage: 15 },
  },
  {
    id: 'graph-databases',
    title: 'Graph Databases',
    parentId: 'nosql',
    summary: 'Nodes and edges are first-class, so following a connection is a single step, not a join.',
    body: 'A graph database stores entities as nodes and relationships as edges directly, so traversing a connection — "who does this knight quest with?" — is a direct pointer-style step instead of a join that gets slower the deeper it goes.',
    lectureIds: ['bigdata-l2'],
    source: { id: 'src-bd-l2-slides', fromPage: 16, toPage: 20 },
  },
]

export const RELATIONS: RawRelation[] = [
  { from: 'two-phase-locking', to: 'deadlocks', strength: 'strong' },
  { from: 'serializable', to: 'two-phase-locking', strength: 'weak' },
  { from: 'transactions', to: 'distributed-databases', strength: 'weak' },
  { from: 'acid', to: 'isolation-levels', strength: 'strong' },
  { from: 'isolation', to: 'concurrency-control', strength: 'strong' },
  { from: 'primary-key', to: 'foreign-key', strength: 'strong' },
  { from: 'candidate-key', to: 'primary-key', strength: 'strong' },
  { from: 'normalization', to: 'keys', strength: 'strong' },
  { from: 'btree-index', to: 'query-optimization', strength: 'weak' },
  { from: 'cap-theorem', to: 'consensus', strength: 'strong' },
  { from: 'replication', to: 'consensus', strength: 'weak' },
  { from: 'graph-databases', to: 'relational-model', strength: 'weak' },
  { from: 'views', to: 'sql-basics', strength: 'weak' },
  { from: 'er-model', to: 'relational-model', strength: 'strong' },
  { from: 'optimistic-concurrency-control', to: 'two-phase-locking', strength: 'weak' },
  { from: 'sharding', to: 'hash-index', strength: 'weak' },
]
