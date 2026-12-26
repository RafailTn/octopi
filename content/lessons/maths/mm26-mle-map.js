import { md, fmt, num } from '../../../app/runtime/md.js';

const list = xs => xs.join(', ');

export default {
  id: 'mm26-mle-map',
  title: 'Maximum likelihood and MAP as optimisation',
  track: 'maths',
  minutes: 15,
  question: 'A model has parameters you can set to any value. What turns "fit the model to the data" into a function you can minimise?',
  summary: 'Write the negative log-likelihood of a model, minimise it for a Gaussian mean, a variance and a line, and add a prior to turn it into a MAP estimate.',
  prereqs: ['mm21-multivariate-gaussian', 'mm23-gradient-descent', 'mm25-convexity'],
  sources: [
    { book: 'mml', chapter: 8, section: '8.1' },
    { book: 'mml', chapter: 8, section: '8.2' },
    { book: 'mml', chapter: 8, section: '8.3' },
  ],
  misconceptions: {
    'ml-variance-n-minus-1': 'Dividing by n − 1 when asked for the maximum likelihood variance',
    'likelihood-needs-log-to-be-probability': 'Thinking the logarithm turns a likelihood into a probability over the parameter',
  },

  setup({ E }) {
    const S = E.summary;
    const sumSq = (xs, m) => xs.reduce((s, v) => s + (v - m) ** 2, 0);

    // Five readings of one sample on a noisy balance (mg); the noise sd is known.
    const xs = [3, 6, 8, 9, 9], n = xs.length, sigma = 2;
    const nll = mu => -xs.reduce((s, v) => s + E.dist.normal(mu, sigma).logpdf(v), 0);
    const mle = E.ml.mle.gaussian(xs);
    const mean = S.mean(xs), median = S.median(xs), midrange = (S.min(xs) + S.max(xs)) / 2, mode = 9;
    const constTerm = n * Math.log(sigma * Math.sqrt(2 * Math.PI));
    const ss = sumSq(xs, mean);
    // Grid check that the minimiser of the negative log-likelihood is the mean.
    const grid = S.linspace(2, 12, 1001);
    const gridMin = grid[S.argmin(grid.map(nll))];
    const mu0 = 4.5;
    // Area under the likelihood as a function of mu (it is not 1).
    const fine = S.linspace(-10, 25, 7001);
    const likArea = fine.reduce((s, m) => s + Math.exp(-nll(m)), 0) * (fine[1] - fine[0]);

    // A line: five points with centred x.
    const lx = [-2, -1, 0, 1, 2], ly = [1, 2, 2, 4, 6];
    const Phi = lx.map(x => [1, x]);
    const line = E.ml.mle.linear(Phi, ly);
    const half = (a, b) => 0.5 * lx.reduce((s, x, i) => s + (ly[i] - a - b * x) ** 2, 0);
    const halfGrad = (a, b) => {
      let ga = 0, gb = 0;
      lx.forEach((x, i) => { const r = ly[i] - a - b * x; ga -= r; gb -= r * x; });
      return [ga, gb];
    };
    const lineStart = [0.8, -0.4], lineLr = 0.08;
    const gd = E.optim.gradientDescent(v => half(v[0], v[1]), lineStart, { grad: v => halfGrad(v[0], v[1]), lr: lineLr, steps: 30, tol: 0 });

    // MAP for the mean: Gaussian prior with mean m0 and sd tau.
    const m0 = 13;
    const mapMean = (data, s, prior, tau) => (S.sum(data) / s ** 2 + prior / tau ** 2) / (data.length / s ** 2 + 1 / tau ** 2);
    const dataTerm = mu => (n * (mu - mean) ** 2) / (2 * sigma ** 2);
    const penalty = (mu, tau) => (mu - m0) ** 2 / (2 * tau ** 2);
    const mapTarget = mapMean(xs, sigma, m0, sigma);
    const mapGridMin = grid[S.argmin(grid.map(m => nll(m) + penalty(m, sigma)))];
    const tau0 = 6;

    // Worked example.
    const ex = [3, 5, 5, 7], exMle = E.ml.mle.gaussian(ex), exMean = S.mean(ex), exSs = sumSq(ex, exMean);
    // Supported practice.
    const p1 = [1, 2, 3, 6], p1Mean = S.mean(p1), p1Ss = sumSq(p1, p1Mean), p1Mle = E.ml.mle.gaussian(p1);
    // Unsupported: variance.
    const p2 = [2, 4, 6, 8], p2Mle = E.ml.mle.gaussian(p2), p2Var = p2Mle.sigma ** 2, p2Unbiased = S.variance(p2);
    // MAP practice.
    const p3 = [10, 12, 14, 16], p3Sigma = 3, p3M0 = 2, p3Tau = 3;
    const p3Map = mapMean(p3, p3Sigma, p3M0, p3Tau), p3Mean = S.mean(p3);
    const p3Grid = S.linspace(0, 20, 2001);
    const p3GridMin = p3Grid[S.argmin(p3Grid.map(m => sumSq(p3, m) / (2 * p3Sigma ** 2) + (m - p3M0) ** 2 / (2 * p3Tau ** 2)))];

    // Transfer: germination, a Bernoulli model.
    const seeds = 12, sprouted = 9;
    const bernNll = p => -(sprouted * Math.log(p) + (seeds - sprouted) * Math.log(1 - p));
    const pGrid = S.linspace(0.01, 0.99, 99);
    const pHat = pGrid[S.argmin(pGrid.map(bernNll))];

    return {
      risk: sumSq(xs, mean) / n, xs, n, sigma, nll, mle, mean, median, midrange, mode, constTerm, ss, gridMin, mu0, likArea, sumSq,
      lx, ly, line, half, halfGrad, lineStart, lineLr, gdEnd: gd.x,
      m0, mapMean, dataTerm, penalty, mapTarget, mapGridMin, tau0,
      ex, exMle, exMean, exSs, p1, p1Mean, p1Ss, p1Var: p1Mle.sigma ** 2,
      p2, p2Var, p2Unbiased, p2Mean: p2Mle.mu,
      p3, p3Sigma, p3M0, p3Tau, p3Map, p3Mean, p3GridMin,
      seeds, sprouted, pHat, bernNll,
    };
  },

  claims: [
    c => c.risk === 5.2 && c.risk < c.sumSq(c.xs, c.median) / c.n,
    c => c.mean === 7 && c.median === 8 && c.midrange === 6,
    c => Math.abs(c.mle.mu - 7) < 1e-12 && Math.abs(c.gridMin - 7) < 0.006,
    c => c.ss === 26 && Math.abs(c.mle.sigma ** 2 - 5.2) < 1e-12,
    c => Math.abs(c.nll(7) - (c.constTerm + c.ss / (2 * c.sigma ** 2))) < 1e-9,
    c => c.nll(c.mu0) > c.nll(7) + 1,
    c => c.likArea < 0.01 && c.likArea > 0,
    c => Math.abs(c.line.theta[0] - 3) < 1e-9 && Math.abs(c.line.theta[1] - 1.2) < 1e-9,
    c => Math.abs(c.gdEnd[0] - 3) < 1e-3 && Math.abs(c.gdEnd[1] - 1.2) < 1e-3,
    c => Math.hypot(...c.halfGrad(...c.lineStart)) > 1,
    c => Math.abs(c.mapTarget - 8) < 1e-12 && Math.abs(c.mapGridMin - 8) < 0.006,
    c => Math.abs(c.mapMean(c.xs, c.sigma, c.m0, c.tau0) - 8) > 0.5,
    c => c.exMean === 5 && c.exSs === 8 && Math.abs(c.exMle.sigma ** 2 - 2) < 1e-12,
    c => c.p1Mean === 3 && c.p1Ss === 14 && Math.abs(c.p1Var - 3.5) < 1e-12,
    c => Math.abs(c.p2Var - 5) < 1e-12 && Math.abs(c.p2Unbiased - 20 / 3) < 1e-12,
    c => Math.abs(c.p3Map - 10.8) < 1e-12 && Math.abs(c.p3GridMin - 10.8) < 0.006 && c.p3Mean === 13,
    c => Math.abs(c.pHat - 0.75) < 1e-9,
  ],

  steps: [
    {
      kind: 'read', phase: 'hook',
      title: 'A model with a dial',
      body: c => md`
You weigh the same sample ${c.n} times on a noisy balance and read **${list(c.xs)}** mg. The balance is known to scatter with a standard deviation of ${c.sigma} mg.

A simple **model** of this: every reading is a draw from a Gaussian with unknown centre $\mu$ and standard deviation ${c.sigma}. The model is a function with one **parameter**, $\mu$, that you are free to set.

For each setting of $\mu$ the model gives the five readings a probability density. Multiply the five densities and you have one number that says how well that $\mu$ accounts for the data.`,
    },
    {
      kind: 'predict', phase: 'hook',
      title: 'Which setting is best?',
      body: c => md`
The readings are ${list(c.xs)} mg, modelled as draws from a Gaussian with centre $\mu$ and standard deviation ${c.sigma}.

Which value of $\mu$ gives these five readings the **highest** joint probability density?`,
      options: c => [
        { text: `${c.mean}, the mean of the readings`, correct: true, why: md`For a Gaussian the best centre is the mean. You will find it by hand next, and then see why.` },
        { text: `${c.median}, the median of the readings`, why: md`The median is the best centre for a different noise model, not for a Gaussian: it is exactly the maximum-likelihood centre for Laplace noise.` },
        { text: `${c.mode}, the reading that occurred twice`, why: md`Sitting on the repeated reading makes the low readings very improbable, and for a Gaussian that costs more than it gains.` },
        { text: `${c.midrange}, halfway between the lowest and highest reading`, why: md`The midpoint uses only the two extreme readings. The Gaussian density of the data depends on all five.` },
      ],
      reveal: md`The next figure lets you try every value of $\mu$.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'Find the bottom',
      body: c => md`
The dots are the five readings. The vertical rule is your $\mu$: drag it. The short horizontal bars are the distances from each reading to $\mu$.

The curve is a **loss**: minus the logarithm of the joint density of the readings, for every possible $\mu$. A lower loss means the data are more probable under that $\mu$. The marked point on the curve is the loss at your current $\mu$.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          height: 340,
          handles: [{ id: 'mu', axis: 'x', value: c.mu0, label: 'centre mu', snap: 0.1, clamp: [2.5, 11.5] }],
          view: s => {
            const ys = c.xs.map((_, i) => 1.2 + 1.1 * i);
            return {
              x: [2, 12], y: [0, 24], xLabel: 'reading (mg), and the centre μ', yLabel: 'negative log-likelihood',
              curves: [{ fn: c.nll, color: 0 }],
              segments: c.xs.map((x, i) => ({ x1: x, y1: ys[i], x2: s.mu, y2: ys[i], color: 1, width: 2 })),
              points: [{ xs: c.xs, ys, color: 1, r: 5, ring: false }, { x: s.mu, y: c.nll(s.mu), color: 0, r: 6 }],
              readout: `μ = **${num(s.mu, 1)}** · sum of squared distances = ${num(c.sumSq(c.xs, s.mu), 2)} · negative log-likelihood = **${num(c.nll(s.mu), 2)}**`,
              out: { loss: c.nll(s.mu) },
            };
          },
        },
      }),
      goal: 'Drag μ to the value with the smallest negative log-likelihood.',
      done: (c, w) => Math.abs(w.mu - c.mean) < 0.051,
      solution: c => ({ mu: c.mean }),
      feedback: {
        right: c => md`
The lowest point of the curve is at $\mu = ${c.mean}$, which is the mean of the readings. There the loss is ${fmt(c.nll(c.mean), 2)} and the sum of squared distances is ${c.ss}, the smallest it can be.

The loss and the sum of squared distances went down together. That is not a coincidence, as the next step shows.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'Likelihood and negative log-likelihood',
      body: c => md`
The joint density of the data, read as a function of the parameter with the data held fixed, is the **likelihood**. Its negative logarithm is the [[a:negative log-likelihood]], the curve in the figure:

$$\qa{\mathcal{L}(\mu)} = -\sum_{n} \log p(x_n \mid \mu)$$

The logarithm turns a product of densities into a sum and does not move the best $\mu$. Choosing the parameter that minimises $\qa{\mathcal{L}}$ is **maximum likelihood** estimation.

For Gaussian readings with standard deviation $\sigma$:

$$\qa{\mathcal{L}(\mu)} = \text{constant} + \frac{1}{2\sigma^2}\sum_n \qb{(x_n - \mu)^2}$$

The [[b:squared distances]] are the bars in the figure. So for Gaussian noise, minimising the negative log-likelihood **is** minimising squared error. Setting the derivative to zero gives $\sum_n (x_n - \mu) = 0$: the mean.`,
    },
    {
      kind: 'explore', phase: 'name',
      title: 'Two parameters: a line',
      body: c => md`
Now the model is a line with Gaussian noise: $y_n = a + b\,x_n + \text{noise}$. It has two parameters, the intercept $a$ and the slope $b$, and by the same algebra its negative log-likelihood is a constant plus

$$\frac{1}{2\sigma^2}\sum_n (y_n - a - b\,x_n)^2$$

The figure shows the level curves of that sum (with $\sigma = 1$) for five data points. Every point of the map is one candidate line. The loss is a convex bowl, so gradient descent can find its one minimum.`,
      widget: c => ({
        type: 'contour',
        params: {
          f: c.half, grad: c.halfGrad, x: [0, 6], y: [-1, 3.4], xLabel: 'intercept a', yLabel: 'slope b',
          levels: 12, start: c.lineStart, lr: c.lineLr, steps: 0, maxSteps: 60, showLoss: true, showGradient: true,
          readout: (s, d) => `intercept a = **${num(d.x, 2)}** · slope b = **${num(d.y, 2)}** · loss = ${num(d.value, 3)} · gradient length = ${num(d.gradNorm, 3)}`,
        },
      }),
      goal: 'Take descent steps until the gradient length is below 0.02.',
      done: (c, w) => w.gradNorm < 0.02,
      solution: () => ({ steps: 30 }),
      feedback: {
        right: c => md`
The path settles at intercept ${fmt(c.line.theta[0], 2)} and slope ${fmt(c.line.theta[1], 2)}. That is the maximum likelihood line, and it is exactly the least-squares line: with Gaussian noise the two are the same problem.

Descent was not needed here, because this loss also has a closed-form minimiser (the lesson on least squares as projection derives it). For models without one, descent on the negative log-likelihood is the standard method.`,
      },
    },
    {
      kind: 'explore', phase: 'name',
      title: 'MAP: the same loss plus a penalty',
      body: c => md`
Back to the balance: readings ${list(c.xs)} mg, noise standard deviation ${c.sigma}. Suppose that before weighing, the supplier's label said ${c.m0} mg, and you express your trust in the label as a Gaussian **prior** on $\mu$ with mean ${c.m0} and standard deviation $\tau$.

The **maximum a posteriori (MAP)** estimate minimises the negative log of likelihood times prior:

$$\qa{\frac{1}{2\sigma^2}\sum_n (x_n - \mu)^2} + \qb{\frac{(\mu - ${c.m0})^2}{2\tau^2}}$$

The first term is the [[a:data term]] from before. The second is a [[b:penalty]] for moving away from the prior mean. The figure draws both (each shifted to have minimum zero) and their sum.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          height: 320,
          controls: [{ id: 'tau', label: 'prior standard deviation τ', min: 0.5, max: 8, step: 0.5, value: c.tau0 }],
          view: s => {
            const map = c.mapMean(c.xs, c.sigma, c.m0, s.tau);
            const total = mu => c.dataTerm(mu) + c.penalty(mu, s.tau);
            return {
              x: [3, 15], y: [0, 14], xLabel: 'centre μ (mg)', yLabel: 'loss',
              curves: [
                { fn: c.dataTerm, color: 0, label: 'data term' },
                { fn: mu => c.penalty(mu, s.tau), color: 1, dash: true, label: 'penalty' },
                { fn: total, color: 3, width: 3, label: 'sum' },
              ],
              points: [{ x: map, y: total(map), color: 3, r: 6 }],
              vlines: [{ x: map, label: `MAP ${num(map, 2)}`, dash: true }],
              readout: `τ = ${num(s.tau, 1)} · maximum likelihood estimate = ${num(c.mean, 2)} · MAP estimate = **${num(map, 2)}** · prior mean = ${c.m0}`,
              out: { map },
            };
          },
        },
      }),
      goal: c => `Set τ so that the MAP estimate is ${fmt(c.mapTarget, 0)} mg.`,
      done: (c, w) => Math.abs(w.map - c.mapTarget) < 1e-6,
      solution: c => ({ tau: c.sigma }),
      feedback: {
        right: c => md`
With $\tau = ${c.sigma}$, equal to the noise standard deviation, the prior weighs exactly as much as one extra reading of ${c.m0} mg: $(${list(c.xs).replace(/, /g, ' + ')} + ${c.m0}) / ${c.n + 1} = ${fmt(c.mapTarget, 0)}$.

A small $\tau$ makes the penalty steep and pulls the estimate to the prior mean. A large $\tau$ flattens it, and the MAP estimate returns to the maximum likelihood estimate ${c.mean}. For a line, a Gaussian prior centred at zero on the coefficients gives a squared penalty on them, which is ridge regression (see the lesson on regularising priors).`,
      },
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example: mean and variance',
      body: c => md`Four measurements are ${list(c.ex)}. Model them as draws from a Gaussian with **both** $\mu$ and $\sigma^2$ unknown, and find the maximum likelihood estimates.`,
      lines: [
        c => md`Negative log-likelihood with $n = ${c.ex.length}$: $\mathcal{L}(\mu, \sigma^2) = \frac{n}{2}\log(2\pi\sigma^2) + \frac{1}{2\sigma^2}\sum_n (x_n - \mu)^2$.`,
        c => md`Only the last term contains $\mu$. It is smallest at the mean, whatever $\sigma^2$ is: $\hat\mu = (${c.ex.join(' + ')})/${c.ex.length} = ${c.exMean}$.`,
        c => md`Sum of squared distances from $\hat\mu$: $${c.ex.map(v => `(${v} - ${c.exMean})^2`).join(' + ')} = ${c.exSs}$. Call it $S$.`,
        c => md`Set the derivative with respect to $\sigma^2$ to zero: $\frac{n}{2\sigma^2} - \frac{S}{2\sigma^4} = 0$, so $\hat\sigma^2 = S/n = ${c.exSs}/${c.ex.length} = ${fmt(c.exMle.sigma ** 2, 2)}$.`,
        c => md`The maximum likelihood variance divides by $n$. The familiar sample variance divides by $n - 1$ and would give $${c.exSs}/${c.ex.length - 1} \approx ${fmt(c.exSs / (c.ex.length - 1), 2)}$: a different estimator, built to be unbiased.`,
      ],
      ask: md`Why does the maximum likelihood variance come out as $S/n$ and not $S/(n-1)$?`,
      options: c => [
        { text: 'Because S/n is the value of σ² at which the derivative of the negative log-likelihood is zero; nothing in that calculation corrects for having estimated μ from the same data', correct: true, why: md`Maximum likelihood only asks which parameter values make the data most probable. The $n - 1$ comes from a different requirement, that the estimator be right on average, and it compensates for the distances being measured from $\hat\mu$, which sits closer to the data than the true mean does.` },
        { text: 'Because n − 1 is only needed for small samples', misconception: 'ml-variance-n-minus-1', why: md`The two formulas differ for every $n$, though the gap shrinks as $n$ grows. Which one you get depends on the criterion, not on the sample size.` },
        { text: 'Because the two formulas always give the same number', misconception: 'slip', why: md`Here they give $${c.exSs}/${c.ex.length}$ and $${c.exSs}/${c.ex.length - 1}$, which are different.` },
      ],
    },
    {
      kind: 'table', phase: 'practice', id: 'gaussian-mle-steps', support: true,
      title: 'Mean and variance, step by step',
      body: c => md`
For Gaussian data the maximum likelihood estimates are

$$\hat\mu = \frac{1}{n}\sum_n x_n, \qquad \hat\sigma^2 = \frac{1}{n}\sum_n (x_n - \hat\mu)^2$$

Fill in the pieces for the four measurements ${list(c.p1)}.`,
      rows: ['$\\hat\\mu$', 'sum of squared distances from $\\hat\\mu$', '$\\hat\\sigma^2$'],
      cols: ['value'],
      cells: c => [[{ value: c.p1Mean, tol: 0.01 }], [{ value: c.p1Ss, tol: 0.01 }], [{ value: c.p1Var, tol: 0.01 }]],
      hints: [c => md`The distances from $\hat\mu = ${c.p1Mean}$ are $${c.p1.map(v => v - c.p1Mean).join(', ')}$.`, md`Divide the sum of squares by $n = 4$, not by 3.`],
      feedback: {
        right: c => md`$\hat\mu = ${c.p1Mean}$, the squared distances add to ${c.p1Ss}, and $\hat\sigma^2 = ${c.p1Ss}/${c.p1.length} = ${fmt(c.p1Var, 2)}$.`,
        wrong: c => md`The mean is ${c.p1Mean}. Square the distances $${c.p1.map(v => v - c.p1Mean).join(', ')}$, add them, and divide by $n = ${c.p1.length}$.`,
      },
    },
    {
      kind: 'numeric', phase: 'practice', id: 'ml-variance',
      title: 'Variance',
      body: c => md`Four measurements are ${list(c.p2)}. Under a Gaussian model with unknown mean and variance, what is the **maximum likelihood** estimate of the variance $\sigma^2$?`,
      answer: c => ({ value: c.p2Var, tol: 0.02 }),
      hints: [md`First the maximum likelihood mean, then the squared distances from it.`, c => md`The mean is ${c.p2Mean} and the squared distances add to ${c.sumSq(c.p2, c.p2Mean)}.`],
      feedback: {
        right: c => md`The mean is ${c.p2Mean}, the squared distances add to ${c.sumSq(c.p2, c.p2Mean)}, and dividing by $n = ${c.p2.length}$ gives ${fmt(c.p2Var, 2)}.`,
        wrong: c => md`The mean is ${c.p2Mean} and the squared distances add to ${c.sumSq(c.p2, c.p2Mean)}. Maximum likelihood divides by $n = ${c.p2.length}$. Dividing by $n - 1$ gives ${fmt(c.p2Unbiased, 2)}, which is the unbiased sample variance, not the maximum likelihood estimate.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'likelihood-not-distribution',
      title: 'What the curve is',
      body: c => md`
Five readings ${list(c.xs)} mg are modelled as Gaussian with unknown centre $\mu$ and standard deviation ${c.sigma}. A colleague plots the likelihood against $\mu$ and says: "the area under this curve between 6 and 8 is the probability that $\mu$ lies between 6 and 8."

What is wrong with that?`,
      options: c => [
        { text: 'The likelihood is the density of the data at each μ. As a function of μ it is not a probability distribution: it does not have area 1', correct: true, why: md`Here the whole area under the likelihood over $\mu$ is about $${fmt(c.likArea, 2)}$, nowhere near 1. A distribution over $\mu$ needs a prior and a normalisation: posterior $\propto$ likelihood $\times$ prior.` },
        { text: 'Nothing: the likelihood is the probability distribution of μ given the data', misconception: 'likelihood-is-posterior', why: md`The likelihood is $p(\text{data} \mid \mu)$, a density over data. Read across values of $\mu$ it need not integrate to 1, and it is not $p(\mu \mid \text{data})$.` },
        { text: 'The colleague should have used the log-likelihood; its area is the probability', misconception: 'likelihood-needs-log-to-be-probability', why: md`The logarithm is a convenience for optimisation. Log-likelihoods are typically negative and their area means nothing.` },
        { text: 'The statement is right at the maximum of the curve and wrong elsewhere', misconception: 'slip', why: md`The height at the maximum is the largest joint density of the data, still not a probability about $\mu$.` },
      ],
      hints: [md`Ask which quantity the likelihood is a density over: the readings, or $\mu$?`],
    },
    {
      kind: 'numeric', phase: 'practice', id: 'map-mean',
      title: 'A MAP estimate',
      body: c => md`
Four readings are ${list(c.p3)}, modelled as Gaussian with unknown centre $\mu$ and noise standard deviation ${c.p3Sigma}. The prior on $\mu$ is Gaussian with mean ${c.p3M0} and standard deviation ${c.p3Tau}. The MAP estimate minimises

$$\frac{1}{2\cdot${c.p3Sigma}^2}\sum_n (x_n - \mu)^2 + \frac{(\mu - ${c.p3M0})^2}{2\cdot${c.p3Tau}^2}$$

What is the MAP estimate of $\mu$?`,
      answer: c => ({ value: c.p3Map, tol: 0.02 }),
      hints: [md`Both terms have the same factor in front, so you are minimising a plain sum of five squared distances.`, c => md`The minimiser of a sum of squared distances is the mean of the five targets: the four readings and the prior mean ${c.p3M0}.`],
      feedback: {
        right: c => md`With equal standard deviations the prior acts as one more reading at ${c.p3M0}: $(${c.p3.join(' + ')} + ${c.p3M0})/${c.p3.length + 1} = ${fmt(c.p3Map, 2)}$. The maximum likelihood estimate is ${c.p3Mean}; the prior has pulled the estimate towards ${c.p3M0}.`,
        wrong: c => md`Set the derivative to zero: $\sum_n (x_n - \mu) + (${c.p3M0} - \mu) = 0$. That is the mean of the four readings and the prior mean together, five numbers in all. The plain mean of the readings, ${c.p3Mean}, is the maximum likelihood estimate, which ignores the prior.`,
      },
    },
    {
      kind: 'numeric', phase: 'practice', id: 'training-risk',
      title: 'Score a constant prediction',
      body: c => md`A balance gives readings $${c.xs.join(', ')}$ mg. Your model predicts $${c.mean}$ mg every time. The **empirical risk** is the average loss on the training data. What is it for squared error, in square milligrams?`,
      answer: c => ({ value: c.risk, tol: 0.001 }),
      hints: [md`Average the squared errors over all readings, including any exact predictions.`],
      feedback: {
        right: c => md`The errors cost $${c.ss}/${c.n}=${c.risk}$ on average. Dividing by a fixed sample size leaves the best prediction unchanged. Use held-out readings to assess future performance.`,
        wrong: md`Square each error before averaging. Signed errors can cancel.`,
      },
    },
    {
      kind: 'numeric', phase: 'transfer', id: 'bernoulli-mle',
      title: 'A model that is not Gaussian',
      body: c => md`
You sow ${c.seeds} seeds and ${c.sprouted} germinate. Model each seed as germinating independently with probability $p$. The negative log-likelihood is

$$\mathcal{L}(p) = -${c.sprouted}\log p - ${c.seeds - c.sprouted}\log(1 - p)$$

Which value of $p$ minimises it?`,
      answer: c => ({ value: c.pHat, tol: 0.006 }),
      hints: [md`Differentiate with respect to $p$ and set the result to zero.`, c => md`$-\dfrac{${c.sprouted}}{p} + \dfrac{${c.seeds - c.sprouted}}{1 - p} = 0$.`],
      feedback: {
        right: c => md`Setting $-${c.sprouted}/p + ${c.seeds - c.sprouted}/(1-p) = 0$ gives $p = ${c.sprouted}/${c.seeds} = ${fmt(c.pHat, 2)}$, the observed share. The recipe did not change: write the probability of the data as a function of the parameter, take minus the logarithm, minimise. Only the loss changed, because the noise model did. Squared error is the special case for Gaussian noise.`,
        wrong: c => md`The derivative is $-${c.sprouted}/p + ${c.seeds - c.sprouted}/(1-p)$. Setting it to zero gives $${c.sprouted}(1 - p) = ${c.seeds - c.sprouted}\,p$, so $p = ${c.sprouted}/${c.seeds}$.`,
      },
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-mle-map',
      title: 'From memory',
      body: md`Without looking back: what is the negative log-likelihood, what does minimising it give for Gaussian data (mean, variance, a line), and how does a MAP estimate differ?`,
      model: md`
The likelihood is the probability density of the data, read as a function of the parameters. It is not a distribution over the parameters. Its negative logarithm is a loss, and the parameters that minimise it are the maximum likelihood estimates.

For Gaussian noise that loss is a constant plus the sum of squared errors over $2\sigma^2$, so maximum likelihood is least squares: the mean for a single centre, the least-squares line for a line. The maximum likelihood variance is the mean squared distance, dividing by $n$.

A MAP estimate minimises the same loss plus the negative log of a prior, which acts as a penalty that pulls the estimate towards the prior.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: md`
- A model is a function with parameters. The **likelihood** is the density of the data as a function of those parameters; it is not a probability distribution over them.
- Fitting by **maximum likelihood** means minimising the **negative log-likelihood**, a sum with one term per observation.
- For Gaussian noise that loss is squared error: the best centre is the mean, the best line is the least-squares line, and the variance estimate divides by $n$.
- **MAP** adds the negative log prior as a penalty. A Gaussian prior gives a squared penalty; a wide prior returns the maximum likelihood estimate.
- Both give one best value and no uncertainty. The full posterior for a regression is in the modelling track (linear regression as a Bayesian model).

Next: probabilistic models and directed graphical models, which say how a model's pieces depend on one another.`,
    },
  ],
};
