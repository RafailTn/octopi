import { md, fmt } from '../../../app/runtime/md.js';

// Forest plot of the milk slopes; `both` adds the model with fat and lactose together.
const milkForest = (c, both) => {
  const rows = [{ y: 3, ...c.mF.bF, color: 1, label: 'fat, alone' }, { y: 1, ...c.mL.bL, color: 1, label: 'lactose, alone' }];
  if (both) rows.push({ y: 2, ...c.mFL.bF, color: 0, label: 'fat, with lactose' }, { y: 0, ...c.mFL.bL, color: 0, label: 'lactose, with fat' });
  return {
    x: [-1.3, 1.3], y: [-0.6, 3.6],
    yCats: ['lactose, both in model', 'lactose, alone', 'fat, both in model', 'fat, alone'],
    intervals: rows.map(r => ({ y: r.y, lo: r.lo, hi: r.hi, mid: r.mean, color: r.color, label: r.label })),
    vlines: [{ x: 0, dash: true }],
    readout: both
      ? md`Fat: ${fmt(c.mF.bF.mean, 2)} (SD ${fmt(c.mF.bF.sd, 2)}) alone, **${fmt(c.mFL.bF.mean, 2)}** (SD ${fmt(c.mFL.bF.sd, 2)}) with lactose. Lactose: ${fmt(c.mL.bL.mean, 2)} (SD ${fmt(c.mL.bL.sd, 2)}) alone, **${fmt(c.mFL.bL.mean, 2)}** (SD ${fmt(c.mFL.bL.sd, 2)}) with fat.`
      : md`Fat alone: ${fmt(c.mF.bF.mean, 2)} (SD ${fmt(c.mF.bF.sd, 2)}). Lactose alone: ${fmt(c.mL.bL.mean, 2)} (SD ${fmt(c.mL.bL.sd, 2)}).`,
  };
};

