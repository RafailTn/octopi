import { md, fmt, pct } from '../../../app/runtime/md.js';

// Lotka-Volterra right-hand side. th = [bH, mH, bL, mL].
const rhs = (H, L, th) => [H * (th[0] - th[1] * L), L * (th[2] * H - th[3])];

// One classical Runge-Kutta 4 step of length dt.
const rk4 = (H, L, th, dt) => {
  const a = rhs(H, L, th);
  const b = rhs(H + dt / 2 * a[0], L + dt / 2 * a[1], th);
  const c = rhs(H + dt / 2 * b[0], L + dt / 2 * b[1], th);
  const d = rhs(H + dt * c[0], L + dt * c[1], th);
  return [H + dt / 6 * (a[0] + 2 * b[0] + 2 * c[0] + d[0]), L + dt / 6 * (a[1] + 2 * b[1] + 2 * c[1] + d[1])];
};

const PER = 10;   // integration steps per year
const CAP = 1e6;  // stop runaway trajectories from overflowing
const solve = (th, H0, L0, years = 20) => {
  const t = [0], H = [H0], L = [L0];
  let h = H0, l = L0;
  for (let i = 1; i <= years * PER; i++) {
    [h, l] = rk4(h, l, th, 1 / PER);
    if (!(h < CAP)) h = CAP;
    if (!(l < CAP)) l = CAP;
    t.push(i / PER); H.push(h); L.push(l);
  }
  return { t, H, L };
};

