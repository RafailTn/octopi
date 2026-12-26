import { md, fmt } from '../../../app/runtime/md.js';

// The figure used through the lesson: the average log-probability per day that a constant
// forecast q gives to weather that really has rain frequency p. Its peak is at q = p, the peak
// sits H(p) below zero, and the drop from the peak to the curve at q is the divergence.
const scoreFigure = (c, { pControl = false, showEntropy = false, showDrop = false, q0 = 0.5 } = {}) => ({
  type: 'fnplot',
  params: {
    controls: [
      ...(pControl ? [{ id: 'p', label: 'true frequency of rain', min: 0.05, max: 0.95, step: 0.05, value: c.p }] : []),
      { id: 'q', label: 'forecast: probability of rain', min: 0.01, max: 0.99, step: 0.01, value: q0 },
    ],
    height: 300,
    view: s => {
      const p = s.p ?? c.p, bottom = -2.6;
      const score = c.els(p, s.q), peak = -c.H(p), drop = c.D(p, s.q);
      return {
        x: [0, 1], y: [bottom, 0], xLabel: 'forecast: probability of rain stated every day', yLabel: 'average log-probability per day',
        curves: [{ fn: q => { if (q <= 0 || q >= 1) return NaN; const v = c.els(p, q); return v < bottom ? NaN : v; }, color: 0 }],
        vlines: [{ x: p, label: `rain really falls on ${fmt(100 * p, 0)}% of days`, dash: true }],
        hlines: showEntropy ? [{ y: peak, color: 1, dash: true }] : [],
        segments: showDrop && drop > 1e-9 ? [{ x1: s.q, y1: Math.max(score, bottom), x2: s.q, y2: peak, color: 2, width: 4 }] : [],
        points: [{ xs: [s.q], ys: [Math.max(score, bottom)], color: 0, r: 6 }],
        texts: showEntropy ? [{ x: 0.99, y: peak, text: `peak: ${peak.toFixed(2)}, so H(p) = ${(-peak).toFixed(2)}`, anchor: 'end', dy: -6 }] : [],
        readout: showDrop
          ? md`Truth ${p.toFixed(2)}, forecast ${s.q.toFixed(2)}: log score per day **${score.toFixed(3)}**, peak ${peak.toFixed(3)}, drop from the peak (divergence) **${drop.toFixed(3)}**.`
          : showEntropy
            ? md`Truth ${p.toFixed(2)}: the best possible log score per day is **${peak.toFixed(3)}**, so the entropy is **${(-peak).toFixed(3)}**.`
            : md`Forecast **${s.q.toFixed(2)}** every day: hit rate **${c.hitConst(s.q).toFixed(2)}**, log score per day **${score.toFixed(3)}**.`,
        out: { score, drop, entropy: -peak },
      };
    },
  },
});

