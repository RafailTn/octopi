import { md, fmt } from '../../../app/runtime/md.js';

const PRED = ['marriage rate', 'median age at marriage'];
const VIEW = ['as measured', 'what the other predictor does not explain'];
const KEY_M = `${PRED[0]}|${VIEW[1]}`, KEY_A = `${PRED[1]}|${VIEW[1]}`;
// Coefficients near zero are printed with three decimals instead of in scientific notation.
const z = x => (Math.abs(x) < 0.05 ? (Math.abs(x) < 0.0005 ? '0.000' : x.toFixed(3)) : fmt(x, 2));

export default {
  id: 'm13-spurious',
  title: 'Spurious association',
  track: 'modelling',
  minutes: 13,
  question: 'States where more people marry have more divorce. Does the marriage rate itself matter, or is it standing in for something else?',
  summary: 'Read a multiple-regression slope as the value of knowing a predictor once the others are known, use it to expose an association that only comes from a shared cause, and say why the slope is still not a causal effect by itself.',
  prereqs: ['m11-linear-regression'],
  sources: [
    { book: 'sr', chapter: 5, section: '5.1' },
    { book: 'molak', chapter: 3 },
    { note: '05 - The Many Variables and The Spurious Waffles' },
    { note: '03 - Regression, Observations, and Interventions' },
  ],
  misconceptions: {
    'regression-splits-credit': 'Expecting a regression to share an association evenly between correlated predictors',
    'no-arrow-no-association': 'Thinking two variables without a direct causal link cannot be associated',
  },
  data: { d: 'rethinking/WaffleDivorce' },

  setup({ data, E }) {
    const S = E.summary, lp = E.fit.lp;
    const A = S.standardize(data.d.map(r => r.MedianAgeMarriage)), M = S.standardize(data.d.map(r => r.Marriage)), D = S.standardize(data.d.map(r => r.Divorce));
    const names = data.d.map(r => r.Loc);
    const z89 = E.dist.normal(0, 1).quantile(0.945);
    // y ~ Normal(a + sum_j b_j x_j, sigma); a ~ Normal(0, 0.2); b_j ~ Normal(0, 0.5); sigma ~ Exponential(1).
    const lin = (cols, y, labels) => {
      const k = cols.length;
      const q = E.fit.quap(t => {
        const s = Math.exp(t[k + 1]);
        let v = lp.normal(t[0], 0, 0.2) + lp.exponential(s, 1);
        for (let j = 0; j < k; j++) v += lp.normal(t[j + 1], 0, 0.5);
        for (let i = 0; i < y.length; i++) { let mu = t[0]; for (let j = 0; j < k; j++) mu += t[j + 1] * cols[j][i]; v += lp.normal(y[i], mu, s); }
        return v;
      }, new Array(k + 2).fill(0), ['a', ...labels, 'ls']);
      const out = { a: Math.round(q.mode[0] * 1e6) / 1e6 || 0, sigma: Math.exp(q.mode[k + 1]) };
      labels.forEach((l, j) => { out[l] = { mean: q.mode[j + 1], sd: q.se[j + 1], lo: q.mode[j + 1] - z89 * q.se[j + 1], hi: q.mode[j + 1] + z89 * q.se[j + 1] }; });
      return out;
    };
    const mA = lin([A], D, ['bA']), mM = lin([M], D, ['bM']), mBoth = lin([M, A], D, ['bM', 'bA']);
    // Predictor residuals: the part of one predictor that the other does not explain (least squares).
    const resM = E.fit.simpleRegression(A, M).residuals, resA = E.fit.simpleRegression(M, A).residuals;
    const slope = (x, y) => E.fit.simpleRegression(x, y).slope;
    const panels = {
      [`${PRED[0]}|${VIEW[0]}`]: { x: M, slope: slope(M, D), xl: 'marriage rate (standardised)' },
      [KEY_M]: { x: resM, slope: slope(resM, D), xl: 'marriage rate, relative to what age at marriage predicts' },
      [`${PRED[1]}|${VIEW[0]}`]: { x: A, slope: slope(A, D), xl: 'median age at marriage (standardised)' },
      [KEY_A]: { x: resA, slope: slope(resA, D), xl: 'age at marriage, relative to what marriage rate predicts' },
    };
    const dag1 = 'A -> M; A -> D; M -> D', dag2 = 'A -> M; A -> D';
    const ind = g => E.dag.impliedIndependencies(E.dag.parse(g)).map(i => `${i.x} _||_ ${i.y} | ${i.given.join(',')}`);
    const cor = { AD: S.cor(A, D), MD: S.cor(M, D), AM: S.cor(A, M) };

    // How a single-predictor slope is put together from the joint slopes (exact for least squares).
    const olsJoint = E.fit.olsCols([M, A], D), olsM = slope(M, D), olsA = slope(A, D);
    const olsGap = Math.max(Math.abs(olsM - (olsJoint.beta[1] + olsJoint.beta[2] * cor.AM)), Math.abs(olsA - (olsJoint.beta[2] + olsJoint.beta[1] * cor.AM)));
    // The worked example shows two-decimal numbers, so it is computed from those, and the arithmetic on screen adds up.
    const r2 = x => Math.round(x * 100) / 100;
    const viaA = r2(r2(cor.AM) * r2(mBoth.bA.mean)), viaM = r2(r2(cor.AM) * r2(mBoth.bM.mean));
    const rebuilt = { M: r2(mBoth.bM.mean) + viaA, A: r2(mBoth.bA.mean) + viaM, viaA, viaM };
    const pr = { bX: 0.1, bZ: 0.5, r: 0.6 };

    // A simulated world with a known truth: A causes X and Y, and X does nothing to Y.
    const N = 5000, cw = { X: { A: 2 }, Y: { A: 2 } };
    const world = E.scm.linearScm(cw, { order: ['A', 'X', 'Y'], sd: { X: 0.5, Y: 0.5 } });
    const dw = world.simulate(N, 'm13-world');
    const coefOf = (f, j) => ({ b: f.beta[j], se: f.se[j], lo: f.beta[j] - 1.96 * f.se[j], hi: f.beta[j] + 1.96 * f.se[j] });
    const wAlone = E.fit.olsCols([dw.X], dw.Y), wBoth = E.fit.olsCols([dw.X, dw.A], dw.Y), wRev = E.fit.olsCols([dw.Y], dw.X);
    const sim = { N, cw, truth: world.totalEffect('X', 'Y'), alone: coefOf(wAlone, 1), withA: coefOf(wBoth, 1), aWithX: coefOf(wBoth, 2), rev: coefOf(wRev, 1) };

    return {
      n: D.length, A, M, D, names, mA, mM, mBoth, panels, dag1, dag2, ind1: ind(dag1), ind2: ind(dag2), cor,
      olsGap, rebuilt, pr, prAlone: pr.bX + pr.bZ * pr.r, sim,
      predEx: mBoth.a + mBoth.bM.mean * -1 + mBoth.bA.mean * 1,
    };
  },

  claims: [
    c => c.n === 50,
    c => Math.abs(c.mA.bA.mean - -0.57) < 0.01 && c.mA.bA.hi < 0,                           // age alone: clearly negative
    c => Math.abs(c.mM.bM.mean - 0.35) < 0.01 && c.mM.bM.lo > 0,                            // marriage rate alone: clearly positive
    c => Math.abs(c.mBoth.bM.mean - -0.07) < 0.01 && Math.abs(c.mBoth.bM.sd - 0.15) < 0.01, // the notes' table for the joint model
    c => Math.abs(c.mBoth.bA.mean - -0.61) < 0.01 && Math.abs(c.mBoth.bA.sd - 0.15) < 0.01,
    c => Math.abs(c.mBoth.sigma - 0.79) < 0.01,
    c => c.mBoth.bM.lo < 0 && c.mBoth.bM.hi > 0 && c.mBoth.bA.hi < -0.3,
    c => Math.abs(c.mBoth.bM.lo) < 0.35 && Math.abs(c.mBoth.bM.hi) < 0.35,                  // "beyond about a third": implausible
    c => c.cor.AM < -0.7 && c.cor.AM > -0.75,
    c => c.ind1.length === 0 && c.ind2.length === 1 && c.ind2[0] === 'M _||_ D | A',
    c => Math.abs(c.panels[KEY_M].slope) < 0.15 && c.panels[KEY_A].slope < -0.5,
    c => Math.abs(c.panels[`${PRED[0]}|${VIEW[0]}`].slope) > 0.15,                          // the explore goal is not met at the start
    c => c.olsGap < 1e-9,                                                                   // the decomposition is exact for least squares
    c => Math.abs(c.rebuilt.M - c.mM.bM.mean) < 0.04 && Math.abs(c.rebuilt.A - c.mA.bA.mean) < 0.04,   // and close with these priors
    c => Math.abs(c.rebuilt.viaA) > 0.35 && Math.abs(c.rebuilt.viaM) < 0.1,
    c => Math.abs(c.prAlone - 0.4) < 1e-12 && Math.abs(c.prAlone / c.pr.bX - 4) < 1e-9,
    c => c.sim.truth === 0,
    c => c.sim.alone.lo > 0.9 && c.sim.alone.hi < 1,                                        // no control: clearly positive, truth is 0
    c => c.sim.withA.lo < 0 && c.sim.withA.hi > 0 && Math.abs(c.sim.withA.b) < 0.05,        // with the common cause: about zero
    c => Math.abs(c.sim.aWithX.b - 2) < 0.1,
    c => Math.abs(c.sim.rev.b - c.sim.alone.b) < 0.03,                                      // the reverse regression fits as readily
  ],

  steps: [
    {
      kind: 'read', phase: 'hook',
      title: 'Two predictors of divorce',
      body: c => md`
For the ${c.n} US states you have the **divorce rate** $D$, the **marriage rate** $M$ and the **median age at marriage** $A$, all standardised (mean 0, standard deviation 1).

Two regressions, each with one predictor. Each slope is summarised by its posterior mean and its 89% interval: the central range holding 89% of the posterior probability, from a normal (quadratic) approximation to the posterior.

- $D$ on $M$: slope **${fmt(c.mM.bM.mean, 2)}** (${fmt(c.mM.bM.lo, 2)} to ${fmt(c.mM.bM.hi, 2)}). States where more people marry have more divorce.
- $D$ on $A$: slope **${fmt(c.mA.bA.mean, 2)}** (${fmt(c.mA.bA.lo, 2)} to ${fmt(c.mA.bA.hi, 2)}). States where people marry later have less divorce.

The two predictors are related to each other: states that marry young marry more. The correlation between $M$ and $A$ is ${fmt(c.cor.AM, 2)}.`,
    },
    {
      kind: 'predict', phase: 'hook',
      title: 'Same age at marriage, different marriage rate',
      body: c => md`
Across all states, one standard deviation more marriage goes with ${fmt(c.mM.bM.mean, 2)} standard deviations more divorce.

Now compare only states that have **the same median age at marriage** but different marriage rates. How strongly does the marriage rate go with divorce among them?`,
      options: [
        { text: 'Hardly at all: the slope falls to about zero', correct: true, why: md`That is what these data show. The marriage rate was mostly carrying information about age at marriage.` },
        { text: 'About half as strongly: the two predictors share the credit', misconception: 'regression-splits-credit', why: md`Nothing forces an even split. The comparison asks what the marriage rate adds beyond age at marriage, and the answer can be anything from all of it to none.` },
        { text: 'As strongly as before', why: md`That would hold if the marriage rate and age at marriage were unrelated to each other. Their correlation is strong.` },
      ],
      reveal: md`The two single regressions cannot answer this. It depends on how the marriage rate behaves once age at marriage is accounted for, and the next figure shows exactly that.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'What the other predictor does not explain',
      body: md`
Each dot is a state. Choose a predictor, then switch the horizontal axis from the predictor as measured to **the part of it that the other predictor does not explain**: how much higher or lower it is than the other predictor would lead you to expect.

A state far to the right in that view marries more than states of its age at marriage usually do. The line is a least-squares fit to what is shown.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          controls: [{ id: 'pred', label: 'predictor', options: PRED, value: PRED[0] }, { id: 'view', label: 'horizontal axis', options: VIEW, value: VIEW[0] }],
          height: 300,
          view: s => {
            const p = c.panels[`${s.pred}|${s.view}`], f = x => p.slope * x;
            return {
              x: [-3.2, 3.2], y: [-2.4, 2.4], xLabel: p.xl, yLabel: 'divorce rate (standardised)',
              points: [{ xs: p.x, ys: c.D, color: 1, r: 3.5, opacity: 0.8, tip: i => c.names[i] }],
              curves: [{ fn: f, color: 0, width: 2.2 }],
              readout: md`Slope of the line: **${fmt(p.slope, 2)}**`,
              out: { slope: p.slope },
            };
          },
        },
      }),
      goal: 'Find the view in which the line is nearly flat (a slope between −0.15 and 0.15).',
      done: (c, w) => Math.abs(w.slope) < 0.15,
      solution: () => ({ pred: PRED[0], view: VIEW[1] }),
      feedback: {
        right: c => md`
States with a higher marriage rate *than their age at marriage predicts* have about the same divorce rate as states with a lower one: slope ${fmt(c.panels[KEY_M].slope, 2)}. Do the same for age at marriage and the slope stays steep (${fmt(c.panels[KEY_A].slope, 2)}).

So the marriage rate tells you little about divorce once age at marriage is known, while age at marriage keeps telling you a lot once the marriage rate is known.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'Multiple regression asks this for every predictor at once',
      body: c => md`
Put both predictors in one model of the mean:

$$\mu_i = \alpha + \qa{\beta_M} M_i + \qb{\beta_A} A_i$$

Each slope answers: **what is the value of knowing this predictor, once the other predictors are already known?**

- [[a:The slope for marriage rate]] compares states with the same age at marriage: ${fmt(c.mM.bM.mean, 2)} alone, **${fmt(c.mBoth.bM.mean, 2)}** in the joint model (89% interval ${fmt(c.mBoth.bM.lo, 2)} to ${fmt(c.mBoth.bM.hi, 2)}).
- [[b:The slope for age at marriage]] compares states with the same marriage rate: ${fmt(c.mA.bA.mean, 2)} alone, **${fmt(c.mBoth.bA.mean, 2)}** in the joint model.

In the figure each row is a slope: the dot is the posterior mean, the bar the 89% interval. The flat line you found is the second row.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          height: 240, xLabel: 'slope (standard deviations of divorce per standard deviation of predictor)',
          view: () => ({
            x: [-1, 0.7], y: [-0.6, 3.6],
            yCats: ['age, same marriage rate', 'age, alone', 'marriage rate, same age', 'marriage rate, alone'],
            intervals: [
              { y: 3, lo: c.mM.bM.lo, hi: c.mM.bM.hi, mid: c.mM.bM.mean, color: 0, label: 'marriage rate, alone' },
              { y: 2, lo: c.mBoth.bM.lo, hi: c.mBoth.bM.hi, mid: c.mBoth.bM.mean, color: 0, label: 'marriage rate, age in the model' },
              { y: 1, lo: c.mA.bA.lo, hi: c.mA.bA.hi, mid: c.mA.bA.mean, color: 1, label: 'age, alone' },
              { y: 0, lo: c.mBoth.bA.lo, hi: c.mBoth.bA.hi, mid: c.mBoth.bA.mean, color: 1, label: 'age, marriage rate in the model' },
            ],
            vlines: [{ x: 0, dash: true }],
          }),
        },
      }),
    },
    {
      kind: 'read', phase: 'name',
      title: 'A spurious association, and the diagram behind it',
      body: md`
Why would the marriage rate predict divorce alone and not once age at marriage is known? One causal story is drawn here: an arrow means "directly influences". Age at marriage influences both the marriage rate and divorce, and there is **no arrow** from marriage rate to divorce.

Two consequences of one cause move together even if neither affects the other. An association produced this way is called **spurious**.

This diagram makes a checkable claim: among states with the same $A$, $M$ and $D$ are unrelated. A rival diagram with an extra arrow $M \rightarrow D$ makes no such claim. The joint regression is how you check, and here the data side with the diagram shown. The regression only describes. The causal reading comes from the diagram.`,
      widget: c => ({ type: 'dag', params: { graph: c.dag2, pos: { A: [0.5, 0.08], M: [0.12, 0.88], D: [0.88, 0.88] }, labels: { A: 'age at marriage', M: 'marriage rate', D: 'divorce rate' }, mode: 'view', showPaths: false, showVerdict: false, height: 230 } }),
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example: where the single slope came from',
      body: c => md`
Joint model: $\beta_M = ${fmt(c.mBoth.bM.mean, 2)}$ and $\beta_A = ${fmt(c.mBoth.bA.mean, 2)}$. The correlation between $M$ and $A$ is ${fmt(c.cor.AM, 2)}. Rebuild the slope that marriage rate had on its own, ${fmt(c.mM.bM.mean, 2)}, from these three numbers.`,
      lines: [
        md`Comparing states by marriage rate alone also compares them by age at marriage, because the two travel together. One standard deviation more $M$ goes, on average, with $r$ standard deviations more $A$, where $r$ is their correlation (both are standardised).`,
        c => md`So the slope on $M$ alone picks up two parts: its own slope with $A$ held equal, plus what the accompanying change in $A$ brings: $\beta_M + r \times \beta_A$.`,
        c => md`The part that comes with age: $${fmt(c.cor.AM, 2)} \times (${fmt(c.mBoth.bA.mean, 2)}) = ${fmt(c.rebuilt.viaA, 2)}$.`,
        c => md`Together: $${fmt(c.mBoth.bM.mean, 2)} + ${fmt(c.rebuilt.viaA, 2)} = ${fmt(c.rebuilt.M, 2)}$, close to the ${fmt(c.mM.bM.mean, 2)} fitted directly. (The rule is exact for least squares. The priors here shift things slightly.)`,
        c => md`Nearly all of the single slope is borrowed from age at marriage. The marriage rate's own part, ${fmt(c.mBoth.bM.mean, 2)}, has an interval from ${fmt(c.mBoth.bM.lo, 2)} to ${fmt(c.mBoth.bM.hi, 2)}: small values of either sign are plausible, large ones are not.`,
      ],
      ask: c => md`The same rule gives the slope of age alone as $\beta_A + r \times \beta_M$. Why did that slope barely move (${fmt(c.mA.bA.mean, 2)} alone, ${fmt(c.mBoth.bA.mean, 2)} jointly) when marriage rate was added?`,
      options: [
        { text: 'The part it borrows from marriage rate is r times a slope that is itself near zero', correct: true, why: c => md`$${fmt(c.cor.AM, 2)} \times (${fmt(c.mBoth.bM.mean, 2)}) = ${fmt(c.rebuilt.viaM, 2)}$. Marriage rate has almost nothing of its own to lend, so leaving it out changes the age slope very little.` },
        { text: 'Age at marriage was entered into the model first', misconception: 'slip', why: md`The order in which predictors are written has no effect on the fitted slopes.` },
        { text: 'A regression gives the credit to whichever predictor correlates more strongly with the outcome', misconception: 'regression-splits-credit', why: md`There is no such rule. Each slope is what its predictor adds once the others are known. Two predictors can both keep large slopes, or both lose them.` },
      ],
    },
    {
      kind: 'numeric', phase: 'practice', id: 'predict-from-joint', support: true,
      title: 'Use the fitted model',
      body: c => md`
A regression of divorce rate $D$ on marriage rate $M$ and median age at marriage $A$ (US states, everything in standard deviations) gives

$$\mu = ${fmt(c.mBoth.a, 2)} + (${fmt(c.mBoth.bM.mean, 2)})\,M + (${fmt(c.mBoth.bA.mean, 2)})\,A$$

A state has a marriage rate one standard deviation **below** average ($M = -1$) and a median age at marriage one standard deviation **above** average ($A = 1$). What is its expected divorce rate, in standard deviations from the average?`,
      answer: c => ({ value: c.predEx, tol: 0.03 }),
      digits: 2,
      hints: [md`Substitute $M = -1$ and $A = 1$ into the formula. Watch the signs.`],
      feedback: {
        right: c => md`$(${fmt(c.mBoth.bM.mean, 2)}) \times (-1) + (${fmt(c.mBoth.bA.mean, 2)}) \times 1 \approx ${fmt(c.predEx, 2)}$. Nearly all of it comes from the age term. A whole standard deviation of marriage rate moves the prediction by only ${fmt(Math.abs(c.mBoth.bM.mean), 2)}.`,
        wrong: c => md`$${fmt(c.mBoth.a, 2)} + (${fmt(c.mBoth.bM.mean, 2)}) \times (-1) + (${fmt(c.mBoth.bA.mean, 2)}) \times 1 \approx ${fmt(c.predEx, 2)}$.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'joint-slope-meaning',
      body: c => md`
In a regression of divorce rate on marriage rate **and** median age at marriage (${c.n} US states, all standardised), the slope for marriage rate has posterior mean ${fmt(c.mBoth.bM.mean, 2)} and 89% interval ${fmt(c.mBoth.bM.lo, 2)} to ${fmt(c.mBoth.bM.hi, 2)}. On its own, marriage rate had a slope of ${fmt(c.mM.bM.mean, 2)}.

Which conclusion is justified?`,
      options: [
        { text: 'Once age at marriage is known, the marriage rate adds little or nothing to predicting divorce', correct: true, why: md`That is what a slope in a multiple regression measures. It fits the diagram with no arrow from marriage rate to divorce, in which the simple association was **spurious**: produced by the common cause.` },
        { text: 'Marriage rate is useless for predicting divorce', why: md`On its own it predicts divorce quite well, and would be useful if age at marriage were unavailable. It is redundant only once age at marriage is known.` },
        { text: 'It has been shown that marriage rate has no effect on divorce', misconception: 'nonsig-means-no-effect', why: md`The interval covers zero and also modest effects of either sign, so it does not establish "exactly none". And any causal reading depends on the diagram being right, which the regression cannot check by itself.` },
        { text: 'Raising a state\'s marriage rate would lower its divorce rate slightly', misconception: 'coef-is-effect', why: md`That reads the slope as the result of an intervention. It is a comparison between states that share an age at marriage, and its sign is not even settled.` },
      ],
      hints: [md`Recall the question a multiple-regression slope answers: the value of knowing this predictor, already knowing the others.`],
    },
    {
      kind: 'numeric', phase: 'practice', id: 'slope-alone-from-joint',
      body: c => md`
Two standardised predictors $X$ and $Z$ have a correlation of ${c.pr.r}. A least-squares regression of an outcome on both gives a slope of ${c.pr.bX} for $X$ and ${c.pr.bZ} for $Z$.

What slope does $X$ get in a regression on $X$ **alone**?`,
      answer: c => ({ value: c.prAlone, tol: 0.015 }),
      digits: 2,
      hints: [md`Comparing cases by $X$ alone also compares them by $Z$: one standard deviation more $X$ goes with $r$ standard deviations more $Z$.`, md`Own slope plus $r$ times the other slope.`],
      feedback: {
        right: c => md`$${c.pr.bX} + ${c.pr.r} \times ${c.pr.bZ} = ${fmt(c.prAlone, 2)}$. Alone, $X$ looks ${fmt(c.prAlone / c.pr.bX, 0)} times as strongly related to the outcome as it is with $Z$ held equal: ${fmt(100 * (c.pr.r * c.pr.bZ) / c.prAlone, 0)}% of its simple slope is borrowed from $Z$.`,
        wrong: c => md`The slope alone is the own slope plus what travels with it: $${c.pr.bX} + ${c.pr.r} \times ${c.pr.bZ} = ${fmt(c.prAlone, 2)}$.`,
      },
    },
    {
      kind: 'numeric', phase: 'transfer', id: 'coefficient-vs-intervention',
      title: 'A world where the truth is known',
      body: c => md`
${c.sim.N.toLocaleString('en-US')} units are **simulated** from these rules (each also adds its own independent noise):

$$X := ${c.sim.cw.X.A}A \qquad Y := ${c.sim.cw.Y.A}A$$

$A$ causes $X$ and $A$ causes $Y$. Nothing else connects them. A regression of $Y$ on $X$ gives a slope of **${fmt(c.sim.alone.b, 2)}** (standard error ${fmt(c.sim.alone.se, 3)}).

Suppose you reached in and **set** $X$ one unit higher for every unit, leaving the rules as they are. By how much would $Y$ change on average?`,
      widget: () => ({ type: 'dag', params: { graph: 'A -> X; A -> Y', pos: { A: [0.5, 0.08], X: [0.12, 0.88], Y: [0.88, 0.88] }, mode: 'view', showPaths: false, showVerdict: false, height: 210 } }),
      answer: c => ({ value: c.sim.truth, tol: 0.05 }),
      digits: 1,
      hints: [md`Look at the rule that produces $Y$. Does $X$ appear in it?`],
      feedback: {
        right: c => md`
Zero: $Y$ is made from $A$ and noise, so setting $X$ changes nothing. The slope of ${fmt(c.sim.alone.b, 2)} describes how $X$ and $Y$ move together in the data, and they move together because both follow $A$.

A regression has no direction either: $X$ on $Y$ fits as readily, with slope ${fmt(c.sim.rev.b, 2)}. Nothing in the output says which variable, if any, is the cause.`,
        wrong: c => md`The slope ${fmt(c.sim.alone.b, 2)} is a statement about units *observed* to differ in $X$. Setting $X$ by hand leaves $A$ and the noise alone, and $Y := ${c.sim.cw.Y.A}A$ does not contain $X$. The effect is ${c.sim.truth}.`,
      },
    },
    {
      kind: 'choice', phase: 'transfer', id: 'control-common-cause',
      body: c => md`
A simulated world: $X := ${c.sim.cw.X.A}A$ and $Y := ${c.sim.cw.Y.A}A$, each plus its own noise. $A$ is a common cause of $X$ and $Y$, and the true effect of $X$ on $Y$ is ${c.sim.truth}. The regression of $Y$ on $X$ alone gives a slope of ${fmt(c.sim.alone.b, 2)}.

Now add the common cause as a **control**: regress $Y$ on $X$ and $A$. What does the slope of $X$ become?`,
      options: [
        { text: c => `About zero (${z(c.sim.withA.b)})`, correct: true, why: c => md`Among units with the same $A$, $X$ and $Y$ differ only through their own separate noise, so they are unrelated. The 95% interval, ${z(c.sim.withA.lo)} to ${z(c.sim.withA.hi)}, contains the true effect ${c.sim.truth}. The slope of $A$ is ${fmt(c.sim.aWithX.b, 2)}. A common cause is a control that **removes** bias. It worked here because you were told the causal structure, not because adding controls is safe in general.` },
        { text: c => `It stays near ${fmt(c.sim.alone.b, 2)}, because X really is associated with Y`, misconception: 'correlation-is-causation', why: md`The association is real, but all of it comes from $A$. Holding $A$ equal removes it.` },
        { text: c => `About half, ${fmt(c.sim.alone.b / 2, 2)}: X and A share the credit`, misconception: 'regression-splits-credit', why: md`The slope of $X$ is what $X$ adds once $A$ is known. In this world that is nothing.` },
      ],
      hints: [md`Take two units with the same $A$. What in the rules could still make their $X$ and $Y$ move together?`],
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-spurious',
      title: 'From memory',
      body: md`Without looking back: what question does a slope in a multiple regression answer? What is a spurious association, and why is a regression slope not a causal effect by itself?`,
      model: md`
A slope in a multiple regression is the value of knowing that predictor once the other predictors are already known: it compares cases that agree on the others.

A spurious association is one between two variables that comes from a shared cause and not from either acting on the other. It shrinks towards zero when the shared cause is in the model.

The slope only describes how variables move together in the data. Reading it as the result of an intervention needs a causal diagram, and a predictor nobody included can always change the picture.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: c => md`
- A multiple-regression slope measures **the value of knowing a predictor once the others are known**.
- A single-predictor slope is the predictor's own slope plus $r$ times the slope of what travels with it. For marriage rate: ${fmt(c.mM.bM.mean, 2)} alone, ${fmt(c.mBoth.bM.mean, 2)} with age at marriage in the model.
- Two consequences of a common cause are associated even if neither affects the other. That association is **spurious**, and conditioning on the common cause removes it.
- A causal diagram makes checkable claims about which associations vanish. The regression checks them. It cannot tell you the diagram.
- A slope is not an effect by itself: in the simulated world the slope was ${fmt(c.sim.alone.b, 2)} and the effect of setting $X$ was ${c.sim.truth}.

Next: counterfactual plots, which show what the model says happens when one predictor is changed.`,
    },
  ],
};
