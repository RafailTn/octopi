import { md, fmt, num } from '../../../app/runtime/md.js';

const list = xs => xs.join(', ');

export default {
  id: 'mm38-bayesian-linear-regression',
  title: 'Bayesian linear regression',
  track: 'maths',
  minutes: 15,
  question: 'Ridge regression returns one line. If the parameters have a prior, what is the whole posterior over lines, and how sure should you be about a new measurement?',
  summary: 'Compute the Gaussian posterior over regression weights in closed form, split a prediction\'s uncertainty into noise and parameter parts, and use the marginal likelihood to choose the prior.',
  prereqs: ['mm22-conjugacy-change-of-variables', 'mm26-mle-map', 'mm27-least-squares-projection', 'mm37-graphical-models'],
  sources: [{ book: 'mml', chapter: 9, section: '9.3' }],
  misconceptions: {
    'noise-shrinks-with-data': 'Thinking the predictive variance for a new observation goes to zero as the data grow',
    'lambda-is-alpha': 'Taking the ridge penalty to be the prior precision alone, forgetting the noise precision',
    'prior-precision-is-variance': 'Mixing up a precision (inverse variance) with a variance',
    'evidence-is-fit': 'Choosing the prior that fits the training data best instead of the one with the highest marginal likelihood',
  },

  setup({ E }) {
    const L = E.linalg, S = E.summary;
    const alpha = 1, beta = 4;                  // prior precision, noise precision
    const truth = [0.5, 1.5];
    // Simulated spring-balance data: centred load (N) -> centred extension (mm), in order of arrival.
    const xs = [-0.5, 0.2, -1.2, -0.1, -0.8, -0.3, -1.0, -0.6];
    const rng = new E.RNG('mm38-data');
    const ys = xs.map(x => truth[0] + truth[1] * x + rng.normal(0, 1 / Math.sqrt(beta)));
    const N = xs.length;
    const phiOf = x => [1, x];
    const Phi = xs.map(phiOf);

    // Closed form from the first k points (k = 0 is the prior).
    const fit = (k, a = alpha, b = beta) => {
      const P = Phi.slice(0, k), y = ys.slice(0, k);
      const G = L.matmul(L.transpose(P.length ? P : [[0, 0]]), P.length ? P : [[0, 0]]);
      const A = G.map((r, i) => r.map((v, j) => b * v + (i === j ? a : 0)));
      const Sig = L.inverse(A);
      const Pty = [0, 1].map(j => P.reduce((s, row, i) => s + row[j] * y[i], 0));
      const mean = L.matvec(Sig, Pty).map(v => b * v);
      return { mean, cov: Sig };
    };
    const predVar = (f, x, b = beta) => { const phi = phiOf(x); return { noise: 1 / b, param: L.dot(phi, L.matvec(f.cov, phi)) }; };
    const fits = Array.from({ length: N + 1 }, (_, k) => fit(k));
    const full = fits[N];
    const eng = E.ml.bayesLinReg(Phi, ys, { alpha, beta });
    const ridge = E.ml.mapLinear(Phi, ys, alpha / beta);
    const ols = E.ml.mle.linear(Phi, ys).theta;
    const flat = E.ml.bayesLinReg(Phi, ys, { alpha: 1e-9, beta });

    // Draws of the line: the same standard normals for every k, so lines move smoothly as data arrive.
    const zr = new E.RNG('mm38-draws');
    const zs = Array.from({ length: 12 }, () => [zr.normal(), zr.normal()]);
    const draws = fits.map(f => {
      const Lc = L.cholesky(f.cov);
      return zs.map(z => [f.mean[0] + Lc[0][0] * z[0], f.mean[1] + Lc[1][0] * z[0] + Lc[1][1] * z[1]]);
    });

    const xFar = 2, xNear = -0.5, gx = S.linspace(-2, 2, 41);
    const near = predVar(full, xNear), far = predVar(full, xFar);

    // Does the central 95% of the predictive distribution at xFar behave like a 95% interval of the model? Sample from it.
    const sr = new E.RNG('mm38-pred');
    const Lf = L.cholesky(full.cov);
    let inside = 0;
    const M = 20000;
    const sdFar = Math.sqrt(far.noise + far.param), muFar = L.dot(phiOf(xFar), full.mean);
    for (let i = 0; i < M; i++) {
      const z0 = sr.normal(), z1 = sr.normal();
      const th = [full.mean[0] + Lf[0][0] * z0, full.mean[1] + Lf[1][0] * z0 + Lf[1][1] * z1];
      const y = th[0] + th[1] * xFar + sr.normal(0, 1 / Math.sqrt(beta));
      if (Math.abs(y - muFar) < 1.96 * sdFar) inside++;
    }

    // A very large sample from the same line: the parameter part vanishes, the noise part does not.
    const br = new E.RNG('mm38-big');
    const bx = Array.from({ length: 2000 }, () => br.unif(-2, 2));
    const by = bx.map(x => truth[0] + truth[1] * x + br.normal(0, 1 / Math.sqrt(beta)));
    const big = E.ml.bayesLinReg(bx.map(phiOf), by, { alpha, beta });
    const bigPred = big.predict(phiOf(xFar));

    // Marginal likelihood as a function of the prior precision.
    const logEv = a => E.ml.bayesLinReg(Phi, ys, { alpha: a, beta }).logEvidence;
    const aGrid = S.linspace(-2, 2, 401).map(v => 10 ** v);
    const evGrid = aGrid.map(logEv);
    const iBest = S.argmax(evGrid);
    const alphaBest = aGrid[iBest], evBest = evGrid[iBest];
    const alpha0 = 0.1;
    // The same evidence from its definition: y ~ N(0, Phi Phi' / alpha + I / beta).
    const covY = Phi.map((r, i) => Phi.map((q, j) => L.dot(r, q) / alpha + (i === j ? 1 / beta : 0)));
    const evDirect = E.ml.mvnLogPdf(ys, ys.map(() => 0), covY);
    // Training fit alone prefers a very weak prior.
    const trainFit = a => { const f = fit(N, a); return -ys.reduce((s, y, i) => s + (y - L.dot(Phi[i], f.mean)) ** 2, 0); };

    // Worked example: one weight, y = w x.
    const ex = { x: [1, 2, 3], y: [1.2, 2.4, 3.9], a: 2, b: 3, xs: 4 };
    const exSxx = ex.x.reduce((s, v) => s + v * v, 0), exSxy = ex.x.reduce((s, v, i) => s + v * ex.y[i], 0);
    const exS = 1 / (ex.a + ex.b * exSxx), exM = ex.b * exS * exSxy;
    const exEng = E.ml.bayesLinReg(ex.x.map(v => [v]), ex.y, { alpha: ex.a, beta: ex.b });
    const exPred = exEng.predict([ex.xs]);

    // Practice: posterior variance of one weight.
    const p1 = { x: [1, 2, 2], a: 1, b: 4 };
    const p1Sxx = p1.x.reduce((s, v) => s + v * v, 0), p1S = 1 / (p1.a + p1.b * p1Sxx);
    const p1Eng = E.ml.bayesLinReg(p1.x.map(v => [v]), p1.x.map(() => 0), { alpha: p1.a, beta: p1.b });
    // Practice: predictive variance at a new input.
    const p2 = { x: [2, 2, 1, 1], a: 1, b: 2, xs: 3 };
    const p2Sxx = p2.x.reduce((s, v) => s + v * v, 0), p2S = 1 / (p2.a + p2.b * p2Sxx);
    const p2Var = 1 / p2.b + p2.xs ** 2 * p2S;
    const p2Pred = E.ml.bayesLinReg(p2.x.map(v => [v]), p2.x.map(() => 0), { alpha: p2.a, beta: p2.b }).predict([p2.xs]);
    // Practice: ridge penalty from precisions.
    const p3 = { a: 6, b: 2 };
    const p3Lambda = p3.a / p3.b;

    return {
      alpha, beta, truth, xs, ys, N, Phi, phiOf, fit, fits, predVar, full, eng, ridge, ols, flat, draws,
      gx, xFar, xNear, near, far, inside, M, bigPred, big, logEv, aGrid, evGrid, alphaBest, evBest, alpha0, evDirect, trainFit,
      ex, exSxx, exSxy, exS, exM, exEng, exPred, p1, p1S, p1Eng, p2, p2S, p2Var, p2Pred, p3, p3Lambda,
    };
  },

  claims: [
    // our closed form agrees with the engine and with ridge
    c => c.full.mean.every((v, i) => Math.abs(v - c.eng.mean[i]) < 1e-9) && c.full.cov.every((r, i) => r.every((v, j) => Math.abs(v - c.eng.cov[i][j]) < 1e-9)),
    c => c.ridge.every((v, i) => Math.abs(v - c.full.mean[i]) < 1e-9),
    // the flat-prior limit is least squares
    c => c.ols.every((v, i) => Math.abs(v - c.flat.mean[i]) < 1e-6),
    // shrinkage: the posterior mean is smaller in size than least squares
    c => Math.hypot(...c.full.mean) < Math.hypot(...c.ols),
    // more data narrows the posterior
    c => c.fits.every((f, k) => k === 0 || f.cov[0][0] + f.cov[1][1] < c.fits[k - 1].cov[0][0] + c.fits[k - 1].cov[1][1]),
    // predictive variance splits into noise plus parameter parts, and matches the engine
    c => { const p = c.eng.predict(c.phiOf(c.xFar)); return Math.abs(p.variance - (c.far.noise + c.far.param)) < 1e-9 && Math.abs(p.epistemic - c.far.param) < 1e-9; },
    c => c.far.param > 5 * c.near.param && c.far.noise === 0.25,
    // the 95% band is a 95% interval of the model's predictive distribution
    c => Math.abs(c.inside / c.M - 0.95) < 0.01,
    // with a lot of data the parameter part vanishes but the noise part stays
    c => c.bigPred.epistemic < 0.005 && Math.abs(c.bigPred.variance - 0.25) < 0.005,
    // evidence: engine, direct Gaussian and maximum
    c => Math.abs(c.evDirect - c.eng.logEvidence) < 1e-9,
    c => c.alphaBest > 0.3 && c.alphaBest < 10 && c.logEv(c.alpha0) < c.evBest - 0.5,
    c => c.logEv(c.alphaBest) >= c.logEv(0.01) && c.trainFit(0.01) > c.trainFit(c.alphaBest),
    // worked example
    c => Math.abs(c.exS - c.exEng.cov[0][0]) < 1e-12 && Math.abs(c.exM - c.exEng.mean[0]) < 1e-12,
    c => Math.abs(c.exPred.variance - (1 / c.ex.b + c.ex.xs ** 2 * c.exS)) < 1e-12 && Math.abs(c.exPred.mean - c.ex.xs * c.exM) < 1e-12,
    // practice
    c => Math.abs(c.p1S - c.p1Eng.cov[0][0]) < 1e-12 && Math.abs(c.p2Var - c.p2Pred.variance) < 1e-12,
    c => c.p3Lambda === 3,
  ],

  steps: [
    {
      kind: 'read', phase: 'hook',
      title: 'A line with an error bar',
      body: c => md`
You hang loads on a spring balance and record the extension of the spring. The loads and extensions are both centred, so the line should pass near the origin. You have ${c.N} readings, all taken at loads between ${fmt(Math.min(...c.xs), 1)} and ${fmt(Math.max(...c.xs), 1)}.

Least squares gives one line. Ridge regression, the MAP estimate with a Gaussian prior, also gives one line. Neither says **how sure** you are. You would want a different answer for a load of ${fmt(c.xNear, 1)}, inside your readings, and for a load of ${c.xFar}, far outside them.

A Bayesian treatment keeps the whole distribution over lines.`,
    },
    {
      kind: 'predict', phase: 'hook',
      title: 'Inside and outside the data',
      body: c => md`
The ${c.N} readings cover loads from ${fmt(Math.min(...c.xs), 1)} to ${fmt(Math.max(...c.xs), 1)}. The model predicts the extension of a **new** reading with an interval from its posterior.

How will the interval at load ${c.xFar} (far to the right of every reading) compare with the interval at load ${fmt(c.xNear, 1)} (in the middle of the readings)?`,
      options: c => [
        { text: 'Wider at the far load', correct: true, why: md`Lines that agree where the data are can still disagree about how steep they are, and that disagreement is magnified far from the data.` },
        { text: 'The same width at both loads', why: md`Noise in a reading is the same at every load, but the uncertainty about the line is not. It is smallest in the middle of the data and grows away from it.` },
        { text: 'Narrower at the far load, since the line is straight and extends in a known way', why: md`The line is not known: only its estimate is. Small errors in the slope accumulate as you move away from the data.` },
      ],
      reveal: md`The next figure shows the lines the data allow, and how that changes as readings arrive.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'A posterior full of lines',
      body: c => md`
Start with no data: the lines drawn come from the prior. Add readings one at a time. Each ▶ step draws one plausible line from the current posterior (earlier ones stay faint). The bands show where new readings would fall.

The inner band covers uncertainty about the line only. The outer band adds the noise in a single reading.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          height: 340,
          controls: [
            { id: 'n', label: 'readings used', min: 0, max: c.N, step: 1, value: 0 },
            { id: 'draw', label: 'posterior line', type: 'stepper', min: 0, max: 12, value: 0 },
            { id: 'band', label: 'bands', options: ['none', 'about the line', 'line and noise'], value: 'none' },
          ],
          view: s => {
            const f = c.fits[s.n], gx = c.gx;
            const mean = gx.map(x => c.phiOf(x)[0] * f.mean[0] + x * f.mean[1]);
            const sdP = gx.map(x => Math.sqrt(c.predVar(f, x).param)), sdT = gx.map(x => Math.sqrt(c.predVar(f, x).param + 1 / c.beta));
            const curves = [];
            if (s.band === 'line and noise') curves.push({ x: gx, y: mean, noLine: true, color: 2, band: { lo: mean.map((m, i) => m - 1.96 * sdT[i]), hi: mean.map((m, i) => m + 1.96 * sdT[i]), opacity: 0.18 } });
            if (s.band !== 'none') curves.push({ x: gx, y: mean, noLine: true, color: 0, band: { lo: mean.map((m, i) => m - 1.96 * sdP[i]), hi: mean.map((m, i) => m + 1.96 * sdP[i]), opacity: 0.32 } });
            const dr = c.draws[s.n];
            for (let k = 0; k < s.draw - 1; k++) curves.push({ x: [-2, 2], y: [dr[k][0] - 2 * dr[k][1], dr[k][0] + 2 * dr[k][1]], color: 3, width: 1, opacity: 0.4 });
            curves.push({ x: [-2, 2], y: [mean[0], mean[mean.length - 1]], color: 0, width: 2.2 });
            if (s.draw > 0) { const d = dr[s.draw - 1]; curves.push({ x: [-2, 2], y: [d[0] - 2 * d[1], d[0] + 2 * d[1]], color: 3, width: 2.2, dash: true }); }
            const near = Math.sqrt(c.predVar(f, c.xNear).param + 1 / c.beta), far = Math.sqrt(c.predVar(f, c.xFar).param + 1 / c.beta);
            return {
              x: [-2, 2], y: [-6, 6], xLabel: 'load (N, centred)', yLabel: 'extension (mm, centred)',
              points: s.n ? [{ xs: c.xs.slice(0, s.n), ys: c.ys.slice(0, s.n), color: 1, r: 4.5 }] : [],
              curves,
              legend: [
                { label: 'readings', color: 1, kind: 'dot' }, { label: 'posterior mean line', color: 0 }, { label: 'a plausible line', color: 3, dash: true },
                ...(s.band === 'none' ? [] : [{ label: 'uncertainty about the line (95%)', color: 0, kind: 'box' }]),
                ...(s.band === 'line and noise' ? [{ label: 'plus noise in one reading (95%)', color: 2, kind: 'box' }] : []),
              ],
              readout: md`**${s.n} readings.** Predictive standard deviation of a new reading: at load ${fmt(c.xNear, 1)}, **${num(near, 2)}** mm; at load ${c.xFar}, **${num(far, 2)}** mm.`,
              out: {},
            };
          },
        },
      }),
      goal: 'Use all the readings, step through at least 6 plausible lines, and show both bands.',
      done: (c, w) => w.n === c.N && w.draw >= 6 && w.band === 'line and noise',
      solution: c => ({ n: c.N, draw: 8, band: 'line and noise' }),
      feedback: {
        right: c => md`
With no readings the lines fan out from the prior. With all ${c.N}, they agree closely near the readings and still fan out to the right, where there are none.

The outer band never closes down to the line: even a perfectly known line leaves each reading ${fmt(1 / Math.sqrt(c.beta), 2)} mm of scatter. The inner band is the part more data can shrink.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'The posterior over weights in closed form',
      body: c => md`
Write the line as $y = \theta_0 + \theta_1 x$, or in general $y = \phi(x)^\top \theta$ with a feature vector $\phi$. The model has two Gaussians:

- a [[a:prior]] on the weights, $\theta \sim \mathcal{N}(0, \qa{\alpha}^{-1} I)$, where the **precision** $\alpha$ is the inverse of the variance;
- a [[b:noise]] model, $y_n = \phi(x_n)^\top \theta + \varepsilon_n$ with $\varepsilon_n \sim \mathcal{N}(0, \qb{\beta}^{-1})$, taking the noise precision $\beta$ as known.

A Gaussian prior times a Gaussian likelihood is again Gaussian (the conjugacy of the earlier lesson). With $\Phi$ the matrix whose rows are the feature vectors:

$$p(\theta \mid \text{data}) = \mathcal{N}(m, S), \quad S = \big(\qa{\alpha} I + \qb{\beta}\,\Phi^\top\Phi\big)^{-1}, \quad m = \qb{\beta}\,S\,\Phi^\top y$$

Prior precision and data precision simply add. The mean $m$ is the MAP estimate, which here equals the **ridge** solution with penalty $\lambda = \qa{\alpha}/\qb{\beta}$. For these readings ridge with $\lambda = ${fmt(c.alpha / c.beta, 2)}$ gives $(${fmt(c.ridge[0], 2)}, ${fmt(c.ridge[1], 2)})$, the posterior mean. As $\alpha \to 0$ (a flat prior) it tends to least squares, $(${fmt(c.ols[0], 2)}, ${fmt(c.ols[1], 2)})$. What the posterior adds is the covariance $S$.`,
    },
    {
      kind: 'read', phase: 'name',
      title: 'Predicting a new reading',
      body: c => md`
For a new input $x_*$ with features $\phi_*$, the predicted reading is $y_* = \phi_*^\top\theta + \varepsilon$. Averaging over the posterior of $\theta$ gives a Gaussian whose mean and variance are

$$\mathbb{E}[y_*] = \phi_*^\top m, \qquad \operatorname{Var}[y_*] = \underbrace{\qb{\beta}^{-1}}_{\text{noise}} + \underbrace{\qa{\phi_*^\top S\,\phi_*}}_{\text{uncertainty about the line}}$$

Two sources of uncertainty, two terms. The [[b:noise term]] is the scatter of single readings about the true line. It is the same at every load and more data cannot remove it. The [[a:parameter term]] is the spread of the lines at $x_*$, which is the inner band in the figure. It is smallest near the data and grows away from it.

With these readings the parameter term at load ${c.xFar} is ${fmt(c.far.param, 2)} and at load ${fmt(c.xNear, 1)} it is ${fmt(c.near.param, 2)}. The noise term is ${fmt(c.far.noise, 2)} at both. The central 95% of this predictive distribution is the outer band: it is $\phi_*^\top m \pm 1.96\sqrt{\operatorname{Var}[y_*]}$.`,
    },
    {
      kind: 'interact', phase: 'name', id: 'choose-alpha',
      title: 'Choosing the prior by the evidence',
      body: c => md`
How wide should the prior be? The **marginal likelihood** (also called the **evidence**) is the probability the model gives to the readings with the weights integrated out: $p(y \mid \Phi) = \int p(y \mid \Phi, \theta)\,p(\theta)\,d\theta$. For this model it is Gaussian, $y \sim \mathcal{N}(0,\; \alpha^{-1}\Phi\Phi^\top + \beta^{-1}I)$.

The curve is its logarithm against the prior precision $\alpha$, with the noise precision fixed at ${c.beta}. A very small $\alpha$ is a very wide prior; a very large one pins the weights near zero.

Drag the handle to the $\alpha$ with the highest log evidence (within 0.1 of the best).`,
      widget: c => ({
        type: 'fnplot',
        params: {
          height: 300, xLog: true,
          handles: [{ id: 'alpha', axis: 'x', value: c.alpha0, label: 'prior precision alpha', clamp: [0.01, 100] }],
          view: s => ({
            x: [0.01, 100], y: [-16, -8], xLabel: 'prior precision α (log scale)', yLabel: 'log marginal likelihood',
            curves: [{ x: c.aGrid, y: c.evGrid, color: 0 }],
            points: [{ x: s.alpha, y: c.logEv(s.alpha), color: 0, r: 6 }],
            readout: md`α = **${num(s.alpha, 2)}** (prior standard deviation ${num(1 / Math.sqrt(s.alpha), 2)}) · log evidence = **${num(c.logEv(s.alpha), 2)}**`,
            out: { ev: c.logEv(s.alpha) },
          }),
        },
      }),
      check: (c, w) => (w.ev >= c.evBest - 0.1 ? true : { ok: false, msg: `The log evidence is ${num(w.ev, 2)}, but the maximum is about ${num(c.evBest, 2)}. Move the handle to the top of the curve.` }),
      solution: c => ({ alpha: c.alphaBest }),
      hints: [md`Find the peak of the curve. Both very wide and very narrow priors do worse.`],
      feedback: {
        right: c => md`
The best $\alpha$ is about ${fmt(c.alphaBest, 1)}, a prior standard deviation of ${fmt(1 / Math.sqrt(c.alphaBest), 2)}, with log evidence ${fmt(c.evBest, 2)}.

The evidence penalises a prior that is too wide, because it spreads probability over lines far from the readings, and one that is too narrow, because it excludes the lines that fit. That is not the same as the training fit: the training error alone keeps improving as the prior is made wider. The evidence is a different, built-in trade-off.`,
        wrong: c => md`Too small an $\alpha$ spreads the prior over lines the data rule out, and too large a one excludes the lines that fit. The highest point is in between.`,
      },
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example: one weight',
      body: c => md`
A model with one weight, $y = w\,x$, has prior precision $\alpha = ${c.ex.a}$ and noise precision $\beta = ${c.ex.b}$. The data are $x = ${list(c.ex.x)}$ and $y = ${list(c.ex.y)}$. Find the posterior of $w$ and the predictive distribution at $x_* = ${c.ex.xs}$.`,
      lines: [
        c => md`The posterior precision adds up: $1/S = \alpha + \beta\sum x_n^2 = ${c.ex.a} + ${c.ex.b} \times ${c.exSxx} = ${fmt(1 / c.exS, 0)}$, so $S = ${fmt(c.exS, 4)}$.`,
        c => md`The mean is $m = \beta S \sum x_n y_n = ${c.ex.b} \times ${fmt(c.exS, 4)} \times ${fmt(c.exSxy, 1)} = ${fmt(c.exM, 3)}$.`,
        c => md`Predictive mean at $x_* = ${c.ex.xs}$: $${c.ex.xs} \times ${fmt(c.exM, 3)} = ${fmt(c.exPred.mean, 2)}$.`,
        c => md`Predictive variance: $\beta^{-1} + x_*^2 S = ${fmt(1 / c.ex.b, 3)} + ${c.ex.xs ** 2} \times ${fmt(c.exS, 4)} = ${fmt(c.exPred.variance, 3)}$, a standard deviation of ${fmt(Math.sqrt(c.exPred.variance), 2)}.`,
      ],
      ask: md`The noise term $\beta^{-1}$ is the larger share of the variance here. Why would a hundred more readings not remove it?`,
      options: [
        { text: 'It is the scatter of a single reading around the true line, a property of the measurement, not of what you know about the weight', correct: true, why: md`More data shrink $S$ and with it the term $x_*^2 S$, but each new reading is still $\beta^{-1}$ away from the line on average.` },
        { text: 'Because the prior stays in the posterior however much data arrive', misconception: 'noise-shrinks-with-data', why: md`The prior's influence does fade, as $\beta\sum x_n^2$ outgrows $\alpha$. That affects $S$, not the noise term.` },
        { text: 'It will vanish once there are enough readings', misconception: 'noise-shrinks-with-data', why: md`The noise term does not depend on the data at all. Only the parameter term does.` },
      ],
    },
    {
      kind: 'numeric', phase: 'practice', id: 'posterior-variance', support: true,
      title: 'Posterior variance of one weight',
      body: c => md`
A model $y = w\,x$ has prior precision $\alpha = ${c.p1.a}$ and noise precision $\beta = ${c.p1.b}$. The inputs are $x = ${list(c.p1.x)}$.

The posterior precision is $\alpha + \beta\sum x_n^2$. What is the posterior **variance** $S$ of $w$?`,
      answer: c => ({ value: c.p1S, tol: 0.001 }),
      digits: 4,
      hints: [c => md`$\sum x_n^2 = ${c.p1.x.map(v => `${v}^2`).join(' + ')} = ${c.p1.x.reduce((s, v) => s + v * v, 0)}$.`, md`Take the reciprocal of the precision to get the variance.`],
      feedback: {
        right: c => md`Precision $= ${c.p1.a} + ${c.p1.b} \times ${c.p1.x.reduce((s, v) => s + v * v, 0)} = ${fmt(1 / c.p1S, 0)}$, so the variance is $1/${fmt(1 / c.p1S, 0)} = ${fmt(c.p1S, 4)}$.`,
        wrong: c => md`That is the precision or a slip in the sum. Precision is $${c.p1.a} + ${c.p1.b} \times ${c.p1.x.reduce((s, v) => s + v * v, 0)} = ${fmt(1 / c.p1S, 0)}$. The variance is its reciprocal.`,
      },
    },
    {
      kind: 'numeric', phase: 'practice', id: 'predictive-variance',
      title: 'Predictive variance',
      body: c => md`
A model $y = w\,x$ has prior precision $\alpha = ${c.p2.a}$ and noise precision $\beta = ${c.p2.b}$, fitted to inputs $x = ${list(c.p2.x)}$.

What is the **predictive variance** of a new reading at $x_* = ${c.p2.xs}$? Use $\operatorname{Var}[y_*] = \beta^{-1} + x_*^2\,S$.`,
      answer: c => ({ value: c.p2Var, tol: 0.01 }),
      digits: 3,
      hints: [c => md`First the posterior variance: $S = 1/(\alpha + \beta\sum x_n^2)$ with $\sum x_n^2 = ${c.p2.x.reduce((s, v) => s + v * v, 0)}$.`, c => md`Then add the noise variance $1/\beta = ${fmt(1 / c.p2.b, 2)}$.`],
      feedback: {
        right: c => md`$S = 1/(${c.p2.a} + ${c.p2.b} \times ${c.p2.x.reduce((s, v) => s + v * v, 0)}) = ${fmt(c.p2S, 4)}$, so $\operatorname{Var}[y_*] = ${fmt(1 / c.p2.b, 2)} + ${c.p2.xs ** 2} \times ${fmt(c.p2S, 4)} = ${fmt(c.p2Var, 3)}$.`,
        wrong: c => md`Both terms are needed: the noise variance ${fmt(1 / c.p2.b, 2)} and the parameter term $x_*^2 S = ${c.p2.xs ** 2} \times ${fmt(c.p2S, 4)}$. Using only the parameter term answers a question about the line, not about a new reading.`,
      },
    },
    {
      kind: 'numeric', phase: 'practice', id: 'ridge-lambda',
      title: 'Which ridge penalty?',
      body: c => md`
A Bayesian regression has prior precision $\alpha = ${c.p3.a}$ and noise precision $\beta = ${c.p3.b}$. Its posterior mean equals the solution of ridge regression, which minimises $\sum_n (y_n - \phi_n^\top\theta)^2 + \lambda\,\theta^\top\theta$.

What is $\lambda$?`,
      answer: c => ({ value: c.p3Lambda, tol: 0.01 }),
      hints: [md`The negative log posterior is $\frac{\beta}{2}\sum(y_n - \phi_n^\top\theta)^2 + \frac{\alpha}{2}\theta^\top\theta$ plus a constant. Divide by $\beta/2$.`],
      feedback: {
        right: c => md`Dividing the negative log posterior by $\beta/2$ leaves the squared error plus $(\alpha/\beta)\,\theta^\top\theta$, so $\lambda = ${c.p3.a}/${c.p3.b} = ${c.p3Lambda}$. Noisier data (smaller $\beta$) means a larger penalty for the same prior.`,
        wrong: c => md`The penalty compares the prior precision with the noise precision: $\lambda = \alpha/\beta = ${c.p3.a}/${c.p3.b}$. Using $\alpha$ alone ignores how noisy the data are, and $\beta/\alpha$ turns the ratio upside down.`,
      },
    },
    {
      kind: 'choice', phase: 'transfer', id: 'what-more-data-removes',
      title: 'What a lot of data can and cannot do',
      body: c => md`
With the noise precision $\beta = ${c.beta}$, the model is fitted to 2,000 readings spread over loads from −2 to 2, instead of ${c.N}. The predictive variance of a new reading at load ${c.xFar} is then ${fmt(c.bigPred.variance, 2)}, with a parameter term of only ${fmt(c.bigPred.epistemic, 4)}.

What does this show?`,
      options: c => [
        { text: 'The uncertainty about the line has almost gone, but a new reading still scatters by the noise standard deviation around it', correct: true, why: md`The parameter term shrinks as the posterior concentrates. The noise term $\beta^{-1} = ${fmt(1 / c.beta, 2)}$ stays, so the predictive variance levels off there.` },
        { text: 'With enough data the model predicts each new reading exactly', misconception: 'noise-shrinks-with-data', why: md`The model would then claim every future reading falls on the line. Readings keep their scatter whatever you know about the line.` },
        { text: 'The prior has been ignored, so the result is the least-squares line with no uncertainty at all', misconception: 'noise-shrinks-with-data', why: md`The prior's influence does fade and the posterior mean approaches least squares, but the predictive distribution keeps the noise term.` },
        { text: 'The predictive variance is now the prior variance of the weights', why: md`The prior variance describes the lines before any data. Data have replaced it with a much narrower posterior.` },
      ],
      hints: [md`Split the predictive variance into its two terms and ask which one depends on the amount of data.`],
    },
    {
      kind: 'choice', phase: 'transfer', id: 'flat-prior-limit',
      title: 'Which estimate is it?',
      body: c => md`
The posterior mean for the readings is $(${fmt(c.full.mean[0], 2)}, ${fmt(c.full.mean[1], 2)})$ with $\alpha = ${c.alpha}$ and $\beta = ${c.beta}$. Least squares gives $(${fmt(c.ols[0], 2)}, ${fmt(c.ols[1], 2)})$.

You now let the prior precision $\alpha$ shrink towards 0 (a prior that is flat over the weights), keeping $\beta$ fixed. What does the posterior mean do?`,
      options: c => [
        { text: 'It moves to the least-squares solution, and the posterior covariance tends to the least-squares covariance $(\\beta\\,\\Phi^\\top\\Phi)^{-1}$', correct: true, why: md`With $\alpha = 0$ the posterior precision is $\beta\Phi^\top\Phi$ and the mean is $(\Phi^\top\Phi)^{-1}\Phi^\top y$. Numerically, $\alpha = 10^{-9}$ gives $(${fmt(c.flat.mean[0], 2)}, ${fmt(c.flat.mean[1], 2)})$.` },
        { text: 'It moves to zero, since a flat prior has no information', why: md`Zero is the mean of the prior. Making the prior flat removes its pull, so the mean moves to where the data alone put it.` },
        { text: 'It stays at the ridge solution, because λ = α/β depends on the data', misconception: 'lambda-is-alpha', why: md`$\lambda = \alpha/\beta$ goes to 0 with $\alpha$, and ridge with $\lambda = 0$ is least squares.` },
      ],
      hints: [md`What is the ridge penalty $\lambda = \alpha/\beta$ when $\alpha \to 0$?`],
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-bayes-linreg',
      title: 'From memory',
      body: md`Without looking back: what is the posterior over the weights in Bayesian linear regression, how does it relate to ridge, and what are the two parts of the predictive variance?`,
      model: md`
With a Gaussian prior $\mathcal{N}(0, \alpha^{-1}I)$ on the weights and Gaussian noise of precision $\beta$, the posterior is Gaussian with precision $\alpha I + \beta\Phi^\top\Phi$ and mean $\beta S\Phi^\top y$. The mean is the ridge estimate with $\lambda = \alpha/\beta$, and tends to least squares as the prior flattens.

A new reading has predictive variance $\beta^{-1} + \phi_*^\top S\phi_*$. The first term is measurement noise and never shrinks with data; the second is uncertainty about the line, which is small near the data, grows away from it and shrinks as data accumulate. The marginal likelihood, the probability of the data with the weights integrated out, can be used to choose $\alpha$.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: md`
- With a Gaussian prior $\mathcal{N}(0, \alpha^{-1}I)$ and Gaussian noise of precision $\beta$, the posterior over weights is Gaussian: precision $\alpha I + \beta\Phi^\top\Phi$, mean $\beta S\Phi^\top y$.
- The posterior mean is the **ridge** solution with $\lambda = \alpha/\beta$. A flat prior ($\alpha \to 0$) gives least squares. The posterior also gives the covariance, which MAP does not.
- A new reading has predictive variance $\beta^{-1} + \phi_*^\top S\phi_*$: **noise** plus **uncertainty about the line**. Only the second shrinks with more data, and it grows away from the data.
- The **marginal likelihood** is the probability of the data with the weights integrated out. It can choose the prior precision without a separate validation set.
- Here the noise precision was treated as known.

Next: overfitting and regularisation in the modelling track.`,
    },
  ],
};
