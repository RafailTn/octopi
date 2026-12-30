import { md, fmt } from '../../../app/runtime/md.js';

const f2 = x => (Math.abs(x) < 0.005 ? 0 : x).toFixed(2);   // two decimals, never "-0.00"

// Blooms against one predictor at a chosen level of the other. `along` is the predictor on the
// horizontal axis ('water' or 'shade'); the other one is set with a slider. Uncertainty is shown as
// individual plausible lines from the posterior, one per step of the stepper.
const tulipFigure = (c, { along, toggle = false, inter0 = true, level0 = 0, draw0 = 0 }) => {
  const other = along === 'water' ? 'shade' : 'water';
  const ends = along === 'water' ? '-1 low, 1 high' : '-1 light, 1 dark';
  return {
    type: 'fnplot',
    params: {
      height: 320,
      controls: [
        { id: 'level', label: `${other} (centred)`, min: -1, max: 1, step: 1, value: level0 },
        ...(toggle ? [{ id: 'inter', label: 'include the interaction', type: 'toggle', value: inter0 }] : []),
        { id: 'draw', label: 'plausible lines from the posterior', type: 'stepper', min: 0, max: c.nDraws, value: draw0, interval: 350 },
      ],
      view: s => {
        const inter = toggle ? s.inter : true, L = s.level;
        const at = (x, lev) => (along === 'water' ? c.mu(inter, x, lev) : c.mu(inter, lev, x));
        const drawY = (o, x) => (along === 'water' ? c.drawMu(o, x, L) : c.drawMu(o, L, x));
        const dr = c.draws[inter ? 'inter' : 'main'];
        const curves = [];
        for (let k = 0; k < s.draw; k++) curves.push({ x: [-1, 1], y: [drawY(dr[k], -1), drawY(dr[k], 1)], color: 0, width: k === s.draw - 1 ? 1.6 : 1, opacity: k === s.draw - 1 ? 0.9 : 0.3 });
        curves.push({ x: [-1, 1], y: [at(-1, 0).mid, at(1, 0).mid], color: 'var(--muted)', dash: true, width: 1.6 });
        curves.push({ x: [-1, 1], y: [at(-1, L).mid, at(1, L).mid], color: 0, width: 2.6 });
        const sl = along === 'water' ? c.slopeW(inter, L) : c.slopeS(inter, L), p = c.pts(other, L);
        return {
          x: [-1.15, 1.15], y: [-0.08, 1.08], xLabel: `${along} (centred: ${ends})`, yLabel: 'blooms (share of the largest)',
          curves,
          points: [{ xs: p.xs, ys: p.ys, color: 1, r: 4.5 }],
          legend: [{ label: `plants at ${other} ${L}`, color: 1, kind: 'dot' }, { label: `fit at ${other} ${L}`, color: 0 }, { label: `fit at average ${other}`, color: 'var(--muted)', dash: true }],
          readout: md`Slope of ${along} at ${other} **${L}**: **${f2(sl.mid)}** (89% interval ${f2(sl.lo)} to ${f2(sl.hi)})${inter ? '' : `. Without the interaction it is the same at every ${other} level`}.`,
          out: { slope: sl.mid, inter },
        };
      },
    },
  };
};

