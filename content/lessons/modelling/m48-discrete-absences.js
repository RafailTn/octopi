import { md, fmt, pct } from '../../../app/runtime/md.js';

export default {
  id: 'm48-discrete-absences',
  title: 'Discrete absences and categorical errors',
  track: 'modelling',
  minutes: 14,
  question: 'In some rows you do not know whether a yes-or-no variable is true. Hamiltonian Monte Carlo needs continuous coordinates. How can the model use those rows?',
  summary: 'Sum an unknown yes-or-no variable out of a likelihood, recover the probability of each unknown afterwards with Bayes\' rule, and carry the same idea over to categories that were recorded with error.',
  prereqs: ['m36-zero-inflation', 'm42-measurement-missing', 'm05-quap'],
  sources: [
    { book: 'sr', chapter: 15, section: '15.3' },
    { note: '15 - Missing Data and Other Opportunities' },
  ],
  misconceptions: {
    'drop-unknown-free': 'Thinking that dropping rows whose discrete state is unknown costs nothing',
    'pick-likelier-state': 'Filling an unknown discrete state with its more probable value and then treating it as observed',
    'weights-multiply': 'Multiplying the two weighted states together, where the likelihood adds them',
    'posterior-prob-is-label': 'Reading a posterior probability of presence as a certain label',
  },

  setup({ E }) {
    const S = E.summary, lp = E.fit.lp, lg = E.special.logistic, LSE = E.special.logSumExp;
    // A simulated stand-in: 200 meadows. Bees visiting during a 10-minute watch are counted. A rare orchid
    // is present in some meadows and raises the visit rate. Whether it is present is known for 60% of meadows.
    const N = 200, truth = { a: 1.0, b: 0.7, k: 0.4, pUnknown: 0.4 };
    const r = new E.RNG('m48-meadows');
    const C = [], Y = [], U = [];
    for (let i = 0; i < N; i++) {
      const c = r.bernoulli(truth.k) ? 1 : 0;
      C.push(c); Y.push(r.poisson(Math.exp(truth.a + truth.b * c))); U.push(r.bernoulli(truth.pUnknown) ? 1 : 0);
    }
    const all = [...Array(N).keys()], known = all.filter(i => !U[i]), unk = all.filter(i => U[i]);
    const nUnk = unk.length;

    // Log posterior on (a, b, logit k). Priors: a ~ N(0,1), b ~ N(0,1), logit k ~ N(0,1.5) (a simplification of the book's Beta prior on k).
    const lpost = (idx, how) => ([A, B, LK]) => {
      let s = lp.normal(A, 0, 1) + lp.normal(B, 0, 1) + lp.normal(LK, 0, 1.5);
      const k = lg(LK), l0lk = Math.log(1 - k), l1lk = Math.log(k);
      for (const i of idx) {
        const t0 = l0lk + lp.poissonLog(Y[i], A), t1 = l1lk + lp.poissonLog(Y[i], A + B);
        if (how === 'marginal' && U[i]) s += LSE([t0, t1]);
        else if (how === 'hard') s += C[i] ? t1 : t0;       // C holds the state to use
        else s += C[i] ? t1 : t0;
      }
      return s;
    };
    const fit = f => E.fit.quap(f, [0, 0, 0], ['a', 'b', 'lk']);
    const marg = fit(lpost(all, 'marginal')), drop = fit(lpost(known, 'marginal')), oracle = fit(lpost(all, 'oracle'));
    const pars = q => ({ a: q.coef.a, b: q.coef.b, k: lg(q.coef.lk), sa: q.se[0], sb: q.se[1] });
    const M = pars(marg), Dr = pars(drop), Or = pars(oracle);

    // Posterior probability that the orchid is present in each unknown meadow: Bayes' rule on every posterior draw, then averaged.
    const draws = marg.sample(1500, 'm48-post');
    const postC = i => {
      let t = 0;
      for (const d of draws) {
        const k = lg(d.lk), t0 = Math.log(1 - k) + lp.poissonLog(Y[i], d.a), t1 = Math.log(k) + lp.poissonLog(Y[i], d.a + d.b);
        t += Math.exp(t1 - LSE([t0, t1]));
      }
      return t / draws.length;
    };
    const pUnk = unk.map(postC);
    const expectedUnk = S.sum(pUnk), trueUnk = S.sum(unk.map(i => C[i]));

    // The tempting shortcut: give every unknown meadow its more probable state, then fit as if observed.
    const Chard = C.map((c, i) => (U[i] ? (postC(i) > 0.5 ? 1 : 0) : c));
    const hardLp = ([A, B, LK]) => {
      let s = lp.normal(A, 0, 1) + lp.normal(B, 0, 1) + lp.normal(LK, 0, 1.5);
      const k = lg(LK);
      for (let i = 0; i < N; i++) s += (Chard[i] ? Math.log(k) : Math.log(1 - k)) + lp.poissonLog(Y[i], A + B * Chard[i]);
      return s;
    };
    const H = pars(fit(hardLp));

    const z89 = E.dist.normal(0, 1).quantile(0.945);
    const rows = [
      { label: 'drop the unknown meadows', b: Dr.b, sb: Dr.sb },
      { label: 'sum the unknown out', b: M.b, sb: M.sb },
      { label: 'state known in every meadow', b: Or.b, sb: Or.sb },
    ];
    const rowsHard = [rows[1], { label: 'unknown set to likelier state', b: H.b, sb: H.sb }, rows[2]];

    // Plug-in values for the hand calculations: rounded fitted values, used consistently.
    const lam0 = Math.round(Math.exp(M.a) * 10) / 10, lam1 = Math.round(Math.exp(M.a + M.b) * 10) / 10, kR = Math.round(M.k * 100) / 100;
    const pmf = (y, lam) => Math.exp(lp.poisson(y, lam));
    const bayes = (y, k = kR) => k * pmf(y, lam1) / (k * pmf(y, lam1) + (1 - k) * pmf(y, lam0));
    const yEx = 6, yPr = 3, yTr = 5, kiTr = 0.8;
    const cross = (k = kR) => { let y = 0; while (bayes(y, k) <= 0.5) y++; return y; };
    const exLine = {
      f1: pmf(yEx, lam1), f0: pmf(yEx, lam0),
      w1: kR * pmf(yEx, lam1), w0: (1 - kR) * pmf(yEx, lam0),
      post: bayes(yEx),
    };
    const pr = { f1: pmf(yPr, lam1), f0: pmf(yPr, lam0), post: bayes(yPr) };
    const tr = { f1: pmf(yTr, lam1), f0: pmf(yTr, lam0) };
    tr.lik = kiTr * tr.f1 + (1 - kiTr) * tr.f0;
    tr.likWrongK = kR * tr.f1 + (1 - kR) * tr.f0;
    tr.likHard = tr.f1;
    const yPostHi = 9;

    const nKnown = known.length, nPres = known.filter(i => C[i]).length;
    const mean = idx => S.mean(idx.map(i => Y[i]));
    const summary = {
      nKnown, nPres, nAbs: nKnown - nPres, mPres: mean(known.filter(i => C[i])), mAbs: mean(known.filter(i => !C[i])), mUnk: mean(unk),
    };

    return {
      N, truth, nUnk, nKnown, summary, M, Dr, Or, H, z89, rows, rowsHard, pUnk, expectedUnk, trueUnk,
      lam0, lam1, kR, pmf, bayes, cross, yEx, yPr, yTr, kiTr, exLine, pr, tr, yPostHi, postHi: bayes(yPostHi),
      lamFit: [Math.exp(M.a), Math.exp(M.a + M.b)],
    };
  },

  claims: [
    c => c.N === 200 && c.nUnk > 50 && c.nUnk < 100,
    c => c.summary.mPres > c.summary.mAbs && c.summary.mUnk > c.summary.mAbs && c.summary.mUnk < c.summary.mPres,
    c => Math.abs(c.M.b - c.truth.b) < 0.2 && Math.abs(c.M.k - c.truth.k) < 0.1 && Math.abs(c.M.a - c.truth.a) < 0.2,
    c => c.M.sb < c.Dr.sb && c.Or.sb <= c.M.sb + 1e-9,                       // summing out uses every meadow: tighter than dropping, no tighter than knowing
    c => Math.abs(c.Dr.b - c.truth.b) < 0.25,                                 // dropping unknown meadows is unbiased here: they are missing at random
    c => c.H.b > c.M.b && c.H.sb < c.M.sb,                                    // hard imputation: biased upwards and too confident
    c => Math.abs(c.lam0 - c.lamFit[0]) < 0.05 && Math.abs(c.lam1 - c.lamFit[1]) < 0.05,
    c => c.exLine.post > 0.5 && c.pr.post < 0.5,
    c => Math.abs(c.exLine.post - c.exLine.w1 / (c.exLine.w1 + c.exLine.w0)) < 1e-12,
    c => c.bayes(c.yPostHi) > 0.8 && c.bayes(0) < 0.4,
    c => c.cross() > 2 && c.cross(0.4) === c.cross() && c.bayes(2) < 0.5,    // explore start (count 2) fails the goal
    c => Math.abs(c.expectedUnk - c.trueUnk) < 5,
    c => c.tr.lik > Math.min(c.tr.f0, c.tr.f1) && c.tr.lik < Math.max(c.tr.f0, c.tr.f1) && Math.abs(c.tr.lik - c.tr.likWrongK) > 0.005,
  ],

  steps: [
    {
      kind: 'read', phase: 'hook',
      title: 'Meadows with and without a label',
      body: c => md`
A survey counts the bees that visit each of **${c.N} meadows** during a ten-minute watch. A rare orchid grows in some meadows and attracts extra visits. Whether the orchid is present was checked in only **${c.nKnown}** meadows, so in **${c.nUnk}** meadows you have a bee count and no label.

*This lesson uses simulated data, labelled as such: the meadows are made up, and the true values are known only to the simulation.*

Among the labelled meadows the mean count is **${fmt(c.summary.mPres, 1)}** where the orchid is present (${c.summary.nPres} meadows) and **${fmt(c.summary.mAbs, 1)}** where it is absent (${c.summary.nAbs} meadows). The unlabelled meadows average ${fmt(c.summary.mUnk, 1)}, between the two.

You want the effect of the orchid on visits, and you want to use every meadow.`,
    },
    {
      kind: 'predict', phase: 'hook',
      title: 'A count of nine, no label',
      body: c => md`
About ${pct(c.M.k, 0)} of the meadows have the orchid. A meadow with no label has **${c.yPostHi}** bee visits, which is high for a meadow without the orchid and ordinary for one with it.

How likely is the orchid to be there?`,
      options: [
        { text: 'More likely than the overall share, but short of certain', correct: true, why: md`Nine visits are more probable under "present", which pushes the odds up from the overall share. Absent meadows can still reach nine, so it is not certain.` },
        { text: 'Exactly the overall share: the count says nothing about the orchid', why: md`The count does carry information. That is the whole reason visits depend on the orchid.` },
        { text: 'Certain: such a high count can only happen with the orchid', why: md`Counts overlap. An absent meadow with a high rate by chance can reach nine.` },
      ],
      reveal: c => md`With the fitted values the probability is **${pct(c.postHi, 0)}**. Over the next steps you will see where that number comes from and how the model uses it.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'Weigh the two states',
      body: c => md`
Each bar shows how much weight a given count gets from one state: the share of meadows in that state times how likely the state makes that count. The legend names the two sets of bars: meadows **with** the orchid and meadows **without** it.

At the chosen count, the taller bar is the better explanation. Move the count and the share of meadows with the orchid, and read the probability of the orchid under the plot.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          controls: [
            { id: 'y', label: 'bee count in this meadow', min: 0, max: 14, step: 1, value: 2 },
            { id: 'k', label: 'share of meadows with the orchid', min: 0.05, max: 0.95, step: 0.05, value: 0.4 },
          ],
          xLabel: 'bee visits in ten minutes', yLabel: 'share of meadows × probability of the count',
          view: s => {
            const xs = Array.from({ length: 15 }, (_, i) => i);
            const h1 = xs.map(y => s.k * c.pmf(y, c.lam1)), h0 = xs.map(y => (1 - s.k) * c.pmf(y, c.lam0));
            return {
              x: [-0.7, 14.7], y: [0, 0.25],
              bars: [{ xs: xs.map(v => v - 0.2), hs: h0, width: 0.38, color: 1 }, { xs: xs.map(v => v + 0.2), hs: h1, width: 0.38, color: 0 }],
              vlines: [{ x: s.y, label: 'this meadow' }],
              legend: [{ label: 'orchid absent', color: 1, kind: 'box' }, { label: 'orchid present', color: 0, kind: 'box' }],
              readout: md`At a count of ${s.y} the bars are ${fmt(h0[s.y], 3)} (absent) and ${fmt(h1[s.y], 3)} (present). Probability of the orchid: **${pct(h1[s.y] / (h1[s.y] + h0[s.y]), 0)}**.`,
              out: { post: h1[s.y] / (h1[s.y] + h0[s.y]) },
            };
          },
        },
      }),
      goal: 'Set the count so that the orchid is more likely present than absent.',
      done: (c, w) => w.post > 0.5,
      solution: c => ({ y: c.cross() }),
      feedback: {
        right: c => md`With about ${pct(c.kR, 0)} of meadows having the orchid, a count of ${c.cross()} is the first at which the orchid is more likely than not. Lower the share of meadows with the orchid and the crossing moves up, because the absent state then needs more evidence against it.

The probability is a ratio of two weights: the present weight over the sum of both. The sum of both is what a likelihood needs for a meadow whose state is unknown.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'Sum the unknown out',
      body: c => md`
Write $C_i$ for the state of meadow $i$ (1 if the orchid is present), $k$ for the share of meadows with it, $N_i$ for the bee count, and $\lambda_0, \lambda_1$ for the visit rates without and with the orchid.

A gradient-based sampler such as HMC cannot move a parameter that only takes the values 0 and 1. So you never make $C_i$ a parameter. For a meadow whose state is unknown, you **marginalise** it out: average the likelihood over both states, weighted by how common each is:

$$\Pr(N_i) = \qa{k}\,\qb{\Pr(N_i \mid \lambda_1)} + (1 - k)\,\qc{\Pr(N_i \mid \lambda_0)}$$

Here [[a:$k$]] is the share of meadows with the orchid, [[b:the first likelihood]] is the probability of the count if the orchid is present, and [[c:the second]] if it is absent.`,
    },
    {
      kind: 'read', phase: 'name',
      title: 'Known rows, and recovering the unknown',
      body: c => md`
On the log scale the sum is a **log-sum-exp** of two terms, which is the numerically stable way to add probabilities that may be tiny. A meadow whose state is known contributes one term, with its own state and a factor for the state itself, $\Pr(C_i)\Pr(N_i \mid C_i)$. Because $C_i$ is gone from the model, the remaining parameters ($a$ and $b$, which set the two rates, and $k$, the share) form a smooth surface that the quadratic approximation or HMC can handle.

Afterwards you can still recover $\Pr(C_i = 1 \mid N_i)$ for each unknown meadow, by Bayes' rule, using the same two terms.`,
    },
    {
      kind: 'choice', phase: 'name', id: 'summing-out-gain',
      title: 'What summing out gains',
      body: c => md`
The figure compares estimates of the orchid effect $b$ (on the log scale of the visit rate) with their 89% intervals. The dashed line is the value the simulation used. There are ${c.N} meadows, and the orchid state is known in ${c.nKnown} of them.

- **Drop the unknown meadows:** fit only the ${c.nKnown} labelled ones.
- **Sum the unknown out:** use all ${c.N}, as in the last two steps.
- **State known in every meadow:** the complete-label fit, not available in practice.

The unlabelled meadows are missing at random here. How do the first two compare?`,
      widget: c => ({
        type: 'fnplot',
        params: {
          height: 260, yTicks: [], grid: false,
          view: () => ({
            x: [0.3, 1.1], y: [-0.6, 2.6], xLabel: 'effect of the orchid on log visit rate, b (89% interval)',
            yCats: ['drop unknown', 'sum out', 'all known'],
            intervals: c.rows.map((r, i) => ({ y: i, lo: r.b - c.z89 * r.sb, hi: r.b + c.z89 * r.sb, mid: r.b, color: i === 1 ? 0 : 1 })),
            vlines: [{ x: c.truth.b, dash: true, label: 'value used in the simulation' }],
          }),
        },
      }),
      options: c => [
        { text: `Both are centred near the true value, but summing out is tighter: its interval is ${pct(1 - c.M.sb / c.Dr.sb, 0)} narrower, because it uses the counts from all ${c.N} meadows`, correct: true, why: md`With labels missing at random, dropping rows does not bias the estimate, but it throws away ${c.nUnk} counts that still carry information about the orchid. Summing out keeps them, without inventing labels.` },
        { text: 'Dropping the unknown meadows costs nothing, so the two intervals are the same', misconception: 'drop-unknown-free', why: md`Dropping them is unbiased here, but a smaller sample gives a wider interval, as the figure shows.` },
        { text: 'Summing out beats even the complete-label fit, because it uses more information', why: c => md`It cannot: the complete-label fit knows everything summing out knows, plus the labels. Its interval (${fmt(2 * c.z89 * c.Or.sb, 2)} wide) is no wider than that of summing out (${fmt(2 * c.z89 * c.M.sb, 2)}).` },
      ],
      hints: [md`Compare the widths of the intervals, and ask what dropping rows throws away.`],
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example: probability of the orchid',
      body: c => md`
Use rounded fitted values: visit rate **${c.lam0}** without the orchid, **${c.lam1}** with it, and the orchid present in a share **${c.kR}** of meadows. An unlabelled meadow has **${c.yEx}** bee visits. What is the probability that the orchid is present?`,
      lines: [
        c => md`If present: $\Pr(${c.yEx} \mid \lambda_1 = ${c.lam1}) = ${fmt(c.exLine.f1, 3)}$. If absent: $\Pr(${c.yEx} \mid \lambda_0 = ${c.lam0}) = ${fmt(c.exLine.f0, 3)}$.`,
        c => md`Weight each by how common the state is: present $${c.kR} \times ${fmt(c.exLine.f1, 3)} = ${fmt(c.exLine.w1, 4)}$, absent $${fmt(1 - c.kR, 2)} \times ${fmt(c.exLine.f0, 3)} = ${fmt(c.exLine.w0, 4)}$.`,
        c => md`The two weights add to the marginal probability of the count, $${fmt(c.exLine.w1 + c.exLine.w0, 4)}$. This is the term this meadow adds to the likelihood.`,
        c => md`Bayes' rule divides the present weight by that sum: $${fmt(c.exLine.w1, 4)} / ${fmt(c.exLine.w1 + c.exLine.w0, 4)} = ${fmt(c.exLine.post, 2)}$.`,
      ],
      ask: md`Why does the likelihood of this meadow add the two weighted terms, instead of using the larger one?`,
      options: [
        { text: 'The state is unknown, so either state could have produced the count, and each contributes in proportion to how common it is and how well it explains the count', correct: true, why: md`The probability of an outcome is the sum over every way it can happen. Choosing the larger term would act as if the state were known.` },
        { text: 'The larger term is usually close to the sum, so it makes no practical difference', misconception: 'pick-likelier-state', why: md`Often it differs: when the two terms are close, as here, using one throws away a large part of the probability.` },
        { text: 'Adding is only needed because the sampler cannot handle a maximum', misconception: 'slip', why: md`The reason is probability, not software. The sum is the correct marginal probability whatever sampler is used.` },
      ],
    },
    {
      kind: 'numeric', phase: 'practice', id: 'bayes-unknown-state', support: true,
      body: c => md`
Same recipe, another meadow. The visit rate is ${c.lam0} without the orchid and ${c.lam1} with it, and the orchid is present in a share ${c.kR} of meadows. A meadow with **${c.yPr}** visits has probability ${fmt(c.pr.f1, 3)} under "present" and ${fmt(c.pr.f0, 3)} under "absent".

$$\Pr(C = 1 \mid N) = \frac{k \Pr(N \mid \lambda_1)}{k \Pr(N \mid \lambda_1) + (1-k)\Pr(N \mid \lambda_0)}$$

What is the probability that the orchid is present?`,
      answer: c => ({ value: c.pr.post, tol: 0.01 }),
      digits: 3,
      hints: [c => md`Present weight: ${c.kR} × ${fmt(c.pr.f1, 3)}. Absent weight: ${fmt(1 - c.kR, 2)} × ${fmt(c.pr.f0, 3)}.`],
      feedback: {
        right: c => md`${fmt(c.pr.post, 3)}. A count of ${c.yPr} is typical of an absent meadow, so the orchid stays less likely than not.`,
        wrong: c => md`Divide the present weight $${c.kR} \times ${fmt(c.pr.f1, 3)}$ by the sum of both weights, $${c.kR} \times ${fmt(c.pr.f1, 3)} + ${fmt(1 - c.kR, 2)} \times ${fmt(c.pr.f0, 3)}$. The result is ${fmt(c.pr.post, 3)}.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'logsumexp-term',
      body: c => md`
A meadow has an unknown orchid state and a bee count of ${c.yEx}. Let $f_1 = \Pr(${c.yEx} \mid \lambda_1)$ and $f_0 = \Pr(${c.yEx} \mid \lambda_0)$, and let $k$ be the share of meadows with the orchid.

Which expression is this meadow's contribution to the log-likelihood?`,
      options: [
        { text: '$\\log\\left[k f_1 + (1-k) f_0\\right]$, computed as a log-sum-exp of $\\log k + \\log f_1$ and $\\log(1-k) + \\log f_0$', correct: true, why: md`The probability of the count is the sum over states of the state's probability times the count's probability given the state. The log-sum-exp is that sum computed stably.` },
        { text: '$\\log k + \\log f_1 + \\log(1-k) + \\log f_0$', misconception: 'weights-multiply', why: md`This multiplies the two states together, as if the meadow were both with and without the orchid. They are alternatives, so their probabilities add.` },
        { text: '$\\max\\left(\\log k + \\log f_1,\\ \\log(1-k) + \\log f_0\\right)$', misconception: 'pick-likelier-state', why: md`Taking the larger term pretends the likelier state is the true one. The other state still has probability, and the sum keeps it.` },
      ],
      hints: [md`The two states are alternative explanations of the same count.`],
    },
    {
      kind: 'choice', phase: 'practice', id: 'read-posterior-probability',
      body: c => md`
After fitting, the model gives an unlabelled meadow with ${c.yPostHi} visits a probability of the orchid of ${pct(c.postHi, 0)}, using the fitted values (${c.lam0} and ${c.lam1} visits per watch, orchid in a share ${c.kR} of meadows).

Which statement is correct?`,
      options: c => [
        { text: `Among meadows with this count and these fitted values, about ${pct(c.postHi, 0)} would have the orchid, conditional on the model being right`, correct: true, why: md`The number is a probability given the data and the model. It states how often a meadow like this one would have the orchid, not what this meadow has.` },
        { text: c.postHi > 0.5 ? `This meadow has the orchid, and the ${pct(c.postHi, 0)} reflects only rounding` : 'This meadow has the orchid', misconception: 'posterior-prob-is-label', why: md`The probability is not a rounded label. Treating it as certain discards the share of such meadows that do not have the orchid.` },
        { text: 'The orchid effect on visits is 80% of its full size in this meadow', why: md`The probability is about whether the orchid is present, a yes-or-no state, not about how large an effect it has.` },
      ],
      hints: [md`Is the quantity a yes-or-no state or a size?`],
    },
    {
      kind: 'numeric', phase: 'transfer', id: 'per-row-weights',
      title: 'A recorded category with error',
      body: c => md`
The same idea handles a category that was **recorded with error**. Suppose a field assistant did not check every meadow properly, but gave each one a probability $k_i$ that the orchid is present: 1 if certain, 0 if certain it is absent, 0.8 for "probably present". The mixture weights for meadow $i$ become $k_i$ and $1 - k_i$ instead of $k$ and $1 - k$.

A meadow is rated $k_i = ${c.kiTr}$ and has **${c.yTr}** bee visits, with $\Pr(${c.yTr} \mid \lambda_1) = ${fmt(c.tr.f1, 3)}$ and $\Pr(${c.yTr} \mid \lambda_0) = ${fmt(c.tr.f0, 3)}$.

What probability does this meadow's count have, summing over the two states?`,
      answer: c => ({ value: c.tr.lik, tol: 0.003 }),
      digits: 3,
      hints: [c => md`Weights ${c.kiTr} and ${fmt(1 - c.kiTr, 1)}, then add the two products.`],
      feedback: {
        right: c => md`$${c.kiTr} \times ${fmt(c.tr.f1, 3)} + ${fmt(1 - c.kiTr, 1)} \times ${fmt(c.tr.f0, 3)} = ${fmt(c.tr.lik, 3)}$. A certain meadow ($k_i = 1$ or $0$) leaves one term; an unknown one uses the share $k$ in the same place.`,
        wrong: c => md`Add the two weighted terms: $${c.kiTr} \times ${fmt(c.tr.f1, 3)} + ${fmt(1 - c.kiTr, 1)} \times ${fmt(c.tr.f0, 3)} = ${fmt(c.tr.lik, 3)}$. Using the overall share $k$ instead of $k_i$ would give ${fmt(c.tr.likWrongK, 3)}.`,
      },
    },
    {
      kind: 'choice', phase: 'transfer', id: 'hard-imputation',
      title: 'The tempting shortcut',
      body: c => md`
A colleague fills in each unknown meadow with its more probable state (present if the probability is above one half), then fits the model as if every label had been observed. The figure compares the orchid effect $b$ from summing out, from that shortcut and from complete labels. The simulation used $b = ${c.truth.b}$.

What does the shortcut do?`,
      widget: c => ({
        type: 'fnplot',
        params: {
          height: 260, yTicks: [], grid: false,
          view: () => ({
            x: [0.3, 1.1], y: [-0.6, 2.6], xLabel: 'effect of the orchid on log visit rate, b (89% interval)',
            yCats: ['sum out', 'likelier state', 'all known'],
            intervals: c.rowsHard.map((r, i) => ({ y: i, lo: r.b - c.z89 * r.sb, hi: r.b + c.z89 * r.sb, mid: r.b, color: i === 1 ? 0 : 1 })),
            vlines: [{ x: c.truth.b, dash: true, label: 'value used in the simulation' }],
          }),
        },
      }),
      options: c => [
        { text: 'It overstates the effect and the interval is too narrow: the labels were built from the counts, so the counts appear to confirm them', correct: true, why: md`High counts were labelled "present" because they are high, then used to show that present meadows have high counts. The estimate is pushed up (here ${fmt(c.H.b, 2)} against ${fmt(c.M.b, 2)}), and it treats guesses as data, so the interval is narrower than summing out gives (${fmt(c.z89 * 2 * c.H.sb, 2)} wide, against ${fmt(c.z89 * 2 * c.M.sb, 2)}).` },
        { text: 'Nothing is lost: with a probability above one half the guessed label is right', misconception: 'pick-likelier-state', why: md`Above one half means likelier, not certain. Every guessed label carries its own chance of being wrong, and the shortcut forgets that.` },
        { text: 'It only costs precision, with no systematic error, because the unknown labels are missing at random', misconception: 'drop-unknown-free', why: md`Missing at random protects dropping the rows. It does not protect labels that were filled in from the outcome they are meant to explain.` },
      ],
      hints: [md`What was used to decide each guessed label?`],
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-discrete-absences',
      body: md`
From memory, in your own words: why can a yes-or-no variable that is unknown in some rows not simply be given a parameter, what do you do instead, and how do you recover a probability for an unknown row afterwards?`,
      model: md`Hamiltonian Monte Carlo needs a smooth surface, and a parameter that takes only the values 0 and 1 does not give one. Instead the unknown state is summed out: each unknown row contributes the weighted sum of its likelihood under each state, weighted by how common the state is, computed as a log-sum-exp. The remaining parameters are continuous and can be fitted as usual. Afterwards, Bayes' rule with the same two weighted terms gives the probability of each state for an unknown row, which is a probability, not a label.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: md`
- A discrete unknown cannot be sampled by HMC. **Marginalise** it: the likelihood of an unknown row is the sum over states of the state's probability times the likelihood under that state, written as a log-sum-exp.
- Rows with a known state contribute one term. Dropping unknown rows can be unbiased when they are missing at random, but wastes information.
- After fitting, Bayes' rule on the two weighted terms gives the **probability** of each state for an unknown row. It is not a label, and filling in the likelier state and fitting as if observed overstates the effect and the confidence.
- A category recorded with error is the same device with a per-row probability $k_i$ as the weight.

Keep the pattern in mind whenever a model contains a hidden yes-or-no state.`,
    },
  ],
};
