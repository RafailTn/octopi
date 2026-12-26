import { md, fmt } from '../../../app/runtime/md.js';

const big = n => (Number.isFinite(n) ? Math.round(n).toLocaleString('en-GB') : '–');
// Fixed decimals for values that may round to zero (fmt would switch to scientific notation).
const fx = (x, d = 1) => { const t = x.toFixed(d); return Number(t) === 0 ? (0).toFixed(d) : t; };

export default {
  id: 'm29-diagnostics',
  title: 'Chain diagnostics and wild chains',
  track: 'modelling',
  minutes: 14,
  question: 'A sampler always returns numbers. How do you tell a set of chains you can trust from one that has quietly failed, and what do the checks leave unproven?',
  summary: 'Read trace plots, R-hat and effective sample size to judge whether chains can be trusted, say what those checks cannot prove, and repair wild chains with weakly informative priors.',
  prereqs: ['m28-hmc'],
  sources: [
    { book: 'sr', chapter: 9, section: '9.4' },
    { book: 'sr', chapter: 9, section: '9.5' },
    { note: '09 - Markov Chain Monte Carlo' },
  ],
  misconceptions: {
    'rhat-proves-convergence': 'Reading an R-hat near 1 as proof that the chains found the whole posterior',
    'one-chain-is-enough': 'Judging convergence from a single chain that looks steady',
    'draws-are-independent': 'Counting correlated draws as if each were an independent sample',
    'more-draws-fix-everything': 'Expecting a longer run to repair chains whose trouble is in the model',
    'drop-the-bad-chain': 'Discarding the chains that disagree and keeping the one that looks best',
  },

  setup({ E }) {
    const T = E.mcmc.targets, S = E.summary;
    const STARTS = [[-2, 2], [2, -2], [2, 2.5], [-2.5, -2]];             // the chain widget's default starting points
    const col = (runs, f = v => v[0]) => runs.map(r => r.chain.map(f));
    // Same seeding rule as the chain widget (seed * 1000 + chain index), so text and widget agree.
    const runChains = (t, sampler, opts, { seed = 1, n = 2000, starts = STARTS } = {}) => starts.map((st, i) => (sampler === 'hmc'
      ? E.mcmc.hmc(t.logp, st, { steps: n, ...opts, seed: seed * 1000 + i, grad: t.grad, divergenceThreshold: 10 })
      : E.mcmc.metropolis(t.logp, st, { steps: n, ...opts, seed: seed * 1000 + i })));
    const diag = xs => ({ rhat: E.mcmc.rhat(xs), ess: E.mcmc.ess(xs), means: xs.map(S.mean), sd: S.sd(xs.flat()), mean: S.mean(xs.flat()) });

    // Three sets of four traces for the "which is healthy" question (300 draws each).
    const nShow = 300;
    const traceSets = [
      { key: 'A', xs: col(runChains(T.gaussian(0.9), 'metropolis', { scale: 0.05 }, { n: nShow })), y: [-3.5, 3.5] },
      { key: 'B', xs: col(runChains(T.gaussian(0.9), 'hmc', { eps: 0.3, L: 7 }, { n: nShow })), y: [-3.5, 3.5] },
      { key: 'C', xs: col(runChains(T.bimodal(4), 'metropolis', { scale: 0.5 }, { n: nShow })), y: [-7, 7] },
    ];
    for (const s of traceSets) Object.assign(s, diag(s.xs));

    // Two modes: chains started near different modes, and chains all started near the same one.
    const sep = 4, biScale = 0.5, biSeed = 3;
    const sameStarts = [[3, 1], [4, -1], [5, 0.5], [4, 1.5]];
    const biSplit = diag(col(runChains(T.bimodal(sep), 'metropolis', { scale: biScale }, { seed: biSeed })));
    const biSame = diag(col(runChains(T.bimodal(sep), 'metropolis', { scale: biScale }, { seed: biSeed, starts: sameStarts })));

    // The wild chain: y = (-1, 1), mean alpha and SD sigma. Sampled on (alpha, log sigma) with HMC.
    const y = [-1, 1], lp = E.fit.lp;
    const wildModel = (am, as, rate) => ({
      logp: ([a, ls]) => { const s = Math.exp(ls); return lp.normal(a, am, as) + lp.exponential(s, rate) + ls + lp.normal(y[0], a, s) + lp.normal(y[1], a, s); },
      grad: ([a, ls]) => { const s = Math.exp(ls), ss = (y[0] - a) ** 2 + (y[1] - a) ** 2; return [-(a - am) / as ** 2 + (y[0] - a + y[1] - a) / s ** 2, -rate * s - 1 + ss / s ** 2]; },
    });
    const wStarts = [[0.5, 0.3], [-1, 1], [2, -0.5]], warm = 500, keep = 1000;
    const wildFit = (key, am, as, rate) => {
      const t = wildModel(am, as, rate);
      const runs = wStarts.map((st, i) => E.mcmc.hmc(t.logp, st, { steps: warm + keep, eps: 0.2, L: 15, seed: `m29-${key}-${i}`, grad: t.grad, divergenceThreshold: 10 }));
      const alpha = runs.map(r => r.chain.slice(warm).map(v => v[0])), sigma = runs.map(r => r.chain.slice(warm).map(v => Math.exp(v[1])));
      const all = alpha.flat();
      // Rank histogram: rank every draw among all chains together, then count ranks per chain in 10 bins.
      const rk = S.ranks(all), bins = 10, hist = alpha.map(() => new Array(bins).fill(0));
      alpha.forEach((ch, c) => ch.forEach((_, i) => { hist[c][Math.min(bins - 1, Math.floor(((rk[c * keep + i] - 1) / all.length) * bins))]++; }));
      return { key, alpha, hist, ...diag(alpha), pi: S.pi(all, 0.89), lo: S.min(all), hi: S.max(all), sigmaMedian: S.median(sigma.flat()), sigmaMax: S.max(sigma.flat()), rhatSigma: E.mcmc.rhat(sigma) };
    };
    const wild = { flat: wildFit('flat', 0, 1000, 0.0001), weak: wildFit('weak', 1, 10, 1) };
    const histSpread = f => S.max(f.hist.flat()) / S.min(f.hist.flat().map(v => Math.max(v, 1)));

    // The non-identified sum a1 + a2: HMC along the ridge, for several prior SDs.
    const ridgeOpts = { eps: 0.1, L: 15 };
    const ridgeFit = sdPrior => {
      const runs = runChains(T.ridge(sdPrior), 'hmc', ridgeOpts);
      const sum = col(runs, v => v[0] + v[1]);
      return { sdPrior, ...diag(col(runs)), sum: diag(sum) };
    };
    const ridge = { flat: ridgeFit(100), mid: ridgeFit(10), weak: ridgeFit(1) };
    const sumOut = (st, r) => {
      if (!r.n) return { sdSum: NaN, rhatSum: NaN };
      const sum = r.res.map(c => c.chain.map(v => v[0] + v[1]));
      return { sdSum: S.sd(sum.flat()), rhatSum: r.n >= 20 ? E.mcmc.rhat(sum) : NaN };
    };

    // Monte Carlo standard error: the worked example and the practice version.
    const exSd = 0.5, exEss = 100, exMcse = exSd / Math.sqrt(exEss), exDraws = 4000, exNaive = exSd / Math.sqrt(exDraws);
    const prSd = 2, prEss = 400, prMcse = prSd / Math.sqrt(prEss);

    return {
      traceSets, nShow, sep, biScale, biSeed, sameStarts, biSplit, biSame, wild, warm, keep,
      histSpread: { flat: histSpread(wild.flat), weak: histSpread(wild.weak) }, ridge, ridgeOpts, sumOut,
      exSd, exEss, exMcse, exDraws, exNaive, prSd, prEss, prMcse, draws: 2000, total: 8000,
    };
  },

  claims: [
    c => c.traceSets[1].rhat < 1.02 && c.traceSets[0].rhat > 1.2 && c.traceSets[2].rhat > 2,   // only set B is healthy
    c => c.traceSets[1].ess > 10 * c.traceSets[0].ess,
    c => c.biSplit.rhat > 2 && c.biSplit.ess < 20,                                             // chains stuck in different modes
    c => c.biSplit.means.every(m => Math.abs(Math.abs(m) - c.sep) < 0.3),
    c => c.biSame.rhat < 1.02 && c.biSame.ess > 300,                                           // clean diagnostics...
    c => Math.abs(c.biSame.mean - c.sep) < 0.2,                                                // ...on the wrong answer (true mean is 0)
    c => c.wild.flat.rhat > 1.3 && c.wild.flat.ess < 20,
    c => c.wild.flat.hi - c.wild.flat.lo > 50 && c.wild.flat.sigmaMax > 1000,
    c => c.wild.weak.rhat < 1.01 && c.wild.weak.ess > 1000,
    c => Math.abs(c.wild.weak.mean) < 0.15 && c.wild.weak.sd < 2,
    c => c.histSpread.flat > 10 && c.histSpread.weak < 2,
    c => c.ridge.flat.rhat > 1.3 && c.ridge.flat.ess < 20 && c.ridge.mid.rhat > 1.05,
    c => c.ridge.weak.rhat < 1.01 && c.ridge.weak.ess > 400,
    c => c.ridge.flat.sum.rhat < 1.01 && Math.abs(c.ridge.flat.sum.sd - 0.3) < 0.03,           // the sum is sampled well even when a1 is not
    c => Math.abs(c.ridge.weak.sum.sd - 0.3) < 0.03 && c.ridge.weak.sd > 2 * c.ridge.weak.sum.sd,
    c => Math.abs(c.exMcse - 0.05) < 1e-12 && Math.abs(c.prMcse - 0.1) < 1e-12,
    c => c.exNaive < 0.2 * c.exMcse,
  ],

  steps: [
    {
      kind: 'predict', phase: 'hook',
      title: 'Four chains, two peaks',
      body: md`
A posterior for two parameters has **two separate peaks of equal size**, far apart, with almost no probability between them. Four Metropolis chains are started, two near each peak, and each draws 2,000 samples.

A Markov chain matches the posterior only in the long run, and this run is finite. What will you see when you plot each chain's samples in the order they were drawn?`,
      options: [
        { text: 'Four steady, fuzzy bands, but in two different places', correct: true, why: md`Each chain explores the peak it started near and rarely proposes a jump long enough to cross the gap.` },
        { text: 'Four overlapping bands, each hopping between the two peaks', why: md`That is what a perfect sampler would give. A random jump of modest size almost never lands across a wide gap, and smaller steps towards the gap run downhill and are mostly rejected.` },
        { text: 'Four slow drifts that meet in the middle, between the peaks', why: md`The middle is the least probable place. Chains move towards probability, so they stay on the peaks.` },
      ],
      reveal: md`Run them next and see what the chains do, and what the summary numbers under the plot make of it.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'Run the four chains',
      body: md`
Shading: the two-peaked posterior. The four large dots are the starting points. Under it, the samples of parameter 1 in the order drawn, one line per chain: a **trace plot**.

Draw the samples and compare the four chains with each other.`,
      widget: c => ({
        type: 'chain',
        params: { target: 'bimodal', targetArg: c.sep, sampler: 'metropolis', chains: 4, scale: c.biScale, seed: c.biSeed, n: 0, maxN: 2000 },
      }),
      goal: 'Draw 2,000 samples per chain.',
      done: (c, w) => w.n >= 2000,
      solution: () => ({ n: 2000 }),
      feedback: {
        right: (c, w) => md`
No chain ever crossed the gap: their averages for parameter 1 are ${c.biSplit.means.map(m => fmt(m, 1)).join(', ')}. The true posterior mean is 0.

Every chain looks steady and fuzzy when you look at it alone. Only the comparison between chains reveals that each has seen half of the posterior. The readout puts numbers on that: $\hat R$ = ${fmt(w.rhat, 2)} and an effective sample size of about ${fmt(w.ess, 0)} from ${big(c.total)} samples. The next screens say what those numbers are.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'What a healthy trace shows, and R-hat',
      body: c => md`
A healthy trace plot shows three things.

- **Stationarity**: each chain stays in one region and does not drift.
- **Good mixing**: it zigzags rapidly across that region instead of wandering slowly.
- **Convergence**: several chains from different starting points cover the *same* region.

The two-peak chains passed the first two and failed the third. One chain could never have shown that, so run three or four.

**R-hat** ($\hat R$) measures the third. Roughly (the full formula splits each chain in half and adds small corrections):

$$\hat R \approx \sqrt{1 + \frac{\qb{\text{variance of the chain averages}}}{\qa{\text{variance inside a chain}}}}$$

In a trace plot, [[a:the variance inside a chain]] is the width of one band and [[b:the variance of the chain averages]] is how far apart the bands sit. Bands on top of each other give $\hat R$ close to 1. For the two-peak chains it was ${fmt(c.biSplit.rhat, 1)}. A common rule of thumb is to worry above about 1.01.`,
    },
    {
      kind: 'read', phase: 'name',
      title: 'Effective sample size and Monte Carlo error',
      body: md`
Samples in a chain are correlated, so they carry less information than the same number of independent samples. The **effective sample size** (ESS) is the number of independent samples that would carry as much. PyMC reports \`ess_bulk\` (for the centre of the distribution) and \`ess_tail\` (for its extremes).

ESS tells you how precisely the chains pin down a summary. The error of a posterior mean computed from the samples, the **Monte Carlo standard error**, is roughly

$$\text{MCSE} \approx \frac{\text{posterior SD}}{\sqrt{\text{ESS}}}$$

This is uncertainty about the *computation*: how far the reported mean may be from the mean a perfect sampler would give. It is separate from the posterior SD, which is uncertainty about the parameter and does not shrink when you draw more samples.`,
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example: how far off is the mean?',
      body: c => md`
A parameter has posterior standard deviation **${fmt(c.exSd, 1)}**. Four chains gave ${big(c.exDraws)} samples in total, with an effective sample size of **${c.exEss}**. How far might the reported posterior mean be from the true posterior mean because of the sampling alone?`,
      lines: [
        md`Use $\text{MCSE} \approx \text{SD} / \sqrt{\text{ESS}}$, with the effective sample size, not the number of samples.`,
        c => md`$\sqrt{${c.exEss}} = ${fmt(Math.sqrt(c.exEss), 0)}$.`,
        c => md`$\text{MCSE} \approx ${fmt(c.exSd, 1)} / ${fmt(Math.sqrt(c.exEss), 0)} = ${fmt(c.exMcse, 2)}$, a tenth of the posterior SD. The mean is known to about ±${fmt(c.exMcse, 2)}.`,
        c => md`Had you divided by $\sqrt{${c.exDraws}}$ instead, you would have claimed an error of ${fmt(c.exNaive, 3)}, several times too small.`,
        md`A few hundred effective samples are often enough for a posterior mean. Tail summaries, such as the ends of a wide interval, need more, because few samples land out there.`,
      ],
      ask: md`Why divide by the square root of the effective sample size and not of the number of samples?`,
      options: [
        { text: 'Consecutive samples are correlated, so each one partly repeats the last. The effective sample size counts the independent information actually there', correct: true, why: md`The square-root rule for the error of an average assumes independent values. A chain that moves slowly revisits nearly the same value many times, and those repeats do not average the error away.` },
        { text: 'Both give about the same answer, so it does not matter', misconception: 'draws-are-independent', why: c => md`Here they differ by a factor of ${fmt(c.exMcse / c.exNaive, 1)}. Treating correlated samples as independent overstates how well the mean is known.` },
        { text: 'Because the warmup samples were thrown away', misconception: 'slip', why: md`Warmup is discarded before any of this. The effective sample size is smaller than the number of kept samples because of correlation among the kept ones.` },
      ],
    },
    {
      kind: 'numeric', phase: 'practice', id: 'mcse-from-ess', support: true,
      title: 'Your turn',
      body: c => md`
A parameter has posterior standard deviation ${c.prSd}. The chains give an effective sample size of ${c.prEss} for it.

$$\text{MCSE} \approx \frac{\text{posterior SD}}{\sqrt{\text{ESS}}}$$

What is the Monte Carlo standard error of the posterior mean?`,
      answer: c => ({ value: c.prMcse, tol: 0.006 }),
      hints: [c => md`$\sqrt{${c.prEss}} = ${fmt(Math.sqrt(c.prEss), 0)}$.`],
      feedback: {
        right: c => md`$${c.prSd} / \sqrt{${c.prEss}} = ${fmt(c.prMcse, 2)}$. To halve that error you would need four times the effective sample size.`,
        wrong: c => md`Divide the posterior SD by the square root of the effective sample size: $${c.prSd} / ${fmt(Math.sqrt(c.prEss), 0)} = ${fmt(c.prMcse, 2)}$.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'healthy-trace-set',
      title: 'Three sets of traces',
      body: c => md`
Each set shows four chains for the same parameter, ${c.nShow} samples each. Flip between the sets.

Which set is healthy on all three counts: stationary, well mixed and converged?`,
      widget: c => ({
        type: 'fnplot',
        params: {
          controls: [{ id: 'set', label: 'trace set', options: ['A', 'B', 'C'], value: 'A' }],
          height: 260, directLabels: false,
          view: s => {
            const t = c.traceSets.find(k => k.key === s.set), idx = Array.from({ length: c.nShow }, (_, i) => i + 1);
            return { x: [0, c.nShow], y: t.y, xLabel: 'sample number', yLabel: 'parameter value', curves: t.xs.map((xs, i) => ({ x: idx, y: xs, color: i, width: 1.3, label: `chain ${i + 1}` })) };
          },
        },
      }),
      options: [
        { text: 'Set B', correct: true, why: c => md`All four chains cross the same band over and over from the first few samples ($\hat R$ = ${fmt(c.traceSets[1].rhat, 2)}). Sets A and C each fail a different test. In A the chains creep: none is stationary within ${c.nShow} samples and they have not met ($\hat R$ = ${fmt(c.traceSets[0].rhat, 2)}). In C each chain is stationary and mixes well *where it is*, but the chains sit in different places ($\hat R$ = ${fmt(c.traceSets[2].rhat, 2)}).` },
        { text: 'Set A', why: md`These chains drift slowly from their starting points. A slow wander means strong correlation between consecutive samples (poor mixing), and the chains have not yet reached a common region.` },
        { text: 'Set C', misconception: 'one-chain-is-enough', why: md`Look at each chain alone and it seems fine: a steady fuzzy band. Look at them together and they disagree about where the parameter is.` },
      ],
      hints: [md`Check the three properties one at a time. Convergence is about the chains agreeing with each other.`],
    },
    {
      kind: 'choice', phase: 'practice', id: 'rhat-agreement-not-proof',
      title: 'The same posterior, different starts',
      body: c => md`
A posterior with two separate, equal peaks, at −${c.sep} and +${c.sep} for parameter 1, so its true mean is 0. Four Metropolis chains all happened to start near the right-hand peak. Their 2,000 samples each are shown.

The diagnostics read $\hat R$ = ${fmt(c.biSame.rhat, 2)} and an effective sample size of about ${fmt(c.biSame.ess, 0)}. The chains put the mean of parameter 1 at ${fmt(c.biSame.mean, 1)}.

What do the diagnostics establish?`,
      widget: c => ({
        type: 'chain',
        params: { target: 'bimodal', targetArg: c.sep, sampler: 'metropolis', chains: 4, scale: c.biScale, seed: c.biSeed, n: 2000, maxN: 2000, starts: c.sameStarts },
      }),
      options: c => [
        { text: 'That the four chains agree with each other. They cannot show that the chains found everything', correct: true, why: md`$\hat R$ compares chains with one another, and ESS measures correlation within them. Four chains that all missed the left-hand peak agree perfectly. Bad values of $\hat R$ and ESS are evidence of a problem. Good values are the absence of one kind of evidence, not proof of health.` },
        { text: `That the chains have converged to the posterior, since R-hat is ${fmt(c.biSame.rhat, 2)}`, misconception: 'rhat-proves-convergence', why: md`They have converged to each other, inside one peak. Half of the posterior probability is in a region no chain visited, and nothing in these numbers can know that.` },
        { text: 'Nothing: R-hat and effective sample size are unreliable and should be ignored', why: md`They catch the problem immediately when chains start on different sides. They are a one-way test: failing is informative, passing is not a guarantee.` },
      ],
      hints: [md`Ask what information $\hat R$ is computed from. Does any of it come from the left-hand peak?`],
    },
    {
      kind: 'predict', phase: 'practice',
      title: 'Two observations and flat priors',
      body: md`
A tiny model: two observations, $y = (-1, 1)$, with mean $\alpha$ and standard deviation $\sigma$.

$$y_i \sim \text{Normal}(\alpha, \sigma) \qquad \alpha \sim \text{Normal}(0, 1000) \qquad \sigma \sim \text{Exponential}(0.0001)$$

These priors are meant to be "uninformative": they are nearly flat across thousands of units. The data average exactly 0.

What will three chains for $\alpha$ look like?`,
      options: [
        { text: 'They wander through values in the tens or hundreds, and disagree with each other', correct: true, why: md`Two data points cannot rule out a huge $\sigma$, and the prior does not either. When $\sigma$ is huge, almost any $\alpha$ fits.` },
        { text: 'A tight band around 0, because the data average 0', why: md`The average of two points says little about $\alpha$ unless $\sigma$ is known to be small, and here nothing says so.` },
        { text: 'A band about as wide as the prior, thousands of units across, the same for every chain', misconception: 'flat-prior-is-neutral', why: md`The data do carry some information, so the posterior is far narrower than the prior. But it has very long tails, and those are what cause the trouble.` },
      ],
      reveal: c => md`
Three chains of ${big(c.keep)} samples each (after ${c.warm} discarded warmup samples), drawn here with a fixed-step Hamiltonian sampler on $\alpha$ and $\log \sigma$:

- $\alpha$ ranged from ${fmt(c.wild.flat.lo, 0)} to ${fmt(c.wild.flat.hi, 0)}, with chain averages of ${c.wild.flat.means.map(m => fmt(m, 0)).join(', ')}
- $\hat R$ = ${fmt(c.wild.flat.rhat, 2)}, effective sample size about ${fmt(c.wild.flat.ess, 0)} out of ${big(3 * c.keep)}
- the largest $\sigma$ visited was about ${big(c.wild.flat.sigmaMax)}

The posterior itself is the problem. With flat priors it has tails that stretch to absurd values, and a chain that strays into them takes a long time to come back.`,
    },
    {
      kind: 'interact', phase: 'practice', id: 'tame-wild-chain',
      title: 'Tame it with a prior',
      body: md`
Two observations, $y = (-1, 1)$, modelled as $\text{Normal}(\alpha, \sigma)$. The figure shows three chains for $\alpha$ under nearly flat priors, $\alpha \sim \text{Normal}(0, 1000)$ and $\sigma \sim \text{Exponential}(0.0001)$. The other choice is the weakly informative pair $\alpha \sim \text{Normal}(1, 10)$, $\sigma \sim \text{Exponential}(1)$.

The second view is a **rank histogram** (a "trank" plot): rank all samples from all chains together, then count each chain's ranks in ten bins. Chains that sample the same distribution give flat, overlapping histograms near the dashed line, the even share.

**Show a rank histogram in which all three chains stay close to the even share.**`,
      widget: c => ({
        type: 'fnplot',
        params: {
          controls: [
            { id: 'prior', label: 'priors', options: ['flat', 'weakly informative'], value: 'flat' },
            { id: 'show', label: 'view', options: ['trace', 'rank histogram'], value: 'trace' },
          ],
          height: 280, directLabels: false,
          view: s => {
            const f = s.prior === 'flat' ? c.wild.flat : c.wild.weak, weak = s.prior !== 'flat', ranks = s.show !== 'trace';
            const readout = md`$\hat R$ = **${fmt(f.rhat, 2)}** · effective sample size ≈ **${big(f.ess)}** of ${big(3 * c.keep)} · posterior mean of $\alpha$ ${fx(f.mean)}, 89% interval ${fx(f.pi[0])} to ${fx(f.pi[1])}`;
            if (!ranks) {
              const idx = Array.from({ length: c.keep }, (_, i) => i + 1), span = Math.max(Math.abs(f.lo), Math.abs(f.hi)) * 1.08;
              return { x: [0, c.keep], y: [-span, span], xLabel: 'sample number', yLabel: 'α', curves: f.alpha.map((xs, i) => ({ x: idx, y: xs, color: i, width: 1.2, label: `chain ${i + 1}` })), readout, out: { weak, ranks } };
            }
            const top = Math.max(...f.hist.flat()) * 1.1, steps = h => { const xs = [], ys = []; h.forEach((v, b) => { xs.push(b, b + 1); ys.push(v, v); }); return { x: xs, y: ys }; };
            return {
              x: [0, 10], y: [0, top], xLabel: 'rank bin (lowest tenth of all samples to highest tenth)', yLabel: 'samples in bin',
              curves: f.hist.map((h, i) => ({ ...steps(h), color: i, width: 2, label: `chain ${i + 1}` })),
              hlines: [{ y: c.keep / 10, dash: true }], readout, out: { weak, ranks },
            };
          },
        },
      }),
      check: (c, w) => (w.weak && w.ranks ? true : { ok: false, msg: !w.weak ? md`These are still the flat priors: the chains wander and each one piles its ranks into different bins. Switch the priors.` : md`The trace now looks like one fuzzy band. Switch the view to the rank histogram to see the same thing bin by bin.` }),
      solution: () => ({ prior: 'weakly informative', show: 'rank histogram' }),
      hints: [md`Look at both views under the flat priors first, then change the priors.`, md`Choose the weakly informative priors and the rank histogram view.`],
      feedback: {
        right: c => md`
$\hat R$ falls from ${fmt(c.wild.flat.rhat, 2)} to ${fmt(c.wild.weak.rhat, 2)}, and the effective sample size rises from about ${fmt(c.wild.flat.ess, 0)} to about ${big(c.wild.weak.ess)}. The posterior mean of $\alpha$ is ${fx(c.wild.weak.mean)} with a standard deviation of ${fmt(c.wild.weak.sd, 1)}.

The data did not change. The prior for $\alpha$ is even centred on 1, not 0, and two observations were enough to pull the estimate back to the data average. A prior this weak says almost nothing about plausible values. It only says that values in the thousands are not plausible, and that is enough.`,
        wrong: md`Not yet.`,
      },
    },
    {
      kind: 'interact', phase: 'practice', id: 'ridge-prior',
      title: 'Two parameters that only appear as a sum',
      body: md`
A model with a redundant parameter: the mean is $\mu = a_1 + a_2$. The data pin down the sum (close to 0), but any pair with that sum fits equally well. The posterior is a long diagonal ridge, and only the priors limit its length. Parameters like these are called **non-identified**.

Four Hamiltonian Monte Carlo chains. The starting prior is $a_1, a_2 \sim \text{Normal}(0, 100)$.

**Choose a prior standard deviation for which 2,000 samples per chain give $\hat R$ below 1.01 and an effective sample size above 400.**`,
      widget: c => ({
        type: 'chain',
        params: {
          target: 'ridge', targetArg: s => s.priorSd, sampler: 'hmc', chains: 4, seed: 1, n: 0, maxN: 2000, eps: c.ridgeOpts.eps, L: c.ridgeOpts.L,
          xLabel: 'a1', yLabel: 'a2',
          controls: [{ id: 'priorSd', label: 'prior SD of a1 and a2', options: [100, 30, 10, 3, 1], value: 100 }],
          out: c.sumOut,
          readout: (st, d) => (d.n === 0 ? 'No samples yet. Press **+500**.' : `**${d.n}** samples per chain × 4 chains · for $a_1$: $\\hat R$ = ${fmt(d.rhat, 2)}, effective sample size ≈ ${big(d.ess)}, SD ${fmt(d.sdX, 1)} · for the sum $a_1 + a_2$: SD ${fmt(d.sdSum, 2)}`),
        },
      }),
      check: (c, w) => (w.n >= 2000 && w.rhat < 1.01 && w.ess > 400 ? true : {
        ok: false,
        msg: w.n < 2000 ? md`Draw 2,000 samples per chain first.` : md`With a prior SD of ${w.priorSd} the ridge is far longer than the chains can cover in 2,000 samples: $\hat R$ = ${fmt(w.rhat, 2)}, effective sample size ${fmt(w.ess, 0)} for $a_1$. Shorten the ridge with a tighter prior.`,
      }),
      solution: () => ({ priorSd: 1, n: 2000 }),
      wrongExample: () => ({ priorSd: 100, n: 2000 }),
      hints: [md`The chains move along the ridge a unit or so at a time. How long is a ridge whose ends are set by a prior SD of 100?`, md`Try the tightest prior on offer.`],
      feedback: {
        right: (c, w) => md`
With a prior SD of ${w.priorSd}: $\hat R$ = ${fmt(w.rhat, 2)}, effective sample size about ${big(w.ess)}.

Look at what did *not* change. With the Normal(0, 100) prior, $a_1$ had $\hat R$ = ${fmt(c.ridge.flat.rhat, 2)}, yet the sum $a_1 + a_2$ had a posterior SD of ${fmt(c.ridge.flat.sum.sd, 2)} and its own $\hat R$ was ${fmt(c.ridge.flat.sum.rhat, 2)}. With the tight prior the sum still has SD ${fmt(c.ridge.weak.sum.sd, 2)}, while $a_1$ alone has SD ${fmt(c.ridge.weak.sd, 1)}.

The prior did not identify $a_1$ and $a_2$: the data still cannot tell them apart. It made the ridge short enough to explore. The honest fix is in the model, by removing the redundant parameter.`,
        wrong: md`Not yet.`,
      },
    },
    {
      kind: 'choice', phase: 'transfer', id: 'slow-model-first-move',
      title: 'A new model misbehaves',
      body: md`
You model exam scores from two classrooms with a global intercept and one intercept per classroom, $\mu_i = a + b_{\text{class}[i]}$, all three with Normal(0, 1000) priors.

Four chains take far longer than expected. For $a$, $b_1$ and $b_2$, $\hat R$ is about 1.4 and the effective sample sizes are in single digits.

What is the best first move?`,
      options: [
        { text: 'Look at the model: only the sums a + b are pinned down by the data, and the flat priors leave a ridge thousands of units long', correct: true, why: md`Add any constant to $a$ and subtract it from both $b$ and the predictions are unchanged. This is the "folk theorem of statistical computing": when the computation struggles, the model is often the problem. Dropping $a$, or giving the parameters weakly informative priors, addresses the cause.` },
        { text: 'Run the chains ten times longer and thin the samples', misconception: 'more-draws-fix-everything', why: md`A longer run can rescue a chain that is merely slow, but it does nothing about the cause, and a ridge this long would not be covered by ten times the samples.` },
        { text: 'Report the posterior means anyway, since averages are robust to poor mixing', misconception: 'chain-ran-so-converged', why: md`With an effective sample size in single digits the mean is set by where the chains happened to start and drift. The four chains would each give a different answer.` },
        { text: 'Keep only the chain with the best-looking trace', misconception: 'drop-the-bad-chain', why: md`Discarding the chains that disagree removes the evidence of the problem, not the problem.` },
      ],
      hints: [md`Could two different sets of values for $a$, $b_1$ and $b_2$ give exactly the same predicted scores?`],
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-diagnostics',
      title: 'From memory',
      body: md`Without looking back: what do R-hat and the effective sample size each measure, and what can a good value of R-hat **not** tell you?`,
      model: md`
R-hat compares the spread between chains with the spread inside them. It is near 1 when chains started in different places cover the same region, and larger when they disagree or are still drifting. The effective sample size is the number of independent samples that would carry the same information as the correlated ones, and the Monte Carlo error of a posterior mean is roughly SD / √ESS.

An R-hat near 1 shows only that the chains agree with each other. It does not prove they found the whole posterior: chains that all missed the same region agree perfectly. Both numbers are alarms, not certificates.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: c => md`
- **Trace plot**: stationary, well mixed, and the chains overlap. Rank histograms show the same thing more clearly when traces pile up.
- **R-hat** compares between-chain and within-chain spread. Near 1 when chains agree, larger when they do not (${fmt(c.biSplit.rhat, 1)} when four chains split between two peaks).
- **Effective sample size** counts the information in correlated samples. Monte Carlo error of a mean is roughly SD / √ESS.
- Both are **alarms, not certificates**. Four chains inside one peak gave $\hat R$ = ${fmt(c.biSame.rhat, 2)} on the wrong answer.
- Flat priors and non-identified parameters make wild chains. **Weakly informative priors** tame them, and a slow or misbehaving sampler is a reason to re-read the model.

Every posterior drawn by a sampler should pass these checks before you read an estimate from it. Next: likelihoods beyond the normal, and the link functions that go with them.`,
    },
  ],
};
