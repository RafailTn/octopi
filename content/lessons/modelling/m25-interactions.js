import { md, fmt } from '../../../app/runtime/md.js';

const f2 = x => (Math.abs(x) < 0.005 ? 0 : x).toFixed(2);   // two decimals, never "-0.00" or scientific notation
const MODELS = ['one line', 'separate intercepts', 'separate intercepts and slopes'];
const keyOf = m => (m === MODELS[0] ? 'pooled' : m === MODELS[1] ? 'intercepts' : 'interaction');

// Scatter of the nations with the fitted lines of one of the three models. Uncertainty is shown as
// individual plausible lines drawn from the posterior, one per step of the stepper.
const fitFigure = (c, model0, draw0) => ({
  type: 'fnplot',
  params: {
    height: 340,
    controls: [
      { id: 'model', label: 'model', options: MODELS, value: model0 },
      { id: 'draw', label: 'plausible lines from the posterior', type: 'stepper', min: 0, max: c.nDraws, value: draw0, interval: 350 },
    ],
    view: s => {
      const key = keyOf(s.model), pooled = key === 'pooled', dr = c.draws[key];
      const curves = [];
      for (let k = 0; k < s.draw; k++) {
        const last = k === s.draw - 1, o = last ? 0.9 : 0.3, w = last ? 1.6 : 1;
        if (pooled) curves.push({ x: [0, 1], y: dr[k].A, color: 'var(--foreground)', width: w, opacity: o });
        else curves.push({ x: [0, 1], y: dr[k].A, color: 0, width: w, opacity: o }, { x: [0, 1], y: dr[k].N, color: 1, width: w, opacity: o });
      }
      const mean = africa => [0, 1].map(r => c.line[key](r, africa).mid);
      if (pooled) curves.push({ x: [0, 1], y: mean(true), color: 'var(--foreground)', width: 2.6 });
      else curves.push({ x: [0, 1], y: mean(true), color: 0, width: 2.6 }, { x: [0, 1], y: mean(false), color: 1, width: 2.6, dash: true });
      const sA = pooled ? c.b1.mid : key === 'intercepts' ? c.b2.mid : c.bA.mid;
      const sN = pooled ? c.b1.mid : key === 'intercepts' ? c.b2.mid : c.bN.mid;
      const cur = s.draw > 0 ? dr[s.draw - 1] : null;
      return {
        x: [-0.03, 1.03], y: [0.68, 1.32], xLabel: 'ruggedness (0 = flat, 1 = most rugged)', yLabel: 'log GDP (1 = world mean)',
        points: [
          { xs: c.ptsA.xs, ys: c.ptsA.ys, color: 0, r: 3.5, opacity: 0.7, tip: i => c.ptsA.names[i] },
          { xs: c.ptsN.xs, ys: c.ptsN.ys, color: 1, r: 3, opacity: 0.4, tip: i => c.ptsN.names[i] },
        ],
        curves,
        legend: pooled
          ? [{ label: 'African nations', color: 0, kind: 'dot' }, { label: 'other nations', color: 1, kind: 'dot' }, { label: 'fit: all nations', color: 'var(--foreground)' }]
          : [{ label: 'African nations and their fit', color: 0 }, { label: 'other nations and their fit', color: 1, dash: true }],
        readout: (pooled ? md`One slope for everyone: **${f2(sA)}**.`
          : key === 'intercepts' ? md`Two intercepts, one shared slope: **${f2(sA)}** for both groups. The lines are parallel.`
            : md`Slope within Africa: **${f2(sA)}**. Slope outside Africa: **${f2(sN)}**.`)
          + (cur ? (pooled || key === 'intercepts' ? md` Plausible line ${s.draw}: slope ${f2(cur.sA)}.` : md` Plausible pair ${s.draw}: slopes ${f2(cur.sA)} and ${f2(cur.sN)}.`) : ''),
        out: { slopeGap: Math.abs(sA - sN) },
      };
    },
  },
});

