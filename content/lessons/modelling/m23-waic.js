import { md, fmt } from '../../../app/runtime/md.js';

// Leave-one-out, one state at a time: the fit to all 50 states against the fit without the state shown.
const looFigure = (c, k0) => ({
  type: 'fnplot',
  params: {
    controls: [{ id: 'k', label: 'state left out', type: 'stepper', min: 0, max: c.N, value: k0, interval: 220 }],
    height: 320, directLabels: false,
    view: s => {
      const i = s.k - 1, full = c.m51.coef;
      const others = c.A.map((_, j) => j).filter(j => j !== i);
      const curves = [{ fn: x => full.a + full.b0 * x, color: 1, dash: true, width: 2.2 }];
      if (i >= 0) curves.push({ fn: x => c.looFits[i].a + c.looFits[i].b * x, color: 0, width: 2.2 });
      const top = i < 0 ? -1 : c.topDrop[i];
      return {
        x: [-3, 3.2], y: [-2.6, 2.6], xLabel: 'median age at marriage (standardised)', yLabel: 'divorce rate (standardised)',
        points: [
          { xs: others.map(j => c.A[j]), ys: others.map(j => c.D[j]), color: 'var(--muted)', r: 3, tip: j => c.name[others[j]] },
          ...(i < 0 ? [] : [{ x: c.A[i], y: c.D[i], color: 0, r: 6, text: c.name[i] }]),
        ],
        curves,
        legend: [{ label: 'fit to all 50 states', color: 1, dash: true }, { label: 'fit without the state left out', color: 0 }],
        readout: i < 0 ? md`No state left out yet. In-sample deviance of the fit to all 50 states: **${fmt(c.trainDev, 1)}**.`
          : md`${s.k} of ${c.N}, **${c.name[i]}**: log score ${fmt(c.m51.lppd.pointwise[i], 2)} in the sample, ${fmt(c.looPw[i], 2)} left out (drop ${fmt(c.drop[i], 2)}). Largest drop so far: ${c.name[top]}, ${fmt(c.drop[top], 2)}. Deviance of the ${s.k} seen: in-sample ${fmt(c.cumIn[s.k], 1)}, left out **${fmt(c.cumOut[s.k], 1)}**.`,
        out: { drop: i < 0 ? 0 : c.drop[i] },
      };
    },
  },
});

// Forest plot of the three divorce models: WAIC with its standard error, or differences from the best model.
const compareFigure = c => ({
  type: 'fnplot',
  params: {
    controls: [{ id: 'diff', label: 'show differences from m5.1', type: 'toggle', value: false }],
    height: 230,
    view: s => {
      const ms = [c.m51, c.m53, c.m52], d = [0, c.d53, c.d52], se = [0, c.dse53, c.dse52];
      const yCats = ['', ...ms.map(m => `${m.key}: ${m.desc}`).reverse()];
      return s.diff ? {
        x: [-10, 36], y: [0.4, 3.6], xLabel: 'WAIC minus the WAIC of m5.1', yCats,
        intervals: ms.map((m, i) => ({ y: 3 - i, lo: d[i] - se[i], hi: d[i] + se[i], lo2: d[i] - 2 * se[i], hi2: d[i] + 2 * se[i], mid: d[i], color: i === 0 ? 0 : 1 })),
        vlines: [{ x: 0, dash: true }],
        readout: md`Differences from m5.1. Thick bar: one standard error **of the difference** either side. Thin bar: two.`,
      } : {
        x: [100, 160], y: [0.4, 3.6], xLabel: 'WAIC (lower is better)', yCats,
        intervals: ms.map((m, i) => ({ y: 3 - i, lo: m.w.waic - m.w.se, hi: m.w.waic + m.w.se, mid: m.w.waic, color: i === 0 ? 0 : 1 })),
        readout: md`Each model's WAIC with one standard error either side. The bars overlap.`,
      };
    },
  },
});

