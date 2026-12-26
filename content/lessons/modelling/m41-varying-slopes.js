import { md, fmt, pct } from '../../../app/runtime/md.js';

export default {
  id: 'm41-varying-slopes',
  title: 'Varying slopes and correlated effects',
  track: 'modelling',
  minutes: 14,
  question: 'A café was visited only in the mornings. Can a model say anything about how much shorter its afternoon queue is?',
  summary: 'Explain how a joint prior over intercepts and slopes lets what you learn about one improve the estimate of the other, and read a two-dimensional shrinkage plot.',
  prereqs: ['m40-new-clusters'],
  sources: [
    { book: 'sr', chapter: 14, section: '14.1' },
    { note: '14a - Adventures in Covariance - Varying Slopes' },
  ],
  misconceptions: {
    'n-is-observations': 'Counting observations, not clusters, as the sample size for a parameter that describes the population of clusters',
    'param-corr-is-outcome-corr': 'Reading the correlation between intercepts and slopes as the correlation between the outcomes themselves',
    'separate-shrinkage': 'Thinking each parameter type is shrunk on its own towards its own average',
  },
  data: { post: 'precomputed/m41-varying-slopes' },

  setup({ data, E }) {
    const P = data.post, ex = P.extra, S = E.summary, N = 20, T = ex.truth;
    const rmse = (x, y) => Math.sqrt(S.mean(x.map((v, i) => (v - y[i]) ** 2)));

    // A 2D normal's probability contour: mu + r * L * (cos t, sin t), with r^2 = -2 ln(1 - p).
    const ellipse = (pop, p = 0.89, map = (a, b) => [a, b]) => {
      const r = Math.sqrt(-2 * Math.log(1 - p)), x = [], y = [];
      for (let i = 0; i <= 80; i++) {
        const t = (2 * Math.PI * i) / 80, z1 = r * Math.cos(t), z2 = r * Math.sin(t);
        const a = pop.a + pop.sa * z1, b = pop.b + pop.sb * (pop.rho * z1 + Math.sqrt(1 - pop.rho ** 2) * z2);
        const q = map(a, b); x.push(q[0]); y.push(q[1]);
      }
      return { x, y };
    };
    const maha = (pop, a, b) => {
      const u = (a - pop.a) / pop.sa, v = (b - pop.b) / pop.sb;
      return Math.sqrt((u * u - 2 * pop.rho * u * v + v * v) / (1 - pop.rho ** 2));
    };
    const truePop = { a: T.a, b: T.b, sa: T.sigma_a, sb: T.sigma_b, rho: T.rho, sigma: T.sigma };

    // Step 3 widget: a population of 20 cafes for a chosen correlation. Same seed for every rho, so the points slide.
    const popSample = (rho, again) => {
      const r = new E.RNG(`m41-pop-${again}`), as = [], bs = [];
      const L = E.linalg.cholesky([[T.sigma_a ** 2, rho * T.sigma_a * T.sigma_b], [rho * T.sigma_a * T.sigma_b, T.sigma_b ** 2]]);
      for (let j = 0; j < N; j++) { const v = r.mvnormal([T.a, T.b], L); as.push(v[0]); bs.push(v[1]); }
      return { as, bs, r: S.cor(as, bs) };
    };

    // Steps 4 and 5: a cafe seen only in the morning. Population known; everything is conjugate normal.
    const condSlope = (rho, a) => T.b + rho * (T.sigma_b / T.sigma_a) * (a - T.a);
    const newCafe = (rho, m, nm = 5) => {
      const prec = 1 / T.sigma_a ** 2 + nm / T.sigma ** 2;
      const aMean = (T.a / T.sigma_a ** 2 + (nm * m) / T.sigma ** 2) / prec, aVar = 1 / prec;
      const k = rho * (T.sigma_b / T.sigma_a);
      const bMean = T.b + k * (aMean - T.a), bSd = Math.sqrt(T.sigma_b ** 2 * (1 - rho ** 2) + k * k * aVar);
      return { aMean, aSd: Math.sqrt(aVar), bMean, bSd };
    };
    const z89 = E.dist.normal(0, 1).quantile(0.945);
    const exA = 5.5, exSlope = condSlope(T.rho, exA), exCafe = newCafe(T.rho, exA), exCafe0 = newCafe(0, exA);
    const exK = T.rho * T.sigma_b / T.sigma_a, exSd = T.sigma_b * Math.sqrt(1 - T.rho ** 2);
    const prA = 2, prSlope = condSlope(T.rho, prA);

    // The fitted example: 20 simulated cafes, 10 visits each, posterior from PyMC (tools/precompute/m41-varying-slopes.py).
    const morn = Array.from({ length: N }, () => []), aft = Array.from({ length: N }, () => []);
    ex.wait.forEach((w, i) => (ex.afternoon[i] ? aft : morn)[ex.cafe[i]].push(w));
    const a1 = morn.map(v => S.mean(v)), b1 = aft.map((v, j) => S.mean(v) - a1[j]);
    const a2 = P.summary.ab_cafe.mean.map(r => r[0]), b2 = P.summary.ab_cafe.mean.map(r => r[1]);
    const ai = P.summary.ab_indep.mean.map(r => r[0]), bi = P.summary.ab_indep.mean.map(r => r[1]);
    const est = { a: P.summary.a.mean, b: P.summary.b.mean, sa: P.summary.sigma_cafe.mean[0], sb: P.summary.sigma_cafe.mean[1], rho: P.summary.rho.mean, sigma: P.summary.sigma.mean };
    const rhoDraws = P.draws.rho, rhoPI = S.pi(rhoDraws, 0.89), pRhoNeg = S.mean(rhoDraws.map(v => (v < 0 ? 1 : 0)));
    const nDots = 40, rhoDots = Array.from({ length: nDots }, (_, i) => S.quantile(rhoDraws, (i + 0.5) / nDots)), nRhoNeg = rhoDots.filter(v => v < 0).length;
    const d1 = a1.map((a, j) => maha(est, a, b1[j])), d2 = a2.map((a, j) => maha(est, a, b2[j]));
    const nCloser = d2.filter((d, j) => d < d1[j]).length;
    const move = a1.map((a, j) => Math.hypot((a2[j] - a) / est.sa, (b2[j] - b1[j]) / est.sb));
    const far = S.argmax(d1), near = S.argmin(d1), mover = S.argmax(move);
    const nSlopeToward = b1.filter((b, j) => Math.abs(b2[j] - est.b) < Math.abs(b - est.b)).length;
    const fit = {
      slope: { raw: rmse(b1, ex.b_cafe), indep: rmse(bi, ex.b_cafe), corr: rmse(b2, ex.b_cafe) },
      icpt: { raw: rmse(a1, ex.a_cafe), indep: rmse(ai, ex.a_cafe), corr: rmse(a2, ex.a_cafe) },
    };
    const rawSlopeSe = T.sigma * Math.sqrt(2 / 5);

    // Does pooling pay on average? 4,000 cafes from the true population, each with 5 + 5 visits, population taken as known.
    const postMean = (pop, sumAll, sumAft) => {
      const det = pop.sa ** 2 * pop.sb ** 2 * (1 - pop.rho ** 2), c = -pop.rho * pop.sa * pop.sb / det;
      const i11 = pop.sb ** 2 / det, i22 = pop.sa ** 2 / det, s2 = pop.sigma ** 2;
      const A = [[i11 + 10 / s2, c + 5 / s2], [c + 5 / s2, i22 + 5 / s2]];
      const r = [i11 * pop.a + c * pop.b + sumAll / s2, c * pop.a + i22 * pop.b + sumAft / s2];
      const dA = A[0][0] * A[1][1] - A[0][1] * A[1][0];
      return [(A[1][1] * r[0] - A[0][1] * r[1]) / dA, (A[0][0] * r[1] - A[1][0] * r[0]) / dA];
    };
    const rs = new E.RNG('m41-many-cafes'), cv = T.rho * T.sigma_a * T.sigma_b;
    const Lt = E.linalg.cholesky([[T.sigma_a ** 2, cv], [cv, T.sigma_b ** 2]]);
    const nSim = 4000, se = { raw: 0, indep: 0, corr: 0 };
    for (let j = 0; j < nSim; j++) {
      const [a, b] = rs.mvnormal([T.a, T.b], Lt);
      const mM = rs.normal(a, T.sigma / Math.sqrt(5)), mA = rs.normal(a + b, T.sigma / Math.sqrt(5));
      se.raw += (mA - mM - b) ** 2;
      se.indep += (postMean({ ...truePop, rho: 0 }, 5 * mM + 5 * mA, 5 * mA)[1] - b) ** 2;
      se.corr += (postMean(truePop, 5 * mM + 5 * mA, 5 * mA)[1] - b) ** 2;
    }
    const sim = { raw: Math.sqrt(se.raw / nSim), indep: Math.sqrt(se.indep / nSim), corr: Math.sqrt(se.corr / nSim) };

    return {
      N, T, truePop, ellipse, popSample, condSlope, newCafe, z89, exA, exSlope, exCafe, exCafe0, exK, exSd, prA, prSlope, nDots, rhoDots, nRhoNeg,
      a1, b1, a2, b2, est, rhoPI, pRhoNeg, nCloser, far, near, mover, move, d1, nSlopeToward, fit, rawSlopeSe, sim, nSim,
      outCor: (est.sa ** 2 + est.rho * est.sa * est.sb) / (est.sa * Math.sqrt(est.sa ** 2 + est.sb ** 2 + 2 * est.rho * est.sa * est.sb)),
      trueCor: S.cor(ex.a_cafe, ex.b_cafe), rawCor: S.cor(a1, b1), rhat: P.rhat_max,
      pop0: popSample(0, 0).r, popSol: popSample(-0.7, 0).r,
    };
  },

  claims: [
    c => c.T.a === 3.5 && c.T.b === -1 && c.T.sigma_a === 1 && c.T.sigma_b === 0.5 && c.T.rho === -0.7 && c.T.sigma === 0.5,
    c => Math.abs(c.exSlope - -1.7) < 1e-9 && Math.abs(c.exK - -0.35) < 1e-9 && Math.abs(c.prSlope - -0.475) < 1e-9,
    c => Math.abs(c.exSd - 0.357) < 0.001,
    c => Math.abs(c.nRhoNeg / c.nDots - c.pRhoNeg) < 0.05,           // the dotplot count agrees with the share of draws
    c => c.pop0 > -0.5 && c.popSol < -0.5,                        // widget 1: initial state fails, solution passes
    c => c.exCafe.bMean < c.T.b - 0.5 && c.exCafe.bSd < c.exCafe0.bSd && Math.abs(c.exCafe0.bMean - c.T.b) < 1e-9,
    c => Math.abs(c.exCafe0.bSd - c.T.sigma_b) < 1e-9,
    c => c.rhat < 1.02,
    c => c.est.rho < 0 && c.rhoPI[1] > 0 && c.pRhoNeg > 0.8,      // negative, but zero is inside the 89% interval
    c => c.outCor > 0.5,                                          // waits correlate positively although intercept and slope do not
    c => c.nSlopeToward === c.N,
    c => c.nCloser === c.N,                                       // every cafe moves toward the centre of the ellipse
    c => c.mover === c.far,                                       // the cafe furthest out moves most
    c => c.fit.slope.corr < c.fit.slope.indep && c.fit.icpt.corr < c.fit.icpt.indep,
    c => c.fit.slope.raw < c.fit.slope.corr && c.fit.slope.raw < c.rawSlopeSe,   // this sample: raw happened to do well
    c => c.sim.corr < c.sim.indep && c.sim.indep < c.sim.raw,
    c => Math.abs(c.sim.raw - c.rawSlopeSe) < 0.015,
  ],

  steps: [
    {
      kind: 'read', phase: 'hook',
      title: 'A robot that orders coffee',
      body: c => md`
A robot visits cafés, orders a coffee and records how long it waits, in minutes. It visits each café in the morning and in the afternoon.

Two numbers describe a café:

- its **intercept**: the average morning wait;
- its **slope**: the average change from morning to afternoon (negative when afternoons are quieter).

$$\text{wait} \approx \alpha_{\text{café}} + \beta_{\text{café}} \times \text{afternoon}$$

where afternoon is 0 or 1. Earlier lessons let intercepts vary by cluster. Here the slope varies too, so every café has a *pair* of parameters.

Everything in this lesson is **simulated**, so the true values are known: across cafés the average intercept is ${c.T.a} minutes and the average slope is ${c.T.b}.`,
    },
    {
      kind: 'predict', phase: 'hook',
      title: 'Busy cafés and quiet cafés',
      body: md`
Think about a very popular café and a nearly empty one.

The popular one has a long morning queue. How do you expect its slope (afternoon minus morning) to compare with the empty café's?`,
      options: [
        { text: 'More negative: a long morning queue has a lot of room to fall', correct: true, why: md`A café with no queue cannot get much quieter. A busy one can.` },
        { text: 'About the same: the afternoon effect is a property of afternoons, not of cafés', why: md`That would be a model with one shared slope. It is possible, but an empty café cannot drop by a minute if its wait is already near zero.` },
        { text: 'Less negative: popular cafés stay busy all day', why: md`Possible in some town, but then intercepts and slopes would be positively related. Either way the two are related, which is the point.` },
      ],
      reveal: c => md`
In the simulated town, intercepts and slopes have a **correlation** of $\rho = ${c.T.rho}$: cafés with long morning waits tend to have the largest afternoon drops.

So the population of cafés is described by five numbers: the two averages, the two standard deviations (${c.T.sigma_a} for intercepts, ${c.T.sigma_b} for slopes), and $\rho$. Together they define a **joint distribution**: a cloud in the (intercept, slope) plane, not two separate bell curves.`,
    },
    {
      kind: 'interact', phase: 'explore', id: 'build-a-town',
      title: 'Build a town',
      body: md`
Each dot is one simulated café, placed by its intercept and its slope. The ellipse holds 89% of the population the cafés are drawn from.

Set the population correlation so that this sample of 20 cafés has a **sample correlation below −0.5**. Then press **New cafés** a few times and watch how much the sample correlation wobbles with only 20 cafés.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          controls: [{ id: 'rho', label: 'population correlation ρ', min: -0.9, max: 0.9, step: 0.1, value: 0 }, { id: 'again', label: 'New cafés', type: 'button' }],
          xLabel: 'intercept: morning wait (min)', yLabel: 'slope: afternoon − morning',
          view: s => {
            const p = c.popSample(s.rho, s.again), e = c.ellipse({ ...c.truePop, rho: s.rho });
            return {
              x: [0.5, 6.5], y: [-2.6, 0.6],
              curves: [{ x: e.x, y: e.y, color: 1, dash: true, label: '89% of the population' }],
              points: [{ xs: p.as, ys: p.bs, color: 0, label: 'one café' }],
              readout: md`Population correlation **${fmt(s.rho, 1)}**. Correlation in this sample of 20 cafés: **${fmt(p.r, 2)}**.`,
              out: { r: p.r },
            };
          },
        },
      }),
      check: (c, w) => (w.r < -0.5 ? true : { ok: false, msg: md`The sample correlation is ${fmt(w.r, 2)}. Make the cloud tilt downwards to the right.` }),
      solution: () => ({ rho: -0.7 }),
      hints: [md`A negative correlation tilts the ellipse so that high intercepts go with low (more negative) slopes.`, md`Try $\rho = -0.7$, the value used in the rest of the lesson.`],
      feedback: {
        right: (c, w) => md`Sample correlation ${fmt(w.r, 2)}. The same population gives quite different sample correlations from one set of 20 cafés to the next. A model fitted to 20 cafés will be correspondingly unsure about $\rho$.`,
        wrong: md`Not yet.`,
      },
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'A café never visited in the afternoon',
      body: c => md`
The robot visited a new café **5 times, mornings only**. Drag the vertical line to set the average wait it saw. The population is the simulated town (its five numbers taken as known, a simplification).

The thick vertical bar is the 89% interval for this café's **slope**, which the robot never observed. The thin bar on the left is what you would say about any café before visiting.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          controls: [{ id: 'rho', label: 'population correlation ρ', min: -0.9, max: 0.9, step: 0.1, value: c.T.rho }],
          handles: [{ id: 'm', axis: 'x', value: c.exA, label: 'observed morning mean' }],
          directLabels: false, xLabel: 'intercept: morning wait (min)', yLabel: 'slope: afternoon − morning',
          view: s => {
            const q = c.newCafe(s.rho, s.m), e = c.ellipse({ ...c.truePop, rho: s.rho }), z = c.z89, T = c.T;
            return {
              x: [0.5, 6.5], y: [-2.6, 0.6],
              curves: [
                { x: e.x, y: e.y, color: 1, dash: true, label: '89% of the population' },
                { fn: a => c.condSlope(s.rho, a), color: 2, label: 'expected slope given the intercept' },
              ],
              segments: [
                { x1: q.aMean, y1: q.bMean - z * q.bSd, x2: q.aMean, y2: q.bMean + z * q.bSd, color: 'var(--accent)', width: 5 },
                { x1: 0.8, y1: T.b - z * T.sigma_b, x2: 0.8, y2: T.b + z * T.sigma_b, width: 2 },
              ],
              points: [{ xs: [q.aMean], ys: [q.bMean], color: 0, r: 5, label: 'this café (posterior mean, 89% interval)' }, { xs: [0.8], ys: [T.b], color: 'var(--muted)', r: 3.5 }],
              texts: [{ x: 0.7, y: T.b - z * T.sigma_b, text: 'any café', dy: 16 }],
              readout: md`Morning mean **${fmt(s.m, 2)}** min. Expected slope **${fmt(q.bMean, 2)}**, 89% interval ${fmt(q.bMean - z * q.bSd, 2)} to ${fmt(q.bMean + z * q.bSd, 2)} (width ${fmt(2 * z * q.bSd, 2)}; before any visit the width is ${fmt(2 * z * T.sigma_b, 2)}).`,
              out: { bMean: q.bMean, bSd: q.bSd },
            };
          },
        },
      }),
      goal: 'Find a setting where the morning visits tell you nothing about this café\'s slope.',
      done: (c, w) => Math.abs(w.bMean - c.T.b) < 0.02 && Math.abs(w.bSd - c.T.sigma_b) < 0.01,
      solution: () => ({ rho: 0 }),
      feedback: {
        right: c => md`
With $\rho = 0$ the bar equals the "any café" bar wherever you drag the line. Morning data can only improve a slope estimate **through the correlation**.

At $\rho = ${c.T.rho}$ and a morning mean of ${c.exA}, the expected slope was ${fmt(c.exCafe.bMean, 2)} with a standard deviation of ${fmt(c.exCafe.bSd, 2)}, against ${c.T.b} and ${fmt(c.exCafe0.bSd, 2)} with no correlation. This is pooling in two dimensions: information flows between parameter types, not only between cafés.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'The varying-slopes model',
      body: c => md`
A **varying-slopes model** learns the population and the cafés at the same time. Each café's pair comes from a two-dimensional normal distribution:

$$\begin{pmatrix}\alpha_j \\ \beta_j\end{pmatrix} \sim \text{MVNormal}\!\left(\begin{pmatrix}\alpha \\ \beta\end{pmatrix},\ S\right)$$

The covariance matrix $S$ is built from $\sigma_\alpha$, $\sigma_\beta$ and the correlation $\qa{\rho}$, each with its own prior. The prior on the correlation is the **LKJ prior**, with one shape parameter $\eta$. With $\eta = 2$, used here, it is a gentle hump centred on zero, sceptical of correlations near $-1$ or $+1$.

Fitted with PyMC to 20 simulated cafés (5 morning and 5 afternoon visits each), the [[a:posterior for the correlation]] is shown as ${c.nDots} equally likely values. **${c.nRhoNeg} of the ${c.nDots} dots are below zero**: the model has learned the direction, weakly. The mean is ${fmt(c.est.rho, 2)}, the 89% interval ${fmt(c.rhoPI[0], 2)} to ${fmt(c.rhoPI[1], 2)}, against a true ${c.T.rho}. A correlation describes the population of cafés, so its sample size is 20, not 200.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          height: 240, yTicks: [], grid: false,
          view: () => ({
            x: [-1, 1], y: [0, 1], xLabel: 'correlation ρ between intercepts and slopes',
            dotplots: [{ values: c.rhoDots, bins: 30, color: 0, mark: v => v < 0 }],
            vlines: [{ x: 0, dash: true }, { x: c.T.rho, label: `true ρ = ${c.T.rho}` }],
          }),
        },
      }),
    },
    {
      kind: 'read', phase: 'name',
      title: 'Shrinkage in the plane',
      body: c => md`
For each café there are two estimates of its (intercept, slope) pair:

- [[b:unpooled]]: the café's own morning mean, and its afternoon mean minus its morning mean;
- [[a:partially pooled]]: the posterior mean from the varying-slopes model.

A line joins the two for each café. The dashed ellipses hold 50% and 89% of the [[c:population as the model estimated it]], the $\text{MVNormal}$ in the formula.

All ${c.nCloser} of the ${c.N} cafés end up closer to the centre of the ellipse. This is **shrinkage** in two dimensions: each point is pulled towards the joint distribution, intercept and slope together, not towards two separate averages. Switch the view to see the same lines on the scale of the waits themselves.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          controls: [{ id: 'scale', label: 'show', options: ['intercept and slope', 'morning and afternoon wait'], value: 'intercept and slope' }],
          height: 340,
          view: s => {
            const out = s.scale !== 'intercept and slope', map = out ? (a, b) => [a, a + b] : (a, b) => [a, b];
            const raw = c.a1.map((a, j) => map(a, c.b1[j])), pp = c.a2.map((a, j) => map(a, c.b2[j]));
            const e1 = c.ellipse(c.est, 0.5, map), e2 = c.ellipse(c.est, 0.89, map), f = c.far;
            return {
              x: [2, 5.6], y: out ? [0.9, 4.6] : [-2.3, 0.3],
              xLabel: out ? 'morning wait (min)' : 'intercept: morning wait (min)', yLabel: out ? 'afternoon wait (min)' : 'slope: afternoon − morning',
              curves: [{ x: e2.x, y: e2.y, color: 2, dash: true }, { x: e1.x, y: e1.y, color: 2, dash: true }],
              segments: raw.map((r, j) => ({ x1: r[0], y1: r[1], x2: pp[j][0], y2: pp[j][1], color: 'var(--foreground)', width: 1.2, opacity: 0.7 })),
              points: [
                { xs: raw.map(r => r[0]), ys: raw.map(r => r[1]), color: 1, r: 4.5, opacity: 1, ring: false },
                { xs: pp.map(r => r[0]), ys: pp.map(r => r[1]), color: 0, r: 4, opacity: 0.9, ring: true },
              ],
              texts: [{ x: raw[f][0], y: raw[f][1], text: `café ${f + 1}`, dx: 8, dy: -6 }],
              legend: [{ label: 'unpooled', color: 1, kind: 'dot' }, { label: 'partially pooled', color: 0, kind: 'dot' }, { label: 'estimated population (50%, 89%)', color: 2, dash: true }],
              readout: out
                ? md`On the outcome scale the estimated population tilts **upwards**: morning and afternoon waits have a correlation of about ${fmt(c.outCor, 2)}, because a busy café is busy all day.`
                : md`Estimated correlation between intercepts and slopes: ${fmt(c.est.rho, 2)}. Every line points inwards.`,
            };
          },
        },
      }),
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example: a slope from an intercept',
      body: c => md`
Take the town's population as known: average intercept $\alpha = ${c.T.a}$, average slope $\beta = ${c.T.b}$, $\sigma_\alpha = ${c.T.sigma_a}$, $\sigma_\beta = ${c.T.sigma_b}$, $\rho = ${c.T.rho}$. A café's morning wait is known to be ${c.exA} minutes. What slope do you expect for it, and how sure can you be?`,
      lines: [
        c => md`The café is $${c.exA} - ${c.T.a} = ${fmt(c.exA - c.T.a, 1)}$ minutes above the average intercept.`,
        c => md`Each minute of intercept shifts the expected slope by $\rho\,\sigma_\beta / \sigma_\alpha = ${c.T.rho} \times ${c.T.sigma_b} / ${c.T.sigma_a} = ${fmt(c.exK, 2)}$.`,
        c => md`Expected slope: $\beta + \rho\,\frac{\sigma_\beta}{\sigma_\alpha}(a - \alpha) = ${c.T.b} + (${fmt(c.exK, 2)})(${fmt(c.exA - c.T.a, 1)}) = ${fmt(c.exSlope, 2)}$.`,
        c => md`The slope is still uncertain, but less than before: its standard deviation falls from $\sigma_\beta = ${c.T.sigma_b}$ to $\sigma_\beta\sqrt{1 - \rho^2} \approx ${fmt(c.exSd, 2)}$.`,
      ],
      ask: c => md`Suppose $\rho$ were 0 instead of ${c.T.rho}. What would the expected slope of this café be, and why?`,
      options: c => [
        { text: `${c.T.b}, the average slope: without a correlation the intercept says nothing about the slope`, correct: true, why: md`The correction term is multiplied by $\rho$. At $\rho = 0$ it vanishes, and the standard deviation $\sigma_\beta\sqrt{1 - \rho^2}$ goes back to $\sigma_\beta$. All the information passes through the correlation.` },
        { text: '0: no correlation means no afternoon effect', misconception: 'slip', why: md`$\rho$ is the correlation between intercepts and slopes across cafés. It says nothing about the size of the average slope, which stays at $\beta$.` },
        { text: `${fmt(c.exSlope, 2)} still: the café's morning wait has not changed`, misconception: 'separate-shrinkage', why: md`The morning wait is the same, but it only informs the slope through $\rho$. With $\rho = 0$ the best guess for every café is the average slope.` },
      ],
    },
    {
      kind: 'numeric', phase: 'practice', id: 'conditional-slope', support: true,
      body: c => md`
Your turn, with the formula. Cafés have average morning wait (intercept) $\alpha = ${c.T.a}$ minutes and average afternoon change (slope) $\beta = ${c.T.b}$, with standard deviations $\sigma_\alpha = ${c.T.sigma_a}$ and $\sigma_\beta = ${c.T.sigma_b}$ and correlation $\rho = ${c.T.rho}$. The expected slope of a café whose intercept is $a$ is

$$\beta + \rho\,\frac{\sigma_\beta}{\sigma_\alpha}\,(a - \alpha)$$

A quiet café has a morning wait of ${c.prA} minutes. What slope do you expect for it?`,
      answer: c => ({ value: c.prSlope, tol: 0.02 }),
      digits: 3,
      hints: [c => md`The café is $${c.prA} - ${c.T.a} = ${fmt(c.prA - c.T.a, 1)}$ minutes from the average intercept: below it.`, c => md`Multiply that by $${c.T.rho} \times ${c.T.sigma_b} / ${c.T.sigma_a}$ and add the average slope.`],
      feedback: {
        right: c => md`$${c.T.b} + (${fmt(c.exK, 2)})(${fmt(c.prA - c.T.a, 1)}) = ${fmt(c.prSlope, 3)}$. A quiet café is expected to change less between morning and afternoon than the average café.`,
        wrong: c => md`Plug in: $${c.T.b} + (${c.T.rho}) \times (${c.T.sigma_b}/${c.T.sigma_a}) \times (${c.prA} - ${c.T.a}) = ${fmt(c.prSlope, 3)}$. Two negatives multiply to a positive correction.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'rho-sample-size',
      body: c => md`
A varying-slopes model is fitted to wait times from 20 cafés, 10 visits each: 200 observations. The cafés were simulated from a population in which intercepts and slopes have correlation ${c.T.rho}.

The posterior for that correlation has mean ${fmt(c.est.rho, 2)} and 89% interval ${fmt(c.rhoPI[0], 2)} to ${fmt(c.rhoPI[1], 2)}. Why is it so wide?`,
      options: [
        { text: 'A correlation between café-level parameters is learned from cafés, and there are only 20 of them', correct: true, why: md`The 200 visits pin down each café's own intercept and slope. How intercepts and slopes vary *together* is a property of the population of cafés, and 20 points are a small sample for a correlation.` },
        { text: 'It should not be: 200 observations are plenty, so the sampler must have failed', misconception: 'n-is-observations', why: md`The sample size that matters for a population-level parameter is the number of clusters. More visits per café would sharpen each café's pair, and barely help with the correlation.` },
        { text: 'A correlation between parameters cannot be learned from wait times, so this is just the prior', why: c => md`It can be learned, and it was: the posterior probability that the correlation is negative is ${pct(c.pRhoNeg, 0)}, against 50% under the prior.` },
      ],
      hints: [md`Ask what one "data point" for this correlation is.`],
    },
    {
      kind: 'choice', phase: 'practice', id: 'why-moved-most',
      body: c => md`
In a varying-slopes fit to 20 simulated cafés, every café had 10 visits. Café ${c.far + 1} moved furthest: its unpooled estimate was a morning wait of ${fmt(c.a1[c.far], 2)} minutes and a slope of ${fmt(c.b1[c.far], 2)}, and the model moved it to ${fmt(c.a2[c.far], 2)} and ${fmt(c.b2[c.far], 2)}. The estimated population has an average intercept of ${fmt(c.est.a, 2)} and an average slope of ${fmt(c.est.b, 2)} with a standard deviation of ${fmt(c.est.sb, 2)}.

Why did this café move the most?`,
      options: [
        { text: 'Its unpooled pair was the least plausible under the estimated population, so the prior and the data disagreed the most', correct: true, why: c => md`Its raw slope is ${fmt((c.b1[c.far] - c.est.b) / c.est.sb, 1)} population standard deviations above the average slope. With equal data everywhere, the size of the correction depends on how far the raw estimate sits from where the population says cafés live.` },
        { text: 'It had fewer visits than the others', misconception: 'slip', why: md`Every café had 5 morning and 5 afternoon visits. Sample size does drive shrinkage in unbalanced data, but not here.` },
        { text: 'Only its slope was extreme, so only its slope should have moved', misconception: 'separate-shrinkage', why: md`The prior is on the pair. The afternoon data fix the sum of intercept and slope, so changing the slope forces the intercept to change too.` },
      ],
      hints: [md`Compare the café's raw slope with the population's average slope and standard deviation.`],
    },
    {
      kind: 'choice', phase: 'practice', id: 'does-pooling-pay',
      title: 'Does it pay?',
      body: c => md`
A check with known truth. Simulate ${c.nSim.toLocaleString('en-GB')} cafés from a population in which intercepts and slopes have correlation ${c.T.rho}, each visited 5 times in the morning and 5 in the afternoon. Estimate every slope three ways:

1. **raw**: afternoon mean minus morning mean;
2. **slopes only**: shrink using the population of slopes, ignoring the correlation;
3. **joint**: shrink using the joint population of intercepts and slopes.

Which ordering of typical error against the true slopes do you expect, smallest first?`,
      options: [
        { text: 'Joint, then slopes only, then raw', correct: true, why: c => md`Each step uses more of what is known about the population. Root mean squared error: raw ${fmt(c.sim.raw, 3)}, slopes only ${fmt(c.sim.indep, 3)}, joint ${fmt(c.sim.corr, 3)} (population taken as known). That is an average over many cafés. In the single PyMC fit to 20 cafés the joint model also beat independent priors (${fmt(c.fit.slope.corr, 3)} against ${fmt(c.fit.slope.indep, 3)}), but the raw estimates happened to be unusually accurate in that sample (${fmt(c.fit.slope.raw, 3)}) and beat both. Shrinkage is a bet that wins on average, not in every sample.` },
        { text: 'Raw first: it is the only one that is unbiased for each café', misconception: 'shrinkage-is-bias-only', why: c => md`It is unbiased café by café, but noisy. Shrinkage accepts a little bias for a larger cut in variance: raw ${fmt(c.sim.raw, 3)} against ${fmt(c.sim.corr, 3)} for the joint estimate.` },
        { text: 'Slopes only and joint tie: intercepts carry no information about slopes', why: c => md`They do when the two are correlated: ${fmt(c.sim.indep, 3)} for slopes only against ${fmt(c.sim.corr, 3)} for joint.` },
      ],
      hints: [md`Which estimate uses the most information about the population, and does extra correct information ever hurt on average?`],
    },
    {
      kind: 'choice', phase: 'transfer', id: 'two-correlations',
      title: 'Two correlations, one town',
      body: c => md`
A varying-slopes model of café wait times estimates a correlation of ${fmt(c.est.rho, 2)} between intercepts (morning wait) and slopes (afternoon minus morning).

A colleague plots each café's average morning wait against its average afternoon wait and finds a clearly **positive** correlation. They conclude that the model's negative correlation must be wrong. What do you tell them?`,
      options: [
        { text: 'Both are right: they describe the same population in two parameterisations', correct: true, why: c => md`Afternoon wait is intercept plus slope. A busy café has a long wait all day (positive correlation between the two waits, about ${fmt(c.outCor, 2)} from the model's own estimates) and also the largest drop (negative correlation between intercept and slope). A correlation is a statement about a particular pair of quantities.` },
        { text: 'The plot is right and the model is wrong: data beat parameters', misconception: 'param-corr-is-outcome-corr', why: md`The plot and the parameter are about different pairs of quantities. The model's estimates imply the positive correlation in the plot.` },
        { text: 'The model is right and the plot is wrong, because raw averages are noisy', why: md`Noise weakens a correlation, but it does not make this one up. Busy cafés really are busy in both halves of the day.` },
      ],
      hints: [md`Write the afternoon wait in terms of the intercept and the slope.`],
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-varying-slopes',
      title: 'From memory',
      body: md`Without looking back: in a varying-slopes model, what describes the population of clusters, what does the correlation make possible, and what is the sample size for learning that correlation?`,
      model: md`
Each cluster has a pair of parameters (intercept, slope), and the population is a joint distribution: two averages, two standard deviations and a correlation, with an LKJ prior on the correlation.

The correlation lets information flow between parameter types: knowing a cluster's intercept shifts and sharpens the estimate of its slope, and shrinkage pulls each pair towards the joint distribution. With zero correlation none of that happens. The correlation is learned from the clusters, so its sample size is the number of clusters, not the number of observations.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: c => md`
- With varying slopes each cluster has a **pair** of parameters, and the population is a joint distribution: two averages, two standard deviations and a **correlation**.
- The correlation lets information flow between parameter types. A café seen only in the morning already has an informed slope, but only if $\rho \neq 0$.
- **Shrinkage** is towards the joint distribution: points move inwards across the ellipse, intercept and slope together.
- The **LKJ prior** regularises the correlation the way an exponential prior regularises a standard deviation. With few clusters the correlation stays uncertain (here ${fmt(c.est.rho, 2)}, 89% interval ${fmt(c.rhoPI[0], 2)} to ${fmt(c.rhoPI[1], 2)}, from 20 cafés).
- Pooling improves estimates on average, not in every dataset.

Next: effects that are correlated because of who interacts with whom.`,
    },
  ],
};
