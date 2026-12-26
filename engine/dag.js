// Directed acyclic graphs: paths, d-separation, adjustment sets, equivalence
// classes and the PC algorithm. A graph is { nodes: [names], edges: [[from, to], ...] }.

export function parse(spec) {
  if (typeof spec !== 'string') return { nodes: spec.nodes.slice(), edges: spec.edges.map(e => e.slice()) };
  const nodes = [], edges = [];
  const add = n => { if (n && !nodes.includes(n)) nodes.push(n); };
  for (const part of spec.split(/[;,\n]/)) {
    const toks = part.trim().split(/\s*(->|<-)\s*/).filter(t => t !== '');
    if (!toks.length) continue;
    add(toks[0]);
    for (let i = 1; i + 1 < toks.length; i += 2) {
      const a = toks[i - 1], op = toks[i], b = toks[i + 1];
      add(b);
      const e = op === '->' ? [a, b] : [b, a];
      if (!edges.some(x => x[0] === e[0] && x[1] === e[1])) edges.push(e);
    }
  }
  return { nodes, edges };
}

export const parents = (g, n) => g.edges.filter(e => e[1] === n).map(e => e[0]);
export const children = (g, n) => g.edges.filter(e => e[0] === n).map(e => e[1]);
export const hasEdge = (g, a, b) => g.edges.some(e => e[0] === a && e[1] === b);
export const adjacent = (g, a, b) => hasEdge(g, a, b) || hasEdge(g, b, a);
export const neighbours = (g, n) => [...new Set([...parents(g, n), ...children(g, n)])];

function reach(g, start, step) {
  const seen = new Set(), stack = [...step(g, start)];
  while (stack.length) { const n = stack.pop(); if (seen.has(n)) continue; seen.add(n); stack.push(...step(g, n)); }
  return [...seen];
}
export const ancestors = (g, n) => reach(g, n, parents);
export const descendants = (g, n) => reach(g, n, children);

export function topoSort(g) {
  const indeg = new Map(g.nodes.map(n => [n, 0]));
  for (const [, b] of g.edges) indeg.set(b, indeg.get(b) + 1);
  const queue = g.nodes.filter(n => indeg.get(n) === 0), out = [];
  while (queue.length) {
    const n = queue.shift();
    out.push(n);
    for (const c of children(g, n)) { indeg.set(c, indeg.get(c) - 1); if (indeg.get(c) === 0) queue.push(c); }
  }
  return out.length === g.nodes.length ? out : null;
}
export const isAcyclic = g => topoSort(g) !== null;

// All simple paths between x and y, ignoring edge direction, as node sequences.
export function allPaths(g, x, y, maxLen = 12) {
  const out = [];
  const walk = (path) => {
    const last = path[path.length - 1];
    if (last === y) { out.push(path.slice()); return; }
    if (path.length > maxLen) return;
    for (const n of neighbours(g, last)) if (!path.includes(n)) { path.push(n); walk(path); path.pop(); }
  };
  walk([x]);
  return out;
}

// Role of each interior node on a path: 'chain', 'fork' or 'collider'.
export function pathRoles(g, path) {
  const roles = [];
  for (let i = 1; i < path.length - 1; i++) {
    const inL = hasEdge(g, path[i - 1], path[i]), inR = hasEdge(g, path[i + 1], path[i]);
    roles.push({ node: path[i], role: inL && inR ? 'collider' : !inL && !inR ? 'fork' : 'chain' });
  }
  return roles;
}

// Is a path open given the conditioning set Z? Returns { open, blockedBy }.
export function pathStatus(g, path, Z = []) {
  const z = new Set(Z);
  for (const { node, role } of pathRoles(g, path)) {
    if (role === 'collider') {
      const opened = z.has(node) || descendants(g, node).some(d => z.has(d));
      if (!opened) return { open: false, blockedBy: node, reason: 'collider not conditioned on' };
    } else if (z.has(node)) return { open: false, blockedBy: node, reason: `${role} conditioned on` };
  }
  return { open: true, blockedBy: null, reason: '' };
}

export function pathString(g, path) {
  let s = path[0];
  for (let i = 1; i < path.length; i++) s += (hasEdge(g, path[i - 1], path[i]) ? ' → ' : ' ← ') + path[i];
  return s;
}

export const openPaths = (g, x, y, Z = []) => allPaths(g, x, y).filter(p => pathStatus(g, p, Z).open);
export const dSeparated = (g, x, y, Z = []) => x !== y && !Z.includes(x) && !Z.includes(y) && openPaths(g, x, y, Z).length === 0;

export const isDirectedPath = (g, path) => path.every((n, i) => i === 0 || hasEdge(g, path[i - 1], n));
export const causalPaths = (g, x, y) => allPaths(g, x, y).filter(p => isDirectedPath(g, p));
export const backdoorPaths = (g, x, y) => allPaths(g, x, y).filter(p => hasEdge(g, p[1], x));

// The graph after intervening on `nodes`: all arrows into them are removed.
export function doGraph(g, nodes) {
  const set = new Set(Array.isArray(nodes) ? nodes : [nodes]);
  return { nodes: g.nodes.slice(), edges: g.edges.filter(e => !set.has(e[1])) };
}

