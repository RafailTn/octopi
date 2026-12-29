import { md, fmt, pct } from '../../../app/runtime/md.js';

export default {
  id: 'f11-correlation',
  title: 'Correlation and the least-squares line',
  track: 'foundations',
  minutes: 15,
  question: 'Two measurements per item seem to go up together. How do you put one number on that, draw the line through it, and what do both leave out?',
  summary: 'Read a correlation coefficient and a fitted line for what they do and do not say about two variables.',
  prereqs: ['f05-summaries'],
  sources: [{ text: 'Foundations: Pearson correlation and the least-squares line; the three-datasets idea follows Anscombe (1973). The example datasets are small seeded constructions, not real data.' }],
  misconceptions: {
    'r-any-relationship': 'Reading r as the strength of any relationship, not of a straight-line trend',
    'r-is-slope': 'Reading the correlation as the steepness of the line',
    'r-is-variance-share': 'Reading r itself, not its square, as the share of variance accounted for',
    'zero-r-unrelated': 'Taking a correlation of zero to mean the variables are unrelated',
  },

  setup({ E }) {
    const S = E.summary;
    const fit = pts => {
      const n = pts.length, mx = S.mean(pts.map(p => p.x)), my = S.mean(pts.map(p => p.y));
      let sxx = 0, syy = 0, sxy = 0;
      for (const p of pts) { sxx += (p.x - mx) ** 2; syy += (p.y - my) ** 2; sxy += (p.x - mx) * (p.y - my); }
      const slope = sxy / sxx, intercept = my - slope * mx, r = sxy / Math.sqrt(sxx * syy);
      let sse = 0;
      for (const p of pts) sse += (p.y - intercept - slope * p.x) ** 2;
      return { n, mx, my, sx: Math.sqrt(sxx / (n - 1)), sy: Math.sqrt(syy / (n - 1)), cov: sxy / (n - 1), r, r2: r * r, slope, intercept, sse, sst: syy };
    };
    const sseOf = (pts, a, b) => pts.reduce((t, p) => t + (p.y - a - b * p.x) ** 2, 0);
    const bisect = (f, lo, hi) => { for (let i = 0; i < 80; i++) { const mid = (lo + hi) / 2; if (f(mid) > 0) hi = mid; else lo = mid; } return (lo + hi) / 2; };
    const zip = (xs, ys) => xs.map((x, i) => ({ x, y: ys[i] }));

    // --- 1. A cloud whose sample correlation is exactly the slider value.
    const g0 = new E.RNG('f11-cloud');
    const z1 = S.standardize(Array.from({ length: 60 }, () => g0.normal()));
    const raw = Array.from({ length: 60 }, () => g0.normal());
    const b0 = S.covariance(raw, z1) / S.variance(z1);
    const z2 = S.standardize(raw.map((v, i) => v - b0 * z1[i]));          // exactly uncorrelated with z1
    const cloud = rho => zip(z1, z1.map((v, i) => rho * v + Math.sqrt(Math.max(0, 1 - rho * rho)) * z2[i]));
    const cloudWidget = {
      type: 'fnplot',
      params: {
        height: 340,
        controls: [{ id: 'rho', label: 'correlation r', min: -1, max: 1, step: 0.05, value: 0 }],
        view: s => {
          const pts = cloud(s.rho), f = fit(pts);
          return {
            x: [-3.2, 3.2], y: [-3.2, 3.2], xLabel: 'x (standardised)', yLabel: 'y (standardised)',
            points: [{ xs: pts.map(p => p.x), ys: pts.map(p => p.y), color: 1, r: 3.5 }],
            readout: md`Pearson correlation of these 60 points: **r = ${f.r.toFixed(2)}**`,
            out: { r: f.r },
          };
        },
      },
    };

    // --- 2. Three pictures with exactly the same correlation.
    const target = 0.7;
    const g1 = new E.RNG('f11-three');
    const xs = Array.from({ length: 20 }, () => S.round(g1.unif(1, 9), 1)).sort((a, b) => a - b);
    const eps = Array.from({ length: 20 }, () => g1.normal());
    // A: a straight-line trend plus noise; noise scale tuned so that r = target
    const lineY = t => xs.map((x, i) => 2 + 0.6 * x + t * eps[i]);
    const tA = bisect(t => target - S.cor(xs, lineY(t)), 0.01, 20);
    const setA = zip(xs, lineY(tA));
    // B: a noise-free curve y = exp(kx), rescaled to 0..10; steepness tuned so that r = target
    const curveY = k => xs.map(x => (10 * (Math.exp(k * x) - 1)) / (Math.exp(k * 9) - 1));
    const kB = bisect(k => target - S.cor(xs, curveY(k)), 0.01, 5);
    const setB = zip(xs, curveY(kB));
    // C: 19 points with exactly zero correlation, plus one far point placed so that r = target
    const u = S.standardize(Array.from({ length: 19 }, () => g1.normal()));
    const vr = Array.from({ length: 19 }, () => g1.normal());
    const bu = S.covariance(vr, u) / S.variance(u);
    const v = S.standardize(vr.map((q, i) => q - bu * u[i]));
    const blob = zip(u.map(q => 2.5 + 0.7 * q), v.map(q => 2.5 + 0.7 * q));
    const withOutlier = a => [...blob, { x: a, y: a }];
    const aC = bisect(a => S.cor(withOutlier(a).map(p => p.x), withOutlier(a).map(p => p.y)) - target, 2.6, 40);
    const setC = withOutlier(aC);
    const sets = { A: setA, B: setB, C: setC };
    const fits = { A: fit(setA), B: fit(setB), C: fit(setC), blob: fit(blob) };
    const yA = [Math.floor(Math.min(...setA.map(p => p.y)) - 1), Math.ceil(Math.max(...setA.map(p => p.y)) + 1)];
    const yDom = { A: yA, B: [-0.5, 10.5], C: [0, 10.5] };
    const xDom = { A: [0, 10], B: [0, 10], C: [0, 10.5] };
    const axA = { xLabel: 'hours of light per day', yLabel: 'growth (cm)' };
    const fAq = fits.A;
    const prodPos = setA.filter(p => (p.x - fAq.mx) * (p.y - fAq.my) > 0), prodNeg = setA.filter(p => (p.x - fAq.mx) * (p.y - fAq.my) <= 0);
    // The plants alone; with `quad`, split at the two means and coloured by the sign of the product of deviations.
    const plantsWidget = quad => ({
      type: 'fnplot',
      params: {
        height: 320, draggablePoints: false,
        view: () => ({
          x: [0, 10], y: yA, ...axA,
          points: quad
            ? [{ xs: prodPos.map(p => p.x), ys: prodPos.map(p => p.y), color: 1, r: 4.5, label: 'product of deviations positive' }, { xs: prodNeg.map(p => p.x), ys: prodNeg.map(p => p.y), color: 0, r: 4.5, ring: false, label: 'product negative' }]
            : [{ xs: setA.map(p => p.x), ys: setA.map(p => p.y), color: 1, r: 4.5 }],
          vlines: quad ? [{ x: fAq.mx, label: 'mean of x', dash: true }] : [],
          hlines: quad ? [{ y: fAq.my, label: 'mean of y', dash: true }] : [],
          readout: quad ? md`${prodPos.length} of ${setA.length} points lie above both means or below both. **r = ${fAq.r.toFixed(2)}**` : md`${setA.length} plants (simulated), one point each.`,
        }),
      },
    });
    const lineWidget = {
      type: 'fnplot',
      params: {
        height: 320, draggablePoints: false,
        view: () => ({
          x: [0, 10], y: yA, ...axA,
          segments: setA.map(p => ({ x1: p.x, y1: p.y, x2: p.x, y2: fAq.intercept + fAq.slope * p.x })),
          curves: [{ fn: x => fAq.intercept + fAq.slope * x, color: 0 }],
          points: [{ xs: setA.map(p => p.x), ys: setA.map(p => p.y), color: 1, r: 4 }, { x: fAq.mx, y: fAq.my, color: 2, r: 6, text: 'point of means' }],
          readout: md`Least-squares line: slope **${fAq.slope.toFixed(2)}**, through the point of means (${fAq.mx.toFixed(2)}, ${fAq.my.toFixed(2)}). The grey segments are the residuals.`,
        }),
      },
    };
    const threeWidget = {
      type: 'fnplot',
      params: {
        height: 340,
        controls: [
          { id: 'set', label: 'dataset', options: ['A', 'B', 'C'], value: 'A' },
          { id: 'show', label: 'show r and the fitted line', type: 'toggle', value: false },
        ],
        view: s => {
          const pts = sets[s.set], f = fits[s.set];
          return {
            x: xDom[s.set], y: yDom[s.set], xLabel: 'x', yLabel: 'y',
            points: [{ xs: pts.map(p => p.x), ys: pts.map(p => p.y), color: 1, r: 4 }],
            curves: s.show ? [{ fn: x => f.intercept + f.slope * x, color: 0 }] : [],
            readout: s.show ? md`Dataset ${s.set}: **r = ${f.r.toFixed(2)}**, least-squares slope ${f.slope.toFixed(2)}` : md`Dataset ${s.set}: 20 points. The correlation is hidden until you tick the box.`,
            out: { r: f.r },
          };
        },
      },
    };

    // --- 3. Fit your own line to dataset A.
    const fA = fits.A;
    const a0 = S.round(Math.round(fA.my / 0.05) * 0.05, 2);
    const within = 1.05;
    const ownWidget = {
      type: 'fnplot',
      params: {
        height: 340,
        controls: [
          { id: 'b', label: 'slope', min: -1, max: 2, step: 0.01, value: 0 },
          { id: 'a', label: 'intercept', min: -4, max: 12, step: 0.05, value: a0 },
        ],
        view: s => {
          const sse = sseOf(setA, s.a, s.b);
          return {
            x: [0, 10], y: yA, ...axA,
            segments: setA.map(p => ({ x1: p.x, y1: p.y, x2: p.x, y2: s.a + s.b * p.x })),
            curves: [{ fn: x => s.a + s.b * x, color: 0 }],
            points: [{ xs: setA.map(p => p.x), ys: setA.map(p => p.y), color: 1, r: 4 }],
            readout: md`Sum of squared vertical distances to your line: **${sse.toFixed(1)}**. Smallest possible: ${fA.sse.toFixed(1)}.`,
            out: { sse, best: fA.sse },
          };
        },
      },
    };
    const ownSolution = { b: S.round(fA.slope, 2), a: S.round(Math.round(fA.intercept / 0.05) * 0.05, 2) };

    // --- 4. Eight draggable points.
    const g2 = new E.RNG('f11-drag-4');
    const dragPts = Array.from({ length: 8 }, () => {
      const x = g2.unif(3, 7);
      return { x: S.round(x, 2), y: S.round(Math.min(8, Math.max(2, 5 + 0.45 * (x - 5) + g2.normal(0, 0.9))), 2) };
    });
    const drag0 = fit(dragPts);
    const iMove = S.argmax(dragPts.map(p => p.x));
    const dragSolved = dragPts.map((p, i) => (i === iMove ? { x: 9.5, y: 0.5 } : { ...p }));
    const dragWidget = {
      type: 'fnplot',
      params: {
        height: 360,
        points: dragPts,
        view: s => {
          const f = fit(s.points);
          const ok = Number.isFinite(f.r);
          return {
            x: [0, 10], y: [0, 10], xLabel: 'x', yLabel: 'y',
            segments: ok ? s.points.map(p => ({ x1: p.x, y1: p.y, x2: p.x, y2: f.intercept + f.slope * p.x })) : [],
            curves: ok ? [{ fn: x => f.intercept + f.slope * x, color: 1 }] : [],
            readout: ok ? md`**r = ${f.r.toFixed(2)}** · r² = ${f.r2.toFixed(2)} · least-squares line: y = ${f.intercept.toFixed(2)} ${f.slope < 0 ? '−' : '+'} ${Math.abs(f.slope).toFixed(2)} x` : md`Move the points apart to fit a line.`,
            out: { r: ok ? f.r : 0, slope: f.slope },
          };
        },
      },
    };

    // --- 5. Perfect dependence, zero correlation.
    const para = [1, 2, 3, 4, 5, 6, 7, 8, 9].map(x => ({ x, y: 1 + (x - 5) ** 2 / 2 }));
    const fPara = fit(para);
    const paraWidget = {
      type: 'fnplot',
      params: {
        height: 300, draggablePoints: false,
        view: () => ({
          x: [0, 10], y: [0, 10], xLabel: 'x', yLabel: 'y',
          curves: [{ fn: x => fPara.intercept + fPara.slope * x, color: 0, dash: true }],
          points: [{ xs: para.map(p => p.x), ys: para.map(p => p.y), color: 1, r: 5 }],
          readout: md`**r = ${Math.abs(fPara.r).toFixed(2)}**. The dashed least-squares line is flat.`,
          out: { r: fPara.r },
        }),
      },
    };

    const ex = { cov: 6, sx: 2, sy: 4 };
    const ex2 = { r: 0.5, sx: 2, sy: 6 };
    return {
      plantsWidget, lineWidget, nPos: prodPos.length, nA: setA.length,
      exR2: (ex.cov / (ex.sx * ex.sy)) ** 2, exSlopeW: (ex.cov / (ex.sx * ex.sy)) * ex.sy / ex.sx,
      fit, cloudWidget, threeWidget, ownWidget, dragWidget, paraWidget,
      target, sets, fits, fA, ownSolution, within, a0,
      flatSse: sseOf(setA, a0, 0),
      dragPts, drag0, dragSolved, dragSolvedR: fit(dragSolved).r, cloudCheck: [-0.9, 0, 0.35].map(r => fit(cloud(r)).r - r),
      fPara, paraR: Math.abs(S.round(fPara.r, 6)), blobR: Math.abs(S.round(fits.blob.r, 6)),
      ex, exR: ex.cov / (ex.sx * ex.sy), ex2, exSlope: ex2.r * ex2.sy / ex2.sx,
      r2: target * target, causalR: 0.6,
    };
  },

  claims: [
    // the slider cloud has exactly the requested correlation
    c => c.cloudCheck.every(d => Math.abs(d) < 1e-9),
    // three different pictures, one correlation
    c => ['A', 'B', 'C'].every(k => Math.abs(c.fits[k].r - c.target) < 1e-6),
    c => Math.abs(c.fits.blob.r) < 1e-9,
    c => c.sets.C[19].x < 10.2 && c.sets.C[19].x > 6,
    c => c.sets.B.every((p, i) => i === 0 || p.y >= c.sets.B[i - 1].y),
    // least squares: slope = r * sy / sx, and SSE = (1 - r^2) * SST
    c => Math.abs(c.fA.slope - c.fA.r * c.fA.sy / c.fA.sx) < 1e-9,
    c => Math.abs(c.fA.sse / c.fA.sst - (1 - c.fA.r2)) < 1e-9,
    c => Math.abs(c.fA.r2 - 0.49) < 1e-5,
    c => Math.abs(c.flatSse - c.fA.sst) < 0.01 * c.fA.sst,
    // the draggable set starts positive and one moved point flips the sign
    c => c.drag0.r > 0.25 && c.drag0.r < 0.75,
    c => c.dragSolvedR < -0.1,
    c => Math.abs(c.fPara.r) < 1e-12 && Math.abs(c.fPara.slope) < 1e-12,
    c => c.paraR === 0 && c.blobR === 0,
    c => c.exR === 0.75 && c.exSlope === 1.5,
    c => Math.abs(c.r2 - 0.49) < 1e-12,
    c => c.exSlopeW === 1.5 && c.exR2 === 0.5625,
    // most plants lie in the two quadrants that make the covariance positive
    c => c.nA === 20 && c.nPos > 0.6 * c.nA,
  ],

  steps: [
    {
      kind: 'read', phase: 'hook',
      title: 'Two measurements per item',
      body: c => md`
So far each item had one number. Often it has two. For ${c.nA} plants (simulated) you record the hours of light each gets per day and its growth in a month.

A **scatter plot** puts one measurement on each axis, one point per item. Here the points drift upwards: plants with more light tend to grow more, though not in step.

The usual one-number summary of "these go up together" is the **correlation coefficient** $r$, a number between $-1$ and $1$. For these plants $r = ${fmt(c.fA.r, 2)}$. Before seeing how it is computed, test your sense of what it measures.`,
      widget: c => c.plantsWidget(false),
    },
    {
      kind: 'predict', phase: 'hook',
      title: 'Which is strongest?',
      body: c => md`
Here are three datasets of 20 points each. Use the selector to inspect all three. Commit your prediction before revealing the fitted lines.

Dataset A is the plants, with $r = ${fmt(c.target, 2)}$. Which dataset has the **largest** correlation?`,
      widget: c => {
        const { type, params } = c.threeWidget;
        return { type, params: {
          ...params,
          controls: params.controls.filter(control => control.id === 'set'),
          view: ({set}) => ({
            ...params.view({set, show: false}),
            readout: md`Dataset ${set}. Compare the shape and the influence of individual points.`,
            out: {},
          }),
        }};
      },
      options: [
        { text: 'A, the noisy straight trend', why: md`A is the picture people have in mind for a correlation of this size, but it is not larger than in the others.` },
        { text: 'B, the smooth curve', misconception: 'r-any-relationship', why: md`In B, $y$ is completely determined by $x$, with no noise at all. But $r$ measures closeness to a *straight line*, and a curve is penalised for bending.` },
        { text: 'C, the cluster with one far point', why: md`The far point does create a large correlation on its own, but not a larger one than in A or B.` },
        { text: 'None: all three have the same correlation', correct: true, why: md`They were built that way.` },
      ],
      reveal: md`Check it yourself in the next step.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'Three pictures, one number',
      body: md`
The same three datasets. **Tick the box** to show each dataset's correlation and fitted line, and step through A, B and C.`,
      widget: c => c.threeWidget,
      goal: 'Tick the box and look at dataset C.',
      done: (c, w) => Boolean(w.show) && w.set === 'C',
      solution: { show: true, set: 'C' },
      feedback: {
        right: c => md`
All three have $r = ${fmt(c.target, 2)}$.

- **A** is a linear trend with noise.
- **B** has no noise at all: $y$ is an exact function of $x$. The relationship is stronger than $r$ suggests, because it is not a line.
- **C** has no trend among 19 of its points (their correlation is ${fmt(c.blobR, 2)}). One point creates all of it.

A correlation is a one-number summary of a picture. Always look at the picture.`,
      },
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'What the number tracks',
      body: md`
The slider sets the correlation of this cloud of 60 points. Move it slowly through its whole range and watch the shape of the cloud.

**Set $r$ to $-0.8$ or below.**`,
      widget: c => c.cloudWidget,
      goal: 'Bring the correlation down to −0.8 or lower.',
      done: (c, w) => w.r <= -0.8 + 1e-9,
      solution: { rho: -0.9 },
      feedback: {
        right: (c, w) => md`
At $r = ${fmt(w.r, 2)}$ the points hug a falling line. The **sign** of $r$ gives the direction of the trend. The **size** says how tightly the points follow a straight line: 0 is a shapeless cloud, and $\pm 1$ puts every point exactly on a line.

What $r$ does not give is the steepness of that line. Both axes here are standardised; in real units, the same $r$ can go with any slope.`,
      },
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'Which line is best?',
      body: md`
The plants again. To summarise the trend with a line you need a rule for which line is best. The usual rule: measure each point's **vertical** distance to the line (the grey segments), square it, and add them all up. Smaller is better.

The line starts flat, at the mean growth. **Adjust slope and intercept until your total is within 5% of the smallest possible.**`,
      widget: c => c.ownWidget,
      goal: 'Bring the sum of squared distances to within 5% of the smallest possible value.',
      done: (c, w) => w.sse <= c.within * w.best,
      solution: c => c.ownSolution,
      hints: [md`Raise the slope first, then lower the intercept so the line passes through the middle of the cloud again. Repeat.`, c => md`The best line has a slope near ${fmt(c.fA.slope, 1)}.`],
      feedback: {
        right: (c, w) => md`
You reached ${fmt(w.sse, 1)}; the minimum is ${fmt(c.fA.sse, 1)}. The flat line you started from had a total of ${fmt(c.flatSse, 1)}, so the best line removes ${pct(1 - c.fA.sse / c.fA.sst)} of it. Keep that percentage in mind.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'The Pearson correlation',
      body: c => md`
Start from the deviations: how far each point's $x$ is from the mean of $x$, and its $y$ from the mean of $y$. The **covariance** is the average product of the two deviations.

In the figure, points [[b:above both means or below both]] have a positive product and push the covariance up. Points [[a:above one mean and below the other]] pull it down. Here ${c.nPos} of ${c.nA} push up.

Covariance changes with the units. Dividing by both standard deviations removes them:

$$r = \frac{\text{cov}(x, y)}{s_x \, s_y}$$

This is the **Pearson correlation**: between $-1$ and $1$, and a measure of how closely the points follow a **straight line**.`,
      widget: c => c.plantsWidget(true),
    },
    {
      kind: 'read', phase: 'name',
      title: 'The least-squares line',
      body: c => md`
The line with the smallest sum of squared vertical distances is the [[a:least-squares line]]. The distances themselves are the **residuals**. You do not have to search for it:

$$\qa{\text{slope}} = r \, \frac{s_y}{s_x}$$

and the line passes through the [[c:point of means]] $(\bar{x}, \bar{y})$, which fixes the intercept.

In words: for one standard deviation of $x$, the line rises by $r$ standard deviations of $y$. Correlation is the slope after standardising both variables.

For the plants the line removes ${pct(1 - c.fA.sse / c.fA.sst)} of the squared distance left by a flat line, and $r^2 = ${fmt(c.target, 2)}^2 = ${fmt(c.fA.r2, 2)}$. That is no accident: **$r^2$ is the share of the variance of $y$ that the line accounts for.**`,
      widget: c => c.lineWidget,
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example: from summaries to a line',
      body: c => md`Two variables have a covariance of **${c.ex.cov}**. The standard deviation of $x$ is **${c.ex.sx}** and that of $y$ is **${c.ex.sy}**. Find the correlation, the slope of the least-squares line, and the share of the variance of $y$ the line accounts for.`,
      lines: [
        c => md`Correlation: $r = \text{cov} / (s_x s_y) = ${c.ex.cov} / (${c.ex.sx} \times ${c.ex.sy}) = ${fmt(c.exR, 2)}$.`,
        c => md`Slope: $r \, s_y / s_x = ${fmt(c.exR, 2)} \times ${c.ex.sy} / ${c.ex.sx} = ${fmt(c.exSlopeW, 1)}$ units of $y$ per unit of $x$.`,
        c => md`Share of variance: $r^2 = ${fmt(c.exR, 2)}^2 = ${fmt(c.exR2, 2)}$, a little over half. The rest stays in the residuals.`,
        c => md`If $y$ were recorded in units a thousand times smaller, the covariance and $s_y$ would both grow a thousandfold. The slope would grow a thousandfold too, and $r$ would stay ${fmt(c.exR, 2)}.`,
      ],
      ask: c => md`The slope is ${fmt(c.exSlopeW, 1)} but the correlation is ${fmt(c.exR, 2)}. Why are they different numbers?`,
      options: [
        { text: 'The slope is in units of y per unit of x and depends on both standard deviations; r is the slope after both variables are standardised', correct: true, why: md`Multiply $r$ by $s_y / s_x$ to return to real units. A modest correlation can go with a steep line when $y$ varies much more than $x$, and a high correlation with a shallow one.` },
        { text: 'They should be equal; the difference is rounding', misconception: 'r-is-slope', why: md`They are equal only when $s_x = s_y$, for example after standardising both variables. In general $r$ says how tightly the points follow a line, not how steep the line is.` },
        { text: 'The slope measures how tightly the points follow the line, and r measures how steep it is', misconception: 'r-is-slope', why: md`The other way round. The slope is the steepness in real units; $r$ is the tightness around a straight line (and its direction).` },
      ],
    },
    {
      kind: 'numeric', phase: 'practice', id: 'slope-from-r', support: true,
      title: 'Your turn: the slope',
      body: c => md`
Across a set of measurements, $x$ has a standard deviation of ${c.ex2.sx}, $y$ has a standard deviation of ${c.ex2.sy}, and their correlation is ${c.ex2.r}.

$$\text{slope} = r \, \frac{s_y}{s_x}$$

What is the slope of the least-squares line for predicting $y$ from $x$?`,
      answer: c => ({ value: c.exSlope, tol: 0.02 }),
      digits: 2,
      hints: [c => md`$${c.ex2.r} \times ${c.ex2.sy} / ${c.ex2.sx}$`],
      feedback: {
        right: c => md`$${c.ex2.r} \times ${c.ex2.sy} / ${c.ex2.sx} = ${fmt(c.exSlope, 1)}$: each extra unit of $x$ goes with ${fmt(c.exSlope, 1)} more units of $y$ on average.`,
        wrong: c => md`Multiply the correlation by the ratio of standard deviations, $y$ over $x$: $${c.ex2.r} \times ${c.ex2.sy} / ${c.ex2.sx}$.`,
      },
    },
    {
      kind: 'numeric', phase: 'practice', id: 'r-squared-share',
      title: 'How much does the line account for?',
      body: c => md`
A report gives a correlation of $r = ${fmt(c.target, 1)}$ between hours of sleep and a memory score, and calls it strong.

What share of the variance in the memory score does a straight line in hours of sleep account for?`,
      answer: c => ({ value: c.r2, tol: 0.006 }),
      digits: 2,
      hints: [md`The share of variance accounted for is not $r$ itself. What do you do to $r$?`, md`Square it.`],
      feedback: {
        right: c => md`$${fmt(c.target, 1)}^2 = ${fmt(c.r2, 2)}$: just under half. The other ${pct(1 - c.r2)} of the variance is left in the residuals. Squaring makes correlations look more modest: $r = 0.3$ accounts for ${pct(0.3 ** 2)}.`,
        wrong: c => md`Square the correlation: $${fmt(c.target, 1)} \times ${fmt(c.target, 1)}$. You can answer as a decimal or a percentage.`,
      },
    },
    {
      kind: 'interact', phase: 'practice', id: 'flip-correlation',
      title: 'One point',
      body: c => md`
These eight points have a positive correlation, $r = ${fmt(c.drag0.r, 2)}$. The line is their least-squares line, and it is refitted as you drag.

**Drag a single point to make the correlation negative.**`,
      widget: c => c.dragWidget,
      check: (c, w) => w.r < 0,
      solution: c => ({ points: c.dragSolved }),
      hints: [md`A point far from the others in $x$ has the most pull on the line.`, md`Take the rightmost point and drag it to the bottom-right corner.`],
      feedback: {
        right: (c, w) => md`
Now $r = ${fmt(w.r, 2)}$, from ${fmt(c.drag0.r, 2)}, by moving one point of eight. Squaring the distances gives far-away points a large say: the line swings towards them.

With few points, a correlation or a slope can rest on a single observation. Before trusting either, ask what happens if the most extreme point is left out.`,
        wrong: (c, w) => md`The correlation is still ${fmt(w.r, 2)}. Drag one point well outside the cluster, low on the right or high on the left.`,
      },
    },
    {
      kind: 'choice', phase: 'transfer', id: 'zero-r-parabola',
      title: 'A correlation of zero',
      body: c => md`
For these nine points the Pearson correlation is $r = ${fmt(c.paraR, 2)}$ and the least-squares line is flat.

What can you conclude?`,
      widget: c => c.paraWidget,
      options: [
        { text: 'x and y are unrelated', misconception: 'zero-r-unrelated', why: md`Look at the plot: knowing $x$ tells you $y$ exactly. They could hardly be more related.` },
        { text: 'There is no linear trend, but y depends strongly on x', correct: true, why: md`The left half falls and the right half rises, and the two cancel in the correlation. Zero correlation rules out a *linear trend*, not dependence. The same cancelling can hide a real cause: an influence that raises $y$ in some items and lowers it in others can leave $r$ near zero.` },
        { text: 'x has no causal effect on y', misconception: 'no-correlation-no-causation', why: md`Absence of correlation is not absence of causation. Here $y$ is an exact function of $x$; opposite effects in the two halves cancel in $r$.` },
      ],
      hints: [md`Correlation measures how well a straight line describes the points. Is a straight line the right description here?`],
    },
    {
      kind: 'choice', phase: 'transfer', id: 'shoe-size-reading',
      title: 'Shoes and reading',
      body: c => md`
Across the children of a primary school, shoe size and reading score have a correlation of $r = ${fmt(c.causalR, 1)}$: children with bigger feet tend to read better.

Which conclusion do the data support?`,
      options: [
        { text: 'Growing bigger feet improves reading', misconception: 'correlation-is-causation', why: md`A correlation cannot show that. Other explanations produce the same number, and here one is obvious.` },
        { text: 'Shoe size and reading score are associated; why is a separate question', correct: true, why: md`Older children have bigger feet *and* read better. Age drives both, with no effect of feet on reading. A variable like that is a **confounder**. Telling such stories apart takes a causal argument or an experiment, which is what the causal track is about.` },
        { text: 'Nothing: a correlation of this size is noise', why: md`Whether a correlation is distinguishable from noise depends on the number of children as well as on its size. This association is real; it is just not causal.` },
      ],
      hints: [md`Ask whether a third variable could move both.`],
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-correlation',
      title: 'From memory',
      body: md`Without looking back: what does the Pearson correlation measure, how do you get the slope of the least-squares line from it, what does $r^2$ tell you, and what are two things a correlation cannot tell you?`,
      model: md`
The Pearson correlation is the covariance divided by both standard deviations. It lies between $-1$ and $1$ and measures how closely the points follow a **straight line** (the sign gives the direction). The least-squares line minimises the sum of squared vertical distances; its slope is $r \, s_y / s_x$ and it passes through the point of means. $r^2$ is the share of the variance of $y$ the line accounts for.

A correlation does not tell you what the picture looks like (a curve or one extreme point can give the same $r$), and it does not show causation. A correlation of zero does not rule out dependence or causation either.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: c => md`
- The **Pearson correlation** $r$ is the covariance divided by both standard deviations. It lies between $-1$ and $1$ and measures how closely points follow a **straight line**.
- The same $r$ fits very different pictures: a noisy trend, an exact curve, one extreme point (all ${fmt(c.target, 2)} here). Plot the data.
- The **least-squares line** minimises the sum of squared vertical distances. Its slope is $r \, s_y / s_x$ and it passes through the means.
- $r^2$ is the share of the variance of $y$ the line accounts for.
- Correlation does not show causation, and zero correlation does not rule out dependence or causation.

Next: what happens to p-values when you run many tests at once. The modelling track later rebuilds the fitted line as a statistical model with uncertainty, and the causal track takes up what it would take to read a slope as an effect.`,
    },
  ],
};
