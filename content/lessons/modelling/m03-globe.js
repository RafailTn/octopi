import { md, fmt } from '../../../app/runtime/md.js';

export default {
  id: 'm03-globe',
  title: 'Globe tossing: Bayesian updating',
  track: 'modelling',
  minutes: 12,
  question: 'Nine tosses of a globe land six times on water. What do you now know about the share of water, and what did each toss contribute?',
  summary: 'Update a prior into a posterior one observation at a time with a binomial likelihood, and explain why order does not matter and why no minimum sample size is needed.',
  prereqs: ['m02-forking-data', 'f03-discrete', 'f04-continuous'],
  sources: [
    { book: 'sr', chapter: 2, section: '2.2' },
    { book: 'sr', chapter: 2, section: '2.3' },
    { note: '02 - Small Worlds and Large Worlds' },
  ],
  misconceptions: {
    'recent-data-count-more': 'Thinking Bayesian updating gives the latest or the earliest observations extra weight',
    'minimum-sample-size': 'Believing a posterior is invalid below some minimum number of observations',
    'narrow-is-right': 'Taking a narrow posterior as proof that the model is right',
    'prior-vanishes-with-data': 'Thinking the prior stops mattering as soon as there are data',
    'precision-linear-in-n': 'Expecting precision to grow in proportion to the sample size',
  },

  setup({ E }) {
    const S = E.summary;
    const orders = {
      'as observed: W L W W W L W L W': 'WLWWWLWLW',
      'land first: L L L W W W W W W': 'LLLWWWWWW',
      'water first: W W W W W W L L L': 'WWWWWWLLL',
    };
    const observed = Object.keys(orders)[0];
    const seq = orders[observed].split('');
    const nW = seq.filter(t => t === 'W').length, nL = seq.length - nW, N = seq.length;

    // Grid posterior with a flat prior and a binomial likelihood, as a density over p.
    const nGrid = 201;
    const gridFor = (w, l) => {
      const g = E.bayes.grid({ n: nGrid, likelihood: p => E.dist.binomial(w + l, p).pdf(w) });
      const dens = g.posterior.map(v => v / g.step);
      const mean = E.bayes.gridMean(g);
      const sd = Math.sqrt(g.x.reduce((s, x, i) => s + g.posterior[i] * (x - mean) ** 2, 0));
      return { x: g.x, dens, mode: E.bayes.gridMode(g), mean, sd, peak: S.max(dens) };
    };
    const counts = (order, n) => { const s = orders[order].slice(0, n).split(''); const w = s.filter(t => t === 'W').length; return [w, s.length - w]; };
    const cache = new Map();
    const post = (w, l) => { const k = `${w},${l}`; if (!cache.has(k)) cache.set(k, gridFor(w, l)); return cache.get(k); };
    const final = post(nW, nL);

    // Sequential updating (posterior after n-1 tosses used as the prior for toss n) gives the same curve.
    let cur = new Array(nGrid).fill(1);
    const xs = final.x;
    for (const t of seq) { cur = cur.map((v, i) => v * (t === 'W' ? xs[i] : 1 - xs[i])); const tot = S.sum(cur); cur = cur.map(v => v / tot); }
    const seqGap = S.max(cur.map((v, i) => Math.abs(v / (xs[1] - xs[0]) - final.dens[i])));

    // Likelihood pieces for the worked example and the first practice step.
    const pEx = 0.7, pAlt = 0.5;
    const pSeq3 = pEx * (1 - pEx) * pEx, pSeq3Alt = pAlt * (1 - pAlt) * pAlt;
    const ratio = pSeq3 / pSeq3Alt;
    const bin3 = E.dist.binomial(3, pEx).pdf(2), bin3Alt = E.dist.binomial(3, pAlt).pdf(2);
    const orderings3 = Math.round(Math.exp(E.special.lchoose(3, 2)));
    const pPr = 0.6, pSeqPr = pPr * pPr * (1 - pPr);
    const lik5 = E.dist.binomial(N, 0.5).pdf(nW);
    const nOrderings = Math.round(Math.exp(E.special.lchoose(N, nW)));

    // More data at the same share of water.
    const sizes = [9, 18, 36, 72, 144];
    const bySize = Object.fromEntries(sizes.map(n => [n, post((n * nW) / N, (n * nL) / N)]));
    const sdTarget = 0.06;
    const firstBelow = sizes.find(n => bySize[n].sd < sdTarget);
    const after1 = post(1, 0);

    // Transfer: a rapid test tried on 7 known cases, 5 positive.
    const flu = { n: 7, k: 5, ...post(5, 2) };
    flu.below = E.dist.beta(flu.k + 1, flu.n - flu.k + 1).cdf(0.5);   // exact posterior is Beta(6, 3)

    return {
      orders, observed, seq, nW, nL, N, post, counts, final, seqGap, pEx, pAlt, pSeq3, pSeq3Alt, ratio, bin3, bin3Alt, orderings3, pPr, pSeqPr, lik5, nOrderings,
      sizes, bySize, sdTarget, firstBelow, after1, sdRatio: bySize[36].sd / bySize[9].sd, workRatio: firstBelow / 9, precisionGain: bySize[9].sd / bySize[firstBelow].sd, flu,
    };
  },

  claims: [
    c => c.nW === 6 && c.nL === 3,
    c => Math.abs(c.pSeq3 - 0.147) < 1e-12 && Math.abs(c.pSeq3Alt - 0.125) < 1e-12,
    c => Math.abs(c.ratio - 1.176) < 1e-12 && Math.abs(c.bin3 / c.bin3Alt - c.ratio) < 1e-12 && c.orderings3 === 3,
    c => Math.abs(c.pSeqPr - 0.144) < 1e-12,
    c => Math.abs(c.lik5 - 0.1640625) < 1e-9,                 // agrees with the note: binom.pmf(6, 9, 0.5)
    c => c.nOrderings === 84,
    c => Math.abs(c.final.mode - 2 / 3) < 0.005,
    c => Math.abs(c.final.mean - 7 / 11) < 0.001,             // exact posterior is Beta(7, 4)
    c => c.seqGap < 1e-9,                                     // one toss at a time equals all at once
    c => Object.keys(c.orders).every(o => { const [w, l] = c.counts(o, 9); return w === 6 && l === 3; }),
    c => c.after1.mode === 1 && c.after1.dens[0] === 0,       // after one W: a line rising from 0 to its peak at p = 1
    c => c.sdRatio > 0.5 && c.sdRatio < 0.6,
    c => c.firstBelow === 72 && c.workRatio === 8 && c.precisionGain < 3 && c.precisionGain > 2,
    c => c.sizes.every(n => Math.abs(c.bySize[n].mode - 2 / 3) < 0.005),
    c => Math.abs(c.flu.mean - 6 / 9) < 0.001 && c.flu.sd > 0.14 && c.flu.sd < 0.16,   // exact posterior is Beta(6, 3)
    c => c.flu.below > 0.14 && c.flu.below < 0.15,
  ],

  steps: [
    {
      kind: 'read', phase: 'hook',
      title: 'How much of the globe is water?',
      body: c => md`
You toss an inflatable globe, catch it, and note what is under your right index finger: water (**W**) or land (**L**). Nine tosses give

**${c.seq.join(' ')}**

You want to learn $p$, the share of the surface that is water. Start with a **data story**, a description of how the data arise that is precise enough to simulate:

1. The true share of water is some fixed number $p$.
2. Each toss lands on water with probability $p$ and on land with probability $1 - p$.
3. The tosses are independent of each other.

In the marble lesson there were five conjectures. Now every value of $p$ between 0 and 1 is one.`,
    },
    {
      kind: 'predict', phase: 'hook',
      title: 'After one toss',
      body: md`
Before any toss, treat every value of $p$ (the share of water) as equally plausible: a **flat prior**. Drawn as a curve over $p$ from 0 to 1, it is a horizontal line.

The first toss is **W**. What does the curve look like after that one observation?`,
      options: [
        { text: 'A straight line rising from zero at p = 0 to its highest point at p = 1', correct: true, why: md`Each value of $p$ has its flat prior multiplied by the probability of a W, which is $p$ itself.` },
        { text: 'Still flat: one toss is not enough to learn anything', misconception: 'minimum-sample-size', why: md`One W already rules out $p = 0$ (a globe with no water), so the curve must drop to zero there.` },
        { text: 'A spike at p = 1, since every toss so far was water', why: md`$p = 1$ is the single most plausible value, but $p = 0.9$ or $0.6$ produce a W almost as easily. The plausibility falls off gently, not all at once.` },
        { text: 'A hump centred on p = 0.5', why: md`Nothing in one W points to 0.5. Values above 0.5 produce a W more easily than values below.` },
      ],
      reveal: md`Next you will watch the curve change toss by toss, starting with this first W.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'One toss at a time',
      body: c => md`
Step through the nine tosses **${c.seq.join(' ')}**.

The dashed curve is the plausibility of each $p$ *before* the latest toss. The solid curve is the plausibility *after* it. Watch which way a W moves the curve, which way an L moves it, and what happens to its width.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          controls: [{ id: 'n', label: 'tosses seen', type: 'stepper', min: 0, max: 9, value: 0, interval: 900 }],
          xLabel: 'share of water, p', yLabel: 'plausibility (density)', height: 300,
          view: s => {
            const [w, l] = c.counts(c.observed, s.n), now = c.post(w, l);
            const curves = [];
            if (s.n > 0) { const [w0, l0] = c.counts(c.observed, s.n - 1), before = c.post(w0, l0); curves.push({ x: before.x, y: before.dens, color: 1, dash: true, label: 'before this toss' }); }
            curves.push({ x: now.x, y: now.dens, color: 0, area: true, label: s.n ? 'after this toss' : 'flat prior' });
            return {
              x: [0, 1], y: [0, 3],
              curves,
              readout: s.n === 0
                ? md`No tosses yet. Every value of $p$ is equally plausible.`
                : md`Toss ${s.n} is **${c.seq[s.n - 1]}**. So far: ${w} W, ${l} L. The curve peaks at $p = ${fmt(now.mode, 2)}$.`,
              out: { w, l, mode: now.mode },
            };
          },
        },
      }),
      goal: 'Step through all nine tosses.',
      done: (c, w) => w.n === 9,
      solution: { n: 9 },
      feedback: {
        right: c => md`A W pushes the curve to the right, an L pushes it to the left, and every toss makes it a little narrower and taller. After nine tosses it peaks near $p = ${fmt(c.final.mode, 2)}$. From the first L on, the curve is zero at both ends: once a W and an L have been seen, $p = 0$ and $p = 1$ are impossible and everything in between remains possible.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'Bayesian updating',
      body: c => md`
Each toss applies one rule to every value of $p$ at once:

$$\qa{\text{posterior}(p)} \propto \qb{\text{prior}(p)} \times \text{likelihood}(p)$$

- The [[b:prior]] is the dashed curve: the plausibility of each $p$ before the toss.
- The **likelihood** is the probability of what was seen if the share were $p$: it is $p$ for a W and $1 - p$ for an L. These are the "ways" of the marble lesson, written as probabilities.
- The [[a:posterior]] is the solid curve. It becomes the prior for the next toss.

Starting flat, ${c.nW} W and ${c.nL} L give a posterior proportional to $p^{${c.nW}}(1-p)^{${c.nL}}$. The whole model fits on two lines:

$$W \sim \text{Binomial}(N, p) \qquad\qquad p \sim \text{Uniform}(0, 1)$$`,
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example: two values of p',
      body: c => md`
A globe is tossed three times and gives **W L W**. Tosses are independent and land on water with probability $p$. The prior is flat.

After these three tosses, how much more plausible is $p = ${c.pEx}$ than $p = ${c.pAlt}$?`,
      lines: [
        c => md`If $p = ${c.pEx}$: the probability of W, then L, then W is $${c.pEx} \times ${fmt(1 - c.pEx, 1)} \times ${c.pEx} = ${fmt(c.pSeq3, 3)}$.`,
        c => md`If $p = ${c.pAlt}$: $${c.pAlt} \times ${c.pAlt} \times ${c.pAlt} = ${fmt(c.pSeq3Alt, 3)}$.`,
        c => md`If only the counts are recorded (2 W, 1 L), both numbers are multiplied by the ${c.orderings3} possible orderings. That gives the binomial probabilities ${fmt(c.bin3, 3)} and ${fmt(c.bin3Alt, 3)}, and leaves their ratio unchanged.`,
        c => md`The prior is flat, so the ratio of posterior plausibilities is the ratio of likelihoods: $${fmt(c.pSeq3, 3)} / ${fmt(c.pSeq3Alt, 3)} \approx ${fmt(c.ratio, 2)}$. After three tosses, $p = ${c.pEx}$ is only slightly more plausible than $p = ${c.pAlt}$.`,
      ],
      ask: md`The last line turns a ratio of likelihoods into a ratio of posterior plausibilities. What makes that step valid here?`,
      options: c => [
        { text: 'The flat prior gives both values of p the same prior plausibility, so the prior cancels in the ratio', correct: true, why: md`Posterior $\propto$ prior $\times$ likelihood. With equal priors the two posteriors differ only through the likelihoods. With any other prior the ratio would also contain the ratio of priors.` },
        { text: `The likelihood ${fmt(c.pSeq3, 3)} is itself the probability that p is ${c.pEx}`, misconception: 'likelihood-is-posterior', why: md`${fmt(c.pSeq3, 3)} is the probability of the *data* if $p = ${c.pEx}$. Read across values of $p$ the likelihoods do not add up to 1, and they say nothing about $p$ until they are combined with a prior.` },
        { text: 'Once there are data, the prior no longer plays a part', misconception: 'prior-vanishes-with-data', why: md`The prior is a factor in every posterior. It drops out of this ratio only because it is the same for both values.` },
      ],
    },
    {
      kind: 'numeric', phase: 'practice', id: 'likelihood-sequence', support: true,
      title: 'Your turn: one likelihood',
      body: c => md`
Same recipe. A globe lands on water with probability $p$ on each toss, independently, so the probability of a sequence is the product of one factor per toss: $p$ for each W and $1 - p$ for each L.

Take $p = ${c.pPr}$. What is the probability of seeing exactly the sequence **W W L**?`,
      answer: c => ({ value: c.pSeqPr, tol: 0.002 }),
      digits: 3,
      hints: [md`Independent events: multiply the three probabilities.`, c => md`$${c.pPr} \times ${c.pPr} \times ${fmt(1 - c.pPr, 1)}$`],
      feedback: {
        right: c => md`$${c.pPr} \times ${c.pPr} \times ${fmt(1 - c.pPr, 1)} = ${fmt(c.pSeqPr, 3)}$. Computed for every value of $p$ with the data held fixed, this product is the likelihood.`,
        wrong: c => md`Multiply the probability of W, then W, then L: $${c.pPr} \times ${c.pPr} \times ${fmt(1 - c.pPr, 1)}$.`,
      },
    },
    {
      kind: 'numeric', phase: 'practice', id: 'posterior-peak',
      body: c => md`
A globe is tossed ${c.N} times and lands on water ${c.nW} times and on land ${c.nL} times. With a flat prior on the share of water $p$, the posterior is proportional to $p^{${c.nW}}(1-p)^{${c.nL}}$.

At which value of $p$ is the posterior highest?`,
      answer: c => ({ value: c.nW / c.N, tol: 0.012 }),
      digits: 2,
      hints: [md`With a flat prior the most plausible value is the one that makes the observed data most probable.`, c => md`It is the observed share of water: ${c.nW} out of ${c.N}.`],
      feedback: {
        right: c => md`$${c.nW}/${c.N} \approx ${fmt(c.nW / c.N, 2)}$. With a flat prior the peak sits at the observed share. The peak is one feature of the posterior, though. The whole curve is the answer, and after ${c.N} tosses it is wide: its standard deviation is ${fmt(c.final.sd, 2)}.`,
        wrong: c => md`With a flat prior the peak is at the observed share of water, ${c.nW} out of ${c.N}.`,
      },
    },
    {
      kind: 'interact', phase: 'practice', id: 'order-invariance',
      title: 'Same data, another route',
      body: md`
Nine globe tosses gave W L W W W L W L W: six W and three L. The dotted curve is the posterior from that order, with a flat prior.

Suppose the same nine results had arrived in another order. **Choose a different order and step through all nine tosses.** Watch how different the journey is, and where it ends.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          controls: [
            { id: 'order', label: 'order', options: Object.keys(c.orders), value: c.observed },
            { id: 'n', label: 'tosses seen', min: 0, max: 9, step: 1, value: 0 },
          ],
          xLabel: 'share of water, p', yLabel: 'plausibility (density)', height: 300, directLabels: false,
          view: s => {
            const [w, l] = c.counts(s.order, s.n), now = c.post(w, l);
            const gap = Math.max(...now.dens.map((v, i) => Math.abs(v - c.final.dens[i])));
            return {
              x: [0, 1], y: [0, Math.max(3, now.peak * 1.08)],
              curves: [
                { x: now.x, y: now.dens, color: 0, area: true, label: 'posterior so far' },
                { x: c.final.x, y: c.final.dens, color: 1, dash: '2 4', label: 'from the observed order' },
              ],
              readout: md`${s.n} tosses in this order: ${w} W, ${l} L. Largest gap between the two curves: ${fmt(gap, 2)}.`,
              out: { w, l, gap },
            };
          },
        },
      }),
      check: (c, w) => (w.order === c.observed ? { ok: false, msg: md`That is the observed order. Pick one of the other two.` } : w.n < 9 ? { ok: false, msg: md`Step through all nine tosses.` } : w.gap < 1e-6),
      solution: c => ({ order: Object.keys(c.orders)[1], n: 9 }),
      hints: [md`Select "land first" or "water first", then drag the slider to 9.`],
      feedback: {
        right: md`
The two curves coincide. Along the way they looked nothing alike (after three L in a row the curve is piled up near zero), but the posterior is a product of one factor per toss, and a product does not depend on the order of its factors. No toss counts for more because it came first or last.

This is a property of the *model*, which assumes independent tosses. If order did carry information (tosses that tend to alternate, say), this model could not see it.`,
        wrong: md`Pick another order and go to toss 9.`,
      },
    },
    {
      kind: 'interact', phase: 'practice', id: 'tosses-for-precision',
      title: 'How much data for how much precision',
      body: c => md`
With a flat prior, ${c.nW} W in ${c.N} globe tosses give a posterior for the share of water with standard deviation ${fmt(c.bySize[9].sd, 2)}. Here the share of W is held at two thirds while the number of tosses changes.

**Find the smallest number of tosses that brings the posterior standard deviation below ${c.sdTarget}.**`,
      widget: c => ({
        type: 'fnplot',
        params: {
          controls: [{ id: 'size', label: 'number of tosses', options: c.sizes, value: 9 }],
          xLabel: 'share of water, p', yLabel: 'plausibility (density)', height: 300,
          view: s => {
            const now = c.bySize[s.size], base = c.bySize[9];
            return {
              x: [0, 1], y: [0, c.bySize[144].peak * 1.08],
              curves: [
                { x: now.x, y: now.dens, color: 0, area: true, label: `${s.size} tosses` },
                ...(s.size === 9 ? [] : [{ x: base.x, y: base.dens, color: 1, dash: true, label: '9 tosses' }]),
              ],
              readout: md`**${s.size} tosses** (${(s.size * c.nW) / c.N} W, ${(s.size * c.nL) / c.N} L): posterior standard deviation ${fmt(now.sd, 3)}.`,
              out: { sd: now.sd },
            };
          },
        },
      }),
      check: (c, w) => (w.size === c.firstBelow ? true : { ok: false, msg: w.sd >= c.sdTarget ? md`With ${w.size} tosses the standard deviation is ${fmt(w.sd, 3)}, not yet below ${c.sdTarget}.` : md`${w.size} tosses do bring it below ${c.sdTarget}, but fewer are enough.` }),
      solution: c => ({ size: c.firstBelow }),
      hints: [md`Each doubling of the tosses shrinks the standard deviation by less than half.`, c => md`Compare 36 and 72 tosses.`],
      feedback: {
        right: c => md`${c.firstBelow} tosses give ${fmt(c.bySize[c.firstBelow].sd, 3)}. The peak never moved: the share fixes where it is, the number of tosses fixes how narrow the curve is. Going from 9 to ${c.firstBelow} tosses is ${c.workRatio} times the work for ${fmt(c.precisionGain, 1)} times the precision, because the spread shrinks roughly with the square root of the number of tosses. Sample size is built into the posterior. There is no separate step to account for it.`,
        wrong: md`Not yet.`,
      },
    },
    {
      kind: 'choice', phase: 'transfer', id: 'small-sample-posterior',
      title: 'Seven patients',
      body: c => md`
A clinic tries a new rapid flu test on ${c.flu.n} patients known to have flu, and ${c.flu.k} test positive. The analyst uses the model

$$\text{positives} \sim \text{Binomial}(${c.flu.n}, p) \qquad\qquad p \sim \text{Uniform}(0, 1)$$

where $p$ is the share of true cases the test detects. A colleague objects: "You cannot analyse ${c.flu.n} patients. Statistics needs at least 30 observations to be valid." What is the right reply for this model?`,
      options: c => [
        { text: 'The posterior is a valid answer at any sample size. With seven patients it is wide, and it depends more on the prior', correct: true, why: md`Minimum sample sizes come from methods justified by their large-sample behaviour. A posterior follows logically from the model at every $N$. Here it has a standard deviation of ${fmt(c.flu.sd, 2)}, and it still gives a probability of ${fmt(c.flu.below, 2)} to a test that detects fewer than half of the cases. The price of so little data is that the prior has a visible influence, so it must be chosen and stated with care.` },
        { text: 'The colleague is right: below 30 observations the posterior cannot be computed', misconception: 'minimum-sample-size', why: md`A posterior can be computed after a single observation. Nothing in prior $\times$ likelihood needs a minimum $N$.` },
        { text: 'Seven patients are enough to know p precisely, because Bayesian updating uses the data optimally', misconception: 'narrow-is-right', why: md`Updating uses the information in seven results as well as the model allows, but seven results hold little information. The wide posterior (standard deviation ${fmt(c.flu.sd, 2)}) says so.` },
        { text: 'The posterior is valid, and once it is narrow after many more patients the model must be right', misconception: 'narrow-is-right', why: md`A narrow posterior means the model is confident, given its own assumptions. A model can be confidently wrong if the assumptions (independent patients, one constant $p$) do not hold.` },
      ],
      hints: [md`Think about the globe posterior after one toss: was it wrong, or merely vague?`],
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-updating',
      title: 'From memory',
      body: md`Without looking back: describe what one new observation does to the plausibility curve, why the order of the observations does not matter in the globe model, and what more data do to the posterior.`,
      model: md`
Each observation multiplies the prior by the likelihood at every value of $p$ (by $p$ for a W, by $1 - p$ for an L), and the result, rescaled, is the posterior. That posterior is the prior for the next observation.

The final posterior is a product of one factor per observation, so the order cannot matter. That follows from the model's assumption of independent tosses. More data make the posterior narrower, roughly with the square root of the sample size, and it is a valid answer at any sample size, given the model.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: c => md`
- A **data story** turns into a **likelihood**: here the binomial, $p^{W}(1-p)^{L}$ times the number of orderings.
- Updating multiplies the prior by the likelihood at every value of $p$. Each posterior is the prior for the next observation.
- For independent tosses the **order does not matter**: ${c.nW} W and ${c.nL} L give the same posterior by any route.
- **Sample size is built in.** More data give a narrower posterior, and no minimum is needed for the answer to be valid.
- Narrow is not the same as right: the posterior is certain only *given the model*.

Next: how to compute a posterior like this numerically, and what happens when the prior is not flat.`,
    },
  ],
};