// Backdoor criterion: Z has no descendant of x, and blocks every backdoor path from x to y.
export function isBackdoorSet(g, x, y, Z = []) {
  const desc = new Set(descendants(g, x));
  if (Z.some(z => desc.has(z) || z === x || z === y)) return false;
  return backdoorPaths(g, x, y).every(p => !pathStatus(g, p, Z).open);
}

function subsets(items, maxSize = items.length) {
  const out = [[]];
  for (const it of items) for (const s of out.slice()) if (s.length < maxSize) out.push([...s, it]);
  return out.sort((a, b) => a.length - b.length);
}

// All valid backdoor adjustment sets among `observed` nodes; `minimal` keeps those with no valid proper subset.
export function adjustmentSets(g, x, y, { observed, minimal = true } = {}) {
  const pool = (observed || g.nodes).filter(n => n !== x && n !== y);
  const valid = subsets(pool).filter(Z => isBackdoorSet(g, x, y, Z));
  if (!minimal) return valid;
  return valid.filter(Z => !valid.some(W => W.length < Z.length && W.every(w => Z.includes(w))));
}

// Frontdoor criterion for mediator set M.
export function isFrontdoorSet(g, x, y, M) {
  const m = new Set(M);
  if (!causalPaths(g, x, y).every(p => p.slice(1, -1).some(n => m.has(n)))) return false;
  for (const mm of M) if (backdoorPaths(g, x, mm).some(p => pathStatus(g, p, []).open)) return false;
  for (const mm of M) if (backdoorPaths(g, mm, y).some(p => pathStatus(g, p, [x]).open)) return false;
  return true;
}

// Instrument conditions for Z on the effect of x on y, given unobserved nodes U:
// relevance (Z and x d-connected), and Z reaches y only through x (d-separated in the graph with x's outgoing edges removed).
export function isInstrument(g, z, x, y, cond = []) {
  if (dSeparated(g, z, x, cond)) return false;
  const cut = { nodes: g.nodes.slice(), edges: g.edges.filter(e => e[0] !== x) };
  return dSeparated(cut, z, y, cond);
}

// Testable implications: for every non-adjacent pair, a smallest separating set.
export function impliedIndependencies(g, { observed } = {}) {
  const obs = observed || g.nodes, out = [];
  for (let i = 0; i < obs.length; i++) for (let j = i + 1; j < obs.length; j++) {
    const a = obs[i], b = obs[j];
    if (adjacent(g, a, b)) continue;
    const Z = subsets(obs.filter(n => n !== a && n !== b)).find(s => dSeparated(g, a, b, s));
    if (Z) out.push({ x: a, y: b, given: Z });
  }
  return out;
}

// ---- equivalence classes ------------------------------------------------------
export const skeleton = g => g.edges.map(([a, b]) => (a < b ? [a, b] : [b, a])).sort((p, q) => (p.join() < q.join() ? -1 : 1));

export function vStructures(g) {
  const out = [];
  for (const n of g.nodes) {
    const ps = parents(g, n);
    for (let i = 0; i < ps.length; i++) for (let j = i + 1; j < ps.length; j++) if (!adjacent(g, ps[i], ps[j])) out.push([[ps[i], ps[j]].sort(), n].flat());
  }
  return out.map(v => v.join('>')).sort();
}

export const markovEquivalent = (g1, g2) => JSON.stringify(skeleton(g1)) === JSON.stringify(skeleton(g2)) && JSON.stringify(vStructures(g1)) === JSON.stringify(vStructures(g2));

// Orient as much as possible from a skeleton and its unshielded colliders (Meek rules 1-3).
// Returns { directed: [[a, b]], undirected: [[a, b]] }.
export function orient(nodes, skel, colliders) {
  const dir = new Set(), und = new Set();
  const key = (a, b) => `${a}>${b}`;
  for (const [a, b] of skel) { und.add(key(a, b)); und.add(key(b, a)); }
  const setDir = (a, b) => { if (!und.has(key(a, b)) && !dir.has(key(a, b))) return false; und.delete(key(a, b)); und.delete(key(b, a)); dir.add(key(a, b)); dir.delete(key(b, a)); return true; };
  for (const [a, c, b] of colliders) { setDir(a, c); setDir(b, c); }
  const adj = (a, b) => und.has(key(a, b)) || dir.has(key(a, b)) || dir.has(key(b, a));
  let changed = true;
  while (changed) {
    changed = false;
    for (const a of nodes) for (const b of nodes) {
      if (a === b || !und.has(key(a, b))) continue;
      // R1: c -> a, a - b, c and b not adjacent  =>  a -> b
      if (nodes.some(c => dir.has(key(c, a)) && !adj(c, b))) { setDir(a, b); changed = true; continue; }
      // R2: a -> c -> b and a - b  =>  a -> b
      if (nodes.some(c => dir.has(key(a, c)) && dir.has(key(c, b)))) { setDir(a, b); changed = true; continue; }
      // R3: a - c -> b, a - d -> b, c and d not adjacent, a - b  =>  a -> b
      const mids = nodes.filter(c => und.has(key(a, c)) && dir.has(key(c, b)));
      if (mids.some((c, i) => mids.slice(i + 1).some(d => !adj(c, d)))) { setDir(a, b); changed = true; }
    }
  }
  const directed = [...dir].map(k => k.split('>'));
  const undirected = [...und].map(k => k.split('>')).filter(([a, b]) => a < b);
  return { directed, undirected };
}

