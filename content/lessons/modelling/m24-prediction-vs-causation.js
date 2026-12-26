import { md, fmt } from '../../../app/runtime/md.js';

// Forest plot of the three plant models: by WAIC, or by what each says about the treatment coefficient.
const plantFigure = (c, show0) => ({
  type: 'fnplot',
  params: {
    controls: [{ id: 'show', label: 'show', options: ['WAIC', 'treatment coefficient'], value: show0 }],
    height: 240,
    view: s => {
      const ms = [c.m67, c.m68, c.m66];
      const yCats = ['', ...ms.map(m => `${m.key}: ${m.desc}`).reverse()];
      if (s.show === 'WAIC') return {
        x: [300, 450], y: [0.4, 3.6], xLabel: 'WAIC (lower is better)', yCats,
        intervals: ms.map((m, i) => ({ y: 3 - i, lo: m.w.waic - m.w.se, hi: m.w.waic + m.w.se, mid: m.w.waic, color: i === 0 ? 0 : i === 1 ? 1 : 'var(--muted)' })),
        readout: md`Each WAIC with one standard error either side. By predictive accuracy: **m6.7** first, then m6.8, then m6.6.`,
        out: { seen: 0 },
      };
      return {
        x: [-0.12, 0.24], y: [0.4, 3.6], xLabel: 'treatment coefficient (proportional growth), 89% interval', yCats,
        intervals: ms.slice(0, 2).map((m, i) => ({ y: 3 - i, lo: m.iv.bt[0], hi: m.iv.bt[1], mid: m.coef.bt, color: i === 0 ? 0 : 1 })),
        texts: [{ x: 0.01, y: 1, text: '(no treatment term)', dy: 4 }],
        vlines: [{ x: 0, dash: true }],
        readout: md`m6.7: treatment coefficient ${fmt(c.m67.coef.bt, 3)} (89% interval ${fmt(c.m67.iv.bt[0], 2)} to ${fmt(c.m67.iv.bt[1], 2)}). m6.8: ${fmt(c.m68.coef.bt, 3)} (${fmt(c.m68.iv.bt[0], 2)} to ${fmt(c.m68.iv.bt[1], 2)}).`,
        out: { seen: 1 },
      };
    },
  },
});

// Divorce rate against age at marriage with one movable state, fitted with a Normal and with a Student-t likelihood.
const idahoFigure = c => ({
  type: 'fnplot',
  params: {
    controls: [{ id: 'idaho', label: "Idaho's divorce rate (standardised)", min: -3.5, max: 2, step: 0.01, value: c.idY }],
    height: 330, directLabels: false,
    view: s => {
      const f = c.moveIdaho(s.idaho), others = c.A.map((_, j) => j).filter(j => j !== c.iId);
      return {
        x: [-3, 3.2], y: [-3.8, 2.6], xLabel: 'median age at marriage (standardised)', yLabel: 'divorce rate (standardised)',
        points: [
          { xs: others.map(j => c.A[j]), ys: others.map(j => c.Dv[j]), color: 'var(--muted)', r: 3, tip: j => c.name[others[j]] },
          { x: c.idA, y: s.idaho, color: 2, r: 6, text: 'Idaho' },
        ],
        curves: [
          { fn: x => f.t.a + f.t.b * x, color: 0, width: 2.2 },
          { fn: x => f.g.a + f.g.b * x, color: 1, dash: true, width: 2.2 },
        ],
        legend: [{ label: 'Student-t likelihood', color: 0 }, { label: 'Normal likelihood', color: 1, dash: true }],
        readout: md`Slope with the Normal likelihood: **${fmt(f.g.b, 3)}** (${fmt(c.at0.g.b, 3)} with Idaho's real value). Slope with the Student-t: **${fmt(f.t.b, 3)}** (${fmt(c.at0.t.b, 3)} with the real value).`,
        out: { gb: f.g.b, tb: f.t.b },
      };
    },
  },
});

