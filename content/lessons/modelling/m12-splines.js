import { md, fmt, pct } from '../../../app/runtime/md.js';

const DEGREES = ['line', 'quadratic', 'cubic'];
const KNOTS = [5, 15, 30];

export default {
  id: 'm12-splines',
  title: 'Polynomials and splines',
  track: 'modelling',
  minutes: 14,
  question: 'A straight line is the wrong shape for most data. How do you fit a curve with the same regression machinery, and what can go wrong when you do?',
  summary: 'Fit curves with the machinery of linear regression, explain why polynomials misbehave outside the data, and describe a spline as a weighted sum of local basis functions.',
  prereqs: ['m11-linear-regression'],
  sources: [{ book: 'sr', chapter: 4, section: '4.5' }, { note: '04b - Geocentric Models - Linear and Polynomial Regression' }],
  misconceptions: {
    'pattern-in-errors-is-noise': 'Treating a systematic pattern in the errors of a fit as random scatter',
    'linear-means-straight': 'Thinking a linear model can only draw straight lines',
    'every-weight-is-global': 'Assuming every coefficient of a fitted curve shapes the curve everywhere',
  },
  data: { d: 'rethinking/Howell1', cb: 'rethinking/cherry_blossoms' },

  setup({ data, E }) {
    const S = E.summary, lp = E.fit.lp;

    // ---- Polynomials: height on standardised weight, all ages. Least squares; the priors are irrelevant to the point.
    const W = data.d.map(r => r.weight), H = data.d.map(r => r.height);
    const mw = S.mean(W), sw = S.sd(W), ws = W.map(x => (x - mw) / sw);
    const wMax = S.max(W), wMin = S.min(W);
    const poly = [1, 2, 3].map(deg => {
      const cols = []; for (let k = 1; k <= deg; k++) cols.push(ws.map(x => x ** k));
      const f = E.fit.olsCols(cols, H);
      const pred = kg => { const z = (kg - mw) / sw; return f.beta.reduce((s, b, k) => s + b * z ** k, 0); };
      return { deg, beta: f.beta, sigma: f.sigma, pred, at80: pred(80), at100: pred(100), atMax: pred(wMax), residuals: f.residuals };
    });
    const meanRes = (lo, hi) => S.mean(poly[0].residuals.filter((_, i) => W[i] >= lo && W[i] < hi));
    const lineRes = { light: meanRes(0, 10), middle: meanRes(25, 45), heavy: meanRes(55, 100) };
    const peakKg = mw + sw * (-poly[1].beta[1] / (2 * poly[1].beta[2]));       // where the fitted parabola turns downwards

    // ---- B-splines: March temperature against year, complete cases on temperature.
    const cb = data.cb.filter(r => r.temp !== null && r.temp !== undefined);
    const yr = cb.map(r => r.year), T = cb.map(r => r.temp), n = T.length;
    // Cox-de Boor recursion: all basis functions of the given degree at x.
    const basis = (x, knots, deg) => {
      const lo = knots[0], hi = knots[knots.length - 1];
      const t = [...Array(deg).fill(lo), ...knots, ...Array(deg).fill(hi)];
      let B = Array.from({ length: t.length - 1 }, (_, i) => ((x >= t[i] && x < t[i + 1]) || (x === hi && t[i] < hi && t[i + 1] === hi) ? 1 : 0));
      for (let k = 1; k <= deg; k++) {
        const nx = [];
        for (let i = 0; i < t.length - 1 - k; i++) {
          const d1 = t[i + k] - t[i], d2 = t[i + k + 1] - t[i + 1];
          nx.push((d1 > 0 ? ((x - t[i]) / d1) * B[i] : 0) + (d2 > 0 ? ((t[i + k + 1] - x) / d2) * B[i + 1] : 0));
        }
        B = nx;
      }
      return B;
    };
    const quantileKnots = k => S.linspace(0, 1, k).map(p => S.quantile(yr, p));
    const grid = S.linspace(S.min(yr), S.max(yr), 240);
    // T ~ Normal(a + sum_k w_k B_k, sigma); a ~ Normal(6, 10); w_k ~ Normal(0, 1); sigma ~ Exponential(1).
    // The residual sum of squares is computed from X'X and X'y so that each evaluation is cheap.
    const splineFit = (nk, deg) => {
      const knots = quantileKnots(nk), X = yr.map(x => [1, ...basis(x, knots, deg)]), p = X[0].length;
      const A = Array.from({ length: p }, () => new Array(p).fill(0)), b = new Array(p).fill(0);
      let yy = 0;
      for (let i = 0; i < n; i++) { yy += T[i] ** 2; for (let j = 0; j < p; j++) { b[j] += X[i][j] * T[i]; for (let k = 0; k < p; k++) A[j][k] += X[i][j] * X[i][k]; } }
      const q = E.fit.quap(th => {
        const s = Math.exp(th[p]);
        let rss = yy;
        for (let j = 0; j < p; j++) { rss -= 2 * th[j] * b[j]; for (let k = 0; k < p; k++) rss += th[j] * A[j][k] * th[k]; }
        let v = -n * Math.log(s) - rss / (2 * s * s) + lp.normal(th[0], 6, 10) + lp.exponential(s, 1);
        for (let j = 1; j < p; j++) v += lp.normal(th[j], 0, 1);
        return v;
      }, [6, ...new Array(p - 1).fill(0), 0]);
      const theta = q.mode.slice(0, p), mu = x => { const B = basis(x, knots, deg); return theta[0] + B.reduce((s, v, k) => s + v * theta[k + 1], 0); };
      const res = yr.map((x, i) => T[i] - mu(x));
      // 97% interval for the mean (the width the book uses for this figure): mu is linear in the coefficients, so under the
      // quadratic approximation it is normal with variance b' Cov b, where b = (1, B_1(x), ..., B_K(x)).
      const curve = grid.map(mu), sdMu = grid.map(x => { const v = [1, ...basis(x, knots, deg)]; let s2 = 0; for (let j = 0; j < p; j++) for (let k = 0; k < p; k++) s2 += v[j] * q.cov[j][k] * v[k]; return Math.sqrt(s2); });
      return { nk, deg, nBasis: p - 1, knots, sigma: Math.exp(q.mode[p]), rmse: Math.sqrt(S.mean(res.map(r => r * r))), curve,
        lo: curve.map((v, i) => v - z97 * sdMu[i]), hi: curve.map((v, i) => v + z97 * sdMu[i]), maxBand: 2 * z97 * Math.max(...sdMu), meanBand: 2 * z97 * S.mean(sdMu) };
    };
    const z97 = E.dist.normal(0, 1).quantile(0.985);
    const cubic = Object.fromEntries(KNOTS.map(k => [k, splineFit(k, 3)]));
    const midYear = 1400, activeCubic = basis(midYear, cubic[15].knots, 3).filter(v => v > 1e-12).length;

    // The hand-driven spline: degree 1 ("tents"), 7 knots, intercept fixed at the mean temperature.
    const tKnots = quantileKnots(7).map(Math.round), a0 = S.mean(T);
    const B1 = yr.map(x => basis(x, tKnots, 1));
    const rmseOf = w => { let s = 0; for (let i = 0; i < n; i++) { let m = a0; for (let k = 0; k < 7; k++) m += w[k] * B1[i][k]; s += (T[i] - m) ** 2; } return Math.sqrt(s / n); };
    const bestW = E.fit.ols(B1, T.map(t => t - a0)).beta;
    const rmse0 = rmseOf(new Array(7).fill(0)), rmseBest = rmseOf(bestW);
    const target = rmseBest + 0.25 * (rmse0 - rmseBest);
    const thin = cb.filter((_, i) => i % 2 === 0);
    // Worked example and supported practice: the tent spline with its best weights, rounded as shown to the learner.
    const r2 = v => Math.round(v * 100) / 100;
    const hand = (i, share) => {      // a point `share` of the way from knot i to knot i + 1
      const wA = r2(bestW[i]), wB = r2(bestW[i + 1]), mean = r2(a0), bA = 1 - share, bB = share;
      const x = tKnots[i] + share * (tKnots[i + 1] - tKnots[i]);
      let exact = a0; basis(x, tKnots, 1).forEach((v, k) => { exact += v * bestW[k]; });
      return { kA: tKnots[i], kB: tKnots[i + 1], wA, wB, bA, bB, mean, tA: wA * bA, tB: wB * bB, mu: mean + wA * bA + wB * bB, exact };
    };
    const ex = hand(2, 0.25), pr = hand(4, 0.75);
    // Transfer: correct one century of the record by +1 degree and refit two curves by least squares:
    // a degree-6 polynomial in standardised year, and a cubic B-spline with 15 knots.
    const local = (() => {
      const lo = 1500, hi = 1600, shift = 1, far = 300, deg = 6, nk = 15;
      const T2 = T.map((t, i) => (yr[i] >= lo && yr[i] <= hi ? t + shift : t));
      const my = S.mean(yr), sy = S.sd(yr), zs = yr.map(x => (x - my) / sy), knots = quantileKnots(nk);
      const XS = yr.map(x => basis(x, knots, 3));
      const fitS = y => { const b = E.fit.ols(XS, y).beta; return x => basis(x, knots, 3).reduce((s, v, k) => s + v * b[k], 0); };
      const cols = []; for (let k = 1; k <= deg; k++) cols.push(zs.map(v => v ** k));
      const fitP = y => { const b = E.fit.olsCols(cols, y).beta; return x => { const v = (x - my) / sy; return b.reduce((s, bb, k) => s + bb * v ** k, 0); }; };
      const s1 = fitS(T), s2 = fitS(T2), p1 = fitP(T), p2 = fitP(T2);
      const inside = grid.filter(x => x >= lo && x <= hi), away = grid.filter(x => x < lo - far || x > hi + far);
      const change = (f1, f2, pts) => Math.max(...pts.map(x => Math.abs(f2(x) - f1(x))));
      return { lo, hi, shift, far, deg, nk, nYears: yr.filter(x => x >= lo && x <= hi).length,
        splineIn: change(s1, s2, inside), splineFar: change(s1, s2, away), polyIn: change(p1, p2, inside), polyFar: change(p1, p2, away) };
    })();
    return {
      nAll: data.d.length, W, H, mw, sw, wMin, wMax, poly, lineRes, peakKg,
      nT: n, yr, T, thinX: thin.map(r => r.year), thinY: thin.map(r => r.temp), grid, cubic, activeCubic, midYear,
      tKnots, a0, rmseOf, bestW, rmse0, rmseBest, target, sdT: S.sd(T), tMin: S.min(T), tMax: S.max(T),
      active1: basis(midYear, tKnots, 1).filter(v => v > 1e-12).length,
      ex, pr, local, y0: S.min(yr), y1: S.max(yr),
    };
  },

  claims: [
    c => c.nAll === 544 && c.nT === 1124,
    c => c.lineRes.light < -3 && c.lineRes.middle > 3 && c.lineRes.heavy < -3,           // the line is too high at both ends, too low in the middle
    c => c.poly[0].sigma > c.poly[1].sigma && c.poly[1].sigma > c.poly[2].sigma,
    c => c.peakKg > 50 && c.peakKg < c.wMax,                                             // the parabola turns down among the heaviest people in the sample
    c => c.poly[1].at80 < c.poly[1].atMax - 10,                                          // so it predicts that an 80 kg person is much shorter
    c => c.poly[2].at100 > 300 && c.poly[1].at100 < 100,                                 // and at 100 kg the two curves are absurd in opposite directions
    c => c.cubic[15].nBasis === 17 && c.activeCubic === 4 && c.active1 === 2,
    c => c.cubic[5].sigma > c.cubic[15].sigma && c.cubic[15].sigma > c.cubic[30].sigma,
    c => KNOTS.every(k => Math.abs(c.cubic[k].rmse - c.cubic[k].sigma) < 0.02),          // sigma agrees with the residuals of the fitted curve
    c => KNOTS.every(k => Math.min(...c.cubic[k].curve) > c.tMin - 0.3 && Math.max(...c.cubic[k].curve) < c.tMax + 0.3),
    c => c.rmseBest < c.target && c.target < c.rmse0 && c.rmseOf(c.bestW) < c.target,
    c => Math.abs(c.ex.mu - c.ex.exact) < 0.01 && Math.abs(c.pr.mu - c.pr.exact) < 0.01,   // the hand calculation matches the fitted tent spline
    c => KNOTS.every(k => c.cubic[k].meanBand > 0.05 && c.cubic[k].maxBand < 2) && c.cubic[30].meanBand > c.cubic[5].meanBand,
    c => c.local.splineIn > 0.8 && c.local.splineFar < 0.06,                              // the spline absorbs the correction where it happened
    c => c.local.polyIn < 0.5 && c.local.polyFar > 4 * c.local.splineFar,                 // the polynomial spreads it along the whole curve
  ],

  steps: [
    {
      kind: 'predict', phase: 'hook',
      title: 'When a line is the wrong shape',
      body: c => md`
The Howell data hold height and weight for ${c.nAll} people, children included. Here they all are: height against weight.

Suppose you fit a straight line to all of them. Where will the line be wrong?`,
      widget: c => ({
        type: 'fnplot',
        params: {
          height: 260,
          view: () => ({ x: [0, 66], y: [50, 185], xLabel: 'weight (kg)', yLabel: 'height (cm)', points: [{ xs: c.W, ys: c.H, color: 1, r: 2.4, opacity: 0.6 }] }),
        },
      }),
      options: [
        { text: 'Too high for the lightest and the heaviest people, too low in between', correct: true, why: md`The cloud bends: steep for children, flatter for adults. A line cannot bend, so it cuts through the bend.` },
        { text: 'Too low for the lightest and the heaviest people, too high in between', why: md`That would fit a cloud that curves the other way, getting steeper as weight increases.` },
        { text: 'It will be about right everywhere, only less precise', misconception: 'pattern-in-errors-is-noise', why: md`The errors are not random scatter here. They have a pattern that depends on weight.` },
      ],
      reveal: md`Next you fit the line, and two curves, and look at each inside and outside the data.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'Fit, then look beyond the data',
      body: c => md`
The regression can draw a curve if you add powers of the predictor. A **quadratic** mean is $\alpha + \beta_1 x + \beta_2 x^2$, and a **cubic** adds $\beta_3 x^3$. Here $x$ is weight, standardised (mean subtracted, divided by its standard deviation) so that the powers stay small.

The readout gives the **residual SD**: the typical distance between the people and the curve. The heaviest person weighs ${fmt(c.wMax, 0)} kg.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          controls: [
            { id: 'shape', label: 'mean', options: DEGREES, value: DEGREES[0] },
            { id: 'extend', label: 'extend to 100 kg', type: 'toggle', value: false },
          ],
          height: 310,
          view: s => {
            const k = DEGREES.indexOf(s.shape), p = c.poly[k], hi = s.extend ? 100 : 66;
            return {
              x: [0, hi], y: s.extend ? [0, 400] : [50, 185], xLabel: 'weight (kg)', yLabel: 'height (cm)',
              points: [{ xs: c.W, ys: c.H, color: 1, r: 2.2, opacity: 0.5 }],
              curves: [{ fn: p.pred, color: 0, width: 2.5 }],
              vlines: s.extend ? [{ x: c.wMax, dash: true, label: 'heaviest person', anchor: 'end' }] : [],
              legend: [{ label: `the ${c.nAll} people`, color: 1, kind: 'dot' }, { label: `fitted mean: ${s.shape}`, color: 0 }],
              readout: md`**${s.shape}**: residual SD ${fmt(p.sigma, 2)} cm. Predicted mean height at 80 kg: **${fmt(p.at80, 0)} cm**, at 100 kg: **${fmt(p.at100, 0)} cm**.`,
              out: { k },
            };
          },
        },
      }),
      goal: 'Find the shape with the smallest residual SD, then extend the view to 100 kg.',
      done: (c, w) => w.k === 2 && w.extend,
      solution: () => ({ shape: DEGREES[2], extend: true }),
      feedback: {
        right: c => md`
The line is on average ${fmt(-c.lineRes.light, 1)} cm too high for people under 10 kg, ${fmt(c.lineRes.middle, 1)} cm too low between 25 and 45 kg, and ${fmt(-c.lineRes.heavy, 1)} cm too high above 55 kg. When the errors have a shape, the mean has the wrong shape. The curves fix that: the residual SD falls from ${fmt(c.poly[0].sigma, 1)} cm (line) to ${fmt(c.poly[1].sigma, 1)} (quadratic) and ${fmt(c.poly[2].sigma, 1)} (cubic).

Outside the data the curves part company. At 100 kg the cubic predicts a mean height of ${fmt(c.poly[2].at100, 0)} cm, while the quadratic turns over at about ${fmt(c.peakKg, 0)} kg and predicts ${fmt(c.poly[1].at100, 0)} cm.`,
      },
    },
    {
      kind: 'read', phase: 'explore',
      title: 'Splines: local pieces',
      body: c => md`
A polynomial has a second weakness: every coefficient changes the curve **everywhere**. To follow one local wiggle it has to contort the whole curve.

A **B-spline** builds the curve differently. Pick some points along the predictor called **knots**. Invent one synthetic predictor per knot, a **basis function** $B_k$, which is non-zero only near its knot. The mean is the intercept plus a weighted sum of them, with one **weight** $w_k$ each.

The simplest basis functions are "tents": each rises in a straight line from zero at the previous knot to one at its own knot, and falls back to zero at the next.

The example is ${c.nT} years of reconstructed March temperature in Japan, from ${c.y0} to ${c.y1} (years without a value are left out): far too wiggly for a low-order polynomial.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'Set the weights by hand',
      body: c => md`
Dots: March temperature by year (every second year shown). The seven handles sit on the knots. Dragging one up or down changes that knot's weight. Dashed tents are the weighted basis functions, and the solid line is their sum, added to the mean temperature.

All weights start at zero, a flat line, with a residual SD of ${fmt(c.rmse0, 3)} °C.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          handles: c.tKnots.map((k, i) => ({ id: `w${i}`, axis: 'xy', value: [k, c.a0], clampX: [k, k], clampY: [4.6, 8.4] })),
          height: 330, xTickFormat: t => String(t),
          view: s => {
            const w = c.tKnots.map((_, i) => s[`w${i}`][1] - c.a0), rmse = c.rmseOf(w);
            const tents = c.tKnots.map((k, i) => ({ x: [c.tKnots[Math.max(0, i - 1)], k, c.tKnots[Math.min(6, i + 1)]], y: [i === 0 ? c.a0 + w[0] : c.a0, c.a0 + w[i], i === 6 ? c.a0 + w[6] : c.a0], color: 2, width: 1, dash: '3 3', opacity: 0.8 }));
            return {
              x: [c.tKnots[0] - 15, c.tKnots[6] + 15], y: [4.5, 8.5], xLabel: 'year', yLabel: 'March temperature (°C)',
              points: [{ xs: c.thinX, ys: c.thinY, color: 1, r: 1.8, opacity: 0.45, ring: false }],
              curves: [...tents, { x: c.tKnots, y: w.map(v => c.a0 + v), color: 0, width: 2.6 }],
              legend: [{ label: 'March temperature', color: 1, kind: 'dot' }, { label: 'weighted basis functions', color: 2, dash: true }, { label: 'their sum, added to the mean', color: 0 }],
              readout: md`Residual SD **${rmse.toFixed(5)} °C** (${rmse < c.target ? 'below target' : 'at or above target'}). The flat line gives ${fmt(c.rmse0, 3)} °C and the best fit with seven knots gives ${fmt(c.rmseBest, 3)} °C.`,
              out: { rmse },
            };
          },
        },
      }),
      goal: c => `Drag the handles until the residual SD is below ${c.target.toFixed(5)} °C (rounded target).`,
      done: (c, w) => w.rmse < c.target, explainAfterGoal: true,
      solution: c => Object.fromEntries(c.tKnots.map((k, i) => [`w${i}`, [k, c.a0 + c.bestW[i]]])),
      feedback: {
        right: (c, w) => md`
The current residual SD is **${w.rmse.toFixed(5)} °C**. The best seven weights give ${c.rmseBest.toFixed(5)} °C. Regression searches for the weights that bring the curve closest to the data.

You could do it almost one handle at a time, because each weight only moves the curve between its two neighbouring knots. The coefficients of a polynomial cannot be set that way.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'Linear models that draw curves',
      body: md`
Both kinds of curve are still **linear models**: the mean is a sum of terms, each a parameter times a known quantity. For a polynomial the known quantities are $x$, $x^2$, $x^3$. For a spline they are the basis functions:

$$\qa{\mu_i} = \alpha + \sum_k \qc{w_k\, B_k(x_i)}$$

In the figure, each dashed tent is one [[c:weighted basis function]], and the solid line is [[a:their sum]]. "Linear" refers to how the parameters enter, not to the shape drawn.

The difference is reach. A **polynomial** coefficient multiplies a power of $x$ that is non-zero everywhere, so it shapes the whole curve, and beyond the data the highest power takes over. A **B-spline** weight multiplies a function that is zero away from its knot, so it shapes one stretch.`,
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example: a spline value by hand',
      body: c => md`
The tent spline for March temperature has an intercept of ${fmt(c.ex.mean, 2)} °C (the mean temperature) and seven weights. Two of its knots are at the years ${c.ex.kA} and ${c.ex.kB}, with weights ${fmt(c.ex.wA, 2)} and ${fmt(c.ex.wB, 2)}.

Find the fitted mean temperature a quarter of the way from ${c.ex.kA} to ${c.ex.kB}.`,
      lines: [
        c => md`Only two tents are non-zero between these knots: the one peaking at ${c.ex.kA} and the one peaking at ${c.ex.kB}. The other five are exactly zero there.`,
        c => md`A tent falls in a straight line from 1 at its own knot to 0 at the next. A quarter of the way along, the tent of ${c.ex.kA} has fallen to ${c.ex.bA} and the tent of ${c.ex.kB} has risen to ${c.ex.bB}.`,
        c => md`Weight each: $${fmt(c.ex.wA, 2)} \times ${c.ex.bA} = ${fmt(c.ex.tA, 3)}$ and $${fmt(c.ex.wB, 2)} \times ${c.ex.bB} = ${fmt(c.ex.tB, 3)}$.`,
        c => md`Add the intercept: $\mu = ${fmt(c.ex.mean, 2)} + (${fmt(c.ex.tA, 3)}) + ${fmt(c.ex.tB, 3)} \approx ${fmt(c.ex.mu, 2)}$ °C.`,
      ],
      ask: md`The model has seven weights. Why do only two of them appear in this calculation?`,
      options: [
        { text: 'Each basis function is zero away from its own knot, so at any one year only the nearest ones contribute', correct: true, why: md`That is what "local" means. Changing any of the other five weights would leave the curve at this year exactly where it is.` },
        { text: 'The other five weights were estimated to be zero', misconception: 'slip', why: md`The other weights are not zero. Their basis functions are zero at this year, so they are multiplied by nothing.` },
        { text: 'All seven contribute, and the other five are left out as an approximation', misconception: 'every-weight-is-global', why: md`Nothing is approximated. That every coefficient matters everywhere is true of a polynomial, and it is exactly what a spline avoids.` },
      ],
    },
    {
      kind: 'numeric', phase: 'practice', id: 'tent-spline-by-hand', support: true,
      title: 'Your turn',
      body: c => md`
A spline built from "tent" basis functions has an intercept of ${fmt(c.pr.mean, 2)} °C. Two neighbouring knots are at the years ${c.pr.kA} and ${c.pr.kB}, with weights ${fmt(c.pr.wA, 2)} and ${fmt(c.pr.wB, 2)}.

Three quarters of the way from ${c.pr.kA} to ${c.pr.kB}, the tent of ${c.pr.kA} is at ${c.pr.bA} and the tent of ${c.pr.kB} is at ${c.pr.bB}. All other tents are zero there.

$$\mu = \alpha + \sum_k w_k\, B_k$$

What is the fitted mean temperature at that point, in °C?`,
      unit: '°C',
      answer: c => ({ value: c.pr.mu, tol: 0.02 }),
      digits: 2,
      hints: [c => md`Two terms and the intercept: $${fmt(c.pr.mean, 2)} + (${fmt(c.pr.wA, 2)}) \times ${c.pr.bA} + (${fmt(c.pr.wB, 2)}) \times ${c.pr.bB}$.`],
      feedback: {
        right: c => md`$${fmt(c.pr.mean, 2)} + (${fmt(c.pr.tA, 3)}) + (${fmt(c.pr.tB, 3)}) \approx ${fmt(c.pr.mu, 2)}$ °C. Two weights and the intercept decide the curve here, whatever the other five weights are.`,
        wrong: c => md`Multiply each weight by the height of its tent and add the intercept: $${fmt(c.pr.mean, 2)} + (${fmt(c.pr.wA, 2)}) \times ${c.pr.bA} + (${fmt(c.pr.wB, 2)}) \times ${c.pr.bB}$.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'why-still-linear',
      body: md`
The model $\mu_i = \alpha + \beta_1 x_i + \beta_2 x_i^2$ draws a parabola, yet it is still called a **linear model**. Why?`,
      options: [
        { text: 'Because the mean is a sum of terms, each a parameter times a known quantity', correct: true, why: md`"Linear" refers to the parameters. $x_i^2$ is just another column of known numbers, and $\beta_2$ multiplies it. No parameter is squared or multiplied by another parameter.` },
        { text: 'It should not be: a linear model can only draw a straight line', misconception: 'linear-means-straight', why: md`The name describes how the parameters enter the formula for the mean, not the shape of the curve. Splines and polynomials are both fitted with the machinery of linear regression.` },
        { text: 'Because a parabola is nearly straight over a short range', why: md`That may be true, but it is not what the term means. The curve can bend as much as the data ask.` },
        { text: 'Because it is only an approximation to the true model', why: md`Every model is an approximation. "Linear" describes how the parameters enter the formula for the mean.` },
      ],
      hints: [md`Look at how $\beta_1$ and $\beta_2$ appear in the formula, not at how $x$ appears.`],
    },
    {
      kind: 'numeric', phase: 'practice', id: 'cubic-basis-overlap',
      body: c => md`
Smooth splines use curved basis functions instead of tents. A B-spline of degree $d$ has $d + 1$ basis functions that are non-zero at any one position: 2 for tents (degree 1).

A **cubic** B-spline (degree 3) with 15 knots has ${c.cubic[15].nBasis} basis functions. At the year ${c.midYear}, how many of the ${c.cubic[15].nBasis} are non-zero?`,
      answer: c => ({ value: c.activeCubic, tol: 0 }),
      digits: 0,
      hints: [md`The degree is 3. Add one.`],
      feedback: {
        right: c => md`${c.activeCubic}. So even with ${c.cubic[15].nBasis} weights in the model, the curve at any one year depends on only ${c.activeCubic} of them. The pieces overlap more than tents do, which is what makes the curve smooth, but each weight still acts locally.`,
        wrong: c => md`Degree + 1 = ${c.activeCubic} basis functions overlap at any point. The other ${c.cubic[15].nBasis - c.activeCubic} are exactly zero there.`,
      },
    },
    {
      kind: 'interact', phase: 'practice', id: 'knots-and-sigma',
      title: 'How wiggly?',
      body: c => md`
${c.nT} years of March temperature in Japan, with a cubic B-spline whose weights are estimated: priors $w_k \sim \text{Normal}(0, 1)$, fitted by quadratic approximation, knots at evenly spaced quantiles of the years. The band is the 97% interval for the mean.

$\sigma$ is the estimated spread of the temperatures around the curve. **Choose the number of knots that gives the smallest $\sigma$.**`,
      widget: c => ({
        type: 'fnplot',
        params: {
          controls: [{ id: 'knots', label: 'knots', options: KNOTS, value: 5 }],
          height: 310, xTickFormat: t => String(t),
          view: s => {
            const f = c.cubic[s.knots];
            return {
              x: [c.grid[0] - 15, c.grid[c.grid.length - 1] + 15], y: [4.5, 8.4], xLabel: 'year', yLabel: 'March temperature (°C)',
              points: [{ xs: c.thinX, ys: c.thinY, color: 1, r: 1.8, opacity: 0.45, ring: false }],
              curves: [{ x: c.grid, y: f.curve, color: 0, width: 2.4, band: { lo: f.lo, hi: f.hi, opacity: 0.35 } }],
              legend: [{ label: 'March temperature (every second year)', color: 1, kind: 'dot' }, { label: 'cubic B-spline: posterior mean', color: 0 }, { label: '97% interval for the mean', color: 0, kind: 'box' }],
              readout: md`**${s.knots} knots**, ${f.nBasis} weights. Estimated $\sigma$ = **${fmt(f.sigma, 3)} °C**.`,
              out: { sigma: f.sigma },
            };
          },
        },
      }),
      check: (c, w) => (w.knots === 30 ? true : { ok: false, msg: md`With ${w.knots} knots $\sigma$ is ${fmt(w.sigma, 3)} °C. Another setting gives a smaller value.` }),
      solution: () => ({ knots: 30 }),
      hints: [md`Try each setting and read $\sigma$ under the plot.`, md`More knots let the curve follow the dots more closely.`],
      feedback: {
        right: c => md`
From 5 to 15 to 30 knots, $\sigma$ falls from ${fmt(c.cubic[5].sigma, 2)} to ${fmt(c.cubic[15].sigma, 2)} to ${fmt(c.cubic[30].sigma, 2)} °C. More knots follow this sample more closely.

That is not the same as being a better model. At some point the curve starts tracing noise that would not repeat in new data. How to choose the amount of flexibility is the subject of the lessons on overfitting.`,
        wrong: md`Compare $\sigma$ for the three settings.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'polynomial-extrapolation',
      body: c => md`
Fitted to ${c.nAll} people weighing ${fmt(c.wMin, 0)} to ${fmt(c.wMax, 0)} kg, a quadratic model of height has a residual SD of ${fmt(c.poly[1].sigma, 1)} cm and a cubic ${fmt(c.poly[2].sigma, 1)} cm. For a person of 100 kg the quadratic predicts ${fmt(c.poly[1].at100, 0)} cm and the cubic ${fmt(c.poly[2].at100, 0)} cm.

What should you conclude?`,
      options: [
        { text: 'Neither prediction deserves trust: a polynomial describes the data range and says nothing reliable beyond it', correct: true, why: md`The coefficients were chosen to fit the bend inside the data. Beyond it, the highest power takes over and sends the curve up or down without limit. Neither curve encodes any knowledge of how bodies grow.` },
        { text: 'The cubic prediction is the better one, because the cubic fits more closely', misconception: 'better-fit-is-better-model', why: md`A closer fit inside the data is no guarantee outside it. Here the closer-fitting curve gives a mean height of nearly four metres.` },
        { text: 'The truth is probably near the average of the two', why: md`Two unreliable extrapolations do not average into a reliable one.` },
      ],
      hints: [md`Ask what information either curve has about people heavier than anyone in the sample.`],
    },
    {
      kind: 'choice', phase: 'transfer', id: 'local-correction',
      title: 'A correction in one century',
      body: c => md`
A record of March temperature covers the years ${c.y0} to ${c.y1}. The ${c.local.nYears} values for ${c.local.lo} to ${c.local.hi} turn out to be ${c.local.shift} °C too low and are corrected. Two curves are refitted by least squares: a polynomial of degree ${c.local.deg}, and a cubic B-spline with ${c.local.nk} knots.

How do the two fitted curves respond?`,
      options: c => [
        { text: 'The spline moves up by about the full correction inside that century and hardly anywhere else. The polynomial moves less there and shifts along the whole record', correct: true, why: md`Computed on this record: inside the corrected century the spline rises by up to ${fmt(c.local.splineIn, 2)} °C and the polynomial by up to ${fmt(c.local.polyIn, 2)}. More than ${c.local.far} years away, the spline changes by at most ${fmt(c.local.splineFar, 2)} °C and the polynomial by up to ${fmt(c.local.polyFar, 2)}. Spline weights act near their knots. Polynomial coefficients act everywhere, so a local change in the data is spread along the curve.` },
        { text: 'Both change along the whole record: every coefficient of a fitted curve depends on all the data', misconception: 'every-weight-is-global', why: md`True of the polynomial. A spline weight multiplies a basis function that is zero away from its knot, so data far from that knot barely inform it.` },
        { text: `The polynomial follows the correction more closely, because its ${c.local.deg + 1} coefficients are easier to adjust than the ${c.cubic[15].nBasis} weights of the spline`, why: md`It is the other way round. The polynomial cannot bend in one century without bending elsewhere, so it follows the correction only partly.` },
        { text: 'Neither curve changes outside the corrected century, because the data there are unchanged', misconception: 'slip', why: md`The polynomial does change there: its coefficients are shared by the whole curve.` },
      ],
      hints: [md`Which kind of coefficient multiplies something that is zero over most of the record?`],
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-polynomials-splines',
      title: 'From memory',
      body: md`Without looking back: why are polynomial and spline regressions still "linear models", what is the main weakness of a polynomial, and how does a B-spline avoid it?`,
      model: md`
Both write the mean as a sum of parameters times known quantities (powers of $x$, or basis functions), so the parameters enter linearly even though the curve bends.

A polynomial is global: every coefficient shapes the whole curve, and beyond the data the highest power sends it off without limit, so it must not be extrapolated. A B-spline is local: each basis function is non-zero only near its knot, so each weight shapes one stretch of the curve. More knots fit the sample more closely, which is not the same as a better model.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: md`
- When the errors of a line have a pattern, the mean has the wrong shape. Polynomial terms and splines fix this inside ordinary linear regression.
- A model is **linear** when the mean is a sum of parameters times known quantities. The curve it draws need not be straight.
- **Polynomials** are global: each coefficient moves the whole curve, and beyond the data the curve heads off without limit. Do not extrapolate them.
- **B-splines** are local: the curve is a weighted sum of basis functions, each non-zero only near its knot, so each weight shapes one stretch.
- A table of weights or polynomial coefficients is unreadable on its own. Plot the curve.
- Neither kind of curve explains anything. They describe a shape, and more flexibility fits the sample more closely, which is not the same as better.

Next: models with more than one predictor, and what a coefficient means once other variables are in the model.`,
    },
  ],
};
