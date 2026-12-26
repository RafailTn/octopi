import { md, fmt, pct } from '../../../app/runtime/md.js';

// Fixed decimals for values that may round to zero (fmt would switch to scientific notation).
const fx = (x, d = 2) => { const t = x.toFixed(d); return Number(t) === 0 ? (0).toFixed(d) : t; };

export default {
  id: 'm31-logistic',
  title: 'Logistic regression: relative and absolute effects',
  track: 'modelling',
  minutes: 14,
  question: 'A logistic regression reports its priors and its effects in log-odds. What do those numbers say about probabilities, and why can one odds ratio mean a large change for one case and almost none for another?',
  summary: 'Fit a logistic regression with index variables, choose priors by looking at them on the probability scale, and report an effect both as an odds ratio and as a difference in probability.',
  prereqs: ['m30-maxent-links'],
  sources: [
    { book: 'sr', chapter: 11, section: '11.1' },
    { note: '11a - God Spiked the Integers - Binomial and Poisson Regression' },
  ],
  misconceptions: {
    'same-odds-ratio-same-change': 'Expecting one odds ratio to give the same change in probability whatever the baseline',
    'small-absolute-means-unimportant': 'Dismissing a relative effect because the absolute change is small at one baseline',
  },
  data: { d: 'rethinking/chimpanzees' },

  setup({ data, E }) {
    const { logistic, logit } = E.special, S = E.summary;
    const N01 = E.dist.normal(0, 1);
    const labs = ['R/N', 'L/N', 'R/P', 'L/P'];
    // treatment index 0..3: prosocial option on the right/left, without/with a partner
    const rows = data.d.map(r => ({ actor: r.actor - 1, tr: r.prosoc_left + 2 * r.condition, y: r.pulled_left }));
    const nActors = 7, nPulls = rows.length;
    const perActor = Array.from({ length: nActors }, (_, a) => { const rs = rows.filter(r => r.actor === a); return { n: rs.length, left: S.sum(rs.map(r => r.y)) }; });

    // --- priors on the probability scale -------------------------------------------------
    // Exact share of prior mass in each tenth of the probability scale when logit(p) ~ Normal(0, omega).
    const priorBins = omega => Array.from({ length: 10 }, (_, i) => {
      const hi = i === 9 ? 1 : N01.cdf(logit((i + 1) / 10) / omega), lo = i === 0 ? 0 : N01.cdf(logit(i / 10) / omega);
      return hi - lo;
    });
    const evenness = omega => { const b = priorBins(omega); return Math.max(...b) / Math.min(...b); };
    const edgeShare = omega => { const b = priorBins(omega); return b[0] + b[9]; };
    // Prior for the difference between two treatments, by simulation.
    const pr = new E.RNG('m31-prior');
    const priorDiff = sb => Array.from({ length: 10000 }, () => { const a = pr.normal(0, 1.5), b1 = pr.normal(0, sb), b2 = pr.normal(0, sb); return Math.abs(logistic(a + b1) - logistic(a + b2)); });
    const dWide = priorDiff(10), dTight = priorDiff(0.5);

    // --- the model: logit(p) = a[actor] + b[treatment], a ~ Normal(0, 1.5), b ~ Normal(0, 0.5) ---
    // glm with a normal prior finds the posterior mode and curvature: the quadratic approximation.
    const X = rows.map(r => { const x = new Array(11).fill(0); x[r.actor] = 1; x[7 + r.tr] = 1; return x; });
    const fit = E.fit.glm(X, rows.map(r => r.y), { family: 'binomial', prior: { mean: new Array(11).fill(0), sd: [...new Array(7).fill(1.5), ...new Array(4).fill(0.5)] } });
    const a = fit.beta.slice(0, 7), b = fit.beta.slice(7);
    const L = E.linalg.cholesky(fit.cov), rng = new E.RNG('m31-post');
    const draws = Array.from({ length: 4000 }, () => rng.mvnormal(fit.beta, L));
    const summ = fn => { const xs = draws.map(fn), [lo, hi] = S.pi(xs, 0.89); return { mean: S.mean(xs), lo, hi }; };
    const actorLogit = a.map((_, i) => summ(v => v[i]));
    const actorP = a.map((_, i) => summ(v => logistic(v[i])));
    const db13 = summ(v => v[7] - v[9]), db24 = summ(v => v[8] - v[10]);
    // Relative effect: adding a partner when the prosocial option is on the left (L/P against L/N).
    const dLeft = b[3] - b[1], orMode = Math.exp(dLeft);
    const or42 = summ(v => Math.exp(v[10] - v[8]));
    // The same on the right-hand side (R/P against R/N), for the practice step.
    const dRight = b[2] - b[0], orRight = Math.exp(dRight);
    // The same contrast as a difference in probability, for each actor.
    const absDiff = a.map((_, i) => summ(v => logistic(v[i] + v[10]) - logistic(v[i] + v[8])));
    const absSize = absDiff.map(d => Math.abs(d.mean)), bestActor = S.argmax(absSize), maxAbs = absSize[bestActor];
    const absCut = 0.015, passers = absSize.map((v, i) => (v > absCut ? i + 1 : 0)).filter(Boolean);
    // Quantile dotplots: 20 equally likely values of P(pull left) for each actor, without and with a partner.
    const nDots = 20, qs = xs => Array.from({ length: nDots }, (_, k) => S.quantile(xs, (k + 0.5) / nDots));
    const dots = a.map((_, i) => ({ none: qs(draws.map(v => logistic(v[i] + v[8]))), partner: qs(draws.map(v => logistic(v[i] + v[10]))), pNone: S.mean(draws.map(v => logistic(v[i] + v[8]))), pPartner: S.mean(draws.map(v => logistic(v[i] + v[10]))) }));
    // Worked example at the posterior mode: actors 1 and 2.
    const ex = [0, 1].map(i => { const p0 = logistic(a[i] + b[1]), p1 = logistic(a[i] + b[3]); return { p0, p1, diff: p1 - p0 }; });

    // Five times the odds, from different baselines (cases per 1,000 people).
    const oddsFactor = 5, per = 1000, bases = [1, 10, 100, 500, 900, 990];
    const fivefold = base => { const p1 = logistic(logit(base / per) + Math.log(oddsFactor)); return { p1, after: Math.round(per * p1), extra: Math.round(per * p1) - base }; };
    // A rare disease and a five-fold increase in odds.
    const rare = 1e-6, rareNew = logistic(logit(rare) + Math.log(oddsFactor));
    return {
      labs, nActors, nPulls, perActor, priorBins, evenness, edgeShare, edge10: edgeShare(10), edge15: edgeShare(1.5),
      dWideMean: S.mean(dWide), dTightMean: S.mean(dTight), dWideBig: dWide.filter(v => v > 0.9).length / dWide.length,
      fit, a, b, actorLogit, actorP, db13, db24, dLeft, orMode, or42, dRight, orRight, absDiff, absSize, bestActor, maxAbs, absCut, passers, nDots, dots, ex,
      oddsFactor, per, bases, fivefold, extras: bases.map(v => fivefold(v).extra), rare, rareNew,
    };
  },

  claims: [
    c => c.nPulls === 504 && c.perActor.every(p => p.n === 72),
    c => c.perActor[1].left === 72,                                         // actor 2 pulled left every time
    c => c.fit.converged,
    c => c.edge10 > 0.8 && Math.abs(c.edge15 - 0.14) < 0.01,                // Normal(0, 10) piles up at the ends
    c => c.evenness(1.5) < 1.7 && c.evenness(10) > 20 && c.evenness(1) > 1.7 && c.evenness(2.5) > 1.7 && c.evenness(0.7) > 1.7,
    c => c.dWideMean > 0.4 && Math.abs(c.dTightMean - 0.1) < 0.01,          // the notes: about 0.10 with Normal(0, 0.5)
    c => c.dWideBig > 0.25,
    c => c.a[1] > 3 && c.a[6] > 1.5 && [0, 2, 3, 4].every(i => c.a[i] < 0),
    c => c.actorP[1].lo > 0.9 && c.actorP[1].hi < 1,
    c => c.db13.lo < 0 && c.db13.hi > 0 && c.db24.lo < 0 && c.db24.hi > 0,  // both contrasts include zero
    c => c.db13.mean > 0 && c.db24.mean > 0,
    c => Math.abs(c.or42.mean - 0.92) < 0.03 && c.or42.lo < 1 && c.or42.hi > 1,
    c => c.orMode < 1 && c.orMode > 0.8 && c.orRight < 1 && c.orRight > 0.5,
    c => c.actorLogit.every((v, i) => i === 1 || v.hi - v.lo < c.actorLogit[1].hi - c.actorLogit[1].lo),
    c => c.actorP.every((v, i) => i === 1 || v.hi - v.lo > c.actorP[1].hi - c.actorP[1].lo),   // widest in log-odds, narrowest in probability
    c => Math.abs(c.absDiff[0].mean) > 8 * Math.abs(c.absDiff[1].mean),     // same odds ratio, very different absolute change
    c => Math.abs(c.ex[0].diff) > 8 * Math.abs(c.ex[1].diff) && c.ex[1].p0 > 0.97,
    c => c.absDiff.every(d => d.lo < 0 && d.hi > 0),
    c => c.bestActor !== 1 && c.absSize[1] === Math.min(...c.absSize),      // the dotplot figure starts on the actor with the smallest change
    c => c.passers.join() === '1,3,4,5,6' && c.absSize.every(v => v > 1.3 * c.absCut || v < 0.6 * c.absCut),   // the 0.015 cut is not a close call for any actor
    c => c.extras[0] < 10 && c.extras[5] < 10 && c.extras[1] >= 10 && c.extras[2] > 200 && c.extras[3] > 300 && c.extras[4] >= 10,
    c => Math.abs(c.rareNew / c.rare - 5) < 0.001 && c.rareNew < 1e-5,
  ],

  steps: [
    {
      kind: 'read', phase: 'hook',
      title: 'Two levers',
      body: c => md`
A chimpanzee sits in front of two levers. Either lever gives it food. One of them, the **prosocial** lever, also gives food to the other side of the table, where a second chimpanzee may or may not be sitting.

Each pull is one row of data: \`pulled_left\` is 1 or 0. There are **${c.nPulls}** pulls from **${c.nActors}** animals (the *actors*), under four **treatments**: prosocial lever on the right or left (R, L), with no partner or a partner (N, P).

The outcome is 0 or 1, so the model is a **logistic regression**: a binomial likelihood with one trial per row and a logit link.

$$L_i \sim \text{Binomial}(1, p_i), \qquad \text{logit}(p_i) = \alpha_{\text{actor}[i]} + \beta_{\text{treatment}[i]}$$

Each actor gets its own intercept $\alpha$ and each treatment its own $\beta$. All of them are log-odds, so their priors are too.`,
    },
    {
      kind: 'predict', phase: 'hook',
      title: 'A "flat" prior',
      body: md`
A habit from linear regression is to pick a wide prior and call it flat, for example

$$\alpha \sim \text{Normal}(0, 10)$$

on the log-odds of pulling the left lever. Before any data, what does this prior say about $p$, the *probability* of pulling left?`,
      options: [
        { text: 'That p is almost certainly very close to 0 or very close to 1', correct: true, why: md`Most of a Normal(0, 10) lies beyond $\pm 3$ on the log-odds scale, and the logit link sends everything out there to probabilities next to 0 or 1.` },
        { text: 'That every value of p between 0 and 1 is about equally plausible', misconception: 'flat-prior-is-neutral', why: md`It is flat-looking on the log-odds scale. The link bends it, so it is far from flat on the probability scale.` },
        { text: 'That p is probably near 0.5', why: md`The prior is centred on log-odds 0, which is $p = 0.5$, but it is so wide that little of it stays near the centre.` },
      ],
      reveal: md`The next figure shows this prior on the probability scale, and lets you change its width.`,
    },
    {
      kind: 'interact', phase: 'explore', id: 'prior-flat-on-probability',
      title: 'A prior that is flat where it matters',
      body: md`
The bars show the prior for a probability $p$ implied by $\text{logit}(p) \sim \text{Normal}(0, \omega)$: the share of prior probability in each tenth of the probability scale. A flat prior on $p$ would put 10% in every bar.

**Choose $\omega$ so that the tallest bar is less than 1.7 times the shortest.**`,
      widget: c => ({
        type: 'fnplot',
        params: {
          controls: [{ id: 'omega', label: 'prior SD ω (log-odds)', min: 0.5, max: 10, step: 0.1, value: 10 }],
          height: 280,
          view: s => {
            const bins = c.priorBins(s.omega), ratio = Math.max(...bins) / Math.min(...bins);
            return {
              x: [0, 1], y: [0, 0.5], xLabel: 'probability p', yLabel: 'share of prior probability',
              bars: { xs: bins.map((_, i) => i / 10 + 0.05), hs: bins, width: 0.092 },
              hlines: [{ y: 0.1, label: 'flat', dash: true }],
              readout: md`$\omega$ = **${s.omega.toFixed(1)}**. Outer two bars together: ${pct(bins[0] + bins[9], 0)}. Tallest bar is **${ratio > 100 ? 'more than 100' : ratio.toFixed(2)}** times the shortest.`,
              out: { ratio, edge: bins[0] + bins[9] },
            };
          },
        },
      }),
      check: (c, w) => (w.ratio < 1.7 ? true : { ok: false, msg: w.edge > 0.2 ? md`Too wide: the prior still piles up at 0 and 1. Make $\omega$ smaller.` : md`Too narrow: now the prior insists that $p$ is near 0.5. Make $\omega$ larger.` }),
      solution: () => ({ omega: 1.5 }),
      wrongExample: () => ({ omega: 0.7 }),
      hints: [md`Start from 10 and go down. Watch the two outer bars shrink.`, md`Somewhere between 1.5 and 1.9 works.`],
      feedback: {
        right: (c, w) => md`At $\omega$ = ${w.omega.toFixed(1)} the prior is roughly flat on the probability scale. With $\omega = 10$, **${pct(c.edge10, 0)}** of the prior probability sat below $p = 0.1$ or above $p = 0.9$: a belief, before a single pull, that a chimpanzee almost always or almost never pulls left. Both directions fail: a very wide prior says "0 or 1", a very narrow one says "0.5".`,
        wrong: md`Not yet.`,
      },
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'Seven animals',
      body: c => md`
The chimpanzee model, fitted with $\alpha_j \sim \text{Normal}(0, 1.5)$ and $\beta_k \sim \text{Normal}(0, 0.5)$ by quadratic approximation. Dots are posterior means of each actor's intercept, bars are 89% intervals.

Actor 2 pulled left on all ${c.perActor[1].left} of its ${c.perActor[1].n} trials. Watch what happens to its interval when the scale changes.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          controls: [{ id: 'scale', label: 'scale', options: ['log-odds', 'probability'], value: 'log-odds' }],
          height: 290,
          view: s => {
            const prob = s.scale === 'probability', src = prob ? c.actorP : c.actorLogit;
            return {
              x: prob ? [0, 1] : [-2, 6], y: [-0.6, 6.6], xLabel: prob ? 'probability of pulling left (treatment effect set to 0)' : 'actor intercept (log-odds of pulling left)',
              yCats: c.perActor.map((p, i) => `actor ${7 - i}`),
              intervals: src.map((v, i) => ({ y: 6 - i, lo: v.lo, hi: v.hi, mid: v.mean, color: i === 1 ? 0 : 1, label: `actor ${i + 1}` })),
              vlines: [{ x: prob ? 0.5 : 0, label: 'no preference', dash: true }],
              readout: prob
                ? md`Actor 2: **${c.actorP[1].mean.toFixed(2)}** (89% interval ${c.actorP[1].lo.toFixed(2)} to ${c.actorP[1].hi.toFixed(2)}).`
                : md`Actor 2: **${c.actorLogit[1].mean.toFixed(2)}** (89% interval ${c.actorLogit[1].lo.toFixed(2)} to ${c.actorLogit[1].hi.toFixed(2)}).`,
              out: { prob },
            };
          },
        },
      }),
      goal: 'Switch to the probability scale.',
      done: (c, w) => w.prob === true,
      solution: () => ({ scale: 'probability' }),
      feedback: {
        right: c => md`
On the log-odds scale actor 2 has the widest interval of the seven. On the probability scale it is the narrowest: near the ceiling, a wide range of log-odds is a sliver of probability.

Four actors (1, 3, 4, 5) lean right, actors 2 and 7 lean strongly left. Most of the variation in this experiment is handedness, which is why each actor needs its own intercept. (Actor 2's raw proportion is 1, whose log-odds is infinite. The prior keeps the estimate finite. Its posterior is skewed, so the quadratic approximation is rough for this one parameter.)`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'Two scales',
      body: c => md`
A logistic regression lives on two scales. The linear model, its coefficients and its priors are in **log-odds**. The thing you care about is a **probability**. The logistic curve between them is steep in the middle and flat at both ends, so nothing translates one-to-one.

For priors this means: judge them on the probability scale, by simulating from them (a prior predictive check). The same applies to treatment effects, where what matters is a *difference* between two treatments.

- With $\beta \sim \text{Normal}(0, 10)$, the average prior difference in $p$ between two treatments is **${c.dWideMean.toFixed(2)}**, and ${pct(c.dWideBig, 0)} of prior draws put it above 0.9: one treatment "always left", the other "never left".
- With $\beta \sim \text{Normal}(0, 0.5)$ it is **${c.dTightMean.toFixed(2)}**: sceptical of huge effects of a lever position, yet ${c.nPulls} pulls can easily overrule it.`,
    },
    {
      kind: 'read', phase: 'name',
      title: 'Relative and absolute effects',
      body: md`
For effects the two scales give two different summaries.

The **odds** of an event are $p/(1-p)$. A difference of two coefficients is a difference in log-odds, and its exponential is an **odds ratio**:

$$\frac{\text{odds with partner}}{\text{odds without}} = \exp(\beta_{\text{L/P}} - \beta_{\text{L/N}})$$

This is a **relative effect**: the factor by which the odds change, the same for every actor.

The **absolute effect** is the difference in probability, and it needs [[b:the actor's intercept]] $\qb{\alpha_j}$, one row of the figure you just saw:

$$\Delta p_j = \text{logistic}(\qb{\alpha_j} + \beta_{\text{L/P}}) - \text{logistic}(\qb{\alpha_j} + \beta_{\text{L/N}})$$

It depends on the baseline, so it has to be computed for a stated baseline, never read off a coefficient.`,
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example: one odds ratio, two actors',
      body: c => md`
At the posterior mode, $\beta_{\text{L/P}} = ${c.b[3].toFixed(3)}$ and $\beta_{\text{L/N}} = ${c.b[1].toFixed(3)}$. The intercepts are $\alpha_1 = ${c.a[0].toFixed(2)}$ for actor 1 and $\alpha_2 = ${c.a[1].toFixed(2)}$ for actor 2. What does adding a partner do, in relative and in absolute terms?`,
      lines: [
        c => md`Difference in log-odds: $${c.b[3].toFixed(3)} - ${c.b[1].toFixed(3)} = ${c.dLeft.toFixed(3)}$.`,
        c => md`Odds ratio: $\exp(${c.dLeft.toFixed(3)}) = ${c.orMode.toFixed(2)}$. A partner multiplies the odds of pulling left by ${c.orMode.toFixed(2)}, for every actor. That is the relative effect.`,
        c => md`Actor 1, no partner: $\text{logistic}(${c.a[0].toFixed(2)} + ${c.b[1].toFixed(3)}) = ${c.ex[0].p0.toFixed(3)}$. With a partner: $${c.ex[0].p1.toFixed(3)}$. Absolute effect: $${c.ex[0].diff.toFixed(3)}$.`,
        c => md`Actor 2, no partner: $\text{logistic}(${c.a[1].toFixed(2)} + ${c.b[1].toFixed(3)}) = ${c.ex[1].p0.toFixed(4)}$. With a partner: $${c.ex[1].p1.toFixed(4)}$. Absolute effect: $${c.ex[1].diff.toFixed(4)}$.`,
        c => md`One odds ratio, and absolute effects that differ by a factor of about ${(c.ex[0].diff / c.ex[1].diff).toFixed(0)}.`,
      ],
      ask: md`Both actors get the same odds ratio. Why is the change in probability so much smaller for actor 2?`,
      options: [
        { text: 'Actor 2 is near the ceiling, where the logistic curve is flat: the same shift in log-odds moves the probability very little there', correct: true, why: md`An animal that already pulls left almost every time has almost no room to change. Mid-scale, where actor 1 sits, the curve is steep and the same shift moves the probability most.` },
        { text: 'It should not be: the same odds ratio means the same change in probability, so the difference is rounding', misconception: 'same-odds-ratio-same-change', why: md`A constant factor on the odds is not a constant difference in probability. The two only look alike when the probability is small.` },
        { text: 'The model estimated a weaker treatment effect for actor 2', misconception: 'slip', why: md`The model has one $\beta$ per treatment, shared by all actors. Only the intercepts differ.` },
      ],
    },
    {
      kind: 'numeric', phase: 'practice', id: 'odds-ratio-from-coefs', support: true,
      title: 'Your turn',
      body: c => md`
In a logistic regression of lever pulls, the coefficient for "prosocial lever on the right, partner present" is ${c.b[2].toFixed(3)} and for "prosocial lever on the right, no partner" it is ${c.b[0].toFixed(3)}, both in log-odds.

$$\text{odds ratio} = \exp(\beta_{\text{partner}} - \beta_{\text{no partner}})$$

What is the odds ratio for adding a partner?`,
      answer: c => ({ value: c.orRight, tol: 0.012 }),
      digits: 2,
      hints: [c => md`Subtract first: $${c.b[2].toFixed(3)} - (${c.b[0].toFixed(3)}) = ${c.dRight.toFixed(3)}$. Then exponentiate.`],
      feedback: {
        right: c => md`$\exp(${c.dRight.toFixed(3)}) = ${c.orRight.toFixed(2)}$: with a partner, the odds of pulling left are ${c.orRight.toFixed(2)} times what they are without. This is at the posterior mode. For an interval, exponentiate each posterior draw of the difference.`,
        wrong: c => md`The log-odds difference is $${c.b[2].toFixed(3)} - (${c.b[0].toFixed(3)}) = ${c.dRight.toFixed(3)}$. The odds ratio is $e$ to that power.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'partner-contrast-reading',
      body: c => md`
In the lever experiment, prosocial behaviour predicts *more* left pulls with a partner when the prosocial lever is on the left. The fitted logistic regression gives these contrasts on the log-odds scale, "no partner minus partner":

- prosocial lever on the right: **${c.db13.mean.toFixed(2)}**, 89% interval ${c.db13.lo.toFixed(2)} to ${c.db13.hi.toFixed(2)}
- prosocial lever on the left: **${c.db24.mean.toFixed(2)}**, 89% interval ${c.db24.lo.toFixed(2)} to ${c.db24.hi.toFixed(2)}

What do these numbers support?`,
      options: [
        { text: 'No clear evidence of prosocial choice: the second contrast is slightly positive and its interval comfortably includes zero', correct: true, why: md`The prosocial hypothesis predicts a negative second contrast. The estimate points, weakly, the other way, and both intervals span zero. That is "no compelling evidence", stated with its uncertainty.` },
        { text: 'The experiment proves that a partner has no effect', misconception: 'nonsig-means-no-effect', why: md`An interval that includes zero also includes non-zero values on both sides. The data are compatible with no effect and with small effects in either direction.` },
        { text: 'Chimpanzees are prosocial, because both contrasts are positive', misconception: 'slip', why: md`Check the direction. Positive here means more left pulls *without* a partner, the opposite of the prosocial prediction for the left-lever case.` },
      ],
      hints: [md`Work out which sign the prosocial hypothesis predicts for "no partner minus partner" when the prosocial lever is on the left.`],
    },
    {
      kind: 'interact', phase: 'practice', id: 'absolute-effect-by-actor',
      title: 'The same odds ratio, seven baselines',
      body: c => md`
The fitted lever model gives every actor the **same** odds ratio for adding a partner (about ${c.or42.mean.toFixed(2)}). Each row shows one actor's posterior probability of pulling left as **${c.nDots} equally likely values**, one dot each: without a partner (upper row) and with one (lower row), prosocial lever on the left.

The figure starts on actor 2. **Find an actor for whom adding a partner changes the probability of pulling left by more than ${c.absCut} in either direction.**`,
      widget: c => ({
        type: 'fnplot',
        params: {
          controls: [{ id: 'actor', label: 'actor', options: [1, 2, 3, 4, 5, 6, 7], value: 2 }],
          height: 280,
          view: s => {
            const i = Number(s.actor) - 1, d = c.dots[i], ad = c.absDiff[i];
            return {
              x: [0, 1], y: [0, 2], xLabel: 'probability of pulling left', yCats: ['with a partner', 'no partner'],
              dotplots: [{ values: d.none, base: 1, height: 0.9, bins: 40, color: 1 }, { values: d.partner, base: 0, height: 0.9, bins: 40, color: 0 }],
              readout: md`Actor **${i + 1}**: ${d.pNone.toFixed(3)} without a partner, ${d.pPartner.toFixed(3)} with one. Change: **${fx(ad.mean, 3)}** (89% interval ${fx(ad.lo, 3)} to ${fx(ad.hi, 3)}).`,
              out: { size: c.absSize[i], idx: i },
            };
          },
        },
      }),
      check: (c, w) => (w.size > c.absCut ? true : { ok: false, msg: md`For actor ${w.idx + 1} the change is ${fx(c.absDiff[w.idx].mean, 3)}, smaller than ${c.absCut} in size. Another actor's two rows are further apart.` }),
      solution: c => ({ actor: c.bestActor + 1 }),
      hints: [md`Compare the horizontal shift between the two rows from actor to actor, or read the change under the plot.`, md`The shift is larger for an actor whose probability is nearer the middle of the scale. Try actor 1.`],
      feedback: {
        right: c => md`
Actors ${c.passers.slice(0, -1).join(', ')} and ${c.passers[c.passers.length - 1]} qualify. They pull left between ${pct(Math.min(...c.passers.map(k => c.dots[k - 1].pNone)), 0)} and ${pct(Math.max(...c.passers.map(k => c.dots[k - 1].pNone)), 0)} of the time, in the steep middle of the scale, and the largest expected change is ${fx(c.absDiff[c.bestActor].mean, 3)} (actor ${c.bestActor + 1}). For actor 2, near the ceiling, it is ${fx(c.absDiff[1].mean, 3)}. The odds ratio is the same for all seven.

Note the uncertainty too: for every actor the 89% interval for the change includes zero, in line with an odds ratio whose interval (${c.or42.lo.toFixed(2)} to ${c.or42.hi.toFixed(2)}) includes 1.`,
        wrong: md`Not yet.`,
      },
    },
    {
      kind: 'interact', phase: 'practice', id: 'fivefold-odds-icons',
      title: 'Five times the odds',
      body: c => md`
A risk factor multiplies the odds of an outcome by **${c.oddsFactor}**. Each icon is one of ${big(c.per)} people. Squares are the cases there would be anyway, at the baseline you choose. Dots are the extra cases when everyone has the risk factor.

**Find a baseline at which five times the odds adds fewer than 10 cases per ${big(c.per)}.**`,
      widget: c => ({
        type: 'icons',
        params: {
          total: c.per, cols: 50, block: 10,
          controls: [{ id: 'base', label: `cases per ${big(c.per)} at baseline`, options: c.bases, value: 500 }],
          groups: s => { const f = c.fivefold(Number(s.base)); return [{ label: 'cases at baseline', count: Number(s.base), color: 1, shape: 'square' }, { label: 'extra cases with five times the odds', count: f.extra, color: 0, shape: 'dot' }]; },
          rest: 'no case either way',
          readout: s => { const f = c.fivefold(Number(s.base)); return md`Baseline **${Number(s.base)}** in ${big(c.per)} → **${f.after}** in ${big(c.per)} with five times the odds: **${f.extra}** extra. Odds ratio: ${c.oddsFactor}, always.`; },
          out: s => ({ extra: c.fivefold(Number(s.base)).extra }),
        },
      }),
      check: (c, w) => (w.extra < 10 ? true : { ok: false, msg: md`Here the same odds ratio adds ${w.extra} cases per ${big(c.per)}. Try a baseline much closer to one end of the scale.` }),
      solution: c => ({ base: c.bases[0] }),
      hints: [md`The extra cases are most numerous when the baseline is in the middle of the scale.`, md`Try the rarest baseline, or the most common one.`],
      feedback: {
        right: c => md`
From a baseline of ${c.bases[0]} in ${big(c.per)} the odds ratio adds ${c.extras[0]} cases. From ${c.bases[3]} in ${big(c.per)} it adds ${c.extras[3]}. From ${c.bases[5]} in ${big(c.per)} it adds ${c.extras[5]}, because almost everyone was a case already.

A large relative effect is a small absolute effect when the outcome is rare, or nearly certain, to begin with. A relative effect reported without its base rate cannot be turned into "how many".`,
        wrong: md`Not yet.`,
      },
    },
    {
      kind: 'choice', phase: 'transfer', id: 'headline-fivefold',
      title: 'A headline',
      body: md`
A disease strikes 1 person in a million. A headline reports that some exposure "raises the odds of the disease five-fold".

Which reading is right?`,
      options: [
        { text: c => `The risk for an exposed person is about ${(c.rareNew * 1e6).toFixed(1)} in a million: five times as large, and still very rare`, correct: true, why: md`Both halves are true and both are worth reporting. The relative effect (five-fold) is what might carry over to a population with a different baseline. The absolute effect (a few extra cases per million) is what matters for a person deciding what to do.` },
        { text: 'An exposed person has a high chance of getting the disease', misconception: 'relative-is-absolute', why: md`Five times a tiny number is a tiny number. The odds ratio says nothing about the baseline.` },
        { text: 'The exposure is unimportant, because the absolute change is tiny', misconception: 'small-absolute-means-unimportant', why: md`Not necessarily. In a group with a higher baseline the same factor would mean many more cases, and a five-fold relative effect may matter for understanding the disease.` },
        { text: 'Five in every six exposed people get the disease, since odds of 5 to 1 mean a probability of 5/6', misconception: 'base-rate-neglect', why: md`The headline gives a *ratio* of odds, not the odds themselves. The odds start at about one in a million and are multiplied by five.` },
      ],
      hints: [md`For a rare outcome the odds and the probability are almost the same number.`],
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-relative-absolute',
      title: 'From memory',
      body: md`Without looking back: what is a coefficient in a logistic regression a change in? Define the relative and the absolute effect, and say why both should be reported.`,
      model: md`
A coefficient is a change in log-odds, not in probability. The exponential of a difference of coefficients is an odds ratio, the relative effect: the factor by which the odds change, whatever the baseline. The absolute effect is the difference in probability, and it depends on the baseline: large in the middle of the scale, almost nothing near 0 or 1.

A relative effect without a base rate misleads about how many cases are at stake, and an absolute effect holds only for the baseline it was computed at. Priors, too, must be judged on the probability scale: a wide normal prior on log-odds piles up at 0 and 1.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: c => md`
- **Logistic regression**: a 0/1 outcome, a binomial likelihood with one trial per row, and a linear model for the log-odds.
- A prior that looks flat on the log-odds scale is not flat on the probability scale. Normal(0, 10) puts ${pct(c.edge10, 0)} of its probability beyond 0.1 and 0.9. Check priors by simulating on the outcome scale.
- A difference of coefficients, exponentiated, is an **odds ratio**: a **relative effect**. For the chimpanzees it is about ${c.or42.mean.toFixed(2)} with an interval that includes 1.
- The **absolute effect** is a difference in probability. The same odds ratio gives a large difference mid-scale and almost none near 0 or 1.
- Report both, and say which one you mean.

Next: what changes when the 0/1 rows are added up into counts.`,
    },
  ],
};

function big(n) { return Number.isFinite(n) ? Math.round(n).toLocaleString('en-GB') : '–'; }
