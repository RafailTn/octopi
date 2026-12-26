import { md, fmt, pct } from '../../../app/runtime/md.js';

export default {
  id: 'm45-gaussian-processes',
  title: 'Gaussian processes',
  track: 'modelling',
  minutes: 14,
  question: 'Some units sit at known distances from each other. How do you tell a model that neighbours should be similar, without saying what any of them is like?',
  summary: 'Read a squared-exponential kernel, say what its two parameters do to the functions it allows, and explain why a Gaussian process is certain near data and uncertain far from it.',
  prereqs: ['m44-social-relations'],
  sources: [
    { book: 'sr', chapter: 14, section: '14.5' },
    { note: '14b - Adventures in Covariance - Instruments, Social Networks, and Gaussian Processes' },
  ],
  misconceptions: {
    'gp-extrapolates-trend': 'Expecting a Gaussian process to continue the last trend far from the data',
    'narrow-band-is-right': 'Taking a narrower posterior band as evidence of a better model',
    'kernel-scale-vs-range': 'Confusing the height of the kernel (the variance of one effect) with how fast similarity fades with distance',
  },

  setup({ E }) {
    const LA = E.linalg, S = E.summary;
    const kern = (eta2, rho2, d) => eta2 * Math.exp(-rho2 * d * d);
    const Kmat = (a, b, eta2, rho2) => a.map(x => b.map(y => kern(eta2, rho2, x - y)));
    const dHalf = rho2 => Math.sqrt(Math.LN2 / rho2);          // distance at which covariance is half its maximum
    const xs = Array.from({ length: 101 }, (_, i) => i / 10);    // grid on 0..10
    const z89 = E.dist.normal(0, 1).quantile(0.945);

    // Draws from the GP prior: K = L L', f = L z with z standard normal.
    const zCache = {};
    const zFor = (again, k) => (zCache[`${again}-${k}`] ??= (() => { const r = new E.RNG(`m45-prior-${again}-${k}`); return xs.map(() => r.normal(0, 1)); })());
    // Changes of direction, ignoring wobbles smaller than `thr` (the jitter below adds tiny ones).
    const turns = (f, thr) => {
      let n = 0, dir = 0, ext = f[0];
      for (let i = 1; i < f.length; i++) {
        if (dir >= 0 && f[i] > ext) { ext = f[i]; if (dir === 0 && f[i] - f[0] > thr) dir = 1; }
        else if (dir <= 0 && f[i] < ext) { ext = f[i]; if (dir === 0 && f[0] - f[i] > thr) dir = -1; }
        else if (dir === 1 && ext - f[i] > thr) { n++; dir = -1; ext = f[i]; }
        else if (dir === -1 && f[i] - ext > thr) { n++; dir = 1; ext = f[i]; }
        else if (dir === 0) { if (f[i] > f[0] + thr) { dir = 1; ext = f[i]; } else if (f[i] < f[0] - thr) { dir = -1; ext = f[i]; } }
      }
      return n;
    };
    const priorDraws = (eta2, rho2, again = 0, k = 3) => {
      const L = LA.cholesky(Kmat(xs, xs, eta2, rho2), 1e-4 * eta2);   // small jitter keeps the factorisation stable
      const zero = xs.map(() => 0), fs = [];
      for (let j = 0; j < k; j++) {
        const z = zFor(again, j);
        fs.push(xs.map((_, i) => { let s = 0; for (let m = 0; m <= i; m++) s += L[i][m] * z[m]; return s; }));
      }
      // rng.mvnormal(mu, L) does the same multiplication; the fixed z above keeps the curves steady while sliders move.
      return { fs, turns: S.mean(fs.map(f => turns(f, 0.1 * Math.sqrt(eta2)))), maxAbs: Math.max(...fs.flat().map(Math.abs)), zero };
    };
    const mv = new E.RNG('m45-mv').mvnormal(xs.map(() => 0), LA.cholesky(Kmat(xs, xs, 1, 1), 1e-4));

    // Simulated one-dimensional data: seven noisy readings of a hand-chosen smooth curve, with a gap in the middle.
    const truth = x => Math.sin(0.8 * x) + 0.3 * Math.cos(2.1 * x);
    const X = [0.6, 1.5, 2.4, 3.3, 7.6, 8.5, 9.4], noiseSd = 0.2;
    const rd = new E.RNG('m45-data');
    const y = X.map(x => truth(x) + rd.normal(0, noiseSd));
    const truthY = xs.map(truth);
    const gi = xs.findIndex(x => Math.abs(x - 5.5) < 1e-9), di = xs.findIndex(x => Math.abs(x - 1.5) < 1e-9);
    const zPost = (() => { const r = new E.RNG('m45-post'); return [0, 1].map(() => xs.map(() => r.normal(0, 1))); })();

    // Closed-form GP regression with Gaussian noise:
    //   mean = K*' (K + s^2 I)^-1 y,   cov = K** - K*' (K + s^2 I)^-1 K*
    const condition = (rho2, sigma, eta2 = 1, grid = xs, withDraws = false) => {
      const Kxx = Kmat(X, X, eta2, rho2).map((row, i) => row.map((v, j) => v + (i === j ? sigma * sigma : 0)));
      const Ks = Kmat(grid, X, eta2, rho2);                        // grid by data
      const alpha = LA.solve(Kxx, y);
      const A = LA.solve(Kxx, LA.transpose(Ks));                   // data by grid
      const mean = Ks.map(row => row.reduce((a, v, i) => a + v * alpha[i], 0));
      const sd = grid.map((_, g) => Math.sqrt(Math.max(0, eta2 - Ks[g].reduce((a, v, i) => a + v * A[i][g], 0))));
      const out = { mean, sd, lo: mean.map((m, g) => m - z89 * sd[g]), hi: mean.map((m, g) => m + z89 * sd[g]) };
      if (grid === xs) {
        out.gapHalf = z89 * sd[gi]; out.dataHalf = z89 * sd[di];
        out.cover = xs.filter((_, g) => Math.abs(truthY[g] - mean[g]) <= z89 * sd[g]).length / xs.length;
      }
      if (withDraws) {
        const Kss = Kmat(grid, grid, eta2, rho2);
        const C = Kss.map((row, a) => row.map((v, b) => v - Ks[a].reduce((acc, kv, i) => acc + kv * A[i][b], 0)));
        const L = LA.cholesky(C.map((row, a) => row.map((v, b) => (v + C[b][a]) / 2)), 1e-4 * eta2) || LA.cholesky(C.map((row, a) => row.map((v, b) => (v + C[b][a]) / 2)), 1e-2 * eta2);
        out.draws = L ? zPost.map(z => grid.map((_, i) => { let s = mean[i]; for (let m = 0; m <= i; m++) s += L[i][m] * z[m]; return s; })) : [];
      }
      return out;
    };

    const start = { rho2: 2, sigma: 0.2 }, sol = { rho2: 0.1, sigma: 0.2 }, gapTarget = 0.8;
    const cStart = condition(start.rho2, start.sigma), cSol = condition(sol.rho2, sol.sigma), cMid = condition(0.3, 0.2), cTight = condition(0.05, 0.2);
    const far = condition(1, 0.2, 1, [30]);
    const exact = condition(1, 0.001, 1, [X[1]]);
    // every slider combination must factorise
    let allOk = true;
    for (const r of [0.05, 0.1, 0.5, 1, 2, 4]) for (const s of [0.05, 0.2, 1]) if (condition(r, s, 1, xs, true).draws.length !== 2) allOk = false;
    for (const r of [0.05, 4]) for (const e of [0.1, 3]) if (!LA.cholesky(Kmat(xs, xs, e, r), 1e-4 * e)) allOk = false;

    const ex = { eta2: 2, rho2: 0.5, d: 1, dFar: 3 };
    const pr = { eta2: 1.5, rho2: 0.25, d: 2 };
    // Transfer: a forecast far beyond the last reading, with a kernel that has faded long before.
    const tr = { eta: 1.5, months: 36, rho2: 0.1 };
    tr.corr = kern(1, tr.rho2, tr.months);
    const kStart = { eta2: 1, rho2: 1 }, kSol = { eta2: 2, rho2: 0.15 };
    const wig = [0.1, 1, 4].map(r => ({ rho2: r, turns: S.mean([0, 1, 2, 3, 4, 5, 6, 7].map(a => priorDraws(1, r, a).turns)) }));
    const pStart = { eta2: 1, rho2: 0.1 }, pSol = { eta2: 1, rho2: 4 }, turnsTarget = 5;
    return {
      kern, dHalf, xs, priorDraws, mv, X, y, noiseSd, truthY, condition, z89, start, sol, gapTarget, cStart, cSol, cMid, cTight, far, exact, allOk,
      ex, exCov: kern(ex.eta2, ex.rho2, ex.d), exCorr: kern(1, ex.rho2, ex.d), exFar: kern(ex.eta2, ex.rho2, ex.dFar), pr, prCov: kern(pr.eta2, pr.rho2, pr.d), tr, kStart, kSol, wig, pStart, pSol, turnsTarget,
      pStartTurns: priorDraws(pStart.eta2, pStart.rho2, 0).turns, pSolTurns: priorDraws(pSol.eta2, pSol.rho2, 0).turns,
      nearCorr: kern(1, 1, 1), farCorr: kern(1, 1, 8), bigRho: kern(1, 50, 1), smallRho: kern(1, 0.0001, 8),
      gapX: xs[gi], dataX: xs[di],
    };
  },

  claims: [
    c => c.allOk,
    c => c.mv.length === 101 && c.mv.every(Number.isFinite),
    c => Math.abs(c.exCov - 2 * Math.exp(-0.5)) < 1e-12 && Math.abs(c.exCorr - Math.exp(-0.5)) < 1e-12 && c.exFar < 0.03,
    c => Math.abs(c.prCov - 1.5 * Math.exp(-1)) < 1e-12 && c.tr.corr < 1e-20,
    c => c.nearCorr > 0.3 && c.farCorr < 1e-20,
    c => Math.abs(c.kern(1, c.kSol.rho2, c.dHalf(c.kSol.rho2)) - 0.5) < 1e-12,
    c => c.dHalf(c.kSol.rho2) >= 2 && c.dHalf(c.kStart.rho2) < 2,
    c => c.wig[0].turns < c.wig[1].turns && c.wig[1].turns < c.wig[2].turns,         // larger rho^2: wigglier draws
    c => c.pStartTurns < c.turnsTarget && c.pSolTurns >= c.turnsTarget,
    c => c.cStart.gapHalf > 3 * c.cStart.dataHalf,                                    // the band is far wider in the gap
    c => c.cStart.gapHalf > c.gapTarget && c.cSol.gapHalf < c.gapTarget,
    c => Math.abs(c.cStart.gapHalf - c.z89) < 0.01,                                   // gap at rho^2 = 2: back to the prior
    c => c.cStart.cover > 0.89 && c.cSol.cover < 0.7 && c.cTight.cover < 0.5,         // narrow is not the same as right
    c => Math.abs(c.far.mean[0]) < 1e-6 && Math.abs(c.far.sd[0] - 1) < 1e-6,          // far from data: the prior again
    c => c.exact.sd[0] < 0.002,
    c => c.bigRho < 1e-20 && c.smallRho > 0.99,
    c => c.gapX === 5.5 && c.dataX === 1.5,
  ],

  steps: [
    {
      kind: 'read', phase: 'hook',
      title: 'Categories with distances',
      body: md`
Every varying effect so far belonged to an unordered category: a tank, a café, a household. The model pooled them, but no tank was "closer" to another tank.

Some grouping variables are not like that. Islands sit at distances from each other. Species are separated by time since their common ancestor. People have ages. Units that are close on such a scale usually share more unmeasured influences than units far apart.

The book's example gives each of ten Pacific island societies its own offset in a model of tool counts, and lets nearby societies have similar offsets. It needs the table of sailing distances between the islands, which is not shipped with this course. This lesson uses a **simulated one-dimensional example** instead: a position $x$ between 0 and 10 (think of kilometres along a coast), with an unknown offset at every position.`,
    },
    {
      kind: 'predict', phase: 'hook',
      title: 'Which part of the prior has to change?',
      body: md`
Ordinary varying intercepts say: each unit's offset is drawn from $\text{Normal}(0, \sigma)$, independently of the others.

You now want the prior to say that units 1 km apart tend to have similar offsets, and units 8 km apart need not. Which part of the prior has to change?`,
      options: [
        { text: 'The covariance between offsets: make it a function of the distance between the two units', correct: true, why: md`Similar means correlated. A prior where the correlation between two offsets depends on their distance does exactly this.` },
        { text: 'The mean: give nearby units the same prior mean', why: md`The prior mean is zero everywhere and can stay so. You do not know in advance whether a neighbourhood is high or low, only that neighbours go together.` },
        { text: 'The standard deviation: give nearby units a smaller one', why: md`A smaller standard deviation pulls offsets toward zero, not toward each other.` },
      ],
      reveal: c => md`
All offsets get one joint multivariate normal prior with mean zero, and the covariance between the offsets of units $i$ and $j$ is a function of their distance $d_{ij}$. That function is the **kernel**. The one used in the book is the **squared-exponential kernel**:

$$K_{ij} = \eta^2 \exp(-\rho^2 d_{ij}^2)$$

With $\eta^2 = 1$ and $\rho^2 = 1$, units 1 km apart have correlation ${fmt(c.nearCorr, 2)}, and units 8 km apart have correlation $${fmt(c.farCorr, 1)}$, which is zero for every practical purpose. Next you will see what kind of offsets such a prior produces.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'Functions from the prior',
      body: md`
Three sets of offsets drawn from this prior on a fine grid of positions, before any data. Each is a whole function of position. The shaded band is where 89% of the prior probability lies at each position.

The sliders are the two numbers in the kernel $\eta^2 \exp(-\rho^2 d^2)$. Move both and watch what each one changes. Press **New draws** for three other functions from the same prior.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          controls: [
            { id: 'eta2', label: 'η²', min: 0.1, max: 3, step: 0.1, value: c.pStart.eta2 },
            { id: 'rho2', label: 'ρ²', min: 0.05, max: 4, step: 0.05, value: c.pStart.rho2 },
            { id: 'again', label: 'New draws', type: 'button' },
          ],
          height: 300,
          view: s => {
            const p = c.priorDraws(s.eta2, s.rho2, s.again), w = c.z89 * Math.sqrt(s.eta2);
            return {
              x: [0, 10], y: [-4, 4], xLabel: 'position x', yLabel: 'offset f(x)',
              curves: [
                { x: [0, 10], y: [0, 0], noLine: true, band: { lo: [-w, -w], hi: [w, w], opacity: 0.1 }, color: 'var(--muted)' },
                ...p.fs.map((f, i) => ({ x: c.xs, y: f, color: i, dash: i === 1 ? true : i === 2 ? '2 3' : '' })),
              ],
              readout: md`89% prior band: ±**${fmt(w, 2)}** at every position. Changes of direction per function (average of the three): **${fmt(p.turns, 1)}**.`,
              out: { turns: p.turns },
            };
          },
        },
      }),
      goal: c => `Find a prior whose three functions change direction at least ${c.turnsTarget} times on average.`,
      done: (c, w) => w.turns >= c.turnsTarget,
      solution: c => c.pSol,
      feedback: {
        right: c => md`
$\rho^2$ did that. A large $\rho^2$ means correlation dies quickly with distance, so the function is free to change direction over short stretches. Averaged over 24 drawn functions with $\eta^2 = 1$, the number of changes of direction between 0 and 10 is about ${fmt(c.wig[0].turns, 1)} at $\rho^2 = ${c.wig[0].rho2}$, ${fmt(c.wig[1].turns, 1)} at $\rho^2 = ${c.wig[1].rho2}$ and ${fmt(c.wig[2].turns, 1)} at $\rho^2 = ${c.wig[2].rho2}$.

$\eta^2$ changes something else: the width of the band, the same at every position, because before seeing data the prior treats all positions alike.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'The kernel and its two numbers',
      body: c => md`
A **Gaussian process** is a prior over whole functions: pick any set of positions, and the offsets there are jointly normal with mean zero and covariance given by the kernel,

$$K = \qa{\eta^2} \exp(-\qb{\rho^2}\, d^2)$$

- $\qa{\eta^2}$ is the [[a:covariance at distance zero]]: the variance of a single offset. It sets how far functions swing.
- $\qb{\rho^2}$ sets [[b:how fast the covariance falls with distance]]. It sets how quickly functions bend. The covariance is down to half its maximum at distance $\sqrt{\ln 2 / \rho^2}$, marked by the vertical line.

The figure draws the kernel for $\eta^2 = ${c.kStart.eta2}$ and $\rho^2 = ${c.kStart.rho2}$. To draw a function from the prior, the kernel matrix on a grid of positions is factored and multiplied by independent standard normal numbers. (The multivariate normal itself is the subject of the maths-track lesson on covariance and the multivariate Gaussian.)`,
      widget: c => ({
        type: 'fnplot',
        params: {
          height: 270, directLabels: false,
          view: () => {
            const e = c.kStart.eta2, r = c.kStart.rho2, h = c.dHalf(r);
            return {
              x: [0, 4], y: [0, 1.3], xLabel: 'distance between two units', yLabel: 'covariance',
              curves: [
                { x: [0, 4], y: [e, e], color: 0, dash: true, label: 'η²: covariance at distance 0' },
                { fn: d => c.kern(e, r, d), color: 1, label: 'kernel: falls at a rate set by ρ²' },
              ],
              vlines: [{ x: h, dash: true, label: `half at ${h.toFixed(2)}` }],
            };
          },
        },
      }),
    },
    {
      kind: 'read', phase: 'name',
      title: 'Adding data',
      body: md`
Data enter the usual way: the prior over functions is conditioned on the readings, and what comes out is a **posterior over functions**.

A reading at one position informs the function at another position only through the kernel. Close to a reading, the function is pinned down. Far from every reading, the kernel has faded to zero, nothing has been learned, and the posterior there is the prior again: mean zero, standard deviation $\eta$.

This is how a Gaussian process differs from a straight-line regression, where all the data together fix the line everywhere. A Gaussian process assumes only local similarity, so data inform their own neighbourhood.

With normally distributed noise and fixed $\eta^2$ and $\rho^2$ the posterior has a closed form, used in this lesson. In a real model $\eta^2$ and $\rho^2$ get priors and are estimated with everything else.`,
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example: one entry of the kernel matrix',
      body: c => md`
Take the squared-exponential kernel $K = \eta^2 \exp(-\rho^2 d^2)$ with $\eta^2 = ${c.ex.eta2}$ and $\rho^2 = ${c.ex.rho2}$. Find the covariance and the correlation between the offsets of two units at distance $d = ${c.ex.d}$, and the covariance at distance $${c.ex.dFar}$.`,
      lines: [
        c => md`Square the distance and multiply by $\rho^2$: $${c.ex.rho2} \times ${c.ex.d}^2 = ${fmt(c.ex.rho2 * c.ex.d ** 2, 1)}$.`,
        c => md`Exponentiate the negative: $\exp(-${fmt(c.ex.rho2 * c.ex.d ** 2, 1)}) \approx ${fmt(c.exCorr, 3)}$.`,
        c => md`Multiply by $\eta^2$: covariance $= ${c.ex.eta2} \times ${fmt(c.exCorr, 3)} \approx ${fmt(c.exCov, 2)}$.`,
        c => md`Each offset has variance $\eta^2 = ${c.ex.eta2}$ (the kernel at distance 0), so the correlation is $${fmt(c.exCov, 2)} / ${c.ex.eta2} \approx ${fmt(c.exCorr, 2)}$.`,
        c => md`At distance ${c.ex.dFar} the exponent is $-${fmt(c.ex.rho2 * c.ex.dFar ** 2, 1)}$ and the covariance is $${c.ex.eta2} \times \exp(-${fmt(c.ex.rho2 * c.ex.dFar ** 2, 1)}) \approx ${fmt(c.exFar, 3)}$: three times the distance, almost no covariance left.`,
      ],
      ask: md`The correlation came out as $\exp(-\rho^2 d^2)$, with no $\eta^2$ in it. Why?`,
      options: [
        { text: 'η² multiplies every covariance and every variance alike, so it cancels when a covariance is divided by the variance', correct: true, why: md`A correlation is a covariance divided by the two standard deviations, here $\eta \times \eta$. $\eta^2$ sets the overall scale of the offsets. How similar two offsets are, relative to that scale, depends only on $\rho^2$ and the distance.` },
        { text: 'η² only matters for units at distance zero', misconception: 'kernel-scale-vs-range', why: md`It multiplies the covariance at every distance. It drops out of the *correlation* because it scales variances by the same factor.` },
        { text: 'A larger η² makes similarity fade more slowly, which offsets the larger covariance', misconception: 'kernel-scale-vs-range', why: md`How fast similarity fades is set by $\rho^2$ alone. $\eta^2$ stretches the kernel vertically and does nothing to its width.` },
      ],
    },
    {
      kind: 'numeric', phase: 'practice', id: 'kernel-covariance', support: true,
      body: c => md`
Same recipe. The squared-exponential kernel gives the covariance between the offsets of two units at distance $d$:

$$K = \eta^2 \exp(-\rho^2 d^2)$$

Take $\eta^2 = ${c.pr.eta2}$ and $\rho^2 = ${c.pr.rho2}$. What is the covariance between two units at distance $d = ${c.pr.d}$?`,
      answer: c => ({ value: c.prCov, tol: 0.015 }),
      digits: 2,
      hints: [md`Square the distance, multiply by $\rho^2$, change the sign, exponentiate, then multiply by $\eta^2$.`, c => md`$\exp(-${fmt(c.pr.rho2 * c.pr.d ** 2, 0)}) \approx ${fmt(Math.exp(-c.pr.rho2 * c.pr.d ** 2), 3)}$.`],
      feedback: {
        right: c => md`$${c.pr.eta2} \times \exp(-${c.pr.rho2} \times ${c.pr.d}^2) = ${fmt(c.prCov, 2)}$. At distance zero the exponential is 1, so $\eta^2 = ${c.pr.eta2}$ is the largest covariance this kernel can give.`,
        wrong: c => md`Compute $${c.pr.eta2} \times \exp(-${c.pr.rho2} \times ${c.pr.d}^2) = ${c.pr.eta2} \times ${fmt(Math.exp(-c.pr.rho2 * c.pr.d ** 2), 3)} = ${fmt(c.prCov, 2)}$.`,
      },
    },
    {
      kind: 'interact', phase: 'practice', id: 'kernel-playground',
      title: 'Kernel playground',
      body: md`
The curve is the squared-exponential kernel $\eta^2 \exp(-\rho^2 d^2)$: covariance between two offsets against the distance between their units.

Set the sliders so that the **maximum covariance is 2** and the covariance is still **at least half its maximum at distance 2**.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          controls: [
            { id: 'eta2', label: 'η²', min: 0.1, max: 3, step: 0.1, value: c.kStart.eta2 },
            { id: 'rho2', label: 'ρ²', min: 0.05, max: 4, step: 0.05, value: c.kStart.rho2 },
          ],
          height: 280,
          view: s => {
            const h = c.dHalf(s.rho2);
            return {
              x: [0, 6], y: [0, 3.2], xLabel: 'distance between two units', yLabel: 'covariance',
              curves: [{ fn: d => c.kern(s.eta2, s.rho2, d), label: 'kernel' }],
              hlines: [{ y: s.eta2 / 2, label: 'half of maximum', dash: true }],
              vlines: [{ x: h, label: `half at ${h.toFixed(2)}`, dash: true }],
              readout: md`Maximum covariance $\eta^2$ = **${fmt(s.eta2, 1)}**. The covariance has fallen to half of that at distance **${fmt(h, 2)}**.`,
              out: { half: h },
            };
          },
        },
      }),
      check: (c, w) => (Math.abs(w.eta2 - 2) > 0.01 ? { ok: false, msg: md`The maximum covariance is the height of the curve at distance zero. Which slider moves it?` } : w.half >= 2 ? true : { ok: false, msg: md`The height is right, but the curve falls to half its maximum at distance ${fmt(w.half, 2)}. It needs to decay more slowly.` }),
      solution: c => c.kSol,
      hints: [md`$\eta^2$ sets the height at distance zero. $\rho^2$ sets how quickly the curve falls.`, md`Slower decay means a smaller $\rho^2$.`],
      feedback: {
        right: (c, w) => md`$\eta^2$ only stretches the curve vertically. $\rho^2$ only changes how fast it falls: the half-way distance is $\sqrt{\ln 2 / \rho^2}$, here ${fmt(w.half, 2)}, whatever $\eta^2$ is. A small $\rho^2$ means long-range similarity.`,
        wrong: md`Not yet.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'band-widest',
      body: c => md`
Seven noisy readings (simulated, noise standard deviation ${c.noiseSd}) were taken at positions ${c.X.slice(0, 4).join(', ')} and ${c.X.slice(4).join(', ')} along a line from 0 to 10. Nothing was measured between ${c.X[3]} and ${c.X[4]}.

A Gaussian process with kernel $\eta^2 \exp(-\rho^2 d^2)$, $\eta^2 = 1$ and $\rho^2 = ${c.start.rho2}$, is conditioned on these readings. Where is the 89% band for the function widest?`,
      options: [
        { text: 'In the middle of the gap, far from every reading', correct: true, why: c => md`A reading informs the function at other positions only through the kernel, and the kernel fades with distance. At $x = ${c.dataX}$, where there is a reading, the band is ±${fmt(c.cStart.dataHalf, 2)}. At $x = ${c.gapX}$ it is ±${fmt(c.cStart.gapHalf, 2)}, which is the prior band: the nearest readings are too far away to say anything, and the model admits it.` },
        { text: 'It is about equally wide everywhere, as in a linear regression far from its edges', misconception: 'gp-extrapolates-trend', why: md`A straight line is pinned down everywhere by all the data together. A Gaussian process only assumes local similarity, so data inform their own neighbourhood.` },
        { text: 'At the readings, because that is where the noise is', why: md`Noisy readings still carry information. Next to them the function is known best, not worst.` },
      ],
      hints: [c => md`With $\rho^2 = ${c.start.rho2}$, how much correlation is left at a distance of 2?`],
    },
    {
      kind: 'interact', phase: 'practice', id: 'narrow-the-gap',
      title: 'Conditioning on data',
      body: c => md`
Dots: seven simulated readings with a gap between ${c.X[3]} and ${c.X[4]}. Solid line and band: posterior mean and 89% band of a Gaussian process with kernel $\eta^2 \exp(-\rho^2 d^2)$, $\eta^2 = 1$. Thin lines: two functions drawn from the posterior. Dashed: the curve the readings were simulated from, which a real analysis would not have.

Change the kernel so that the band at $x = ${c.gapX}$ is **narrower than ±${c.gapTarget}**. Then look at whether the band still contains the dashed curve.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          controls: [
            { id: 'rho2', label: 'ρ²', min: 0.05, max: 4, step: 0.05, value: c.start.rho2 },
            { id: 'sigma', label: 'noise sd σ assumed', min: 0.05, max: 1, step: 0.05, value: c.start.sigma },
          ],
          height: 320, directLabels: false,
          view: s => {
            const p = c.condition(s.rho2, s.sigma, 1, c.xs, true);
            return {
              x: [0, 10], y: [-3, 3], xLabel: 'position x', yLabel: 'f(x)',
              curves: [
                { x: c.xs, y: p.mean, band: { lo: p.lo, hi: p.hi }, color: 0, label: 'posterior mean, 89% band' },
                { x: c.xs, y: c.truthY, color: 1, dash: true, label: 'simulating curve' },
                ...p.draws.map(f => ({ x: c.xs, y: f, color: 0, width: 1, opacity: 0.55 })),
              ],
              points: [{ xs: c.X, ys: c.y, color: 2, r: 4.5, label: 'readings' }],
              vlines: [{ x: c.gapX, dash: true, label: `x = ${c.gapX}` }],
              readout: md`Band at a reading ($x = ${c.dataX}$): ±**${fmt(p.dataHalf, 2)}**. Band in the gap ($x = ${c.gapX}$): ±**${fmt(p.gapHalf, 2)}**. The band contains the dashed curve over **${pct(p.cover, 0)}** of the range.`,
              out: { gapHalf: p.gapHalf, dataHalf: p.dataHalf, cover: p.cover },
            };
          },
        },
      }),
      check: (c, w) => (w.gapHalf < c.gapTarget ? true : { ok: false, msg: md`The band in the gap is ±${fmt(w.gapHalf, 2)}. The readings on either side are about 2 units away. For them to say something about the gap, similarity has to reach that far.` }),
      solution: c => c.sol,
      hints: [md`The noise slider mostly changes the band near the readings. The gap is governed by how far the kernel reaches.`, md`Lower $\rho^2$ so that the correlation at a distance of 2 is still substantial.`],
      feedback: {
        right: (c, w) => md`
With a long-range kernel the readings on both sides inform the gap, and the band there shrinks to ±${fmt(w.gapHalf, 2)}.

But the band now contains the simulating curve over only ${pct(w.cover, 0)} of the range. With the short-range kernel you started from it was ${pct(c.cStart.cover, 0)}. A small $\rho^2$ is a strong claim that the function is very smooth, and here the claim is wrong, so the narrow band is overconfident. This is one simulated curve, not a general rate, but the point holds: $\rho^2$ and $\eta^2$ are not dials to turn until the plot looks good. In a real model they get priors and are estimated from the data.`,
        wrong: md`Not yet.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'rho-limit',
      body: md`
Ten units sit at positions 1, 2, ..., 10. Their offsets get a Gaussian process prior with kernel $\eta^2 \exp(-\rho^2 d^2)$, where $d$ is the distance between two units.

What does this prior become when $\rho^2$ is made very large?`,
      options: [
        { text: 'Ordinary varying intercepts: ten independent offsets, each Normal(0, η)', correct: true, why: c => md`For any two different units the covariance goes to zero (at $\rho^2 = 50$ and distance 1 it is already $${fmt(c.bigRho, 1)}$), while each unit keeps its variance $\eta^2$. The Gaussian process contains the familiar multilevel prior as a special case, with $\eta$ playing the part of $\sigma$.` },
        { text: 'One shared offset: all ten units move together', misconception: 'slip', why: c => md`That is the opposite limit. With $\rho^2$ near zero every pair has correlation near 1 (at $\rho^2 = 0.0001$ and distance 8 it is ${fmt(c.smallRho, 3)}), so the ten offsets behave like one.` },
        { text: 'No offsets at all: every unit is fixed at zero', misconception: 'kernel-scale-vs-range', why: md`Fixing offsets at zero would need $\eta^2 = 0$. $\rho^2$ does not change the variance of a single offset.` },
      ],
      hints: [md`Look at the kernel for $d = 0$ and for $d \geq 1$ separately as $\rho^2$ grows.`],
    },
    {
      kind: 'choice', phase: 'transfer', id: 'far-forecast',
      title: 'A forecast far ahead',
      body: c => md`
A model of monthly sales has an offset for each month, with a Gaussian process prior over time: kernel $\eta^2 \exp(-\rho^2 d^2)$ with $d$ in months, $\eta = ${c.tr.eta}$ and $\rho^2 = ${c.tr.rho2}$. The offsets rose steadily over the last year of data.

Someone asks for the offset ${c.tr.months} months after the last observation. What does the Gaussian process say about it?`,
      options: c => [
        { text: `Almost nothing beyond the prior: mean near zero, standard deviation near ${c.tr.eta}`, correct: true, why: c => md`At a distance of ${c.tr.months} months the kernel gives a correlation of $${fmt(c.tr.corr, 1)}$ with the last observation, and less with all earlier ones. No reading reaches that far, so the posterior there is the prior. That is an honest statement of ignorance, not a forecast of zero.` },
        { text: 'It continues the rising trend of the last year', misconception: 'gp-extrapolates-trend', why: md`A straight-line model would do that. A Gaussian process with this kernel knows only that nearby months are similar, and month ${c.tr.months} is not near any observed month.` },
        { text: 'A narrow interval, because years of monthly data have made the model precise', misconception: 'narrow-band-is-right', why: md`The data made the model precise where the data are. Precision does not travel further than the kernel does.` },
        { text: 'The same as the last observed offset, with the same uncertainty', why: md`That would need a correlation near 1 across 36 months. This kernel has lost almost all correlation within a few months.` },
      ],
      hints: [c => md`Compute the exponent $-\rho^2 d^2$ for $d = ${c.tr.months}$.`],
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-gaussian-process',
      title: 'From memory',
      body: md`Without looking back: what is a Gaussian process prior, what do the two numbers in the squared-exponential kernel control, and what does the posterior look like near data and far from it?`,
      model: md`
A Gaussian process is a multivariate normal prior over the effects of units that have distances between them (or over a whole function), with covariance given by a kernel, a function of distance. In $K = \eta^2 \exp(-\rho^2 d^2)$, $\eta^2$ is the variance of one effect (how far functions swing) and $\rho^2$ is how fast similarity fades with distance (how quickly functions bend).

Conditioning on data pins the function down near the readings. Far from every reading the kernel has faded, and the posterior returns to the prior: mean zero, standard deviation $\eta$. A very large $\rho^2$ turns the prior into ordinary independent varying intercepts.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: c => md`
- A **Gaussian process** is a multivariate normal prior over the effects of units that have distances between them. Its covariance comes from a **kernel**, a function of distance.
- Squared-exponential kernel: $K = \eta^2 \exp(-\rho^2 d^2)$. $\eta^2$ is the variance of one effect (how far functions swing). $\rho^2$ is how fast similarity fades (how quickly functions bend).
- Conditioning on data pulls the functions through the readings. The band is tight near data and returns to the prior far from it: at a position far from all readings the posterior mean is $${fmt(Math.abs(c.far.mean[0]), 1)}$ and the standard deviation is $\eta$ again.
- A narrow band is not a correct band. $\eta^2$ and $\rho^2$ are parameters with priors, not dials.
- The closed-form posterior used here needs normally distributed noise and fixed kernel parameters. The book's island model has Poisson counts and unknown $\eta^2$, $\rho^2$, so it is sampled with MCMC.

Next: a Gaussian process on a family tree, where the distance between species is evolutionary.`,
    },
  ],
};
