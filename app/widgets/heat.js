// heat: a labelled heatmap. Sequential (one hue, light to strong) or diverging
// (two hues around a neutral midpoint at zero).
//
// params: { rows: [..], cols: [..], values: [[..]] | (state) => [[..]], diverging: false,
//           clip: [lo, hi], controls, cellText: false, digits: 2, xLabel, yLabel,
//           out(state, values) -> derived }

import { responsive } from './draw2d.js';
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
  const picture = rows.every(r => r === '') && !p.cellText;
  const labelled = cols.map((c,i) => c === '' ? -1 : i).filter(i => i >= 0);
  const colH = picture ? (labelled.length ? 23 : 8) : Math.min(166, 14 + 6.9 * Math.max(...cols.map(c => String(c).length)));
  const cellH = Math.min(34, Math.max(16, p.cellHeight || 26));
  let cw, ch;
  const svg = s('svg', { class: 'plot heatmap', role: 'img', 'aria-label': p.title || 'heatmap' });
  f.plot.append(svg);
  const scale = h('div', { class: 'legend' });
  f.plot.append(scale);

  const render = () => {
    clear(svg);
    const vals = resolve(p.values, st), R = resolve(p.rows, st), C = resolve(p.cols, st);
    const flat = vals.flat().filter(Number.isFinite);
    const [lo, hi] = p.clip || (p.diverging ? [-Math.max(...flat.map(Math.abs)), Math.max(...flat.map(Math.abs))] : [Math.min(0, ...flat), Math.max(...flat)]);
    C.forEach((c, j) => {
      if (c === '') return;
      const end = picture ? labelled.find(k => k > j) ?? C.length : j+1;
      const x = labelW + (j + end) / 2 * cw;
      const rotate = !picture && String(c).length * 7 > cw - 3;
      svg.append(s('text', { class: 'tick', transform: `translate(${rotate ? x + 4 : x} ${colH - 6}) rotate(${rotate ? -90 : 0})`, 'text-anchor': rotate ? 'start' : 'middle' }, c));
    });
    R.forEach((r, i) => {
      if (r !== '') svg.append(s('text', { class: 'tick', x: labelW - 6, y: colH + (i + 0.5) * ch + 4, 'text-anchor': 'end' }, r));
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
        if (p.diverging && !p.cellText && v < 0 && cw >= 10) {
          svg.append(s('path', { d: `M${x+3} ${y+7}l4 -4`, stroke:'var(--text-strong)', 'stroke-width':1.4, 'pointer-events':'none' }));
        }
        if (p.cellText && Number.isFinite(v)) svg.append(s('text', { class: 'cell-text', x: x + cw / 2, y: y + ch / 2 + 4, 'text-anchor': 'middle' }, num(v, p.digits ?? 2)));
      });
    });
    scale.innerHTML = p.diverging
      ? `<span class="legend-item"><span class="swatch box" style="--c:var(--s2)"></span>${num(lo, 2)} (negative)</span><span class="legend-item"><span class="swatch box" style="--c:var(--lighter-background)"></span>0</span><span class="legend-item"><span class="swatch box" style="--c:var(--accent)"></span>${num(hi, 2)} (positive)</span>`
      : `<span class="legend-item"><span class="swatch box" style="--c:var(--lighter-background)"></span>${num(lo, 2)}</span><span class="legend-item"><span class="swatch box" style="--c:var(--accent)"></span>${num(hi, 2)}</span>`;
    if (p.diverging && !p.cellText) scale.querySelector('.swatch')?.classList.add('negative');
    // Some course callbacks (the causal optimisation instruments) already
    // return renderMd paragraphs. Rendering them twice prints raw KaTeX.
    const reading = p.readout ? resolve(p.readout, st, vals) : '';
    const formatted = typeof p.readout === 'function' && /^<p>.*<\/p>$/s.test(reading);
    f.readout.innerHTML = formatted ? reading : renderMd(reading);
  };
  const emit = () => api?.emit({ ...st, ...derive(p, st) });
  const ctl = buildControls(f.controls, p.controls, st, () => { render(); emit(); });
  const stopResize = responsive(f.plot, width => {
    // Preserve all previously visible cell values on dense labelled matrices.
    const minCell = p.cellText ? (p.digits === 0 ? 18 : 36) : picture ? 0 : 15;
    const inset = 5;
    const W = Math.max(width, labelW + inset + minCell * cols.length);
    cw = (W - labelW - inset) / cols.length;
    ch = picture ? Math.min(cellH, cw) : cellH;
    const H = colH + ch * rows.length + 8;
    svg.style.minWidth = W > width ? W + 'px' : '';
    f.plot.classList.toggle('wide-grid', W > width);
    if (W > width || f.plot.classList.contains('enlarged')) f.plot.tabIndex = 0;
    else f.plot.removeAttribute('tabindex');
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    render();
  }, {min:220, max:p.width || 640});
  emit();
  return { getState: () => ({ ...st, ...derive(p, st) }), setState(patch) { Object.assign(st, patch); ctl.sync(); render(); emit(); }, destroy() { stopResize(); } };
}

export default { name: 'heat', defaults, derive, create };
