import { md, fmt } from '../../../app/runtime/md.js';

const big = n => (Number.isFinite(n) ? Math.round(n).toLocaleString('en-GB') : '–');

export default {
  id: 'm30-maxent-links',
  title: 'Maximum entropy and link functions',
  track: 'modelling',
  minutes: 15,
  question: 'Why a binomial likelihood for a count out of n and a normal for a measurement, and what has to change in a linear model when the thing it predicts is a probability or a count?',
  summary: 'Justify a likelihood by the constraints on the outcome, and explain why a model for a probability or a count needs a link function that makes effects non-constant on the outcome scale.',
  prereqs: ['m21-entropy', 'm29-diagnostics'],
  sources: [
    { book: 'sr', chapter: 10, section: '10.1' },
    { book: 'sr', chapter: 10, section: '10.2' },
    { book: 'sr', chapter: 10, section: '10.3' },
    { note: '10 - Big Entropy and the Generalized Linear Model' },
  ],
  misconceptions: {
    'maxent-means-flat': 'Taking maximum entropy to mean the flat distribution, whatever the constraints',
    'likelihood-from-histogram': 'Choosing a likelihood by the look of the outcome\'s histogram instead of by the constraints on the outcome',
    'log-link-reading-for-logit': 'Reading a logit coefficient as a constant factor on the probability, which is the log link\'s reading for a count',
  },

  setup({ E }) {
    const { lgamma, logistic } = E.special, H = E.bayes.entropy, S = E.summary;
    // Ten pebbles in five buckets: number of ways to produce each set of counts, and its entropy.
    const nPeb = 10;
    const ways = q => Math.round(Math.exp(lgamma(S.sum(q) + 1) - S.sum(q.map(v => lgamma(v + 1)))));
    const describe = counts => ({ counts, ways: ways(counts), H: H(counts.map(v => v / nPeb)) });
    const pebbles = [['A', [0, 0, 10, 0, 0]], ['B', [0, 1, 8, 1, 0]], ['C', [0, 2, 6, 2, 0]], ['D', [1, 2, 4, 2, 1]], ['E', [2, 2, 2, 2, 2]]]
      .map(([name, counts]) => ({ name, ...describe(counts) }));
    // The explore figure: a symmetric arrangement set by two sliders.
    const arrange = (inner, outer) => describe([outer, inner, nPeb - 2 * inner - 2 * outer, inner, outer]);
    let maxWays = 0;
    for (let i = 0; i <= 3; i++) for (let o = 0; o <= 2; o++) maxWays = Math.max(maxWays, arrange(i, o).ways);

    // Generalised normal with variance 1: density and entropy as a function of the shape.
    const gn = shape => {
      const logAlpha = 0.5 * (lgamma(1 / shape) - lgamma(3 / shape)), alpha = Math.exp(logAlpha);
      const logNorm = Math.log(shape) - Math.log(2) - logAlpha - lgamma(1 / shape);
      return { pdf: x => Math.exp(logNorm - (Math.abs(x) / alpha) ** shape), H: 1 / shape - logNorm };
    };
    const hNormal = 0.5 * Math.log(2 * Math.PI * Math.E);
    const shapes = Array.from({ length: 31 }, (_, i) => 1 + i / 10);
    const bestShape = shapes[S.argmax(shapes.map(s => gn(s).H))];

    // Two draws from a bag, outcomes ww, bw, wb, bb. Candidates with expected number of blue = 1.
    const blue = [0, 1, 1, 2], ev = q => S.sum(q.map((v, i) => v * blue[i]));
    const cand = (name, text, q) => ({ name, text, q, H: H(q), ev: ev(q) });
    const cands = [
      cand('A', '1/4, 1/4, 1/4, 1/4', [1 / 4, 1 / 4, 1 / 4, 1 / 4]),
      cand('B', '2/6, 1/6, 1/6, 2/6', [2 / 6, 1 / 6, 1 / 6, 2 / 6]),
      cand('C', '1/6, 2/6, 2/6, 1/6', [1 / 6, 2 / 6, 2 / 6, 1 / 6]),
      cand('D', '1/8, 4/8, 2/8, 1/8', [1 / 8, 4 / 8, 2 / 8, 1 / 8]),
    ];
    // Expected value 1.4: candidates, and many random distributions with that expected value.
    const target14 = 1.4, p14 = target14 / 2;
    const binom07 = [(1 - p14) ** 2, p14 * (1 - p14), (1 - p14) * p14, p14 ** 2];
    const c14 = [
      cand('P', '0.09, 0.21, 0.21, 0.49', binom07),
      cand('Q', '0.10, 0.20, 0.20, 0.50', [0.1, 0.2, 0.2, 0.5]),
      cand('R', '0.20, 0.10, 0.10, 0.60', [0.2, 0.1, 0.1, 0.6]),
      cand('S', '0.25, 0.25, 0.25, 0.25', [0.25, 0.25, 0.25, 0.25]),
    ];
    const r = new E.RNG('m30-sim'), nSim = 100000;
    let simMax = -Infinity, simBest = null;
    for (let i = 0; i < nSim; i++) {
      const x = [r.uniform(), r.uniform(), r.uniform()];
      const x4 = (target14 * (x[0] + x[1] + x[2]) - x[1] - x[2]) / (2 - target14);
      const s = x[0] + x[1] + x[2] + x4, q = [...x, x4].map(v => v / s), h = H(q);
      if (h > simMax) { simMax = h; simBest = q; }
    }
    const hBinom07 = H(binom07);

    // Links.
    const lin = { a: 0.5, b: 0.15 }, linAt = x => lin.a + lin.b * x, logitAt = x => logistic((lin.b / 0.25) * x);
    const stepLogit = at => logistic(at + 1) - logistic(at);
    const beta = 0.7, alpha = 1, lam = x => Math.exp(alpha + beta * x);
    return {
      nPeb, pebbles, arrange, maxWays, gn, hNormal, bestShape, cands, target14, c14, nSim, simMax, simBest, binom07, hBinom07,
      lin, linAt, logitAt, stepLogit, logistic, step0: stepLogit(0), step4: stepLogit(4), p0: logistic(0), p1: logistic(1), p4: logistic(4), p5: logistic(5), eFactor: Math.E,
      beta, alpha, lam, factor: Math.exp(beta), lam2: lam(2), lam3: lam(3), lam7: lam(7), lam8: lam(8),
    };
  },

  claims: [
    c => c.pebbles.map(p => p.ways).join() === '1,90,1260,37800,113400',
    c => c.pebbles.every((p, i) => i === 0 || (p.ways > c.pebbles[i - 1].ways && p.H > c.pebbles[i - 1].H)),   // more ways, more entropy
    c => Math.abs(c.pebbles[4].H - Math.log(5)) < 1e-12,
    c => c.maxWays === c.pebbles[4].ways && c.arrange(2, 2).ways === c.maxWays && c.arrange(0, 0).ways === 1,
    c => [[3, 2], [3, 1], [3, 0], [2, 1], [1, 2]].every(([i, o]) => c.arrange(i, o).ways < c.maxWays && c.arrange(i, o).counts[2] >= 0),
    c => c.bestShape === 2 && Math.abs(c.gn(2).H - c.hNormal) < 1e-9,
    c => [1, 1.5, 1.9, 2.1, 3, 4].every(s => c.gn(s).H < c.gn(2).H),
    c => Math.abs(c.gn(2).pdf(0) - 1 / Math.sqrt(2 * Math.PI)) < 1e-9,
    c => c.cands.every(d => Math.abs(d.ev - 1) < 1e-12),
    c => c.cands.slice(1).every(d => d.H < c.cands[0].H),
    c => Math.abs(c.cands[0].H - Math.log(4)) < 1e-12,
    c => c.c14.slice(0, 3).every(d => Math.abs(d.ev - c.target14) < 1e-12) && Math.abs(c.c14[3].ev - 1) < 1e-12,
    c => c.c14[0].H > c.c14[1].H && c.c14[0].H > c.c14[2].H && c.c14[3].H > c.c14[0].H,     // the flat one has more entropy but breaks the constraint
    c => c.simMax <= c.hBinom07 && c.hBinom07 - c.simMax < 1e-4,                              // nothing beats the binomial; the best comes close
    c => c.simBest.every((v, i) => Math.abs(v - c.binom07[i]) < 0.01),
    c => c.linAt(6) > 1 && c.linAt(-6) < 0 && c.logitAt(6) < 1 && c.logitAt(-6) > 0 && c.linAt(1) < 1 && c.linAt(1) > 0,
    c => Math.abs(c.step0 - 0.231) < 0.001 && c.step4 < 0.012 && c.stepLogit(4.5) < 0.01 && c.stepLogit(0) > 0.2,
    c => Math.abs(c.lam3 / c.lam2 - c.factor) < 1e-9 && Math.abs(c.lam8 / c.lam7 - c.factor) < 1e-9,
    c => c.lam8 - c.lam7 > 30 * (c.lam3 - c.lam2),
  ],

  steps: [
    {
      kind: 'read', phase: 'hook',
      title: 'Why this likelihood?',
      body: c => md`
So far every outcome got a normal likelihood. The models ahead use binomial and Poisson likelihoods. The choice is not a matter of taste, and it is not made by looking at a histogram of the outcome. It follows from one principle, which starts with a game.

Throw **${c.nPeb} numbered pebbles** into **5 buckets**, each pebble equally likely to land in any bucket. Every individual arrangement of the numbered pebbles is equally likely. But you only record the *counts* per bucket, and very different numbers of arrangements give the same counts.

Five possible results:

${c.pebbles.map(p => `- **${p.name}**: ${p.counts.join(', ')}`).join('\n')}

Result A can happen in exactly one way: every pebble in the middle bucket.`,
    },
    {
      kind: 'predict', phase: 'hook',
      title: 'Which result is easiest to get?',
      body: c => md`
Ten numbered pebbles, five buckets, and five possible sets of bucket counts:

${c.pebbles.map(p => `- **${p.name}**: ${p.counts.join(', ')}`).join('\n')}

Which can happen in the largest number of ways?`,
      options: [
        { text: 'E, the perfectly even one', correct: true, why: md`Spreading the pebbles evenly leaves the most freedom over which pebble goes where.` },
        { text: 'D, because it has the most different counts', why: md`Variety in the counts is not what matters. Evenness is.` },
        { text: 'A, the most concentrated one', why: md`A can happen in exactly one way.` },
        { text: 'They are all equally likely', why: md`Each *arrangement* is equally likely, but the results group very different numbers of arrangements.` },
      ],
      reveal: md`Count them next: the figure reports the number of ways for any symmetric set of counts you build.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'Count the ways',
      body: c => md`
Bars: how many of the ${c.nPeb} pebbles sit in each bucket. The sliders move pebbles out of the middle bucket, to the two buckets next to it and to the two end buckets.

Under the plot: the number of ways $W$ to get these counts, and the **entropy** of the shares, the measure of spread from the lesson on entropy.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          controls: [
            { id: 'inner', label: 'pebbles in each bucket next to the middle', min: 0, max: 3, step: 1, value: 0 },
            { id: 'outer', label: 'pebbles in each end bucket', min: 0, max: 2, step: 1, value: 0 },
          ],
          height: 260,
          view: s => {
            const a = c.arrange(s.inner, s.outer);
            return {
              x: [0.4, 5.6], y: [0, c.nPeb], xLabel: 'bucket', yLabel: 'pebbles',
              bars: { xs: [1, 2, 3, 4, 5], hs: a.counts, width: 0.8 },
              readout: md`Counts **${a.counts.join(', ')}**: $W$ = **${big(a.ways)}** ${a.ways === 1 ? 'way' : 'ways'}, entropy **${a.H.toFixed(2)}**.`,
              out: { ways: a.ways, H: a.H },
            };
          },
        },
      }),
      goal: 'Find the counts that can happen in the largest number of ways.',
      done: (c, w) => w.ways === c.maxWays,
      solution: () => ({ inner: 2, outer: 2 }),
      feedback: {
        right: c => md`
The even result wins, with ${big(c.maxWays)} ways against 1 for the result with everything in the middle. Moving just two pebbles out of the middle already gives ${c.pebbles[1].ways} ways.

The entropy rose and fell with the number of ways at every setting. That is not a coincidence, as the next screen says.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'Maximum entropy',
      body: c => md`
The entropy of a distribution with probabilities $p_i$ is

$$H = -\sum_i \qa{p_i} \log \qa{p_i}$$

In the figure, $\qa{p_i}$ is [[a:the height of bar $i$]] divided by ${c.nPeb}. The five results:

${c.pebbles.map(p => `- **${p.name}** (${p.counts.join(', ')}): ${big(p.ways)} ${p.ways === 1 ? 'way' : 'ways'}, entropy ${p.H.toFixed(2)}`).join('\n')}

Entropy puts them in the same order as the number of ways. For many pebbles, the log of the number of ways per pebble approaches the entropy.

This is the **maximum entropy** principle. Among the distributions that satisfy what you know (the **constraints**), bet on the one with the largest entropy: it can come about in the most ways, so it assumes the least beyond the constraints. Here the only constraint was "five buckets", and the answer is flat. Other constraints give other answers.`,
    },
    {
      kind: 'read', phase: 'name',
      title: 'From the likelihood to the linear model',
      body: md`
Constraints on the outcome pick the likelihood. A continuous outcome with a finite variance gives the normal. A count of events out of $n$ trials with a constant chance gives the binomial. You will check both.

The second likelihood brings a new problem. Its parameter $p$ must stay between 0 and 1, and a straight line $\alpha + \beta x$ does not. A **generalised linear model** joins them with a **link function** $f$:

$$f(p_i) = \alpha + \beta x_i$$

Two links cover most models.

- The **logit link** is for a probability: $\text{logit}(p) = \log\frac{p}{1-p}$, the **log-odds**. It maps $(0, 1)$ onto the whole real line. Its inverse is the **logistic** function.
- The **log link** is for a positive quantity such as an expected count $\lambda$: $\log \lambda = \alpha + \beta x$, so $\lambda = \exp(\alpha + \beta x)$.`,
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example: two candidates, one constraint',
      body: c => md`
Draw two marbles from a bag, each blue (b) or white (w). The possible sequences are ww, bw, wb, bb. All you know is that the expected number of blue marbles is 1. Two candidate distributions over the four sequences:

- **A**: ${c.cands[0].text}
- **D**: ${c.cands[3].text}

Which should you use?`,
      lines: [
        c => md`Check the constraint for A: expected blue $= 0 \times \tfrac14 + 1 \times \tfrac14 + 1 \times \tfrac14 + 2 \times \tfrac14 = ${fmt(c.cands[0].ev, 0)}$.`,
        c => md`Check it for D: $0 \times \tfrac18 + 1 \times \tfrac48 + 1 \times \tfrac28 + 2 \times \tfrac18 = ${fmt(c.cands[3].ev, 0)}$. Both satisfy what you know.`,
        c => md`Entropy of A: four equal shares, so $H = \log 4 = ${c.cands[0].H.toFixed(3)}$.`,
        c => md`Entropy of D: $-\left(\tfrac18\log\tfrac18 + \tfrac48\log\tfrac48 + \tfrac28\log\tfrac28 + \tfrac18\log\tfrac18\right) = ${c.cands[3].H.toFixed(3)}$.`,
        md`A has the larger entropy, so choose A. It is what a **binomial** distribution with two draws and $p = 0.5$ gives to each sequence.`,
      ],
      ask: md`Both candidates satisfy the constraint. What justifies preferring the one with the larger entropy?`,
      options: [
        { text: 'It can arise in more ways while still meeting the constraint, so it builds in the fewest extra assumptions', correct: true, why: md`D says that the sequence bw is twice as likely as wb. Nothing you know supports that. A adds nothing of the kind.` },
        { text: 'The flat distribution is always the maximum entropy answer', misconception: 'maxent-means-flat', why: md`Only when the constraints allow it. Here an expected value of 1 happens to permit a flat answer. Change the constraint and the flat distribution is ruled out.` },
        { text: 'It fits the observed data better', misconception: 'likelihood-from-histogram', why: md`No data have been seen yet. The choice is made from what is known about the outcome before observing it.` },
      ],
    },
    {
      kind: 'numeric', phase: 'practice', id: 'pebble-ways', support: true,
      title: 'Your turn',
      body: md`
Ten numbered pebbles go into five buckets. The number of ways to get bucket counts $n_1, \dots, n_5$ is

$$W = \frac{10!}{n_1!\, n_2!\, n_3!\, n_4!\, n_5!}$$

(with $0! = 1$ and $1! = 1$).

In how many ways can you get the counts 0, 1, 8, 1, 0?`,
      answer: c => ({ value: c.pebbles[1].ways, tol: 0.5 }),
      digits: 0,
      hints: [md`Only the $8!$ in the denominator is larger than 1, so $W = 10!/8!$.`, md`$10!/8! = 10 \times 9$.`],
      feedback: {
        right: c => md`$10!/8! = 10 \times 9 = ${c.pebbles[1].ways}$: choose which pebble lands in the second bucket (10 choices), then which lands in the fourth (9 choices).`,
        wrong: md`Everything in the denominator is 1 except $8!$. So $W = 10!/8! = 10 \times 9$.`,
      },
    },
    {
      kind: 'interact', phase: 'practice', id: 'maxent-fixed-variance',
      title: 'Constraint: a fixed variance',
      body: md`
Suppose all you know about a continuous quantity is that it has a certain, finite variance. A flat density over the whole real line cannot integrate to one, so probability has to be gathered near the mean somehow.

Every curve this slider produces has **the same variance (1)**. The shape goes from sharply peaked with heavy tails to flat-topped with thin tails. The dashed curve is the normal distribution.

**Find the shape with the largest entropy.**`,
      widget: c => ({
        type: 'fnplot',
        params: {
          controls: [{ id: 'shape', label: 'shape', min: 1, max: 4, step: 0.1, value: 1 }],
          height: 270, directLabels: false,
          view: s => {
            const g = c.gn(s.shape), ref = c.gn(2);
            return {
              x: [-4, 4], y: [0, 0.75], xLabel: 'value', yLabel: 'density',
              curves: [{ fn: g.pdf, color: 0, area: true, label: 'chosen shape' }, { fn: ref.pdf, color: 1, dash: true, label: 'normal' }],
              readout: md`Shape **${s.shape.toFixed(1)}**, variance 1, entropy **${g.H.toFixed(4)}**.`,
              out: { H: g.H },
            };
          },
        },
      }),
      check: (c, w) => (Math.abs(w.shape - c.bestShape) < 0.05 ? true : { ok: false, msg: md`Entropy here is ${w.H.toFixed(4)}. Nudge the slider both ways and follow the entropy upwards.` }),
      solution: c => ({ shape: c.bestShape }),
      hints: [md`Read the entropy under the plot as you move. It rises, peaks and falls.`, md`The peak is where the curve coincides with the dashed normal curve.`],
      feedback: {
        right: c => md`Shape ${c.bestShape} is the normal distribution, with entropy ${c.hNormal.toFixed(4)}. Both the peaked curves and the flat-topped ones have less. In fact no distribution of any shape with this variance has more.

So if all you are willing to say about a continuous outcome is that it has a finite variance, the normal is the most conservative likelihood: it assumes the least beyond that.`,
        wrong: md`Not yet.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'maxent-binomial-candidates',
      title: 'Constraint: an expected count that rules out flat',
      body: c => md`
Two marbles are drawn from a bag, each blue or white. The possible sequences are ww, bw, wb, bb. This time you know that the expected number of blue marbles is **${c.target14}**.

Four candidate distributions over the four sequences, with their entropies:

${c.c14.map(d => `- **${d.name}**: ${d.text} (entropy ${d.H.toFixed(3)})`).join('\n')}

Which does the maximum entropy principle choose?`,
      options: c => [
        { text: 'P', correct: true, why: md`P, Q and R all have an expected count of ${c.target14}, and P has the largest entropy of the three. P is the binomial with two draws and $p = ${c.target14 / 2}$. Out of ${big(c.nSim)} random distributions with this expected value, the largest entropy found was ${c.simMax.toFixed(4)}, at probabilities ${c.simBest.map(v => v.toFixed(2)).join(', ')}. The binomial's is ${c.hBinom07.toFixed(4)}. None of the random ones beat it.` },
        { text: 'S, because it has the largest entropy of the four', misconception: 'maxent-means-flat', why: c => md`S has an expected count of ${fmt(c.c14[3].ev, 0)}, not ${c.target14}. It breaks the constraint, so it is not a candidate at all. Maximum entropy is always *subject to* what you know.` },
        { text: 'Q', why: c => md`Q meets the constraint, but its entropy (${c.c14[1].H.toFixed(3)}) is a little below P's (${c.c14[0].H.toFixed(3)}).` },
        { text: 'R', why: c => md`R meets the constraint, but it piles probability on bb and ww and has the lowest entropy of the three that do (${c.c14[2].H.toFixed(3)}).` },
      ],
      hints: [md`First rule out any candidate whose expected number of blue marbles is not the stated one. The expected number is $P(\text{bw}) + P(\text{wb}) + 2P(\text{bb})$.`],
    },
    {
      kind: 'interact', phase: 'practice', id: 'line-breaks-bounds',
      title: 'A straight line does not know about limits',
      body: md`
A binomial likelihood has a parameter $p$, a probability, and you want $p$ to depend on a predictor $x$. The habit from linear regression is $p = \alpha + \beta x$.

Drag the marker along $x$ and read off what the straight line predicts. The shaded band is where a probability can be.

**Put the marker at an $x$ where the straight line predicts an impossible probability, then switch to the logit link and look at the same $x$.**`,
      widget: c => ({
        type: 'fnplot',
        params: {
          controls: [{ id: 'link', label: 'model for p', options: ['straight line', 'logit link'], value: 'straight line' }],
          handles: [{ id: 'at', axis: 'x', value: 1, label: 'x' }],
          height: 280,
          view: s => {
            const f = s.link === 'logit link' ? c.logitAt : c.linAt, p = f(s.at);
            return {
              x: [-6, 6], y: [-0.5, 1.5], xLabel: 'predictor x', yLabel: 'predicted p',
              rects: [{ x1: -6, x2: 6, y1: 0, y2: 1, color: 1, opacity: 0.1 }],
              curves: [{ fn: f, color: 0 }],
              hlines: [{ y: 1, dash: true }, { y: 0, dash: true }],
              points: [{ x: s.at, y: p, color: 0, r: 6 }],
              readout: md`At $x$ = ${s.at.toFixed(1)} the model says $p$ = **${p.toFixed(2)}**${p > 1 || p < 0 ? ', which is not a probability' : ''}.`,
              out: { p, impossible: p > 1 || p < 0 },
            };
          },
        },
      }),
      check: (c, w) => {
        const bad = c.linAt(w.at) > 1 || c.linAt(w.at) < 0;
        if (w.link === 'logit link' && bad) return true;
        return { ok: false, msg: bad ? md`The straight line says $p$ = ${c.linAt(w.at).toFixed(2)} here. Now switch the model to the logit link.` : md`At this $x$ the straight line still gives a possible value, ${c.linAt(w.at).toFixed(2)}. Move the marker further out.` };
      },
      solution: () => ({ at: 5, link: 'logit link' }),
      hints: [md`Drag the marker towards either end of the axis until the readout says the value is not a probability.`, md`Then choose "logit link" in the menu, leaving the marker where it is.`],
      feedback: {
        right: (c, w) => md`At $x$ = ${w.at.toFixed(1)} the straight line says ${c.linAt(w.at).toFixed(2)}. With the link the prediction is ${w.p.toFixed(2)}: it flattens as it approaches the boundary and never crosses it. The linear model is free to take any value, and the link maps that unrestricted scale onto the parameter's restricted range.`,
        wrong: md`Not yet.`,
      },
    },
    {
      kind: 'interact', phase: 'practice', id: 'link-step',
      title: 'One unit on the link scale',
      body: md`
The curve is the inverse of a link function: it turns a value of the linear model into the parameter. The marked step is **+1 on the link scale**, starting where you choose.

- Logit link: the linear model is the log-odds, and the curve gives the probability $p$.
- Log link: the linear model is $\log \lambda$, and the curve gives the expected count $\lambda$.

Find a starting point where that step changes $p$ by less than 0.01. **Press Check with logit selected.** Then try the log link to compare.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          controls: [
            { id: 'link', label: 'link', options: ['logit', 'log'], value: 'logit' },
            { id: 'at', label: 'start (link scale)', min: -6, max: 6, step: 0.1, value: 0 },
          ],
          height: 290,
          view: s => {
            const isLogit = s.link === 'logit', f = isLogit ? c.logistic : Math.exp;
            const y0 = f(s.at), y1 = f(s.at + 1), diff = y1 - y0;
            return {
              x: [-7, 7.5], y: isLogit ? [0, 1] : [0, 1200], xLabel: isLogit ? 'linear model (log-odds)' : 'linear model (log of the expected count)', yLabel: isLogit ? 'probability p' : 'expected count λ',
              curves: [{ fn: f, color: 1 }],
              segments: [{ x1: s.at, y1: y0, x2: s.at + 1, y2: y0, dash: '4 3' }, { x1: s.at + 1, y1: y0, x2: s.at + 1, y2: y1, color: 'var(--foreground)', width: 3 }],
              points: [{ xs: [s.at], ys: [y0], color: 0, r: 6, label: 'start' }, { xs: [s.at + 1], ys: [y1], color: 3, r: 6, label: 'start + 1' }],
              readout: isLogit
                ? md`From log-odds ${s.at.toFixed(1)} to ${(s.at + 1).toFixed(1)}: $p$ goes from **${y0.toFixed(4)}** to **${y1.toFixed(4)}**, a change of **${diff.toFixed(4)}**.`
                : md`From ${s.at.toFixed(1)} to ${(s.at + 1).toFixed(1)}: $\lambda$ goes from **${y0.toFixed(3)}** to **${y1.toFixed(3)}**, a change of **${diff.toFixed(3)}**. The ratio is ${(y1 / y0).toFixed(2)}, wherever you start.`,
              out: { diff, isLogit },
            };
          },
        },
      }),
      check: (c, w) => (!w.isLogit ? { ok: false, msg: md`Select the logit link for this check.` } : Math.abs(w.diff) < 0.01 ? true : { ok: false, msg: md`Here the step changes $p$ by ${w.diff.toFixed(3)}. Start further from zero, where the curve is flat.` }),
      solution: () => ({ link: 'logit', at: 4.5 }),
      hints: [md`The vertical bar is the change in $p$. It is tallest in the middle of the curve.`, md`Try starting at 4.5, or at −6.`],
      feedback: {
        right: c => md`Starting from log-odds 0, one unit moves $p$ from ${c.p0.toFixed(2)} to ${c.p1.toFixed(2)}, a change of ${c.step0.toFixed(2)}. Starting from 4, the same unit moves it from ${c.p4.toFixed(3)} to ${c.p5.toFixed(3)}, a change of ${c.step4.toFixed(3)}. An event that is already almost certain cannot become much more probable.

With the log link the step is never a constant amount either. It is a constant *factor*: each unit multiplies $\lambda$ by $e \approx ${c.eFactor.toFixed(2)}$.`,
        wrong: md`Not yet.`,
      },
    },
    {
      kind: 'numeric', phase: 'practice', id: 'log-link-factor',
      body: c => md`
A model for an expected count uses a log link:

$$\log \lambda = ${c.alpha} + ${c.beta}\,x$$

At $x = 2$ the expected count is $\exp(${(c.alpha + 2 * c.beta).toFixed(1)}) \approx ${c.lam2.toFixed(1)}$.

By what **factor** does the expected count change when $x$ increases by 1?`,
      answer: c => ({ value: c.factor, tol: 0.02 }),
      digits: 2,
      hints: [md`Write $\lambda$ at $x + 1$ and divide by $\lambda$ at $x$. The intercept cancels.`, c => md`The factor is $\exp(\beta) = \exp(${c.beta})$.`],
      feedback: {
        right: c => md`$\exp(${c.beta}) \approx ${c.factor.toFixed(2)}$: every unit of $x$ roughly doubles the count. From $x = 2$ to 3 that is an increase of ${(c.lam3 - c.lam2).toFixed(1)}. From $x = 7$ to 8 the same coefficient means an increase of ${(c.lam8 - c.lam7).toFixed(0)}. A log link implies exponential growth, which is why such a model should not be trusted far outside the range of the data.`,
        wrong: c => md`$\lambda(x+1)/\lambda(x) = \exp(\beta) = \exp(${c.beta}) \approx ${c.factor.toFixed(2)}$. It is a ratio, not a difference, and it does not depend on $x$.`,
      },
    },
    {
      kind: 'choice', phase: 'transfer', id: 'logit-coef-probability',
      title: 'Reading a coefficient',
      body: md`
A model for whether a seedling survives its first winter uses a binomial likelihood and a logit link. It reports a coefficient $\beta = 1$ for each extra hour of daily light.

By how much does the probability of survival change when a seedling gets one more hour of light?`,
      options: [
        { text: 'It depends on where the linear model already is, so on the intercept, on the hours of light and on every other predictor', correct: true, why: c => md`From log-odds 0 it is ${c.step0.toFixed(2)}, from log-odds 4 it is ${c.step4.toFixed(3)}. Because all predictors add up inside the same curve, the effect of each one on the probability depends on the values of all the others, even without an explicit interaction term. To understand the model, compute predictions on the probability scale.` },
        { text: 'By 1', misconception: 'link-scale-effect', why: md`A probability cannot go up by 1 from anywhere but 0. The coefficient is a change in log-odds, not in probability.` },
        { text: 'By a fixed amount that you get by applying the logistic function to 1', misconception: 'link-scale-effect', why: md`That would give the probability at log-odds 1, not a change. There is no single change: it varies along the curve.` },
        { text: 'By a factor of e, wherever you start', misconception: 'log-link-reading-for-logit', why: md`That describes the log link. With the logit link it is the *odds* that are multiplied by $e$, and a constant factor on the odds is not a constant factor on the probability.` },
      ],
      hints: [md`Think of a step of 1 along the logistic curve: is its height the same in the middle of the curve and near the top?`],
    },
    {
      kind: 'choice', phase: 'transfer', id: 'maxent-slope-prior',
      title: 'Before collecting data',
      body: md`A slope can take any real value. You specify prior mean zero and variance four. Which continuous prior maximises entropy on this scale?`,
      options: [
        { text: 'A Gaussian with mean zero and variance four', correct: true, why: md`The fixed-variance argument applies to a parameter too. The mean fixes the centre. Check what slopes drawn from this prior imply for observable predictions.` },
        { text: 'A uniform density over the entire real line', why: md`No constant density on this domain integrates to one.` },
        { text: 'A Gaussian with standard deviation four', why: md`The constraint specifies variance. The standard deviation must be its square root.` },
      ],
      hints: [md`Which family maximises entropy on the real line for a given mean and variance?`],
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-maxent-links',
      title: 'From memory',
      body: md`Without looking back: state the maximum entropy principle, and say what a link function is for and what it does to the meaning of a coefficient.`,
      model: md`
Maximum entropy: among the distributions that satisfy the constraints you know, choose the one with the largest entropy. It can arise in the most ways and assumes the least beyond the constraints. A finite variance gives the normal, and a count out of $n$ trials with a constant chance gives the binomial.

A link function connects a linear model, which can take any value, to a parameter with a restricted range: the logit link for a probability, the log link for a positive rate. Because of the link, a coefficient is a change on the link scale (log-odds or log count), not a constant change in the outcome: the same step is large in one place and tiny in another.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: md`
- **Maximum entropy**: among the distributions that satisfy your constraints, choose the one that can arise in the most ways. It assumes the least beyond the constraints, and it is flat only when the constraints allow that.
- A continuous outcome with a finite variance gives the **normal**. Two unordered outcomes with a constant expected count give the **binomial**.
- A **generalised linear model** pairs such a likelihood with a **link function**, so the linear model can range freely while the parameter stays where it must.
- **Logit** link for probabilities, **log** link for positive rates and counts.
- Because of the link, a coefficient is not a constant change in the outcome. To understand a generalised linear model, compute predictions on the outcome scale.

Next: logistic regression, the binomial likelihood with a logit link, fitted to real data.`,
    },
  ],
};
