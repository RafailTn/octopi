// dag: a causal diagram the learner can condition on, intervene on, or edit.
//
// params: {
//   graph: 'Z -> X -> Y; Z -> Y' | { nodes, edges },
//   pos: { X: [0.1, 0.8], ... }      optional positions in the unit square (x right, y down); auto layout otherwise
//   exposure: 'X', outcome: 'Y',     enables the path list and the backdoor verdict
//   unobserved: ['U'],               drawn dashed; cannot be conditioned on
//   labels: { X: 'cCRE overlap' },   longer names shown under the diagram
//   mode: 'condition' | 'edit' | 'do' | 'view'
//        condition: click a node to adjust for it (toggle)
//        do:        click a node to intervene on it (arrows into it are cut)
//        edit:      click one node then another to add an arrow; the same pair again reverses it, a third time removes it
//   conditioned: [], intervened: []  starting state
//   showPaths: true, showVerdict: true,
//   out(state, info) -> extra derived values
// }
// state:   { conditioned: [...], intervened: [...], edges: [[a, b], ...] }
// derived: { nOpen, nOpenBackdoor, nOpenCausal, dSeparated, validBackdoor, acyclic, paths: [{ text, open, kind, blockedBy }] }

import * as D from '../../engine/dag.js';
import { frame, tip } from './plot.js';
import { buildControls, controlDefaults } from './base.js';
import { s, clear, h } from '../runtime/dom.js';
import { renderMd } from '../runtime/md.js';

const base = p => D.parse(p.graph);
const defaults = p => ({ ...controlDefaults(p.controls), conditioned: (p.conditioned || []).slice(), intervened: (p.intervened || []).slice(), edges: base(p).edges.map(e => e.slice()) });

function info(p, st) {
  const g0 = { nodes: base(p).nodes, edges: st.edges || base(p).edges };
  const g = st.intervened?.length ? D.doGraph(g0, st.intervened) : g0;
  const Z = st.conditioned || [];
  const acyclic = D.isAcyclic(g);
  const out = { graph: g, original: g0, acyclic, paths: [], nOpen: 0, nOpenBackdoor: 0, nOpenCausal: 0, dSeparated: null, validBackdoor: null };
  if (!acyclic || !p.exposure || !p.outcome) return out;
  const x = p.exposure, y = p.outcome;
  out.paths = D.allPaths(g, x, y).map(path => {
    const status = D.pathStatus(g, path, Z);
    const kind = D.isDirectedPath(g, path) ? 'causal' : D.hasEdge(g, path[1], x) ? 'backdoor' : 'other';
    return { nodes: path, text: D.pathString(g, path), open: status.open, blockedBy: status.blockedBy, reason: status.reason, kind };
  });
  out.nOpen = out.paths.filter(q => q.open).length;
  out.nOpenBackdoor = out.paths.filter(q => q.open && q.kind !== 'causal').length;
  out.nOpenCausal = out.paths.filter(q => q.open && q.kind === 'causal').length;
  out.dSeparated = out.nOpen === 0;
  out.validBackdoor = D.isBackdoorSet(g, x, y, Z);
  return out;
}
const derive = (p, st) => {
  const i = info(p, st);
  const d = { nOpen: i.nOpen, nOpenBackdoor: i.nOpenBackdoor, nOpenCausal: i.nOpenCausal, dSeparated: i.dSeparated, validBackdoor: i.validBackdoor, acyclic: i.acyclic, paths: i.paths, nEdges: i.original.edges.length };
  return p.out ? { ...d, ...p.out(st, i) } : d;
};

