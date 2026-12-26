import { md, fmt } from '../../../app/runtime/md.js';

const LOSSES = ['absolute', 'squared'];

// The posterior as 20 equally likely values, the expected loss of every guess as a curve above them, and a draggable guess.
const lossFigure = (c, { choose, start, lines }) => ({
  type: 'fnplot',
  params: {
    controls: choose ? [{ id: 'loss', label: 'loss function', options: LOSSES, value: LOSSES[0] }] : [],
    handles: [{ id: 'd', axis: 'x', value: start, label: 'your guess', clamp: [0, 1] }],
    height: 330, yTicks: [0, 0.2, 0.4, 0.6, 0.8],
    view: s => {
      const kind = s.loss || LOSSES[0], l = c.eloss(kind, s.d), below = c.dots.filter(v => v < s.d).length;
      return {
        x: [0, 1], y: [-0.45, 0.88], xLabel: 'share of water p (dots) and your guess d', yLabel: 'expected loss',
        dotplots: [{ values: c.dots, bins: 30, color: 1, mark: v => v < s.d }],
        hlines: [{ y: 0, color: 'var(--muted)', width: 1 }],
        curves: [{ x: c.dGrid, y: c.curve[kind], color: 0, width: 2.4 }],
        points: [{ x: s.d, y: l, color: 0, r: 6 }],
        vlines: lines ? [{ x: c.three.median, label: 'median', dash: true, labelY: 1 }, { x: c.three.mean, label: 'mean', dash: true, labelY: 2, anchor: 'end' }] : [],
        texts: [{ x: 0.14, y: 0.8, text: `expected ${kind} loss` }, { x: 0.02, y: -0.2, text: 'posterior: 20 equally likely values' }],
        readout: md`Guess $d = ${fmt(s.d, 3)}$: **${below}** of ${c.dots.length} dots lie below it and **${c.dots.length - below}** above. Expected ${kind} loss **${fmt(l, 4)}**.`,
        out: { value: l, below },
      };
    },
  },
});

