import { md, fmt, pct } from '../../../app/runtime/md.js';

// Two decimals, without a signed or scientific-notation zero.
const f2 = x => fmt(Math.abs(x) < 0.005 ? 0 : x, 2);
// Coefficients near zero are printed with three decimals instead of in scientific notation.
const z = x => (Math.abs(x) < 0.05 ? (Math.abs(x) < 0.0005 ? '0.000' : x.toFixed(3)) : fmt(x, 2));

// Quantile dots stacked in lanes, drawn with fnplot `points`: returns a function (values, base) -> { xs, ys }.
// `height` must match the widget's height so that stacked dots just touch.
const laneMaker = ({ height, x, y, bins, r }) => {
  const innerH = height - 14 - 46, bw = (x[1] - x[0]) / bins, dy = (2 * r * (y[1] - y[0])) / innerH;
  return (values, base) => {
    const count = new Map(), xs = [], ys = [];
    for (const v of [...values].sort((a, b) => a - b)) {
      if (v < x[0] || v > x[1]) continue;
      const k = Math.min(bins - 1, Math.floor((v - x[0]) / bw)), level = count.get(k) || 0;
      count.set(k, level + 1); xs.push(x[0] + (k + 0.5) * bw); ys.push(base + (level + 0.5) * dy);
    }
    return { xs, ys };
  };
};

