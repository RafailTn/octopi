import { md, fmt } from '../../../app/runtime/md.js';

// ---- drawing a partially directed graph inside fnplot (units are pixels) ----------
const NODE_R = 15;
function drawGraph(pos, names, edges) {
  const segments = [];
  for (const e of edges) {
    const [x1, y1] = pos[e.a], [x2, y2] = pos[e.b], d = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / d, uy = (y2 - y1) / d;
    const tx = x2 - ux * (NODE_R + 3), ty = y2 - uy * (NODE_R + 3);
    const style = { color: e.color ?? 'var(--foreground)', width: e.width ?? 2 };
    segments.push({ x1: x1 + ux * (NODE_R + 2), y1: y1 + uy * (NODE_R + 2), x2: tx, y2: ty, ...style });
    if (e.directed) for (const s of [-1, 1]) {
      const c = Math.cos(0.45 * s), sn = Math.sin(0.45 * s);
      segments.push({ x1: tx, y1: ty, x2: tx - 11 * (ux * c - uy * sn), y2: ty - 11 * (ux * sn + uy * c), ...style });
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
const arrow = e => `${e[0]} → ${e[1]}`;
const TIES = ['R → S', 'S → R'];
// A signed change for prose that never prints "-0".
const signed = (x, d = 2) => { const v = Math.abs(x) < 0.5 * 10 ** -d ? 0 : x; return `${v > 0 ? '+' : v < 0 ? '−' : ''}${fmt(Math.abs(v), d)}`; };

export default {
  id: 'c26-ges',
  title: 'Score-based search: GES',
  track: 'causal',
  minutes: 14,
  question: 'Instead of testing pairs of variables, could you give every candidate graph a score and keep the best one, and what would that search be able to tell you?',
  summary: 'Score a causal graph by fit plus a price per edge, show that equivalent graphs score the same, and run a greedy search to see why GES searches over equivalence classes.',
  prereqs: ['c25-pc', 'c08-chains-forks-colliders'],
  sources: [{ book: 'molak', chapter: 13 }, { note: '13 - Causal Discovery - From Assumptions to Applications' }, { note: '12 - Can I Have a Causal Graph, Please' }],
  misconceptions: {
    'fit-flags-false-edge': 'Expecting a false edge to make the fit term worse',
    'score-prefers-true-direction': 'Expecting a likelihood score to favour the true direction among Markov equivalent graphs',
    'greedy-finds-global': 'Assuming a greedy search always ends on the best-scoring graph',
    'backward-phase-reverses': 'Expecting the backward phase of a greedy search to repair a wrongly directed edge',
    'ges-has-alpha': 'Carrying the significance level of a test-based method over to a score-based one',
  },

  setup({ E }) {
    const nodes = ['P', 'Q', 'R', 'S'];
    const graph = 'P -> R <- Q; R -> S';
    const g = { nodes, edges: E.dag.parse(graph).edges };
    const truth = E.dag.cpdag(g);
    const n = 500;
    const data = E.scm.linearScm({ R: { P: 0.7, Q: 0.7 }, S: { R: 0.6 } }, { order: nodes }).simulate(n, 'c26-data');
    // BIC is a sum of one term per node given its parents, so each (node, parent set) is fitted once with
    // E.causal.bicDag and reused: 32 fits instead of one per graph. `direct` is the plain call, used as a check.
    const direct = G0 => E.causal.bicDag({ nodes, edges: G0.edges }, data);
    const bEmpty0 = direct({ edges: [] }), memo = new Map();
    const family = (node, ps) => {
      const k = `${node}|${ps.slice().sort().join(',')}`;
      if (!memo.has(k)) memo.set(k, direct({ edges: ps.map(p => [p, node]) }) - bEmpty0);
      return memo.get(k);
    };
    const bic = G0 => nodes.reduce((s, v) => s + family(v, G0.edges.filter(e => e[1] === v).map(e => e[0])), bEmpty0);
    const G = spec => ({ nodes, edges: spec ? E.dag.parse(spec).edges : [] });
    const penalty = Math.log(n);
    const kOf = G0 => G0.edges.length + 2 * nodes.length;        // parameters counted by bicDag: slopes, plus a mean and a variance per node

    // ---- fit against complexity
    const bTrue = bic(g), bEmpty = bic(G(''));
    const extra = G('P -> R <- Q; R -> S; P -> S'), fewer = G('P -> R <- Q');
    const dExtra = bic(extra) - bTrue, fitExtra = dExtra - penalty;          // change in -2 log-likelihood from adding P -> S
    const dFewer = bic(fewer) - bTrue, fitFewer = dFewer + penalty;          // change in -2 log-likelihood from dropping R -> S

    // ---- equivalent graphs score the same
    const trio = [
      { label: 'P → R → S', spec: 'P -> R -> S' }, { label: 'P ← R ← S', spec: 'S -> R -> P' },
      { label: 'P ← R → S', spec: 'R -> P; R -> S' }, { label: 'P → R ← S', spec: 'P -> R <- S' },
    ].map(t => ({ ...t, bic: bic(G(t.spec)), eq: E.dag.markovEquivalent(G(t.spec), G('P -> R -> S')) }));

    // ---- every DAG on four nodes
    const und = [];
    for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) und.push([nodes[i], nodes[j]]);
    const dags = [];
    for (let m = 0; m < 3 ** und.length; m++) {
      let k = m; const edges = [];
      for (const [a, b] of und) { const t = k % 3; k = (k - t) / 3; if (t === 1) edges.push([a, b]); if (t === 2) edges.push([b, a]); }
      if (E.dag.isAcyclic({ nodes, edges })) dags.push({ nodes, edges });
    }
    const scores = dags.map(bic), best = dags[E.summary.argmin(scores)], bBest = Math.min(...scores);
    // Robinson's recurrence for the number of labelled DAGs.
    const choose = (a, b) => Math.round(Math.exp(E.special.lchoose(a, b)));
    const count = [1];
    for (let d = 1; d <= 10; d++) { let s = 0; for (let k = 1; k <= d; k++) s += (k % 2 ? 1 : -1) * choose(d, k) * 2 ** (k * (d - k)) * count[d - k]; count.push(s); }

    // ---- a greedy forward/backward search over DAGs (a teaching version, not real GES)
    const has = (G0, a, b) => G0.edges.some(e => (e[0] === a && e[1] === b) || (e[0] === b && e[1] === a));
    const additions = G0 => {
      const out = [];
      for (const a of nodes) for (const b of nodes) {
        if (a === b || has(G0, a, b)) continue;
        const cand = { nodes, edges: [...G0.edges, [a, b]] };
        if (E.dag.isAcyclic(cand)) out.push({ edge: [a, b], G: cand, bic: bic(cand) });
      }
      return out.sort((x, y) => x.bic - y.bic);
    };
    const removals = G0 => G0.edges.map((e, i) => { const cand = { nodes, edges: G0.edges.filter((_, j) => j !== i) }; return { edge: e, G: cand, bic: bic(cand) }; }).sort((x, y) => x.bic - y.bic);
    const EPS = 1e-6;
    // pick(ties) chooses among the equally good best moves.
    const search = pick => {
      let cur = G(''), s = bic(cur);
      const trace = [{ phase: 'start', edges: [], bic: s }];
      for (;;) {
        const c = additions(cur);
        if (!c.length || c[0].bic >= s - EPS) break;
        const ties = c.filter(x => x.bic < c[0].bic + EPS), move = pick(ties);
        cur = move.G; s = move.bic;
        trace.push({ phase: 'add', edge: move.edge, edges: cur.edges, bic: s, tied: ties.filter(t => t !== move).map(t => t.edge), runnerUp: c.find(x => x.bic >= c[0].bic + EPS) });
      }
      let removed = 0;
      for (;;) {
        const c = removals(cur);
        if (!c.length || c[0].bic >= s - EPS) break;
        cur = c[0].G; s = c[0].bic; removed++;
        trace.push({ phase: 'remove', edge: c[0].edge, edges: cur.edges, bic: s, tied: [] });
      }
      const worstRemoval = removals(cur)[0];                        // the least harmful removal at the end
      const bestAddition = additions(cur)[0];
      return { G: cur, bic: s, trace, removed, cpdag: E.dag.cpdag(cur), shd: E.dag.shd(E.dag.cpdag(cur), truth), minRemovalCost: worstRemoval.bic - s, minAdditionCost: bestAddition ? bestAddition.bic - s : null };
    };
    const key = e => e.join('>');
    const first = e0 => ties => ties.find(t => key(t.edge) === e0) || ties.slice().sort((x, y) => (key(x.edge) < key(y.edge) ? -1 : 1))[0];
    const runs = { 'R → S': search(first('R>S')), 'S → R': search(first('S>R')) };
    // Every way of breaking ties: follow each tied best move in turn.
    const ends = [];
    const branch = (cur, s) => {
      const c = additions(cur);
      if (!c.length || c[0].bic >= s - EPS) { ends.push(E.dag.shd(E.dag.cpdag(cur), truth)); return; }
      for (const t of c.filter(x => x.bic < c[0].bic + EPS)) branch(t.G, t.bic);
    };
    branch(G(''), bEmpty);
    const firstMoves = additions(G(''));

    // ---- the two parts of the score, relative to the true graph (for the editing figure)
    const trueKeys = g.edges.map(e => e.join('>'));
    const parts = edges => {
      const dBic = bic({ nodes, edges }) - bTrue, dPen = (edges.length - g.edges.length) * penalty, ks = new Set(edges.map(e => e.join('>')));
      return { dBic, dPen, dFit: dBic - dPen, keepsTrue: trueKeys.every(k => ks.has(k)) };
    };
    const fourth = additions(g).map(a => ({ edge: a.edge, ...parts(a.G.edges) }));       // every false edge that can be added to the true graph
    // Practice: the false edge Q -> S, with the two numbers as shown to the learner.
    const qs = parts([...g.edges, ['Q', 'S']]);
    const qsShown = { fit: E.summary.round(qs.dFit, 2), pen: E.summary.round(penalty, 2) };
    const pairDrops = firstMoves.filter(m => m.edge[0] < m.edge[1]).map(m => ({ pair: m.edge.join('–'), drop: bEmpty - m.bic }));
    const transfer = { n: 2000 };

    return {
      E, nodes, graph, g, truth, n, data, sumCheck: Math.max(...[g, extra, best, runs['S → R'].G].map(G0 => Math.abs(bic(G0) - direct(G0)))), bicOf: edges => bic({ nodes, edges }), penalty, kTrue: kOf(g),
      bTrue, bEmpty, dExtra, fitExtra, dFewer, fitFewer, trio, nDags: dags.length, best, bBest, count,
      runs, ends, nEnds: ends.length, nGood: ends.filter(v => v === 0).length, firstMoves,
      bestFirst: firstMoves[0].bic, thirdFirst: firstMoves[2],
      parts, fourth, qs, qsShown, qsAnswer: qsShown.pen + qsShown.fit, pairDrops, transfer,
      pos: { P: [70, 200], Q: [70, 50], R: [185, 125], S: [300, 125] },
      dagPos: { P: [0.1, 0.05], Q: [0.1, 0.95], R: [0.5, 0.5], S: [0.9, 0.5] },
    };
  },

  claims: [
    c => c.kTrue === 11,
    c => c.sumCheck < 1e-7,                                                           // per-node sum equals E.causal.bicDag on the whole graph
    c => c.fitExtra <= 0 && -c.fitExtra < c.penalty && c.dExtra > 0,                  // a false edge improves fit a little and loses on BIC
    c => c.fitFewer > 50 && c.dFewer > 50,                                            // dropping a true edge costs far more than it saves
    c => Math.abs(c.trio[0].bic - c.trio[1].bic) < 1e-6 && Math.abs(c.trio[0].bic - c.trio[2].bic) < 1e-6,
    c => c.trio[3].bic - c.trio[0].bic > 10,                                          // the collider is a different class and fits worse here
    c => c.trio[0].eq && c.trio[1].eq && c.trio[2].eq && !c.trio[3].eq,
    c => c.nDags === 543 && c.count[4] === 543 && c.count[3] === 25,
    c => c.count[10] > 4e18 && c.count[10] < 4.3e18,
    c => Math.abs(c.bBest - c.bTrue) < 1e-9 && c.E.dag.shd(c.E.dag.cpdag(c.best), c.truth) === 0,   // the true graph has the lowest BIC of all 543
    c => c.E.dag.equivalenceClass(c.g).length === 1,
    c => ['R>S', 'S>R'].includes(c.firstMoves[0].edge.join('>')) && Math.abs(c.firstMoves[0].bic - c.firstMoves[1].bic) < 1e-6,
    c => c.thirdFirst.bic - c.bestFirst > 10,
    c => c.runs['R → S'].shd === 0 && Math.abs(c.runs['R → S'].bic - c.bTrue) < 1e-9 && c.runs['R → S'].G.edges.length === 3,
    c => c.runs['S → R'].shd === 4 && c.runs['S → R'].G.edges.length === 4 && c.runs['S → R'].bic > c.bTrue + 1,
    c => c.runs['R → S'].removed === 0 && c.runs['S → R'].removed === 0,              // the backward phase removes nothing in either run
    c => c.runs['S → R'].minRemovalCost > 10,                                         // every removal from the stuck graph hurts
    c => c.runs['R → S'].trace[2].tied.length === 1,                                  // the lucky run met a second tie
    c => c.nGood >= 1 && c.nGood < c.nEnds,
    c => c.ends.every(v => v === 0 || v === 4),
    c => c.fourth.length === 4 && c.fourth.every(f => f.dFit <= 1e-9 && f.dBic > 0 && Math.abs(f.dPen - c.penalty) < 1e-9),   // every false fourth edge: tiny gain in fit, net loss
    c => Math.abs(c.parts(c.g.edges).dBic) < 1e-9 && c.parts(c.g.edges).keepsTrue,
    c => c.qsShown.fit <= 0 && c.qsAnswer > 0 && Math.abs(c.qsAnswer - c.qs.dBic) < 0.011,
    c => c.pairDrops.length === 6 && c.pairDrops[0].pair === 'R–S' && c.pairDrops[0].drop > c.pairDrops[1].drop + 10,
  ],

  steps: [
    {
      kind: 'read', phase: 'hook',
      title: 'Score the whole graph',
      body: c => md`
You have ${c.n} observations of four variables, $P$, $Q$, $R$ and $S$. They are simulated from the book's example graph, $P \rightarrow R \leftarrow Q$, $R \rightarrow S$, with linear effects and normal noise, so the right answer is known.

PC asks many small questions about pairs of variables. **Score-based** discovery asks one question about a whole graph: *how well does this graph explain the data, for its size?*

A score has two parts:

- a **fit term**: regress each variable on its parents in the graph and measure how badly the regressions fit. Smaller is better.
- a **penalty**: a fixed price for every edge.

The score is their sum, and **lower is better**. For the true graph it comes to ${fmt(c.bTrue, 2)}, for the graph with no edges ${fmt(c.bEmpty, 2)}.`,
    },
    {
      kind: 'predict', phase: 'hook',
      title: 'An edge that is not there',
      body: md`
A graph's score is a fit term (how badly each variable is predicted from its parents; smaller is better) plus a fixed price per edge.

Start from the true graph, $P \rightarrow R \leftarrow Q$, $R \rightarrow S$, and add an edge that does not exist in the process that made the data: $P \rightarrow S$. Now $S$ is regressed on $R$ and $P$ instead of $R$ alone.

What happens to the two parts of the score?`,
      options: [
        { text: 'The fit term improves a little, but by less than the price of the edge, so the score gets worse', correct: true, why: md`An extra regressor can only raise the maximised likelihood. A useless one raises it by a small, chance amount.` },
        { text: 'The fit term gets worse, because the edge is false', misconception: 'fit-flags-false-edge', why: md`A larger regression never fits its own data worse. The data cannot flag the edge as false through the fit term alone. That is the job of the penalty.` },
        { text: 'Nothing changes, because P has no effect on S given R', misconception: 'slip', why: md`The true coefficient is zero, but the estimated one is not exactly zero, so the fit moves slightly. And the edge is paid for either way.` },
      ],
      reveal: md`Next you can add the edge yourself and read both parts of the score.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'Pay for an edge',
      body: c => md`
The diagram starts as the true graph. Under it are the two parts of its score, measured **relative to the true graph**, so they start at zero. Negative is better.

To add an arrow, click its tail and then its head. Clicking an existing arrow's tail and then its head removes it; head and then tail reverses it.

Each edge costs $\ln n = \ln ${c.n} = ${fmt(c.penalty, 2)}$.`,
      widget: c => ({
        type: 'dag',
        params: {
          graph: c.graph, pos: c.dagPos, mode: 'edit', height: 250,
          out: (st, info) => { const p = c.parts(info.original.edges); return { dFit: p.dFit, dPen: p.dPen, dBic: p.dBic, keepsTrue: p.keepsTrue, nArrows: info.original.edges.length }; },
          readout: (st, info) => { const p = c.parts(info.original.edges); return md`${info.original.edges.length} arrows. [[a:Fit term]]: **${signed(p.dFit)}**. [[b:Penalty]]: **${signed(p.dPen)}**. Score: **${signed(p.dBic)}** relative to the true graph.`; },
        },
      }),
      goal: 'Add one arrow that the true graph does not have, keeping its three arrows, and read how each part of the score moves.',
      done: (c, w) => w.nArrows === 4 && w.keepsTrue,
      solution: c => ({ edges: [...c.g.edges.map(e => e.slice()), ['P', 'S']] }),
      feedback: {
        right: (c, w) => md`
Your fourth arrow moved the fit term by ${signed(w.dFit)} (no worse, and only slightly better) and the penalty by ${signed(w.dPen)}. The score went **up** by ${fmt(w.dBic, 2)}.

The same holds for each of the ${c.fourth.length} arrows that can be added to the true graph without making a cycle. For $P \rightarrow S$ the fit term moves by ${signed(c.fitExtra)} and the score by ${signed(c.dExtra)}.

Now remove a true arrow, for example $R \rightarrow S$, and watch the fit term.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'BIC: fit plus a price per parameter',
      body: c => md`
The score you just read is the **BIC** (Bayesian information criterion). For a graph $G$ fitted to $n$ observations:

$$\text{BIC}(G) = \qa{-2 \log L(G)} + \qb{k \ln n}$$

- The [[a:fit term]] uses $\log L(G)$, the log-likelihood of the best fit: each variable regressed on its parents in $G$. A better fit makes the term smaller.
- The [[b:penalty]] counts the fitted parameters, $k$. Each edge adds one, and each costs $\ln n$, here ${fmt(c.penalty, 2)}.

**Lower is better.** Some texts write the same thing with the sign flipped, as a score to maximise: $\log L - \frac{\ln n}{2} k$.

Without the [[b:penalty]], a fully connected graph would always fit at least as well as any other. The penalty makes the score prefer the graph that explains the data with the fewest edges.`,
    },
    {
      kind: 'predict', phase: 'name',
      title: 'Same edges, different arrows',
      body: c => md`
BIC is a fit term plus $\ln n$ per edge, lower is better. The data are ${c.n} simulated observations from $P \rightarrow R \leftarrow Q$, $R \rightarrow S$.

Take just $P$, $R$ and $S$ (leave $Q$ without edges) and score four graphs:

1. $P \rightarrow R \rightarrow S$
2. $P \leftarrow R \leftarrow S$
3. $P \leftarrow R \rightarrow S$
4. $P \rightarrow R \leftarrow S$

All four have two edges, so the same penalty. What do you expect of their BIC?`,
      options: [
        { text: 'Graphs 1, 2 and 3 tie exactly, and graph 4 differs', correct: true, why: md`The two chains and the fork imply the same independencies, so they can fit exactly the same distributions. The collider implies different ones.` },
        { text: 'Graph 1 scores best, because its arrows point the true way', misconception: 'score-prefers-true-direction', why: md`The score sees only the joint distribution of the data. A chain, the reversed chain and the fork can each reproduce it equally well.` },
        { text: 'All four tie, because they have the same edges', misconception: 'slip', why: md`Same skeleton, but graph 4 has a collider at $R$. It claims $P$ and $S$ are independent, which these data contradict.` },
      ],
      reveal: c => md`
- ${c.trio[0].label}: BIC ${fmt(c.trio[0].bic, 2)}
- ${c.trio[1].label}: BIC ${fmt(c.trio[1].bic, 2)}
- ${c.trio[2].label}: BIC ${fmt(c.trio[2].bic, 2)}
- ${c.trio[3].label}: BIC **${fmt(c.trio[3].bic, 2)}**

The first three are Markov equivalent, and for linear models with normal noise equivalent graphs always get the same BIC (they agree here to better than one part in a million). The score is **score equivalent**.

So a BIC search has the same limit as PC: it can find the equivalence class, never the direction of an edge the class leaves open.`,
    },
    {
      kind: 'read', phase: 'name',
      title: 'Too many graphs: search greedily',
      body: c => md`
The simple plan is to score every graph and keep the best. There are ${c.count[3]} DAGs on 3 variables, ${c.nDags} on 4, and about $${fmt(c.count[10], 2)}$ on 10.

For 4 variables you can still score them all. Doing that here, the lowest BIC of all ${c.nDags} belongs to the true graph (${fmt(c.bTrue, 2)}). Beyond a handful of variables this is impossible, so the search has to be **greedy**: start somewhere, make the single best small change, repeat.

**GES** (greedy equivalence search) does this in two phases:

1. **Forward.** From the empty graph, add the one edge that improves the score most. Repeat until no addition helps.
2. **Backward.** Remove the one edge whose removal improves the score most. Repeat until no removal helps.`,
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example: drop a true edge',
      body: c => md`
The backward phase considers removing edges. Take the true graph $P \rightarrow R \leftarrow Q$, $R \rightarrow S$, fitted to ${c.n} observations, and remove the real edge $R \rightarrow S$. By how much does BIC change?

$$\text{BIC} = -2 \log L + k \ln n$$`,
      lines: [
        md`Only $S$ loses a parent, so only its regression changes: $S$ is now predicted by its mean alone.`,
        c => md`Fit term: $-2 \log L$ rises by ${fmt(c.fitFewer, 2)}. The fit is much worse, because $R$ really does drive $S$.`,
        c => md`Penalty: one parameter fewer, so $k \ln n$ falls by $\ln ${c.n} = ${fmt(c.penalty, 2)}$.`,
        c => md`Change in BIC: $${fmt(c.fitFewer, 2)} - ${fmt(c.penalty, 2)} = ${fmt(c.dFewer, 2)}$. Positive means worse, so the edge stays.`,
        c => md`Compare the false edge $P \rightarrow S$: adding it moved the fit term by only ${signed(c.fitExtra)}, less than the ${fmt(c.penalty, 2)} it cost.`,
      ],
      ask: md`Both a true and a false edge improve the fit term. Why does BIC keep the true one here and reject the false one?`,
      options: [
        { text: 'The true edge improves the fit by far more than ln n, while the false edge only picks up a chance-sized improvement that is smaller than ln n', correct: true, why: md`The penalty is a threshold on how much fit an edge must buy. A real dependence buys an amount that grows with the sample size. A false edge buys only noise. That is typical, not certain: in an unlucky sample a false edge can clear the threshold.` },
        { text: 'The fit term gets worse when a false edge is added', misconception: 'fit-flags-false-edge', why: md`It cannot get worse: a regression with one more predictor fits its own data at least as well. Here it improved slightly.` },
        { text: 'BIC charges false edges a higher price than true ones', misconception: 'slip', why: md`The price is $\ln n$ for every parameter. The score does not know which edges are true.` },
      ],
    },
    {
      kind: 'numeric', phase: 'practice', id: 'ges-bic-false-edge', support: true,
      title: 'Price a false edge',
      body: c => md`
$$\text{BIC} = -2 \log L + k \ln n \qquad \text{(lower is better)}$$

A graph is fitted to $n = ${c.n}$ observations, so each parameter costs $\ln ${c.n} = ${fmt(c.qsShown.pen, 2)}$. You add one edge, $Q \rightarrow S$, which is not part of the process that made the data. The fit term $-2 \log L$ **falls** by ${fmt(-c.qsShown.fit, 2)}, and there is one parameter more.

By how much does BIC change? (Positive means worse.)`,
      answer: c => ({ value: c.qsAnswer, tol: 0.015 }),
      digits: 2,
      hints: [md`Two changes: the fit term goes down, and one penalty of $\ln n$ is added.`, c => md`$${fmt(c.qsShown.pen, 2)} - ${fmt(-c.qsShown.fit, 2)}$`],
      feedback: {
        right: c => md`$${fmt(c.qsShown.pen, 2)} - ${fmt(-c.qsShown.fit, 2)} = ${fmt(c.qsAnswer, 2)}$. BIC goes up, so a greedy search would not add this edge.`,
        wrong: c => md`The penalty rises by ${fmt(c.qsShown.pen, 2)} and the fit term falls by ${fmt(-c.qsShown.fit, 2)}: the change is $+${fmt(c.qsAnswer, 2)}$.`,
      },
    },
    {
      kind: 'interact', phase: 'practice', id: 'ges-first-move',
      title: 'Make the first move',
      body: c => md`
A greedy search starts from the empty graph on $P$, $Q$, $R$, $S$ (data: ${c.n} simulated observations from $P \rightarrow R \leftarrow Q$, $R \rightarrow S$). The empty graph has BIC ${fmt(c.bEmpty, 2)}, and lower is better.

To add an arrow, click its tail and then its head. On an existing arrow, tail then head removes it, and head then tail reverses it. The readout scores your graph.

**Find the single edge that lowers BIC the most.**`,
      widget: c => ({
        type: 'dag',
        params: {
          graph: { nodes: c.nodes, edges: [] }, pos: c.dagPos, mode: 'edit', height: 250,
          out: (st, info) => ({ bic: c.bicOf(info.original.edges), drawn: info.original.edges.map(e => e.slice()) }),
          readout: (st, info) => { const es = info.original.edges, b = c.bicOf(es); return md`${es.length} edge${es.length === 1 ? '' : 's'}. **BIC ${fmt(b, 2)}**, which is ${fmt(Math.abs(b - c.bEmpty), 2)} ${b <= c.bEmpty ? 'below' : 'above'} the empty graph.`; },
        },
      }),
      check: (c, w) => (w.drawn.length !== 1 ? { ok: false, msg: md`Leave exactly one edge in the graph.` } : w.bic < c.bestFirst + 1e-6 ? true : { ok: false, msg: md`${arrow(w.drawn[0])} lowers BIC by ${fmt(c.bEmpty - w.bic, 2)}. Another pair does better.` }),
      solution: () => ({ edges: [['R', 'S']] }),
      wrongExample: () => ({ edges: [['P', 'R']] }),
      hints: [md`Try each of the six pairs. The edge that helps most joins the two most strongly related variables.`, md`It is the pair $R$, $S$.`],
      feedback: {
        right: c => md`
An edge between $R$ and $S$ lowers BIC by ${fmt(c.pairDrops[0].drop, 2)}, to ${fmt(c.bestFirst, 2)}. The next best pair (${c.pairDrops[1].pair}) lowers it by ${fmt(c.pairDrops[1].drop, 2)}.

Now reverse your edge and read the score again: $R \rightarrow S$ and $S \rightarrow R$ give **exactly the same BIC**. They are equivalent graphs, so the score has no opinion on which one to add.`,
        wrong: md`Not yet.`,
      },
    },
    {
      kind: 'interact', phase: 'practice', id: 'ges-two-runs',
      title: 'Two runs of the same greedy search',
      body: md`
A greedy search over DAGs, scored with BIC, on data simulated from $P \rightarrow R \leftarrow Q$, $R \rightarrow S$. Its first move is an edge between $R$ and $S$, and both directions score the same, so the tie is broken arbitrarily. From there it keeps adding the best edge, then tries removals.

Step through the run that starts with $R \rightarrow S$. Then **switch the first move to $S \rightarrow R$ and step that run to the point where the search stops.**`,
      widget: c => ({
        type: 'fnplot',
        params: {
          ...PLOT,
          controls: [{ id: 'tie', label: 'first move', options: TIES, value: TIES[0] }, { id: 'move', label: 'move', type: 'stepper', min: 0, max: 4, value: 0, interval: 1600 }],
          view: s => {
            const run = c.runs[s.tie], last = run.trace.length - 1, i = Math.min(s.move, last), t = run.trace[i], atEnd = s.move >= last;
            const gr = drawGraph(c.pos, c.nodes, t.edges.map(([a, b], j) => ({ a, b, directed: true, ...(i > 0 && j === t.edges.length - 1 ? { color: 0, width: 3 } : {}) })));
            const lines = run.trace.slice(0, i + 1).map((r, j) => ({ x: 380, y: 215 - 24 * j, text: `${r.phase === 'start' ? 'empty graph' : `${r.phase === 'add' ? 'add' : 'remove'} ${arrow(r.edge)}`}:  BIC ${r.bic.toFixed(1)}` }));
            lines.push({ x: 380, y: 60, text: `true graph:  BIC ${c.bTrue.toFixed(1)}` }, { x: 380, y: 36, text: `this graph is ${(t.bic - c.bTrue).toFixed(1)} above it` });
            let text = i === 0 ? md`**Start.** No edges.` : md`**Move ${i}: add ${arrow(t.edge)}.**${t.tied.length ? ` Tied with ${t.tied.map(arrow).join(', ')}.` : ` It beats the next option${t.runnerUp ? ` (${arrow(t.runnerUp.edge)}) by ${fmt(t.runnerUp.bic - t.bic, 1)}` : ''}.`}`;
            if (atEnd) text += md` **The search stops here.** No addition lowers BIC, and in the backward phase the cheapest removal would raise it by ${fmt(run.minRemovalCost, 1)}, so nothing is removed. Final graph: ${run.G.edges.length} edges, and its CPDAG is at structural Hamming distance **${run.shd}** from the true CPDAG.`;
            return { ...BOX, segments: gr.segments, points: gr.points, texts: [...gr.texts, ...lines], readout: text, out: { atEnd, shd: run.shd } };
          },
        },
      }),
      check: (c, w) => (w.tie !== TIES[1] ? { ok: false, msg: md`Set the first move to ${TIES[1]}.` } : w.atEnd ? true : { ok: false, msg: md`Keep stepping until the readout says the search stops.` }),
      solution: () => ({ tie: TIES[1], move: 4 }),
      hints: [md`Choose S → R as the first move, then press the forward button until no move is left.`],
      feedback: {
        right: c => md`
Starting with $R \rightarrow S$, the search ends on the true graph. Starting with $S \rightarrow R$, it ends on a graph with ${c.runs[TIES[1]].G.edges.length} edges and a BIC ${fmt(c.runs[TIES[1]].bic - c.bTrue, 2)} worse.

With $S \rightarrow R$ in place, adding $P \rightarrow R$ would make $R$ a collider between $P$ and $S$, which wrongly says they are independent. So the search prefers $R \rightarrow P$, then $R \rightarrow Q$. Now $R$ is a common cause of $P$ and $Q$, and the graph can only explain their true pattern (independent, but dependent given $R$) with an extra edge between them.

The lucky run was lucky twice: its second move was also a tie. Following every tied option, ${c.nGood} of the ${c.nEnds} possible tie-breaking sequences reach the true graph.`,
        wrong: md`Not yet.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'ges-local-optimum',
      title: 'Why it stopped',
      body: c => md`
A greedy search over DAGs, scored with BIC (lower is better), ended on $S \rightarrow R$, $R \rightarrow P$, $R \rightarrow Q$ plus an edge between $P$ and $Q$: four edges, BIC ${fmt(c.runs[TIES[1]].bic, 2)}. The graph that generated the data, $P \rightarrow R \leftarrow Q$, $R \rightarrow S$, has three edges and BIC ${fmt(c.bTrue, 2)}.

No single addition lowers the score of the four-edge graph, and removing any single edge raises it by at least ${fmt(c.runs[TIES[1]].minRemovalCost, 1)}. Why did the search stop on the worse graph?`,
      options: [
        { text: 'It is a local optimum: no single addition or removal improves the score, and reaching the true graph needs several edges changed at once', correct: true, why: md`Greedy search only compares neighbours. Every neighbouring graph scores worse, even though a better graph exists a few moves away. Each of the four edges is needed *given the directions already chosen*.` },
        { text: 'The data set is too small for BIC to prefer the true graph', misconception: 'greedy-finds-global', why: c => md`BIC does prefer the true graph here: it has the lowest score of all ${c.nDags} DAGs on four variables. The search failed, not the score.` },
        { text: 'The four-edge graph is Markov equivalent to the true graph', misconception: 'slip', why: md`Equivalent graphs would have the same BIC and the same number of edges. These differ in both.` },
        { text: 'The backward phase had not run yet; it would have turned S → R around', misconception: 'backward-phase-reverses', why: md`The backward phase did run. It can only remove edges, not reverse them, and every removal made the score worse.` },
      ],
      hints: [md`Separate two things: which graph the score likes best, and which graphs the search can reach one step at a time.`],
    },
    {
      kind: 'choice', phase: 'practice', id: 'ges-equivalence-states',
      title: 'What real GES does differently',
      body: md`
A greedy search that moves between individual DAGs can get stuck, because its first move forces an arbitrary choice between $R \rightarrow S$ and $S \rightarrow R$, which have the same BIC. Real GES, called below with gCastle, does not move between individual DAGs.

Given that, what does the "equivalence" in greedy **equivalence** search refer to?`,
      widget: { type: 'code', params: { file: 'c26-ges-gcastle.py', caption: 'gCastle GES (Molak, chapter 13)', highlight: [4, 5] } },
      options: [
        { text: 'Each state of the search is a whole equivalence class, so R → S and S → R are one state and the tie never has to be broken', correct: true, why: md`GES moves between CPDAGs. Adding "an edge between $R$ and $S$" is one move, with no direction committed until the data force one (as a collider does). Its result is a CPDAG too.` },
        { text: 'It uses a score that gives equivalent graphs different values, to break the tie correctly', misconception: 'score-prefers-true-direction', why: md`For linear models with normal noise that is not possible with a score built on the likelihood: equivalent graphs fit identically. Telling them apart needs other information, which is the subject of the next lesson.` },
        { text: 'It scores every graph in every equivalence class', misconception: 'slip', why: md`That would be exhaustive search. GES is still greedy and still only looks at neighbouring states.` },
      ],
      hints: [md`The trouble started when the search had to commit to a direction that the score could not distinguish.`],
    },
    {
      kind: 'choice', phase: 'transfer', id: 'ges-reading-output',
      title: 'Reading a GES result',
      body: c => md`
An analyst runs GES with the BIC criterion on ${c.transfer.n} customer records with four columns: discount offered, visits to the shop, basket size and loyalty-card membership. Nobody was assigned a discount at random. The output has three arrows and one undirected edge, between visits and membership.

A colleague says: "It has the lowest BIC, so this is the causal graph. Rerun with a stricter significance level to settle the last edge."

Which reply is sound?`,
      options: [
        { text: 'The output estimates an equivalence class. The undirected edge is one that no likelihood score can orient, and the arrows are trustworthy only if there are no hidden common causes, faithfulness holds and the greedy search on this finite sample found the right class', correct: true, why: md`Score equivalence means both directions of that edge fit identically. And a lowest score is a statement about fit to observational data, under the method's assumptions, on one sample.` },
        { text: 'Agreed: the graph with the lowest BIC is the true causal graph', misconception: 'graph-from-data-unique', why: md`Several graphs share that lowest BIC (the whole equivalence class), and BIC ranks fit to observational data. A hidden common cause of two columns would still produce a well-fitting graph with a wrong arrow.` },
        { text: 'A stricter significance level will orient the last edge', misconception: 'ges-has-alpha', why: md`GES has no significance level: it compares scores, it does not run tests. And no setting can help, because the two directions have exactly the same score.` },
        { text: 'The undirected edge shows that visits and membership are not causally related', misconception: 'slip', why: md`An edge of either kind says the two are directly related. Undirected means the direction is not identified.` },
      ],
      hints: [md`What did the four scores of the two chains, the fork and the collider show?`],
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-ges',
      title: 'From memory',
      body: md`Without looking back: what are the two parts of the BIC of a graph, what does a search that minimises it return, and why does GES search over equivalence classes instead of single DAGs?`,
      model: md`
BIC is a fit term, $-2 \log L$, plus a penalty of $\ln n$ per fitted parameter. Lower is better: a true edge buys much more fit than it costs, a false edge usually does not.

Markov equivalent graphs get the same BIC (for linear models with normal noise), so the search can return only an equivalence class, a CPDAG, and only under faithfulness and no hidden common causes.

There are too many graphs to score them all, so the search is greedy: add edges while the score improves, then remove them. Over single DAGs, an arbitrary choice between equally scored directions can trap the search in a local optimum. Treating a whole class as one state avoids making that choice.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: c => md`
- A score rates a whole graph: **BIC** $= -2 \log L + k \ln n$, fit plus a price per parameter. Lower is better.
- A false edge buys almost no fit and still pays $\ln n$. A true edge buys far more fit than it costs.
- Markov equivalent graphs get **the same BIC** for linear models with normal noise, so a score identifies a class and returns a CPDAG.
- There are too many graphs to score them all (${c.nDags} for 4 variables), so the search is **greedy**: a forward phase that adds edges, then a backward phase that removes them. Over single DAGs it can be trapped by an arbitrary direction.
- Real **GES** searches over equivalence classes. Under faithfulness and no hidden common causes it reaches the true class as the sample grows without limit. On a finite sample it can be wrong, and a lower BIC never confirms a direction.

Next: using the shape of the noise to orient the edges that PC and GES must leave open.`,
    },
  ],
};
