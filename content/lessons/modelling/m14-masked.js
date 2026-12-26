import { md, fmt } from '../../../app/runtime/md.js';

// The simulated mask: outcome against x1, dots grouped by x2, with the two kinds of fitted line.
const maskView = (c, r) => {
  const m = c.sim(r), labels = ['low x₂', 'middling x₂', 'high x₂'], cols = [2, 3, 4];
  return {
    x: [-3.2, 3.2], y: [-4.5, 4.5], xLabel: 'x₁', yLabel: 'outcome',
    points: m.groups.map((g, k) => ({ xs: g.xs, ys: g.ys, color: cols[k], r: 2.6, opacity: 0.7, label: labels[k] })),
    curves: [
      ...m.groups.map((g, k) => { const lo = Math.min(...g.xs), hi = Math.max(...g.xs), f = x => m.joint0 + m.joint1 * x + m.joint2 * g.mx2; return { x: [lo, hi], y: [f(lo), f(hi)], color: 1, dash: true, width: 2, label: k === 1 ? 'x₂ held fixed' : undefined }; }),
      { fn: x => m.aloneInt + m.alone * x, color: 0, width: 2.8, label: 'x₁ alone' },
    ],
    readout: md`Slope on $x_1$ alone: **${fmt(m.alone, 2)}**. Slope on $x_1$ with $x_2$ in the model: **${fmt(m.joint1, 2)}**.`,
    out: { alone: m.alone, joint: m.joint1 },
  };
};