export default {
  id: 'm46-mechanistic',
  title: 'Mechanistic models and differential equations',
  track: 'modelling',
  minutes: 13,
  question: 'Hare and lynx numbers rise and fall in ten-year waves. Can four rates of birth and death, with no term for time at all, produce them?',
  summary: 'Write a model from the process that generates the data, read its parameters as scientific quantities, and separate the hidden state from the noisy observation of it.',
  prereqs: ['m42-measurement-missing'],
  sources: [
    { book: 'sr', chapter: 16, section: '16.1' },
    { book: 'sr', chapter: 16, section: '16.4' },
    { note: '16 - Generalized Linear Madness' },
  ],
  misconceptions: {
    'equilibrium-is-attractor': 'Assuming a system always settles at its steady state',
    'rate-units-ignored': 'Forgetting that a rate per animal of the other species depends on how the animals are counted',
    'reading-is-state': 'Treating a noisy reading as if it were the hidden quantity that drives the process',
  },
  data: { d: 'rethinking/Lynx_Hare' },

  setup({ data, E }) {
    const S = E.summary;
    const year = data.d.map(r => r.Year), hare = data.d.map(r => r.Hare), lynx = data.d.map(r => r.Lynx);
    const n = year.length, y0 = year[0], since = year.map(y => y - y0);

    // Cylinder model: weight is proportional to height cubed.
    const taller = 1.1, heavier = taller ** 3;

    // Sum of squared log residuals of the pelt series around a trajectory.
    const sse = (th, H0, L0) => {
      const s = solve(th, H0, L0, n - 1);
      let q = 0;
      for (let i = 0; i < n; i++) {
        const a = Math.log(hare[i] / Math.max(s.H[i * PER], 1e-9)), b = Math.log(lynx[i] / Math.max(s.L[i * PER], 1e-9));
        q += a * a + b * b;
      }
      return q;
    };
    const rms = (th, H0, L0) => Math.sqrt(sse(th, H0, L0) / (2 * n));

    // Hand-set rates from the note's first simulation, started at the first observed pelt counts.
    const hand = [0.5, 0.05, 0.025, 0.5];
    const eqL = hand[0] / hand[1], eqH = hand[3] / hand[2];
    const handSim = solve(hand, hare[0], lynx[0], 20);
    const handMaxH = S.max(handSim.H), handMinH = S.min(handSim.H);

    // Least squares on the log scale over the four rates and the two starting values.
    const opt = E.fit.minimize(x => { const p = x.map(Math.exp); return sse(p.slice(0, 4), p[4], p[5]); }, [...hand, hare[0], lynx[0]].map(Math.log));
    const est = opt.x.map(Math.exp);
    const th = est.slice(0, 4), H1 = est[4], L1 = est[5];
    const fitRms = rms(th, H1, L1);
    const fit = solve(th, H1, L1, n - 1);

    // Slider-resolution version of the fit (what the learner can reach).
    const thR = [S.round(th[0], 2), S.round(th[1], 3), S.round(th[2], 3), S.round(th[3], 2)];
    const eqHfit = thR[3] / thR[2], eqLfit = thR[0] / thR[1];
    const roundRms = rms(thR, H1, L1), handRms = rms(hand, H1, L1);
    const goal = 0.3;

    // Period of the fitted cycle: time between the first two hare peaks of a long run.
    const long = solve(th, H1, L1, 40);
    const peaks = [];
    for (let i = 1; i < long.H.length - 1; i++) if (long.H[i] > long.H[i - 1] && long.H[i] >= long.H[i + 1]) peaks.push(long.t[i]);
    const period = peaks[1] - peaks[0];
    // Lynx peak follows hare peak.
    const lpeaks = [];
    for (let i = 1; i < long.L.length - 1; i++) if (long.L[i] > long.L[i - 1] && long.L[i] >= long.L[i + 1]) lpeaks.push(long.t[i]);
    const lag = lpeaks.find(t => t > peaks[0]) - peaks[0];

    // Meaning of mL: with no hares, lynx decline exponentially.
    const lynxLost = 1 - Math.exp(-th[3]);
    const noHare = solve(th, 0, 10, 1);
    const lynxLostSim = 1 - noHare.L[PER] / 10;

    // Trapping fraction: if pelts are a share p of the animals, the same pelt curve needs rescaled rates.
    const p = 0.1;
    const thP = [th[0], th[1] * p, th[2] * p, th[3]];
    const scaled = solve(thP, H1 / p, L1 / p, n - 1);
    let scaleErr = 0;
    for (let i = 0; i < fit.H.length; i++) scaleErr = Math.max(scaleErr, Math.abs(p * scaled.H[i] / fit.H[i] - 1), Math.abs(p * scaled.L[i] / fit.L[i] - 1));

    // Observation noise: pelts scatter around the smooth curve, and the scatter does not feed forward.
    const noisy = (sigma, seed) => {
      const r = new E.RNG(`m46-obs-${seed}`);
      return { h: year.map((_, i) => fit.H[i * PER] * Math.exp(r.normal(0, sigma))), l: year.map((_, i) => fit.L[i * PER] * Math.exp(r.normal(0, sigma))) };
    };

    return {
      year, since, hare, lynx, n, y0, taller, heavier, hand, handRms, eqL, eqH, handMaxH, handMinH, th, thR, H1, L1, fitRms, roundRms, goal,
      eqHfit, eqLfit, fit, period, lag, lynxLost, lynxLostSim, p, thP, scaleErr, noisy, rms, solve, iterations: opt.iterations,
      hareMaxYear: year[S.argmax(hare)], lynxMaxYear: year[S.argmax(lynx)],
    };
  },

  claims: [
    c => c.n === 21 && c.y0 === 1900,
    c => Math.abs(c.heavier - 1.331) < 1e-9,
    c => c.eqL === 10 && c.eqH === 20,
    c => c.eqHfit > 25 && c.eqHfit < 45 && c.eqLfit > 15 && c.eqLfit < 25,
    c => c.handMaxH > 2 * c.handMinH,                                      // the hand-set rates cycle, they do not settle
    c => c.handRms > 2 * c.goal,                                           // the widget starts far from the goal
    c => c.fitRms < 0.25 && c.roundRms < c.goal - 0.03,                    // the fit, and its rounded version, reach the goal
    c => Math.abs(c.th[0] - 0.54) < 0.02 && Math.abs(c.th[3] - 0.80) < 0.02,
    c => Math.abs(c.th[1] - 0.027) < 0.002 && Math.abs(c.th[2] - 0.024) < 0.002,
    c => c.period > 9 && c.period < 12,
    c => c.lag > 0.5 && c.lag < 4,                                         // lynx peak after hares
    c => Math.abs(c.lynxLost - c.lynxLostSim) < 1e-4,                      // RK4 reproduces exponential decay
    c => c.scaleErr < 1e-6,                                                // trapping share is not identifiable from pelts alone
    c => c.lynxMaxYear > c.hareMaxYear,
    c => c.lynxLost > 0.5 && c.lynxLost < 0.6,
  ],

  steps: [
    {
      kind: 'read', phase: 'hook',
      title: 'Hares and lynx',
      body: c => md`
The Hudson Bay Company recorded the pelts of snowshoe hares and Canada lynx it bought each year. From ${c.y0} to ${c.year[c.n - 1]} (${c.n} years, in thousands of pelts) both go up and down in waves, the lynx a little behind the hares.

Every model so far was a weighted sum of predictors behind a link function. That skeleton knows nothing about animals. Here is a process story instead: hares breed at a steady rate and die by being eaten; lynx breed when there is food and die at a steady rate. As rates of change of the hare population $H$ and the lynx population $L$:

$$\frac{dH}{dt} = H\,(b_H - m_H L) \qquad \frac{dL}{dt} = L\,(b_L H - m_L)$$

These are the **Lotka-Volterra equations**. Four rates: $b_H$ hare births per hare per year, $m_H$ hare deaths per hare per lynx, $b_L$ lynx births per lynx per hare, $m_L$ lynx deaths per lynx per year.`,
    },
    {
      kind: 'predict', phase: 'hook',
      title: 'What do the equations do?',
      body: c => md`
Take the rates $b_H = ${c.hand[0]}$, $m_H = ${c.hand[1]}$, $b_L = ${c.hand[2]}$, $m_L = ${c.hand[3]}$. With exactly ${fmt(c.eqH, 0)} thousand hares and ${fmt(c.eqL, 0)} thousand lynx, both rates of change are zero and the populations stay put.

Start instead where the data start: ${c.hare[0]} thousand hares and ${c.lynx[0]} thousand lynx. There is no noise, no seasons and no outside disturbance in the equations. What do the two populations do over the next 20 years?`,
      options: [
        { text: 'They rise and fall in repeating waves', correct: true, why: md`The cycle is produced by the coupling alone.` },
        { text: 'They move smoothly to the steady values and stay there', misconception: 'equilibrium-is-attractor', why: md`That is what many systems do, but in these equations nothing damps the motion.` },
        { text: 'The lynx eat all the hares and then die out', why: md`As hares become rare the lynx starve first, which lets the hares recover.` },
      ],
      reveal: c => md`
They cycle. Few lynx, so hares multiply. Many hares, so lynx multiply. Many lynx, so hares crash. Few hares, so lynx starve. Then it repeats. With these hand-set rates the hares swing between about ${fmt(c.handMinH, 0)} and ${fmt(c.handMaxH, 0)} thousand.

The equations have no formula for $H$ at time $t$, so the curve is computed by **numerical integration**: take the current populations, use the equations to get the rates of change, move a small step forward in time, repeat. This lesson uses a Runge-Kutta step, a more accurate relative of that recipe, ${PER} times per year.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'Fit it by hand',
      body: c => md`
Dots: the real pelt counts. Curves: the Lotka-Volterra solution for the rates on the sliders, starting from ${fmt(c.H1, 1)} hares and ${fmt(c.L1, 1)} lynx.

The readout gives the **typical miss**: the root mean square difference between the logarithm of each pelt count and the logarithm of the curve. A miss of ${c.goal} means a typical point is off the curve by a factor of about ${fmt(Math.exp(c.goal), 2)}.

Try each slider alone first and see what it does to the height and the length of the waves.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          height: 340,
          controls: [
            { id: 'bH', label: 'hare birth rate b_H', min: 0.1, max: 1.5, step: 0.01, value: c.hand[0] },
            { id: 'mH', label: 'hare death rate per lynx m_H', min: 0.005, max: 0.1, step: 0.001, value: c.hand[1] },
            { id: 'bL', label: 'lynx birth rate per hare b_L', min: 0.005, max: 0.1, step: 0.001, value: c.hand[2] },
            { id: 'mL', label: 'lynx death rate m_L', min: 0.1, max: 1.5, step: 0.01, value: c.hand[3] },
          ],
          view: s => {
            const th = [s.bH, s.mH, s.bL, s.mL];
            const sol = c.solve(th, c.H1, c.L1, c.n - 1), miss = c.rms(th, c.H1, c.L1);
            const clip = v => Math.min(v, 130), xs = sol.t;
            return {
              x: [-0.5, c.n - 0.5], y: [0, 100], xLabel: `years after ${c.y0}`, yLabel: 'thousands of pelts',
              curves: [{ x: xs, y: sol.H.map(clip), color: 1, label: 'hares (model)' }, { x: xs, y: sol.L.map(clip), color: 3, dash: true, label: 'lynx (model)' }],
              points: [{ xs: c.since, ys: c.hare, color: 1, r: 4, label: 'hare pelts' }, { xs: c.since, ys: c.lynx, color: 3, r: 4, label: 'lynx pelts' }],
              readout: md`Typical miss on the log scale: **${fmt(miss, 2)}**. Steady state at ${fmt(s.mL / s.bL, 0)} hares and ${fmt(s.bH / s.mH, 0)} lynx.`,
              out: { miss },
            };
          },
        },
      }),
      goal: c => `Bring the typical miss below ${c.goal}.`,
      done: (c, w) => w.miss < c.goal,
      solution: c => ({ bH: c.thR[0], mH: c.thR[1], bL: c.thR[2], mL: c.thR[3] }),
      hints: [md`The waves in the data are about ten years long. The hare birth rate and the lynx death rate mostly set that length.`, c => md`Try a lynx death rate near ${c.thR[3]}, then adjust the two small rates until the heights match.`],
      feedback: {
        right: (c, w) => md`
Typical miss ${fmt(w.miss, 2)}. A computer search for the smallest miss (least squares on the log scale, over the four rates and the two starting values) lands at $b_H = ${fmt(c.th[0], 2)}$, $m_H = ${fmt(c.th[1], 3)}$, $b_L = ${fmt(c.th[2], 3)}$, $m_L = ${fmt(c.th[3], 2)}$ with a miss of ${fmt(c.fitRms, 2)}. The starting values on this screen come from that search.

Four rates reproduce two waves of ${fmt(c.period, 1)} years with the lynx peak about ${fmt(c.lag, 1)} years behind the hare peak. No lagged terms and no seasonal terms were added: the timing falls out of the mechanism. This is a point estimate with no uncertainty. The book's model is Bayesian, with priors on every rate and the equations solved inside the sampler, and is not run here.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'A model you derive, not one you pick',
      body: c => md`
A **mechanistic model** is written from the process that generates the data. Its form is derived, not chosen from a menu:

$$\frac{d\qb{H}}{dt} = \qb{H}\,(b_H - m_H \qd{L}) \qquad \frac{d\qd{L}}{dt} = \qd{L}\,(b_L \qb{H} - m_L)$$

In the figure the solid curve is the [[b:hare population]] $\qb{H}$ and the dashed curve the [[d:lynx population]] $\qd{L}$, at the least-squares rates. Each term of the equations is something animals do: $b_H \qb{H}$ is hares being born, $m_H \qd{L} \qb{H}$ is hares being eaten.

The parameters are quantities with units, not slopes. A hare birth rate of ${fmt(c.th[0], 2)} per hare per year, or a lynx death rate of ${fmt(c.th[3], 2)} per year, can be checked against what field biologists know, and can be given priors with content: a death rate cannot be negative, and 50 per year would be nonsense.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          height: 300, directLabels: false,
          view: () => ({
            x: [-0.5, c.n - 0.5], y: [0, 100], xLabel: `years after ${c.y0}`, yLabel: 'thousands of pelts',
            curves: [{ x: c.fit.t, y: c.fit.H, color: 1, label: 'hares (model)' }, { x: c.fit.t, y: c.fit.L, color: 3, dash: true, label: 'lynx (model)' }],
            points: [{ xs: c.since, ys: c.hare, color: 1, r: 4, label: 'hare pelts' }, { xs: c.since, ys: c.lynx, color: 3, r: 4, label: 'lynx pelts' }],
          }),
        },
      }),
    },
    {
      kind: 'read', phase: 'name',
      title: 'Two layers: populations and pelts',
      body: md`
The data are pelts, not animals. The full model has two layers:

- the **hidden state**: the populations, which follow the equations;
- the **observation**: each pelt count is a noisy reading of the share of the population that trappers caught.

In the figure the curves are the fitted populations and the dots are **simulated** pelt counts, not the real ones: each is the curve's value that year multiplied by an independent log-normal error. Raise the noise and draw new samples. The dots get jagged. The curves do not move.

A bad trapping year does not make next year's hares scarcer. The error is in the reading, not in the population, so it does not feed forward. Putting all the randomness in the observation layer is a simplification: real populations also get random shocks.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          height: 300, directLabels: false,
          controls: [{ id: 'sigma', label: 'observation noise (log scale)', min: 0, max: 0.6, step: 0.05, value: 0.25 }, { id: 'again', label: 'New simulated pelts', type: 'button' }],
          view: s => {
            const o = c.noisy(s.sigma, s.again), xs = c.fit.t, clip = v => Math.min(v, 118);
            return {
              x: [-0.5, c.n - 0.5], y: [0, 120], xLabel: `years after ${c.y0}`, yLabel: 'thousands of pelts',
              curves: [{ x: xs, y: c.fit.H, color: 1, label: 'hare population curve' }, { x: xs, y: c.fit.L, color: 3, dash: true, label: 'lynx population curve' }],
              points: [{ xs: c.since, ys: o.h.map(clip), color: 1, r: 4, label: 'simulated hare pelts' }, { xs: c.since, ys: o.l.map(clip), color: 3, r: 4, label: 'simulated lynx pelts' }],
              readout: md`Noise ${fmt(s.sigma, 2)}: a typical pelt count is off its curve by a factor of about ${fmt(Math.exp(s.sigma), 2)}. The real data sit at about ${fmt(c.fitRms, 2)}.`,
            };
          },
        },
      }),
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example: reading the steady state off the equations',
      body: c => md`
Hares change at the rate $\frac{dH}{dt} = H\,(b_H - m_H L)$ and lynx at $\frac{dL}{dt} = L\,(b_L H - m_L)$. Take $b_H = ${c.hand[0]}$, $m_H = ${c.hand[1]}$, $b_L = ${c.hand[2]}$, $m_L = ${c.hand[3]}$. At what population sizes does nothing change?`,
      lines: [
        md`Hares stop changing when their bracket is zero: $b_H - m_H L = 0$. Births per hare equal deaths per hare.`,
        c => md`Solve for the lynx: $L = b_H / m_H = ${c.hand[0]} / ${c.hand[1]} = ${fmt(c.eqL, 0)}$. The hare equation fixes the number of *lynx*, because lynx are what kills hares.`,
        c => md`Lynx stop changing when $b_L H - m_L = 0$: $H = m_L / b_L = ${c.hand[3]} / ${c.hand[2]} = ${fmt(c.eqH, 0)}$.`,
        c => md`So ${fmt(c.eqH, 0)} thousand hares and ${fmt(c.eqL, 0)} thousand lynx is the steady state. Each is a ratio of two rates, and itself a quantity with a meaning: a number of animals.`,
      ],
      ask: c => md`Suppose there are fewer than ${fmt(c.eqL, 0)} thousand lynx. What happens to the hares, and why?`,
      options: [
        { text: 'They grow: the bracket is positive, so births per hare exceed deaths per hare', correct: true, why: md`With few lynx, $m_H L$ is smaller than $b_H$, so $dH/dt$ is positive. More hares then feed more lynx, which is how the cycle starts.` },
        { text: 'They stay constant: the system sits at its steady state', misconception: 'equilibrium-is-attractor', why: md`The steady state needs both populations at their steady values. Away from it nothing pulls the system back, and it circles around instead.` },
        { text: 'They shrink: fewer lynx means the whole system is running down', misconception: 'slip', why: md`Lynx enter the hare equation only as a cause of death. Fewer lynx means fewer hares eaten.` },
      ],
    },
    {
      kind: 'numeric', phase: 'practice', id: 'lynx-steady-state', support: true,
      body: c => md`
In the Lotka-Volterra equations, lynx change at the rate

$$\frac{dL}{dt} = L\,(b_L H - m_L)$$

A fit to pelt records gives $b_L = ${c.thR[2]}$ lynx births per lynx per thousand hares and $m_L = ${c.thR[3]}$ lynx deaths per lynx per year. At how many **thousand hares** does the lynx population stop changing?`,
      answer: c => ({ value: c.eqHfit, tol: 0.6 }),
      digits: 1,
      hints: [md`The lynx population is steady when the bracket is zero.`, md`Solve $b_L H - m_L = 0$ for $H$.`],
      feedback: {
        right: c => md`$H = m_L / b_L = ${c.thR[3]} / ${c.thR[2]} \approx ${fmt(c.eqHfit, 1)}$ thousand. With fewer hares than that the lynx decline, with more they grow.`,
        wrong: c => md`Set the bracket to zero: $b_L H = m_L$, so $H = ${c.thR[3]} / ${c.thR[2]} \approx ${fmt(c.eqHfit, 1)}$.`,
      },
    },
    {
      kind: 'numeric', phase: 'practice', id: 'lynx-lost-share',
      body: c => md`
A predator-prey model fitted to pelt records gives a lynx death rate of $m_L = ${fmt(c.th[3], 2)}$ per year.

Suppose the hares vanish completely. The lynx equation becomes $\frac{dL}{dt} = -m_L L$, whose solution is $L(t) = L(0)\,e^{-m_L t}$.

What **share of the lynx** is gone after one year?`,
      answer: c => ({ value: c.lynxLost, tol: 0.012 }),
      digits: 2,
      hints: [md`The share remaining after one year is $e^{-m_L}$.`, c => md`Compute $1 - e^{-${fmt(c.th[3], 2)}}$.`],
      feedback: {
        right: c => md`$1 - e^{-${fmt(c.th[3], 2)}} = ${fmt(c.lynxLost, 2)}$: a bit more than half the lynx lost in a year without food. That is a claim about animals, and a field biologist could tell you whether it is absurd. A regression coefficient on "hares last year" offers nothing to check in that way.`,
        wrong: c => md`After one year a share $e^{-m_L} = ${fmt(1 - c.lynxLost, 2)}$ remains, so $1 - ${fmt(1 - c.lynxLost, 2)} = ${fmt(c.lynxLost, 2)}$ is gone. (The rate ${fmt(c.th[3], 2)} is not itself the share lost, because the population shrinks continuously through the year.)`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'trapping-share',
      title: 'Pelts are not populations',
      body: c => md`
A Lotka-Volterra model, $\frac{dH}{dt} = H(b_H - m_H L)$ and $\frac{dL}{dt} = L(b_L H - m_L)$, was fitted to pelt counts as if pelts were the whole population. Suppose instead trappers took only ${pct(c.p, 0)} of the animals, so the true populations were ten times larger.

Which of the four fitted rates would have to change to draw exactly the same pelt curves?`,
      options: [
        { text: 'Only the two interaction rates, m_H and b_L', correct: true, why: c => md`They are "per lynx" and "per hare", so they depend on how animals are counted. With ten times more animals, each lynx must matter ten times less to a hare and each hare ten times less to a lynx: $m_H = ${fmt(c.thP[1], 4)}$ and $b_L = ${fmt(c.thP[2], 4)}$ instead of ${fmt(c.th[1], 3)} and ${fmt(c.th[2], 3)}. Integrating with these values gives the same pelt curves to within one part in a million. So pelts alone cannot tell you the trapping share: every value fits equally well. The book's model handles this with an informative prior on the share, and learns only relative population sizes.` },
        { text: 'All four rates', misconception: 'rate-units-ignored', why: md`The birth rate of hares and the death rate of lynx are per animal per year. Counting ten times more animals does not change them.` },
        { text: 'None: the rates do not depend on how many animals there are', misconception: 'rate-units-ignored', why: md`Two of them do, because they multiply the size of the other population.` },
      ],
      hints: [md`Look at the units of each rate. Which ones mention the other species?`],
    },
    {
      kind: 'choice', phase: 'practice', id: 'autoregressive-shortcut',
      body: md`
A common shortcut for a time series of pelt counts is to regress this year's count on last year's counts (an autoregressive model).

In a two-layer model, pelts are noisy readings of hidden populations, and the populations follow the predator-prey equations. What is the main thing wrong with the shortcut?`,
      options: [
        { text: 'It treats last year\'s noisy reading as the cause of this year\'s value, when the cause is last year\'s true population', correct: true, why: md`The reading is a downstream effect of the hidden state and causes nothing. Using it as the predictor is the measurement-error problem again: error in a predictor distorts the estimated relationship. The two-layer model keeps the error where it arises.` },
        { text: 'Regression cannot be used on data that go up and down', misconception: 'slip', why: md`A lagged regression can produce waves and can predict them reasonably. The objection is about what its terms mean, not whether it can bend.` },
        { text: 'It has too few parameters to fit two cycles', why: md`It often has as many or more. A Lotka-Volterra fit uses four rates and two starting values.` },
        { text: 'It predicts worse, so it must be the wrong causal model', misconception: 'prediction-is-causation', why: md`Predictive accuracy does not identify causal structure. A lagged regression might even predict well. Its coefficients still would not be birth or death rates.` },
      ],
      hints: [md`Ask what, in the real world, makes next year's hare population what it is: the animals alive now, or the number written in the ledger?`],
    },
    {
      kind: 'numeric', phase: 'transfer', id: 'cylinder-scaling',
      title: 'A different mechanism: geometry',
      body: c => md`
Mechanistic models are not only about populations. Treat a person as a cylinder of height $h$ whose radius is a fixed share $p$ of the height. The volume is $\pi (ph)^2 h$, and if weight is $k$ times volume,

$$W = k\,\pi\,p^2\,h^3$$

with $k$ and $p$ the same for everyone. One person is ${pct(c.taller - 1, 0)} taller than another. By what **factor** does the model say they are heavier? (Enter the ratio of the two weights.)`,
      answer: c => ({ value: c.heavier, tol: 0.012 }),
      digits: 3,
      hints: [md`Only $h$ differs between the two people, so the ratio of weights is the ratio of $h^3$.`, c => md`Compute $${c.taller}^3$.`],
      feedback: {
        right: c => md`$${c.taller}^3 = ${fmt(c.heavier, 3)}$: about ${pct(c.heavier - 1, 0)} heavier for ${pct(c.taller - 1, 0)} more height. Nobody is a cylinder, but the exponent 3 is not estimated. It comes from geometry, and $p$ and $k$ mean something (a body proportion, a density). On the log scale the model is $\log W = \text{constant} + 3 \log h$: a linear model whose slope is fixed by theory.`,
        wrong: c => md`Height enters as $h^3$, so the weight ratio is $${c.taller}^3 = ${fmt(c.heavier, 3)}$, not ${c.taller}.`,
      },
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-mechanistic',
      title: 'From memory',
      body: md`Without looking back: what makes a model mechanistic, what is gained from its parameters, and what are the two layers of the hare and lynx model?`,
      model: md`
A mechanistic model is written from the process that generates the data (birth and death rates, geometry), so its form is derived, not picked from a menu of linear models. Its parameters are quantities with units and meaning, which can be checked against outside knowledge and given informative priors.

The hare and lynx model has a hidden state (the populations, which follow the differential equations, solved by numerical integration) and an observation layer (pelts, a noisy share of the populations). Error in a reading does not feed forward into next year's population, and the trapping share cannot be learned from pelts alone.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: c => md`
- A **mechanistic model** is written from the process: geometry for the cylinder, birth and death rates for hares and lynx. Its form is derived, not chosen from a menu.
- Its parameters are quantities with units and meaning ($m_L = ${fmt(c.th[3], 2)}$ per year means about ${pct(c.lynxLost, 0)} of unfed lynx lost in a year), so they can be checked against outside knowledge and given informative priors.
- Differential equations without a closed-form solution are solved by **numerical integration**, one small time step after another.
- Keep two layers apart: the **hidden state** (populations) evolves by the mechanism; the **observation** (pelts) is a noisy share of it. Error in the reading does not feed forward.
- A mechanistic model shows what the data cannot tell you. Here the trapping share is not identified by pelts alone. And it is wrong in ways you can name: hares have other predators, so lynx alone probably do not drive the hare cycle.

Next: stepping back from single models to how results get selected.`,
    },
  ],
};
