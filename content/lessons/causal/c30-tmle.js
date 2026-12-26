import { md, fmt } from '../../../app/runtime/md.js';

const OUT = ['leaves out X1', 'includes X1'];
const PROP = ['includes X1', 'leaves out X1'];
const OVER = ['good', 'poor'];

export default {
  id: 'c30-tmle',
  title: 'Targeted maximum likelihood, one step',
  track: 'causal',
  minutes: 14,
  question: 'An outcome model has left out a confounder and its estimate is badly off. Can one extra fitted number, built from the propensity score, repair the model itself?',
  summary: 'Carry out the targeting step of TMLE: build the clever covariate from the propensity score, fit the fluctuation parameter, update the predictions, and say what the step cannot repair.',
  prereqs: ['c19-doubly-robust', 'c16-propensity-ipw', 'c14-assumptions'],
  sources: [{ book: 'molak', chapter: 10 }, { note: '10 - Advanced Estimators, Experiments, and Evaluations' }],
  misconceptions: {
    'dr-covers-unmeasured': 'Thinking a doubly robust estimator protects against a confounder that neither model contains',
    'targeting-aims-at-truth': 'Thinking the targeting step moves the estimate towards the true effect, when it only solves an equation the data define',
    'update-only-observed-arm': 'Updating only the prediction for the arm a unit was in, when the estimate uses both',
    'flexible-learner-fixes-confounding': 'Expecting a more flexible learner to make up for a variable that was never recorded',
    'weights-need-no-overlap': 'Ignoring that inverse-propensity terms explode where one arm is almost absent',
  },

  setup({ E }) {
    const TAU = 2, mean = E.summary.mean, sd = E.summary.sd;
    // Simulated world: X1 and X2 confound a binary treatment; the effect is the same for everyone.
    // `k` scales how strongly the confounders decide treatment (k = 1: good overlap).
    const sim = (seed, n = 1000, k = 1) => {
      const r = new E.RNG(seed), x1 = [], x2 = [], t = [], y = [];
      for (let i = 0; i < n; i++) {
        const a = r.normal(0, 1), b = r.normal(0, 1), ti = r.bernoulli(E.special.logistic(k * (0.9 * a - 0.4 * b))) ? 1 : 0;
        x1.push(a); x2.push(b); t.push(ti); y.push(1 + TAU * ti + 1.5 * a + 0.5 * b + r.normal(0, 1));
      }
      return { x1, x2, t, y };
    };
    // One targeting step, continuous outcome, linear fluctuation.
    const run = (d, outFull = false, propFull = true) => {
      const n = d.t.length, cols = outFull ? [d.x1, d.x2] : [d.x2], b = E.fit.olsCols([d.t, ...cols], d.y).beta;
      const q0 = d.t.map((_, i) => b[0] + cols.reduce((s, col, j) => s + b[2 + j] * col[i], 0)), q1 = q0.map(v => v + b[1]);
      const qa = d.t.map((ti, i) => (ti ? q1[i] : q0[i]));
      const e = E.causal.propensity(d.t, propFull ? [d.x1, d.x2] : [d.x2]).e;
      const H = d.t.map((ti, i) => (ti ? 1 / e[i] : -1 / (1 - e[i])));
      let num = 0, den = 0;
      for (let i = 0; i < n; i++) { num += H[i] * (d.y[i] - qa[i]); den += H[i] * H[i]; }
      const eps = num / den;                                   // no-intercept least squares of residual on H
      const q1s = q1.map((v, i) => v + eps / e[i]), q0s = q0.map((v, i) => v - eps / (1 - e[i]));
      const qas = d.t.map((ti, i) => (ti ? q1s[i] : q0s[i]));
      const tmle = mean(q1s.map((v, i) => v - q0s[i]));
      const infl = H.map((h, i) => h * (d.y[i] - qas[i]) + q1s[i] - q0s[i] - tmle);
      const se = sd(infl) / Math.sqrt(n);
      return {
        init: mean(q1.map((v, i) => v - q0[i])), eps, tmle, se, lo: tmle - 1.96 * se, hi: tmle + 1.96 * se,
        score0: num / n, scoreSlope: den / n, score1: mean(H.map((h, i) => h * (d.y[i] - qas[i]))),
        K: mean(e.map(v => 1 / v + 1 / (1 - v))), maxH: Math.max(...H.map(Math.abs)),
        aipw: E.causal.aipw(d.t, d.y, q1, q0, e).effect, aipwStar: E.causal.aipw(d.t, d.y, q1s, q0s, e).effect,
        e, q1, q0, q1s, q0s,
      };
    };
    const d = sim('c30-main'), main = run(d);
    // One treated unit with a low propensity score, for the worked example.
    let iu = -1;
    d.t.forEach((ti, i) => { if (ti === 1 && (iu < 0 || Math.abs(main.e[i] - 0.2) < Math.abs(main.e[iu] - 0.2))) iu = i; });
    const unit = { e: main.e[iu], y: d.y[iu], q1: main.q1[iu], q0: main.q0[iu], q1s: main.q1s[iu], q0s: main.q0s[iu] };
    unit.H = 1 / unit.e; unit.before = unit.q1 - unit.q0; unit.after = unit.q1s - unit.q0s;

    // Sampling distributions: many simulated data sets per scenario, each estimated both ways.
    const nReps = 100, nDots = 20, kPoor = 2;
    const dots = xs => Array.from({ length: nDots }, (_, i) => E.summary.quantile(xs, (i + 0.5) / nDots));
    const scen = {};
    for (const ov of OVER) {
      const sets = Array.from({ length: nReps }, (_, s) => sim(`c30-rep-${ov}-${s}`, 1000, ov === 'good' ? 1 : kPoor));
      for (const o of OUT) for (const p of PROP) {
        const rs = sets.map(ds => run(ds, o === OUT[1], p === PROP[0]));
        const plug = rs.map(r => r.init), tm = rs.map(r => r.tmle), ai = rs.map(r => r.aipw);
        scen[`${o}|${p}|${ov}`] = {
          plugMean: mean(plug), plugSd: sd(plug), tmMean: mean(tm), tmSd: sd(tm), aipwMean: mean(ai),
          plugDots: dots(plug), tmDots: dots(tm), maxH: mean(rs.map(r => r.maxH)),
          covered: rs.filter(r => r.lo < TAU && TAU < r.hi).length,
          maxScore: Math.max(...rs.map(r => Math.abs(r.score1))), maxGap: Math.max(...rs.map((r, i) => Math.abs(r.tmle - ai[i]))),
        };
      }
    }
    const S = (o, p, ov = 'good') => scen[`${OUT[o]}|${PROP[p]}|${ov}`];
    const start = S(0, 0), bothWrong = S(0, 1), outRight = S(1, 1), poor = S(0, 0, 'poor');
    const xr = [1.5, 3.7];
    const inside = xs => xs.filter(v => v >= xr[0] && v <= xr[1]).length;
    const hEx = { control: 0.75, rare: 0.02, treated: 0.2 };
    return {
      truth: TAU, n: d.t.length, nReps, nDots, main, unit, scen, S, start, bothWrong, outRight, poor, xr, inside,
      hEx, hControl: -1 / (1 - hEx.control), hRare: 1 / hEx.rare, hTreated: 1 / hEx.treated,
      epsRound: Math.round(main.eps * 1000) / 1000,
      scoreAt: eps => main.score0 - eps * main.scoreSlope,
      estAt: eps => main.init + eps * main.K,
      sdRatio: poor.tmSd / start.tmSd,
    };
  },

  claims: [
    c => c.truth === 2 && c.n === 1000 && c.nReps === 100 && c.nDots === 20,
    c => c.main.init > c.truth + 0.8,                                   // the initial plug-in estimate is far too high
    c => Math.abs(c.main.tmle - c.truth) < 0.1,                         // one targeting step lands close to the truth
    c => Math.abs(c.main.aipw - c.truth) < 0.15,                        // so does AIPW on the initial predictions
    c => Math.abs(c.main.score0) > 0.5,                                 // estimating equation far from solved at the start
    c => Math.abs(c.main.score1) < 1e-9,                                // and solved after the update
    c => Math.abs(c.main.tmle - c.main.aipwStar) < 1e-9,                // AIPW on updated predictions has nothing to add
    c => c.main.eps < 0,
    c => c.main.lo < c.truth && c.truth < c.main.hi,
    c => Math.abs(c.estAt(c.main.eps) - c.main.tmle) < 1e-9,            // the widget's line is the estimator
    c => Math.abs(c.scoreAt(c.main.eps)) < 1e-9,
    c => Math.abs(c.scoreAt(c.epsRound)) < 0.01 && Math.abs(c.scoreAt(0)) > 0.02,
    // The worked-example unit: treated, low propensity, both predictions move.
    c => c.unit.e > 0.17 && c.unit.e < 0.23 && c.unit.q1s < c.unit.q1 && c.unit.q0s > c.unit.q0 && c.unit.after < c.unit.before,
    // Sampling distributions.
    c => c.start.plugMean > c.truth + 1 && Math.abs(c.start.tmMean - c.truth) < 0.05 && c.start.tmSd < 0.12,   // outcome wrong, propensity right
    c => Math.abs(c.outRight.plugMean - c.truth) < 0.05 && Math.abs(c.outRight.tmMean - c.truth) < 0.05,      // outcome right, propensity wrong
    c => Math.abs(c.S(1, 0).tmMean - c.truth) < 0.05,                                                         // both right
    c => c.bothWrong.tmMean > c.truth + 1 && Math.abs(c.bothWrong.tmMean - c.bothWrong.plugMean) < 0.02,      // both wrong: no repair
    c => c.start.maxScore < 1e-9 && c.start.maxGap < 0.3 && c.start.covered >= 88,
    c => Math.abs(c.start.aipwMean - c.truth) < 0.05,
    c => c.sdRatio > 3 && c.poor.maxH > 2 * c.start.maxH,                // poor overlap: the same step becomes unstable
    c => c.inside(c.start.tmDots) === 20 && c.inside(c.start.plugDots) === 20 && c.inside(c.bothWrong.tmDots) === 20,
    c => c.hTreated === 5 && c.hControl === -4 && c.hRare === 50,
  ],

  steps: [
    {
      kind: 'read', phase: 'hook',
      title: 'An outcome model that is not quite right',
      body: c => md`
${c.n.toLocaleString('en-GB')} simulated units, a binary treatment $T$, an outcome $Y$, and two confounders $X_1$ and $X_2$. The true average effect is **${fmt(c.truth, 0)}**.

An analyst fits an outcome model $Q(T, X)$ but leaves out $X_1$. Predicting every unit under treatment and under control and averaging the difference (the **plug-in** estimate) gives **${fmt(c.main.init, 2)}**.

You also have a propensity model $\hat e(X) = P(T = 1 \mid X)$ that uses both confounders. Doubly robust estimation (AIPW) used it to add a correction to the final number. **Targeted maximum likelihood estimation (TMLE)** uses it differently: it fits **one extra coefficient** that shifts the outcome model's predictions, then plugs the repaired predictions in.`,
    },
    {
      kind: 'predict', phase: 'hook',
      title: 'Can one coefficient repair it?',
      body: c => md`
An outcome model leaves out a confounder, and its plug-in estimate of the average effect is ${fmt(c.main.init, 2)} when the truth is ${fmt(c.truth, 0)}. A targeting step fits a single extra coefficient, on a variable built from a propensity score that does include the confounder, and shifts every prediction accordingly.

Repeat the whole thing on ${c.nReps} fresh simulated data sets. Where will the ${c.nReps} targeted estimates centre?`,
      options: [
        { text: c => `Near ${fmt(c.truth, 0)}: the propensity model supplies what the outcome model lacks`, correct: true, why: md`The extra variable carries the confounder's information through the propensity score, and one coefficient is enough to use it.` },
        { text: c => `Near ${fmt(c.main.init, 1)}: one coefficient cannot repair a model that is missing a confounder`, why: md`It can, as long as that confounder is somewhere in the analysis. Here it is in the propensity model.` },
        { text: 'About halfway between the two', why: md`The step is not a compromise between two estimates. It solves one equation exactly.` },
      ],
      reveal: md`Next: the two estimators side by side over many data sets, with the models right or wrong.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'Plug-in against targeted, over many data sets',
      body: c => md`
Each lane shows the estimates from ${c.nReps} simulated data sets as **${c.nDots} dots**, each dot standing for 5% of the data sets. The top lane is the plug-in estimate from the initial outcome model. The bottom lane is the same model after one targeting step. The vertical line is the true effect.

The controls say which model has access to the confounder $X_1$. At the start the outcome model lacks it and the propensity model has it.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          height: 300, yTicks: [], grid: false,
          controls: [
            { id: 'out', label: 'outcome model', options: OUT, value: OUT[0] },
            { id: 'prop', label: 'propensity model', options: PROP, value: PROP[0] },
          ],
          view: s => {
            const r = c.scen[`${s.out}|${s.prop}|good`];
            return {
              x: c.xr, y: [0, 2], xLabel: 'estimated average effect',
              texts: [{ x: c.xr[0] + 0.04, y: 1.45, text: 'plug-in' }, { x: c.xr[0] + 0.04, y: 0.45, text: 'targeted' }], hlines: [{ y: 1, color: 'var(--muted)', width: 1 }],
              dotplots: [{ values: r.plugDots, base: 1, height: 0.85, color: 0, bins: 40 }, { values: r.tmDots, base: 0, height: 0.85, color: 1, bins: 40 }],
              vlines: [{ x: c.truth, label: 'true effect', dash: true }],
              readout: md`Outcome model **${s.out}**, propensity model **${s.prop}**. Mean of the plug-in estimates: **${fmt(r.plugMean, 2)}**. Mean of the targeted estimates: **${fmt(r.tmMean, 2)}**.`,
              out: { tmMean: r.tmMean, bothWrong: s.out === OUT[0] && s.prop === PROP[1] },
            };
          },
        },
      }),
      goal: 'Find the combination in which the targeted estimates are centred away from the truth.',
      done: (c, w) => w.bothWrong,
      solution: () => ({ out: OUT[0], prop: PROP[1] }),
      feedback: {
        right: c => md`
With $X_1$ in the propensity model only, the plug-in estimates centre on ${fmt(c.start.plugMean, 2)} and the targeted ones on **${fmt(c.start.tmMean, 2)}**. With $X_1$ in the outcome model only, both centre on the truth (${fmt(c.outRight.tmMean, 2)}).

With $X_1$ in **neither**, the targeted estimates centre on ${fmt(c.bothWrong.tmMean, 2)}, where the plug-in ones are. The step repairs one wrong model with the help of the other. It cannot use a confounder that neither model has.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'The targeting step',
      body: c => md`
Three pieces turn the [[a:plug-in estimate]] into the [[b:targeted estimate]].

The **clever covariate**, built from the propensity score:

$$H(T, X) = \frac{T}{\hat e(X)} - \frac{1 - T}{1 - \hat e(X)}$$

It is $1/\hat e$ for a treated unit and $-1/(1 - \hat e)$ for a control: the inverse probability weights, with a sign for the arm.

The **fluctuation parameter** $\epsilon$: regress each unit's residual $Y - Q(T, X)$ on $H$, with no intercept. One coefficient.

The **update**, applied to both predictions of every unit:

$$\qb{Q^{*}(T, X)} = \qa{Q(T, X)} + \epsilon\, H(T, X)$$

The [[b:targeted estimate]] is the average of $\qb{Q^{*}(1, X) - Q^{*}(0, X)}$. Least squares chose $\epsilon$ so that $\frac{1}{n}\sum H\,(Y - Q^{*}) = 0$: the **estimating equation** is solved.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          height: 280, yTicks: [], grid: false,
          view: () => ({
            x: c.xr, y: [0, 2], xLabel: 'estimated average effect',
              texts: [{ x: c.xr[0] + 0.04, y: 1.45, text: 'plug-in' }, { x: c.xr[0] + 0.04, y: 0.45, text: 'targeted' }], hlines: [{ y: 1, color: 'var(--muted)', width: 1 }],
            dotplots: [{ values: c.start.plugDots, base: 1, height: 0.85, color: 0, bins: 40 }, { values: c.start.tmDots, base: 0, height: 0.85, color: 1, bins: 40 }],
            vlines: [{ x: c.truth, label: 'true effect', dash: true }],
            readout: md`Outcome model without $X_1$, propensity model with it: ${c.nReps} data sets, ${c.nDots} dots per lane.`,
          }),
        },
      }),
    },
    {
      kind: 'read', phase: 'name',
      title: 'In code, and what it still assumes',
      body: c => md`
The step written out. TMLE is not in EconML. The chapter points to \`zEpid\` and IBM's \`causallib\` for full implementations.

This is a teaching version with a continuous outcome and a linear fluctuation. The version in the book is for a **binary outcome**: $\epsilon$ is fitted by logistic regression with the initial predictions as a fixed offset, so updated predictions stay between 0 and 1. A full TMLE also uses flexible learners for $Q$ and $\hat e$, and gets standard errors from the **influence function**, $H\,(Y - Q^{*}) + Q_1^{*} - Q_0^{*} - \hat\tau$ (its standard deviation over $\sqrt{n}$).

TMLE is **doubly robust**: consistent if either the outcome model or the propensity model is right. That is a statement about modelling the confounders you measured. It still needs **no unmeasured confounding** and **positivity** (every kind of unit has a real chance of either treatment).`,
      widget: () => ({ type: 'code', params: { file: 'c30-tmle-step.py', highlight: [10, 13, 16, 17], caption: 'one targeting step in NumPy (teaching version)' } }),
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example: one unit through the step',
      body: c => md`
One **treated** unit from the ${c.n.toLocaleString('en-GB')}. Its propensity score is $\hat e = ${fmt(c.unit.e, 2)}$: units like it are rarely treated. The initial outcome model (without $X_1$) predicts $Q_1 = ${fmt(c.unit.q1, 2)}$ for it under treatment and $Q_0 = ${fmt(c.unit.q0, 2)}$ under control. Update both predictions.`,
      lines: [
        c => md`**Clever covariate.** As a treated unit, $H = 1/\hat e = 1/${fmt(c.unit.e, 2)} = ${fmt(c.unit.H, 2)}$. Had it been a control, $H$ would be $-1/(1 - ${fmt(c.unit.e, 2)}) = ${fmt(-1 / (1 - c.unit.e), 2)}$.`,
        c => md`**Fluctuation parameter.** Fitted once, over all ${c.n.toLocaleString('en-GB')} units: residual on $H$, no intercept, gives $\epsilon = ${fmt(c.main.eps, 3)}$.`,
        c => md`**Update the treated prediction.** $Q_1^{*} = Q_1 + \epsilon / \hat e = ${fmt(c.unit.q1, 2)} + (${fmt(c.main.eps, 3)})(${fmt(c.unit.H, 2)}) = ${fmt(c.unit.q1s, 2)}$.`,
        c => md`**Update the control prediction.** $Q_0^{*} = Q_0 - \epsilon / (1 - \hat e) = ${fmt(c.unit.q0, 2)} - (${fmt(c.main.eps, 3)})(${fmt(1 / (1 - c.unit.e), 2)}) = ${fmt(c.unit.q0s, 2)}$.`,
        c => md`**Its predicted effect** goes from ${fmt(c.unit.before, 2)} to $${fmt(c.unit.q1s, 2)} - ${fmt(c.unit.q0s, 2)} = ${fmt(c.unit.after, 2)}$. Averaging the updated differences over all units gives the targeted estimate, **${fmt(c.main.tmle, 2)}** (truth ${fmt(c.truth, 0)}, plug-in ${fmt(c.main.init, 2)}).`,
      ],
      ask: md`This unit was treated. Why is its control prediction $Q_0$ updated as well?`,
      options: [
        { text: 'The estimate averages the difference between both predictions for every unit, so both must be repaired. ε is fitted on the arm each unit received, then applied to each arm with the H the unit would have had there', correct: true, why: md`A plug-in estimate needs $Q_1$ and $Q_0$ for everyone, including the one nobody observed. The update moves the treated prediction by $\epsilon/\hat e$ and the control prediction by $-\epsilon/(1 - \hat e)$.` },
        { text: 'It should not be: only the prediction for the arm that was observed can be corrected', misconception: 'update-only-observed-arm', why: md`Only the observed arm contributes a residual to the fit of $\epsilon$. But the fitted $\epsilon$ describes how the model is off as a function of $H$, and that applies to both arms.` },
        { text: 'Because the step pushes every prediction towards the true effect', misconception: 'targeting-aims-at-truth', why: md`The true effect is unknown and never enters. The step solves an equation defined by the data, the residuals and $H$.` },
      ],
    },
    {
      kind: 'numeric', phase: 'practice', id: 'clever-covariate-control', support: true,
      title: 'The clever covariate',
      body: c => md`
The clever covariate of TMLE is built from the propensity score $\hat e(X) = P(T = 1 \mid X)$:

$$H(T, X) = \frac{T}{\hat e(X)} - \frac{1 - T}{1 - \hat e(X)}$$

For a treated unit ($T = 1$) only the first term is left, for a control ($T = 0$) only the second.

A **control** unit has propensity score $\hat e = ${fmt(c.hEx.control, 2)}$: units like it are usually treated. What is its $H$?`,
      answer: c => ({ value: c.hControl, tol: 0.01 }),
      hints: [md`The unit is a control, so $T = 0$ and the first term vanishes.`, c => md`$H = -1 / (1 - ${fmt(c.hEx.control, 2)})$. Mind the sign.`],
      feedback: {
        right: c => md`$-1/(1 - ${fmt(c.hEx.control, 2)}) = ${fmt(c.hControl, 0)}$. A treated unit with $\hat e = ${fmt(c.hEx.treated, 1)}$ gets $1/${fmt(c.hEx.treated, 1)} = ${fmt(c.hTreated, 0)}$. Surprising units (untreated despite a high score, or treated despite a low one) get a large $|H|$, exactly as in inverse probability weighting.`,
        wrong: c => md`For a control unit $H = -1/(1 - \hat e) = -1/${fmt(1 - c.hEx.control, 2)} = ${fmt(c.hControl, 0)}$.`,
      },
    },
    {
      kind: 'interact', phase: 'practice', id: 'targeting-by-hand',
      title: 'Do the targeting step by hand',
      body: c => md`
${c.n.toLocaleString('en-GB')} simulated units, true average effect ${fmt(c.truth, 0)}. An outcome model that left out a confounder gives a plug-in estimate of ${fmt(c.main.init, 2)}. The targeting step shifts every prediction by $\epsilon H$, where $H$ is the clever covariate.

Move $\epsilon$ yourself. The dashed line is the estimating equation, $\frac{1}{n}\sum H\,(Y - Q - \epsilon H)$. The solid line is the plug-in estimate from the updated predictions.

**Set $\epsilon$ so that the estimating equation is solved** (within 0.01 of zero), then read off the estimate.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          controls: [{ id: 'eps', label: 'fluctuation ε', min: -0.4, max: 0.1, step: 0.001, value: 0 }],
          height: 320,
          view: s => {
            const score = c.scoreAt(s.eps), est = c.estAt(s.eps);
            return {
              x: [-0.4, 0.1], y: [-2, 4.2], xLabel: 'fluctuation parameter ε', yLabel: 'value',
              curves: [
                { fn: x => c.estAt(x), color: 0, label: 'plug-in estimate of the average effect' },
                { fn: x => c.scoreAt(x), color: 1, dash: true, label: 'estimating equation' },
              ],
              points: [{ xs: [s.eps], ys: [est], color: 0, r: 5 }, { xs: [s.eps], ys: [score], color: 1, r: 5 }],
              hlines: [{ y: c.truth, label: 'true effect', dash: true }, { y: 0, label: 'equation solved' }],
              readout: md`$\epsilon = ${fmt(s.eps, 3)}$: estimating equation **${fmt(Math.abs(score) < 0.0005 ? 0 : score, 3)}**, plug-in estimate **${fmt(est, 2)}** (truth ${fmt(c.truth, 0)}).`,
              out: { score, est },
            };
          },
        },
      }),
      check: (c, w) => (Math.abs(w.score) < 0.01 ? true : { ok: false, msg: w.score < 0 ? md`The estimating equation is at ${fmt(w.score, 3)}, below zero: the predictions are still too high where $H$ is large. Move $\epsilon$ further down.` : md`The estimating equation is at ${fmt(w.score, 3)}, above zero: you have gone past the solution. Move $\epsilon$ back up.` }),
      solution: c => ({ eps: c.epsRound }),
      hints: [md`Follow the point on the dashed line until it sits on the "equation solved" line.`, c => md`The least-squares value is $\epsilon = ${fmt(c.main.eps, 3)}$.`],
      feedback: {
        right: c => md`At $\epsilon = ${fmt(c.main.eps, 3)}$ the equation is solved and the estimate is **${fmt(c.main.tmle, 2)}**, against a truth of ${fmt(c.truth, 0)} and a starting point of ${fmt(c.main.init, 2)}. Notice what you did not do: you never aimed at the true effect, which you would not know. You only solved an equation that the data define.`,
        wrong: md`Not yet: bring the dashed line's point to zero.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'aipw-on-updated',
      title: 'How it relates to doubly robust estimation',
      body: c => md`
The doubly robust (AIPW) estimate is the plug-in estimate **plus** the weighted residual correction $\frac{1}{n}\sum H\,(Y - Q)$, where $H$ is $1/\hat e$ for treated units and $-1/(1 - \hat e)$ for controls.

On the same ${c.n.toLocaleString('en-GB')} simulated units, with the same two models:

- plug-in from the initial model: ${fmt(c.main.init, 2)}
- AIPW on the initial model: ${fmt(c.main.aipw, 2)}
- one-step TMLE: ${fmt(c.main.tmle, 2)}

What do you get if you compute AIPW again, this time using the **updated** predictions $Q^{*}$?`,
      options: [
        { text: c => `${fmt(c.main.tmle, 2)}, the TMLE estimate itself`, correct: true, why: md`The correction term is $\frac{1}{n}\sum H\,(Y - Q^{*})$, and the targeting step made that exactly zero. TMLE is a plug-in estimate that already contains its own correction.` },
        { text: c => `${fmt(c.main.aipw, 2)}, the same as AIPW on the initial model`, misconception: 'slip', why: md`The two are close but not identical: AIPW adds the correction to the final number, TMLE spreads it over the predictions through $H$, and the two routes differ slightly in a finite sample.` },
        { text: 'Something closer to the truth, because the correction is applied twice', misconception: 'targeting-aims-at-truth', why: md`There is nothing left to apply. After targeting, the weighted residuals average to zero.` },
      ],
      hints: [md`What is the value of the correction term once the estimating equation is solved?`],
    },
    {
      kind: 'numeric', phase: 'practice', id: 'clever-covariate-rare',
      title: 'When one arm is almost absent',
      body: c => md`
In TMLE each unit's residual enters through the clever covariate, $H = 1/\hat e$ for a treated unit and $-1/(1 - \hat e)$ for a control, where $\hat e$ is the propensity score.

A **treated** unit has $\hat e = ${fmt(c.hEx.rare, 2)}$: among units like it, about one in fifty is treated. What is its $H$?`,
      answer: c => ({ value: c.hRare, tol: 0.5 }),
      digits: 0,
      hints: [c => md`$H = 1 / ${fmt(c.hEx.rare, 2)}$.`],
      feedback: {
        right: c => md`
$1/${fmt(c.hEx.rare, 2)} = ${fmt(c.hRare, 0)}$. One such unit pulls on $\epsilon$ as hard as many ordinary ones.

This is the **positivity** problem. In a simulated world where the confounders decide treatment more sharply, the largest $|H|$ per data set averaged ${fmt(c.poor.maxH, 0)} (against ${fmt(c.start.maxH, 0)} before), and the targeted estimates from this linear one-step version scattered ${fmt(c.sdRatio, 1)} times as widely (standard deviation ${fmt(c.poor.tmSd, 2)} against ${fmt(c.start.tmSd, 2)}). The bounded, logistic version in the book is more stable, but no estimator creates information about an arm that is nearly absent.`,
        wrong: c => md`For a treated unit $H = 1/\hat e = 1/${fmt(c.hEx.rare, 2)} = ${fmt(c.hRare, 0)}$.`,
      },
    },
    {
      kind: 'choice', phase: 'transfer', id: 'tmle-unmeasured-smoking',
      title: 'Hospital records',
      body: c => md`
An analyst estimates the effect of a drug on recovery from hospital records. Smoking affects both who gets the drug and how well patients recover, and it was **never recorded**. She uses TMLE with gradient-boosted models for the outcome and the propensity score, and writes: "TMLE is doubly robust, so the estimate is protected against confounding."

For comparison, in ${c.nReps} simulated data sets where one confounder was missing from **both** models, the plug-in estimates averaged ${fmt(c.bothWrong.plugMean, 2)} and the targeted estimates ${fmt(c.bothWrong.tmMean, 2)}, for a true effect of ${fmt(c.truth, 0)}.

Is her claim sound?`,
      options: [
        { text: 'No. Double robustness covers a wrong model for the measured confounders. A confounder that is in neither model is missing from both, and the targeting step has nothing to repair it with', correct: true, why: c => md`"Either model right" means right about the true adjustment set. With smoking unrecorded, neither model can be right, as in the simulation where targeting left the estimate at ${fmt(c.bothWrong.tmMean, 2)}. No unmeasured confounding is an assumption about the data, not something an estimator supplies.` },
        { text: 'Yes. Only one of the two models has to be right, and a boosted propensity model is flexible enough to be right', misconception: 'dr-covers-unmeasured', why: md`A model can only be right about variables it is given. Without smoking, the propensity model estimates the wrong propensity score however flexible it is.` },
        { text: 'Yes. The targeting step pulls any plug-in estimate to the true effect', misconception: 'targeting-aims-at-truth', why: c => md`It solves an estimating equation built from the measured variables. In the simulation with a confounder missing from both models it moved the estimate from ${fmt(c.bothWrong.plugMean, 2)} to ${fmt(c.bothWrong.tmMean, 2)}: nowhere.` },
        { text: 'It depends on the learner: a deep enough model would recover smoking from the other columns', misconception: 'flexible-learner-fixes-confounding', why: md`Only if the other columns happened to determine smoking, which nothing here suggests and which would itself be an untestable assumption. Flexibility helps with the shape of a relation, not with a missing variable.` },
      ],
      hints: [md`"Doubly robust" names two models. What do both of them need in order to be right?`],
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-tmle',
      title: 'From memory',
      body: md`Without looking back: what are the steps of the targeting step in TMLE (clever covariate, fluctuation parameter, update), what does the update achieve, and what does TMLE still assume?`,
      model: md`
Fit an outcome model $Q$ and a propensity model $\hat e$. Build the clever covariate $H = T/\hat e - (1 - T)/(1 - \hat e)$. Regress the residuals $Y - Q$ on $H$ with no intercept to get the fluctuation parameter $\epsilon$. Shift both predictions of every unit by $\epsilon H$ and average the difference of the updated predictions.

The update solves the estimating equation: the $H$-weighted residuals average to zero, so the plug-in estimate needs no further correction (AIPW on the updated predictions gives the same number).

TMLE is doubly robust, so one of the two models may be wrong. It still needs no unmeasured confounding and positivity.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: c => md`
- Start from any outcome model. Its plug-in estimate may be biased (here ${fmt(c.main.init, 2)} against a truth of ${fmt(c.truth, 0)}).
- Build the **clever covariate** $H = T/\hat e - (1-T)/(1-\hat e)$ from the propensity score.
- Fit one **fluctuation parameter** $\epsilon$ and shift the predictions by $\epsilon H$. This solves the estimating equation: the weighted residuals average to zero.
- Average the updated predictions' difference (here ${fmt(c.main.tmle, 2)}). It equals AIPW computed on the updated predictions, because the correction term is now zero.
- It is **doubly robust**: one of the two models may be wrong. With a confounder in neither model the targeted estimates stayed at ${fmt(c.bothWrong.tmMean, 2)}, and with poor overlap they scattered ${fmt(c.sdRatio, 1)} times as widely.

What you did here was a single step with a continuous outcome and a linear fluctuation. A full TMLE uses the logistic version, flexible learners and influence-function intervals.

Next: estimating how the effect *differs* between units, with trees.`,
    },
  ],
};
