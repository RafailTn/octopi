// icons: an icon array for natural frequencies ("of 1000 people, 10 have the
// disease, 9 of those test positive ...").
//
// params: {
//   total: 1000, cols: 40, block: 10,   one icon per unit, filled row by row; a small gap every `block` icons (0 for none)
//   groups: [{ label, count, color: seriesIndex, shape: 'dot' | 'ring' | 'square' | 'cross' }] or (state) => [...],
//                                       drawn in order; counts should sum to total
//   rest: 'healthy, test negative',     label for a neutral group that takes whatever the counts leave over
//   controls: [...],
//   highlight: (state) => [group indices to emphasise; the others are dimmed],
//   readout(state, derived) -> markdown, out(state, derived) -> extra derived values
// }
// state:   { ...control values }
// derived: { counts: [n per group, rest last], labels, total, sum, complete (the groups fill the array exactly) }

import { frame, color, tip, hideTip } from './plot.js';
import { buildControls, controlDefaults, resolve } from './base.js';
import { responsive } from './draw2d.js';
import { s, h, clear } from '../runtime/dom.js';
import { renderMd, renderInline } from '../runtime/md.js';

const SHAPES = ['dot', 'ring', 'square', 'cross'];
const defaults = p => ({ ...controlDefaults(p.controls) });

// Whole, non-negative counts that never run past the total; the remainder becomes the rest group.
function layout(p, st) {
  const total = Math.max(0, Math.round(p.total ?? 1000));
  const raw = (resolve(p.groups, st) || []).map((g, k) => ({ ...g, count: Math.max(0, Math.round(Number(g.count) || 0)), shape: SHAPES.includes(g.shape) ? g.shape : SHAPES[k % 4], color: g.color ?? k }));
  const sum = raw.reduce((a, g) => a + g.count, 0);
  let left = total;
  const groups = raw.map(g => { const drawn = Math.min(g.count, left); left -= drawn; return { ...g, drawn }; });
  if (p.rest && left > 0) groups.push({ label: p.rest, count: left, drawn: left, shape: 'dot', color: 'var(--muted)', rest: true });
  else if (p.rest) groups.push({ label: p.rest, count: 0, drawn: 0, shape: 'dot', color: 'var(--muted)', rest: true });
  return { total, groups, sum, complete: p.rest ? sum <= total : sum === total };
}

function derive(p, st) {
  const l = layout(p, st);
  const d = { counts: l.groups.map(g => g.count), labels: l.groups.map(g => g.label), total: l.total, sum: l.sum, complete: l.complete };
  return p.out ? { ...d, ...p.out(st, d) } : d;
}

// One icon as path data centred on (x, y) with half-size r.
function glyph(shape, x, y, r) {
  const f = v => v.toFixed(2);
  if (shape === 'square') return `M${f(x - r)} ${f(y - r)}h${f(2 * r)}v${f(2 * r)}h${f(-2 * r)}z`;
  if (shape === 'cross') return `M${f(x - r)} ${f(y - r)}L${f(x + r)} ${f(y + r)}M${f(x - r)} ${f(y + r)}L${f(x + r)} ${f(y - r)}`;
  return `M${f(x - r)} ${f(y)}a${f(r)} ${f(r)} 0 1 0 ${f(2 * r)} 0a${f(r)} ${f(r)} 0 1 0 ${f(-2 * r)} 0z`;
}
const paint = (g, r) => (g.shape === 'ring' ? { fill: 'none', stroke: color(g.color), 'stroke-width': Math.max(1.1, r * 0.42) }
  : g.shape === 'cross' ? { fill: 'none', stroke: color(g.color), 'stroke-width': Math.max(1.3, r * 0.5), 'stroke-linecap': 'round' }
  : { fill: color(g.color), stroke: 'none' });

