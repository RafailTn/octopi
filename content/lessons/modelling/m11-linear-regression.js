import { md, fmt, pct } from '../../../app/runtime/md.js';

const PRIORS = ['Normal(0, 10)', 'Normal(0, 1)', 'Log-Normal(0, 1)'];
const NS = [10, 50, 150, 352];
const WINDOW = [0.8, 1.0];      // slope window used in the closed-form step, cm per kg

export default {
  id: 'm11-linear-regression',
  title: 'Linear regression',
  track: 'modelling',
  minutes: 15,
  question: 'Taller people tend to be heavier. How do you put a line into a Bayesian model, and how sure can you be about the line, and about one person?',
  summary: 'Build a regression by making the mean a line, choose priors for the line by simulating from them, and tell uncertainty about the mean apart from the wider interval for individual predictions.',
  prereqs: ['m10-gaussian-model', 'f11-correlation'],
  sources: [
    { book: 'sr', chapter: 4, section: '4.4' },
    { book: 'mml', chapter: 9, section: '9.3' },
    { note: '04b - Geocentric Models - Linear and Polynomial Regression' },
  ],
  misconceptions: {
    'mean-uncertainty-is-spread': 'Confusing uncertainty about a mean with the variation between individuals',
    'fit-proves-form': 'Taking a precise estimate as evidence that the assumed shape of the model is right',
    'more-data-shrinks-everything': 'Expecting more data to shrink the spread of individuals as well as the uncertainty about the mean',
  },
  data: { d: 'rethinking/Howell1' },

  setup({ data, E }) {
    const S = E.summary, lp = E.fit.lp;
    const adults = data.d.filter(r => r.age >= 18);
    const H = adults.map(r => r.height), W = adults.map(r => r.weight);
    const xbar = S.mean(W), wMin = S.min(W), wMax = S.max(W), WADLOW = 272;
    const nrm = E.dist.normal(0, 1), z89 = nrm.quantile(0.945);

    // Prior predictive lines: 100 draws of (a, b) for each candidate prior on the slope.
    const priorLines = PRIORS.map((name, k) => {
      const r = new E.RNG(`m11-prior-${k}`);
      const lines = Array.from({ length: 100 }, () => {
        const a = r.normal(178, 20), z = r.normal(0, 1), b = k === 0 ? 10 * z : k === 1 ? z : Math.exp(z);
        const y0 = a + b * (wMin - xbar), y1 = a + b * (wMax - xbar);
        return { a, b, y0, y1, bad: Math.min(y0, y1) < 0 || Math.max(y0, y1) > WADLOW };
      });
      return { name, lines, bad: lines.filter(l => l.bad).length / lines.length, down: lines.filter(l => l.b < 0).length / lines.length };
    });

    // h ~ Normal(a + b (x - xbar), sigma); a ~ Normal(178, 20); b ~ Log-Normal(0, 1); sigma ~ Uniform(0, 50).
    // b and sigma are optimised on the log scale; the densities are still those of b and sigma, so the mode is the same.
    const xs = S.linspace(wMin - 1, wMax + 1, 24);
    const interp = (grid, ys, x) => {
      const t = ((x - grid[0]) / (grid[grid.length - 1] - grid[0])) * (grid.length - 1), i = Math.max(0, Math.min(grid.length - 2, Math.floor(t)));
      return ys[i] + (ys[i + 1] - ys[i]) * (t - i);
    };
    const nDots = 20;
    const fitN = n => {
      const h = H.slice(0, n), w = W.slice(0, n), xb = S.mean(w);
      const q = E.fit.quap(([a, lb, ls]) => {
        const b = Math.exp(lb), s = Math.exp(ls);
        let v = lp.normal(a, 178, 20) + lp.lognormal(b, 0, 1) + lp.uniform(s, 0, 50);
        for (let i = 0; i < n; i++) v += lp.normal(h[i], a + b * (w[i] - xb), s);
        return v;
      }, [S.mean(h), 0, Math.log(S.sd(h))], ['a', 'lb', 'ls']);
      const a = q.coef.a, b = Math.exp(q.coef.lb), sigma = Math.exp(q.coef.ls);
      // "link" and "sim": the mean and a simulated height at each weight, once per posterior draw
      const draws = q.sample(2000, `m11-draws-${n}`).map(d => ({ a: d.a, b: Math.exp(d.lb), sigma: Math.exp(d.ls) }));
      const r = new E.RNG(`m11-sim-${n}`);
      const muLo = [], muHi = [], prLo = [], prHi = [];
      for (const x of xs) {
        const mu = draws.map(d => d.a + d.b * (x - xb)), sim = draws.map((d, i) => r.normal(mu[i], d.sigma));
        const p1 = S.pi(mu, 0.89), p2 = S.pi(sim, 0.89);
        muLo.push(p1[0]); muHi.push(p1[1]); prLo.push(p2[0]); prHi.push(p2[1]);
      }
      const inside = (lo, hi) => H.filter((y, i) => y >= interp(xs, lo, W[i]) && y <= interp(xs, hi, W[i])).length / H.length;
      const at = x => ({ mu: a + b * (x - xb), muLo: interp(xs, muLo, x), muHi: interp(xs, muHi, x), prLo: interp(xs, prLo, x), prHi: interp(xs, prHi, x) });
      // The same data with the closed form: noise SD treated as known (set to this fit's sigma) and a Gaussian prior.
      // Outcome shifted by 178 so that the prior mean is zero: intercept and slope ~ Normal(0, 20).
      const cfit = E.ml.bayesLinReg(w.map(x => [1, x - xb]), h.map(v => v - 178), { alpha: 1 / 400, beta: 1 / sigma ** 2 });
      const cb = cfit.mean[1], cbSd = Math.sqrt(cfit.cov[1][1]);
      const dots = Array.from({ length: nDots }, (_, i) => cb + cbSd * nrm.quantile((i + 0.5) / nDots));
      return {
        n, xb, a, b, sigma, aSd: q.se[0], bSd: b * q.se[1], sigmaSd: sigma * q.se[2],
        bLo: b * Math.exp(-z89 * q.se[1]), bHi: b * Math.exp(z89 * q.se[1]),
        line: xs.map(x => a + b * (x - xb)), muLo, muHi, prLo, prHi,
        lines: draws.slice(0, 20).map(d => ({ b: d.b, y: [d.a + d.b * (xs[0] - xb), d.a + d.b * (xs[xs.length - 1] - xb)] })),
        inMu: inside(muLo, muHi), inPr: inside(prLo, prHi), at,
        closed: { a: 178 + cfit.mean[0], aSd: Math.sqrt(cfit.cov[0][0]), b: cb, bSd: cbSd, dots, lo: cb - z89 * cbSd, hi: cb + z89 * cbSd, inside: dots.filter(v => v > WINDOW[0] && v < WINDOW[1]).length },
      };
    };
    const fits = Object.fromEntries(NS.map(n => [n, fitN(n)]));
    const full = fits[352], at50 = full.at(50), at60 = full.at(60), at10 = fits[10].at(50);

    // Why centre: correlation between intercept and slope with and without centring (least squares; priors are irrelevant to the point).
    const corAB = cols => { const f = E.fit.olsCols([cols], H); return f.cov[0][1] / (f.se[0] * f.se[1]); };
    // Transfer: a different regression, stated as given.
    const rent = { n: 500, area: 60, muLo: 1180, muHi: 1220, prLo: 900, prHi: 1500 };
    return {
      n: adults.length, H, W, xbar, wMin, wMax, WADLOW, xs, priorLines, fits, full, at50, at60, at10, nDots, rent,
      corRaw: corAB(W), corCentred: corAB(W.map(x => x - xbar)),
      mu50: full.a + full.b * (50 - xbar), mu60: full.a + full.b * (60 - xbar),
      muWidth50: at50.muHi - at50.muLo, prWidth50: at50.prHi - at50.prLo, muWidth50n10: at10.muHi - at10.muLo,
      insideByN: NS.map(n => fits[n].closed.inside),
    };
  },

  claims: [
    c => c.n === 352 && Math.abs(c.xbar - 44.99) < 0.01,
    c => Math.abs(c.full.a - 154.60) < 0.01 && Math.abs(c.full.aSd - 0.27) < 0.01,          // the notes' table
    c => Math.abs(c.full.b - 0.90) < 0.01 && Math.abs(c.full.bSd - 0.04) < 0.005,
    c => Math.abs(c.full.sigma - 5.07) < 0.01 && Math.abs(c.full.sigmaSd - 0.19) < 0.01,
    c => Math.abs(c.full.bLo - 0.84) < 0.01 && Math.abs(c.full.bHi - 0.97) < 0.015,
    c => c.priorLines[0].bad > 0.5 && Math.abs(c.priorLines[0].down - 0.5) < 0.15,           // Normal(0, 10): absurd
    c => c.priorLines[1].bad < 0.1 && c.priorLines[1].down > 0.3,                            // Normal(0, 1): tame but half slope down
    c => c.priorLines[2].bad < 0.1 && c.priorLines[2].down === 0,                            // Log-Normal: positive by construction
    c => c.corRaw < -0.95 && Math.abs(c.corCentred) < 1e-6,
    c => c.full.inMu < 0.2 && Math.abs(c.full.inPr - 0.89) < 0.04,
    c => c.prWidth50 > 8 * c.muWidth50 && c.muWidth50n10 > 3 * c.muWidth50,
    c => c.fits[10].bSd > 3 * c.full.bSd,
    c => c.at60.muLo < c.mu60 && c.mu60 < c.at60.muHi && c.at60.prLo < c.at60.muLo && c.at60.prHi > c.at60.muHi,
    // the closed form (known noise, Gaussian prior) agrees with the quadratic approximation at every sample size
    c => NS.every(n => Math.abs(c.fits[n].closed.a - c.fits[n].a) < 0.02 && Math.abs(c.fits[n].closed.b - c.fits[n].b) < 0.025),
    c => NS.every(n => Math.abs(c.fits[n].closed.bSd / c.fits[n].bSd - 1) < 0.05 && Math.abs(c.fits[n].closed.aSd / c.fits[n].aSd - 1) < 0.05),
    c => NS.every((n, i) => i === 0 || c.fits[n].closed.bSd < c.fits[NS[i - 1]].closed.bSd),   // more data, narrower posterior
    c => c.insideByN[3] === c.nDots && c.insideByN.slice(0, 3).every(k => k < c.nDots),
    c => c.rent.prLo < c.rent.muLo && c.rent.muHi < c.rent.prHi,
  ],

  steps: [
    {
      kind: 'read', phase: 'hook',
      title: 'Let the mean depend on weight',
      body: c => md`
The Gaussian model of adult height in the Howell data had one mean $\mu$ for all ${c.n} adults. Taller people tend to be heavier, so let the mean differ by weight. For person $i$ with weight $x_i$:

$$h_i \sim \text{Normal}(\mu_i, \sigma)$$
$$\mu_i = \alpha + \beta\,(x_i - \bar{x})$$

$\bar{x}$ is the average weight, ${fmt(c.xbar, 1)} kg. The second line uses $=$, not $\sim$: once $\alpha$, $\beta$ and the weight are known, $\mu_i$ is known exactly.

The unknowns are now $\alpha$, $\beta$ and $\sigma$, and each needs a prior. For $\alpha$ the earlier prior, $\text{Normal}(178, 20)$ cm, still works. The slope $\beta$, in cm per kg, is new.`,
    },
    {
      kind: 'predict', phase: 'hook',
      title: 'A default prior for the slope',
      body: c => md`
A common default prior for a slope is "centred on zero and wide": $\beta \sim \text{Normal}(0, 10)$ cm per kg, with $\alpha \sim \text{Normal}(178, 20)$ cm.

Each draw of $(\alpha, \beta)$ from the priors is a line, $\alpha + \beta\,(x - \bar{x})$. Draw 100 of them over the observed adult weights (${fmt(c.wMin, 0)} to ${fmt(c.wMax, 0)} kg). What do you expect?`,
      options: [
        { text: 'Most lines predict impossible heights somewhere in that range, and about half slope downwards', correct: true, why: md`A slope of 10 cm per kg, in either direction, is well within this prior, and over 30 kg that is 300 cm.` },
        { text: 'A fan of gently rising lines around 178 cm', why: md`Nothing in Normal(0, 10) prefers rising lines or gentle ones.` },
        { text: 'Nearly flat lines: a prior centred on zero says little, so it does little', misconception: 'flat-prior-is-neutral', why: md`The centre is zero, but the spread is 10 cm per kg, which is enormous on this scale. A wide prior makes strong claims about the data.` },
      ],
      reveal: md`Next you draw the lines and choose a better prior.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'Choose a prior for the slope',
      body: c => md`
Each thin line is one draw from the priors, with $\alpha \sim \text{Normal}(178, 20)$ throughout. Dashed lines mark 0 cm and ${c.WADLOW} cm, the height of the tallest person on record.

You know before seeing data that heavier adults are, on average, not shorter. Try the three priors for $\beta$.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          controls: [{ id: 'prior', label: 'prior for β', options: PRIORS, value: PRIORS[0] }],
          height: 300,
          view: s => {
            const p = c.priorLines[PRIORS.indexOf(s.prior)];
            return {
              x: [c.wMin, c.wMax], y: [-100, 400], xLabel: 'weight (kg)', yLabel: 'height (cm)',
              curves: p.lines.map(l => ({ x: [c.wMin, c.wMax], y: [l.y0, l.y1], color: 1, width: 1.2, opacity: 0.4 })),
              hlines: [{ y: 0, dash: true, label: '0 cm' }, { y: c.WADLOW, dash: true, label: 'tallest person on record' }],
              readout: md`$\beta \sim \text{${s.prior}}$: **${pct(p.bad, 0)}** of lines leave the range 0 to ${c.WADLOW} cm, and **${pct(p.down, 0)}** slope downwards.`,
              out: { bad: p.bad, down: p.down },
            };
          },
        },
      }),
      goal: 'Find the prior under which no line slopes downwards and fewer than 10% of lines leave the possible range.',
      done: (c, w) => w.down === 0 && w.bad < 0.1,
      solution: () => ({ prior: PRIORS[2] }),
      feedback: {
        right: c => md`
Under Normal(0, 10), ${pct(c.priorLines[0].bad, 0)} of the lines predict impossible heights and ${pct(c.priorLines[0].down, 0)} say heavier people are shorter. Normal(0, 1) is tame, but ${pct(c.priorLines[1].down, 0)} of its lines still slope downwards.

$\beta \sim \text{Log-Normal}(0, 1)$ means $\log\beta \sim \text{Normal}(0, 1)$. The exponential of any number is positive, so $\beta$ cannot be negative. You chose it using facts about people, not by looking at these heights.`,
      },
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'A posterior full of lines',
      body: md`
Now fit the model, with the Log-Normal prior, to the first 10 adults. The posterior is a distribution over $(\alpha, \beta, \sigma)$, so it holds many lines, not one. The solid line uses the posterior means.

Press ▶ to draw one plausible line at a time from the posterior (earlier ones stay, faintly). Watch where they disagree most. Then add data.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          controls: [
            { id: 'size', label: 'adults used', options: NS, value: 10 },
            { id: 'draw', label: 'posterior line', type: 'stepper', min: 0, max: 20, value: 0 },
            { id: 'band', label: '89% interval for the mean', type: 'toggle', value: false },
          ],
          height: 320,
          view: s => {
            const f = c.fits[s.size], x0 = c.xs[0], x1 = c.xs[c.xs.length - 1], cur = s.draw > 0 ? f.lines[s.draw - 1] : null;
            const curves = [];
            if (s.band) curves.push({ x: c.xs, y: f.line, noLine: true, color: 0, band: { lo: f.muLo, hi: f.muHi, opacity: 0.32 } });
            for (let k = 0; k < s.draw - 1; k++) curves.push({ x: [x0, x1], y: f.lines[k].y, color: 2, width: 1, opacity: 0.45 });
            curves.push({ x: c.xs, y: f.line, color: 0, width: 2.2 });
            if (cur) curves.push({ x: [x0, x1], y: cur.y, color: 2, width: 2.2, dash: true });
            return {
              x: [x0, x1], y: [132, 184], xLabel: 'weight (kg)', yLabel: 'height (cm)',
              points: [{ xs: c.W.slice(0, s.size), ys: c.H.slice(0, s.size), color: 1, r: s.size <= 50 ? 4.5 : 2.6, opacity: 0.75 }],
              curves,
              legend: [
                { label: 'adults used in the fit', color: 1, kind: 'dot' }, { label: 'posterior mean line', color: 0 },
                { label: 'plausible lines from the posterior', color: 2, dash: true }, ...(s.band ? [{ label: '89% interval for the mean', color: 0, kind: 'box' }] : []),
              ],
              readout: md`**${s.size} adults.** Slope: posterior mean ${fmt(f.b, 2)}, SD ${fmt(f.bSd, 2)} cm per kg.${cur ? md` Line ${s.draw} has slope **${fmt(cur.b, 2)}**.` : ''}`,
            };
          },
        },
      }),
      goal: 'Step through at least 10 lines, then use all 352 adults and switch on the 89% interval for the mean.',
      done: (c, w) => w.size === 352 && w.band && w.draw >= 10,
      solution: () => ({ size: 352, draw: 20, band: true }),
      feedback: {
        right: c => md`
