import { md, fmt } from '../../../app/runtime/md.js';

const KEY = (wo, wp) => `${wo ? 'W' : 'R'}${wp ? 'W' : 'R'}`;

export default {
  id: 'c19-doubly-robust',
  title: 'Doubly robust estimation',
  track: 'causal',
  minutes: 13,
  question: 'An outcome model and a propensity model can each adjust for a confounder, and each can be wrong. Can one estimate survive either of them being wrong?',
  summary: 'Combine an outcome model and a propensity model into one estimate that is right if either model is right, compute its terms by hand, and say when it still fails.',
  prereqs: ['c16-propensity-ipw', 'c17-meta-learners'],
  sources: [{ book: 'molak', chapter: 10 }, { note: '10 - Advanced Estimators, Experiments, and Evaluations' }],
  misconceptions: {
    'dr-needs-both': 'Thinking a doubly robust estimate needs both of its models to be right',
    'dr-always-safe': 'Thinking a doubly robust estimate stays right even when both of its models are wrong',
    'dr-fixes-unmeasured': 'Thinking double robustness protects against confounders that were not measured',
    'weights-on-outcomes': 'Applying the inverse-propensity weights to the outcomes where the estimator applies them to the residuals',
    'bias-is-spread': 'Confusing bias (the centre is off) with variance (the estimates are spread out)',
  },

  setup({ E }) {
    const S = E.summary;
    const TAU = 2, N = 1000, SEEDS = 100, DOTS = 20;
    // Simulated: experience (standardised) raises both the chance of taking a course and earnings.
    const sim = seed => {
      const r = new E.RNG(seed), x = [], t = [], y = [];
      for (let i = 0; i < N; i++) {
        const xi = r.normal(0, 1), ti = r.uniform() < E.special.logistic(1.2 * xi) ? 1 : 0;
        x.push(xi); t.push(ti); y.push(30 + 4 * xi + TAU * ti + r.normal(0, 2));
      }
      return { x, t, y };
    };
    const one = (d, wo, wp) => {
      const f = E.causal.doublyRobust(d.t, d.y, [d.x], { wrongOutcome: wo, wrongPropensity: wp });
      const model = S.mean(f.mu1.map((v, i) => v - f.mu0[i]));
      return { dr: f.effect, model, ipw: E.causal.ipw(d.t, d.y, f.e).effect, correction: f.effect - model };
    };
    const combos = {};
    for (const wo of [false, true]) for (const wp of [false, true]) combos[KEY(wo, wp)] = { dr: [], model: [], ipw: [] };
    let shown = null;
    for (let s = 0; s < SEEDS; s++) {
      const d = sim(`c19-${s}`);
      for (const wo of [false, true]) for (const wp of [false, true]) {
        const o = one(d, wo, wp), c = combos[KEY(wo, wp)];
        c.dr.push(o.dr); c.model.push(o.model); c.ipw.push(o.ipw);
        if (s === 3 && wo && !wp) shown = { ...o, naive: E.causal.naiveDifference(d.t, d.y), n: N };
      }
    }
    const quant = xs => Array.from({ length: DOTS }, (_, i) => S.quantile(xs, (i + 0.5) / DOTS));
    const sum = xs => ({ mean: S.mean(xs), sd: S.sd(xs), lo: S.quantile(xs, 0.025), hi: S.quantile(xs, 0.975), q: quant(xs) });
    const table = {};
    for (const k of Object.keys(combos)) table[k] = { dr: sum(combos[k].dr), model: sum(combos[k].model), ipw: sum(combos[k].ipw) };
    const off = 1;   // a dot counts as "off" when it misses the truth by more than this
    const nOff = k => table[k].dr.q.filter(v => Math.abs(v - TAU) > off).length;
    // One treated unit, worked by hand, and a second for practice.
    const unit = { y: 38, mu1: 34, e: 0.25 };
    unit.resid = unit.y - unit.mu1; unit.weight = 1 / unit.e; unit.term = unit.mu1 + unit.resid / unit.e;
    const unit2 = { y: 29, mu1: 32, e: 0.5 };
    unit2.resid = unit2.y - unit2.mu1; unit2.weight = 1 / unit2.e; unit2.term = unit2.mu1 + unit2.resid / unit2.e;
    const cases = [
      { k: 'RR', label: 'both right' },
      { k: 'WR', label: 'outcome wrong' },
      { k: 'RW', label: 'propensity wrong' },
      { k: 'WW', label: 'both wrong' },
    ];
    return { TAU, N, SEEDS, DOTS, table, shown, unit, unit2, KEY, cases, off, nOff: { RR: nOff('RR'), WR: nOff('WR'), RW: nOff('RW'), WW: nOff('WW') } };
  },

  claims: [
    c => c.unit.term === 50 && c.unit.weight === 4,
    c => c.unit2.term === 26 && c.unit2.weight === 2,
    c => Math.abs(c.table.RR.dr.mean - c.TAU) < 0.1,                      // both right
    c => Math.abs(c.table.WR.dr.mean - c.TAU) < 0.15,                     // outcome wrong, propensity right
    c => Math.abs(c.table.RW.dr.mean - c.TAU) < 0.1,                      // outcome right, propensity wrong
    c => c.table.WW.dr.mean - c.TAU > 3 && c.table.WW.dr.lo > c.TAU + 2,  // both wrong: fails
    c => c.table.WR.model.mean - c.TAU > 3 && c.table.RW.ipw.mean - c.TAU > 3,   // each single-model estimate fails when its model is wrong
    c => Math.abs(c.table.WW.dr.mean - c.table.WW.model.mean) < 1e-9,     // both wrong = the raw difference in means
    c => Math.abs(c.table.RW.dr.mean - c.table.RW.model.mean) < 0.05 && Math.abs(c.table.RR.dr.mean - c.table.RR.model.mean) < 0.05,   // right outcome model: the correction is about zero
    c => c.table.WR.dr.sd > 1.5 * c.table.RR.dr.sd,                       // leaning on the weights costs precision
    c => c.table.RR.dr.sd < c.table.RR.ipw.sd,                            // with both right, less variable than weighting alone
    c => c.nOff.RR === 0 && c.nOff.RW === 0 && c.nOff.WR === 0 && c.nOff.WW === c.DOTS,
    c => c.table.WW.dr.hi < 7.5 && c.table.WR.dr.lo > 0.5 && c.table.WR.ipw.lo > 0.5,   // everything fits on the axis
    c => Math.abs(c.shown.model - c.shown.naive) < 1e-9 && c.shown.correction < -2,
    c => Math.abs(c.shown.dr - c.TAU) < 0.4,
    c => Math.abs(c.shown.model + c.shown.correction - c.shown.dr) < 1e-12,
  ],

  steps: [
    {
      kind: 'read', phase: 'hook',
      title: 'Two models, two ways to be wrong',
      body: c => md`
You want the average effect of taking a course ($T$) on earnings ($Y$). Experience ($X$) raises both the chance of taking the course and earnings, so it is a confounder. The data in this lesson are simulated, and the true effect is **${c.TAU}** (thousand per year) for everyone.

You already know two ways to adjust for $X$:

- an **outcome model** $\mu_t(X)$ predicts earnings from experience in each arm, and you average $\mu_1(X) - \mu_0(X)$;
- a **propensity model** $e(X) = P(T = 1 \mid X)$ gives weights, and you compare weighted means (inverse probability weighting).

Each rests on one model. If that model is wrong, so is the estimate, and nothing in the output warns you.

A **doubly robust** estimator uses both models, arranged so that one can cover for the other.`,
    },
    {
      kind: 'predict', phase: 'hook',
      title: 'How many of the four cases?',
      body: md`
A doubly robust estimator combines an outcome model and a propensity model. Each model can be right or wrong, which makes four cases:

- both right
- outcome model wrong, propensity model right
- outcome model right, propensity model wrong
- both wrong

In how many of the four cases do you expect the doubly robust estimate to be centred on the true effect?`,
      options: [
        { text: 'One: only when both models are right', misconception: 'dr-needs-both', why: md`That would make it more fragile than either single-model estimate, each of which needs only its own model.` },
        { text: 'Two', why: md`This would be the count if it could survive a wrong propensity model but not a wrong outcome model, or the reverse. The construction is symmetric in that respect.` },
        { text: 'Three: all except both wrong', correct: true, why: md`One right model is enough, whichever it is. With both wrong there is nothing left to lean on.` },
        { text: 'Four: two models always cover for each other', misconception: 'dr-always-safe', why: md`A wrong model can be covered only by a right one.` },
      ],
      reveal: md`Next you break the two models yourself, one at a time and then together, and watch three estimators across many simulated data sets.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'Break it',
      body: c => md`
${c.SEEDS} data sets of ${c.N} people were simulated, and three estimators were run on each. Every lane shows one estimator's ${c.SEEDS} estimates as **${c.DOTS} dots**, each standing for an equal share of the data sets. The dashed line is the true effect, ${c.TAU}.

The toggles misspecify a model. The wrong outcome model ignores experience. The wrong propensity model gives everyone the same propensity.

Try each toggle alone, and watch which lane moves away from the dashed line.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          controls: [
            { id: 'wo', label: 'outcome model is wrong', type: 'toggle', value: false },
            { id: 'wp', label: 'propensity model is wrong', type: 'toggle', value: false },
          ],
          height: 300,
          view: s => {
            const r = c.table[c.KEY(s.wo, s.wp)];
            return {
              x: [0, 8], y: [-0.15, 2.95], xLabel: 'estimated effect of the course (thousand per year)',
              yCats: ['doubly robust', 'weighting alone', 'outcome model alone'],
              dotplots: [
                { values: r.dr.q, base: 0, height: 0.8, bins: 48, color: 0 },
                { values: r.ipw.q, base: 1, height: 0.8, bins: 48, color: 1 },
                { values: r.model.q, base: 2, height: 0.8, bins: 48, color: 1 },
              ],
              vlines: [{ x: c.TAU, label: 'true effect', dash: true }],
              readout: md`Mean estimate over ${c.SEEDS} data sets. Outcome model alone: **${fmt(r.model.mean, 2)}**. Weighting alone: **${fmt(r.ipw.mean, 2)}**. Doubly robust: **${fmt(r.dr.mean, 2)}**.`,
              out: { drMean: r.dr.mean },
            };
          },
        },
      }),
      goal: 'Find the setting in which the doubly robust estimate moves away from the true effect.',
      done: (c, w) => w.wo && w.wp,
      solution: () => ({ wo: true, wp: true }),
      feedback: {
        right: c => md`
With one model wrong, the single-model estimate that depends on it moves to about ${fmt(c.table.WR.model.mean, 1)}, and the doubly robust lane stays on the dashed line. With both wrong it goes too: there is no third chance.

Mean doubly robust estimate in the four cases (truth ${c.TAU}):

- both right: ${fmt(c.table.RR.dr.mean, 2)}
- outcome wrong, propensity right: ${fmt(c.table.WR.dr.mean, 2)}
- outcome right, propensity wrong: ${fmt(c.table.RW.dr.mean, 2)}
- both wrong: **${fmt(c.table.WW.dr.mean, 2)}**`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'Prediction, plus a correction of its own residuals',
      body: md`
Take one arm first: the mean of earnings if **everyone** took the course.

Start from the outcome model's prediction, $\mu_1(X)$, for every person. If the model is wrong, the evidence is in its **residuals** on treated people, $Y - \mu_1(X)$: actual minus predicted.

Treated people are not a fair sample of everyone, since experienced people are over-represented. As in inverse probability weighting, a treated person with propensity $e(X)$ stands for $1/e(X)$ people like them. So each residual is multiplied by $1/e(X)$:

$$\mu_1(X) + \frac{T\,(Y - \mu_1(X))}{e(X)}$$

For a control person ($T = 0$) the second part is zero and only the prediction is left.

The weights multiply the **residuals**, not the outcomes. That is the whole construction.`,
    },
    {
      kind: 'read', phase: 'name',
      title: 'The whole estimator',
      body: c => md`
Do the same for the control arm, with $\mu_0$ and the weight $1/(1 - e(X))$, subtract, and average over everyone. The result has two pieces:

$$\hat\tau = \qa{\text{model part}} + \qb{\text{correction}}$$

- [[a:model part]]: the average of $\mu_1(X) - \mu_0(X)$, what the outcome model alone reports (the dot labelled model part in the figure);
- [[b:correction]]: the weighted average residual of the treated minus that of the controls (the bar from the model part to the doubly robust estimate $\hat\tau$; where the two coincide, only the estimate shows).

This is **augmented inverse probability weighting** (AIPW). The figure shows why it is **doubly robust**:

- Outcome model right: its residuals are noise, which averages to about zero under any weights, right or wrong. The correction vanishes.
- Outcome model wrong, propensity right: the correctly weighted residuals measure the model's error over the whole population, and the correction removes it.
- Both wrong: wrong weights on systematic residuals. Here the correction is exactly zero and the error (${fmt(c.table.WW.dr.mean - c.TAU, 1)}) stays.

The general result behind all three cases: the bias of a doubly robust estimate scales as the **product** of the outcome model's error and the propensity model's error. One error at zero makes the product zero, and two small errors give a much smaller one.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          height: 290, directLabels: false,
          view: () => {
            const rows = c.cases.map((q, i) => ({ ...q, y: 3 - i, model: c.table[q.k].model.mean, dr: c.table[q.k].dr.mean }));
            return {
              x: [0, 8], y: [-0.5, 3.6], xLabel: 'mean over the simulated data sets (thousand per year)',
              yCats: rows.slice().reverse().map(q => q.label),
              segments: rows.map(q => ({ x1: q.model, y1: q.y, x2: q.dr, y2: q.y, color: 1, width: 4 })),
              points: [
                { xs: rows.map(q => q.model), ys: rows.map(q => q.y), color: 0, r: 6, label: 'model part' },
                { xs: rows.map(q => q.dr), ys: rows.map(q => q.y), color: 'var(--foreground)', r: 5, label: 'doubly robust estimate' },
              ],
              vlines: [{ x: c.TAU, label: 'true effect', dash: true }],
              legend: [
                { label: 'model part', color: 0, kind: 'dot' },
                { label: 'correction', color: 1, kind: 'line' },
                { label: 'doubly robust estimate', color: 'var(--foreground)', kind: 'dot' },
              ],
            };
          },
        },
      }),
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example: one person\'s term',
      body: c => md`
For each person, the doubly robust estimate of "earnings if treated" uses the term

$$\mu_1(X) + \frac{T\,(Y - \mu_1(X))}{e(X)}$$

A **treated** person has actual earnings $Y = ${c.unit.y}$. The outcome model predicted $\mu_1(X) = ${c.unit.mu1}$, and the propensity is $e(X) = ${c.unit.e}$. Find this person's term.`,
      lines: [
        c => md`**Residual.** Actual minus predicted: $${c.unit.y} - ${c.unit.mu1} = ${c.unit.resid}$. The model was too low for this person.`,
        c => md`**Weight.** A treated person with propensity ${c.unit.e} stands for $1 / ${c.unit.e} = ${c.unit.weight}$ people like them.`,
        c => md`**Weighted residual.** $${c.unit.resid} \times ${c.unit.weight} = ${c.unit.resid * c.unit.weight}$.`,
        c => md`**Term.** Prediction plus weighted residual: $${c.unit.mu1} + ${c.unit.resid * c.unit.weight} = ${c.unit.term}$.`,
        c => md`A **control** person with the same $X$ has $T = 0$, so their term is the prediction alone: ${c.unit.mu1}.`,
      ],
      ask: c => md`The term, ${c.unit.term}, is far above this person's actual earnings of ${c.unit.y}. Is that a problem?`,
      options: [
        { text: 'No. The term carries the residual on behalf of all the people like them, most of whom are controls with no correction of their own. Only the average over everyone is meaningful', correct: true, why: c => md`Of ${c.unit.weight} people with this propensity, about one is treated. That one carries the correction for all ${c.unit.weight}; the other three contribute the bare prediction. Averaged over the ${c.unit.weight}, the prediction has been raised by the residual once each, which is what a correction of the model should do.` },
        { text: 'Yes. A prediction of earnings if treated should be close to what the treated person earned', misconception: 'ate-is-individual', why: md`The term is not a prediction for this person. It is one summand of an average, built so that the average is right.` },
        { text: c => `No, because the weight should have been applied to the earnings: ${c.unit.y} / ${c.unit.e}`, misconception: 'weights-on-outcomes', why: md`That is plain inverse probability weighting, which uses no outcome model. Here the weight multiplies only what the outcome model failed to predict.` },
      ],
    },
    {
      kind: 'numeric', phase: 'practice', id: 'aipw-term', support: true,
      title: 'Another person',
      body: c => md`
A doubly robust estimator adds to each outcome prediction a weighted residual. For the treated arm the term of one person is

$$\mu_1(X) + \frac{T\,(Y - \mu_1(X))}{e(X)}$$

A **treated** person ($T = 1$) has actual earnings $Y = ${c.unit2.y}$. The outcome model predicted $\mu_1(X) = ${c.unit2.mu1}$, and the propensity is $e(X) = ${c.unit2.e}$.

What is this person's term?`,
      answer: c => ({ value: c.unit2.term, tol: 0.05 }),
      hints: [c => md`The residual is $${c.unit2.y} - ${c.unit2.mu1} = ${c.unit2.resid}$. It is negative: the model was too high.`, c => md`Dividing by $${c.unit2.e}$ multiplies the residual by ${c.unit2.weight}. Add that to the prediction.`],
      feedback: {
        right: c => md`$${c.unit2.mu1} + (${c.unit2.resid}) / ${c.unit2.e} = ${c.unit2.mu1} - ${-c.unit2.resid * c.unit2.weight} = ${c.unit2.term}$. A negative residual pulls the term below the prediction. With a propensity of ${c.unit2.e} this person stands for ${c.unit2.weight} people, so the residual counts ${c.unit2.weight} times.`,
        wrong: c => md`Prediction plus weighted residual: $${c.unit2.mu1} + (${c.unit2.y} - ${c.unit2.mu1}) / ${c.unit2.e} = ${c.unit2.term}$.`,
      },
    },
    {
      kind: 'numeric', phase: 'practice', id: 'dr-add-correction',
      title: 'Model part and correction',
      body: c => md`
One simulated data set of ${c.shown.n} people: experience raises both the chance of taking a course and earnings, and the true effect of the course on earnings is ${c.TAU} (thousand per year).

The outcome model is **wrong**: it ignores experience and predicts each arm's mean for everyone. Averaging its predictions gives the raw difference in means, **${fmt(c.shown.model, 2)}**.

The propensity model is **right**. The weighted average residual of the treated minus that of the controls comes out at **${fmt(c.shown.correction, 2)}**.

What is the doubly robust estimate?`,
      answer: c => ({ value: c.shown.dr, tol: 0.02 }),
      digits: 2,
      hints: [md`The doubly robust estimate is the outcome model's answer plus the weighted-residual correction.`],
      feedback: {
        right: c => md`$${fmt(c.shown.model, 2)} + (${fmt(c.shown.correction, 2)}) = ${fmt(c.shown.dr, 2)}$, against a truth of ${c.TAU}. With correct weights, the weighted residuals measure how far off the outcome model is for the whole population, and the correction removes that error. The estimate is not exact: it is one sample, and the correction is noisy.`,
        wrong: c => md`Add the two pieces: $${fmt(c.shown.model, 2)} + (${fmt(c.shown.correction, 2)}) = ${fmt(c.shown.dr, 2)}$.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'dr-wrong-weights',
      title: 'Wrong weights',
      body: md`
A doubly robust estimate is the outcome model's answer plus a correction built from the model's residuals, weighted by $1/e(X)$ (treated) and $1/(1 - e(X))$ (controls).

Suppose the outcome model is **right**: its residuals are pure noise, unrelated to $X$. The propensity model is badly **wrong**.

What happens to the estimate?`,
      options: [
        { text: 'It stays close to the truth: the wrong weights multiply residuals that average to about zero', correct: true, why: md`Noise that is unrelated to $X$ averages to about zero whatever function of $X$ you weight it by. The correction has nothing to correct, and the model part is already right.` },
        { text: 'It is biased, because wrong weights always distort a weighted average', misconception: 'dr-needs-both', why: md`That is true when the weights multiply the outcomes, as in plain inverse probability weighting. Here they multiply residuals that carry no systematic signal.` },
        { text: 'It becomes the plain difference in means', misconception: 'slip', why: md`That would need both parts to fail. The model part alone already adjusts for $X$ correctly.` },
      ],
      hints: [md`What is the weighted average of numbers that scatter around zero with no relation to the weights?`],
    },
    {
      kind: 'choice', phase: 'practice', id: 'dr-variance',
      title: 'Centred, but how wide?',
      body: c => md`
A doubly robust estimator was run on ${c.SEEDS} simulated data sets of ${c.N} people (true effect ${c.TAU}), with each model right or deliberately wrong. Each lane shows the ${c.SEEDS} estimates as ${c.DOTS} dots. Three lanes are centred on the truth. Their spread (standard deviation of the estimates):

- both models right: ${fmt(c.table.RR.dr.sd, 2)}
- outcome model wrong, propensity right: ${fmt(c.table.WR.dr.sd, 2)}

Why is the second so much wider?`,
      widget: c => ({
        type: 'fnplot',
        params: {
          height: 320,
          view: () => ({
            x: [0, 8], y: [-0.15, 3.95], xLabel: 'doubly robust estimate (thousand per year)',
            yCats: c.cases.slice().reverse().map(q => q.label),
            dotplots: c.cases.map((q, i) => ({ values: c.table[q.k].dr.q, base: 3 - i, height: 0.8, bins: 48, color: q.k === 'WW' ? 1 : 0 })),
            vlines: [{ x: c.TAU, label: 'true effect', dash: true }],
          }),
        },
      }),
      options: [
        { text: 'All of the adjustment now comes from the weighted correction, and a few people with small propensities get large weights', correct: true, why: c => md`When the outcome model is good, the residuals are small and the weights have little to multiply. When it is bad, the residuals are large and the estimate inherits the variability of inverse probability weighting. With both right, the spread here (${fmt(c.table.RR.dr.sd, 2)}) is below that of weighting alone (${fmt(c.table.RR.ipw.sd, 2)}).` },
        { text: 'The estimate is biased, and bias shows up as spread', misconception: 'bias-is-spread', why: md`Bias moves the centre, not the width. The centre stayed near the truth.` },
        { text: 'A wrong outcome model uses fewer data points', misconception: 'slip', why: md`Both versions use every person. The difference is in how large the residuals are.` },
      ],
      hints: [md`Which part of the estimator does the work when the outcome model is useless, and what makes that part noisy?`],
    },
    {
      kind: 'choice', phase: 'practice', id: 'drlearner-args',
      title: 'In code',
      body: md`
With DoWhy and EconML you name the two models and the library does the rest. EconML's learner adds two things to the plain formula: the models are fitted on one part of the data and applied to another (cross-fitting, in the next lesson), and a final model can describe how the effect varies with $X$.

The two highlighted arguments are the **nuisance models**: needed, but not the quantity you are after. Which terms of the doubly robust formula do they supply?`,
      widget: () => ({ type: 'code', params: { file: 'c19-doubly-robust-drlearner.py', start: 1, highlight: [18, 19], caption: 'DoWhy + EconML (after chapter 10 of the book, simplified)' } }),
      options: [
        { text: '`model_propensity` gives e(X), the weights. `model_regression` gives μ₀(X) and μ₁(X), the predictions and their residuals', correct: true, why: md`The classifier predicts treatment from $X$, so its output is the propensity score. The regressor predicts the outcome from $X$ and $T$, which gives a prediction for each arm.` },
        { text: '`model_regression` gives e(X). `model_propensity` gives μ₀(X) and μ₁(X)', misconception: 'slip', why: md`The names are the other way round: a propensity is a probability of treatment (a classifier's output), and the regression is of the outcome.` },
        { text: '`model_propensity` gives the effect estimate, and `model_regression` its standard error', misconception: 'slip', why: md`Neither model outputs the effect. The effect comes from combining the predictions with the weighted residuals.` },
      ],
      hints: [md`Which of the two is a classifier, and what does a classifier of treatment output?`],
    },
    {
      kind: 'choice', phase: 'transfer', id: 'dr-either-not-both',
      title: 'A doubtful propensity model',
      body: md`
A hospital team estimates the effect of a discharge programme on readmission from patient records with a doubly robust estimator. All the confounders they know of are recorded. A reviewer objects: "Your propensity model is a plain logistic regression. It is surely misspecified, so the estimate cannot be trusted."

What is the sound reply?`,
      options: [
        { text: 'A wrong propensity model alone does not bias it: the estimate is still consistent if the outcome model is right. The question to settle is whether the outcome model can also be wrong', correct: true, why: md`Double robustness means one right model is enough, whichever it is. So the objection is incomplete, not empty: if the outcome model is wrong as well, nothing protects the estimate, and the team should check both models as well as they can.` },
        { text: 'The reviewer is right: a doubly robust estimate needs both models to be correct', misconception: 'dr-needs-both', why: md`That reverses the property. It needs **either** model to be correct, not both.` },
        { text: 'The objection does not matter: a doubly robust estimate is valid however the two models are specified', misconception: 'dr-always-safe', why: md`With both models wrong there is no protection. The estimator gives two chances, not immunity.` },
        { text: 'Drop the propensity model and report the outcome model alone, which no longer depends on it', why: md`That throws away the protection for the case where the outcome model is the wrong one. The outcome model alone has one chance, the doubly robust estimate has two.` },
      ],
      hints: [md`How many of the two models have to be right for the estimate to be centred on the truth in large samples?`],
    },
    {
      kind: 'choice', phase: 'transfer', id: 'dr-unmeasured',
      title: 'What it does not protect against',
      body: md`
A study of a job-training scheme and later wages records age and education. Motivation, which affects both who signs up and what they earn, was never measured.

A colleague says: "We used a doubly robust estimator, so the result is protected against confounding we did not measure."

What is wrong with this?`,
      options: [
        { text: 'Both models only use the measured covariates. Double robustness is about getting the model form wrong, not about missing variables', correct: true, why: md`If a confounder is absent from $X$, then neither an outcome model nor a propensity model built on $X$ can be "right" in the sense that matters, and the estimator inherits the open backdoor path. Identification comes first.` },
        { text: 'Nothing: two models give two chances to capture hidden confounders', misconception: 'dr-fixes-unmeasured', why: md`Neither model sees a variable that is not in the data. Two views of the same incomplete $X$ are still incomplete.` },
        { text: 'Nothing, provided the propensity model fits well: a good propensity score balances the groups', misconception: 'propensity-balances-unobserved', why: md`A propensity score balances the covariates it was fitted on. It cannot balance motivation, which it never saw.` },
        { text: 'It is protected only if the sample is large', why: md`Sample size helps the models fit. It does not put an unmeasured variable into them.` },
      ],
      hints: [md`Ask what "the propensity model is right" means: right about $P(T = 1 \mid X)$ for which $X$?`],
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-doubly-robust',
      title: 'From memory',
      body: md`Without looking back: how is a doubly robust (AIPW) estimate put together, what exactly does "doubly robust" promise, and what does it not promise?`,
      model: md`
The estimate is the outcome model's answer (the average of $\mu_1(X) - \mu_0(X)$) plus a correction: the model's residuals, weighted by $1/e(X)$ for treated and $1/(1 - e(X))$ for control people.

It is centred on the truth in large samples if **either** model is right. If the outcome model is right, the residuals are noise and the weights do not matter. If the propensity model is right, the weighted residuals remove the outcome model's error.

It does not need both, it is not protected when both are wrong, it becomes noisy when it has to lean on the weights, and it does nothing about confounders that were not measured.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: c => md`
- **Estimate = outcome model's answer + weighted correction of its residuals.** The weights are $1/e(X)$ for treated and $1/(1 - e(X))$ for control people.
- **Either model right is enough.** Outcome model right: the residuals are noise and the weights do not matter. Propensity model right: the weighted residuals remove the outcome model's error.
- **Both wrong: no protection.** In the simulation it returned ${fmt(c.table.WW.dr.mean, 2)} for a true effect of ${c.TAU}.
- Leaning on the weights costs precision (spread ${fmt(c.table.WR.dr.sd, 2)} against ${fmt(c.table.RR.dr.sd, 2)}), most of all when some propensities are near 0 or 1.
- It is a property of large samples and of **model form**. Unmeasured confounding is untouched.

Next: double machine learning, which also uses two models but combines their residuals differently.`,
    },
  ],
};
