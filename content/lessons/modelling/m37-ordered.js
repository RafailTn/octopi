import { md, fmt, pct } from '../../../app/runtime/md.js';

const big = n => n.toLocaleString('en-GB');

// The figure used three times: probability of each rating at a shift phi, against the observed shares.
const shiftPlot = (c, phi0, lo = -6) => ({
  type: 'fnplot',
  params: {
    controls: [{ id: 'phi', label: 'shift φ (0 = the observed ratings)', min: lo, max: 4, step: 0.05, value: phi0 }],
    xLabel: 'response (1 = never permissible, 7 = always)', yLabel: 'probability', directLabels: false,
    view: s => {
      const p = c.probs(c.kappa, s.phi), cum3 = p[0] + p[1] + p[2], mean = c.meanOf(p), line = c.mean0 + c.drop1 * s.phi;
      return {
        x: [0.4, 7.6], y: [0, 1],
        bars: { xs: c.ks, hs: p, width: 0.7, label: 'probability at your φ' },
        curves: [{ x: c.ks, y: c.share, color: 1, dash: true, label: 'observed (φ = 0)' }],
        points: [{ xs: c.ks, ys: c.share, color: 1, r: 3.5 }],
        readout: md`$\phi$ = **${s.phi.toFixed(2)}**. Average rating **${mean.toFixed(2)}** (a straight line from the first push would say ${line.toFixed(2)}). Share of 1s: ${p[0].toFixed(2)}. P(3 or lower) = **${cum3.toFixed(3)}**.`,
        out: { cum3, mean, line, p1: p[0] },
      };
    },
  },
});

