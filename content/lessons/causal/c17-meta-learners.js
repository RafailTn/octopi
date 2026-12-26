import { md, fmt, pct } from '../../../app/runtime/md.js';

export default {
  id: 'c17-meta-learners',
  title: 'Heterogeneous effects: S- and T-learners',
  track: 'causal',
  minutes: 12,
  question: 'A course raises earnings on average. For whom does it pay off most, and how can a prediction model answer that when nobody is ever seen both with and without the course?',
  summary: 'Estimate how a treatment effect varies with unit characteristics using one model or two, and recognise how each design can mislead.',
  prereqs: ['c15-matching', 'c16-propensity-ipw'],
  sources: [{ book: 'molak', chapter: 9 }, { note: '09 - From Matching to Meta-Learners' }],
  misconceptions: {
    'additive-model-finds-heterogeneity': 'Expecting a model with no treatment interaction to show how an effect varies between units',
    's-learner-null-is-no-effect': 'Reading a zero from a regularised single model as evidence that the treatment does nothing',
    'cate-spread-is-real': 'Taking the spread of estimated unit-level effects for real variation in the effect',
    'randomised-so-no-noise': 'Thinking randomisation removes estimation noise as well as confounding',
    'more-data-per-model': 'Thinking that a model per arm sees more data than one model for everyone',
  },

  setup({ E }) {
    const C = E.causal, S = E.summary;
    const rmse = (a, b) => Math.sqrt(S.mean(a.map((v, i) => (v - b[i]) ** 2)));

    // A small regression tree used as a base learner (the book uses gradient-boosted trees).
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

    // Earnings world (in thousands): age confounds, Python proficiency modifies the effect.
    // effect of the course for a unit = a + b * proficiency.
    const world = (seed, n, a, b, { share = null, sdNoise = 2, sdTreated = null } = {}) => {
      const r = new E.RNG(seed), d = { age: [], prof: [], t: [], y: [], tau: [] };
      for (let i = 0; i < n; i++) {
        const age = r.normal(0, 1), prof = r.uniform(), u = r.uniform(), eps = r.normal(0, 1);
        const e = share ?? E.special.logistic(-0.8 * age);
        const t = u < e ? 1 : 0, tau = a + b * prof;
        d.age.push(age); d.prof.push(prof); d.t.push(t); d.tau.push(tau);
        d.y.push(50 + 4 * age + 2 * prof + t * tau + eps * (t && sdTreated ? sdTreated : sdNoise));
      }
      return d;
    };

    // Step 1: the joke.
    const ite = [5 - 3, 1 - 3], jokeAte = S.mean(ite);

    // World 1: strong heterogeneity, linear S-learner with and without interactions.
    const a1 = 2, b1 = 6, n1 = 2000;
    const d = world('c17-earn', n1, a1, b1), X = [d.age, d.prof];
    const ateTrue = S.mean(d.tau);
    const naive = C.naiveDifference(d.t, d.y);
    const sNo = C.sLearner(d.t, d.y, X, C.learners.linear, false), sYes = C.sLearner(d.t, d.y, X, C.learners.linear, true);
    const tLin = C.tLearner(d.t, d.y, X, C.learners.linear);
    const show = Array.from({ length: 250 }, (_, i) => i * 8);
    const scatter = {
      truth: show.map(i => d.tau[i]),
      no: show.map(i => sNo.cate[i]), yes: show.map(i => sYes.cate[i]),
    };
    const lin = {
      rmseNo: rmse(sNo.cate, d.tau), rmseYes: rmse(sYes.cate, d.tau), ateNo: sNo.ate, ateYes: sYes.ate,
      sdNo: S.sd(sNo.cate), sEqualsT: Math.max(...sYes.cate.map((v, i) => Math.abs(v - tLin.cate[i]))),
    };
    const cateMid = a1 + b1 * 0.5;

    // World 2: a small effect next to a strong predictor, tree base learner of limited depth.
    const a2 = 0.5, b2 = 1;
    const w = world('c17-small', 2000, a2, b2), Xw = [w.age, w.prof];
    const ateSmall = S.mean(w.tau);
    const depths = [1, 2, 3, 4, 5, 6, 7, 8, 9];
    const byDepth = depths.map(dp => {
      const s = C.sLearner(w.t, w.y, Xw, tree(dp, 10), false), tt = C.tLearner(w.t, w.y, Xw, tree(dp, 10));
      return { depth: dp, sAte: s.ate, zero: S.mean(s.cate.map(v => (v === 0 ? 1 : 0))), sRmse: rmse(s.cate, w.tau), tAte: tt.ate, tRmse: rmse(tt.cate, w.tau) };
    });
    const closeTol = 0.2;
    const firstClose = byDepth.find(r => Math.abs(r.sAte - ateSmall) < closeTol).depth;

    // World 3: the same effect for everyone, randomised, but the treated arm can be small.
    const effConst = 3, nC = 600, sdC = 4;
    const shares = [0.03, 0.05, 0.1, 0.2, 0.3, 0.5];
    const constRuns = shares.map(sh => {
      const c = world('c17-const-e', nC, effConst, 0, { share: sh, sdNoise: sdC }), Xc = [c.age, c.prof];
      const T = C.tLearner(c.t, c.y, Xc, C.learners.quadratic), Sx = C.sLearner(c.t, c.y, Xc, C.learners.quadratic, false);
      return { share: sh, nT: S.sum(c.t), prof: c.prof, cate: T.cate, spread: S.sd(T.cate), lo: S.min(T.cate), hi: S.max(T.cate), tAte: T.ate, sAte: Sx.ate, sSpread: S.sd(Sx.cate) };
    });
    const spreadTol = 1;
    const firstCalm = constRuns.find(r => r.spread < spreadTol).share;
    const noisy = (() => {
      const c = world('c17-const-e', nC, effConst, 0, { share: 0.5, sdNoise: sdC, sdTreated: 16 });
      return S.sd(C.tLearner(c.t, c.y, [c.age, c.prof], C.learners.quadratic).cate);
    })();

    // Fitted models with rounded coefficients, for the two by-hand practice steps.
    const r1 = v => Math.round(v * 10) / 10;
    const sFit = E.fit.olsCols([d.t, d.age, d.prof, d.t.map((v, i) => v * d.prof[i])], d.y).beta.map(r1);
    const armFit = g => { const ix = d.t.map((v, i) => (v === g ? i : -1)).filter(i => i >= 0); return E.fit.olsCols([ix.map(i => d.age[i]), ix.map(i => d.prof[i])], ix.map(i => d.y[i])).beta.map(r1); };
    const hand = { s: sFit, profS: 0.5, m1: armFit(1), m0: armFit(0), age: 1, prof: 0.8 };
    hand.sCate = hand.s[1] + hand.s[4] * hand.profS;
    const at = b => b[0] + b[1] * hand.age + b[2] * hand.prof;
    hand.mu1 = at(hand.m1); hand.mu0 = at(hand.m0); hand.tCate = hand.mu1 - hand.mu0; hand.truth = a1 + b1 * hand.prof;
    // The transfer case: an email experiment with a tiny treated arm (the numbers are premises of the question).
    const mail = { n: 5000, treated: 100, lo: -12, hi: 30 };

    return {
      hand, mail, nShow: show.length,
      ite, jokeAte, a1, b1, n1, ateTrue, naive, scatter, lin, cateMid, nTreated1: S.sum(d.t),
      a2, b2, ateSmall, byDepth, closeTol, firstClose, d3: byDepth[2],
      effConst, nC, sdC, shares, constRuns, spreadTol, firstCalm, noisy, balanced: constRuns[constRuns.length - 1], smallest: constRuns[0],
    };
  },

  claims: [
    c => c.jokeAte === 0,
    c => Math.abs(c.ateTrue - 5) < 0.15 && c.cateMid === 5,
    c => c.naive < c.ateTrue - 1.5,                                        // age confounds the raw comparison
    c => c.lin.sdNo < 1e-9,                                                // no interaction: one number for everyone
    c => Math.abs(c.lin.ateNo - c.ateTrue) < 0.4 && Math.abs(c.lin.ateYes - c.ateTrue) < 0.4,
    c => c.lin.rmseNo > 1.5 && c.lin.rmseYes < 0.4,
    c => c.lin.sEqualsT < 1e-6,                                            // fully interacted linear S = linear T
    c => Math.abs(c.ateSmall - 1) < 0.05,
    c => c.d3.depth === 3 && c.d3.zero === 1 && c.d3.sAte === 0,           // shallow tree never splits on treatment
    c => Math.abs(c.d3.tAte - c.ateSmall) < 0.15,                          // the T-learner cannot ignore it
    c => c.firstClose > 3 && c.byDepth.filter(r => r.depth < c.firstClose).every(r => Math.abs(r.sAte - c.ateSmall) >= c.closeTol),
    c => c.byDepth[8].zero > 0.2 && c.byDepth[8].sAte < c.ateSmall,        // still shrunk when deep
    c => c.byDepth[8].sRmse > c.byDepth[c.firstClose - 1].sRmse,           // deeper trees: noisier unit-level estimates
    c => c.constRuns[0].spread >= c.spreadTol && c.smallest.spread > 2.5 * c.balanced.spread,
    c => c.constRuns.every(r => r.sSpread < 1e-9),
    c => c.firstCalm > c.shares[0],
    c => c.noisy > 2 * c.balanced.spread,
    c => c.constRuns.every(r => r.lo > -6 && r.hi < 9),
    c => Math.abs(c.hand.sCate - (c.a1 + c.b1 * c.hand.profS)) < 0.5 && Math.abs(c.hand.tCate - c.hand.truth) < 0.6,   // the by-hand answers are near the truth
    c => c.hand.s.every(v => Math.abs(v) >= 0.1) && c.hand.m1.concat(c.hand.m0).every(v => Math.abs(v) >= 0.1),        // no coefficient prints as 0
    c => c.nShow === 250,
  ],

  steps: [
    {
      kind: 'read', phase: 'hook',
      title: 'An average can hide everything',
      body: c => md`
You tell the same joke to two people whose mood is 3. Rachel's mood goes to 5, Artem's to 1. The individual effects are $+${c.ite[0]}$ and $${c.ite[1]}$, so the average treatment effect (ATE) is **${c.jokeAte}**, although the joke moved both of them.

An individual effect cannot be observed: each person is seen under one treatment only. What can be estimated is the average effect among units that share characteristics $X$, the **conditional average treatment effect (CATE)**.

The running example is simulated: ${fmt(c.n1, 0)} people, some of whom took a course. Outcome: earnings, in thousands. Older people earn more and take the course less often, so age is a confounder. The course pays off more for people with higher Python proficiency (a score from 0 to 1):

$$\text{true effect} = ${c.a1} + ${c.b1} \times \text{proficiency}$$`,
    },
    {
      kind: 'predict', phase: 'hook',
      title: 'One model, treatment switched on and off',
      body: c => md`
Simulated data on ${fmt(c.n1, 0)} people: whether they took a course, their age, their Python proficiency (0 to 1) and their earnings. The true effect of the course on earnings is $${c.a1} + ${c.b1} \times \text{proficiency}$.

A simple recipe for estimating each person's effect: fit **one** model of earnings on the course, age and proficiency. Then, for each person, predict earnings with the course set to 1, predict again with it set to 0, and subtract.

Suppose the model is a plain linear regression, earnings ~ course + age + proficiency, with no other terms. What will the estimated effects look like across people?`,
      options: [
        { text: 'The same number for everyone', correct: true, why: md`Switching the course from 0 to 1 changes the prediction by the course coefficient, whatever the other features are.` },
        { text: 'They rise with proficiency, as the truth does', misconception: 'additive-model-finds-heterogeneity', why: md`This model has one coefficient for the course. It has no term that lets the course be worth more for some people.` },
        { text: 'They vary with age, because age is a confounder', misconception: 'additive-model-finds-heterogeneity', why: md`Age shifts the predicted earnings under both treatment values equally, so it cancels in the difference.` },
      ],
      reveal: md`Next you see every person's estimate against their true effect, and what it takes for the model to tell people apart.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'Let the model interact',
      body: c => md`
Each dot is one person (${c.nShow} of the ${fmt(c.n1, 0)} shown): the true effect of the course for them across, the estimate up. The estimate comes from one linear regression, by predicting with the course on and off. A perfect estimator puts every dot on the dashed line.

The switch adds the products course × age and course × proficiency to the regression.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          controls: [{ id: 'inter', label: 'include course × age and course × proficiency', type: 'toggle', value: false }],
          height: 320,
          view: s => {
            const ys = s.inter ? c.scatter.yes : c.scatter.no, r = s.inter ? c.lin.rmseYes : c.lin.rmseNo;
            return {
              x: [1.5, 8.5], y: [1.5, 8.5], xLabel: 'true effect (thousands)', yLabel: 'estimated effect',
              curves: [{ fn: x => x, color: 1, dash: true, label: 'perfect estimate' }],
              points: [{ xs: c.scatter.truth, ys, color: 0, r: 2.5, label: 'estimate for one person' }],
              readout: md`Typical error per person (root mean squared error): **${fmt(r, 2)}**. Average of the estimates: ${fmt(s.inter ? c.lin.ateYes : c.lin.ateNo, 2)} (true ATE ${fmt(c.ateTrue, 2)}).`,
              out: { rmse: r },
            };
          },
        },
      }),
      goal: 'Get the typical error per person below 0.5.',
      done: (c, w) => w.rmse < 0.5,
      solution: () => ({ inter: true }),
      feedback: {
        right: c => md`
Without the products, every person gets ${fmt(c.lin.ateNo, 2)}, the coefficient of the course: a fair estimate of the ATE (${fmt(c.ateTrue, 2)}), with age adjusted for, but a flat row of dots. With them the typical error falls from ${fmt(c.lin.rmseNo, 2)} to ${fmt(c.lin.rmseYes, 2)}.

The average barely moved. Both versions estimate the ATE about equally well, and only one sees who benefits. A raw comparison of course-takers with the rest gives ${fmt(c.naive, 2)}, because age confounds it.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'CATE and the S-learner',
      body: md`
The **CATE** is the effect averaged over units with characteristics $x$:

$$\tau(x) = E[Y \mid do(T{=}1), X{=}x] - E[Y \mid do(T{=}0), X{=}x]$$

The recipe you just used is the **S-learner** (S for single). Fit one model $\mu$ of the outcome on the covariates and the treatment. The model inside is the **base learner**. Then

$$\qa{\hat\tau(x)} = \mu(x, T{=}1) - \mu(x, T{=}0)$$

In the figure each dot is one [[a:estimate]] set against the [[b:true effect]] of that person.

A CATE is about how treatment **interacts** with characteristics, so the base learner must be able to represent interactions: by added product terms, or by its nature, as trees can.

Nothing about the assumptions is relaxed. $X$ must close every backdoor path (or the data be randomised), and there must be overlap.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          height: 300,
          view: () => ({
            x: [1.5, 8.5], y: [1.5, 8.5], xLabel: 'true effect (thousands)', yLabel: 'estimated effect',
            curves: [{ fn: x => x, color: 1, dash: true, label: 'true effect' }],
            points: [{ xs: c.scatter.truth, ys: c.scatter.yes, color: 0, r: 2.5, label: 'S-learner estimate' }],
          }),
        },
      }),
    },
    {
      kind: 'read', phase: 'name',
      title: 'The T-learner: two models',
      body: md`
To the S-learner the treatment is one feature among several, and a model may make little use of a feature. The **T-learner** (T for two) takes that choice away:

1. Split the data into treated and untreated units.
2. Fit $\mu_1$ on the treated units only and $\mu_0$ on the untreated units only.
3. For each unit, predict with both and subtract.

$$\hat\tau(x) = \mu_1(x) - \mu_0(x)$$

The treatment does not appear inside either model. It decides which model is asked.

With the DoWhy and EconML libraries the two designs differ in the method name and in how many base learners are passed (highlighted).`,
      widget: { type: 'code', params: { file: 'c17-meta-learners-econml.py', start: 1, highlight: [16, 20, 21, 29, 33, 34, 35, 36], caption: 'S- and T-learner through DoWhy (after chapter 9 of the book)' } },
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example: the treatment that was never used',
      body: c => md`
A new simulated world with the same variables, ${fmt(c.n1, 0)} people. The course now has a **small** effect, $${c.a2} + ${c.b2} \times \text{proficiency}$, about ${fmt(c.ateSmall, 1)} on average, while age moves earnings by 4 per standard deviation. An S-learner uses a regression tree limited to **3 levels** of splits. What does it estimate?`,
      lines: [
        md`**How a tree chooses.** At each split it takes whichever feature reduces the prediction error most.`,
        md`**What it chose.** Age explains far more of earnings than the course does. With only three levels the tree spends its splits elsewhere, and the course never appears in it.`,
        c => md`**Switch the course on and off.** A feature the tree does not use changes no prediction, so $\mu(x, T{=}1) - \mu(x, T{=}0) = 0$. In the simulation ${pct(c.d3.zero, 0)} of people get an estimated effect of exactly 0. The true ATE is ${fmt(c.ateSmall, 2)}.`,
        md`**Name the cause.** A limit on depth is a form of **regularisation**: it stops a model fitting small patterns, and a small effect is a small pattern. A penalised linear model can do the same by shrinking the treatment coefficient to zero. The bias is **towards zero**.`,
        c => md`**Two models instead.** A T-learner with the same 3-level trees gives an average effect of ${fmt(c.d3.tAte, 2)}.`,
      ],
      ask: md`Why can the T-learner not make the S-learner's mistake here?`,
      options: [
        { text: 'The treatment decides which of the two models is used, as if the first split of the tree were forced to be on the treatment', correct: true, why: md`Each model is fitted to one arm, so any difference in level between the arms ends up in the difference of the predictions. No regularisation inside a model can remove it.` },
        { text: 'Each of its models sees more data than the single model', misconception: 'more-data-per-model', why: md`Each sees less: one arm only. That is the T-learner's own weakness, which comes up below.` },
        { text: 'The S-learner showed that the effect is zero, and the T-learner is overfitting', misconception: 's-learner-null-is-no-effect', why: md`The zero says the tree never used the feature, not that the course does nothing. A null result from a regularised S-learner is weak evidence of no effect.` },
      ],
    },
    {
      kind: 'numeric', phase: 'practice', id: 's-learner-by-hand', support: true,
      title: 'An S-learner by hand',
      body: c => md`
An S-learner was fitted to simulated data on a course ($T$ = 1 or 0), age (in standard deviations from the mean) and Python proficiency (0 to 1). Its one model, with earnings in thousands:

$$\mu = ${c.hand.s[0]} + ${c.hand.s[1]}\,T + ${c.hand.s[2]}\,\text{age} + ${c.hand.s[3]}\,\text{prof} + ${c.hand.s[4]}\,T \times \text{prof}$$

The S-learner estimate is $\hat\tau(x) = \mu(x, T{=}1) - \mu(x, T{=}0)$.

What is the estimated effect of the course for a person with proficiency ${c.hand.profS}?`,
      answer: c => ({ value: c.hand.sCate, tol: 0.06 }),
      digits: 1,
      hints: [md`Every term without $T$ is the same in both predictions and cancels.`, c => md`What is left is $${c.hand.s[1]} + ${c.hand.s[4]} \times \text{prof}$.`],
      feedback: {
        right: c => md`$${c.hand.s[1]} + ${c.hand.s[4]} \times ${c.hand.profS} = ${fmt(c.hand.sCate, 1)}$. The intercept, age and proficiency terms cancel in the subtraction. Only the terms containing $T$ survive, and the product term is what lets the estimate depend on proficiency. The effect built into the simulation at this proficiency is ${fmt(c.a1 + c.b1 * c.hand.profS, 1)}.`,
        wrong: c => md`Set $T = 1$, then $T = 0$, and subtract: the terms without $T$ cancel, leaving $${c.hand.s[1]} + ${c.hand.s[4]} \times ${c.hand.profS}$.`,
      },
    },
    {
      kind: 'numeric', phase: 'practice', id: 't-learner-by-hand',
      title: 'A T-learner by hand',
      body: c => md`
A T-learner was fitted to simulated data on a course, with age in standard deviations from the mean, Python proficiency from 0 to 1 and earnings in thousands. Its two models:

$$\mu_1 = ${c.hand.m1[0]} + ${c.hand.m1[1]}\,\text{age} + ${c.hand.m1[2]}\,\text{prof}$$
$$\mu_0 = ${c.hand.m0[0]} + ${c.hand.m0[1]}\,\text{age} + ${c.hand.m0[2]}\,\text{prof}$$

$\mu_1$ was fitted to the people who took the course, $\mu_0$ to those who did not.

What is the estimated effect of the course for a person with age ${c.hand.age} and proficiency ${c.hand.prof}?`,
      answer: c => ({ value: c.hand.tCate, tol: 0.06 }),
      digits: 1,
      hints: [md`Predict this person's earnings with each model, then subtract the second from the first.`],
      feedback: {
        right: c => md`$\mu_1 = ${fmt(c.hand.mu1, 2)}$ and $\mu_0 = ${fmt(c.hand.mu0, 2)}$, so the estimate is ${fmt(c.hand.tCate, 1)}. The effect built into the simulation for this person is ${fmt(c.hand.truth, 1)}. Any term in which the two models differ, here mostly the proficiency coefficient, becomes part of the estimated effect.`,
        wrong: c => md`$\mu_1 = ${c.hand.m1[0]} + ${c.hand.m1[1]} \times ${c.hand.age} + ${c.hand.m1[2]} \times ${c.hand.prof}$, likewise $\mu_0$, and the estimate is $\mu_1 - \mu_0$.`,
      },
    },
    {
      kind: 'interact', phase: 'practice', id: 'depth-needed',
      title: 'Deeper trees',
      body: c => md`
Simulated data in which a course has a small effect on earnings (true ATE ${fmt(c.ateSmall, 2)}, the dashed line) next to a strong effect of age. An S-learner with a regression tree of 3 levels never splits on the course and estimates exactly 0.

The solid line is the S-learner's average effect as the tree is allowed more levels.

**Find the shallowest depth at which the estimated average effect is within ${c.closeTol} of the truth.**`,
      widget: c => ({
        type: 'fnplot',
        params: {
          controls: [{ id: 'depth', label: 'tree depth', min: 1, max: 9, step: 1, value: 3 }],
          height: 280,
          view: s => {
            const r = c.byDepth[s.depth - 1];
            return {
              x: [0.5, 9.5], y: [-0.2, 1.4], xLabel: 'tree depth', yLabel: 'estimated average effect',
              curves: [{ x: c.byDepth.map(q => q.depth), y: c.byDepth.map(q => q.sAte), color: 0 }],
              points: [{ xs: c.byDepth.map(q => q.depth), ys: c.byDepth.map(q => q.sAte), color: 0, r: 3 }, { xs: [r.depth], ys: [r.sAte], color: 0, r: 7 }],
              hlines: [{ y: c.ateSmall, label: 'true ATE', dash: true }],
              readout: md`Depth **${r.depth}**: estimated average effect ${fmt(r.sAte, 2)}. People given an effect of exactly zero: ${pct(r.zero, 0)}. Typical error per person: ${fmt(r.sRmse, 2)}.`,
              out: { ate: r.sAte, err: Math.abs(r.sAte - c.ateSmall) },
            };
          },
        },
      }),
      check: (c, w) => (w.err >= c.closeTol ? { ok: false, msg: md`At depth ${w.depth} the estimate is ${fmt(w.ate, 2)}, which is ${fmt(w.err, 2)} away from ${fmt(c.ateSmall, 2)}.` } : w.depth > c.firstClose ? { ok: false, msg: md`Close enough, but a shallower tree already gets within ${c.closeTol}.` } : true),
      solution: c => ({ depth: c.firstClose }),
      hints: [md`Step the depth up from 3 and read the estimate under the plot.`],
      feedback: {
        right: c => md`
It takes ${c.firstClose} levels before the average is close, and even at depth 9 the estimate (${fmt(c.byDepth[8].sAte, 2)}) is below the truth, with ${pct(c.byDepth[8].zero, 0)} of people still at exactly zero: in those branches the tree never split on the course.

Depth is not free either. The typical error per person is ${fmt(c.byDepth[c.firstClose - 1].sRmse, 2)} at depth ${c.firstClose} and ${fmt(c.byDepth[8].sRmse, 2)} at depth 9, because deep trees fit noise. Forcing depth is a heuristic. The T-learner is the structural fix.`,
        wrong: md`Read the estimate under the plot at each depth.`,
      },
    },
    {
      kind: 'interact', phase: 'practice', id: 'false-heterogeneity',
      title: 'Heterogeneity that is not there',
      body: c => md`
A simulated experiment: ${c.nC} people, a course assigned **at random**, worth **exactly ${c.effConst}** to everyone (dashed line). There is no heterogeneity at all.

A T-learner fits one flexible curve (quadratic in age and proficiency) to each arm. Each dot is one person's estimated effect, against their proficiency. The selector sets what share of the ${c.nC} people was treated.

**Find the smallest treated share at which the standard deviation of the estimates is below ${c.spreadTol}.**`,
      widget: c => ({
        type: 'fnplot',
        params: {
          controls: [{ id: 'share', label: 'share treated', options: c.shares.map(s => pct(s, 0)), value: pct(c.shares[0], 0) }],
          height: 300,
          view: s => {
            const r = c.constRuns.find(q => pct(q.share, 0) === s.share);
            return {
              x: [0, 1], y: [-6, 9], xLabel: 'Python proficiency', yLabel: 'estimated effect',
              points: [{ xs: r.prof, ys: r.cate, color: 0, r: 2, label: 'T-learner estimate' }],
              hlines: [{ y: c.effConst, label: 'true effect', dash: true }],
              readout: md`**${r.nT}** treated of ${c.nC}. Standard deviation of the estimated effects: **${fmt(r.spread, 2)}** (truth: 0). Their mean: ${fmt(r.tAte, 2)}.`,
              out: { spread: r.spread, shareNum: r.share },
            };
          },
        },
      }),
      check: (c, w) => (w.spread >= c.spreadTol ? { ok: false, msg: md`The standard deviation is ${fmt(w.spread, 2)}. The treated arm is still too small.` } : w.shareNum > c.firstCalm ? { ok: false, msg: md`That works, but a smaller share already gets below ${c.spreadTol}.` } : true),
      solution: c => ({ share: pct(c.firstCalm, 0) }),
      hints: [md`Step the share up one option at a time and read the standard deviation under the plot.`],
      feedback: {
        right: c => md`
With ${c.smallest.nT} treated the estimates range from ${fmt(c.smallest.lo, 1)} to ${fmt(c.smallest.hi, 1)} (standard deviation ${fmt(c.smallest.spread, 2)}) although the true spread is 0. At ${pct(c.firstCalm, 0)} treated it drops below ${c.spreadTol}, and with balanced arms it is ${fmt(c.balanced.spread, 2)}: smaller, and still not 0.

The two models share no information. The model of the small arm is fitted to a few noisy points, its wiggles are not matched by the other model, and they survive the subtraction. Randomisation removes confounding, not this noise. Noise in one arm does the same: with balanced arms but treated outcomes four times noisier, the spread goes from ${fmt(c.balanced.spread, 2)} to ${fmt(c.noisy, 2)}. An S-learner without interactions returns one number here (${fmt(c.smallest.sAte, 2)} with ${c.smallest.nT} treated).`,
        wrong: md`Read the standard deviation under the plot.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 's-or-t',
      title: 'Which design first?',
      body: md`
You expect a treatment effect that is **small** compared with the influence of the other features. You have plenty of data and the two arms are about the same size. The base learner is a regularised tree model.

Which design is the safer first choice, and why?`,
      options: [
        { text: 'T-learner: a regularised single model may never use the treatment feature', correct: true, why: md`A small effect is exactly what a regularised S-learner drops. With large, balanced arms the T-learner's extra variance is affordable.` },
        { text: 'S-learner: it uses all the data in one model, so it is always at least as good', misconception: 's-learner-null-is-no-effect', why: md`It is more data-efficient, but it can shrink a small effect to zero. Efficiency does not help if the feature is never used.` },
        { text: 'Either: with enough data both give the same CATE', misconception: 'slip', why: md`More data does not by itself remove the pull towards zero. A tree of fixed depth can go on ignoring a weak feature however many rows it sees.` },
      ],
      hints: [md`Which failure is triggered by a small effect: ignoring the treatment, or noise from a starved arm?`],
    },
    {
      kind: 'choice', phase: 'transfer', id: 'email-spread',
      title: 'An email experiment',
      body: c => md`
A shop sends a discount email to ${c.mail.treated} customers chosen at random out of ${fmt(c.mail.n, 0)} and records what each customer spends. An analyst fits a T-learner with flexible models and gets estimated effects per customer ranging from ${c.mail.lo} to +${c.mail.hi} euros. She concludes: "the email puts many customers off, and we should stop sending it to those with negative estimates."

What should be checked before acting on this?`,
      options: [
        { text: c => `Whether the spread is an artefact: the treated-arm model rests on ${c.mail.treated} customers, and its errors pass straight into every estimate`, correct: true, why: md`A T-learner turns any difference between its two fitted models into apparent heterogeneity. With a tiny arm, compare against a design that shares information between arms, or check whether the estimated differences hold up in fresh data.` },
        { text: 'Nothing: the email was randomised, so the per-customer estimates are trustworthy', misconception: 'randomised-so-no-noise', why: md`Randomisation makes the two arms comparable. It does not make a flexible model fitted to a small arm precise.` },
        { text: 'Nothing: estimates that differ this much between customers prove the effect varies', misconception: 'cate-spread-is-real', why: md`The same spread appears when every customer has the same effect and one arm is small. Spread in the estimates is not spread in the effect.` },
        { text: 'Whether the average of the estimates is zero, since then the email does nothing', misconception: 'ate-is-individual', why: md`An average of zero is compatible with real effects of opposite sign, as with the joke. It says nothing about which customers respond.` },
      ],
      hints: [md`How many customers was each of the two models fitted to?`],
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-s-t-learners',
      title: 'From memory',
      body: md`Without looking back: what is a CATE, how do the S-learner and the T-learner each estimate it, and what is the characteristic way each one goes wrong?`,
      model: md`
The CATE is the average treatment effect among units with given characteristics $x$.

The S-learner fits one model of the outcome on covariates and treatment, predicts with treatment set to 1 and to 0, and subtracts. It needs a base learner that can represent interactions, and when regularisation lets the model ignore the treatment its estimates are pulled towards zero.

The T-learner fits one model to each arm and subtracts their predictions. The treatment cannot be ignored, but each model sees less data, and whatever the two models get wrong differently shows up as heterogeneity that is not there, most of all when one arm is small or noisy.

Both still need the covariates to close the backdoor paths, and overlap.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: md`
- The **CATE** is the average effect among units with given characteristics. An ATE can be zero while every unit is affected.
- **S-learner:** one model with treatment as a feature; predict with treatment on and off; subtract. It is data-efficient, needs a base learner that can represent interactions, and is biased **towards zero** when regularisation lets the model ignore the treatment.
- **T-learner:** one model per arm; subtract the predictions. The treatment cannot be ignored, but each model sees less data, and differences in how the two models err appear as **heterogeneity that is not there**, most of all when one arm is small or noisy.
- With a fully interacted linear regression the two give identical estimates (checked on the earnings data).
- Neither relaxes the causal assumptions: $X$ must close the backdoor paths and there must be overlap.

Next: the X-learner, which is built for the case of one small arm.`,
    },
  ],
};
