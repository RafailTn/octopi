import { md, fmt, pct } from '../../../app/runtime/md.js';

export default {
  id: 'f09-power',
  title: 'Two kinds of error, power and effect size',
  track: 'foundations',
  minutes: 15,
  question: 'A test can raise a false alarm or miss a real effect. What decides how often it misses, and what does a miss, or a lucky catch, tell you?',
  summary: 'Name the two errors a test can make, work out what drives power, and explain why significant results from small studies overestimate effects.',
  prereqs: ['f06-sampling-variation', 'f08-pvalue'],
  sources: [{ text: 'Foundations: type I and type II errors, power and the standardised effect size. Power is computed for a two-sided two-sample z test (normal approximation). The studies in the last figure are simulated.' }],
  misconceptions: {
    'stricter-fewer-both': 'Thinking a stricter threshold lowers both error rates at once',
    'n-linear-in-effect': 'Expecting the sample size needed to scale in proportion to the effect, not to its square',
    'significant-estimate-unbiased': 'Trusting the size of an effect estimate that was selected for being significant',
    'more-data-bigger-effect': 'Thinking that collecting more data makes the effect itself larger',
  },

  setup({ E }) {
    const N = E.dist.normal();
    const alpha = 0.05;
    const zCrit = N.quantile(1 - alpha / 2);
    const shift = (d, n) => d * Math.sqrt(n / 2);            // centre of the test statistic when the effect is real
    const alphaAt = cut => 2 * (1 - N.cdf(cut));
    const powerAt = (d, n, cut) => 1 - N.cdf(cut - shift(d, n)) + N.cdf(-cut - shift(d, n));
    const smallestN = (d, target) => { let n = 2; while (E.tests.powerTwoSample(d, n, alpha) < target) n++; return n; };

    // The picture: null and alternative sampling distributions of the test statistic.
    const X = [-4, 8];
    const view = (d, n, cut, extra = {}) => {
      const m = shift(d, n);
      const a = alphaAt(cut), pw = powerAt(d, n, cut), b = 1 - pw;
      const pdf = x => N.pdf(x), alt = x => N.pdf(x - m);
      return {
        x: X, y: [0, 0.46], xLabel: 'test statistic (difference in means, in standard errors)', yLabel: 'density',
        curves: [
          { fn: pdf, domain: [cut, X[1]], area: true, noLine: true, color: 1, areaOpacity: 0.55 },
          { fn: pdf, domain: [X[0], -cut], area: true, noLine: true, color: 1, areaOpacity: 0.55 },
          { fn: alt, domain: [-cut, cut], area: true, noLine: true, color: 2, areaOpacity: 0.4 },
          { fn: pdf, color: 1, label: 'no effect (null)' },
          { fn: alt, color: 0, dash: true, label: 'real effect (alternative)' },
        ],
        vlines: [{ x: -cut, dash: true, color: 'var(--muted)' }, ...(extra.fixed ? [{ x: cut, label: `threshold ${cut.toFixed(2)}` }] : [])],
        texts: [
          ...(extra.fixed ? [] : [{ x: cut, y: 0.435, text: 'threshold', dx: 8 }]),
          { x: Math.min(m, cut - 0.9), y: Math.max(0.012, Math.min(0.04, alt(Math.min(m, cut - 0.9)) * 0.3)), text: 'β', anchor: 'middle' },
          { x: cut, y: 0.012, text: 'α/2', dx: 7 },
          { x: -cut, y: 0.012, text: 'α/2', anchor: 'end', dx: -7 },
        ],
        readout: md`Threshold at ±${cut.toFixed(2)} · α = **${a.toFixed(3)}** · β = **${b.toFixed(3)}** · power = 1 − β = **${pw.toFixed(3)}**`,
        out: { alpha: a, beta: b, power: pw },
      };
    };
    const d0 = 0.5, n0 = 20;
    const dragWidget = {
      type: 'fnplot',
      params: {
        height: 320,
        controls: [
          { id: 'd', label: 'effect size d', min: 0.1, max: 1, step: 0.05, value: d0 },
          { id: 'n', label: 'n per group', min: 2, max: 100, step: 1, value: n0 },
        ],
        handles: [{ id: 'cut', axis: 'x', value: zCrit, label: 'threshold', clamp: [0.5, 4] }],
        view: s => view(s.d, s.n, s.cut),
      },
    };
    const stillWidget = { type: 'fnplot', params: { height: 320, view: () => view(d0, n0, zCrit, { fixed: true }) } };
    const nWidget = {
      type: 'fnplot',
      params: {
        height: 320,
        controls: [{ id: 'n', label: 'n per group', min: 2, max: 150, step: 1, value: 10 }],
        view: s => view(d0, s.n, zCrit, { fixed: true }),
      },
    };
    const strictCut = N.quantile(1 - 0.01 / 2);
    const n80 = smallestN(d0, 0.8), n80half = smallestN(d0 / 2, 0.8);

    // Winner's curse, by seeded simulation: many studies of a true effect of 0.3 SD,
    // each analysed with a two-sided z test at alpha = 0.05 (SD known to be 1).
    const trueD = 0.3, reps = 20000, sizes = [10, 20, 50, 100, 200, 400];
    const H = { lo: -1.5, hi: 2.1, bins: 72 };
    const bw = (H.hi - H.lo) / H.bins;
    const curse = sizes.map(n => {
      const g = new E.RNG(`f09-curse-${n}`), se = Math.sqrt(2 / n), sdMean = 1 / Math.sqrt(n);
      const all = new Array(H.bins).fill(0), sig = new Array(H.bins).fill(0);
      let nSig = 0, sumSig = 0, sumAll = 0, wrongSign = 0;
      for (let i = 0; i < reps; i++) {
        const est = g.normal(trueD, sdMean) - g.normal(0, sdMean);   // difference of two group means
        const isSig = Math.abs(est / se) > zCrit;
        const b = Math.floor((est - H.lo) / bw);
        sumAll += est;
        if (b >= 0 && b < H.bins) { all[b]++; if (isSig) sig[b]++; }
        if (isSig) { nSig++; sumSig += est; if (est < 0) wrongSign++; }
      }
      return { n, se, all, sig, nSig, power: nSig / reps, theory: E.tests.powerTwoSample(trueD, n, alpha), meanAll: sumAll / reps, meanSig: sumSig / nSig, exag: sumSig / nSig / trueD, minSig: zCrit * se, wrongSign };
    });
    const bySize = Object.fromEntries(curse.map(o => [o.n, o]));
    const centers = Array.from({ length: H.bins }, (_, i) => H.lo + (i + 0.5) * bw);
    const exagLimit = 1.2;
    const curseWidget = {
      type: 'fnplot',
      params: {
        height: 320,
        controls: [{ id: 'size', label: 'n per group', options: sizes, value: sizes[0] }],
        view: s => {
          const o = bySize[s.size];
          return {
            x: [H.lo, H.hi], y: [0, Math.max(...o.all) * 1.18], xLabel: 'estimated effect in one study (in SD units)', yLabel: 'studies',
            bars: [
              { xs: centers, hs: o.all, width: bw, color: 1, opacity: 0.45, label: 'all studies' },
              { xs: centers, hs: o.sig, width: bw, color: 0, label: 'significant studies' },
            ],
            vlines: [{ x: trueD }, { x: o.meanSig, dash: true }],
            texts: [
              { x: trueD, y: Math.max(...o.all) * 1.11, text: `true effect ${trueD}`, anchor: 'end', dx: -6 },
              { x: o.meanSig, y: Math.max(...o.all) * 1.11, text: `average of significant: ${o.meanSig.toFixed(2)}`, anchor: 'start', dx: 6 },
            ],
            readout: md`Power **${pct(o.power)}**: ${o.nSig.toLocaleString('en-US')} of ${reps.toLocaleString('en-US')} studies are significant. Their average estimate is **${o.meanSig.toFixed(2)}**, which is **${o.exag.toFixed(2)} times** the true effect. The average over *all* studies is ${o.meanAll.toFixed(2)}.`,
            out: { exag: o.exag, power: o.power, meanSig: o.meanSig },
          };
        },
      },
    };
    const nOK = curse.find(o => o.exag < exagLimit).n;

    // Worked example: the picture's default case, by hand. Practice: another effect size.
    const exDiff = 4, exSd = 8, exD = exDiff / exSd, exShift = shift(exD, n0);
    const exUpper = 1 - N.cdf(zCrit - exShift), exLower = N.cdf(-zCrit - exShift);
    const prDiff = 3, prSd = 12;
    const tiny = { n: 3, p: 0.2, d: 1 };
    return {
      stillWidget, exShift, exUpper, exLower, exPower: exUpper + exLower, prDiff, prSd, prD: prDiff / prSd, tiny,
      factor: (d0 / (d0 / 2)) ** 2,
      alpha, zCrit, strictCut, d0, n0, powerAt, alphaAt,
      p0: powerAt(d0, n0, zCrit), pStrict: powerAt(d0, n0, strictCut),
      dragWidget, nWidget, curseWidget,
      n80, n80half, pAt80: E.tests.powerTwoSample(d0, n80, alpha), pBelow80: E.tests.powerTwoSample(d0, n80 - 1, alpha),
      trueD, reps, sizes, curse, small: curse[0], nOK, exagLimit,
      exDiff, exSd, exD,
      power3: E.tests.powerTwoSample(tiny.d, tiny.n, alpha),
    };
  },

  claims: [
    c => Math.abs(c.zCrit - 1.96) < 0.001,
    c => Math.abs(c.alphaAt(c.zCrit) - 0.05) < 1e-9,
    // the picture's formula agrees with the engine at the conventional threshold
    c => [[0.5, 20], [0.3, 10], [1, 3], [0.25, 200]].every(([d, n]) => Math.abs(c.powerAt(d, n, c.zCrit) - (1 - c.dragWidget.params.view({ d, n, cut: c.zCrit }).out.beta)) < 1e-12),
    c => Math.abs(c.p0 - 0.35) < 0.02 && c.pStrict < c.p0,
    c => c.n80 === 63 && c.pAt80 >= 0.8 && c.pBelow80 < 0.8,
    c => c.n80half === 252 && Math.abs(c.n80half / c.n80 - 4) < 0.05,
    // simulation agrees with theory at every sample size
    c => c.curse.every(o => Math.abs(o.power - o.theory) < 0.012),
    c => c.curse.every(o => Math.abs(o.meanAll - c.trueD) < 0.01),
    // winner's curse at n = 10
    c => c.small.n === 10 && c.small.power < 0.13 && c.small.exag > 2.5,
    c => c.small.minSig > 2.5 * c.trueD,
    // exaggeration shrinks as n grows
    c => c.curse.every((o, i) => i === 0 || o.exag < c.curse[i - 1].exag),
    c => c.nOK === 200 && c.curse[c.curse.length - 1].exag < 1.05,
    c => c.exD === 0.5 && c.exD === c.d0 && c.prD === 0.25,
    // the hand calculation of the worked example is the picture's default power; the far tail is negligible
    c => Math.abs(c.exPower - c.p0) < 1e-12 && c.exLower < 0.001 && Math.abs(c.exShift - 1.58) < 0.005,
    c => c.factor === 4,
    c => c.power3 > 0.2 && c.power3 < 0.26,
  ],

  steps: [
    {
      kind: 'read', phase: 'hook',
      title: 'Two ways to be wrong',
      body: c => md`
A trial compares a sleep aid with a placebo, ${c.n0} people per group. It ends in a decision: call the difference significant, or do not. The truth is one of two things: the drug has an effect, or it has none. That gives two ways to be wrong.

- **Type I error** (false positive): there is no effect, but you call one. When the null is true this happens with probability $\alpha$, the significance level you chose.
- **Type II error** (false negative): there is a real effect, but the test does not reach significance. Its probability is written $\beta$.

You choose $\alpha$ directly. You do not choose $\beta$: it follows from the size of the effect, the noise, and the amount of data.`,
    },
    {
      kind: 'predict', phase: 'hook',
      title: 'Make the test stricter',
      body: md`
You worry about false positives in the sleep trial, so you make the test stricter: you lower $\alpha$ from 0.05 to 0.01. The data stay the same.

What happens to $\beta$, the chance of missing a real effect?`,
      options: [
        { text: 'It goes down too: a stricter test makes fewer errors of both kinds', misconception: 'stricter-fewer-both', why: md`A stricter threshold is harder to pass for real effects as well as for noise.` },
        { text: 'It goes up', correct: true, why: md`The same bar that keeps noise out also keeps real effects out. With the data fixed, the two error rates trade against each other.` },
        { text: 'It does not change: the two errors are unrelated', why: md`Both are decided by the same threshold, so moving it changes both.` },
      ],
      reveal: md`Drag the threshold in the next step and watch both error rates.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'One threshold, two errors',
      body: c => md`
Two groups of ${c.n0} are compared. The plot shows the sampling distribution of the test statistic in two worlds: **no effect** (solid curve) and a **real effect** of half a standard deviation (dashed curve).

A result is called significant beyond the threshold, on either side. The shaded tails of the solid curve are $\alpha$. The shaded part of the dashed curve between the thresholds is $\beta$: real effects that fall short.

**Drag the threshold outward until $\alpha$ is 0.01 or less**, and watch $\beta$.`,
      widget: c => c.dragWidget,
      goal: 'Drag the threshold until α is at most 0.01.',
      done: (c, w) => w.alpha <= 0.01,
      solution: c => ({ cut: Math.ceil(c.strictCut * 100) / 100 }),
      hints: [md`Drag the vertical line to the right. The readout under the plot shows α.`],
      feedback: {
        right: (c, w) => md`
At $\alpha = ${fmt(w.alpha, 3)}$ the test misses this effect with probability $\beta = ${fmt(w.beta, 2)}$. At the usual $\alpha = 0.05$ it was already ${fmt(1 - c.p0, 2)}.

With the data fixed, the threshold only moves error from one kind to the other. The two sliders do something different: a bigger effect or a larger sample pulls the dashed curve away from the solid one, and $\beta$ falls without costing any $\alpha$.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'Power',
      body: c => md`
The probability of *detecting* an effect of a stated size is the **power** of the test:

$$\text{power} = 1 - \qc{\beta}$$

In the figure:

- [[b:α]] is the area of the [[b:solid (null) curve]] beyond the thresholds: false positives when there is no effect.
- [[c:β]] is the area of the [[a:dashed (real effect) curve]] between the thresholds: missed effects.
- Power is the rest of the [[a:dashed curve]], beyond the threshold.

Here, with ${c.n0} per group and an effect of half a standard deviation, power is only ${fmt(c.p0, 2)}. Power always refers to an **assumed** effect size, fixed before the data are seen.`,
      widget: c => c.stillWidget,
    },
    {
      kind: 'read', phase: 'name',
      title: 'What power depends on',
      body: md`
Four things set power: the size of the effect, the noise, the sample size, and $\alpha$.

The first two combine into one number, the **standardised effect size**: the difference between the group means divided by the standard deviation of single measurements,

$$d = \frac{\mu_1 - \mu_2}{\sigma}$$

A difference of 2 units means little if measurements scatter by 10, and a lot if they scatter by 1.

The [[a:dashed curve]] is centred at

$$\qa{d\sqrt{n/2}}$$

standard errors from zero, where $n$ is the size of each group. A larger $d$ or a larger $n$ moves it away from the [[b:null curve]], which stays at zero. (This is the normal approximation for comparing two group means.)`,
      widget: c => c.stillWidget,
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example: power by hand',
      body: c => md`In the sleep trial, treated people average **${c.exDiff} units** more than placebo, and single measurements have a standard deviation of **${c.exSd} units**. With **${c.n0} per group** and a two-sided test at $\alpha = ${c.alpha}$, what is the power?`,
      lines: [
        c => md`Standardised effect size: $d = ${c.exDiff} / ${c.exSd} = ${fmt(c.exD, 2)}$.`,
        c => md`Centre of the real-effect curve: $d\sqrt{n/2} = ${fmt(c.exD, 2)} \times \sqrt{${c.n0 / 2}} = ${fmt(c.exShift, 2)}$ standard errors.`,
        c => md`The threshold for $\alpha = ${c.alpha}$ is ±${fmt(c.zCrit, 2)}. The upper threshold lies $${fmt(c.zCrit, 2)} - ${fmt(c.exShift, 2)} = ${fmt(c.zCrit - c.exShift, 2)}$ standard errors above that centre.`,
        c => md`Power is the share of a normal curve more than ${fmt(c.zCrit - c.exShift, 2)} above its centre: **${fmt(c.exUpper, 2)}**. (The far tail below −${fmt(c.zCrit, 2)} adds less than 0.001.)`,
        c => md`So $\beta = ${fmt(1 - c.exPower, 2)}$: about two such trials in three would miss this real effect.`,
      ],
      ask: md`Why does the real-effect curve sit further from zero when the groups are larger, although the effect itself is the same?`,
      options: c => [
        { text: 'The statistic is measured in standard errors, and the standard error shrinks as n grows, so the same difference is more standard errors from zero', correct: true, why: md`The difference in means stays where it is. Its yardstick, the standard error, shrinks like $1/\sqrt{n}$, so in standard-error units the difference grows like $\sqrt{n}$.` },
        { text: 'More data makes the drug effect larger', misconception: 'more-data-bigger-effect', why: md`The true difference in means, and $d$, do not depend on how many people you measure. Only the precision of the estimate does.` },
        { text: 'A larger sample lowers α, which moves the threshold', misconception: 'slip', why: md`$\alpha$ is chosen by you and the threshold stays at ±${fmt(c.zCrit, 2)}. It is the real-effect curve that moves.` },
      ],
    },
    {
      kind: 'numeric', phase: 'practice', id: 'effect-size-d', support: true,
      title: 'Your turn: the effect size',
      body: c => md`
Fertilised plots yield on average ${c.prDiff} kg more than unfertilised ones. Within each group, yields have a standard deviation of ${c.prSd} kg.

$$d = \frac{\text{difference in means}}{\text{standard deviation}}$$

What is the standardised effect size $d$?`,
      answer: c => ({ value: c.prD, tol: 0.006 }),
      digits: 2,
      hints: [c => md`Divide ${c.prDiff} by ${c.prSd}.`],
      feedback: {
        right: c => md`$${c.prDiff} / ${c.prSd} = ${fmt(c.prD, 2)}$: the groups differ by a quarter of a standard deviation. Their distributions overlap heavily, so single plots cannot tell them apart. Only means of many plots can.`,
        wrong: c => md`$d$ is the difference in means divided by the standard deviation: $${c.prDiff} / ${c.prSd}$.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'which-error',
      title: 'Name the error',
      body: md`
A new drug truly lowers blood pressure. A trial compares it with a placebo, the difference does not reach significance, and the drug is reported as "not shown to work".

Which error, if any, did the test make?`,
      options: [
        { text: 'A type I error', misconception: 'slip', why: md`A type I error is a false positive: calling an effect that is not there. Here something real was missed.` },
        { text: 'A type II error', correct: true, why: md`A real effect that the test failed to detect is a false negative, a type II error. Its probability is $\beta$, and power is $1 - \beta$.` },
        { text: 'No error: a result that is not significant means the drug does nothing', misconception: 'nonsig-means-no-effect', why: md`A non-significant result does not show absence of an effect. The test may simply have been unable to see it.` },
      ],
      hints: [md`Type I: false alarm. Type II: miss.`],
    },
    {
      kind: 'interact', phase: 'practice', id: 'n-for-80-power',
      title: 'Buy power with sample size',
      body: c => md`
A common planning target is 80% power. Two group means are compared, the assumed effect is $d = ${c.d0}$, and the test is two-sided at $\alpha = ${c.alpha}$, so the threshold is fixed at ±${fmt(c.zCrit, 2)}.

**Find the smallest number per group that gives at least 80% power.**`,
      widget: c => c.nWidget,
      check: (c, w) => (w.n === c.n80 ? true : { ok: false, msg: w.power < 0.8 ? md`Power at ${w.n} per group is ${fmt(w.power, 3)}: below 0.80. Add samples.` : md`Power at ${w.n} per group is ${fmt(w.power, 3)}, which is enough, but a smaller group already reaches 0.80.` }),
      solution: c => ({ n: c.n80 }),
      hints: [md`Move the slider until the power in the readout first reaches 0.800. The arrow keys move it one step at a time.`, md`It is between 60 and 70.`],
      feedback: {
        right: c => md`
**${c.n80} per group**, ${2 * c.n80} in all, for an effect of half a standard deviation (power ${fmt(c.pAt80, 3)}; with ${c.n80 - 1} it is ${fmt(c.pBelow80, 3)}).

This uses the normal approximation. A t test, which also has to estimate the standard deviation from the data, needs slightly more.`,
        wrong: md`Use the readout: you want the smallest group size whose power is at least 0.800.`,
      },
    },
    {
      kind: 'numeric', phase: 'practice', id: 'half-effect-factor',
      title: 'Half the effect',
      body: c => md`
For two group means, power depends on the effect size $d$ and the group size $n$ only through $d\sqrt{n/2}$. An effect of $d = ${c.d0}$ needs ${c.n80} per group for 80% power.

Suppose the true effect is **half as large**, $d = ${c.d0 / 2}$. By what factor must the group size grow to keep 80% power?`,
      answer: c => ({ value: c.factor, tol: 0.15 }),
      digits: 0,
      hints: [md`To keep $d\sqrt{n/2}$ the same when $d$ halves, $\sqrt{n}$ must double.`],
      feedback: {
        right: c => md`**${c.factor} times**: ${c.n80half} per group instead of ${c.n80}. If $d$ halves, $\sqrt{n}$ must double, so $n$ quadruples. Small effects are expensive, and a study sized for a large effect says very little about a small one.`,
        wrong: c => md`Sample size enters through $\sqrt{n}$. Halving $d$ needs $\sqrt{n}$ to double, so $n$ must grow ${c.factor} times (to ${c.n80half} per group), not 2 times.`,
      },
    },
    {
      kind: 'predict', phase: 'practice',
      title: 'The lucky few',
      body: c => md`
A real effect of $d = ${c.trueD}$ is studied with only ${c.small.n} per group. Power is about ${pct(c.small.theory)}, so most such studies find nothing. A few get lucky and reach $p < ${c.alpha}$.

Look only at those lucky, significant studies. What do their **estimates** of the effect average?`,
      options: c => [
        { text: `About ${c.trueD}: the estimate is unbiased`, misconception: 'significant-estimate-unbiased', why: md`The estimate is unbiased over *all* studies. Keeping only the significant ones is a selection, and selection changes the average.` },
        { text: `Much more than ${c.trueD}`, correct: true, why: md`To be significant with so little data, the estimate has to be large. Only studies where noise happened to push the estimate up make the cut.` },
        { text: `Less than ${c.trueD}`, why: md`Significance selects for large estimates, not small ones.` },
      ],
      reveal: c => md`
In a simulation of ${c.reps.toLocaleString('en-US')} such studies, ${c.small.nSig.toLocaleString('en-US')} were significant, and their estimates averaged **${fmt(c.small.meanSig, 2)}**: ${fmt(c.small.exag, 1)} times the true effect.

It could not be otherwise. With ${c.small.n} per group the standard error is ${fmt(c.small.se, 2)}, so an estimate must exceed ${fmt(c.zCrit, 2)} × ${fmt(c.small.se, 2)} = ${fmt(c.small.minSig, 2)} in size to be significant at all: at least ${fmt(c.small.minSig / c.trueD, 1)} times the true effect. This is the **winner's curse**.`,
    },
    {
      kind: 'interact', phase: 'practice', id: 'winners-curse-n',
      title: 'When does the curse fade?',
      body: c => md`
Each bar counts simulated studies of the same true effect, $d = ${c.trueD}$, tested two-sided at $\alpha = ${c.alpha}$. The pale bars are all ${c.reps.toLocaleString('en-US')} studies. The solid bars are the ones that reached significance.

**Find the smallest sample size at which the significant studies overestimate the effect by less than ${pct(c.exagLimit - 1)} on average.**`,
      widget: c => c.curseWidget,
      check: (c, w) => (w.size === c.nOK ? true : { ok: false, msg: w.exag >= c.exagLimit ? md`At ${w.size} per group the significant studies average ${fmt(w.exag, 2)} times the true effect. Aim for less than ${c.exagLimit}.` : md`At ${w.size} per group the overestimate is small enough, but a smaller sample size already gets below ${c.exagLimit}.` }),
      solution: c => ({ size: c.nOK }),
      hints: [md`Step through the sample sizes and read the last sentence under the plot.`],
      feedback: {
        right: (c, w) => md`
At ${w.size} per group power is ${pct(w.power)}, most studies are significant, and selecting on significance barely distorts the average (${fmt(w.exag, 2)} times the truth).

The overestimate is a property of **low power**, not of the effect. When only the lucky studies pass, the passing estimates are inflated. A surprising result from a small study should be expected to shrink on replication.`,
        wrong: c => md`Choose the smallest sample size whose readout shows less than ${c.exagLimit} times the true effect.`,
      },
    },
    {
      kind: 'choice', phase: 'transfer', id: 'tiny-study-nonsig',
      title: 'Three mice per group',
      body: c => md`
A pilot experiment compares a diet with a control in **${c.tiny.n} mice per group**. The treated mice weigh less on average, but the test gives $p = ${c.tiny.p}$. The team has to decide what to write.

Which is the best reading?`,
      options: c => [
        { text: 'The diet has no effect on weight', misconception: 'nonsig-means-no-effect', why: md`That would be accepting the null. With ${c.tiny.n} per group the test could miss even a strong effect, so a non-significant result says little.` },
        { text: 'The test had little power, so this result cannot tell an effect from no effect', correct: true, why: md`By this lesson's formula, with two groups of ${c.tiny.n} even a difference of one full standard deviation is detected only ${pct(c.power3)} of the time (normal approximation; a t test does worse). Ask what a test could have detected before asking what it found.` },
        { text: `There is an ${pct(1 - c.tiny.p)} probability that the diet works`, misconception: 'one-minus-p-is-prob-real', why: md`$1 - p$ is not the probability that an effect is real. A p-value is computed assuming there is no effect.` },
        { text: 'Compute the power from the observed difference: if it is low, the effect is real but was missed', misconception: 'power-posthoc', why: md`Power computed from the observed effect is just the p-value restated: a non-significant result always gives low "observed power". Power is meaningful for an effect size assumed in advance.` },
      ],
      hints: [c => md`Ask what the test could have detected with ${c.tiny.n} per group, before asking what it found.`],
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-power',
      title: 'From memory',
      body: md`Without looking back: name the two errors a test can make and their rates, say what power is and what it depends on, and say what goes wrong with the significant results of low-powered studies.`,
      model: md`
A **type I error** is calling an effect that is not there; when the null is true it happens with probability $\alpha$. A **type II error** is missing a real effect, with probability $\beta$. **Power** is $1 - \beta$: the probability of reaching significance for an effect of an assumed size.

Power rises with the standardised effect size $d$ (difference in means over the standard deviation), with sample size and with $\alpha$; halving $d$ needs four times the sample. With low power, a non-significant result says little, and the results that do reach significance overestimate the effect (the winner's curse).`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: c => md`
- **Type I error**: calling an effect that is not there (rate $\alpha$ when the null is true). **Type II error**: missing one that is (rate $\beta$).
- **Power** $= 1 - \beta$, for an assumed effect size. It rises with effect size, sample size and $\alpha$, and falls with noise.
- The **standardised effect size** $d$ is the difference in means in units of the standard deviation. Halving $d$ quadruples the sample size needed (${c.n80} to ${c.n80half} per group for 80% power).
- A non-significant result from a low-powered test is not evidence of no effect.
- Significant results from low-powered studies overestimate: at ${pct(c.small.theory)} power the significant estimates averaged ${fmt(c.small.exag, 1)} times the truth. This is the **winner's curse**.

Next: instead of a yes/no decision, report a range of plausible values for the effect, a confidence interval.`,
    },
  ],
};