export default {
  id: 'm07-loss',
  title: 'Point estimates and loss functions',
  track: 'modelling',
  minutes: 11,
  question: 'A posterior is a whole distribution. If someone insists on one number, which number is "the estimate", and who decides?',
  summary: 'Choose a single-number summary of a posterior by stating a loss function: absolute loss leads to the median, squared loss to the mean, lopsided costs to another quantile.',
  prereqs: ['m06-intervals'],
  sources: [{ book: 'sr', chapter: 3, section: '3.2' }, { note: '03 - Sampling the Imaginary' }],
  misconceptions: {
    'mode-is-best-guess': 'Assuming the most plausible value is always the best single estimate',
    'estimate-ignores-costs': 'Treating the best point estimate as a property of the posterior alone, whatever the errors cost',
  },

  setup({ E }) {
    const S = E.summary;
    const quantileOf = (g, q) => { let acc = 0; for (let i = 0; i < g.x.length; i++) { acc += g.posterior[i]; if (acc >= q) return g.x[i]; } return g.x[g.x.length - 1]; };
    const post = (w, n) => {
      const g = E.bayes.grid({ n: 1000, likelihood: p => E.dist.binomial(n, p).pdf(w) });
      return { g, mean: E.bayes.gridMean(g), median: quantileOf(g, 0.5), mode: E.bayes.gridMode(g) };
    };
    const three = post(3, 3), globe = post(6, 9);
    const g = three.g;
    // The posterior for 3 W in 3 tosses as 20 equally likely values (a quantile dotplot).
    const nDots = 20, dots = Array.from({ length: nDots }, (_, i) => quantileOf(g, (i + 0.5) / nDots));

    const losses = {
      absolute: (d, p) => Math.abs(d - p),
      squared: (d, p) => (d - p) ** 2,
      window: (d, p) => (Math.abs(d - p) < 0.01 ? 0 : 1),
    };
    const eloss = (kind, d) => { const f = losses[kind]; let s = 0; for (let i = 0; i < g.x.length; i++) s += g.posterior[i] * f(d, g.x[i]); return s; };
    const best = kind => g.x[S.argmin(g.x.map(d => eloss(kind, d)))];
    const dGrid = Array.from({ length: 201 }, (_, i) => i / 200);
    const curve = Object.fromEntries(LOSSES.map(k => [k, dGrid.map(d => eloss(k, d))]));
    const bestAbs = best('absolute'), bestSq = best('squared'), bestWindow = best('window');

    // Two posteriors small enough to work by hand.
    const toyLoss = (toy, d) => toy.p.reduce((s, p, i) => s + toy.w[i] * Math.abs(d - p), 0);
    const toy = { p: [0.6, 0.8, 1.0], w: [0.2, 0.5, 0.3] };
    const toy2 = { p: [0.2, 0.5, 0.9], w: [0.3, 0.4, 0.3], d: 0.5 };
    const toyAll = toy.p.map(d => toyLoss(toy, d));

    // Transfer: a symmetric posterior and a lopsided loss. Guessing too low costs UNDER times as much per unit.
    const UNDER = 3, wind = { mu: 100, sd: 15 };
    const wd = E.dist.normal(wind.mu, wind.sd);
    const wx = Array.from({ length: 1201 }, (_, i) => 40 + i * 0.1), ww = wx.map(x => wd.pdf(x)), wsum = S.sum(ww);
    const asym = d => { let s = 0; for (let i = 0; i < wx.length; i++) s += (ww[i] / wsum) * (wx[i] > d ? UNDER * (wx[i] - d) : d - wx[i]); return s; };
    const windBest = wx[S.argmin(wx.map(asym))];
    const windQ = wd.quantile(UNDER / (UNDER + 1));

    return {
      three, globe, dots, nDots, eloss, dGrid, curve, bestAbs, bestSq, bestWindow,
      dotsBelowMedian: dots.filter(v => v < three.median).length,
      lossAtHalf: eloss('absolute', 0.5), minAbs: eloss('absolute', bestAbs), minSq: eloss('squared', bestSq),
      lossAtMode: eloss('absolute', 1),
      toy, toyAll, toyAns: toyLoss(toy, 0.8), toy2, toy2Ans: toyLoss(toy2, toy2.d), toy2Others: [toyLoss(toy2, 0.2), toyLoss(toy2, 0.9)],
      UNDER, wind, windBest, windQ, windShare: UNDER / (UNDER + 1),
    };
  },

  claims: [
    c => c.three.mode === 1 && Math.abs(c.three.mean - 0.8) < 0.002 && Math.abs(c.three.median - 0.841) < 0.002,   // note: 1.0, 0.80, 0.84
    c => Math.abs(c.lossAtHalf - 0.3129) < 0.0002,                                 // note: 0.3128752
    c => Math.abs(c.bestAbs - c.three.median) < 0.002,                             // absolute loss -> median (note: 0.8408)
    c => Math.abs(c.bestSq - c.three.mean) < 0.002,                                // squared loss -> mean
    c => c.bestAbs > c.bestSq && c.lossAtMode > c.minAbs + 0.05,
    c => c.bestWindow > 0.98,                                                      // an all-or-nothing loss points at the mode
    c => c.dots.length === 20 && c.dotsBelowMedian === 10,                         // the median splits the dots in half
    c => Math.abs(c.toyAns - 0.1) < 1e-12 && c.toyAll[1] < c.toyAll[0] && c.toyAll[1] < c.toyAll[2],
    c => Math.abs(c.toy2Ans - 0.21) < 1e-12 && c.toy2Others.every(v => v > c.toy2Ans),
    c => Math.abs(c.globe.mean - 0.636) < 0.001 && Math.abs(c.globe.median - 0.645) < 0.002 && Math.abs(c.globe.mode - 0.667) < 0.001,
    c => c.globe.mode - c.globe.mean < 0.04 && c.three.mode - c.three.mean > 0.19,
    c => Math.abs(c.windBest - c.windQ) < 0.15 && c.windQ > c.wind.mu + 9 && c.windShare === 0.75,   // 3:1 costs -> 75th percentile
    c => c.dGrid.length === 201,
  ],

  steps: [
    {
      kind: 'read', phase: 'hook',
      title: 'One number, please',
      body: c => md`
You toss the globe three times and get water every time: 3 W in 3 tosses. With a flat prior, the posterior for the share of water $p$ rises steadily all the way to $p = 1$.

Someone asks for "the estimate": one number in place of the whole posterior. There are three usual candidates.

- The **mode**: the most plausible value, where the posterior is highest. Here **${fmt(c.three.mode, 0)}**.
- The **median**: the value with half the posterior probability on each side. Here **${fmt(c.three.median, 2)}**.
- The **mean**: the average of the posterior. Here **${fmt(c.three.mean, 2)}**.

Three defensible answers, spread over a fifth of the possible range.`,
    },
    {
      kind: 'predict', phase: 'hook',
      title: 'Make it a bet',
      body: c => md`
The posterior for 3 W in 3 tosses has mode ${fmt(c.three.mode, 0)}, median ${fmt(c.three.median, 2)} and mean ${fmt(c.three.mean, 2)}.

Now a rule: you announce one guess, the true share of water is revealed, and you pay in proportion to **how far off** you were. Miss by 0.2 and you pay twice what you pay for missing by 0.1.

Which guess keeps your average payment lowest?`,
      options: c => [
        { text: `The median, ${fmt(c.three.median, 2)}`, correct: true, why: md`Under this rule the best guess balances the probability on its two sides.` },
        { text: `The mode, ${fmt(c.three.mode, 0)}: it is the most plausible value`, misconception: 'mode-is-best-guess', why: md`Most plausible is not the same as cheapest. Guessing 1 puts you as far as possible from all the plausibility in the long tail below it.` },
        { text: `The mean, ${fmt(c.three.mean, 2)}: averages are what estimates are`, why: md`The mean is the best guess under a different payment rule, which you will meet in this lesson.` },
        { text: 'It makes no difference: all three summarise the same posterior', misconception: 'estimate-ignores-costs', why: md`They summarise the same posterior but they are different numbers, so they cannot all give the same average payment.` },
      ],
      reveal: md`Next you test it: every possible guess, with its average payment computed for you.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'Find the cheapest guess',
      body: c => md`
The dots are the posterior for 3 W in 3 tosses, drawn as **${c.nDots} equally likely values** of $p$. The curve above them gives, for every guess $d$, the average distance $|d - p|$ over the whole posterior. At $d = 0.5$ it is ${fmt(c.lossAtHalf, 3)}.

Drag your guess. Dots below it are highlighted, and the readout counts them.`,
      widget: c => lossFigure(c, { start: 0.5 }),
      goal: 'Drag the guess to the lowest point of the curve.',
      done: (c, w) => Math.abs(w.d - c.bestAbs) < 0.02,
      solution: c => ({ d: c.bestAbs }),
      feedback: {
        right: c => md`
The lowest point is at $d = ${fmt(c.bestAbs, 2)}$, with an average distance of ${fmt(c.minAbs, 3)}. That is the median: ${c.dotsBelowMedian} dots on each side.

It is not at the peak of the posterior. Guessing ${fmt(c.three.mode, 0)}, the mode, costs ${fmt(c.lossAtMode, 2)} on average.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'Loss functions',
      body: c => md`
The payment rule is a **loss function**: it says what it costs to announce $d$ when the truth is $p$. You do not know $p$, but the [[b:posterior]] says how plausible each value is, so you can average the loss over it. That average is the [[a:expected loss]] of the guess:

$$\qa{\text{expected loss}(d)} = \sum_p \qb{\Pr(p \mid \text{data})} \times \text{loss}(d, p)$$

In the figure, the [[b:dots]] are the posterior and the [[a:curve]] is this sum, worked out for every $d$. The best point estimate is the $d$ at the bottom of the curve.

For **absolute loss**, $|d - p|$, that is always the **median**. Move a guess a little to the right: you get closer to every dot on your right and further from every dot on your left. That pays as long as more than half the dots are on your right, and stops paying at the median.`,
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example: an expected loss by hand',
      body: c => md`
A posterior with only three possible values:

- $p = ${c.toy.p[0]}$ with probability ${c.toy.w[0]}
- $p = ${c.toy.p[1]}$ with probability ${c.toy.w[1]}
- $p = ${fmt(c.toy.p[2], 1)}$ with probability ${c.toy.w[2]}

Find the expected absolute loss of the guess $d = 0.8$.`,
      lines: [
        c => md`List the distance from the guess to each possible truth: $|0.8 - ${c.toy.p[0]}| = 0.2$, $|0.8 - ${c.toy.p[1]}| = 0$, $|0.8 - ${fmt(c.toy.p[2], 1)}| = 0.2$.`,
        c => md`Weight each distance by the probability of that truth: $${c.toy.w[0]} \times 0.2$, $${c.toy.w[1]} \times 0$, $${c.toy.w[2]} \times 0.2$.`,
        c => md`Add them up: expected loss $= ${fmt(c.toy.w[0] * 0.2, 2)} + 0 + ${fmt(c.toy.w[2] * 0.2, 2)} = ${fmt(c.toyAns, 2)}$.`,
        c => md`Compare the other candidates: guessing ${c.toy.p[0]} costs ${fmt(c.toyAll[0], 2)} on average and guessing ${fmt(c.toy.p[2], 1)} costs ${fmt(c.toyAll[2], 2)}. So 0.8, the median of this posterior, is the best of the three.`,
      ],
      ask: md`Why is each distance multiplied by a probability, instead of taking the plain average of the three distances?`,
      options: [
        { text: 'A miss of a given size only happens when that value of p is the truth, so it should count as often as that value is plausible', correct: true, why: md`The expected loss is a long-run average over what the truth might be. A plain average would treat the three values as equally plausible, which is a different posterior.` },
        { text: 'Only the most plausible value matters, and the weights pick it out', misconception: 'mode-is-best-guess', why: md`All three values contribute. A less plausible value far from the guess can cost more than a plausible one nearby.` },
        { text: 'Multiplying by numbers below 1 makes the loss as small as possible', misconception: 'slip', why: md`The weights do not minimise anything. They are fixed by the posterior. The minimising is done by choosing $d$.` },
      ],
    },
    {
      kind: 'numeric', phase: 'practice', id: 'expected-abs-loss-by-hand', support: true,
      title: 'Your turn, same recipe',
      body: c => md`
A posterior has three possible values:

- $p = ${c.toy2.p[0]}$ with probability ${c.toy2.w[0]}
- $p = ${c.toy2.p[1]}$ with probability ${c.toy2.w[1]}
- $p = ${c.toy2.p[2]}$ with probability ${c.toy2.w[2]}

$$\text{expected loss}(d) = \sum_p \Pr(p) \times |d - p|$$

What is the expected absolute loss of the guess $d = ${c.toy2.d}$?`,
      answer: c => ({ value: c.toy2Ans, tol: 0.004 }),
      digits: 2,
      hints: [c => md`For each possible $p$, work out $|${c.toy2.d} - p|$, multiply by its probability, and add up.`, c => md`$${c.toy2.w[0]} \times 0.3 + ${c.toy2.w[1]} \times 0 + ${c.toy2.w[2]} \times 0.4$`],
      feedback: {
        right: c => md`$${c.toy2.w[0]} \times 0.3 + ${c.toy2.w[1]} \times 0 + ${c.toy2.w[2]} \times 0.4 = ${fmt(c.toy2Ans, 2)}$. Guessing ${c.toy2.p[0]} would cost ${fmt(c.toy2Others[0], 2)} and guessing ${c.toy2.p[2]} would cost ${fmt(c.toy2Others[1], 2)}, so the median wins again.`,
        wrong: c => md`Average the distances from ${c.toy2.d}, weighted by probability: $${c.toy2.w[0]} \times 0.3 + ${c.toy2.w[1]} \times 0 + ${c.toy2.w[2]} \times 0.4$.`,
      },
    },
    {
      kind: 'interact', phase: 'practice', id: 'squared-loss-minimum',
      title: 'Change the loss, change the estimate',
      body: c => md`
**Squared loss** is $(d - p)^2$: missing by 0.4 costs four times as much as missing by 0.2, not twice as much. Large misses are punished heavily.

The figure shows the posterior for 3 W in 3 tosses as ${c.nDots} equally likely values, with the expected loss of every guess above it. Under absolute loss the best guess is the median, ${fmt(c.bestAbs, 2)}.

**Switch to squared loss and drag the guess to its minimum.**`,
      widget: c => lossFigure(c, { choose: true, start: c.bestAbs, lines: true }),
      check: (c, w) => (w.loss !== 'squared' ? { ok: false, msg: md`Switch the loss function to **squared** first.` } : Math.abs(w.d - c.bestSq) < 0.02 ? true : { ok: false, msg: md`Expected squared loss ${fmt(w.value, 4)}. The minimum is ${fmt(c.minSq, 4)}.` }),
      solution: c => ({ loss: 'squared', d: c.bestSq }),
      hints: [md`After switching, the lowest point of the curve has moved a little to the left, towards the long tail.`, md`It sits on the dashed line marked "mean".`],
      feedback: {
        right: c => md`
Under squared loss the best guess is ${fmt(c.bestSq, 2)}, the posterior **mean**, with an expected loss of ${fmt(c.minSq, 3)}. The biggest possible misses are against the low values in the tail, so the guess moves towards them as insurance.

Same posterior, same data, a different "best estimate", only because the cost of errors was defined differently. Squared loss is the one behind least squares and the habit of reporting averages.`,
        wrong: md`Switch the loss function to squared, then follow the curve to its lowest point.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'summaries-agree-when-symmetric',
      body: c => md`
For the globe posterior from 6 W in 9 tosses (flat prior), the mean is ${fmt(c.globe.mean, 2)}, the median ${fmt(c.globe.median, 2)} and the mode ${fmt(c.globe.mode, 2)}. For 3 W in 3 tosses they are ${fmt(c.three.mean, 2)}, ${fmt(c.three.median, 2)} and ${fmt(c.three.mode, 0)}.

Why do the three agree so much better in the first case?`,
      options: c => [
        { text: 'The first posterior is close to symmetric with one hump, and for such a shape mean, median and mode nearly coincide', correct: true, why: md`When the three agree, the choice of loss hardly matters and any of them is a fair summary. When they disagree, the disagreement is itself information: the posterior is skewed, and one number will hide that.` },
        { text: 'Nine tosses are enough data for the estimates to be correct', why: md`Agreement between summaries says the posterior is nearly symmetric. It says nothing about whether the model is right, and nine tosses still leave a wide posterior.` },
        { text: 'The flat prior was a better choice for the first data set', why: md`The prior is the same in both. The difference is the shape of the posterior: 3 W in 3 tosses pushes it against the boundary at 1.` },
        { text: 'The mean is the typical value of any posterior, and the first posterior happens to show it', misconception: 'mean-is-typical', why: md`In the skewed posterior the mean, ${fmt(c.three.mean, 2)}, sits well below where most of the probability is. The mean is only "typical" when the shape is symmetric.` },
      ],
      hints: [md`Think about the shapes of the two posteriors: one is pressed against the boundary at 1.`],
    },
    {
      kind: 'choice', phase: 'transfer', id: 'lopsided-loss-wind',
      title: 'A lopsided cost',
      body: c => md`
A forecaster's posterior for tomorrow's peak wind speed is a normal distribution with mean ${c.wind.mu} km/h and standard deviation ${c.wind.sd} km/h, so its mean, median and mode are all ${c.wind.mu}.

One number has to be announced, and an evacuation depends on it. Announcing 1 km/h **too low** is judged ${c.UNDER} times as costly as announcing 1 km/h too high.

Which number minimises the expected loss?`,
      options: c => [
        { text: `About ${fmt(c.windQ, 0)} km/h, the 75th percentile of the posterior`, correct: true, why: md`If erring low is the expensive mistake, shade the guess upwards until the two risks balance: ${c.UNDER} times as much probability below the guess as above it, mirroring the ${c.UNDER} to 1 costs. That is the ${fmt(100 * c.windShare, 0)}th percentile, ${fmt(c.windQ, 1)} km/h. Minimising the expected loss numerically gives ${fmt(c.windBest, 1)}.` },
        { text: `${c.wind.mu} km/h: mean, median and mode agree, so the estimate is settled`, misconception: 'estimate-ignores-costs', why: md`They agree because the posterior is symmetric, and that settles the question only for even-handed losses. A point estimate answers a decision problem, and here the costs are lopsided.` },
        { text: `About ${fmt(2 * c.wind.mu - c.windQ, 0)} km/h, the 25th percentile`, misconception: 'slip', why: md`That is the right distance in the wrong direction. A lower announcement makes "too low" more likely, and that is the costly mistake.` },
        { text: 'The highest wind speed the posterior allows, to be safe', why: md`A normal posterior has no highest value, and announcing something extreme ignores the cost of erring high, which is smaller here but not zero.` },
      ],
      hints: [md`Start at the median and ask which direction of error you would rather risk.`, c => md`The balance point has ${c.UNDER} parts of the probability below it for every 1 part above.`],
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-loss-functions',
      title: 'From memory',
      body: md`Without looking back: what is a loss function, how does it turn a posterior into one "best" number, and which numbers do absolute loss and squared loss pick?`,
      model: md`
A loss function states the cost of announcing $d$ when the truth is $p$. Averaging that cost over the posterior gives the expected loss of each guess, and the best point estimate is the guess with the smallest expected loss.

Absolute loss picks the posterior **median**. Squared loss picks the posterior **mean**. Lopsided costs move the best guess towards the cheaper kind of error. So a point estimate is not a property of the posterior alone: it depends on what errors cost.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: c => md`
- Mean, median and mode are all candidates for "the estimate". On a skewed posterior they can differ a lot: ${fmt(c.three.mean, 2)}, ${fmt(c.three.median, 2)} and ${fmt(c.three.mode, 0)} for 3 W in 3 tosses.
- A **loss function** states the cost of each possible error. The best point estimate minimises the **expected loss** over the posterior.
- **Absolute loss** picks the **median**. **Squared loss** picks the **mean**. A loss that only rewards landing within a hair of the truth picks a value next to the mode (here ${fmt(c.bestWindow, 2)} for a window of ±0.01).
- Lopsided costs move the best guess towards the cheaper kind of error.
- Without a stated loss there is no single best number. Report the posterior, or an interval with a point.

Next: running the model forwards to simulate data, and using the simulations to check the model.`,
    },
  ],
};