function create(el, p, api) {
  const st = defaults(p);
  const f = frame(el, 'dagw');
  const mode = p.mode || 'condition';
  const W = p.width || 640, H = p.height || 300, R = 21, pad = 44;
  const svg = s('svg', { class: 'plot dag', viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'causal diagram' });
  svg.append(s('defs', {}, s('marker', { id: 'dag-arrow', viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto-start-reverse' }, s('path', { d: 'M0 0L10 5L0 10z', fill: 'context-stroke' }))));
  const gE = s('g'), gN = s('g');
  svg.append(gE, gN);
  f.plot.append(svg);
  const key = h('div', { class: 'legend' });
  const list = h('div', { class: 'dag-paths' });
  f.plot.append(key, list);
  const nodes = base(p).nodes;
  const auto = D.layout(base(p));
  const pos = n => { const q = (p.pos && p.pos[n]) || auto[n] || [0.5, 0.5]; return [pad + q[0] * (W - 2 * pad), pad + q[1] * (H - 2 * pad)]; };
  const unobs = new Set(p.unobserved || []);
  let picked = null, hover = null;

  const click = n => {
    if (mode === 'condition') {
      if (unobs.has(n) || n === p.exposure || n === p.outcome) return;
      st.conditioned = st.conditioned.includes(n) ? st.conditioned.filter(v => v !== n) : [...st.conditioned, n];
    } else if (mode === 'do') {
      st.intervened = st.intervened.includes(n) ? st.intervened.filter(v => v !== n) : [...st.intervened, n];
    } else if (mode === 'edit') {
      if (picked === null) picked = n;
      else if (picked === n) picked = null;
      else {
        const a = picked, b = n, has = (u, v) => st.edges.some(e => e[0] === u && e[1] === v), drop = (u, v) => { st.edges = st.edges.filter(e => !(e[0] === u && e[1] === v)); };
        if (has(a, b)) drop(a, b);
        else if (has(b, a)) { drop(b, a); st.edges.push([a, b]); }
        else st.edges.push([a, b]);
        if (!D.isAcyclic({ nodes, edges: st.edges })) { drop(a, b); note = 'That arrow would create a cycle, so it was not added.'; } else note = '';
        picked = null;
      }
    } else return;
    render(); emit();
  };
  let note = '';

  const render = () => {
    const i = info(p, st);
    clear(gE); clear(gN);
    const cut = new Set(st.intervened || []);
    const hl = hover !== null && i.paths[hover] ? i.paths[hover].nodes : null;
    const onHl = (a, b) => hl && hl.some((n, k) => k > 0 && ((hl[k - 1] === a && n === b) || (hl[k - 1] === b && n === a)));
    for (const [a, b] of i.original.edges) {
      const [x1, y1] = pos(a), [x2, y2] = pos(b), d = Math.hypot(x2 - x1, y2 - y1) || 1, ux = (x2 - x1) / d, uy = (y2 - y1) / d;
      const removed = cut.has(b), dashed = unobs.has(a) || unobs.has(b);
      gE.append(s('line', { x1: x1 + ux * (R + 2), y1: y1 + uy * (R + 2), x2: x2 - ux * (R + 5), y2: y2 - uy * (R + 5), class: `dag-edge${removed ? ' removed' : ''}${onHl(a, b) ? ' hl' : ''}`, 'stroke-dasharray': removed ? '2 5' : dashed ? '6 4' : '', 'marker-end': 'url(#dag-arrow)' }));
    }
    for (const n of nodes) {
      const [x, y] = pos(n), cond = st.conditioned.includes(n), doN = cut.has(n);
      const g = s('g', { class: `dag-node${n === p.exposure ? ' exposure' : ''}${n === p.outcome ? ' outcome' : ''}${cond ? ' cond' : ''}${doN ? ' do' : ''}${unobs.has(n) ? ' unobs' : ''}${picked === n ? ' picked' : ''}${mode !== 'view' ? ' clickable' : ''}`, tabindex: mode === 'view' ? -1 : 0, 'data-node': n, role: 'button', 'aria-label': `${n}${cond ? ', adjusted for' : ''}${doN ? ', intervened on' : ''}` });
      g.append(cond ? s('rect', { x: x - R, y: y - R, width: 2 * R, height: 2 * R, rx: 4 }) : s('circle', { cx: x, cy: y, r: R }));
      g.append(s('text', { x, y: y + 4.5, 'text-anchor': 'middle' }, doN ? `do(${n})` : n));
      g.addEventListener('click', () => click(n));
      g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); click(n); } });
      const role = [n === p.exposure && 'exposure (cause of interest)', n === p.outcome && 'outcome', unobs.has(n) && 'unobserved', cond && 'adjusted for', doN && 'set by intervention'].filter(Boolean).join(', ');
      tip(g, `<b>${p.labels?.[n] || n}</b>${role ? `<br>${role}` : ''}`);
      gN.append(g);
    }
    key.innerHTML = [
      p.exposure && `<span class="legend-item"><span class="swatch dot" style="--c:var(--accent)"></span>exposure ${p.exposure}</span>`,
      p.outcome && `<span class="legend-item"><span class="swatch dot" style="--c:var(--s2)"></span>outcome ${p.outcome}</span>`,
      mode === 'condition' && '<span class="legend-item"><span class="swatch box" style="--c:var(--foreground)"></span>square = adjusted for (click a node)</span>',
      unobs.size && '<span class="legend-item"><span class="swatch" style="--c:var(--muted);--dash:dashed"></span>dashed = unobserved</span>',
      mode === 'do' && '<span class="legend-item">click a node to intervene on it</span>',
      mode === 'edit' && `<span class="legend-item">${picked ? `arrow from <b>${picked}</b> to… (click a second node)` : 'click two nodes to draw an arrow from the first to the second; repeat the same clicks to remove it, or click them in the other order to reverse it'}</span>`,
    ].filter(Boolean).join('') + (p.labels ? `<span class="legend-item dag-names">${Object.entries(p.labels).map(([k, v]) => `<b>${k}</b> ${v}`).join(' · ')}</span>` : '');
    clear(list);
    if (!i.acyclic) list.append(h('div', { class: 'dag-path blocked' }, 'This graph has a cycle, so it is not a DAG.'));
    else if (p.showPaths !== false && p.exposure && p.outcome) {
      i.paths.forEach((q, k) => {
        const row = h('div', { class: `dag-path ${q.open ? 'open' : 'blocked'}` },
          h('span', { class: 'dag-path-tag' }, q.kind === 'causal' ? 'causal' : q.kind === 'backdoor' ? 'backdoor' : 'non-causal'),
          h('span', { class: 'dag-path-text' }, q.text),
          h('span', { class: 'dag-path-status' }, q.open ? 'open' : `blocked at ${q.blockedBy}`));
        row.addEventListener('mouseenter', () => { hover = k; render(); });
        row.addEventListener('mouseleave', () => { hover = null; render(); });
        list.append(row);
      });
      if (!i.paths.length) list.append(h('div', { class: 'dag-path blocked' }, `No path connects ${p.exposure} and ${p.outcome}.`));
    }
    let msg = note;
    if (!msg && p.readout) msg = typeof p.readout === 'function' ? p.readout(st, i) : p.readout;
    else if (!msg && p.showVerdict !== false && p.exposure && p.outcome && i.acyclic && mode === 'condition') {
      const Z = st.conditioned.length ? `{${st.conditioned.join(', ')}}` : 'nothing';
      msg = i.validBackdoor ? `Adjusting for ${Z}: every non-causal path is blocked and no descendant of ${p.exposure} is adjusted for. This meets the backdoor criterion in this graph. With overlap and consistency, standardise over the target population to estimate the total effect.`
        : i.nOpenBackdoor ? `Adjusting for ${Z}: **${i.nOpenBackdoor}** non-causal path${i.nOpenBackdoor > 1 ? 's are' : ' is'} still open, so the association may mix the effect with something else.`
        : `Adjusting for ${Z} blocks the non-causal paths, but the set includes a descendant of ${p.exposure}, which the basic backdoor criterion excludes.`;
    }
    f.readout.innerHTML = msg ? renderMd(msg) : '';
  };
  const emit = () => api?.emit({ ...st, ...derive(p, st) });
  const ctl = buildControls(f.controls, p.controls, st, () => { render(); emit(); });
  if (mode === 'edit' || mode === 'condition' || mode === 'do') {
    const reset = h('button', { class: 'small', type: 'button' }, 'Reset');
    reset.addEventListener('click', () => { Object.assign(st, defaults(p)); picked = null; note = ''; ctl.sync(); render(); emit(); });
    f.controls.append(reset);
  }
  render(); emit();
  return { getState: () => ({ ...st, ...derive(p, st) }), setState(patch) { Object.assign(st, patch); picked = null; ctl.sync(); render(); emit(); }, destroy() {} };
}

export default { name: 'dag', defaults, derive, create };
