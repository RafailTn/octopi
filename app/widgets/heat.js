// heat: a labelled heatmap. Sequential (one hue, light to strong) or diverging
// (two hues around a neutral midpoint at zero).
//
// params: { rows: [..], cols: [..], values: [[..]] | (state) => [[..]], diverging: false,
//           clip: [lo, hi], controls, cellText: false, digits: 2, xLabel, yLabel,
//           out(state, values) -> derived }

import { frame, tip } from './plot.js';
import { buildControls, controlDefaults, resolve } from './base.js';
import { s, clear, h } from '../runtime/dom.js';
import { num, renderMd } from '../runtime/md.js';

const defaults = p => controlDefaults(p.controls);
const derive = (p, st) => (p.out ? p.out(st, resolve(p.values, st)) : {});

function create(el, p, api) {
  const st = defaults(p);
  const f = frame(el, 'heat');
  const rows = resolve(p.rows, st), cols = resolve(p.cols, st);
  const labelW = Math.min(230, 14 + 6.6 * Math.max(...rows.map(r => String(r).length)));
  const colH = Math.min(120, 14 + 5.2 * Math.max(...cols.map(c => String(c).length)));
  const W = p.width || 640, cw = (W - labelW - 10) / cols.length, ch = Math.min(34, Math.max(16, p.cellHeight || 26));
  const H = colH + ch * rows.length + 8;
  const svg = s('svg', { class: 'plot heatmap', viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': p.title || 'heatmap' });
  f.plot.append(svg);
  const scale = h('div', { class: 'legend' });
  f.plot.append(scale);

  const render = () => {
    clear(svg);
    const vals = resolve(p.values, st), R = resolve(p.rows, st), C = resolve(p.cols, st);
    const flat = vals.flat().filter(Number.isFinite);
    const [lo, hi] = p.clip || (p.diverging ? [-Math.max(...flat.map(Math.abs)), Math.max(...flat.map(Math.abs))] : [Math.min(0, ...flat), Math.max(...flat)]);
    C.forEach((c, j) => svg.append(s('text', { class: 'tick', transform: `translate(${labelW + (j + 0.5) * cw + 3} ${colH - 6}) rotate(-40)`, 'text-anchor': 'start' }, c)));
    R.forEach((r, i) => {
      svg.append(s('text', { class: 'tick', x: labelW - 6, y: colH + (i + 0.5) * ch + 4, 'text-anchor': 'end' }, r));
      C.forEach((c, j) => {
        const v = vals[i][j];
        let fill = 'var(--s2)', op = 0;
        if (Number.isFinite(v)) {
          if (p.diverging) { fill = v >= 0 ? 'var(--accent)' : 'var(--s2)'; op = Math.min(1, Math.abs(v) / Math.max(Math.abs(lo), Math.abs(hi), 1e-12)); }
          else { fill = 'var(--accent)'; op = Math.min(1, Math.max(0, (v - lo) / (hi - lo || 1))); }
        }
        const x = labelW + j * cw, y = colH + i * ch;
        svg.append(s('rect', { x: x + 1, y: y + 1, width: cw - 2, height: ch - 2, rx: 2, fill: 'var(--lighter-background)' }));
        const cell = s('rect', { x: x + 1, y: y + 1, width: cw - 2, height: ch - 2, rx: 2, fill, opacity: 0.08 + 0.92 * op });
        tip(cell, `${r} · ${c}<br><b>${Number.isFinite(v) ? num(v, p.digits ?? 2) : 'no value'}</b>`);
        svg.append(cell);
        if (p.cellText && Number.isFinite(v) && cw > 30) svg.append(s('text', { class: 'cell-text', x: x + cw / 2, y: y + ch / 2 + 4, 'text-anchor': 'middle' }, num(v, p.digits ?? 2)));
      });
    });
    scale.innerHTML = p.diverging
      ? `<span class="legend-item"><span class="swatch box" style="--c:var(--s2)"></span>${num(lo, 2)} (negative)</span><span class="legend-item"><span class="swatch box" style="--c:var(--lighter-background)"></span>0</span><span class="legend-item"><span class="swatch box" style="--c:var(--accent)"></span>${num(hi, 2)} (positive)</span>`
      : `<span class="legend-item"><span class="swatch box" style="--c:var(--lighter-background)"></span>${num(lo, 2)}</span><span class="legend-item"><span class="swatch box" style="--c:var(--accent)"></span>${num(hi, 2)}</span>`;
    f.readout.innerHTML = p.readout ? renderMd(resolve(p.readout, st, vals)) : '';
  };
  const emit = () => api?.emit({ ...st, ...derive(p, st) });
  const ctl = buildControls(f.controls, p.controls, st, () => { render(); emit(); });
  render();
  emit();
  return { getState: () => ({ ...st, ...derive(p, st) }), setState(patch) { Object.assign(st, patch); ctl.sync(); render(); emit(); }, destroy() {} };
}

export default { name: 'heat', defaults, derive, create };