export default {
  id: 'm16-multicollinearity',
  title: 'Multicollinearity',
  track: 'modelling',
  minutes: 12,
  question: 'Each leg predicts height very well. Why does a model with both legs seem to say that neither matters?',
  summary: 'Explain why two nearly redundant predictors get wide, uninterpretable coefficients while their combined contribution and the model\'s predictions stay precise.',
  prereqs: ['m14-masked'],
  sources: [
    { book: 'sr', chapter: 6, section: '6.1' },
    { note: '06 - The Haunted DAG and The Causal Terror' },
  ],
  misconceptions: {
    'wide-means-irrelevant': 'Reading a wide coefficient interval under multicollinearity as showing the predictor does not matter',
    'drop-by-correlation': 'Dropping predictors by a pairwise-correlation rule without asking why they are correlated',
    'sum-always-noisier': 'Thinking a combination of uncertain estimates must be at least as uncertain as its parts',
  },
  data: { milk: 'rethinking/milk' },

  setup({ data, E }) {
    const S = E.summary, lp = E.fit.lp;
    const z89 = E.dist.normal(0, 1).quantile(0.945);

    // ---- Simulated legs (the notes' design, with this app's seeded generator): 100 people.
    const N = 100, g = new E.RNG('m16-legs');
    const height = Array.from({ length: N }, () => g.normal(10, 2)), prop = Array.from({ length: N }, () => g.unif(0.4, 0.5));
    const eL = Array.from({ length: N }, () => g.normal(0, 1)), eR = Array.from({ length: N }, () => g.normal(0, 1));
    // height ~ Normal(a + bl * left + br * right, sigma); a ~ Normal(10, 100); bl, br ~ Normal(2, 10); sigma ~ Exponential(1).
    const fitLegs = (cols, start) => E.fit.quap(t => {
      const k = cols.length, s = Math.exp(t[k + 1]);
      let v = lp.normal(t[0], 10, 100) + lp.exponential(s, 1);
      for (let j = 0; j < k; j++) v += lp.normal(t[j + 1], 2, 10);
      for (let i = 0; i < N; i++) { let mu = t[0]; for (let j = 0; j < k; j++) mu += t[j + 1] * cols[j][i]; v += lp.normal(height[i], mu, s); }
      return v;
    }, start);
    const cache = new Map();
    const legs = noise => {                                   // noise: SD of the independent error added to each leg
      const key = Math.round(noise * 1000);
      if (!cache.has(key)) {
        const left = height.map((h, i) => prop[i] * h + noise * eL[i]), right = height.map((h, i) => prop[i] * h + noise * eR[i]);
        const q = fitLegs([left, right], [1, 1, 1, 0]);
        const sdSum = Math.sqrt(q.cov[1][1] + q.cov[2][2] + 2 * q.cov[1][2]);
        const draws = q.sample(300, `m16-draws-${key}`);
        const x0 = [1, 4.5, 4.5];                             // a person whose legs are both 4.5 units long
        let vMu = 0; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) vMu += x0[i] * q.cov[i][j] * x0[j];
        const xs = draws.map(d => d.theta1), ys = draws.map(d => d.theta2);
        cache.set(key, {
          noise, left, right, corLegs: S.cor(left, right), a: q.mode[0], bl: q.mode[1], br: q.mode[2], sdL: q.se[1], sdR: q.se[2],
          sum: q.mode[1] + q.mode[2], sdSum, corPost: q.cov[1][2] / (q.se[1] * q.se[2]), sigma: Math.exp(q.mode[3]),
          xs, ys, sdMu: Math.sqrt(vMu), sdSumDraws: S.sd(xs.map((v, i) => v + ys[i])),
        });
      }
      return cache.get(key);
    };
    const both = legs(0.02);
    const q1 = fitLegs([both.left], [1, 2, 0]);
    const one = { bl: q1.mode[1], sd: q1.se[1], sigma: Math.exp(q1.mode[2]), sdMu: Math.sqrt(q1.cov[0][0] + 4.5 * 4.5 * q1.cov[1][1] + 2 * 4.5 * q1.cov[0][1]) };
    const iv = (m, sd) => ({ lo: m - z89 * sd, hi: m + z89 * sd, mid: m });
    const pr = { s: 1, rho: -0.98 };

    // ---- Milk: energy on percent fat and percent lactose (all 29 species; no missing values in these columns).
    const K = S.standardize(data.milk.map(r => r['kcal.per.g'])), F = S.standardize(data.milk.map(r => r['perc.fat'])), L = S.standardize(data.milk.map(r => r['perc.lactose']));
    const lin = (cols, labels) => {
      const k = cols.length;
      const q = E.fit.quap(t => {
        const s = Math.exp(t[k + 1]);
        let v = lp.normal(t[0], 0, 0.2) + lp.exponential(s, 1);
        for (let j = 0; j < k; j++) v += lp.normal(t[j + 1], 0, 0.5);
        for (let i = 0; i < K.length; i++) { let mu = t[0]; for (let j = 0; j < k; j++) mu += t[j + 1] * cols[j][i]; v += lp.normal(K[i], mu, s); }
        return v;
      }, new Array(k + 2).fill(0));
      const out = { sigma: Math.exp(q.mode[k + 1]) };
      labels.forEach((l, j) => { out[l] = { mean: q.mode[j + 1], sd: q.se[j + 1], lo: q.mode[j + 1] - z89 * q.se[j + 1], hi: q.mode[j + 1] + z89 * q.se[j + 1] }; });
      return out;
    };
    const mF = lin([F], ['bF']), mL = lin([L], ['bL']), mFL = lin([F, L], ['bF', 'bL']);
    return {
      N, legs, both, one, expectSlope: 1 / 0.45, target: 0.5,
      ivL: iv(both.bl, both.sdL), ivR: iv(both.br, both.sdR), ivSum: iv(both.sum, both.sdSum), ivOne: iv(one.bl, one.sd),
      sdIfIndep: Math.sqrt(both.sdL ** 2 + both.sdR ** 2),
      pr, prVar: 2 * pr.s ** 2 * (1 + pr.rho), prSd: Math.sqrt(2 * pr.s ** 2 * (1 + pr.rho)), prIndep: Math.sqrt(2) * pr.s,
      nMilk: K.length, corFL: S.cor(F, L), mF, mL, mFL,
      sdRatioF: mFL.bF.sd / mF.bF.sd, sdRatioL: mFL.bL.sd / mL.bL.sd,
    };
  },

  claims: [
    c => c.both.corLegs > 0.999,
    c => c.both.sdL > 1.5 && c.both.sdR > 1.5,                                   // each leg's slope is very uncertain
    c => c.ivL.lo < 0 && c.ivL.hi > 0 && c.ivR.lo < 0 && c.ivR.hi > 0,           // both 89% intervals include zero
    c => Math.abs(c.both.sum - 2) < 0.25 && c.both.sdSum < 0.1,                  // their sum is precise
    c => c.both.sdL > 20 * c.both.sdSum && c.both.corPost < -0.99,
    c => c.sdIfIndep > 2 && c.sdIfIndep > 20 * c.both.sdSum,                     // independent errors would not cancel
    c => Math.abs(c.both.sdSumDraws - c.both.sdSum) < 0.02,                      // the sum computed draw by draw agrees
    c => Math.abs(c.one.bl - c.both.sum) < 0.02 && Math.abs(c.one.sd - c.both.sdSum) < 0.01,   // one leg alone recovers the sum
    c => Math.abs(c.one.sigma - c.both.sigma) < 0.01 && Math.abs(c.one.sdMu - c.both.sdMu) < 0.005,   // same fit, same predictions
    c => c.legs(0.02).sdL > c.target && c.legs(0.15).sdL < c.target,
    c => Math.abs(c.prSd - 0.2) < 1e-9 && c.prIndep > 1.4,
    c => c.nMilk === 29 && Math.abs(c.corFL - -0.94) < 0.005,
    c => Math.abs(c.mF.bF.mean - 0.86) < 0.01 && Math.abs(c.mL.bL.mean - -0.90) < 0.01,          // the notes' estimates
    c => Math.abs(c.mFL.bF.mean - 0.24) < 0.01 && Math.abs(c.mFL.bL.mean - -0.68) < 0.01 && Math.abs(c.mFL.bF.sd - 0.18) < 0.01,
    c => c.sdRatioF > 2 && c.sdRatioL > 2,
    c => c.mFL.bF.lo < 0 && c.mFL.bF.hi > 0 && c.mFL.bL.hi < 0,                  // fat's interval now includes zero, lactose's does not
    c => Math.abs(c.mFL.sigma - c.mL.sigma) < 0.03,
  ],

  steps: [
    {
      kind: 'read', phase: 'hook',
      title: 'Two legs',
      body: c => md`
A **simulated** example, so the truth is known. ${c.N} people have a height of around 10 units. Each person's legs are between 40% and 50% of their height, and the left and right leg are measured separately, with a tiny independent measurement error on each.

A leg is on average 45% of height, so one unit of leg should go with about $1 / 0.45 \approx ${fmt(c.expectSlope, 1)}$ units of height.

Now put **both** legs into a regression for height:

$$\mu_i = \alpha + \beta_l\,\text{left}_i + \beta_r\,\text{right}_i$$

with deliberately vague priors, so they cannot be blamed for what follows. In this sample the two leg lengths have a correlation of ${fmt(c.both.corLegs, 4)}.`,
    },
    {
      kind: 'predict', phase: 'hook',
      title: 'Both legs in one model',
      body: c => md`
Each leg alone would predict height very well, with a slope near ${fmt(c.expectSlope, 1)}.

With both legs in the model, what will the posterior for the two slopes look like?`,
      options: [
        { text: 'Each slope is very uncertain, but their sum is known precisely', correct: true, why: md`The legs are nearly the same variable, so the model is close to $\mu = \alpha + (\beta_l + \beta_r) \times \text{leg}$. The data fix the sum and say almost nothing about how to split it.` },
        { text: 'Each slope is about half the single-leg slope, and precise', why: md`An even split is one of countless splits that fit equally well. Nothing in the data prefers it.` },
        { text: 'The model fails to fit, because the predictors are redundant', why: md`The model fits without complaint and predicts well. The difficulty is in reading the individual coefficients.` },
      ],
      reveal: c => md`
- $\beta_l$: ${fmt(c.both.bl, 2)} with posterior SD **${fmt(c.both.sdL, 2)}**
- $\beta_r$: ${fmt(c.both.br, 2)} with posterior SD **${fmt(c.both.sdR, 2)}**
- $\beta_l + \beta_r$: ${fmt(c.both.sum, 2)} with posterior SD **${fmt(c.both.sdSum, 3)}**

Both individual 89% intervals reach far across zero. Read alone, the table says neither leg matters. Yet the sum is pinned down tightly.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'The ridge',
      body: md`
Each dot is one draw from the joint posterior of the two slopes: one plausible pair. The dashed line marks all pairs with the same sum as the best estimate.

With nearly identical legs the posterior is a long thin **ridge**: if $\beta_l$ is large, $\beta_r$ must be small. The slider makes the two legs differ more from each other.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          controls: [{ id: 'noise', label: 'independent error in each leg (SD)', min: 0.02, max: 0.3, step: 0.01, value: 0.02 }],
          height: 330,
          view: s => {
            const f = c.legs(s.noise);
            return {
              x: [-6, 10], y: [-6, 10], xLabel: 'slope for the left leg', yLabel: 'slope for the right leg',
              points: [{ xs: f.xs, ys: f.ys, color: 1, r: 2.6, opacity: 0.6, ring: false }],
              curves: [{ x: [-6, 10], y: [f.sum + 6, f.sum - 10], color: 0, dash: true, width: 1.5 }],
              readout: md`Correlation between the legs: ${fmt(f.corLegs, 4)}. Posterior SD of $\beta_l$: **${fmt(f.sdL, 2)}**. Posterior SD of $\beta_l + \beta_r$: **${fmt(f.sdSum, 3)}**.`,
              out: { sdL: f.sdL, sdSum: f.sdSum, corLegs: f.corLegs },
            };
          },
        },
      }),
      goal: c => `Make the legs differ until the posterior SD of the left-leg slope falls below ${c.target}.`,
      done: (c, w) => w.sdL < c.target,
      solution: () => ({ noise: 0.15 }),
      feedback: {
        right: (c, w) => md`
With a correlation of ${fmt(w.corLegs, 3)} between the legs the ridge has shrunk to a compact cloud, and each slope can be estimated (SD ${fmt(w.sdL, 2)}). Throughout, the SD of the sum stayed small.

The width of each slope's posterior is set by how much one predictor varies *when the other is held fixed*. Identical legs leave nothing to work with.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'Multicollinearity',
      body: c => md`
**Multicollinearity**: two or more predictors so strongly correlated that the model cannot tell which deserves the credit.

With near-identical legs the model is almost

$$\mu_i = \alpha + \qb{\beta_l}\,\text{leg}_i + \qb{\beta_r}\,\text{leg}_i = \alpha + \qa{(\beta_l + \beta_r)}\,\text{leg}_i$$

- [[b:Each slope alone]] is one coordinate of the ridge: it can sit almost anywhere, as long as the other compensates. Posterior SD about ${fmt(c.both.sdL, 1)}.
- [[a:The sum]] is the position of the dashed line across the ridge, which the data fix. Posterior SD ${fmt(c.both.sdSum, 2)}.

The figure shows the same posterior as intervals (dot: posterior mean, bar: 89% interval). The bar for the sum is too short to see behind its dot. A model with one leg only gives the sum back as its slope.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          height: 240, xLabel: 'slope (units of height per unit of leg)',
          view: () => ({
            x: [-6, 10], y: [-0.6, 3.6],
            yCats: ['left leg, alone in model', 'sum of the two slopes', 'right leg, both in model', 'left leg, both in model'],
            intervals: [
              { y: 3, ...c.ivL, color: 1, label: 'left leg, both in model' },
              { y: 2, ...c.ivR, color: 1, label: 'right leg, both in model' },
              { y: 1, ...c.ivSum, color: 0, label: 'sum of the two slopes' },
              { y: 0, ...c.ivOne, color: 'var(--muted)', label: 'left leg, alone in model' },
            ],
            vlines: [{ x: 0, dash: true }],
          }),
        },
      }),
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example: a precise sum of two vague slopes',
      body: c => md`
With both legs in the model, $\beta_l$ has posterior SD ${fmt(c.both.sdL, 2)} and $\beta_r$ has posterior SD ${fmt(c.both.sdR, 2)}. Find the posterior SD of their sum.`,
      lines: [
        c => md`If the two slopes varied independently, their variances would add: $\sqrt{${fmt(c.both.sdL, 2)}^2 + ${fmt(c.both.sdR, 2)}^2} \approx ${fmt(c.sdIfIndep, 1)}$. The sum would be vaguer than either part.`,
        c => md`They do not vary independently. Across posterior draws their correlation is ${fmt(c.both.corPost, 4)}: a draw with $\beta_l$ above its mean has $\beta_r$ below its mean by almost exactly the same amount.`,
        md`In general $\text{Var}(\beta_l + \beta_r) = \text{Var}(\beta_l) + \text{Var}(\beta_r) + 2\,\text{Cov}(\beta_l, \beta_r)$, and here the covariance is negative and nearly cancels the two variances.`,
        c => md`The safe way to get the answer is to add the two slopes draw by draw and take the SD of the result: **${fmt(c.both.sdSumDraws, 2)}** from 300 draws (${fmt(c.both.sdSum, 3)} from the fitted covariance matrix).`,
        c => md`Check: a model with the left leg alone gives a slope of ${fmt(c.one.bl, 2)} with SD ${fmt(c.one.sd, 3)}. That is the sum of the two slopes (${fmt(c.both.sum, 2)}), with the same precision.`,
      ],
      ask: md`Why can the sum be known so much more precisely than either slope?`,
      options: [
        { text: 'The uncertainties of the two slopes are almost perfectly opposed, so they cancel when the slopes are added', correct: true, why: md`The data cannot say how to split the total between the legs, but every acceptable split has the same total. Uncertainty about the split is not uncertainty about the sum.` },
        { text: 'Adding two estimates always averages out some of their noise', misconception: 'sum-always-noisier', why: c => md`Adding independent estimates makes the SD larger, not smaller: it would be about ${fmt(c.sdIfIndep, 1)} here. The precision comes from the negative correlation, not from adding.` },
        { text: 'The priors on the two slopes fix their sum', misconception: 'slip', why: md`The priors are very vague (standard deviation 10 each). The data fix the sum.` },
      ],
    },
    {
      kind: 'numeric', phase: 'practice', id: 'sd-of-sum', support: true,
      body: c => md`
Two slopes in one model each have a posterior standard deviation of $s = ${c.pr.s}$, and their posterior correlation is $\rho = ${c.pr.rho}$. For two quantities with the same SD,

$$\text{SD of the sum} = \sqrt{s^2 + s^2 + 2\rho s^2}$$

What is the posterior standard deviation of the sum of the two slopes?`,
      answer: c => ({ value: c.prSd, tol: 0.01 }),
      digits: 2,
      hints: [c => md`Inside the square root: $${c.pr.s}^2 + ${c.pr.s}^2 + 2 \times (${c.pr.rho}) \times ${c.pr.s}^2$.`],
      feedback: {
        right: c => md`$\sqrt{${fmt(c.prVar, 2)}} = ${fmt(c.prSd, 2)}$. Each slope is uncertain by ${c.pr.s}, their sum by only ${fmt(c.prSd, 2)}. With independent slopes ($\rho = 0$) it would have been ${fmt(c.prIndep, 2)}.`,
        wrong: c => md`$\sqrt{${c.pr.s}^2 + ${c.pr.s}^2 + 2 \times (${c.pr.rho}) \times ${c.pr.s}^2} = \sqrt{${fmt(c.prVar, 2)}} = ${fmt(c.prSd, 2)}$. The strongly negative correlation cancels most of the two variances.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'wide-slope-meaning',
      body: c => md`
A regression predicts height from left-leg length and right-leg length together, in ${c.N} simulated people whose two legs have a correlation of ${fmt(c.both.corLegs, 4)}. The slope for the left leg is ${fmt(c.both.bl, 2)} with posterior SD ${fmt(c.both.sdL, 2)}. With the left leg alone, the slope is ${fmt(c.one.bl, 2)} with SD ${fmt(c.one.sd, 3)}.

Why is the posterior for the left-leg slope so wide in the joint model?`,
      options: [
        { text: 'It answers "what does the left leg tell you once you know the right leg?", and the honest answer is: almost nothing', correct: true, why: md`The posterior is correct. Once the right leg is known, the left leg adds almost no information, so nearly any value of its slope fits the data, as long as the other slope compensates.` },
        { text: 'Leg length is a poor predictor of height', misconception: 'wide-means-irrelevant', why: c => md`Leg length predicts height very well: with one leg in the model the slope is ${fmt(c.one.bl, 2)} with SD ${fmt(c.one.sd, 3)}.` },
        { text: 'The quadratic approximation of the posterior has failed', why: md`The approximation is doing its job. An exact posterior would show the same ridge.` },
      ],
      hints: [md`A slope in a multiple regression is the value of knowing that predictor, already knowing the others.`],
    },
    {
      kind: 'choice', phase: 'practice', id: 'prediction-unaffected',
      body: c => md`
Two models of the same ${c.N} simulated heights, where each person's two legs are nearly equal:

- left leg only: slope ${fmt(c.one.bl, 2)} (SD ${fmt(c.one.sd, 3)}), residual $\sigma$ = ${fmt(c.one.sigma, 3)}
- both legs: slopes ${fmt(c.both.bl, 2)} (SD ${fmt(c.both.sdL, 2)}) and ${fmt(c.both.br, 2)} (SD ${fmt(c.both.sdR, 2)}), residual $\sigma$ = ${fmt(c.both.sigma, 3)}

Which model predicts the height of a new person with two ordinary, nearly equal legs better?`,
      options: [
        { text: 'They predict equally well', correct: true, why: c => md`A prediction uses the two slopes together, and their sum is known precisely. For a person with both legs at 4.5 units, the posterior SD of the predicted mean is ${fmt(c.both.sdMu, 3)} with both legs and ${fmt(c.one.sdMu, 3)} with one. Multicollinearity is a problem for **interpreting** coefficients, not for prediction.` },
        { text: 'The one-leg model, because its slope is precise', why: md`The uncertainties of the two-leg slopes are almost perfectly opposed, so they cancel in the prediction.` },
        { text: 'The two-leg model, because it uses more information', misconception: 'more-parameters-safer', why: md`The second leg carries almost no information beyond the first, and the residual $\sigma$ is the same.` },
      ],
      hints: [md`Compare the two values of $\sigma$, and think about which combination of the slopes a prediction uses.`],
    },
    {
      kind: 'choice', phase: 'transfer', id: 'fat-and-lactose',
      title: 'Real data: fat and lactose',
      body: c => md`
Real data rarely announce the problem as loudly as two legs. In the primate milk data (${c.nMilk} species, standardised), milk energy is predicted by:

- percent fat alone: slope ${fmt(c.mF.bF.mean, 2)} (posterior SD ${fmt(c.mF.bF.sd, 2)})
- percent lactose alone: slope ${fmt(c.mL.bL.mean, 2)} (posterior SD ${fmt(c.mL.bL.sd, 2)})

Fat and lactose trade off against each other: across species their correlation is ${fmt(c.corFL, 2)}. What happens with both in one model?`,
      widget: c => ({ type: 'fnplot', params: { height: 240, xLabel: 'slope (standard deviations of milk energy per standard deviation of predictor)', view: () => milkForest(c, false) } }),
      options: [
        { text: 'Both slopes move towards zero and both become much less certain', correct: true, why: c => md`With both: fat **${fmt(c.mFL.bF.mean, 2)}** (SD ${fmt(c.mFL.bF.sd, 2)}), lactose **${fmt(c.mFL.bL.mean, 2)}** (SD ${fmt(c.mFL.bL.sd, 2)}). The posterior SDs are ${fmt(c.sdRatioF, 1)} and ${fmt(c.sdRatioL, 1)} times what they were alone. Fat and lactose carry nearly the same information with opposite sign, so the model cannot say which deserves the credit. The residual $\sigma$ hardly changes (${fmt(c.mL.sigma, 2)} with lactose alone, ${fmt(c.mFL.sigma, 2)} with both): the fit is no worse, only the attribution is blurred.` },
        { text: 'Both slopes move away from zero, as in a masked relationship', why: md`Masking needs the predictors' own slopes to pull against their correlation. Here high fat and low lactose both go with high energy, and fat and lactose are negatively correlated: the two predictors say the same thing twice. They are redundant, not masked.` },
        { text: 'The slopes stay the same and become more certain', why: md`That would need the two predictors to carry independent information.` },
      ],
      hints: [md`Are fat and lactose telling the model two different things about a species, or the same thing twice?`],
    },
    {
      kind: 'choice', phase: 'transfer', id: 'drop-one-rule',
      body: c => md`
The figure shows the milk slopes alone and together. Fat and lactose have a correlation of ${fmt(c.corFL, 2)}, each predicts milk energy well alone, and together both intervals widen: the one for fat now includes zero.

A colleague proposes a rule: "whenever two predictors correlate above 0.9, drop one of them." What is the best response?`,
      widget: c => ({ type: 'fnplot', params: { height: 240, xLabel: 'slope (standard deviations of milk energy per standard deviation of predictor)', view: () => milkForest(c, true) } }),
      options: [
        { text: 'Decide from what the predictors are and what question is being asked: the correlation alone cannot say which to keep, or what either coefficient means', correct: true, why: md`Why the predictors move together determines the right move. Two measurements of one thing (legs) can be merged, or one dropped. Fat and lactose plausibly both reflect one underlying property, how dilute the milk is, and that property is then the thing to think about. Reporting that these data cannot separate the two is itself a legitimate result.` },
        { text: 'Agree: the remaining coefficient is then the effect of that predictor', misconception: 'coef-is-effect', why: md`The remaining coefficient absorbs whatever the dropped predictor was doing. It describes both together, not the kept one alone.` },
        { text: 'Disagree: keep both, because the wide intervals show that neither matters much', misconception: 'wide-means-irrelevant', why: md`The wide intervals say that the data cannot split the credit. Jointly the two predictors matter a great deal.` },
        { text: 'Agree: a rule based on the correlation is objective, so it is the safe choice', misconception: 'drop-by-correlation', why: md`The rule is mechanical, but which of the two gets dropped is arbitrary, and the conclusion drawn from the survivor changes with it.` },
      ],
      hints: [md`Compare the legs (two measurements of one thing) with fat and lactose (two components that trade off). Would you treat them the same way?`],
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-multicollinearity',
      title: 'From memory',
      body: md`Without looking back: what is multicollinearity, what does it do to individual coefficients, to combinations of them and to predictions, and why is "drop one of two correlated predictors" not a safe rule?`,
      model: md`
Multicollinearity is two or more predictors so strongly correlated that the model cannot tell which deserves the credit. Each coefficient answers "what does this predictor add once the others are known?", and for near-duplicates that is almost nothing, so the individual posteriors are wide.

The joint posterior is a ridge: a combination such as the sum is still precise, and predictions are unaffected. A wide interval that includes zero is not evidence that the predictor is irrelevant.

Dropping one by rule is arbitrary: the survivor's coefficient then stands for both, and what to do depends on why the predictors are correlated.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: c => md`
- **Multicollinearity**: predictors so strongly correlated that the model cannot tell which deserves the credit.
- Each coefficient answers "what does this predictor add, given the others?". For near-duplicates the answer is "almost nothing", so the individual posteriors are wide (legs: SD ${fmt(c.both.sdL, 1)}) while a combination is precise (their sum: SD ${fmt(c.both.sdSum, 2)}).
- The joint posterior is a ridge. Separate summaries of each coefficient hide it. Look at the pair.
- Predictions are unaffected. The problem is interpretation.
- A coefficient whose interval includes zero in such a model is not evidence that the predictor is irrelevant.
- There is no mechanical fix. What to do depends on why the predictors are correlated.

Next: adding a predictor that is a consequence of the treatment.`,
    },
  ],
};
