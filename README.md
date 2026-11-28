# Lecture Graph

Interactive map of a field's topics and concepts: a lineage **Map** and a
**Lectures** view that follows its courses lecture by lecture, with their
exercises and old exam questions. The reference field is Machine Learning
(four TUM courses), but nothing in the code is specific to it — see
`GLOSSARY.md` for the field/topic/course model.

## Run it

```sh
npm install
npm run dev
```

## Content

`public/data/map-data.json`, `public/data/questions.json` and
`public/data/tags.json` are **generated** — do not hand-edit them. The first
two are the committed output of `ML-resources`' content pipeline, converted to
JSON:

```sh
mkdir -p public/data
node -e "globalThis.window={};eval(require('fs').readFileSync('../ML-resources/js/content.js','utf8'));require('fs').writeFileSync('public/data/map-data.json',JSON.stringify(window.MAP_DATA))"
node -e "globalThis.window={};eval(require('fs').readFileSync('../ML-resources/js/questions.js','utf8'));require('fs').writeFileSync('public/data/questions.json',JSON.stringify(window.QUESTIONS))"
```

`tags.json` holds the facet/value vocabulary shared by every field (so a tag
means the same thing — and keeps the same colour — everywhere it's used). It
is split out of `map-data.json`'s `facets` once per field added:

```sh
node -e "const d=require('./public/data/map-data.json');require('fs').writeFileSync('public/data/tags.json',JSON.stringify({facets:d.facets}));delete d.facets;require('fs').writeFileSync('public/data/map-data.json',JSON.stringify(d))"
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
