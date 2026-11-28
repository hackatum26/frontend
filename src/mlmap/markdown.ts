// Markdown for box texts and questions: marked + KaTeX.
import katex from "katex";
import { marked } from "marked";
import { byId } from "./data";
import { settings } from "./settings";
import { esc } from "./util";

// ───────── links into the data folder / Obsidian ─────────
/** Link into the data folder, or null when no data folder is set (⚙ settings): then the label stays plain text. */
export function fileHref(path: string, page?: number | null): string | null {
  if (!settings.root) return null;
  return settings.root + path.split("/").map(encodeURIComponent).join("/") + (page ? `#page=${page}` : "");
}
/** "path#page=3" → href */
function fileHrefRaw(target: string): string | null {
  const [path = "", frag] = target.split("#");
  const href = fileHref(path);
  return href === null ? null : href + (frag ? `#${frag}` : "");
}
const obsidianHref = (file: string): string =>
  `obsidian://open?vault=${encodeURIComponent(settings.vault)}&file=${encodeURIComponent(file)}`;

export function tex(src: string, display: boolean): string {
  try { return katex.renderToString(src, { displayMode: display, throwOnError: false }); } catch { return esc(src); }
}

/**
 * Inline Markdown: **bold**, *italic*, `code`, $math$, [label](<path>) / [label](url), ![alt](img/x.svg),
 * [[id]] / [[id|label]] (box), [[Note#heading|label]] (Obsidian).
 */
export function inline(s: string): string {
  const slots: string[] = [];
  const hold = (html: string): string => `\u0000${slots.push(html) - 1}\u0000`;
  const restore = (html: string): string => html.replace(/\u0000(\d+)\u0000/g, (_m, i: string) => slots[+i] ?? "");
  let out = s;
  out = out.replace(/`([^`]+)`/g, (_m, c: string) => hold(`<code>${esc(c)}</code>`));
  out = out.replace(/\$([^$\n]+?)\$/g, (_m, m: string) => hold(tex(m, false)));
  // images ship with the app (img/…), so their paths are relative to the page, not to the data folder
  out = out.replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, (_m, alt: string, src: string) =>
    hold(`<img class="fig" src="${esc(src)}" alt="${esc(alt)}" loading="lazy">`));
  out = out.replace(/\[\[([^\]|#]+)(?:#([^\]|]+))?(?:\|([^\]]+))?\]\]/g, (_m, target: string, heading?: string, label?: string) => {
    const n = byId.get(target);
    if (n && !heading) return hold(`<a class="xref" href="#${n.id}" data-goto="${n.id}">${esc(label || n.label)}</a>`);
    return hold(`<a href="${esc(obsidianHref(target))}" title="Open in Obsidian">${esc(label || heading || target)}</a>`);
  });
  out = out.replace(/\[([^\]]+)\]\((?:<([^>]+)>|([^)\s]+))\)/g, (_m, label: string, a?: string, b?: string) => {
    const target = a || b || "";
    const href = /^[a-z]+:/i.test(target) ? target : fileHrefRaw(target);
    if (href === null) return hold(`<span class="nolink">${restore(esc(label))}</span>`);
    return hold(`<a href="${esc(href)}" target="_blank" rel="noopener">${restore(esc(label))}</a>`);
  });
  out = esc(out)
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/(^|[^*\w])\*([^*\s][^*]*)\*/g, "$1<em>$2</em>");
  return restore(out);
}

/** Full Markdown with math. `links`: also render box/file links and images the way inline() does. */
export function renderRich(src: string | undefined, { links = false } = {}): string {
  const math: [string, boolean][] = [];
  const held: string[] = [];
  const holdHtml = (html: string): string => `@@L${held.push(html) - 1}@@`;
  let s = src || "";
  // code spans first: a `$` or `[` inside them is literal, not math and not a link
  s = s.replace(/(`+)([^\n]+?)\1/g, (_m, _ticks: string, code: string) => holdHtml(`<code>${esc(code)}</code>`));
  // box links and file links → placeholders rendered by inline(), so marked leaves them alone
  if (links) s = s.replace(/\[\[[^\]]+\]\]|!?\[[^\]\n]*\]\((?:<[^>]+>|[^)\s]+)\)/g, (m) => holdHtml(inline(m)));
  s = s.replace(/\$\$([\s\S]+?)\$\$/g, (_m, m: string) => `@@M${math.push([m.replace(/\n>\s?/g, "\n"), true]) - 1}@@`);
  s = s.replace(/(^|[^\\$])\$([^\n$]+?)\$/g, (_m, pre: string, m: string) => `${pre}@@M${math.push([m, false]) - 1}@@`);
  const html = marked.parse(s, { gfm: true, async: false });
  return html
    .replace(/@@M(\d+)@@/g, (_m, i: string) => { const [m = "", display = false] = math[+i] ?? []; return tex(m, display); })
    .replace(/@@L(\d+)@@/g, (_m, i: string) => held[+i] ?? "");
}

/** Prose of a box: full Markdown with math, box links, file links and images. */
export const prose = (src: string): string => renderRich(src, { links: true });
