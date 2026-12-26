import { md, fmt, pct } from '../../../app/runtime/md.js';

// ---- drawing a partially directed graph inside fnplot (units are pixels) ----------
const NODE_R = 15;
const pentagon = (cx, cy, r, names) => Object.fromEntries(names.map((n, i) => {
  const a = Math.PI / 2 - (2 * Math.PI * i) / names.length;
  return [n, [cx + r * Math.cos(a), cy + r * Math.sin(a)]];
}));
// edges: [{ a, b, directed, color, dash, width }]; a directed edge points from a to b.
function drawGraph(pos, names, edges) {
  const segments = [];
  for (const e of edges) {
    const [x1, y1] = pos[e.a], [x2, y2] = pos[e.b], d = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / d, uy = (y2 - y1) / d;
    const sx = x1 + ux * (NODE_R + 2), sy = y1 + uy * (NODE_R + 2), tx = x2 - ux * (NODE_R + 3), ty = y2 - uy * (NODE_R + 3);
    const style = { color: e.color ?? 'var(--foreground)', dash: e.dash || '', width: e.width ?? 2, opacity: e.opacity ?? 1 };
    segments.push({ x1: sx, y1: sy, x2: tx, y2: ty, ...style });
    if (e.directed) for (const s of [-1, 1]) {
      const c = Math.cos(0.45 * s), sn = Math.sin(0.45 * s), bx = -(ux * c - uy * sn), by = -(ux * sn + uy * c);
      segments.push({ x1: tx, y1: ty, x2: tx + 11 * bx, y2: ty + 11 * by, ...style, dash: '' });
    }
  }
  return {
    segments,
    points: names.map(n => ({ x: pos[n][0], y: pos[n][1], r: NODE_R, color: 'var(--surface)' })),
    texts: names.map(n => ({ x: pos[n][0], y: pos[n][1], text: n, anchor: 'middle', dy: 4 })),
  };
}
const PLOT = { xTicks: [], yTicks: [], grid: false, height: 270, margin: { left: 14, right: 14, top: 10, bottom: 10 } };
const BOX = { x: [0, 612], y: [0, 250] };
const pairKey = (a, b) => [a, b].sort().join('|');
// One mark per node pair: 'u' for undirected, 'A>B' for directed.
function marks(g) {
  const m = new Map();
  for (const [a, b] of g.directed) m.set(pairKey(a, b), `${a}>${b}`);
  for (const [a, b] of g.undirected) m.set(pairKey(a, b), 'u');
  return m;
}
const asEdges = g => [...g.directed.map(([a, b]) => ({ a, b, directed: true })), ...g.undirected.map(([a, b]) => ({ a, b }))];

