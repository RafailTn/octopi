import { md, fmt, pct } from '../../../app/runtime/md.js';

const big = n => (Number.isFinite(n) ? Math.round(n).toLocaleString('en-GB') : '–');

export default {
  id: 'm28-hmc',
  title: 'Hamiltonian Monte Carlo',
  track: 'modelling',
  minutes: 13,
  question: 'Metropolis guesses a direction and usually guesses badly. How can a sampler use the shape of the posterior to make distant proposals that are still accepted?',
  summary: 'Explain how Hamiltonian Monte Carlo turns the posterior into a surface a particle glides over, compute an acceptance probability from the energy error, say what its two settings do, and read a divergence as a warning.',
  prereqs: ['m27-metropolis'],
  sources: [
    { book: 'sr', chapter: 9, section: '9.3' },
    { book: 'sr', chapter: 9, section: '9.4' },
    { note: '09 - Markov Chain Monte Carlo' },
  ],
  misconceptions: {
    'sampler-is-optimiser': 'Expecting a sampler to roll to the most probable value and stay there',
    'energy-exactly-conserved': 'Assuming the simulated path conserves energy exactly, as the true path does',
    'more-draws-fix-everything': 'Expecting a longer run to repair a sampler that cannot enter part of the posterior',
    'hmc-accepts-by-height': 'Thinking the Hamiltonian accept step compares posterior heights as Metropolis does, instead of total energy',
  },

  setup({ E }) {
    // The same correlated two-parameter posterior as in the Metropolis lesson.
    const rho = 0.9, t = E.mcmc.targets.gaussian(rho);
    const xOf = runs => runs.map(r => r.chain.map(v => v[0]));
    const seeds = [1, 2, 3, 4], draws = 2000, total = seeds.length * draws;

    // Metropolis at its well-tuned step size against HMC, 4 chains of 2,000 draws each.
    const metRuns = seeds.map(s => E.mcmc.metropolis(t.logp, [0, 0], { steps: draws, scale: 1, seed: s }));
    const met = { ess: E.mcmc.ess(xOf(metRuns)), accept: E.summary.mean(metRuns.map(r => r.acceptRate)) };
    const hmcRun = (eps, L) => {
      const runs = seeds.map(s => E.mcmc.hmc(t.logp, [0, 0], { steps: draws, eps, L, seed: s, grad: t.grad, divergenceThreshold: 10 }));
      return { eps, L, ess: E.mcmc.ess(xOf(runs)), accept: E.summary.mean(runs.map(r => r.acceptRate)), divergences: E.summary.sum(runs.map(r => r.divergences)), sd: E.summary.sd(xOf(runs).flat()) };
    };
    const hmc = hmcRun(0.3, 7), tiny = hmcRun(0.02, 3), big2 = hmcRun(0.7, 15);
    // Cost: one Metropolis draw evaluates the posterior once, one HMC draw evaluates its gradient L times.
    const perEvalMet = met.ess / total, perEvalHmc = hmc.ess / (total * hmc.L);

    // One trajectory, followed step by step: energy, distance travelled, the U-turn.
    const q0 = [-1.5, -1.3], p0 = [1.0, 0.6];
    const H = (q, p) => -t.logp(q) + 0.5 * (p[0] ** 2 + p[1] ** 2);
    const traj = (eps, L) => {
      const r = E.mcmc.leapfrog(t.grad, q0, p0, eps, L);
      return { path: r.path, end: r.q, dH: H(r.q, r.p) - H(q0, p0), dist: Math.hypot(r.q[0] - q0[0], r.q[1] - q0[1]) };
    };
    const epsStep = 0.1, Lmax = 100;
    const dists = Array.from({ length: Lmax }, (_, i) => traj(epsStep, i + 1).dist);
    const Lbest = E.summary.argmax(dists) + 1, maxDist = dists[Lbest - 1];
    const later = dists.slice(Lbest);
    const Lback = Lbest + E.summary.argmin(later) + 1, backDist = dists[Lback - 1];
    // Largest energy error met along one path of length 6, against step size.
    const energy = [0.05, 0.1, 0.3, 0.6, 0.7].map(eps => {
      const L = Math.round(6 / eps);
      let worst = 0;
      for (let l = 1; l <= L; l++) worst = Math.max(worst, Math.abs(traj(eps, l).dH));
      return { eps, L, worst, endDH: traj(eps, L).dH };
    });

    // Contour ellipses of the posterior (1 and 2 standard deviations) for the trajectory plot.
    const a = Math.sqrt(1 + rho), b = Math.sqrt(1 - rho);
    const ellipse = r => {
      const xs = [], ys = [];
      for (let i = 0; i <= 120; i++) { const th = (2 * Math.PI * i) / 120, u = r * a * Math.cos(th), v = r * b * Math.sin(th); xs.push((u - v) / Math.SQRT2); ys.push((u + v) / Math.SQRT2); }
      return { x: xs, y: ys };
    };

    // Worked energy example, and the practice version.
    const exU = 2.0, exP = [1, -2], exK = 0.5 * (exP[0] ** 2 + exP[1] ** 2), exH = exU + exK;
    const exRise = 0.2, exEnd = exH + exRise, exAccept = Math.exp(-exRise);
    const prStart = 3.1, prEnd = 3.6, prRise = prEnd - prStart, prAccept = Math.exp(-prRise);

    // Transfer: plain gradient descent on the same surface ends at the bottom of the valley.
    let g = q0.slice();
    const gdSteps = 500, gdRate = 0.05;
    for (let i = 0; i < gdSteps; i++) { const gr = t.grad(g); g = [g[0] + gdRate * gr[0], g[1] + gdRate * gr[1]]; }
    const gdEnd = Math.hypot(g[0], g[1]);

    return {
      rho, met, hmc, tiny, big: big2, total, draws, perEvalMet, perEvalHmc, evalRatio: perEvalHmc / perEvalMet, valleyWidth: Math.sqrt(1 - rho), stableBelow: 2 * Math.sqrt(1 - rho),
      traj, epsStep, Lmax, dists, Lbest, maxDist, Lback, backDist, energy, ellipses: [ellipse(1), ellipse(2)], q0,
      exU, exP, exK, exH, exRise, exEnd, exAccept, prStart, prEnd, prRise, prAccept, gdSteps, gdEnd,
    };
  },

  claims: [
    c => c.hmc.ess > 10 * c.met.ess,                          // the effective-sample-size advantage per draw
    c => c.hmc.accept > 0.9 && c.met.accept < 0.5,
    c => c.evalRatio > 2,                                     // still ahead after paying for L gradient evaluations per draw
    c => c.hmc.divergences === 0,
    c => c.tiny.ess < c.met.ess && c.tiny.accept > 0.99,      // short trajectories crawl like a random walk
    c => c.big.divergences === c.total && c.big.accept === 0, // too large a step: every trajectory diverges
    c => c.exK === 2.5 && c.exH === 4.5 && Math.abs(c.exEnd - 4.7) < 1e-12,
    c => Math.abs(c.exAccept - 0.819) < 0.001,
    c => Math.abs(c.prRise - 0.5) < 1e-12 && Math.abs(c.prAccept - 0.607) < 0.001,
    c => c.energy[0].worst < 0.02 && c.energy[1].worst < 0.05 && c.energy[2].worst < 1 && c.energy[3].worst < 10,
    c => c.energy[4].worst > 1000 && c.energy[4].endDH > 1000,
    c => c.energy.every((e, i) => i === 0 || e.worst > c.energy[i - 1].worst),
    c => c.energy[3].eps < c.stableBelow && c.energy[4].eps > c.stableBelow,          // leapfrog on a Gaussian is stable while eps < 2 x the narrowest SD
    c => c.Lbest > 25 && c.Lbest < 45 && c.Lback > 60 && c.Lback < 100,
    c => c.backDist < 0.2 * c.maxDist,                        // the U-turn: back near the start
    c => c.dists[4] < 0.9 * c.maxDist,                        // the figure's initial L = 5 does not meet the goal
    c => c.gdEnd < 1e-3 && Math.abs(c.hmc.sd - 1) < 0.1,      // descent ends at the mode; HMC draws keep the posterior's spread
  ],

  steps: [
    {
      kind: 'read', phase: 'hook',
      title: 'Stop guessing where to go',
      body: c => md`
Metropolis proposes a jump in a random direction and then asks whether it was a good idea. On a narrow diagonal ridge (two parameters with correlation ${c.rho}) most directions point off the ridge. Even at its best step size, ${big(c.total)} draws were worth about **${fmt(c.met.ess, 0)}** independent ones.

**Hamiltonian Monte Carlo (HMC)** replaces the guess with a small physics simulation.

Turn the posterior upside down: plot the **negative log posterior** as a height. The most probable parameter values are now the floor of a valley, and improbable values are high on its walls.

Put a frictionless particle at the current parameter values, give it a random flick, and let it glide for a while. Where it stops is the proposal.`,
    },
    {
      kind: 'predict', phase: 'hook',
      title: 'A marble in a trough',
      body: md`
The particle glides without friction over the negative log posterior. Think of a marble flicked in a long, narrow trough.

What does the shape of the surface do to its path?`,
      options: [
        { text: 'Steep walls turn it back quickly, and along the flat floor it travels far', correct: true, why: md`The slope is what steers it. A steep wall means the posterior is falling off fast, and the particle is pushed back towards probable values.` },
        { text: 'It rolls to the lowest point and stops there', misconception: 'sampler-is-optimiser', why: md`That would need friction. Without it, the particle keeps the energy it was given and overshoots the bottom every time. A particle that settled at the bottom would be an optimiser, not a sampler.` },
        { text: 'It moves in a straight line in the direction of the flick', why: md`Only on a perfectly flat surface. Any slope bends the path, and that bending is the information Metropolis never uses.` },
      ],
      reveal: md`
The slope of the surface is the **gradient** of the log posterior. HMC reads it all along the glide, so the path should bend to follow the valley instead of climbing out of it.

The next figure shows one such path on the correlated posterior.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'One glide',
      body: c => md`
The ovals mark the posterior (1 and 2 standard deviations). The path is one glide from the dot at the lower left, after one flick. The computer follows it in small steps of fixed size, and the slider sets **how many steps** it takes.

Watch whether the path follows the valley, and how far the end point gets from the start.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          controls: [{ id: 'L', label: 'number of steps', min: 1, max: c.Lmax, step: 1, value: 5 }],
          height: 340,
          view: s => {
            const tr = c.traj(c.epsStep, s.L);
            return {
              x: [-4.2, 4.2], y: [-3.2, 3.2], xLabel: 'parameter 1', yLabel: 'parameter 2',
              curves: [
                { ...c.ellipses[0], color: 'var(--muted)', width: 1, opacity: 0.7 },
                { ...c.ellipses[1], color: 'var(--muted)', width: 1, opacity: 0.7 },
                { x: tr.path.map(v => v[0]), y: tr.path.map(v => v[1]), color: 0, width: 2 },
              ],
              points: [
                { xs: [c.q0[0]], ys: [c.q0[1]], color: 1, r: 6, label: 'start' },
                { xs: [tr.end[0]], ys: [tr.end[1]], color: 0, r: 6, label: 'end of the path (the proposal)' },
              ],
              readout: md`**${s.L}** steps: the proposal is **${fmt(tr.dist, 2)}** from the start.`,
              out: { dist: tr.dist, dH: tr.dH },
            };
          },
        },
      }),
      goal: 'Find a number of steps that puts the proposal as far from the start as it gets (within 10% of the farthest). Then keep going and see what happens.',
      done: (c, w) => w.dist >= 0.9 * c.maxDist,
      solution: c => ({ L: c.Lbest }),
      feedback: {
        right: c => md`
The path runs along the valley floor and turns at the walls, as predicted. The farthest point, ${fmt(c.maxDist, 2)} away, comes at about ${c.Lbest} steps.

Keep going and the particle swings back: at ${c.Lback} steps it is within ${fmt(c.backDist, 2)} of where it started, ${c.Lback} steps of work spent to propose almost no move. That is the **U-turn problem**. Too few steps and the proposal is close to the start, like a Metropolis step. Too many and the glide comes home.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'Energy is the bookkeeping',
      body: md`
The particle has two kinds of energy.

- **Potential energy** $U$: its height, the negative log posterior at its position.
- **Kinetic energy** $K = \tfrac12 \sum_i p_i^2$, where $p_i$ is its **momentum** for parameter $i$. The flick draws each $p_i$ from a standard normal.

The total, $H = U + K$, is the **Hamiltonian**. On the true frictionless path $H$ never changes.

A computer cannot follow the true path. In the figure, [[a:the path]] was $\qa{L}$ straight steps of size $\qa{\epsilon}$ from [[b:the start]] (the **leapfrog** method), re-reading the gradient at each step. Those are the two settings of HMC: the **step size** $\epsilon$ and the **number of steps** $L$.

Straight pieces make $H$ drift a little. A Metropolis step on that **energy error** $\Delta H = H_\text{end} - H_\text{start}$ corrects for it:

$$P(\text{accept}) = \min\!\left(1,\ e^{-\Delta H}\right)$$`,
    },
    {
      kind: 'predict', phase: 'name',
      title: 'When the steps get too long',
      body: c => md`
One glide on the correlated posterior is simulated five times over the same path length with different step sizes $\epsilon$ (fewer, longer steps each time). For each, record the largest energy error met anywhere along the path.

The valley is narrow: across it, the posterior has a standard deviation of about ${fmt(c.valleyWidth, 2)}. What happens to the energy error as the steps get longer?`,
      options: [
        { text: 'It stays small for small steps, then blows up once a single step is long compared with the width of the valley', correct: true, why: md`Small straight pieces track a curve well. Past a threshold, each step overshoots the opposite wall by more than the last one.` },
        { text: 'It grows in proportion to the step size', why: md`For small steps it grows gently, but there is a threshold beyond which the simulation becomes unstable and the error explodes.` },
        { text: 'It stays at zero, because energy is conserved', misconception: 'energy-exactly-conserved', why: md`Energy is conserved on the true path. The computer follows straight pieces, and the approximation gets worse as the pieces get longer.` },
      ],
      reveal: c => md`
Largest energy error along the path, for the same start and the same flick:

${c.energy.map(e => `- $\\epsilon = ${e.eps}$ (${e.L} steps): ${e.worst < 10 ? `$${fmt(e.worst, 4)}$` : 'more than 1,000'}`).join('\n')}

Up to $\epsilon = ${c.energy[3].eps}$ the error stays bounded, and it shrinks fast as the steps shorten. At $\epsilon = ${c.energy[4].eps}$ it grows with every step, and the end point is never accepted. For this posterior the simulation is stable only while $\epsilon$ is below twice the narrow standard deviation, about ${fmt(c.stableBelow, 2)}.

A trajectory whose energy error is enormous is called a **divergent transition**, or **divergence**. The particle has been thrown out of the valley by the arithmetic, not by the physics. It is rejected, and the sampler reports that it happened.`,
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example: energy and acceptance',
      body: c => md`
A particle sits where the negative log posterior is $U = ${fmt(c.exU, 1)}$. The flick gives it momentum $(${c.exP[0]},\ ${c.exP[1]})$ for the two parameters. After the leapfrog steps, the total energy at the end point is ${fmt(c.exEnd, 1)}. With what probability is the end point accepted?`,
      lines: [
        c => md`Kinetic energy at the start: $K = \tfrac12\left(${c.exP[0]}^2 + (${c.exP[1]})^2\right) = ${fmt(c.exK, 1)}$.`,
        c => md`Total energy at the start: $H = U + K = ${fmt(c.exU, 1)} + ${fmt(c.exK, 1)} = ${fmt(c.exH, 1)}$.`,
        c => md`Energy error: $\Delta H = ${fmt(c.exEnd, 1)} - ${fmt(c.exH, 1)} = ${fmt(c.exRise, 1)}$. A perfect simulation would give 0.`,
        c => md`$P(\text{accept}) = \min(1, e^{-${fmt(c.exRise, 1)}}) = ${fmt(c.exAccept, 3)}$.`,
      ],
      ask: md`The end point may be far from the start, in a place with a quite different posterior height. Why is it still accepted with high probability?`,
      options: [
        { text: 'The accept step compares total energy, which an exact glide would conserve. It only has to cancel the small error of the straight-step simulation', correct: true, why: md`As the particle climbs to a less probable place it slows by a matching amount, so $H$ barely changes whatever the distance. That is why HMC acceptance rates are usually high.` },
        { text: 'The glide always ends at a more probable place than it started', misconception: 'sampler-is-optimiser', why: md`It often ends somewhere less probable. A sampler has to visit less probable values in proportion, and the random flick supplies the energy to climb.` },
        { text: 'The accept step compares the posterior height at the two points, and the two heights are usually close', misconception: 'hmc-accepts-by-height', why: md`That is the Metropolis rule. Here the comparison is of $H = U + K$, and the kinetic part absorbs the difference in height.` },
      ],
    },
    {
      kind: 'numeric', phase: 'practice', id: 'hmc-accept-from-energy', support: true,
      title: 'Your turn',
      body: c => md`
A Hamiltonian Monte Carlo trajectory starts with total energy $H_\text{start} = ${fmt(c.prStart, 1)}$ and ends with $H_\text{end} = ${fmt(c.prEnd, 1)}$.

$$\Delta H = H_\text{end} - H_\text{start}, \qquad P(\text{accept}) = \min\!\left(1,\ e^{-\Delta H}\right)$$

With what probability is the end point accepted?`,
      answer: c => ({ value: c.prAccept, tol: 0.006 }),
      digits: 3,
      hints: [c => md`$\Delta H = ${fmt(c.prEnd, 1)} - ${fmt(c.prStart, 1)} = ${fmt(c.prRise, 1)}$. Compute $e^{-${fmt(c.prRise, 1)}}$.`],
      feedback: {
        right: c => md`$\Delta H = ${fmt(c.prRise, 1)}$ and $e^{-${fmt(c.prRise, 1)}} \approx ${fmt(c.prAccept, 3)}$. Had the energy fallen instead of risen, the probability would be 1.`,
        wrong: c => md`Subtract first: $\Delta H = ${fmt(c.prRise, 1)}$. Then $\min(1, e^{-\Delta H}) \approx ${fmt(c.prAccept, 3)}$.`,
      },
    },
    {
      kind: 'interact', phase: 'practice', id: 'hmc-beats-metropolis',
      title: 'Same ridge, two samplers',
      body: c => md`
A posterior for two parameters with correlation ${c.rho}. The sampler starts as Metropolis at its best step size. The other choice is Hamiltonian Monte Carlo with $\epsilon = ${c.hmc.eps}$ and $L = ${c.hmc.L}$, whose last few trajectories are drawn as curves while the chain is short.

**Draw 2,000 samples and reach an effective sample size above 500.** Try Metropolis first and note what it reaches.`,
      widget: c => ({
        type: 'chain',
        params: {
          target: 'gaussian', targetArg: c.rho, n: 0, maxN: 2000, seed: 3, scale: 1, eps: c.hmc.eps, L: c.hmc.L,
          controls: [{ id: 'sampler', label: 'sampler', options: ['metropolis', 'hmc'], value: 'metropolis' }],
        },
      }),
      check: (c, w) => (w.n >= 2000 && w.ess > 500 ? true : { ok: false, msg: w.n < 2000 ? md`Draw 2,000 samples first (press **+500** four times).` : md`Metropolis: ${big(w.n)} samples, ${pct(w.acceptRate, 0)} accepted, effective sample size about ${fmt(w.ess, 0)}. Switch the sampler.` }),
      solution: () => ({ sampler: 'hmc', n: 2000 }),
      wrongExample: () => ({ sampler: 'metropolis', n: 2000 }),
      hints: [md`Press **+500** until the chain has 2,000 samples, then read the effective sample size under the plot.`, md`Only one of the two samplers gets there. Switch and compare the traces.`],
      feedback: {
        right: (c, w) => md`
One HMC chain: ${big(w.n)} samples, ${pct(w.acceptRate, 0)} accepted, worth about ${big(w.ess)} independent ones. The trace is a dense fuzzy band.

Across 4 chains of ${big(c.draws)}: Metropolis about **${fmt(c.met.ess, 0)}**, HMC about **${big(c.hmc.ess)}** out of ${big(c.total)}.

The comparison per sample flatters HMC, because each HMC sample costs ${c.hmc.L} gradient evaluations and a Metropolis sample costs one evaluation of the posterior. Counting those, HMC is still about ${fmt(c.evalRatio, 1)} times as efficient here. This is a two-parameter toy. The gap matters most in models with many parameters, where random proposals almost never point along the ridge.`,
        wrong: md`Not yet.`,
      },
    },
    {
      kind: 'interact', phase: 'practice', id: 'tune-hmc',
      title: 'Tune it, and break it',
      body: c => md`
Hamiltonian Monte Carlo on a posterior for two parameters with correlation ${c.rho}. Both settings are yours: the step size $\epsilon$ and the number of leapfrog steps $L$. The starting values take tiny steps and few of them.

Draw at least 500 samples with an effective sample size **above 300** and **no divergences**. On the way, push the step size past ${c.energy[3].eps} once and read what the sampler reports.`,
      widget: c => ({
        type: 'chain',
        params: {
          target: 'gaussian', targetArg: c.rho, sampler: 'hmc', n: 0, maxN: 2000, seed: 3,
          controls: [
            { id: 'eps', label: 'step size ε', min: 0.02, max: 1, step: 0.02, value: 0.02 },
            { id: 'L', label: 'leapfrog steps L', min: 1, max: 40, step: 1, value: 3 },
          ],
        },
      }),
      check: (c, w) => (w.n >= 500 && w.ess > 300 && w.divergences === 0 ? true : {
        ok: false,
        msg: w.n < 500 ? md`Draw at least 500 samples first (use **+500**).`
          : w.divergences > 0 ? md`${w.divergences} divergent trajectories: the steps are too long for the width of the valley, and the energy error explodes. Reduce the step size.`
          : md`Every trajectory is accepted, but each one is too short to get anywhere: effective sample size ${fmt(w.ess, 0)}. Lengthen the glide with a larger step size or more steps.`,
      }),
      solution: c => ({ eps: c.hmc.eps, L: c.hmc.L, n: 2000 }),
      wrongExample: () => ({ eps: 0.02, L: 3, n: 500 }),
      hints: [md`The distance covered is roughly step size times number of steps. The ridge is a few units long.`, c => md`Try $\epsilon = ${c.hmc.eps}$ with $L = ${c.hmc.L}$.`],
      feedback: {
        right: (c, w) => md`
${big(w.n)} samples, ${pct(w.acceptRate, 0)} accepted, effective sample size about ${fmt(w.ess, 0)}, no divergences.

Both failures are visible in the output. With $\epsilon = ${c.tiny.eps}$ and $L = ${c.tiny.L}$ everything is accepted and ${big(c.total)} samples are worth about ${fmt(c.tiny.ess, 0)}. With $\epsilon = ${c.big.eps}$ every one of ${big(c.total)} trajectories diverges and the chain never moves.`,
        wrong: md`Not yet.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'nuts-divergences',
      title: 'What the software does for you',
      body: md`
PyMC and Stan tune Hamiltonian Monte Carlo for you. During **warmup** they adjust the step size, and the **No-U-Turn Sampler (NUTS)** picks the number of steps afresh for every trajectory: it keeps gliding until the path starts to curve back towards itself, then stops. Warmup draws are discarded. They are for tuning, not for inference.

You fit a model with NUTS and the summary reports 37 divergences after warmup. What is the sound reading?`,
      options: [
        { text: 'Somewhere the posterior is too sharply curved for the step size, so that region may be under-sampled. Investigate before trusting the estimates', correct: true, why: md`A divergence marks a place where the simulation failed. Rejected trajectories there mean the chain visits that region less than it should, which can bias the result. The remedies (a smaller step size, a different way of writing the model, priors that rule out absurd values) come in later lessons.` },
        { text: 'Nothing: divergent trajectories are rejected, so the remaining draws are correct', misconception: 'divergence-is-noise', why: md`Each rejection is valid by itself, but if trajectories keep failing in one region, the chain cannot explore that region and the draws no longer represent the whole posterior.` },
        { text: 'The model is wrong and should be discarded', why: md`A divergence is about the geometry of the posterior meeting the sampler, not a verdict on the model. The same model, written differently, often samples cleanly.` },
        { text: 'Run the chains for longer until the warnings stop', misconception: 'more-draws-fix-everything', why: md`More draws from a sampler that cannot enter a region give more draws that avoid it. The count of divergences grows with the run.` },
      ],
      hints: [md`Ask where the divergences happen, and what the chain does in that part of the posterior afterwards.`],
    },
    {
      kind: 'choice', phase: 'transfer', id: 'hmc-vs-gradient-descent',
      title: 'The method it is confused with',
      body: c => md`
**Gradient descent**, used to train machine-learning models, also follows the gradient of a surface: at each step it moves a little way downhill. Run for ${c.gdSteps} steps on the negative log posterior of two correlated parameters, it ends within $${fmt(c.gdEnd, 4)}$ of the most probable point.

A colleague says: "Hamiltonian Monte Carlo is gradient descent on the negative log posterior." What separates the two?`,
      options: c => [
        { text: 'Gradient descent loses its speed at every step and settles at the lowest point. HMC keeps its energy and is flicked afresh each time, so its end points spread over the posterior', correct: true, why: md`Descent returns one point, the mode, and says nothing about uncertainty. The HMC draws on the same surface had a standard deviation of ${fmt(c.hmc.sd, 2)} for the first parameter, matching the posterior's standard deviation of 1.` },
        { text: 'Nothing important: both end at the most probable parameter values', misconception: 'sampler-is-optimiser', why: md`Only descent does. A frictionless particle overshoots the bottom every time, and the random flick sends it somewhere new on each trajectory.` },
        { text: 'HMC does not use the gradient. It proposes at random and checks afterwards, like Metropolis', why: md`HMC uses the gradient at every leapfrog step. That is exactly what Metropolis lacks.` },
        { text: 'Gradient descent can diverge when its steps are too long, and HMC cannot', why: md`Both can. In HMC the overshoot shows up as an exploding energy error, a divergence.` },
      ],
      hints: [md`Think of friction. Which of the two lets the marble come to rest?`],
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-hmc',
      title: 'From memory',
      body: md`Without looking back: describe one Hamiltonian Monte Carlo step, name its two settings, and say what goes wrong when each is badly chosen.`,
      model: md`
Treat the negative log posterior as a surface. Give the current point a random momentum, simulate a frictionless glide with $L$ leapfrog steps of size $\epsilon$ using the gradient, and accept the end point with probability $\min(1, e^{-\Delta H})$, where $\Delta H$ is the change in total energy caused by the simulation's error.

A step size that is too large makes the energy error explode: a divergence. Too few steps and the proposal stays near the start, like a random walk. Too many and the path makes a U-turn. NUTS tunes the step size in warmup and chooses the number of steps for each trajectory.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: c => md`
- **HMC**: flick a particle on the negative log posterior, simulate its glide with $L$ leapfrog steps of size $\epsilon$, accept the end point with probability $\min(1, e^{-\Delta H})$.
- The gradient steers proposals along the ridge. On the correlated posterior, ${big(c.total)} samples were worth about ${big(c.hmc.ess)} with HMC and ${fmt(c.met.ess, 0)} with Metropolis.
- Step size too large: the energy error explodes, a **divergence**. Too few steps: a random walk. Too many: a **U-turn**.
- **NUTS** tunes the step size in warmup and chooses the number of steps per trajectory. It is what PyMC runs by default.
- HMC needs a gradient, so every parameter it samples must be continuous. It is a sampler, not an optimiser: it does not settle at the mode.
- A divergence is a warning to act on. Metropolis fails silently in the same places.

Next: how to judge whether a set of chains can be trusted at all.

**Optional lab** in \`content/labs/m28-hmc.R\`. Predict what happens to slope uncertainty when you halve the sample. Compare the chains before interpreting the fit.`,
    },
  ],
};
