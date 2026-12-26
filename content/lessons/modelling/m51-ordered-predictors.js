import { md, fmt, pct, num } from '../../../app/runtime/md.js';

const big = n => n.toLocaleString('en-GB');
const SHORT = ['Elem', 'MidSch', 'SHS', 'HSG', 'SCol', 'Bach', 'Mast', 'Grad'];
const ALPHA0 = 2;

export default {
  id: 'm51-ordered-predictors',
  title: 'Ordered predictors and the Dirichlet prior',
  track: 'modelling',
  minutes: 14,
  question: 'Education comes in eight ordered levels. Coding them 1 to 8 makes every step up count the same: how do you give each step its own effect, and what prior spreads a total effect across the steps?',
  summary: 'Build a monotonic effect for an ordered predictor from a total coefficient and increments that sum to 1, say what a Dirichlet prior on the increments implies before the data, and read the posterior increments.',
  prereqs: ['m37-ordered', 'm35-overdispersion'],
  sources: [
    { book: 'sr', chapter: 12, section: '12.4' },
    { note: '12 - Monsters and Mixtures' },
  ],
  misconceptions: {
    'ordinal-is-metric': 'Treating an ordered scale as a measured number with equal steps and no ends',
    'symmetric-prior-equal-shares': 'Expecting a symmetric Dirichlet prior to make the shares nearly equal in every draw',
    'increment-per-level': 'Giving an ordered predictor one increment per level instead of one per step between levels',
    'shares-not-simplex': 'Giving the increments separate priors that do not force them to sum to 1',
    'small-alpha-even': 'Thinking small Dirichlet concentrations make the shares more even',
    'coefficient-scale-ignored': 'Comparing two coefficients without checking what change in the predictor each one is for',
  },
  data: { d: 'rethinking/Trolley', post: 'precomputed/m51-ordered-predictors' },

  setup({ data, E }) {
    const S = E.summary, K = 7;
    const levels = data.post.extra.levels;
    const counts = levels.map(l => data.d.filter(r => r.edu === l).length);
    const n = data.d.length;

    // Prior draws of the 7 increments from a symmetric Dirichlet(alpha): normalised gamma draws.
    const drawPrior = (alpha, m) => {
      const rng = new E.RNG(`m51-dirichlet-${alpha}`), out = [];
      for (let i = 0; i < m; i++) {
        const g = Array.from({ length: K }, () => rng.gamma(alpha, 1)), s = g.reduce((a, b) => a + b, 0);
        out.push(g.map(v => v / s));
      }
      return out;
    };
    const priorSummary = alpha => {
      const d = drawPrior(alpha, 500);
      const maxes = d.map(v => Math.max(...v));
      const lo = [], hi = [];
      for (let j = 0; j < K; j++) { const col = d.map(v => v[j]); lo.push(S.quantile(col, 0.05)); hi.push(S.quantile(col, 0.95)); }
      return { draws: d, medMax: S.median(maxes), lo, hi, ratio2: d.filter(v => Math.max(...v) > 2 * Math.min(...v)).length / d.length };
    };
    const cache = new Map();
    const prior = alpha => { if (!cache.has(alpha)) cache.set(alpha, priorSummary(alpha)); return cache.get(alpha); };
    const pr2 = prior(ALPHA0);
    // The smallest alpha on the slider grid (steps of 0.5) at which the typical largest share is below 0.2.
    let alphaGoal = null;
    for (let a = 0.5; a <= 40; a += 0.5) if (prior(a).medMax < 0.2) { alphaGoal = a; break; }
    const prHalf = prior(0.5), prGoal = prior(alphaGoal);

    // Illustration and worked example: a made-up set of increments (inputs, not results).
    const ill = { d: [0.3, 0.1, 0.2, 0.1, 0.05, 0.15, 0.1], bE: -0.4 };
    const cumsum = d => d.reduce((a, v) => [...a, a[a.length - 1] + v], [0]);   // length 8, starts at 0
    ill.cum = cumsum(ill.d); ill.phi = ill.cum.map(v => ill.bE * v);
    const ex = { level: 5, value: ill.phi[4], sum: ill.cum[4] };
    // Practice numbers.
    const pr = { d: [0.2, 0.25, 0.1, 0.15, 0.05, 0.15, 0.1], bE: -0.6 };
    pr.cum = cumsum(pr.d); pr.hsg = pr.bE * pr.cum[3]; pr.bachMinusScol = pr.bE * pr.d[4];
    const dm = { a: [1, 1, 4, 1, 1, 1, 1] }; dm.mean3 = dm.a[2] / dm.a.reduce((x, y) => x + y, 0);

    // Posterior (PyMC, four chains, thinned to 500 draws).
    const P = data.post, dl = P.draws.delta;
    const delta = Array.from({ length: K }, (_, j) => {
      const x = dl.map(v => v[j]), iv = S.pi(x, 0.89);
      return { mean: S.mean(x), lo: iv[0], hi: iv[1], width: iv[1] - iv[0] };
    });
    const smallest = S.argmin(delta.map(v => v.mean));
    const largest = S.argmax(delta.map(v => v.mean)), widest = S.argmax(delta.map(v => v.width));
    const bE = P.draws.bE, bL = P.draws.bE_lin;
    const bEs = { mean: S.mean(bE), lo: S.pi(bE, 0.89)[0], hi: S.pi(bE, 0.89)[1] };
    const bLs = { mean: S.mean(bL), lo: S.pi(bL, 0.89)[0], hi: S.pi(bL, 0.89)[1] };
    const cors = [];
    for (let i = 0; i < K; i++) for (let j = i + 1; j < K; j++) cors.push(S.cor(dl.map(v => v[i]), dl.map(v => v[j])));
    const sumErr = Math.max(...dl.map(v => Math.abs(v.reduce((a, b) => a + b, 0) - 1)));
    const pSmallHalf = dl.filter(v => v[smallest] < 1 / 14).length / dl.length;

    return {
      n, levels, counts, K, drawPrior, prior, pr2, alphaGoal, prHalf, prGoal, ill, ex, pr, dm,
      delta, smallest, largest, widest, bEs, bLs, maxCor: Math.max(...cors), meanCor: S.mean(cors), sumErr, pSmallHalf,
      rhat: P.rhat_max, bC: P.summary.bC.mean, bA: P.summary.bA.mean, nDraws: dl.length,
      nTop: counts[7], nBottom: counts[0], modalLevel: S.argmax(counts),
    };
  },

  claims: [
    c => c.n === 9930 && c.counts.reduce((a, b) => a + b, 0) === 9930,
    c => c.counts.every(v => v > 0),
    c => c.rhat < 1.02 && c.nDraws === 500 && c.sumErr < 1e-3,
    c => c.pr2.medMax > 0.25 && c.pr2.ratio2 > 0.8,                         // Dirichlet(2): uneven draws are the rule
    c => c.alphaGoal > ALPHA0 && c.alphaGoal <= 30 && c.prGoal.medMax < 0.2,
    c => c.prHalf.medMax > c.pr2.medMax,                                     // smaller alpha, more uneven
    c => Math.abs(c.ill.d.reduce((a, b) => a + b, 0) - 1) < 1e-12 && Math.abs(c.pr.d.reduce((a, b) => a + b, 0) - 1) < 1e-12,
    c => Math.abs(c.ill.phi[7] - c.ill.bE) < 1e-12 && Math.abs(c.ex.value - c.ill.bE * 0.7) < 1e-12,
    c => Math.abs(c.pr.hsg - -0.33) < 1e-12 && Math.abs(c.pr.bachMinusScol - -0.03) < 1e-12,
    c => Math.abs(c.dm.mean3 - 0.4) < 1e-12,
    c => c.smallest === 4 && c.widest !== 4,                                                    // Some College adds least (as in the book)
    c => c.delta[4].mean < 0.5 * Math.min(...c.delta.filter((_, j) => j !== 4).map(v => v.mean)) && c.delta[4].hi < 1 / 7,
    c => c.bEs.hi < 0 && c.bEs.mean < c.bLs.mean - 0.1,                       // step model: clearly negative and larger in size
    c => c.bLs.lo < 0 && c.bLs.hi > 0,                                        // straight-line model: interval spans zero
    c => c.maxCor < 0.1 && c.meanCor < 0,                                     // sum-to-one makes increments trade off
    c => Math.abs(c.bA) > Math.abs(c.bEs.mean),
  ],

  steps: [
    {
      kind: 'read', phase: 'hook',
      title: 'Eight levels, seven steps',
      body: c => md`
The ${big(c.n)} trolley-story ratings (1 to 7, how permissible a harmful action is) come with each person's completed **education**, in eight ordered levels: ${c.levels.join(', ')}.

Education is an ordered predictor. A Master's degree is more education than a Bachelor's, but nothing says the step from Some High School to a High School diploma is worth as much as the step from a Bachelor's to a Master's. Coding the levels 1 to 8 and using the number as a slope's $x$ assumes exactly that: seven equal steps.

The chart counts the responses at each level. From level 1 to level 8 there are seven **steps**.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          xLabel: 'education level', yLabel: 'responses', height: 240,
          view: () => ({ x: [-0.6, 7.6], y: [0, 1.1 * Math.max(...c.counts)], xCats: SHORT, bars: { xs: [0, 1, 2, 3, 4, 5, 6, 7], hs: c.counts, width: 0.7 } }),
        },
      }),
    },
    {
      kind: 'predict', phase: 'hook',
      title: 'An even-handed prior',
      body: md`
Instead of equal steps, give each of the seven steps its own share $\delta_j$ of a total effect, with the shares positive and summing to 1. Before seeing data you have no reason to think any one step is bigger than another, so you give the shares a prior that treats all seven alike: a Dirichlet distribution with every concentration equal to 2 (the next step shows what that is).

Draw one set of seven shares from this prior. What does it typically look like?`,
      options: [
        { text: 'All seven close to 1/7, since the prior treats every step alike', misconception: 'symmetric-prior-equal-shares', why: md`Treating the steps alike means no step is expected to be larger than another on average. It does not make each draw even.` },
        { text: 'Uneven: some shares two or three times the size of others, with no step favoured on average', correct: true, why: md`The prior is symmetric across steps, so over many draws each step is equally likely to be the big one. Any single draw is lumpy.` },
        { text: 'One share near 1 and the rest near 0', misconception: 'small-alpha-even', why: md`That happens for concentrations well below 1. A concentration of 2 keeps every share away from 0 most of the time.` },
      ],
      reveal: md`Most single draws are lumpy. Next you will see draws from the prior and change the concentration yourself.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'Draws from the Dirichlet prior',
      body: c => md`
Each draw is seven shares that add up to 1, one per step. The solid line is one draw (step through others with the draw control). The shaded band holds the middle 90% of 500 draws for each step. The dashed line is 1/7, where perfectly equal steps would sit.

The concentration $\alpha$ is the same for all seven steps. It starts at ${ALPHA0}.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          controls: [
            { id: 'alpha', label: 'concentration α (same for every step)', min: 0.5, max: 30, step: 0.5, value: ALPHA0 },
            { id: 'draw', label: 'draw', type: 'stepper', min: 0, max: 19, value: 0, interval: 700 },
          ],
          xLabel: 'step j', yLabel: 'share δ_j', directLabels: false,
          view: s => {
            const p = c.prior(s.alpha), d = p.draws[s.draw], xs = [1, 2, 3, 4, 5, 6, 7];
            return {
              x: [0.6, 7.4], y: [0, 0.6],
              curves: [{ x: xs, y: d, color: 0, label: 'one draw', band: { lo: p.lo, hi: p.hi } }],
              points: [{ xs, ys: d, color: 0, r: 4 }],
              hlines: [{ y: 1 / 7, label: '1/7', dash: true }],
              legend: [{ label: 'one draw', color: 0, kind: 'line' }, { label: 'middle 90% of 500 draws', color: 0, kind: 'box' }],
              readout: md`α = **${num(s.alpha, 1)}**. Largest share in this draw: ${num(Math.max(...d), 2)}. Over 500 draws, the typical (median) largest share is **${num(p.medMax, 3)}**, and ${pct(p.ratio2, 0)} of draws have a largest share more than twice the smallest.`,
              out: { medMax: p.medMax },
            };
          },
        },
      }),
      goal: 'Find a concentration at which the typical largest share is below 0.2, so that draws stay close to equal steps.',
      done: (c, w) => w.medMax < 0.2,
      solution: c => ({ alpha: c.alphaGoal }),
      hints: [md`Larger concentrations pull every share towards 1/7.`],
      feedback: {
        right: (c, w) => md`
At $\alpha = ${fmt(w.alpha, 1)}$ the typical largest share is ${fmt(w.medMax, 3)}; the smallest concentration on the slider that gets there is ${fmt(c.alphaGoal, 1)}. At $\alpha = ${ALPHA0}$ it was ${fmt(c.pr2.medMax, 3)}, and ${pct(c.pr2.ratio2, 0)} of draws had one step more than twice another.

So $\alpha$ sets how strongly the prior believes in equal steps. Below 1 it goes the other way: at $\alpha = 0.5$ the typical largest share is ${fmt(c.prHalf.medMax, 2)}, one step taking much of the total. $\alpha = ${ALPHA0}$ is a weak prior: it does not favour any step, and it lets the data make the steps uneven.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'A monotonic effect: a total and its shares',
      body: c => md`
Number the levels $E = 1, \dots, 8$. A person at level $E_i$ has climbed the steps below it, so the education part of the linear model is

$$\phi_i = \qa{\beta_E} \sum_{j=0}^{E_i - 1} \qb{\delta_j} + \dots$$

with $\delta_0 = 0$, so the lowest level adds nothing and is absorbed into the cutpoints. [[b:The increments]] $\delta_1, \dots, \delta_7$ are positive and sum to 1, and [[a:the total]] $\beta_E$ is the difference in $\phi$ between the lowest level and the highest.

The effect is **monotonic**: every step moves $\phi$ in the same direction (the sign of $\beta_E$), but by its own amount $\beta_E\,\delta_j$. Equal steps are the special case $\delta_j = 1/7$, the dashed line.

The figure uses made-up increments $\delta = (${c.ill.d.join(', ')})$ and $\beta_E = ${c.ill.bE}$.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          xLabel: 'education level', yLabel: 'education part of φ', height: 280, directLabels: false,
          view: () => ({
            x: [-0.6, 7.6], y: [-0.5, 0.1], xCats: SHORT,
            curves: [
              { x: [0, 1, 2, 3, 4, 5, 6, 7], y: c.ill.phi, color: 0 },
              { x: [0, 7], y: [0, c.ill.bE], color: 2, dash: true },
            ],
            points: [{ xs: [0, 1, 2, 3, 4, 5, 6, 7], ys: c.ill.phi, color: 0, r: 4 }],
            segments: c.ill.d.map((v, j) => ({ x1: j + 1, y1: c.ill.phi[j], x2: j + 1, y2: c.ill.phi[j + 1], color: 1, width: 3 })),
            texts: [{ x: 7, y: c.ill.bE - 0.05, text: 'total βE' }],
            legend: [{ label: 'φ at each level', color: 0, kind: 'dot' }, { label: 'one step: βE δ_j', color: 1, kind: 'line' }, { label: 'equal steps', color: 2, kind: 'line', dash: true }],
          }),
        },
      }),
    },
    {
      kind: 'read', phase: 'name',
      title: 'The Dirichlet distribution',
      body: md`
A vector of positive numbers that sum to 1 is a **simplex**. The **Dirichlet distribution** is a distribution over simplexes, the many-category version of the beta distribution (a beta is a Dirichlet with two shares, $p$ and $1 - p$).

It has one **concentration** $\alpha_j > 0$ per share, which act like prior counts. With $\alpha_0 = \sum_j \alpha_j$:

$$\text{E}[\delta_j] = \frac{\alpha_j}{\alpha_0}$$

Equal $\alpha_j$ make every share's prior mean $1/7$. The size of the $\alpha_j$ sets how tightly the draws sit around that mean: large values insist on equal shares, $\alpha_j = 1$ makes every simplex equally likely, and values below 1 favour a few large shares.

Because the shares must sum to 1, they trade off: if one is larger, the others together are smaller. The total $\beta_E$ gets its own ordinary prior, here $\text{Normal}(0, 1)$.`,
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example: φ for Some College',
      body: c => md`
With increments $\delta = (${c.ill.d.join(', ')})$ for the seven steps and a total $\beta_E = ${c.ill.bE}$, find the education part of $\phi$ for someone whose highest level is **Some College**, level ${c.ex.level} of 8.`,
      lines: [
        c => md`Level ${c.ex.level} sits above ${c.ex.level - 1} steps, $\delta_1$ to $\delta_${c.ex.level - 1}$; the last of them, $\delta_${c.ex.level - 1}$, is the step from High School Graduate into Some College. $\delta_${c.ex.level}$ is the step from Some College to a Bachelor's, not climbed.`,
        c => md`Add the climbed steps: $${c.ill.d.slice(0, 4).join(' + ')} = ${fmt(c.ex.sum, 2)}$.`,
        c => md`Scale by the total: $${c.ill.bE} \times ${fmt(c.ex.sum, 2)} = ${fmt(c.ex.value, 2)}$.`,
        c => md`Check against the ends: level 1 gives 0 and level 8 gives $\beta_E = ${c.ill.bE}$. Some College has ${pct(c.ex.sum, 0)} of the total.`,
      ],
      ask: md`Why does the sum stop at $\delta_4$ for level 5?`,
      options: [
        { text: 'The sum runs from $j = 0$ to $E_i - 1$: a person at level 5 has climbed the four steps between levels 1 and 5, and $\\delta_0 = 0$', correct: true, why: md`There are always one fewer steps than levels. Level 1 climbs none, level 8 climbs all seven, and level 5 climbs four.` },
        { text: 'Each level has its own increment, so level 5 should include $\\delta_5$ as well', misconception: 'increment-per-level', why: md`Increments belong to the steps between levels, not to the levels. Eight levels have seven steps, and the lowest level is the baseline.` },
        { text: 'The fifth increment is too small to matter, so it is left out', misconception: 'slip', why: md`Nothing is dropped for being small. $\delta_5$ belongs to the step above Some College, which this person has not climbed.` },
      ],
    },
    {
      kind: 'numeric', phase: 'practice', id: 'phi-high-school', support: true,
      body: c => md`
An ordered predictor has eight levels, and the education part of a linear model is

$$\beta_E \sum_{j=0}^{E - 1} \delta_j, \quad \delta_0 = 0$$

with $\beta_E = ${c.pr.bE}$ and seven increments $\delta = (${c.pr.d.join(', ')})$. What is the education part for a person at level 4 (High School Graduate)?`,
      answer: c => ({ value: c.pr.hsg, tol: 0.006 }),
      digits: 2,
      hints: [md`Level 4 has climbed three steps.`, c => md`$${c.pr.bE} \times (${c.pr.d.slice(0, 3).join(' + ')})$.`],
      feedback: {
        right: c => md`$${c.pr.bE} \times ${fmt(c.pr.cum[3], 2)} = ${fmt(c.pr.hsg, 2)}$. Three steps, $\delta_1$ to $\delta_3$.`,
        wrong: c => md`Sum the first three increments, ${fmt(c.pr.cum[3], 2)}, and multiply by $\beta_E$: ${fmt(c.pr.hsg, 2)}. Including $\delta_4$ counts a step this person has not climbed.`,
      },
    },
    {
      kind: 'numeric', phase: 'practice', id: 'one-step-difference',
      body: c => md`
An ordered predictor (education, eight levels) enters a linear model as a total $\beta_E = ${c.pr.bE}$ times the sum of the increments climbed. The seven increments are $\delta = (${c.pr.d.join(', ')})$.

How much larger (or smaller) is the education part of the model for someone with a Bachelor's degree (level 6) than for someone with Some College (level 5)?`,
      answer: c => ({ value: c.pr.bachMinusScol, tol: 0.004 }),
      digits: 3,
      hints: [md`The two people differ by one step. Which one?`],
      feedback: {
        right: c => md`Only step 5 (Some College to Bachelor's) separates them, so the difference is $\beta_E\,\delta_5 = ${c.pr.bE} \times ${c.pr.d[4]} = ${fmt(c.pr.bachMinusScol, 2)}$. A one-level difference is worth its own share of the total, not a seventh of it.`,
        wrong: c => md`Everything below level 5 is common to both. The difference is the one step between them: $\beta_E\,\delta_5 = ${fmt(c.pr.bachMinusScol, 2)}$. Equal steps would have given $${c.pr.bE}/7$, which assumes what this model does not.`,
      },
    },
    {
      kind: 'numeric', phase: 'practice', id: 'dirichlet-mean',
      body: c => md`
A Dirichlet prior over seven shares has concentrations $\alpha = (${c.dm.a.join(', ')})$. What is the prior mean of the third share?`,
      answer: c => ({ value: c.dm.mean3, tol: 0.006 }),
      digits: 2,
      hints: [md`Concentrations act like prior counts: each share's mean is its count over the total count.`],
      feedback: {
        right: c => md`$${c.dm.a[2]} / ${c.dm.a.reduce((x, y) => x + y, 0)} = ${fmt(c.dm.mean3, 2)}$. This prior expects the third step to carry much more of the total than the others, each of which has mean ${fmt(1 / 10, 1)}.`,
        wrong: c => md`Divide the third concentration by the sum of all seven: $${c.dm.a[2]} / ${c.dm.a.reduce((x, y) => x + y, 0)}$. It is not $1/7$: the concentrations are unequal.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'flat-step',
      title: 'Reading the posterior increments',
      body: c => md`
An ordered logit was fitted to ${big(c.n)} trolley ratings (1 to 7) with action, intention and contact as predictors and education (eight levels) as a monotonic effect: a total $\beta_E$ and seven increments with a Dirichlet(2, ..., 2) prior. The figure shows each increment's posterior mean and 89% interval (PyMC, four chains).

Which step adds the least to the education effect?`,
      widget: c => ({
        type: 'fnplot',
        params: {
          height: 300,
          view: () => ({
            x: [0, 0.6], y: [-0.5, 6.5], xLabel: 'increment δ_j (share of the total)',
            yCats: SHORT.slice(1).map((l, j) => `${SHORT[j]} → ${l}`),
            intervals: c.delta.map((d, j) => ({ y: j, lo: d.lo, hi: d.hi, mid: d.mean, color: 0 })),
            vlines: [{ x: 1 / 7, label: '1/7', dash: true }],
          }),
        },
      }),
      options: c => [
        { text: "Some College to a Bachelor's degree", correct: true, why: md`Its posterior mean is ${fmt(c.delta[4].mean, 2)} less than half of any other step's, and its 89% interval (${fmt(c.delta[4].lo, 2)} to ${fmt(c.delta[4].hi, 2)}) stays below 1/7, the equal-steps value. People who finished a Bachelor's rate the stories almost the same as people who started college without finishing, for the same kind of story.` },
        { text: `${c.levels[c.widest]} to ${c.levels[c.widest + 1]}, because its interval is the widest`, misconception: 'slip', why: md`A wide interval means the step is poorly pinned down by the data, not that it is small. Its posterior mean is ${fmt(c.delta[c.widest].mean, 2)}, ${c.widest === c.largest ? 'the largest of the seven' : 'well above the smallest'}.` },
        { text: 'None: the prior treats all steps alike, so the posterior increments are all about 1/7', misconception: 'symmetric-prior-equal-shares', why: md`The prior is symmetric, but ${big(c.n)} ratings move the posterior. One step sits well below 1/7.` },
      ],
      hints: [md`Look for the step whose whole interval lies furthest to the left.`],
    },
    {
      kind: 'choice', phase: 'practice', id: 'monotonic-vs-linear',
      title: 'Two totals',
      body: c => md`
Two ordered logits of the same ${big(c.n)} trolley ratings differ only in how education (eight levels) enters.

- **Step model**: a total $\beta_E$ split into seven increments. Posterior mean of $\beta_E$: ${fmt(c.bEs.mean, 2)}, 89% interval ${fmt(c.bEs.lo, 2)} to ${fmt(c.bEs.hi, 2)}.
- **Straight line**: education scored from 0 (lowest level) to 1 (highest) in seven equal steps, with slope $\beta_E$. Posterior mean ${fmt(c.bLs.mean, 2)}, 89% interval ${fmt(c.bLs.lo, 2)} to ${fmt(c.bLs.hi, 2)}.

Which statement is right?`,
      options: c => [
        { text: 'Both coefficients are the difference in φ between the lowest and highest level; they disagree because the straight line forces equal steps while the step model lets them differ', correct: true, why: md`Scoring education from 0 to 1 makes the straight line's slope a lowest-to-highest difference too, so the two are comparable. The step model finds clearly unequal increments, and the straight line has to describe them with one common step. Which is closer to the truth is a modelling question, but the straight line's equal-steps assumption is one the data do not support.` },
        { text: 'They are not comparable: the straight line gives the effect of one step and the step model the total', misconception: 'coefficient-scale-ignored', why: md`That would hold for education coded 1 to 8. Scored from 0 to 1, the slope covers the whole range, the same span as the step model's total.` },
        { text: 'The straight line is the better estimate because it spends one parameter where the step model spends eight', misconception: 'ordinal-is-metric', why: md`Fewer parameters is a virtue only if the assumption it buys is right. Here it buys equal steps, and the posterior increments are far from equal.` },
      ],
      hints: [md`Over what change in education does each model's coefficient apply?`],
    },
    {
      kind: 'choice', phase: 'transfer', id: 'frailty-prior',
      title: 'A five-level predictor',
      body: md`
A clinic grades frailty in five ordered levels (1 = fit, 5 = severely frail) and wants it as a predictor of falls, as a monotonic effect: a total $\beta$ times the sum of the increments climbed. The clinicians are fairly confident the grades were designed so that each step is about equally important.

Which prior for the increments says that?`,
      options: [
        { text: 'Dirichlet(20, 20, 20, 20) on four increments', correct: true, why: md`Five levels have four steps. Equal concentrations give each step a prior mean of 1/4, and large concentrations keep draws close to that, which is the clinicians' belief.` },
        { text: 'Dirichlet(20, 20, 20, 20, 20) on five increments', misconception: 'increment-per-level', why: md`One increment per level counts one too many: the lowest grade is the baseline, and five levels have four steps between them.` },
        { text: 'Dirichlet(0.5, 0.5, 0.5, 0.5) on four increments', misconception: 'small-alpha-even', why: md`Concentrations below 1 favour draws in which one or two steps take most of the total, the opposite of equal steps.` },
        { text: 'An independent Normal(0.25, 0.05) prior on each of four increments', misconception: 'shares-not-simplex', why: md`Separate priors do not make the increments sum to 1, so $\beta$ would no longer be the total from grade 1 to grade 5, and an increment could even turn negative and break the monotonic order.` },
      ],
      hints: [md`Count the steps first, then decide whether the concentrations should be large or small.`],
    },
    {
      kind: 'choice', phase: 'transfer', id: 'education-backdoor',
      title: 'Is it the education?',
      body: c => md`
In the trolley ratings (1 to 7), a monotonic education effect gives a total $\beta_E$ with posterior mean ${fmt(c.bEs.mean, 2)} (89% interval ${fmt(c.bEs.lo, 2)} to ${fmt(c.bEs.hi, 2)}): more educated people rate the harmful actions as less permissible. Education was not assigned at random, and older people have had more time to complete more of it.

What does the coefficient tell you?`,
      options: c => [
        { text: 'An association: age may affect both education and moral ratings, a backdoor path, so the education coefficient need not be the effect of more schooling', correct: true, why: md`Age causes completed education and may also affect ratings, so education and ratings can be associated through age alone. A causal reading needs a DAG and, here, a model that accounts for age.` },
        { text: 'That more schooling makes people disapprove more, by about this much', misconception: 'coef-is-effect', why: md`Nothing in the model makes education a treatment. The monotonic structure describes how the association is spread across the steps, not why it exists.` },
        { text: 'Nothing, because the interval is wide', misconception: 'interval-is-test', why: md`A wide interval still says something: the data are compatible with a negative association of roughly ${fmt(c.bEs.lo, 1)} to ${fmt(c.bEs.hi, 1)} on the log-odds scale. The problem is its causal meaning, not its width.` },
      ],
      hints: [md`What causes a person to have completed more education, and could that also affect the rating?`],
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-monotonic',
      title: 'From memory',
      body: md`Without looking back: how is an ordered predictor built into a linear model so that the steps can differ, and what does a Dirichlet prior on the increments say before you see the data?`,
      model: md`
A predictor with $L$ ordered levels has $L - 1$ steps. Each step gets an increment $\delta_j$, positive and summing to 1, and a person contributes $\beta_E$ times the sum of the increments below their level, so the lowest level adds nothing and the highest adds $\beta_E$, the total.

The increments are a simplex and get a Dirichlet prior. Each concentration acts as a prior count: equal concentrations make every step's prior mean $1/(L - 1)$; large values insist on near-equal steps, and small ones such as 2 leave single draws lumpy and let the data decide. The posterior increments show which steps carry the effect.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: c => md`
- An ordered predictor has an order but no spacing. A **monotonic effect** gives each step its own increment: $\phi = \beta_E \sum_{j<E} \delta_j$, with $\delta_0 = 0$ and the increments summing to 1, so $\beta_E$ is the lowest-to-highest total.
- The increments form a **simplex**, and the **Dirichlet** is the prior for one: each concentration acts like a prior count, and $\text{E}[\delta_j] = \alpha_j / \alpha_0$.
- A symmetric Dirichlet favours no step, but single draws are uneven unless the concentrations are large. At $\alpha = ${ALPHA0}$ the typical largest of seven shares was ${fmt(c.pr2.medMax, 2)}.
- In the trolley data, the step from Some College to a Bachelor's degree carries almost none of the education association, and a straight line in education gives a smaller total (${fmt(c.bLs.mean, 2)} against ${fmt(c.bEs.mean, 2)}).
- The coefficient is an association: age is a plausible backdoor from education to the ratings.

Next: models that learn from groups, starting with partial pooling.`,
    },
  ],
};
