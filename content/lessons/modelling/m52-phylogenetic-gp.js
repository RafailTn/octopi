import { md, fmt, num } from '../../../app/runtime/md.js';

export default {
  id: 'm52-phylogenetic-gp',
  title: 'Species are not independent: a Gaussian process on a family tree',
  track: 'modelling',
  minutes: 15,
  question: 'Closely related species resemble each other because they share ancestors. What does a regression across species mean then, and how much does its answer move once the family tree is in the model?',
  summary: 'Build a covariance matrix from a family tree, compare the Brownian-motion and OU kernels, and explain why a phylogenetic regression changes an estimate without settling its causal meaning.',
  prereqs: ['m45-gaussian-processes', 'c10-backdoor'],
  sources: [
    { book: 'sr', chapter: 14, section: '14.5.2' },
    { note: '14b - Adventures in Covariance - Instruments, Social Networks, and Gaussian Processes' },
  ],
  misconceptions: {
    'species-independent': 'Treating related species as independent data points',
    'phylo-fixes-confounding': 'Believing that putting the family tree into the covariance automatically removes confounding',
    'kernel-scale-vs-range': 'Confusing the height of the kernel (the variance of one effect) with how fast similarity fades with distance',
    'rho-is-signal': 'Reading a larger ρ² in a distance kernel as more covariance between relatives, when it means covariance fades faster',
  },

  setup({ E }) {
    const LA = E.linalg, S = E.summary;
    const z89 = E.dist.normal(0, 1).quantile(0.945);

    // A simulated family tree: six rounds of binary splits, 64 species, root at time 0, every tip at time 1.
    // Split times are drawn so that each split comes 0.06 to 0.22 after its parent; the last split before the tips is the tip branch itself.
    const DEPTH = 6, rt = new E.RNG('m52-tree');
    const tips = [], nodes = [];
    const grow = (t, level) => {
      if (level === DEPTH) { const tip = { t: 1, id: tips.length }; tips.push(tip); return tip; }
      const node = { t, level, kids: [] };
      nodes.push(node);
      for (let k = 0; k < 2; k++) node.kids.push(level === DEPTH - 1 ? grow(1, DEPTH) : grow(Math.min(0.95, t + rt.unif(0.06, 0.22)), level + 1));
      return node;
    };
    const root = grow(0, 0);
    const n = tips.length;
    const anc = [];
    (function walk(node, path) { if (!node.kids) { anc[node.id] = path; return; } node.kids.forEach(k => walk(k, [...path, node])); })(root, []);
    // Shared branch length = time of the most recent common ancestor (tips are at time 1, so a species shares 1 with itself).
    const V = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => {
      if (i === j) return 1;
      let s = 0;
      for (let k = 0; k < anc[i].length && anc[i][k] === anc[j][k]; k++) s = anc[i][k].t;
      return s;
    }));
    // Patristic distance (along the branches) and the same divided by its maximum, 2.
    const D = V.map(row => row.map(v => 2 * (1 - v)));
    const Dn = D.map(row => row.map(d => d / 2));

    // Traits. U: an unmeasured ancestral trait that drifts as Brownian motion only in the first 0.3 of the tree's history and is then inherited unchanged.
    // M: body mass, Brownian motion over the whole tree. Group size G depends on U and M; brain size B on M and U, not on G.
    const U_CUT = 0.3, gs = { u: 0.9, m: 0.3, sd: 0.5 }, bs = { m: 0.8, u: 0.7, g: 0, sd: 0.3 };
    const Vu = V.map(row => row.map(v => Math.min(v, U_CUT)));
    const LV = LA.cholesky(V, 1e-9), LVu = LA.cholesky(Vu, 1e-9);
    const simulate = seed => {
      const rs = new E.RNG(seed), zero = new Array(n).fill(0);
      const U = rs.mvnormal(zero, LVu), M = rs.mvnormal(zero, LV);
      const G = U.map((u, i) => gs.u * u + gs.m * M[i] + rs.normal(0, gs.sd));
      const B = U.map((u, i) => bs.m * M[i] + bs.u * u + bs.g * G[i] + rs.normal(0, bs.sd));
      return { U, G: S.standardize(G), M: S.standardize(M), B: S.standardize(B) };
    };
    const d = simulate('m52-tree-traits');

    // Regression with a given residual correlation matrix R (generalised least squares).
    // With flat priors and R fixed, the posterior mean of the coefficients is this estimate and the sd is its standard error.
    const gls = (R, dd = d) => {
      const L = LA.cholesky(R, 1e-10);
      const X = dd.G.map((g, i) => [1, g, dd.M[i]]);
      const cols = [0, 1, 2].map(k => LA.cholSolve(L, X.map(r => r[k])));
      const XtRiX = [0, 1, 2].map(a => [0, 1, 2].map(b => LA.dot(X.map(r => r[a]), cols[b])));
      const Riy = LA.cholSolve(L, dd.B);
      const beta = LA.solve(XtRiX, [0, 1, 2].map(a => LA.dot(X.map(r => r[a]), Riy)));
      const res = dd.B.map((y, i) => y - LA.dot(X[i], beta));
      const rss = LA.dot(res, LA.cholSolve(L, res));
      const covB = LA.inverse(XtRiX);
      let ldet = 0; for (let i = 0; i < n; i++) ldet += 2 * Math.log(L[i][i]);
      const ll = -0.5 * (n * Math.log(2 * Math.PI * rss / n) + ldet + n);          // profile log-likelihood
      const sd = Math.sqrt(covB[1][1] * rss / (n - 3));
      return { bG: beta[1], bM: beta[2], a: beta[0], sd, lo: beta[1] - z89 * sd, hi: beta[1] + z89 * sd, ll };
    };
    const lamR = lam => V.map((row, i) => row.map((v, j) => (i === j ? 1 : lam * v)));
    const ouR = (w, rho2) => Dn.map((row, i) => row.map((x, j) => w * Math.exp(-rho2 * x) + (i === j ? 1 - w : 0)));

    const lams = Array.from({ length: 21 }, (_, i) => i / 20);
    const lamFits = lams.map(l => gls(lamR(l)));
    const ols = lamFits[0], bm = lamFits[20];
    const lamFirstOk = lams.find((l, i) => lamFits[i].lo <= 0 && lamFits[i].hi >= 0);

    // The OU kernel with its two numbers chosen by the data: grid of the share w on the tree and the decay rate rho^2.
    const ws = Array.from({ length: 19 }, (_, i) => (i + 1) / 20), rhos = Array.from({ length: 20 }, (_, i) => (i + 1) / 2);
    let ouBest = null;
    for (const w of ws) for (const rho2 of rhos) { const f = gls(ouR(w, rho2)); if (!ouBest || f.ll > ouBest.ll) ouBest = { w, rho2, ...f }; }
    const ouFit = (w, rho2) => gls(ouR(w, rho2));
    const ouStart = { w: 0.05, rho2: 10 }, ouStartFit = ouFit(ouStart.w, ouStart.rho2);
    const ouSol = { w: ouBest.w, rho2: ouBest.rho2 };

    // Is the shrinkage under Brownian motion a property of this one dataset? Repeat the simulation on the same tree.
    const NREP = 30;
    const reps = Array.from({ length: NREP }, (_, k) => { const dd = simulate(`m52-rep-${k}`); return { ols: gls(lamR(0), dd).bG, bm: gls(lamR(1), dd).bG }; });
    const repOls = S.mean(reps.map(r => r.ols)), repBm = S.mean(reps.map(r => r.bm));

    // Tree drawing: x = time from the root (0) to today (1); y = tip order.
    const yOf = node => (node.kids ? S.mean(node.kids.map(yOf)) : node.id);
    const seg = [];
    (function draw(node) {
      if (!node.kids) return;
      const y0 = yOf(node.kids[0]), y1 = yOf(node.kids[1]);
      seg.push({ x1: node.t, y1: y0, x2: node.t, y2: y1 });
      node.kids.forEach(k => { const yk = yOf(k); seg.push({ x1: node.t, y1: yk, x2: k.t, y2: yk }); draw(k); });
    })(root);
    const clades = nodes.filter(nd => nd.level === 2).map((nd, i) => ({ name: `clade ${'ABCD'[i]}`, t: nd.t, y: yOf(nd) }));
    const traitX = { G: 1.35, B: 1.95, k: 0.09 };
    // Group means by clade (16 species each): the clustering the figure shows.
    const cladeMeans = [0, 1, 2, 3].map(c => ({ G: S.mean(d.G.slice(16 * c, 16 * c + 16)), B: S.mean(d.B.slice(16 * c, 16 * c + 16)) }));
    const cladeSpread = { G: S.sd(cladeMeans.map(m => m.G)), B: S.sd(cladeMeans.map(m => m.B)) };

    // Pairs (distance, Brownian covariance) for the kernel figure, one per distinct split time.
    const pairs = [];
    const seen = new Set();
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const key = V[i][j].toFixed(6); if (!seen.has(key)) { seen.add(key); pairs.push({ d: Dn[i][j], v: V[i][j] }); } }
    const bmLinear = pairs.every(p => Math.abs(p.v - (1 - p.d)) < 1e-12);

    // Worked example: four species. A and B split at 0.6, C and D at 0.8, the two pairs at the root.
    const ex = { sAB: 0.6, sCD: 0.8, eta2: 1, rho2: 3 };
    ex.dAB = 2 * (1 - ex.sAB) / 2; ex.dAC = 1;
    ex.ouAB = ex.eta2 * Math.exp(-ex.rho2 * ex.dAB); ex.ouAC = ex.eta2 * Math.exp(-ex.rho2 * ex.dAC);
    // Practice 1: depth 50 million years, split 30 million years ago.
    const p1 = { depth: 50, ago: 30 }; p1.corr = (p1.depth - p1.ago) / p1.depth;
    // Practice 2: OU covariance with distance standardised by its maximum.
    const p2 = { depth: 40, ago: 10, eta2: 0.5, rho2: 2 }; p2.dn = (2 * p2.ago) / (2 * p2.depth); p2.cov = p2.eta2 * Math.exp(-p2.rho2 * p2.dn);
    // rho^2 question
    const rq = { eta2: 0.4, rhoA: 1, rhoB: 6, d: 0.5 };
    rq.kA = rq.eta2 * Math.exp(-rq.rhoA * rq.d); rq.kB = rq.eta2 * Math.exp(-rq.rhoB * rq.d);

    return {
      n, V, Dn, d, seg, clades, traitX, cladeMeans, cladeSpread, z89,
      lams, lamFits, ols, bm, lamFirstOk, gls, ouFit, ouBest, ouStart, ouStartFit, ouSol, ws, rhos,
      reps, NREP, repOls, repBm, pairs, bmLinear, U_CUT, ex, p1, p2, rq,
      corGU: S.cor(d.U, d.G), corBU: S.cor(d.U, d.B),
    };
  },

  claims: [
    c => c.n === 64 && c.V.every((row, i) => row[i] === 1 && row.every((v, j) => v === c.V[j][i] && v >= 0 && v <= 1)),
    c => c.bmLinear && c.pairs.length > 20,
    c => c.ols.lo > 0 && c.ols.bG > 0.25,                                   // ordinary regression: confidently positive
    c => c.bm.lo < 0 && c.bm.hi > 0 && Math.abs(c.bm.bG) < 0.1,             // Brownian: the interval covers the true 0
    c => c.lamFirstOk > 0.5 && c.lamFirstOk < 1,
    c => c.lamFits.every((f, i) => i === 0 || f.bG < c.lamFits[i - 1].bG),  // more weight on the tree, smaller slope
    c => c.ouBest.bG > c.bm.bG + 0.1 && c.ouBest.bG < c.ols.bG - 0.1 && c.ouBest.lo > 0,
    c => c.ouBest.ll > c.bm.ll + 1,                                         // the data prefer the OU kernel to Brownian motion
    c => c.ouStartFit.ll < c.ouBest.ll - 1,
    c => c.ouBest.w > 0.05 && c.ouBest.w < 0.95 && c.ouBest.rho2 > 0.5 && c.ouBest.rho2 < 10,   // optimum inside the slider ranges
    c => c.repOls > 0.15 && Math.abs(c.repBm) < 0.005 && c.reps.filter(r => r.bm < r.ols).length >= 0.9 * c.NREP,
    c => c.corGU > 0.5 && c.corBU > 0.4,
    c => c.cladeSpread.G > 0.4 && c.cladeSpread.B > 0.4,
    c => Math.abs(c.ex.dAB - 0.4) < 1e-12 && Math.abs(c.ex.ouAB - Math.exp(-1.2)) < 1e-12 && c.ex.ouAC > 0.04,
    c => Math.abs(c.p1.corr - 0.4) < 1e-12 && Math.abs(c.p2.dn - 0.25) < 1e-12 && Math.abs(c.p2.cov - 0.5 * Math.exp(-0.5)) < 1e-12,
    c => c.rq.kA > 5 * c.rq.kB,
  ],

  steps: [
    {
      kind: 'read', phase: 'hook',
      title: 'Sixty-four species on one tree',
      body: c => md`
Statistical Rethinking asks whether living in larger groups goes with larger brains in primates, allowing for body mass. Species are the data, and species are related: close relatives share ancestors, and with them many unmeasured traits. The book's primate data and tree are not shipped with this course, so this lesson uses a **simulated** tree of ${c.n} species in four clades.

The simulation: an unmeasured ancestral trait $U$ evolved only in the first ${fmt(c.U_CUT, 1)} of the tree's history and was then inherited unchanged. $U$ raises both group size and brain size. Body mass raises both too. **Group size has no effect on brain size.** All traits are standardised.

On the right of the tree, each dot is one species' trait: whole clades sit high or low together.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          height: 360, grid: false, yTicks: [], directLabels: false,
          xTicks: [0, 0.5, 1, c.traitX.G, c.traitX.B],
          xTickFormat: t => (t === 0 ? 'root' : t === 1 ? 'today' : t === c.traitX.G ? 'group size' : t === c.traitX.B ? 'brain size' : String(t)),
          view: () => ({
            x: [0, 2.2], y: [-1, c.n],
            xLabel: 'time from the root, then the two traits',
            segments: [
              ...c.seg.map(s => ({ ...s, color: 'var(--muted)', width: 1 })),
              { x1: c.traitX.G, y1: -1, x2: c.traitX.G, y2: c.n, dash: true, color: 'var(--muted)', width: 1 },
              { x1: c.traitX.B, y1: -1, x2: c.traitX.B, y2: c.n, dash: true, color: 'var(--muted)', width: 1 },
            ],
            points: [
              { xs: c.d.G.map(g => c.traitX.G + c.traitX.k * g), ys: c.d.G.map((_, i) => i), color: 1, r: 2.5, label: 'group size' },
              { xs: c.d.B.map(b => c.traitX.B + c.traitX.k * b), ys: c.d.B.map((_, i) => i), color: 3, r: 2.5, label: 'brain size' },
            ],
            texts: c.clades.map(k => ({ x: Math.max(0.02, k.t - 0.02), y: k.y + 2.5, text: k.name })),
            legend: [{ label: 'group size (dot right of the dashed line = above average)', color: 1, kind: 'dot' }, { label: 'brain size', color: 3, kind: 'dot' }],
          }),
        },
      }),
    },
    {
      kind: 'predict', phase: 'hook',
      title: 'What does an ordinary regression say?',
      body: c => md`
Fit an ordinary regression of brain size $B$ on group size $G$ and body mass $M$ across the ${c.n} species: $\mu_i = \alpha + \beta_G G_i + \beta_M M_i$, with independent normal residuals.

In the simulation $\beta_G$ is truly 0, and $U$ is not measured. What will the regression report for $\beta_G$?`,
      options: c => [
        { text: 'A clearly positive slope, with an interval that excludes zero', correct: true, why: md`$U$ raises both traits in whole clades, and the regression has no way to see it.` },
        { text: 'A slope near zero, because body mass is in the model', misconception: 'species-independent', why: md`Body mass closes the path through $M$. The path through the unmeasured $U$ stays open.` },
        { text: 'A slope near zero with a very wide interval, because related species carry less information', misconception: 'species-independent', why: md`An ordinary regression does not know the species are related. It counts all ${c.n} as independent, so its interval is, if anything, too narrow.` },
      ],
      reveal: c => md`
The ordinary regression gives $\beta_G = ${fmt(c.ols.bG, 2)}$, with an approximate 89% interval from $${fmt(c.ols.lo, 2)}$ to $${fmt(c.ols.hi, 2)}$ (flat priors).

The species of a clade carry the same value of $U$, so a clade with high $U$ supplies sixteen species that are all large-brained and all social. The regression reads them as sixteen independent confirmations. In the causal language of the backdoor criterion: the path $G \leftarrow U \rightarrow B$ is open, and $U$ cannot be conditioned on. The family tree is the one thing measured that tracks $U$.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'Give the tree some weight',
      body: c => md`
The residuals of the regression no longer have to be independent. Let the correlation between the residuals of species $i$ and $j$ be $\lambda$ times the length of the branches they share (the time from the root to their last common ancestor; the whole tree has depth 1).

At $\lambda = 0$ this is the ordinary regression. At $\lambda = 1$ the correlation is the full shared history. The curve shows the estimate of $\beta_G$ for every $\lambda$, with its 89% band; the dot is the current $\lambda$.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          controls: [{ id: 'lam', label: 'λ: weight on the tree', min: 0, max: 1, step: 0.05, value: 0 }],
          height: 290, directLabels: false,
          view: s => {
            const i = Math.round(s.lam * 20), f = c.lamFits[i];
            return {
              x: [0, 1], y: [-0.2, 0.6], xLabel: 'λ: weight on the tree', yLabel: 'estimate of β_G',
              curves: [{ x: c.lams, y: c.lamFits.map(g => g.bG), band: { lo: c.lamFits.map(g => g.lo), hi: c.lamFits.map(g => g.hi) }, color: 0, label: 'estimate, 89% band' }],
              points: [{ xs: [c.lams[i]], ys: [f.bG], color: 0, r: 5, label: 'current λ' }],
              hlines: [{ y: 0, dash: true, label: 'true β_G in the simulation' }],
              readout: md`At λ = **${num(c.lams[i], 2)}**: β_G = **${num(f.bG, 2)}**, 89% interval **${num(f.lo, 2)}** to **${num(f.hi, 2)}**.`,
              out: { covers: f.lo <= 0 && f.hi >= 0, bG: f.bG },
            };
          },
        },
      }),
      goal: 'Find a weight on the tree at which the 89% interval for β_G contains the true value 0.',
      done: (c, w) => w.covers,
      solution: () => ({ lam: 1 }),
      feedback: {
        right: c => md`
The interval first reaches zero at $\lambda = ${fmt(c.lamFirstOk, 2)}$. At $\lambda = 1$ the estimate is $${fmt(c.bm.bG, 2)}$.

Why it moves: with correlated residuals, sixteen species of one clade count for much less than sixteen independent ones, and most of the information comes from **differences between close relatives**. Two sister species inherited the same $U$, so their difference in brain size cannot be caused by $U$. In this simulation that is exactly where the confound cancels. Repeating the whole simulation ${c.NREP} times on the same tree, the ordinary slope averages $${fmt(c.repOls, 2)}$ and the $\lambda = 1$ slope averages 0 to two decimals.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'One outcome, one covariance matrix',
      body: md`
Write all species' brain sizes as one vector with a multivariate normal distribution:

$$B \sim \text{MVNormal}(\mu, \qa{S}), \quad \mu_i = \alpha + \beta_G G_i + \beta_M M_i$$

An ordinary regression is the special case $\qa{S} = \sigma^2 I$: every species has residual variance $\sigma^2$ and every correlation is zero. A **phylogenetic regression** keeps the same mean and puts the family tree into $\qa{S}$.

The classic choice is **Brownian motion**: a trait drifts as a random walk along every branch. Two species then share all the drift that happened before they split, and nothing after, so

$$\qa{S_{ij}} = \sigma^2 \times \qb{\text{shared branch length}_{ij}}$$

with the tree's depth scaled to 1. That is the $\lambda = 1$ end of the figure you just used.`,
    },
    {
      kind: 'read', phase: 'name',
      title: 'Brownian motion is a Gaussian process',
      body: c => md`
The **patristic distance** $D_{ij}$ between two species is the length of the path through the tree from one to the other. On a tree whose tips all sit at time 1, it is twice the time since they split. Divide it by its maximum so it runs from 0 to 1. Then the shared branch length is exactly $1 - D_{ij}$: every pair of the ${c.n} species lies on that line (dots).

So Brownian motion is a Gaussian process whose kernel falls in a straight line with distance, a rigid shape with no parameter for the decay. The book's alternative is the **Ornstein-Uhlenbeck (OU) kernel**, where the trait is pulled back toward a mean:

$$K_{ij} = \eta^2 \exp(-\rho^2 D_{ij})$$

It is the [[b:exponential (L1) kernel]], unlike the [[c:squared-exponential kernel]] $\eta^2\exp(-\rho^2 D^2)$: it drops steeply right from distance zero. Here $\eta^2 = 1$, $\rho^2 = 3$.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          height: 280, directLabels: false,
          view: () => ({
            x: [0, 1], y: [0, 1.05], xLabel: 'patristic distance (divided by its maximum)', yLabel: 'correlation',
            curves: [
              { fn: x => 1 - x, color: 0, label: 'Brownian motion: 1 − D' },
              { fn: x => Math.exp(-3 * x), color: 1, dash: true, label: 'OU: exp(−ρ² D)' },
              { fn: x => Math.exp(-3 * x * x), color: 2, dash: '2 3', label: 'squared exponential: exp(−ρ² D²)' },
            ],
            points: [{ xs: c.pairs.map(p => p.d), ys: c.pairs.map(p => p.v), color: 0, r: 3, label: 'pairs of species, Brownian' }],
          }),
        },
      }),
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example: four species',
      body: c => md`
Four species on a tree of depth 1. A and B split at time ${c.ex.sAB}, C and D at time ${c.ex.sCD}, and the pair (A, B) split from the pair (C, D) at the root, time 0. Build the Brownian correlation matrix, and the OU covariance for A and B and for A and C with $\eta^2 = ${c.ex.eta2}$, $\rho^2 = ${c.ex.rho2}$.`,
      lines: [
        c => md`Shared branch lengths: A and B share the branch from the root to ${c.ex.sAB}, so ${c.ex.sAB}. C and D share ${c.ex.sCD}. Any species from one pair and any from the other share nothing: 0. Each species shares the whole depth, 1, with itself.`,
        c => md`Brownian correlation matrix, rows and columns A, B, C, D: $\begin{pmatrix} 1 & ${c.ex.sAB} & 0 & 0 \\ ${c.ex.sAB} & 1 & 0 & 0 \\ 0 & 0 & 1 & ${c.ex.sCD} \\ 0 & 0 & ${c.ex.sCD} & 1 \end{pmatrix}$.`,
        c => md`Distances: A to B is $2 \times (1 - ${c.ex.sAB}) = ${fmt(2 * c.ex.dAB, 1)}$, out of a maximum of 2 (two species split at the root), so $D_{AB} = ${fmt(c.ex.dAB, 1)}$ and $D_{AC} = ${c.ex.dAC}$. Check: $1 - D_{AB} = ${c.ex.sAB}$, the Brownian value.`,
        c => md`OU: $K_{AB} = ${c.ex.eta2} \times \exp(-${c.ex.rho2} \times ${fmt(c.ex.dAB, 1)}) \approx ${fmt(c.ex.ouAB, 2)}$ and $K_{AC} = \exp(-${c.ex.rho2}) \approx ${fmt(c.ex.ouAC, 2)}$.`,
      ],
      ask: md`Why does Brownian motion give A and C a correlation of exactly zero, while the OU kernel does not?`,
      options: [
        { text: 'Under Brownian motion only shared branches create correlation, and A and C share none; the OU kernel is a smooth function of distance that never reaches zero', correct: true, why: md`After the root split, the random walks of the two lineages are independent, so nothing links A and C. The OU kernel $\exp(-\rho^2 D)$ is positive at every finite distance. The two kernels make different claims about how traits evolve, which is why they can give different regression answers.` },
        { text: 'A and C are too far apart to be compared, so the covariance is set to zero by convention', why: md`Nothing is set by convention. Zero is what the random-walk model implies for lineages that share no history.` },
        { text: 'Because A and C have different trait values', misconception: 'species-independent', why: md`The covariance matrix is built from the tree alone, before any trait is looked at. It describes how similar the residuals are expected to be.` },
      ],
    },
    {
      kind: 'numeric', phase: 'practice', id: 'brownian-correlation', support: true,
      body: c => md`
Under Brownian motion, the correlation between two species' residuals is their shared branch length divided by the depth of the tree.

A tree is ${c.p1.depth} million years deep, and all its species are alive today. Two species split from each other ${c.p1.ago} million years ago. What is the Brownian correlation between them?`,
      answer: c => ({ value: c.p1.corr, tol: 0.005 }),
      digits: 2,
      hints: [md`Shared history runs from the root to the split.`, c => md`The split happened ${c.p1.depth - c.p1.ago} million years after the root.`],
      feedback: {
        right: c => md`They share ${c.p1.depth - c.p1.ago} of ${c.p1.depth} million years: correlation ${fmt(c.p1.corr, 2)}.`,
        wrong: c => md`The shared branch length is the time from the root to the split, ${c.p1.depth} − ${c.p1.ago} = ${c.p1.depth - c.p1.ago} million years. Divided by the depth: ${fmt(c.p1.corr, 2)}. The time since the split is the part they do not share.`,
      },
    },
    {
      kind: 'numeric', phase: 'practice', id: 'ou-covariance',
      body: c => md`
A phylogenetic Gaussian process uses the OU kernel $K = \eta^2 \exp(-\rho^2 D)$, where $D$ is the patristic distance divided by its largest possible value on the tree.

The tree is ${c.p2.depth} million years deep with all species alive today, and the root split is the oldest split. Two species split ${c.p2.ago} million years ago. With $\eta^2 = ${c.p2.eta2}$ and $\rho^2 = ${c.p2.rho2}$, what is the covariance between them?`,
      answer: c => ({ value: c.p2.cov, tol: 0.006 }),
      digits: 3,
      hints: [md`The path from one species to the other goes back to the split and forward again.`, c => md`The largest path is between two species split at the root: $2 \times ${c.p2.depth}$ million years.`],
      feedback: {
        right: c => md`$D = (2 \times ${c.p2.ago}) / (2 \times ${c.p2.depth}) = ${fmt(c.p2.dn, 2)}$, and $${c.p2.eta2} \times \exp(-${c.p2.rho2} \times ${fmt(c.p2.dn, 2)}) \approx ${fmt(c.p2.cov, 3)}$.`,
        wrong: c => md`The path between them is $2 \times ${c.p2.ago}$ million years and the longest path is $2 \times ${c.p2.depth}$, so $D = ${fmt(c.p2.dn, 2)}$. Then $K = ${c.p2.eta2} \times \exp(-${c.p2.rho2} \times ${fmt(c.p2.dn, 2)}) \approx ${fmt(c.p2.cov, 3)}$.`,
      },
    },
    {
      kind: 'interact', phase: 'practice', id: 'fit-ou-kernel',
      title: 'Let the data choose the kernel',
      body: c => md`
Same simulated ${c.n} species. The residual covariance is now an OU Gaussian process plus independent noise, $\eta^2 \exp(-\rho^2 D_{ij})$ plus $\sigma^2$ on the diagonal. The slider $w = \eta^2 / (\eta^2 + \sigma^2)$ is the share of residual variance that follows the tree. The curve is the residual correlation $w \exp(-\rho^2 D)$ by distance; the dashed line is Brownian motion.

Find a kernel whose log-likelihood is **within 1 of the best** on these sliders. (The slopes and the overall variance are set to their best values for each kernel. The book gives $\eta^2$ and $\rho^2$ priors and samples them.)`,
      widget: c => ({
        type: 'fnplot',
        params: {
          controls: [
            { id: 'w', label: 'w: share on the tree', min: 0.05, max: 0.95, step: 0.05, value: c.ouStart.w },
            { id: 'rho2', label: 'ρ²', min: 0.5, max: 10, step: 0.5, value: c.ouStart.rho2 },
          ],
          height: 270, directLabels: false,
          view: s => {
            const f = c.ouFit(s.w, s.rho2);
            return {
              x: [0, 1], y: [0, 1.05], xLabel: 'patristic distance (divided by its maximum)', yLabel: 'residual correlation',
              curves: [
                { fn: x => s.w * Math.exp(-s.rho2 * x), color: 1, label: 'OU kernel' },
                { fn: x => 1 - x, color: 0, dash: true, label: 'Brownian motion' },
              ],
              readout: md`Log-likelihood **${num(f.ll, 2)}** (best on this grid: ${num(c.ouBest.ll, 2)}). β_G = **${num(f.bG, 2)}**, 89% interval ${num(f.lo, 2)} to ${num(f.hi, 2)}.`,
              out: { ll: f.ll, bG: f.bG },
            };
          },
        },
      }),
      check: (c, w) => (w.ll >= c.ouBest.ll - 1 ? true : { ok: false, msg: md`Log-likelihood ${num(w.ll, 2)}, more than 1 below the best. Try a larger share on the tree, then a slower decay.` }),
      solution: c => c.ouSol,
      hints: [md`Start with $w$: how much of the residual variance clusters on the tree?`, md`Then lower $\rho^2$ so that the correlation reaches further along the tree.`],
      feedback: {
        right: (c, w) => md`
At the best kernel ($w = ${fmt(c.ouBest.w, 2)}$, $\rho^2 = ${fmt(c.ouBest.rho2, 1)}$), $\beta_G = ${fmt(c.ouBest.bG, 2)}$, and its interval excludes 0. Brownian motion fits worse (log-likelihood $${fmt(c.bm.ll, 2)}$), yet gave $${fmt(c.bm.bG, 2)}$, close to the truth.

The kernel that best describes how residuals cluster on the tree is not automatically the one that handles the confound. The book's primate fits disagree in a similar way: under Brownian motion group size is annihilated, under the OU process it keeps a small positive association.`,
        wrong: md`Not yet.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'rho-meaning',
      body: c => md`
Two phylogenetic Gaussian processes were fitted with the OU kernel $K = \eta^2 \exp(-\rho^2 D)$, distance $D$ scaled to run from 0 to 1. Both have $\eta^2 = ${c.rq.eta2}$. Fit A has $\rho^2 = ${c.rq.rhoA}$, fit B has $\rho^2 = ${c.rq.rhoB}$.

Which fit says that fairly distant relatives (distance ${c.rq.d}) still have clearly correlated traits?`,
      options: [
        { text: 'Fit A, with the smaller ρ²', correct: true, why: c => md`$\rho^2$ is the decay rate. At distance ${c.rq.d}, fit A gives $${c.rq.eta2} \times e^{-${fmt(c.rq.rhoA * c.rq.d, 1)}} \approx ${fmt(c.rq.kA, 2)}$, fit B gives $${c.rq.eta2} \times e^{-${fmt(c.rq.rhoB * c.rq.d, 1)}} \approx ${fmt(c.rq.kB, 3)}$. A small $\rho^2$ means similarity reaches far along the tree.` },
        { text: 'Fit B, with the larger ρ²: more phylogenetic signal', misconception: 'rho-is-signal', why: md`A larger $\rho^2$ makes the covariance fall faster with distance. Fit B says only very close relatives resemble each other.` },
        { text: 'Neither: both have the same η², so they imply the same covariance', misconception: 'kernel-scale-vs-range', why: md`$\eta^2$ is the covariance at distance zero. How fast it fades is set by $\rho^2$ alone.` },
      ],
      hints: [md`Compute $\exp(-\rho^2 \times 0.5)$ for each.`],
    },
    {
      kind: 'choice', phase: 'transfer', id: 'languages-tree',
      title: 'Languages have family trees too',
      body: md`
A linguist has 80 languages and asks whether languages with many speakers have fewer grammatical cases. An ordinary regression across the 80 finds a strong negative association. Two thirds of the languages belong to just three language families, each descended from a common ancestral language.

What is the main problem with the ordinary regression, and what is the analogue of a phylogenetic regression here?`,
      options: [
        { text: 'Related languages inherited both traits from shared ancestors, so they are not independent; use a residual covariance built from the language family tree', correct: true, why: md`It is the same structure as species: a few ancestral languages may have had many speakers and few cases, and their descendants copy both. A covariance from the language tree, Brownian or a Gaussian process kernel on the distances, stops each family from counting as dozens of independent cases.` },
        { text: 'Eighty languages is too few; with several hundred the dependence would average out', misconception: 'species-independent', why: md`Adding more languages from the same families adds more copies of the same inheritance. The dependence does not average out with sample size.` },
        { text: 'Nothing: the families are just a nuisance, and the association between speakers and cases is what it is', misconception: 'species-independent', why: md`Shared descent is a cause of the association, not noise around it. Ignoring it treats an inherited pattern as many separate observations.` },
      ],
      hints: [md`What would sixteen species of one clade carrying the same ancestral trait do to a regression?`],
    },
    {
      kind: 'choice', phase: 'transfer', id: 'phylo-causal-claim',
      title: 'What the tree can and cannot do',
      body: md`
In a primate dataset, an ordinary regression of brain size on group size and body mass finds a positive slope for group size. A Brownian-motion phylogenetic regression of the same model finds a slope near zero.

A colleague concludes: "Controlling for phylogeny shows that group size has no causal effect on brain size." What is the best response?`,
      options: [
        { text: 'The tree is only a proxy for unmeasured confounds, and the answer depends on the kernel: another reasonable kernel can give a different slope', correct: true, why: md`The covariance matrix works by assuming how the unmeasured causes evolved along the tree. Brownian motion is one rigid assumption. An OU kernel fitted to the same data can give a small positive slope, as it does in the book. A causal claim needs an argument that the chosen kernel reconstructs the confounds that matter.` },
        { text: 'Agreed: putting phylogeny into the covariance removes all confounding', misconception: 'phylo-fixes-confounding', why: md`It removes confounding only as far as the kernel captures how the confounds were inherited. Confounds that changed recently, or evolved differently from the kernel's assumption, stay in.` },
        { text: 'The phylogenetic model must be right, because it fits better than the ordinary regression', misconception: 'prediction-is-causation', why: md`Fit and causal correctness are different questions. A kernel can fit the clustering of residuals best and still leave a confounded slope, as the best OU kernel did in the simulated example.` },
        { text: 'Phylogeny itself is the cause of brain size, so it should replace group size in the model', why: md`The book's argument is that the timing of splits matters only through the unobserved traits $U$ it shapes. The tree enters the covariance, standing in for those traits.` },
      ],
      hints: [md`Is there a single correct function from phylogenetic distance to covariance?`],
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-phylogenetic-gp',
      title: 'From memory',
      body: md`Without looking back: why are species not independent data points, how does a phylogenetic regression change an ordinary one, and what do the Brownian-motion and OU kernels assume?`,
      model: md`
Related species share ancestors and inherited unmeasured traits, so their residuals are correlated, and an ordinary regression counts a whole clade as many independent confirmations. A phylogenetic regression keeps the same mean but replaces $\sigma^2 I$ with a covariance matrix built from the tree. Brownian motion makes the covariance proportional to shared branch length, which falls linearly with patristic distance. The OU kernel $\eta^2 \exp(-\rho^2 D)$ is a Gaussian process with a decay rate estimated from the data. The tree is a proxy for unmeasured confounds, so different kernels can give different causal answers.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: c => md`
- Species share ancestry, so their residuals are correlated. An ordinary regression treats a clade as many independent cases; in the simulation it gave $\beta_G = ${fmt(c.ols.bG, 2)}$ for a true effect of 0.
- A **phylogenetic regression** writes $B \sim \text{MVNormal}(\mu, S)$ and builds $S$ from the tree. Most information then comes from differences between close relatives, where inherited confounds cancel.
- **Brownian motion**: covariance proportional to shared branch length, equal to $1 - D$ with distance $D$ scaled to its maximum. A rigid Gaussian process kernel.
- **OU kernel**: $\eta^2 \exp(-\rho^2 D)$, an exponential (L1) kernel with a decay rate learned from the data. A larger $\rho^2$ means similarity fades faster.
- The tree stands in for unmeasured causes. The best-fitting kernel need not be the one that removes the confound; there is no single correct kernel.

Next: data that are themselves uncertain, measured with error or missing altogether.`,
    },
  ],
};
