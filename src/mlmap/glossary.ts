// Glossary terms: underlined wherever they occur in rendered text; hover shows the definition, click opens the glossary box.
import { byId } from "./data";
import { renderRich } from "./markdown";
import { select } from "./store";
import type { GlossaryEntry } from "@/api/types";
import { esc } from "./util";

export const GLOSSARY_ID = "glossary";
const ENTRIES: GlossaryEntry[] = window.MAP_DATA.glossary ?? [];

/** linked name (lower case) → entry; acronyms (all caps) only match in that exact spelling.
 *  Names written as $…$ (e.g. $\theta$) match a formula that is exactly that symbol. */
const byName = new Map<string, GlossaryEntry>();
for (const e of ENTRIES) for (const n of e.link) byName.set(n.toLowerCase(), e);
const isAcronym = (n: string): boolean => /^[A-Z0-9-]+$/.test(n);
const acronyms = new Set(ENTRIES.flatMap((e) => e.link.filter(isAcronym)));
const isMath = (n: string): boolean => n.startsWith("$");
const mathNames = new Map(ENTRIES.flatMap((e) => e.link.filter(isMath).map((n) => [n.slice(1, -1).replace(/\s+/g, ""), e] as const)));

const names = [...byName.keys()].filter((n) => !isMath(n)).sort((a, b) => b.length - a.length);
const escRe = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const TERM_RE = names.length
  ? new RegExp(`(?<![\\p{L}\\p{N}-])(?:${names.map(escRe).join("|")})(?![\\p{L}\\p{N}])`, "giu")
  : null;

/** Elements whose text is never underlined: code, maths, links, headings, controls, and the bold head of a
 *  list item ("- **Entropy:** …"), which defines the term where it stands. Other bold words are underlined. */
const SKIP_BASE = "code, pre, a, li > strong:first-child, li > b:first-child, h1, h2, h3, h4, summary, button, dfn, .crumbs, .tags, .q-nav, .no-gl";
const SKIP = `${SKIP_BASE}, .katex`;

/** Underline the first occurrence of each glossary term in every `.rich` block under `root`. */
export function glossify(root: HTMLElement): void {
  if (!TERM_RE) return;
  const blocks = root.matches(".rich") ? [root] : [...root.querySelectorAll<HTMLElement>(".rich")];
  for (const block of blocks) {
    if (block.parentElement?.closest(".rich")) continue; // nested: handled with its outer block
    const seen = new Set<GlossaryEntry>();
    const walker = document.createTreeWalker(block, NodeFilter.SHOW_TEXT, {
      acceptNode: (n) => (n.parentElement?.closest(SKIP) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
    });
    const texts: Text[] = [];
    for (let n = walker.nextNode(); n; n = walker.nextNode()) texts.push(n as Text);
    for (const t of texts) wrapTerms(t, seen);
    if (mathNames.size) wrapMath(block, seen);
  }
}

/** Inline formulas that are exactly a glossary symbol ($\theta$) get the hover too. */
function wrapMath(block: HTMLElement, seen: Set<GlossaryEntry>): void {
  for (const k of block.querySelectorAll<HTMLElement>(".katex")) {
    if (k.closest(".katex-display") || k.parentElement?.closest(SKIP_BASE)) continue;
    const tex = k.querySelector('annotation[encoding="application/x-tex"]')?.textContent?.replace(/\s+/g, "") ?? "";
    const e = mathNames.get(tex);
    if (!e || seen.has(e)) continue;
    seen.add(e);
    const dfn = document.createElement("dfn");
    dfn.className = "gl gl-math";
    dfn.tabIndex = 0;
    dfn.dataset.gl = e.term;
    k.replaceWith(dfn);
    dfn.append(k);
  }
}

function wrapTerms(node: Text, seen: Set<GlossaryEntry>): void {
  const s = node.data;
  TERM_RE!.lastIndex = 0;
  for (let m = TERM_RE!.exec(s); m; m = TERM_RE!.exec(s)) {
    const word = m[0];
    const e = byName.get(word.toLowerCase());
    if (!e || seen.has(e)) continue;
    if (acronyms.has(word.toUpperCase()) && word !== word.toUpperCase()) continue;
    seen.add(e);
    const rest = node.splitText(m.index);
    const after = rest.splitText(word.length);
    const dfn = document.createElement("dfn");
    dfn.className = "gl";
    dfn.tabIndex = 0;
    dfn.dataset.gl = e.term;
    dfn.textContent = word;
    rest.replaceWith(dfn);
    wrapTerms(after, seen); // continue in the remaining text
    return;
  }
}

// ───────── hover card ─────────
const pop = document.createElement("div");
pop.className = "gl-pop rich";
pop.hidden = true;
pop.setAttribute("role", "tooltip");
const entryOf = (term: string | undefined): GlossaryEntry | undefined => ENTRIES.find((e) => e.term === term);

function show(target: HTMLElement): void {
  const e = entryOf(target.dataset.gl);
  if (!e) return;
  pop.innerHTML = `<b>${esc(e.term)}</b> — ${renderRich(e.def, { links: true }).replace(/^<p>|<\/p>\s*$/g, "")}<span class="gl-more">click for the glossary</span>`;
  pop.hidden = false;
  const r = target.getBoundingClientRect();
  const w = Math.min(380, window.innerWidth - 24);
  pop.style.width = `${w}px`;
  pop.style.left = `${Math.max(12, Math.min(r.left, window.innerWidth - w - 12))}px`;
  const below = r.bottom + 8;
  pop.style.top = `${below}px`;
  if (below + pop.offsetHeight > window.innerHeight - 8) pop.style.top = `${Math.max(8, r.top - pop.offsetHeight - 8)}px`;
}
const hide = (): void => { pop.hidden = true; };

/** Open the glossary box; the panel scrolls to the entry once it has rendered (see focusGlossaryEntry). */
export function openGlossary(term: string): void {
  if (byId.has(GLOSSARY_ID)) select(GLOSSARY_ID, { center: false, term });
}

/** Open every section of the rendered glossary box in `panel` and flash the entry for `term`. */
export function focusGlossaryEntry(panel: HTMLElement, term: string): void {
  panel.querySelectorAll("details").forEach((d) => { d.open = true; });
  const hit = [...panel.querySelectorAll<HTMLElement>("li > strong:first-child")].find((s) => s.textContent === term);
  if (hit) {
    hit.scrollIntoView({ block: "center" });
    const li = hit.closest("li");
    li?.classList.add("gl-flash");
    setTimeout(() => li?.classList.remove("gl-flash"), 1600);
  }
}

export function initGlossary(): void {
  document.body.append(pop);
  const term = (e: Event): HTMLElement | null => (e.target instanceof Element ? e.target.closest<HTMLElement>("dfn.gl") : null);
  document.addEventListener("mouseover", (e) => { const t = term(e); if (t) show(t); });
  document.addEventListener("mouseout", (e) => { if (term(e)) hide(); });
  document.addEventListener("focusin", (e) => { const t = term(e); if (t) show(t); else hide(); });
  document.addEventListener("scroll", hide, true);
  document.addEventListener("click", (e) => {
    const t = term(e);
    if (!t?.dataset.gl) return;
    e.preventDefault();
    e.stopPropagation();
    hide();
    openGlossary(t.dataset.gl);
  }, true);
  document.addEventListener("keydown", (e) => {
    const t = term(e);
    if (t?.dataset.gl && e.key === "Enter") { hide(); openGlossary(t.dataset.gl); }
  });
}
