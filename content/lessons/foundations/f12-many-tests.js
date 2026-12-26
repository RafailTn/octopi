import { md, fmt, pct } from '../../../app/runtime/md.js';

export default {
  id: 'f12-many-tests',
  title: 'Many tests at once',
  track: 'foundations',
  minutes: 15,
  question: 'One test at 5% carries a risk you chose. What happens to that risk across hundreds of tests, and what can be promised about the whole list of results?',
  summary: 'Predict how many false positives a batch of tests produces, and tell apart the two error rates used to control them: family-wise error rate and false discovery rate.',
  prereqs: ['f08-pvalue', 'f09-power'],
  sources: [{ text: 'Foundations: multiple testing, the Bonferroni correction and the Benjamini-Hochberg procedure (Benjamini and Hochberg, 1995). All p-values in this lesson are simulated with a fixed seed from a stated mixture of true nulls and real effects.' }],
  misconceptions: {
    'null-p-near-one': 'Expecting p-values to pile up near 1 (or near 0.5) when the null is true',
    'alpha-per-test-is-family': 'Thinking a 5% level per test keeps the whole batch at 5%',
    'correction-is-free': 'Thinking a multiple-testing correction costs no power',
    'bh-each-own-line': 'Calling only the p-values that fall below their own point on the Benjamini-Hochberg line',
  },

  setup({ E }) {
    const N = E.dist.normal();
    const alpha = 0.05;
    const pOfZ = z => 2 * (1 - N.cdf(Math.abs(z)));
    const powerAt = (delta, a) => { const z = N.quantile(1 - a / 2); return 1 - N.cdf(z - delta) + N.cdf(-z - delta); };

    // --- One experiment with no real effect: two groups of 10 from the same distribution, z test.
    const nPer = 10, seDiff = Math.sqrt(2 / nPer);
    const nullDraw = rng => {
      let a = 0, b = 0;
      for (let i = 0; i < nPer; i++) { a += rng.normal(); b += rng.normal(); }
      return pOfZ((a / nPer - b / nPer) / seDiff);
    };
    const nullWidget = (n0 = 0) => ({
      type: 'sim',
      params: {
        n0,
        draw: nullDraw, seed: 12, x: [0, 1], bins: 20,
        statLabel: 'p-value of one experiment in which nothing is going on',
        reference: () => () => 1,
        tail: () => ({ from: alpha, dir: 'le', label: `p-values at or below ${alpha}` }),
        batches: [1, 100, 1000],
      },
    });
    // seeded check of uniformity
    const gU = new E.RNG('f12-uniform'), RU = 20000;
    const pu = Array.from({ length: RU }, () => nullDraw(gU));
    const uniformCheck = [0.01, 0.05, 0.2, 0.5, 0.9].map(t => ({ t, share: pu.filter(p => p <= t).length / RU }));

    // --- Family-wise arithmetic.
    const m1 = 20;
    const fwer = m => 1 - (1 - alpha) ** m;

    // --- Mixture of true nulls and real effects. Common random numbers, so that raising the
    // share of real effects only ever turns nulls into real effects.
    const delta = 3;                         // a real effect shifts the test statistic by 3 standard errors
    const mOptions = [200, 1000, 5000], mDefault = 1000, BINS = 20;
    const base = Object.fromEntries(mOptions.map(m => {
      const g = new E.RNG(`f12-mix-${m}`);
      return [m, Array.from({ length: m }, () => ({ u: g.uniform(), z: g.normal() }))];
    }));
    const mix = (m, share) => {
      const nulls = new Array(BINS).fill(0), reals = new Array(BINS).fill(0);
      let nReal = 0, falseCalls = 0, trueCalls = 0;
      for (const t of base[m]) {
        const real = t.u < share, p = pOfZ(t.z + (real ? delta : 0));
        const b = Math.min(BINS - 1, Math.floor(p * BINS));
        if (real) { reals[b]++; nReal++; if (p < alpha) trueCalls++; } else { nulls[b]++; if (p < alpha) falseCalls++; }
      }
      const calls = falseCalls + trueCalls;
      return { nulls, reals, nReal, falseCalls, trueCalls, calls, fdp: calls ? falseCalls / calls : 0 };
    };
    const centers = Array.from({ length: BINS }, (_, i) => (i + 0.5) / BINS);
    const mixWidget = (share0 = 0) => ({
      type: 'fnplot',
      params: {
        height: 320,
        controls: [
          { id: 'm', label: 'number of tests', options: mOptions, value: mDefault },
          { id: 'share', label: 'share with a real effect', min: 0, max: 0.5, step: 0.05, value: share0 },
        ],
        view: s => {
          const o = mix(s.m, s.share);
          const total = o.nulls.map((v, i) => v + o.reals[i]);
          const floor = (s.m * (1 - s.share)) / BINS;
          return {
            x: [0, 1], y: [0, Math.max(...total, floor * 2) * 1.12], xLabel: 'p-value', yLabel: 'tests',
            bars: [
              { xs: centers, hs: total, width: 1 / BINS, color: 0, label: 'real effects' },
              { xs: centers, hs: o.nulls, width: 1 / BINS, color: 1, label: 'true nulls' },
            ],
            hlines: [{ y: floor, dash: true, label: 'expected from true nulls' }],
            readout: md`${s.m} tests, ${o.nReal} with a real effect. **${o.calls}** have p < ${alpha}: ${o.trueCalls} real effects and ${o.falseCalls} true nulls. Share of these calls that are false: **${o.calls ? pct(o.fdp) : 'none called'}**.`,
            out: { fdp: o.calls ? o.fdp : 1, calls: o.calls, falseCalls: o.falseCalls, trueCalls: o.trueCalls },
          };
        },
      },
    });
    const fdpLimit = 0.3;
    const shares = Array.from({ length: 11 }, (_, i) => Math.round(i * 5) / 100);
    const shareOK = shares.find(sh => { const o = mix(mDefault, sh); return o.calls > 0 && o.fdp < fdpLimit; });
    const mix0 = mix(mDefault, 0), mixOK = mix(mDefault, shareOK);

    // --- A simulated family of 200 tests for the ranked plot: 180 true nulls, 20 real effects.
    const mSim = 200, nRealSim = 20;
    const gS = new E.RNG('f12-family');
    const truth = Array.from({ length: mSim }, (_, i) => i < nRealSim);
    const pSim = truth.map(real => pOfZ(gS.normal() + (real ? delta : 0)));
    const labels = truth.map((real, i) => (real ? `real effect ${i + 1}` : `true null ${i + 1 - nRealSim}`));
    const tally = keep => { const idx = pSim.map((p, i) => i).filter(i => keep(pSim[i])); return { calls: idx.length, false: idx.filter(i => !truth[i]).length }; };
    const raw = tally(p => p < alpha);
    const bonfThr = alpha / mSim;
    const bonf = tally(p => p <= bonfThr);
    const qShow = 0.1;
    const bhRes = E.tests.bhRejections(pSim, qShow);
    const bh = tally(p => bhRes.k > 0 && p <= bhRes.threshold);
    const tableWidget = (q0 = 0.02) => ({ type: 'ptable', params: { p: pSim, labels, q0, qMax: 0.5, zoom: 40, showBonferroni: true } });

    // --- Bonferroni and its cost, for a family of this size.
    const powerRaw = powerAt(delta, alpha), powerBonf = powerAt(delta, bonfThr);

    // --- Worked example: Benjamini-Hochberg by hand on five p-values.
    const exP = [0.004, 0.045, 0.05, 0.2, 0.6], exQ = 0.1, exM = exP.length;
    const exLine = exP.map((_, i) => ((i + 1) / exM) * exQ);
    const exPass = exP.map((p, i) => p <= exLine[i]);
    const exK = E.tests.bhRejections(exP, exQ).k;
    const exBonf = exP.filter(p => p <= exQ / exM).length;

    // --- Practice and transfer numbers.
    const m2 = 10;
    const tr = { calls: 40, q: 0.1 };

    return {
      alpha, nullWidget, uniformCheck, RU,
      m1, expected1: alpha * m1, fwer1: fwer(m1), m2, fwer2: fwer(m2), quiet2: (1 - alpha) ** m2,
      delta, mixWidget, fdpLimit, shareOK, mix0, mixOK, mDefault,
      expectedSim: alpha * mSim, fwerSim: fwer(mSim),
      powerRaw, powerBonf, zBonf: N.quantile(1 - bonfThr / 2),
      mSim, nRealSim, raw, bonf, bh, bhK: bhRes.k, bonfThr, qShow, tableWidget, pSim,
      exP, exQ, exM, exLine, exPass, exK, exBonf, exCut: (exK / exM) * exQ,
      tr, trFalse: tr.calls * tr.q,
    };
  },

  claims: [
    // null p-values are uniform: the share at or below t is t
    c => c.uniformCheck.every(o => Math.abs(o.share - o.t) < 0.012),
    c => c.expected1 === 1,
    c => Math.abs(c.fwer1 - 0.6415) < 1e-4 && Math.abs(c.fwer2 - 0.4013) < 1e-4,
    c => Math.abs(c.expectedSim - 10) < 1e-9 && c.fwerSim > 0.9999,
    c => Math.abs(c.bonfThr - 0.00025) < 1e-12,
    // with no real effects every call is false; about 5% of tests are called
    c => c.mix0.trueCalls === 0 && Math.abs(c.mix0.falseCalls / c.mDefault - c.alpha) < 0.02,
    c => c.shareOK === 0.15 && c.mixOK.fdp < c.fdpLimit,
    // power with and without Bonferroni
    c => Math.abs(c.powerRaw - 0.851) < 0.001,
    c => c.powerBonf > 0.2 && c.powerBonf < 0.3 && c.zBonf > 3.5 && c.zBonf < 3.8,
    // the simulated family: raw calls include false ones, Bonferroni loses real effects, BH sits between
    c => c.raw.false >= 3 && c.raw.calls - c.raw.false <= c.nRealSim,
    c => c.bonf.false === 0 && c.bonf.calls < c.bh.calls && c.bh.calls <= c.raw.calls,
    c => c.bh.calls === c.bhK && c.bh.calls - c.bh.false > c.bonf.calls,
    c => c.bonf.calls < c.nRealSim,
    c => E_bhAgrees(c),
    // the worked example: rank 2 misses its own line, rank 3 passes, so three are called; Bonferroni calls one
    c => c.exK === 3 && c.exBonf === 1 && c.exPass.join() === 'true,false,true,false,false',
    c => c.exP[1] > c.exLine[1] && c.exP[1] <= c.exCut && Math.abs(c.exCut - 0.06) < 1e-12,
    c => c.trFalse === 4,
    // the widget's counts at q = 0.10 are the ones quoted
    c => { const d = c.tableWidget(c.qShow).params; return d.q0 === c.qShow && d.p.length === c.mSim; },
  ],

  steps: [
    {
      kind: 'read', phase: 'hook',
      title: 'One test, then hundreds',
      body: c => md`
One test at $\alpha = ${c.alpha}$ carries a known risk: if nothing is going on, you call a false positive 5% of the time. That is a risk you chose.

Now a lab screens **${c.mSim} compounds** for an effect on cell growth, one test per compound, each at $\alpha = ${c.alpha}$ (simulated data). **${c.raw.calls}** compounds come out with $p < ${c.alpha}$.

How many of those ${c.raw.calls} are real? The 5% was a promise about **one** test. To see what happens when it is made ${c.mSim} times, start with what p-values look like when nothing is going on.`,
    },
    {
      kind: 'predict', phase: 'hook',
      title: 'P-values when nothing is going on',
      body: md`
Imagine 10,000 experiments in which **nothing is going on**: the null hypothesis is true in every one. Each experiment gives a p-value.

You draw a histogram of the 10,000 p-values, from 0 to 1. What does it look like?`,
      options: [
        { text: 'Piled up near 1, since nothing is going on', misconception: 'null-p-near-one', why: md`A natural guess, but a p-value is not a measure of how true the null is. Under the null, large p-values are no more common than small ones.` },
        { text: 'A bump around 0.5', misconception: 'null-p-near-one', why: md`Nothing favours the middle. Under the null, a p-value near 0.5 is exactly as likely as one near 0.9 or near 0.1.` },
        { text: 'Flat: every value between 0 and 1 is equally likely', correct: true, why: md`This follows from the definition: under the null, $p \le 0.05$ happens 5% of the time, $p \le 0.2$ happens 20% of the time, and so on for every cut-off. Only a flat distribution does that.` },
        { text: 'Piled up near 0', why: md`That is what real effects produce. With nothing going on, small p-values are rare.` },
      ],
      reveal: md`Check it in the next step by running such experiments.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'Run experiments with nothing in them',
      body: c => md`
Each press runs an experiment with no real effect (two groups of 10 drawn from the same distribution), tests the difference, and records the p-value. The dashed line is a flat distribution.

Run at least 2,000 experiments and watch the leftmost bar: the p-values at or below ${c.alpha}.`,
      widget: c => c.nullWidget(),
      goal: 'Run at least 2,000 null experiments.',
      done: (c, w) => w.n >= 2000,
      solution: { n: 3000 },
      feedback: {
        right: (c, w) => md`
Flat, apart from sampling wobble. Of ${w.n} experiments with nothing in them, **${w.tailCount}** gave $p \le ${c.alpha}$: a share of ${fmt(w.tailFrac, 3)}.

Those are false positives, and they are not a malfunction. A test at $\alpha = ${c.alpha}$ is *designed* to call 5% of true nulls. Run enough tests and that 5% becomes a crowd.`,
      },
    },
    {
      kind: 'read', phase: 'explore',
      title: 'Counting false positives',
      body: c => md`
When the null is true, the p-value is **uniformly distributed** between 0 and 1: the [[b:histogram of null p-values]] is flat, and [[a:the share at or below α]] is $\alpha$. (Exact for test statistics that vary continuously. Tests on small counts give p-values in steps, which tend to run a little large.)

So among $m$ tests whose nulls are all true:

$$\text{expected false positives} = \qa{\alpha} \times m$$

For ${c.m1} tests that is ${c.expected1}; for the ${c.mSim} compounds it would be ${fmt(c.expectedSim, 0)}. If the tests are also independent,

$$P(\text{at least one false positive}) = 1 - (1 - \alpha)^m$$

which is ${fmt(c.fwer1, 2)} for ${c.m1} tests and more than 0.9999 for ${c.mSim}.`,
      widget: c => c.nullWidget(3000),
    },
    {
      kind: 'interact', phase: 'explore', id: 'mixture-false-share',
      title: 'Nulls and real effects together',
      body: c => md`
Real batches are a mixture: some tests have a real effect, most do not. In this simulation each test's truth is known: real effects are stacked on top of the true nulls. Every test with $p < ${c.alpha}$ counts as a call.

With no real effects the histogram is flat and every call is false. Slide the share of real effects up and watch a spike grow at the left, on top of the flat floor.

**With ${c.mDefault} tests, find the smallest share of real effects at which fewer than ${pct(c.fdpLimit)} of the calls are false.**`,
      widget: c => c.mixWidget(),
      check: (c, w) => (w.calls > 0 && w.fdp < c.fdpLimit && w.share === c.shareOK && w.m === c.mDefault
        ? true
        : { ok: false, msg: w.m !== c.mDefault ? md`Keep the number of tests at ${c.mDefault} for this one.` : w.fdp >= c.fdpLimit ? md`At this share, ${pct(w.fdp)} of the calls are false. Raise the share of real effects.` : md`That works, but a smaller share already gets below ${pct(c.fdpLimit)}.` }),
      solution: c => ({ share: c.shareOK, m: c.mDefault }),
      hints: [md`Move the slider one step at a time and read the last sentence under the plot.`],
      feedback: {
        right: (c, w) => md`
At ${pct(w.share)} real effects: ${w.calls} calls, of which ${w.falseCalls} are true nulls (${pct(w.fdp)}).

The threshold never changed. Every test was held to $p < ${c.alpha}$ throughout, and the number of false calls changed little (${c.mix0.falseCalls} with no real effects at all). What changed is how many *true* calls they are diluted by. The same raw threshold can give a list that is almost all noise or almost all signal, depending on something you do not know in advance: how many real effects there are.`,
        wrong: md`Read the share of false calls under the plot, and look for the first slider position where it drops below the target.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'Two error rates for a family of tests',
      body: c => md`
A set of tests read together is a **family**. "Keeping errors under control" can mean two different things for a family.

- The **family-wise error rate** (FWER) is the probability of **at least one** false positive anywhere in the family.
- The **false discovery rate** (FDR) is the expected **share of false positives among the calls**:

$$\text{FDR} = \text{expected value of } \frac{\qb{\text{false calls}}}{\text{all calls}}$$

In the figure the calls are the leftmost bar: [[b:true nulls]] that slipped under the threshold, with [[a:real effects]] stacked on top. FWER asks whether the [[b:lower part]] of that bar is empty. FDR asks how large a share of the bar it is.

FWER is the stricter promise: one false call anywhere breaks it.`,
      widget: c => c.mixWidget(c.shareOK),
    },
    {
      kind: 'read', phase: 'name',
      title: 'One procedure for each',
      body: c => md`
The **Bonferroni correction** controls the FWER: with $m$ tests, call a result only if $p \le \alpha / m$. The chance of any false positive is then at most $\alpha$, whatever the dependence between tests.

The **Benjamini-Hochberg** procedure controls the FDR at a level $q$ you choose (for independent tests, and under some kinds of positive dependence):

1. Sort the p-values from smallest to largest.
2. Compare the $k$-th smallest with [[a:the line $\frac{k}{m} q$]].
3. Find the **largest** $k$ whose p-value is on or below the line, and call the $k$ smallest.

The figure shows the ${c.mSim} compounds, smallest p-values first, at $q = ${fmt(c.qShow, 2)}$. The dotted line is the Bonferroni threshold: flat and very low. [[a:The Benjamini-Hochberg line]] rises with the rank, so a cluster of small p-values earns a more generous cut-off.`,
      widget: c => c.tableWidget(c.qShow),
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example: Benjamini-Hochberg by hand',
      body: c => md`Five tests give the p-values **${c.exP.join(', ')}**. Which are called by the Benjamini-Hochberg procedure at $q = ${c.exQ}$?`,
      lines: [
        c => md`Sort them (they already are): ranks $k = 1$ to ${c.exM}, with $m = ${c.exM}$.`,
        c => md`The line $\frac{k}{m} q$ at each rank: ${c.exLine.map(v => fmt(v, 2)).join(', ')}.`,
        c => md`Compare rank by rank: ${c.exP.map((p, i) => `$${p} ${c.exPass[i] ? '\\le' : '>'} ${fmt(c.exLine[i], 2)}$`).join('; ')}. Ranks ${c.exPass.map((ok, i) => (ok ? i + 1 : null)).filter(Boolean).join(' and ')} are on or below the line.`,
        c => md`The largest such rank is ${c.exK}, so the ${c.exK} smallest p-values are called: ${c.exP.slice(0, c.exK).join(', ')}.`,
        c => md`For comparison, Bonferroni at the same level uses $${c.exQ} / ${c.exM} = ${fmt(c.exQ / c.exM, 2)}$ for every test and calls only ${c.exBonf}.`,
      ],
      ask: c => md`The second p-value, ${c.exP[1]}, is above its own point on the line (${fmt(c.exLine[1], 2)}). Why is it called anyway?`,
      options: c => [
        { text: `The procedure finds the largest rank that passes (rank ${c.exK}) and calls everything up to it; the cut-off that applies to all of them is ${fmt(c.exCut, 2)}`, correct: true, why: c => md`Once ${c.exK} calls are justified, every p-value up to that rank is called. Refusing rank 2 while calling the larger p-value at rank 3 would make no sense.` },
        { text: 'It should not be: each p-value has to be below its own point on the line', misconception: 'bh-each-own-line', why: md`The rule is "largest rank on or below the line, then everything before it", not a rank-by-rank filter.` },
        { text: 'Because it is below 0.05, and raw significance overrides the procedure', misconception: 'alpha-per-test-is-family', why: md`The raw 0.05 threshold plays no part in the procedure. At a smaller $q$ this p-value would not be called.` },
      ],
    },
    {
      kind: 'numeric', phase: 'practice', id: 'any-false-positive', support: true,
      title: 'Your turn: at least one false alarm',
      body: c => md`
You run ${c.m2} independent tests, each at $\alpha = ${c.alpha}$. Suppose the null is true in all ${c.m2}. A single test avoids a false positive with probability ${1 - c.alpha}, so all ${c.m2} stay quiet with probability $${1 - c.alpha}^{${c.m2}} = ${fmt(c.quiet2, 3)}$.

$$P(\text{at least one false positive}) = 1 - (1 - \alpha)^m$$

What is the probability of **at least one** false positive among the ${c.m2}?`,
      answer: c => ({ value: c.fwer2, tol: 0.006 }),
      digits: 2,
      hints: [c => md`Subtract ${fmt(c.quiet2, 3)} from 1.`],
      feedback: {
        right: c => md`$1 - ${fmt(c.quiet2, 3)} = ${fmt(c.fwer2, 3)}$. With only ${c.m2} tests of nothing, the chance of "finding" something is already about ${pct(c.fwer2)}, not 5%.`,
        wrong: c => md`The chance that all ${c.m2} tests stay quiet is ${fmt(c.quiet2, 3)}. Subtract that from 1.`,
      },
    },
    {
      kind: 'numeric', phase: 'practice', id: 'bonferroni-threshold',
      title: 'A Bonferroni threshold',
      body: c => md`
A screen runs ${c.mSim} tests and wants a family-wise error rate of at most ${c.alpha}.

What p-value threshold does the Bonferroni correction give each test?`,
      answer: c => ({ value: c.bonfThr, rel: 0.04 }),
      digits: 5,
      hints: [md`Divide $\alpha$ by the number of tests.`, c => md`$${c.alpha} / ${c.mSim}$`],
      feedback: {
        right: c => md`$${c.alpha} / ${c.mSim} = ${fmt(c.bonfThr, 5)}$. A result has to be ${c.mSim} times more surprising than usual to be called.`,
        wrong: c => md`The Bonferroni threshold is $\alpha / m = ${c.alpha} / ${c.mSim}$.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'bonferroni-power-cost',
      title: 'What the protection costs',
      body: c => md`
A real effect shifts a test statistic by ${c.delta} standard errors. Tested alone at $\alpha = ${c.alpha}$ (two-sided), it is detected with power ${pct(c.powerRaw)}.

Now it is one of ${c.mSim} tests under the Bonferroni correction, so its threshold is $p \le ${fmt(c.bonfThr, 5)}$. What is its power?`,
      options: c => [
        { text: `Still about ${pct(c.powerRaw)}: the effect has not changed`, misconception: 'correction-is-free', why: md`The effect is the same, but the bar it must clear is much higher. Power depends on $\alpha$ as well as on the effect.` },
        { text: 'A little lower, around 75%', misconception: 'correction-is-free', why: md`The drop is much larger than that. The threshold on the test statistic moves from about 2 standard errors to ${fmt(c.zBonf, 2)}.` },
        { text: `Much lower, around ${pct(c.powerBonf)}`, correct: true, why: md`The threshold on the test statistic moves to ${fmt(c.zBonf, 2)} standard errors, beyond the ${c.delta} where this effect is centred, so it is missed more often than found. A stricter $\alpha$ buys fewer false positives with more false negatives.` },
      ],
      hints: [c => md`Power depends on the threshold as well as on the effect. Where does the new threshold sit relative to ${c.delta} standard errors?`],
    },
    {
      kind: 'interact', phase: 'practice', id: 'bh-at-q10',
      title: 'Three rules, one family',
      body: c => md`
A simulated family of ${c.mSim} tests: ${c.mSim - c.nRealSim} true nulls and ${c.nRealSim} real effects. The p-values are sorted from smallest to largest (hover a point to see its truth). The dotted line is the Bonferroni threshold for $\alpha = ${c.alpha}$, the dashed line is the raw ${c.alpha}, and the sloping line is the Benjamini-Hochberg line.

**Set the FDR level $q$ to 0.10** and compare the three counts under the plot.`,
      widget: c => c.tableWidget(),
      check: (c, w) => (Math.abs(w.q - c.qShow) < 0.005 ? true : { ok: false, msg: `q is ${w.q.toFixed(2)}, and the procedure calls ${w.rejections}. Set q to 0.10.` }),
      solution: c => ({ q: c.qShow }),
      hints: [md`Use the slider labelled "FDR level q".`],
      feedback: {
        right: c => md`
Because this is a simulation, the calls can be checked against the truth:

- **Raw $p < ${c.alpha}$:** ${c.raw.calls} calls, ${c.raw.false} of them false.
- **Bonferroni:** ${c.bonf.calls} calls, ${c.bonf.false} false. Safe, but it finds only ${c.bonf.calls - c.bonf.false} of the ${c.nRealSim} real effects.
- **Benjamini-Hochberg at $q = ${fmt(c.qShow, 2)}$:** ${c.bh.calls} calls, ${c.bh.false} false.

The $q$ is a promise about the average over many such families, not about this one list: here the false share happens to be ${pct(c.bh.false / c.bh.calls)}.`,
        wrong: md`Move the slider labelled "FDR level q" to 0.10.`,
      },
    },
    {
      kind: 'choice', phase: 'transfer', id: 'fdr-promise',
      title: 'Read the methods section',
      body: c => md`
A genetics paper tests thousands of variants and reports: "We controlled the false discovery rate at ${pct(c.tr.q)} and found ${c.tr.calls} associations."

What does that promise about the ${c.tr.calls} associations?`,
      options: c => [
        { text: `On average over such studies, at most ${pct(c.tr.q)} of the reported associations are false: about ${c.trFalse} of ${c.tr.calls}`, correct: true, why: md`The false discovery rate is the expected share of false positives among the calls. It allows some false calls, which is why it keeps more power than a family-wise guarantee. The actual number in this one list may be more or fewer than ${c.trFalse}.` },
        { text: `The probability that even one of the ${c.tr.calls} is false is at most ${pct(c.tr.q)}`, misconception: 'fdr-is-fwer', why: md`That describes the family-wise error rate, a much stricter guarantee. Under FDR control at ${pct(c.tr.q)}, a list of ${c.tr.calls} is expected to contain a few false calls.` },
        { text: `Each association, taken singly, has a ${pct(c.tr.q)} chance of being false`, misconception: 'q-is-prob-false', why: md`The rate describes the list as a whole. The association with the smallest p-value is far less likely to be false than the one that only just made the list.` },
        { text: `Each variant was tested at a significance level of ${pct(c.tr.q)}`, misconception: 'alpha-per-test-is-family', why: md`That would be uncorrected testing. Across thousands of true nulls it would produce hundreds of false positives.` },
      ],
      hints: [md`"Family-wise" asks whether there is any false call at all. "False discovery" asks about the share of false calls.`],
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-many-tests',
      title: 'From memory',
      body: md`Without looking back: what do p-values look like when every null is true, and how many false positives does that give among $m$ tests? Define the two error rates for a family of tests, and name the procedure that controls each.`,
      model: md`
When the null is true, a p-value is uniform between 0 and 1, so about $\alpha m$ of $m$ true nulls fall below $\alpha$, and for independent tests the chance of at least one false positive is $1 - (1 - \alpha)^m$.

The **family-wise error rate** is the probability of at least one false positive in the family; the Bonferroni correction ($p \le \alpha/m$) controls it, at a large cost in power. The **false discovery rate** is the expected share of false positives among the calls; the Benjamini-Hochberg procedure controls it by comparing the $k$-th smallest p-value with $(k/m)q$ and calling everything up to the largest rank that passes. An FDR of $q$ is not the chance that any call is false, nor the chance that one particular call is false.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: c => md`
- When the null is true, a p-value is **uniform** between 0 and 1 (exactly so for continuous test statistics). Among $m$ true nulls, about $\alpha m$ fall below $\alpha$.
- For independent tests the chance of at least one false positive is $1 - (1 - \alpha)^m$: ${fmt(c.fwer1, 2)} for ${c.m1} tests.
- A mixture of nulls and real effects shows as a **spike near zero on a flat floor**. What share of the calls is false depends on how many real effects there are.
- **FWER**: probability of any false positive. **Bonferroni** ($p \le \alpha/m$) controls it, at a large cost in power (${pct(c.powerRaw)} down to ${pct(c.powerBonf)} in the example).
- **FDR**: expected share of false positives among the calls. **Benjamini-Hochberg** controls it and keeps more power: for the ${c.mSim} compounds, ${c.bh.calls} calls against Bonferroni's ${c.bonf.calls}.

This ends the Foundations track. The modelling track starts again from probability and builds models whose answers are distributions, not yes/no calls.`,
    },
  ],
};

// The widget's BH count at q = 0.10 must equal the count used in the feedback text.
function E_bhAgrees(c) {
  const sorted = c.pSim.slice().sort((a, b) => a - b);
  let k = 0;
  sorted.forEach((p, i) => { if (p <= ((i + 1) / sorted.length) * c.qShow) k = i + 1; });
  return k === c.bhK;
}
