import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import { getMapData, getTags } from '@/api/client'
import 'katex/dist/katex.min.css'
import './index.css'
import './mlmap/style.css'

const el = document.getElementById('root')!

// /pitch is the pitch deck. It loads none of the map data itself: its live slides show the app
// in frames (/?view=…, /quiz), each one a full copy of the app.
if (location.pathname === '/pitch' || location.pathname.startsWith('/pitch/')) {
  void import('./pitch/Pitch').then(({ default: Pitch }) => createRoot(el).render(<Pitch />))
} else {
  startApp()
}

function startApp() {
  // src/mlmap/data.ts derives the whole model from window.MAP_DATA at module scope,
  // so the feature is imported only once the data is there.
  // No StrictMode: map.ts builds the SVG imperatively and must not mount twice.
  Promise.all([getMapData(), getTags()])
    .then(async ([data, tags]) => {
      window.MAP_DATA = data
      window.TAGS = tags
      const [{ default: App }, { initGlossary }, { route }] = await Promise.all([
        import('./App'),
        import('./mlmap/glossary'),
        import('./mlmap/store'),
      ])
      initGlossary()
      const root = createRoot(el)
      flushSync(() => root.render(<BrowserRouter><App /></BrowserRouter>)) // sync, so route() below can scroll and reveal
      route()
      window.addEventListener('hashchange', () => { route() })
    })
    .catch((err: unknown) => {
      el.textContent = `Could not load public/data/map-data.json or tags.json: ${String(err)}`
    })
}
