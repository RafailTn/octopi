// Lesson prose: a String.raw-based tag (so LaTeX backslashes survive) and a small
// Markdown-with-maths renderer. Pure string in, HTML string out; runs in the
// browser and in Node (the validator renders every step).

import katex from '../../vendor/katex/katex.mjs';

export function md(strings, ...values) {
  let out = '';
  strings.raw.forEach((s, i) => {
    out += s.replace(/\\`/g, '`').replace(/\\\$\{/g, '${');
    if (i < values.length) out += values[i] === undefined || values[i] === null ? '' : String(values[i]);
  });
  return out;
}

// Number formatting for interpolation into prose.
export function fmt(x, digits = 2) {
  if (x === null || x === undefined || Number.isNaN(x)) return '–';
  if (!Number.isFinite(x)) return x > 0 ? '∞' : '−∞';
  if (Number.isInteger(x) && Math.abs(x) < 1e15) return String(x);
  const a = Math.abs(x);
  if (a !== 0 && (a < 10 ** -digits / 2 || a >= 1e7)) {
    const [m, e] = x.toExponential(Math.max(0, digits - 1)).split('e');
    return `${m}\\times 10^{${Number(e)}}`;
  }
  return x.toFixed(digits);
}
export const pct = (x, digits = 0) => `${(100 * x).toFixed(digits)}%`;
// Plain-text variant (no LaTeX) for widget labels.
export function num(x, digits = 2) {
  if (x === null || x === undefined || Number.isNaN(x)) return '–';
  if (Number.isInteger(x)) return String(x);
  const a = Math.abs(x);
  if (a !== 0 && (a < 10 ** -digits / 2 || a >= 1e7)) return x.toExponential(Math.max(0, digits - 1));
  return x.toFixed(digits);
}

const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// One colour per quantity: `$\qa{\beta}$` in maths and `[[a:the slope]]` in prose
// take the colour of plot series 0 (a) to 5 (f), so a formula term, the words
// about it and its mark in the figure read as the same thing.
const QMACROS = Object.fromEntries([...'abcdef'].map((c, i) => [`\\q${c}`, `\\htmlClass{q${i + 1}}{#1}`]));
// Series index (0 to 5) to the letter used by `\qa` .. `\qf` and `[[a:..]]`.
export const qLetter = i => 'abcdef'[i];

export const mathErrors = [];
function tex(src, display) {
  try {
    return katex.renderToString(src, { displayMode: display, throwOnError: true, strict: 'ignore', trust: ctx => ctx.command === '\\htmlClass' && /^q[1-6]$/.test(ctx.class), macros: { ...QMACROS } });
  } catch (err) {
    mathErrors.push({ src, message: err.message });
    return `<code class="math-error">${esc(src)}</code>`;
  }
}

function inline(text) {
  const stash = [];
  const keep = html => `\u0000${stash.push(html) - 1}\u0000`;
  text = text.replace(/`([^`]+)`/g, (_, c) => keep(`<code>${esc(c)}</code>`));
  text = text.replace(/\$([^$\n]+?)\$/g, (_, m) => keep(tex(m, false)));
  text = esc(text);
  text = text.replace(/\[\[([a-f]):([^\]]+)\]\]/g, (_, c, t) => `<span class="q q${'abcdef'.indexOf(c) + 1}">${t}</span>`);
  text = text.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>');
  return text.replace(/\u0000(\d+)\u0000/g, (_, i) => stash[Number(i)]);
}

export function renderMd(src) {
  if (!src) return '';
  const lines = String(src).replace(/\r/g, '').split('\n').map(l => l.trim());
  const blocks = [];
  let para = [], list = null;
  const flush = () => {
    if (para.length) { blocks.push(`<p>${inline(para.join(' '))}</p>`); para = []; }
    if (list) { blocks.push(`<${list.tag}>${list.items.map(i => `<li>${inline(i)}</li>`).join('')}</${list.tag}>`); list = null; }
  };
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i];
    if (l.startsWith('$$')) {
      flush();
      let body = l.slice(2);
      while (!body.endsWith('$$') && i + 1 < lines.length) body += ' ' + lines[++i];
      blocks.push(`<div class="math-block">${tex(body.replace(/\$\$$/, ''), true)}</div>`);
    } else if (/^[-•] /.test(l)) {
      if (para.length) flush();
      if (!list || list.tag !== 'ul') { flush(); list = { tag: 'ul', items: [] }; }
      list.items.push(l.slice(2));
    } else if (/^\d+\. /.test(l)) {
      if (para.length) flush();
      if (!list || list.tag !== 'ol') { flush(); list = { tag: 'ol', items: [] }; }
      list.items.push(l.replace(/^\d+\. /, ''));
    } else if (l === '') flush();
    else if (/^#{1,3} /.test(l)) { flush(); blocks.push(`<h3>${inline(l.replace(/^#+ /, ''))}</h3>`); }
    else { if (list) flush(); para.push(l); }
  }
  flush();
  return blocks.join('');
}

export const renderInline = s => inline(String(s ?? ''));