export default {
  id: 'm24-prediction-vs-causation',
  title: 'Prediction is not causation; robust regression',
  track: 'modelling',
  minutes: 14,
  question: 'If one model clearly predicts better than another, should you trust its coefficients more? And what should you do when a single observation steers the fit?',
  summary: 'Explain why the model with the best WAIC can give the wrong causal answer, and fit a Student-t regression so that single outliers stop steering the estimate.',
  prereqs: ['m23-waic', 'm17-post-treatment', 'c10-backdoor'],
  sources: [
    { book: 'sr', chapter: 7, section: '7.5' },
    { book: 'sr', chapter: 6, section: '6.2' },
    { note: '07b - Ulysses Compass - Information Criteria and Model Comparison' },
    { note: '06 - The Haunted DAG and The Causal Terror' },
  ],
  misconceptions: {
    'small-dwaic-no-effect': 'Taking a small difference in WAIC or PSIS as evidence that an effect is absent',
    'outlier-means-error': 'Treating a badly predicted observation as a data error to delete',
    'penalty-fixes-outliers': 'Thinking the WAIC penalty or a PSIS warning already corrects for influential observations',
    'robust-always-shrinks': 'Expecting a robust fit always to move an estimate towards zero',
  },
  data: { waffle: 'rethinking/WaffleDivorce' },

  setup({ data, E }) {
    const lp = E.fit.lp, S = E.summary;

    // ---- Part 1: the fungus experiment, simulated as in the chapter 6 note ----
    const N = 100, pF0 = 0.5, pF1 = 0.1, growth = 5, cost = 3;
    const simulate = (n, seed) => {
      const r = new E.RNG(seed), h0 = [], T = [], F = [], h1 = [];
      for (let i = 0; i < n; i++) { h0.push(r.normal(10, 2)); T.push(i < n / 2 ? 0 : 1); }
      for (let i = 0; i < n; i++) F.push(r.bernoulli(T[i] ? pF1 : pF0) ? 1 : 0);
      for (let i = 0; i < n; i++) h1.push(h0[i] + r.normal(growth - cost * F[i], 1));
      return { h0, T, F, h1 };
    };
    const d = simulate(N, 'm24-plants'), test = simulate(1000, 'm24-new-plants');
    const trueEffect = (pF0 - pF1) * cost;
    const fungusCount = [0, 1].map(t => d.F.filter((f, i) => f === 1 && d.T[i] === t).length);
    const meanBy = t => S.mean(d.h1.filter((_, i) => d.T[i] === t));
    const rawDiff = meanBy(1) - meanBy(0);

    // h1 ~ Normal(h0 * p, sigma), p = a + bt*T + bf*F, priors as in the note.
    const plant = (key, desc, useT, useF) => {
      const names = ['a', ...(useT ? ['bt'] : []), ...(useF ? ['bf'] : []), 'ls'];
      const un = th => Object.fromEntries(names.map((n, i) => [n, th[i]]));
      const mu = (o, D, i) => D.h0[i] * (o.a + (useT ? o.bt * D.T[i] : 0) + (useF ? o.bf * D.F[i] : 0));
      const logPost = th => {
        const o = un(th), s = Math.exp(o.ls);
        let v = lp.lognormal(o.a, 0, useT ? 0.2 : 0.25) + lp.exponential(s, 1) + o.ls;
        if (useT) v += lp.normal(o.bt, 0, 0.5);
        if (useF) v += lp.normal(o.bf, 0, 0.5);
        for (let i = 0; i < N; i++) v += lp.normal(d.h1[i], mu(o, d, i), s);
        return v;
      };
      const q = E.fit.quap(logPost, names.map(n => (n === 'a' ? 1.4 : 0)), names);
      const draws = q.sample(1000, 'm24-draws');
      const llOn = D => draws.map(o => D.h1.map((y, i) => lp.normal(y, mu(o, D, i), Math.exp(o.ls))));
      const w = E.bayes.waic(llOn(d));
      const testLppd = E.bayes.lppd(llOn(test)).lppd / test.h1.length;
      const iv = q.interval(0.89);
      return { key, desc, coef: q.coef, se: Object.fromEntries(names.map((n, i) => [n, q.se[i]])), iv, w, testLppd };
    };
    const m66 = plant('m6.6', 'no predictors', false, false);
    const m67 = plant('m6.7', 'treatment + fungus', true, true);
    const m68 = plant('m6.8', 'treatment only', true, false);
    const plants = [m66, m67, m68];
    const dseOf = (a, b) => Math.sqrt(a.w.pointwise.length * S.variance(a.w.pointwise.map((v, i) => v - b.w.pointwise[i])));
    const d87 = m68.w.waic - m67.w.waic, dse87 = dseOf(m68, m67);
    const d68 = m66.w.waic - m68.w.waic, dse68 = dseOf(m66, m68);
    const ranking = E.bayes.compare(plants.map(m => ({ name: m.key, ic: m.w.waic })));

    // ---- Part 2: outliers in the divorce data, Gaussian against Student-t ----
    const rows = data.waffle, n = rows.length, name = rows.map(r => r.Location);
    const Dv = S.standardize(rows.map(r => r.Divorce));
    const A = S.standardize(rows.map(r => r.MedianAgeMarriage));
    const M = S.standardize(rows.map(r => r.Marriage));
    const iId = name.indexOf('Idaho'), iMe = name.indexOf('Maine');
    const nu = 2;
    const like = { normal: (y, mu, s) => lp.normal(y, mu, s), t: (y, mu, s) => lp.studentT(y, nu, mu, s) };
    const reg = (cols, kind, y = Dv) => {
      const k = cols.length, names = ['a', ...cols.map((_, j) => `b${j}`), 'ls'], f = like[kind];
      const logPost = th => {
        const s = Math.exp(th[k + 1]);
        let v = lp.normal(th[0], 0, 0.2) + lp.exponential(s, 1) + th[k + 1];
        for (let j = 0; j < k; j++) v += lp.normal(th[j + 1], 0, 0.5);
        for (let i = 0; i < n; i++) { let mu = th[0]; for (let j = 0; j < k; j++) mu += th[j + 1] * cols[j][i]; v += f(y[i], mu, s); }
        return v;
      };
      const q = E.fit.quap(logPost, new Array(k + 2).fill(0), names);
      const ll = q.sample(1000, 'm24-waffle').map(o => y.map((yi, i) => { let mu = o.a; for (let j = 0; j < k; j++) mu += o[`b${j}`] * cols[j][i]; return f(yi, mu, Math.exp(o.ls)); }));
      return { q, coef: q.coef, se: q.se, w: E.bayes.waic(ll) };
    };
    const g53 = reg([M, A], 'normal'), t53 = reg([M, A], 't');
    const topPen = w => w.penalty.map((_, i) => i).sort((a, b) => w.penalty[b] - w.penalty[a]);

    // Widget: move Idaho's divorce rate and refit the one-predictor model both ways.
    const cache = new Map();
    const moveIdaho = y => {
      const key = Math.round(y * 100);
      if (!cache.has(key)) {
        const yy = Dv.slice(); yy[iId] = y;
        const fit = kind => { const k = kind === 'normal' ? lp.normal : (v, mu, s) => lp.studentT(v, nu, mu, s); const q = E.fit.quap(th => { const s = Math.exp(th[2]); let v = lp.normal(th[0], 0, 0.2) + lp.normal(th[1], 0, 0.5) + lp.exponential(s, 1) + th[2]; for (let i = 0; i < n; i++) v += k(yy[i], th[0] + th[1] * A[i], s); return v; }, [0, 0, 0]); return { a: q.mode[0], b: q.mode[1] }; };
        cache.set(key, { g: fit('normal'), t: fit('t') });
      }
      return cache.get(key);
    };
    const idY = Math.round(Dv[iId] * 100) / 100, lowY = -3.5;
    const at0 = moveIdaho(idY), atLow = moveIdaho(lowY);

    return {
      N, pF0, pF1, growth, cost, d, trueEffect, fungusCount, rawDiff, plants, m66, m67, m68, d87, dse87, d68, dse68, ratio68: d68 / dse68, ranking,
      name, Dv, A, iId, iMe, nu, g53, t53, moveIdaho, idY, lowY, at0, atLow,
      gShift: Math.abs(atLow.g.b - at0.g.b), tShift: Math.abs(atLow.t.b - at0.t.b),
      idPenG: g53.w.penalty[iId], idPenT: t53.w.penalty[iId], topG: topPen(g53.w), topT: topPen(t53.w),
      idA: A[iId], idPred: at0.g.a + at0.g.b * A[iId],
      densRatio: E.dist.studentT(nu, 0, 1).pdf(3) / E.dist.normal(0, 1).pdf(3),
      bAg: g53.coef.b1, bAt: t53.coef.b1, bAgSe: g53.se[2], bAtSe: t53.se[2],
    };
  },

  claims: [
    c => Math.abs(c.trueEffect - 1.2) < 1e-12,
    c => c.fungusCount[0] > 2 * c.fungusCount[1],
    c => c.rawDiff > 0.5,
    c => c.ranking[0].name === 'm6.7' && c.ranking[1].name === 'm6.8' && c.ranking[2].name === 'm6.6',
    c => c.d87 > 4 * c.dse87,                                        // m6.7 is far ahead on WAIC
    c => c.m67.testLppd > c.m68.testLppd && c.m68.testLppd > c.m66.testLppd,   // and it does predict new plants better
    c => Math.abs(c.m67.coef.bt) < c.m67.se.bt,                      // treatment coefficient near zero with fungus in the model
    c => c.m67.iv.bt[0] < 0 && c.m67.iv.bt[1] > 0,
    c => c.m68.iv.bt[0] > 0,                                         // clearly positive without it
    c => c.m67.iv.bf[1] < 0,
    c => c.d68 > 0 && c.ratio68 < 2,                                 // WAIC barely separates m6.8 from m6.6
    c => c.topG[0] === c.iId && c.topG[1] === c.iMe,
    c => c.idPenG > 1 && c.idPenT < 0.5 * c.idPenG && c.topT[0] !== c.iId,
    c => c.densRatio > 5 && c.densRatio < 8,
    c => c.bAt < c.bAg && c.bAg < 0,                                 // robust slope is farther from zero
    c => c.Dv[c.iId] < c.idPred - 1.5,                               // Idaho sits far below the line
    c => c.gShift > 3 * c.tShift && c.gShift > 0.08,
    c => Math.abs(c.at0.g.b - c.atLow.g.b) > 0 && c.atLow.g.b > c.at0.g.b,   // pulling Idaho down flattens the Gaussian slope
  ],

  steps: [
    {
      kind: 'read', phase: 'hook',
      title: 'The greenhouse again',
      body: c => md`
A **simulated** experiment with ${c.N} plants. Half get an anti-fungal soil **treatment** $T$. Fungus $F$ then develops in some plants and stunts them. You record the starting height $h_0$ and the final height $h_1$.

Because the data are simulated, the truth is known:

- untreated plants get fungus with probability ${c.pF0}, treated plants with probability ${c.pF1};
- a plant grows ${c.growth} cm on average, or ${c.cost} cm less if it has fungus;
- treatment does nothing else: its whole effect runs through fungus, $T \rightarrow F \rightarrow h_1$.

So the treatment works: it raises final height by $(${c.pF0} - ${c.pF1}) \times ${c.cost} = ${fmt(c.trueEffect, 1)}$ cm on average. In this sample ${c.fungusCount[0]} of the 50 untreated plants and ${c.fungusCount[1]} of the 50 treated plants have fungus.`,
    },
    {
      kind: 'predict', phase: 'hook',
      title: 'Which model wins?',
      body: md`
Three models of final height, each with mean $h_0 \times p$ where $p$ is the proportional growth:

- **m6.6**: $p$ is one constant
- **m6.8**: $p = \alpha + \beta_T T$ (treatment only)
- **m6.7**: $p = \alpha + \beta_T T + \beta_F F$ (treatment and fungus)

Fungus is a **post-treatment variable**: a consequence of the treatment. With it in the model, the treatment coefficient no longer measures the treatment's effect.

Which model will WAIC rank first?`,
      options: [
        { text: 'm6.7, with treatment and fungus', correct: true, why: md`Fungus is the direct cause of poor growth, so knowing it improves prediction a great deal.` },
        { text: 'm6.8, with treatment only, because it is the right model for the causal question', misconception: 'prediction-is-causation', why: md`WAIC has no access to the causal question. It scores how well each model is expected to predict heights.` },
        { text: 'm6.6, because it has the smallest penalty', why: md`The penalty is only one term. A model that ignores the main source of variation loses far more in lppd than it saves in penalty.` },
      ],
      reveal: c => md`
${c.plants.map(m => `- **${m.key}** (${m.desc}): WAIC ${fmt(m.w.waic, 1)}`).join('\n')}

m6.7 is ahead of m6.8 by ${fmt(c.d87, 1)} points, with a standard error of the difference of ${fmt(c.dse87, 1)}. This is not a fluke of the criterion: scored on 1,000 new simulated plants, m6.7 also predicts best (log score per plant ${fmt(c.m67.testLppd, 2)}, against ${fmt(c.m68.testLppd, 2)} for m6.8).`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'Two questions, two answers',
      body: md`
The plot ranks the three plant models by WAIC, each with one standard error either side.

Now ask the same three models a different question: what do they say about the **treatment coefficient** $\beta_T$?`,
      widget: c => plantFigure(c, 'WAIC'),
      goal: 'Switch the view to the treatment coefficient and find the model that sees the effect.',
      done: (c, w) => w.seen === 1,
      solution: () => ({ show: 'treatment coefficient' }),
      feedback: {
        right: c => md`
The best-predicting model, m6.7, puts the treatment coefficient at ${fmt(c.m67.coef.bt, 3)}, with an interval that straddles zero. The model WAIC ranks second, m6.8, gives ${fmt(c.m68.coef.bt, 2)}, clearly positive, in line with the known truth.

Both models are doing their job. m6.7 answers "given that I already know whether a plant has fungus, does knowing its treatment help?" It does not. m6.8 answers "does treatment change growth?" It does.`,
      },
    },
    {
      kind: 'predict', phase: 'explore',
      title: 'A second weakness: outliers',
      body: c => md`
Model comparison has another blind spot. In the divorce data (50 US states, standardised), the model m5.3 predicts divorce rate from marriage rate and age at marriage with a Normal likelihood. Idaho fits badly and alone carries a WAIC penalty of ${fmt(c.idPenG, 2)}.

A Normal distribution has thin tails: a value 3 scale units from the mean is treated as nearly impossible, so the fit bends to avoid it. A **Student-t** distribution with $\nu = ${c.nu}$ degrees of freedom has thick tails: at 3 scale units its density is about ${fmt(c.densRatio, 0)} times the Normal's.

Refit m5.3 with the Student-t likelihood. What happens to Idaho's penalty?`,
      options: [
        { text: 'It falls sharply', correct: true, why: md`A likelihood that expects occasional extreme values is not strained by one.` },
        { text: 'It rises, because the thick tails make the model more flexible', why: md`The tails add no parameter here ($\nu$ is fixed). They change how much an extreme point is allowed to pull.` },
        { text: 'It stays the same: the data have not changed', why: md`The penalty measures how much an observation's probability varies across the posterior, and that depends on the likelihood, not only on the data.` },
      ],
      reveal: c => md`Idaho's penalty drops from ${fmt(c.idPenG, 2)} to **${fmt(c.idPenT, 2)}**, and it is no longer the state with the largest penalty. Idaho is still in the data. The model is less surprised by it, and so is moved less by it.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'Pull on one point',
      body: md`
Divorce rate against age at marriage for the 50 states, with two fitted lines: Normal likelihood (dashed) and Student-t with $\nu = 2$ (solid). Idaho is the large labelled dot.

Use the slider to change Idaho's divorce rate and watch which line follows it.`,
      widget: c => idahoFigure(c),
      goal: 'Move Idaho down to a divorce rate of -3 or lower.',
      done: (c, w) => w.idaho <= -3,
      solution: c => ({ idaho: c.lowY }),
      feedback: {
        right: c => md`
With Idaho at ${c.lowY}, the Normal slope moves from ${fmt(c.at0.g.b, 3)} to ${fmt(c.atLow.g.b, 3)}, a shift of ${fmt(c.gShift, 3)}. The Student-t slope moves from ${fmt(c.at0.t.b, 3)} to ${fmt(c.atLow.t.b, 3)}, a shift of ${fmt(c.tShift, 3)}.

Under the Normal likelihood the cost of a miss grows with the square of its size, so the farther the point goes, the harder it pulls. Under the Student-t the cost grows much more slowly, and a point far enough away is treated as one of the rare extreme values the tails allow for.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'Prediction is not causation',
      body: md`
WAIC, PSIS and cross-validation answer one question: **which model is expected to predict new observations best?** They do not answer: what happens if I intervene?

$$\text{m6.7:}\ \ p = \alpha + \qa{\beta_T}\,T + \beta_F F \qquad\quad \text{m6.8:}\ \ p = \alpha + \qb{\beta_T}\,T$$

- [[a:The treatment coefficient of m6.7]] is the association of treatment with growth **among plants with the same fungus status**. Fungus is how treatment works, so nothing is left.
- [[b:The treatment coefficient of m6.8]] is the total effect, because treatment was randomised and nothing downstream is conditioned on.

Any variable that carries information about the outcome improves prediction: a mediator like fungus, a confounder left unadjusted, even a collider. Which variables belong in a model for a causal effect is decided by the causal diagram (the backdoor criterion), not by an information criterion.`,
      widget: c => plantFigure(c, 'treatment coefficient'),
    },
    {
      kind: 'read', phase: 'name',
      title: 'Robust regression',
      body: md`
Using a thick-tailed likelihood so that extreme observations have less influence is called **robust regression**. Only the likelihood line of the model changes:

$$\qb{D_i \sim \text{Normal}(\mu_i,\ \sigma)} \quad \longrightarrow \quad \qa{D_i \sim \text{Student}(\nu,\ \mu_i,\ \sigma)}$$

The [[b:Normal line]] follows a point however far it goes. The [[a:Student-t line]] lets go of it. The degrees of freedom $\nu$ set how thick the tails are: small $\nu$ (here 2) expects extreme values now and then, and as $\nu$ grows the Student-t approaches the Normal. So the Normal model is the special case that assumes extreme values essentially never happen.

No observation is deleted. The choice is stated in the model, where it can be seen and questioned.`,
      widget: c => idahoFigure(c),
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example: a real effect that WAIC barely sees',
      body: c => md`In the simulated plant experiment the treatment truly raises final height by ${fmt(c.trueEffect, 1)} cm. Compare m6.8 (treatment only), the right model for that effect, with m6.6, which ignores treatment.`,
      lines: [
        c => md`WAIC: m6.8 has ${fmt(c.m68.w.waic, 1)}, m6.6 has ${fmt(c.m66.w.waic, 1)}. The difference is ${fmt(c.d68, 1)} in favour of m6.8.`,
        c => md`Standard error of that difference, from the 100 plant-by-plant differences: ${fmt(c.dse68, 1)}.`,
        c => md`Ratio: $${fmt(c.d68, 1)} / ${fmt(c.dse68, 1)} \approx ${fmt(c.ratio68, 1)}$ standard errors. By predictive accuracy the two models can hardly be told apart.`,
        c => md`Yet inside m6.8 the 89% interval of the treatment coefficient runs from ${fmt(c.m68.iv.bt[0], 2)} to ${fmt(c.m68.iv.bt[1], 2)}, well clear of zero.`,
      ],
      ask: md`How can the treatment effect be clearly there in the posterior and still make almost no difference to WAIC?`,
      options: [
        { text: 'The effect is real but accounts for only a small part of the variation in height, so knowing the treatment improves predictions only a little', correct: true, why: md`A WAIC difference measures how much a variable helps prediction. An interval for a coefficient measures how well the data pin the coefficient down. A small, well-estimated effect scores high on the second and low on the first.` },
        { text: 'The small difference in WAIC shows the effect is probably not real after all', misconception: 'small-dwaic-no-effect', why: md`The truth is known here: the effect is real. Predictive accuracy is the wrong instrument for asking whether an effect exists.` },
        { text: 'WAIC charges m6.8 a penalty for its extra parameter that no real effect could repay', why: md`The penalty for one extra parameter is about one unit of lppd. A variable that explained much of the variation would repay it many times over, as fungus does.` },
      ],
    },
    {
      kind: 'numeric', phase: 'practice', id: 'true-total-effect', support: true,
      title: 'The effect that should be recovered',
      body: c => md`
In a simulated greenhouse, an anti-fungal treatment lowers the probability that a plant gets fungus from ${c.pF0} to ${c.pF1}. Fungus costs a plant ${c.cost} cm of growth. Treatment does nothing else.

The average effect of treatment on final height is (the share of plants in which it prevents fungus) $\times$ (what each prevented case is worth).

What is that effect, in cm?`,
      answer: c => ({ value: c.trueEffect, tol: 0.02 }),
      unit: 'cm',
      digits: 1,
      hints: [md`How much less often does a treated plant get fungus? Each avoided case of fungus is worth the full cost.`, c => md`$(${c.pF0} - ${c.pF1}) \times ${c.cost}$`],
      feedback: {
        right: c => md`$(${c.pF0} - ${c.pF1}) \times ${c.cost} = ${fmt(c.trueEffect, 1)}$ cm. In one sample of ${c.N} plants the treated ones ended ${fmt(c.rawDiff, 2)} cm taller on average. A model for this effect must leave the path through fungus open, which means leaving fungus out.`,
        wrong: c => md`Treatment prevents fungus in a share $${c.pF0} - ${c.pF1}$ of plants, and each prevented case saves ${c.cost} cm: multiply the two.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'best-waic-no-effect',
      title: 'The better model says no effect',
      body: c => md`
In a simulated plant experiment an anti-fungal treatment truly raises growth, entirely by preventing fungus. A model with treatment and fungus has a WAIC ${fmt(c.d87, 0)} points better than a model with treatment alone, and its treatment coefficient is about zero.

A colleague concludes: "The better model shows the treatment has no effect." What is the right reply?`,
      options: [
        { text: 'WAIC ranks expected predictive accuracy. Which variables belong in a model for a causal effect is decided by the causal diagram, and fungus is downstream of treatment', correct: true, why: md`The fungus model predicts better because fungus carries real information about growth. It is the wrong model for the total effect of treatment because conditioning on fungus blocks the only path that effect travels along. An information criterion cannot see that distinction.` },
        { text: 'The WAIC difference must be noise; with more plants the treatment-only model would win', why: md`The difference is many standard errors wide and holds on new plants. With more data the fungus model keeps winning at prediction. The problem is the question, not the sample size.` },
        { text: 'Agree: the model with the best out-of-sample accuracy gives the most trustworthy coefficients', misconception: 'prediction-is-causation', why: md`A coefficient is a conditional association in that model. Whether it equals a causal effect depends on what else is conditioned on.` },
        { text: 'Use the fungus model, but with a different criterion such as PSIS', misconception: 'prediction-is-causation', why: md`PSIS, WAIC and cross-validation all estimate the same thing, predictive accuracy, and would all rank the fungus model first.` },
      ],
      hints: [md`Ask what question each model's treatment coefficient answers.`],
    },
    {
      kind: 'choice', phase: 'practice', id: 'robust-slope-direction',
      title: 'Which way does the slope move?',
      body: c => md`
A regression of divorce rate on marriage rate and age at marriage for 50 US states, with a Normal likelihood, gives a coefficient of **${fmt(c.bAg, 2)}** for age at marriage: later marriage, less divorce.

One state, Idaho, has a very early age at marriage and, against that trend, a low divorce rate. It is the worst-predicted state. You refit with a Student-t likelihood ($\nu = ${c.nu}$). Where does the coefficient go?`,
      options: c => [
        { text: 'Farther from zero', correct: true, why: md`Idaho contradicts the trend, so it was flattening the slope. With less influence from Idaho the slope steepens: from ${fmt(c.bAg, 2)} (standard error ${fmt(c.bAgSe, 2)}) to ${fmt(c.bAt, 2)} (standard error ${fmt(c.bAtSe, 2)}). The direction is specific to this case. A robust fit moves an estimate away from wherever the outliers were dragging it.` },
        { text: 'Closer to zero, because robust methods are more cautious', misconception: 'robust-always-shrinks', why: md`A thick-tailed likelihood is not a sceptical prior. It reduces the pull of extreme points, and here the extreme point was pulling the slope *towards* zero.` },
        { text: 'It stays the same', why: md`One state out of 50 with a large residual at the edge of the predictor range has noticeable leverage on a slope. The coefficient moves from ${fmt(c.bAg, 2)} to ${fmt(c.bAt, 2)}.` },
      ],
      hints: [md`Picture the trend line and Idaho's position: far left, and below the line. Which way is it tilting the line?`],
    },
    {
      kind: 'choice', phase: 'practice', id: 'influential-points-what-next',
      title: 'Two influential observations',
      body: md`
You have a regression in which two observations have very large pointwise WAIC penalties. Which is the most defensible way to proceed?`,
      options: [
        { text: 'Keep all observations and refit with a thick-tailed likelihood such as Student-t, then see whether the conclusions change', correct: true, why: md`Nothing is discarded, the choice is stated in the model, and comparing the two fits shows how much the conclusions rested on those observations.` },
        { text: 'Delete the two observations, since a high penalty shows they are errors', misconception: 'outlier-means-error', why: md`A high penalty shows the model predicts them badly. That can be a fault of the model as easily as of the data. A state's divorce rate that sits far from a trend line is still a real measurement.` },
        { text: 'Ignore it: WAIC already accounts for outliers through the penalty', misconception: 'penalty-fixes-outliers', why: md`The penalty reports the problem, it does not repair it. The posterior is still being steered by those observations, and the WAIC estimate itself is less reliable when a few points dominate it.` },
      ],
      hints: [md`Think about what a large pointwise penalty measures: surprise under this model.`],
    },
    {
      kind: 'choice', phase: 'transfer', id: 'tutoring-homework',
      title: 'A tutoring programme',
      body: md`
Students are assigned by lottery to a tutoring programme or to none. The programme is meant to work by getting students to do more homework. At the end of term everyone sits the same exam.

- Model A predicts the exam score from the programme alone.
- Model B adds the hours of homework each student did **during the term**. It has a far better PSIS score than A, and its programme coefficient is close to zero.

The school asks: how much does the programme raise exam scores? Which estimate answers that?`,
      options: [
        { text: 'The programme coefficient of model A', correct: true, why: md`Assignment was by lottery, so nothing confounds programme and score, and A's coefficient is the total effect. Homework during the term is a consequence of the programme and lies on the path to the score. Conditioning on it removes the very effect being asked about.` },
        { text: 'The programme coefficient of model B, because B predicts exam scores better', misconception: 'prediction-is-causation', why: md`B predicts better because homework carries real information about scores. That makes B the better forecasting tool and says nothing about which coefficient is the effect of the programme.` },
        { text: 'The programme coefficient of model B, because it adjusts for more', misconception: 'control-for-everything', why: md`Adjusting for a variable is only safer when it is a cause of both treatment and outcome. Homework during the term is caused by the treatment.` },
        { text: 'Neither: homework must be adjusted for as a confounder, with further covariates added', misconception: 'mediator-as-confounder', why: md`A confounder causes both programme and score. Homework done after assignment cannot cause the lottery result. It is a mediator.` },
      ],
      hints: [md`Draw the arrows: lottery, programme, homework, exam score. Which way does the arrow between programme and homework point?`],
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-prediction-vs-causation',
      title: 'From memory',
      body: md`Without looking back: why can the model with the best WAIC give the wrong answer to a causal question, and what does robust regression change and why?`,
      model: md`
WAIC, PSIS and cross-validation estimate predictive accuracy. Any variable that carries information about the outcome improves prediction, including a post-treatment variable, so the best-predicting model can condition on something that blocks or distorts the causal effect. Which variables to include for a causal estimate is decided by the causal diagram. A real effect can also make little difference to WAIC if it explains little of the variation.

Robust regression replaces the Normal likelihood with a thick-tailed Student-t, so that extreme observations are less surprising to the model and pull less on the fit. Nothing is deleted.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: c => md`
- WAIC, PSIS and cross-validation estimate **predictive accuracy** and nothing else. In the plant experiment the model with the post-treatment variable won by ${fmt(c.d87, 0)} points and reported a treatment coefficient of about zero, when the true effect is ${fmt(c.trueEffect, 1)} cm.
- A confounded or over-adjusted model can predict better, because non-causal paths carry real information as long as nobody intervenes.
- A real effect can make almost no difference to WAIC (m6.8 against m6.6: ${fmt(c.ratio68, 1)} standard errors) if it explains little of the variation.
- Choose variables for a causal estimate from the causal diagram. Use information criteria to compare predictive accuracy and to find influential observations.
- **Robust regression** swaps the Normal likelihood for a Student-t, so single outliers such as Idaho pull less. Nothing is deleted.

Next: models in which the effect of one predictor depends on another.`,
    },
  ],
};