export default {
  id: 'c25-pc',
  title: 'The PC algorithm, step by step',
  track: 'causal',
  minutes: 14,
  question: 'Given only a table of observations, how can a procedure that asks nothing but "are these two independent, given those?" draw a causal graph, and how much of the graph can it get?',
  summary: 'Run the PC algorithm by hand on a small graph, read its output as a CPDAG, and explain why small samples and the significance level make it err.',
  prereqs: ['c24-discovery-assumptions', 'c09-d-separation', 'c08-chains-forks-colliders', 'c07-assumptions-graph'],
  sources: [{ book: 'molak', chapter: 13 }, { note: '13 - Causal Discovery - From Assumptions to Applications' }, { note: '12 - Can I Have a Causal Graph, Please' }],
  misconceptions: {
    'collider-rule-reversed': 'Orienting a collider when the middle node is in the separating set, instead of when it is not',
    'undirected-means-no-direction': 'Reading an undirected edge in a CPDAG as no causal relation, or as causation both ways',
    'alpha-errors-shrink-with-n': 'Expecting false edges from a loose significance level to vanish with more data',
    'chain-needs-no-conditioning': 'Expecting a pair joined by a chain to test as independent without conditioning',
    'backward-fixes-early-removal': 'Expecting PC to re-test and restore an edge it removed earlier',
  },

  setup({ E }) {
    const names = ['T', 'P', 'R', 'S', 'Q'];                    // drawing order around the pentagon
    const nodes = ['P', 'Q', 'R', 'S', 'T'];                    // test order
    const graph = 'T -> P -> R <- Q; R -> S';
    const g = E.dag.parse(graph);
    const truth = E.dag.cpdag(g);
    const classSize = E.dag.equivalenceClass(g).length;

    // ---- perfect information: the oracle answers every independence question from the graph
    const o = E.dag.pc(nodes, E.dag.oracle(g));
    const all = [];
    for (let i = 0; i < nodes.length; i++) for (let j = i + 1; j < nodes.length; j++) all.push([nodes[i], nodes[j]]);
    const stages = [{ edges: all.map(e => e.slice()), removed: null, tests: 0, size: 0 }];
    let cur = all.map(e => e.slice()), since = 0;
    o.log.forEach((t, i) => {
      since++;
      if (!t.independent) return;
      cur = cur.filter(e => pairKey(e[0], e[1]) !== pairKey(t.x, t.y));
      stages.push({ edges: cur.map(e => e.slice()), removed: [t.x, t.y].sort(), given: t.given, tests: i + 1, since, size: t.given.length });
      since = 0;
    });
    const removedBySize = k => stages.filter(s => s.removed && s.size === k).map(s => s.removed.join('–'));
    const afterColliders = E.dag.orient(nodes, o.skeleton, o.colliders.map(([a, c, b]) => [a, c, b]));
    // Graph with only the collider arrows drawn (before propagation).
    const colEdges = new Set(o.colliders.flatMap(([a, c, b]) => [`${a}>${c}`, `${b}>${c}`]));
    const colliderStage = {
      directed: o.skeleton.flatMap(([a, b]) => (colEdges.has(`${a}>${b}`) ? [[a, b]] : colEdges.has(`${b}>${a}`) ? [[b, a]] : [])),
      undirected: o.skeleton.filter(([a, b]) => !colEdges.has(`${a}>${b}`) && !colEdges.has(`${b}>${a}`)),
    };

    // ---- finite data: the same graph as a linear-Gaussian model, tested with Fisher's z
    const model = E.scm.linearScm({ P: { T: 0.8 }, R: { P: 0.7, Q: 0.7 }, S: { R: 0.6 } }, { order: ['T', 'Q', 'P', 'R', 'S'] });
    const ns = [25, 50, 100, 200, 400, 800], alphas = [0.01, 0.05, 0.2], reps = 12;
    const head = (d, n) => Object.fromEntries(Object.entries(d).map(([k, v]) => [k, v.slice(0, n)]));
    const trueMarks = marks(truth);
    const errors = out => {
      const m = marks(out);
      let missing = 0, extra = 0;
      for (const k of trueMarks.keys()) if (!m.has(k)) missing++;
      for (const k of m.keys()) if (!trueMarks.has(k)) extra++;
      return { shd: E.dag.shd(out, truth), missing, extra };
    };
    // Same decision rule as E.causal.ciTest, with the p-values of one dataset remembered across significance levels.
    const cached = d => {
      const memo = new Map();
      return alpha => (x, y, Z) => {
        const k = `${x}|${y}|${Z.join(',')}`;
        if (!memo.has(k)) memo.set(k, E.causal.fisherZ(d[x], d[y], Z.map(z => d[z])).p);
        return memo.get(k) > alpha;
      };
    };
    const cell = () => ({ shd: 0, exact: 0, missing: 0, extra: 0 });
    const avg = ns.map(() => alphas.map(cell));
    const shown = ns.map(() => alphas.map(() => null));
    let agree = true;
    for (let r = 0; r < reps; r++) {
      const full = model.simulate(ns[ns.length - 1], `c25-rep-${r}`);
      ns.forEach((n, i) => {
        const d = head(full, n), test = cached(d);
        alphas.forEach((a, j) => {
          const out = E.dag.pc(nodes, test(a)), e = errors(out), c = avg[i][j];
          c.shd += e.shd / reps; c.exact += (e.shd === 0 ? 1 : 0) / reps; c.missing += e.missing / reps; c.extra += e.extra / reps;
          if (r === 0) {
            shown[i][j] = { directed: out.directed, undirected: out.undirected, ...e };
            const ref = E.dag.pc(nodes, E.causal.ciTest(d, a));            // the engine's own test, for the dataset on screen
            if (E.dag.shd(ref, out) !== 0) agree = false;
          }
        });
      });
    }
    const kFirst = shown.findIndex(row => row[0].shd === 0);

    // ---- a second graph, for the worked example and the editing task
    const nodes2 = ['A', 'B', 'C', 'D', 'E'], graph2 = 'B -> A; B -> C; C -> E <- D';
    const g2 = E.dag.parse(graph2), o2 = E.dag.pc(nodes2, E.dag.oracle(g2));
    const gone = k => o2.log.filter(t => t.independent && t.given.length === k).map(t => ({ pair: [t.x, t.y].sort().join('–'), given: t.given }));
    const edgeSet = es => es.map(e => e.join('>')).sort().join(' ');
    const ex = {
      nodes: nodes2, graph: graph2, g: g2, o: o2, round0: gone(0), round1: gone(1), classSize: E.dag.equivalenceClass(g2).length,
      pos: { A: [0.04, 0.15], B: [0.27, 0.85], C: [0.5, 0.15], E: [0.73, 0.85], D: [0.96, 0.15] },
      judge: edges => {
        const cand = { nodes: nodes2, edges };
        const sameSkeleton = JSON.stringify(E.dag.skeleton(cand)) === JSON.stringify(E.dag.skeleton(g2));
        return { unchanged: edgeSet(edges) === edgeSet(g2.edges), sameSkeleton, equiv: sameSkeleton && E.dag.isAcyclic(cand) && E.dag.markovEquivalent(cand, g2) };
      },
      other: [['A', 'B'], ['B', 'C'], ['C', 'E'], ['D', 'E']], wrong: [['A', 'B'], ['C', 'B'], ['C', 'E'], ['D', 'E']],
    };
    // The transfer case: a small survey.
    const survey = { n: 60, alpha: 0.01 };

    return {
      E, names, nodes, graph, g, truth, classSize, o, stages, nRemovals: stages.length - 1, nTests: o.log.length,
      nPairs: all.length, size0: removedBySize(0), size1: removedBySize(1), colliderStage, afterColliders,
      ns, alphas, reps, avg, shown, agree, kFirst, trueMarks, ex, survey,
      posOne: pentagon(306, 118, 100, names), posL: pentagon(150, 112, 88, names), posR: pentagon(462, 112, 88, names),
      dagPos: { T: [0.05, 0.1], P: [0.35, 0.1], Q: [0.95, 0.1], R: [0.65, 0.5], S: [0.65, 1] },
    };
  },

  claims: [
    c => c.nPairs === 10,
    c => JSON.stringify(c.size0) === '["P–Q","Q–T"]',                                   // removed with the empty set
    c => JSON.stringify(c.size1.slice().sort()) === '["P–S","Q–S","R–T","S–T"]',        // removed with one variable
    c => c.nRemovals === 6 && c.o.skeleton.length === 4,
    c => c.nTests === 31,
    c => JSON.stringify(c.o.sepsets['R|T']) === '["P"]' && JSON.stringify(c.o.sepsets['P|S']) === '["R"]' && c.o.sepsets['P|Q'].length === 0,
    c => c.E.dag.dSeparated(c.g, 'T', 'R', ['P']) && !c.E.dag.dSeparated(c.g, 'T', 'R', ['S']) && !c.E.dag.dSeparated(c.g, 'T', 'R', ['Q']) && !c.E.dag.dSeparated(c.g, 'T', 'R', []),
    c => !c.E.dag.dSeparated(c.g, 'P', 'S', []) && !c.E.dag.dSeparated(c.g, 'S', 'T', []),   // the distractor pairs are dependent
    c => c.E.dag.dSeparated(c.g, 'P', 'Q', []) && !c.E.dag.dSeparated(c.g, 'P', 'Q', ['R']),  // conditioning on the collider opens it
    c => JSON.stringify(c.o.colliders) === '[["P","R","Q"]]',
    c => c.colliderStage.directed.length === 2 && c.colliderStage.undirected.length === 2,
    c => c.E.dag.shd(c.o, c.truth) === 0,                                               // with perfect tests PC returns the true CPDAG
    c => c.o.directed.length === 3 && JSON.stringify(c.o.undirected) === '[["P","T"]]',
    c => c.o.directed.some(e => e[0] === 'R' && e[1] === 'S'),
    c => c.classSize === 2,
    c => c.agree === true,                                                              // cached test == E.causal.ciTest
    c => c.shown[0][0].shd > 0 && c.kFirst === 3,                                       // shown dataset: first exact at n = 200, alpha = 0.01
    c => c.shown.slice(c.kFirst).every(row => row[0].shd === 0),
    c => c.avg[0][0].missing > 2 && c.avg[0][0].extra < 0.2,                            // n = 25: the errors are missing edges
    c => c.avg[0][0].exact === 0,
    c => c.avg[5][0].shd < 0.1 && c.avg[5][2].shd > 0.5,                                // n = 800: alpha 0.2 keeps erring
    c => c.avg[5][2].shd > c.avg[5][1].shd && c.avg[5][1].shd >= c.avg[5][0].shd,
    c => c.avg[5][2].extra > c.avg[5][2].missing && c.avg[5][2].extra > c.avg[5][0].extra,
    c => c.avg[5][0].exact > c.avg[5][2].exact,
    c => c.avg[1][1].shd < c.avg[1][0].shd,                                             // n = 50: the stricter level does worse
    c => JSON.stringify(c.ex.round0.map(r => r.pair)) === '["A–D","B–D","C–D"]',          // second graph: empty-set round
    c => JSON.stringify(c.ex.round1.map(r => r.pair).sort()) === '["A–C","A–E","B–E"]',
    c => JSON.stringify(c.ex.o.sepsets['A|C']) === '["B"]' && JSON.stringify(c.ex.o.sepsets['B|E']) === '["C"]' && c.ex.o.sepsets['C|D'].length === 0,
    c => JSON.stringify(c.ex.o.colliders) === '[["C","E","D"]]' && c.ex.o.skeleton.length === 4,
    c => c.ex.o.directed.length === 2 && c.ex.o.undirected.length === 2 && c.E.dag.shd(c.ex.o, c.E.dag.cpdag(c.ex.g)) === 0,
    c => c.ex.classSize === 3,
    c => c.ex.judge(c.ex.g.edges).unchanged && c.ex.judge(c.ex.other).equiv && !c.ex.judge(c.ex.other).unchanged && !c.ex.judge(c.ex.wrong).equiv && c.ex.judge(c.ex.wrong).sameSkeleton,
  ],

  steps: [
    {
      kind: 'read', phase: 'hook',
      title: 'A graph from independence tests',
      body: c => md`
Five variables, $P, Q, R, S, T$, were measured together. Nobody intervened on anything. You want the causal graph.

The **PC algorithm** (named after Peter Spirtes and Clark Glymour) builds one from a single kind of question, asked many times: *are these two variables independent, given those others?*

It starts by joining **every pair** with an undirected edge: $5 \times 4 / 2 = ${c.nPairs}$ edges. Then it removes the edge of any pair that some conditioning set makes independent.

To check its work you need a case where the answer is known. This is the graph that generates the data: the book's four-variable example ($P \rightarrow R \leftarrow Q$, $R \rightarrow S$) with one more variable $T$ upstream of $P$. It has ${c.o.skeleton.length} edges. PC does not get to see it.`,
      widget: c => ({ type: 'dag', params: { graph: c.graph, pos: c.dagPos, mode: 'view', height: 240 } }),
    },
    {
      kind: 'predict', phase: 'hook',
      title: 'The first round',
      body: c => md`
The true graph is $T \rightarrow P \rightarrow R \leftarrow Q$, $R \rightarrow S$. PC starts with all ${c.nPairs} pairs of the five variables joined.

First round: PC tests every pair with an **empty** conditioning set (plain independence) and removes the edge of every pair that is independent.

Which edges go in this round?`,
      options: [
        { text: c => `${c.size0.join(' and ')}`, correct: true, why: md`$Q$ shares no cause with $P$ or $T$, and the only paths joining them run through the collider $R$, which is closed when nothing is conditioned on.` },
        { text: 'P–S and S–T', misconception: 'chain-needs-no-conditioning', why: md`These pairs are joined by chains ($P \rightarrow R \rightarrow S$ and $T \rightarrow P \rightarrow R \rightarrow S$). A chain is open until you condition on a middle node, so they are dependent in this round.` },
        { text: 'All six edges that are not in the true graph', misconception: 'chain-needs-no-conditioning', why: md`Four of the six false edges join pairs that are dependent through a chain. They need a conditioning set before they disappear.` },
      ],
      reveal: md`Next you will watch the whole run, one removal at a time, and see which round takes out which edge.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'Watch the edges go',
      body: c => md`
Here PC runs with perfect information: every independence question is answered from the true graph ($T \rightarrow P \rightarrow R \leftarrow Q$, $R \rightarrow S$), so no test can be wrong.

Each frame is one removal, drawn dashed, with the test that caused it. Tests that found dependence change nothing and are only counted.

Watch which edges go with an empty conditioning set and which need one variable held fixed.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          ...PLOT,
          controls: [{ id: 'step', label: 'removal', type: 'stepper', min: 0, max: c.nRemovals, value: 0, interval: 1400 }],
          view: s => {
            const st = c.stages[s.step];
            const edges = st.edges.map(([a, b]) => ({ a, b }));
            if (st.removed) edges.push({ a: st.removed[0], b: st.removed[1], color: 3, dash: '5 5' });
            const text = !st.removed
              ? md`**Start.** All ${c.nPairs} pairs are connected. No test has been run.`
              : md`**Removal ${s.step} of ${c.nRemovals}.** Test: is $${st.removed[0]}$ independent of $${st.removed[1]}$ given ${st.given.length ? `$${st.given.join(', ')}$` : 'nothing'}? Yes, so the edge ${st.removed.join('–')} is removed and ${st.given.length ? `$\\{${st.given.join(', ')}\\}$` : 'the empty set'} is stored as its separating set. Tests run so far: ${st.tests} (${st.since - 1} found dependence since the last removal). Edges left: ${st.edges.length}.`;
            return { ...BOX, ...drawGraph(c.posOne, c.names, edges), readout: text, out: { left: st.edges.length } };
          },
        },
      }),
      goal: 'Step forward until only the four true adjacencies are left.',
      done: (c, w) => w.left === 4,
      solution: c => ({ step: c.nRemovals }),
      feedback: {
        right: c => md`
Six removals leave the right four adjacencies, with no directions yet. Two edges (${c.size0.join(', ')}) went with the empty set, as predicted, and four (${c.size1.join(', ')}) with one conditioning variable.

PC then kept trying larger sets on the remaining edges, found nothing more to remove and stopped after ${c.nTests} tests in total. Growing the conditioning set gradually keeps the number of tests manageable: most edges are gone before the large sets are reached.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'Four moves, and what comes out',
      body: c => md`
1. **Start** with every pair joined.
2. **Remove** an edge when some conditioning set makes its pair independent (empty set first, then sets of one, then larger). Store that set: the pair's **separating set**. What is left is the **skeleton**.
3. [[a:Orient colliders.]] Take every **unshielded triple** $A$–$B$–$C$ ($A$ and $C$ not adjacent). If $B$ is **not** in the separating set of $A$ and $C$, orient $A \rightarrow B \leftarrow C$. Here $P$–$Q$ went with the empty set, so $\qa{P \rightarrow R \leftarrow Q}$.
4. [[b:Propagate]] (the **Meek rules**): orient any edge whose other direction would create a new collider or a cycle. $S \rightarrow R$ would make a collider $P \rightarrow R \leftarrow S$ that step 3 ruled out, so $\qb{R \rightarrow S}$.

Nothing forces $T$–$P$, so it stays undirected. The output is a **CPDAG** (completed partially directed acyclic graph): arrows where every graph in the Markov equivalence class agrees, plain edges where they differ. The class here has ${c.classSize} graphs.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          ...PLOT,
          view: () => {
            const col = new Set(c.colliderStage.directed.map(e => e.join('>')));
            const edges = [...c.o.directed.map(([a, b]) => ({ a, b, directed: true, width: 3, color: col.has(`${a}>${b}`) ? 0 : 1 })), ...c.o.undirected.map(([a, b]) => ({ a, b }))];
            return { ...BOX, ...drawGraph(c.posOne, c.names, edges), legend: [{ label: 'collider arrows (move 3)', color: 0, kind: 'line' }, { label: 'propagated arrow (move 4)', color: 1, kind: 'line' }, { label: 'left undirected', color: 'var(--foreground)', kind: 'line' }] };
          },
        },
      }),
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example: a second graph',
      body: md`
A different truth, shown here: $A \leftarrow B \rightarrow C \rightarrow E \leftarrow D$. Run PC on it by hand, with every independence question answered correctly, and find what it reports.`,
      widget: c => ({ type: 'dag', params: { graph: c.ex.graph, pos: c.ex.pos, mode: 'view', height: 200 } }),
      lines: [
        c => md`Empty conditioning set: $D$ meets the others only at the collider $E$, so ${c.ex.round0.map(r => r.pair).join(', ')} are removed, each with the empty set as its separating set.`,
        c => md`Sets of one: ${c.ex.round1.map(r => `${r.pair} given $${r.given.join(', ')}$`).join('; ')}. Each is a path blocked at its middle node. ${c.ex.o.skeleton.length} edges are left: ${c.ex.o.skeleton.map(e => e.join('–')).join(', ')}.`,
        md`Unshielded triples: $A$–$B$–$C$, $B$–$C$–$E$, $C$–$E$–$D$.`,
        c => md`Collider rule. $B$ is in the separating set of $(A, C)$ and $C$ is in that of $(B, E)$: no collider. $E$ is **not** in the separating set of $(C, D)$, which is empty: orient $C \rightarrow E \leftarrow D$.`,
        md`Propagate. No arrow points into $B$ or into $C$, so neither direction of $A$–$B$ or $B$–$C$ would create a collider that was ruled out. Nothing more is forced.`,
        c => md`Output: the CPDAG with $C \rightarrow E \leftarrow D$ oriented and $A$–$B$, $B$–$C$ undirected. It stands for ${c.ex.classSize} DAGs.`,
      ],
      ask: md`Why does the triple $C$–$E$–$D$ get arrows while $A$–$B$–$C$ does not?`,
      options: [
        { text: 'C and D were independent without conditioning on E, which only a collider at E allows; A and C became independent only given B, which a chain or a fork at B produces', correct: true, why: md`The separating set records how the outer pair was separated. A middle node missing from it must be a collider. A middle node inside it is a chain or a fork, and those cannot be told apart.` },
        { text: 'E is in the separating set of C and D, and that marks it as a collider', misconception: 'collider-rule-reversed', why: md`It is the other way round. The separating set of $(C, D)$ is empty. Conditioning on a collider would have made $C$ and $D$ dependent, so a collider never appears in the set that separates its parents.` },
        { text: 'The tests on A, B and C had too little data to decide', misconception: 'slip', why: md`The answers here are exact. The edges stay undirected because two chains and a fork imply the same independencies, not because of noise.` },
      ],
    },
    {
      kind: 'choice', phase: 'practice', id: 'pc-sepset-chain', support: true,
      title: 'Find the separating set',
      body: md`
True graph: $T \rightarrow P \rightarrow R \leftarrow Q$, $R \rightarrow S$.

PC removes an edge when some conditioning set makes its pair independent, trying the empty set first and then sets of one. $T$ and $R$ are dependent on their own, because of the chain $T \rightarrow P \rightarrow R$.

Conditioning on which single variable makes $T$ and $R$ independent, so that the edge $T$–$R$ is removed?`,
      options: [
        { text: 'P', correct: true, why: md`$P$ is the middle of the chain. Holding it fixed blocks the only path from $T$ to $R$. PC records $\{P\}$ as the separating set of the pair $(T, R)$.` },
        { text: 'S', misconception: 'slip', why: md`$S$ is a descendant of $R$, not on the path between $T$ and $R$. Conditioning on it leaves the chain through $P$ open.` },
        { text: 'Q', misconception: 'slip', why: md`$Q$ is another cause of $R$. It is not on the path from $T$ to $R$, so conditioning on it blocks nothing.` },
      ],
      hints: [md`A chain is blocked by conditioning on a node in its middle.`],
    },
    {
      kind: 'choice', phase: 'practice', id: 'pc-propagate',
      title: 'Propagate',
      body: md`
PC has found the skeleton $T$–$P$, $P$–$R$, $Q$–$R$, $R$–$S$ and oriented its one collider, $P \rightarrow R \leftarrow Q$. Two edges have no direction yet: $R$–$S$ and $T$–$P$.

The edge $P$–$S$ was removed by conditioning on $R$.

Look at $P \rightarrow R$ and $R$–$S$. What does PC do with $R$–$S$?`,
      widget: c => ({ type: 'fnplot', params: { ...PLOT, view: () => ({ ...BOX, ...drawGraph(c.posOne, c.names, asEdges(c.colliderStage)) }) } }),
      options: [
        { text: 'R → S, because S → R would create a collider P → R ← S that the tests ruled out', correct: true, why: md`$R$ is in the separating set of $(P, S)$, so the triple $P$–$R$–$S$ is not a collider. The arrow cannot point into $R$, and only $R \rightarrow S$ is left.` },
        { text: 'S → R, because arrows already point into R', misconception: 'collider-rule-reversed', why: md`That would make $P \rightarrow R \leftarrow S$ a new collider. A collider there would mean $P$ and $S$ are independent without conditioning on $R$, and the tests found the opposite.` },
        { text: 'It leaves R–S undirected, like T–P', misconception: 'undirected-means-no-direction', why: md`$T$–$P$ stays open because no arrow points into $P$. Here an arrow points into $R$ and the outer nodes $P$ and $S$ are not adjacent, so only one direction avoids a new collider.` },
      ],
      hints: [md`Try each direction and ask whether it creates a collider at $R$ that the collider step would have found.`],
    },
    {
      kind: 'interact', phase: 'practice', id: 'pc-other-member',
      title: 'What PC cannot tell apart',
      body: c => md`
The diagram shows a true graph, $A \leftarrow B \rightarrow C \rightarrow E \leftarrow D$. With perfect tests PC reports $C \rightarrow E \leftarrow D$ with arrows, and $A$–$B$, $B$–$C$ undirected.

**Change the diagram into a different DAG for which PC would report exactly the same output.** To reverse an arrow, click its head and then its tail.`,
      widget: c => ({
        type: 'dag',
        params: {
          graph: c.ex.graph, pos: c.ex.pos, mode: 'edit', height: 210,
          out: (st, info) => c.ex.judge(info.original.edges),
          readout: (st, info) => {
            const j = c.ex.judge(info.original.edges);
            if (j.unchanged) return md`This is the true graph.`;
            if (!j.sameSkeleton) return md`The connections changed. PC's skeleton is fixed: keep $A$–$B$, $B$–$C$, $C$–$E$, $D$–$E$ and change only directions.`;
            return j.equiv ? md`Same skeleton, same collider: PC's output is **unchanged**.` : md`The colliders changed, so some independence test now answers differently: PC's output would **differ**.`;
          },
        },
      }),
      check: (c, w) => {
        if (w.unchanged) return { ok: false, msg: md`This is still the true graph. Turn an arrow around.` };
        if (!w.sameSkeleton) return { ok: false, msg: md`Keep the same four connections. Press Reset and change only the direction of an arrow.` };
        if (!w.equiv) return { ok: false, msg: md`This graph has a different set of colliders, so its independencies differ and PC would notice. Leave $C \rightarrow E \leftarrow D$ alone and do not create a collider at $B$ or $C$.` };
        return true;
      },
      solution: c => ({ edges: c.ex.other.map(e => e.slice()) }),
      wrongExample: c => ({ edges: c.ex.wrong.map(e => e.slice()) }),
      hints: [md`Only the undirected edges, $A$–$B$ and $B$–$C$, are free.`, md`Reverse $B \rightarrow A$ to get the chain $A \rightarrow B \rightarrow C$.`],
      feedback: {
        right: c => md`PC's output stands for ${c.ex.classSize} DAGs: the fork at $B$ and the two chains through it. All share the skeleton and the collider at $E$, so every independence test answers the same for each of them. Observational independence alone can never pick one.`,
        wrong: md`Not yet. Read the line under the diagram.`,
      },
    },
    {
      kind: 'predict', phase: 'practice',
      title: 'Real data: tests instead of an oracle',
      body: md`
With data there is no oracle. For continuous variables PC usually uses **Fisher's z test** of a partial correlation, and treats a pair as independent whenever the p-value is **above** a significance level $\alpha$. An edge is removed when the test *fails to find* dependence.

Five variables are simulated from $T \rightarrow P \rightarrow R \leftarrow Q$, $R \rightarrow S$ (linear effects, normal noise), and PC is run with $\alpha = 0.01$ on only **25 observations**. What kind of mistake do you expect most?`,
      options: [
        { text: 'Missing edges: true adjacencies removed', correct: true, why: md`With 25 observations a real dependence often gives a p-value above 0.01, and PC reads that as independence.` },
        { text: 'Extra edges: false adjacencies kept', why: md`An extra edge survives only if every test on that pair comes out significant. At $\alpha = 0.01$ and with low power, that is rare.` },
        { text: 'No systematic pattern: the errors are random', why: md`The rule is lopsided. A non-significant test always removes an edge, so low power pushes in one direction.` },
      ],
      reveal: c => md`
Across ${c.reps} simulated datasets of 25 observations, PC at $\alpha = 0.01$ lost on average **${fmt(c.avg[0][0].missing, 1)}** of the 4 true edges and kept ${fmt(c.avg[0][0].extra, 2)} false ones. It never returned the true CPDAG.

A non-significant test is not evidence of independence. It can also mean too little data. PC has no third option, so every underpowered test becomes a removed edge, and an edge removed early is never tested again.`,
    },
    {
      kind: 'interact', phase: 'practice', id: 'pc-sample-size',
      title: 'How much data does it take?',
      body: md`
Data are simulated from $T \rightarrow P \rightarrow R \leftarrow Q$, $R \rightarrow S$. Left: the CPDAG of that graph. Right: what PC returns from the first $n$ observations of one simulated dataset, using Fisher's z test.

The **structural Hamming distance (SHD)** counts the pairs of variables on which two graphs disagree: an edge missing, an edge too many, or a different mark (arrow against no arrow, or the arrow reversed).

Keep $\alpha = 0.01$ and **find a sample size at which this dataset gives SHD 0.**`,
      widget: c => ({
        type: 'fnplot',
        params: {
          ...PLOT,
          controls: [
            { id: 'k', label: 'sample size', min: 0, max: c.ns.length - 1, step: 1, value: 0, format: v => String(c.ns[v]) },
            { id: 'alpha', label: 'significance level α', options: c.alphas, value: c.alphas[0] },
          ],
          view: s => {
            const j = c.alphas.indexOf(s.alpha), out = c.shown[s.k][j], a = c.avg[s.k][j], m = marks(out);
            const learned = asEdges(out).map(e => ({ ...e, ...(c.trueMarks.get(pairKey(e.a, e.b)) === m.get(pairKey(e.a, e.b)) ? {} : { color: 3, width: 3 }) }));
            for (const k of c.trueMarks.keys()) if (!m.has(k)) { const [x, y] = k.split('|'); learned.push({ a: x, b: y, color: 'var(--muted)', dash: '3 6' }); }
            const L = drawGraph(c.posL, c.names, asEdges(c.truth)), R = drawGraph(c.posR, c.names, learned);
            return {
              ...BOX,
              segments: [...L.segments, ...R.segments], points: [...L.points, ...R.points],
              texts: [...L.texts, ...R.texts, { x: 150, y: 238, text: 'true CPDAG', anchor: 'middle' }, { x: 462, y: 238, text: `PC, n = ${c.ns[s.k]}`, anchor: 'middle' }],
              legend: [{ label: 'agrees with the true CPDAG', color: 'var(--foreground)' }, { label: 'extra edge or wrong mark', color: 3 }, { label: 'missing edge', color: 'var(--muted)', dash: true }],
              readout: md`**This dataset:** SHD = **${out.shd}** (${out.missing} missing, ${out.extra} extra). **Across ${c.reps} datasets** with $n = ${c.ns[s.k]}$ and $\alpha = ${s.alpha}$: mean SHD ${fmt(a.shd, 2)}, true CPDAG recovered in ${pct(a.exact, 0)} of them.`,
              out: { shd: out.shd, n: c.ns[s.k] },
            };
          },
        },
      }),
      check: (c, w) => (w.alpha !== c.alphas[0] ? { ok: false, msg: md`Set $\alpha$ back to ${c.alphas[0]} for this one.` } : w.shd === 0 ? true : { ok: false, msg: md`SHD is still ${w.shd} at $n = ${w.n}$. Give PC more observations.` }),
      solution: c => ({ k: c.kFirst, alpha: c.alphas[0] }),
      hints: [md`Move the sample-size slider to the right and watch the dashed (missing) edges come back.`],
      feedback: {
        right: (c, w) => md`
At $n = ${w.n}$ this dataset gives the true CPDAG. It first does so at $n = ${c.ns[c.kFirst]}$. Below that, weak dependences fail the test and edges vanish. A lost edge can also cost an orientation, because the collider rule works from the separating sets.

Now try $\alpha = ${c.alphas[2]}$ at the largest sample sizes, and read the share recovered across datasets.`,
        wrong: md`Not yet.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'pc-alpha-large-n',
      title: 'The significance level is a dial, not a detail',
      body: c => md`
PC treats a pair as independent when a test's p-value is above $\alpha$, and removes its edge. It is run on ${c.reps} simulated datasets from a five-variable graph with four edges, at sample sizes from ${c.ns[0]} to ${c.ns[c.ns.length - 1]} and three levels: $\alpha = ${c.alphas.join(', ')}$.

At the **largest** sample size, $n = ${c.ns[c.ns.length - 1]}$, which level gives the worst graphs on average (largest structural Hamming distance to the true CPDAG)?`,
      options: [
        { text: c => `α = ${c.alphas[2]}`, correct: true, why: c => md`A truly independent pair is declared dependent with probability $\alpha$ in each test, however large the sample, so false edges keep appearing. Mean SHD at $n = ${c.ns[5]}$: ${fmt(c.avg[5][0].shd, 2)} for $\alpha = ${c.alphas[0]}$, ${fmt(c.avg[5][1].shd, 2)} for ${c.alphas[1]}, **${fmt(c.avg[5][2].shd, 2)}** for ${c.alphas[2]}, whose errors are mostly extra edges (${fmt(c.avg[5][2].extra, 2)} per graph against ${fmt(c.avg[5][2].missing, 2)} missing). At $n = ${c.ns[1]}$ the order differs: ${c.alphas[1]} (${fmt(c.avg[1][1].shd, 2)}) beats ${c.alphas[0]} (${fmt(c.avg[1][0].shd, 2)}), because there the problem is power. These are averages over ${c.reps} simulations of one small graph: read the pattern, not the second decimal.` },
        { text: c => `α = ${c.alphas[0]}`, misconception: 'slip', why: md`A strict level hurts at small $n$, where it removes true edges. With enough data the true dependences are detected anyway, and the strict level then makes the fewest false calls.` },
        { text: 'None: all three reach the true CPDAG once n is this large', misconception: 'alpha-errors-shrink-with-n', why: md`Missing edges are a power problem and more data fixes them. False edges are a false-positive problem, and the false-positive rate of a test is $\alpha$ at every sample size.` },
      ],
      hints: [md`Which kind of test error shrinks as $n$ grows, and which is fixed by $\alpha$?`],
    },
    {
      kind: 'choice', phase: 'transfer', id: 'pc-survey-reading',
      title: 'Reading someone else\'s PC graph',
      body: c => md`
A team runs PC with Fisher's z test at $\alpha = ${c.survey.alpha}$ on a survey of **${c.survey.n} people**: hours of sleep, exercise, body weight, mood and caffeine intake. The output has **no edge** between exercise and weight, and an **undirected** edge between sleep and mood.

Which reading of the output is sound?`,
      options: [
        { text: 'The missing edge may be a real dependence that the tests were too weak to detect, and the undirected edge means the independencies fit either direction; both readings also rest on faithfulness and on no hidden common causes', correct: true, why: c => md`With ${c.survey.n} people and a strict level, PC removes an edge whenever a test fails to reach significance, and that happens easily for a real but modest dependence. An undirected edge is PC saying that the equivalence class contains both orientations.` },
        { text: 'Exercise has no causal effect on weight, since PC found them independent', misconception: 'nonsig-means-no-effect', why: md`PC removed the edge because some test was not significant. A non-significant test in a small sample does not show independence.` },
        { text: 'Sleep and mood cause each other, which is why the edge has no arrowhead', misconception: 'undirected-means-no-direction', why: md`A CPDAG has no feedback loops. A plain edge means the graphs in the class disagree about the direction, so the data cannot say which one holds.` },
        { text: 'With correct tests the output would be the one true causal graph of these five variables', misconception: 'graph-from-data-unique', why: md`Even with perfect tests PC returns an equivalence class, and only if faithfulness holds and no common cause of two measured variables is missing from the table.` },
      ],
      hints: [md`Ask what PC does when a test is not significant, and what a plain edge in a CPDAG stands for.`],
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-pc',
      title: 'From memory',
      body: md`Without looking back: what are the four moves of the PC algorithm, what kind of object does it return, and what are two ways it goes wrong on real data?`,
      model: md`
PC starts with every pair joined, removes an edge whenever some conditioning set makes the pair independent (storing the separating set), orients an unshielded triple as a collider when its middle node is not in the separating set of the outer two, and then propagates the orientations that avoid new colliders and cycles.

It returns a CPDAG: the Markov equivalence class, with undirected edges where the class disagrees, and only under faithfulness and no hidden common causes.

On data, a non-significant test removes an edge, so small samples lose true edges. A loose significance level keeps false edges at any sample size.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: c => md`
- **PC in four moves**: join every pair (${c.nPairs} edges for 5 variables); remove an edge when some conditioning set separates its pair; orient colliders from the separating sets; propagate what the colliders force.
- The output is a **CPDAG**: an equivalence class, not one graph. For $T \rightarrow P \rightarrow R \leftarrow Q$, $R \rightarrow S$ the edge $T$–$P$ stayed undirected.
- On data an edge is removed when a test is **not significant**. Small samples therefore lose true edges, and a loose $\alpha$ keeps false ones at any sample size.
- One wrong test can change later tests and orientations. The order of the tests can matter too, which the PC-stable variant addresses for the skeleton.
- All of it assumes faithfulness and no hidden common causes.

Next: a different route to the same equivalence class, by scoring whole graphs instead of testing pairs.`,
    },
  ],
};
