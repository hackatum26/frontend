// Per-viewer settings, kept in browser storage (optional: the app works without it).

export const VIEWS = ["map", "lectures", "upload"] as const;
export type View = (typeof VIEWS)[number];

export interface Settings {
  root: string;     // data folder the file links point into ("" = none: file links render as plain text)
  vault: string;    // Obsidian vault for [[Note#heading]] links
  view: View;
  filtersOpen: boolean;
  lecTab: string;   // lectures view: "all" or a course id
}

export const DEFAULTS: Settings = { root: "", vault: "WS26:27", view: "map", filtersOpen: false, lecTab: "all" };
const KEY = "mlmap.settings";

function load(): Settings {
  try {
    const s = { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) || "{}") } as Settings;
    if (!VIEWS.includes(s.view)) s.view = DEFAULTS.view;
    // ?view=map|lectures|upload opens that view (used by the live app frames in /pitch).
    const asked = new URLSearchParams(location.search).get("view") as View | null;
    if (asked && VIEWS.includes(asked)) s.view = asked;
    return s;
  } catch {
    return { ...DEFAULTS };
  }
}

export const settings: Settings = load();

export function saveSettings(patch: Partial<Settings> = {}): void {
  Object.assign(settings, patch);
  try { localStorage.setItem(KEY, JSON.stringify(settings)); } catch { /* storage blocked: keep in memory */ }
}
