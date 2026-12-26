import { md, fmt, pct } from '../../../app/runtime/md.js';

export default {
  id: 'c18-x-learner',
  title: 'The X-learner',
  track: 'causal',
  minutes: 13,
  question: 'Only one unit in twelve was treated. How do you estimate how the effect varies when one arm has almost no data to learn from?',
  summary: 'Follow the X-learner through its four stages, compute an imputed effect and a blended estimate, and say when the extra models beat the S- and T-learners and when they do not.',
  prereqs: ['c17-meta-learners', 'c16-propensity-ipw'],
  sources: [{ book: 'molak', chapter: 9 }, { note: '09 - From Matching to Meta-Learners' }],
  misconceptions: {
    'more-models-better': 'Expecting an estimator with more stages or more models to be more accurate',
    'more-rows-better-model': 'Judging a model by how many rows it was fitted on, ignoring the quality of its targets',
    'errors-cancel-in-difference': 'Expecting the errors of two separately fitted models to cancel when they are subtracted',
  },

  setup({ E }) {
    const C = E.causal, S = E.summary, r2 = v => S.round(v, 2);
    const rmse = (a, b) => Math.sqrt(S.mean(a.map((v, i) => (v - b[i]) ** 2)));

    // Base learner: a small regression tree (the notes use gradient-boosted trees).
    const tree = (depth, minLeaf) => (rows, y) => {
      const p = rows[0].length;
      const grow = (ids, d) => {
        let sum = 0;
        for (const i of ids) sum += y[i];
        if (d === 0 || ids.length < 2 * minLeaf) return { v: sum / ids.length };
        let best = null;
        for (let j = 0; j < p; j++) {
          const o = ids.slice().sort((a, b) => rows[a][j] - rows[b][j]);
          let sl = 0;
          for (let q = 0; q < o.length - 1; q++) {
            sl += y[o[q]];
            const nl = q + 1, nr = o.length - nl;
            if (nl < minLeaf || nr < minLeaf || rows[o[q]][j] === rows[o[q + 1]][j]) continue;
            const gain = (sl * sl) / nl + (sum - sl) ** 2 / nr;
            if (!best || gain > best.gain) best = { gain, j, cut: (rows[o[q]][j] + rows[o[q + 1]][j]) / 2 };
          }
        }
        if (!best) return { v: sum / ids.length };
        return { j: best.j, cut: best.cut, L: grow(ids.filter(i => rows[i][best.j] <= best.cut), d - 1), R: grow(ids.filter(i => rows[i][best.j] > best.cut), d - 1) };
      };
      const t = grow(rows.map((_, i) => i), depth);
      return r => { let n = t; while (n.L) n = r[n.j] <= n.cut ? n.L : n.R; return n.v; };
    };
    const L = tree(4, 10);

    // Two worlds with one covariate x. 'main': wiggly baseline, simple effect. 'rev': simple baseline, wiggly effect.
    const n = 600, pT = 0.08, sdNoise = 0.5;
    const base = { main: x => 2 * Math.sin(2 * x) + x, rev: x => x };
    const eff = { main: x => 1 + 0.5 * x, rev: x => 1 + 2 * Math.sin(2 * x) };
    const sim = (seed, kind, share = pT) => {
      const r = new E.RNG(seed), d = { x: [], t: [], y: [], tau: [] };
      for (let i = 0; i < n; i++) {
        const x = r.unif(-2, 2), e = E.special.logistic(E.special.logit(share) + 0.6 * x), t = r.uniform() < e ? 1 : 0;
        d.x.push(x); d.t.push(t); d.tau.push(eff[kind](x)); d.y.push(base[kind](x) + t * eff[kind](x) + r.normal(0, sdNoise));
      }
      return d;
    };
    const fitAll = d => {
      const s = C.sLearner(d.t, d.y, [d.x], L, false), t = C.tLearner(d.t, d.y, [d.x], L), x = C.xLearner(d.t, d.y, [d.x], L);
      return { s, t, x, err: { S: rmse(s.cate, d.tau), T: rmse(t.cate, d.tau), X: rmse(x.cate, d.tau) } };
    };
    const seeds = [1, 2, 3, 4, 5, 6];
    const runs = seeds.map(k => {
      const d = sim(`c18-${k}`, 'main'), f = fitAll(d);
      const order = d.x.map((_, i) => i).sort((a, b) => d.x[a] - d.x[b]);
      const pick = arr => order.map(i => arr[i]);
      const mu0 = d.x.map(x => f.t.m0([x])), mu1 = d.x.map(x => f.t.m1([x]));
      return { d, f, err: f.err, nT: S.sum(d.t), xs: pick(d.x), mu0c: pick(mu0), mu1c: pick(mu1),
        mu0Err: rmse(mu0, d.x.map(base.main)), mu1Err: rmse(mu1, d.x.map(x => base.main(x) + eff.main(x))),
        ctrl: { xs: d.x.filter((_, i) => d.t[i] === 0), ys: d.y.filter((_, i) => d.t[i] === 0) }, trt: { xs: d.x.filter((_, i) => d.t[i] === 1), ys: d.y.filter((_, i) => d.t[i] === 1) }, curves: { 'S-learner': pick(f.s.cate), 'T-learner': pick(f.t.cate), 'X-learner': pick(f.x.cate) }, treatedX: d.x.filter((_, i) => d.t[i] === 1) };
    });
    const avg = key => S.mean(runs.map(r => r.err[key]));
    const mean = { S: avg('S'), T: avg('T'), X: avg('X') };
    const xWins = runs.filter(r => r.err.X < r.err.T && r.err.X < r.err.S).length;
    const allCurves = runs.flatMap(r => Object.values(r.curves).flat());

    // The first sample in detail.
    const m = runs[0], d = m.d, tl = m.f.t, xl = m.f.x, e = C.propensity(d.t, [d.x]).e;
    const mu0Err = rmse(d.x.map(x => tl.m0([x])), d.x.map(base.main));
    const mu1Err = rmse(d.x.map(x => tl.m1([x])), d.x.map(x => base.main(x) + eff.main(x)));
    const iT = d.t.findIndex((t, i) => t === 1 && Math.abs(d.x[i]) < 0.5);
    const ex = { x: r2(d.x[iT]), y: r2(d.y[iT]), mu0: r2(tl.m0([d.x[iT]])), truth: eff.main(d.x[iT]) };
    ex.d = ex.y - ex.mu0;
    const iC = d.t.findIndex((t, i) => t === 0 && Math.abs(d.x[i] - 0.6) < 0.15);
    const cb = { x: r2(d.x[iC]), e: r2(e[iC]), tau0: r2(xl.tau0([d.x[iC]])), tau1: r2(xl.tau1([d.x[iC]])), truth: eff.main(d.x[iC]) };
    cb.cate = cb.e * cb.tau0 + (1 - cb.e) * cb.tau1;
    cb.y = r2(d.y[iC]); cb.mu1 = r2(tl.m1([d.x[iC]])); cb.d = cb.mu1 - cb.y;
    // A second unit for the unsupported blend question.
    const iP = d.x.findIndex(x => Math.abs(x + 1) < 0.2);
    const pb = { x: r2(d.x[iP]), e: r2(e[iP]), tau0: r2(xl.tau0([d.x[iP]])), tau1: r2(xl.tau1([d.x[iP]])), truth: eff.main(d.x[iP]) };
    pb.cate = pb.e * pb.tau0 + (1 - pb.e) * pb.tau1;
    // Imputed effects of the first sample, for the figure in the naming step.
    const imp = { x1: [], d1: [], x0: [], d0: [] };
    d.x.forEach((x, i) => { if (d.t[i] === 1) { imp.x1.push(x); imp.d1.push(d.y[i] - tl.m0([x])); } else { imp.x0.push(x); imp.d0.push(tl.m1([x]) - d.y[i]); } });
    const grid = S.linspace(-2, 2, 161);
    imp.grid = grid; imp.tau1 = grid.map(x => xl.tau1([x])); imp.tau0 = grid.map(x => xl.tau0([x]));
    imp.err1 = rmse(imp.d1, imp.x1.map(eff.main)); imp.err0 = rmse(imp.d0, imp.x0.map(eff.main));
    // Balanced arms: half treated.
    const balRuns = seeds.map(k => fitAll(sim(`c18-bal-${k}`, 'main', 0.5)).err);
    const bal = { T: S.mean(balRuns.map(r => r.T)), X: S.mean(balRuns.map(r => r.X)), S: S.mean(balRuns.map(r => r.S)) };
    const avgMu0 = S.mean(runs.map(r => r.mu0Err)), avgMu1 = S.mean(runs.map(r => r.mu1Err));
    const tau0Err = rmse(d.x.map(x => xl.tau0([x])), d.tau), tau1Err = rmse(d.x.map(x => xl.tau1([x])), d.tau);

    // When it does not help: the same base learner class at every stage of a linear fit, and a world with a wiggly effect.
    const xLin = C.xLearner(d.t, d.y, [d.x]).cate;
    const linGap = Math.max(...C.tLearner(d.t, d.y, [d.x]).cate.map((v, i) => Math.abs(v - xLin[i])));
    const revRuns = seeds.map(k => fitAll(sim(`c18-rev-${k}`, 'rev')).err);
    const rev = { S: S.mean(revRuns.map(r => r.S)), T: S.mean(revRuns.map(r => r.T)), X: S.mean(revRuns.map(r => r.X)), tWins: revRuns.filter(r => r.T < r.X).length };

    return {
      n, pT, sdNoise, runs, mean, xWins, nSeeds: seeds.length, yLo: S.min(allCurves), yHi: S.max(allCurves),
      nT: m.nT, nC: n - m.nT, mu0Err, mu1Err, ex, cb, tau0Err, tau1Err, meanE: S.mean(e), linGap, rev, baseFn: base.main, effFn: eff.main,
      pb, imp, bal, avgMu0, avgMu1, baseFn1: x => base.main(x) + eff.main(x), views: ['the two outcome models', 'their difference: the T-learner'],
      names: ['T-learner', 'S-learner', 'X-learner'], key: { 'T-learner': 'T', 'S-learner': 'S', 'X-learner': 'X' },
    };
  },

  claims: [
    c => c.nT > 35 && c.nT < 70 && c.n / c.nT > 11 && c.n / c.nT < 13,   // "about one in twelve"
    c => c.mu1Err > 2 * c.mu0Err && c.avgMu1 > 2 * c.avgMu0,      // the treated-arm model is the weak one
    c => Math.abs(c.ex.d - c.ex.truth) < 0.8,
    c => c.cb.e < 0.3 && Math.abs(c.cb.cate - (c.cb.e * c.cb.tau0 + (1 - c.cb.e) * c.cb.tau1)) < 1e-12,
    c => Math.abs(c.cb.d - c.ex.d) > 0.05,                        // the two imputed effects in the text are different numbers
    c => c.pb.e < 0.3 && Math.abs(c.pb.cate - c.pb.truth) < Math.abs(c.pb.tau0 - c.pb.truth),
    c => c.tau1Err < c.tau0Err,                                   // the model built on the big arm's outcome model is better
    c => c.imp.err1 < c.imp.err0,                                 // and so are its targets
    c => c.meanE < 0.15,
    c => c.xWins === c.nSeeds,                                    // X has the lowest error in every sample
    c => c.mean.X < 0.6 * c.mean.S && c.mean.S < c.mean.T,
    c => c.yLo > -2.2 && c.yHi < 4.5,
    c => c.linGap < 1e-8,                                         // linear base learners: X = T exactly
    c => c.rev.tWins === c.nSeeds && c.rev.T < c.rev.X,           // wiggly effect, simple baseline: X loses to T
    c => c.bal.X < c.bal.T && c.bal.T / c.bal.X < 0.7 * (c.mean.T / c.mean.X) && c.bal.T < 0.5 * c.mean.T,   // balanced arms: T recovers, X's lead shrinks
  ],

  steps: [
    {
      kind: 'read', phase: 'hook',
      title: 'Few treated, many controls',
      body: c => md`
Treated units are often scarce. A risky new version of a website is shown to a small slice of users, and everyone else keeps the old one.

The simulated data for this lesson: ${c.n} users with one characteristic $x$, of which only **${c.nT}** are treated. Two things are true in this world, and you know them only because it is simulated:

- the outcome without treatment is a **wiggly** function of $x$;
- the treatment effect is a **simple** one: $1 + 0.5x$.

Recall the T-learner: fit $\mu_1$ on the treated units, $\mu_0$ on the controls, and subtract to estimate the conditional average treatment effect (CATE). Every model in this lesson is the same kind of base learner, a small regression tree.`,
    },
    {
      kind: 'predict', phase: 'hook',
      title: 'Where will the error come from?',
      body: c => md`
A T-learner fits $\mu_0$ on ${c.nC} control units and $\mu_1$ on ${c.nT} treated units. Both models have to learn a wiggly baseline. The effect itself is simple.

Its CATE estimate is $\mu_1(x) - \mu_0(x)$. Where will most of its error come from?`,
      options: [
        { text: 'From μ₁: it must learn a wiggly curve from very few points', correct: true, why: md`A tree with so few units can only afford a few coarse steps, so it misses the wiggles that $\mu_0$ captures.` },
        { text: 'From μ₀: it has the most data, so it overfits', why: md`More data lets a model of fixed flexibility follow the true curve more closely, not less.` },
        { text: 'From neither: errors in the two models cancel in the subtraction', misconception: 'errors-cancel-in-difference', why: md`They would cancel only if the two models erred in the same way. A coarse $\mu_1$ and a detailed $\mu_0$ err differently.` },
      ],
      reveal: md`Next you see both fitted models against the true curves, and then their difference.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'Two models, one starved',
      body: c => md`
Each dot is one simulated user: $x$ across, outcome up. The dashed curves are the true mean outcomes without and with treatment. The stepped lines are the two trees: $\mu_0$ fitted on the controls, $\mu_1$ on the treated.

Compare how closely each stepped line follows its dashed curve. Then switch the view to the difference $\mu_1 - \mu_0$, which is the T-learner's CATE, and draw new samples.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          height: 330, directLabels: false,
          controls: [{ id: 'show', label: 'show', options: c.views, value: c.views[0] }, { id: 'again', label: 'New sample', type: 'button' }],
          view: s => {
            const r = c.runs[s.again % c.nSeeds], k = (s.again % c.nSeeds) + 1;
            if (s.show === c.views[0]) return {
              x: [-2, 2], y: [-5, 7], xLabel: 'x', yLabel: 'outcome',
              points: [
                { xs: r.ctrl.xs, ys: r.ctrl.ys, color: 1, r: 1.8, opacity: 0.35 },
                { xs: r.trt.xs, ys: r.trt.ys, color: 0, r: 3.2 },
              ],
              curves: [
                { fn: c.baseFn, color: 1, dash: true, width: 1.5 }, { fn: c.baseFn1, color: 0, dash: true, width: 1.5 },
                { x: r.xs, y: r.mu0c, color: 1, width: 2.5 }, { x: r.xs, y: r.mu1c, color: 0, width: 2.5 },
              ],
              legend: [
                { label: `controls and μ₀ (${c.n - r.nT} units)`, color: 1, kind: 'line' }, { label: `treated and μ₁ (${r.nT} units)`, color: 0, kind: 'line' },
                { label: 'true mean outcome', color: 'var(--muted)', kind: 'line', dash: true },
              ],
              readout: md`Sample ${k} of ${c.nSeeds}. Error against the true curve (root mean squared): $\mu_0$ **${fmt(r.mu0Err, 2)}**, $\mu_1$ **${fmt(r.mu1Err, 2)}**.`,
            };
            return {
              x: [-2, 2], y: [-2.5, 4.5], xLabel: 'x', yLabel: 'treatment effect',
              curves: [{ fn: c.effFn, color: 'var(--foreground)', dash: true, width: 2 }, { x: r.xs, y: r.curves['T-learner'], color: 0, width: 2.5 }],
              legend: [{ label: 'T-learner: μ₁ − μ₀', color: 0, kind: 'line' }, { label: 'true CATE: 1 + 0.5x', color: 'var(--foreground)', kind: 'line', dash: true }],
              readout: md`Sample ${k} of ${c.nSeeds}. Error of the T-learner's CATE against the true one: **${fmt(r.err.T, 2)}**.`,
            };
          },
        },
      }),
      goal: 'Switch to the difference of the two models, and look at it in at least three samples.',
      done: (c, w) => w.show === c.views[1] && w.again >= 2,
      solution: c => ({ show: c.views[1], again: 2 }),
      feedback: {
        right: c => md`
Averaged over the ${c.nSeeds} samples, $\mu_0$ is off by ${fmt(c.avgMu0, 2)} and $\mu_1$ by **${fmt(c.avgMu1, 2)}**. The coarse steps of $\mu_1$ miss the wiggles, and what it misses reappears in the difference: the T-learner's CATE swings around a true effect that is a straight line.

The waste is that $\mu_1$ spends its few data points relearning the baseline, which $\mu_0$ already knows well. The part that is new for treated units, the effect, is simple. The **X-learner** is built to use that.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'Impute each unit\'s effect',
      body: c => md`
**Stage 1** is the T-learner's: fit $\mu_0$ and $\mu_1$.

**Stage 2** uses them crosswise. Each unit has one observed outcome and one missing one. Fill the missing one with the *other* arm's model:

- a [[a:treated unit]] $i$: $\;\qa{d_i} = y_i - \mu_0(x_i)$
- a [[b:control unit]] $j$: $\;\qb{d_j} = \mu_1(x_j) - y_j$

These **imputed effects** are the dots in the figure: noisy guesses at each unit's effect, not the true individual effects, which stay unobservable.

**Stage 3** fits a model to each set of dots: $\qa{\tau_1}$ on the treated units' $\qa{d_i}$ and $\qb{\tau_0}$ on the controls' $\qb{d_j}$. Each is a direct model of the CATE (the stepped lines).

The treated dots scatter around the true line (typical miss ${fmt(c.imp.err1, 2)}), because they lean on the good $\mu_0$. The control dots carry the errors of $\mu_1$ (typical miss ${fmt(c.imp.err0, 2)}).`,
      widget: c => ({
        type: 'fnplot',
        params: {
          height: 330, directLabels: false,
          view: () => ({
            x: [-2, 2], y: [-3, 4.5], xLabel: 'x', yLabel: 'imputed effect',
            points: [
              { xs: c.imp.x0, ys: c.imp.d0, color: 1, r: 1.8, opacity: 0.35 },
              { xs: c.imp.x1, ys: c.imp.d1, color: 0, r: 3.4 },
            ],
            curves: [
              { fn: c.effFn, color: 'var(--foreground)', dash: true, width: 2 },
              { x: c.imp.grid, y: c.imp.tau0, color: 1, width: 2.5, dash: true },
              { x: c.imp.grid, y: c.imp.tau1, color: 0, width: 2.5 },
            ],
            legend: [
              { label: 'treated: y − μ₀(x), and τ₁', color: 0, kind: 'line' },
              { label: 'controls: μ₁(x) − y, and τ₀', color: 1, kind: 'line', dash: true },
              { label: 'true CATE', color: 'var(--foreground)', kind: 'line', dash: true },
            ],
          }),
        },
      }),
    },
    {
      kind: 'read', phase: 'name',
      title: 'Blend with the propensity score',
      body: c => md`
**Stage 4** blends the two CATE models. The weight is the propensity score $e(x)$, the probability of treatment given $x$:

$$\widehat{\text{CATE}}(x) = e(x)\,\qb{\tau_0(x)} + \big(1 - e(x)\big)\,\qa{\tau_1(x)}$$

Read the weights crosswise, like the imputation. [[b:τ₀]] was trained on targets built with $\mu_1$, and $\mu_1$ is trustworthy where treated units are common, which is where $e(x)$ is high. So [[b:τ₀]] gets the weight $e(x)$ and [[a:τ₁]] gets $1 - e(x)$.

Here treatment is rare everywhere (the mean of $e(x)$ is ${fmt(c.meanE, 2)}), so [[a:τ₁]] dominates: the model that leans on the well-fitted $\mu_0$.

The propensity weight is a heuristic for leaning on the better model, not the only valid choice. And it is used only to blend: the X-learner needs the same assumptions as any adjustment for $x$ (no unmeasured confounding, overlap).`,
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example: one control unit',
      body: c => md`
A **control** unit has $x = ${c.cb.x}$ and an observed outcome $y = ${c.cb.y}$. The stage 1 models give $\mu_1(${c.cb.x}) = ${c.cb.mu1}$. At this $x$ the stage 3 models give $\tau_0 = ${c.cb.tau0}$ and $\tau_1 = ${c.cb.tau1}$, and the propensity score is $e = ${c.cb.e}$.

Find this unit's imputed effect, and the X-learner's CATE estimate at its $x$.`,
      lines: [
        md`**What is missing.** The unit was not treated, so $y$ is its outcome *without* treatment. The outcome *with* treatment was never observed.`,
        c => md`**Impute it** with the treated arm's model: $d = \mu_1(x) - y = ${c.cb.mu1} - ${c.cb.y} = ${fmt(c.cb.d, 2)}$. This number is one of the training targets of $\tau_0$.`,
        c => md`**Weights.** $\tau_0$ gets $e = ${c.cb.e}$ and $\tau_1$ gets $1 - e = ${fmt(1 - c.cb.e, 2)}$.`,
        c => md`**Blend.** $${c.cb.e} \times ${fmt(c.cb.tau0, 2)} + ${fmt(1 - c.cb.e, 2)} \times ${fmt(c.cb.tau1, 2)} = ${fmt(c.cb.cate, 2)}$. The true effect at this $x$ is ${fmt(c.cb.truth, 2)}.`,
      ],
      ask: md`Why is a control unit's imputed effect $\mu_1(x) - y$, and not $y - \mu_0(x)$?`,
      options: [
        { text: 'Its observed y is already the untreated outcome. The treated outcome is the missing one, and only μ₁ can fill it', correct: true, why: md`$y - \mu_0(x)$ for a control unit is just the residual of $\mu_0$: noise around zero, with no effect in it. An effect needs one outcome of each kind, so the observed one is paired with a prediction from the other arm's model.` },
        { text: 'μ₁ is the more accurate model, so it is used wherever possible', misconception: 'slip', why: md`Here $\mu_1$ is the *less* accurate model. It is used because it is the only model of the outcome under treatment.` },
        { text: 'Subtracting in this order makes the errors of μ₀ and μ₁ cancel', misconception: 'errors-cancel-in-difference', why: md`Only one model appears in each imputed effect, so there is nothing to cancel. The error of $\mu_1$ goes straight into the control units' imputed effects.` },
      ],
    },
    {
      kind: 'numeric', phase: 'practice', id: 'impute-treated', support: true,
      title: 'Impute for a treated unit',
      body: c => md`
The X-learner imputes each unit's effect with the other arm's outcome model:

- treated unit: $d = y - \mu_0(x)$
- control unit: $d = \mu_1(x) - y$

A **treated** unit has $x = ${c.ex.x}$ and an observed outcome of $y = ${c.ex.y}$. The control-arm model predicts $\mu_0(${c.ex.x}) = ${c.ex.mu0}$ for a unit like this without treatment.

What is this unit's imputed effect?`,
      answer: c => ({ value: c.ex.d, tol: 0.015 }),
      digits: 2,
      hints: [md`For a treated unit: observed outcome minus what the control model predicts.`],
      feedback: {
        right: c => md`$${c.ex.y} - ${fmt(c.ex.mu0, 2)} = ${fmt(c.ex.d, 2)}$. In the simulation that produced this unit, the true effect at this $x$ is ${fmt(c.ex.truth, 2)}. The imputed value differs because it contains this unit's own noise and the error of $\mu_0$. Fitting $\tau_1$ to many of them smooths the noise out.`,
        wrong: c => md`Observed minus predicted-without-treatment: $${c.ex.y} - ${fmt(c.ex.mu0, 2)} = ${fmt(c.ex.d, 2)}$.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'which-tau',
      title: 'Which model to trust',
      body: c => md`
An X-learner is fitted on ${c.n} units of which only ${c.nT} are treated. It has two CATE models:

- $\tau_1$, fitted on the ${c.nT} treated units' imputed effects $y_i - \mu_0(x_i)$;
- $\tau_0$, fitted on the ${c.nC} control units' imputed effects $\mu_1(x_j) - y_j$.

Which model deserves more trust?`,
      options: [
        { text: 'τ₁: its imputed effects rely on μ₀, which was fitted on the large arm', correct: true, why: md`The quality of an imputed effect is set by the outcome model used to fill the gap. $\mu_0$ is the good one here, and $\tau_1$ only has to learn the effect from its few points.` },
        { text: 'τ₀: it was fitted on far more units', misconception: 'more-rows-better-model', why: md`It has more rows, but every one of its targets was built with $\mu_1$, the model starved of data. Many copies of a poor guess do not make a good one.` },
        { text: 'Neither: average them equally', why: md`An equal average lets the weaker model contribute half of the answer. The two are not equally reliable when the arms are unequal.` },
      ],
      hints: [md`Ask which first-stage model each set of imputed effects depends on, and how much data that model had.`],
    },
    {
      kind: 'numeric', phase: 'practice', id: 'blend-cate',
      title: 'Blend',
      body: c => md`
An X-learner has been fitted on data in which treatment is rare. At $x = ${c.pb.x}$ its two second-stage models give $\tau_0 = ${c.pb.tau0}$ (fitted on the controls' imputed effects) and $\tau_1 = ${c.pb.tau1}$ (fitted on the treated units' imputed effects). The propensity score there is $e = ${c.pb.e}$.

What is the X-learner's CATE estimate at this $x$?`,
      answer: c => ({ value: c.pb.cate, tol: 0.015 }),
      digits: 2,
      hints: [md`The propensity score weights one model and $1 - e$ the other. Which model is reliable where treated units are common?`, c => md`Weight $\tau_0$ by ${c.pb.e} and $\tau_1$ by $1 - ${c.pb.e}$.`],
      feedback: {
        right: c => md`$${c.pb.e} \times ${fmt(c.pb.tau0, 2)} + ${fmt(1 - c.pb.e, 2)} \times ${fmt(c.pb.tau1, 2)} = ${fmt(c.pb.cate, 2)}$. In the simulation behind these numbers the true effect at this $x$ is ${fmt(c.pb.truth, 2)}: the blend sits almost on $\tau_1$, and $\tau_0$ alone would have been far off. Across all units of that sample, $\tau_1$ alone misses by ${fmt(c.tau1Err, 2)} and $\tau_0$ alone by ${fmt(c.tau0Err, 2)}.`,
        wrong: c => md`$\tau_0$ takes the weight $e$ and $\tau_1$ takes $1 - e$: $${c.pb.e} \times ${fmt(c.pb.tau0, 2)} + ${fmt(1 - c.pb.e, 2)} \times ${fmt(c.pb.tau1, 2)} = ${fmt(c.pb.cate, 2)}$.`,
      },
    },
    {
      kind: 'interact', phase: 'practice', id: 'best-learner',
      title: 'S, T and X on the same data',
      body: c => md`
Simulated data: ${c.n} units, about ${pct(c.pT, 0)} treated, a wiggly baseline and a true CATE of $1 + 0.5x$ (the dashed line). The solid line is one learner's estimate of the CATE. The marks along the bottom show where the treated units are.

All three learners use the same small tree as base learner. Select the learner with the **lowest error** on this sample, then try a few new samples.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          controls: [{ id: 'learner', label: 'learner', options: c.names, value: 'T-learner' }, { id: 'again', label: 'New sample', type: 'button' }],
          height: 320, directLabels: false,
          view: s => {
            const r = c.runs[s.again % c.nSeeds], k = c.key[s.learner];
            const best = ['S', 'T', 'X'].reduce((a, b) => (r.err[b] < r.err[a] ? b : a));
            return {
              x: [-2, 2], y: [-2.5, 4.5], xLabel: 'x', yLabel: 'treatment effect',
              curves: [{ fn: c.effFn, color: 1, dash: true, label: 'true CATE' }, { x: r.xs, y: r.curves[s.learner], color: 0, label: s.learner }],
              points: [{ xs: r.treatedX, ys: r.treatedX.map(() => -2.3), color: 2, r: 2, label: 'treated units' }],
              readout: md`Sample ${(s.again % c.nSeeds) + 1} of ${c.nSeeds}: ${r.nT} treated of ${c.n}. Error against the true CATE: S **${fmt(r.err.S, 2)}**, T **${fmt(r.err.T, 2)}**, X **${fmt(r.err.X, 2)}**.`,
              out: { isBest: k === best, err: r.err[k] },
            };
          },
        },
      }),
      check: (c, w) => (w.isBest ? true : { ok: false, msg: md`The ${w.learner} has an error of ${fmt(w.err, 2)} on this sample. Another learner is lower: read the three numbers under the plot.` }),
      solution: () => ({ learner: 'X-learner' }),
      hints: [md`The readout lists the error of all three learners for the current sample.`],
      feedback: {
        right: c => md`
The X-learner has the lowest error in ${c.xWins} of the ${c.nSeeds} samples. Averaged over them: S ${fmt(c.mean.S, 2)}, T ${fmt(c.mean.T, 2)}, X **${fmt(c.mean.X, 2)}**.

Look at each failure. The T-learner's line swings: the wiggles of the baseline leak through a coarse $\mu_1$. The S-learner sits at exactly zero over stretches of $x$ where its tree never split on treatment. The X-learner's steps stay closest to the dashed line.`,
        wrong: md`Read the three errors under the plot and select the learner with the smallest.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'econml-which-arg',
      title: 'Five models, in EconML',
      body: md`
The full X-learner fits **five** models: two outcome models ($\mu_0, \mu_1$), two models of the imputed effects ($\tau_0, \tau_1$, which the book writes $\nu_0, \nu_1$), and one propensity model. In EconML each group is its own argument (highlighted).

You expect the baseline outcome to be complicated and the effect to be simple, so you want a **simpler learner for the effect** than for the outcomes. Which argument do you change?`,
      widget: { type: 'code', params: { file: 'c18-x-learner-econml.py', start: 1, highlight: [15, 18, 20], caption: 'X-learner through DoWhy and EconML (after chapter 9 of the book)' } },
      options: [
        { text: '`cate_models`', correct: true, why: md`These are the second-stage models, fitted to the imputed effects. They model the CATE directly, so their flexibility should match how complicated you expect the effect to be. If the argument is left out, EconML reuses the first-stage learners.` },
        { text: '`models`', misconception: 'slip', why: md`These are the first-stage outcome models $\mu_0$ and $\mu_1$. They have to follow the complicated baseline, so they should stay flexible.` },
        { text: '`propensity_model`', misconception: 'slip', why: md`The propensity model only supplies the weights that blend $\tau_0$ and $\tau_1$. It does not model the effect.` },
      ],
      hints: [md`Which stage's training targets are the imputed effects?`],
    },
    {
      kind: 'choice', phase: 'transfer', id: 'x-wiggly-effect',
      title: 'Swap the roles',
      body: c => md`
In one simulated world (${c.n} units, about ${pct(c.pT, 0)} treated, small trees as base learners) the baseline outcome was wiggly and the effect a straight line. There the X-learner's CATE error averaged ${fmt(c.mean.X, 2)}, against ${fmt(c.mean.T, 2)} for the T-learner.

Now swap the roles: the **baseline is a straight line** in $x$ and the **effect is wiggly**. Same sample size, same share treated, same learners. What do you expect?`,
      options: [
        { text: 'The advantage goes: it came from the effect being simpler than the baseline', correct: true, why: c => md`When the effect is the hard part, $\tau_1$ has to learn a wiggly curve from the few treated units, which is the problem $\mu_1$ had. Average error in the swapped world over ${c.nSeeds} samples: S ${fmt(c.rev.S, 2)}, T **${fmt(c.rev.T, 2)}**, X ${fmt(c.rev.X, 2)}, with the T-learner ahead of the X-learner in ${c.rev.tWins} of ${c.nSeeds}. This is one simulation, not a law: which learner wins depends on the data.` },
        { text: 'The X-learner still wins clearly: it uses more models, so it extracts more information', misconception: 'more-models-better', why: c => md`Each extra model adds its own estimation error. More stages help only when they make the learning problem easier. In the swapped world the X-learner averaged ${fmt(c.rev.X, 2)} and the T-learner ${fmt(c.rev.T, 2)}.` },
        { text: 'The X-learner still wins clearly: the propensity weighting always protects it', why: md`The weighting chooses between $\tau_0$ and $\tau_1$. It cannot help when both are poor.` },
      ],
      hints: [md`In the first world, which model had the easy job, and why was it easy?`],
    },
    {
      kind: 'choice', phase: 'transfer', id: 'x-hidden-confounder',
      title: 'What the five models cannot see',
      body: md`
A clinic's records hold each patient's age, whether they chose a new physiotherapy programme (few did), and their mobility a year later. Fitter patients were more likely to choose the programme, and fitness was not recorded.

An analyst fits an X-learner on age and says: "It includes a propensity model, so who chose the programme is accounted for." What is the sound reading?`,
      options: [
        { text: 'All five models see only age. Fitness still drives both the choice and the outcome, so the estimate is confounded', correct: true, why: md`The X-learner is an estimator: it turns an identified quantity into a number. Here the effect is not identified from age alone. The outcome models attribute the fitter patients' better mobility to the programme, and a propensity model of age cannot know about fitness.` },
        { text: 'The propensity model corrects for self-selection, measured or not', misconception: 'propensity-balances-unobserved', why: md`A propensity score is fitted on the measured covariates and balances only those. In the X-learner it does even less: it only sets the blend between $\tau_0$ and $\tau_1$.` },
        { text: 'Five models are harder to bias than one, so the X-learner is safer than a plain regression', misconception: 'more-models-better', why: md`All five are fitted on the same incomplete data and share the same blind spot. More models change the variance and the fit, not what the data can identify.` },
        { text: 'With few treated patients the X-learner is the right tool, so the estimate can be trusted', why: md`Unbalanced arms are where the X-learner tends to be efficient. Efficiency is a statement about noise, and says nothing about an open backdoor path.` },
      ],
      hints: [md`Which variables does each of the five models get as input?`],
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-x-learner',
      title: 'From memory',
      body: md`Without looking back: what are the four stages of the X-learner, which five models does it fit, and when does it help compared with a T-learner?`,
      model: md`
Stage 1: fit an outcome model per arm, $\mu_0$ and $\mu_1$. Stage 2: impute each unit's effect with the other arm's model, $y - \mu_0(x)$ for treated units and $\mu_1(x) - y$ for controls. Stage 3: fit a model to each set of imputed effects, $\tau_1$ and $\tau_0$. Stage 4: blend them as $e(x)\,\tau_0(x) + (1 - e(x))\,\tau_1(x)$. That is two outcome models, two effect models and a propensity model.

It helps when the arms are very unequal and the effect is simpler than the baseline: the large arm's outcome model does the hard work and the small arm only has to reveal the effect. It does not help when the effect is the hard part, and it does nothing about unmeasured confounding.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: c => md`
- **Four stages:** outcome models $\mu_0$, $\mu_1$; imputed effects $y - \mu_0(x)$ (treated) and $\mu_1(x) - y$ (controls); a model of each set, $\tau_1$ and $\tau_0$; the blend $e(x)\,\tau_0(x) + (1 - e(x))\,\tau_1(x)$.
- It is designed for **unbalanced arms**. In the main simulation (about ${pct(c.pT, 0)} treated) its average error was ${fmt(c.mean.X, 2)}, against ${fmt(c.mean.T, 2)} for T and ${fmt(c.mean.S, 2)} for S. With half the units treated, T improved to ${fmt(c.bal.T, 2)} and X led by less (${fmt(c.bal.X, 2)}).
- The gain depended on the effect being simpler than the baseline. With a wiggly effect it lost to the T-learner.
- With plain linear regression at every stage it reproduced the T-learner exactly: the extra stages matter only for base learners that adapt to how much data they get.
- The assumptions (no unmeasured confounding, overlap) are unchanged.

Next: doubly robust estimation, which combines an outcome model and a propensity model so that one can cover for the other.`,
    },
  ],
};
