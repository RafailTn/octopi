import { md, fmt } from '../../../app/runtime/md.js';

export default {
  id: 'c20-double-ml',
  title: 'Double machine learning',
  track: 'causal',
  minutes: 14,
  question: 'The confounder is measured, but it acts along a curve you do not know and the treatment is a dose. How do you let a flexible learner handle the curve and still get one honest effect estimate?',
  summary: 'Estimate an effect by removing what the confounders predict from both treatment and outcome, and explain why the nuisance models must be fitted on different rows from the rows they residualise.',
  prereqs: ['c19-doubly-robust'],
  sources: [{ book: 'molak', chapter: 10 }, { note: '10 - Advanced Estimators, Experiments, and Evaluations' }],
  misconceptions: {
    'adjusted-means-removed': 'Thinking a confounder is dealt with once it is in the model, whatever functional form was fitted',
    'crossfit-removes-confounding': 'Thinking cross-fitting removes confounding, when it only removes overfitting bias',
    'more-data-fixes-confounding': 'Expecting a larger observational sample to remove confounding',
    'flexible-learner-finds-hidden': 'Expecting a flexible learner to recover a confounder that was never measured',
    'nuisance-includes-treatment': 'Putting the treatment among the predictors of the outcome nuisance model',
    'overfit-is-only-noise': 'Thinking an overfitted nuisance model only adds noise to the effect estimate',
  },

  setup({ E }) {
    const S = E.summary, C = E.causal, theta = 1.5;
    const slopeOf = (rt, ry) => { let a = 0, b = 0; for (let i = 0; i < rt.length; i++) { a += rt[i] * ry[i]; b += rt[i] * rt[i]; } return { sxy: a, sxx: b, slope: a / b }; };
    const shownSums = r => { const s = slopeOf(r.rt, r.ry), sxy = S.round(s.sxy, 1), sxx = S.round(s.sxx, 1); return { sxy, sxx, ratio: sxy / sxx, exact: s.slope }; };

    // ---- a linear world, for the Frisch-Waugh-Lovell check and the worked example ----
    const rl = new E.RNG('c20-linear'), lin = { x1: [], x2: [], t: [], y: [] };
    for (let i = 0; i < 400; i++) {
      const a = rl.normal(0, 1), b = rl.normal(0, 1), t = 0.8 * a - 0.5 * b + rl.normal(0, 1);
      lin.x1.push(a); lin.x2.push(b); lin.t.push(t); lin.y.push(theta * t + 1.2 * a + 0.7 * b + rl.normal(0, 1));
    }
    const linFull = E.fit.olsCols([lin.t, lin.x1, lin.x2], lin.y).beta[1];
    const linNaive = E.fit.simpleRegression(lin.t, lin.y).slope;
    const fwl = slopeOf(E.fit.olsCols([lin.x1, lin.x2], lin.t).residuals, E.fit.olsCols([lin.x1, lin.x2], lin.y).residuals);
    // the worked example: the same linear world, two-fold cross-fitted with linear nuisance models
    const linDml = C.dml(lin.t, lin.y, [lin.x1, lin.x2], { learner: C.learners.linear, crossFit: true });
    const ex = shownSums({ rt: linDml.residT, ry: linDml.residY });

    // ---- a curved world: the confounder acts through x squared ----
    const world = (n, seed, hidden = 0) => {
      const r = new E.RNG(seed), d = { x: [], t: [], y: [] };
      for (let i = 0; i < n; i++) {
        const x = r.unif(-2, 2), u = hidden ? r.normal(0, 1) : 0, t = 0.8 * x * x + hidden * u + r.normal(0, 1);
        d.x.push(x); d.t.push(t); d.y.push(theta * t + 2 * x * x + 0.5 * x + 1.5 * hidden * u + r.normal(0, 1));
      }
      return d;
    };
    const n = 300, d = world(n, 'c20-world');
    const centre = v => { const m = S.mean(v); return v.map(q => q - m); };
    const naive = E.fit.simpleRegression(d.t, d.y).slope;
    const lineT = E.fit.olsCols([d.x], d.t).residuals, lineY = E.fit.olsCols([d.x], d.y).residuals;
    const straight = slopeOf(lineT, lineY);
    const regAdj = E.fit.olsCols([d.t, d.x], d.y).beta[1];          // Y ~ T + X: the same number as `straight`, by FWL
    const flex = C.dml(d.t, d.y, [d.x], { learner: C.learners.knn(15), crossFit: true });
    const models = ['a straight line in X', 'a flexible learner (15 nearest neighbours)'];
    const raw = { rt: centre(d.t), ry: centre(d.y) };
    const resid = { [models[0]]: { rt: lineT, ry: lineY }, [models[1]]: { rt: flex.residT, ry: flex.residY } };
    // The figure: remove a share f of each model's prediction from both T and Y. f = 0 is the raw (centred) data, f = 1 the residuals.
    const frames = 10;
    const ends = d.x.map((x, i) => (Math.abs(x) > 1.2 ? i : -1)).filter(i => i >= 0), middle = d.x.map((x, i) => (Math.abs(x) <= 1.2 ? i : -1)).filter(i => i >= 0);
    const stage = (model, k) => {
      const f = k / frames, r = resid[model] || resid[models[0]];
      const xs = raw.rt.map((v, i) => (1 - f) * v + f * r.rt[i]), ys = raw.ry.map((v, i) => (1 - f) * v + f * r.ry[i]);
      return { xs, ys, slope: slopeOf(xs, ys).slope, f };
    };
    const pr = shownSums(resid[models[1]]);

    // ---- overfitting and cross-fitting, over many simulated worlds ----
    // Fast one-dimensional nearest neighbours: neighbour order once per world, then any k.
    const orderOf = x => x.map(xi => { const dist = x.map(xj => Math.abs(xj - xi)); return x.map((_, j) => j).sort((a, b) => dist[a] - dist[b]); });
    const foldOf = m => { const a = new Array(m); new E.RNG(1).permutation(m).forEach((u, pos) => { a[u] = pos % 2; }); return a; };
    const knnResid = (ord, v, k, fold, cross) => v.map((vi, i) => { let s = 0, c = 0; for (const j of ord[i]) { if (!cross || fold[j] !== fold[i]) { s += v[j]; if (++c === k) break; } } return vi - s / c; });
    const quadResid = (x, v, fold, cross) => {
      if (!cross) return E.fit.olsCols([x, x.map(q => q * q)], v).residuals;
      const out = new Array(v.length);
      for (const f of [0, 1]) {
        const tr = x.map((_, i) => i).filter(i => fold[i] !== f), b = E.fit.olsCols([tr.map(i => x[i]), tr.map(i => x[i] * x[i])], tr.map(i => v[i])).beta;
        x.forEach((xi, i) => { if (fold[i] === f) out[i] = v[i] - b[0] - b[1] * xi - b[2] * xi * xi; });
      }
      return out;
    };
    const ks = [2, 3, 5, 10, 25], nSeeds = 40, m = 200, fold = foldOf(m);
    const key = (k, cross) => `${k}-${cross ? 1 : 0}`;
    const mixed = {}, same = {};
    for (const k of ks) for (const cross of [false, true]) { mixed[key(k, cross)] = []; same[key(k, cross)] = []; }
    let engineGap = 0;
    for (let s = 0; s < nSeeds; s++) {
      const w = world(m, `c20-rep-${s}`), ord = orderOf(w.x);
      for (const cross of [false, true]) {
        const rtQuad = quadResid(w.x, w.t, fold, cross);
        for (const k of ks) {
          const ry = knnResid(ord, w.y, k, fold, cross);
          mixed[key(k, cross)].push(slopeOf(rtQuad, ry).slope);
          same[key(k, cross)].push(slopeOf(knnResid(ord, w.t, k, fold, cross), ry).slope);
        }
        // the hand-written version with the same learner on both sides is the engine's dml()
        if (s === 0) engineGap = Math.max(engineGap, Math.abs(same[key(2, cross)][0] - C.dml(w.t, w.y, [w.x], { learner: C.learners.knn(2), crossFit: cross }).effect));
      }
    }
    const meanOf = (tab, k, cross) => S.mean(tab[key(k, cross)]);
    const kAsk = 5, shareAnswer = theta * (1 - 1 / kAsk);

    // ---- a hidden confounder: more data does not help ----
    const hidSmall = world(500, 'c20-hidden-a', 1), hidLarge = world(5000, 'c20-hidden-b', 1);
    const hid = [hidSmall, hidLarge].map(w => C.dml(w.t, w.y, [w.x], { learner: C.learners.quadratic, crossFit: true }));

    return {
      theta, n, m, nSeeds, ks, naive, straight: straight.slope, regAdj, flex: { effect: flex.effect, se: flex.se, lo: flex.effect - 1.96 * flex.se, hi: flex.effect + 1.96 * flex.se },
      models, stage, frames, ends, middle, pr, ex,
      linFull, linNaive, fwl: fwl.slope, fwlDiff: Math.abs(fwl.slope - linFull), linDml: linDml.effect,
      mixed, same, key, meanOf, engineGap, kAsk, shareAnswer,
      over2: meanOf(mixed, 2, false), cross2: meanOf(mixed, 2, true), same2: meanOf(same, 2, false), same2cross: meanOf(same, 2, true),
      overAsk: meanOf(mixed, kAsk, false),
      hidSmall: hid[0].effect, hidLarge: hid[1].effect, hidLargeSe: hid[1].se,
    };
  },

  claims: [
    c => c.fwlDiff < 1e-9,                                              // Frisch-Waugh-Lovell holds exactly
    c => Math.abs(c.regAdj - c.straight) < 1e-9,                         // so "Y ~ T + X" is the straight-line partialling out
    c => Math.abs(c.linFull - c.theta) < 0.15 && c.linNaive > c.theta + 0.2,
    c => Math.abs(c.ex.exact - c.linDml) < 1e-9 && Math.abs(c.ex.ratio - c.ex.exact) < 0.002 && Math.abs(c.ex.ratio - c.linFull) < 0.03,
    c => c.naive > c.theta + 0.5 && c.straight > c.theta + 0.5,          // straight-line adjustment leaves the bias in
    c => Math.abs(c.straight - c.naive) < 0.1,
    c => c.flex.lo < c.theta && c.theta < c.flex.hi && Math.abs(c.flex.effect - c.theta) < 0.2,
    c => Math.abs(c.stage(c.models[0], 0).slope - c.naive) < 1e-9 && Math.abs(c.stage(c.models[0], c.frames).slope - c.straight) < 1e-9,
    c => Math.abs(c.stage(c.models[1], c.frames).slope - c.flex.effect) < 1e-9,
    c => Math.abs(c.stage(c.models[0], c.frames).slope - c.theta) > 0.2 && Math.abs(c.stage(c.models[1], c.frames).slope - c.theta) < 0.2,
    c => Math.abs(c.pr.ratio - c.flex.effect) < 0.002,
    c => c.engineGap < 1e-9,                                             // hand-written symmetric version equals E.causal.dml
    c => c.ks.every(k => Math.abs(c.meanOf(c.mixed, k, false) - c.theta * (1 - 1 / k)) < 0.08),   // overfit outcome model shrinks the estimate
    c => c.ks.every(k => Math.abs(c.meanOf(c.mixed, k, true) - c.theta) < 0.08),                  // cross-fitting removes it
    c => Math.abs(c.same2 - c.theta) < 0.08 && Math.abs(c.same2cross - c.theta) < 0.08,           // same smoother on both sides: shrinkage cancels
    c => Math.abs(c.overAsk - c.shareAnswer) < 0.08 && Math.abs(c.shareAnswer - 1.2) < 1e-12,
    c => c.hidSmall > c.theta + 0.4 && c.hidLarge > c.theta + 0.4 && c.hidLargeSe < 0.05,
  ],

  steps: [
    {
      kind: 'read', phase: 'hook',
      title: 'A dose, a curve and a confounder',
      body: c => md`
A simulated labour market. For each of ${c.n} people you have:

- $T$: hours of training taken (a **continuous** treatment, a dose)
- $Y$: earnings afterwards
- $X$: years of experience, centred

The truth is built in: each extra hour of training raises earnings by **${fmt(c.theta, 1)}**. Experience drives both training and earnings, and it does so along a **curve**: people at both ends of the experience range train more and earn more.

A plain regression of $Y$ on $T$ gives a slope of **${fmt(c.naive, 2)}**. The confounder inflates it.

The estimators so far needed a propensity score, which exists only for a yes/no treatment. Here the treatment is a dose.`,
    },
    {
      kind: 'predict', phase: 'hook',
      title: 'Adjust for it',
      body: c => md`
Simulated data on ${c.n} people: each hour of training truly raises earnings by ${fmt(c.theta, 1)}, and the slope of earnings on training alone is ${fmt(c.naive, 2)}. Experience is the **only** confounder, it is measured, and it acts along a U-shaped curve.

You do the standard thing and add experience to the regression: $Y \sim T + X$.

What coefficient do you expect for training?`,
      options: [
        { text: c => `Close to ${fmt(c.theta, 1)}: the only confounder is now in the model`, misconception: 'adjusted-means-removed', why: md`The right variable is in the model, but the model lets it act only along a straight line.` },
        { text: c => `Still close to ${fmt(c.naive, 2)}: almost nothing changes`, correct: true, why: md`A straight line fitted to a U-shaped dependence is nearly flat, so it removes almost none of what experience does.` },
        { text: 'Below zero: adjusting overcorrects', why: md`Nothing here pushes the estimate past the truth. The adjustment is too weak, not too strong.` },
      ],
      reveal: c => md`
The coefficient is **${fmt(c.regAdj, 2)}**, against a true effect of ${fmt(c.theta, 1)}. The adjustment set is right. The functional form is wrong.

Next you will see what the regression did to the data, and what a learner that can follow the curve does instead.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'Take out what experience predicts',
      body: c => md`
Each dot is one person. At the start it shows their training (horizontal) and earnings (vertical), both centred. People at either end of the experience range are drawn separately from those in the middle.

Now predict training from experience, predict earnings from experience, and **subtract** the predictions. The stepper removes them a tenth at a time, so you can watch the cloud change. What is left at the end are the **residuals**: the part of each person's training and earnings that experience did not predict.

The solid line is the slope through the cloud. The dashed line has the true slope, ${fmt(c.theta, 1)}.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          controls: [
            { id: 'model', label: 'predict T and Y from X with', options: c.models, value: c.models[0] },
            { id: 'k', label: 'tenths of the prediction removed', type: 'stepper', min: 0, max: c.frames, value: 0, interval: 350 },
          ],
          height: 330, directLabels: false,
          view: s => {
            const r = c.stage(s.model, s.k);
            return {
              x: [-4, 5], y: [-9, 15], xLabel: 'training, less what experience predicts', yLabel: 'earnings, less what experience predicts',
              points: [
                { xs: c.middle.map(i => r.xs[i]), ys: c.middle.map(i => r.ys[i]), color: 1, r: 3.2, opacity: 0.85, label: 'middle of the experience range' },
                { xs: c.ends.map(i => r.xs[i]), ys: c.ends.map(i => r.ys[i]), color: 4, r: 3.2, opacity: 0.85, label: 'either end of the range' },
              ],
              curves: [{ fn: x => r.slope * x, color: 0, label: `slope through the cloud: ${r.slope.toFixed(2)}` }, { fn: x => c.theta * x, color: 2, dash: true, label: `true effect: ${c.theta.toFixed(1)}` }],
              readout: md`${s.k * 10}% of the prediction removed. Slope: **${fmt(r.slope, 2)}**. True effect: ${fmt(c.theta, 1)}.`,
              out: { slope: r.slope },
            };
          },
        },
      }),
      goal: c => `Step each way of predicting to 100% removed. Leave the figure on the one whose final slope is within 0.2 of the true effect, ${fmt(c.theta, 1)}.`,
      done: (c, w) => w.k === c.frames && Math.abs(w.slope - c.theta) < 0.2,
      solution: c => ({ model: c.models[1], k: c.frames }),
      feedback: {
        right: c => md`
With the straight line the cloud barely moves and the slope ends at ${fmt(c.straight, 2)}: exactly the coefficient of the regression $Y \sim T + X$. The people at either end of the range stay up and to the right, because experience is still in both residuals.

With the flexible learner the two groups fall on top of each other and the slope is **${fmt(c.flex.effect, 2)}** (95% interval ${fmt(c.flex.lo, 2)} to ${fmt(c.flex.hi, 2)}), which covers ${fmt(c.theta, 1)}. That learner predicts each person from the 15 people closest in experience. It was never told the shape of the curve.`,
      },
    },
    {
      kind: 'predict', phase: 'explore',
      title: 'A learner that is too flexible',
      body: c => md`
Flexible learners can overfit. Take the extreme case: predict each person's earnings as the average over their **2** nearest neighbours in experience, fitted on the same people whose residuals you then take. Each person is their own nearest neighbour, so half of every prediction is that person's own earnings.

The model for training is kept well behaved (a quadratic curve). True effect: ${fmt(c.theta, 1)}.

What happens to the slope of residual on residual?`,
      options: [
        { text: 'It shrinks towards zero', correct: true, why: md`The outcome model has memorised part of each person's own earnings, including the part caused by their training.` },
        { text: 'It stays near the true effect: residuals are residuals', why: md`In-sample residuals of an overfitted model are too small in a specific way: they have lost part of the signal as well as part of the noise.` },
        { text: 'It scatters more widely but stays centred on the truth', misconception: 'overfit-is-only-noise', why: md`Noise alone would make the estimate less precise without pushing it one way. Here there is a systematic pull.` },
      ],
      reveal: c => md`
Averaged over ${c.nSeeds} simulated datasets of ${c.m} people, the estimate is **${fmt(c.over2, 2)}**: about half of ${fmt(c.theta, 1)}.

The prediction for person $i$ contains half of $Y_i$, and $Y_i$ contains $\theta T_i$. So the outcome model has swallowed half of the treatment's contribution before the final regression sees it. With $k$ neighbours it swallows a share of about $1/k$.

This is **overfitting bias**. It needs no confounding and no wrong assumption: experience is measured and the learner can follow the curve. It comes only from letting a model predict the rows it was trained on.`,
    },
    {
      kind: 'interact', phase: 'explore', id: 'crossfit-fixes-overfit',
      title: 'Cross-fitting',
      body: c => md`
An outcome model that averages each person's $k$ nearest neighbours, fitted on the same rows it residualises, pulls the effect estimate towards zero (true effect ${fmt(c.theta, 1)}).

The fix is **cross-fitting**: split the data into folds, fit the models on one fold and take residuals on the other, then swap. No prediction ever uses the row it is predicting.

Each dot is the estimate from one of ${c.nSeeds} simulated datasets of ${c.m} people. The lower lane is without cross-fitting. Turning cross-fitting on fills the upper lane.

**Keep the overfitting learner (2 or 3 neighbours) and get the mean estimate within 0.1 of ${fmt(c.theta, 1)}.**`,
      widget: c => ({
        type: 'fnplot',
        params: {
          controls: [
            { id: 'k', label: 'neighbours k in the outcome model', options: c.ks, value: 2 },
            { id: 'cross', label: 'cross-fitting', type: 'toggle', value: false },
          ],
          height: 350, grid: false,
          view: s => {
            const k = Number(s.k), off = c.mixed[c.key(k, false)], on = c.mixed[c.key(k, true)];
            const mOff = c.meanOf(c.mixed, k, false), mOn = c.meanOf(c.mixed, k, true), mean = s.cross ? mOn : mOff;
            return {
              x: [0, 2.4], y: [-0.1, 2], xLabel: 'estimated effect of one hour of training',
              yCats: ['same rows', 'cross-fitted'],
              dotplots: [{ values: off, base: 0, height: 0.85, color: 1, bins: 48 }, ...(s.cross ? [{ values: on, base: 1, height: 0.85, color: 0, bins: 48 }] : [])],
              vlines: [{ x: c.theta, label: 'true effect', dash: true }],
              readout: s.cross
                ? md`k = ${k}. Mean estimate without cross-fitting: ${fmt(mOff, 2)}. With cross-fitting: **${fmt(mOn, 2)}**.`
                : md`k = ${k}, cross-fitting **off**: mean estimate **${fmt(mOff, 2)}**. The self-prediction argument gives about $${fmt(c.theta, 1)} \times (1 - 1/${k}) = ${fmt(c.theta * (1 - 1 / k), 2)}$.`,
              out: { mean },
            };
          },
        },
      }),
      check: (c, w) => (Number(w.k) <= 3 && Math.abs(w.mean - c.theta) < 0.1 ? true : { ok: false, msg: Number(w.k) > 3 ? md`A larger $k$ overfits less, so the bias gets smaller, but it does not vanish and you had to know to tune it. Go back to 2 or 3 neighbours and fix the problem another way.` : md`The mean is ${fmt(w.mean, 2)}, still far from ${fmt(c.theta, 1)}. The learner is predicting people it was trained on.` }),
      solution: () => ({ k: 2, cross: true }),
      wrongExample: () => ({ k: 25, cross: false }),
      hints: [md`Changing $k$ only changes how much is swallowed. Change which rows the model is allowed to see.`, md`Turn cross-fitting on.`],
      feedback: {
        right: c => md`
With cross-fitting, even the 2-neighbour learner gives a mean of ${fmt(c.cross2, 2)}. The model is as wiggly as before, but its errors on held-out people are unrelated to those people's own noise, so nothing is swallowed.

One detail about this demonstration. The shrinkage appears because the two models differ. If the *same* nearest-neighbour smoother is used for both $T$ and $Y$ without cross-fitting, both residuals shrink by the same factor and the ratio is unharmed: the mean is ${fmt(c.same2, 2)} here. You cannot count on that cancellation with real learners, which is why the method always cross-fits.`,
        wrong: md`Not yet.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'Partialling out',
      body: c => md`
What you did in the scatter plot is **partialling out**: remove from the treatment and from the outcome everything the confounders predict, then regress what is left on what is left.

$$\qa{\hat\theta} = \frac{\sum_i \tilde T_i \, \tilde Y_i}{\sum_i \tilde T_i^{\,2}}$$

- $\tilde T_i = T_i - \hat m(X_i)$ is the training residual, the horizontal position of a dot at 100% removed.
- $\tilde Y_i = Y_i - \hat\ell(X_i)$ is the earnings residual, its vertical position.
- $\qa{\hat\theta}$ is [[a:the slope through the cloud]], to be compared with [[c:the true effect]].

$\hat m$ and $\hat\ell$ are the two prediction models. They are called **nuisance functions**: you need them, but only the slope is of interest.

When both are linear regressions, $\qa{\hat\theta}$ **equals** the coefficient of $T$ in the multiple regression (the **Frisch-Waugh-Lovell theorem**). In a linear simulated world of 400 people the two routes give ${fmt(c.linFull, 4)} and ${fmt(c.fwl, 4)}, differing by less than $10^{-9}$. Regression adjustment is partialling out with straight lines.`,
    },
    {
      kind: 'read', phase: 'name',
      title: 'Double machine learning',
      body: md`
**Double machine learning** (DML) is partialling out with two changes:

1. The two nuisance functions come from **any flexible learner** ("double": one for the outcome, one for the treatment). This handles confounders with unknown functional forms.
2. The residuals are **cross-fitted**: each row's residuals come from models fitted on other rows. This removes **overfitting bias**.

The residual-on-residual step (**orthogonalisation**) is the part that removes the second bias, **regularisation bias**. Flexible learners are usually regularised, so their nuisance predictions are slightly off on purpose; orthogonalisation makes the estimate of $\theta$ insensitive, to first order, to those small nuisance errors instead of inheriting them. Cross-fitting handles the first bias and orthogonalisation the second.

The model behind it is the **partially linear model**:

$$\begin{gathered} Y = \theta\, T + f_Y(X) + \varepsilon_Y \\ T = f_T(X) + \varepsilon_T \end{gathered}$$

The curves $f_Y$ and $f_T$ may be anything. The effect $\theta$ is one number per unit of dose, so the treatment can be continuous and no propensity score is needed.

Keep the repairs apart. Flexible learners repair a wrong functional form. Cross-fitting repairs overfitting bias, and orthogonalisation repairs regularisation bias. **Neither repairs a wrong adjustment set**: DML is still backdoor adjustment, and $X$ must hold every confounder and no bad control.`,
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example: two folds',
      body: c => md`
A simulated linear world: 400 people, two measured confounders $X_1, X_2$, true effect ${fmt(c.theta, 1)}. The slope of $Y$ on $T$ alone is ${fmt(c.linNaive, 2)}. Estimate the effect by double machine learning with two folds and linear nuisance models.`,
      lines: [
        md`Split the 400 people at random into fold A and fold B, 200 each.`,
        md`On fold A, fit $\hat\ell$ (predict $Y$ from $X_1, X_2$) and $\hat m$ (predict $T$ from $X_1, X_2$). Neither model sees the other variable: $T$ is not a predictor of $Y$ here.`,
        md`For every person in fold B, compute $\tilde Y = Y - \hat\ell(X)$ and $\tilde T = T - \hat m(X)$. Then swap the folds, so all 400 people have residuals from models that never saw them.`,
        c => md`Sum over all 400: $\sum \tilde T \tilde Y = ${fmt(c.ex.sxy, 1)}$ and $\sum \tilde T^{2} = ${fmt(c.ex.sxx, 1)}$.`,
        c => md`Divide: $\hat\theta = ${fmt(c.ex.sxy, 1)} / ${fmt(c.ex.sxx, 1)} = ${fmt(c.ex.ratio, 3)}$. The multiple regression $Y \sim T + X_1 + X_2$ gives ${fmt(c.linFull, 3)} on the same data: close, and no longer identical, because the residuals now come from held-out fits.`,
      ],
      ask: md`Why are each person's residuals taken from models fitted on the *other* fold?`,
      options: [
        { text: 'A model predicting a row it was trained on has partly memorised that row, so its residual has lost some of the treatment\'s contribution', correct: true, why: md`That loss is overfitting bias. Held-out predictions cannot contain the row's own outcome, so the residual keeps all of the treatment's contribution.` },
        { text: 'Splitting the data blocks the backdoor path through the confounders', misconception: 'crossfit-removes-confounding', why: md`The path is blocked by what the nuisance models predict from $X_1$ and $X_2$, in either fold. Splitting changes which rows a model sees, not which variables are adjusted for.` },
        { text: 'It checks how well the nuisance models predict, as cross-validation does', why: md`The mechanics resemble cross-validation, but no prediction score is computed. The held-out predictions are used, as residuals, to remove a bias.` },
      ],
    },
    {
      kind: 'numeric', phase: 'practice', id: 'theta-from-residual-sums', support: true,
      title: 'The final division',
      body: c => md`
Your turn, same last step. Double machine learning ends with a regression of the outcome residual $\tilde Y$ on the treatment residual $\tilde T$:

$$\hat\theta = \frac{\sum_i \tilde T_i \, \tilde Y_i}{\sum_i \tilde T_i^{\,2}}$$

For ${c.n} simulated people, cross-fitted residuals from a flexible learner give $\sum \tilde T_i \tilde Y_i = ${fmt(c.pr.sxy, 1)}$ and $\sum \tilde T_i^{\,2} = ${fmt(c.pr.sxx, 1)}$.

What is $\hat\theta$?`,
      answer: c => ({ value: c.pr.ratio, tol: 0.01 }),
      digits: 2,
      hints: [md`Divide the first sum by the second.`],
      feedback: {
        right: c => md`$${fmt(c.pr.sxy, 1)} / ${fmt(c.pr.sxx, 1)} \approx ${fmt(c.pr.ratio, 2)}$. Every DML estimate ends with this one division. What differs between analyses is how the residuals were made.`,
        wrong: c => md`It is the ratio of the two sums: $${fmt(c.pr.sxy, 1)} / ${fmt(c.pr.sxx, 1)}$.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'model-y-target',
      title: 'The same recipe in EconML',
      body: md`
This is double machine learning with EconML's \`LinearDML\`, for hours of training (a dose) and earnings. The two learners are \`model_y\` and \`model_t\`, and \`cv\` is the number of cross-fitting folds.

What is \`model_y\` trained to predict?`,
      widget: { type: 'code', params: { file: 'c20-double-ml-lineardml.py', highlight: [6, 7], caption: 'EconML LinearDML (minimal example)' } },
      options: [
        { text: 'The outcome from the confounders only, leaving the treatment out', correct: true, why: md`It estimates $E[Y \mid X]$. Its residual is the part of the outcome the confounders cannot explain, and that part still contains the treatment's contribution, which the final regression picks up.` },
        { text: 'The outcome from the confounders and the treatment', misconception: 'nuisance-includes-treatment', why: md`That is the outcome model of an S-learner. Here the treatment must stay out, or the model would absorb the effect you want to measure in the final step.` },
        { text: 'The treatment effect for each person', why: md`Neither nuisance model outputs an effect. The effect comes from the final regression of residual on residual.` },
      ],
      hints: [md`In partialling out, what was $Y$ regressed on before its residual was taken?`],
    },
    {
      kind: 'numeric', phase: 'practice', id: 'overfit-share-swallowed',
      title: 'How much is swallowed',
      body: c => md`
An analyst partials out a confounder **without cross-fitting**. The outcome model predicts each person's outcome as the average over their **${c.kAsk} nearest neighbours**, and each person counts as their own nearest neighbour. The treatment model is a smooth curve that does not overfit. The true effect is ${fmt(c.theta, 1)} per unit of treatment.

Roughly what value will the residual-on-residual slope centre on?`,
      answer: c => ({ value: c.shareAnswer, tol: 0.04 }),
      digits: 2,
      hints: [c => md`What share of each prediction is the person's own outcome when it is one of ${c.kAsk} values averaged?`, md`That share of the treatment's contribution is removed with the prediction. The rest is what the final regression sees.`],
      feedback: {
        right: c => md`Each prediction contains $1/${c.kAsk}$ of the person's own outcome, and so $1/${c.kAsk}$ of $\theta T_i$. The residual keeps the rest: $${fmt(c.theta, 1)} \times (1 - 1/${c.kAsk}) = ${fmt(c.shareAnswer, 2)}$. Over ${c.nSeeds} simulated datasets the mean estimate was ${fmt(c.overAsk, 2)}. The argument is approximate (it ignores what the neighbours contribute), but it gives the size of the pull.`,
        wrong: c => md`The model's prediction for person $i$ includes $Y_i / ${c.kAsk}$, which carries one part in ${c.kAsk} of the treatment's contribution. Subtracting the prediction leaves $1 - 1/${c.kAsk}$ of it, so the slope centres near $${fmt(c.theta, 1)} \times (1 - 1/${c.kAsk})$.`,
      },
    },
    {
      kind: 'order', phase: 'practice', id: 'dml-steps-order',
      body: md`Put the steps of double machine learning with two folds in order.`,
      items: [
        'Split the data at random into fold A and fold B',
        'On fold A, fit one model predicting the outcome from the confounders and one predicting the treatment from the confounders',
        'On fold B, subtract those predictions to get outcome residuals and treatment residuals',
        'Swap the roles of the folds so that every row has residuals',
        'Regress outcome residual on treatment residual: the slope is the effect estimate',
      ],
      hints: [md`Models are fitted before they predict, and they predict rows they have not seen.`, md`The final regression needs residuals for all rows, so the swap comes before it.`],
      feedback: {
        right: md`Fit on one part, residualise the other, swap, then one small regression. Some descriptions estimate the slope within each fold and average the two estimates, where this one pools the residuals. Both versions are in use.`,
        wrong: md`Split first. Fit the two nuisance models on one fold, compute residuals on the other, swap, and only then run the residual-on-residual regression.`,
      },
    },
    {
      kind: 'choice', phase: 'transfer', id: 'hidden-confounder-more-data',
      title: 'Ten times the data',
      body: c => md`
A new simulated world. Each hour of training truly raises earnings by ${fmt(c.theta, 1)}, but a second common cause of training and earnings (motivation, say) was **never measured**.

Cross-fitted double machine learning that adjusts for experience alone gives ${fmt(c.hidSmall, 2)} with 500 people.

You collect ten times as much data: 5,000 people. What do you expect?`,
      options: [
        { text: c => `About the same wrong answer (${fmt(c.hidLarge, 2)}), now with a narrow interval around it`, correct: true, why: c => md`The standard error falls to ${fmt(c.hidLargeSe, 3)}, so the estimate is precisely wrong. The bias comes from an open backdoor path, and partialling out removes only what the measured confounders predict. More rows do not close a path.` },
        { text: c => `It moves to ${fmt(c.theta, 1)}: the bias was a small-sample problem`, misconception: 'more-data-fixes-confounding', why: md`More data shrinks the noise around whatever the estimator converges to. With an open backdoor path it converges to the wrong number.` },
        { text: 'It moves towards the truth: flexible learners find hidden structure given enough data', misconception: 'flexible-learner-finds-hidden', why: md`A learner can only use the columns it is given. Motivation is not among them, and no amount of data on experience reveals it.` },
        { text: 'Cross-fitting corrects for it, since it removes bias', misconception: 'crossfit-removes-confounding', why: md`Cross-fitting removes overfitting bias, which comes from the estimation procedure. Confounding bias comes from the causal structure, and no fitting trick addresses it.` },
      ],
      hints: [md`Separate two kinds of error: error from too little data, and error from adjusting for the wrong set.`],
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-double-ml',
      title: 'From memory',
      body: md`Without looking back: describe double machine learning in a few sentences. What are the two models for, what does cross-fitting protect against, and what does the method still assume?`,
      model: md`
Predict the outcome from the confounders and the treatment from the confounders with flexible learners, subtract the predictions, and regress the outcome residual on the treatment residual: the slope is the effect. With linear models this is ordinary regression adjustment (Frisch-Waugh-Lovell).

Cross-fitting means each row's residuals come from models fitted on other rows. It protects against **overfitting bias**, where a model that has memorised a row swallows part of the treatment's contribution. The second bias, **regularisation bias** (the deliberate shrinkage of flexible learners leaking into the estimate), is removed by orthogonalisation, the residual-on-residual step.

It does nothing about confounding. The method still needs every confounder measured and in the adjustment set, and no bad controls: a hidden confounder biases it at any sample size.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: c => md`
- **Partial out**: predict the outcome from the confounders, predict the treatment from the confounders, keep both residuals, and **regress residual on residual**. With linear models this reproduces the multiple-regression coefficient exactly.
- The predictions can come from **any flexible learner**, so curved confounding is handled: ${fmt(c.straight, 2)} with straight lines, ${fmt(c.flex.effect, 2)} with nearest neighbours, truth ${fmt(c.theta, 1)}.
- **Cross-fit**: never residualise a row with a model that saw it. An overfitted outcome model otherwise absorbs part of the effect (${fmt(c.over2, 2)} without cross-fitting, ${fmt(c.cross2, 2)} with).
- It works for doses as well as yes/no treatments, and gives a standard error.
- It is still adjustment. A missing confounder or a bad control biases it at any sample size (${fmt(c.hidLarge, 2)} with 5,000 people and one hidden confounder).

Next: targeted maximum likelihood, another way to combine an outcome model with a propensity model.`,
    },
  ],
};
