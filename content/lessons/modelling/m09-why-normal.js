import { md, fmt, pct } from '../../../app/runtime/md.js';

const PROCS = ['sum of 16 steps', 'product, effects up to 10%', 'product, effects up to 50%', 'log of product, effects up to 50%'];

const normalCurve = () => x => Math.exp(-0.5 * x * x) / Math.sqrt(2 * Math.PI);

export default {
  id: 'm09-why-normal',
  title: 'Why normal: adding, multiplying, logs',
  track: 'modelling',
  minutes: 12,
  question: 'Sums of many small effects are bell-shaped. What happens when effects multiply instead, and why is the normal distribution a reasonable default even when you know little?',
  summary: 'Say when a quantity can be expected to look normal, when it will look normal only on the log scale, and why the normal is the least-assuming choice given a mean and a variance.',
  prereqs: ['m08-ppc', 'f07-clt'],
  sources: [{ book: 'sr', chapter: 4, section: '4.1' }, { note: '04a - Geocentric Models - Gaussian Foundations' }],
  misconceptions: {
    'many-pieces-so-normal': 'Expecting any quantity built from many random pieces to be normal, whether the pieces add or multiply',
    'normal-fit-reveals-process': 'Reading a good normal fit as evidence about the mechanism that produced the data',
    'flat-is-least-assuming': 'Taking a flat distribution for the one that assumes least, whatever is held fixed',
  },

  setup({ E }) {
    const S = E.summary;
    // Moments of one step or one factor, so that every process can be put on a common standardised scale.
    const logMoments = e => {                       // mean and variance of log(1 + U), U ~ Uniform(0, e), by midpoint rule
      const n = 20000; let m = 0, m2 = 0;
      for (let i = 0; i < n; i++) { const l = Math.log(1 + (e * (i + 0.5)) / n); m += l; m2 += l * l; }
      m /= n; m2 /= n;
      return { m, v: m2 - m * m };
    };
    const lm = logMoments(0.5);
    const moments = (proc, n) => {
      if (proc === PROCS[0]) return { mean: 0, sd: Math.sqrt(n / 3) };
      if (proc === PROCS[3]) return { mean: n * lm.m, sd: Math.sqrt(n * lm.v) };
      const e = proc === PROCS[1] ? 0.1 : 0.5, m1 = 1 + e / 2, m2 = 1 + e + (e * e) / 3;
      return { mean: m1 ** n, sd: Math.sqrt(m2 ** n - m1 ** (2 * n)) };
    };
    const raw = (rng, proc, n) => {
      if (proc === PROCS[0]) { let s = 0; for (let i = 0; i < n; i++) s += rng.unif(-1, 1); return s; }
      const e = proc === PROCS[1] ? 0.1 : 0.5;
      let p = 1; for (let i = 0; i < n; i++) p *= 1 + rng.unif(0, e);
      return proc === PROCS[3] ? Math.log(p) : p;
    };
    const nOf = proc => (proc === PROCS[0] ? 16 : 12);
    const draw = (rng, proc) => { const n = nOf(proc), mo = moments(proc, n); return (raw(rng, proc, n) - mo.mean) / mo.sd; };
    const skew = xs => { const m = S.mean(xs), s = S.sd(xs); return S.mean(xs.map(x => ((x - m) / s) ** 3)); };
    // Reference runs for the numbers quoted in the text: 10,000 standardised draws per process.
    const ref = PROCS.map((proc, k) => {
      const r = new E.RNG(`m09-${k}`);
      const z = Array.from({ length: 10000 }, () => draw(r, proc));
      return { proc, skew: skew(z), above2: z.filter(v => v >= 2).length / z.length, within1: z.filter(v => Math.abs(v) <= 1).length / z.length };
    });
    // The same product of 12 factors with effects of up to 1%: not offered in the widget, quoted in the text.
    const tiny = (() => {
      const e = 0.01, n = 12, m1 = 1 + e / 2, m2 = 1 + e + (e * e) / 3, mean = m1 ** n, sd = Math.sqrt(m2 ** n - m1 ** (2 * n)), r = new E.RNG('m09-tiny');
      const z = Array.from({ length: 10000 }, () => { let p = 1; for (let i = 0; i < n; i++) p *= 1 + r.unif(0, e); return (p - mean) / sd; });
      return { skew: skew(z), above2: z.filter(v => v >= 2).length / z.length };
    })();
    const nrm = E.dist.normal(0, 1);
    const normAbove2 = 1 - nrm.cdf(2), normWithin1 = nrm.cdf(1) - nrm.cdf(-1);
    // Differential entropy (in nats) of three distributions that all have variance 1.
    const entropy = { normal: 0.5 * Math.log(2 * Math.PI * Math.E), laplace: 1 + Math.log(2 / Math.SQRT2), uniform: Math.log(Math.sqrt(12)) };
    const pair = e => ({ e, product: (1 + e) * (1 + e), sum: 1 + 2 * e, gap: e * e });
    return {
      procs: PROCS, draw, ref, tiny, normAbove2, normWithin1, entropy,
      sdWalk: Math.sqrt(16 / 3),
      small: pair(0.1), large: pair(0.5), mid: pair(0.2),
      logLarge: Math.log(1.5), logLargeProduct: Math.log(1.5 * 1.5),
      bigMean: moments(PROCS[2], 12).mean,
    };
  },

  claims: [
    c => Math.abs(c.ref[0].skew) < 0.08 && Math.abs(c.ref[0].within1 - c.normWithin1) < 0.02,   // 16 added steps: already close to normal
    c => c.ref[1].skew > 0.1 && c.ref[1].skew < 0.4 && c.ref[1].above2 < c.ref[2].above2,         // effects up to 10%: mildly skewed
    c => Math.abs(c.tiny.skew) < 0.1 && Math.abs(c.tiny.above2 - c.normAbove2) < 0.008,           // effects up to 1%: close to normal
    c => c.ref[2].skew > 0.5 && c.ref[2].above2 > 1.4 * c.normAbove2,                             // large multiplicative effects: right-skewed
    c => Math.abs(c.ref[3].skew) < 0.12 && Math.abs(c.ref[3].above2 - c.normAbove2) < 0.008,      // on the log scale: normal again
    c => Math.abs(c.small.product - 1.21) < 1e-9 && Math.abs(c.large.product - 2.25) < 1e-9 && Math.abs(c.mid.gap - 0.04) < 1e-9,
    c => Math.abs(c.logLargeProduct - 2 * c.logLarge) < 1e-12,
    c => c.entropy.normal > c.entropy.laplace && c.entropy.laplace > c.entropy.uniform,
    c => Math.abs(c.entropy.normal - 1.4189) < 1e-3,
    c => Math.abs(c.normAbove2 - 0.0228) < 0.0001,
  ],

  steps: [
    {
      kind: 'read', phase: 'hook',
      title: 'Adding gives a bell',
      body: c => md`
A thousand people stand on the halfway line of a football pitch. Each takes 16 steps, every step a random distance between 1 metre to the left and 1 metre to the right. One step has a flat distribution, but the final positions pile up in a bell: there are far more ways to end near the line than far from it.

In a simulation of 10,000 walkers, ${pct(c.ref[0].within1, 1)} ended within one standard deviation (${fmt(c.sdWalk, 2)} m) of the line. A normal distribution puts ${pct(c.normWithin1, 1)} there.

That is the central limit theorem (see the lesson on it) at work: **sums** of many independent fluctuations are close to normal. But many quantities are not sums.`,
    },
    {
      kind: 'predict', phase: 'hook',
      title: 'What if effects multiply?',
      body: md`
Growth is a typical case. Suppose twelve genetic loci each multiply an organism's growth by a random factor between 1 and 1.5 (an effect of up to 50%), and the twelve factors are **multiplied** together.

Twelve independent random pieces, as with the walkers. What will the distribution of the product look like across many organisms?`,
      options: [
        { text: 'Lopsided, with a long tail towards large values', correct: true, why: md`A run of large factors compounds, so the upper side stretches further than the lower side.` },
        { text: 'A symmetric bell, as with the walkers: many independent pieces were combined', misconception: 'many-pieces-so-normal', why: md`The bell came from **adding**. Multiplying large effects compounds them, and the argument for the bell no longer applies directly.` },
        { text: 'Lopsided, with a long tail towards small values', why: md`The product cannot go below 1 here, so there is no room for a long lower tail.` },
        { text: 'Flat, like each single factor', why: md`Combining twelve factors changes the shape, as it did for the walkers. A product near the extremes needs almost every factor to be extreme.` },
      ],
      reveal: md`Next you simulate it and compare it with the normal curve.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'Sum against product',
      body: md`
Each press builds a quantity from random pieces and records it, standardised (in standard deviations from its mean) so that it can be compared with the dashed **normal curve**. The highlighted bars are draws more than 2 SD above the mean. A normal distribution puts about 2.3% there.

It starts on the walkers' sum of 16 steps. Record some, then change the quantity.`,
      widget: c => ({
        type: 'sim',
        params: {
          controls: [{ id: 'proc', label: 'quantity', options: c.procs.slice(0, 3), value: c.procs[0] }],
          seed: 9, x: [-4, 5], bins: 54, statLabel: 'value (standard deviations from its mean)',
          draw: (rng, s) => c.draw(rng, s.proc),
          reference: normalCurve,
          tail: () => ({ from: 2, dir: 'ge', label: 'share more than 2 SD above the mean' }),
          batches: [100, 1000],
        },
      }),
      goal: 'Record at least 2,000 draws of the product with effects up to 50%.',
      done: (c, w) => w.proc === c.procs[2] && w.n >= 2000,
      solution: c => ({ proc: c.procs[2], n: 3000 }),
      feedback: {
        right: (c, w) => md`
A long right tail: ${pct(w.tailFrac, 1)} of these draws lie more than 2 SD above the mean, against ${pct(c.normAbove2, 1)} for a normal. In a reference run of 10,000 the share was ${pct(c.ref[2].above2, 1)}.

With effects of up to 10% the same share was ${pct(c.ref[1].above2, 1)}, and with effects of up to 1% it was ${pct(c.tiny.above2, 1)}. The smaller the effects, the closer the product is to normal.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'Three routes to a bell',
      body: c => md`
**Adding.** A sum of many independent fluctuations of similar size is close to normal, whatever the shape of one fluctuation.

**Multiplying small effects.** Two effects of 10% multiply to $1.1 \times 1.1 = ${fmt(c.small.product, 2)}$. Adding them gives ${fmt(c.small.sum, 1)}: nearly the same. Small multiplicative effects behave like additive ones, so their product is close to normal too.

**Multiplying large effects.** The shortcut fails, and the [[a:product]] is right-skewed, as in the histogram you built. A logarithm turns it back into a [[b:sum]]:

$$\log(\qa{x_1 \times x_2 \times \dots \times x_{12}}) = \qb{\log x_1 + \log x_2 + \dots + \log x_{12}}$$

Sums become normal, so the [[a:product]] is normal **on the log scale**. Such a quantity is called **log-normal**.`,
    },
    {
      kind: 'read', phase: 'name',
      title: 'A second reason: the least-assuming choice',
      body: c => md`
There is another reason to use the normal that has nothing to do with how nature works.

Suppose all you are willing to say about a measurement is its mean and its variance. **Entropy** measures how evenly a distribution spreads its probability, that is, how little it commits to. Three distributions with variance 1:

- normal: entropy ${fmt(c.entropy.normal, 3)}
- Laplace (a sharp peak with heavy tails): ${fmt(c.entropy.laplace, 3)}
- uniform (flat between two hard edges): ${fmt(c.entropy.uniform, 3)}

The normal has the largest entropy of *any* distribution with that variance. Choosing it says "a mean, a finite variance, and nothing more". If you know more (the quantity is a count, or cannot be negative, or has rare huge values), that knowledge belongs in a different choice.`,
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example: when is multiplying nearly adding?',
      body: md`
Two effects of the same size act on one quantity. Compare multiplying them with adding them, first for effects of 10%, then for effects of 50%.`,
      lines: [
        md`Write each factor as $1 + a$. Multiplying two of them: $(1 + a)(1 + a) = 1 + a + a + a^2$. Adding the effects would give $1 + a + a$. The difference is the cross term $a^2$.`,
        c => md`Effects of 10% ($a = 0.1$): the product is ${fmt(c.small.product, 2)}, the sum ${fmt(c.small.sum, 1)}. The cross term is $0.1^2 = ${fmt(c.small.gap, 2)}$, small next to the effects themselves.`,
        c => md`Effects of 50% ($a = 0.5$): the product is ${fmt(c.large.product, 2)}, the sum ${fmt(c.large.sum, 1)}. The cross term is $0.5^2 = ${fmt(c.large.gap, 2)}$, half the size of one effect. Adding is no longer a fair stand-in.`,
        c => md`On the log scale nothing is approximate: $\log(1.5 \times 1.5) = ${fmt(c.logLargeProduct, 3)}$ and $\log 1.5 + \log 1.5 = ${fmt(2 * c.logLarge, 3)}$.`,
      ],
      ask: md`Why does a product of many *small* effects end up close to normal, while a product of large effects does not?`,
      options: [
        { text: 'With small effects the cross terms are negligible, so the product is nearly a sum, and sums of many independent pieces are close to normal', correct: true, why: md`The normal shape always comes from adding. Small effects multiply almost additively. Large effects do not, until you take logs.` },
        { text: 'Small effects are themselves normally distributed', misconception: 'normal-fit-reveals-process', why: md`The factors here are uniform, large or small. The shape of one piece is not what decides the shape of the total.` },
        { text: 'Twelve factors are too few, and with more factors the raw product of large effects would become symmetric', misconception: 'many-pieces-so-normal', why: md`More large factors compound further: the raw product stays right-skewed. It is the log of the product that approaches normal as factors are added.` },
      ],
    },
    {
      kind: 'numeric', phase: 'practice', id: 'cross-term', support: true,
      title: 'Your turn',
      body: md`
Two effects of 20% each act on a quantity, so each multiplies it by 1.2.

$$(1 + a)(1 + a) = 1 + a + a + a^2$$

By how much does the true combined multiplier, $1.2 \times 1.2$, exceed the additive shortcut $1 + 0.2 + 0.2$?`,
      answer: c => ({ value: c.mid.gap, tol: 0.004 }),
      digits: 2,
      hints: [md`The difference is the cross term $a^2$ with $a = 0.2$.`, c => md`$1.2 \times 1.2 = ${fmt(c.mid.product, 2)}$ and $1 + 0.2 + 0.2 = ${fmt(c.mid.sum, 1)}$.`],
      feedback: {
        right: c => md`$${fmt(c.mid.product, 2)} - ${fmt(c.mid.sum, 1)} = ${fmt(c.mid.gap, 2)}$, which is $0.2^2$. At 10% the gap was ${fmt(c.small.gap, 2)} and at 50% it is ${fmt(c.large.gap, 2)}: it grows with the square of the effect.`,
        wrong: c => md`$1.2 \times 1.2 = ${fmt(c.mid.product, 2)}$, and the shortcut gives ${fmt(c.mid.sum, 1)}. Subtract.`,
      },
    },
    {
      kind: 'interact', phase: 'practice', id: 'log-brings-bell-back',
      title: 'Bring the bell back',
      body: md`
The histogram shows a quantity built from 12 random factors, standardised so that it can be compared with the dashed normal curve. The highlighted share is the part more than 2 standard deviations above the mean (normal: about 2.3%).

It starts on the product of 12 factors with effects of up to 50%, which has a long right tail. **Keep the effects at up to 50%, and find the setting that makes the histogram follow the curve.** Record at least 2,000 draws.`,
      widget: c => ({
        type: 'sim',
        params: {
          controls: [{ id: 'proc', label: 'quantity', options: c.procs, value: c.procs[2] }],
          seed: 4, x: [-4, 5], bins: 54, statLabel: 'value (standard deviations from its mean)',
          draw: (rng, s) => c.draw(rng, s.proc),
          reference: normalCurve,
          tail: () => ({ from: 2, dir: 'ge', label: 'share more than 2 SD above the mean' }),
          batches: [100, 1000],
        },
      }),
      check: (c, w) => (w.proc === c.procs[3] && w.n >= 2000 ? true : {
        ok: false,
        msg: w.proc === c.procs[3] ? md`That is the right quantity. Record at least 2,000 draws so the shape is clear.`
          : w.proc === c.procs[2] ? md`This is still the raw product, with its long right tail${w.n ? md` (${pct(w.tailFrac, 1)} above 2 SD)` : ''}. Try another quantity.`
          : md`That follows the curve more closely, but the effects are no longer "up to 50%, multiplied". Keep the large effects and change the scale instead.`,
      }),
      solution: c => ({ proc: c.procs[3], n: 3000 }),
      wrongExample: c => ({ proc: c.procs[2], n: 2000 }),
      hints: [md`A logarithm turns a product into a sum: $\log(a \times b) = \log a + \log b$.`, md`Choose "log of product, effects up to 50%" and press the +1,000 button a few times.`],
      feedback: {
        right: (c, w) => md`
On the log scale ${pct(w.tailFrac, 1)} of draws lie more than 2 SD above the mean, close to the ${pct(c.normAbove2, 1)} of a normal (twelve pieces are not many, so the match is not exact). Taking the log turned twelve multiplications into twelve additions, and sums are what become normal.

The product itself is still skewed on its own scale. It is close to **log-normal**.`,
        wrong: md`Keep the effects at up to 50% and look for the setting that changes the scale.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'which-scale',
      body: md`
You are choosing a scale on which to describe three quantities with a normal distribution. For which one is the **log scale** the natural choice?`,
      options: [
        { text: 'The value of a savings account after 30 years, where each year multiplies it by a factor that varies a good deal from year to year', correct: true, why: md`Large effects that multiply give a right-skewed quantity that is close to normal after taking logs. Many quantities that grow by percentages are analysed on a log scale for this reason.` },
        { text: 'The error of a length measurement, made of many small jitters that add up', why: md`Effects that add give a normal distribution on the original scale. No transformation is needed.` },
        { text: 'The number of heads in three tosses of a coin', why: md`This is a count from 0 to 3. Neither scale makes it normal (and the log of 0 does not exist). It needs a count model such as the binomial.` },
      ],
      hints: [md`Ask whether the underlying effects add or multiply, and whether they are small or large.`],
    },
    {
      kind: 'choice', phase: 'practice', id: 'least-assuming-choice',
      body: md`
All you are willing to state about a measurement is its mean and its variance. A colleague proposes a uniform distribution with that mean and variance, "because flat means no assumptions".

What is the best reply?`,
      options: c => [
        { text: 'With the mean and variance fixed, the normal is the least-assuming choice: it has the largest entropy. A uniform adds hard edges beyond which values are declared impossible', correct: true, why: md`With variance 1 the normal has entropy ${fmt(c.entropy.normal, 3)} and the uniform ${fmt(c.entropy.uniform, 3)}. A uniform with a fixed variance has a fixed width, and ruling out everything outside it is a strong extra claim.` },
        { text: 'The colleague is right: a flat distribution always assumes the least', misconception: 'flat-is-least-assuming', why: md`A flat distribution is the least-assuming choice when all you fix is a range. Here a mean and a variance are fixed, and under that constraint the normal spreads probability most evenly.` },
        { text: 'Neither: a heavy-tailed distribution such as the Laplace assumes least, because its tails allow for anything', why: md`Its sharp peak and heavy tails are a specific shape, and insisting on that shape is an extra assumption. Its entropy at variance 1 is ${fmt(c.entropy.laplace, 3)}, below the normal's.` },
      ],
      hints: [md`What does a uniform distribution say about values beyond its two ends?`],
    },
    {
      kind: 'choice', phase: 'transfer', id: 'log-normal-task-times',
      title: 'A skewed measurement',
      body: md`
The time people take to finish a task is strongly right-skewed: most are quick, a few take very long. A histogram of the **logarithm** of the times is close to a bell, and a normal model fits the log times well.

Which conclusion is justified?`,
      options: [
        { text: 'The shape is what many influences that each scale the time by a percentage would produce, but the fit cannot say what those influences are: many different processes end in the same shape', correct: true, why: md`Adding (here, adding on the log scale) erases the details. Only a mean and a variance survive. That limits what the model can reveal about the mechanism, and it is also why the model is usable without a full theory of the task.` },
        { text: 'Each influence on the time must itself be log-normally distributed', misconception: 'normal-fit-reveals-process', why: md`The walkers' steps were flat and their sum was still a bell. The shape of the total does not reveal the shape of the pieces.` },
        { text: 'With enough people the raw times would become normal, so the log is not needed', misconception: 'clt-data-become-normal', why: md`The central limit theorem is about sums and means, not about the data. More people give a smoother histogram of the same skewed shape.` },
        { text: 'The slow people are errors: remove them and model the raw times as normal', why: md`A long right tail is what multiplicative processes produce. Deleting it discards real observations to rescue the wrong scale.` },
      ],
      hints: [md`Which operation produces a bell, and on which scale is that operation happening here?`],
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-why-normal',
      title: 'From memory',
      body: md`Without looking back: when does a quantity built from many random effects come out normal, when is it normal only after taking logs, and what is the second justification for using a normal distribution?`,
      model: md`
Sums of many independent fluctuations are close to normal, whatever the shape of one fluctuation. Products of **small** effects are nearly sums, so they are close to normal too. Products of **large** effects are right-skewed, but a log turns a product into a sum, so they are normal on the log scale (log-normal).

The second justification does not depend on nature: among all distributions with a given mean and variance, the normal has the largest entropy, so it assumes the least beyond those two numbers. A good normal fit says little about the mechanism behind the data.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: md`
- **Adding** many independent fluctuations gives a nearly normal total, whatever the shape of one fluctuation.
- **Multiplying small effects** is nearly adding, so the product is nearly normal as well, and more so the smaller the effects.
- **Multiplying large effects** gives a right-skewed quantity that is normal **on the log scale**, because a log turns products into sums.
- Given only a mean and a variance, the normal is the **least-assuming** distribution (it has the largest entropy).
- A good normal fit says little about the mechanism, and the normal's thin tails are a poor description of quantities with rare extreme values.

Next: a normal model of height with two unknowns, a mean and a standard deviation, and how to check priors for them before seeing any data.`,
    },
  ],
};