export default {
  id: 'm23-waic',
  title: 'Cross-validation, WAIC and PSIS',
  track: 'modelling',
  minutes: 14,
  question: 'You want to know how well a model will predict data it has not seen, and you have no such data. How can the sample you have stand in for it?',
  summary: 'Estimate out-of-sample deviance with K-fold and leave-one-out cross-validation and with WAIC, read a comparison through the standard error of the difference, and use pointwise values to find influential observations.',
  prereqs: ['m22-regularising'],
  sources: [
    { book: 'sr', chapter: 7, section: '7.4' },
    { book: 'sr', chapter: 7, section: '7.5' },
    { book: 'mml', chapter: 8, section: '8.6' },
    { note: '07b - Ulysses Compass - Information Criteria and Model Comparison' },
  ],
  misconceptions: {
    'penalty-counts-parameters': 'Reading the WAIC penalty as a literal count of parameters',
    'penalty-is-sampling-error': 'Reading a large pointwise penalty as a fault of the sampler instead of a sign of an influential observation',
    'cv-scores-training-folds': 'Scoring a model on observations that were used to fit it and calling the result cross-validation',
    'ic-finds-truth': 'Reading WAIC, PSIS or cross-validation as identifying the true model',
  },
  data: { waffle: 'rethinking/WaffleDivorce' },

  setup({ data, E }) {
    const lp = E.fit.lp, S = E.summary;
    const rows = data.waffle, N = rows.length;
    const name = rows.map(r => r.Location), loc = rows.map(r => r.Loc);
    const D = S.standardize(rows.map(r => r.Divorce));
    const A = S.standardize(rows.map(r => r.MedianAgeMarriage));
    const M = S.standardize(rows.map(r => r.Marriage));

    // The divorce models of chapter 5: Normal likelihood, a ~ N(0, 0.2), slopes ~ N(0, 0.5), sigma ~ Exp(1).
    const make = cols => {
      const k = cols.length, names = ['a', ...cols.map((_, j) => `b${j}`), 'ls'];
      const muOf = (d, i) => { let mu = d.a; for (let j = 0; j < k; j++) mu += d[`b${j}`] * cols[j][i]; return mu; };
      const logPost = (th, skip) => {
        const s = Math.exp(th[k + 1]);
        let v = lp.normal(th[0], 0, 0.2) + lp.exponential(s, 1) + th[k + 1];
        for (let j = 0; j < k; j++) v += lp.normal(th[j + 1], 0, 0.5);
        for (let i = 0; i < N; i++) {
          if (skip && skip.has(i)) continue;
          let mu = th[0];
          for (let j = 0; j < k; j++) mu += th[j + 1] * cols[j][i];
          v += lp.normal(D[i], mu, s);
        }
        return v;
      };
      const fit = skip => E.fit.quap(th => logPost(th, skip), new Array(k + 2).fill(0), names);
      const llOf = (q, n, seed) => q.sample(n, seed).map(d => D.map((y, i) => lp.normal(y, muOf(d, i), Math.exp(d.ls))));
      return { fit, llOf };
    };
    const spec = [
      { key: 'm5.1', desc: 'age at marriage', nPar: 3, m: make([A]) },
      { key: 'm5.2', desc: 'marriage rate', nPar: 3, m: make([M]) },
      { key: 'm5.3', desc: 'both', nPar: 4, m: make([M, A]) },
    ];
    const nDraws = 1000;
    const models = spec.map(s => {
      const q = s.m.fit(), ll = s.m.llOf(q, nDraws, 'm23-draws');
      const w = E.bayes.waic(ll), lppd = E.bayes.lppd(ll), loo = E.bayes.isLoo(ll);
      return { key: s.key, desc: s.desc, nPar: s.nPar, coef: q.coef, w, lppd, loo };
    });
    const [m51, m52, m53] = models;
    const dse = (a, b) => Math.sqrt(N * S.variance(a.w.pointwise.map((v, i) => v - b.w.pointwise[i])));
    const d53 = m53.w.waic - m51.w.waic, dse53 = dse(m53, m51);
    const d52 = m52.w.waic - m51.w.waic, dse52 = dse(m52, m51);
    const table = E.bayes.compare(models.map(m => ({ name: m.key, ic: m.w.waic })));
    const pwCor = S.cor(m51.w.pointwise, m53.w.pointwise);

    // Cross-validation for m5.1: each fold is refitted without its states and scored on them.
    const looDraws = 500;
    const heldOut = (fold, seed) => {
      const q = spec[0].m.fit(new Set(fold)), ll = spec[0].m.llOf(q, looDraws, seed);
      return { a: q.coef.a, b: q.coef.b0, pw: fold.map(i => E.special.logSumExp(ll.map(r => r[i])) - Math.log(looDraws)) };
    };
    // Exact leave-one-out: 50 refits.
    const looFits = [], looPw = [];
    for (let i = 0; i < N; i++) {
      const h = heldOut([i], `m23-loo-${i}`);
      looFits.push({ a: h.a, b: h.b });
      looPw.push(h.pw[0]);
    }
    const looExact = -2 * S.sum(looPw);
    // K-fold with K = 5 and K = 10: states dealt into folds at random (seeded).
    const perm = new E.RNG('m23-folds').permutation(N);
    const kfold = K => {
      let total = 0;
      for (let f = 0; f < K; f++) total += S.sum(heldOut(perm.filter((_, j) => j % K === f), `m23-k${K}-${f}`).pw);
      return -2 * total;
    };
    const cv5 = kfold(5), cv10 = kfold(10);

    const drop = looPw.map((v, i) => m51.lppd.pointwise[i] - v);
    const iId = name.indexOf('Idaho'), iMe = name.indexOf('Maine');
    const byDrop = drop.map((v, i) => i).sort((a, b) => drop[b] - drop[a]);
    const byPen = m51.w.penalty.map((v, i) => i).sort((a, b) => m51.w.penalty[b] - m51.w.penalty[a]);
    // Running totals for the stepper figure (states in the order of the data set).
    const cumIn = [0], cumOut = [0], topDrop = [];
    for (let i = 0; i < N; i++) {
      cumIn.push(cumIn[i] - 2 * m51.lppd.pointwise[i]); cumOut.push(cumOut[i] - 2 * looPw[i]);
      topDrop.push(i === 0 || drop[i] > drop[topDrop[i - 1]] ? i : topDrop[i - 1]);
    }

    // Standardised residuals at the posterior mode, for the penalty plot.
    const sig = Math.exp(m51.coef.ls);
    const resid = D.map((y, i) => (y - m51.coef.a - m51.coef.b0 * A[i]) / sig);
    const penSorted = byPen.map(i => m51.w.penalty[i]);
    const flagAt = (penSorted[1] + penSorted[2]) / 2;

    // Transfer: choosing a tuning parameter by K-fold (givens, not results).
    const tr = { n: 200, K: 5, nLam: 6 };
    tr.perFold = tr.n / tr.K; tr.fits = tr.K * tr.nLam;

    return {
      N, name, loc, D, A, models, m51, m52, m53, d53, dse53, d52, dse52, ratio52: d52 / dse52, ratio53: d53 / dse53, table, pwCor,
      looFits, looPw, looExact, cv5, cv10, drop, iId, iMe, byDrop, byPen, cumIn, cumOut, topDrop, resid, flagAt, nDraws, tr,
      idPen: m51.w.penalty[iId], idLppd: m51.lppd.pointwise[iId], idLoo: looPw[iId],
      penShareTop2: (penSorted[0] + penSorted[1]) / m51.w.pWaic,
      trainDev: -2 * m51.lppd.lppd,
      idGapShare: (2 * drop[iId]) / (looExact + 2 * m51.lppd.lppd),
      lppdGain53: m53.lppd.lppd - m51.lppd.lppd, penCost53: m53.w.pWaic - m51.w.pWaic,
    };
  },

  claims: [
    c => c.N === 50,
    c => c.table[0].name === 'm5.1' && c.table[1].name === 'm5.3' && c.table[2].name === 'm5.2',
    c => c.m53.lppd.lppd > c.m51.lppd.lppd,                         // m5.3 fits the sample slightly better
    c => c.lppdGain53 > 0 && c.penCost53 > c.lppdGain53,              // and pays more in penalty than it gains
    c => Math.abs(c.m51.w.waic - -2 * (c.m51.lppd.lppd - c.m51.w.pWaic)) < 1e-9,
    c => c.m51.w.waic > c.trainDev,
    c => Math.abs(c.looExact - c.m51.w.waic) < 1.5 && Math.abs(c.m51.loo.looic - c.looExact) < 1.5,
    c => c.looExact > c.trainDev,
    // K-fold agrees with leave-one-out to within a few units, and is always worse than in-sample
    c => c.cv5 > c.trainDev && c.cv10 > c.trainDev && Math.abs(c.cv5 - c.looExact) < 5 && Math.abs(c.cv10 - c.looExact) < 5,
    c => Math.abs(c.cumOut[c.N] - c.looExact) < 1e-9 && Math.abs(c.cumIn[c.N] - c.trainDev) < 1e-9,
    c => c.byDrop[0] === c.iId && c.byDrop[1] === c.iMe,              // biggest leave-one-out drops
    c => c.byPen[0] === c.iId && c.byPen[1] === c.iMe,                // biggest WAIC penalties
    c => c.drop[c.iId] > 1 && c.drop.filter(d => d > 1).length === 1,
    c => c.topDrop[c.N - 1] === c.iId,
    c => c.drop.every(d => d > 0),                                    // every state is predicted worse when left out
    c => c.idLoo < c.idLppd,
    c => c.idGapShare > 0.35 && c.idGapShare < 0.65,
    c => c.penShareTop2 > 0.4,
    c => c.m51.w.pWaic > 3 && c.m51.w.pWaic < 5,
    c => c.dse53 < 0.2 * c.m51.w.se && c.dse53 < 0.2 * c.m53.w.se,   // difference SE far below either SE
    c => c.pwCor > 0.95,
    c => c.ratio52 > 1 && c.ratio52 < 2 && c.d52 > 10,
    c => c.d53 > 0 && c.d53 < 4 && c.ratio53 > 2,
    c => c.m51.w.penalty.filter(p => p > c.flagAt).length === 2,
    c => c.tr.perFold === 40 && c.tr.fits === 30,
    c => c.m51.w.waic - c.m51.w.se < c.m53.w.waic && c.m53.w.waic - c.m53.w.se < c.m51.w.waic,   // the two error bars overlap
  ],

  steps: [
    {
      kind: 'read', phase: 'hook',
      title: 'A test score without a test set',
      body: c => md`
The **deviance** of a model is $-2 \times$ its log score: add up, over observations, the log of the probability the model gave each one, and multiply by $-2$. Lower is better.

Deviance on the data used for fitting flatters the model. What you want is deviance on **new** data, and you usually have none.

This lesson uses the 50 US states of the divorce data. The model **m5.1** predicts a state's standardised divorce rate from its standardised median age at marriage. Its deviance on the 50 states it was fitted to is **${fmt(c.trainDev, 1)}**. The question is what it would be on states the model had not seen.`,
    },
    {
      kind: 'predict', phase: 'hook',
      title: 'Hide one state',
      body: c => md`
Idaho has an early age at marriage and a low divorce rate.

Fitted to all 50 states, m5.1 gives Idaho's observed divorce rate a log score of **${fmt(c.idLppd, 2)}**.

Now refit the model on the other 49 states and ask it to predict Idaho, which it has never seen. How will Idaho's log score change?`,
      options: [
        { text: 'It gets lower: the model was partly fitted to Idaho before', correct: true, why: md`When Idaho is in the sample, the posterior bends towards it. Take it out and the prediction for it gets worse.` },
        { text: 'It stays the same: one state out of 50 cannot matter', why: md`For a typical state the change is tiny. Idaho is not typical: it sits far from the trend, so it pulls on the fit.` },
        { text: 'It gets higher: 49 states give a cleaner fit', why: md`The fit to the other 49 may be cleaner, but the question is how well it predicts Idaho, and it no longer has Idaho to learn from.` },
      ],
      reveal: c => md`
Left out, Idaho scores **${fmt(c.idLoo, 2)}**, a drop of ${fmt(c.drop[c.iId], 2)}.

That is one state. Next you will do the same for all 50 and add up the scores.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'Leave out every state in turn',
      body: md`
Each dot is a state. The dashed line is m5.1 fitted to all 50 states. Press ▶: each step leaves out the next state, refits the model to the other 49 (solid line) and scores the state that was left out.

Watch how little the line usually moves, which states lose most when left out, and how the two running deviances drift apart.`,
      widget: c => looFigure(c, 0),
      goal: 'Leave out all 50 states, one at a time.',
      done: (c, w) => w.k === c.N,
      solution: c => ({ k: c.N }),
      feedback: {
        right: c => md`
Every state scores lower when left out. Idaho drops by ${fmt(c.drop[c.iId], 2)}, Maine by ${fmt(c.drop[c.iMe], 2)}, and no other state by more than ${fmt(c.drop[c.byDrop[2]], 2)}.

The 50 left-out scores add up to a deviance of **${fmt(c.looExact, 1)}**, against ${fmt(c.trainDev, 1)} in-sample. The gap is the model's overfitting, and Idaho alone accounts for ${fmt(100 * c.idGapShare, 0)}% of it.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'Cross-validation',
      body: c => md`
What you just ran is **cross-validation**. The general recipe, **K-fold**: deal the observations into $K$ groups (folds). Leave one fold out, fit to the rest, score the fold left out. Rotate until every fold has been left out once, and add up the scores. With $K = N$ every fold is one observation: **leave-one-out** (LOO).

$$\qb{\text{in-sample}} = -2 \sum_i \log \qb{p(y_i \mid \text{all data})}$$

$$\qa{\text{cross-validated}} = -2 \sum_i \log \qa{p(y_i \mid \text{other folds})}$$

The first scores each observation with the [[b:fit to all the data]], the second with the [[a:fit to the other folds, which never saw it]]. For m5.1: in-sample ${fmt(c.trainDev, 1)}, 5-fold ${fmt(c.cv5, 1)}, 10-fold ${fmt(c.cv10, 1)}, leave-one-out ${fmt(c.looExact, 1)}. Each is an **estimate** of out-of-sample deviance, and the K-fold values change a little with how the folds are dealt.`,
      widget: c => looFigure(c, c.iId + 1),
    },
    {
      kind: 'predict', phase: 'name',
      title: 'A shortcut: reweight instead of refit',
      body: md`
Exact LOO needs one refit per observation, which is too slow for large data or slow samplers.

The shortcut is **importance sampling**. Keep the posterior draws from the single fit to all the data. To imitate "the posterior without observation $i$", give each draw $s$ the weight

$$r_s = \frac{1}{p(y_i \mid \theta_s)}$$

where $p(y_i \mid \theta_s)$ is the probability of observation $i$ under that draw's parameter values $\theta_s$.

Which draws get the largest weights?`,
      options: [
        { text: 'Draws under which observation i was improbable', correct: true, why: md`Observation $i$ pushed the posterior away from parameter values that explain it badly. Without it, those values would be more plausible, so their draws are weighted up.` },
        { text: 'Draws under which observation i was highly probable', why: md`Those are the draws the observation itself promoted. Removing it should make them count for less, and $1/p$ does exactly that.` },
        { text: 'All draws get nearly the same weight, whatever the observation', why: md`That is true only for an observation every draw predicts about equally well. A surprising observation separates the draws strongly.` },
      ],
      reveal: c => md`
For an outlier a few draws can get enormous weights, which makes the estimate unstable. **PSIS** (Pareto-smoothed importance sampling) fits a Pareto distribution to the largest weights of each observation and replaces them with smoothed values. It reports the fitted shape $k$ per observation: points with $k$ above 0.5 are flagged as influential (the fitted tail has infinite variance), and importance-sampling estimates are unreliable once $k$ is above about 0.7. A high $k$ usually marks an influential outlier.

For m5.1, exact LOO with 50 refits gives **${fmt(c.looExact, 1)}**. Importance sampling from the one fit gives **${fmt(c.m51.loo.looic, 1)}**. (This app caps the largest weights instead of smoothing them, so it shows no $k$ values.)`,
    },
    {
      kind: 'read', phase: 'name',
      title: 'WAIC',
      body: c => md`
The second shortcut needs no weights. The **widely applicable information criterion** is

$$\text{WAIC} = -2\,(\text{lppd} - \text{penalty})$$

The **lppd** is the in-sample log score of the Bayesian model (the probability of each observation averaged over posterior draws, logged and summed). The **penalty** is computed observation by observation: take the log-probability of observation $i$ under every posterior draw, compute the **variance** of those values across draws, and sum over observations. An observation whose probability swings a lot from draw to draw is one the fit is straining to accommodate.

Cross-validation, PSIS and WAIC aim at the same target: out-of-sample deviance. For m5.1 they give ${fmt(c.looExact, 1)}, ${fmt(c.m51.loo.looic, 1)} and ${fmt(c.m51.w.waic, 1)}. All three are estimates from 50 states, so they carry standard errors.`,
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example: a WAIC from its parts',
      body: c => md`Compute the WAIC of m5.1 (divorce rate on age at marriage, 50 states) from its lppd and its penalty, and compare it with the leave-one-out deviance of ${fmt(c.looExact, 1)}.`,
      lines: [
        c => md`In-sample log score: lppd $= ${fmt(c.m51.lppd.lppd, 2)}$. Times $-2$ that is the in-sample deviance, ${fmt(c.trainDev, 1)}.`,
        c => md`Penalty: the 50 pointwise variances add up to ${fmt(c.m51.w.pWaic, 2)}. Idaho alone contributes ${fmt(c.idPen, 2)}.`,
        c => md`Subtract: $${fmt(c.m51.lppd.lppd, 2)} - ${fmt(c.m51.w.pWaic, 2)} = ${fmt(c.m51.lppd.lppd - c.m51.w.pWaic, 2)}$.`,
        c => md`Multiply by $-2$: WAIC $= ${fmt(c.m51.w.waic, 1)}$, close to the leave-one-out value of ${fmt(c.looExact, 1)} without a single refit.`,
      ],
      ask: md`Why does an observation whose log-probability varies a lot across posterior draws get a large penalty?`,
      options: c => [
        { text: 'Its probability depends strongly on exactly where the parameters sit, so the fit is leaning on it and would predict it much worse without it', correct: true, why: md`That is the same sensitivity leave-one-out measures directly. Idaho has the largest penalty (${fmt(c.idPen, 2)}) and also the largest drop when left out (${fmt(c.drop[c.iId], 2)}).` },
        { text: 'A large variance across draws means the sampler has not converged for that observation', misconception: 'penalty-is-sampling-error', why: md`The draws are a faithful sample of the posterior. The variance reflects real posterior uncertainty about parameters that matter a great deal for this observation.` },
        { text: 'Each such observation counts as one extra parameter in the model', misconception: 'penalty-counts-parameters', why: md`The penalty is sometimes called the "effective number of parameters", but it is not a count. Here it is ${fmt(c.m51.w.pWaic, 1)} for a model with ${c.m51.nPar} parameters.` },
      ],
    },
    {
      kind: 'numeric', phase: 'practice', id: 'waic-from-parts', support: true,
      title: 'Your turn',
      body: c => md`
$$\text{WAIC} = -2\,(\text{lppd} - \text{penalty})$$

The model m5.3 predicts the divorce rate of the 50 states from **both** marriage rate and age at marriage. Its lppd is $${fmt(c.m53.lppd.lppd, 2)}$ and its penalty is $${fmt(c.m53.w.pWaic, 2)}$.

What is its WAIC?`,
      answer: c => ({ value: c.m53.w.waic, tol: 0.15 }),
      digits: 1,
      hints: [md`Subtract the penalty from the lppd first (the lppd is negative, so the result is more negative), then multiply by $-2$.`, c => md`$-2 \times (${fmt(c.m53.lppd.lppd, 2)} - ${fmt(c.m53.w.pWaic, 2)})$`],
      feedback: {
        right: c => md`
$-2 \times (${fmt(c.m53.lppd.lppd, 2)} - ${fmt(c.m53.w.pWaic, 2)}) = ${fmt(c.m53.w.waic, 1)}$.

Compare m5.1, with age at marriage only: WAIC ${fmt(c.m51.w.waic, 1)}. m5.3 fits the sample better (it gains ${fmt(c.lppdGain53, 2)} in lppd) and pays ${fmt(c.penCost53, 2)} more in penalty. A model that fits the sample better can rank lower once its flexibility is charged for.`,
        wrong: c => md`Compute $\text{lppd} - \text{penalty} = ${fmt(c.m53.lppd.lppd, 2)} - ${fmt(c.m53.w.pWaic, 2)}$, then multiply by $-2$. The penalty makes the WAIC larger (worse) than the in-sample deviance.`,
      },
    },
    {
      kind: 'interact', phase: 'practice', id: 'flag-influential',
      title: 'Where the penalty comes from',
      body: md`
WAIC is **pointwise**: every observation has its own lppd and its own penalty. Each dot is one of the 50 US states in a regression of divorce rate on age at marriage. Across: how far its divorce rate is from the model's prediction, in residual standard deviations. Up: its WAIC penalty.

**Drag the threshold up until exactly two states are flagged.**`,
      widget: c => ({
        type: 'fnplot',
        params: {
          handles: [{ id: 'cut', axis: 'y', value: 0.05, label: 'flag above' }],
          xLabel: 'residual (standard deviations)', yLabel: 'WAIC penalty of the state', height: 320,
          view: s => {
            const pen = c.m51.w.penalty, idx = pen.map((_, i) => i);
            const hi = idx.filter(i => pen[i] > s.cut), lo = idx.filter(i => pen[i] <= s.cut);
            return {
              x: [-3.2, 3.2], y: [0, 2.1],
              points: [
                { xs: lo.map(i => c.resid[i]), ys: lo.map(i => pen[i]), color: 'var(--muted)', r: 3.5, label: 'not flagged', tip: j => c.name[lo[j]] },
                { xs: hi.map(i => c.resid[i]), ys: hi.map(i => pen[i]), color: 0, r: 5, label: 'flagged', tip: j => c.name[hi[j]] },
              ],
              texts: hi.length <= 6 ? hi.map(i => ({ x: c.resid[i] + 0.12, y: pen[i], text: c.name[i], anchor: 'start' })) : [],
              readout: md`**${hi.length}** state${hi.length === 1 ? '' : 's'} flagged, holding ${fmt(100 * hi.reduce((t, i) => t + pen[i], 0) / c.m51.w.pWaic, 0)}% of the total penalty of ${fmt(c.m51.w.pWaic, 2)}.`,
              out: { nFlag: hi.length },
            };
          },
        },
      }),
      check: (c, w) => (w.nFlag === 2 ? true : { ok: false, msg: w.nFlag > 2 ? md`${w.nFlag} states are flagged. Raise the threshold.` : md`Only ${w.nFlag} flagged. Lower the threshold a little.` }),
      solution: c => ({ cut: c.flagAt }),
      hints: [md`Most states sit in a flat cloud near zero. Two stand clear of it.`],
      feedback: {
        right: c => md`
**Idaho** (penalty ${fmt(c.idPen, 2)}) and **Maine** (${fmt(c.m51.w.penalty[c.iMe], 2)}) hold ${fmt(100 * c.penShareTop2, 0)}% of the whole penalty. They are the same two states that lose most when left out of the fit.

The penalty rises steeply with the size of the residual: a state far from the trend is one whose probability depends strongly on exactly where the line is drawn. Pointwise WAIC penalties and PSIS $k$ values both exist to point at such observations.`,
        wrong: md`Count the states above the threshold.`,
      },
    },
    {
      kind: 'numeric', phase: 'practice', id: 'difference-in-standard-errors',
      title: 'How sure is the ranking?',
      body: c => md`
Three models for the divorce rate of the 50 US states: **m5.1** (age at marriage), **m5.2** (marriage rate), **m5.3** (both). A WAIC is an estimate from ${c.N} states, so it has a **standard error**. The plot shows each WAIC with one standard error either side.

What matters for a comparison is the standard error **of the difference**, computed from the ${c.N} state-by-state differences between two models. Tick the box to see the differences.

m5.2 has a WAIC **${fmt(c.d52, 1)}** higher than m5.1, and the standard error of that difference is **${fmt(c.dse52, 1)}**. How many standard errors is the difference?`,
      widget: c => compareFigure(c),
      answer: c => ({ value: c.ratio52, tol: 0.06 }),
      digits: 2,
      hints: [md`Divide the difference by its standard error.`],
      feedback: {
        right: c => md`
$${fmt(c.d52, 1)} / ${fmt(c.dse52, 1)} \approx ${fmt(c.ratio52, 1)}$ standard errors. A gap of ${fmt(c.d52, 0)} points looks large, but with 50 states it is not well separated from zero, because the state-by-state differences between the two models vary a great deal.

Compare m5.3: only ${fmt(c.d53, 1)} points worse than m5.1, with a standard error of ${fmt(c.dse53, 1)}. That gap is small but steady, since m5.3 is m5.1 plus one nearly useless parameter. Read the table as a set of differences with uncertainties, not as a winner and losers.`,
        wrong: c => md`Divide: $${fmt(c.d52, 1)} / ${fmt(c.dse52, 1)}$.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'overlapping-bars',
      title: 'Two overlapping bars',
      body: c => md`
On the divorce rates of 50 US states, model m5.1 has WAIC ${fmt(c.m51.w.waic, 1)} with standard error ${fmt(c.m51.w.se, 1)}, and m5.3 (m5.1 plus one more predictor) has WAIC ${fmt(c.m53.w.waic, 1)} with standard error ${fmt(c.m53.w.se, 1)}. The standard error of their **difference** is ${fmt(c.dse53, 1)}.

A colleague sees that the two error bars overlap almost completely and says the comparison is hopelessly uncertain. What is the right reply?`,
      options: c => [
        { text: 'The uncertainty of the comparison is the standard error of the difference. It is small because both models are scored on the same states, and a state that is hard for one is hard for the other', correct: true, why: md`The pointwise WAIC values of the two models have a correlation of ${fmt(c.pwCor, 3)}. Idaho is badly predicted by both, so it inflates each model's own standard error but nearly cancels in the difference. The difference of ${fmt(c.d53, 1)} is ${fmt(c.ratio53, 1)} standard errors from zero.` },
        { text: 'Agreed: when two error bars overlap, the difference is within the noise', misconception: 'overlap-means-nonsig', why: md`Each bar shows one model's own uncertainty, most of which the two models share. Overlap of separate bars says little about the difference between paired estimates.` },
        { text: 'The difference is small, so its standard error must be small', why: md`Size and uncertainty are separate things. The difference between m5.2 and m5.1 is larger and also far less certain, because their state-by-state differences vary much more.` },
        { text: 'It does not matter: m5.1 has the lowest WAIC, so it is the true model of divorce', misconception: 'ic-finds-truth', why: md`WAIC estimates out-of-sample predictive accuracy, with uncertainty. It does not say which model is true, and it says nothing about causes.` },
      ],
      hints: [md`The difference is computed state by state. Think about what happens to a state that both models predict badly.`],
    },
    {
      kind: 'choice', phase: 'transfer', id: 'kfold-choose-setting',
      title: 'Choosing a setting',
      body: c => md`
You have ${c.tr.n} observations and a regression with a ridge penalty $\lambda$ (equivalently, a prior width) that you must choose from ${c.tr.nLam} candidate values.

Which procedure estimates how well each candidate predicts **new** data?`,
      options: c => [
        { text: `Deal the observations into ${c.tr.K} folds of ${c.tr.perFold}. For each candidate, fit to four folds, score the fifth, rotate through all five and add up the scores`, correct: true, why: md`Every observation is scored by a fit that never saw it: ${c.tr.K}-fold cross-validation, ${c.tr.fits} fits in all. (For a Bayesian model, WAIC or PSIS from one fit per candidate would aim at the same target.) One caution: the winner's score is a little optimistic, because it was chosen for being the best of ${c.tr.nLam}. Reporting its accuracy fairly needs data that played no part in the choice.` },
        { text: `Fit each candidate to all ${c.tr.n} observations and compare their log scores on those ${c.tr.n}`, misconception: 'better-fit-is-better-model', why: md`In-sample fit always favours the weakest penalty, because that leaves the model freest to follow the sample.` },
        { text: `Deal the observations into ${c.tr.K} folds. For each candidate, fit to four folds and score those same four folds, rotating through all five`, misconception: 'cv-scores-training-folds', why: md`The rotation changes nothing if each fit is scored on the data it was fitted to. That is in-sample fit computed five times.` },
        { text: 'Choose the candidate whose coefficients are smallest', why: md`That is always the strongest penalty, whatever the data say. Shrinking too far underfits.` },
      ],
      hints: [md`For each option, ask whether the observations being scored took part in the fit that scores them.`],
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-cv-waic',
      title: 'From memory',
      body: md`Without looking back: describe K-fold cross-validation, say what PSIS and WAIC do instead, and say how two models should be compared with them.`,
      model: md`
K-fold cross-validation deals the observations into K folds, fits the model K times, each time without one fold, scores the fold left out, and adds up the scores. Leave-one-out is the case where each fold is one observation. PSIS imitates leave-one-out from a single fit by reweighting posterior draws (smoothing the largest weights). WAIC is $-2(\text{lppd} - \text{penalty})$, where the penalty sums the variance of each observation's log-probability across draws.

All three estimate out-of-sample predictive accuracy, not truth and not causal effects. Compare two models through the difference and the standard error of the difference, computed from pointwise differences, and use the pointwise values to find influential observations.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: c => md`
- **Cross-validation** scores each observation with a model fitted without it. **K-fold** leaves out one fold at a time. **Leave-one-out** is K-fold with one observation per fold.
- **Importance sampling** imitates the refits by reweighting draws from one fit. **PSIS** smooths the largest weights and reports a diagnostic $k$ per observation.
- $\text{WAIC} = -2(\text{lppd} - \text{penalty})$, where the penalty sums, over observations, the variance of the log-probability across posterior draws. For m5.1 the three routes gave ${fmt(c.looExact, 1)} (exact LOO), ${fmt(c.m51.loo.looic, 1)} (importance sampling) and ${fmt(c.m51.w.waic, 1)} (WAIC).
- All are **pointwise**. Large pointwise penalties or drops mark influential observations: here Idaho and Maine.
- Compare models through the **difference** and the **standard error of the difference**, computed from pointwise differences.

All of this ranks models by expected predictive accuracy only. The next lesson shows why that is not the same as getting the causal answer right.`,
    },
  ],
};
