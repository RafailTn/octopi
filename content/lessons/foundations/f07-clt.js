import { md, fmt, pct } from '../../../app/runtime/md.js';

export default {
  id: 'f07-clt',
  title: 'Why bell curves appear: the central limit theorem',
  track: 'foundations',
  minutes: 13,
  question: 'Most data are not bell-shaped, yet the bell curve turns up all over statistics. Where does it come from, and when can you trust it?',
  summary: 'Say what the central limit theorem does and does not claim, and judge when a normal approximation for a mean or a count is safe.',
  prereqs: ['f06-sampling-variation'],
  sources: [{ text: 'Foundations: the central limit theorem by simulation, as in any introductory statistics text. All data in this lesson are simulated.' }],
  misconceptions: {
    'clt-n30-enough': 'Believing a sample size of 30 is enough for a normal approximation whatever the data',
    'clt-mean-always-normal': 'Believing a mean is normally distributed at any sample size',
    'sum-sd-vs-mean-se': 'Using the standard error of a mean for the standard deviation of a sum',
  },

  setup({ E }) {
    const S = E.summary;
    // Parent distributions: a sampler and the exact mean and SD of each.
    const LS = 1; // log-scale SD of the log-normal parent
    const parents = {
      'uniform': { draw: g => g.uniform(), mu: 0.5, sd: Math.sqrt(1 / 12) },
      'skewed (exponential)': { draw: g => g.exponential(1), mu: 1, sd: 1 },
      'two humps': { draw: g => (g.uniform() < 0.5 ? g.normal(2, 0.5) : g.normal(8, 0.5)), mu: 5, sd: Math.sqrt(0.25 + 9) },
      'very skewed (log-normal)': { draw: g => Math.exp(g.normal(0, LS)), mu: Math.exp(LS * LS / 2), sd: Math.sqrt((Math.exp(LS * LS) - 1) * Math.exp(LS * LS)) },
    };
    const names = Object.keys(parents);
    const meanOf = (g, P, n) => { let t = 0; for (let i = 0; i < n; i++) t += P.draw(g); return t / n; };

    // Seeded checks. (1) the samplers match their stated mean and SD;
    // (2) how well the normal curve describes the tails of the mean at n = 30.
    const moments = names.map(k => {
      const g = new E.RNG(`f07-moments-${k}`);
      const xs = Array.from({ length: 200000 }, () => parents[k].draw(g));
      return { k, m: S.mean(xs), s: S.sd(xs) };
    });
    const tails = (k, n, reps = 20000) => {
      const g = new E.RNG(`f07-tails-${k}-${n}`), P = parents[k], se = P.sd / Math.sqrt(n);
      let lo = 0, hi = 0;
      for (let i = 0; i < reps; i++) { const z = (meanOf(g, P, n) - P.mu) / se; if (z < -2) lo++; if (z > 2) hi++; }
      return { lo: lo / reps, hi: hi / reps };
    };
    const normalTail = E.dist.normal().cdf(-2);
    const tExp30 = tails('skewed (exponential)', 30), tLn30 = tails('very skewed (log-normal)', 30), tUni30 = tails('uniform', 30);
    const tExp3 = tails('skewed (exponential)', 3);
    const tLn100 = tails('very skewed (log-normal)', 100);

    const meansWidget = (parent, size, n0 = 0) => ({
      type: 'sim',
      params: {
        n0,
        controls: [
          { id: 'parent', label: 'data come from', options: names, value: parent },
          { id: 'size', label: 'sample size', min: 1, max: 100, step: 1, value: size },
        ],
        draw: (rng, s) => {
          const P = parents[s.parent];
          const xs = Array.from({ length: s.size }, () => P.draw(rng));
          return { stat: S.mean(xs), sample: xs };
        },
        seed: 7, bins: 40,
        x: s => { const P = parents[s.parent], se = P.sd / Math.sqrt(s.size); return [P.mu - 4 * se, P.mu + 4 * se]; },
        statLabel: 'sample mean', sampleLabel: 'last sample', sampleDigits: 2,
        reference: s => { const P = parents[s.parent], d = E.dist.normal(P.mu, P.sd / Math.sqrt(s.size)); return x => d.pdf(x); },
        batches: [1, 100, 1000],
      },
    });

    // Coin: the number of heads in n tosses is a sum of n 0/1 draws.
    const coinSd = (n, p) => Math.sqrt(n * p * (1 - p));
    const coinWidget = () => ({
      type: 'sim',
      params: {
        controls: [
          { id: 'p', label: 'chance of a 1', options: [0.5, 0.2, 0.05], value: 0.05 },
          { id: 'size', label: 'draws per sample', min: 5, max: 400, step: 5, value: 20 },
        ],
        draw: (rng, s) => rng.binomial(s.size, s.p),
        seed: 77, discrete: true,
        x: s => { const m = s.size * s.p, sd = coinSd(s.size, s.p); return [Math.max(0, Math.floor(m - 4.5 * sd)), Math.min(s.size, Math.ceil(m + 4.5 * sd))]; },
        statLabel: 'number of 1s in the sample (a sum)',
        reference: s => { const d = E.dist.normal(s.size * s.p, coinSd(s.size, s.p)); return x => d.pdf(x); },
        batches: [100, 1000],
      },
    });
    const rareP = 0.05, rareN = 20;
    const pZeroExact = E.dist.binomial(rareN, rareP).pdf(0);
    const rareNormal = E.dist.normal(rareN * rareP, coinSd(rareN, rareP));
    const pBelowHalfNormal = rareNormal.cdf(-0.5); // probability the normal curve puts on impossible negative counts
    const ruleN = Math.ceil(10 / rareP);

    const fairN = 100, fairP = 0.5;
    const fairMean = fairN * fairP, fairSd = coinSd(fairN, fairP);
    const fairB = E.dist.binomial(fairN, fairP);
    const fairLo = fairMean - 2 * fairSd, fairHi = fairMean + 2 * fairSd;
    const fairExact = fairB.cdf(fairHi) - fairB.cdf(fairLo - 1);   // P(40 <= count <= 60), exact
    const within2 = 1 - 2 * normalTail;                            // normal curve within 2 SD
    // Supported practice: a sum of 0/1 draws with a different chance.
    const prN = 400, prP = 0.2;
    const prSigma = Math.sqrt(prP * (1 - prP)), prSd = coinSd(prN, prP);
    return {
      fairLo, fairHi, fairExact, within2, prN, prP, prSigma, prSd, prMean: prN * prP,
      parents, names, moments, normalTail, tExp30, tLn30, tUni30, tExp3, tLn100,
      meansWidget, coinWidget,
      rareP, rareN, pZeroExact, pBelowHalfNormal, ruleN,
      fairN, fairMean, fairSd,
      expSe30: 1 / Math.sqrt(30),
    };
  },

  claims: [
    c => c.moments.every(o => Math.abs(o.m - c.parents[o.k].mu) < 0.02 * c.parents[o.k].sd && Math.abs(o.s / c.parents[o.k].sd - 1) < 0.03),
    c => Math.abs(c.normalTail - 0.02275) < 1e-4,
    // uniform at n = 30: both tails close to the normal value
    c => Math.abs(c.tUni30.lo - c.normalTail) < 0.005 && Math.abs(c.tUni30.hi - c.normalTail) < 0.005,
    // exponential at n = 30: close, with a visible lean (upper tail heavier than lower)
    c => c.tExp30.hi > c.tExp30.lo && Math.abs(c.tExp30.hi - c.normalTail) < 0.015 && c.tExp30.lo > 0.008,
    // exponential at n = 3: the lower tail beyond 2 SE is essentially empty
    c => c.tExp3.lo < 0.001 && c.tExp3.hi > 0.035,
    // log-normal at n = 30: still far off in both tails
    c => c.tLn30.lo < 0.006 && c.tLn30.hi > 0.035,
    // log-normal at n = 100: better, still short in the lower tail
    c => c.tLn100.lo < 0.012 && c.tLn100.lo > c.tLn30.lo,
    c => c.pZeroExact > 0.35 && c.pZeroExact < 0.36,
    c => c.pBelowHalfNormal > 0.05,
    c => c.ruleN === 200,
    c => c.fairMean === 50 && c.fairSd === 5 && c.fairLo === 40 && c.fairHi === 60,
    // exact binomial share within 2 SD is close to the normal value
    c => Math.abs(c.within2 - 0.9545) < 1e-3 && Math.abs(c.fairExact - c.within2) < 0.02,
    c => Math.abs(c.prSigma - 0.4) < 1e-12 && Math.abs(c.prSd - 8) < 1e-9 && c.prMean === 80,
    // exponential at n = 30: lower tail short of the normal value (the lean is to the right)
    c => c.tExp30.lo < c.normalTail && c.tExp30.hi > c.normalTail,
    c => c.tLn30.hi > c.normalTail && c.tLn30.lo < c.normalTail / 3,
  ],

  steps: [
    {
      kind: 'read', phase: 'hook',
      title: 'Not all data are bell-shaped',
      body: md`
Much real data look nothing like a bell curve. Waiting times, incomes and concentrations are strongly **right-skewed**: many small values and a long tail of large ones. Some measurements have two humps. A yes/no outcome takes only the values 1 and 0.

Take one concrete case: the wait between two calls at a help desk, in minutes. Most waits are short, a few are very long, and the mean is 1 minute.

You already know that a sample mean varies from sample to sample with standard error $\sigma / \sqrt{n}$. This lesson is about the *shape* of that variation.`,
    },
    {
      kind: 'predict', phase: 'hook',
      title: 'What shape do the means take?',
      body: md`
The waits are right-skewed: most near zero, a long tail to the right.

You record 30 waits and compute their mean. You repeat this thousands of times and draw a histogram **of the means**. What shape do you expect?`,
      options: [
        { text: 'Right-skewed, like the waits themselves', why: md`Each mean blends 30 values. A mean is only far to the right if many of the 30 are large at once, which is rare, so the long tail is mostly averaged away.` },
        { text: 'Close to a symmetric bell', correct: true, why: md`Averaging mixes many independent values, and the result piles up nearly symmetrically around the population mean.` },
        { text: 'Flat', why: md`Means cluster around the population mean. A mean far from it needs many unusual draws at once.` },
      ],
      reveal: md`Next you will build that histogram and compare it with a bell curve.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'From single waits to means of 30',
      body: md`
The simulated waits come from a right-skewed (exponential) distribution with mean 1. At a sample size of 1 each "mean" is a single wait, so the histogram shows the shape of the data themselves.

Press **+1,000** to see that shape. Then **move the sample size to 30** and record at least 2,000 means.

The dashed curve is a normal curve with the population mean and the standard error $\sigma / \sqrt{n}$.`,
      widget: c => c.meansWidget('skewed (exponential)', 1),
      goal: 'Set the sample size to 30 and record at least 2,000 sample means.',
      done: (c, w) => w.parent === 'skewed (exponential)' && w.size === 30 && w.n >= 2000,
      solution: { parent: 'skewed (exponential)', size: 30, n: 3000 },
      hints: [md`Changing a control clears the histogram. Set the sample size to 30, then press +1,000 at least twice.`],
      feedback: {
        right: (c, w) => md`
The single waits pile up against zero with a long right tail. The means of 30 waits form a near-symmetric bell with standard deviation ${fmt(w.sd, 3)} (theory: $1 / \sqrt{30} = ${fmt(c.expSe30, 3)}$).

The data did not change shape. Only the thing being counted changed: means instead of single values.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'The central limit theorem',
      body: md`
What you saw is the **central limit theorem** (CLT):

*The [[b:mean of $n$ independent draws]] from one distribution is approximately normally distributed when $n$ is large, whatever the shape of that distribution, as long as its variance is finite.*

$$\qb{\bar{x}} \;\approx\; \text{Normal}\!\left(\mu,\ \frac{\sigma}{\sqrt{n}}\right)$$

The [[b:histogram bars]] are the means $\qb{\bar{x}}$. The dashed curve is the right-hand side: centred on the population mean $\mu$, with the standard error $\sigma/\sqrt{n}$ as its standard deviation.

The same holds for **sums**, since a sum is $n$ times the mean: approximately normal with mean $n\mu$ and standard deviation $\sigma\sqrt{n}$.

Two words carry weight: *approximately* and *large*. How large depends on the data.`,
      widget: c => c.meansWidget('skewed (exponential)', 30, 3000),
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example: a count is a sum',
      body: c => md`A fair coin is tossed **${c.fairN} times**. Score each toss 1 for heads and 0 for tails. Between which two values does the number of heads fall in about 95% of such runs?`,
      lines: [
        md`One toss is a draw with mean $\mu = 0.5$ and standard deviation $\sigma = \sqrt{0.5 \times 0.5} = 0.5$.`,
        c => md`The number of heads is the **sum** of ${c.fairN} such draws, so its mean is $n\mu = ${c.fairN} \times 0.5 = ${c.fairMean}$.`,
        c => md`Its standard deviation is $\sigma\sqrt{n} = 0.5 \times \sqrt{${c.fairN}} = ${c.fairSd}$.`,
        c => md`By the CLT the count is approximately normal, and a normal curve holds ${pct(c.within2, 1)} of its area within 2 standard deviations of the mean: from ${c.fairLo} to ${c.fairHi} heads.`,
        c => md`Check against the exact binomial distribution: the probability of ${c.fairLo} to ${c.fairHi} heads is ${pct(c.fairExact, 1)}. The approximation is close, not exact.`,
      ],
      ask: md`Why is the standard deviation of the count $\sigma\sqrt{n}$ and not $\sigma/\sqrt{n}$?`,
      options: c => [
        { text: 'The count is n times the mean of the tosses, so its spread is n times the standard error: n × σ/√n = σ√n', correct: true, why: md`Multiplying a quantity by $n$ multiplies its standard deviation by $n$. The mean has standard deviation $\sigma/\sqrt{n}$, so the sum has $n \cdot \sigma/\sqrt{n} = \sigma\sqrt{n}$.` },
        { text: 'σ/√n would also be right: it is the standard error, and the count is an estimate', misconception: 'sum-sd-vs-mean-se', why: md`$\sigma/\sqrt{n}$ is the standard deviation of the *proportion* of heads (a mean), here ${fmt(c.fairSd / c.fairN, 2)}. The count itself varies by about ${c.fairSd} heads from run to run.` },
        { text: 'Each extra toss makes single tosses more variable', misconception: 'se-is-sd', why: md`A single toss has standard deviation 0.5 however many tosses there are. What grows is the spread of the total, because more uncertain terms are added up.` },
      ],
    },
    {
      kind: 'numeric', phase: 'practice', id: 'sum-sd', support: true,
      title: 'Your turn: the spread of a count',
      body: c => md`
Each draw is 1 with probability ${c.prP} and 0 otherwise, so a single draw has mean ${c.prP} and standard deviation $\sigma = \sqrt{${c.prP} \times ${1 - c.prP}} = ${fmt(c.prSigma, 1)}$.

By the central limit theorem, the **number of 1s in ${c.prN} draws** (a sum) is approximately normal with mean $n\mu = ${c.prMean}$ and

$$\text{standard deviation} = \sigma\sqrt{n}.$$

What is that standard deviation?`,
      answer: c => ({ value: c.prSd, tol: 0.05 }),
      digits: 1,
      hints: [c => md`$\sigma = ${fmt(c.prSigma, 1)}$ and $n = ${c.prN}$, so $\sqrt{n} = ${Math.sqrt(c.prN)}$.`, c => md`$${fmt(c.prSigma, 1)} \times ${Math.sqrt(c.prN)}$`],
      feedback: {
        right: c => md`$${fmt(c.prSigma, 1)} \times \sqrt{${c.prN}} = ${fmt(c.prSd, 1)}$. Counts within two standard deviations of ${c.prMean}, from ${fmt(c.prMean - 2 * c.prSd, 1)} to ${fmt(c.prMean + 2 * c.prSd, 1)}, are unremarkable.`,
        wrong: c => md`A sum of $n$ draws has standard deviation $\sigma\sqrt{n}$: here $${fmt(c.prSigma, 1)} \times \sqrt{${c.prN}}$. (Dividing by $\sqrt{n}$ gives the standard error of the *mean*, not the spread of the sum.)`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'clt-not-the-data',
      title: 'What becomes normal?',
      body: md`
A colleague has 50 right-skewed measurements and says: "If I collect 5,000 instead, the central limit theorem will make my data normal."

What is wrong with this?`,
      options: [
        { text: 'Nothing: with enough data, any histogram becomes bell-shaped', misconception: 'clt-data-become-normal', why: md`A histogram of more data shows the true shape of the data more clearly. If that shape is skewed, 5,000 values look just as skewed as 50, only smoother.` },
        { text: 'The theorem is about the distribution of the mean across repeated samples, not about the data', correct: true, why: md`The 5,000 values stay skewed. What becomes close to normal is the sampling distribution of their *mean* (or sum): what you would see if you repeated the whole study many times.` },
        { text: 'The theorem needs at least 10,000 values', misconception: 'clt-data-become-normal', why: md`There is no fixed number. And however many values there are, the claim is about their mean, not about the values.` },
      ],
      hints: [md`When a bell appears in a simulation of the theorem, what is on the horizontal axis: single values, or means?`],
    },
    {
      kind: 'interact', phase: 'practice', id: 'rare-count-normal',
      title: 'Rare events need more draws',
      body: c => md`
Each draw is a 1 with probability ${c.rareP}. The bars show simulated counts of 1s per sample; the dots show what the normal approximation predicts.

A common rule of thumb trusts the normal curve only when the **expected count** (draws × chance) is at least 10.

Keep the chance at ${c.rareP}. **Set the draws per sample to the smallest value that meets the rule, then record at least 1,000 samples.**`,
      widget: c => c.coinWidget(),
      check: (c, w) => {
        if (w.p !== c.rareP) return { ok: false, msg: `Keep the chance of a 1 at ${c.rareP}.` };
        if (w.size < c.ruleN) return { ok: false, msg: `With ${w.size} draws the expected count is ${fmt(w.size * c.rareP, 2)}, below 10. Raise the draws per sample.` };
        if (w.n < 1000) return { ok: false, msg: 'Now press +1,000 to record the samples.' };
        return true;
      },
      solution: c => ({ p: c.rareP, size: c.ruleN, n: 2000 }),
      hints: [c => md`Expected count = draws × ${c.rareP}. Solve draws × ${c.rareP} = 10.`, md`Set the slider first (it clears the histogram), then press +1,000.`],
      feedback: {
        right: c => md`
With ${c.rareN} draws the count is 0 in ${pct(c.pZeroExact)} of samples and the distribution is lopsided: a count cannot go below zero. The normal curve does not know that, and puts ${pct(c.pBelowHalfNormal)} of its area below zero.

With ${c.ruleN} draws the expected count is ${c.ruleN * c.rareP}, far enough from zero for the bell to be a fair description (a slight lean remains). The rule of 10 is a convention, not a theorem.`,
        wrong: c => md`Raise the draws per sample until draws × ${c.rareP} is at least 10, then record 1,000 samples.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'very-skewed-n30',
      title: 'Is 30 always enough?',
      body: c => md`
The histogram shows 3,000 simulated means, each of **30 values** from a very skewed (log-normal) distribution. The dashed curve is the normal curve the central limit theorem points to.

Under a normal curve, ${pct(c.normalTail, 1)} of means fall more than 2 standard errors below the population mean and ${pct(c.normalTail, 1)} more than 2 above.

Compare bars with curve at the peak and in both tails. What do you conclude?`,
      widget: c => c.meansWidget('very skewed (log-normal)', 30, 3000),
      options: c => [
        { text: `The bars follow the curve: about ${pct(c.normalTail, 1)} in each tail, because 30 is enough for any distribution`, misconception: 'clt-n30-enough', why: md`No sample size is enough for every distribution. In 20,000 simulated samples, ${pct(c.tLn30.lo, 1)} of means fell more than 2 standard errors below and ${pct(c.tLn30.hi, 1)} above.` },
        { text: 'The means are still skewed: too few far below the population mean, too many far above', correct: true, why: md`A few huge values drag some means far upward and nothing comparable drags them down. In 20,000 simulated samples: ${pct(c.tLn30.lo, 1)} below, ${pct(c.tLn30.hi, 1)} above, against ${pct(c.normalTail, 1)} each. At a sample size of 100 the lower tail still holds only ${pct(c.tLn100.lo, 1)}.` },
        { text: 'The theorem has failed: the means are not centred on the population mean', why: md`The means are still centred on the population mean, with standard error $\sigma/\sqrt{n}$. What is off at this sample size is the *shape*, and it improves as the sample size grows.` },
      ],
      hints: [md`Look where the tallest bars sit relative to the top of the dashed curve, and which tail the bars spill out of.`],
    },
    {
      kind: 'choice', phase: 'transfer', id: 'mean-of-three',
      title: 'A mean of three',
      body: c => md`
A lab reports each sample's concentration as the **mean of 3 replicate readings**. Single readings are right-skewed, like an exponential distribution.

An analyst wants to read tail probabilities for these 3-reading means from a normal curve. Is that safe?`,
      options: c => [
        { text: 'Yes: a mean is always normally distributed', misconception: 'clt-mean-always-normal', why: md`Only approximately, and only when enough values are averaged for the shape of the data. Three is very few.` },
        { text: 'No: with skewed data, a mean of 3 is still clearly skewed', correct: true, why: md`For exponential data and a sample size of 3, simulation gives ${pct(c.tExp3.lo, 1)} of means more than 2 standard errors below the population mean and ${pct(c.tExp3.hi, 1)} above, against ${pct(c.normalTail, 1)} each for a normal curve. Averaging 3 values reduces noise (by $\sqrt{3}$) but does not make the result bell-shaped.` },
        { text: 'No: the central limit theorem does not apply to means of fewer than 30 values', misconception: 'clt-n30-enough', why: md`There is no threshold of 30 in the theorem. For symmetric data with light tails a mean of 3 can already be close to normal; for skewed data, 30 may not be enough.` },
      ],
      hints: [md`How many values does it take to average away a long right tail: more than for symmetric data, or fewer?`],
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-clt',
      title: 'From memory',
      body: md`Without looking back: what does the central limit theorem say becomes approximately normal, with what mean and standard deviation? Name one thing it does **not** say, and one kind of data for which it works slowly.`,
      model: md`
The mean of $n$ independent draws from one distribution with finite variance is approximately normal when $n$ is large, with mean $\mu$ and standard deviation $\sigma/\sqrt{n}$. A sum is approximately normal with mean $n\mu$ and standard deviation $\sigma\sqrt{n}$.

It does **not** say the data become normal: skewed data stay skewed however many you collect. There is no fixed sample size that is "large enough": strongly skewed, heavy-tailed or rare-event data need many more values than symmetric data, and the approximation is worst in the tails.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: c => md`
- The **central limit theorem**: the mean (or sum) of many independent draws is approximately normal, with mean $\mu$ and standard deviation $\sigma/\sqrt{n}$ (for a sum, $n\mu$ and $\sigma\sqrt{n}$), whatever the shape of the data, provided the variance is finite.
- It is a statement about **means and sums across repeated samples**. Collecting more data does not make the data normal.
- "Large enough" depends on the data. Symmetric data need few values; skewed, heavy-tailed or rare-event data need many. At 30 log-normal values the lower tail held ${pct(c.tLn30.lo, 1)} where the bell predicts ${pct(c.normalTail, 1)}.
- The approximation is worst in the tails, which is where p-values and interval endpoints are read.

Next: a way to get a null distribution by shuffling the data, without assuming any shape.`,
    },
  ],
};
