# ML Architecture Map

Interactive map of machine learning models and concepts: a lineage **Map**, a
**Concepts** matrix (which model uses which concept) and a **Lectures** view
that follows four TUM courses lecture by lecture, with their exercises and old
exam questions.

## Run it

```sh
npm install
npm run dev
```

## Content

`public/data/map-data.json` and `public/data/questions.json` are **generated** —
do not hand-edit them. They are the committed output of `ML-resources`'
content pipeline, converted to JSON:

```sh
mkdir -p public/data
node -e "globalThis.window={};eval(require('fs').readFileSync('../ML-resources/js/content.js','utf8'));require('fs').writeFileSync('public/data/map-data.json',JSON.stringify(window.MAP_DATA))"
node -e "globalThis.window={};eval(require('fs').readFileSync('../ML-resources/js/questions.js','utf8'));require('fs').writeFileSync('public/data/questions.json',JSON.stringify(window.QUESTIONS))"
```

`public/img/` is copied from `../ML-resources/img/` the same way.

`questions.json` is 1.3 MB of real old-exam text, so it is fetched only when the
first question is opened — never on first paint.

The course PDFs themselves are not in either repo. Set a data folder under ⚙ to
point the 📑 📄 📝 links at a local copy; with none set they render as plain text.

## Layout

- `src/mlmap/` — the feature: data model, store, the imperative map (`map.ts`),
  Markdown/KaTeX, glossary, and the components. Its own stylesheet is
  `src/mlmap/style.css`; its custom properties are prefixed `--mm-*` so they do
  not collide with the shadcn tokens in `src/index.css`.
- `src/api/` — the one data seam: the generated JSON's types and the fetch.
- `src/components/ui/` — shadcn primitives, kept for the branches that merge next.
- `src/App.tsx` — the shell. The feature owns `location.hash`, so the shell
  stays on `BrowserRouter`.
