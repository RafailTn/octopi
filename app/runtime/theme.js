// Applies the Omarchy palette as CSS variables and follows theme changes live.

const HEX = /^#[0-9a-fA-F]{6}$/;
const listeners = new Set();
let current = null;

const rgb = hex => { const n = parseInt(hex.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const toHex = c => `#${c.map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('')}`;
const mix = (a, b, t) => { const A = rgb(a), B = rgb(b); return toHex(A.map((v, i) => v + (B[i] - v) * t)); };
// WCAG relative luminance and contrast ratio.
function luminance(hex) {
  const [r, g, b] = rgb(hex).map(v => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
export function contrast(a, b) {
  const la = luminance(a), lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}
// Move `color` towards `toward` until it reaches `ratio` against every background given.
export function ensure(color, against, ratio, toward) {
  let c = color;
  for (let i = 0; i < 20 && against.some(bg => contrast(c, bg) < ratio); i++) c = mix(color, toward, (i + 1) / 20);
  return c;
}

// Desktop themes are free to be muted or low in contrast. The app keeps their
// hues but derives the tokens it draws with, so body text reaches 4.5:1,
// and marks, borders of controls and state colours reach 3:1, on any theme.
export function tokens(p) {
  const bg = p.background, fg = p.foreground;
  const dark = luminance(bg) < 0.4;
  const far = dark ? '#ffffff' : '#000000';
  const strong = ensure(p.bright_foreground || fg, [bg], 7, far);
  const text = ensure(fg, [bg], 7, far);
  const surface = mix(bg, fg, dark ? 0.07 : 0.05);
  const raised = mix(bg, fg, dark ? 0.12 : 0.09);
  const well = dark ? mix(bg, '#000000', 0.22) : mix(bg, '#ffffff', 0.55);
  const all = [bg, surface, well];
  const t = { text, 'text-strong': strong, surface, raised, well };
  t['text-soft'] = ensure(mix(fg, bg, 0.3), all, 4.5, far);
  t.line = mix(bg, fg, 0.18);
  t['line-strong'] = ensure(mix(bg, fg, 0.4), [bg, surface], 3, far);
  t['accent-mark'] = ensure(p.accent, all, 3, far);
  t['accent-text'] = ensure(p.accent, all, 4.5, far);
  // Label on a filled accent button: whichever end of the theme reads best.
  const on = [p.darker_background || bg, bg, strong, '#ffffff', '#000000'].sort((a, b) => contrast(b, p.accent) - contrast(a, p.accent))[0];
  t['on-accent'] = on;
  t.ok = ensure(p.green || '#5a9a4a', all, 4.5, far);
  t.bad = ensure(p.red || '#c0503c', all, 4.5, far);
  t.note = ensure(p.yellow || '#c9a03c', all, 3, far);
  // The mascot is the one fixed colour in the app: the same blue on every theme, lifted only as far as it needs to stand off the page.
  t.mascot = ensure('#1e66f5', all, 3, far);
  // Series hues in a fixed order. A theme whose accent is its blue (or its red) would give two identical series, so the twin is swapped out.
  const near = (a, b) => { const A = rgb(a), B = rgb(b); return Math.hypot(A[0] - B[0], A[1] - B[1], A[2] - B[2]) < 48; };
  const hues = ['blue', 'yellow', 'magenta', 'green', 'cyan', 'orange', 'red'].map(k => p[k]).filter(c => c && HEX.test(c) && !near(c, p.accent));
  [p.accent, ...hues].slice(0, 6).forEach((c, i) => { t[`s${i + 1}`] = ensure(c, all, 3, far); });
  for (let i = 1; i <= 6; i++) t[`s${i}`] ||= t[`s${((i - 1) % 3) + 1}`];
  // The same series colours when they are used for words rather than marks.
  for (let i = 1; i <= 6; i++) t[`s${i}-text`] = ensure(t[`s${i}`], all, 4.5, far);
  return t;
}

export function applyPalette(p) {
  current = p;
  const root = document.documentElement;
  for (const [k, v] of Object.entries(p)) if (HEX.test(v)) root.style.setProperty(`--${k.replace(/_/g, '-')}`, v);
  if (HEX.test(p.background || '') && HEX.test(p.foreground || '') && HEX.test(p.accent || '')) for (const [k, v] of Object.entries(tokens(p))) root.style.setProperty(`--${k}`, v);
  const mode = /^(dark|light)$/.test(p.mode || '') ? p.mode : luminance(p.background || '#000000') < 0.4 ? 'dark' : 'light';
  root.dataset.mode = mode;
  for (const fn of listeners) fn(p);
}

export const palette = () => current;
export const onPalette = fn => { listeners.add(fn); return () => listeners.delete(fn); };

function overrideFromHash() {
  const m = location.hash.match(/palette=([^&]+)/);
  if (!m) return null;
  try {
    const obj = JSON.parse(decodeURIComponent(m[1]));
    const out = {};
    for (const [k, v] of Object.entries(obj)) if (/^[a-z0-9_]+$/.test(k) && (HEX.test(v) || k === 'mode')) out[k] = v;
    return out;
  } catch { return null; }
}

export async function initTheme() {
  const override = overrideFromHash();
  try {
    const p = await (await fetch('/api/palette')).json();
    applyPalette(override ? { ...p, ...override } : p);
  } catch { if (override) applyPalette(override); }
  if (override) return;
  try {
    const es = new EventSource('/api/events');
    es.onmessage = ev => {
      try { const msg = JSON.parse(ev.data); if (msg.type === 'palette') applyPalette(msg.palette); } catch {}
    };
    window.addEventListener('beforeunload', () => es.close());
  } catch {}
}

// Keeps the server alive when a palette override is in use (tests): still open the stream.
export function keepAlive() {
  try { const es = new EventSource('/api/events'); window.addEventListener('beforeunload', () => es.close()); } catch {}
}
