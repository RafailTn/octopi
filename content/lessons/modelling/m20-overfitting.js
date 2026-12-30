import { md, fmt } from '../../../app/runtime/md.js';

export default {
  id: 'm20-overfitting',
  title: 'Overfitting: in-sample and out-of-sample',
  track: 'modelling',
  minutes: 13,
  question: 'A model with more parameters always fits your data better. Why is that not a reason to prefer it, and what should you look at instead?',
  summary: 'Show why fit to the sample always improves with more parameters, tell an underfit model from an overfit one by how it reacts to losing one observation, and judge models by their error on observations they were not fitted to.',
  prereqs: ['m12-splines'],
  sources: [
    { book: 'sr', chapter: 7, section: '7.1' },
    { book: 'mml', chapter: 8, section: '8.2' },
    { note: '07a - Ulysses Compass - Overfitting and Regularization' },
  ],
  misconceptions: {
    'fit-knows-truth': 'Thinking in-sample fit improves only when the added term reflects something real',
    'simpler-always-better': 'Thinking the simpler model always predicts better',
    'r2-detects-overfit': 'Thinking a high in-sample fit can by itself reveal overfitting',
    'overfit-is-stable': 'Mixing up the symptoms of underfitting and overfitting',
  },

  setup({ E }) {
    const S = E.summary;
    // Seven hominin species: average brain volume (cc) and body mass (kg), as listed in the book (section 7.1).
    const species = ['afarensis', 'africanus', 'habilis', 'boisei', 'rudolfensis', 'ergaster', 'sapiens'];
    const brain = [438, 452, 612, 521, 752, 871, 1350];
    const mass = [37.0, 35.5, 34.5, 41.5, 55.5, 61.0, 53.5];
    const n = brain.length;
    const mMean = S.mean(mass), mSd = S.sd(mass), bMax = S.max(brain);
    const z = m => (m - mMean) / mSd;

    // Least-squares polynomial of a given degree in standardised mass; predictions returned in cc.
    const polyfit = (ms, bs, deg) => {
      const X = ms.map(m => Array.from({ length: deg + 1 }, (_, k) => z(m) ** k));
      const y = bs.map(b => b / bMax);
      let beta;
      if (X.length === deg + 1) beta = E.linalg.solve(X, y);                       // as many parameters as points: exact
      else {
        const Xt = E.linalg.transpose(X);
        beta = E.linalg.solve(E.linalg.matmul(Xt, X), E.linalg.matvec(Xt, y));
      }
      return m => bMax * beta.reduce((s, c, k) => s + c * z(m) ** k, 0);
    };
    const ssTot = S.sum(brain.map(b => (b - S.mean(brain)) ** 2));
    const r2of = f => 1 - S.sum(brain.map((b, i) => (b - f(mass[i])) ** 2)) / ssTot;
    const rmse = errs => Math.sqrt(S.mean(errs.map(e => e * e)));

    const full = [0, 1, 2, 3, 4, 5, 6].map(d => polyfit(mass, brain, d));
    const r2 = full.map(r2of);
    const inErr = full.map(f => brain.map((b, i) => b - f(mass[i])));
    const inRmse = inErr.map(rmse);

    // The degree-6 curve between the data points.
    const grid = S.linspace(34.5, 61, 266);
    const minIdx = S.argmin(grid.map(full[6]));
    const dip = { mass: grid[minIdx], brain: full[6](grid[minIdx]) };

    // Leave one species out, refit, predict it (degrees 0 to 5; degree 6 needs all seven points).
    const without = (arr, i) => arr.filter((_, j) => j !== i);
    const dropFits = [0, 1, 2, 3, 4, 5].map(d => species.map((_, i) => polyfit(without(mass, i), without(brain, i), d)));
    const looErr = dropFits.map(fs => fs.map((f, i) => brain[i] - f(mass[i])));
    const looRmse = looErr.map(rmse);
    const bestLoo = S.argmin(looRmse);
    // Largest change of the fitted curve, anywhere in the observed mass range, when species i is dropped.
    const shift = dropFits.map((fs, d) => fs.map(f => S.max(grid.map(m => Math.abs(f(m) - full[d](m))))));
    const maxShift = shift.map(row => S.max(row));
    const goalShift = 1000;

    // Worked example: the straight line, with and without sapiens.
    const iS = 6;
    const ex = {
      i: iS, name: species[iS], mass: mass[iS], brain: brain[iS],
      predIn: full[1](mass[iS]), predOut: dropFits[1][iS](mass[iS]),
    };
    ex.errIn = ex.brain - ex.predIn; ex.errOut = ex.brain - ex.predOut; ex.pull = ex.predIn - ex.predOut;

    // Pure-noise predictors added one at a time to the straight-line model (simulated columns).
    const rng = new E.RNG('m20-noise');
    const cols = [mass.map(z)], noiseR2 = [];
    for (let k = 0; k <= 5; k++) {
      if (k) cols.push(mass.map(() => rng.normal(0, 1)));
      const X = mass.map((_, i) => [1, ...cols.map(c => c[i])]);
      const y = brain.map(b => b / bMax);
      const beta = X.length === X[0].length ? E.linalg.solve(X, y) : E.fit.ols(X, y).beta;
      const res = y.map((v, i) => v - E.linalg.dot(X[i], beta));
      noiseR2.push(1 - S.sum(res.map(e => e * e)) / S.sum(y.map(v => (v - S.mean(y)) ** 2)));
    }

    // Curves are only drawn inside the plotted range (a non-finite value lifts the pen).
    const yLim = [-600, 2000];
    const clip = f => m => { const v = f(m); return v < yLim[0] || v > yLim[1] ? NaN : v; };

    const nEx = 10;
    const tr = { n: 30, kA: 3, r2A: 0.61, kB: 14, r2B: 0.88 };   // the transfer case: givens, not results
    return {
      species, brain, mass, n, polyfit, full, r2, r2of, inErr, inRmse, dip, dropFits, looErr, looRmse, bestLoo, shift, maxShift, goalShift,
      ex, noiseR2, yLim, clip, nEx, degEx: nEx - 1, without, tr, degs: [0, 1, 2, 3, 4, 5],
    };
  },

  claims: [
    c => c.n === 7,
    c => c.r2.every((v, d) => d === 0 || v > c.r2[d - 1]),                   // R² rises with every added degree
    c => Math.abs(c.r2[0]) < 1e-9 && Math.abs(c.r2[1] - 0.49) < 0.005 && Math.abs(c.r2[5] - 0.99) < 0.005,
    c => Math.abs(c.r2[6] - 1) < 1e-6 && c.r2[5] < 0.9999,                    // only degree 6 fits exactly
    c => c.dip.brain < 0 && c.dip.mass > 55.5 && c.dip.mass < 61,             // negative brain volume in the gap
    c => c.inRmse.every((v, d) => d === 0 || v < c.inRmse[d - 1]),
    c => c.bestLoo === 1,                                                     // the straight line predicts left-out species best
    c => c.looRmse[5] > 10 * c.looRmse[1] && c.looRmse[4] > c.looRmse[3] && c.looRmse[3] > c.looRmse[2],
    c => c.looRmse.every((v, d) => v > c.inRmse[d]),
    c => [0, 1, 2].every(d => c.maxShift[d] < c.goalShift) && [3, 4, 5].every(d => c.maxShift[d] > c.goalShift),
    c => c.maxShift[1] < 250 && c.shift[4][3] > 1000,
    c => c.noiseR2.every((v, k) => k === 0 || v > c.noiseR2[k - 1]) && Math.abs(c.noiseR2[5] - 1) < 1e-6,
    c => c.degEx === 9,
    c => c.shift[1][6] === c.maxShift[1] && c.species[6] === 'sapiens',
    c => [1, 2, 3, 4, 5].every(d => c.looRmse[d] - c.inRmse[d] > c.looRmse[d - 1] - c.inRmse[d - 1]),
    // worked example: the line underpredicts sapiens, more so when sapiens is left out
    c => c.ex.errIn > 0 && c.ex.errOut > c.ex.errIn && c.ex.pull > 0,
    c => Math.abs(c.ex.errOut - c.looErr[1][6]) < 1e-9 && Math.abs(c.ex.errIn - c.inErr[1][6]) < 1e-9,
    // for the straight line every species is predicted worse when left out than when included
    c => c.looErr[1].every((e, i) => Math.abs(e) > Math.abs(c.inErr[1][i])),
    c => c.looRmse[0] > c.looRmse[1] && c.inRmse[0] > 250,                    // the flat line underfits
    c => c.maxShift[0] < c.maxShift[1],                                       // and is the least sensitive of all
  ],

  steps: [
    {
      kind: 'read', phase: 'hook',
      title: 'Seven species, many possible curves',
      body: c => md`
Average body mass and brain volume for seven hominin species:

${c.species.map((s, i) => `- *${s}*: ${c.mass[i]} kg, ${c.brain[i]} cc`).join('\n')}

Heavier species tend to have bigger brains. A straight line through these points is one model of that. Adding a squared term gives a second model, a cubed term a third, and so on. Each added term is one more **parameter**: one more number the model is free to tune to the data.

A common measure of fit is $R^2 = 1 - \frac{\text{variance of the residuals}}{\text{variance of the outcome}}$: the share of the outcome's variance that the fitted curve accounts for. The straight line gives $R^2 = ${fmt(c.r2[1], 2)}$.`,
    },
    {
      kind: 'predict', phase: 'hook',
      title: 'Add a term',
      body: c => md`
A straight line fitted by least squares to the seven species gives $R^2 = ${fmt(c.r2[1], 2)}$. You add a squared term and fit again by least squares.

What can happen to $R^2$?`,
      options: [
        { text: 'It stays the same or goes up. It cannot go down', correct: true, why: md`The straight line is a special case of the curve (squared coefficient set to zero), so the best curve fits at least as well as the best line.` },
        { text: 'It goes up only if body mass truly has a curved relationship with brain volume', misconception: 'fit-knows-truth', why: md`The fit does not know what is true. Any wiggle in seven points that a curve can follow will be followed.` },
        { text: 'It can go down, because the extra parameter adds noise', why: md`Least squares picks the best-fitting coefficients. It can always choose zero for the new one and get the old fit back.` },
      ],
      reveal: c => md`
With the squared term $R^2$ is ${fmt(c.r2[2], 2)}. Keep adding terms and it keeps climbing: ${[3, 4, 5].map(d => fmt(c.r2[d], 2)).join(', ')} for degrees 3, 4 and 5.

Each simpler model is nested inside the next, so fit to the sample can only improve. Next: see what the curves that earn those numbers look like.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'Chase the fit',
      body: md`
The curve is a least-squares polynomial in body mass. Degree 0 is a flat line at the mean, degree 1 a straight line.

Raise the degree and watch two things: $R^2$ in the readout, and what the curve does **between** the points. (Where the curve leaves the plotted range it is not drawn.)`,
      widget: c => ({
        type: 'fnplot',
        params: {
          controls: [{ id: 'deg', label: 'polynomial degree', min: 0, max: 6, step: 1, value: 1 }],
          height: 320,
          view: s => {
            const f = c.full[s.deg], r2 = c.r2[s.deg];
            return {
              x: [32, 64], y: c.yLim, xLabel: 'body mass (kg)', yLabel: 'brain volume (cc)',
              curves: [{ fn: c.clip(f), color: 1 }],
              points: [{ xs: c.mass, ys: c.brain, color: 1, r: 4.5 }],
              hlines: [{ y: 0, label: 'no brain', dash: true }],
              readout: md`Degree **${s.deg}**: ${s.deg + 1} parameter${s.deg ? 's' : ''} for the mean, $R^2 = ${r2.toFixed(3)}$.`,
              out: { r2, exact: r2 > 0.999999 },
            };
          },
        },
      }),
      goal: 'Find the lowest degree at which the curve passes exactly through all seven points.',
      done: (c, w) => w.exact,
      solution: () => ({ deg: 6 }),
      feedback: {
        right: c => md`
Degree 6 has seven parameters, one per data point, so it can hit every point: $R^2 = 1$.

It is also absurd. Between *rudolfensis* (55.5 kg) and *ergaster* (61 kg) there are no data, so nothing restrains the curve, and near ${fmt(c.dip.mass, 0)} kg it predicts a brain volume of about ${fmt(c.dip.brain, 0)} cc: a negative brain. The best possible fit to the sample belongs to a model that predicts nonsense.`,
      },
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'Drop one species',
      body: md`
If fit to the sample cannot tell a good model from an absurd one, something else must. Try this: remove one species, fit again, and see how much the curve changes.

The dashed curve is fitted to all seven species. Each solid curve is fitted with one species left out. Press ▶ to leave out each species in turn (earlier curves stay, faintly). Start at degree 1, then raise the degree.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          controls: [
            { id: 'deg', label: 'polynomial degree', min: 0, max: 5, step: 1, value: 1 },
            { id: 'drop', label: 'species left out', type: 'stepper', min: 0, max: 7, value: 0, interval: 700 },
          ],
          height: 320, directLabels: false,
          view: s => {
            const i = s.drop - 1;
            const curves = [];
            for (let k = 0; k < i; k++) curves.push({ fn: c.clip(c.dropFits[s.deg][k]), color: 0, width: 1, opacity: 0.45 });
            curves.push({ fn: c.clip(c.full[s.deg]), color: 1, dash: true, width: 2.2 });
            if (i >= 0) curves.push({ fn: c.clip(c.dropFits[s.deg][i]), color: 0, width: 2.2 });
            const spread = i < 0 ? 0 : Math.max(...c.shift[s.deg].slice(0, i + 1));
            const keep = c.species.map((_, j) => j).filter(j => j !== i);
            return {
              x: [32, 64], y: c.yLim, xLabel: 'body mass (kg)', yLabel: 'brain volume (cc)',
              curves,
              points: [{ xs: keep.map(j => c.mass[j]), ys: keep.map(j => c.brain[j]), color: 1, r: 4.5 }, ...(i < 0 ? [] : [{ x: c.mass[i], y: c.brain[i], color: 'var(--muted)', text: 'left out' }])],
              legend: [{ label: 'fitted to all seven', color: 1, dash: true }, { label: 'fitted with one species left out', color: 0 }],
              readout: i < 0 ? md`Degree **${s.deg}**. No species left out yet.`
                : md`Degree **${s.deg}**, without *${c.species[i]}*: the curve moves by up to **${fmt(c.shift[s.deg][i], 0)} cc**. Largest move among the ${i + 1} shown: **${fmt(spread, 0)} cc**.`,
              out: { spread },
            };
          },
        },
      }),
      goal: c => `Find a degree at which leaving out one species moves the curve by more than ${c.goalShift} cc, and step through all seven species at that degree.`,
      done: (c, w) => w.drop === 7 && w.spread > c.goalShift,
      solution: () => ({ deg: 4, drop: 7 }),
      feedback: {
        right: c => md`
At degree 1 the seven lines form a tight bundle: the worst case is dropping *sapiens*, and the line moves by at most ${fmt(c.maxShift[1], 0)} cc. At degree 4, dropping *boisei* moves the curve by ${fmt(c.shift[4][3], 0)} cc, and at degree 5 one dropped species can move it by ${fmt(c.maxShift[5], 0)} cc.

The high-degree curves each fit their own six points closely, and disagree wildly with each other everywhere else.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'Two ways to be wrong',
      body: c => md`
A model can fail in two opposite directions.

- **Underfitting**: the model learns too little from the data. The flat line (degree 0) predicts the same brain volume for every species and misses by about ${fmt(c.inRmse[0], 0)} cc (root mean squared error). It barely changes when a species is dropped, and it is wrong in the same way on any sample.
- **Overfitting**: the model learns too much: the regular pattern **and** the accidents of this sample. Degree 5 misses by only ${fmt(c.inRmse[5], 0)} cc on these seven species, because it has bent itself around them. Remove one and the curve is rewritten.

Fit to the sample only ever rewards more bending, so it cannot separate a good model from an overfit one. Sensitivity to the sample can.`,
    },
    {
      kind: 'read', phase: 'name',
      title: 'In-sample and out-of-sample',
      body: md`
What you want from a model is accurate predictions for cases it has **not** seen.

- [[b:In-sample error]]: the misses of [[b:the curve fitted to all the data]] (dashed) on those same data. Machine learning calls it the training error or **empirical risk**, and choosing the curve that minimises it is empirical risk minimisation.
- [[a:Out-of-sample error]]: the misses on cases that were not used for fitting. You can imitate it with the [[a:curves fitted with one species left out]] (solid): score each on the species it never saw.

$$\qb{\text{in-sample}} = \sqrt{\tfrac{1}{n}\sum_i \big(y_i - \qb{\hat f}(x_i)\big)^2}$$

$$\qa{\text{left-out}} = \sqrt{\tfrac{1}{n}\sum_i \big(y_i - \qa{\hat f_{-i}}(x_i)\big)^2}$$

Here $y_i$ is the brain volume of species $i$, $x_i$ its body mass, $\qb{\hat f}$ the fit to all $n$ species and $\qa{\hat f_{-i}}$ the fit without species $i$. The figure shows both straight lines for $i$ = *sapiens*, and the two misses as vertical bars.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          height: 300,
          view: () => {
            const e = c.ex, keep = c.species.map((_, j) => j).filter(j => j !== e.i);
            return {
              x: [32, 64], y: [200, 1500], xLabel: 'body mass (kg)', yLabel: 'brain volume (cc)',
              curves: [
                { fn: c.dropFits[1][e.i], color: 0, label: 'fitted without sapiens' },
                { fn: c.full[1], color: 1, dash: true, label: 'fitted to all seven' },
              ],
              segments: [
                { x1: e.mass - 0.25, y1: e.brain, x2: e.mass - 0.25, y2: e.predIn, color: 1, width: 3 },
                { x1: e.mass + 0.25, y1: e.brain, x2: e.mass + 0.25, y2: e.predOut, color: 0, width: 3 },
              ],
              points: [{ xs: keep.map(j => c.mass[j]), ys: keep.map(j => c.brain[j]), color: 1, r: 4.5 }, { x: e.mass, y: e.brain, color: 'var(--foreground)', text: 'sapiens' }],
              readout: md`In-sample miss for *sapiens*: **${fmt(e.errIn, 2)} cc**. Left-out miss: **${fmt(e.errOut, 2)} cc**.`,
            };
          },
        },
      }),
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example: one species, scored twice',
      body: c => md`Score the **straight line** on *${c.ex.name}* (${c.ex.mass} kg, ${c.ex.brain} cc) twice: once fitted to all seven species, once fitted without it.`,
      lines: [
        c => md`Fitted to all seven, the line predicts ${fmt(c.ex.predIn, 2)} cc at ${c.ex.mass} kg. The in-sample miss is $${c.ex.brain} - ${fmt(c.ex.predIn, 2)} = ${fmt(c.ex.errIn, 2)}$ cc.`,
        c => md`Fitted to the other six, the line predicts ${fmt(c.ex.predOut, 2)} cc. The left-out miss is $${c.ex.brain} - ${fmt(c.ex.predOut, 2)} = ${fmt(c.ex.errOut, 2)}$ cc.`,
        c => md`The difference is $${fmt(c.ex.errOut, 2)} - ${fmt(c.ex.errIn, 2)} = ${fmt(c.ex.pull, 2)}$ cc. Rounded to the nearest whole cc, *${c.ex.name}* pulled the line ${fmt(c.ex.pull, 0)} cc towards itself.`,
        c => md`Do the same for every species and take the root mean square: in-sample ${fmt(c.inRmse[1], 0)} cc, left-out ${fmt(c.looRmse[1], 0)} cc.`,
      ],
      ask: md`Why is the left-out miss, not the in-sample miss, the fair guide to how the line would do on a newly discovered species?`,
      options: [
        { text: 'A new species has had no chance to pull the line towards itself, and neither has the left-out one', correct: true, why: md`Every fitted curve leans towards the points it was fitted to. A point scored in-sample has already been partly accommodated. The left-out point is in the same position as a future one.` },
        { text: 'A line fitted to six points is a worse line than one fitted to seven', why: md`It is slightly less well determined, but that is not the main reason. The point is whether the species being scored took part in the fit.` },
        { text: 'This species is an outlier, and for typical species the two misses are equal', misconception: 'slip', why: md`For the straight line the left-out miss is larger than the in-sample miss for all seven species. The pull is strongest for unusual points, but it is never zero.` },
      ],
    },
    {
      kind: 'numeric', phase: 'practice', id: 'degree-for-exact-fit', support: true,
      title: 'One parameter per point',
      body: c => md`
A polynomial of degree $d$ has $d + 1$ parameters for the mean (an intercept plus one coefficient per power). With as many parameters as data points it can pass through every point, as degree 6 did with seven species.

You have **${c.nEx} data points**, all at different $x$ values. What is the lowest polynomial degree that is guaranteed to pass exactly through every point, whatever the $y$ values are?`,
      answer: c => ({ value: c.degEx, tol: 0.01 }),
      digits: 0,
      hints: [md`A perfect fit needs as many parameters as points.`, md`Parameters = degree + 1.`],
      feedback: {
        right: c => md`Degree ${c.degEx}: ${c.nEx} parameters for ${c.nEx} points. A model with one parameter per observation re-encodes the data instead of summarising it. Its in-sample error is zero and that tells you nothing.`,
        wrong: c => md`You need ${c.nEx} parameters, and a degree-$d$ polynomial has $d + 1$. So $d = ${c.nEx} - 1$.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'noise-columns',
      title: 'Predictors made of noise',
      body: c => md`
A straight line relating brain volume to body mass in seven species has $R^2 = ${fmt(c.noiseR2[0], 2)}$. You now add predictors that are **pure random numbers** from a random number generator, one column at a time, up to five columns, refitting by least squares each time.

What happens to $R^2$?`,
      options: c => [
        { text: 'It rises with every column and reaches 1 with the fifth', correct: true, why: md`Random columns still line up with the outcome a little, by chance, and least squares uses whatever alignment it finds. In one seeded run $R^2$ went ${c.noiseR2.slice(1, 5).map(v => fmt(v, 2)).join(', ')} and then ${fmt(c.noiseR2[5], 2)}: five noise columns, body mass and an intercept make seven parameters for seven points. The values in between depend on the draw. The direction does not.` },
        { text: 'It stays where it was, because random numbers explain nothing', misconception: 'fit-knows-truth', why: md`They explain nothing about new data. Within this one sample, chance alignment is enough to reduce the residuals.` },
        { text: 'It wobbles up and down around its starting value', why: md`It cannot go down: the fit can always set a new coefficient to zero and keep the old fit.` },
      ],
      hints: [md`Could least squares ever do worse with an extra column than without it?`, md`Count the parameters after the fifth column, and compare with the number of species.`],
    },
    {
      kind: 'interact', phase: 'practice', id: 'best-left-out-degree',
      title: 'Two error curves',
      body: md`
Polynomials of degree 0 to 5 were fitted to brain volume and body mass of seven hominin species. The plot shows, for each degree, the root mean squared error **in-sample** (dashed) and on species **left out** of the fit one at a time (solid). The vertical scale is logarithmic.

**Set the degree to the one you would use to predict the brain volume of a newly found species.**`,
      widget: c => ({
        type: 'fnplot',
        params: {
          controls: [{ id: 'deg', label: 'polynomial degree', min: 0, max: 5, step: 1, value: 5 }],
          yLog: true, height: 300,
          view: s => ({
            x: [-0.3, 5.3], y: [20, 10000], xLabel: 'polynomial degree', yLabel: 'root mean squared error (cc)',
            curves: [
              { x: c.degs, y: c.looRmse, color: 0, label: 'left out' },
              { x: c.degs, y: c.inRmse, color: 1, dash: true, label: 'in-sample' },
            ],
            points: [
              { xs: c.degs, ys: c.looRmse, color: 0, r: 3.5 }, { xs: c.degs, ys: c.inRmse, color: 1, r: 3.5 },
              { xs: [s.deg], ys: [c.looRmse[s.deg]], color: 0, r: 7 },
            ],
            readout: md`Degree **${s.deg}**: in-sample ${fmt(c.inRmse[s.deg], 0)} cc, left out **${fmt(c.looRmse[s.deg], 0)} cc**.`,
            out: { loo: c.looRmse[s.deg] },
          }),
        },
      }),
      check: (c, w) => (w.deg === c.bestLoo ? true : { ok: false, msg: md`At degree ${w.deg} the error on left-out species is ${fmt(w.loo, 0)} cc. Another degree does better on species it has not seen.` }),
      solution: c => ({ deg: c.bestLoo }),
      hints: [md`A new species is in the position of a left-out one. Follow the solid curve.`, md`Find its lowest point.`],
      feedback: {
        right: c => md`
The straight line: ${fmt(c.looRmse[1], 0)} cc on left-out species, against ${fmt(c.looRmse[0], 0)} cc for the flat line (underfit) and ${fmt(c.looRmse[5], 0)} cc for degree 5 (overfit).

The dashed curve only falls. The solid curve is lowest in the middle and lies above the dashed one everywhere, by a gap that grows with every added parameter. (Seven points make this a rough illustration, not a precise estimate.)`,
        wrong: md`Follow the solid curve to its lowest point.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'diagnose-underfit',
      title: 'Which failure is it?',
      body: md`
A model's fitted curve barely moves when any single observation is removed. Its error is large on the data it was fitted to, and about as large on new data.

Which description fits?`,
      options: [
        { text: 'Underfitting: the model is too rigid to learn the regular pattern', correct: true, why: md`Insensitive to the sample and inaccurate everywhere, with almost no gap between in-sample and out-of-sample error: the model has learned too little.` },
        { text: 'Overfitting: the model has learned the noise', misconception: 'overfit-is-stable', why: md`An overfit model shows the opposite symptoms: small in-sample error, much larger out-of-sample error, and a curve that changes sharply when one observation is removed.` },
        { text: 'Neither: equal in-sample and out-of-sample error means the model is well fitted', misconception: 'r2-detects-overfit', why: md`A small gap rules out overfitting, not underfitting. The error itself is large, so there is a pattern the model is failing to use.` },
      ],
      hints: [md`Compare with the flat line and the degree-5 curve. Which of them hardly noticed a dropped species?`],
    },
    {
      kind: 'choice', phase: 'transfer', id: 'two-models-r2',
      title: 'A different study',
      body: c => md`
A colleague fits two regression models to the same ${c.tr.n} patients. Model A has ${c.tr.kA} parameters and $R^2 = ${c.tr.r2A}$. Model B contains everything in A plus more predictors, ${c.tr.kB} parameters in all, and has $R^2 = ${c.tr.r2B}$.

What can you conclude from these two numbers?`,
      options: [
        { text: 'Only that B follows this sample more closely. Which one predicts new patients better is still open', correct: true, why: md`A higher in-sample $R^2$ is guaranteed for a model that contains the smaller one. It carries no information about out-of-sample accuracy by itself.` },
        { text: 'B is the better model, because it explains more variance', misconception: 'better-fit-is-better-model', why: md`It explains more of the variance in *this sample*. Eleven extra parameters would raise $R^2$ even if they were random numbers.` },
        { text: 'A is the better model, because simpler models always predict better', misconception: 'simpler-always-better', why: md`Not always. A model that is too simple underfits and predicts badly too. The right size depends on the process and on how much data there is.` },
        { text: 'B is overfit, because its R² is suspiciously high', misconception: 'r2-detects-overfit', why: md`It might be, but $R^2$ cannot show it. You would need out-of-sample evidence, such as predictions for held-out patients.` },
      ],
      hints: [md`Ask which of the two numbers could have come out lower for the larger model.`],
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-overfitting',
      title: 'From memory',
      body: md`Without looking back: what is overfitting, why can fit to the sample not detect it, and what can?`,
      model: md`
Overfitting is learning the accidents of one sample along with the regular pattern, so the model fits its own data closely and predicts new data badly. Fit to the sample (in-sample error, $R^2$) cannot detect it because adding parameters always improves it, even when the added predictors are random numbers.

What detects it is out-of-sample error: score the model on observations left out of the fit. An overfit model is also sensitive to the sample: remove one observation and the fitted curve changes sharply. An underfit model is the opposite: insensitive, and inaccurate everywhere.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: c => md`
- Adding parameters **always** improves fit to the sample, even when the new predictors are random numbers. On the seven hominin species $R^2$ runs from ${fmt(c.r2[1], 2)} (line) to 1 (degree 6).
- With as many parameters as observations a model fits exactly and summarises nothing.
- **Underfitting** learns too little and is insensitive to the sample. **Overfitting** learns too much and changes sharply when one observation is removed.
- **In-sample error** (training error, empirical risk) only falls as a model grows. The target is **out-of-sample error**. Here the straight line predicted left-out species best (${fmt(c.looRmse[1], 0)} cc against ${fmt(c.looRmse[5], 0)} cc for degree 5).

Next: a proper scale for "accuracy", which needs a short detour through information theory.`,
    },
  ],
};