export default {
  id: 'm25-interactions',
  title: 'Interactions with a category',
  track: 'modelling',
  minutes: 13,
  question: 'A predictor is associated with the outcome in one direction in one group and in the opposite direction in another. What does an ordinary regression say, and how do you let a slope depend on the group?',
  summary: 'Let a slope depend on a category, read the fitted interaction from a plot, and state it both ways round.',
  prereqs: ['m15-categorical', 'm24-prediction-vs-causation'],
  sources: [
    { book: 'sr', chapter: 8, section: '8.1' },
    { book: 'sr', chapter: 8, section: '8.2' },
    { note: '08 - Conditional Manatees' },
  ],
  misconceptions: {
    'intercepts-give-slopes': 'Thinking a separate intercept per group lets the slope differ between groups',
    'interaction-two-findings': 'Treating the two readings of one interaction as separate findings',
    'pooled-slope-is-majority': 'Expecting a single slope to report the trend of the larger group',
    'forgot-centring': 'Using the raw predictor value where the model uses its distance from the mean',
  },
  data: { d: 'rethinking/rugged' },

  setup({ data, E }) {
    const lp = E.fit.lp;
    const Z89 = E.dist.normal(0, 1).quantile(0.945);   // half-width of an 89% interval of a normal, in standard deviations
    const dd = data.d.filter(r => r.rgdppc_2000 !== null && r.rgdppc_2000 !== undefined);
    const logGdp = dd.map(r => Math.log(r.rgdppc_2000));
    const meanLog = E.summary.mean(logGdp), maxRug = Math.max(...dd.map(r => r.rugged));
    const G = logGdp.map(v => v / meanLog);            // log GDP as a proportion of the mean
    const R = dd.map(r => r.rugged / maxRug);          // ruggedness, 0 to 1
    const A = dd.map(r => r.cont_africa === 1);
    const rbar = E.summary.mean(R);
    const n = dd.length, nAfrica = A.filter(Boolean).length;

    // One Gaussian likelihood, three linear models. theta's last entry is log sigma.
    const post = (mu, prior) => th => {
      const sigma = Math.exp(th[th.length - 1]);
      let v = prior(th) + lp.exponential(sigma, 1);
      for (let i = 0; i < n; i++) v += lp.normal(G[i], mu(th, i), sigma);
      return v;
    };
    const m1 = E.fit.quap(post((t, i) => t[0] + t[1] * (R[i] - rbar),
      t => lp.normal(t[0], 1, 0.1) + lp.normal(t[1], 0, 0.3)), [1, 0, -2], ['a', 'b', 'ls']);
    const m2 = E.fit.quap(post((t, i) => t[A[i] ? 0 : 1] + t[2] * (R[i] - rbar),
      t => lp.normal(t[0], 1, 0.1) + lp.normal(t[1], 1, 0.1) + lp.normal(t[2], 0, 0.3)), [1, 1, 0, -2], ['aA', 'aN', 'b', 'ls']);
    const m3 = E.fit.quap(post((t, i) => t[A[i] ? 0 : 1] + t[A[i] ? 2 : 3] * (R[i] - rbar),
      t => lp.normal(t[0], 1, 0.1) + lp.normal(t[1], 1, 0.1) + lp.normal(t[2], 0, 0.3) + lp.normal(t[3], 0, 0.3)), [1, 1, 0, 0, -2], ['aA', 'aN', 'bA', 'bN', 'ls']);

    // Mean and 89% interval of any linear combination g . theta under the quadratic approximation.
    const lin = (m, g) => {
      let mu = 0, v = 0;
      for (let i = 0; i < g.length; i++) { mu += g[i] * m.mode[i]; for (let j = 0; j < g.length; j++) v += g[i] * g[j] * m.cov[i][j]; }
      const s = Math.sqrt(Math.max(v, 0));
      return { mid: mu, sd: s, lo: mu - Z89 * s, hi: mu + Z89 * s };
    };
    // Expected log GDP at ruggedness r for a nation inside (africa = true) or outside Africa.
    const line = {
      pooled: (r) => lin(m1, [1, r - rbar, 0]),
      intercepts: (r, africa) => lin(m2, [africa ? 1 : 0, africa ? 0 : 1, r - rbar, 0]),
      interaction: (r, africa) => lin(m3, [africa ? 1 : 0, africa ? 0 : 1, africa ? r - rbar : 0, africa ? 0 : r - rbar, 0]),
    };
    // Individual plausible lines: draws from each posterior, as end points at ruggedness 0 and 1.
    const nDraws = 20;
    const ends = (a, b) => [a + b * (0 - rbar), a + b * (1 - rbar)];
    const draws = {
      pooled: m1.sample(nDraws, 'm25-m1').map(o => ({ A: ends(o.a, o.b), N: ends(o.a, o.b), sA: o.b, sN: o.b })),
      intercepts: m2.sample(nDraws, 'm25-m2').map(o => ({ A: ends(o.aA, o.b), N: ends(o.aN, o.b), sA: o.b, sN: o.b })),
      interaction: m3.sample(nDraws, 'm25-m3').map(o => ({ A: ends(o.aA, o.bA), N: ends(o.aN, o.bN), sA: o.bA, sN: o.bN })),
    };
    // The other reading: Africa minus not Africa, at ruggedness r.
    const delta = r => lin(m3, [1, -1, r - rbar, -(r - rbar), 0]);
    const delta2 = lin(m2, [1, -1, 0, 0]);
    const slopeDiff = lin(m3, [0, 0, 1, -1, 0]);
    const cross = rbar + (m3.coef.aN - m3.coef.aA) / (m3.coef.bA - m3.coef.bN);

    const iv = (m, k) => { const i = m.names.indexOf(k); return { mid: m.mode[i], lo: m.mode[i] - Z89 * m.se[i], hi: m.mode[i] + Z89 * m.se[i] }; };
    const grid = E.summary.linspace(0, 1, 41);
    const pts = africa => ({ xs: R.filter((_, i) => A[i] === africa), ys: G.filter((_, i) => A[i] === africa), names: dd.filter((_, i) => A[i] === africa).map(r => r.country) });
    const yAtOne = m3.coef.aA + m3.coef.bA * (1 - rbar);
    const yN1 = m3.coef.aN + m3.coef.bN * (1 - rbar), yN0 = m3.coef.aN + m3.coef.bN * (0 - rbar);
    const r2 = v => Math.round(v * 100) / 100, r3 = v => Math.round(v * 1000) / 1000;

    // Practice: the gap between the groups at ruggedness 0.5, exact and from the rounded coefficients a learner sees.
    const rGap = 0.5, gapHalf = delta(rGap).mid;
    const gapRounded = (r2(m3.coef.aA) - r2(m3.coef.aN)) + (r2(m3.coef.bA) - r2(m3.coef.bN)) * (rGap - r3(rbar));
    const gapUncentred = (m3.coef.aA - m3.coef.aN) + (m3.coef.bA - m3.coef.bN) * rGap;
    const yN0Rounded = r2(m3.coef.aN) + r2(m3.coef.bN) * (0 - r3(rbar));

    // Transfer: reaction time and coffee, with made-up coefficients (givens, not results).
    const tr = { a0: 300, b0: -12, a1: 284, b1: -4 };   // non-drinkers and habitual drinkers: ms at 0 cups, ms per cup
    tr.gap0 = tr.a1 - tr.a0; tr.gapSlope = tr.b1 - tr.b0; tr.crossCups = -tr.gap0 / tr.gapSlope;
    tr.at = (cups, drinker) => (drinker ? tr.a1 + tr.b1 * cups : tr.a0 + tr.b0 * cups);

    return {
      n, nAfrica, rbar, maxRug, meanLog, m1, m2, m3, line, delta, delta2, slopeDiff, cross, grid, yAtOne, yN1, yN0, nDraws, draws,
      ptsA: pts(true), ptsN: pts(false),
      b1: iv(m1, 'b'), b2: iv(m2, 'b'), aA2: iv(m2, 'aA'), aN2: iv(m2, 'aN'),
      aA: iv(m3, 'aA'), aN: iv(m3, 'aN'), bA: iv(m3, 'bA'), bN: iv(m3, 'bN'),
      d0: delta(0), d1: delta(1), rGap, gapHalf, gapRounded, gapUncentred, yN0Rounded, tr,
      shareBelowCross: R.filter(r => r < cross).length / n,
    };
  },

  claims: [
    c => c.n === 170 && c.nAfrica === 49,
    c => Math.abs(c.rbar - 0.215) < 0.001,
    c => Math.abs(c.b1.mid) < 0.01 && c.b1.lo < 0 && c.b1.hi > 0,                 // pooled slope: nothing
    c => Math.abs(c.aA2.mid - 0.88) < 0.01 && Math.abs(c.aN2.mid - 1.05) < 0.01,   // notes: 0.88, 1.05
    c => Math.abs(c.b2.mid + 0.05) < 0.01 && c.b2.hi > 0,                          // notes: -0.05
    c => c.delta2.hi < 0,                                                           // intercept difference reliably negative
    c => Math.abs(c.bA.mid - 0.13) < 0.01 && Math.abs(c.bN.mid + 0.14) < 0.01,     // notes: 0.13, -0.14
    c => c.bA.lo > 0 && c.bN.hi < 0,
    c => c.slopeDiff.lo > 0,
    c => c.cross > 0.7 && c.cross < 0.9,
    c => c.shareBelowCross > 0.9,                                                   // nearly all nations are less rugged than the crossing point
    c => Math.abs(c.delta(c.cross).mid) < 1e-9,
    c => c.d0.hi < 0 && c.d1.lo < 0 && c.d1.hi > 0,                                // clearly lower at r = 0, uncertain at r = 1
    c => Math.abs(c.yAtOne - c.line.interaction(1, true).mid) < 1e-12,
    c => c.yAtOne > 0.97 && c.yAtOne < 1.01,
    c => Math.abs(c.yAtOne - c.yN1 - c.d1.mid) < 1e-12 && c.d1.mid > 0 && c.d1.mid < 0.1,       // worked example: the gap at r = 1
    c => Math.abs(c.d0.mid) > 3 * Math.abs(c.d1.mid),
    c => c.line.interaction(1, true).sd > 1.3 * c.line.interaction(1, false).sd && c.line.interaction(1, true).sd > 2 * c.line.interaction(c.rbar, true).sd,   // the African line is least certain at the rugged end
    c => Math.abs(c.yN0Rounded - c.yN0) < 0.008 && Math.abs(c.gapRounded - c.gapHalf) < 0.008,   // rounded working stays inside the tolerances
    c => Math.abs(c.gapUncentred - c.gapHalf) > 0.03 && c.gapHalf < 0,
    c => c.draws.interaction.length === 20 && c.draws.intercepts.every(d => d.sA === d.sN),
    c => c.tr.crossCups === 2 && c.tr.gap0 === -16 && c.tr.at(2, true) === c.tr.at(2, false) && c.tr.at(4, true) > c.tr.at(4, false),
  ],

  steps: [
    {
      kind: 'read', phase: 'hook',
      title: 'A slope that changes sign',
      body: c => md`
Rugged terrain makes transport and trade harder, so you would expect rugged countries to be poorer. Across most of the world that is what the data show. Within Africa the association runs the other way.

The data: **${c.n} nations** with a known GDP per person in 2000, **${c.nAfrica}** of them in Africa.

- **Outcome:** log GDP, divided by its mean across nations, so 1 is an average nation and 0.8 is 80% of the average.
- **Predictor:** terrain ruggedness, divided by the largest value, so it runs from 0 (flat) to 1 (the most rugged nation).

So far every model in this track gave each predictor one slope that applied to everyone. This lesson is about what to do when that is false.`,
    },
    {
      kind: 'predict', phase: 'hook',
      title: 'One slope for two trends',
      body: md`
Start with the model you already know: one line for all nations.

$$\mu_i = \alpha + \beta\,(r_i - \bar r)$$

Here $\mu_i$ is the expected log GDP of nation $i$, $r_i$ its ruggedness and $\bar r$ the mean ruggedness. If the association is negative outside Africa and positive inside, what will the single slope $\beta$ come out as?`,
      options: [
        { text: 'Close to zero', correct: true, why: md`One slope has to serve both groups, and their opposite trends largely cancel.` },
        { text: 'Clearly negative, because most nations are outside Africa', misconception: 'pooled-slope-is-majority', why: md`The non-African majority does pull it down, but the African nations pull it back up. The result is a compromise, not the majority's slope.` },
        { text: 'The model will fail to fit', why: md`It fits without complaint. A wrong model usually gives no error, only a misleading answer.` },
      ],
      reveal: c => md`
The posterior mean of $\beta$ is **${f2(c.b1.mid)}**, with an 89% interval from ${f2(c.b1.lo)} to ${f2(c.b1.hi)}.

Read by itself, that says ruggedness has nothing to do with wealth. It is an average of two real associations that point in opposite directions. Next: three models of the same data, to see which can express the reversal.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'Three models, one data set',
      body: md`
Each dot is a nation. The thick lines are the posterior mean of $\mu$. Press ▶ to draw plausible lines from the posterior, one at a time: where they fan out, the model is unsure.

- **one line**: one intercept, one slope;
- **separate intercepts**: each continent group gets its own intercept (an index variable), the slope is shared;
- **separate intercepts and slopes**: each group gets its own intercept and its own slope.`,
      widget: c => fitFigure(c, MODELS[0], 0),
      goal: 'Find the model in which the two groups have different slopes, and step through at least 10 plausible lines.',
      done: (c, w) => w.slopeGap > 0.05 && w.draw >= 10,
      solution: () => ({ model: MODELS[2], draw: 20 }),
      feedback: {
        right: c => md`
Separate intercepts are not enough. They move a line up or down (${f2(c.aA2.mid)} for African nations, ${f2(c.aN2.mid)} for the others), but the shared slope stays a compromise, ${f2(c.b2.mid)}, and the lines are parallel by construction.

With a slope per group, the slope is **${f2(c.bA.mid)}** within Africa (89% interval ${f2(c.bA.lo)} to ${f2(c.bA.hi)}) and **${f2(c.bN.mid)}** outside (${f2(c.bN.lo)} to ${f2(c.bN.hi)}). The African lines fan out most at the rugged end, where few nations sit.`,
      },
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'The same model, read the other way',
      body: md`
You have read the last model as: *the association of ruggedness with GDP depends on continent.*

Now take two hypothetical nations with the **same** ruggedness, one in Africa and one not. The plot shows what the model expects for the African nation **minus** the other one, with its 89% interval. There are no data points, because no nation exists in both versions. It is a comparison the fitted model implies.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          height: 300,
          handles: [{ id: 'r', axis: 'x', value: 0.2, label: 'ruggedness', clamp: [0, 1] }],
          view: s => {
            const f = c.grid.map(r => c.delta(r)), at = c.delta(s.r);
            return {
              x: [-0.03, 1.03], y: [-0.36, 0.2], xLabel: 'ruggedness (0 = flat, 1 = most rugged)', yLabel: 'Africa minus not Africa (log GDP)',
              curves: [{ x: c.grid, y: f.map(v => v.mid), band: { lo: f.map(v => v.lo), hi: f.map(v => v.hi) }, color: 0 }],
              hlines: [{ y: 0, dash: true }],
              points: [{ x: s.r, y: at.mid }],
              readout: md`At ruggedness **${fmt(s.r, 2)}** the expected difference is **${f2(at.mid)}** (89% interval ${f2(at.lo)} to ${f2(at.hi)}).`,
              out: { diff: at.mid },
            };
          },
        },
      }),
      goal: 'Drag the marker to the ruggedness at which the expected difference is zero.',
      done: (c, w) => Math.abs(w.r - c.cross) < 0.035,
      solution: c => ({ r: c.cross }),
      feedback: {
        right: c => md`
The gap is not one number. At ruggedness 0 the African nation is expected to be lower by ${f2(Math.abs(c.d0.mid))} (89% interval of the difference ${f2(c.d0.lo)} to ${f2(c.d0.hi)}). The gap closes near ruggedness **${fmt(c.cross, 2)}**, beyond where almost all nations are, and there the interval is wide.

This view shows something the first reading hid: a positive slope within Africa does not mean rugged African nations are rich. It means the deficit shrinks with ruggedness.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'An interaction',
      body: c => md`
Letting the slope of one predictor depend on another variable is an **interaction**. With a category, index the slope as well as the intercept:

$$\mu_i = \alpha_{\text{cid}[i]} + \beta_{\text{cid}[i]}\,(r_i - \bar r)$$

$\text{cid}[i]$ says which continent group nation $i$ is in, so there are two intercepts and two slopes: [[a:one line for African nations]], slope $\qa{\beta_1} = ${f2(c.bA.mid)}$, and [[b:one for the others]], slope $\qb{\beta_2} = ${f2(c.bN.mid)}$. The difference between the slopes has its own posterior: ${f2(c.slopeDiff.mid)}, 89% interval ${f2(c.slopeDiff.lo)} to ${f2(c.slopeDiff.hi)}.

Each $\alpha$ is the expected value at **average** ruggedness, $\bar r = ${fmt(c.rbar, 3)}$, because the predictor is centred. Both groups get the same priors, and both stay in one model.`,
      widget: c => fitFigure(c, MODELS[2], 0),
    },
    {
      kind: 'read', phase: 'name',
      title: 'Interactions are symmetric',
      body: md`
The fitted model is one equation for $\mu$. It can be read in two ways:

- the association of **ruggedness** with GDP depends on **continent** (two slopes);
- the association of **continent** with GDP depends on **ruggedness** (a gap between the lines that changes along the axis).

These are not two findings. The gap between the lines at ruggedness $r$ is

$$(\alpha_1 - \alpha_2) + (\beta_1 - \beta_2)\,(r - \bar r)$$

and the part that makes it change with $r$ is the difference between the two slopes: the same quantity that makes the slope depend on the group. The model contains nothing that favours one reading over the other. Which one you state is a choice about wording, and often about which variable you imagine changing.`,
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example: both readings from four numbers',
      body: c => md`The interaction model gives, for African nations, $\alpha_1 = ${f2(c.aA.mid)}$ and $\beta_1 = ${f2(c.bA.mid)}$, and for the others $\alpha_2 = ${f2(c.aN.mid)}$ and $\beta_2 = ${f2(c.bN.mid)}$, with $\bar r = ${fmt(c.rbar, 3)}$. Find the expected gap between an African and a non-African nation at the most rugged terrain, $r = 1$.`,
      lines: [
        c => md`The predictor is centred, so work with the distance from the mean: $1 - ${fmt(c.rbar, 3)} = ${fmt(1 - c.rbar, 3)}$.`,
        c => md`African nation: $${f2(c.aA.mid)} + ${f2(c.bA.mid)} \times ${fmt(1 - c.rbar, 3)} \approx ${f2(c.yAtOne)}$. Roughly the world mean.`,
        c => md`Non-African nation: $${f2(c.aN.mid)} + (${f2(c.bN.mid)}) \times ${fmt(1 - c.rbar, 3)} \approx ${f2(c.yN1)}$.`,
        c => md`Gap at $r = 1$: about ${f2(c.d1.mid)}. At $r = 0$ the same steps give ${f2(c.d0.mid)}. The gap depends on where you measure it.`,
      ],
      ask: md`Which part of the model makes the gap between the two groups different at $r = 0$ and at $r = 1$?`,
      options: [
        { text: 'The two slopes differ. If they were equal, the lines would be parallel and the gap would be the same everywhere', correct: true, why: md`The gap is $(\alpha_1 - \alpha_2) + (\beta_1 - \beta_2)(r - \bar r)$. Only the second term involves $r$, and it vanishes when the slopes are equal.` },
        { text: 'The two intercepts differ', misconception: 'intercepts-give-slopes', why: md`Different intercepts create a gap, but a constant one. That is the parallel-lines model.` },
        { text: 'The predictor is centred', why: md`Centring changes what the intercepts mean (the value at average ruggedness). It does not change the fitted lines or the gap between them.` },
      ],
    },
    {
      kind: 'numeric', phase: 'practice', id: 'predict-from-centred-line', support: true,
      title: 'One group, one line',
      body: c => md`
A model of log GDP (1 = world mean) on terrain ruggedness $r$ (0 to 1) gives nations outside Africa the line

$$\mu = \alpha + \beta\,(r - \bar r), \qquad \alpha = ${f2(c.aN.mid)},\quad \beta = ${f2(c.bN.mid)},\quad \bar r = ${fmt(c.rbar, 3)}$$

What log GDP does it expect for a non-African nation on completely flat terrain, $r = 0$?`,
      answer: c => ({ value: c.yN0, tol: 0.012 }),
      digits: 2,
      hints: [md`The intercept is the expected value at *average* ruggedness, not at zero. Work out how far $r = 0$ is from $\bar r$ first.`, c => md`$${f2(c.aN.mid)} + (${f2(c.bN.mid)}) \times (0 - ${fmt(c.rbar, 3)})$`],
      feedback: {
        right: c => md`About **${f2(c.yN0)}**. Flat terrain is ${fmt(c.rbar, 3)} below average ruggedness, and with a negative slope that raises the expected value above the intercept ${f2(c.aN.mid)}.`,
        wrong: c => md`The predictor is centred, so use $r - \bar r = 0 - ${fmt(c.rbar, 3)}$, multiply by the slope ${f2(c.bN.mid)} and add the intercept ${f2(c.aN.mid)}. That gives about ${f2(c.yN0)}.`,
      },
    },
    {
      kind: 'numeric', phase: 'practice', id: 'gap-at-ruggedness',
      title: 'The gap at a given ruggedness',
      body: c => md`
A model of log GDP on terrain ruggedness $r$, centred at $\bar r = ${fmt(c.rbar, 3)}$, has an intercept and a slope for each continent group:

- African nations: intercept ${f2(c.aA.mid)}, slope ${f2(c.bA.mid)}
- other nations: intercept ${f2(c.aN.mid)}, slope ${f2(c.bN.mid)}

What is the expected log GDP of an African nation **minus** that of a non-African nation, both with ruggedness $r = ${c.rGap}$?`,
      answer: c => ({ value: c.gapHalf, tol: 0.012 }),
      digits: 2,
      hints: [md`Either compute the two expected values and subtract, or use (difference of intercepts) + (difference of slopes) $\times (r - \bar r)$.`, c => md`$(${f2(c.aA.mid)} - ${f2(c.aN.mid)}) + (${f2(c.bA.mid)} - (${f2(c.bN.mid)})) \times (${c.rGap} - ${fmt(c.rbar, 3)})$`],
      feedback: {
        right: c => md`About **${f2(c.gapHalf)}**: the African nation is still expected to be lower, by less than at $r = 0$ (${f2(c.d0.mid)}). The same four numbers give the slope of each group and the gap between groups at any ruggedness.`,
        wrong: c => md`$(${f2(c.aA.mid)} - ${f2(c.aN.mid)}) + (${f2(c.bA.mid)} - (${f2(c.bN.mid)})) \times (${c.rGap} - ${fmt(c.rbar, 3)}) \approx ${f2(c.gapHalf)}$. If you got about ${f2(c.gapUncentred)}, you multiplied by $r$ instead of by $r - \bar r$.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'why-not-split-data',
      title: 'Why not two regressions?',
      body: md`
You could get two different slopes more simply: split the table into African and non-African nations and fit a separate regression to each.

Which of these is a real cost of doing that instead of fitting one model with an interaction?`,
      options: [
        { text: 'Neither separate fit directly reports the slope difference. To estimate it, I need to say how the fits relate.', correct: true, why: md`In a joint model, subtract the two slopes in each posterior draw. If the groups and their priors are independent, you can also pair independent draws from the separate fits and subtract. This joint model shares the residual spread $\sigma$ across groups. To compare predictions by WAIC or PSIS-LOO, combine the separate fits’ pointwise scores and compare them with the single-slope model’s scores on the same observations.` },
        { text: 'Separate regressions cannot give different slopes', why: md`They can, and they will. The problem is what you lose, not what you get.` },
        { text: 'Separate regressions are biased towards zero', why: md`Nothing about splitting shrinks the slopes. The loss is in shared parameters and in the comparison between groups.` },
      ],
      hints: [md`Ask which question you care about most here, and where its answer would live in each approach.`],
    },
    {
      kind: 'choice', phase: 'practice', id: 'what-interaction-supports',
      title: 'What the interaction supports',
      body: c => md`
A model of log GDP on terrain ruggedness gives a slope of ${f2(c.bA.mid)} for nations within Africa and ${f2(c.bN.mid)} for nations outside it, and the 89% interval of the difference between the slopes excludes zero.

Which conclusion does that support?`,
      options: [
        { text: 'In these data the association between ruggedness and GDP differs by continent group; whether either slope is causal is a separate question', correct: true, why: md`The interaction is a statement about how the fitted association varies. "Continent" stands in for historical factors that are not in the model, and other unmeasured variables could be behind either slope.` },
        { text: 'Making an African nation more rugged would raise its GDP', misconception: 'coef-is-effect', why: md`That is a causal claim about an intervention. The model only describes how expected GDP varies across existing nations, and nothing here rules out a confounder.` },
        { text: 'Two things: ruggedness matters within Africa, and separately, continent matters less for rugged nations', misconception: 'interaction-two-findings', why: md`This treats the two readings as separate findings. They are the same difference between slopes seen from two sides.` },
        { text: 'The interaction model predicts best, so its slopes are the true effects', misconception: 'prediction-is-causation', why: md`Predictive accuracy does not identify causal effects. A model can predict well and still describe a non-causal association.` },
      ],
      hints: [md`Separate what the model estimates (how an association varies) from what you would need a causal diagram to claim.`],
    },
    {
      kind: 'numeric', phase: 'transfer', id: 'coffee-gap-closes',
      title: 'Coffee and reaction time',
      body: c => md`
A study models reaction time (ms) against cups of coffee drunk, with an intercept and a slope for each of two groups. The numbers are made up for this exercise.

- People who rarely drink coffee: ${c.tr.a0} ms at zero cups, changing by ${c.tr.b0} ms per cup.
- Habitual drinkers: ${c.tr.a1} ms at zero cups, changing by ${c.tr.b1} ms per cup.

At zero cups the habitual drinkers are expected to be faster. After how many cups does the model expect the two groups to be equally fast?`,
      answer: c => ({ value: c.tr.crossCups, tol: 0.05 }),
      unit: 'cups',
      digits: 1,
      hints: [c => md`The gap at zero cups is ${Math.abs(c.tr.gap0)} ms. How much does it shrink per cup?`, c => md`The gap changes by the difference between the slopes, $${c.tr.b1} - (${c.tr.b0}) = ${c.tr.gapSlope}$ ms per cup.`],
      feedback: {
        right: c => md`
The gap (habitual minus rare) is $${c.tr.gap0} + ${c.tr.gapSlope} \times \text{cups}$, which is zero at **${c.tr.crossCups} cups**: both groups at ${c.tr.at(c.tr.crossCups, true)} ms. Beyond that the rare drinkers are expected to be the faster group.

You have just read this interaction the second way round. "A cup speeds up rare drinkers more than habitual ones" and "the gap between the groups depends on how much coffee they have had" are one statement about one difference between slopes.`,
        wrong: c => md`Set the two lines equal: $${c.tr.a0} + (${c.tr.b0}) \times \text{cups} = ${c.tr.a1} + (${c.tr.b1}) \times \text{cups}$. The gap of ${Math.abs(c.tr.gap0)} ms closes by ${c.tr.gapSlope} ms per cup, so it takes ${c.tr.crossCups} cups.`,
      },
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-interaction-category',
      title: 'From memory',
      body: md`Without looking back: what is an interaction, why is a separate intercept per group not enough to capture one, and what does it mean that an interaction is symmetric?`,
      model: md`
An interaction lets the slope of one predictor depend on the value of another variable. With a category, that means an intercept and a slope for each group, in one model.

A separate intercept per group only moves a line up or down: the groups still share one slope, so the lines are parallel whatever the data say. An interaction is symmetric because the same fitted model says both "the association of the predictor with the outcome depends on the group" and "the difference between the groups depends on the predictor". Both are the difference between the slopes, and the model does not favour either reading.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: c => md`
- An **interaction** lets the slope of one predictor depend on the value of another. Here: $\mu_i = \alpha_{\text{cid}[i]} + \beta_{\text{cid}[i]}(r_i - \bar r)$.
- A separate intercept per category only shifts a line. The lines stay parallel, however strongly the data disagree.
- Index variables give every category the same prior for its intercept and its slope, and keep all categories in one model, so differences between them have a posterior.
- Ruggedness and log GDP: slope ${f2(c.bA.mid)} within Africa, ${f2(c.bN.mid)} outside. A single shared slope came out as ${f2(c.b1.mid)}.
- Interactions are **symmetric**. "The association with ruggedness depends on continent" and "the association with continent depends on ruggedness" are one statement. Neither is a causal claim by itself.

Next: interactions between two continuous predictors.`,
    },
  ],
};