export default {
  id: 'm26-continuous-interactions',
  title: 'Continuous interactions',
  track: 'modelling',
  minutes: 13,
  question: 'Water helps a plant only if it has light to use it with. How do you write a model in which the slope of one continuous predictor changes smoothly with another, and how do you read its coefficients?',
  summary: 'Build an interaction between two continuous predictors, read it as a slope that changes along the other predictor, and explain why its coefficient means little alone.',
  prereqs: ['m25-interactions'],
  sources: [
    { book: 'sr', chapter: 8, section: '8.3' },
    { note: '08 - Conditional Manatees' },
  ],
  misconceptions: {
    'interaction-coef-is-slope': 'Reading an interaction coefficient as a slope or an effect instead of a change in slope',
    'centring-only-moves-intercept': 'Thinking that shifting a predictor changes only the intercept even when there is a product term',
    'interaction-belongs-to-one': 'Thinking the product term modifies one predictor and not the other',
  },
  data: { d: 'rethinking/tulips' },

  setup({ data, E }) {
    const lp = E.fit.lp, d = data.d, n = d.length;
    const Z89 = E.dist.normal(0, 1).quantile(0.945);   // half-width of an 89% interval of a normal, in standard deviations
    const maxBlooms = Math.max(...d.map(r => r.blooms));
    const meanW = E.summary.mean(d.map(r => r.water)), meanS = E.summary.mean(d.map(r => r.shade));
    const B = d.map(r => r.blooms / maxBlooms), W = d.map(r => r.water - meanW), S = d.map(r => r.shade - meanS);

    const post = (mu, nb) => th => {
      const sigma = Math.exp(th[th.length - 1]);
      let v = lp.normal(th[0], 0.5, 0.25) + lp.exponential(sigma, 1);
      for (let j = 1; j <= nb; j++) v += lp.normal(th[j], 0, 0.25);
      for (let i = 0; i < n; i++) v += lp.normal(B[i], mu(th, i), sigma);
      return v;
    };
    const m4 = E.fit.quap(post((t, i) => t[0] + t[1] * W[i] + t[2] * S[i], 2), [0.5, 0, 0, -2], ['a', 'bw', 'bs', 'ls']);
    const m5 = E.fit.quap(post((t, i) => t[0] + t[1] * W[i] + t[2] * S[i] + t[3] * W[i] * S[i], 3), [0.5, 0, 0, 0, -2], ['a', 'bw', 'bs', 'bws', 'ls']);

    const lin = (m, g) => {
      let mu = 0, v = 0;
      for (let i = 0; i < g.length; i++) { mu += g[i] * m.mode[i]; for (let j = 0; j < g.length; j++) v += g[i] * g[j] * m.cov[i][j]; }
      const s = Math.sqrt(Math.max(v, 0));
      return { mid: mu, sd: s, lo: mu - Z89 * s, hi: mu + Z89 * s };
    };
    // Expected blooms at (water, shade), both centred; and each predictor's slope given the other.
    const mu = (inter, w, s) => (inter ? lin(m5, [1, w, s, w * s, 0]) : lin(m4, [1, w, s, 0]));
    const slopeW = (inter, s) => (inter ? lin(m5, [0, 1, 0, s, 0]) : lin(m4, [0, 1, 0, 0]));
    const slopeS = (inter, w) => (inter ? lin(m5, [0, 0, 1, w, 0]) : lin(m4, [0, 0, 1, 0]));
    const iv = (m, k) => lin(m, m.names.map(x => (x === k ? 1 : 0)));

    // Individual plausible surfaces: draws from each posterior.
    const nDraws = 20;
    const draws = { main: m4.sample(nDraws, 'm26-m4').map(o => ({ ...o, bws: 0 })), inter: m5.sample(nDraws, 'm26-m5') };
    const drawMu = (o, w, s) => o.a + o.bw * w + o.bs * s + o.bws * w * s;
    const drawSlopesDark = draws.inter.map(o => o.bw + o.bws), drawSlopesLight = draws.inter.map(o => o.bw - o.bws);

    // The same fitted surface written with uncentred predictors (levels 1, 2, 3):
    // the coefficient called "water" is then the water slope at shade level 0.
    const rawWater = slopeW(true, 0 - meanS);

    const pts = (key, level) => { const idx = d.map((_, i) => i).filter(i => (key === 'shade' ? S[i] : W[i]) === level); return { xs: idx.map(i => (key === 'shade' ? W[i] : S[i])), ys: idx.map(i => B[i]) }; };

    // Transfer: exam score, study and sleep, with made-up coefficients (givens, not results).
    const tr = { bStudy: 4, bSleep: 3, bInt: 1.5, sleep: -2 };
    tr.slope = tr.bStudy + tr.bInt * tr.sleep;
    tr.slopeUp = tr.bStudy + tr.bInt * 2;

    const printed = v => Number(v.toFixed(4));
    const ctx = {
      n, maxBlooms, meanW, meanS, m4, m5, mu, slopeW, slopeS, pts, rawWater, nDraws, draws, drawMu, drawSlopesDark, drawSlopesLight, tr,
      bw4: iv(m4, 'bw'), bs4: iv(m4, 'bs'),
      a: iv(m5, 'a'), bw: iv(m5, 'bw'), bs: iv(m5, 'bs'), bws: iv(m5, 'bws'),
      wLow: slopeW(true, -1), wMid: slopeW(true, 0), wHigh: slopeW(true, 1),
      sDry: slopeS(true, -1), sMid: slopeS(true, 0), sWet: slopeS(true, 1),
      levels: [...new Set(W)].sort((x, y) => x - y),
    };
    // What a learner gets from the coefficients as printed, to four decimals.
    ctx.rounded = {
      wHigh: printed(ctx.bw.mid) + printed(ctx.bws.mid), wLow: printed(ctx.bw.mid) - printed(ctx.bws.mid),
      sWet: printed(ctx.bs.mid) + printed(ctx.bws.mid), raw: printed(ctx.bw.mid) - 2 * printed(ctx.bws.mid),
    };
    return ctx;
  },

  claims: [
    c => c.n === 27 && c.meanW === 2 && c.meanS === 2,
    c => JSON.stringify(c.levels) === '[-1,0,1]',
    c => Math.abs(c.bw4.mid - 0.20) < 0.01 && Math.abs(c.bs4.mid + 0.11) < 0.01,         // main-effects model
    c => Math.abs(c.bw.mid - 0.21) < 0.01 && Math.abs(c.bs.mid + 0.11) < 0.01 && Math.abs(c.bws.mid + 0.14) < 0.01,   // book m8.5
    c => c.bws.hi < 0,
    c => Math.abs(c.wHigh.mid - (c.bw.mid + c.bws.mid)) < 1e-12 && Math.abs(c.wLow.mid - (c.bw.mid - c.bws.mid)) < 1e-12,
    c => c.wLow.mid > 0.3 && c.wLow.lo > 0,                                              // water clearly helps in the light
    c => c.wHigh.mid > 0 && c.wHigh.mid < 0.1 && c.wHigh.lo < 0 && c.wHigh.hi > 0,       // in deep shade: small, interval spans zero
    c => Math.abs(c.sDry.mid) < 0.05 && c.sDry.lo < 0 && c.sDry.hi > 0,                  // shade barely matters when dry
    c => c.sWet.hi < 0 && c.sWet.mid < -0.2,
    c => c.rawWater.mid > 0.45 && c.rawWater.mid < 0.53,
    c => Math.abs(c.rawWater.mid - (c.bw.mid - 2 * c.bws.mid)) < 1e-12,
    c => c.slopeW(false, -1).mid === c.slopeW(false, 1).mid,
    c => Math.abs(c.sWet.mid - (c.bs.mid + c.bws.mid)) < 1e-12,
    // rounded working stays inside the numeric tolerances
    c => Math.abs(c.rounded.wHigh - c.wHigh.mid) < 0.008 && Math.abs(c.rounded.wLow - c.wLow.mid) < 0.008 && Math.abs(c.rounded.sWet - c.sWet.mid) < 0.008 && Math.abs(c.rounded.raw - c.rawWater.mid) < 0.012,
    // the plausible lines: every draw has a clearly positive water slope in the light; in the dark some are near or below zero
    c => c.drawSlopesLight.every(v => v > 0.15) && c.drawSlopesDark.some(v => v < 0.03),
    c => c.draws.main.every(o => o.bws === 0) && c.draws.inter.length === 20,
    c => c.tr.slope === 1 && c.tr.slopeUp === 7,
  ],

  steps: [
    {
      kind: 'read', phase: 'hook',
      title: 'Water, light and tulips',
      body: c => md`
A greenhouse experiment grew **${c.n} tulip plants** under three levels of **water** (low to high) and three levels of **shade** (light to dark), every combination three times. The outcome is the size of the **blooms**.

Both variables should matter. The question is whether they matter *independently*. A plant needs light and water together: water cannot help a plant that has no light to use it with.

Rescaling, before any model:

- blooms are divided by the largest value, so they run from 0 to 1 and zero still means no blooms;
- water and shade are **centred**: the mean (level ${c.meanW}) is subtracted, so each takes the values $-1$, $0$ and $1$.`,
    },
    {
      kind: 'predict', phase: 'hook',
      title: 'The model without an interaction',
      body: md`
First the model you already know, where $W$ and $S$ are centred water and shade and $\mu_i$ is the expected bloom size of plant $i$:

$$\mu_i = \alpha + \beta_W W_i + \beta_S S_i$$

According to this model, how does the benefit of extra water in the lightest beds compare with its benefit in the darkest beds?`,
      options: [
        { text: 'It is identical: one unit of water adds the same amount at every shade level', correct: true, why: md`$\beta_W$ is a single number. Nothing in the formula lets it change with $S$.` },
        { text: 'It is larger in the light, because the data say so', why: md`The data may say so, but this model has no parameter that could record it. A model can only report what its structure allows.` },
        { text: 'It is larger in the dark, because the shade slope is negative', misconception: 'interaction-is-main-effect', why: md`A negative $\beta_S$ lowers the whole line as shade increases. It does not tilt the water slope.` },
      ],
      reveal: c => md`
The fit gives $\beta_W = ${f2(c.bw4.mid)}$ and $\beta_S = ${f2(c.bs4.mid)}$: more water, more blooms, and more shade, fewer. But the water slope is ${f2(c.bw4.mid)} at every shade level, by construction. This is the parallel-lines problem of the last lesson, now with a continuous second predictor. Next: check it against the plants.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'Slide through the shade levels',
      body: md`
With an interaction, no single plot of blooms against water is the whole story, because the line depends on shade. The usual display is a row of three panels, one per shade level. Here the shade slider takes their place.

Dots are the nine plants grown at the chosen shade. The thick line is the posterior mean of $\mu$, the dashed line the fit at average shade. Press ▶ to draw plausible lines from the posterior, one at a time.

Start without the interaction and compare the line with the dots at each shade. Then switch it on.`,
      widget: c => tulipFigure(c, { along: 'water', toggle: true, inter0: false }),
      goal: 'Find the setting at which extra water helps least, and step through at least 10 plausible lines there.',
      done: (c, w) => w.slope < 0.1 && w.draw >= 10,
      solution: () => ({ inter: true, level: 1, draw: 20 }),
      feedback: {
        right: c => md`
With the interaction, the water slope is ${f2(c.wLow.mid)} in the lightest beds, ${f2(c.wMid.mid)} at average shade and ${f2(c.wHigh.mid)} in the darkest, where its 89% interval (${f2(c.wHigh.lo)} to ${f2(c.wHigh.hi)}) includes zero: some of the plausible lines there are flat.

Light is the limiting resource in the dark beds, so water has little to add. Without the interaction the line can only move up and down as you change the shade. Its slope never changes.`,
      },
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'The same model from the other side',
      body: md`
The same fitted model, with the interaction, drawn the other way: shade on the horizontal axis, and a slider for the water level.

Does the slope of **shade** stay the same as you change the water?`,
      widget: c => tulipFigure(c, { along: 'shade', level0: 0 }),
      goal: 'Set the water level at which shade makes the least difference to blooms.',
      done: (c, w) => Math.abs(w.slope) < 0.06,
      solution: () => ({ level: -1 }),
      feedback: {
        right: c => md`
In the driest beds the shade slope is ${f2(c.sDry.mid)} (89% interval ${f2(c.sDry.lo)} to ${f2(c.sDry.hi)}), an interval that includes zero: with little water, more light makes little or no difference. In the wettest beds the slope is ${f2(c.sWet.mid)}.

"Water matters less in the shade" and "shade matters less when dry" are both in the one fitted model. The next steps show they come from one coefficient.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'A slope with its own linear model',
      body: c => md`
With a category you gave each group its own slope. Shade is not a category, so let the water slope be a **linear function of shade**:

$$\mu_i = \alpha + \qa{\gamma_i}\, W_i + \beta_S S_i, \qquad \qa{\gamma_i} = \beta_W + \beta_{WS}\, S_i$$

Substitute $\gamma_i$ and multiply out:

$$\mu_i = \alpha + \beta_W W_i + \beta_S S_i + \beta_{WS}\, W_i S_i$$

The product term is the whole interaction. In the figure, $\qa{\gamma}$ is the slope of the [[a:line at the chosen shade]]: ${f2(c.wLow.mid)}, ${f2(c.wMid.mid)} and ${f2(c.wHigh.mid)} at shade $-1$, $0$ and $1$.

- $\beta_W = ${fmt(c.bw.mid, 4)}$ is the water slope **when shade is zero**, which after centring means average shade (the dashed line);
- $\beta_{WS} = ${fmt(c.bws.mid, 4)}$ is how much the water slope **changes** for each unit of shade.`,
      widget: c => tulipFigure(c, { along: 'water', level0: 1 }),
    },
    {
      kind: 'read', phase: 'name',
      title: 'One term, two readings',
      body: md`
The product $W \times S$ does not belong to water. Group the same equation the other way and the **shade** slope depends on water:

$$\mu_i = \alpha + \beta_W W_i + (\beta_S + \beta_{WS}\, W_i)\, S_i$$

So the interaction is symmetric, as with a category: the data cannot tell "water matters less in the shade" from "shade matters less when dry", because they are one coefficient.

Two consequences for reading a table of coefficients:

- An interaction coefficient is a **change in slope**. Alone it gives neither the size nor the sign of any slope.
- A main coefficient is the slope where the **other** predictor is zero. Centring makes that zero the average, a place where you have data.`,
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example: the water slope in the dark',
      body: c => md`The interaction model fitted to the tulips gives $\beta_W = ${fmt(c.bw.mid, 4)}$ and $\beta_{WS} = ${fmt(c.bws.mid, 4)}$, with water and shade centred to $-1, 0, 1$. Find the slope of water in the **darkest** beds, $S = 1$.`,
      lines: [
        md`The water slope at shade $S$ is $\gamma = \beta_W + \beta_{WS}\, S$.`,
        c => md`Put in $S = 1$: $${fmt(c.bw.mid, 4)} + (${fmt(c.bws.mid, 4)}) \times 1 \approx ${f2(c.wHigh.mid)}$.`,
        c => md`In deep shade, one more unit of water adds about ${f2(c.wHigh.mid)} of the largest bloom size: almost nothing.`,
        c => md`Its uncertainty comes from the joint posterior of both coefficients: the 89% interval of this slope is ${f2(c.wHigh.lo)} to ${f2(c.wHigh.hi)}.`,
      ],
      ask: c => md`The table lists $\beta_W = ${fmt(c.bw.mid, 4)}$. Why is that number not "the effect of water"?`,
      options: c => [
        { text: 'It is the water slope at average shade only. At any other shade the slope is a different number', correct: true, why: md`With a product term in the model there is no single water slope. $\beta_W$ is the slope where $S = 0$, and the slope runs from ${f2(c.wLow.mid)} in the light to ${f2(c.wHigh.mid)} in the dark.` },
        { text: 'It is the effect of water averaged over all 27 plants, so it applies to each of them', misconception: 'interaction-is-main-effect', why: md`It happens to equal the average slope here because shade is centred and balanced, but no plant in the light or the dark beds has that slope.` },
        { text: 'Because its interval is too wide to interpret', why: md`The coefficient is well estimated. The issue is what it means, not how precisely it is known.` },
      ],
    },
    {
      kind: 'numeric', phase: 'practice', id: 'water-slope-lightest', support: true,
      title: 'The water slope in the light',
      body: c => md`
A model of tulip blooms on centred water $W$ and centred shade $S$ (each $-1$, $0$ or $1$) includes their product. The slope of water at shade $S$ is

$$\gamma = \beta_W + \beta_{WS}\, S, \qquad \beta_W = ${fmt(c.bw.mid, 4)},\quad \beta_{WS} = ${fmt(c.bws.mid, 4)}$$

What is the slope of water in the **lightest** beds, $S = -1$?`,
      answer: c => ({ value: c.wLow.mid, tol: 0.012 }),
      digits: 2,
      hints: [md`Put $S = -1$ into $\beta_W + \beta_{WS}\, S$. Two negatives multiply to a positive.`, c => md`$${fmt(c.bw.mid, 4)} + (${fmt(c.bws.mid, 4)}) \times (-1)$`],
      feedback: {
        right: c => md`About **${f2(c.wLow.mid)}**: with plenty of light, water helps a great deal. In the darkest beds the same formula gives ${f2(c.wHigh.mid)}. One model, a different water slope at every shade.`,
        wrong: c => md`$\beta_W + \beta_{WS} \times (-1) = ${fmt(c.bw.mid, 4)} - (${fmt(c.bws.mid, 4)}) \approx ${f2(c.wLow.mid)}$. The interaction coefficient is subtracted here because shade is one unit *below* average.`,
      },
    },
    {
      kind: 'numeric', phase: 'practice', id: 'shade-slope-wettest',
      title: 'The shade slope when wet',
      body: c => md`
A model of tulip blooms (0 to 1) on centred water $W$ and centred shade $S$, each $-1$, $0$ or $1$, is

$$\mu = \alpha + \beta_W W + \beta_S S + \beta_{WS}\, W S$$

with $\beta_W = ${fmt(c.bw.mid, 4)}$, $\beta_S = ${fmt(c.bs.mid, 4)}$ and $\beta_{WS} = ${fmt(c.bws.mid, 4)}$.

What is the slope of **shade** in the wettest beds, $W = 1$?`,
      answer: c => ({ value: c.sWet.mid, tol: 0.012 }),
      digits: 2,
      hints: [md`Collect the terms that multiply $S$.`, c => md`The shade slope is $\beta_S + \beta_{WS}\, W = ${fmt(c.bs.mid, 4)} + (${fmt(c.bws.mid, 4)}) \times 1$.`],
      feedback: {
        right: c => md`About **${f2(c.sWet.mid)}**: when water is plentiful, each step into the shade costs a lot of blooms. In the driest beds it is ${f2(c.sDry.mid)}. The same $\beta_{WS}$ that changed the water slope with shade changes the shade slope with water.`,
        wrong: c => md`The terms that multiply $S$ are $\beta_S S + \beta_{WS} W S$, so the shade slope is $\beta_S + \beta_{WS} W = ${fmt(c.bs.mid, 4)} + (${fmt(c.bws.mid, 4)}) \approx ${f2(c.sWet.mid)}$.`,
      },
    },
    {
      kind: 'numeric', phase: 'practice', id: 'uncentred-water-coefficient',
      title: 'Without centring',
      body: c => md`
A model of tulip blooms with a water-by-shade product term gives, with both predictors centred at their mean (level 2), a water coefficient of ${fmt(c.bw.mid, 4)} and an interaction coefficient of ${fmt(c.bws.mid, 4)}.

Suppose the same fitted surface is described with the **raw** levels 1, 2, 3 instead. The coefficient labelled "water" is then the water slope where raw shade equals 0, which is 2 units below the mean.

What is that coefficient?`,
      answer: c => ({ value: c.rawWater.mid, tol: 0.016 }),
      digits: 2,
      hints: [md`It is the water slope $\beta_W + \beta_{WS}\, S$ at centred shade $S = -2$.`, c => md`$${fmt(c.bw.mid, 4)} + (${fmt(c.bws.mid, 4)}) \times (-2)$`],
      feedback: {
        right: c => md`
About **${f2(c.rawWater.mid)}**, more than twice the centred coefficient, and it describes a shade level that was never used in the experiment. The predictions are the same surface, described from a different origin. (A real refit on raw levels would also need different priors, so its numbers would differ slightly.)

Centring does not change what the model can fit. It makes each main coefficient mean "the slope at the average of the other predictor".`,
        wrong: c => md`Raw shade 0 is centred shade $-2$, so the coefficient is $${fmt(c.bw.mid, 4)} + (${fmt(c.bws.mid, 4)}) \times (-2) \approx ${f2(c.rawWater.mid)}$. Without a product term shifting a predictor would change only the intercept. With one, it moves part of the product into the main coefficient.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'negative-interaction-reading',
      title: 'A negative interaction',
      body: c => md`
A model of tulip blooms on centred water and shade gives a water coefficient $\beta_W = ${fmt(c.bw.mid, 4)}$ and an interaction coefficient $\beta_{WS} = ${fmt(c.bws.mid, 4)}$ (89% interval ${f2(c.bws.lo)} to ${f2(c.bws.hi)}). Shade runs from $-1$ to $1$.

A colleague reads the table and says: "the interaction is negative, so watering shaded tulips reduces their blooms." What is wrong with that?`,
      options: c => [
        { text: `The interaction measures a change in slope. The fitted slope in the darkest beds is ${fmt(c.bw.mid, 4)} + (${fmt(c.bws.mid, 4)}) ≈ ${f2(c.wHigh.mid)}, still positive`, correct: true, why: md`$\beta_{WS}$ says how fast the water slope falls as shade rises. To know the slope anywhere you must combine it with $\beta_W$ and a value of shade, and to know its uncertainty you need the joint posterior, not two separate intervals.` },
        { text: 'Nothing: a negative interaction means the predictor is harmful at high values of the other', misconception: 'interaction-coef-is-slope', why: md`A negative interaction only means the slope decreases. Whether it ever goes below zero depends on where it started and how far the other predictor ranges.` },
        { text: 'The interaction describes how shade changes with water, so it says nothing about watering', misconception: 'interaction-belongs-to-one', why: md`The product term modifies both slopes at once. It does say something about watering: the water slope falls by ${f2(Math.abs(c.bws.mid))} per unit of shade.` },
      ],
      hints: [md`Compute the slope of water at $S = 1$ from both coefficients before deciding on its sign.`],
    },
    {
      kind: 'numeric', phase: 'transfer', id: 'study-sleep-slope',
      title: 'Study and sleep',
      body: c => md`
A model of exam score on hours of study and hours of sleep, both centred at their means, includes their product. The coefficients are made up for this exercise: study ${c.tr.bStudy} points per hour, sleep ${c.tr.bSleep} points per hour, study $\times$ sleep ${c.tr.bInt}.

For a student who sleeps **${Math.abs(c.tr.sleep)} hours less than average**, how many points does the model expect one more hour of study to add?`,
      answer: c => ({ value: c.tr.slope, tol: 0.05 }),
      unit: 'points per hour',
      digits: 1,
      hints: [md`The slope of study is its own coefficient plus the interaction coefficient times the (centred) hours of sleep.`, c => md`$${c.tr.bStudy} + ${c.tr.bInt} \times (${c.tr.sleep})$`],
      feedback: {
        right: c => md`
$${c.tr.bStudy} + ${c.tr.bInt} \times (${c.tr.sleep}) = ${c.tr.slope}$ point per hour, against ${c.tr.bStudy} for a student with average sleep and ${c.tr.slopeUp} for one who sleeps 2 hours more.

The study coefficient of ${c.tr.bStudy} is the slope at average sleep only. And the same product term says that an hour of sleep is worth more to a student who studies more: one interaction, two readings. Whether either is causal is a separate question the model cannot settle.`,
        wrong: c => md`The study slope at centred sleep $s$ is $${c.tr.bStudy} + ${c.tr.bInt} \times s$. With $s = ${c.tr.sleep}$ that is ${c.tr.slope}. The sleep coefficient (${c.tr.bSleep}) plays no part in the slope of study.`,
      },
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-continuous-interaction',
      title: 'From memory',
      body: md`Without looking back: how is an interaction between two continuous predictors written, what do the main coefficient and the interaction coefficient each mean, and why centre the predictors?`,
      model: md`
Give one predictor's slope its own linear model in the other predictor: $\gamma = \beta_W + \beta_{WS} S$. Multiplied out, that is a product term, $\mu = \alpha + \beta_W W + \beta_S S + \beta_{WS} W S$.

The interaction coefficient is the change in one slope per unit of the other predictor. It is not a slope, and it works symmetrically on both predictors. A main coefficient is the slope where the other predictor equals zero. Centring makes that zero the mean, where there are data. An interaction is read by computing or plotting the slope of one predictor at several values of the other.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: c => md`
- A continuous interaction gives a slope its own linear model: $\gamma = \beta_W + \beta_{WS} S$. Multiplied out, it is a product term $\beta_{WS} W S$.
- The interaction coefficient is a **change in slope** per unit of the other predictor. Alone it tells you neither the size nor the sign of any slope.
- A main coefficient is the slope where the other predictor is **zero**. Centre the predictors so that zero is the mean.
- Read an interaction from plots, not from the table: the slope of one predictor at low, middle and high values of the other. Tulips: water slope ${f2(c.wLow.mid)}, ${f2(c.wMid.mid)}, ${f2(c.wHigh.mid)} from light to dark.
- The interaction is symmetric: the same term makes the shade slope depend on water.

Next: the Markov chains that fit models the quadratic approximation cannot.`,
    },
  ],
};
