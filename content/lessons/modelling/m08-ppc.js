import { md, fmt, pct } from '../../../app/runtime/md.js';

export default {
  id: 'm08-ppc',
  title: 'Posterior predictive checks',
  track: 'modelling',
  minutes: 13,
  question: 'A fitted model gives you a posterior. How do you turn it into predictions, and how do you use those predictions to find out where the model is wrong?',
  summary: 'Simulate data from a fitted model with both sampling variation and parameter uncertainty, and use the simulations to check features of the data the model was not fitted to.',
  prereqs: ['m07-loss'],
  sources: [{ book: 'sr', chapter: 3, section: '3.3' }, { note: '03 - Sampling the Imaginary' }],
  misconceptions: {
    'plug-in-prediction': 'Predicting from a single best parameter value as if it were known exactly',
    'fit-check-is-validation': 'Taking a model that reproduces the summary it was fitted to as a model whose assumptions hold',
    'check-is-test': 'Treating a posterior predictive check as a pass or fail test of the model',
  },

  setup({ E }) {
    const S = E.summary;
    const observed = 'WLWWWLWLW'.split('');
    const N = observed.length, nW = observed.filter(t => t === 'W').length;
    const switchesOf = seq => seq.reduce((a, t, i) => a + (i > 0 && t !== seq[i - 1] ? 1 : 0), 0);
    const runOf = seq => { let best = 1, cur = 1; for (let i = 1; i < seq.length; i++) { cur = seq[i] === seq[i - 1] ? cur + 1 : 1; if (cur > best) best = cur; } return best; };
    const obsSwitches = switchesOf(observed), obsRun = runOf(observed);

    // Posterior for p (flat prior), and samples from it.
    const g = E.bayes.grid({ n: 1000, likelihood: p => E.dist.binomial(N, p).pdf(nW) });
    const draws = E.bayes.sampleGrid(g, 10000, 'm08-posterior');
    const pMean = E.bayes.gridMean(g);

    // Predictions for 9 new tosses: one fixed p, or p drawn from the posterior.
    const FIXED = 'one fixed p (the posterior mean)', POST = 'p drawn from the posterior';
    const fixedDist = E.dist.binomial(N, pMean);
    const predDist = E.dist.betaBinomial(N, nW + 1, N - nW + 1);     // exact posterior predictive for this model
    const sdFixed = Math.sqrt(fixedDist.variance), sdPred = Math.sqrt(predDist.variance);
    const drawCount = (rng, s) => rng.binomial(N, s.source === FIXED ? pMean : draws[rng.int(draws.length)]);
    const reference = s => (s.source === FIXED ? k => fixedDist.pdf(k) : k => predDist.pdf(k));
    // Check the simulation route against the exact predictive distribution.
    const r1 = new E.RNG('m08-check'), simCounts = new Array(N + 1).fill(0), reps = 20000;
    for (let i = 0; i < reps; i++) simCounts[drawCount(r1, { source: POST })]++;
    const predGap = Math.max(...simCounts.map((v, k) => Math.abs(v / reps - predDist.pdf(k))));
    const tail = (d, lo, hi) => { let a = 0; for (let k = 0; k <= N; k++) if (k <= lo || k >= hi) a += d.pdf(k); return a; };
    const extremeFixed = tail(fixedDist, 2, 9), extremePred = tail(predDist, 2, 9);

    // A posterior with two possible values, small enough to average over by hand.
    const mix = (post, f) => post.p.reduce((s, p, i) => s + post.w[i] * f(p), 0);
    const ex = { p: [0.5, 0.9], w: [0.4, 0.6] }, pr = { p: [0.2, 0.8], w: [0.5, 0.5] };
    const bothW = p => p * p, noW = p => (1 - p) ** 2;
    ex.each = ex.p.map(bothW); ex.mean = mix(ex, p => p); ex.pred = mix(ex, bothW); ex.plug = bothW(ex.mean);
    pr.each = pr.p.map(noW); pr.mean = mix(pr, p => p); pr.pred = mix(pr, noW); pr.plug = noW(pr.mean);

    // Whole sequences, to look at features other than the count.
    const simSeq = rng => { const p = draws[rng.int(draws.length)]; return Array.from({ length: N }, () => (rng.uniform() < p ? 'W' : 'L')); };
    const stats = { 'number of W': seq => seq.filter(t => t === 'W').length, 'longest run': runOf, 'number of switches': switchesOf };
    const obsStat = { 'number of W': nW, 'longest run': obsRun, 'number of switches': obsSwitches };
    const drawSeq = (rng, s) => { const seq = simSeq(rng); return { stat: stats[s.stat](seq), sample: seq }; };
    const r2 = new E.RNG('m08-sequences'), sw = [], runs = [], ws = [];
    for (let i = 0; i < 10000; i++) { const seq = simSeq(r2); sw.push(switchesOf(seq)); runs.push(runOf(seq)); ws.push(stats['number of W'](seq)); }
    const share = (xs, f) => xs.filter(f).length / xs.length;
    const pSwitchGe = share(sw, v => v >= obsSwitches), meanSwitch = S.mean(sw);
    const pRunGe = share(runs, v => v >= obsRun), pRunLe = share(runs, v => v <= obsRun);
    const pWGe = share(ws, v => v >= nW), pWLe = share(ws, v => v <= nW);

    // Transfer: simulated daily counts with more empty days than one constant rate produces.
    // Truth used to simulate: a quarter of days are empty whatever happens, the others are Poisson(3).
    const zi = (() => {
      const days = 60, r = new E.RNG('m08-emails');
      const y = Array.from({ length: days }, () => (r.uniform() < 0.25 ? 0 : r.poisson(3)));
      const total = S.sum(y), zeros = y.filter(v => v === 0).length;
      // Model: y ~ Poisson(lambda), lambda ~ Exponential(0.2). The posterior is Gamma(1 + total, 0.2 + days).
      const shape = 1 + total, rate = 0.2 + days, nRep = 4000, rr = new E.RNG('m08-emails-ppc');
      const repZeros = [], repMeans = [];
      for (let i = 0; i < nRep; i++) {
        const lam = rr.gamma(shape, rate);
        let z = 0, s = 0;
        for (let d = 0; d < days; d++) { const v = rr.poisson(lam); s += v; if (v === 0) z++; }
        repZeros.push(z); repMeans.push(s / days);
      }
      return {
        days, mean: total / days, zeros, nRep, lamMean: shape / rate,
        meanZeros: S.mean(repZeros), nGe: repZeros.filter(z => z >= zeros).length,
        meanLo: share(repMeans, m => m <= total / days), meanOfMeans: S.mean(repMeans),
      };
    })();

    return { observed, N, nW, obsSwitches, obsRun, pMean, FIXED, POST, sdFixed, sdPred, drawCount, reference, predGap, extremeFixed, extremePred,
      ex, pr, zi,
      statNames: Object.keys(stats), obsStat, drawSeq, pSwitchGe, meanSwitch, pRunGe, pRunLe, pWGe, pWLe, pred6: predDist.pdf(6), predMode: S.argmax(Array.from({ length: N + 1 }, (_, k) => predDist.pdf(k))) };
  },

  claims: [
    c => c.nW === 6 && c.obsSwitches === 6 && c.obsRun === 3,                    // as in the note
    c => Math.abs(c.pMean - 7 / 11) < 0.001,
    c => c.sdPred > 1.25 * c.sdFixed,                                            // parameter uncertainty widens predictions
    c => Math.abs(c.sdFixed - 1.44) < 0.01 && Math.abs(c.sdPred - 1.86) < 0.01,
    c => c.predGap < 0.01,                                                       // simulation matches the exact predictive
    c => c.extremePred > 2 * c.extremeFixed,
    c => c.pWGe > 0.4 && c.pWLe > 0.4,                                           // the observed count is central
    c => c.pRunGe > 0.3 && c.pRunLe > 0.3,                                       // so is the longest run
    c => c.pSwitchGe > 0.05 && c.pSwitchGe < 0.15,                               // switches: towards the upper tail
    c => c.meanSwitch < 4,
    c => c.predMode === 6 && Math.abs(c.pred6 - 0.2) < 0.005,
    c => Math.abs(c.ex.mean - 0.74) < 1e-12 && Math.abs(c.ex.pred - 0.586) < 1e-12 && Math.abs(c.ex.plug - 0.5476) < 1e-12,
    c => Math.abs(c.pr.mean - 0.5) < 1e-12 && Math.abs(c.pr.pred - 0.34) < 1e-12 && Math.abs(c.pr.plug - 0.25) < 1e-12,
    c => c.zi.zeros >= 2 * c.zi.meanZeros && c.zi.nGe / c.zi.nRep < 0.01,        // far more empty days than the model simulates
    c => c.zi.meanLo > 0.25 && c.zi.meanLo < 0.75 && Math.abs(c.zi.meanOfMeans - c.zi.mean) < 0.1,   // while the mean is reproduced
  ],

  steps: [
    {
      kind: 'read', phase: 'hook',
      title: 'A model can make data',
      body: c => md`
The globe was tossed 9 times and landed **${c.observed.join(' ')}**: ${c.nW} waters. With a flat prior, the posterior for the share of water $p$ has mean ${fmt(c.pMean, 2)}.

So far the model ran in one direction: data in, posterior out. It also runs the other way. Its story (a fixed share of water $p$, independent tosses) is a recipe for producing data, so given a value of $p$ you can **simulate** tosses.

Simulated data let you predict future observations, and they let you check the model: does it produce data that look like the data it was given?`,
    },
    {
      kind: 'predict', phase: 'hook',
      title: 'Two ways to predict',
      body: c => md`
After ${c.nW} W in ${c.N} tosses the posterior for $p$ has mean ${fmt(c.pMean, 2)}, but it is wide. You want to predict the number of waters in 9 *new* tosses. Two ways to simulate them:

- **A.** Fix $p$ at its posterior mean and simulate 9 tosses, many times.
- **B.** Each time, first draw a value of $p$ from the posterior, then simulate 9 tosses with that value.

How do the two sets of predictions compare?`,
      options: [
        { text: 'B is more spread out', correct: true, why: md`B varies for two reasons at once: the tosses are random, and $p$ itself changes from one simulation to the next.` },
        { text: 'They are the same, because the average value of p is the same in both', misconception: 'plug-in-prediction', why: md`The average prediction is the same. The spread is not: A pretends $p$ is known exactly.` },
        { text: 'A is more spread out', why: md`A has only one source of variation. B has that one plus the uncertainty in $p$.` },
      ],
      reveal: md`Next you run both and compare their spread.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'Run both',
      body: c => md`
Each replicate simulates 9 new tosses and records the number of waters. The round markers show the exact distribution for the selected method, and the line marks the observed count, ${c.nW}.

Run some replicates with the fixed $p$ and note the SD under the plot. Then switch.`,
      widget: c => ({
        type: 'sim',
        params: {
          controls: [{ id: 'source', label: 'value of p', options: [c.FIXED, c.POST], value: c.FIXED }],
          seed: 5, draw: c.drawCount, x: [0, c.N], discrete: true, statLabel: 'waters in 9 new tosses',
          reference: c.reference, marks: () => [{ x: c.nW, label: 'observed' }], batches: [1, 100, 1000],
        },
      }),
      goal: 'Draw p from the posterior and run at least 2,000 replicates.',
      done: (c, w) => w.source === c.POST && w.n >= 2000,
      solution: c => ({ source: c.POST, n: 3000 }),
      feedback: {
        right: (c, w) => md`
With $p$ drawn from the posterior the SD of the predictions is ${fmt(w.sd, 2)} (exact value ${fmt(c.sdPred, 2)}), against ${fmt(c.sdFixed, 2)} with $p$ fixed.

The difference is largest in the tails. A result of 2 or fewer waters, or all 9, has probability ${pct(c.extremeFixed, 1)} with $p$ fixed and ${pct(c.extremePred, 1)} with $p$ drawn from the posterior.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'The posterior predictive distribution',
      body: md`
A prediction carries two kinds of uncertainty. [[a:Sampling variation]]: even with $p$ known, 9 tosses give different counts. [[b:Parameter uncertainty]]: $p$ is not known, and the posterior says how plausible each value is.

The **posterior predictive distribution** combines them. It is the model's prediction for new data $\tilde{y}$, averaged over the posterior:

$$\Pr(\tilde{y}) = \sum_p \qa{\Pr(\tilde{y} \mid p)} \times \qb{\Pr(p \mid \text{data})}$$

In the figure, method B computes this sum by simulation: each replicate [[b:draws a $p$ from the posterior]], then [[a:tosses the globe with that $p$]]. Method A keeps only the first term, at one value of $p$, and is overconfident.

Comparing these simulations with the real data is a **posterior predictive check**.`,
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example: averaging predictions by hand',
      body: c => md`
Suppose a posterior allowed only two values: $p = ${c.ex.p[0]}$ with probability ${c.ex.w[0]}, and $p = ${c.ex.p[1]}$ with probability ${c.ex.w[1]}.

Find the posterior predictive probability that **2 new tosses both give water**.`,
      lines: [
        c => md`For each possible $p$, the probability of two waters is $p^2$: $${c.ex.p[0]}^2 = ${fmt(c.ex.each[0], 2)}$ and $${c.ex.p[1]}^2 = ${fmt(c.ex.each[1], 2)}$. This is the sampling-variation part.`,
        c => md`Weight each by the posterior probability of that $p$: $${c.ex.w[0]} \times ${fmt(c.ex.each[0], 2)}$ and $${c.ex.w[1]} \times ${fmt(c.ex.each[1], 2)}$.`,
        c => md`Add them up: $${fmt(c.ex.w[0] * c.ex.each[0], 3)} + ${fmt(c.ex.w[1] * c.ex.each[1], 3)} = ${fmt(c.ex.pred, 3)}$.`,
        c => md`Compare the shortcut: the posterior mean is $${c.ex.w[0]} \times ${c.ex.p[0]} + ${c.ex.w[1]} \times ${c.ex.p[1]} = ${fmt(c.ex.mean, 2)}$, and plugging it in gives $${fmt(c.ex.mean, 2)}^2 = ${fmt(c.ex.plug, 3)}$. A different answer.`,
      ],
      ask: md`Why does plugging the posterior mean of $p$ into the formula give a different number from averaging the predictions?`,
      options: [
        { text: 'The shortcut predicts as if p were known to be exactly its mean, so it leaves out the predictions made by the other plausible values', correct: true, why: md`The average of the predictions is not the prediction at the average. Each plausible $p$ makes its own prediction, and extreme outcomes get most of their probability from the less central values of $p$.` },
        { text: 'The posterior mean was computed wrongly, and with the right mean the two would agree', misconception: 'slip', why: md`The mean is right. The two procedures answer different questions, whatever the mean is.` },
        { text: 'They differ only by rounding, and plugging in the best value is the standard way to predict', misconception: 'plug-in-prediction', why: md`The gap is not rounding. It is the parameter uncertainty that the shortcut throws away.` },
      ],
    },
    {
      kind: 'numeric', phase: 'practice', id: 'predictive-two-point', support: true,
      title: 'Your turn, same recipe',
      body: c => md`
A posterior allows two values: $p = ${c.pr.p[0]}$ with probability ${c.pr.w[0]}, and $p = ${c.pr.p[1]}$ with probability ${c.pr.w[1]}. Here $p$ is the probability of water on one toss.

$$\Pr(\tilde{y}) = \sum_p \Pr(\tilde{y} \mid p) \times \Pr(p \mid \text{data})$$

What is the posterior predictive probability that **2 new tosses give no water at all**? (For one value of $p$ that probability is $(1 - p)^2$.)`,
      answer: c => ({ value: c.pr.pred, tol: 0.006 }),
      digits: 2,
      hints: [c => md`For $p = ${c.pr.p[0]}$: $(1 - ${c.pr.p[0]})^2 = ${fmt(c.pr.each[0], 2)}$. For $p = ${c.pr.p[1]}$: $(1 - ${c.pr.p[1]})^2 = ${fmt(c.pr.each[1], 2)}$.`, c => md`Weight each by its posterior probability and add: $${c.pr.w[0]} \times ${fmt(c.pr.each[0], 2)} + ${c.pr.w[1]} \times ${fmt(c.pr.each[1], 2)}$.`],
      feedback: {
        right: c => md`$${c.pr.w[0]} \times ${fmt(c.pr.each[0], 2)} + ${c.pr.w[1]} \times ${fmt(c.pr.each[1], 2)} = ${fmt(c.pr.pred, 2)}$. Plugging in the posterior mean, ${fmt(c.pr.mean, 1)}, would give ${fmt(c.pr.plug, 2)}: it understates how often the extreme outcome happens.`,
        wrong: c => md`Compute $(1 - p)^2$ for each of the two values, weight by ${c.pr.w[0]} and ${c.pr.w[1]}, and add. Do not start from the average $p$.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'retrodicting-the-fitted-count',
      body: c => md`
A globe model was fitted to ${c.nW} waters in ${c.N} tosses. In its posterior predictive distribution for ${c.N} tosses, the observed count of ${c.nW} is the most likely single outcome, with probability ${pct(c.pred6, 0)}.

How much does that tell you about whether the model is adequate?`,
      options: [
        { text: 'Little. The model was fitted to this count, so reproducing it mainly shows the fitting worked', correct: true, why: md`The posterior was built from the count of waters and nothing else. A model nearly always reproduces the summary it was fitted to. This check can catch a mistake in the code, and little more.` },
        { text: 'A lot: the model predicts the data, so its assumptions hold', misconception: 'fit-check-is-validation', why: md`It predicts the one feature it was tuned to. Whether the assumptions hold (independent tosses, constant $p$) has not been examined at all.` },
        { text: 'Nothing can be learned from comparing simulations with data already used for fitting', why: md`Something can: other features of the same data, which the model never used, are fair tests.` },
      ],
      hints: [md`Ask which feature of the data the posterior was computed from.`],
    },
    {
      kind: 'numeric', phase: 'practice', id: 'count-switches',
      body: c => md`
A globe model used only the count of waters. The actual sequence of tosses was

**${c.observed.join(' ')}**

The model assumes the tosses are independent, so it claims the order carries no information. To test that claim, pick a feature that depends on the order.

A **switch** is a toss that differs from the one before it. How many switches does the sequence contain?`,
      answer: c => ({ value: c.obsSwitches, tol: 0 }),
      hints: [md`Go through the eight neighbouring pairs and count those with two different letters.`],
      feedback: {
        right: c => md`${c.obsSwitches} switches out of 8 possible. Another order-dependent feature is the **longest run** of identical results, here ${c.obsRun} (the W W W in the middle).`,
        wrong: md`Compare each toss with the previous one: W then L is a switch, W then W is not. There are 8 such pairs.`,
      },
    },
    {
      kind: 'interact', phase: 'practice', id: 'check-unused-features',
      title: 'Check what the model never saw',
      body: c => md`
The globe model was fitted to the count in **${c.observed.join(' ')}**. Each replicate draws a $p$ from the posterior, simulates a full sequence of 9 independent tosses, and computes one feature of it. The line marks the value in the real sequence, and the highlighted bars are simulations at least that large.

Three features: number of W (observed ${c.nW}), longest run (observed ${c.obsRun}), number of switches (observed ${c.obsSwitches}).

**Find the feature whose observed value lies furthest out in a tail, and run at least 2,000 replicates of it.**`,
      widget: c => ({
        type: 'sim',
        params: {
          controls: [{ id: 'stat', label: 'feature', options: c.statNames, value: c.statNames[0] }],
          seed: 11, draw: c.drawSeq, x: [0, c.N], discrete: true, statLabel: 'value in a simulated sequence',
          sampleLabel: 'last simulated sequence', sampleJoin: ' ',
          marks: s => [{ x: c.obsStat[s.stat], label: 'observed' }],
          tail: s => ({ from: c.obsStat[s.stat], dir: 'ge', label: 'simulations at or above the observed value' }),
          batches: [1, 100, 1000],
        },
      }),
      check: (c, w) => (w.stat !== 'number of switches' ? { ok: false, msg: w.n >= 500 ? md`For this feature the observed value sits in the bulk of the simulations (${pct(w.tailFrac, 0)} at or above it). Try another feature.` : md`Run a few hundred replicates of each feature and compare where the observed value falls.` }
        : w.n < 2000 ? { ok: false, msg: md`That is the feature. Run at least 2,000 replicates (press **+1,000** twice).` } : true),
      solution: { stat: 'number of switches', n: 3000 },
      hints: [md`Use the selector under the plot, press **+1,000**, and read the share of simulations at or above the observed value.`, md`The number of switches is the one to look at.`],
      feedback: {
        right: (c, w) => md`
Only ${pct(w.tailFrac, 0)} of the simulated sequences switch ${c.obsSwitches} or more times. Sequences from the model switch ${fmt(c.meanSwitch, 1)} times on average. The real tosses alternated more than independent tosses usually do.

The other two features look unremarkable: the observed number of W and the observed longest run both fall in the bulk of their distributions.`,
        wrong: md`Compare the three features, then run at least 2,000 replicates of the one whose observed value is furthest into a tail.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'reading-the-switch-check',
      body: c => md`
A globe model assumes independent tosses. In 10,000 sequences of 9 tosses simulated from the fitted model, ${pct(c.pSwitchGe, 0)} had ${c.obsSwitches} or more switches, the number in the real sequence.

What is a fair reading of this?`,
      options: c => [
        { text: 'A hint that successive tosses may not be independent, worth following up. Nine tosses cannot settle it', correct: true, why: md`The check points at a specific assumption (independence) and a specific direction (too much alternation). With so few tosses, a share like this is suggestive, not conclusive. And the choice of feature was yours: a different feature can give a different impression, which is why the choice should come from knowledge of how the data were produced.` },
        { text: 'The model is rejected and its estimate of the share of water is worthless', misconception: 'check-is-test', why: md`A posterior predictive check is not a pass or fail test. Even if tosses do alternate, the model may still describe the overall share of water well. What it can no longer be trusted on is anything that leans on independence, including how narrow the posterior is.` },
        { text: `There is a ${pct(c.pSwitchGe, 0)} probability that the model is correct`, misconception: 'confusion-of-inverse', why: md`The share is the frequency of such sequences *if the model is true*. It is not the probability of the model, for the same reason a p-value is not the probability of a null hypothesis.` },
        { text: 'Nothing: a model that reproduces the count of waters has passed its check', misconception: 'fit-check-is-validation', why: md`Reproducing the fitted summary was the weakest check available. This one used information the model had ignored.` },
      ],
      hints: [md`Which assumption of the model does the number of switches probe?`],
    },
    {
      kind: 'recall', phase: 'transfer', id: 'choose-a-discrepancy',
      title: 'Design a check before seeing the result',
      body: md`A shop pays for support coverage even on days without email. Its model reproduces the mean daily volume. What else would you measure in observed and simulated months to judge the staffing risk? Explain why.`,
      model: md`Count days without email in each month, using months of equal length. Compare the observed count to the simulated distribution. The same average can hide many idle days and a few very busy ones. The longest idle stretch is also useful if contracts cover consecutive days.`,
    },
    {
      kind: 'choice', phase: 'transfer', id: 'ppc-empty-days',
      title: 'Can the shop trust its staffing model?',
      body: c => md`
A small shop counts the support emails it receives each day for ${c.zi.days} days (simulated data for this exercise). The mean is ${fmt(c.zi.mean, 2)} emails per day, and **${c.zi.zeros} days had none**.

A model with one constant daily rate (Poisson counts) is fitted, and ${c.zi.nRep.toLocaleString('en-US')} sets of ${c.zi.days} days are simulated from its posterior predictive distribution. Their means centre on ${fmt(c.zi.meanOfMeans, 2)}. They contain ${fmt(c.zi.meanZeros, 1)} empty days on average, and **${c.zi.nGe} of the ${c.zi.nRep.toLocaleString('en-US')}** sets contain ${c.zi.zeros} or more.

What should you conclude?`,
      options: c => [
        { text: 'The model reproduces the average it was fitted to but not the number of empty days, so the "one constant rate" assumption is in doubt: something else produces empty days', correct: true, why: md`The rate was estimated from the total count, so matching the mean shows only that the fit worked. Empty days are a feature the model was not tuned to, and it gets them badly wrong, in a specific direction. That tells you what to change: for instance, allow some days to be empty for a separate reason.` },
        { text: 'The model is adequate: its simulated means match the observed mean', misconception: 'fit-check-is-validation', why: md`A model with one rate parameter will match the mean of almost any count data. That is the summary it was fitted to.` },
        { text: 'The estimate of the rate is wrong, and a stronger prior on the rate would fix the mismatch', why: md`No single rate gives both a mean of ${fmt(c.zi.mean, 1)} and this many empty days. The problem is the shape the model assumes for the counts, not the value of its one parameter.` },
        { text: `The check is a test, and the model has failed it, so nothing it says can be used`, misconception: 'check-is-test', why: md`The check shows where the model departs from the data and in which direction. Its estimate of the average rate may still be serviceable. Its predictions for quiet days are not.` },
      ],
      hints: [md`Which summary of the data was the rate estimated from? Which summary was the model never told about?`],
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-posterior-predictive',
      title: 'From memory',
      body: md`Without looking back: which two kinds of uncertainty does a posterior predictive distribution contain, how do you simulate from it, and what makes a posterior predictive check informative?`,
      model: md`
It contains **sampling variation** (the same parameter value still gives different data) and **parameter uncertainty** (the parameter is not known, only its posterior). To simulate from it, draw a parameter value from the posterior for each replicate, then simulate data with that value. Predicting from one best value leaves out the second kind and is overconfident.

A check is informative when it looks at a feature the model was **not** fitted to. Reproducing the fitted summary shows little. A mismatch is not a verdict: it shows where and in which direction the model departs from the data.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: c => md`
- A fitted model can **simulate** data. Comparing simulations with the real data is a **posterior predictive check**.
- Predictions carry **sampling variation** (same $p$, different samples) and **parameter uncertainty** (which $p$?). The **posterior predictive distribution** includes both, by using a fresh posterior sample for each simulation.
- Predicting from a single best value is overconfident: SD ${fmt(c.sdFixed, 2)} instead of ${fmt(c.sdPred, 2)} for 9 new tosses of the globe.
- Reproducing the feature the model was fitted to proves little. Check features it did **not** use, such as runs and switches.
- A check is not a test. It shows where and how the model departs from the data, and choosing what to check takes knowledge of how the data were produced.

Next: why the normal distribution turns up so often, which prepares the first model with more than one parameter.`,
    },
  ],
};
