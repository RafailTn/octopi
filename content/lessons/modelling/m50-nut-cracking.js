import { md, fmt, pct } from '../../../app/runtime/md.js';

export default {
  id: 'm50-nut-cracking',
  title: 'Differential equations for nut cracking',
  track: 'modelling',
  minutes: 14,
  question: 'Young chimpanzees crack few nuts and adults crack many. What growth process would produce that curve, and what does writing it down buy you over a regression on age?',
  summary: 'Turn a growth equation into a rate model, fit it to the chimpanzee nut-cracking data, read its parameters, and say why it extrapolates and interprets better than a plain Poisson regression on age.',
  prereqs: ['m46-mechanistic', 'm33-poisson', 'm05-quap'],
  sources: [
    { book: 'sr', chapter: 16, section: '16.3' },
    { note: '16 - Generalized Linear Madness' },
  ],
  misconceptions: {
    'better-waic-means-true-mechanism': 'Treating a lower WAIC as proof that the mechanism is the true one',
    'band-is-data-spread': 'Reading the interval around a fitted curve as the range the data should fall in',
    'all-parameters-vary': 'Letting every parameter of a mechanistic model vary by individual because the software allows it',
    'linear-growth-forever': 'Extending a trend fitted to a limited age range as if it carried on',
  },
  data: { d: 'rethinking/Panda_nuts' },

  setup({ data, E }) {
    const S = E.summary, lp = E.fit.lp;
    const d = data.d;
    const N = d.length;
    const ageYr = d.map(r => r.age), maxAge = S.max(ageYr), minAge = S.min(ageYr);
    const age = ageYr.map(a => a / maxAge), n = d.map(r => r.nuts_opened), sec = d.map(r => r.seconds);
    const nChimps = new Set(d.map(r => r.chimpanzee)).size;
    const zeros = n.filter(v => v === 0).length;
    const rate = n.map((v, i) => v / sec[i]);
    // Mechanistic mean rate at relative age a. S is the strength share, theta the returns.
    const strength = (k, a) => 1 - Math.exp(-k * a);
    const lam = (phi, k, th, a) => phi * Math.pow(strength(k, a), th);
    const logLik = (phi, k, th) => n.reduce((s, ni, i) => s + lp.poisson(ni, sec[i] * lam(phi, k, th, age[i])), 0);
    // Posterior on the log scale: lognormal priors from the notes.
    const priorMed = { phi: 1, k: 2, th: 5 }, priorSd = { phi: 0.1, k: 0.25, th: 0.25 };
    const logPost = ([a, b, c]) => lp.normal(a, Math.log(priorMed.phi), priorSd.phi) + lp.normal(b, Math.log(priorMed.k), priorSd.k) +
      lp.normal(c, Math.log(priorMed.th), priorSd.th) + logLik(Math.exp(a), Math.exp(b), Math.exp(c));
    const q = E.fit.quap(logPost, [0, Math.log(2), Math.log(5)], ['lphi', 'lk', 'lth']);
    const est = { phi: Math.exp(q.coef.lphi), k: Math.exp(q.coef.lk), th: Math.exp(q.coef.lth) };
    const draws = q.sample(2000, 'm50-post');
    const pd = draws.map(v => ({ phi: Math.exp(v.lphi), k: Math.exp(v.lk), th: Math.exp(v.lth) }));
    const pi = key => S.pi(pd.map(v => v[key]), 0.89);
    const ci = { phi: pi('phi'), k: pi('k'), th: pi('th') };
    // Log likelihood at the posterior mode in log coordinates.
    const llReference = logLik(est.phi, est.k, est.th);
    // Without the priors the likelihood alone runs towards a near-step curve (very large k and theta).
    const mle = E.fit.quap(([a, b, c]) => logLik(Math.exp(a), Math.exp(b), Math.exp(c)), [0, Math.log(5), Math.log(8)], ['a', 'b', 'c']);
    const flat = { k: Math.exp(mle.coef.b), th: Math.exp(mle.coef.c), ll: logLik(Math.exp(mle.coef.a), Math.exp(mle.coef.b), Math.exp(mle.coef.c)) };
    const flatGain = flat.ll - llReference;
    const start = { phi: 1, k: 2, th: 5 };
    const handSol = { phi: 0.87, k: 6, th: 9.8 };
    const short = (phi, k, th) => llReference - logLik(phi, k, th);
    const shortStart = short(start.phi, start.k, start.th), shortSol = short(handSol.phi, handSol.k, handSol.th), goal = 2;

    // Plain Poisson GLM on age, log(seconds) as offset.
    const qg = E.fit.quap(([a, b]) => lp.normal(a, 0, 3) + lp.normal(b, 0, 3) + n.reduce((s, ni, i) => s + lp.poisson(ni, sec[i] * Math.exp(a + b * age[i])), 0), [-2, 1], ['a', 'b']);
    const glmRate = ageY => Math.exp(qg.coef.a + qg.coef.b * ageY / maxAge);
    const mechRate = ageY => lam(est.phi, est.k, est.th, ageY / maxAge);
    const sg = qg.sample(2000, 'm50-glm');
    const llM = draws.map(v => n.map((ni, i) => lp.poisson(ni, sec[i] * lam(Math.exp(v.lphi), Math.exp(v.lk), Math.exp(v.lth), age[i]))));
    const llG = sg.map(v => n.map((ni, i) => lp.poisson(ni, sec[i] * Math.exp(v.a + v.b * age[i]))));
    const wm = E.bayes.waic(llM), wg = E.bayes.waic(llG);
    const diffSe = Math.sqrt(N * S.variance(wg.pointwise.map((v, i) => v - wm.pointwise[i])));
    const waicGap = wg.waic - wm.waic;

    // Band for the mean rate (not for bouts), on a grid of ages.
    const grid = S.linspace(minAge - 0.5, maxAge, 60).filter(a => a >= 2);
    const band = { x: grid, y: grid.map(mechRate), lo: [], hi: [] };
    for (const a of grid) { const v = pd.map(p => lam(p.phi, p.k, p.th, a / maxAge)); band.lo.push(S.quantile(v, 0.055)); band.hi.push(S.quantile(v, 0.945)); }
    let outside = 0;
    for (let i = 0; i < N; i++) {
      const v = pd.map(p => lam(p.phi, p.k, p.th, age[i])), lo = S.quantile(v, 0.055), hi = S.quantile(v, 0.945);
      if (rate[i] < lo || rate[i] > hi) outside++;
    }
    const outsideShare = outside / N;
    const jr = new E.RNG('m50-jitter');
    const jitter = ageYr.map(a => a + jr.unif(-0.25, 0.25));

    // Euler steps of the growth equation, one year at a time, against the closed form.
    const kYr = est.k / maxAge;
    const euler = [0]; for (let t = 1; t <= maxAge; t++) euler.push(euler[t - 1] + kYr * (1 - euler[t - 1]));
    const eulerErr = Math.max(...euler.map((v, t) => Math.abs(v - strength(est.k, t / maxAge))));

    // Prior predictive curves for the figure.
    const priorCurves = seed => {
      const r = new E.RNG(`m50-prior-${seed}`), out = [];
      for (let i = 0; i < 30; i++) out.push({ phi: Math.exp(r.normal(0, priorSd.phi)), k: Math.exp(r.normal(Math.log(priorMed.k), priorSd.k)), th: Math.exp(r.normal(Math.log(priorMed.th), priorSd.th)) });
      return out;
    };
    const rp = new E.RNG('m50-prior-share'); let overOne = 0, nPrior = 20000;
    for (let i = 0; i < nPrior; i++) { const phi = Math.exp(rp.normal(0, priorSd.phi)); if (phi > 1.3) overOne++; }
    const priorOver = overOne / nPrior;

    // Worked example and practice numbers.
    const par = { phi: 0.87, k: 6, th: 9.8 };
    const ex = { age: 8, secs: 40 }; ex.rel = ex.age / maxAge; ex.s = strength(par.k, ex.rel); ex.sTh = Math.pow(ex.s, par.th); ex.rate = par.phi * ex.sTh; ex.nuts = ex.rate * ex.secs;
    const p1 = { age: 4, secs: 30 }; p1.rel = p1.age / maxAge; p1.s = strength(par.k, p1.rel); p1.nuts = par.phi * Math.pow(p1.s, par.th) * p1.secs;
    const p2 = { share: 0.9 }; p2.years = -Math.log(1 - p2.share) / par.k * maxAge;
    const far = 30, glmFar = glmRate(far), mechFar = mechRate(far), mechPlateau = est.phi;
    const glmAt16 = glmRate(maxAge), mechAt16 = mechRate(maxAge);
    return {
      N, nChimps, zeros, ageYr, age, maxAge, minAge, n, sec, rate, jitter, est, ci, par, start, handSol, shortStart, shortSol, goal, short, flat, flatGain, lam, strength,
      band, outsideShare, outside, euler, eulerErr, kYr, priorCurves, priorOver, priorMed, ex, p1, p2, wm: wm.waic, wg: wg.waic, waicGap, diffSe,
      glmRate, mechRate, far, glmFar, mechFar, mechPlateau, glmAt16, mechAt16, glmSlope: qg.coef.b, maxSec: S.max(sec), minSec: S.min(sec), medSec: S.median(sec),
      pWm: wm.pWaic, pWg: wg.pWaic,
    };
  },

  claims: [
    c => c.N === 84 && c.nChimps === 22 && c.maxAge === 16 && c.minAge === 3 && c.zeros === 23,
    c => Math.abs(c.est.phi - 0.87) < 0.03 && Math.abs(c.est.k - 6.0) < 0.3 && Math.abs(c.est.th - 9.7) < 0.7,
    c => c.ci.phi[0] < c.est.phi && c.est.phi < c.ci.phi[1] && c.ci.k[0] < c.est.k && c.est.k < c.ci.k[1],
    c => c.shortStart > 100 && c.shortSol < c.goal - 1 && c.shortSol > -1,                              // the sliders start far from the goal; the rounded fit reaches it
    c => c.eulerErr < 0.09,                                                          // yearly Euler steps follow the closed form
    c => Math.abs(c.strength(6, 0.5) - (1 - Math.exp(-3))) < 1e-12,
    c => c.ex.nuts > 15 && c.ex.nuts < 30 && Math.abs(c.ex.rate - 0.5) < 0.1,
    c => c.p1.nuts > 1 && c.p1.nuts < 4,
    c => Math.abs(c.p2.years - 6.14) < 0.01,
    c => c.waicGap > 100 && c.waicGap > 2 * c.diffSe && c.wm < c.wg,                 // the mechanistic curve predicts much better
    c => c.glmFar > 2 && c.mechFar < 1 && c.glmFar > 3 * c.mechFar,                  // the GLM runs away beyond the data
    c => Math.abs(c.mechFar - c.mechPlateau) < 0.01,                                 // plateau equals phi
    c => c.glmAt16 < 1.2 && c.mechAt16 < c.mechPlateau,                              // both are sensible inside the data
    c => c.outsideShare > 0.5,                                                       // most bouts lie outside the band for the mean rate
    c => c.priorOver < 0.01,
    c => c.flat.k > 20 && c.flat.th > 50 && c.flatGain > 10,                          // the likelihood alone prefers a near-step curve
  ],

  steps: [
    {
      kind: 'read', phase: 'hook',
      title: 'Chimpanzees cracking nuts',
      body: c => md`
Chimpanzees in the Ivory Coast crack *Panda oleosa* nuts with stone hammers. The dataset has ${c.N} **bouts** by ${c.nChimps} chimpanzees aged ${c.minAge} to ${c.maxAge} years: how many nuts were opened, and how many seconds the bout lasted (from ${fmt(c.minSec, 1)} to ${fmt(c.maxSec, 0)}, median ${fmt(c.medSec, 0)}). ${c.zeros} of the ${c.N} bouts opened no nuts.

In the figure each dot is one bout, as nuts per second. Dots are nudged sideways so that bouts at the same age do not overlap. Young chimpanzees open almost nothing, and older ones open more.

The question is how the **rate** depends on age, and what in the animal is changing as it ages.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          height: 280,
          view: () => ({
            x: [2, 17], y: [0, 1.4], xLabel: 'age (years)', yLabel: 'nuts per second',
            points: [{ xs: c.jitter, ys: c.rate, color: 1, r: 3.5, opacity: 0.7, label: 'one bout' }],
            legend: [{ label: 'one bout (nuts opened / seconds)', color: 1, kind: 'dot' }],
          }),
        },
      }),
    },
    {
      kind: 'predict', phase: 'hook',
      title: 'What shape is the curve?',
      body: md`The older a chimpanzee, the stronger it is, and strength helps with lifting a heavy hammer. Chimpanzees stop growing in their early teens. What shape should the average nuts-per-second curve take as age goes from 3 to 16?`,
      options: [
        { text: 'Rising slowly at first, then steeply, then levelling off', correct: true, why: md`Strength grows quickly when young and then stops, and the rate depends on strength in a compounding way, so the rate lags behind and then flattens once growth is complete.` },
        { text: 'A straight line rising for ever', misconception: 'linear-growth-forever', why: md`A straight line has no ceiling. Nothing stops growing for ever, and nothing opens more than one nut at a time per hammer swing.` },
        { text: 'Rising faster and faster, like compound interest', misconception: 'linear-growth-forever', why: md`Growth speeds up only while the chimpanzee is still growing. A body has a final size, so eventually the curve must stop rising.` },
      ],
      reveal: md`Next you will fit a curve of exactly this shape by hand, then see where it comes from.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'Fit the curve by hand',
      body: c => md`
The line is the mean rate $\lambda = \phi\,(1 - e^{-k\,t})^{\theta}$ for a chimpanzee at **relative age** $t$ (age divided by the oldest age, ${c.maxAge} years). Three numbers shape it:

- $\phi$: the rate the curve levels off at, in nuts per second;
- $k$: how fast strength grows with age;
- $\theta$: how strongly strength turns into nuts.

The **signed gap** is the reference log likelihood minus yours. The reference fit uses priors. A negative gap means your curve gives the data a higher likelihood, even if the priors favour the reference. Start from the prior medians and move one slider at a time.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          height: 330,
          controls: [
            { id: 'phi', label: 'plateau rate φ (nuts per second)', min: 0.3, max: 1.5, step: 0.01, value: c.start.phi },
            { id: 'k', label: 'growth rate k (per relative age)', min: 0.5, max: 12, step: 0.1, value: c.start.k },
            { id: 'th', label: 'returns to strength θ', min: 1, max: 20, step: 0.1, value: c.start.th },
          ],
          view: s => {
            const xs = Array.from({ length: 80 }, (_, i) => 2 + (i * 14) / 79), miss = c.short(s.phi, s.k, s.th);
            return {
              x: [2, 17], y: [0, 1.4], xLabel: 'age (years)', yLabel: 'nuts per second',
              points: [{ xs: c.jitter, ys: c.rate, color: 1, r: 3.5, opacity: 0.7, label: 'bouts' }],
              curves: [{ x: xs, y: xs.map(a => c.lam(s.phi, s.k, s.th, a / c.maxAge)), color: 0, label: 'mean rate' }],
              readout: md`Reference minus your log likelihood · **${fmt(miss, 1)}**. Goal: below ${c.goal}.`,
              out: { miss },
            };
          },
        },
      }),
      goal: c => `Bring the signed log-likelihood gap below ${c.goal}.`,
      done: (c, w) => w.miss < c.goal,
      solution: c => ({ phi: c.handSol.phi, k: c.handSol.k, th: c.handSol.th }),
      hints: [
        md`The curve levels off for the oldest chimpanzees at a rate near the top of the dots there.`,
        md`Raise $k$ until the curve takes off at the right age, then use $\theta$ to set how sharp the climb is.`,
      ],
      feedback: {
        right: (c, w) => md`
Signed gap ${fmt(w.miss, 2)}. A computer search that also uses the priors gives $\phi = ${fmt(c.est.phi, 2)}$, $k = ${fmt(c.est.k, 1)}$, $\theta = ${fmt(c.est.th, 1)}$. Different parameter settings can fit almost equally well. Notice how large $k$ is: strength reaches almost its final value well before the chimpanzee is full grown.

The priors matter here. Without them, the likelihood alone keeps pushing $k$ and $\theta$ upwards (to about ${fmt(c.flat.k, 0)} and beyond), towards a near-step curve that fits the bouts better by ${fmt(c.flatGain, 0)} log-likelihood units. The biological priors discourage such abrupt growth.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'Where the curve comes from',
      body: c => md`
Assume strength is what limits nut cracking. In an animal that stops growing, mass increases in proportion to the distance left to its maximum. Writing $\qa{S}$ for the share of full strength reached at relative age $t$:

$$\frac{d\qa{S}}{dt} = k\,(1 - \qa{S}) \quad\Rightarrow\quad \qa{S}(t) = 1 - e^{-k t}$$

This equation has a closed-form solution, so, unlike the hare and lynx equations, no numerical solver is needed when fitting. The dots in the figure show it anyway: stepping the equation forward one year at a time lands within ${fmt(c.eulerErr, 2)} of the exact curve.

Strength helps in compounding ways (heavier hammer, faster swing, better lever), so the rate rises faster than strength:

$$\qb{\lambda}(t) = \phi\,\qa{S}(t)^{\theta}, \qquad \theta > 1$$

The figure shows [[a:the strength share $S$]] and [[b:the rate $\lambda$]] for the fitted values. Strength is nearly complete well before the rate is.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          height: 300, directLabels: false,
          view: () => {
            const xs = Array.from({ length: 80 }, (_, i) => (i * c.maxAge) / 79);
            return {
              x: [0, 17], y: [0, 1.05], xLabel: 'age (years)', yLabel: 'strength share, or nuts per second',
              curves: [
                { x: xs, y: xs.map(a => c.strength(c.est.k, a / c.maxAge)), color: 0, label: 'strength share S' },
                { x: xs, y: xs.map(c.mechRate), color: 1, dash: true, label: 'rate λ (nuts per second)' },
              ],
              points: [{ xs: c.euler.map((_, t) => t), ys: c.euler, color: 0, r: 3, label: 'yearly steps of the equation' }],
            };
          },
        },
      }),
    },
    {
      kind: 'read', phase: 'name',
      title: 'Likelihood, priors and the offset',
      body: c => md`
Each bout is a count of nuts opened in $d_i$ seconds, so use a Poisson likelihood with the model rate **multiplied by the duration**:

$$n_i \sim \text{Poisson}(\lambda_i), \qquad \lambda_i = d_i\,\phi\,(1 - e^{-k\,t_i})^{\theta}$$

Here the rate is modelled directly. In the Poisson GLM of earlier lessons the same bout length entered as an offset on the log scale, $\log d_i$.

The priors come from the science: $\phi \sim \text{Log-Normal}(\log 1, 0.1)$ (about a nut a second for an expert), $k \sim \text{Log-Normal}(\log ${c.priorMed.k}, 0.25)$ and $\theta \sim \text{Log-Normal}(\log ${c.priorMed.th}, 0.25)$. With three parameters multiplied together, check the **prior predictive** curves: each is one draw from the priors. Only ${pct(c.priorOver, 1)} of prior draws put the plateau above 1.3 nuts per second.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          height: 280,
          controls: [{ id: 'again', label: 'New prior draws', type: 'button' }],
          view: s => {
            const xs = Array.from({ length: 50 }, (_, i) => (i * 1.5) / 49);
            return {
              x: [0, 1.5], y: [0, 1.6], xLabel: 'relative age (1 = oldest chimpanzee)', yLabel: 'nuts per second',
              curves: c.priorCurves(s.again).map(p => ({ x: xs, y: xs.map(a => c.lam(p.phi, p.k, p.th, a)), color: 0 })),
              texts: [{ x: 0.75, y: 1.5, text: 'each line is one draw from the priors' }],
            };
          },
        },
      }),
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example: a bout at age 8',
      body: c => md`
Use $\phi = ${c.par.phi}$, $k = ${c.par.k}$, $\theta = ${c.par.th}$ and the oldest age ${c.maxAge} years. A chimpanzee aged **${c.ex.age}** works for **${c.ex.secs} seconds**. How many nuts do you expect it to open?`,
      lines: [
        c => md`Relative age: $t = ${c.ex.age} / ${c.maxAge} = ${fmt(c.ex.rel, 2)}$.`,
        c => md`Strength share: $S = 1 - e^{-${c.par.k} \times ${fmt(c.ex.rel, 2)}} = ${fmt(c.ex.s, 3)}$. Nearly full strength already.`,
        c => md`Rate: $\lambda = ${c.par.phi} \times ${fmt(c.ex.s, 3)}^{${c.par.th}} = ${c.par.phi} \times ${fmt(c.ex.sTh, 2)} = ${fmt(c.ex.rate, 2)}$ nuts per second.`,
        c => md`Expected nuts in the bout: $${fmt(c.ex.rate, 2)} \times ${c.ex.secs} = ${fmt(c.ex.nuts, 1)}$. The actual count is Poisson around that.`,
      ],
      ask: c => md`This chimpanzee has ${pct(c.ex.s, 0)} of full strength but only ${pct(c.ex.sTh, 0)} of the plateau rate. Why?`,
      options: [
        { text: 'The exponent $\\theta$ is much larger than 1, so a small shortfall in strength becomes a large shortfall in rate', correct: true, why: c => md`Raising ${fmt(c.ex.s, 3)} to the power ${c.par.th} shrinks it a lot. That is the compounding assumed: a slightly weaker animal swings a slightly lighter hammer slightly slower, and every factor multiplies.` },
        { text: 'Poisson counts are always below the mean rate', misconception: 'slip', why: md`A Poisson count scatters evenly around its mean. The gap is in the mean rate itself, from the exponent.` },
        { text: 'The model is wrong for chimpanzees of age 8', why: md`Nothing here is wrong: the example only evaluates the equation. Whether the model fits is a separate question, which the data decide.` },
      ],
    },
    {
      kind: 'numeric', phase: 'practice', id: 'expected-nuts', support: true,
      body: c => md`
Use $\phi = ${c.par.phi}$, $k = ${c.par.k}$, $\theta = ${c.par.th}$ and the oldest age ${c.maxAge} years. A chimpanzee aged **${c.p1.age}** works for **${c.p1.secs} seconds**.

$$\text{expected nuts} = d\,\phi\,(1 - e^{-k t})^{\theta}, \qquad t = \frac{\text{age}}{${c.maxAge}}$$

What is the expected number of nuts opened?`,
      answer: c => ({ value: c.p1.nuts, tol: 0.2 }),
      digits: 1,
      hints: [c => md`First $t = ${c.p1.age}/${c.maxAge} = ${fmt(c.p1.rel, 2)}$, then $S = 1 - e^{-${c.par.k} t}$.`, c => md`$S = ${fmt(c.p1.s, 3)}$. Raise it to the power ${c.par.th}, times ${c.par.phi}, times ${c.p1.secs}.`],
      feedback: {
        right: c => md`$S = ${fmt(c.p1.s, 3)}$, $\lambda = ${fmt(c.par.phi * Math.pow(c.p1.s, c.par.th), 3)}$ nuts per second, times ${c.p1.secs} seconds is ${fmt(c.p1.nuts, 1)} nuts.`,
        wrong: c => md`Work in steps: $t = ${fmt(c.p1.rel, 2)}$, $S = ${fmt(c.p1.s, 3)}$, then $\lambda = ${c.par.phi} \times S^{${c.par.th}} = ${fmt(c.par.phi * Math.pow(c.p1.s, c.par.th), 3)}$, and multiply by ${c.p1.secs} seconds: ${fmt(c.p1.nuts, 1)}.`,
      },
    },
    {
      kind: 'numeric', phase: 'practice', id: 'age-at-share',
      body: c => md`
With growth rate $k = ${c.par.k}$ per relative age and oldest age ${c.maxAge} years, strength follows $S(t) = 1 - e^{-k t}$.

At what **age in years** has a chimpanzee reached ${pct(c.p2.share, 0)} of its full strength?`,
      answer: c => ({ value: c.p2.years, tol: 0.2 }),
      digits: 1,
      unit: 'years',
      hints: [c => md`Set $1 - e^{-k t} = ${c.p2.share}$, so $e^{-k t} = ${fmt(1 - c.p2.share, 2)}$.`, md`Take logs: $t = -\ln(0.1)/k$, then convert from relative age to years.`],
      feedback: {
        right: c => md`$t = -\ln(${fmt(1 - c.p2.share, 2)})/${c.par.k} = ${fmt(c.p2.years / c.maxAge, 3)}$ in relative age, which is ${fmt(c.p2.years, 1)} years. Strength is almost complete in the middle of the age range, which is why the rate curve flattens before the oldest age.`,
        wrong: c => md`Solve $e^{-k t} = ${fmt(1 - c.p2.share, 2)}$: $t = \ln(10)/${c.par.k} = ${fmt(c.p2.years / c.maxAge, 3)}$. That is relative age, so multiply by ${c.maxAge} years: ${fmt(c.p2.years, 1)}.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'band-reading',
      title: 'Reading the fitted band',
      body: c => md`
The line is the posterior mean rate. The shaded band is the 89% interval for the **mean rate** at each age, from ${pct(0.89, 0)} of posterior draws of $(\phi, k, \theta)$ (quadratic approximation). The dots are bouts.

${c.outside} of ${c.N} bouts (${pct(c.outsideShare, 0)}) lie outside the band. What does that say?`,
      widget: c => ({
        type: 'fnplot',
        params: {
          height: 300,
          view: () => ({
            x: [2, 17], y: [0, 1.4], xLabel: 'age (years)', yLabel: 'nuts per second',
            points: [{ xs: c.jitter, ys: c.rate, color: 1, r: 3.5, opacity: 0.7, label: 'bouts' }],
            curves: [{ x: c.band.x, y: c.band.y, band: { lo: c.band.lo, hi: c.band.hi }, color: 0, label: 'posterior mean rate' }],
          }),
        },
      }),
      options: c => [
        { text: 'Nothing is wrong. The band is the uncertainty in the average rate, and single bouts scatter around that average with Poisson noise', correct: true, why: md`The band narrows with more data, but a single short bout has Poisson variation that no amount of data removes: a rate of 0.5 per second in a ${fmt(c.medSec, 0)}-second bout gives about ${fmt(0.5 * c.medSec, 0)} nuts, give or take several.` },
        { text: 'The model is badly wrong, since an 89% interval should contain about 89% of the dots', misconception: 'band-is-data-spread', why: md`That would be true of a prediction interval for new bouts, not of an interval for the mean rate. The band answers "where is the average curve?", not "where will the next bout fall?".` },
        { text: 'The band is too narrow because quadratic approximation understates uncertainty', why: md`Quadratic approximation can be rough for skewed posteriors, but that is a separate issue. The interval is for the mean rate, so most single bouts are expected to lie outside it however well it is computed.` },
      ],
      hints: [md`Ask what the band is an interval for: the average, or an individual bout?`],
    },
    {
      kind: 'choice', phase: 'transfer', id: 'extrapolate',
      title: 'Beyond the data',
      body: c => md`
The figure extends both fits to age 30, well beyond the oldest observed chimpanzee (${c.maxAge}). The dashed line is a Poisson GLM, $\log \lambda = \log d + a + b\,\text{age}$. It has WAIC ${fmt(c.wg, 0)}; the growth model has ${fmt(c.wm, 0)} (lower is better; the gap of ${fmt(c.waicGap, 0)} is ${fmt(c.waicGap / c.diffSe, 1)} standard errors of the difference).

At age ${c.far} the GLM gives ${fmt(c.glmFar, 1)} nuts per second and the growth model ${fmt(c.mechFar, 2)}. What is the sound conclusion?`,
      widget: c => ({
        type: 'fnplot',
        params: {
          height: 300,
          view: () => {
            const xs = Array.from({ length: 80 }, (_, i) => 2 + (i * 28) / 79);
            return {
              x: [2, 30], y: [0, 4.5], xLabel: 'age (years)', yLabel: 'nuts per second',
              points: [{ xs: c.jitter, ys: c.rate, color: 1, r: 3, opacity: 0.6, label: 'bouts' }],
              curves: [
                { x: xs, y: xs.map(c.mechRate), color: 0, label: 'growth model' },
                { x: xs, y: xs.map(c.glmRate), color: 3, dash: true, label: 'Poisson GLM on age' },
              ],
              vlines: [{ x: c.maxAge, label: 'oldest observed' }],
            };
          },
        },
      }),
      options: c => [
        { text: 'The GLM runs away because a straight line on the log scale never stops, while the growth model levels off at its plateau by construction', correct: true, why: md`The GLM implies an old chimpanzee opens ${fmt(c.glmFar, 1)} nuts per second, several times the ceiling the science suggests. The growth curve cannot go beyond $\phi$, so it extrapolates sensibly. A lower WAIC is evidence of better predictions for bouts like these, not proof the mechanism is true.` },
        { text: 'The growth model must be the true mechanism, since its WAIC is lower', misconception: 'better-waic-means-true-mechanism', why: md`WAIC measures expected prediction on similar data. It does not identify the process. The model has a theoretical motivation, which is what supports the mechanism.` },
        { text: 'Both models fit the observed ages, so beyond them either is as good a guess as the other', misconception: 'linear-growth-forever', why: md`They agree only inside the data. Outside, the structure of each model decides, and one has a ceiling built from biology while the other has none.` },
      ],
      hints: [md`What happens to $e^{a + b\,\text{age}}$ as age grows? What happens to $(1 - e^{-k t})^\theta$?`],
    },
    {
      kind: 'choice', phase: 'transfer', id: 'which-vary',
      title: 'Which parameter may differ by animal?',
      body: md`
The data contain a sex column and a chimpanzee identifier. You extend the model so that some parameters differ between chimpanzees: partially pooled individual deviations, or a separate value for each sex. The parameters are $\phi$ (plateau rate), $k$ (growth rate) and $\theta$ (returns to strength, from the mechanics of hammer and lever).

Which is the least defensible to vary by individual, and why?`,
      hints: [md`Ask which parameter describes the animal, and which describes the physics.`],
      options: [
        { text: '$\\theta$: it describes how strength turns into nut opening, a property of the physics, not of one animal', correct: true, why: md`Nothing in the mathematics forbids letting $\theta$ vary. The science does: levers work the same way in every chimpanzee. Adult males are heavier, so $\\phi$ or $k$ by sex has an obvious reason.` },
        { text: '$\\phi$: the plateau rate cannot differ between animals', misconception: 'all-parameters-vary', why: md`It can and plausibly does, through skill, hammer choice or body size. It is the natural parameter to give individual deviations.` },
        { text: 'None: any parameter the software allows should vary, since more flexibility fits better', misconception: 'all-parameters-vary', why: md`More flexibility fits the sample better but gives up the meaning that makes the model useful. Deciding which parameters vary is a scientific question, and a GLM's anonymous coefficients leave no such question to ask.` },
      ],
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-nut-cracking',
      title: 'From memory',
      body: md`Without looking back: how does the growth model for nut cracking go from a differential equation to a Poisson likelihood, and what does it do better than a Poisson GLM on age?`,
      model: md`
Strength grows in proportion to the distance left to its maximum, $dS/dt = k(1 - S)$, which has the closed-form solution $S = 1 - e^{-kt}$. The rate of opening nuts is $\phi S^{\theta}$ with $\theta > 1$, and the count in a bout of $d$ seconds is Poisson with mean $d\,\phi\,S^{\theta}$.

The parameters mean something (plateau rate, growth speed, returns to strength), can get priors from biology, and the curve levels off by construction, so it extrapolates sensibly where a GLM on age keeps rising. It can also be checked for which parameters should vary between animals.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: c => md`
- A growth equation $dS/dt = k(1-S)$ has the solution $S = 1 - e^{-kt}$. With a compounding link to the rate, $\lambda = \phi S^{\theta}$, it gives a rate that rises and then levels off.
- Fitted to the real chimpanzee bouts, the plateau is about ${fmt(c.est.phi, 2)} nuts per second, $k \approx ${fmt(c.est.k, 1)}$ and $\theta \approx ${fmt(c.est.th, 1)}$ (relative age, 1 = ${c.maxAge} years). Rate enters the likelihood as a Poisson mean multiplied by the bout length.
- The bands show the uncertainty in the mean rate, not the spread of single bouts, so most bouts lie outside them.
- Against a Poisson GLM on age, the growth model predicts these bouts better (WAIC lower by ${fmt(c.waicGap, 0)}), levels off beyond the data, and has parameters with scientific meaning. WAIC alone does not show the mechanism is true.
- Which parameters may vary by animal is a scientific choice, not a software one.

Next: how scientists choose among models, and what selection does to results.`,
    },
  ],
};
