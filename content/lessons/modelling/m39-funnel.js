import { md, fmt, pct } from '../../../app/runtime/md.js';

const NC_CODE = `# centred: the intercepts take a_bar and sigma_a in their prior
a = pm.Normal("a", a_bar, sigma_a, shape=7)

# non-centred: standard normals, rebuilt by arithmetic
z = pm.Normal("z", 0, 1, shape=7)
a = pm.Deterministic("a", a_bar + z * sigma_a)`;

export default {
  id: 'm39-funnel',
  title: 'Divergences, the funnel and non-centring',
  track: 'modelling',
  minutes: 14,
  question: 'A multilevel model keeps warning about divergent transitions. What shape in the posterior causes them, and how do you remove that shape without changing the model?',
  summary: 'Explain why the adaptive prior of a multilevel model gives a funnel that produces divergences, show what the chain then misses, and rewrite a varying effect in non-centred form so the sampler works on a plain normal.',
  prereqs: ['m28-hmc', 'm29-diagnostics', 'm38-partial-pooling'],
  sources: [
    { book: 'sr', chapter: 13, section: '13.4' },
    { note: '13 - Models With Memory' },
    { note: '09 - Markov Chain Monte Carlo' },
  ],
  misconceptions: {
    'noncentring-changes-model': 'Thinking the non-centred form changes the prior, the pooling or the posterior, when it only changes the coordinates the sampler moves in',
    'silence-is-fixed': 'Taking the absence of a divergence warning as proof that the sampler explored the posterior well',
    'noncentred-always-better': 'Thinking the non-centred form samples better for every cluster in every model',
  },
  data: { ch: 'rethinking/chimpanzees' },

  setup({ data, E }) {
    const fu = E.mcmc.targets.funnel(), ga = E.mcmc.targets.gaussian(0);
    const SEED = 3, START = [-2, 2], N = 1000, L = 15, THRESH = 10;
    // Same call as the chain widget makes (seed * 1000 for the first chain, energy error above 10 counts as divergent).
    const run = (t, eps) => E.mcmc.hmc(t.logp, START, { steps: N, eps, L, seed: SEED * 1000, grad: t.grad, divergenceThreshold: THRESH });
    const LOW = -4, vSd = 3, vPrior = E.dist.normal(0, vSd), truthLow = vPrior.cdf(LOW);
    const describe = (r, toV = p => p[1], toX = p => p[0]) => {
      const v = r.chain.map(toV), x = r.chain.map(toX);
      return { div: r.divergences, accept: r.acceptRate, essX: E.mcmc.ess([r.chain.map(p => p[0])]), essV: E.mcmc.ess([v]), minV: Math.min(...v), low: v.filter(u => u < LOW).length / v.length, sdV: E.summary.sd(v), maxAbsX: Math.max(...x.map(Math.abs)) };
    };
    const epsBig = 0.5, epsSmall = 0.05;
    const big = describe(run(fu, epsBig)), small = describe(run(fu, epsSmall));
    // Non-centred: the sampler works on (z, u), both standard normal; v = 3u and x = z * exp(v / 2) are rebuilt afterwards.
    const nc = describe(run(ga, epsBig), p => vSd * p[1], p => p[0] * Math.exp(1.5 * p[1]));
    const vNeck = -6, vMouth = 6;
    const sdNeck = Math.exp(vNeck / 2), sdMouth = Math.exp(vMouth / 2);
    const lowOf = (r, scale = 1) => { const ch = r.res[0].chain; return ch.length ? { minV: Math.min(...ch.map(p => scale * p[1])), low: ch.filter(p => scale * p[1] < LOW).length / ch.length } : { minV: NaN, low: NaN }; };

    // Exact draws from the funnel for the change-of-variables figure: z and v are independent, x = z * exp(v / 2).
    const rm = new E.RNG('m39-morph');
    const morph = Array.from({ length: 500 }, () => ({ z: rm.normal(0, 1), v: rm.normal(0, vSd) }));
    const morphLow = morph.filter(p => p.v < LOW).length / morph.length;

    // Worked example and practice numbers.
    const ex = { aBar: 0.6, sigma: 2, z: -0.5 };
    ex.a = ex.aBar + ex.sigma * ex.z;
    const pr = { z: 1.5, v: -4 };
    pr.sd = Math.exp(pr.v / 2); pr.x = pr.z * pr.sd;
    const wr = { hi: 4, lo: -4 };
    wr.ratio = Math.exp(wr.hi / 2) / Math.exp(wr.lo / 2);
    const quiet = { draws: 4000, ess: 40 };

    // The chimpanzee experiment: how much data each cluster level has.
    const count = key => { const m = new Map(); for (const r of data.ch) m.set(r[key], (m.get(r[key]) || 0) + 1); return [...m.values()]; };
    const perActor = count('actor'), perBlock = count('block');
    const chimp = { actors: perActor.length, blocks: perBlock.length, perActor: perActor[0], perBlock: perBlock[0], even: perActor.every(n => n === perActor[0]) && perBlock.every(n => n === perBlock[0]) };

    return { SEED, N, L, LOW, vSd, truthLow, epsBig, epsSmall, big, small, nc, vNeck, vMouth, sdNeck, sdMouth, ratio: sdMouth / sdNeck, lowOf, morph, morphLow, ex, pr, wr, quiet, chimp };
  },

  claims: [
    c => Math.abs(c.sdNeck - 0.0498) < 0.0001 && Math.abs(c.sdMouth - 20.09) < 0.01,
    c => Math.abs(c.truthLow - 0.0912) < 0.0005,
    c => c.big.div > 100 && c.big.low === 0 && c.big.minV > c.LOW,          // big steps: many divergences, the neck is never reached
    c => c.small.div === 0 && c.small.essX < 30 && c.small.essV < 30,       // tiny steps: silent, but about ten draws' worth in a thousand
    c => c.nc.div === 0 && c.nc.essV > 300 && c.nc.essX > 300,              // non-centred: same step size as the failing run, no divergences
    c => Math.abs(c.nc.low - c.truthLow) < 0.03 && Math.abs(c.nc.sdV - 3) < 0.25,
    c => c.nc.minV < -6,
    c => Math.abs(c.morphLow - c.truthLow) < 0.03,
    c => Math.abs(c.ex.a - (-0.4)) < 1e-12,
    c => Math.abs(c.pr.x - 0.203) < 0.0005,
    c => Math.abs(c.wr.ratio - 54.6) < 0.01,
    c => c.chimp.actors === 7 && c.chimp.blocks === 6 && c.chimp.perActor === 72 && c.chimp.perBlock === 84 && c.chimp.even,
  ],

  steps: [
    {
      kind: 'read', phase: 'hook',
      title: 'Two parameters and no data',
      body: c => md`
A multilevel model gives each cluster its own parameter and learns the spread of those parameters from the data. The smallest picture of that arrangement has two parameters:

$$v \sim \text{Normal}(0, ${c.vSd}), \qquad x \sim \text{Normal}(0, e^{v/2})$$

Read $x$ as one cluster's deviation from the average and $v$ as the log of the variance among clusters. $v$ sets the spread of $x$: the standard deviation of $x$ is $e^{v/2}$. (The book writes the scale as $e^{v}$, so its $v$ is the log of the standard deviation; this lesson uses $e^{v/2}$, so $v$ is the log of the variance. The funnel is the same.)

- At $v = ${c.vMouth}$ the standard deviation of $x$ is $e^{${c.vMouth / 2}} \approx ${fmt(c.sdMouth, 1)}$.
- At $v = ${c.vNeck}$ it is $e^{${c.vNeck / 2}} \approx ${fmt(c.sdNeck, 2)}$.

Both values of $v$ are plausible, two prior standard deviations from zero. Between them the width of $x$ changes by a factor of about ${fmt(c.ratio, 0)}. Plotted with $x$ across and $v$ up, the distribution is a **funnel**: a broad mouth at the top and a very thin neck at the bottom.`,
    },
    {
      kind: 'predict', phase: 'hook',
      title: 'One step size for the whole funnel',
      body: c => md`
The funnel: $v \sim \text{Normal}(0, ${c.vSd})$ and $x \sim \text{Normal}(0, e^{v/2})$, so $x$ has standard deviation about ${fmt(c.sdMouth, 0)} at $v = ${c.vMouth}$ and about ${fmt(c.sdNeck, 2)} at $v = ${c.vNeck}$.

Run Hamiltonian Monte Carlo on it with one fixed step size of ${c.epsBig}, comfortable for the mouth, where $x$ ranges over tens of units.

What happens when the chain heads down into the neck?`,
      options: [
        { text: 'Paths there go numerically wrong and are rejected, so the chain rarely gets deep into the neck', correct: true, why: md`A step that is small in the mouth is huge compared with the neck's width. The simulated particle overshoots the steep walls and its energy error explodes.` },
        { text: 'Nothing special: HMC follows the gradient, so it adapts to the narrowing', why: md`The gradient tells the particle which way to go, but each step still has a fixed length. Where the surface curves sharply within one step, the path is no longer accurate.` },
        { text: 'The chain falls into the neck and gets stuck there for good', why: md`A chain can stall in the neck for a while, because every path it proposes from there is rejected. But the usual failure is the opposite one: it does not get in.` },
      ],
      reveal: md`Next you run it. Watch the divergence count, and where the dots stop.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'Fixed steps in a funnel',
      body: c => md`
Shading is the funnel. HMC runs with step size ${c.epsBig} and ${c.L} steps per path. Dots are draws.

Press **+500** twice. Then compare how far down the shading goes with how far down the dots go.`,
      widget: c => ({
        type: 'chain',
        params: {
          target: 'funnel', sampler: 'hmc', seed: c.SEED, eps: c.epsBig, L: c.L, n: 0, maxN: c.N,
          xLabel: 'x', yLabel: 'v', out: (s, r) => c.lowOf(r),
        },
      }),
      goal: 'Draw 1,000 samples and see how deep into the neck the chain gets.',
      done: (c, w) => w.n >= c.N,
      solution: c => ({ n: c.N }),
      feedback: {
        right: (c, w) => md`
**${w.divergences}** of ${w.n} paths diverged. The lowest $v$ the chain reached is ${fmt(w.minV, 1)}, and ${pct(w.low, 1)} of the draws have $v < ${c.LOW}$.

The true share below ${c.LOW} is ${pct(c.truthLow, 1)}, because $v$ is simply Normal(0, ${c.vSd}). The chain has cut off the bottom of the distribution.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'What the divergences cost',
      body: c => md`
With step size ${c.epsBig}, ${c.big.div} of ${c.N} paths diverged and no draw fell below $v = ${c.LOW}$, where ${pct(c.truthLow, 1)} of the distribution lies. The divergent paths were rejected, so no wrong point entered the sample. The damage is what is absent: the neck.

In a multilevel model the neck is where the clusters hardly differ. Cut it off and **small values of the between-cluster variance are missing from the posterior**: the reported variance is too large and the cluster estimates are pooled too little.

The funnel comes from how the model is written. In

$$x \sim \text{Normal}(0, e^{v/2})$$

the scale of $x$ sits *inside* its distribution, so the width the sampler must cross depends on another parameter. This is the **centred** form. A varying intercept written $\alpha_j \sim \text{Normal}(\bar\alpha, \sigma)$ is centred in the same way, with $\sigma$ in the role of $e^{v/2}$.`,
    },
    {
      kind: 'read', phase: 'name',
      title: 'Move the scale out of the prior',
      body: c => md`
The same distribution can be written another way. Draw a standard normal and scale it afterwards:

$$\qa{z} \sim \text{Normal}(0, 1), \qquad x = \qa{z} \cdot \qb{e^{v/2}}$$

This is the **non-centred** form: standardise, then un-standardise. The joint distribution of $x$ and $v$ is unchanged. The sampler now works on $z$ and $v$, which are independent normals.

The figure shows ${c.morph.length} exact draws from the funnel. With the slider at 1 each dot is plotted at $x$, the centred coordinate. Move it to 0 and [[b:the scale]] is divided out step by step, until [[a:each dot]] sits at its $\qa{z}$ value. The [[b:dashed lines]] mark two standard deviations either side of zero at each $v$: they follow $\qb{e^{v/2}}$ at 1 and become vertical at 0. No dot changes its $v$, and the horizontal axis rescales as you go.`,
      widget: c => {
        const vs = Array.from({ length: 57 }, (_, i) => -7 + i * 0.25);
        return {
          type: 'fnplot',
          params: {
            controls: [{ id: 't', label: 'scale kept inside the prior (1 centred, 0 non-centred)', min: 0, max: 1, step: 0.05, value: 1 }],
            height: 320, directLabels: false,
            view: s => {
              const hw = 3.5 * Math.pow(12 / 3.5, s.t);
              const pos = p => p.z * Math.exp(s.t * p.v / 2);
              const inside = c.morph.filter(p => Math.abs(pos(p)) <= hw && Math.abs(p.v) <= 7);
              const edge = sign => { const k = vs.filter(v => 2 * Math.exp(s.t * v / 2) <= hw); return { x: k.map(v => sign * 2 * Math.exp(s.t * v / 2)), y: k, color: 1, dash: true }; };
              const sdAt = v => Math.exp(s.t * v / 2);
              return {
                x: [-hw, hw], y: [-7, 7], yLabel: 'v',
                xLabel: s.t === 1 ? 'x (centred coordinate)' : s.t === 0 ? 'z (non-centred coordinate)' : 'between x and z',
                points: [{ xs: inside.map(pos), ys: inside.map(p => p.v), color: 0, r: 2.2, opacity: 0.7 }],
                curves: [edge(-1), edge(1)],
                legend: [{ label: 'exact draws', color: 0, kind: 'dot' }, { label: 'two standard deviations either side of zero', color: 1, kind: 'line', dash: true }],
                readout: md`Standard deviation of the plotted coordinate: **${fmt(sdAt(c.vNeck), 2)}** at $v = ${c.vNeck}$ and **${fmt(sdAt(c.vMouth), 2)}** at $v = ${c.vMouth}$, a ratio of **${fmt(sdAt(c.vMouth) / sdAt(c.vNeck), 0)}**.`,
                out: { widthRatio: sdAt(c.vMouth) / sdAt(c.vNeck) },
              };
            },
          },
        };
      },
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example: a non-centred varying intercept',
      body: c => md`
A multilevel model of the chimpanzee experiment gives each of the ${c.chimp.actors} actors an intercept $\alpha_j \sim \text{Normal}(\bar\alpha, \sigma)$. Rewrite it in non-centred form, then find $\alpha_3$ in a posterior draw where $\bar\alpha = ${c.ex.aBar}$, $\sigma = ${c.ex.sigma}$ and the standardised value for actor 3 is $z_3 = ${c.ex.z}$.`,
      widget: { type: 'code', params: { text: NC_CODE, highlight: [5, 6], caption: 'The actor intercepts in PyMC, both ways' } },
      lines: [
        md`Centred: $\alpha_j \sim \text{Normal}(\bar\alpha, \sigma)$. The location and the scale of every $\alpha_j$ sit inside its prior, so each $\alpha_j$ forms a funnel with $\sigma$.`,
        md`Standardise: $z_j = (\alpha_j - \bar\alpha)/\sigma$ has the distribution $\text{Normal}(0, 1)$ whatever $\bar\alpha$ and $\sigma$ are.`,
        md`Non-centred: sample $\bar\alpha$, $\sigma$ and $z_j \sim \text{Normal}(0, 1)$, and rebuild $\alpha_j = \bar\alpha + \sigma z_j$ by arithmetic.`,
        c => md`In this draw: $\alpha_3 = ${c.ex.aBar} + ${c.ex.sigma} \times (${c.ex.z}) = ${fmt(c.ex.a, 1)}$. Actor 3 sits half a population standard deviation below the average.`,
        md`The rebuilt $\alpha_j$ enter the linear model exactly as before, so the likelihood is untouched.`,
      ],
      ask: md`Why does the non-centred form give the same posterior for $\alpha_3$ as the centred form?`,
      options: [
        { text: 'If z is Normal(0, 1), then ᾱ + σz is Normal(ᾱ, σ): the prior on each intercept and the likelihood are the same, and only the coordinates the sampler moves in differ', correct: true, why: md`Shifting and scaling a standard normal gives exactly the normal the centred form declared. The model is the same model. What changes is the surface the sampler has to cross.` },
        { text: 'It does not: z has a fixed Normal(0, 1) prior, so the intercepts are no longer pooled towards a learned average', misconception: 'noncentring-changes-model', why: md`The fixed prior is on $z_j$, not on $\alpha_j$. The intercept is $\bar\alpha + \sigma z_j$, and $\bar\alpha$ and $\sigma$ are still learned from all the actors, so the pooling is unchanged.` },
        { text: 'Because σ is removed from the model, so nothing can form a funnel', misconception: 'slip', why: md`$\sigma$ is still a parameter with its own prior. It has moved from inside a distribution into the arithmetic that rebuilds $\alpha_j$.` },
      ],
    },
    {
      kind: 'numeric', phase: 'practice', id: 'rebuild-x-from-z', support: true,
      title: 'Rebuild a draw',
      body: c => md`
A funnel is sampled in non-centred form: $v \sim \text{Normal}(0, ${c.vSd})$, $z \sim \text{Normal}(0, 1)$, and

$$x = z \cdot e^{v/2}$$

One draw has $z = ${c.pr.z}$ and $v = ${c.pr.v}$. Here $e^{${c.pr.v / 2}} \approx ${fmt(c.pr.sd, 3)}$.

What is $x$ in this draw?`,
      answer: c => ({ value: c.pr.x, tol: 0.006 }),
      digits: 3,
      hints: [c => md`Multiply $z$ by the standard deviation $e^{v/2} \approx ${fmt(c.pr.sd, 3)}$.`],
      feedback: {
        right: c => md`$${c.pr.z} \times ${fmt(c.pr.sd, 3)} = ${fmt(c.pr.x, 3)}$. A value that is ${c.pr.z} standard deviations out is an ordinary draw for $z$, and it lands deep in the neck for $x$. The sampler never has to take a step that small.`,
        wrong: c => md`$x = z \cdot e^{v/2} = ${c.pr.z} \times ${fmt(c.pr.sd, 3)} = ${fmt(c.pr.x, 3)}$.`,
      },
    },
    {
      kind: 'numeric', phase: 'practice', id: 'funnel-width-ratio',
      title: 'How much the width changes',
      body: c => md`
In the centred funnel, $v \sim \text{Normal}(0, ${c.vSd})$ and $x \sim \text{Normal}(0, e^{v/2})$: the standard deviation of $x$ is $e^{v/2}$.

How many times wider is the distribution of $x$ at $v = ${c.wr.hi}$ than at $v = ${c.wr.lo}$? Give the ratio of the two standard deviations.`,
      answer: c => ({ value: c.wr.ratio, rel: 0.03 }),
      digits: 1,
      hints: [c => md`The two standard deviations are $e^{${c.wr.hi / 2}}$ and $e^{${c.wr.lo / 2}}$.`, c => md`Dividing powers subtracts the exponents: $e^{${c.wr.hi / 2}} / e^{${c.wr.lo / 2}} = e^{${(c.wr.hi - c.wr.lo) / 2}}$.`],
      feedback: {
        right: c => md`$e^{${c.wr.hi / 2}} / e^{${c.wr.lo / 2}} = e^{${(c.wr.hi - c.wr.lo) / 2}} \approx ${fmt(c.wr.ratio, 1)}$. A step that suits one end is about ${fmt(c.wr.ratio, 0)} times too long or too short for the other, and both ends are within about one and a half prior standard deviations of $v = 0$.`,
        wrong: c => md`The ratio is $e^{${c.wr.hi / 2}} / e^{${c.wr.lo / 2}} = e^{${(c.wr.hi - c.wr.lo) / 2}} \approx ${fmt(c.wr.ratio, 1)}$.`,
      },
    },
    {
      kind: 'interact', phase: 'practice', id: 'smaller-steps-funnel',
      title: 'Try smaller steps',
      body: c => md`
The usual first response to a divergence warning is to make the sampler take smaller steps (in PyMC, by raising \`target_accept\`).

This is the centred funnel, $v \sim \text{Normal}(0, ${c.vSd})$ and $x \sim \text{Normal}(0, e^{v/2})$, sampled by HMC with ${c.L} steps per path. Choose a step size and draw **1,000 samples with no divergences at all**. Then read the effective sample size.`,
      widget: c => ({
        type: 'chain',
        params: {
          target: 'funnel', sampler: 'hmc', seed: c.SEED, L: c.L, n: 0, maxN: c.N,
          controls: [{ id: 'eps', label: 'step size', min: 0.01, max: 0.6, step: 0.01, value: c.epsBig }],
          xLabel: 'x', yLabel: 'v', out: (s, r) => c.lowOf(r),
        },
      }),
      check: (c, w) => (w.n >= c.N && w.divergences === 0 ? true : { ok: false, msg: w.n < c.N ? md`Draw 1,000 samples first (press **+500** twice).` : md`${w.divergences} divergent path${w.divergences === 1 ? '' : 's'} at step size ${fmt(w.eps, 2)}. Go smaller.` }),
      solution: c => ({ eps: c.epsSmall, n: c.N }),
      wrongExample: c => ({ eps: 0.2, n: c.N }),
      hints: [md`Move the slider far to the left, then press **+500** twice.`, c => md`A step size of about ${c.epsSmall} gives no divergences in this run.`],
      feedback: {
        right: (c, w) => md`
No divergences at step size ${fmt(w.eps, 2)}. But the effective sample size is about **${fmt(w.ess, 0)}** out of ${w.n} draws. Steps small enough for the neck crawl through the mouth, and the trace under the plot is a slow wander.

The warning is gone and the estimate is still poor. No single step size suits a surface whose width changes by a factor of ${fmt(c.ratio, 0)} between $v = ${c.vMouth}$ and $v = ${c.vNeck}$. Smaller steps are worth trying first, but here the geometry has to change.`,
        wrong: md`Not yet.`,
      },
    },
    {
      kind: 'interact', phase: 'practice', id: 'noncentred-run',
      title: 'The same sampler on the non-centred form',
      body: c => md`
The funnel $v \sim \text{Normal}(0, ${c.vSd})$, $x \sim \text{Normal}(0, e^{v/2})$ is rewritten as $z \sim \text{Normal}(0, 1)$, $x = z \cdot e^{v/2}$. The figure shows what the sampler now sees: $z$ across, and $v$ divided by its prior standard deviation of ${c.vSd} going up. Both are standard normals.

In the centred funnel, a step size of ${c.epsBig} gave ${c.big.div} divergences in ${c.N} draws. **Set the step size to ${c.epsBig} or more and draw 1,000 samples.**`,
      widget: c => ({
        type: 'chain',
        params: {
          target: 'gaussian', targetArg: 0, sampler: 'hmc', seed: c.SEED, L: c.L, n: 0, maxN: c.N,
          controls: [{ id: 'eps', label: 'step size', min: 0.01, max: 0.6, step: 0.01, value: c.epsSmall }],
          xLabel: 'z', yLabel: `v / ${c.vSd}`, out: (s, r) => c.lowOf(r, c.vSd),
        },
      }),
      check: (c, w) => (w.n >= c.N && w.eps >= c.epsBig ? true : { ok: false, msg: w.eps < c.epsBig ? md`The step size is ${fmt(w.eps, 2)}. Raise it to at least ${c.epsBig}, the value that failed in the centred funnel.` : md`Draw 1,000 samples (press **+500** twice).` }),
      solution: c => ({ eps: c.epsBig, n: c.N }),
      hints: [c => md`Move the slider to ${c.epsBig}, then press **+500** twice.`],
      feedback: {
        right: (c, w) => md`
${w.divergences} divergences at step size ${fmt(w.eps, 2)}, and an effective sample size of about ${fmt(w.ess, 0)} from ${w.n} draws.

Convert the draws back with $v = ${c.vSd} \times (v/${c.vSd})$ and $x = z\,e^{v/2}$: ${pct(w.low, 1)} of the draws have $v < ${c.LOW}$, against a true share of ${pct(c.truthLow, 1)}. The neck is now sampled, without the sampler ever having to walk into it.`,
        wrong: md`Not yet.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'quiet-but-slow',
      title: 'The warning has gone',
      body: c => md`
A multilevel model written in centred form reported divergent transitions. You raise \`target_accept\` so the sampler takes smaller steps and run it again. Now there are no divergences, but the between-cluster standard deviation $\sigma$ has an effective sample size of about ${c.quiet.ess} from ${c.quiet.draws.toLocaleString('en-US')} draws.

What is the sound reading?`,
      options: [
        { text: 'The funnel is still there: the steps are now small enough for its neck, so the chain crawls. Rewrite the varying effect in non-centred form', correct: true, why: c => md`Smaller steps trade the warning for slowness. In the funnel run, a step size of ${c.epsSmall} gave no divergences and an effective sample size of about ${fmt(c.small.essX, 0)} from ${c.N} draws. Changing the coordinates removes the cause.` },
        { text: 'No divergences means the posterior was explored properly, so the estimates can be reported', misconception: 'silence-is-fixed', why: c => md`A missing warning is not a certificate. About ${c.quiet.ess} effective draws describe $\sigma$ very roughly, and the low count is itself the sign that the chain moves slowly through part of the posterior.` },
        { text: 'The earlier divergences were harmless noise, since divergent paths are rejected anyway', misconception: 'divergence-is-noise', why: md`Rejection keeps wrong points out, but the region that produced the divergences was under-sampled. That the sampler still struggles after the change shows the difficulty was real.` },
        { text: 'Switch to a sampler that never reports divergences, such as Metropolis', misconception: 'silence-is-fixed', why: md`That removes the diagnostic and keeps the problem. A sharply curved region is hard for every sampler. HMC is unusual only in telling you.` },
      ],
      hints: [md`Two things were wrong with the first run: the warning, and what caused it. Which of them did smaller steps address?`],
    },
    {
      kind: 'choice', phase: 'transfer', id: 'which-cluster-to-noncentre',
      title: 'Two kinds of cluster',
      body: c => md`
The chimpanzee experiment has ${c.chimp.actors} **actors** with ${c.chimp.perActor} trials each, and ${c.chimp.blocks} **blocks** (days) with ${c.chimp.perBlock} trials each. A multilevel model gives both a centred varying intercept, each with its own standard deviation.

After fitting, the actors turn out to differ a great deal: the posterior for $\sigma_{\text{actor}}$ sits well away from zero. The blocks hardly differ: the posterior for $\sigma_{\text{block}}$ piles up near zero. The fit reports divergences.

Which varying intercept is the likely cause, and the first to rewrite in non-centred form?`,
      options: [
        { text: 'The block intercepts: with their standard deviation near zero, the posterior lives in the narrow neck of their funnel', correct: true, why: md`A small between-cluster standard deviation is the neck: all block effects are squeezed towards zero, and the width changes sharply as $\sigma_{\text{block}}$ moves. For the actors, plenty of data per actor and a large $\sigma_{\text{actor}}$ keep the posterior in the wide part, where the centred form samples well.` },
        { text: 'The actor intercepts: they vary the most, so their funnel is the widest', why: md`A wide, well-determined spread is the easy part of a funnel. The trouble is at the narrow end, where the standard deviation is close to zero.` },
        { text: 'It does not matter which: the non-centred form samples better for every cluster', misconception: 'noncentred-always-better', why: md`When each level has plenty of data and the levels clearly differ, the data tie each intercept down directly and the centred form is often the more efficient one. In the non-centred form the same data then make $z_j$ and $\sigma$ depend strongly on each other. One model can need both forms.` },
        { text: 'Neither: non-centring would change how strongly the blocks are pooled', misconception: 'noncentring-changes-model', why: md`The non-centred form is the same model in other coordinates. Priors, pooling and predictions are unchanged.` },
      ],
      hints: [md`In the funnel, where did the divergences happen: where the spread of $x$ was large, or where it was small?`],
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-funnel-noncentring',
      title: 'From memory',
      body: md`Without looking back: why does a centred varying effect give the sampler a funnel, what is lost when divergences occur there, and how is the non-centred form written? When is the centred form the better choice?`,
      model: md`
In the centred form, $\alpha_j \sim \text{Normal}(\bar\alpha, \sigma)$, the scale $\sigma$ sits inside the prior, so the width of each $\alpha_j$ shrinks towards zero as $\sigma$ does: a funnel. No single step size fits both ends. In the narrow neck paths diverge and are rejected, so small values of $\sigma$ are under-sampled and the summaries are biased. Smaller steps can silence the warning and leave a slow chain.

The non-centred form samples $z_j \sim \text{Normal}(0, 1)$ and rebuilds $\alpha_j = \bar\alpha + \sigma z_j$. It is the same model in coordinates without the funnel. It helps most when a cluster type has little data per level or a small estimated variance. With plenty of data per level, the centred form can sample better.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: c => md`
- A prior whose scale is another parameter, $x \sim \text{Normal}(0, e^{v/2})$ or $\alpha_j \sim \text{Normal}(\bar\alpha, \sigma)$, is in **centred** form and has the shape of a **funnel**.
- Divergent paths are rejected, but the region that caused them ends up under-sampled. In the funnel, step size ${c.epsBig} gave ${c.big.div} divergences in ${c.N} draws and no draws below $v = ${c.LOW}$, where ${pct(c.truthLow, 1)} of the distribution lies.
- Smaller steps (a higher \`target_accept\`) are the first thing to try. They can silence the warning while the chain still mixes badly: step size ${c.epsSmall} left an effective sample size of about ${fmt(c.small.essX, 0)}.
- The **non-centred** form $\alpha_j = \bar\alpha + \sigma z_j$, $z_j \sim \text{Normal}(0,1)$, is the same model in coordinates without a funnel. With the failing step size it gave ${c.nc.div} divergences.
- As a rule of thumb, non-centring helps when a cluster type has little data per level or a small estimated variance. With plenty of data per level the centred form can sample better.

Next: using a multilevel posterior to predict clusters the model has never seen.`,
    },
  ],
};
