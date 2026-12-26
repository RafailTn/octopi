import { md, fmt, num } from '../../../app/runtime/md.js';

const r = x => String(Math.round(x * 1e4) / 1e4);
const mat = M => `\\begin{pmatrix} ${M.map(row => row.map(r).join(' & ')).join(' \\\\ ')} \\end{pmatrix}`;
const vec = v => `(${v.map(r).join(', ')})`;

// Plot geometry: both axes share one scale, so the ellipse is not distorted.
const PLOT_H = 500, Y_RANGE = [155, 195];
const X_HALF = ((Y_RANGE[1] - Y_RANGE[0]) / 2) * ((640 - 58 - 18) / (PLOT_H - 14 - 46));
const X_RANGE = [175 - X_HALF, 175 + X_HALF];
const MUTED = 'var(--muted)';
const K = 50;   // sideways density curves: 1 unit of density is drawn as K cm
const BAND = 1.5;

export default {
  id: 'mm21-multivariate-gaussian',
  title: 'Covariance and the multivariate Gaussian',
  track: 'maths',
  minutes: 15,
  question: 'Two quantities vary together. How do you describe the pair with one distribution, and what does learning one of them tell you about the other?',
  summary: 'Read a mean vector and a covariance matrix off a cloud of points, connect them to the elliptical contours of a Gaussian, and compute its marginals, conditionals and linear transformations.',
  prereqs: ['f04-continuous', 'f05-summaries', 'f11-correlation', 'f02-conditional', 'mm40-expectation-independence', 'mm12-eigenvectors', 'mm13-cholesky-diagonalisation'],
  sources: [{ book: 'mml', chapter: 6, section: '6.4' }, { book: 'mml', chapter: 6, section: '6.5' }],
  misconceptions: {
    'zero-cov-independent': 'Taking zero covariance for independence',
    'conditional-sd-depends-on-value': 'Thinking the spread of a Gaussian conditional depends on the value that was observed',
    'conditioning-keeps-spread': 'Thinking that observing a correlated variable moves the centre but leaves the spread unchanged',
    'variances-just-add': 'Adding variances of correlated variables without the covariance term',
  },

  setup({ E }) {
    const L = E.linalg, M = E.ml;
    const sigmaOf = (s1, s2, rho) => [[s1 * s1, rho * s1 * s2], [rho * s1 * s2, s2 * s2]];
    const cond1 = (mu, S, x1) => { const g = M.gaussianConditional(mu, S, [0], [x1]); return { mean: g.mu[0], variance: g.Sigma[0][0], sd: Math.sqrt(g.Sigma[0][0]) }; };

    // Hook: heights of fathers and sons (simulated), in cm.
    const mu = [175, 175], sd0 = 5, rho0 = 0.6;
    const Sigma = sigmaOf(sd0, sd0, rho0);
    const father = 185;
    const hookCond = cond1(mu, Sigma, father);
    const marg = M.gaussianMarginal(mu, Sigma, [1]);

    // A fixed set of standard normal pairs; every cloud in the figures is a linear map of it.
    const rng = new E.RNG('mm21-cloud');
    const z = Array.from({ length: 250 }, () => [rng.normal(0, 1), rng.normal(0, 1)]);
    const TH = Array.from({ length: 73 }, (_, i) => (2 * Math.PI * i) / 72);
    const shape = (s1, s2, rho) => {
      const S = sigmaOf(s1, s2, rho), C = L.cholesky(S);
      const at = v => [mu[0] + C[0][0] * v[0], mu[1] + C[1][0] * v[0] + C[1][1] * v[1]];
      const pts = z.map(at), ell = TH.map(t => at([2 * Math.cos(t), 2 * Math.sin(t)]));
      const eig = L.eigSym(S);
      const axes = eig.vectors.map((v, k) => { const h = 2 * Math.sqrt(Math.max(eig.values[k], 0)); return { x1: mu[0] - h * v[0], y1: mu[1] - h * v[1], x2: mu[0] + h * v[0], y2: mu[1] + h * v[1] }; });
      return { S, xs: pts.map(p => p[0]), ys: pts.map(p => p[1]), ell: { x: ell.map(p => p[0]), y: ell.map(p => p[1]) }, axes, eig };
    };
    const sampleCov = M.covariance(shape(sd0, sd0, rho0).xs.map((x, i) => [x, shape(sd0, sd0, rho0).ys[i]]));
    // The 2-SD ellipse is a level curve of the density.
    const e0 = shape(sd0, sd0, rho0).ell;
    const ellDens = e0.x.map((x, i) => M.mvnPdf([x, e0.y[i]], mu, Sigma));
    const peak = M.mvnPdf(mu, mu, Sigma);
    const normalPdf = (y, m, s) => E.dist.normal(m, s).pdf(y);
    const condAt = (rho, x0) => cond1(mu, sigmaOf(sd0, sd0, rho), x0);

    // Explore goals.
    const goalA = { v: 16, cov: -12, s: 4, rho: -0.75 };
    const goalB = { sd: 3, rho: 0.8 };

    // Worked example.
    const ex = { mu: [10, 20], S: [[4, 6], [6, 25]], x1: 12 };
    ex.slope = ex.S[0][1] / ex.S[0][0];
    Object.assign(ex, cond1(ex.mu, ex.S, ex.x1));
    ex.other = cond1(ex.mu, ex.S, 7);

    // Supported practice: standardised pair.
    const p1 = { mu: [0, 0], S: [[1, 0.8], [0.8, 1]], x1: 2 };
    Object.assign(p1, cond1(p1.mu, p1.S, p1.x1));

    // Linear maps: sum and difference.
    const p2 = { mu: [1, 2], S: [[2, 1], [1, 3]] };
    const lin = a => ({ mean: L.dot(a, p2.mu), variance: L.dot(a, L.matvec(p2.S, a)) });
    p2.sum = lin([1, 1]); p2.diff = lin([1, -1]);

    // Ellipse axes from eigenvalues.
    const p3 = { S: [[5, 4], [4, 5]] };
    p3.eig = L.eigSym(p3.S);
    p3.ratio = Math.sqrt(p3.eig.values[0] / p3.eig.values[1]);

    // Zero covariance without independence: y = x^2 for a standard normal x (simulated).
    const r2 = new E.RNG('mm21-parabola');
    const px = Array.from({ length: 2000 }, () => r2.normal(0, 1));
    const parabolaCor = E.summary.cor(px, px.map(x => x * x));

    // Transfer: today's and tomorrow's temperature.
    const tr = { mu: [20, 20], S: [[9, 7.2], [7.2, 9]], today: [25, 14] };
    tr.fc = tr.today.map(t => cond1(tr.mu, tr.S, t));
    tr.sdAll = Math.sqrt(tr.S[1][1]);
    tr.rho = tr.S[0][1] / tr.S[0][0];

    return {
      mu, sd0, rho0, Sigma, father, hookCond, marg, shape, sampleCov, ellDens, peak, normalPdf, condAt,
      goalA, goalB, ex, p1, p2, p3, parabolaCor, tr,
    };
  },

  claims: [
    c => c.Sigma[0][0] === 25 && c.Sigma[0][1] === 15 && c.Sigma[1][1] === 25,
    c => Math.abs(c.hookCond.mean - 181) < 1e-9 && Math.abs(c.hookCond.variance - 16) < 1e-9 && Math.abs(c.hookCond.sd - 4) < 1e-9,
    c => c.marg.mu[0] === 175 && c.marg.Sigma[0][0] === 25,
    c => Math.abs(c.sampleCov[0][0] - 25) < 6 && Math.abs(c.sampleCov[1][1] - 25) < 6 && Math.abs(c.sampleCov[0][1] - 15) < 5,
    c => c.ellDens.every(d => Math.abs(d / c.peak - Math.exp(-2)) < 1e-9),
    c => Math.abs(c.condAt(c.goalB.rho, 185).sd - c.goalB.sd) < 1e-9 && Math.abs(c.condAt(c.goalB.rho, 165).sd - c.goalB.sd) < 1e-9,
    c => Math.abs(c.goalA.rho * c.goalA.s * c.goalA.s - c.goalA.cov) < 1e-12 && c.goalA.s ** 2 === c.goalA.v,
    c => c.ex.slope === 1.5 && Math.abs(c.ex.mean - 23) < 1e-9 && Math.abs(c.ex.variance - 16) < 1e-9 && Math.abs(c.ex.other.variance - 16) < 1e-9,
    c => Math.abs(c.p1.mean - 1.6) < 1e-9 && Math.abs(c.p1.variance - 0.36) < 1e-9,
    c => c.p2.sum.mean === 3 && c.p2.sum.variance === 7 && c.p2.diff.mean === -1 && c.p2.diff.variance === 3,
    c => Math.abs(c.p3.eig.values[0] - 9) < 1e-9 && Math.abs(c.p3.eig.values[1] - 1) < 1e-9 && Math.abs(c.p3.ratio - 3) < 1e-9,
    c => Math.abs(c.parabolaCor) < 0.05,
    c => Math.abs(c.tr.fc[0].mean - 24) < 1e-9 && Math.abs(c.tr.fc[1].mean - 15.2) < 1e-9 && Math.abs(c.tr.fc[0].sd - 1.8) < 1e-9 && Math.abs(c.tr.fc[1].sd - 1.8) < 1e-9,
    c => c.tr.sdAll === 3 && Math.abs(c.tr.rho - 0.8) < 1e-12,
  ],

  steps: [
    {
      kind: 'read', phase: 'hook',
      title: 'Fathers and sons',
      body: c => md`
In a simulated population, the adult heights of fathers and of their sons both have mean ${c.mu[0]} cm and standard deviation ${c.sd0} cm, and the two are correlated: $r = ${c.rho0}$.

A father and son pair is a point in a plane, and the population is a cloud of points. The two means say where the cloud is centred. Its shape needs three more numbers: the two variances, ${c.Sigma[0][0]} and ${c.Sigma[1][1]}, and the **covariance**, which measures how the two heights vary together (as an expectation, $E[(X-\mu_X)(Y-\mu_Y)]$, from the expectation lesson):

$$\text{covariance} = r \times \text{SD}_1 \times \text{SD}_2 = ${c.rho0} \times ${c.sd0} \times ${c.sd0} = ${c.Sigma[0][1]}$$

This lesson treats the pair as one random quantity with one distribution.`,
    },
    {
      kind: 'predict', phase: 'hook',
      title: 'What does the father tell you?',
      body: c => md`
Knowing nothing else, your guess for a son's height is ${c.mu[1]} cm, give or take an SD of ${c.sd0} cm.

Now you learn that his father is **${c.father} cm** tall, well above average. Your best guess for the son moves up.

What happens to the **uncertainty** around that guess?`,
      options: [
        { text: 'It shrinks, and by the same amount whatever the father\'s height turned out to be', correct: true, why: md`For a Gaussian pair the spread that is left depends only on how strongly the two are correlated, not on the value observed.` },
        { text: 'It shrinks, and more so the more unusual the father is', misconception: 'conditional-sd-depends-on-value', why: md`Plausible, but not how a Gaussian pair behaves: a very tall father and an average father leave the same spread in their sons.` },
        { text: 'It stays at 5 cm: only the centre moves', misconception: 'conditioning-keeps-spread', why: md`Part of the variation among sons is explained by the variation among fathers. Fixing the father removes that part.` },
        { text: 'It grows: an unusual father makes the son harder to predict', why: md`Information about a correlated quantity never makes a Gaussian guess less certain.` },
      ],
      reveal: md`You will test this on the cloud itself, after a first look at how the cloud is described.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'The cloud and its covariance matrix',
      body: md`
Each dot is one simulated father and son. The ellipse encloses the bulk of the cloud, and the large dot is its centre.

The readout shows the **covariance matrix** $\Sigma$: the two variances on the diagonal and the covariance in both off-diagonal places.

The sliders set the two standard deviations and the correlation. Remember that a variance is an SD squared, and covariance = correlation × SD × SD.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          height: PLOT_H,
          controls: [
            { id: 's1', label: 'SD of fathers', min: 2, max: 8, step: 0.5, value: c.sd0 },
            { id: 's2', label: 'SD of sons', min: 2, max: 8, step: 0.5, value: c.sd0 },
            { id: 'rho', label: 'correlation', min: -0.9, max: 0.9, step: 0.05, value: 0 },
          ],
          view: s => {
            const g = c.shape(s.s1, s.s2, s.rho), S = g.S.map(row => row.map(v => Math.round(v * 100) / 100));
            return {
              x: X_RANGE, y: Y_RANGE, xLabel: 'father\'s height (cm)', yLabel: 'son\'s height (cm)',
              points: [{ xs: g.xs, ys: g.ys, color: MUTED, r: 2.6, opacity: 0.7, ring: false }, { x: c.mu[0], y: c.mu[1], color: 0, r: 6 }],
              curves: [{ x: g.ell.x, y: g.ell.y, color: 1, width: 2.4 }],
              segments: g.axes.map(a => ({ ...a, color: 1, width: 1.2, dash: '4 3' })),
              readout: md`$\Sigma = ${mat(S)}$ · variances **${num(S[0][0], 2)}** and **${num(S[1][1], 2)}**, covariance **${num(S[0][1], 2)}**`,
              out: { v1: g.S[0][0], v2: g.S[1][1], cov: g.S[0][1] },
            };
          },
        },
      }),
      goal: c => `Make both variances ${c.goalA.v} and the covariance −${Math.abs(c.goalA.cov)}.`,
      done: (c, w) => Math.abs(w.v1 - c.goalA.v) < 1e-6 && Math.abs(w.v2 - c.goalA.v) < 1e-6 && Math.abs(w.cov - c.goalA.cov) < 1e-6,
      solution: c => ({ s1: c.goalA.s, s2: c.goalA.s, rho: c.goalA.rho }),
      feedback: {
        right: c => md`
Variances of ${c.goalA.v} mean SDs of ${c.goalA.s}, and a covariance of $${c.goalA.cov}$ then needs a correlation of $${c.goalA.cov} / (${c.goalA.s} \times ${c.goalA.s}) = ${c.goalA.rho}$. A negative covariance tilts the cloud downward: tall fathers with short sons.

The matrix is symmetric, because the covariance of the first with the second is the covariance of the second with the first. The dashed lines are the axes of the ellipse. They point along the eigenvectors of $\Sigma$.`,
      },
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'Slice the cloud',
      body: c => md`
Back to SDs of ${c.sd0} cm each. The vertical line picks out fathers of one height; the highlighted dots are the pairs within ${BAND} cm of it.

Two curves are drawn sideways, as densities over the son's height: at the left edge for **all sons**, and on the line for **sons of fathers of that height**. The dashed line tracks the centre of the second curve as the slice moves.

First drag the slice left and right and watch the conditional SD in the readout.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          height: PLOT_H,
          controls: [{ id: 'rho', label: 'correlation', min: -0.9, max: 0.9, step: 0.05, value: c.rho0 }],
          handles: [{ id: 'x0', axis: 'x', value: c.father, label: 'father\'s height', color: 0, clamp: [160, 190] }],
          view: s => {
            const g = c.shape(c.sd0, c.sd0, s.rho), cd = c.condAt(s.rho, s.x0);
            const near = g.xs.map(x => Math.abs(x - s.x0) < BAND);
            const yy = Array.from({ length: 121 }, (_, i) => Y_RANGE[0] + ((Y_RANGE[1] - Y_RANGE[0]) * i) / 120);
            const slope = cd.mean === c.mu[1] ? 0 : (cd.mean - c.mu[1]) / (s.x0 - c.mu[0] || 1);
            return {
              x: X_RANGE, y: Y_RANGE, xLabel: 'father\'s height (cm)', yLabel: 'son\'s height (cm)',
              points: [
                { xs: g.xs.filter((_, i) => !near[i]), ys: g.ys.filter((_, i) => !near[i]), color: MUTED, r: 2.6, opacity: 0.6, ring: false },
                { xs: g.xs.filter((_, i) => near[i]), ys: g.ys.filter((_, i) => near[i]), color: 0, r: 3.4, ring: false },
                { x: s.x0, y: cd.mean, color: 0, r: 5 },
              ],
              curves: [
                { x: yy.map(y => X_RANGE[0] + K * c.normalPdf(y, c.mu[1], c.sd0)), y: yy, color: 1, width: 2.2, dash: true },
                { x: yy.map(y => s.x0 + K * c.normalPdf(y, cd.mean, cd.sd)), y: yy, color: 0, width: 2.6 },
              ],
              segments: [{ x1: 160, y1: c.mu[1] + slope * (160 - c.mu[0]), x2: 190, y2: c.mu[1] + slope * (190 - c.mu[0]), color: 0, width: 1.4, dash: '5 4' }],
              legend: [{ label: 'all sons (marginal)', color: 1, dash: true }, { label: 'sons of fathers at the slice (conditional)', color: 0 }],
              readout: md`Fathers of **${num(s.x0, 1)} cm**: their sons have mean **${num(cd.mean, 1)} cm** and SD **${num(cd.sd, 2)} cm**. All sons: mean ${c.mu[1]} cm, SD ${c.sd0} cm.`,
              out: { condSd: cd.sd, condMean: cd.mean },
            };
          },
        },
      }),
      goal: c => `Set the correlation so that knowing the father's height leaves an SD of ${c.goalB.sd} cm among the sons.`,
      done: (c, w) => Math.abs(w.condSd - c.goalB.sd) < 0.01,
      solution: c => ({ rho: c.goalB.rho }),
      feedback: {
        right: (c, w) => md`
With a correlation of ${r(Math.abs(w.rho))} in size the SD among sons of equally tall fathers is ${c.goalB.sd} cm, down from ${c.sd0}. Moving the slice changes the centre of the sideways curve but never its width: that settles the prediction.

At the starting correlation of ${c.rho0}, fathers of ${c.father} cm have sons with mean ${fmt(c.hookCond.mean, 0)} cm and SD ${fmt(c.hookCond.sd, 0)} cm. The stronger the correlation, the more of the spread the father explains.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'Mean vector, covariance matrix, density',
      body: md`
For two variables, collect the means in a [[a:mean vector]] and the variances and covariance in a [[b:covariance matrix]]:

$$\qa{\boldsymbol\mu} = \begin{pmatrix} \mu_1 \\ \mu_2 \end{pmatrix}, \qquad \qb{\Sigma} = \begin{pmatrix} \sigma_1^2 & \sigma_{12} \\ \sigma_{12} & \sigma_2^2 \end{pmatrix}$$

The **multivariate Gaussian** $\mathcal{N}(\qa{\boldsymbol\mu}, \qb{\Sigma})$ in $D$ dimensions has the density

$$p(\mathbf{x}) = \frac{1}{\sqrt{(2\pi)^D \det \qb{\Sigma}}}\; \exp\!\Big(-\tfrac{1}{2}\,(\mathbf{x} - \qa{\boldsymbol\mu})^\top \qb{\Sigma}^{-1} (\mathbf{x} - \qa{\boldsymbol\mu})\Big)$$

In the figure, $\qa{\boldsymbol\mu}$ is the centre dot and $\qb{\Sigma}$ sets the ellipse. The expression in the exponent is a squared distance from the centre, counted in standard deviations along each direction. It is constant on ellipses, so the level curves of the density are ellipses: axes along the eigenvectors of $\qb{\Sigma}$, half-lengths proportional to the square roots of its eigenvalues. With $D = 1$ the formula is the ordinary normal curve.`,
    },
    {
      kind: 'read', phase: 'name',
      title: 'Three things that stay Gaussian',
      body: c => md`
Start from a Gaussian pair $(x_1, x_2)$.

- **Marginal** (ignore $x_1$): $x_2$ alone is $\mathcal{N}(\mu_2, \sigma_2^2)$. Read the entries off $\boldsymbol\mu$ and $\Sigma$.
- **Conditional** (observe $x_1$): $x_2$ given $x_1$ is Gaussian with mean $\mu_2 + \dfrac{\sigma_{12}}{\sigma_1^2}(x_1 - \mu_1)$ and variance $\sigma_2^2 - \dfrac{\sigma_{12}^2}{\sigma_1^2}$.
- **Linear map**: if $\mathbf{y} = A\mathbf{x} + \mathbf{b}$, then $\mathbf{y}$ is $\mathcal{N}(A\boldsymbol\mu + \mathbf{b},\; A \Sigma A^\top)$.

The conditional mean moves along a straight line in $x_1$ (the dashed line in the slice figure). The conditional variance is smaller than $\sigma_2^2$ whenever $\sigma_{12} \ne 0$, and $x_1$ does not appear in it.

Fathers of ${c.father} cm: mean $${c.mu[1]} + \tfrac{${c.Sigma[0][1]}}{${c.Sigma[0][0]}}(${c.father} - ${c.mu[0]}) = ${fmt(c.hookCond.mean, 0)}$, variance $${c.Sigma[1][1]} - \tfrac{${c.Sigma[0][1]}^2}{${c.Sigma[0][0]}} = ${fmt(c.hookCond.variance, 0)}$, so SD ${fmt(c.hookCond.sd, 0)} cm.`,
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example',
      body: c => md`
A pair $(x_1, x_2)$ is Gaussian with

$$\boldsymbol\mu = ${vec(c.ex.mu)}, \qquad \Sigma = ${mat(c.ex.S)}$$

You observe $x_1 = ${c.ex.x1}$. Find the distribution of $x_2$.`,
      lines: [
        c => md`Read off the pieces: $\mu_1 = ${c.ex.mu[0]}$, $\mu_2 = ${c.ex.mu[1]}$, $\sigma_1^2 = ${c.ex.S[0][0]}$, $\sigma_2^2 = ${c.ex.S[1][1]}$, $\sigma_{12} = ${c.ex.S[0][1]}$.`,
        c => md`Slope of the conditional mean: $\sigma_{12} / \sigma_1^2 = ${c.ex.S[0][1]} / ${c.ex.S[0][0]} = ${r(c.ex.slope)}$.`,
        c => md`Conditional mean: $${c.ex.mu[1]} + ${r(c.ex.slope)} \times (${c.ex.x1} - ${c.ex.mu[0]}) = ${r(c.ex.mean)}$.`,
        c => md`Conditional variance: $${c.ex.S[1][1]} - ${c.ex.S[0][1]}^2 / ${c.ex.S[0][0]} = ${r(c.ex.variance)}$, so the SD is ${r(c.ex.sd)}.`,
        c => md`So $x_2$ given $x_1 = ${c.ex.x1}$ is $\mathcal{N}(${r(c.ex.mean)}, ${r(c.ex.variance)})$: narrower than the marginal $\mathcal{N}(${c.ex.mu[1]}, ${c.ex.S[1][1]})$.`,
      ],
      ask: c => md`Had you observed $x_1 = 7$ instead of ${c.ex.x1}, which lines of the working would change?`,
      options: [
        { text: 'Only the conditional mean. The variance line uses no observed value, so the spread is the same for every x₁', correct: true, why: md`The observed value enters only through $(x_1 - \mu_1)$ in the mean. Every vertical slice through a Gaussian cloud has the same width; only its centre slides along the line.` },
        { text: 'The mean and the variance: a value further from the mean leaves a different spread', misconception: 'conditional-sd-depends-on-value', why: md`The variance $\sigma_2^2 - \sigma_{12}^2/\sigma_1^2$ contains no $x_1$. With $x_1 = 7$ it is still 16.` },
        { text: 'Nothing: the distribution of x₂ does not depend on x₁', misconception: 'conditioning-keeps-spread', why: md`That would be true only with $\sigma_{12} = 0$. Here the covariance is 6, so the mean shifts by 1.5 for every unit of $x_1$.` },
      ],
    },
    {
      kind: 'table', phase: 'practice', id: 'conditional-standard-pair', support: true,
      title: 'Condition a standardised pair',
      body: c => md`
A Gaussian pair has $\boldsymbol\mu = ${vec(c.p1.mu)}$ and $\Sigma = ${mat(c.p1.S)}$. You observe $x_1 = ${c.p1.x1}$.

Use

$$\text{mean} = \mu_2 + \frac{\sigma_{12}}{\sigma_1^2}(x_1 - \mu_1), \qquad \text{variance} = \sigma_2^2 - \frac{\sigma_{12}^2}{\sigma_1^2}$$

to find the distribution of $x_2$.`,
      rows: ['conditional mean of $x_2$', 'conditional variance of $x_2$'],
      cols: ['value'],
      cells: c => [[{ value: Math.round(c.p1.mean * 1e6) / 1e6, tol: 0.01 }], [{ value: Math.round(c.p1.variance * 1e6) / 1e6, tol: 0.006 }]],
      hints: [c => md`Here $\sigma_1^2 = 1$, $\sigma_2^2 = 1$ and $\sigma_{12} = ${c.p1.S[0][1]}$.`, c => md`Mean: $0 + ${c.p1.S[0][1]} \times ${c.p1.x1}$. Variance: $1 - ${c.p1.S[0][1]}^2$.`],
      feedback: {
        right: c => md`Mean $${c.p1.S[0][1]} \times ${c.p1.x1} = ${r(c.p1.mean)}$, variance $1 - ${c.p1.S[0][1]}^2 = ${r(c.p1.variance)}$ (an SD of ${r(c.p1.sd)}). With unit variances the covariance is the correlation, the best guess is pulled only part of the way towards the observed value, and the variance left is $1 - r^2$.`,
        wrong: c => md`With $\sigma_1^2 = \sigma_2^2 = 1$ and $\sigma_{12} = ${c.p1.S[0][1]}$: the mean is $${c.p1.S[0][1]} \times ${c.p1.x1}$ and the variance is $1 - ${c.p1.S[0][1]}^2$.`,
      },
    },
    {
      kind: 'table', phase: 'practice', id: 'sum-and-difference',
      title: 'A sum and a difference',
      body: c => md`
A Gaussian pair has $\boldsymbol\mu = ${vec(c.p2.mu)}$ and $\Sigma = ${mat(c.p2.S)}$.

The sum $x_1 + x_2$ and the difference $x_1 - x_2$ are linear maps of the pair, with $A = (1 \;\; 1)$ and $A = (1 \;\; {-1})$. Each is Gaussian. Find its mean and variance.`,
      rows: ['$x_1 + x_2$', '$x_1 - x_2$'],
      cols: ['mean', 'variance'],
      cells: c => [[{ value: c.p2.sum.mean }, { value: c.p2.sum.variance }], [{ value: c.p2.diff.mean }, { value: c.p2.diff.variance }]],
      hints: [md`The mean is $A\boldsymbol\mu$ and the variance is $A\Sigma A^\top$.`, md`For $A = (1 \;\; 1)$, $A\Sigma A^\top$ adds up all four entries of $\Sigma$. For $A = (1 \;\; {-1})$ the off-diagonal entries enter with a minus sign.`],
      feedback: {
        right: c => md`Sum: mean $${c.p2.mu[0]} + ${c.p2.mu[1]} = ${c.p2.sum.mean}$, variance $${c.p2.S[0][0]} + ${c.p2.S[1][1]} + 2 \times ${c.p2.S[0][1]} = ${c.p2.sum.variance}$. Difference: mean $${c.p2.diff.mean}$, variance $${c.p2.S[0][0]} + ${c.p2.S[1][1]} - 2 \times ${c.p2.S[0][1]} = ${c.p2.diff.variance}$. Variances simply add only when the covariance is zero; a positive covariance widens the sum and narrows the difference.`,
        wrong: c => md`Means: $A\boldsymbol\mu$, so add or subtract the two means. Variances: $A\Sigma A^\top = \sigma_1^2 + \sigma_2^2 \pm 2\sigma_{12}$, with $\sigma_{12} = ${c.p2.S[0][1]}$.`,
      },
    },
    {
      kind: 'numeric', phase: 'practice', id: 'ellipse-axis-ratio',
      title: 'The shape of the ellipse',
      body: c => md`
The level curves of a Gaussian density are ellipses whose axes point along the eigenvectors of $\Sigma$, with half-lengths proportional to the square roots of the eigenvalues.

For $\Sigma = ${mat(c.p3.S)}$, how many times longer is the long axis than the short one?`,
      answer: c => ({ value: c.p3.ratio, tol: 0.02 }),
      hints: [md`The eigenvalues of a 2×2 matrix add up to its trace and multiply to its determinant.`, c => md`Trace ${c.p3.S[0][0] + c.p3.S[1][1]}, determinant ${c.p3.S[0][0] * c.p3.S[1][1] - c.p3.S[0][1] ** 2}: the eigenvalues are ${fmt(c.p3.eig.values[0], 0)} and ${fmt(c.p3.eig.values[1], 0)}. Take square roots.`],
      feedback: {
        right: c => md`The eigenvalues are ${fmt(c.p3.eig.values[0], 0)} (along $(1, 1)$) and ${fmt(c.p3.eig.values[1], 0)} (along $(1, -1)$). They are the variances along those two directions, so the SDs are 3 and 1 and the ellipse is ${fmt(c.p3.ratio, 0)} times longer than it is wide. Finding the long axis of a data cloud this way is the idea behind principal component analysis, later in this track.`,
        wrong: c => md`Find the eigenvalues of $\Sigma$ (trace ${c.p3.S[0][0] + c.p3.S[1][1]}, determinant ${c.p3.S[0][0] * c.p3.S[1][1] - c.p3.S[0][1] ** 2}). They are variances along the axes; the axis lengths go with their square roots, so the answer is the square root of their ratio.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'zero-covariance-independence',
      title: 'Zero covariance',
      body: c => md`
Two variables have covariance zero. For example, take $x$ standard normal and $y = x^2$: in a simulated sample of 2,000 such pairs the correlation is $${fmt(c.parabolaCor, 3)}$, zero up to sampling noise, although $y$ is completely determined by $x$.

Which statement is correct?`,
      options: [
        { text: 'Zero covariance rules out a straight-line trend only. It implies independence in the special case where the two variables are jointly Gaussian', correct: true, why: md`Covariance measures linear association. In a jointly Gaussian pair, $\sigma_{12} = 0$ makes the density factorise into two separate normal curves, and the conditional of one given the other equals its marginal. The pair $(x, x^2)$ is not jointly Gaussian.` },
        { text: 'Zero covariance always means the variables are independent', misconception: 'zero-cov-independent', why: md`The example refutes it: knowing $x$ tells you $y$ exactly, yet the covariance is zero because the upward and downward halves of the parabola cancel.` },
        { text: 'Zero covariance never tells you anything about independence', misconception: 'slip', why: md`For a jointly Gaussian pair it tells you everything: zero covariance and independence are then the same thing.` },
      ],
      hints: [md`What kind of relationship does covariance detect, and what kind does the parabola have?`],
    },
    {
      kind: 'table', phase: 'transfer', id: 'temperature-forecast',
      title: 'A forecast is a conditional',
      body: c => md`
A simple weather model treats today's and tomorrow's maximum temperature (°C) as a Gaussian pair with

$$\boldsymbol\mu = ${vec(c.tr.mu)}, \qquad \Sigma = ${mat(c.tr.S)}$$

Tomorrow's temperature, knowing nothing about today, has SD ${c.tr.sdAll} °C. A forecast is the distribution of tomorrow **given** today.

Fill in the forecast for a warm today and for a cold today.`,
      rows: c => c.tr.today.map(t => `today is ${t} °C`),
      cols: ['forecast mean', 'forecast SD'],
      cells: c => c.tr.fc.map(f => [{ value: Math.round(f.mean * 1e6) / 1e6, tol: 0.06 }, { value: Math.round(f.sd * 1e6) / 1e6, tol: 0.06 }]),
      hints: [c => md`Mean: $\mu_2 + \dfrac{\sigma_{12}}{\sigma_1^2}(x_1 - \mu_1)$ with $\sigma_{12}/\sigma_1^2 = ${c.tr.S[0][1]}/${c.tr.S[0][0]} = ${r(c.tr.rho)}$.`, c => md`Variance: $${c.tr.S[1][1]} - ${c.tr.S[0][1]}^2/${c.tr.S[0][0]}$. Take the square root for the SD. Does it involve today's value?`],
      feedback: {
        right: c => md`
The slope is $${c.tr.S[0][1]}/${c.tr.S[0][0]} = ${r(c.tr.rho)}$, so the forecast means are $${c.tr.mu[1]} + ${r(c.tr.rho)} \times 5 = ${r(c.tr.fc[0].mean)}$ and $${c.tr.mu[1]} + ${r(c.tr.rho)} \times (-6) = ${r(c.tr.fc[1].mean)}$: each pulled part of the way back towards ${c.tr.mu[1]}. The variance is $${c.tr.S[1][1]} - ${c.tr.S[0][1]}^2/${c.tr.S[0][0]} = ${r(c.tr.fc[0].variance)}$, an SD of **${r(c.tr.fc[0].sd)}** on both days.

Knowing today cuts the uncertainty from ${c.tr.sdAll} to ${r(c.tr.fc[0].sd)} °C, by the same amount for a warm day and a cold one. That constancy is a property of the Gaussian model, and a reason to check it against data: real forecasts can be less certain on some days than on others.`,
        wrong: c => md`Slope $${c.tr.S[0][1]}/${c.tr.S[0][0]} = ${r(c.tr.rho)}$. Means: $${c.tr.mu[1]} + ${r(c.tr.rho)} \times (\text{today} - ${c.tr.mu[0]})$. Variance: $${c.tr.S[1][1]} - ${c.tr.S[0][1]}^2/${c.tr.S[0][0]}$, the same on both rows; the SD is its square root.`,
      },
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-mvn',
      title: 'From memory',
      body: md`Without looking back: what are the two parameters of a multivariate Gaussian and what do they look like in a scatter plot? What happens to a Gaussian pair when you ignore one variable, when you observe one variable, and when you apply a linear map?`,
      model: md`
The parameters are the mean vector $\boldsymbol\mu$ (the centre of the cloud) and the covariance matrix $\Sigma$ (variances on the diagonal, covariances off it), which sets the elliptical level curves of the density: axes along the eigenvectors of $\Sigma$, lengths going with the square roots of the eigenvalues.

Ignoring a variable leaves a Gaussian with the matching entries of $\boldsymbol\mu$ and $\Sigma$. Observing $x_1$ leaves a Gaussian for $x_2$ with mean $\mu_2 + (\sigma_{12}/\sigma_1^2)(x_1 - \mu_1)$ and variance $\sigma_2^2 - \sigma_{12}^2/\sigma_1^2$: smaller, and the same for every observed value. A linear map $A\mathbf{x} + \mathbf{b}$ gives $\mathcal{N}(A\boldsymbol\mu + \mathbf{b}, A\Sigma A^\top)$.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: c => md`
- A **covariance matrix** $\Sigma$ holds the variances on its diagonal and the covariances off it. It is symmetric.
- The **multivariate Gaussian** $\mathcal{N}(\boldsymbol\mu, \Sigma)$ has elliptical level curves centred at $\boldsymbol\mu$, with axes along the eigenvectors of $\Sigma$.
- **Marginals** are Gaussian: read off the entries. **Conditionals** are Gaussian: the mean shifts linearly with the observed value, and the variance shrinks by an amount that does not depend on that value (sons of ${c.father} cm fathers: SD ${fmt(c.hookCond.sd, 0)} cm instead of ${c.sd0}).
- A **linear map** of a Gaussian is Gaussian: $\mathcal{N}(A\boldsymbol\mu + \mathbf{b}, A\Sigma A^\top)$.
- Zero covariance means no linear trend. It means independence only for jointly Gaussian variables.

Next: families of distributions that are closed under Bayesian updating, and what happens to a density when the variable is transformed.`,
    },
  ],
};