function create(el, p, api) {
  const st = defaults(p);
  const f = frame(el, 'iconsw');
  const host = h('div', { class: 'icons-host' }), legend = h('div', { class: 'legend icons-legend' });
  f.plot.append(host, legend);
  let width = 640, hover = null;

  const render = () => {
    const l = layout(p, st), cols = Math.max(1, Math.round(p.cols || 40)), block = p.block ?? 10, rows = Math.ceil(l.total / cols) || 1;
    const gap = block > 0 ? 0.55 : 0;                       // extra gap between blocks, in cells
    const unitsX = cols + gap * Math.floor((cols - 1) / (block || cols)), cell = Math.min(22, (width - 2) / unitsX);
    const unitsY = rows + gap * Math.floor((rows - 1) / (block || rows));
    const W = width, H = Math.ceil(unitsY * cell + 2), x0 = (W - unitsX * cell) / 2;
    const cx = c => x0 + (c + (block > 0 ? gap * Math.floor(c / block) : 0) + 0.5) * cell;
    const cy = r => 1 + (r + (block > 0 ? gap * Math.floor(r / block) : 0) + 0.5) * cell;
    const base = p.highlight ? resolve(p.highlight, st) : null;
    const lit = hover !== null ? [hover] : Array.isArray(base) && base.length ? base : null;
    const summary = l.groups.filter(g => g.count > 0).map(g => `${g.count} ${g.label}`).join(', ');
    const svg = s('svg', { class: 'plot icons', viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': `${l.total} icons: ${summary}` });
    let k = 0;
    l.groups.forEach((g, gi) => {
      const r = cell * (g.rest ? 0.2 : g.shape === 'ring' ? 0.3 : g.shape === 'cross' ? 0.3 : 0.34);
      let d = '', hit = '';
      for (let n = 0; n < g.drawn; n++, k++) {
        const X = cx(k % cols), Y = cy(Math.floor(k / cols));
        d += glyph(g.shape, X, Y, r);
        hit += `M${(X - cell / 2).toFixed(2)} ${(Y - cell / 2).toFixed(2)}h${cell.toFixed(2)}v${cell.toFixed(2)}h${(-cell).toFixed(2)}z`;
      }
      if (!g.drawn) return;
      const node = s('g', { class: `icon-group${lit ? (lit.includes(gi) ? ' lit' : ' dim') : ''}${g.rest ? ' rest' : ''}`, 'data-group': gi },
        s('path', { class: 'icon-hit', d: hit, fill: 'transparent', stroke: 'none' }),
        s('path', { class: 'icon-glyphs', d, ...paint(g, r) }));
      node.addEventListener('pointerenter', () => setHover(gi));
      node.addEventListener('pointerleave', () => setHover(null));
      tip(node, () => `<b>${renderInline(g.label)}</b><br>${g.count} of ${l.total} (${((100 * g.count) / l.total).toFixed(l.total >= 1000 ? 1 : 0)}%)`);
      svg.append(node);
    });
    host.replaceChildren(svg);
    // legend row: the same shape, the label and the count, in text ink
    clear(legend);
    l.groups.forEach((g, gi) => {
      if (g.rest && !g.count) return;
      const sw = s('svg', { class: 'icon-swatch', viewBox: '0 0 14 14', width: 14, height: 14, 'aria-hidden': 'true' }, s('path', { d: glyph(g.shape, 7, 7, g.rest ? 3 : 4.6), ...paint(g, 4.6) }));
      const item = h('span', { class: `legend-item icons-key${lit ? (lit.includes(gi) ? ' lit' : ' dim') : ''}`, tabindex: 0, 'data-group': gi }, sw, h('span', { html: `${renderInline(g.label)}: <b>${g.count}</b>` }));
      item.addEventListener('pointerenter', () => setHover(gi));
      item.addEventListener('pointerleave', () => setHover(null));
      item.addEventListener('focus', () => setHover(gi, true));
      item.addEventListener('blur', () => setHover(null, true));
      legend.append(item);
    });
    if (!l.complete) legend.append(h('span', { class: 'legend-item icons-warn' }, l.sum > l.total ? `the groups add up to ${l.sum}, more than the ${l.total} icons` : `${l.total - l.sum} of the ${l.total} icons are not assigned to a group`));
    const d = derive(p, st);
    const msg = p.readout ? resolve(p.readout, st, d) : '';
    f.readout.innerHTML = msg ? renderMd(msg) : '';
  };
  // hover only restyles; a full redraw would drop the element under the pointer
  const setHover = gi => {
    if (hover === gi) return;
    hover = gi;
    const base = p.highlight ? resolve(p.highlight, st) : null;
    const lit = hover !== null ? [hover] : Array.isArray(base) && base.length ? base : null;
    for (const node of f.plot.querySelectorAll('[data-group]')) {
      const on = lit && lit.includes(Number(node.dataset.group));
      node.classList.toggle('lit', Boolean(on));
      node.classList.toggle('dim', Boolean(lit) && !on);
    }
  };
  const emit = () => api?.emit({ ...st, ...derive(p, st) });
  const ctl = buildControls(f.controls, p.controls, st, () => { render(); emit(); });
  const stopResize = responsive(host, w => { width = w; render(); });
  emit();
  return {
    getState: () => ({ ...st, ...derive(p, st) }),
    setState(patch) { Object.assign(st, patch); ctl.sync(); render(); emit(); },
    destroy() { stopResize(); hideTip(); },
  };
}

export default { name: 'icons', defaults, derive, create };
