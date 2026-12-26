import { md, fmt, num } from '../../../app/runtime/md.js';

const VARS = ['age at marriage (A)', 'marriage rate (M)'];
// Two decimals, without a signed or scientific-notation zero.
const f2 = x => fmt(Math.abs(x) < 0.005 ? 0 : x, 2);
const r2 = x => Math.round(x * 100) / 100 || 0;

export default {
  id: 'm18-counterfactual-plots',
  title: 'Counterfactual plots: what if we changed one predictor?',
  track: 'modelling',
  minutes: 13,
  question: 'If a state could be made to marry later, how much would its divorce rate change, counting what the later marriages do to the marriage rate too?',
  summary: 'Simulate an intervention through a causal diagram with a fitted model to draw a counterfactual plot, tell it from a plot that holds the other predictors fixed, and use a posterior prediction plot to see where the model fails and what that check cannot show.',
  prereqs: ['m13-spurious', 'm11-linear-regression', 'm08-ppc'],
  sources: [
    { book: 'sr', chapter: 5, section: '5.1.5' },
    { note: '05 - The Many Variables and The Spurious Waffles' },
  ],
  misconceptions: {
    'direct-is-total': 'Reading a slope from a model with other predictors held fixed as the full effect of intervening on that predictor',
    'residuals-are-data': 'Using residuals from one model as if they were measured data in another model',
  },
  data: { d: 'rethinking/WaffleDivorce' },

  setup({ data, E }) {
    const S = E.summary, lp = E.fit.lp;
    const A = S.standardize(data.d.map(r => r.MedianAgeMarriage)), M = S.standardize(data.d.map(r => r.Marriage)), D = S.standardize(data.d.map(r => r.Divorce));
    const names = data.d.map(r => r.Location), n = D.length;
    // D ~ Normal(a + bM M + bA A, sigma) with m13's priors, and the arrow A -> M as its own regression:
    // M ~ Normal(aM + bAM A, sigmaM). The two share no parameters, so they are fitted separately.
    const qD = E.fit.quap(t => {
      const s = Math.exp(t[3]);
      let v = lp.normal(t[0], 0, 0.2) + lp.normal(t[1], 0, 0.5) + lp.normal(t[2], 0, 0.5) + lp.exponential(s, 1);
      for (let i = 0; i < n; i++) v += lp.normal(D[i], t[0] + t[1] * M[i] + t[2] * A[i], s);
      return v;
    }, [0, 0, 0, 0], ['a', 'bM', 'bA', 'ls']);
    const qM = E.fit.quap(t => {
      const s = Math.exp(t[2]);
      let v = lp.normal(t[0], 0, 0.2) + lp.normal(t[1], 0, 0.5) + lp.exponential(s, 1);
      for (let i = 0; i < n; i++) v += lp.normal(M[i], t[0] + t[1] * A[i], s);
      return v;
    }, [0, 0, 0], ['aM', 'bAM', 'lsM']);
    const co = { ...qD.coef, ...qM.coef };
    const nd = 2000, dD = qD.sample(nd, 'm18-postD'), dM = qM.sample(nd, 'm18-postM');
    const post = dD.map((p, k) => ({ ...p, ...dM[k] }));

    // Counterfactual simulation on a grid of set values, averaging over the noise in M and D:
    // do(A = x): M follows as aM + bAM x, then D = a + bA x + bM M.   do(M = x), A at 0: D = a + bM x.
    const grid = Array.from({ length: 41 }, (_, i) => r2(-2 + i * 0.1));
    const summ = xs => { const [lo, hi] = S.pi(xs, 0.89); return { mean: S.mean(xs), lo, hi }; };
    const cfA = grid.map(x => {
      const m = post.map(p => p.aM + p.bAM * x);
      return { x, M: S.mean(m), D: summ(post.map((p, k) => p.a + p.bA * x + p.bM * m[k])) };
    });
    const cfM = grid.map(x => ({ x, D: summ(post.map(p => p.a + p.bM * x)) }));
    const raw = { A: E.fit.simpleRegression(A, D), M: E.fit.simpleRegression(M, D) };
    const slopeOf = cf => (cf[40].D.mean - cf[0].D.mean) / 4;
    const cfSlope = { A: slopeOf(cfA), M: slopeOf(cfM) };
    // Holding M at 0 while A changes: the direct path only.
    const heldA = summ(post.map(p => p.bA));

    // Worked example and practice, from the two-decimal coefficients shown on screen.
    const rc = { bA: r2(co.bA), bM: r2(co.bM), bAM: r2(co.bAM), a: r2(co.a), aM: r2(co.aM) };
    const ex = { M: r2(rc.bAM * 1), via: r2(rc.bM * r2(rc.bAM * 1)) };
    ex.D = r2(rc.bA + ex.via);
    const p6 = { A: -2 }; p6.M = r2(rc.bAM * p6.A); p6.D = r2(rc.bA * p6.A) + r2(rc.bM * p6.M);
    const hyp = { bA: -0.3, bM: 0.5, bAM: -0.7 }; hyp.total = hyp.bA + hyp.bAM * hyp.bM;
    // If the arrow ran M -> A instead, do(A) would leave M alone: only the direct path.
    const rev = summ(post.map(p => p.bA));

    // Posterior prediction plot: each state's predicted average divorce rate, given its A and M.
    const pred = D.map((_, i) => summ(post.map(p => p.a + p.bM * M[i] + p.bA * A[i])));
    const resid = pred.map((p, i) => D[i] - p.mean);
    const worst = S.argmax(resid.map(Math.abs)), most = S.argmax(resid), least = S.argmin(resid);
    const nearest = (x, y) => S.argmin(D.map((d, i) => (d - x) ** 2 + (pred[i].mean - y) ** 2));
    const pick0 = [2.3, -1.6];
    const ppSlope = E.fit.simpleRegression(D, pred.map(p => p.mean)).slope;

    return {
      n, A, M, D, names, co, rc, grid, cfA, cfM, raw, cfSlope, heldA, ex, p6, hyp, rev, pred, resid, worst, most, least,
      nearest, pick0, ppSlope, corAM: S.cor(A, M),
    };
  },

  claims: [
    c => c.n === 50,
    c => Math.abs(c.co.bA - -0.61) < 0.01 && Math.abs(c.co.bM - -0.07) < 0.01,              // the joint model, as in m13
    c => Math.abs(c.co.bAM - -0.69) < 0.02 && Math.abs(c.co.a) < 0.005 && Math.abs(c.co.aM) < 0.005,
    c => c.raw.M.slope > 0.3 && c.raw.A.slope < -0.5,                                       // the raw associations
    c => Math.abs(c.cfSlope.M) < 0.1 && c.cfM[30].D.lo < 0 && c.cfM[30].D.hi > 0,           // setting M: nearly flat, interval spans 0
    c => c.grid[30] === 1 && c.grid[0] === -2 && c.grid[20] === 0,
    c => c.cfSlope.A < -0.5 && Math.abs(c.cfSlope.A - c.raw.A.slope) < 0.05,               // setting A: about the simple slope
    c => c.cfSlope.A > c.heldA.mean,                                                        // the path through M offsets a little
    c => Math.abs(c.cfA[30].M - c.co.bAM) < 0.02,
    c => Math.abs(c.ex.D - c.cfA[30].D.mean) < 0.02,                                        // the hand calculation matches the simulation
    c => Math.abs(c.hyp.total - -0.65) < 1e-12,
    c => Math.abs(c.p6.D - c.cfA[0].D.mean) < 0.03,
    c => c.names[c.worst] === 'Idaho' && c.resid[c.worst] < -2,
    c => c.names[c.most] === 'Maine',
    c => c.nearest(c.pick0[0], c.pick0[1]) !== c.worst,                                     // the marker starts away from the answer
    c => c.ppSlope < 1 && c.ppSlope > 0,                                                    // predictions shrink towards the mean
  ],

  steps: [
    {
      kind: 'read', phase: 'hook',
      title: 'From a fitted model to a policy question',
      body: c => md`
For the ${c.n} US states you have divorce rate $D$, marriage rate $M$ and median age at marriage $A$, all standardised (mean 0, standard deviation 1).

Across states, one standard deviation more marriage goes with **${f2(c.raw.M.slope)}** standard deviations more divorce (the least-squares slope of $D$ on $M$ alone).

The model of $D$ on both predictors gives slopes $\beta_M = ${f2(c.co.bM)}$ and $\beta_A = ${f2(c.co.bA)}$. A regression slope describes states that differ. A policy question is different: what would happen to a state if someone **changed** one of these variables?`,
    },
    {
      kind: 'predict', phase: 'hook',
      title: 'Raise the marriage rate',
      body: c => md`
A campaign raises every state's marriage rate by one standard deviation, and nothing else is touched directly. Across states, one standard deviation more marriage goes with ${f2(c.raw.M.slope)} more divorce.

Assume the diagram from the spurious-association lesson: age at marriage influences both marriage rate and divorce. What does the fitted model predict for divorce?`,
      options: [
        { text: c => `It rises by about ${f2(c.raw.M.slope)}`, misconception: 'see-is-do', why: md`That is the association among states as they are, where high marriage rate comes with young marriage. The campaign changes the marriage rate without changing the age at marriage.` },
        { text: 'It barely changes', correct: true, why: md`Setting $M$ by hand breaks its link to $A$, so only the model's own small slope for $M$ is left.` },
        { text: 'It falls sharply, because more marriage means older marriage', why: md`Marriage rate does not cause age at marriage in this diagram, and across states the two go the other way: states that marry more marry younger.` },
      ],
      reveal: md`The fitted model can answer this only if you also tell it how the variables cause each other. The next figure does that by simulation.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'Set one variable, simulate the rest',
      body: md`
Choose which variable to **set**, then the value to set it to. The solid line is the model's expected divorce rate under that intervention, with its 89% interval (the shaded band, from the posterior). The dashed line is the raw association across states.

When you set age at marriage, the marriage rate is simulated from it first (the arrow $A \rightarrow M$). When you set the marriage rate, age at marriage stays at its average.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          controls: [
            { id: 'v', label: 'set', options: VARS, value: VARS[0] },
            { id: 'x', label: 'to the value', min: -2, max: 2, step: 0.1, value: 0 },
          ],
          height: 300,
          view: s => {
            const isA = s.v === VARS[0], cf = isA ? c.cfA : c.cfM, rw = isA ? c.raw.A : c.raw.M;
            const k = Math.max(0, Math.min(40, Math.round((s.x + 2) * 10))), here = cf[k];
            const readout = isA
              ? md`Setting $A$ to ${num(here.x, 1)}: the marriage rate follows to **${num(here.M, 2)}**; expected divorce **${num(here.D.mean, 2)}** (89% interval ${num(here.D.lo, 2)} to ${num(here.D.hi, 2)}).`
              : md`Setting $M$ to ${num(here.x, 1)}, with $A$ at 0: expected divorce **${num(here.D.mean, 2)}** (89% interval ${num(here.D.lo, 2)} to ${num(here.D.hi, 2)}). The raw association line is at ${num(rw.intercept + rw.slope * here.x, 2)}.`;
            return {
              x: [-2, 2], y: [-2, 2], xLabel: `${isA ? 'age at marriage' : 'marriage rate'}, as set (standardised)`, yLabel: 'divorce rate (standardised)',
              curves: [
                { x: c.grid, y: cf.map(p => p.D.mean), band: { lo: cf.map(p => p.D.lo), hi: cf.map(p => p.D.hi) }, color: 0, label: 'set by intervention' },
                { fn: x => rw.intercept + rw.slope * x, color: 1, dash: true, label: 'raw association' },
              ],
              points: [{ xs: [here.x], ys: [here.D.mean], color: 0, r: 5 }],
              vlines: [{ x: here.x, dash: true }],
              readout,
              out: { isM: !isA },
            };
          },
        },
      }),
      goal: 'Set the marriage rate to +1 and compare the solid line with the dashed one.',
      done: (c, w) => w.isM && Math.abs(w.x - 1) < 0.05,
      solution: () => ({ v: VARS[1], x: 1 }),
      feedback: {
        right: c => md`
With $M$ set to 1, expected divorce is ${f2(c.cfM[30].D.mean)} (89% interval ${f2(c.cfM[30].D.lo)} to ${f2(c.cfM[30].D.hi)}), against ${f2(c.raw.M.intercept + c.raw.M.slope)} on the raw line. The association across states came through age at marriage, and setting $M$ by hand cuts that link.

Now set $A$ instead: the solid line stays steep (slope about ${f2(c.cfSlope.A)}), and the readout shows the marriage rate following.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'Counterfactual plots',
      body: c => md`
A **counterfactual plot** shows what the model predicts when one variable is set to chosen values. The recipe:

1. Pick the variable to set and a range of values.
2. Delete every arrow into it: once you set $M$, $A$ no longer influences it (the diagram shows the cut).
3. For each value and each posterior draw, compute the other variables **in causal order**, using one regression per arrow into them:

$$\begin{gathered} M = \qb{\alpha_M + \beta_{AM}A} \\ D = \alpha + \qa{\beta_A}A + \beta_M M \end{gathered}$$

Here [[b:the regression for M]] has $\beta_{AM} = ${f2(c.co.bAM)}$. Setting $A$ moves $D$ along both paths: [[a:directly]] and through $M$. The word "counterfactual" here means an imagined intervention on the population, the do-operator of the causal track.`,
      widget: () => ({ type: 'dag', params: { graph: 'A -> M; A -> D; M -> D', pos: { A: [0.5, 0.08], M: [0.12, 0.88], D: [0.88, 0.88] }, labels: { A: 'age at marriage', M: 'marriage rate (set)', D: 'divorce rate' }, mode: 'view', intervened: ['M'], showPaths: false, showVerdict: false, height: 220 } }),
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example: set age at marriage to +1',
      body: c => md`
Fitted coefficients (posterior means, two decimals; both intercepts are 0): $\beta_{AM} = ${f2(c.rc.bAM)}$, $\beta_A = ${f2(c.rc.bA)}$, $\beta_M = ${f2(c.rc.bM)}$. Find the expected divorce rate if age at marriage is set one standard deviation above average.`,
      lines: [
        c => md`Nothing points into $A$, so no arrow needs deleting. Set $A = 1$.`,
        c => md`Marriage rate follows: $M = ${f2(c.rc.bAM)} \times 1 = ${f2(c.ex.M)}$.`,
        c => md`Divorce, direct path: $${f2(c.rc.bA)} \times 1 = ${f2(c.rc.bA)}$. Path through $M$: $${f2(c.rc.bM)} \times (${f2(c.ex.M)}) = ${f2(c.ex.via)}$.`,
        c => md`Total: $${f2(c.rc.bA)} + ${f2(c.ex.via)} = ${f2(c.ex.D)}$. Repeating this for each posterior draw gives the interval: ${f2(c.cfA[30].D.lo)} to ${f2(c.cfA[30].D.hi)}.`,
      ],
      ask: md`Why must $M$ be computed before $D$?`,
      options: [
        { text: 'The formula for D needs the value M takes once A is set', correct: true, why: md`$M$ lies on a path from $A$ to $D$. Its new value has to exist before $D$ can respond to it, so variables are computed in causal order.` },
        { text: 'Variables are simulated in alphabetical order by convention', misconception: 'slip', why: md`The order comes from the arrows, not from the names.` },
        { text: 'Because M has the larger slope on D', why: md`Its slope here is small. The order would be the same whatever its size.` },
      ],
    },
    {
      kind: 'numeric', phase: 'practice', id: 'cf-age-minus-two', support: true,
      title: 'Marrying young',
      body: c => md`
Diagram: age at marriage $A \rightarrow$ marriage rate $M$, $A \rightarrow$ divorce rate $D$, $M \rightarrow D$ (all standardised). Fitted regressions, intercepts 0:

$$\begin{gathered} M = ${f2(c.rc.bAM)}\,A \\ D = ${f2(c.rc.bA)}\,A + (${f2(c.rc.bM)})\,M \end{gathered}$$

Age at marriage is set to $A = ${c.p6.A}$, two standard deviations below average. What is the expected divorce rate?`,
      answer: c => ({ value: c.p6.D, tol: 0.03 }),
      digits: 2,
      hints: [md`First compute $M$ from $A$. Then put both into the formula for $D$.`],
      feedback: {
        right: c => md`$M = ${f2(c.rc.bAM)} \times (${c.p6.A}) = ${f2(c.p6.M)}$, then $D = ${f2(r2(c.rc.bA * c.p6.A))} + (${f2(r2(c.rc.bM * c.p6.M))}) = ${f2(c.p6.D)}$. Almost all of it is the direct path.`,
        wrong: c => md`Compute $M$ first: $M = ${f2(c.p6.M)}$. Then $D = ${f2(c.rc.bA)} \times (${c.p6.A}) + (${f2(c.rc.bM)}) \times ${f2(c.p6.M)} = ${f2(c.p6.D)}$.`,
      },
    },
    {
      kind: 'numeric', phase: 'practice', id: 'cf-total-strong-mediator',
      title: 'When the middle path matters',
      body: c => md`
Suppose a different set of fitted coefficients, for the same diagram ($A \rightarrow M$, $A \rightarrow D$, $M \rightarrow D$, all standardised): $\beta_{AM} = ${c.hyp.bAM}$ for $M$ on $A$, and $\beta_A = ${c.hyp.bA}$, $\beta_M = ${c.hyp.bM}$ in the model of $D$ on both.

By how much does expected divorce change if $A$ is set one unit higher?`,
      answer: c => ({ value: c.hyp.total, tol: 0.015 }),
      digits: 2,
      hints: [md`Two paths: the direct one, and the one that goes through the change in $M$.`],
      feedback: {
        right: c => md`$${c.hyp.bA} + (${c.hyp.bAM}) \times ${c.hyp.bM} = ${fmt(c.hyp.total, 2)}$. More than half of the effect runs through $M$, and the slope $\beta_A = ${c.hyp.bA}$ alone would miss it.`,
        wrong: c => md`The direct path gives ${c.hyp.bA}. The change in $M$ is ${c.hyp.bAM}, which moves $D$ by $${c.hyp.bAM} \times ${c.hyp.bM}$. Together: ${fmt(c.hyp.total, 2)}.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'held-fixed-vs-follow',
      title: 'Hold it, or let it follow?',
      body: c => md`
Diagram: age at marriage $A \rightarrow$ marriage rate $M$, $A \rightarrow$ divorce $D$, $M \rightarrow D$. Fitted: $\beta_{AM} = ${c.hyp.bAM}$, $\beta_A = ${c.hyp.bA}$, $\beta_M = ${c.hyp.bM}$.

Plot 1 varies $A$ and holds $M$ at its average: slope ${c.hyp.bA}. Plot 2 varies $A$ and lets $M$ follow: slope ${fmt(c.hyp.total, 2)}. Which plot predicts the result of paying couples to marry later?`,
      options: [
        { text: 'Plot 2: delaying marriage would also change the marriage rate, and that change reaches divorce', correct: true, why: md`Holding $M$ fixed while $A$ changes describes a world the diagram says the policy cannot produce. Plot 2 follows the arrows.` },
        { text: 'Plot 1: holding the other predictor fixed removes its bias', misconception: 'mediator-as-confounder', why: md`$M$ is not a common cause of $A$ and $D$. It lies on the path from $A$ to $D$, so holding it fixed removes part of the effect you want.` },
        { text: c => `Plot 1, because ${c.hyp.bA} is the regression slope of A, which is its effect`, misconception: 'direct-is-total', why: md`That slope is the direct path only: the effect of $A$ with $M$ frozen. The policy does not freeze $M$.` },
        { text: 'Neither: an intervention needs new experimental data', why: md`Given the diagram and the fitted regressions, the model can simulate the intervention. The answer is only as good as the diagram, but it can be computed.` },
      ],
      hints: [md`What happens to the marriage rate when couples are paid to wait?`],
    },
    {
      kind: 'choice', phase: 'transfer', id: 'why-a-line-steep',
      title: 'Two predictors, two different stories',
      body: c => md`
Divorce data, diagram $A \rightarrow M$, $A \rightarrow D$, $M \rightarrow D$ ($A$ age at marriage, $M$ marriage rate, $D$ divorce, all standardised).

- Raw slope of $D$ on $A$: ${f2(c.raw.A.slope)}. Counterfactual plot for setting $A$: slope ${f2(c.cfSlope.A)}.
- Raw slope of $D$ on $M$: ${f2(c.raw.M.slope)}. Counterfactual plot for setting $M$: slope ${f2(c.cfSlope.M)}.

Why do the raw slope and the counterfactual slope roughly agree for $A$ but not for $M$?`,
      options: [
        { text: 'No arrow points into A, so all of its association with D is causal; part of M\'s association comes from its cause A, and setting M cuts that', correct: true, why: md`Setting $A$ deletes no arrows, so the intervention keeps both paths that the raw slope also contains. Setting $M$ deletes $A \rightarrow M$ and with it the shared-cause route. (With least squares and no priors the agreement for $A$ would be exact.)` },
        { text: 'Counterfactual plots shrink every slope towards zero', why: c => md`The slope for $A$ barely moved: ${f2(c.raw.A.slope)} raw, ${f2(c.cfSlope.A)} under the intervention. Only the slope whose association had a non-causal source changed.` },
        { text: 'Raw slopes are always causal for the predictor with the stronger correlation', misconception: 'correlation-is-causation', why: md`The strength of an association says nothing about where it comes from. What matters is whether some path into the predictor also reaches the outcome.` },
      ],
      hints: [md`Look at which arrows the intervention deletes in each case.`],
    },
    {
      kind: 'interact', phase: 'transfer', id: 'ppc-worst-state',
      title: 'Check the model against the data',
      body: c => md`
A counterfactual is only as good as the model. A **posterior prediction plot** checks it: each state's observed divorce rate (horizontal) against the model's predicted average for it, given its $A$ and $M$ (vertical, with its 89% interval). Points on the dashed diagonal are predicted exactly.

Drag the marker onto the state **furthest from the diagonal**.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          handles: [{ id: 'pick', axis: 'xy', value: c.pick0, label: 'marker' }],
          height: 320,
          view: s => {
            const i = c.nearest(s.pick[0], s.pick[1]);
            return {
              x: [-2.6, 2.6], y: [-2.2, 2.2], xLabel: 'observed divorce rate (standardised)', yLabel: 'predicted divorce rate',
              curves: [{ fn: x => x, color: 2, dash: true }],
              segments: c.pred.map((p, j) => ({ x1: c.D[j], y1: p.lo, x2: c.D[j], y2: p.hi, color: 1, width: 1 })),
              points: [{ xs: c.D, ys: c.pred.map(p => p.mean), color: 1, r: 3.5, tip: j => c.names[j] }],
              readout: md`Nearest state: **${c.names[i]}**, observed ${num(c.D[i], 2)}, predicted ${num(c.pred[i].mean, 2)}.`,
              out: { picked: i },
            };
          },
        },
      }),
      check: (c, w) => w.picked === c.worst || { ok: false, msg: md`${c.names[w.picked]} is ${num(Math.abs(c.resid[w.picked]), 2)} from its prediction. Look for a point with a large vertical gap to the diagonal.` },
      solution: c => ({ pick: [c.D[c.worst], c.pred[c.worst].mean] }),
      hints: [md`Distance from the diagonal is the gap between observed and predicted, read vertically.`],
      feedback: {
        right: c => md`
${c.names[c.worst]}: observed ${f2(c.D[c.worst])}, predicted ${f2(c.pred[c.worst].mean)}. The book points out that Idaho and Utah have many members of a church whose members divorce rarely, a variable this model does not contain. A failure like this suggests what to add.

Note the general tilt too: high-divorce states sit below the diagonal and low ones above. A regression pulls predictions towards the mean.`,
        wrong: c => md`The state furthest from the diagonal is ${c.names[c.worst]}.`,
      },
    },
    {
      kind: 'choice', phase: 'transfer', id: 'fit-is-not-causal',
      title: 'What the check can and cannot tell you',
      body: c => md`
A model of divorce on age at marriage and marriage rate (${c.n} US states) puts most states near the diagonal of its posterior prediction plot; Idaho is ${f2(Math.abs(c.resid[c.worst]))} standard deviations below its prediction. Which conclusion is justified?`,
      options: [
        { text: 'The fit cannot show the diagram is right: if the arrow ran M → A, the same model would fit as well, yet setting A would no longer move M', correct: true, why: c => md`Both diagrams imply the same regression of $D$ on $A$ and $M$, so the fit is identical. Under $M \rightarrow A$, setting $A$ leaves $M$ alone and the effect is the direct path only, ${f2(c.rev.mean)} instead of ${f2(c.cfSlope.A)}. The diagram, not the fit, decides the counterfactual.` },
        { text: 'The good fit confirms the counterfactual predictions', misconception: 'better-fit-is-better-model', why: md`A posterior prediction plot checks the predictions for the states as observed. A model can fit well and still have the causal structure wrong.` },
        { text: 'Take each state\'s residual (Idaho\'s is large) as data and regress it on a new variable', misconception: 'residuals-are-data', why: md`A residual is not measured: it depends on uncertain parameters, and treating it as known throws that uncertainty away. Put the new variable in the same model instead.` },
        { text: 'One badly predicted state shows the model is useless', why: md`Every model fails somewhere. The useful question is how it fails, and a misfit like Idaho's points to a missing variable.` },
      ],
      hints: [md`Could a different causal diagram produce exactly the same predictions for these states?`],
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-counterfactual-plots',
      title: 'From memory',
      body: md`Without looking back: how do you draw a counterfactual plot from a fitted model and a causal diagram, and how does it differ from varying one predictor while holding the others fixed? What does a posterior prediction plot show, and what can it not show?`,
      model: md`
Pick the variable to set and a range of values, delete the arrows into it, and for each value and each posterior draw compute the other variables in causal order, with one regression per variable that has arrows into it.

Holding the other predictors fixed keeps only the direct path; letting them follow the diagram includes the paths through them, which is what a real intervention would do.

A posterior prediction plot puts observed against predicted values to check the fit and show which cases the model gets wrong. It cannot confirm the causal diagram, since different diagrams can predict the data equally well.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: c => md`
- A **counterfactual plot** simulates an intervention: set one variable, delete the arrows into it, and compute the rest in causal order for every posterior draw.
- Setting age at marriage moves divorce along both paths: slope ${f2(c.cfSlope.A)}. Setting the marriage rate barely moves it (${f2(c.cfSlope.M)}), although the raw slope is ${f2(c.raw.M.slope)}.
- Holding the other predictors fixed shows the direct path only, a world a real intervention may not produce.
- A **posterior prediction plot** shows where the model fails (Idaho) and the pull towards the mean. A good fit does not confirm the diagram, and residuals are not data.

Next: masked relationships, where two real associations hide each other.`,
    },
  ],
};
