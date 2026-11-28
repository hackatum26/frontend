import { Route, Routes } from 'react-router'
import { MlMap } from '@/mlmap/components/MlMap'

// Merge note: this route tree will fold into the Kahoot branch's `TABS` array in
// App.tsx (general-ui merges first) — one entry per feature, shared tokens in
// index.css, each feature keeps its own route tree and its own subtree of DOM.
// The map feature owns `location.hash` (src/mlmap/store.ts), so the shell must
// stay on BrowserRouter, never HashRouter.
function App() {
  return (
    <Routes>
      <Route path="/*" element={<MlMap />} />
    </Routes>
  )
}

export default App
