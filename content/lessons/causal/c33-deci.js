import { md, fmt, num, pct, renderMd } from '../../../app/runtime/md.js';

const N = ['X', 'Y', 'Z'];
const ROWS_HOOK = 20;      // rows used for the uncertain posterior
const ROWS_ALL = 400;      // rows used for training and for the minimality check
const LAM = 6;             // sparsity weight lambda (in log-probability units per unit of S(A))
const HEAT = { rows: N.map(k => `from ${k}`), cols: N.map(k => `to ${k}`), diverging: false, clip: [0, 1], cellText: true, cellHeight: 34 };

export default {
  id: 'c33-deci',
  title: 'Learning a distribution over graphs: DECI',
  track: 'causal',
  minutes: 14,
  question: 'With few rows, several graphs explain the data almost equally well. What does a method gain by keeping a probability for every graph instead of returning one, and how do expert knowledge and effect estimates fit into the same model?',
  summary: 'Read a posterior over graphs and its edge probabilities, compute the sparsity score and an expert-knowledge penalty, explain how the DAG-ness penalty is tightened during training, and average an effect over uncertain graphs.',
  prereqs: ['c32-notears', 'c07-assumptions-graph'],
  sources: [
    { book: 'molak', chapter: 14, section: 'Advanced causal discovery with deep learning' },
    { book: 'molak', chapter: 13, section: 'Minimalism is a virtue' },
    { note: '14 - Causal Discovery - Advanced Deep Learning and Beyond' },
    { text: 'The data are a seeded simulation (X → Y → Z, non-linear, Gaussian noise). The posterior is computed exactly over all 25 DAGs, with cubic regressions standing in for DECI\'s neural networks; the training run is a small mean-field version of DECI\'s variational fit.' },
  ],
  misconceptions: {
    'best-graph-is-certain': 'Treating the single highest-scoring graph as if it carried all the probability',
    'likelihood-finds-minimal-graph': 'Expecting the best-fitting graph to be the sparsest one that explains the data, without any penalty for extra edges',
    'early-cycles-mean-failure': 'Reading cycles early in training as a failed fit, when the penalty on them is deliberately weak at first',
    'expert-prior-is-hard-constraint': 'Treating expert knowledge in DECI as a rule the model must obey, regardless of the confidence and scale given to it',
    'flexible-model-absorbs-confounder': 'Expecting a flexible or neural model to make up for a confounder that was never measured',
    'condition-on-best-graph': 'Estimating an effect from the best graph alone, ignoring the probability on the other graphs',
  },

  setup({ E }) {
    // ---- The simulated world: X -> Y -> Z, non-linear, additive Gaussian noise.
    const world = E.scm.scm({
      X: { f: (_, u) => u },
      Y: { parents: ['X'], f: (p, u) => 1.5 * Math.tanh(1.5 * p.X) + u, noise: r => r.normal(0, 0.5) },
      Z: { parents: ['Y'], f: (p, u) => 0.6 * p.Y * p.Y - 0.6 + u, noise: r => r.normal(0, 0.5) },
    });
    const full = world.simulate(ROWS_ALL, 'c33-world');
    const trueAte = world.ate('X', 'Z', 1, 0, 20000, 'c33-true-ate');

    // Each variable is regressed on cubic features of its parents; Gaussian noise with the fitted variance.
    const feats = v => [v, v.map(x => x * x), v.map(x => x * x * x)];
    const fitNode = (d, y, ps) => {
      const n = d[y].length;
      if (!ps.length) {
        const m = E.summary.mean(d[y]), rss = d[y].reduce((s, v) => s + (v - m) ** 2, 0);
        return { ps, beta: [m], sigma: Math.sqrt(rss / n), ll: -n / 2 * (Math.log(2 * Math.PI * rss / n) + 1) };
      }
      const f = E.fit.olsCols(ps.flatMap(p => feats(d[p])), d[y]);
      return { ps, beta: f.beta, sigma: Math.sqrt(f.rss / n), ll: -n / 2 * (Math.log(2 * Math.PI * f.rss / n) + 1) };
    };
    const predict = (fit, v) => fit.ps.reduce((s, p, k) => s + fit.beta[1 + 3 * k] * v[p] + fit.beta[2 + 3 * k] * v[p] ** 2 + fit.beta[3 + 3 * k] * v[p] ** 3, fit.beta[0]);

    // All 64 adjacency matrices on three nodes (6 off-diagonal entries), and the 25 DAGs among them.
    const pairs = [];
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) if (i !== j) pairs.push([i, j]);
    const mats = Array.from({ length: 64 }, (_, m) => { const A = [[0, 0, 0], [0, 0, 0], [0, 0, 0]]; pairs.forEach(([i, j], k) => { if ((m >> k) & 1) A[i][j] = 1; }); return A; });
    const Rof = A => Math.max(0, E.linalg.trace(E.linalg.expm(A.map(r => r.map(v => v * v)))) - A.length);
    const Sof = A => E.linalg.frobenius(A) ** 2;
    const RR = mats.map(Rof), SS = mats.map(Sof);
    const dagIdx = mats.map((_, m) => m).filter(m => RR[m] < 1e-12);
    const text = A => { const e = pairs.filter(([i, j]) => A[i][j]).map(([i, j]) => `${N[i]} → ${N[j]}`); return e.length ? e.join(', ') : 'no arrows'; };
    const parentsOf = (A, j) => N.filter((_, i) => A[i][j]);
    const order = A => { const out = [], left = [0, 1, 2]; while (left.length) { const k = left.findIndex(j => left.every(i => !A[i][j] || i === j)); out.push(left.splice(k, 1)[0]); } return out; };
    const ancestorXZ = A => A[0][2] === 1 || (A[0][1] === 1 && A[1][2] === 1);

    const scorer = d => {
      const cache = {};
      const node = (A, j) => { const ps = parentsOf(A, j), key = `${j}:${ps}`; return (cache[key] ??= fitNode(d, N[j], ps)); };
      return { ll: A => N.reduce((s, _, j) => s + node(A, j).ll, 0), node };
    };
    const slice = n => Object.fromEntries(N.map(k => [k, full[k].slice(0, n)]));
    const normalise = lp => { const mx = Math.max(...lp), w = lp.map(v => Math.exp(v - mx)), s = w.reduce((a, b) => a + b, 0); return w.map(v => v / s); };
    // Exact posterior over the 25 DAGs: likelihood x exp(-lambda S(A)) x optional expert prior.
    const posteriorFrom = (lls, logPrior = () => 0) => {
      const p = normalise(dagIdx.map((m, k) => lls[k] - LAM * SS[m] + logPrior(mats[m])));
      const marg = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
      dagIdx.forEach((m, k) => pairs.forEach(([i, j]) => { marg[i][j] += p[k] * mats[m][i][j]; }));
      const ranked = dagIdx.map((m, k) => ({ m, p: p[k], A: mats[m], text: text(mats[m]) })).sort((a, b) => b.p - a.p);
      return { p, marg, ranked, top: ranked[0] };
    };
    const llsAt = n => { const sc = scorer(slice(n)); return dagIdx.map(m => sc.ll(mats[m])); };

    // Explore: posterior for 20, 30, ..., 200 rows.
    const sizes = Array.from({ length: 19 }, (_, i) => 20 + 10 * i);
    const posts = Object.fromEntries(sizes.map(n => [n, posteriorFrom(llsAt(n))]));
    const first90 = sizes.find(n => posts[n].top.p >= 0.9);
    const hook = posts[ROWS_HOOK];
    const trueText = 'X → Y, Y → Z';

    // Expert knowledge on the uncertain 20-row posterior: "X -> Y exists" (and optionally "Y -> X does not").
    const ll20 = llsAt(ROWS_HOOK);
    const expertLogPrior = s => A => -s.scale * s.conf * (Math.abs(A[0][1] - 1) + (s.both ? Math.abs(A[1][0] - 0) : 0));
    const expertPost = s => posteriorFrom(ll20, expertLogPrior(s));
    const expStart = { conf: 0.6, scale: 0, both: false };
    const expNeed = both => { for (let sc = 0; sc <= 10.0001; sc += 0.5) { if (expertPost({ conf: 0.6, scale: sc, both }).marg[0][1] >= 0.95) return sc; } return null; };
    const needOne = expNeed(false), needBoth = expNeed(true);

    // Practice: an expert penalty by hand.
    const pen = { cXY: 0.8, cYX: 0.5, scale: 5 };
    pen.value = pen.scale * (pen.cXY * 1 + pen.cYX * 1);       // the graph Y -> X, Y -> Z contradicts both statements
    pen.factor = Math.exp(-pen.value);

    // Minimality: without a sparsity penalty the best-fitting DAG is a complete one.
    const scAll = scorer(slice(ROWS_ALL)), llAll = dagIdx.map(m => scAll.ll(mats[m]));
    const mlBest = dagIdx[llAll.indexOf(Math.max(...llAll))];
    const mTrue = dagIdx.find(m => text(mats[m]) === trueText), mPlus = dagIdx.find(m => text(mats[m]) === 'X → Y, X → Z, Y → Z');
    const gain = scAll.ll(mats[mPlus]) - scAll.ll(mats[mTrue]);
    const post400 = posteriorFrom(llAll);

    // Effects from the fitted models: E[Z | do(X = 1)] - E[Z | do(X = 0)] in each graph, then averaged over the posterior.
    const ateIn = (sc, A, M = 4000, seed = 'c33-ate') => {
      if (!ancestorXZ(A)) return 0;
      const rng = new E.RNG(seed), ord = order(A), fits = N.map((_, j) => sc.node(A, j));
      let tot = 0;
      for (let r = 0; r < M; r++) {
        const u = N.map(() => rng.normal());
        const run = x => { const v = {}; for (const j of ord) v[N[j]] = j === 0 ? x : predict(fits[j], v) + fits[j].sigma * u[j]; return v.Z; };
        tot += run(1) - run(0);
      }
      return tot / M;
    };
    const sc20 = scorer(slice(ROWS_HOOK));
    const top3 = hook.ranked.slice(0, 3).map(g => ({ ...g, ate: ateIn(sc20, g.A) }));
    const top3Avg = top3.reduce((s, g) => s + g.p * g.ate, 0);
    const restP = 1 - top3.reduce((s, g) => s + g.p, 0);
    const avgAll20 = hook.ranked.reduce((s, g) => s + g.p * ateIn(sc20, g.A, 1500), 0);
    const avg400 = post400.ranked.filter(g => g.p > 1e-4).reduce((s, g) => s + g.p * ateIn(scAll, g.A, 1500), 0);

    // ---- A small DECI-style fit on all 400 rows: one probability per matrix entry (mean field),
    // loss = E_q[-log p(D|A) + lambda S(A) + alpha R(A) + rho R(A)^2] - H(q), expectations exact over the 64 matrices,
    // Adam steps on the logits, alpha and rho raised by the augmented Lagrangian schedule after each round.
    const base = mats.map(A => scAll.ll(A) - LAM * Sof(A));   // for a cyclic A this is a pseudo-likelihood: each node from its parents
    const sig = x => 1 / (1 + Math.exp(-x));
    const th = new Array(6).fill(0), mA = new Array(6).fill(0), vA = new Array(6).fill(0);
    let alpha = 0, rho = 1, t = 0;
    const qOf = () => { const p = th.map(sig); return mats.map((_, m) => p.reduce((s, pk, k) => s * (((m >> k) & 1) ? pk : 1 - pk), 1)); };
    const frames = [];
    const snap = () => {
      const p = th.map(sig), q = qOf();
      let ER = 0, PC = 0;
      q.forEach((w, m) => { ER += w * RR[m]; if (RR[m] > 1e-12) PC += w; });
      const P = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
      pairs.forEach(([i, j], k) => { P[i][j] = p[k]; });
      frames.push({ P, ER, PC, alpha, rho });
    };
    snap();
    for (let o = 0; o < 10; o++) {
      for (let k = 0; k < 40; k++) {
        const p = th.map(sig), q = qOf();
        const f = mats.map((_, m) => -base[m] + alpha * RR[m] + rho * RR[m] ** 2);
        const Ef = q.reduce((s, w, m) => s + w * f[m], 0);
        const g = p.map((pk, kk) => q.reduce((s, w, m) => s + w * (f[m] - Ef) * ((((m >> kk) & 1)) - pk), 0) + th[kk] * pk * (1 - pk));
        t++;
        for (let kk = 0; kk < 6; kk++) {
          mA[kk] = 0.9 * mA[kk] + 0.1 * g[kk]; vA[kk] = 0.999 * vA[kk] + 0.001 * g[kk] ** 2;
          th[kk] -= 0.15 * (mA[kk] / (1 - 0.9 ** t)) / (Math.sqrt(vA[kk] / (1 - 0.999 ** t)) + 1e-8);
        }
        if (k % 8 === 7) snap();
      }
      const ER = frames[frames.length - 1].ER;
      alpha += rho * ER; rho = Math.min(1e4, rho * 3);
    }
    const PCs = frames.map(f => f.PC), peak = PCs.indexOf(Math.max(...PCs));
    const below = frames.findIndex((f, i) => i > peak && f.PC < 0.05);
    const last = frames[frames.length - 1];
    const lastText = text(last.P.map(r => r.map(v => (v > 0.5 ? 1 : 0))));

    // ---- Transfer: a hidden common cause U of X and Z, nothing else.
    const hid = E.scm.scm({
      U: { f: (_, u) => u },
      X: { parents: ['U'], f: (p, u) => p.U + u, noise: r => r.normal(0, 0.5) },
      Z: { parents: ['U'], f: (p, u) => 1.5 * Math.tanh(p.U) + u, noise: r => r.normal(0, 0.5) },
    }).simulate(ROWS_ALL, 'c33-hidden');
    const dh = { X: hid.X, Z: hid.Z };
    const llNone = fitNode(dh, 'X', []).ll + fitNode(dh, 'Z', []).ll;
    const fXZ = fitNode(dh, 'Z', ['X']), llXZ = fitNode(dh, 'X', []).ll + fXZ.ll - LAM;
    const llZX = fitNode(dh, 'Z', []).ll + fitNode(dh, 'X', ['Z']).ll - LAM;
    const hp = normalise([llNone, llXZ, llZX]);
    const ateXZ = predict(fXZ, { X: 1 }) - predict(fXZ, { X: 0 });
    const hidden = { pNone: hp[0], pXZ: hp[1], pZX: hp[2], ate: ateXZ, avg: hp[1] * ateXZ, n: ROWS_ALL };

    return {
      N, sizes, posts, first90, hook, trueText, trueAte, nHook: ROWS_HOOK, nAll: ROWS_ALL, lam: LAM, nDags: dagIdx.length,
      expertPost, expStart, needOne, needBoth, pen,
      mlBest: text(mats[mlBest]), mlEdges: Math.round(SS[mlBest]), gain, post400,
      top3, top3Avg, restP, avgAll20, avg400,
      frames, nFrames: frames.length, peak, below, last, lastText,
      hidden,
      ex: { A: [[0, 0.9, 0.1], [0, 0, 0.8], [0, 0, 0]], S: Sof([[0, 0.9, 0.1], [0, 0, 0.8], [0, 0, 0]]), Sbin: Math.round(Sof([[0, 1, 0], [0, 0, 1], [0, 0, 0]])) },
      pr: { A: [[0, 0.7, 0], [0.3, 0, 1], [0.4, 0, 0]], S: Sof([[0, 0.7, 0], [0.3, 0, 1], [0.4, 0, 0]]) },
    };
  },

  claims: [
    c => c.nDags === 25,
    // Few rows: the posterior is split; the best graph is the true one but holds about half.
    c => c.hook.top.text === c.trueText && c.hook.top.p > 0.3 && c.hook.top.p < 0.6,
    c => c.hook.ranked[1].p > 0.2 && !c.hook.ranked[1].A[0][1],             // runner-up reverses X -> Y
    c => Math.abs(c.hook.marg[0][1] - 0.5) < 0.12,                          // P(X -> Y) is close to a coin flip
    c => c.first90 > c.nHook && c.first90 <= 60 && c.posts[c.first90].top.text === c.trueText,
    c => c.post400.top.text === c.trueText && c.post400.top.p > 0.97,
    // Minimality: the best-fitting DAG without the sparsity score has all three edges; the extra edge gains less than lambda.
    c => c.mlEdges === 3 && c.gain > 0 && c.gain < c.lam,
    // Expert knowledge: stating both entries needs a smaller scale than stating one.
    c => c.expertPost(c.expStart).marg[0][1] < 0.95,
    c => c.needOne !== null && c.needBoth !== null && c.needBoth < c.needOne && c.needOne <= 10,
    c => Math.abs(c.pen.value - 6.5) < 1e-12,
    // Effects: the top graph has a positive effect, the next two have none (X is not an ancestor of Z in them).
    c => c.top3[0].ate > 0.5 && c.top3[1].ate === 0 && c.top3[2].ate === 0,
    c => c.restP < 0.05 && Math.abs(c.top3Avg - c.avgAll20) < 0.08,
    c => c.trueAte > 0.9 && c.trueAte < 1.3 && Math.abs(c.avg400 - c.trueAte) < 0.25,
    // Training: starts at p = 0.5 everywhere, mostly cyclic, peaks, then the penalty squeezes cycles out; ends at the true graph.
    c => Math.abs(c.frames[0].PC - 39 / 64) < 1e-12,
    c => c.frames[c.peak].PC > 0.95 && c.peak > 0 && c.below > c.peak && c.frames[c.below].alpha > c.frames[c.peak].alpha,
    c => c.last.PC < 0.01 && c.last.ER < 0.01 && c.lastText === c.trueText,
    c => c.nFrames > 40 && c.nFrames < 60,
    // Hidden confounder: the posterior puts essentially no probability on "no edge", and the average effect is far from 0.
    c => c.hidden.pNone < 0.001 && c.hidden.avg > 0.3,
    // Frobenius examples.
    c => Math.abs(c.ex.S - 1.46) < 1e-9 && c.ex.Sbin === 2 && Math.abs(c.pr.S - 1.74) < 1e-9,
    c => c.frames[c.below].P[1][0] < 0.05 && c.frames[c.below].P[0][1] < 0.6 && c.last.P[0][1] > 0.99,   // both directions dip, then X -> Y returns
  ],

  steps: [
    {
      kind: 'predict', phase: 'hook',
      title: 'One graph, or many?',
      body: c => md`
A simulated world has three variables, $X$, $Y$ and $Z$, linked by curved (non-linear) relations with noise. You have only **${c.nHook} rows**.

A discovery method that returns one graph reports its best guess: ${c.hook.top.text}. It happens to be the graph that generated the data.

Now score every one of the ${c.nDags} possible DAGs instead, and turn the scores into probabilities that add up to 1 (a posterior over graphs). How much of the probability does that best graph get?`,
      options: c => {
        const p = c.hook.top.p;
        const b = [[0.9, 1.01, 'More than 90%: it is the clear winner'], [0.6, 0.9, 'Between 60% and 90%'], [0.3, 0.6, 'Between 30% and 60%'], [0, 0.3, 'Less than 30%']];
        return b.map(([lo, hi, t]) => ({
          text: t, correct: p >= lo && p < hi,
          misconception: lo >= 0.9 ? 'best-graph-is-certain' : undefined,
          why: p >= lo && p < hi ? md`It gets ${pct(p, 0)}. The best graph is only the largest share of a split posterior.` : lo >= 0.9 ? md`It gets ${pct(p, 0)}. Being the best graph does not make it a sure one: with this few rows other graphs fit almost as well.` : p >= hi ? md`It gets more: ${pct(p, 0)}. Of ${c.nDags} graphs, most fit these rows badly and get almost nothing.` : md`It gets less: ${pct(p, 0)}. A graph that reverses one arrow fits these rows almost as well.`,
        }));
      },
      reveal: c => md`
The best graph gets **${pct(c.hook.top.p, 0)}**. The runner-up, ${c.hook.ranked[1].text}, gets ${pct(c.hook.ranked[1].p, 0)}, and it points the arrow between $X$ and $Y$ the other way.

A method that returns one graph shows you the winner and hides how close the race was. The next figure shows the whole posterior, and how it changes with more rows.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'Edge probabilities as the rows grow',
      body: md`
Each cell of the map is the posterior probability of one arrow, from the row variable to the column variable: the total probability of all DAGs that contain it. The readout lists the three most probable whole graphs.

The slider takes more rows from the same simulated world. Watch the cell for $X \rightarrow Y$ and its reverse $Y \rightarrow X$.`,
      widget: c => ({
        type: 'heat',
        params: {
          ...HEAT,
          controls: [{ id: 'n', label: 'rows', min: c.sizes[0], max: c.sizes[c.sizes.length - 1], step: 10, value: c.nHook }],
          values: s => c.posts[s.n].marg,
          readout: s => { const r = c.posts[s.n].ranked; return renderMd(md`With **${s.n}** rows: ${r.slice(0, 3).map(g => `${g.text} (**${pct(g.p, 0)}**)`).join('; ')}.`); },
          out: s => ({ top: c.posts[s.n].top.p }),
        },
      }),
      goal: 'Add rows until one whole graph holds at least 90% of the probability.',
      done: (c, w) => w.top >= 0.9,
      solution: c => ({ n: c.first90 }),
      feedback: {
        right: c => md`
At ${c.first90} rows the graph ${c.posts[c.first90].top.text} holds ${pct(c.posts[c.first90].top.p, 0)}. With ${c.nHook} rows the arrow $X \rightarrow Y$ had probability ${pct(c.hook.marg[0][1], 0)}: close to a coin flip. With ${c.nAll} rows the true graph holds ${pct(c.post400.top.p, 0)}.

The posterior did what a single graph cannot: it said how sure to be, and that changed with the amount of data.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'A posterior over graphs',
      body: c => md`
**DECI** (Deep End-to-end Causal Inference, Geffner and colleagues, 2022) treats the graph as an unknown with a probability distribution, in the Bayesian way:

$$p(G \mid D) \propto p(D \mid G)\, p(G)$$

- $p(D \mid G)$ is the likelihood. Given $G$, each variable is modelled from its parents, in causal order. A model of each variable given the ones before it is called **autoregressive**, and with the order taken from a graph it is a structural causal model. DECI uses neural networks for the functions. The figure used cubic regressions with Gaussian noise.
- $p(G)$ is the prior: a preference for few arrows, and expert knowledge.

For three variables all ${c.nDags} DAGs can be listed, as above. For more variables there are far too many (the NOTEARS lesson counted them), so DECI fits an approximation $q$: one probability for each entry of the adjacency matrix $A$, learned by gradient descent.`,
    },
    {
      kind: 'read', phase: 'name',
      title: 'What DECI minimises',
      body: c => md`
DECI fits $q$ by minimising, averaged over matrices $A$ drawn from $q$,

$$-\log p(D \mid A) + \lambda\,\qb{\mathcal S(A)} + \alpha\,\qa{\mathcal R(A)} + \rho\,\qa{\mathcal R(A)}^2$$

minus the entropy of $q$ (and an expert term, below).

- [[a:$\mathcal R(A)$]] $= \operatorname{tr}(e^{A \circ A}) - d$ is the **DAG-ness score**: the acyclicity measure from NOTEARS, zero exactly for DAGs.
- [[b:$\mathcal S(A)$]] $= \lVert A \rVert_F^2$, the sum of squared entries, is the **sparsity score**. With weight $\lambda$ (${c.lam} here) it is the prior's preference for few arrows.
- $\lambda$ stays fixed. $\alpha$ and $\rho$ start small and are raised round by round by the **augmented Lagrangian** schedule, as in NOTEARS, so early matrices may contain cycles.
- The **entropy** term rewards keeping probability spread over graphs the data cannot tell apart.

The starting values of $\alpha$, $\rho$ and $\lambda$ are hyperparameters, and the book warns they can make or break the result.`,
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example: the sparsity score',
      body: c => md`
During training DECI samples **relaxed** adjacency matrices (the Gumbel-softmax trick): entries between 0 and 1, so that gradients can pass through. Compute $\mathcal S(A) = \lVert A \rVert_F^2$ for this one, rows "from" and columns "to" in the order $X, Y, Z$:

$$A = \begin{pmatrix} 0 & ${c.ex.A[0][1]} & ${c.ex.A[0][2]} \\ 0 & 0 & ${c.ex.A[1][2]} \\ 0 & 0 & 0 \end{pmatrix}$$`,
      lines: [
        md`**The Frobenius norm** is $\lVert A \rVert_F = \sqrt{\sum_{i,j} a_{ij}^2}$. Its square drops the root: $\mathcal S(A) = \sum_{i,j} a_{ij}^2$.`,
        c => md`**Square the non-zero entries:** $${c.ex.A[0][1]}^2 = ${fmt(c.ex.A[0][1] ** 2, 2)}$ for $X \rightarrow Y$, $${c.ex.A[1][2]}^2 = ${fmt(c.ex.A[1][2] ** 2, 2)}$ for $Y \rightarrow Z$, $${c.ex.A[0][2]}^2 = ${fmt(c.ex.A[0][2] ** 2, 2)}$ for $X \rightarrow Z$.`,
        c => md`**Add:** $\mathcal S(A) = ${fmt(c.ex.S, 2)}$.`,
        c => md`**For a 0/1 matrix** every arrow contributes $1^2 = 1$, so $\mathcal S$ counts the arrows: rounding this matrix to $X \rightarrow Y$, $Y \rightarrow Z$ gives $\mathcal S = ${c.ex.Sbin}$. Each arrow then costs $\lambda$ in log-probability, and it must raise the log-likelihood by more than that to be worth keeping.`,
      ],
      ask: md`Why does a penalty on $\lVert A \rVert_F^2$ push the fit towards a **minimal** graph (one with no arrow that could be removed while still fitting the distribution)?`,
      options: [
        { text: 'An arrow that adds nothing to the fit still adds to the score, so the cheapest graph that fits drops it', correct: true, why: md`Minimality says the true graph has no removable arrow. The likelihood cannot detect a removable arrow (it never gets worse when one is added), but the sparsity score charges for it. The book calls this a heuristic push towards minimality, not a guarantee.` },
        { text: 'Squaring makes the score zero for every DAG', misconception: 'slip', why: md`That is the DAG-ness score $\mathcal R$. $\mathcal S$ is positive for any graph with an arrow, DAG or not.` },
        { text: 'The likelihood already prefers minimal graphs; the penalty only speeds the optimiser up', misconception: 'likelihood-finds-minimal-graph', why: md`The likelihood of a model with an extra parent is never lower, because the extra coefficient can be fitted to (nearly) zero. Without a penalty the best fit has every arrow a DAG allows.` },
      ],
    },
    {
      kind: 'numeric', phase: 'practice', id: 'sparsity-score', support: true,
      title: 'Your turn: a matrix with a cycle',
      body: c => md`
A relaxed adjacency matrix from early in training, rows "from" and columns "to" in the order $X, Y, Z$:

$$A = \begin{pmatrix} 0 & ${c.pr.A[0][1]} & 0 \\ ${c.pr.A[1][0]} & 0 & ${c.pr.A[1][2]} \\ ${c.pr.A[2][0]} & 0 & 0 \end{pmatrix}$$

The sparsity score is $\mathcal S(A) = \lVert A \rVert_F^2 = \sum_{i,j} a_{ij}^2$. What is it?`,
      answer: c => ({ value: c.pr.S, tol: 0.006 }),
      digits: 2,
      hints: [md`Square each of the four non-zero entries.`, c => md`$${c.pr.A[0][1]}^2 + ${c.pr.A[1][0]}^2 + ${c.pr.A[1][2]}^2 + ${c.pr.A[2][0]}^2$.`],
      feedback: {
        right: c => md`$\mathcal S(A) = ${fmt(c.pr.S, 2)}$. Note what it ignores: this matrix has cycles ($X \rightarrow Y \rightarrow X$ and $X \rightarrow Y \rightarrow Z \rightarrow X$), and $\mathcal S$ does not care. Cycles are the job of the DAG-ness score $\mathcal R(A)$. Squaring also makes small entries cheap: the $${c.pr.A[1][0]}$ costs only ${fmt(c.pr.A[1][0] ** 2, 2)}.`,
        wrong: c => md`Square, then add: ${[c.pr.A[0][1], c.pr.A[1][0], c.pr.A[1][2], c.pr.A[2][0]].map(v => fmt(v * v, 2)).join(' + ')} = ${fmt(c.pr.S, 2)}.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'minimality-without-penalty',
      title: 'Drop the sparsity score',
      body: c => md`
${c.nAll} simulated rows from the world $X \rightarrow Y \rightarrow Z$ (non-linear, Gaussian noise). Every DAG on the three variables is scored by its log-likelihood alone, with $\lambda = 0$. Adding the arrow $X \rightarrow Z$ to the true graph raises the log-likelihood by ${fmt(c.gain, 2)}.

Which DAG has the highest log-likelihood, and what does that say?`,
      options: [
        { text: c => `${c.mlBest}: a graph with every possible arrow. Likelihood alone cannot pick the minimal graph; the sparsity score (λ = ${c.lam} per arrow here, more than the gain of ${fmt(c.gain, 2)}) is what removes X → Z`, correct: true, why: md`Adding a parent never lowers the fitted likelihood, so a complete DAG always fits at least as well as any of its subgraphs. The minimality assumption says the true graph has no removable arrow; the sparsity score is how DECI acts on that assumption.` },
        { text: c => `${c.trueText}: the true graph fits best, because the extra arrow is not real`, misconception: 'likelihood-finds-minimal-graph', why: c => md`The extra arrow still improves the fit a little (by ${fmt(c.gain, 2)}), by fitting noise. The likelihood has no way to know the arrow is not real.` },
        { text: 'No DAG wins: with λ = 0 the scores are all equal', misconception: 'slip', why: md`They differ. Graphs that leave out a real arrow fit much worse, and graphs with extra arrows fit slightly better.` },
      ],
      hints: [md`Can adding a parent to a regression ever make the fitted residuals larger?`],
    },
    {
      kind: 'interact', phase: 'practice', id: 'deci-training-cycles',
      title: 'Watch the cycles go',
      body: c => md`
A small DECI-style fit on all ${c.nAll} rows. Each cell is $q$'s probability for one arrow; all start at 0.5. For a matrix with cycles the likelihood just predicts each variable from its parents, so cycles fit well and only the DAG-ness penalty removes them. The readout gives the probability that a matrix drawn from $q$ has a cycle, and the current $\alpha$ and $\rho$.

**Step to the first frame after the peak where the probability of a cycle has fallen below 5%.**`,
      widget: c => ({
        type: 'heat',
        params: {
          ...HEAT,
          controls: [{ id: 'k', label: 'training step', type: 'stepper', min: 0, max: c.nFrames - 1, value: 0, interval: 220 }],
          values: s => c.frames[s.k].P,
          readout: s => { const f = c.frames[s.k]; return renderMd(md`Step ${s.k} of ${c.nFrames - 1}: P(cycle) **${num(f.PC, 3)}**, expected $\mathcal R$ **${num(f.ER, 3)}**, $\alpha$ = ${num(f.alpha, 1)}, $\rho$ = ${num(f.rho, 0)}.`); },
          out: s => ({ pc: c.frames[s.k].PC }),
        },
      }),
      check: (c, w) => (w.k === c.below ? true : { ok: false, msg: w.k < c.below ? md`At step ${w.k} the probability of a cycle is ${fmt(w.pc, 3)}. Keep stepping.` : md`At step ${w.k} it is ${fmt(w.pc, 3)}, but it fell below 0.05 earlier. Step back.` }),
      solution: c => ({ k: c.below }),
      hints: [md`Press Play and pause when the cells for $Y \rightarrow X$ start to change, then use the single-step arrows.`, c => md`It happens after $\alpha$ passes ${num(c.frames[c.peak].alpha, 0)}.`],
      feedback: {
        right: c => md`
For most of the run $q$ is almost sure of **both** $X \rightarrow Y$ and $Y \rightarrow X$ (P(cycle) peaks at ${fmt(c.frames[c.peak].PC, 3)}): each helps predict the other. Only once $\alpha$ and $\rho$ have grown does the cycle break. At this frame $Y \rightarrow X$ is down to ${fmt(c.frames[c.below].P[1][0], 2)}, and $X \rightarrow Y$ has dipped to ${fmt(c.frames[c.below].P[0][1], 2)} on the way; it recovers as training goes on. The fit ends at ${c.lastText}, the true graph, with P(cycle) ${fmt(c.last.PC, 4)}.

Early cycles are the design, not a failure: a weak penalty at first lets the fit explore before it is forced onto DAGs.`,
        wrong: md`Read P(cycle) in the line under the map.`,
      },
    },
    {
      kind: 'interact', phase: 'practice', id: 'expert-confidence-scale',
      title: 'Add expert knowledge',
      body: c => md`
Back to ${c.nHook} rows, where $X \rightarrow Y$ has probability ${pct(c.hook.marg[0][1], 0)}. An expert says $X$ causes $Y$, with **confidence** 0.6. DECI takes knowledge as three matrices plus a number:

- an **expert matrix**: 1 where an arrow is believed to exist, 0 where it is believed absent;
- a **relevance mask**: 1 for the entries the expert has an opinion on;
- a **confidence matrix**: 0 to 1 for each relevant entry;
- a **scale**: how heavily the expert term counts in the loss.

In this lesson's simple version, a graph loses scale × confidence in log-prior for each relevant entry it contradicts. **Raise the posterior probability of $X \rightarrow Y$ to at least 0.95.**`,
      widget: c => ({
        type: 'heat',
        params: {
          ...HEAT,
          controls: [
            { id: 'conf', label: 'confidence', min: 0, max: 1, step: 0.05, value: c.expStart.conf },
            { id: 'scale', label: 'scale', min: 0, max: 10, step: 0.5, value: c.expStart.scale },
            { id: 'both', label: 'also state Y → X is absent (mask that entry too)', type: 'toggle', value: c.expStart.both },
          ],
          values: s => c.expertPost(s).marg,
          readout: s => { const p = c.expertPost(s); return renderMd(md`P(X → Y) **${num(p.marg[0][1], 3)}**. Penalty per contradicted entry: **${num(s.scale * s.conf, 2)}**. Most probable graph: ${p.top.text} (${pct(p.top.p, 0)}).`); },
          out: s => ({ pxy: c.expertPost(s).marg[0][1] }),
        },
      }),
      check: (c, w) => (w.pxy >= 0.95 ? true : { ok: false, msg: md`P(X → Y) is ${fmt(w.pxy, 3)}. The prior is not yet strong enough to outweigh what ${c.nHook} rows say.` }),
      solution: c => ({ conf: 0.6, scale: c.needBoth, both: true }),
      hints: [md`With scale 0 the expert term counts for nothing, whatever the confidence.`, c => md`At confidence 0.6, a scale of ${c.needOne} is enough with one statement; masking $Y \rightarrow X$ too needs only ${c.needBoth}.`],
      feedback: {
        right: c => md`
Confidence and scale multiply: the expert term is a prior, as strong as you set it, not a rule. At confidence 0.6 a scale of ${c.needOne} does it with one statement, ${c.needBoth} with both. Stating both helps because every graph with $Y \rightarrow X$ then contradicts two entries. Molak gives this tip too (state $i \rightarrow j$ and the absence of $j \rightarrow i$), saying it seemed to help the fit converge, without having tested it systematically.

A confident expert can also be wrong, and a large scale will then push the posterior just as firmly in the wrong direction.`,
        wrong: md`Not yet.`,
      },
    },
    {
      kind: 'numeric', phase: 'practice', id: 'expert-penalty-by-hand',
      title: 'An expert penalty by hand',
      body: c => md`
Expert knowledge for three variables: the expert matrix has a 1 for $X \rightarrow Y$ and a 0 for $Y \rightarrow X$. The relevance mask marks both entries. The confidence matrix holds ${c.pen.cXY} for $X \rightarrow Y$ and ${c.pen.cYX} for $Y \rightarrow X$. The scale is ${c.pen.scale}.

A graph loses scale × confidence in log-prior for every relevant entry it contradicts. How much log-prior does the graph $Y \rightarrow X$, $Y \rightarrow Z$ lose?`,
      answer: c => ({ value: c.pen.value, tol: 0.01 }),
      digits: 2,
      hints: [md`Check the two relevant entries one at a time: does this graph have $X \rightarrow Y$? Does it have $Y \rightarrow X$?`, md`It contradicts both. Add the two penalties.`],
      feedback: {
        right: c => md`${c.pen.scale} × ${c.pen.cXY} + ${c.pen.scale} × ${c.pen.cYX} = ${fmt(c.pen.value, 1)}. Its prior probability is multiplied by $e^{-${fmt(c.pen.value, 1)}} \approx ${fmt(c.pen.factor, 4)}$ relative to a graph that agrees with both entries. That is strong, but finite: enough data pointing the other way can still overrule it. $Y \rightarrow Z$ is not in the mask, so it costs nothing.`,
        wrong: c => md`The graph lacks $X \rightarrow Y$ (penalty ${c.pen.scale} × ${c.pen.cXY}) and has $Y \rightarrow X$ (penalty ${c.pen.scale} × ${c.pen.cYX}): ${fmt(c.pen.value, 1)} in total.`,
      },
    },
    {
      kind: 'numeric', phase: 'practice', id: 'effect-averaged-over-graphs',
      title: 'An effect from the same model',
      body: c => md`
DECI is **end-to-end**: the fitted model is a structural causal model, so it can simulate $\operatorname{do}(X = 1)$ and $\operatorname{do}(X = 0)$ and estimate the average effect on $Z$ in each sampled graph. Averaging over graphs carries the graph uncertainty into the effect.

From ${c.nHook} simulated rows, the three most probable graphs and the effect of $X$ on $Z$ in each:

${c.top3.map(g => `- ${g.text}: probability ${fmt(g.p, 3)}, effect ${fmt(g.ate, 2)}`).join('\n')}

Using these three graphs (the rest share ${pct(c.restP, 1)}), what is the probability-weighted average effect?`,
      answer: c => ({ value: c.top3Avg, tol: 0.02 }),
      digits: 2,
      hints: [md`Multiply each effect by its graph's probability and add.`, md`In the second and third graphs $X$ is not an ancestor of $Z$, so setting $X$ cannot move $Z$.`],
      feedback: {
        right: c => md`${fmt(c.top3[0].p, 3)} × ${fmt(c.top3[0].ate, 2)} ≈ ${fmt(c.top3Avg, 2)}. The best graph alone would have said ${fmt(c.top3[0].ate, 2)}, with no hint that half the posterior says the effect is zero. With all ${c.nAll} rows the average is ${fmt(c.avg400, 2)}; the effect in the simulated world is ${fmt(c.trueAte, 2)}.`,
        wrong: c => md`Weight each effect by its probability: ${c.top3.map(g => `${fmt(g.p, 3)} × ${fmt(g.ate, 2)}`).join(' + ')} = ${fmt(c.top3Avg, 2)}.`,
      },
    },
    {
      kind: 'choice', phase: 'transfer', id: 'deci-hidden-confounder',
      title: 'A common cause nobody measured',
      body: c => md`
A new simulated world: an unmeasured $U$ causes both $X$ and $Z$, and neither causes the other. You fit the same model to the ${c.hidden.n} rows of $X$ and $Z$.

It puts less than 0.1% probability on "no arrow between $X$ and $Z$" and estimates an average effect of $X$ on $Z$ of ${fmt(c.hidden.avg, 2)}. The true effect is 0. What went wrong?`,
      widget: () => ({ type: 'dag', params: { graph: 'U -> X; U -> Z', pos: { U: [0.5, 0.1], X: [0.15, 0.9], Z: [0.85, 0.9] }, unobserved: ['U'], mode: 'view', height: 200 } }),
      options: [
        { text: 'An assumption failed: DECI assumes no hidden confounding, so it explains the association between X and Z with an arrow, and estimates an effect from that arrow', correct: true, why: md`DECI's guarantees rest on non-linear relations with additive noise, minimality, no hidden confounding and a correctly specified model, and they are asymptotic. Here the third fails. The posterior is confident and wrong, and more rows would only make it more confident. The next lesson is about methods built for this case.` },
        { text: 'Too few rows: with more data the posterior would move to "no arrow"', misconception: 'best-graph-is-certain', why: md`More data sharpens the association that the hidden $U$ creates. A graph without an arrow cannot explain it, so its probability stays near zero.` },
        { text: 'Cubic regressions are too simple; DECI\'s neural networks would absorb the hidden cause', misconception: 'flexible-model-absorbs-confounder', why: md`More flexible functions fit the same association better. Nothing in the data marks it as coming from $U$ rather than from an arrow.` },
        { text: 'The sparsity score was too weak; a larger λ would remove the false arrow', misconception: 'slip', why: md`A larger $\lambda$ would also remove true arrows. The false arrow survives because it explains a real association, which no reasonable penalty outweighs with hundreds of rows.` },
      ],
      hints: [md`List DECI's assumptions and check each against this world.`],
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-deci',
      title: 'From memory',
      body: md`Without looking back: what does DECI learn instead of a single graph, what are the DAG-ness score and the sparsity score and how are their weights handled during training, how does expert knowledge enter, and what does DECI assume?`,
      model: md`
DECI learns a distribution over graphs (an approximate posterior), with a likelihood that models each variable from its parents and a prior on the graph.

Its loss adds the sparsity score $\lambda \lVert A \rVert_F^2$, which favours few arrows and so heuristically enforces minimality, and the DAG-ness score $\mathcal R(A) = \operatorname{tr}(e^{A \circ A}) - d$ as $\alpha \mathcal R + \rho \mathcal R^2$. $\lambda$ is fixed; $\alpha$ and $\rho$ are raised by an augmented Lagrangian schedule, so cycles are allowed early and squeezed out later.

Expert knowledge enters the prior through an expert matrix, a relevance mask, a confidence matrix and a scale. The fitted model also estimates effects. DECI assumes non-linear additive noise, minimality, no hidden confounding and a correct model, with asymptotic guarantees.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: c => md`
- **DECI** keeps a probability for every graph. With ${c.nHook} simulated rows the best graph held only ${pct(c.hook.top.p, 0)}; a single-graph answer hides that.
- Its loss combines the likelihood, the **sparsity score** $\lambda \lVert A \rVert_F^2$ (fixed weight, a push towards minimality) and the **DAG-ness score** as $\alpha \mathcal R + \rho \mathcal R^2$, with $\alpha$ and $\rho$ raised by the augmented Lagrangian schedule.
- Likelihood alone prefers the graph with every arrow a DAG allows. Minimality is what the sparsity score adds.
- **Expert knowledge** is a prior set by an expert matrix, a relevance mask, a confidence matrix and a scale: strong if you make it strong, never a hard rule.
- The same model estimates **effects**, averaged over graph uncertainty, and is only as good as its assumptions: non-linear additive noise, minimality, no hidden confounding, correct specification.

Next: what to do when a common cause may be unmeasured (FCI), and how interventional data help.`,
    },
  ],
};