export default {
  id: 'm37-ordered',
  title: 'Ordered categories',
  track: 'modelling',
  minutes: 14,
  question: 'People rate something from 1 to 7. How do you model the rating so that the order counts, the steps need not be equal, and no prediction falls off the end of the scale?',
  summary: 'Model a rating on an ordered scale with cumulative log-odds and cutpoints, read how a predictor shifts all the category probabilities together, and explain why treating the scale as a measured number goes wrong.',
  prereqs: ['m31-logistic'],
  sources: [
    { book: 'sr', chapter: 12, section: '12.3' },
    { book: 'sr', chapter: 12, section: '12.4' },
    { note: '12 - Monsters and Mixtures' },
  ],
  misconceptions: {
    'ordinal-is-metric': 'Treating an ordered scale as a measured number with equal steps and no ends',
    'cutpoint-per-category': 'Giving an ordered scale one cutpoint per category instead of one per boundary',
    'order-ignored': 'Modelling ordered categories as unordered ones and throwing the order away',
  },
  data: { d: 'rethinking/Trolley' },

  setup({ data, E }) {
    const { logistic, logit } = E.special, lp = E.fit.lp, K = 7;
    const rows = data.d, n = rows.length, ks = [1, 2, 3, 4, 5, 6, 7];
    const counts = new Array(K).fill(0);
    for (const r of rows) counts[r.response - 1]++;
    const share = counts.map(v => v / n);
    const cum = []; share.reduce((a, v, i) => (cum[i] = a + v), 0);
    const lco = cum.slice(0, K - 1).map(logit);

    // Ordered-logit probabilities for cutpoints kappa and linear predictor phi.
    const probs = (kappa, phi) => {
      const q = kappa.map(k => logistic(k - phi)), p = new Array(K);
      for (let k = 0; k < K; k++) p[k] = (k < K - 1 ? q[k] : 1) - (k > 0 ? q[k - 1] : 0);
      return p;
    };
    const ordered = kappa => kappa.every((v, i) => i === 0 || v > kappa[i - 1]);
    const cellLL = (cnt, kappa, phi) => { const p = probs(kappa, phi); let s = 0; for (let k = 0; k < K; k++) if (cnt[k]) s += cnt[k] * Math.log(p[k]); return s; };
    const meanOf = p => p.reduce((s, v, k) => s + v * (k + 1), 0);

    // Intercepts only (the notes' m12.4): cutpoints ~ Normal(0, 1.5).
    const fit0 = E.fit.quap(t => (ordered(t) ? cellLL(counts, t, 0) + t.reduce((s, v) => s + lp.normal(v, 0, 1.5), 0) : -Infinity), lco, ks.slice(0, 6).map(k => `k${k}`));
    const kappa = fit0.mode;
    const gaps = kappa.slice(1).map((v, i) => v - kappa[i]);

    // Story features (the notes' m12.5): counts per (action, intention, contact) cell, then one quap.
    const cellMap = new Map();
    for (const r of rows) {
      const key = `${r.action}${r.intention}${r.contact}`;
      if (!cellMap.has(key)) cellMap.set(key, { A: r.action, I: r.intention, C: r.contact, cnt: new Array(K).fill(0), n: 0 });
      const c = cellMap.get(key); c.cnt[r.response - 1]++; c.n++;
    }
    const cells = [...cellMap.values()];
    const phiOf = (b, c) => b[0] * c.A + b[2] * c.C + (b[1] + b[3] * c.A + b[4] * c.C) * c.I;   // b = [bA, bI, bC, bIA, bIC]
    const names = ['bA', 'bI', 'bC', 'bIA', 'bIC', 'k1', 'k2', 'k3', 'k4', 'k5', 'k6'];
    const fit1 = E.fit.quap(t => {
      const b = t.slice(0, 5), kp = t.slice(5);
      if (!ordered(kp)) return -Infinity;
      let s = b.reduce((a, v) => a + lp.normal(v, 0, 0.5), 0) + kp.reduce((a, v) => a + lp.normal(v, 0, 1.5), 0);
      for (const c of cells) s += cellLL(c.cnt, kp, phiOf(b, c));
      return s;
    }, [0, 0, 0, 0, 0, ...lco], names);
    const b = fit1.mode.slice(0, 5), kappa1 = fit1.mode.slice(5), ci = fit1.interval(0.89);
    const coefs = names.slice(0, 5).map((nm, i) => ({ name: nm, est: b[i], lo: ci[nm][0], hi: ci[nm][1] }));
    const types = ['neither', 'action', 'contact'];
    const combo = (type, intention) => {
      const c = { A: type === 'action' ? 1 : 0, C: type === 'contact' ? 1 : 0, I: intention ? 1 : 0 };
      const obs = cells.find(x => x.A === c.A && x.C === c.C && x.I === c.I);
      const phi = phiOf(b, c), p = probs(kappa1, phi);
      return { ...c, phi, p, mean: meanOf(p), obs: obs.cnt.map(v => v / obs.n), obsMean: meanOf(obs.cnt.map(v => v / obs.n)), n: obs.n };
    };
    const combos = types.flatMap(t => [false, true].map(i => ({ type: t, intention: i, ...combo(t, i) })));
    const worst = combos.reduce((a, c) => (c.mean < a.mean ? c : a)), best = combos.reduce((a, c) => (c.mean > a.mean ? c : a));
    const maxFitErr = Math.max(...combos.flatMap(c => c.p.map((v, k) => Math.abs(v - c.obs[k]))));

    // Same shift in phi, different change in the average response: the floor of the scale.
    const meanAt = phi => meanOf(probs(kappa, phi));
    const drop1 = meanAt(0) - meanAt(-1), drop2 = meanAt(-3) - meanAt(-4);
    const phiHalf = Math.round(kappa[2] / 0.05) * 0.05;

    return {
      n, K, ks, counts, share, cum, lco, kappa, gaps, probs, meanOf, meanAt, logistic,
      maxCutDiff: Math.max(...kappa.map((v, i) => Math.abs(v - lco[i]))),
      p4: cum[3] - cum[2], modal: ks[E.summary.argmax(counts)],
      nCells: cells.length, hasBoth: cells.some(c => c.A === 1 && c.C === 1),
      coefs, b, kappa1, combos, combo, types, worst, best, maxFitErr,
      mean0: meanAt(0), drop1, drop2, mAtM3: meanAt(-3), p1AtM3: probs(kappa, -3)[0], p1AtM4: probs(kappa, -4)[0],
      phiHalf, cum3AtSol: logistic(kappa[2] - phiHalf), cum3At0: logistic(kappa[2]),
      minGap: Math.min(...gaps), maxGap: Math.max(...gaps),
      mAtM1: meanAt(-1), mAtM4: meanAt(-4), lineAtM4: meanAt(0) - 4 * drop1,
      exPhi: -1, exQ3: logistic(kappa[2] + 1), exQ4: logistic(kappa[3] + 1), exP4: logistic(kappa[3] + 1) - logistic(kappa[2] + 1),
      p5: cum[4] - cum[3],
      bC: b[2], oddsC: Math.exp(-b[2]),
      dropC0: combo('neither', false).mean - combo('contact', false).mean,
      dropCFloor: meanOf(probs(kappa1, -3)) - meanOf(probs(kappa1, -3 + b[2])),
    };
  },

  claims: [
    c => c.n === 9930 && c.counts.reduce((a, v) => a + v, 0) === 9930,
    c => c.modal === 4,
    c => Math.abs(c.cum[6] - 1) < 1e-12,
    c => c.maxCutDiff < 0.01,                                       // fitted cutpoints equal the empirical cumulative log-odds
    c => c.kappa.every((v, i) => i === 0 || v > c.kappa[i - 1]),
    c => c.maxGap > 1.5 * c.minGap,                                 // the steps of the scale are not equal on the log-odds scale
    c => c.nCells === 6 && c.hasBoth === false,                     // no story has both action and contact
    c => c.coefs.every(k => k.hi < 0),                              // every feature lowers approval
    c => c.coefs.every(k => k.name === 'bIC' || Math.abs(k.est) < Math.abs(c.coefs[4].est)),
    c => c.worst.type === 'contact' && c.worst.intention === true,
    c => c.best.type === 'neither' && c.best.intention === false,
    c => c.maxFitErr < 0.06,
    c => c.drop1 > 2 * c.drop2 && c.drop2 > 0,                      // floor effect
    c => Math.abs(c.cum3AtSol - 0.5) < 0.02 && Math.abs(c.cum3At0 - 0.5) > 0.1,
    c => Math.abs(c.share.reduce((s, v, k) => s + v * (k + 1), 0) - c.mean0) < 0.01,
    c => c.lineAtM4 < 1 && c.mAtM4 > 1,                             // the straight line leaves the scale, the model cannot
    c => c.exP4 > 0 && c.exP4 < c.p4 && c.exQ3 > c.cum[2],          // phi = -1 moves mass down, away from 4
    c => c.bC < 0 && c.dropC0 > 0 && c.dropCFloor > 0 && c.dropCFloor < 0.7 * c.dropC0,     // one coefficient, different changes in the average
    c => c.p1AtM4 > 0.5,
  ],

  steps: [
    {
      kind: 'read', phase: 'hook',
      title: 'A rating is not a measurement',
      body: c => md`
In the trolley experiments, ${big(c.n)} responses were collected from people who read short stories in which someone is harmed in order to save others. Each person rated how morally permissible the action was, from **1** (never) to **7** (always).

The outcome is an **ordered category**. A 6 is more approval than a 5, but nothing says the step from 1 to 2 is the same size as the step from 5 to 6. The numbers are labels with an order, not amounts.

The chart shows how often each rating was given. The most common answer is ${c.modal}, and the average rating is ${fmt(c.mean0, 2)}.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          xLabel: 'response (1 = never permissible, 7 = always)', yLabel: 'share of responses', height: 240,
          view: () => ({ x: [0.4, 7.6], y: [0, 0.3], bars: { xs: c.ks, hs: c.share, width: 0.7 } }),
        },
      }),
    },
    {
      kind: 'predict', phase: 'hook',
      title: 'Equal pushes',
      body: c => md`
The ${big(c.n)} trolley ratings average ${fmt(c.mean0, 2)} on the 1 to 7 scale. Now make the stories more objectionable in **equal pushes**: each push multiplies the odds of answering "this rating or lower" by the same factor, for every rating.

The first push lowers the average rating from ${fmt(c.mean0, 2)} to ${fmt(c.mAtM1, 2)}, a fall of ${fmt(c.drop1, 2)}.

What do the second, third and fourth pushes do to the average?`,
      options: [
        { text: 'Each lowers it by less than the one before', correct: true, why: md`Responses pile up at 1, the lowest rating, and cannot go further down.` },
        { text: 'Each lowers it by the same amount', misconception: 'ordinal-is-metric', why: c => md`Four falls of ${fmt(c.drop1, 2)} would bring the average to ${fmt(c.lineAtM4, 2)}, below the lowest rating there is.` },
        { text: 'Each lowers it by more than the one before', why: md`Nothing compounds here. The scale has a floor, and the floor slows the fall.` },
      ],
      reveal: c => md`After four pushes the average is ${fmt(c.mAtM4, 2)}, and the fourth push alone lowered it by only ${fmt(c.drop2, 2)}. A straight line continued from the first push would say ${fmt(c.lineAtM4, 2)}, a rating that does not exist. Next you will make the pushes yourself.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'Push the whole distribution',
      body: md`
Bars: the probability of each rating. The slider $\phi$ counts pushes: each unit down multiplies the odds of "this rating or lower" by about 2.7, for every rating at once. The dashed line is the observed distribution, at $\phi = 0$.

The readout gives the average rating and what a straight line continued from the first push would predict.`,
      widget: c => shiftPlot(c, 0),
      goal: 'Lower φ to −4 or beyond, and compare the average rating with the straight-line prediction.',
      done: (c, w) => w.phi <= -4,
      solution: () => ({ phi: -4 }),
      feedback: {
        right: (c, w) => md`At $\phi = ${w.phi.toFixed(2)}$ the average rating is ${fmt(w.mean, 2)} and ${pct(w.p1, 0)} of responses are a 1. The straight line says ${fmt(w.line, 2)}, off the scale. However far you push, the bars only pile up against rating 1 (or against 7 in the other direction): no value of $\phi$ gives an impossible rating.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'Cumulative probabilities and cutpoints',
      body: c => md`
The model describes the scale by [[b:cumulative probabilities]]: $\qb{q_k} = P(y \le k)$, the probability of rating $k$ **or any lower one**. They can only rise with $k$ and end at 1, which is how the order gets into the model.

Each one is put on the log-odds scale, and that log-odds is a parameter, a **cutpoint** $\kappa_k$:

$$\log\frac{\qb{q_k}}{1 - \qb{q_k}} = \kappa_k$$

Seven ratings need six cutpoints, since $q_7$ is always 1. The [[a:probability of a single rating]] comes back by subtraction:

$$\qa{p_k} = \qb{q_k} - \qb{q_{k-1}}$$

Fitted to the trolley ratings, the cutpoints are ${c.kappa.map(v => fmt(v, 2)).join(', ')}. Their gaps run from ${fmt(c.minGap, 2)} to ${fmt(c.maxGap, 2)}: the steps of the scale are not forced to be equal.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          xLabel: 'response k', yLabel: 'probability', height: 280, directLabels: false,
          view: () => ({
            x: [0.4, 7.6], y: [0, 1.05],
            bars: { xs: c.ks, hs: c.share, width: 0.7, color: 0, label: 'p: this rating' },
            curves: [{ x: c.ks, y: c.cum, color: 1, label: 'q: this rating or lower' }],
            points: [{ xs: c.ks, ys: c.cum, color: 1, r: 4 }],
          }),
        },
      }),
    },
    {
      kind: 'read', phase: 'name',
      title: 'One number moves every rating',
      body: md`
A predictor enters through a linear model $\phi$ (for example $\phi = \beta x$) that is **subtracted** from every cutpoint:

$$\log\frac{q_k}{1 - q_k} = \kappa_k - \phi$$

This is the slider you moved. A lower $\phi$ raises the log-odds of "$k$ or lower" for every $k$ by the same amount, so the whole distribution slides down the scale while the cutpoints stay fixed. A higher $\phi$ slides it up.

The minus sign is a convention: with it, a positive coefficient $\beta$ means "more $x$, higher ratings", as in every other regression.

The model is called an **ordered logit** (or cumulative logit). The effect of $\phi$ is constant on the cumulative log-odds scale, and on the rating scale it depends on where the responses already are.`,
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example: from cutpoints to one probability',
      body: c => md`
The trolley cutpoints include $\kappa_3 = ${fmt(c.kappa[2], 2)}$ and $\kappa_4 = ${fmt(c.kappa[3], 2)}$. At $\phi = 0$ the probability of a rating of exactly 4 is ${fmt(c.p4, 3)}. Find it for a more objectionable story with $\phi = ${c.exPhi}$.`,
      lines: [
        c => md`Cumulative log-odds for "3 or lower": $\kappa_3 - \phi = ${fmt(c.kappa[2], 2)} - (${c.exPhi}) = ${fmt(c.kappa[2] + 1, 2)}$.`,
        c => md`Inverse logit: $q_3 = \frac{1}{1 + e^{-(${fmt(c.kappa[2] + 1, 2)})}} = ${fmt(c.exQ3, 3)}$.`,
        c => md`The same for "4 or lower": $\kappa_4 - \phi = ${fmt(c.kappa[3] + 1, 2)}$, so $q_4 = ${fmt(c.exQ4, 3)}$.`,
        c => md`Subtract: $p_4 = q_4 - q_3 = ${fmt(c.exQ4, 3)} - ${fmt(c.exQ3, 3)} = ${fmt(c.exP4, 3)}$, down from ${fmt(c.p4, 3)}: probability has moved from the middle towards the low ratings.`,
      ],
      ask: md`Why is each cutpoint converted to a probability first, and the subtraction done afterwards?`,
      options: [
        { text: '"4 or lower" consists of "3 or lower" plus "exactly 4", and that sum holds for probabilities, not for log-odds', correct: true, why: md`Probabilities of separate outcomes add, so $q_4 = q_3 + p_4$. Log-odds do not add that way, so the model stays on the log-odds scale only until each cumulative probability is formed.` },
        { text: 'Subtracting first gives the same answer: the inverse logit of $\\kappa_4 - \\kappa_3$', misconception: 'link-scale-effect', why: md`A difference of log-odds is a log odds ratio between two cumulative events, not the probability of a rating. The inverse logit is a curve, so it cannot be applied to a difference in place of the two values.` },
        { text: 'Because $\\phi$ applies only to $\\kappa_4$', misconception: 'slip', why: md`$\phi$ is subtracted from every cutpoint. Both $q_3$ and $q_4$ moved.` },
      ],
    },
    {
      kind: 'numeric', phase: 'practice', id: 'single-from-cumulative', support: true,
      body: c => md`
A rating scale runs from 1 to 7. In ${big(c.n)} responses, the share that are 5 or lower is ${fmt(c.cum[4], 3)} and the share that are 4 or lower is ${fmt(c.cum[3], 3)}.

$$P(y = k) = P(y \le k) - P(y \le k - 1)$$

What share of responses are exactly 5?`,
      answer: c => ({ value: c.p5, tol: 0.006 }),
      digits: 3,
      hints: [md`Everything that is "5 or lower" but not "4 or lower" is exactly 5.`],
      feedback: {
        right: c => md`$${fmt(c.cum[4], 3)} - ${fmt(c.cum[3], 3)} = ${fmt(c.p5, 3)}$. The chain in an ordered logit is: cutpoints, then cumulative probabilities by the inverse logit, then single-rating probabilities by subtraction.`,
        wrong: c => md`Subtract the neighbouring cumulative shares: $${fmt(c.cum[4], 3)} - ${fmt(c.cum[3], 3)}$.`,
      },
    },
    {
      kind: 'interact', phase: 'practice', id: 'phi-for-half',
      title: 'Solve for the shift',
      body: c => md`
An ordered logit for a 1 to 7 rating has $\log\frac{P(y \le k)}{1 - P(y \le k)} = \kappa_k - \phi$, with $\kappa_3 = ${fmt(c.kappa[2], 2)}$. At $\phi = 0$ the probability of a rating of 3 or lower is ${fmt(c.cum3At0, 2)}.

Bars: the probability of each rating at your $\phi$. **Set $\phi$ so that the probability of a rating of 3 or lower is one half.**`,
      widget: c => shiftPlot(c, 0, -4),
      check: (c, w) => (Math.abs(w.cum3 - 0.5) < 0.02 ? true : { ok: false, msg: w.phi > 0 ? md`A positive $\phi$ pushes ratings up, so "3 or lower" becomes rarer: now ${fmt(w.cum3, 3)}. Go negative.` : md`P(3 or lower) is ${fmt(w.cum3, 3)}. Aim for 0.5.` }),
      solution: c => ({ phi: c.phiHalf }),
      hints: [md`A probability of one half is a log-odds of zero.`, c => md`$\kappa_3 - \phi = 0$ when $\phi = \kappa_3$, which is ${fmt(c.kappa[2], 2)}.`],
      feedback: {
        right: c => md`The log-odds of "3 or lower" is $\kappa_3 - \phi$, and it is zero when $\phi = \kappa_3 = ${fmt(c.kappa[2], 2)}$. A cutpoint is the value of $\phi$ at which its boundary splits the responses in half.`,
        wrong: md`Not yet.`,
      },
    },
    {
      kind: 'interact', phase: 'practice', id: 'worst-story',
      title: 'Three story features',
      body: c => md`
The trolley stories differ in three features: **action** (harm by doing, not by failing to act), **intention** (the harm is a means, not a side effect) and **contact** (physical contact). No story has both action and contact, so there are ${c.nCells} combinations.

An ordered logit with $\phi = \beta_A A + \beta_C C + (\beta_I + \beta_{IA} A + \beta_{IC} C)\,I$ was fitted to all ${big(c.n)} ratings (1 to 7). Bars: its probabilities for the chosen kind of story. Dots: the observed shares.

**Select the combination with the lowest average rating.**`,
      widget: c => ({
        type: 'fnplot',
        params: {
          controls: [
            { id: 'type', label: 'story', options: c.types, value: 'neither' },
            { id: 'intention', label: 'intention', type: 'toggle', value: false },
          ],
          xLabel: 'response', yLabel: 'probability', directLabels: false,
          view: s => {
            const m = c.combos.find(x => x.type === s.type && x.intention === Boolean(s.intention));
            return {
              x: [0.4, 7.6], y: [0, 0.4],
              bars: { xs: c.ks, hs: m.p, width: 0.7, label: 'model' },
              points: [{ xs: c.ks, ys: m.obs, color: 1, r: 5, label: 'observed share' }],
              readout: md`${big(m.n)} responses. $\phi$ = **${m.phi.toFixed(2)}**. Average rating: model ${m.mean.toFixed(2)}, observed ${m.obsMean.toFixed(2)}.`,
              out: { phi: m.phi, mean: m.mean, isWorst: m.type === c.worst.type && m.intention === c.worst.intention },
            };
          },
        },
      }),
      check: (c, w) => (w.isWorst ? true : { ok: false, msg: md`This combination has $\phi = ${w.phi.toFixed(2)}$ and an average rating of ${w.mean.toFixed(2)}. Another one is lower.` }),
      solution: c => ({ type: c.worst.type, intention: c.worst.intention }),
      hints: [md`The lowest average rating goes with the most negative $\phi$.`, md`Try each story type with intention switched on.`],
      feedback: {
        right: c => md`
Contact with intention: $\phi$ = ${fmt(c.worst.phi, 2)}, average rating ${fmt(c.worst.mean, 2)} against ${fmt(c.best.mean, 2)} for stories with none of the features. The estimates (posterior mode and 89% interval, from a normal approximation):

${c.coefs.map(k => `- ${k.name}: ${fmt(k.est, 2)} (${fmt(k.lo, 2)} to ${fmt(k.hi, 2)})`).join('\n')}

Every feature lowers approval, and the largest is the interaction of contact and intention. Five coefficients and six cutpoints describe six whole distributions. The fit is not perfect: the largest gap between a bar and its dot is ${fmt(100 * c.maxFitErr, 0)} percentage points.`,
        wrong: md`Another combination has a lower average rating.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'coefficient-on-cumulative-log-odds',
      body: c => md`
An ordered logit for moral ratings on a 1 to 7 scale, with $\log\frac{P(y \le k)}{1 - P(y \le k)} = \kappa_k - \phi$, gives the coefficient of physical contact as $\beta_C = ${fmt(c.bC, 2)}$.

Which reading of that number is right?`,
      options: c => [
        { text: `Contact multiplies the odds of "this rating or lower" by about ${fmt(c.oddsC, 2)}, for every rating; how far the average rating falls depends on where the responses start`, correct: true, why: md`$\phi$ falls by ${fmt(-c.bC, 2)}, so every cumulative log-odds rises by ${fmt(-c.bC, 2)}, and $e^{${fmt(-c.bC, 2)}} = ${fmt(c.oddsC, 2)}$. For stories with no other feature the model's average rating falls by ${fmt(c.dropC0, 2)}, which is close to the coefficient only by coincidence. Starting from $\phi = -3$, where most responses are already low, the same coefficient lowers it by ${fmt(c.dropCFloor, 2)}.` },
        { text: `Contact lowers the average rating by ${fmt(-c.bC, 2)} points`, misconception: 'link-scale-effect', why: md`The coefficient lives on the cumulative log-odds scale. The change in the average rating is not a fixed number. For stories with no other feature it is ${fmt(c.dropC0, 2)}, close to the coefficient by coincidence, and starting from $\phi = -3$ it is ${fmt(c.dropCFloor, 2)}.` },
        { text: `Contact lowers the probability of each rating by ${fmt(-c.bC, 2)}`, misconception: 'link-scale-effect', why: md`The seven probabilities sum to 1, so they cannot all fall. Low ratings become more probable and high ratings less.` },
        { text: 'Contact raises approval, because the coefficient is subtracted', misconception: 'slip', why: md`The subtraction is what makes the sign read normally: a negative coefficient lowers $\phi$ and moves responses towards low ratings.` },
      ],
      hints: [md`On which scale is $\phi$ subtracted from the cutpoints?`],
    },
    {
      kind: 'choice', phase: 'transfer', id: 'star-reviews-straight-line',
      title: 'A different scale',
      body: md`
A shop models its 1 to 5 star reviews with a straight-line regression of stars on delivery delay in days. For a ten-day delay the line predicts 0.4 stars.

Which change to the model deals with the cause of that prediction?`,
      options: [
        { text: 'Model the cumulative log-odds of "this many stars or fewer" with four cutpoints, and subtract a linear term in delay from each', correct: true, why: md`Five ordered categories have four boundaries. Delay then shifts the whole distribution towards one star, and however long the delay, the probabilities stay on the five stars that exist.` },
        { text: 'Keep the line and round any prediction below 1 up to 1', misconception: 'ordinal-is-metric', why: md`That hides the symptom. The line still assumes that every day of delay costs the same number of stars, which cannot hold near the bottom of the scale.` },
        { text: 'Use the same cumulative model with five cutpoints, one per star', misconception: 'cutpoint-per-category', why: md`"Five stars or fewer" has probability 1, so its log-odds is infinite and there is nothing to estimate. Cutpoints mark the boundaries between categories.` },
        { text: 'Treat the five ratings as unordered categories, each with its own linear model', misconception: 'order-ignored', why: md`That keeps predictions on the scale, but it discards the knowledge that 4 lies between 3 and 5, and it needs a separate set of coefficients for each category where the ordered model needs one.` },
      ],
      hints: [md`Count the boundaries between five ordered categories.`],
    },
    {
      kind: 'choice', phase: 'transfer', id: 'ordered-predictor-total',
      title: 'Order on the predictor side',
      body: md`
Order can also sit in a predictor. Survey participants report their education in eight ordered levels, from elementary school to graduate degree.

Coding the levels 1 to 8 and using that number as a predictor assumes every step up has the same effect. The alternative gives each of the seven steps its own share $\delta_j$ of the total, with the shares adding up to 1:

$$\phi = \beta_E \sum_{j < E} \delta_j + \dots$$

The sum runs over the steps below a person's level $E$. In this model, what does $\beta_E$ mean?`,
      options: [
        { text: 'The total effect of going from the lowest level to the highest', correct: true, why: md`At the top level all seven shares are in the sum and add up to 1, so $\phi$ differs from the lowest level by exactly $\beta_E$. The $\delta_j$ say how that total is divided among the steps, and they are estimated, not assumed equal.` },
        { text: 'The effect of each single step up', misconception: 'ordinal-is-metric', why: md`That is the equal-steps model. Here step $j$ contributes $\beta_E \delta_j$, which can differ from step to step.` },
        { text: 'The average education level', misconception: 'slip', why: md`$\beta_E$ is a coefficient on the scale of $\phi$, not a summary of the predictor.` },
      ],
      hints: [md`Work out $\phi$ for someone at the highest level: which $\delta_j$ are in the sum, and what do they add up to?`],
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-ordered-logit',
      title: 'From memory',
      body: md`Without looking back: how does an ordered logit turn cutpoints and a linear model into the probability of each rating, and why is a straight-line regression on the rating a poor substitute?`,
      model: md`
Each boundary $k$ of the scale has a cutpoint $\kappa_k$, one fewer than the number of categories. The cumulative log-odds of "rating $k$ or lower" is $\kappa_k - \phi$, where $\phi$ is the linear model. The inverse logit gives the cumulative probabilities, and subtracting neighbours gives the probability of each single rating.

One number $\phi$ slides the whole distribution, and a positive coefficient means higher ratings. A straight line on the rating assumes equal steps between categories and ignores the ends of the scale, so it predicts the same change everywhere and can predict ratings that do not exist.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: c => md`
- An ordered outcome has a direction but no guaranteed spacing. Model it through **cumulative probabilities** $P(y \le k)$.
- Each cumulative probability gets a **cutpoint** $\kappa_k$ on the log-odds scale: seven categories, six cutpoints. Single-category probabilities come back by subtraction.
- A predictor enters as $\kappa_k - \phi$. One number shifts the whole distribution, and a positive coefficient means higher categories.
- Coefficients live on the cumulative log-odds scale. The same shift in $\phi$ moved the average trolley rating by ${fmt(c.drop1, 2)} in the middle of the scale and by ${fmt(c.drop2, 2)} near the floor.
- An ordered **predictor** can be given one increment per step, with the increments summing to 1 and a single coefficient for the total.

These coefficients describe how ratings differ between kinds of story; they are not causal effects without further argument. Next: models that learn from groups, starting with partial pooling.`,
    },
  ],
};