export default {
  id: 'm21-entropy',
  title: 'Entropy, divergence and log score',
  track: 'modelling',
  minutes: 14,
  question: 'A forecaster who never predicts rain can beat one who catches every rainy day. What scale for predictive accuracy does not let that happen, and why does it involve logarithms?',
  summary: 'Compute an entropy and a divergence by hand, and explain why the log score (and its Bayesian form, the lppd) is the right scale for comparing predictive accuracy.',
  prereqs: ['m20-overfitting'],
  sources: [
    { book: 'sr', chapter: 7, section: '7.2' },
    { note: '07a - Ulysses Compass - Overfitting and Regularization' },
  ],
  misconceptions: {
    'hit-rate-is-accuracy': 'Scoring probabilistic predictions by the average probability given to what happened',
    'kl-is-distance': 'Treating divergence as a symmetric distance between two distributions',
    'entropy-is-accuracy': 'Taking a confident (low-entropy) model for an accurate one',
    'divergence-needs-truth': 'Thinking models cannot be compared on accuracy without knowing the true distribution',
    'log-then-average': 'Averaging log-probabilities over posterior draws instead of averaging probabilities first',
  },

  setup({ E }) {
    const B = E.bayes, S = E.summary;
    // Ten days, rain on three. Forecaster A says 1 on the rainy days and 0.6 on the dry ones; B always says 0.
    const rain = [1, 1, 1, 0, 0, 0, 0, 0, 0, 0];
    const p = S.mean(rain);
    const fA = rain.map(r => (r ? 1 : 0.6)), fB = rain.map(() => 0);
    const hit = f => S.mean(f.map((q, i) => (rain[i] ? q : 1 - q)));
    const hitA = hit(fA), hitB = hit(fB);
    const logA = B.logScore(fA, rain), logB = B.logScore(fB, rain);
    const jointA = Math.exp(logA), jointB = Math.exp(logB);

    // Entropy, divergence and the expected log score for two outcomes.
    const H = x => B.entropy([x, 1 - x]);
    const D = (x, q) => B.klDivergence([x, 1 - x], [q, 1 - q]);
    const els = (x, q) => x * Math.log(q) + (1 - x) * Math.log(1 - q);      // average log-probability per day
    const hitConst = q => p * q + (1 - p) * (1 - q);                        // hit rate of a constant forecast q
    const qGrid = S.linspace(0.01, 0.99, 99);
    const bestQ = qGrid[S.argmax(qGrid.map(q => els(p, q)))];
    const bestHitQ = qGrid[S.argmax(qGrid.map(hitConst))];

    const pRain = [0.3, 0.7], hRain = B.entropy(pRain);
    const hDry = B.entropy([0.01, 0.99]), hThree = B.entropy([0.7, 0.15, 0.15]), hMax = H(0.5);

    // Worked example and practice: divergence by hand.
    const qCoin = [0.5, 0.5], qClose = [0.25, 0.75], qPr = [0.2, 0.8];
    const dCoin = B.klDivergence(pRain, qCoin), dClose = B.klDivergence(pRain, qClose), dPr = B.klDivergence(pRain, qPr);
    const exTerms = pRain.map((v, i) => v * (Math.log(v) - Math.log(qCoin[i])));
    const prLogs = pRain.map((v, i) => Math.log(v / qPr[i]));
    const dPrWrongWeights = S.sum(qPr.map((v, i) => v * prLogs[i]));          // the slip: weighting by the model
    const earth = 0.7, mars = 0.01;                        // share of surface covered by water
    const dMarsFromEarth = D(mars, earth);                 // truth Mars, model Earth
    const dEarthFromMars = D(earth, mars);                 // truth Earth, model Mars

    // The entropy of the truth cancels when two models are compared.
    const elog = (pp, q) => S.sum(pp.map((v, i) => v * Math.log(q[i])));
    const diffD = dCoin - dClose, diffScore = elog(pRain, qClose) - elog(pRain, qCoin);

    // lppd for one observation and three posterior draws (two sets of numbers: one shown, one practised).
    const dens = [0.2, 0.4, 0.6];
    const lppd1 = B.lppd(dens.map(v => [Math.log(v)])).lppd;
    const meanLog = S.mean(dens.map(Math.log));
    const dens2 = [0.1, 0.3, 0.5];
    const lppd2 = B.lppd(dens2.map(v => [Math.log(v)])).lppd;
    const meanLog2 = S.mean(dens2.map(Math.log));
    const dev2 = -2 * lppd2;

    // Transfer: two apps forecasting a late train over 20 days, late on 4.
    const tr = { days: 20, late: 4, x: 0, y: 0.25 };
    const trHit = q => (tr.late * q + (tr.days - tr.late) * (1 - q)) / tr.days;
    const trLog = q => tr.late * Math.log(q) + (tr.days - tr.late) * Math.log(1 - q);
    tr.hitX = trHit(tr.x); tr.hitY = trHit(tr.y); tr.logX = trLog(tr.x); tr.logY = trLog(tr.y);

    // In-sample lppd for polynomial models of the seven hominin species (quadratic approximation).
    const brain = [438, 452, 612, 521, 752, 871, 1350], mass = [37.0, 35.5, 34.5, 41.5, 55.5, 61.0, 53.5];
    const x = S.standardize(mass), y = brain.map(v => v / S.max(brain));
    const lp = E.fit.lp;
    const homLppd = [1, 2, 3, 4, 5].map(d => {
      const mu = (t, xi) => { let m = t[0]; for (let k = 1; k <= d; k++) m += t[k] * xi ** k; return m; };
      const logPost = t => {
        let s = lp.normal(t[0], 0.5, 1) + lp.normal(t[d + 1], 0, 1);
        for (let k = 1; k <= d; k++) s += lp.normal(t[k], 0, 10);
        const sigma = Math.exp(t[d + 1]);
        for (let i = 0; i < y.length; i++) s += lp.normal(y[i], mu(t, x[i]), sigma);
        return s;
      };
      const names = ['a', ...Array.from({ length: d }, (_, k) => `b${k + 1}`), 'ls'];
      const q = E.fit.quap(logPost, [0.5, ...new Array(d).fill(0), -1], names);
      const ll = q.sample(2000, `m21-${d}`).map(o => { const t = names.map(nm => o[nm]); return y.map((v, i) => lp.normal(v, mu(t, x[i]), Math.exp(o.ls))); });
      return B.lppd(ll).lppd;
    });

    return {
      rain, p, nDays: rain.length, hitA, hitB, logA, logB, jointA, jointB, H, D, els, hitConst, bestQ, bestHitQ,
      pRain, hRain, hDry, hThree, hMax, qCoin, qPr, dCoin, dClose, dPr, exTerms, prLogs, dPrWrongWeights,
      earth, mars, dMarsFromEarth, dEarthFromMars, diffD, diffScore,
      dens, lppd1, meanLog, dens2, lppd2, meanLog2, dev2, tr, homLppd,
      logs: { l3: Math.log(0.3), l7: Math.log(0.7), l5: Math.log(0.5) },
    };
  },

  claims: [
    c => Math.abs(c.p - 0.3) < 1e-12 && c.nDays === 10,
    c => Math.abs(c.hitA - 0.58) < 1e-9 && Math.abs(c.hitB - 0.7) < 1e-9,
    c => Math.abs(c.jointA - 0.4 ** 7) < 1e-12 && c.jointB === 0 && c.logB === -Infinity,
    c => Math.abs(c.hRain - 0.6109) < 1e-4 && Math.abs(c.hDry - 0.056) < 1e-3 && Math.abs(c.hThree - 0.8188) < 1e-4,
    c => Math.abs(c.hMax - Math.log(2)) < 1e-12 && [0.1, 0.3, 0.49, 0.51, 0.9].every(p => c.H(p) < c.hMax),
    c => c.hThree > c.hMax,
    // the figure: the log score of a constant forecast peaks at the true frequency, the hit rate at an extreme
    c => Math.abs(c.bestQ - 0.3) < 1e-9 && Math.abs(c.bestHitQ - 0.01) < 1e-9,
    c => [0.1, 0.3, 0.5, 0.8].every(p => Math.abs(c.els(p, p) + c.H(p)) < 1e-12),                     // peak height is -H(p)
    c => [[0.3, 0.5], [0.3, 0.9], [0.7, 0.01]].every(([p, q]) => Math.abs(c.els(p, p) - c.els(p, q) - c.D(p, q)) < 1e-12),   // drop = divergence
    c => Math.abs(c.dCoin - 0.0823) < 1e-4 && c.dClose < c.dCoin && c.dClose > 0,
    c => Math.abs(c.exTerms[0] + c.exTerms[1] - c.dCoin) < 1e-12 && c.exTerms[0] < 0 && c.exTerms[1] > 0,
    c => Math.abs(c.dPr - 0.0282) < 1e-3 && c.dPrWrongWeights < 0,
    c => Math.abs(c.dMarsFromEarth - 1.14) < 0.005 && Math.abs(c.dEarthFromMars - 2.62) < 0.005,
    c => c.D(0.3, 0.3) === 0,
    c => Math.abs(c.diffD - c.diffScore) < 1e-12,                 // H(p) cancels in the difference
    c => Math.abs(c.lppd1 - Math.log(0.4)) < 1e-12 && c.meanLog < c.lppd1 - 0.05,
    c => Math.abs(c.lppd2 - Math.log(0.3)) < 1e-12 && c.meanLog2 < c.lppd2 - 0.1,
    c => c.tr.hitX > c.tr.hitY && c.tr.logX === -Infinity && Number.isFinite(c.tr.logY),
    c => Math.abs(c.tr.hitX - 0.8) < 1e-12 && Math.abs(c.tr.hitY - 0.65) < 1e-12,
    c => c.homLppd.every((v, i) => i === 0 || v > c.homLppd[i - 1]),   // training lppd rises with every degree
    c => Math.abs(c.homLppd[0] - 2.49) < 0.1 && Math.abs(c.homLppd[4] - 14.09) < 0.3,   // close to the note's values
  ],

  steps: [
    {
      kind: 'read', phase: 'hook',
      title: 'Two forecasters',
      body: md`
To compare models by how well they predict, you need a scale for "how well". Start with a small case.

Over ten days it rained on **three** and stayed dry on **seven**. Two forecasters had given a probability of rain each morning.

- **Forecaster A** said 1 (certain rain) on the three days it rained, and 0.6 on each of the seven dry days.
- **Forecaster B** said 0 (certain dry) every day.

A was right about every rainy day but overcautious on the dry ones. B never saw rain coming.`,
    },
    {
      kind: 'predict', phase: 'hook',
      title: 'Score them',
      body: md`
One way to score a forecaster is the **hit rate**: the average probability they gave to what actually happened.

Rain on 3 days, dry on 7. A said 1 on rainy days and 0.6 on dry days. B said 0 every day.

Who has the higher hit rate?`,
      options: [
        { text: 'B, the one who always said "dry"', correct: true, why: md`B gave probability 1 to the outcome on seven days and 0 on three. A gave only 0.4 to "dry" on each dry day.` },
        { text: 'A, the one who caught every rainy day', why: md`A gets full marks on three days but only 0.4 on each of the seven dry days, because A said rain was more likely than not.` },
        { text: 'They are tied', why: md`Work it out: A scores $3 \times 1 + 7 \times 0.4$, B scores $3 \times 0 + 7 \times 1$, both divided by 10.` },
      ],
      reveal: c => md`
A: $(3 \times 1 + 7 \times 0.4)/10 = ${fmt(c.hitA, 2)}$. B: $(3 \times 0 + 7 \times 1)/10 = ${fmt(c.hitB, 2)}$.

By hit rate, the forecaster who has never predicted rain wins. Something is wrong with the scale: it does not punish B for being *certain and wrong* three times.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'Score the whole record',
      body: c => md`
A stricter question: what probability did each forecaster give to **the whole ten-day record**? Multiply the daily probabilities. A: $1^3 \times 0.4^7 \approx ${fmt(c.jointA, 4)}$. B: $0^3 \times 1^7 = 0$. By B's forecasts, what happened was impossible.

Products of many probabilities become tiny, so take the log and divide by the number of days: A scores ${fmt(c.logA / c.nDays, 2)} per day, B scores $-\infty$.

The figure shows this score for a forecaster who states the **same** probability of rain every day. It starts close to B.`,
      widget: c => scoreFigure(c, { q0: 0.02 }),
      goal: 'Find the forecast with the highest log-probability per day.',
      done: (c, w) => Math.abs(w.q - c.bestQ) < 0.015,
      solution: c => ({ q: c.bestQ }),
      feedback: {
        right: c => md`
The curve peaks at **${fmt(c.bestQ, 2)}**: the frequency with which it really rained. Say anything else and the score falls, and it falls without limit as the forecast approaches 0 or 1.

The hit rate does the opposite. For a constant forecast it is highest at the extreme (${fmt(c.hitConst(0.01), 2)} at a forecast of 0.01), so it pays every forecaster in this town to say "never".`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'Log score and entropy',
      body: c => md`
The **log score** of a set of predictions is the sum of the log-probabilities they gave to what was observed. Its long-run average per observation, when events have true probabilities $p_i$ and the model says $q_i$, is the [[a:curve]]:

$$\qa{\sum_i p_i \log q_i}$$

Even the perfect forecast, $q = p$, scores below zero, because the weather itself is uncertain. How far below is the **information entropy**, the uncertainty contained in $p$ (the [[b:dashed level]] marks the peak):

$$\qb{H(p)} = -\sum_i p_i \log p_i$$

Move the true frequency. Entropy is largest at 50:50, where it is $\log 2 \approx ${fmt(c.hMax, 2)}$, and shrinks as one outcome becomes nearly certain (${fmt(c.hDry, 2)} at 1:99). More possible outcomes raise the ceiling: sun, rain and snow at 0.7, 0.15, 0.15 have entropy ${fmt(c.hThree, 2)}. Natural logs throughout.`,
      widget: c => scoreFigure(c, { pControl: true, showEntropy: true, q0: 0.3 }),
    },
    {
      kind: 'read', phase: 'name',
      title: 'Divergence',
      body: md`
Predict with a model $q$ when events really follow $p$, and your score sits below the peak. The [[c:drop from the peak]] is the **Kullback-Leibler divergence**: the extra uncertainty you take on by using $q$ to describe $p$.

$$\qc{D_{KL}(p, q)} = \sum_i p_i\,(\log p_i - \log q_i)$$

That is the height of the [[b:peak]], $\sum_i p_i \log p_i$, minus the height of the [[a:curve]] at your model, $\sum_i p_i \log q_i$.

It is zero when $q = p$ and positive otherwise. The most accurate model is the one with the smallest divergence from the truth.

You never know $p$. But two models are measured from the **same peak**, so the difference between their divergences is just the difference between their average log scores. The truth cancels, and data can estimate a log score: add up the log-probabilities each model gave to what was observed.`,
      widget: c => scoreFigure(c, { pControl: true, showEntropy: true, showDrop: true, q0: 0.85 }),
    },
    {
      kind: 'predict', phase: 'name',
      title: 'The log score of a Bayesian model',
      body: c => md`
A Bayesian model has a whole posterior, so it does not give an observation one probability. It gives one per posterior draw.

Take one observation and three posterior draws, under which its probability density is ${c.dens.join(', ')}. You could combine them in two orders: **average the three densities, then take the log**, or **take the three logs, then average**.

Which order gives the larger number?`,
      options: [
        { text: 'Average first, then log', correct: true, why: md`The log curve bends downward, so the log of an average is larger than the average of the logs whenever the values differ.` },
        { text: 'Log first, then average', misconception: 'log-then-average', why: md`Low densities have very negative logs, and averaging the logs lets them drag the result down.` },
        { text: 'Both orders give the same number', why: md`That holds only if all three densities are equal. The log is not a straight line, so the order matters.` },
      ],
      reveal: c => md`
Average first: $\log(${fmt(Math.exp(c.lppd1), 1)}) = ${fmt(c.lppd1, 3)}$. Logs first: ${fmt(c.meanLog, 3)}.

The first order is the right one: the model's prediction for an observation is its **average probability** over the posterior. Summed over observations this is the **log pointwise predictive density**:

$$\text{lppd} = \sum_i \log\!\left(\frac{1}{S}\sum_{s=1}^{S} p(y_i \mid \theta_s)\right)$$

where $\theta_s$ is the $s$-th of $S$ posterior draws. Larger is better. Multiplied by $-2$ it is called the **deviance**, where smaller is better. The factor is a historical convention.`,
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example: a divergence by hand',
      body: c => md`It really rains on 30% of days: $p = \{0.3,\ 0.7\}$. Your model is a coin flip: $q = \{0.5,\ 0.5\}$. Find $D_{KL}(p, q) = \sum_i p_i\,(\log p_i - \log q_i)$, using $\log 0.3 \approx ${fmt(c.logs.l3, 3)}$, $\log 0.7 \approx ${fmt(c.logs.l7, 3)}$ and $\log 0.5 \approx ${fmt(c.logs.l5, 3)}$.`,
      lines: [
        c => md`Rain: the gap in log-probability is $${fmt(c.logs.l3, 3)} - (${fmt(c.logs.l5, 3)}) = ${fmt(c.logs.l3 - c.logs.l5, 3)}$. The model gives rain *more* probability than the truth does, so this gap is negative.`,
        c => md`Dry: the gap is $${fmt(c.logs.l7, 3)} - (${fmt(c.logs.l5, 3)}) = ${fmt(c.logs.l7 - c.logs.l5, 3)}$.`,
        c => md`Weight each gap by how often that outcome **really** happens: $0.3 \times (${fmt(c.logs.l3 - c.logs.l5, 3)}) = ${fmt(c.exTerms[0], 3)}$ and $0.7 \times ${fmt(c.logs.l7 - c.logs.l5, 3)} = ${fmt(c.exTerms[1], 3)}$.`,
        c => md`Add: $D_{KL}(p, q) \approx ${fmt(c.dCoin, 3)}$. A closer model, $q = \{0.25,\ 0.75\}$, gives ${fmt(c.dClose, 4)}, and $q = p$ gives exactly 0.`,
      ],
      ask: md`Why are the gaps weighted by the true probabilities $p$, and not by the model's probabilities $q$?`,
      options: [
        { text: 'The average is taken over what really happens, and outcomes really occur with frequencies p', correct: true, why: md`Divergence measures how surprised the model is by the world, on average. Rain turns up on 30% of days whatever the model believes, so that is how often the rain gap is paid.` },
        { text: 'It makes no difference: swapping p and q gives the same divergence', misconception: 'kl-is-distance', why: md`Swapping them changes both the weights and the signs of the gaps, and in general gives a different number. Divergence has a direction.` },
        { text: 'Because the weights must add up to 1', misconception: 'slip', why: md`Both $p$ and $q$ add up to 1, so that cannot be the reason to pick one of them.` },
      ],
    },
    {
      kind: 'numeric', phase: 'practice', id: 'entropy-rain', support: true,
      title: 'An entropy',
      body: c => md`
In some town it rains on 30% of days and is dry on 70%: $p = \{0.3,\ 0.7\}$.

Compute the entropy with natural logs:

$$H(p) = -\sum_i p_i \log p_i = -(0.3 \times \log 0.3 + 0.7 \times \log 0.7)$$

Use $\log 0.3 \approx ${fmt(c.logs.l3, 3)}$ and $\log 0.7 \approx ${fmt(c.logs.l7, 3)}$.`,
      answer: c => ({ value: c.hRain, tol: 0.006 }),
      digits: 3,
      hints: [md`Two terms: $0.3 \times \log 0.3$ and $0.7 \times \log 0.7$. Add them and flip the sign.`, c => md`$-(0.3 \times ${fmt(c.logs.l3, 3)} + 0.7 \times ${fmt(c.logs.l7, 3)})$.`],
      feedback: {
        right: c => md`$H = -(0.3 \log 0.3 + 0.7 \log 0.7) \approx ${fmt(c.hRain, 3)}$. This is also minus the best average log score any forecaster can reach in that town. The number means little alone. It becomes useful when compared with other distributions.`,
        wrong: c => md`$-(0.3 \times (${fmt(c.logs.l3, 3)}) + 0.7 \times (${fmt(c.logs.l7, 3)})) \approx ${fmt(c.hRain, 3)}$. Check that you used natural logs and flipped the sign.`,
      },
    },
    {
      kind: 'numeric', phase: 'practice', id: 'kl-by-hand',
      title: 'A divergence',
      body: c => md`
It really rains on 30% of days, $p = \{0.3,\ 0.7\}$. A model says $q = \{${c.qPr[0]},\ ${c.qPr[1]}\}$.

The gaps in log-probability are $\log(0.3/${c.qPr[0]}) \approx ${fmt(c.prLogs[0], 3)}$ for rain and $\log(0.7/${c.qPr[1]}) \approx ${fmt(c.prLogs[1], 3)}$ for dry.

What is the Kullback-Leibler divergence $D_{KL}(p, q)$?`,
      answer: c => ({ value: c.dPr, tol: 0.003 }),
      digits: 3,
      hints: [md`Weight each gap by the probability with which that outcome really occurs, then add.`, c => md`$0.3 \times ${fmt(c.prLogs[0], 3)} + 0.7 \times (${fmt(c.prLogs[1], 3)})$.`],
      feedback: {
        right: c => md`$0.3 \times ${fmt(c.prLogs[0], 3)} + 0.7 \times (${fmt(c.prLogs[1], 3)}) \approx ${fmt(c.dPr, 3)}$: small and positive. This model is closer to the truth than a coin flip, whose divergence is ${fmt(c.dCoin, 3)}.`,
        wrong: c => md`The weights are the **true** probabilities: $0.3 \times ${fmt(c.prLogs[0], 3)} + 0.7 \times (${fmt(c.prLogs[1], 3)}) \approx ${fmt(c.dPr, 3)}$. Weighting by the model's probabilities instead gives ${fmt(c.dPrWrongWeights, 3)}, and a divergence can never be negative.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'kl-direction',
      title: 'Earth and Mars',
      body: md`
Earth's surface is about 70% water. Mars is almost all dry land: say 1% water.

- Case 1: you know only Earth, and use its proportions to predict what you will find on **Mars**.
- Case 2: you know only Mars, and use its proportions to predict what you will find on **Earth**.

In which case is the Kullback-Leibler divergence (truth first, model second) larger?`,
      options: c => [
        { text: 'Case 2: using Mars to predict Earth', correct: true, why: md`A model that gives water a 1% chance is astonished again and again on a planet that is 70% water: $D_{KL} = ${fmt(c.dEarthFromMars, 2)}$, against ${fmt(c.dMarsFromEarth, 2)} for case 1. A model that treats a common event as nearly impossible pays heavily. A model that spreads its probability is surprised less by whatever turns up.` },
        { text: 'Case 1: using Earth to predict Mars', why: md`The Earth model expects both land and water fairly often, so finding almost only land on Mars is a moderate surprise each time: $D_{KL} = ${fmt(c.dMarsFromEarth, 2)}$, against ${fmt(c.dEarthFromMars, 2)} the other way round.` },
        { text: 'They are equal, because the two distributions are equally far apart', misconception: 'kl-is-distance', why: md`Divergence is not a distance. The average is taken over what *really happens*, and that differs between the two cases: ${fmt(c.dMarsFromEarth, 2)} for case 1 and ${fmt(c.dEarthFromMars, 2)} for case 2.` },
      ],
      hints: [md`In each case, ask how often the model meets an event it considered nearly impossible.`],
    },
    {
      kind: 'numeric', phase: 'practice', id: 'lppd-one-observation',
      title: 'One term of the lppd',
      body: c => md`
The log pointwise predictive density (lppd) of a Bayesian model adds up, over observations, the log of the observation's probability density **averaged over posterior draws**.

For one observation, three posterior draws give the densities ${c.dens2.join(', ')}. What does this observation contribute to the lppd? (Natural log.)`,
      answer: c => ({ value: c.lppd2, tol: 0.02 }),
      digits: 3,
      hints: [md`Average first, log second.`, c => md`The average of ${c.dens2.join(', ')} is ${fmt(Math.exp(c.lppd2), 1)}.`],
      feedback: {
        right: c => md`
$\log(${fmt(Math.exp(c.lppd2), 1)}) \approx ${fmt(c.lppd2, 3)}$, and its contribution to the deviance is $-2$ times that, ${fmt(c.dev2, 2)}.

One warning before the next lesson. Scored on the data used for fitting, the lppd has the same flaw as $R^2$. For polynomials of degree 1 to 5 fitted to the seven hominin species it is ${c.homLppd.map(v => fmt(v, 2)).join(', ')}: better with every added parameter.`,
        wrong: c => md`Average the three densities to get ${fmt(Math.exp(c.lppd2), 1)}, then take the log: ${fmt(c.lppd2, 3)}. Averaging the logs instead gives ${fmt(c.meanLog2, 3)}, which is a different (and lower) number.`,
      },
    },
    {
      kind: 'choice', phase: 'transfer', id: 'late-train-apps',
      title: 'Two travel apps',
      body: c => md`
Two apps state, each morning, the probability that your train will be late. Over ${c.tr.days} working days the train was late on ${c.tr.late}.

- App X said ${c.tr.x} every day. Its average probability for what happened (hit rate) is ${fmt(c.tr.hitX, 2)}.
- App Y said ${c.tr.y} every day. Its hit rate is ${fmt(c.tr.hitY, 2)}.

Which app made the more accurate probability forecasts, judged by the log score?`,
      options: c => [
        { text: 'Y. X gave probability 0 to something that happened, so its log score is minus infinity', correct: true, why: md`Y's log score is $${c.tr.late} \log ${c.tr.y} + ${c.tr.days - c.tr.late} \log ${1 - c.tr.y} \approx ${fmt(c.tr.logY, 2)}$, a finite number. X's contains $\log 0$ for each late day. Y also states exactly the observed frequency (${c.tr.late} in ${c.tr.days}), which is where the log score of a constant forecast peaks.` },
        { text: 'X, because its hit rate is higher', misconception: 'hit-rate-is-accuracy', why: md`The hit rate rewards the extreme forecast whenever one outcome is more common. It does not charge X for calling an event impossible that then happened ${c.tr.late} times.` },
        { text: 'X, because its forecasts are more confident (lower entropy)', misconception: 'entropy-is-accuracy', why: md`The entropy of a forecast says how spread out it is, not how well it matches what happens. Confidence is rewarded only when it is right.` },
        { text: 'It cannot be decided without knowing the true probability of a late train', misconception: 'divergence-needs-truth', why: md`The truth cancels when two models are compared. Each log score needs only the probabilities the app gave to what was observed.` },
      ],
      hints: [md`Write out the joint probability each app gave to the whole 20-day record.`],
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-entropy-divergence',
      title: 'From memory',
      body: md`Without looking back: what are entropy and divergence, and why can you compare the accuracy of two models with the log score even though the truth is unknown?`,
      model: md`
Entropy, $H(p) = -\sum_i p_i \log p_i$, measures the uncertainty in a distribution. Divergence, $D_{KL}(p, q) = \sum_i p_i (\log p_i - \log q_i)$, is the extra uncertainty from using model $q$ to describe events that follow $p$. It is zero only when $q = p$ and it is not symmetric.

Computing a divergence needs the truth $p$, but the difference between two models' divergences does not: the term that involves only $p$ cancels, leaving the difference in their average log-probabilities for what actually happens. The log score (summed log-probability of the observations, or the lppd for a Bayesian model, which averages the probability over the posterior before taking the log) estimates that.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: c => md`
- **Entropy** $H(p) = -\sum p_i \log p_i$ measures the uncertainty in a distribution. For rain/dry at 30:70 it is ${fmt(c.hRain, 2)}.
- **Divergence** $D_{KL}(p, q)$ is the extra uncertainty from describing $p$ with $q$. It is zero only when $q = p$, and it depends on direction (${fmt(c.dMarsFromEarth, 2)} against ${fmt(c.dEarthFromMars, 2)} for Earth and Mars).
- The truth is unknown, but it cancels when two models are compared. What remains is each model's **log score**: the summed log-probability of the observations. A model that calls something impossible and is wrong scores $-\infty$.
- The Bayesian log score is the **lppd**, which averages over the posterior inside the log. **Deviance** is $-2 \times$ lppd.
- A log score computed on the training data favours the more complex model: on the hominin data it rose with every added degree.

Next: what a model can do about overfitting while it is being fitted.`,
    },
  ],
};
