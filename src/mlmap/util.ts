// Small DOM and collection helpers.

export const SVG_NS = "http://www.w3.org/2000/svg";

/** Element by id; throws if index.html lacks it, so a typo fails loudly at startup. */
export function $<T extends Element = HTMLElement>(id: string): T {
  const e = document.getElementById(id);
  if (!e) throw new Error(`#${id} is missing in index.html`);
  return e as unknown as T;
}

export function svgEl<K extends keyof SVGElementTagNameMap>(
  tag: K, attrs: Record<string, string | number> = {}, parent?: Element,
): SVGElementTagNameMap[K] {
  const e = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v));
  parent?.appendChild(e);
  return e;
}

/** The nearest ancestor of the event target that matches `sel`. */
export function closest<T extends Element = HTMLElement>(e: Event, sel: string): T | null {
  return e.target instanceof Element ? (e.target.closest(sel) as T | null) : null;
}

const ESC: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
export const esc = (s: unknown): string => String(s).replace(/[&<>"']/g, (c) => ESC[c] ?? c);

/** Lower-case, accents stripped: the form both search text and query are compared in. */
export const norm = (s: string): string => s.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "");

export function pushTo<K, V>(m: Map<K, V[]>, k: K, v: V): void {
  const a = m.get(k);
  if (a) a.push(v); else m.set(k, [v]);
}

export const uniq = <T>(xs: Iterable<T>): T[] => [...new Set(xs)];
export const isDefined = <T>(x: T | undefined | null): x is T => x != null;

/** "task:image" → ["task", "image"] */
export function parseFilter(s: string | undefined): [string, string] {
  const [k = "", v = ""] = (s ?? "").split(":");
  return [k, v];
}