export default {
  id: 'm14-masked',
  title: 'Masked relationships',
  track: 'modelling',
  minutes: 12,
  question: 'Two predictors each look nearly unrelated to the outcome. Can both still matter a great deal?',
  summary: 'Recognise when two correlated predictors that act in opposite directions hide each other, and explain why a weak simple association does not show that a predictor is unimportant.',
  prereqs: ['m13-spurious'],
  sources: [
    { book: 'sr', chapter: 5, section: '5.2' },
    { note: '05 - The Many Variables and The Spurious Waffles' },
  ],
  misconceptions: {
    'screen-by-simple-association': 'Choosing predictors for a model by their one-at-a-time associations with the outcome',
  },
  data: { d: 'rethinking/milk' },

  setup({ data, E }) {
    const S = E.summary, lp = E.fit.lp;
    const z89 = E.dist.normal(0, 1).quantile(0.945);
    // Standardise each variable on the species where it is observed, then keep complete cases (as in the notes).
    const stdObs = xs => { const obs = xs.filter(x => x !== null && x !== undefined), m = S.mean(obs), s = S.sd(obs); return xs.map(x => (x === null || x === undefined ? null : (x - m) / s)); };
    const Kall = stdObs(data.d.map(r => r['kcal.per.g'])), Nall = stdObs(data.d.map(r => r['neocortex.perc'])), Mall = stdObs(data.d.map(r => Math.log(r.mass)));
    const keep = data.d.map((_, i) => i).filter(i => Nall[i] !== null);
    const K = keep.map(i => Kall[i]), N = keep.map(i => Nall[i]), M = keep.map(i => Mall[i]);
    // K ~ Normal(a + sum_j b_j x_j, sigma); a ~ Normal(0, 0.2); b_j ~ Normal(0, 0.5); sigma ~ Exponential(1).
    const lin = (cols, y, labels) => {
      const k = cols.length;
      const q = E.fit.quap(t => {
        const s = Math.exp(t[k + 1]);
        let v = lp.normal(t[0], 0, 0.2) + lp.exponential(s, 1);
        for (let j = 0; j < k; j++) v += lp.normal(t[j + 1], 0, 0.5);
        for (let i = 0; i < y.length; i++) { let mu = t[0]; for (let j = 0; j < k; j++) mu += t[j + 1] * cols[j][i]; v += lp.normal(y[i], mu, s); }
        return v;
      }, new Array(k + 2).fill(0), ['a', ...labels, 'ls']);
      const out = { a: q.mode[0], sigma: Math.exp(q.mode[k + 1]) };
      labels.forEach((l, j) => { out[l] = { mean: q.mode[j + 1], sd: q.se[j + 1], lo: q.mode[j + 1] - z89 * q.se[j + 1], hi: q.mode[j + 1] + z89 * q.se[j + 1] }; });
      return out;
    };
    const mN = lin([N], K, ['bN']), mM = lin([M], K, ['bM']), mBoth = lin([N, M], K, ['bN', 'bM']);

    // How the neocortex-alone slope is put together (exact for least squares, approximate with priors).
    const travel = E.fit.simpleRegression(N, M).slope;                 // log body mass that comes with one unit of neocortex
    const olsJ = E.fit.olsCols([N, M], K);
    const olsGap = Math.abs(E.fit.simpleRegression(N, K).slope - (olsJ.beta[1] + travel * olsJ.beta[2]));
    // The worked example shows two-decimal numbers, so it is computed from those, and the arithmetic on screen adds up.
    const r2 = x => Math.round(x * 100) / 100;
    const via = r2(r2(travel) * r2(mBoth.bM.mean));
    const rebuilt = { via, total: r2(mBoth.bN.mean) + via };

    // Simulated masking: two predictors with correlation r and true effects +1 and -1 on the outcome.
    const cache = new Map();
    const sim = r => {
      const key = Math.round(r * 100);
      if (!cache.has(key)) {
        const g = new E.RNG('m14-sim'), n = 300, x1 = [], x2 = [], y = [];
        for (let i = 0; i < n; i++) { const b = g.normal(0, 1), e = g.normal(0, 1), a = r * b + Math.sqrt(1 - r * r) * e; x2.push(b); x1.push(a); y.push(a - b + g.normal(0, 0.5)); }
        const alone = E.fit.simpleRegression(x1, y), joint = E.fit.olsCols([x1, x2], y);
        const cut = [S.quantile(x2, 1 / 3), S.quantile(x2, 2 / 3)];
        const groups = [0, 1, 2].map(k => { const idx = x2.map((v, i) => i).filter(i => (k === 0 ? x2[i] < cut[0] : k === 1 ? x2[i] >= cut[0] && x2[i] < cut[1] : x2[i] >= cut[1])); return { xs: idx.map(i => x1[i]), ys: idx.map(i => y[i]), mx2: S.mean(idx.map(i => x2[i])) }; });
        cache.set(key, { r, alone: alone.slope, aloneInt: alone.intercept, joint1: joint.beta[1], joint2: joint.beta[2], joint0: joint.beta[0], groups, cor: S.cor(x1, x2) });
      }
      return cache.get(key);
    };
    const s0 = sim(0), s8 = sim(0.8);
    const pr = { own: 0.5, other: 0.5, r: -0.8 };
    return {
      nAll: data.d.length, n: keep.length, nMissing: data.d.length - keep.length, K, N, M, mN, mM, mBoth,
      cor: { NK: S.cor(N, K), MK: S.cor(M, K), NM: S.cor(N, M) }, travel, olsGap, rebuilt,
      sim, s0: { alone: s0.alone, joint1: s0.joint1 }, s8: { alone: s8.alone, joint1: s8.joint1, joint2: s8.joint2 },
      exR: 0.8, exSlope: 1 + 0.8 * -1, pr, prSlope: pr.own + pr.r * pr.other, target: 0.3,
      ratioN: mBoth.bN.mean / mN.bN.mean, ratioM: mBoth.bM.mean / mM.bM.mean,
    };
  },

  claims: [
    c => c.nAll === 29 && c.n === 17 && c.nMissing === 12,
    c => Math.abs(c.mN.bN.mean - 0.13) < 0.02 && c.mN.bN.lo < 0 && c.mN.bN.hi > 0,          // neocortex alone: weak, interval spans zero
    c => Math.abs(c.mM.bM.mean - -0.28) < 0.02 && c.mM.bM.lo < 0 && c.mM.bM.hi > 0,         // body mass alone: weak, interval spans zero
    c => Math.abs(c.mBoth.bN.mean - 0.68) < 0.02 && c.mBoth.bN.lo > 0,                      // together: both clear, opposite signs
    c => Math.abs(c.mBoth.bM.mean - -0.70) < 0.02 && c.mBoth.bM.hi < 0,
    c => Math.abs(c.mBoth.sigma - 0.74) < 0.01,
    c => c.cor.NM > 0.7 && c.ratioN > 4 && c.ratioM > 2,
    c => c.olsGap < 1e-9,                                                                    // own slope + what travels with it: exact for least squares
    c => c.travel > 0.6 && c.rebuilt.via < -0.4 && Math.abs(c.rebuilt.total - c.mN.bN.mean) < 0.1,
    c => Math.abs(c.s0.alone - 1) < 0.15 && Math.abs(c.s8.alone - c.exSlope) < 0.1,          // simulation: slope alone is about 1 - r
    c => Math.abs(c.s8.joint1 - 1) < 0.15 && Math.abs(c.s8.joint2 + 1) < 0.15,
    c => Math.abs(c.sim(0).alone) > c.target && Math.abs(c.sim(0.8).alone) < c.target,       // the interact starts unsolved and 0.8 solves it
    c => Math.abs(c.prSlope - 0.1) < 1e-12,
  ],

  steps: [
    {
      kind: 'read', phase: 'hook',
      title: 'Milk and brains',
      body: c => md`
A hypothesis about primates: species with relatively large brains produce more energetic milk, to pay for fast brain growth.

For each primate species the milk data give:

- $K$: energy in the milk (kilocalories per gram)
- $N$: the percentage of brain mass that is neocortex
- $M$: the logarithm of female body mass

All three are standardised. $N$ is missing for ${c.nMissing} of the ${c.nAll} species, so everything here uses the **${c.n} complete cases**. Dropping incomplete cases is a choice, and one to report.

One predictor at a time (posterior mean, 89% interval in brackets):

- $K$ on $N$: slope ${fmt(c.mN.bN.mean, 2)} (${fmt(c.mN.bN.lo, 2)} to ${fmt(c.mN.bN.hi, 2)})
- $K$ on $M$: slope ${fmt(c.mM.bM.mean, 2)} (${fmt(c.mM.bM.lo, 2)} to ${fmt(c.mM.bM.hi, 2)})`,
    },
    {
      kind: 'predict', phase: 'hook',
      title: 'Both in one model',
      body: c => md`
Alone, neocortex has a slope of ${fmt(c.mN.bN.mean, 2)} and log body mass a slope of ${fmt(c.mM.bM.mean, 2)}. Both are weak, with intervals that reach well across zero.

One more fact: larger species tend to have a higher neocortex percentage. The correlation between $N$ and $M$ is ${fmt(c.cor.NM, 2)}.

What happens to the two slopes when both predictors go into one model?`,
      options: [
        { text: 'Both move away from zero, in opposite directions', correct: true, why: md`The two predictors go with milk energy in opposite directions and tend to occur together, so each was hiding the other.` },
        { text: 'Both shrink further towards zero, as marriage rate did in the divorce example', why: md`That happens when one predictor only carries information about the other. Here the two simple slopes already have opposite signs, which points to a different situation.` },
        { text: 'They stay about the same, since neither was clearly different from zero', misconception: 'nonsig-means-no-effect', why: md`A weak simple association says little about what a predictor does once another one is held fixed.` },
      ],
      reveal: md`Check it on the fitted models next.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'Before and after',
      body: md`
Each row is a slope for milk energy: the dot is the posterior mean, the bar the 89% interval. Two rows come from the models with one predictor each.

Switch on the model that contains both predictors and compare each slope with its single-predictor version.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          controls: [{ id: 'both', label: 'add the model with both predictors', type: 'toggle', value: false }],
          height: 250, xLabel: 'slope (standard deviations of milk energy per standard deviation of predictor)',
          view: s => {
            const rows = [{ y: 3, ...c.mN.bN, color: 0, label: 'neocortex, alone' }, { y: 1, ...c.mM.bM, color: 0, label: 'log body mass, alone' }];
            if (s.both) rows.push({ y: 2, ...c.mBoth.bN, color: 1, label: 'neocortex, with body mass' }, { y: 0, ...c.mBoth.bM, color: 1, label: 'log body mass, with neocortex' });
            return {
              x: [-1.3, 1.3], y: [-0.6, 3.6],
              yCats: ['body mass, same neocortex', 'body mass, alone', 'neocortex, same body mass', 'neocortex, alone'],
              intervals: rows.map(r => ({ y: r.y, lo: r.lo, hi: r.hi, mid: r.mean, color: r.color, label: r.label })),
              vlines: [{ x: 0, dash: true }],
              readout: s.both ? md`Neocortex: ${fmt(c.mN.bN.mean, 2)} alone, **${fmt(c.mBoth.bN.mean, 2)}** with body mass. Log body mass: ${fmt(c.mM.bM.mean, 2)} alone, **${fmt(c.mBoth.bM.mean, 2)}** with neocortex.` : md`Neocortex alone: ${fmt(c.mN.bN.mean, 2)}. Log body mass alone: ${fmt(c.mM.bM.mean, 2)}.`,
            };
          },
        },
      }),
      goal: 'Add the model with both predictors.',
      done: (c, w) => w.both === true,
      solution: () => ({ both: true }),
      feedback: {
        right: c => md`
Neocortex goes from ${fmt(c.mN.bN.mean, 2)} to **${fmt(c.mBoth.bN.mean, 2)}** (about ${fmt(c.ratioN, 0)} times as large), log body mass from ${fmt(c.mM.bM.mean, 2)} to **${fmt(c.mBoth.bM.mean, 2)}**. Both intervals now lie on one side of zero.

The joint model asks sharper questions. Do species with a high neocortex percentage **for their body mass** have more energetic milk? Yes. Do species that are large **for their neocortex percentage**? No, less. With only ${c.n} species the intervals stay wide.`,
      },
    },
    {
      kind: 'interact', phase: 'explore', id: 'build-a-mask',
      title: 'Build a mask',
      body: c => md`
To see how this happens, here is a **simulated** world where the truth is known: the outcome is $x_1 - x_2$ plus noise, so $x_1$ has a true effect of $+1$ and $x_2$ of $-1$.

The solid line is the regression on $x_1$ alone. Dots are grouped by whether $x_2$ is low, middling or high, and each dashed line is the model with both predictors, drawn at that group's average $x_2$.

**Set the correlation between $x_1$ and $x_2$ so that the slope on $x_1$ alone falls below ${c.target}**, although its true effect is 1.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          controls: [{ id: 'r', label: 'correlation between x₁ and x₂', min: 0, max: 0.95, step: 0.05, value: 0 }],
          height: 320, directLabels: false,
          view: s => maskView(c, s.r),
        },
      }),
      check: (c, w) => (Math.abs(w.alone) < c.target ? true : { ok: false, msg: md`The slope on $x_1$ alone is ${fmt(w.alone, 2)}. Make the two predictors travel together more closely.` }),
      solution: c => ({ r: c.exR }),
      hints: [md`When $x_1$ is high and $x_2$ tends to be high as well, the $-1$ effect of $x_2$ eats into the $+1$ effect of $x_1$.`, c => md`Try a correlation of ${c.exR}.`],
      feedback: {
        right: (c, w) => md`
At a correlation of ${fmt(w.r, 2)} the slope on $x_1$ alone is ${fmt(w.alone, 2)}, while the slope with $x_2$ in the model is ${fmt(w.joint, 2)}, close to the true 1.

**Within** each band of $x_2$ the outcome rises steeply with $x_1$. But the bands are shifted: high $x_1$ mostly comes with high $x_2$, which pulls the outcome down. The cloud as a whole ends up nearly flat.`,
        wrong: md`Not yet.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'A masked relationship',
      body: c => md`
A **masked relationship**: two predictors are correlated with each other and go with the outcome in opposite directions, so each hides the other in a simple regression.

For standardised predictors with correlation $r$:

$$\qa{\text{slope alone}} = \qb{\text{own slope}} + r \times \text{other slope}$$

where the other slope is the own slope of the other predictor.

- [[a:The solid line]] is the regression on $x_1$ alone. It compares cases by $x_1$ and lets $x_2$ come along.
- [[b:The dashed lines]] hold $x_2$ fixed. Their common slope is the own slope of $x_1$: what the model with both predictors reports.

Here $r = ${c.exR}$, and the second term nearly cancels the first. The milk data are the same picture with neocortex as $x_1$ and body mass as $x_2$. The same rule produced the spurious association in the divorce data. There the borrowed part created a slope, here it removes one.`,
      widget: c => ({ type: 'fnplot', params: { height: 300, directLabels: false, view: () => maskView(c, c.exR) } }),
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example: rebuild the weak slope',
      body: c => md`
Milk energy on neocortex and log body mass together: slope ${fmt(c.mBoth.bN.mean, 2)} for neocortex and ${fmt(c.mBoth.bM.mean, 2)} for body mass. Across the ${c.n} species, one unit more neocortex goes with ${fmt(c.travel, 2)} units more log body mass (the slope from regressing $M$ on $N$). Explain why neocortex alone had a slope of only ${fmt(c.mN.bN.mean, 2)}.`,
      lines: [
        c => md`Its own slope, with body mass held fixed: $${fmt(c.mBoth.bN.mean, 2)}$.`,
        c => md`Comparing species by neocortex alone also compares them by body mass: each unit of neocortex comes with ${fmt(c.travel, 2)} units of log body mass.`,
        c => md`That accompanying body mass goes with less energetic milk: $${fmt(c.travel, 2)} \times (${fmt(c.mBoth.bM.mean, 2)}) = ${fmt(c.rebuilt.via, 2)}$.`,
        c => md`Together: $${fmt(c.mBoth.bN.mean, 2)} + (${fmt(c.rebuilt.via, 2)}) = ${fmt(c.rebuilt.total, 2)}$, close to the ${fmt(c.mN.bN.mean, 2)} fitted directly. (The rule is exact for least squares. With priors and ${c.n} species it holds approximately.)`,
      ],
      ask: md`The model with neocortex alone does not contain body mass. Why does body mass shape its slope anyway?`,
      options: [
        { text: 'Species that differ in neocortex also differ in body mass, so a comparison by neocortex alone is partly a comparison by body mass', correct: true, why: md`Leaving a variable out of the model does not hold it fixed. It lets it vary along with the predictor, and whatever it does to the outcome is credited to the predictor.` },
        { text: 'The priors pull a slope towards zero when only one predictor is present', misconception: 'slip', why: md`The priors are the same in both models. Least squares, with no priors at all, shows the same collapse.` },
        { text: 'A larger neocortex causes a larger body, so body mass is part of the effect of neocortex', misconception: 'correlation-is-causation', why: md`The rule only needs the two predictors to be correlated. It works the same whichever of them influences the other, or if something else drives both.` },
      ],
    },
    {
      kind: 'numeric', phase: 'practice', id: 'slope-alone-masked', support: true,
      body: c => md`
In a simulated world the outcome is $x_1 - x_2$ plus noise: an own slope of $+1$ for $x_1$ and $-1$ for $x_2$. Both predictors are standardised and their correlation is $r = ${c.exR}$.

$$\text{slope alone} = \text{own slope} + r \times \text{other predictor's slope}$$

What slope do you expect from regressing the outcome on $x_1$ **alone**?`,
      answer: c => ({ value: c.exSlope, tol: 0.02 }),
      digits: 2,
      hints: [md`Own slope is $+1$, the other slope is $-1$: compute $1 + r \times (-1)$.`],
      feedback: {
        right: c => md`$1 + ${c.exR} \times (-1) = ${fmt(c.exSlope, 2)}$. A simulation with 300 points gave ${fmt(c.s8.alone, 2)}. The simple regression is not wrong: it reports how the outcome differs between cases with high and low $x_1$ when $x_2$ is free to follow. That is a different question from "what does $x_1$ do with $x_2$ held fixed".`,
        wrong: c => md`$1 + ${c.exR} \times (-1) = ${fmt(c.exSlope, 2)}$: most of the positive slope is cancelled by the negative slope of the predictor that travels with it.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'joint-slope-describes',
      body: c => md`
For ${c.n} primate species, a regression of milk energy on neocortex percentage **and** log body mass gives a slope of ${fmt(c.mBoth.bN.mean, 2)} for neocortex (89% interval ${fmt(c.mBoth.bN.lo, 2)} to ${fmt(c.mBoth.bN.hi, 2)}). On its own, neocortex had a slope of ${fmt(c.mN.bN.mean, 2)}. All variables are standardised.

What does the slope of ${fmt(c.mBoth.bN.mean, 2)} describe?`,
      options: [
        { text: 'Among species of the same body mass, those with a higher neocortex percentage tend to have more energetic milk', correct: true, why: md`A multiple-regression slope compares cases that differ in one predictor and agree on the others.` },
        { text: 'Across all species, those with a higher neocortex percentage tend to have more energetic milk', why: c => md`That is the simple association, and it is weak (slope ${fmt(c.mN.bN.mean, 2)}), because high-neocortex species also tend to be large.` },
        { text: 'Increasing a species\' neocortex percentage would increase the energy of its milk', misconception: 'coef-is-effect', why: md`That is a claim about an intervention. The regression gives an association among species of equal body mass. Turning it into a causal statement needs a causal diagram, and the regression cannot say why neocortex and body mass go together.` },
      ],
      hints: [md`What is held fixed when the model also contains body mass?`],
    },
    {
      kind: 'numeric', phase: 'practice', id: 'mask-negative-correlation',
      body: c => md`
Two standardised predictors have a correlation of $${c.pr.r}$. In a least-squares regression on both, each has a slope of $+${c.pr.own}$.

What slope does the first predictor get in a regression on it **alone**?`,
      answer: c => ({ value: c.prSlope, tol: 0.015 }),
      digits: 2,
      hints: [md`Own slope plus $r$ times the slope of the other predictor. Here $r$ is negative.`],
      feedback: {
        right: c => md`$${c.pr.own} + (${c.pr.r}) \times ${c.pr.own} = ${fmt(c.prSlope, 2)}$. Masking does not need opposite slopes. Two predictors with slopes of the same sign hide each other when they are **negatively** correlated: where one is high the other is usually low.`,
        wrong: c => md`$${c.pr.own} + (${c.pr.r}) \times ${c.pr.own} = ${fmt(c.prSlope, 2)}$. A high value of the first predictor usually comes with a low value of the second, which takes away most of the gain.`,
      },
    },
    {
      kind: 'choice', phase: 'transfer', id: 'no-association-exercise',
      title: 'A different study',
      body: md`
A survey of several hundred adults finds essentially no association between hours of exercise per week and body weight. A newspaper concludes: "exercise makes no difference to your weight."

People who exercise more also tend to eat more. What is the sound reading?`,
      options: [
        { text: 'Not much can be concluded yet: exercise and food intake travel together and act on weight in opposite directions, so each could be hiding the other', correct: true, why: md`This is the masking pattern. Put both in one model and compare people who eat the same amount. Whether the result can be read causally is a further question, which needs a causal diagram.` },
        { text: 'The newspaper is right: no association means no effect', misconception: 'no-correlation-no-causation', why: md`The milk data show two clear, opposite associations cancelling in a simple comparison. Absence of a simple association is not absence of an effect.` },
        { text: 'Exercise should be dropped from any later model of body weight', misconception: 'screen-by-simple-association', why: md`Screening predictors one at a time would have discarded both neocortex and body mass in the milk example.` },
      ],
      hints: [md`Think of neocortex percentage on its own in the milk data.`],
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-masking',
      title: 'From memory',
      body: md`Without looking back: what is a masked relationship, what two conditions produce it, and what does it mean for a predictor that shows no simple association with the outcome?`,
      model: md`
A masked relationship is one where two predictors hide each other in simple regressions and both show clear slopes once they are in the same model.

It arises when the predictors are correlated with each other and their slopes pull against that correlation: positively correlated predictors with opposite slopes, or negatively correlated ones with slopes of the same sign. The slope alone is the own slope plus $r$ times the other slope, and the two parts cancel.

So no simple association does not show that a predictor is unimportant, and predictors should not be chosen by their one-at-a-time associations.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: c => md`
- A **masked relationship**: two correlated predictors go with the outcome in opposite directions, so each hides the other in a simple regression.
- Milk energy: neocortex ${fmt(c.mN.bN.mean, 2)} alone and ${fmt(c.mBoth.bN.mean, 2)} with body mass. Log body mass ${fmt(c.mM.bM.mean, 2)} alone and ${fmt(c.mBoth.bM.mean, 2)} with neocortex.
- Slope alone = own slope + $r$ × slope of the other predictor. Leaving a variable out does not hold it fixed.
- **No association does not mean no effect.** Choosing predictors by their simple associations can throw away the important ones.
- The regression cannot say why the two predictors travel together. That is a question about causal structure.

Next: predictors that are categories, not numbers.`,
    },
  ],
};
