// Appearance preferences: kept per device in localStorage, applied as data-theme / data-font on <html>.

export const PREFS_KEY = 'raazdaan:prefs';

// parchment = Paper's layout and colours with the book drawn as a torn, burnt parchment sheet.
export const THEMES = ['ink', 'paper', 'parchment'] as const;
export type Theme = (typeof THEMES)[number];

// kind 'app' fonts set the whole UI; 'hand' (handwriting) fonts only set the writing, for legibility.
export const FONTS = [
  { id: 'geist', label: 'Geist', kind: 'app' },
  { id: 'newsreader', label: 'Newsreader', kind: 'app' },
  { id: 'literata', label: 'Literata', kind: 'app' },
  { id: 'jetbrains', label: 'JetBrains Mono', kind: 'app' },
  { id: 'patrick', label: 'Patrick Hand', kind: 'hand' },
  { id: 'kalam', label: 'Kalam', kind: 'hand' },
  { id: 'caveat', label: 'Caveat', kind: 'hand' },
] as const;
export type FontId = (typeof FONTS)[number]['id'];

export type Prefs = { theme?: Theme; font?: FontId };

/** Reads stored prefs, keeping only known values (localStorage is user-editable). */
export function parsePrefs(raw: string | null): Prefs {
  let data: unknown;
  try {
    data = JSON.parse(raw ?? '{}');
  } catch {
    return {};
  }
  if (!data || typeof data !== 'object') return {};
  const { theme, font } = data as Record<string, unknown>;
  const prefs: Prefs = {};
  if (THEMES.includes(theme as Theme)) prefs.theme = theme as Theme;
  if (FONTS.some((f) => f.id === font)) prefs.font = font as FontId;
  return prefs;
}

/** Inline <head> script: applies saved prefs before first paint (no theme flash). Mirrors parsePrefs. */
export const applyPrefsScript = `(function(){var p={};try{p=JSON.parse(localStorage.getItem(${JSON.stringify(PREFS_KEY)})||'{}')||{}}catch(e){}
var T=${JSON.stringify(THEMES)},F=${JSON.stringify(FONTS.map((f) => f.id))},d=document.documentElement;
d.dataset.theme=T.indexOf(p.theme)>=0?p.theme:(window.matchMedia&&matchMedia('(prefers-color-scheme: light)').matches?'paper':'ink');
if(F.indexOf(p.font)>=0)d.dataset.font=p.font;})();`;

/** Applies and stores a change (client only). */
export function savePrefs(prefs: Prefs) {
  const d = document.documentElement;
  if (prefs.theme) d.dataset.theme = prefs.theme;
  if (prefs.font) d.dataset.font = prefs.font;
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify({ theme: d.dataset.theme, font: d.dataset.font }));
  } catch {
    // storage blocked (private mode): the choice still applies for this visit
  }
}