// The CPDAG (essential graph) of a DAG.
export function cpdag(g) {
  const cols = [];
  for (const n of g.nodes) { const ps = parents(g, n); for (let i = 0; i < ps.length; i++) for (let j = i + 1; j < ps.length; j++) if (!adjacent(g, ps[i], ps[j])) cols.push([ps[i], n, ps[j]]); }
  return { nodes: g.nodes.slice(), ...orient(g.nodes, skeleton(g), cols) };
}

// Every DAG in the Markov equivalence class (for small graphs).
export function equivalenceClass(g) {
  const cp = cpdag(g), out = [];
  const n = cp.undirected.length;
  for (let mask = 0; mask < 1 << n; mask++) {
    const edges = [...cp.directed, ...cp.undirected.map(([a, b], i) => ((mask >> i) & 1 ? [a, b] : [b, a]))];
    const cand = { nodes: g.nodes.slice(), edges };
    if (isAcyclic(cand) && markovEquivalent(cand, g)) out.push(cand);
  }
  return out;
}

// PC algorithm. indep(x, y, Z) -> true when x and y test as independent given Z.
// Returns the learned skeleton, separating sets, the oriented CPDAG and a log of every test.
export function pc(nodes, indep, { maxCond = nodes.length - 2 } = {}) {
  const adj = new Map(nodes.map(n => [n, new Set(nodes.filter(m => m !== n))]));
  const sepset = new Map(), log = [];
  const pairKey = (a, b) => [a, b].sort().join('|');
  for (let size = 0; size <= maxCond; size++) {
    let any = false;
    for (const x of nodes) for (const y of [...adj.get(x)]) {
      if (size === 0 && x > y) continue;        // the empty set needs testing only once per pair
      if (!adj.get(x).has(y)) continue;
      const others = [...adj.get(x)].filter(n => n !== y);
      if (others.length < size) continue;
      any = true;
      for (const Z of subsets(others, size).filter(s => s.length === size)) {
        const ind = indep(x, y, Z);
        log.push({ x, y, given: Z, independent: ind });
        if (ind) { adj.get(x).delete(y); adj.get(y).delete(x); sepset.set(pairKey(x, y), Z); break; }
      }
    }
    if (!any) break;
  }
  const skel = [];
  for (const x of nodes) for (const y of adj.get(x)) if (x < y) skel.push([x, y]);
  const colliders = [];
  for (const c of nodes) {
    const ns = [...adj.get(c)];
    for (let i = 0; i < ns.length; i++) for (let j = i + 1; j < ns.length; j++) {
      const a = ns[i], b = ns[j];
      if (adj.get(a).has(b)) continue;
      const S = sepset.get(pairKey(a, b));
      if (S && !S.includes(c)) colliders.push([a, c, b]);
    }
  }
  return { nodes: nodes.slice(), skeleton: skel, sepsets: Object.fromEntries(sepset), colliders, ...orient(nodes, skel, colliders), log };
}

// An independence oracle that answers from a known DAG (perfect data).
export const oracle = g => (x, y, Z) => dSeparated(g, x, y, Z);

// Structural Hamming distance between two graphs given as directed + undirected edge lists.
export function shd(a, b) {
  const norm = g => {
    const m = new Map();
    for (const [x, y] of g.directed || g.edges || []) m.set([x, y].sort().join('|'), `${x}>${y}`);
    for (const [x, y] of g.undirected || []) m.set([x, y].sort().join('|'), 'u');
    return m;
  };
  const A = norm(a), B = norm(b);
  let d = 0;
  for (const k of new Set([...A.keys(), ...B.keys()])) if (A.get(k) !== B.get(k)) d++;
  return d;
}

// Layered layout for drawing: x by position within a layer, y by longest path from a root.
export function layout(g) {
  const order = topoSort(g) || g.nodes;
  const depth = new Map();
  for (const n of order) depth.set(n, Math.max(0, ...parents(g, n).map(p => (depth.get(p) ?? 0) + 1)));
  const layers = [];
  for (const n of order) { const d = depth.get(n); (layers[d] ||= []).push(n); }
  const pos = {};
  layers.forEach((layer, d) => layer.forEach((n, i) => { pos[n] = [(i + 1) / (layer.length + 1), layers.length === 1 ? 0.5 : d / (layers.length - 1)]; }));
  return pos;
}

// NOTEARS acyclicity measure h(W) = tr(exp(W ∘ W)) − d, zero exactly when W is a DAG.
import { expm, trace as tr } from './linalg.js';
export function notearsH(W) { return tr(expm(W.map(r => r.map(v => v * v)))) - W.length; }