With 10 adults the lines fan out, most of all at the extremes of weight: the posterior SD of the slope is ${fmt(c.fits[10].bSd, 2)} cm per kg. With ${c.n} adults they nearly coincide (SD ${fmt(c.full.bSd, 2)}).

The shaded band is the same information in one picture: at each weight, the central 89% of the lines. At 50 kg it is ${fmt(c.muWidth50n10, 1)} cm wide with 10 adults and ${fmt(c.muWidth50, 1)} cm with ${c.n}.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'A line for the mean',
      body: c => md`
A **linear regression** is a Gaussian model whose mean is a line:

$$h_i \sim \text{Normal}(\mu_i, \sigma) \qquad \mu_i = \qa{\alpha} + \qc{\beta}\,(x_i - \bar{x})$$

[[c:$\beta$]] is the slope: how much the expected height differs per kilogram. Each line you stepped through had its own.

[[a:$\alpha$]] is the expected height of a person of average weight, because the second term vanishes at $x_i = \bar{x}$. Subtracting $\bar{x}$ is called **centring**. Without it $\alpha$ would be the expected height at 0 kg, a value nobody has intuitions about. Centring also untangles the two parameters: here the least-squares estimates of intercept and slope have correlation ${fmt(c.corRaw, 2)} without centring and ${(Math.round(c.corCentred * 100) / 100 || 0).toFixed(2)} with it.

Check priors for a line as you did: draw lines from them.`,
    },
    {
      kind: 'read', phase: 'name',
      title: 'Two kinds of interval',
      body: c => md`
The posterior holds many lines. Two different questions can be asked of it.

**Where is the mean?** At each weight, the central 89% of the posterior for $\mu$ is the **interval for the mean**: the shaded band in the figure. It describes uncertainty about the line, and it narrows as data accumulate.

**Where are the people?** Individuals scatter around the line with standard deviation $\sigma$. Adding that scatter to the uncertainty about the line gives the **prediction interval**: for each posterior draw, simulate a height from $\text{Normal}(\mu, \sigma)$, then take the central 89% of the simulated heights.

For the ${c.n} adults at 50 kg, the interval for the mean is ${fmt(c.muWidth50, 1)} cm wide and the prediction interval about ${fmt(c.prWidth50, 0)} cm.`,
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example: reading the fit',
      body: c => md`
With the Log-Normal prior, the quadratic approximation for the ${c.n} adults gives (posterior mean, standard deviation in brackets):

- $\alpha$: ${fmt(c.full.a, 2)} (${fmt(c.full.aSd, 2)})
- $\beta$: ${fmt(c.full.b, 2)} (${fmt(c.full.bSd, 2)})
- $\sigma$: ${fmt(c.full.sigma, 2)} (${fmt(c.full.sigmaSd, 2)})

with $\bar{x} = ${fmt(c.xbar, 1)}$ kg. What does the model say about adults who weigh **60 kg**?`,
      lines: [
        c => md`A 60 kg person is $60 - ${fmt(c.xbar, 1)} = ${fmt(60 - c.xbar, 1)}$ kg above the average weight.`,
        c => md`Expected height: $\mu = \alpha + \beta \times ${fmt(60 - c.xbar, 1)} = ${fmt(c.full.a, 2)} + ${fmt(c.full.b, 2)} \times ${fmt(60 - c.xbar, 1)} \approx ${fmt(c.mu60, 1)}$ cm.`,
        c => md`That is the *mean* for people of that weight, and it is itself uncertain: its 89% interval runs from ${fmt(c.at60.muLo, 1)} to ${fmt(c.at60.muHi, 1)} cm.`,
        c => md`One such person is the mean plus their own deviation, with $\sigma \approx ${fmt(c.full.sigma, 1)}$ cm. The 89% prediction interval runs from ${fmt(c.at60.prLo, 1)} to ${fmt(c.at60.prHi, 1)} cm.`,
      ],
      ask: md`Why is the prediction interval so much wider than the interval for the mean?`,
      options: [
        { text: 'It adds the person-to-person scatter σ on top of the uncertainty about the line', correct: true, why: md`The interval for the mean says where the average of all 60 kg adults plausibly is. A single adult also differs from that average, by an amount with standard deviation $\sigma$.` },
        { text: 'The model is less sure about heavy people, and both intervals would be equal at the average weight', misconception: 'mean-uncertainty-is-spread', why: md`The interval for the mean is narrowest at the average weight, but the prediction interval is far wider everywhere, because $\sigma$ is the same at every weight.` },
        { text: 'The prediction interval uses a higher probability than 89%', misconception: 'slip', why: md`Both are 89% intervals. They are intervals for different quantities: a mean, and one observation.` },
      ],
    },
    {
      kind: 'numeric', phase: 'practice', id: 'expected-height-at-50kg', support: true,
      title: 'Your turn',
      body: c => md`
A regression of adult height (cm) on weight (kg), $\mu_i = \alpha + \beta\,(x_i - \bar{x})$, gives posterior means $\alpha = ${fmt(c.full.a, 2)}$ and $\beta = ${fmt(c.full.b, 2)}$, with $\bar{x} = ${fmt(c.xbar, 1)}$ kg.

What is the expected height of an adult who weighs **50 kg**?`,
      unit: 'cm',
      answer: c => ({ value: c.mu50, tol: 0.3 }),
      digits: 1,
      hints: [md`A 50 kg person is $50 - \bar{x}$ kg above the average weight. Multiply that by $\beta$ and add $\alpha$.`],
      feedback: {
        right: c => md`$${fmt(c.full.a, 2)} + ${fmt(c.full.b, 2)} \times (50 - ${fmt(c.xbar, 1)}) \approx ${fmt(c.mu50, 1)}$ cm. This is the mean for people of that weight, not a prediction for one of them.`,
        wrong: c => md`$\alpha + \beta\,(50 - \bar{x}) = ${fmt(c.full.a, 2)} + ${fmt(c.full.b, 2)} \times ${fmt(50 - c.xbar, 1)} \approx ${fmt(c.mu50, 1)}$ cm.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'reading-the-slope',
      body: c => md`
A regression of adult height (cm) on weight (kg) gives a slope $\beta$ with posterior mean ${fmt(c.full.b, 2)} and 89% interval ${fmt(c.full.bLo, 2)} to ${fmt(c.full.bHi, 2)}.

Which reading is justified?`,
      options: c => [
        { text: `Among straight lines, those with a slope near ${fmt(c.full.b, 1)} cm per kg are the most plausible: an adult 1 kg heavier is expected to be about ${fmt(c.full.b, 1)} cm taller`, correct: true, why: md`The slope describes how the expected height differs between people of different weights, given that the model only ever considered lines.` },
        { text: `If an adult gains 1 kg, they will grow about ${fmt(c.full.b, 1)} cm`, misconception: 'coef-is-effect', why: md`The model compares different people. It says nothing about what happens to one person whose weight is changed: that is a causal claim, and nothing here supports it.` },
        { text: 'The narrow interval shows that the relationship between weight and height is a straight line', misconception: 'fit-proves-form', why: md`The model assumed a line and found the best one. A narrow interval for the slope does not test that assumption. A badly wrong model can still give a tight interval.` },
        { text: `Slopes outside ${fmt(c.full.bLo, 2)} to ${fmt(c.full.bHi, 2)} have been ruled out`, misconception: 'interval-is-test', why: md`The interval summarises where 89% of the posterior probability lies. Values just outside it are barely less plausible than values just inside, and 89 is a convention.` },
      ],
      hints: [md`What was assumed, and what was learned from the data?`],
    },
    {
      kind: 'choice', phase: 'practice', id: 'points-inside-mean-interval',
      body: c => md`
A regression of height on weight is fitted to ${c.n} adults, and the 89% **interval for the mean** is drawn as a band around the line.

What share of the ${c.n} individual adults do you expect to fall inside that band?`,
      options: c => [
        { text: 'A small minority', correct: true, why: md`Only ${pct(c.full.inMu, 0)} of the adults lie inside it. The band is about where the *average* height lies at each weight. With hundreds of observations the average is known closely, so the band is thin: about ${fmt(c.muWidth50, 1)} cm at 50 kg.` },
        { text: 'About 89%', misconception: 'mean-uncertainty-is-spread', why: md`That would be true of a prediction interval, which is about individual heights. This band describes uncertainty about the mean line only.` },
        { text: 'Nearly all', why: md`Individuals vary around the line with standard deviation $\sigma$, far more than the line itself is uncertain.` },
      ],
      hints: [md`Is the band about the line or about the people?`],
    },
    {
      kind: 'interact', phase: 'practice', id: 'two-intervals',
      title: 'Line, mean, people',
      body: c => md`
A regression of height on weight for the Howell adults, refitted to the first 10, 50, 150 or all ${c.n} of them. The band for the 89% interval for the mean is switched on, and the readout says what share of all ${c.n} adults falls inside each band shown.

**Use all ${c.n} adults and switch on the interval that should hold about 89% of them.**`,
      widget: c => ({
        type: 'fnplot',
        params: {
          controls: [
            { id: 'size', label: 'adults used', options: NS, value: 10 },
            { id: 'mean', label: 'interval for the mean', type: 'toggle', value: true },
            { id: 'pred', label: 'prediction interval', type: 'toggle', value: false },
          ],
          height: 320,
          view: s => {
            const f = c.fits[s.size], x0 = c.xs[0], x1 = c.xs[c.xs.length - 1], a50 = f.at(50);
            const curves = [];
            if (s.pred) curves.push({ x: c.xs, y: f.line, noLine: true, color: 1, band: { lo: f.prLo, hi: f.prHi, opacity: 0.16 } });
            if (s.mean) curves.push({ x: c.xs, y: f.line, noLine: true, color: 0, band: { lo: f.muLo, hi: f.muHi, opacity: 0.4 } });
            curves.push({ x: c.xs, y: f.line, color: 0, width: 2.2 });
            return {
              x: [x0, x1], y: [132, 184], xLabel: 'weight (kg)', yLabel: 'height (cm)',
              points: [{ xs: c.W, ys: c.H, color: 1, r: 2.2, opacity: 0.55, ring: false }],
              curves,
              legend: [
                { label: `all ${c.n} adults`, color: 1, kind: 'dot' }, { label: 'posterior mean line', color: 0 },
                ...(s.mean ? [{ label: '89% interval for the mean', color: 0, kind: 'box' }] : []), ...(s.pred ? [{ label: '89% prediction interval', color: 1, kind: 'box' }] : []),
              ],
              readout: md`**Fitted to ${s.size} adults.** At 50 kg: interval for the mean ${fmt(a50.muLo, 1)} to ${fmt(a50.muHi, 1)} cm${s.mean ? md` (holds **${pct(f.inMu, 0)}** of the adults)` : ''}, prediction interval ${fmt(a50.prLo, 1)} to ${fmt(a50.prHi, 1)} cm${s.pred ? md` (holds **${pct(f.inPr, 0)}**)` : ''}.`,
              out: { inPr: f.inPr },
            };
          },
        },
      }),
      check: (c, w) => (w.size !== c.n ? { ok: false, msg: md`Use all ${c.n} adults first.` } : !w.pred ? { ok: false, msg: md`The band shown is for the mean, and it holds only ${pct(c.full.inMu, 0)} of the adults. Which interval is about individuals?` } : true),
      solution: c => ({ size: c.n, mean: true, pred: true }),
      hints: [md`Individuals scatter around the line with standard deviation $\sigma$. One of the two intervals includes that scatter.`, md`Choose 352 adults and tick "prediction interval".`],
      feedback: {
        right: c => md`
The prediction interval holds ${pct(c.full.inPr, 0)} of the adults, the interval for the mean only ${pct(c.full.inMu, 0)}.

From 10 to ${c.n} adults the interval for the mean at 50 kg shrinks from ${fmt(c.muWidth50n10, 1)} cm wide to ${fmt(c.muWidth50, 1)} cm, and more data would keep narrowing it. The prediction interval stays about ${fmt(c.prWidth50, 0)} cm wide. It is dominated by $\sigma$, the real variation between people of the same weight, and no amount of data removes that.`,
        wrong: md`Use all the adults, then switch on the interval that describes individuals.`,
      },
    },
    {
      kind: 'interact', phase: 'transfer', id: 'closed-form-posterior',
      title: 'The same posterior without an optimiser',
      body: c => md`
If the noise SD $\sigma$ is treated as **known** and the prior on $(\alpha, \beta)$ is Gaussian with covariance $S_0$, the posterior is exactly Gaussian and can be written down. With the rows of $\Phi$ equal to $(1,\; x_i - \bar{x})$:

$$\qb{S_N^{-1}} = S_0^{-1} + \frac{1}{\sigma^2}\,\Phi^\top \Phi$$

$S_N$ is the posterior covariance, and its inverse is the [[b:precision]]. Every adult adds a row to $\Phi$, so the precision only grows.

The dots show the closed-form posterior for the slope as ${c.nDots} equally likely values (each $\sigma$ set to the estimate from the same adults, prior SD 20 on both coefficients). The two bars above them are 89% intervals: closed form, and quadratic approximation.

**Find the number of adults at which all ${c.nDots} dots lie between ${WINDOW[0].toFixed(1)} and ${WINDOW[1].toFixed(1)} cm per kg.**`,
      widget: c => ({
        type: 'fnplot',
        params: {
          controls: [{ id: 'size', label: 'adults used', options: NS, value: 10 }],
          height: 310, yTicks: [], grid: false,
          view: s => {
            const f = c.fits[s.size], cf = f.closed;
            return {
              x: [0.5, 1.4], y: [0, 1], xLabel: 'slope β (cm per kg)',
              bands: [{ x1: WINDOW[0], x2: WINDOW[1], color: 1, opacity: 0.12 }],
              dotplots: [{ values: cf.dots, bins: 45, color: 1, mark: v => v > WINDOW[0] && v < WINDOW[1] }],
              intervals: [
                { y: 0.8, lo: f.bLo, hi: f.bHi, mid: f.b, color: 0, label: 'quadratic approximation' },
                { y: 0.56, lo: cf.lo, hi: cf.hi, mid: cf.b, color: 1, label: 'closed form' },
              ],
              texts: [
                { x: 0.52, y: 0.9, text: 'quadratic approximation: mean and 89% interval' },
                { x: 0.52, y: 0.66, text: 'closed form: mean and 89% interval' },
                { x: 0.52, y: 0.4, text: 'closed form: 20 equally likely slopes' },
              ],
              readout: md`**${s.size} adults.** Closed form: slope ${fmt(cf.b, 3)}, SD ${fmt(cf.bSd, 3)}. Quadratic approximation: slope ${fmt(f.b, 3)}, SD ${fmt(f.bSd, 3)}. Dots inside the shaded window: **${cf.inside}** of ${c.nDots}.`,
              out: { inside: cf.inside },
            };
          },
        },
      }),
      check: (c, w) => (w.inside === c.nDots ? true : { ok: false, msg: md`With ${w.size} adults, ${w.inside} of the ${c.nDots} dots are inside the window. Add data.` }),
      solution: c => ({ size: c.n }),
      hints: [md`More adults add more rows to $\Phi$, which raises the precision and pulls the dots together.`, md`Try the largest sample.`],
      feedback: {
        right: c => md`
With all ${c.n} adults the closed form gives a slope of ${fmt(c.full.closed.b, 3)} with SD ${fmt(c.full.closed.bSd, 3)}, and the quadratic approximation ${fmt(c.full.b, 3)} with SD ${fmt(c.full.bSd, 3)}. They agree at every sample size: the optimiser was finding numerically what the formula states exactly. (The small differences come from the different prior on the slope and from treating $\sigma$ as known.)

From 10 to ${c.n} adults the SD of the slope fell from ${fmt(c.fits[10].closed.bSd, 3)} to ${fmt(c.full.closed.bSd, 3)}: more data, more precision, a narrower posterior.`,
        wrong: md`Step through the sample sizes and watch the dots.`,
      },
    },
    {
      kind: 'choice', phase: 'transfer', id: 'rent-one-flat',
      title: 'A different regression',
      body: c => md`
A regression of monthly rent on floor area was fitted to ${c.rent.n} flats. For a floor area of ${c.rent.area} m² it gives:

- 89% interval for the mean: ${c.rent.muLo.toLocaleString('en-US')} to ${c.rent.muHi.toLocaleString('en-US')}
- 89% prediction interval: ${c.rent.prLo} to ${c.rent.prHi.toLocaleString('en-US')}

You are about to view **one** flat of ${c.rent.area} m² from the same market. Which statement is right?`,
      options: c => [
        { text: `Expect its rent between ${c.rent.prLo} and ${c.rent.prHi.toLocaleString('en-US')}; a survey ten times larger would narrow the interval for the mean but leave this range about as wide`, correct: true, why: md`One flat is the mean plus its own deviation. The prediction interval combines uncertainty about the line with the spread of individual flats around it, and that spread is a feature of the market, not of the sample size.` },
        { text: `Expect its rent between ${c.rent.muLo.toLocaleString('en-US')} and ${c.rent.muHi.toLocaleString('en-US')}: that is the model's 89% interval at ${c.rent.area} m²`, misconception: 'mean-uncertainty-is-spread', why: md`That is where the *average* rent of ${c.rent.area} m² flats plausibly lies. Most individual flats fall outside it.` },
        { text: `Expect its rent between ${c.rent.prLo} and ${c.rent.prHi.toLocaleString('en-US')}, but with ten times as many flats in the survey that range would shrink to almost nothing`, misconception: 'more-data-shrinks-everything', why: md`More data pin down the line. They do not make flats of the same size more alike.` },
        { text: 'Either range: they are two estimates of the same thing', why: md`They answer different questions. One is about a mean, the other about a single observation.` },
      ],
      hints: [md`Is the question about the average of many flats of that size, or about one of them?`],
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-linear-regression',
      title: 'From memory',
      body: md`Without looking back: write the two lines that define a linear regression with a centred predictor, say what $\alpha$ and $\beta$ mean, and explain the difference between the interval for the mean and the prediction interval.`,
      model: md`
$y_i \sim \text{Normal}(\mu_i, \sigma)$ and $\mu_i = \alpha + \beta\,(x_i - \bar{x})$. $\alpha$ is the expected outcome at the average value of the predictor, and $\beta$ is the difference in expected outcome per unit of the predictor, among the lines the model considered.

The interval for the mean describes uncertainty about the line, and shrinks with more data. The prediction interval is for one new observation: it adds the scatter $\sigma$ of individuals around the line, which more data do not remove. The slope compares different units and is not, by itself, the effect of changing the predictor.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: c => md`
- A linear regression is a Gaussian model whose mean is a line: $\mu_i = \alpha + \beta\,(x_i - \bar{x})$.
- **Centring** makes $\alpha$ the expected outcome at the average predictor value, which is something you can set a prior for.
- Check priors by drawing lines from them. A Log-Normal prior keeps a slope positive when you know its sign.
- The posterior is a distribution over lines. The slope compares people who differ in weight. It does not say the relationship is truly linear, nor what happens if a weight is changed.
- The **interval for the mean** shrinks with more data. The **prediction interval** also contains $\sigma$ and does not. Both are conditional on the model.
- With known noise and a Gaussian prior the posterior has a closed form, $S_N^{-1} = S_0^{-1} + \Phi^\top\Phi/\sigma^2$, and it agrees with the quadratic approximation (slope ${fmt(c.full.closed.b, 2)} against ${fmt(c.full.b, 2)} here).

Next: what to do when a straight line is the wrong shape.`,
    },
  ],
};