export default {
  id: 'm17-post-treatment',
  title: 'Post-treatment bias',
  track: 'modelling',
  minutes: 14,
  question: 'A treatment truly works. How can adding one more measured variable to the model make its effect vanish?',
  summary: 'Recognise a variable that is a consequence of the treatment, explain why adding it to a regression hides, shrinks or distorts the treatment effect, and tell a control that removes bias from one that creates it or changes the question.',
  prereqs: ['m13-spurious'],
  sources: [
    { book: 'sr', chapter: 6, section: '6.2' },
    { book: 'molak', chapter: 3 },
    { note: '06 - The Haunted DAG and The Causal Terror' },
    { note: '03 - Regression, Observations, and Interventions' },
  ],
  misconceptions: {
    'more-data-fixes-bias': 'Expecting a larger sample to repair an estimate that answers the wrong question',
    'measured-so-include': 'Adding a variable to a model because it was measured and predicts the outcome',
  },

  setup({ E }) {
    const lp = E.fit.lp, S = E.summary;
    // The greenhouse experiment (simulated, as in the notes, with our own seeded generator).
    const N = 100, pBase = 0.5, protect = 0.4, damage = 3;
    const r = new E.RNG('m17-greenhouse');
    const h0 = [], T = [], F = [], h1 = [];
    for (let i = 0; i < N; i++) {
      const t = i < N / 2 ? 0 : 1, a = r.normal(10, 2), f = r.bernoulli(pBase - protect * t) ? 1 : 0;
      h0.push(a); T.push(t); F.push(f); h1.push(a + r.normal(5 - damage * f, 1));
    }
    // h1 ~ Normal(h0 * p, sigma), p = a + bt*T + bf*F, fitted by quadratic approximation.
    const fitP = (d, useT, useF) => {
      const names = ['a', ...(useT ? ['bt'] : []), ...(useF ? ['bf'] : []), 'sigma'];
      const n = d.h0.length;
      const logPost = th => {
        let k = 0;
        const a = th[k++], bt = useT ? th[k++] : 0, bf = useF ? th[k++] : 0, sigma = Math.exp(th[k]);
        let s = lp.lognormal(a, 0, useT || useF ? 0.2 : 0.25) + lp.exponential(sigma, 1);
        if (useT) s += lp.normal(bt, 0, 0.5);
        if (useF) s += lp.normal(bf, 0, 0.5);
        for (let i = 0; i < n; i++) s += lp.normal(d.h1[i], d.h0[i] * (a + bt * d.T[i] + bf * d.F[i]), sigma);
        return s;
      };
      const q = E.fit.quap(logPost, [1.4, ...(useT ? [0] : []), ...(useF ? [0] : []), 0], names);
      const iv = q.interval(0.89);
      const out = { sigma: Math.exp(q.coef.sigma) };
      names.slice(0, -1).forEach((nm, i) => { out[nm] = q.coef[nm]; out[nm + 'Sd'] = q.se[i]; out[nm + 'Lo'] = iv[nm][0]; out[nm + 'Hi'] = iv[nm][1]; });
      return out;
    };
    const d = { h0, T, F, h1 };
    const m0 = fitP(d, false, false), mTF = fitP(d, true, true), mT = fitP(d, true, false);
    const idx = t => T.map((v, i) => (v === t ? i : -1)).filter(i => i >= 0);
    const fungusRate = [0, 1].map(t => S.mean(idx(t).map(i => F[i])));
    const growth = h1.map((v, i) => v - h0[i]);
    const growthByFungus = [0, 1].map(f => S.mean(growth.filter((_, i) => F[i] === f)));
    const meanH0 = S.mean(h0);
    const trueCm = protect * damage;                       // expected extra growth from the treatment

    // Repeated experiments for the figure: growth in cm regressed on treatment, with and without fungus.
    const repCache = new Map();
    const repeat = (dmg, prot, seed, reps = 300) => {
      const key = `${dmg}|${prot}|${seed}`;
      if (!repCache.has(key)) {
        const rr = new E.RNG(seed), without = [], withF = [];
        for (let k = 0; k < reps; k++) {
          const t = [], f = [], y = [];
          for (let i = 0; i < 100; i++) { const ti = i < 50 ? 0 : 1, fi = rr.bernoulli(0.5 - prot * ti) ? 1 : 0; t.push(ti); f.push(fi); y.push(rr.normal(5 - dmg * fi, 1)); }
          without.push(E.fit.olsCols([t], y).beta[1]);
          withF.push(E.fit.olsCols([t, f], y).beta[1]);
        }
        const q = xs => Array.from({ length: 40 }, (_, i) => S.quantile(xs, (i + 0.5) / 40));
        repCache.set(key, { meanWithout: S.mean(without), meanWith: S.mean(withF), dotsWithout: q(without), dotsWith: q(withF) });
      }
      return repCache.get(key);
    };
    const ref = repeat(damage, protect, 'm17-rep-0');

    // Least-squares fit with 95% intervals, for the simulated worlds below.
    const NS = 5000;
    const fit = (dd, y, names) => {
      const f = E.fit.olsCols(names.map(k => dd[k]), dd[y]);
      const coef = {};
      names.forEach((k, j) => { coef[k] = { b: f.beta[j + 1], se: f.se[j + 1], lo: f.beta[j + 1] - 1.96 * f.se[j + 1], hi: f.beta[j + 1] + 1.96 * f.se[j + 1] }; });
      return { names, label: `${y} ~ ${names.join(' + ')}`, coef, r2: f.r2 };
    };
    // World 1: an effect with two routes, and a separate cause of the outcome. X is not confounded.
    const c2 = { M: { X: 0.8 }, Y: { X: 0.2, M: 0.5, N: 1 } };
    const w2 = E.scm.linearScm(c2, { order: ['X', 'N', 'M', 'Y'] });
    const total2 = w2.totalEffect('X', 'Y');
    const d2 = w2.simulate(NS, 'm17-two-routes');
    const m2 = { plain: fit(d2, 'Y', ['X']), med: fit(d2, 'Y', ['X', 'M']), neutral: fit(d2, 'Y', ['X', 'N']) };
    // World 2: four models, one truth. A causes X and Y; X and Y both cause B; X does nothing to Y.
    const c1 = { X: { A: 2 }, Y: { A: 2 }, B: { X: 1.5, Y: 0.75 } };
    const w1 = E.scm.linearScm(c1, { order: ['A', 'X', 'Y', 'B'], sd: { X: 0.5, Y: 0.5, B: 0.5 } });
    const truth1 = w1.totalEffect('X', 'Y');
    const d1 = w1.simulate(NS, 'm17-four-models');
    const m1 = [['X'], ['X', 'A'], ['X', 'B'], ['X', 'A', 'B']].map(names => fit(d1, 'Y', names));
    const covers1 = m1.map(m => m.coef.X.lo <= truth1 && truth1 <= m.coef.X.hi);

    return {
      N, pBase, protect, damage, pTreated: pBase - protect, m0, mTF, mT, fungusRate, growthByFungus, meanH0, trueCm,
      btCm: mT.bt * meanH0, btCmLo: mT.btLo * meanH0, btCmHi: mT.btHi * meanH0,
      repeat, refWithout: ref.meanWithout, refWith: ref.meanWith,
      NS, c2, total2, direct2: c2.Y.X, via2: c2.M.X * c2.Y.M, m2, seRatio: m2.neutral.coef.X.se / m2.plain.coef.X.se,
      c1, truth1, m1, covers1, bestR2: S.argmax(m1.map(m => m.r2)),
    };
  },

  claims: [
    c => c.fungusRate[0] > 0.35 && c.fungusRate[1] < 0.2,
    c => c.growthByFungus[0] > c.growthByFungus[1] + 2,
    c => c.m0.a > 1.3 && c.m0.a < 1.5,
    c => c.mTF.btLo < 0 && c.mTF.btHi > 0 && Math.abs(c.mTF.bt) < 0.03,      // with fungus: treatment looks useless
    c => c.mTF.bfHi < 0,                                                        // fungus clearly hurts
    c => c.mT.btLo > 0,                                                         // without fungus: clearly positive
    c => c.btCmLo < c.trueCm && c.trueCm < c.btCmHi,
    c => Math.abs(c.trueCm - 1.2) < 1e-12,
    c => c.mTF.sigma < c.mT.sigma,                                              // the misleading model fits better
    c => Math.abs(c.refWithout - c.trueCm) < 0.08 && Math.abs(c.refWith) < 0.05,
    c => { const s = c.repeat(5, 0.4, 'm17-rep-0'); return Math.abs(s.meanWithout - 2) < 0.15 && Math.abs(s.meanWith) < 0.08; },   // the explore solution
    // an effect with two routes
    c => Math.abs(c.total2 - 0.6) < 1e-12 && c.direct2 === 0.2 && Math.abs(c.via2 - 0.4) < 1e-12,
    c => c.m2.plain.coef.X.lo < c.total2 && c.total2 < c.m2.plain.coef.X.hi,
    c => c.m2.med.coef.X.hi < c.total2 - 0.2 && Math.abs(c.m2.med.coef.X.b - c.direct2) < 0.06,
    c => c.m2.neutral.coef.X.lo < c.total2 && c.total2 < c.m2.neutral.coef.X.hi && Math.abs(c.m2.neutral.coef.X.b - c.m2.plain.coef.X.b) < 0.05,
    c => c.seRatio < 0.85,
    // four models, one truth
    c => c.truth1 === 0,
    c => c.m1[0].coef.X.lo > 0.8,                                                          // no controls: clearly positive
    c => c.covers1.join() === 'false,true,false,false' && Math.abs(c.m1[1].coef.X.b) < 0.05,
    c => c.m1[2].coef.X.hi < -0.5 && c.m1[3].coef.X.hi < -0.3,                             // the consequence of X and Y flips the sign
    c => c.bestR2 === 3 && c.m1[3].r2 > c.m1[1].r2 + 0.01 && c.m1[2].r2 > c.m1[1].r2,      // the best-fitting models are wrong about X
  ],

  steps: [
    {
      kind: 'read', phase: 'hook',
      title: 'A greenhouse experiment',
      body: c => md`
You test an anti-fungal soil treatment on ${c.N} plants, half of them treated at random. Fungus stunts growth, so the treatment should help plants grow.

For each plant you record the initial height $h_0$, whether it was **treated** ($T$), whether **fungus** was present at the end ($F$), and the final height $h_1$. The data are **simulated**, so the truth is known: the treatment works, and it works only by preventing fungus.

- Fungus appeared on ${pct(c.fungusRate[0], 0)} of untreated plants and ${pct(c.fungusRate[1], 0)} of treated plants.
- Plants with fungus grew ${fmt(c.growthByFungus[1], 1)} cm on average, plants without it ${fmt(c.growthByFungus[0], 1)} cm.

You have four columns. The tempting move is to put all of them in the model.`,
    },
    {
      kind: 'predict', phase: 'hook',
      title: 'Everything in the model',
      body: c => md`
The model works with proportional growth: the mean of $h_1$ is $h_0 \times p$, where $p = 1$ means no growth. With no predictors, $p$ is estimated as ${fmt(c.m0.a, 2)}: plants grew by about ${pct(c.m0.a - 1, 0)}.

Now let $p$ depend on both recorded variables:

$$p_i = \alpha + \beta_T T_i + \beta_F F_i$$

The treatment truly works. What do you expect for $\beta_T$, the coefficient of treatment?`,
      options: [
        { text: 'About zero', correct: true, why: md`Once the model knows whether a plant has fungus, treatment has nothing left to add.` },
        { text: 'Clearly positive, because the treatment works', misconception: 'coef-is-effect', why: md`It does work, but this model does not ask whether it works. It asks what treatment adds once fungus is already known.` },
        { text: 'Clearly negative', why: md`Nothing in the experiment makes treated plants grow less at a given fungus status.` },
      ],
      reveal: c => md`
The fitted model (posterior mean and 89% interval, the central range holding 89% of the posterior probability, from a normal approximation to the posterior):

- $\beta_T = ${f2(c.mTF.bt)}$, interval ${f2(c.mTF.btLo)} to ${f2(c.mTF.btHi)}
- $\beta_F = ${f2(c.mTF.bf)}$, interval ${f2(c.mTF.bfLo)} to ${f2(c.mTF.bfHi)}

Fungus clearly hurts growth, and the treatment appears to do nothing, in data built so that it helps. The model is not broken. It answered a different question from the one you meant to ask.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'Three hundred greenhouses',
      body: md`
One experiment could be a fluke, so here are 300 simulated experiments of 100 plants each. In every one, growth in cm is regressed on treatment twice: **without** fungus in the model, and **with** it.

Each lane shows the 300 treatment coefficients as 40 equally likely values, one dot each. The vertical line is the true effect of the treatment: (drop in fungus probability) × (cm lost to fungus).`,
      widget: c => {
        const geom = { height: 300, x: [-1.5, 4], y: [-0.15, 2], bins: 44, r: 4.6 };
        const lane = laneMaker(geom);
        return {
          type: 'fnplot',
          params: {
            controls: [
              { id: 'protect', label: 'protection: drop in fungus probability', min: 0, max: 0.4, step: 0.05, value: 0.4 },
              { id: 'damage', label: 'damage: cm lost to fungus', min: 0, max: 5, step: 0.5, value: 3 },
              { id: 'again', label: 'New experiments', type: 'button' },
            ],
            height: geom.height, margin: { left: 112 },
            view: s => {
              const sim = c.repeat(s.damage, s.protect, `m17-rep-${s.again}`), truth = s.damage * s.protect;
              return {
                x: geom.x, y: geom.y, xLabel: 'estimated treatment coefficient (cm)', yCats: ['with fungus', 'without fungus'],
                points: [
                  { ...lane(sim.dotsWithout, 1), color: 0, r: geom.r, ring: false, opacity: 0.95 },
                  { ...lane(sim.dotsWith, 0), color: 1, r: geom.r, ring: false, opacity: 0.95 },
                ],
                vlines: [{ x: truth, label: `true effect ${truth.toFixed(2)} cm`, dash: true }],
                readout: md`True effect **${fmt(truth, 2)} cm**. Average estimate without fungus in the model: **${fmt(sim.meanWithout, 2)}**. With fungus: **${f2(sim.meanWith)}**.`,
                out: { truth, meanWithout: sim.meanWithout, meanWith: sim.meanWith },
              };
            },
          },
        };
      },
      goal: 'Make the true effect at least 1.5 cm, then see where each model puts it.',
      done: (c, w) => w.truth >= 1.5,
      solution: () => ({ protect: 0.4, damage: 5 }),
      feedback: {
        right: (c, w) => md`With a true effect of ${fmt(w.truth, 2)} cm, the model without fungus averages ${fmt(w.meanWithout, 2)} and the model with fungus averages ${f2(w.meanWith)}. However strong the treatment is, the lane with fungus in the model stays centred on zero. This is a property of the question that model asks, so more plants will not fix it.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'Two models, two questions',
      body: c => md`
Back to the one experiment with ${c.N} plants. The figure shows the treatment coefficient from two models (dot: posterior mean, bar: 89% interval).

- [[a:Treatment only]], $p_i = \alpha + \qa{\beta_T} T_i$, asks: do treated plants grow more than untreated ones? Here $\qa{\beta_T} = ${f2(c.mT.bt)}$.
- [[b:Treatment and fungus]], $p_i = \alpha + \qb{\beta_T} T_i + \beta_F F_i$, asks: **among plants with the same fungus status**, do treated ones grow more? Here $\qb{\beta_T} = ${f2(c.mTF.bt)}$.

Both answers are correct. Only the first is the question you had. A coefficient always compares units that share the values of the other predictors, so every predictor you add changes what is being compared.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          height: 210, xLabel: 'coefficient (change in proportional growth)',
          view: () => ({
            x: [-0.45, 0.25], y: [-0.6, 2.6],
            yCats: ['fungus, in model with both', 'treatment, fungus in model', 'treatment, alone'],
            intervals: [
              { y: 2, lo: c.mT.btLo, hi: c.mT.btHi, mid: c.mT.bt, color: 0, label: 'treatment, alone' },
              { y: 1, lo: c.mTF.btLo, hi: c.mTF.btHi, mid: c.mTF.bt, color: 1, label: 'treatment, fungus in model' },
              { y: 0, lo: c.mTF.bfLo, hi: c.mTF.bfHi, mid: c.mTF.bf, color: 'var(--muted)', label: 'fungus' },
            ],
            vlines: [{ x: 0, dash: true }],
          }),
        },
      }),
    },
    {
      kind: 'read', phase: 'name',
      title: 'Post-treatment variables',
      body: md`
The diagram shows how the experiment works: an arrow means "directly influences". Treatment reaches final height only through fungus.

- A **post-treatment variable** is a consequence of the treatment. Fungus is one.
- A post-treatment variable that carries the effect onwards to the outcome is a **mediator**.
- The **total effect** of the treatment is what happens to the outcome when you change the treatment and let everything downstream follow.

Putting a mediator in the model holds it equal, and that shuts the route through it. What is left is the part of the effect that does not pass through the mediator: here, nothing. This distortion is called **post-treatment bias**, and randomising the treatment does not protect against it.`,
      widget: () => ({
        type: 'dag',
        params: {
          graph: 'H0 -> H1; F -> H1; T -> F', pos: { T: [0.08, 0.3], F: [0.5, 0.3], H1: [0.92, 0.3], H0: [0.92, 0.95] },
          mode: 'view', showPaths: false, showVerdict: false, height: 220,
          labels: { T: 'treatment', F: 'fungus', H1: 'final height', H0: 'initial height' },
        },
      }),
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example: what the treatment truly does',
      body: c => md`
The greenhouse data were generated like this: without treatment a plant gets fungus with probability ${c.pBase}, with treatment ${fmt(c.pTreated, 1)}. A plant with fungus grows ${c.damage} cm less than it otherwise would. Find the true total effect of the treatment on growth, and check which model recovers it.`,
      lines: [
        c => md`The treatment acts on fungus: it lowers the probability by $${c.pBase} - ${fmt(c.pTreated, 1)} = ${fmt(c.protect, 1)}$.`,
        c => md`Fungus acts on growth: each case costs ${c.damage} cm.`,
        c => md`The effect travels along the chain, so the two steps multiply: $${fmt(c.protect, 1)} \times ${c.damage} = ${fmt(c.trueCm, 1)}$ cm of extra growth per treated plant, on average.`,
        c => md`Treatment only: $\beta_T = ${f2(c.mT.bt)}$ in proportional growth. Times the average initial height of ${fmt(c.meanH0, 1)} cm, that is about ${fmt(c.btCm, 1)} cm, with an 89% interval of ${fmt(c.btCmLo, 1)} to ${fmt(c.btCmHi, 1)} cm that contains the truth. (The conversion to centimetres is approximate.)`,
        c => md`Treatment and fungus: $\beta_T = ${f2(c.mTF.bt)}$, interval ${f2(c.mTF.btLo)} to ${f2(c.mTF.btHi)}. It misses ${fmt(c.trueCm, 1)} cm entirely.`,
      ],
      ask: c => md`The model with fungus reports about zero for a treatment worth ${fmt(c.trueCm, 1)} cm. Why is that not an error of estimation?`,
      options: [
        { text: 'It estimates the effect of treatment that does not pass through fungus, and that effect truly is zero here', correct: true, why: md`Among plants with the same fungus status, treatment has no remaining route to growth. The number is right. It is the answer to a different question from "what does treating a plant do?".` },
        { text: 'One hundred plants are too few, and with more plants the coefficient would move up to the truth', misconception: 'more-data-fixes-bias', why: md`More plants would narrow the interval around zero. Across 300 repeated experiments the estimates with fungus in the model centred on zero, not on the true effect.` },
        { text: 'The model with fungus fits worse, so its coefficients are noisier', misconception: 'better-fit-is-better-model', why: c => md`It fits better: its residual standard deviation is ${fmt(c.mTF.sigma, 2)} cm against ${fmt(c.mT.sigma, 2)} cm, because fungus predicts height well. Fit is not what separates the two models.` },
      ],
    },
    {
      kind: 'numeric', phase: 'practice', id: 'total-effect-two-routes', support: true,
      title: 'An effect with two routes',
      body: c => md`
A **simulated** world (each rule also adds its own noise):

$$M := ${c.c2.M.X}X \qquad Y := ${c.c2.Y.X}X + ${c.c2.Y.M}M + N$$

$M$ is a mediator: $X$ changes $M$, and $M$ changes $Y$. $X$ also acts on $Y$ directly. $N$ is a separate cause of $Y$ that has nothing to do with $X$.

$$\text{total effect} = \text{direct route} + (X \rightarrow M) \times (M \rightarrow Y)$$

If you set $X$ one unit higher and let everything downstream follow, by how much does $Y$ change?`,
      widget: () => ({ type: 'dag', params: { graph: 'X -> M -> Y; X -> Y; N -> Y', pos: { X: [0.08, 0.85], M: [0.42, 0.1], Y: [0.76, 0.85], N: [0.95, 0.1] }, mode: 'view', showPaths: false, showVerdict: false, height: 230 } }),
      answer: c => ({ value: c.total2, tol: 0.005 }),
      digits: 2,
      hints: [c => md`Through $M$: one unit of $X$ gives ${c.c2.M.X} units of $M$, and each unit of $M$ gives ${c.c2.Y.M} units of $Y$.`],
      feedback: {
        right: c => md`$${c.c2.Y.X} + ${c.c2.M.X} \times ${c.c2.Y.M} = ${fmt(c.total2, 2)}$. Nothing confounds $X$ and $Y$ in this world, and the regression of $Y$ on $X$ alone gives ${fmt(c.m2.plain.coef.X.b, 2)} on ${c.NS.toLocaleString('en-US')} simulated units.`,
        wrong: c => md`Add the two routes: the direct one (${c.c2.Y.X}) and the one through $M$ (${c.c2.M.X} for $X \rightarrow M$ times ${c.c2.Y.M} for $M \rightarrow Y$, which is ${fmt(c.via2, 2)}).`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'mediator-as-control',
      body: c => md`
A simulated world (each rule also adds its own noise):

$$M := ${c.c2.M.X}X \qquad Y := ${c.c2.Y.X}X + ${c.c2.Y.M}M + N$$

The total effect of $X$ on $Y$ is ${fmt(c.total2, 2)}: ${c.c2.Y.X} directly plus ${fmt(c.via2, 2)} through the mediator $M$. A regression of $Y$ on $X$ alone gives ${fmt(c.m2.plain.coef.X.b, 2)}.

Someone adds $M$ as a control. What is the coefficient of $X$ in the regression of $Y$ on $X$ and $M$?`,
      options: [
        { text: c => `About ${fmt(c.m2.med.coef.X.b, 2)}`, correct: true, why: c => md`With $M$ held equal, the route through $M$ is shut, and only the direct part (${c.c2.Y.X}) is left. That is a correct answer to a different question: the effect of $X$ that does not pass through $M$. As an estimate of the total effect, ${fmt(c.total2, 2)}, it is far too small. A mediator is a control that **changes the question**.` },
        { text: c => `About ${fmt(c.m2.plain.coef.X.b, 2)}, as before`, misconception: 'mediator-as-confounder', why: md`It would stay if $M$ had nothing to do with how $X$ acts. Here most of the effect travels through $M$.` },
        { text: 'About zero, as in the greenhouse', why: c => md`That happens when *all* of the effect goes through the mediator. Here a direct part of ${c.c2.Y.X} remains.` },
      ],
      hints: [md`Compare two units with the same $M$ but different $X$. Through which route can $X$ still reach $Y$?`],
    },
    {
      kind: 'choice', phase: 'practice', id: 'neutral-control',
      body: c => md`
A simulated world (each rule also adds its own noise):

$$M := ${c.c2.M.X}X \qquad Y := ${c.c2.Y.X}X + ${c.c2.Y.M}M + N$$

$N$ causes $Y$, is not caused by $X$ and is unrelated to $X$. The regression of $Y$ on $X$ alone gives ${fmt(c.m2.plain.coef.X.b, 2)} with a standard error of ${fmt(c.m2.plain.coef.X.se, 3)}. The true total effect is ${fmt(c.total2, 2)}.

What does adding $N$ as a control do to the coefficient of $X$?`,
      options: [
        { text: 'It stays about the same, and its standard error gets smaller', correct: true, why: c => md`With $N$ the coefficient is ${fmt(c.m2.neutral.coef.X.b, 2)} with a standard error of ${fmt(c.m2.neutral.coef.X.se, 3)}. $N$ is unrelated to $X$ and is not a consequence of it, so holding it equal cannot shift the coefficient. It does explain part of the scatter in $Y$, which makes the estimate more precise. Not every extra predictor does harm: what matters is where it sits relative to the treatment.` },
        { text: 'It shrinks, as it did when the mediator was added', why: md`$N$ is not on any route from $X$ to $Y$, so holding it equal shuts off none of the effect.` },
        { text: 'It removes confounding, so the coefficient moves closer to the truth', misconception: 'control-for-everything', why: md`There was no confounding to remove. A confounder has to be related to both $X$ and $Y$, and $N$ is unrelated to $X$.` },
      ],
      hints: [md`A control can only shift the coefficient of $X$ if it is associated with $X$.`],
    },
    {
      kind: 'choice', phase: 'practice', id: 'fit-versus-question',
      body: c => md`
A randomised experiment on ${c.N} plants: a soil treatment lowers the chance of fungus, and fungus reduces growth. Two models of final height:

- **A:** treatment only. Residual standard deviation ${fmt(c.mT.sigma, 2)} cm, treatment coefficient ${f2(c.mT.bt)}.
- **B:** treatment and fungus. Residual standard deviation ${fmt(c.mTF.sigma, 2)} cm, treatment coefficient ${f2(c.mTF.bt)}.

You want to know whether the treatment helps plants grow. Which statement is right?`,
      options: [
        { text: 'B fits better, and A is still the model to use for this question', correct: true, why: md`Fungus is an excellent predictor of growth, so B has smaller residuals. But "predicts height well" and "estimates the effect of treatment" are different jobs. Choosing by fit would pick B and report that the treatment is useless.` },
        { text: 'B fits better, so its treatment coefficient is the more trustworthy one', misconception: 'prediction-is-causation', why: md`Fit measures prediction. B predicts better because it uses fungus, which is exactly what removes the treatment effect from its coefficient.` },
        { text: 'A fits better, which is why it gets the right answer', misconception: 'slip', why: md`A has the larger residual standard deviation. It gets the right answer because of what it leaves out, and that choice comes from knowing that fungus is a consequence of the treatment.` },
      ],
      hints: [md`Compare the two residual standard deviations first, then ask what each model holds equal.`],
    },
    {
      kind: 'interact', phase: 'transfer', id: 'four-models-one-truth',
      title: 'Four models, one truth',
      body: c => md`
A new **simulated** world of ${c.NS.toLocaleString('en-US')} units. $A$ is a common cause of $X$ and $Y$. $B$ is a consequence of both $X$ and $Y$. There is no arrow from $X$ to $Y$: the true effect of $X$ on $Y$ is ${c.truth1}.

Each row is the coefficient of $X$ in one regression for $Y$, with its 95% interval. The model's $R^2$ is given beside its name. Use the switches to **select the model whose interval contains the true effect**.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          height: 260,
          controls: [
            { id: 'a', label: 'control for A', type: 'toggle', value: false },
            { id: 'b', label: 'control for B', type: 'toggle', value: false },
          ],
          view: s => {
            const pick = (s.a ? 1 : 0) + (s.b ? 2 : 0), m = c.m1[pick];
            return {
              x: [-1.2, 1.4], y: [-0.6, 3.7], xLabel: 'coefficient of X', yCats: c.m1.map(k => `${k.label}  (R² ${fmt(k.r2, 3)})`).reverse(),
              intervals: c.m1.map((k, i) => ({ y: 3 - i, lo: k.coef.X.lo, hi: k.coef.X.hi, mid: k.coef.X.b, color: i === pick ? 0 : 'var(--muted)' })),
              vlines: [{ x: c.truth1, label: 'true effect', dash: true }],
              readout: md`Selected: **${m.label}**. Coefficient of $X$: **${z(m.coef.X.b)}** (95% interval ${z(m.coef.X.lo)} to ${z(m.coef.X.hi)}). $R^2 = ${fmt(m.r2, 3)}$.`,
              out: { pick, covers: c.covers1[pick] },
            };
          },
        },
      }),
      check: (c, w) => (w.covers ? true : { ok: false, msg: w.pick === 0 ? md`With no controls the common cause $A$ is left free, and the interval sits far above ${c.truth1}.` : w.pick === 2 ? md`$B$ is a consequence of $X$ and of $Y$. Holding it equal makes the coefficient negative, and $A$ is still not dealt with.` : md`$A$ belongs in the model, but $B$ does not: holding a consequence of $X$ and $Y$ equal pushes the coefficient below ${c.truth1}.` }),
      solution: () => ({ a: true, b: false }),
      wrongExample: () => ({ a: true, b: true }),
      hints: [md`Which variable comes before $X$ and $Y$, and which one comes after them?`, md`Control for the common cause only.`],
      feedback: {
        right: c => md`
Only **${c.m1[1].label}** is right: ${z(c.m1[1].coef.X.b)}. The common cause $A$ is a control that **removes** bias. $B$ is a control that **creates** it: among units with the same $B$, a higher $X$ must come with a lower $Y$, which produces a negative coefficient (${fmt(c.m1[2].coef.X.b, 2)}) where the truth is ${c.truth1}. A variable like $B$ is called a collider, and it has a lesson of its own later.

The models with $B$ also fit best ($R^2$ ${fmt(c.m1[2].r2, 3)} and ${fmt(c.m1[3].r2, 3)} against ${fmt(c.m1[1].r2, 3)}), since $B$ is partly made of $Y$. All four fitted without a warning. What separates them is the causal structure, which is not in the regression output.`,
        wrong: md`That interval does not contain the true effect. Try another combination.`,
      },
    },
    {
      kind: 'choice', phase: 'transfer', id: 'trial-adjusts-for-blood-pressure',
      title: 'A different study',
      body: md`
A randomised trial tests a drug that lowers blood pressure, to see whether it prevents strokes. For each patient the trial records age at enrolment and blood pressure after six months on the assigned pills.

An analyst proposes to adjust for six-month blood pressure, "so that the drug and placebo groups are compared like with like". What would that do to the estimated effect of the drug on stroke?`,
      options: [
        { text: 'It would hide most of the benefit: six-month blood pressure is a consequence of the drug and the route by which it is meant to work', correct: true, why: md`Among patients who ended up with the same blood pressure, the drug has little left to add. The adjusted estimate would answer "does the drug help beyond its effect on blood pressure?", not "does the drug prevent strokes?". Age at enrolment was fixed before treatment, so adjusting for it cannot do this.` },
        { text: 'It would make the estimate more accurate, because blood pressure strongly predicts stroke', misconception: 'measured-so-include', why: md`Predicting the outcome well is not a reason to adjust. Fungus predicted growth well too.` },
        { text: 'Nothing: in a randomised trial no adjustment can bias the estimate', misconception: 'control-for-everything', why: md`Randomisation protects the comparison of the groups as assigned. Conditioning on something that happened after assignment breaks that protection.` },
      ],
      hints: [md`Was six-month blood pressure fixed before the patient was assigned to drug or placebo, or after?`],
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-post-treatment',
      title: 'From memory',
      body: md`Without looking back: what is a post-treatment variable, and what happens to a treatment coefficient when a mediator is added to the model? Name one kind of control that removes bias, one that changes the question, and say why better fit does not settle which model to use.`,
      model: md`
A post-treatment variable is a consequence of the treatment. If it carries the effect on to the outcome it is a mediator, and adding it to the model holds it equal, which shuts that route: the treatment coefficient then measures only the effect that does not pass through the mediator, not the total effect.

A common cause of treatment and outcome is a control that removes bias. A mediator changes the question, and a common consequence of treatment and outcome creates bias.

The model with the post-treatment variable usually fits better, because that variable predicts the outcome. Fit measures prediction, and which variables to hold equal is a causal question.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: c => md`
- A **post-treatment variable** is a consequence of the treatment. Adding one to a model changes what the treatment coefficient compares.
- Holding a **mediator** equal shuts the route through it. In the greenhouse the true effect was ${fmt(c.trueCm, 1)} cm and the coefficient with fungus in the model was ${f2(c.mTF.bt)}.
- Controls differ by where they sit: a common cause **removes** bias, a mediator **changes the question** (total effect or what bypasses the mediator), a common consequence of treatment and outcome **creates** bias, and a separate cause of the outcome only sharpens the estimate.
- Better fit does not mean a better causal estimate, and randomisation does not protect against conditioning on what came after it.
- The model with the mediator is still useful for a different purpose: a treatment coefficient near zero supports the idea that the treatment works through that mediator.

Next: chains, forks and colliders, the three building blocks that say for any causal diagram which controls help and which hurt.`,
    },
  ],
};
