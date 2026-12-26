import { md, fmt, pct } from '../../../app/runtime/md.js';

// Two decimals without a signed zero.
const f2 = x => fmt(Math.abs(x) < 0.005 ? 0 : x, 2);

export default {
  id: 'c12-do-calculus-iv',
  title: 'do-calculus and instrumental variables',
  track: 'causal',
  minutes: 15,
  question: 'The confounder is unmeasured and nothing sits between cause and effect, so both the backdoor and the frontdoor are shut. Is there a third way in, and how do you know when there is none?',
  summary: 'Estimate an effect with an instrument when neither the backdoor nor the frontdoor is available, say how weak or invalid instruments fail, and say what do-calculus is for.',
  prereqs: ['c11-frontdoor'],
  sources: [
    { book: 'molak', chapter: 6 },
    { book: 'sr', chapter: 14, section: '14.3' },
    { note: '06 - Nodes, Edges, and Statistical (In)dependence' },
    { note: '14b - Adventures in Covariance - Instruments, Social Networks, and Gaussian Processes' },
    { text: 'The education and wages example is simulated, after the instrument example in Statistical Rethinking.' },
  ],
  misconceptions: {
    'instrument-as-control': 'Adding an instrument to the regression as one more control variable',
    'more-data-fixes-bias': 'Expecting a larger sample to repair an estimate that converges on the wrong quantity',
    'flexible-model-identifies': 'Expecting a more flexible model to recover an effect the diagram does not identify',
    'itt-is-effect': 'Reading the difference between assigned groups as the effect of the treatment actually taken',
  },

  setup({ E }) {
    const S = E.summary;
    // ---- do-calculus, rule 2 on the simplest confounded graph ----
    const gConf = E.dag.parse('Z -> X; Z -> Y; X -> Y');
    const cutOut = (g, x) => ({ nodes: g.nodes.slice(), edges: g.edges.filter(e => e[0] !== x) });   // arrows leaving x removed
    const gCut = cutOut(gConf, 'X');
    const rule2 = { plain: E.dag.dSeparated(gCut, 'X', 'Y', []), givenZ: E.dag.dSeparated(gCut, 'X', 'Y', ['Z']) };

    // ---- rules 1 and 3 on the instrument graph (below) ----
    // (placeholder, filled after gIv is defined)
    // ---- the instrument graph ----
    const ivGraph = 'Z -> X; X -> Y; U -> X; U -> Y';
    const gIv = E.dag.parse(ivGraph);
    const ivPos = { Z: [0.06, 0.9], X: [0.42, 0.9], Y: [0.94, 0.9], U: [0.68, 0.0] };
    const ivLabels = { Z: 'quarter of birth', X: 'education', Y: 'wages', U: 'ability (not measured)' };
    const checks = {
      backdoorSets: E.dag.adjustmentSets(gIv, 'X', 'Y', { observed: ['Z', 'X', 'Y'] }),
      frontdoor: E.dag.isFrontdoorSet(gIv, 'X', 'Y', []),
      valid: E.dag.isInstrument(gIv, 'Z', 'X', 'Y'),
      direct: E.dag.isInstrument(E.dag.parse(ivGraph + '; Z -> Y'), 'Z', 'X', 'Y'),
      shared: E.dag.isInstrument(E.dag.parse(ivGraph + '; A -> Z; A -> Y'), 'Z', 'X', 'Y'),
      irrelevant: E.dag.isInstrument(E.dag.parse('X -> Y; U -> X; U -> Y; Z'), 'Z', 'X', 'Y'),
    };

    const intoCut = (g, x) => ({ nodes: g.nodes.slice(), edges: g.edges.filter(e => e[1] !== x) });   // arrows into x removed
    const rules13 = {
      rule1: E.dag.dSeparated(intoCut(gIv, 'X'), 'Y', 'Z', ['X']),           // P(y | do(x), z) = P(y | do(x))
      rule1Plain: E.dag.dSeparated(gIv, 'Y', 'Z', ['X']),                     // fails in the intact graph: Z - X <- U -> Y is open given X
      rule3: E.dag.dSeparated(intoCut(gIv, 'Z'), 'U', 'Z', []),               // P(u | do(z)) = P(u)
      rule3Y: E.dag.dSeparated(intoCut(gIv, 'Z'), 'Y', 'Z', []),              // but Z does reach Y: no rewrite
    };

    // ---- one simulated world: Z = quarter of birth (0..3), X = s*Z + U + noise, Y = beta*X + cU*U + direct*Z + noise ----
    const beta = 0.5;
    const sim = (n, s, seed, direct = 0, cU = 1) => {
      const r = seed instanceof E.RNG ? seed : new E.RNG(seed), z = new Array(n), x = new Array(n), y = new Array(n);
      for (let i = 0; i < n; i++) {
        const u = r.normal();
        z[i] = r.int(4);
        x[i] = s * z[i] + u + r.normal();
        y[i] = beta * x[i] + cU * u + direct * z[i] + r.normal();
      }
      return { z, x, y };
    };
    const n = 2000, sMain = 0.4;
    const d = sim(n, sMain, 'c12-world');
    const iv = E.causal.iv(d.z, d.x, d.y);
    const naive = E.causal.regressionAdjust(d.x, d.y);
    const adjZ = E.causal.regressionAdjust(d.x, d.y, [d.z]);       // "controlling for" the instrument does not help
    // Two-stage least squares by hand: fitted X from stage 1, then Y on the fitted X.
    const st1 = E.fit.simpleRegression(d.z, d.x);
    const xHat = d.z.map(v => st1.intercept + st1.slope * v);
    const tsls = E.fit.simpleRegression(xHat, d.y).slope;
    // Fitted mean education and wages per quarter, for the rise-over-run figure.
    const fx = E.fit.simpleRegression(d.z, d.x), fy = E.fit.simpleRegression(d.z, d.y);
    const quarters = [0, 1, 2, 3].map(q => {
      const idx = d.z.map((v, i) => (v === q ? i : -1)).filter(i => i >= 0);
      return { q, x: S.mean(idx.map(i => d.x[i])), y: S.mean(idx.map(i => d.y[i])), fx: fx.intercept + fx.slope * q, fy: fy.intercept + fy.slope * q };
    });

    // ---- the same cohort with the strength of the confounder (U -> Y) varied, for the first figure ----
    const grid = Array.from({ length: 16 }, (_, i) => i / 10).map(cU => {
      const q = sim(n, sMain, 'c12-grid', 0, cU), f = E.fit.simpleRegression(q.x, q.y), w = E.causal.iv(q.z, q.x, q.y);
      const means = [0, 1, 2, 3].map(k => {
        const idx = q.z.map((v, i) => (v === k ? i : -1)).filter(i => i >= 0);
        return { x: S.mean(idx.map(i => q.x[i])), y: S.mean(idx.map(i => q.y[i])) };
      });
      return { cU, naive: f.slope, naiveInt: f.intercept, iv: w.effect, mx: S.mean(q.x), my: S.mean(q.y), means, xs: q.x.slice(0, 300), ys: q.y.slice(0, 300) };
    });

    // ---- a second cohort for practice ----
    const d2 = sim(3000, 0.5, 'c12-practice');
    const iv2 = E.causal.iv(d2.z, d2.x, d2.y);
    const prac = { n: 3000, first: iv2.firstStage, reduced: iv2.reducedForm, effect: iv2.effect, naive: E.fit.simpleRegression(d2.x, d2.y).slope };

    // ---- instrument strength: many replicate studies at each strength ----
    const reps = 200, nRep = 400, nDots = 40, far = 0.5, axis = [-1.5, 2.5];
    const strengths = [0.05, 0.1, 0.15, 0.2, 0.25, 0.3, 0.35, 0.4, 0.45, 0.5];
    const byStrength = strengths.map(s => {
      const r = new E.RNG(`c12-strength-${s}`), est = [], fs = [], ols = [];
      for (let k = 0; k < reps; k++) {
        // Same quantities as E.causal.iv (Wald ratio, first-stage F), from sums in one pass for speed.
        const q = sim(nRep, s, r), m = nRep;
        let sz = 0, sx = 0, sy = 0;
        for (let i = 0; i < m; i++) { sz += q.z[i]; sx += q.x[i]; sy += q.y[i]; }
        const mz = sz / m, mx = sx / m, my = sy / m;
        let zz = 0, zx = 0, zy = 0, xx = 0, xy = 0;
        for (let i = 0; i < m; i++) { const a = q.z[i] - mz, b = q.x[i] - mx, cc = q.y[i] - my; zz += a * a; zx += a * b; zy += a * cc; xx += b * b; xy += b * cc; }
        const first = zx / zz, rss = xx - first * zx;
        est.push(zy / zx); fs.push((first * first) / (rss / (m - 2) / zz)); ols.push(xy / xx);
      }
      const lo = S.quantile(est, 0.05), hi = S.quantile(est, 0.95);
      // The estimates as 40 equally likely values; those beyond the axis are drawn at its edge.
      const dots = Array.from({ length: nDots }, (_, i) => Math.max(axis[0], Math.min(axis[1], S.quantile(est, (i + 0.5) / nDots))));
      return { s, dots, nFar: dots.filter(v => Math.abs(v - beta) > far).length, lo, hi, width: hi - lo, median: S.median(est), medianF: S.median(fs), naive: S.mean(ols) };
    });
    const lastStrength = byStrength.length - 1, needFar = 10;

    const chk = (() => { const q = sim(nRep, 0.3, 'c12-check'), f = E.causal.iv(q.z, q.x, q.y); return { f, wald: S.covariance(q.z, q.y) / S.covariance(q.z, q.x) }; })();

    // ---- an invalid instrument: Z also affects Y directly ----
    const dir = 0.1;
    // (Wald ratio and OLS slope written as covariance ratios: the engine's OLS is slow at this sample size.)
    const bad = [0.4, 0.1].map(s => { const q = sim(40000, s, `c12-bad-${s}`, dir); return { s, est: S.covariance(q.z, q.y) / S.covariance(q.z, q.x), expected: beta + dir / s, naive: S.covariance(q.x, q.y) / S.variance(q.x) }; });

    // Small worked numbers for the first Wald question.
    const toy = { first: 0.5, reduced: 0.2 };
    toy.ratio = toy.reduced / toy.first;

    // ---- transfer: a randomised trial in which not everyone takes what they were assigned ----
    const tr = new E.RNG('c12-trial'), nT = 4000, drugEffect = 2;
    const tz = [], tx = [], ty = [];
    for (let i = 0; i < nT; i++) {
      const h = tr.normal(), zi = tr.bernoulli(0.5) ? 1 : 0;
      // Healthier people are more inclined to take the drug: 80% take it when assigned, 20% when not.
      const xi = E.special.pnorm(h) > (zi ? 0.2 : 0.8) ? 1 : 0;
      tz.push(zi); tx.push(xi); ty.push(drugEffect * xi + 1.5 * h + tr.normal());
    }
    const arm = (v, zz) => S.mean(v.filter((_, i) => tz[i] === zz));
    const trial = {
      n: nT, effect: drugEffect, take1: arm(tx, 1), take0: arm(tx, 0), y1: arm(ty, 1), y0: arm(ty, 0),
      asTreated: S.mean(ty.filter((_, i) => tx[i] === 1)) - S.mean(ty.filter((_, i) => tx[i] === 0)),
    };
    trial.itt = trial.y1 - trial.y0; trial.first = trial.take1 - trial.take0; trial.wald = trial.itt / trial.first;

    return {
      chk, beta, n, sMain, iv, naive: naive.effect, naiveSe: naive.se, adjZ: adjZ.effect, quarters, grid, prac, rule2, ivGraph, ivPos, ivLabels, checks,
      tsls, rules13, strengths, byStrength, reps, nRep, nDots, far, axis, needFar, dir, bad, toy, lastStrength, trial,
    };
  },

  claims: [
    c => Math.abs(c.chk.f.effect - c.chk.wald) < 1e-9,
    c => c.rule2.plain === false && c.rule2.givenZ === true,
    c => c.checks.backdoorSets.length === 0 && c.checks.frontdoor === false,
    c => c.checks.valid === true && c.checks.direct === false && c.checks.shared === false && c.checks.irrelevant === false,
    c => Math.abs(c.iv.effect - c.beta) < 2 * c.iv.se && Math.abs(c.iv.effect - c.beta) < 0.1,      // IV recovers the truth
    c => Math.abs(c.iv.effect - c.iv.reducedForm / c.iv.firstStage) < 1e-12,
    c => c.naive - 1.96 * c.naiveSe > c.beta + 0.3,                                                // naive is clearly too high
    c => c.adjZ > c.beta + 0.3,                                                                    // adjusting for Z does not fix it
    c => c.iv.fStat > 100,
    c => Math.abs(c.toy.ratio - 0.4) < 1e-12,
    c => Math.abs(c.tsls - c.iv.effect) < 1e-9,                                                    // two stages = Wald ratio (one instrument)
    c => c.adjZ > c.naive,                                                                         // adding Z to the outcome regression amplifies the bias
    c => c.rules13.rule1 === true && c.rules13.rule1Plain === false && c.rules13.rule3 === true && c.rules13.rule3Y === false,
    // the first figure: naive drifts with the confounder, the instrument estimate does not
    c => Math.abs(c.grid[0].naive - c.beta) < 0.05 && c.grid.every(r => Math.abs(r.iv - c.beta) < 0.15),
    c => c.grid.every((r, i) => i === 0 || r.naive > c.grid[i - 1].naive) && c.grid[10].naive > c.beta + 0.4 && c.grid[0].naive < c.beta + 0.4,
    c => Math.abs(c.prac.effect - c.beta) < 0.12 && c.prac.naive > c.beta + 0.3 && Math.abs(c.prac.effect - c.prac.reduced / c.prac.first) < 1e-12,
    // instrument strength
    c => c.byStrength.every((r, i) => i < 2 || r.width < c.byStrength[i - 2].width),             // spread shrinks as the instrument strengthens (adjacent strong settings differ only by simulation noise)
    c => c.byStrength[0].width > 10 * c.byStrength[c.lastStrength].width,
    c => c.byStrength[0].medianF < 3 && c.byStrength[c.lastStrength].medianF > 50,
    c => c.byStrength[c.lastStrength].width < 0.5 && Math.abs(c.byStrength[c.lastStrength].median - c.beta) < 0.03,
    c => c.byStrength[0].median > c.beta + 0.1,                                                    // weak: pulled toward the naive answer
    c => c.byStrength[0].nFar >= c.needFar && c.byStrength[c.lastStrength].nFar === 0,             // the widget starts failing and its solution passes
    c => c.bad.every(b => Math.abs(b.est - b.expected) < 0.15),
    c => Math.abs(c.bad[1].est - c.beta) > Math.abs(c.bad[1].naive - c.beta),                      // weak and invalid: worse than naive
    // the trial with non-compliance
    c => Math.abs(c.trial.take1 - 0.8) < 0.03 && Math.abs(c.trial.take0 - 0.2) < 0.03,
    c => Math.abs(c.trial.wald - c.trial.effect) < 0.2 && c.trial.asTreated > c.trial.effect + 0.8 && c.trial.itt < c.trial.effect - 0.5,
  ],

  steps: [
    {
      kind: 'read', phase: 'hook',
      title: 'Both doors shut',
      body: md`
Does more education raise wages? People with more schooling earn more, but ability $U$ plausibly raises both, and no dataset records it.

- No measured variable blocks $X \leftarrow U \rightarrow Y$, so there is **no backdoor** adjustment set.
- Nothing measured sits between $X$ and $Y$, so there is **no frontdoor**.

There is one more column: quarter of birth $Z$. School-entry and leaving rules give people born at different times of year slightly different amounts of schooling. The season you were born in has no obvious connection to ability, and no obvious way to change wages except through schooling.`,
      widget: c => ({ type: 'dag', params: { graph: c.ivGraph, pos: c.ivPos, labels: c.ivLabels, exposure: 'X', outcome: 'Y', unobserved: ['U'], mode: 'view', showVerdict: false } }),
    },
    {
      kind: 'predict', phase: 'hook',
      title: 'What is one unit of education worth?',
      body: c => md`
Quarter of birth $Z$ affects education $X$. It is unrelated to ability and reaches wages $Y$ only through education. All effects are linear.

Each later quarter of birth raises education by **${c.toy.first}** units on average. Each later quarter also raises wages by **${c.toy.reduced}** units on average.

What is the effect on wages of one unit of education?`,
      input: 'numeric',
      answer: c => ({ value: c.toy.ratio, tol: 0.005 }),
      digits: 2,
      reveal: c => md`
A ${c.toy.first}-unit change in education came with a ${c.toy.reduced}-unit change in wages, and nothing else moved with quarter of birth, so one unit of education is worth $${c.toy.reduced} / ${c.toy.first}$.

Ability never entered the calculation. Next, test that claim: make ability matter more and more, and see whether this ratio holds still.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'Turn the confounding up',
      body: c => md`
A **simulated** cohort of ${c.n.toLocaleString('en-GB')} people, in standardised units. The true effect of education on wages is ${c.beta}. Small dots are 300 of the people. The four large dots are the mean education and mean wages of each **quarter of birth**.

- The dashed line is fitted to all people: the naive slope.
- The solid line runs along the four quarter means: its slope is (wage gain per quarter) / (education gain per quarter).

The slider sets how strongly unmeasured ability affects wages.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          controls: [{ id: 'cU', label: 'strength of ability → wages', min: 0, max: 1.5, step: 0.1, value: 0 }],
          height: 320, directLabels: false,
          view: s => {
            const r = c.grid[Math.round(s.cU * 10)];
            return {
              x: [-3.5, 4.5], y: [-5, 6.5], xLabel: 'education (X)', yLabel: 'wages (Y)',
              points: [
                { xs: r.xs, ys: r.ys, color: 'var(--muted)', r: 2, opacity: 0.45, ring: false },
                { xs: r.means.map(m => m.x), ys: r.means.map(m => m.y), color: 0, r: 6, label: 'quarter means' },
              ],
              curves: [
                { fn: x => r.my + r.iv * (x - r.mx), color: 0, label: `along the quarter means: slope ${fmt(r.iv, 2)}` },
                { fn: x => r.naiveInt + r.naive * x, color: 1, dash: true, label: `all people: slope ${fmt(r.naive, 2)}` },
              ],
              readout: md`Naive slope **${fmt(r.naive, 2)}**. Slope along the quarter means **${fmt(r.iv, 2)}**. Truth ${c.beta}.`,
              out: { naive: r.naive, iv: r.iv },
            };
          },
        },
      }),
      goal: c => `Make ability strong enough that the naive slope is at least 0.4 above the true effect of ${c.beta}.`,
      done: (c, w) => w.naive >= c.beta + 0.4,
      solution: () => ({ cU: 1 }),
      feedback: { right: (c, w) => md`The naive slope is ${fmt(w.naive, 2)} against a truth of ${c.beta}. The slope along the quarter means is ${fmt(w.iv, 2)}. People born in different quarters differ in education but not, on average, in ability, so comparing quarters with each other leaves ability out, however strong it is.` },
    },
    {
      kind: 'read', phase: 'name',
      title: 'An instrument and the Wald ratio',
      body: c => md`
$Z$ is an **instrument** for the effect of $X$ on $Y$ if:

1. **Relevance:** $Z$ is associated with $X$.
2. **Exclusion:** $Z$ affects $Y$ only through $X$.
3. **No shared cause:** $Z$ and $Y$ have no common cause.

With linear effects the estimate is the **Wald ratio**:

$$\text{effect of } X \text{ on } Y = \frac{\qa{\text{slope of } Y \text{ on } Z}}{\qb{\text{slope of } X \text{ on } Z}}$$

The numerator is the [[a:reduced form]] and the denominator the [[b:first stage]]. In the figure, from the first quarter to the last, the fitted means rise by three times the reduced form over a run of three times the first stage: $${fmt(c.iv.reducedForm, 3)} / ${fmt(c.iv.firstStage, 3)} = ${fmt(c.iv.effect, 2)}$.

Only relevance can be checked in the data. Exclusion and no shared cause are assumptions about the world.`,
      widget: c => {
        const q0 = c.quarters[0], q3 = c.quarters[3];
        return {
          type: 'fnplot',
          params: {
            height: 290,
            view: () => ({
              x: [q0.fx - 0.45, q3.fx + 0.75], y: [q0.fy - 0.3, q3.fy + 0.3], xLabel: 'mean education (X)', yLabel: 'mean wages (Y)',
              segments: [
                { x1: q0.fx, y1: q0.fy, x2: q3.fx, y2: q3.fy, dash: '5 4' },
                { x1: q0.fx, y1: q0.fy, x2: q3.fx, y2: q0.fy, color: 1, width: 3 },
                { x1: q3.fx, y1: q0.fy, x2: q3.fx, y2: q3.fy, color: 0, width: 3 },
              ],
              points: [{ xs: c.quarters.map(q => q.x), ys: c.quarters.map(q => q.y), color: 'var(--foreground)', r: 5 }],
              texts: [
                ...c.quarters.map(q => ({ x: q.x, y: q.y, text: `Q${q.q + 1}`, dx: -8, dy: -10, anchor: 'end' })),
                { x: (q0.fx + q3.fx) / 2, y: q0.fy, text: 'run: 3 × first stage', dy: 16, anchor: 'middle' },
                { x: q3.fx, y: (q0.fy + q3.fy) / 2, text: 'rise: 3 × reduced form', dx: 8 },
              ],
            }),
          },
        };
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'Two stages, and why Z is not a control',
      body: c => md`
The Wald ratio is one way to run **two-stage least squares** (2SLS), a procedure with two regressions:

1. **Stage 1:** regress $X$ on $Z$ and keep the fitted values $\hat X$, the part of education that quarter of birth explains.
2. **Stage 2:** regress $Y$ on $\hat X$. Its slope is the estimate: ${fmt(c.tsls, 2)} here, equal to the ratio ${fmt(c.iv.effect, 2)} when there is one instrument. Doing stage 2 by hand gives wrong standard errors, so use software for those.

Do **not** put $Z$ in the outcome regression of $Y$ on $X$. $X$ is a collider on $Z \rightarrow X \leftarrow U$: holding $X$ fixed ties $Z$ to $U$, so the extra $Z$ makes the leftover variation in $X$ more due to ability. The estimate moved from ${fmt(c.naive, 2)} to **${fmt(c.adjZ, 2)}** (truth ${c.beta}): a bias amplifier.`,
    },
    {
      kind: 'predict', phase: 'name', title: 'Which paths survive an intervention?',
      body: md`In $Z\to X\to W$, set $X$ externally. Is $Z$ still an ancestor of $W$ in the modified graph?`,
      options: [
        { text: 'No, the arrow into X is cut', correct: true, why: md`The only directed path from $Z$ to $W$ used that arrow.` },
        { text: 'Yes, the original chain still counts', why: md`An intervention replaces the mechanism that generated $X$. Its old inputs no longer determine it.` },
      ],
      reveal: md`This order matters when deciding whether you may drop an intervention.`,
    },
    {
      kind: 'read', phase: 'name',
      title: 'What do-calculus is for',
      body: md`Backdoor and frontdoor can identify $P(y\mid do(x))$. An instrument alone generally cannot. The Wald ratio here identifies a slope under extra linear assumptions.

**Do-calculus** checks separation after graph edits. A bar above a variable cuts incoming arrows and a bar below cuts outgoing arrows.

1. **Drop an observation:** $P(y \mid do(x), z, w) = P(y \mid do(x), w)$ if $Y \perp Z \mid X, W$ in $G_{\overline{X}}$.
2. **Swap doing for seeing:** $do(z)$ becomes $z$ if $Y \perp Z \mid X, W$ in $G_{\overline{X}\underline{Z}}$.
3. **Drop an intervention:** $P(y \mid do(x), do(z), w) = P(y \mid do(x), w)$ if $Y \perp Z \mid X, W$ in $G_{\overline{X}\,\overline{Z(W)}}$, where $Z(W)$ is the part of $Z$ that is not an ancestor of any member of $W$ in $G_{\overline{X}}$. Check ancestry **after** cutting arrows into $X$.

The rules are **complete** for identifying intervention distributions in the standard causal DAG model with hidden causes. A failed attempt by hand does not prove impossibility.`,
    },
    {
      kind: 'example', phase: 'example',
      title: 'Rules 1 and 3, one rewrite each',
      body: c => md`
Use the instrument diagram: $Z \rightarrow X \rightarrow Y$ with $U \rightarrow X$ and $U \rightarrow Y$. Rewrite two expressions.`,
      widget: c => ({ type: 'dag', params: { graph: c.ivGraph, pos: c.ivPos, labels: c.ivLabels, exposure: 'X', outcome: 'Y', unobserved: ['U'], mode: 'view', showVerdict: false, showPaths: false, height: 220 } }),
      lines: [
        c => md`**Rule 1 on $P(y \mid do(x), z)$.** In $G_{\overline{X}}$ the arrows $Z \rightarrow X$ and $U \rightarrow X$ are gone, so $Z$ is cut off from everything. $Y \perp Z \mid X$ holds: ${c.rules13.rule1 ? 'yes' : 'no'}. So $P(y \mid do(x), z) = P(y \mid do(x))$: once education is set, quarter of birth adds nothing.`,
        c => md`**Why the plain diagram would not allow it.** Without the surgery, $X$ is a collider on $Z \rightarrow X \leftarrow U$, and given $X$ the path $Z - X \leftarrow U \rightarrow Y$ is open (d-separated: ${c.rules13.rule1Plain ? 'yes' : 'no'}). Seeing $X$ and doing $X$ differ.`,
        c => md`**Rule 3 on $P(u \mid do(z))$.** Nothing points into $Z$, so $G_{\overline{Z}}$ is the original diagram. $U$ and $Z$ meet only at the collider $X$, which is not conditioned on, so they are d-separated: ${c.rules13.rule3 ? 'yes' : 'no'}. Hence $P(u \mid do(z)) = P(u)$.`,
        c => md`**The same rule on $Y$ fails.** $Z \rightarrow X \rightarrow Y$ is a causal path, so $Y$ and $Z$ are d-separated: ${c.rules13.rule3Y ? 'yes' : 'no'}. $do(z)$ cannot be dropped from $P(y \mid do(z))$, which is why the instrument has an effect to exploit.`,
      ],
      ask: md`In the first line, why must the arrows into $X$ be removed before checking whether $Z$ and $Y$ are separated?`,
      options: [
        { text: 'Setting $X$ by intervention overrides what normally causes it, so those arrows no longer carry information once $do(x)$ holds', correct: true, why: md`The intervention replaces the mechanism of $X$. Evaluating the independence in the surgically altered diagram is what lets the check describe the world where $X$ was set.` },
        { text: 'Removing arrows into X makes the diagram easier to draw', misconception: 'slip', why: md`The removal is not cosmetic: it encodes what $do(x)$ does, and the rule is only valid for that diagram.` },
        { text: 'Arrows into X are removed because X is a collider', misconception: 'slip', why: md`$X$ being a collider is a separate fact. The arrows are removed for every intervened variable, collider or not.` },
      ],
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example: the Wald ratio on data',
      body: c => md`
A simulated cohort of ${c.n.toLocaleString('en-GB')} people follows the instrument diagram: $Z \rightarrow X \rightarrow Y$, with unmeasured ability $U$ affecting $X$ and $Y$. $Z$ is quarter of birth (0 to 3). Estimate the effect of education $X$ on wages $Y$.`,
      widget: c => ({ type: 'dag', params: { graph: c.ivGraph, pos: c.ivPos, exposure: 'X', outcome: 'Y', unobserved: ['U'], mode: 'view', showVerdict: false, showPaths: false, height: 220 } }),
      lines: [
        c => md`**First stage.** Regress $X$ on $Z$: slope ${fmt(c.iv.firstStage, 3)}. The squared t-statistic of this slope, the **first-stage F**, is ${fmt(c.iv.fStat, 0)}: the instrument clearly moves education.`,
        c => md`**Reduced form.** Regress $Y$ on $Z$: slope ${fmt(c.iv.reducedForm, 3)}.`,
        c => md`**Ratio.** $${fmt(c.iv.reducedForm, 3)} / ${fmt(c.iv.firstStage, 3)} \approx ${fmt(c.iv.effect, 2)}$, with a standard error of ${fmt(c.iv.se, 2)}. The world was built with a true effect of ${c.beta}.`,
        c => md`**Compare.** The naive slope of $Y$ on $X$ is ${fmt(c.naive, 2)}. Adding $Z$ as a covariate does not rescue it: ${fmt(c.adjZ, 2)}.`,
      ],
      ask: md`Why does the ratio escape the confounding by ability, when the regression of $Y$ on $X$ and $Z$ does not?`,
      options: [
        { text: 'Both slopes in the ratio compare people by quarter of birth, which is unrelated to ability. The regression still compares people by their education, which is not', correct: true, why: md`The first stage and the reduced form are each unconfounded, because nothing causes both $Z$ and $X$ or both $Z$ and $Y$. Holding $Z$ fixed in a regression of $Y$ on $X$ leaves the path $X \leftarrow U \rightarrow Y$ wide open. An instrument is used as a ratio, not as a control.` },
        { text: 'Z is a confounder, and the ratio is another way of adjusting for it', misconception: 'instrument-as-control', why: md`$Z$ causes $X$ only. It is not a common cause of $X$ and $Y$, and adjusting for it (the last line) changes almost nothing.` },
        { text: 'Ability biases the numerator and the denominator equally, so it cancels', misconception: 'slip', why: md`Ability biases neither. It is unrelated to $Z$, so it adds noise to both slopes and no bias to either.` },
      ],
    },
    {
      kind: 'interact', phase: 'practice', id: 'rule-2-backdoor',
      title: 'Rule 2 of do-calculus, once',
      body: md`
Take the plainest confounded diagram: $Z \rightarrow X$, $Z \rightarrow Y$, $X \rightarrow Y$.

Rule 2 of do-calculus says you may replace $do(x)$ by seeing $x$ if $X$ and $Y$ are **d-separated in the diagram with the arrows leaving $X$ removed**. Removing them deletes the causal route, so any connection that remains is non-causal.

That modified diagram is shown here. **Make $X$ and $Y$ d-separated.**`,
      widget: () => ({ type: 'dag', params: { graph: 'Z -> X; Z -> Y', pos: { Z: [0.5, 0.05], X: [0.1, 0.9], Y: [0.9, 0.9] }, exposure: 'X', outcome: 'Y', mode: 'condition', showVerdict: false,
        readout: (s, info) => (info.dSeparated ? md`$X$ and $Y$ are d-separated given $\{${s.conditioned.join(', ')}\}$. Rule 2 applies.` : md`$X$ and $Y$ are still connected, so $do(x)$ cannot be swapped for seeing $x$ yet.`) } }),
      check: (c, w) => w.dSeparated === true,
      solution: () => ({ conditioned: ['Z'] }),
      hints: [md`The only remaining path is the fork $X \leftarrow Z \rightarrow Y$. How do you block a fork?`],
      feedback: {
        right: md`
Given $Z$ the check passes, so $P(y \mid do(x), z) = P(y \mid x, z)$. Averaging over $Z$ gives

$$P(y \mid do(x)) = \sum_z P(y \mid x, z)\,P(z)$$

which is the backdoor adjustment. The backdoor criterion is rule 2 packaged for convenience. The frontdoor formula comes from chaining all three rules.`,
        wrong: md`With nothing adjusted for, the path through $Z$ is open, so seeing $x$ is not the same as setting it.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'valid-instrument',
      title: 'Which one is a valid instrument?',
      body: md`
You want the effect of years of education $X$ on wages $Y$, with unmeasured ability affecting both. An instrument must be associated with $X$, affect $Y$ only through $X$, and share no cause with $Y$.

Which candidate satisfies all three conditions?`,
      options: [
        { text: 'A change in the school-leaving age that applied to people born after a fixed date, and did nothing else', correct: true, why: md`It moves $X$, reaches $Y$ only through $X$, and a birth date just before or after the cut-off shares no cause with wages. In the diagram, $Z$ and $Y$ are d-separated once the arrows leaving $X$ are removed.` },
        { text: 'Growing up near a university, in a town whose employers also pay more', misconception: 'instrument-any-predictor', why: md`Living there raises schooling, but it also raises wages by a second route, the local job market. That breaks exclusion: the reduced form then contains an effect that did not go through $X$.` },
        { text: 'The number of books in the childhood home, which family wealth increases along with later wages', misconception: 'instrument-any-predictor', why: md`Family wealth is a common cause of $Z$ and $Y$, which breaks the third condition. Predicting education well is not enough.` },
        { text: 'The last digit of a person\'s phone number', why: md`It is as good as random, so it shares no cause with wages, but it fails relevance. The first stage is zero and the ratio divides by zero.` },
      ],
      hints: [md`Check each candidate against relevance, exclusion and no shared cause.`],
    },
    {
      kind: 'interact', phase: 'practice', id: 'weak-instrument',
      title: 'A weak instrument',
      body: c => md`
The Wald ratio divides the slope of $Y$ on $Z$ by the first stage, the slope of $X$ on $Z$. When the instrument barely moves $X$, you divide by a number close to zero that is itself noisy.

Each setting summarises ${c.reps} simulated studies of ${c.nRep} people as **${c.nDots} equally likely estimates**, one dot each (values beyond the axis sit at its edge). The true effect is ${c.beta} in every study. Marked dots are more than ${c.far} away from it.

**Weaken the instrument until at least ${c.needFar} of the ${c.nDots} dots are marked.**`,
      widget: c => ({
        type: 'fnplot',
        params: {
          controls: [{ id: 'k', label: 'instrument strength (first-stage slope)', min: 0.05, max: 0.5, step: 0.05, value: 0.5 }],
          height: 280, yTicks: [], grid: false,
          view: s => {
            const r = c.byStrength[Math.max(0, Math.min(c.lastStrength, Math.round(s.k * 20) - 1))];
            return {
              x: c.axis, y: [0, 1], xLabel: 'instrumental-variable estimate',
              dotplots: [{ values: r.dots, bins: 40, color: 1, mark: v => Math.abs(v - c.beta) > c.far }],
              vlines: [{ x: c.beta, label: 'truth' }, { x: r.naive, label: 'naive', dash: true }],
              readout: md`**${r.nFar} of ${c.nDots}** estimates are more than ${c.far} from the truth. Middle 90%: ${f2(r.lo)} to ${f2(r.hi)}. Median estimate ${f2(r.median)}. Median first-stage F: **${fmt(r.medianF, 1)}**.`,
              out: { nFar: r.nFar, width: r.width, medianF: r.medianF, median: r.median },
            };
          },
        },
      }),
      check: (c, w) => (w.nFar >= c.needFar ? true : { ok: false, msg: md`${w.nFar} of ${c.nDots} dots are marked. Aim for at least ${c.needFar}: lower the first-stage slope.` }),
      solution: c => ({ k: c.strengths[0] }),
      hints: [md`Move the slider to the left and watch the dots spread.`],
      feedback: {
        right: (c, w) => md`
At this strength ${w.nFar} of ${c.nDots} equally likely estimates miss a true effect of ${c.beta} by more than ${c.far}, and the median first-stage F is ${fmt(w.medianF, 1)}. A single study at this strength tells you very little.

At the weakest setting (${c.strengths[0]}) a second problem appears: the estimates are no longer centred on the truth. Their median is ${fmt(c.byStrength[0].median, 2)}, pulled toward the confounded naive answer of about ${fmt(c.byStrength[0].naive, 1)}.

The **first-stage F statistic** is the usual diagnostic. A common rule of thumb asks for F above 10. It is a convention, not a guarantee.`,
        wrong: md`Count the marked dots.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'weak-and-invalid',
      title: 'Weak and slightly invalid',
      body: c => md`
An instrument $Z$ for the effect of $X$ on $Y$ has a small direct effect on $Y$ of **${c.dir}** per unit of $Z$, bypassing $X$. The true effect of $X$ is ${c.beta}, and the estimate is the ratio (slope of $Y$ on $Z$) / (slope of $X$ on $Z$).

With a strong instrument (first stage ${c.bad[0].s}) the estimate from a very large sample is ${fmt(c.bad[0].est, 2)}. What happens with a weak instrument (first stage ${c.bad[1].s}) and the same direct effect?`,
      options: [
        { text: c => `The bias grows: the estimate is about ${fmt(c.bad[1].est, 2)}`, correct: true, why: c => md`The direct effect is added to the reduced form, so the ratio becomes $\beta + \text{direct} / \text{first stage}$. Dividing ${c.dir} by ${c.bad[1].s} gives a bias of ${fmt(c.dir / c.bad[1].s, 1)}. Here that is further from the truth than the naive regression (${fmt(c.bad[1].naive, 2)}). A large sample does not help: this is bias, not noise.` },
        { text: 'The bias stays the same, because the direct effect is the same', misconception: 'slip', why: md`The direct effect is the same, but it is divided by the first stage. A smaller denominator magnifies it.` },
        { text: 'The bias shrinks, because a weak instrument has less influence', misconception: 'instrument-any-predictor', why: md`It has less influence on $X$, which is the problem. The violation is measured relative to the first stage.` },
      ],
      hints: [md`Write the reduced form as (first stage × effect of X) + direct effect, then divide by the first stage.`],
    },
    {
      kind: 'numeric', phase: 'transfer', id: 'trial-noncompliance',
      title: 'A trial where not everyone complies',
      body: c => md`
A **simulated** randomised trial assigns ${c.trial.n.toLocaleString('en-GB')} patients by coin flip to be offered a drug or not. Not everyone follows the assignment, and healthier patients are more inclined to take the drug.

- Offered the drug: ${pct(c.trial.take1, 1)} take it. Mean outcome ${fmt(c.trial.y1, 2)}.
- Not offered: ${pct(c.trial.take0, 1)} take it anyway. Mean outcome ${fmt(c.trial.y0, 2)}.

The coin can affect the outcome only through whether the drug is taken, and the drug has the same effect in everyone. What is the effect of **taking** the drug on the outcome?`,
      answer: c => ({ value: c.trial.wald, tol: 0.06 }),
      digits: 2,
      hints: [md`The coin flip is an instrument for taking the drug. What are its reduced form and its first stage?`, c => md`Reduced form: the difference in mean outcome between the two arms. First stage: the difference in the share taking the drug, ${fmt(c.trial.take1, 3)} minus ${fmt(c.trial.take0, 3)}.`],
      feedback: {
        right: c => md`The assignment is an instrument: random, so it shares no cause with the outcome, and it acts only through the drug. Reduced form $${fmt(c.trial.y1, 2)} - ${f2(c.trial.y0)} = ${fmt(c.trial.itt, 2)}$, first stage $${fmt(c.trial.first, 3)}$, ratio **${fmt(c.trial.wald, 2)}**. The simulation's true effect is ${c.trial.effect}. Comparing those who took the drug with those who did not gives ${fmt(c.trial.asTreated, 2)}, inflated because the healthier patients chose to take it.`,
        wrong: c => md`The difference between the arms, ${fmt(c.trial.itt, 2)}, is the effect of being *offered* the drug. Only ${fmt(c.trial.first, 3)} of the patients changed what they took because of the offer, so divide by that: ${fmt(c.trial.itt, 2)} / ${fmt(c.trial.first, 3)}.`,
      },
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-instrument',
      title: 'From memory',
      body: md`Without looking back: what three conditions make a variable an instrument, how is the effect computed from it in a linear model, and what goes wrong when the instrument is weak? In one sentence, what is do-calculus for?`,
      model: md`
An instrument $Z$ is associated with the treatment $X$ (relevance), affects the outcome $Y$ only through $X$ (exclusion), and shares no cause with $Y$. Only the first can be checked in the data.

In a linear model the effect is the Wald ratio: the slope of $Y$ on $Z$ (reduced form) divided by the slope of $X$ on $Z$ (first stage). A weak instrument makes the denominator small and noisy, so estimates vary wildly, lean toward the confounded answer, and magnify any violation of exclusion.

do-calculus is a complete set of three rules for rewriting $P(y \mid do(x))$ into observable quantities. If it fails, the diagram alone does not identify the effect.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: c => md`
- An **instrument** shifts $X$, has no shared cause with $Y$ and reaches $Y$ only through $X$.
- Under the linear model the **Wald ratio** divides the outcome slope on $Z$ by the treatment slope on $Z$. Here it gave $${fmt(c.iv.effect, 2)}$ for a truth of $${c.beta}$.
- **2SLS** predicts $X$ from $Z$, then regresses $Y$ on fitted $X$. A weak first stage magnifies uncertainty and exclusion errors.
- **Do-calculus** uses graph separation to drop observations, exchange actions for observations or drop actions.

**Optional lab** in \`content/labs/c12-instrument.R\`. Fit both equations jointly. Weaken the first stage and compare posterior uncertainty in the effect.`,
    },
  ],
};
