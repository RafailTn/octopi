import { md, fmt, pct } from '../../../app/runtime/md.js';

const big = n => (Number.isFinite(n) ? Math.round(n).toLocaleString('en-GB') : '–');

export default {
  id: 'm27-metropolis',
  title: 'The Metropolis algorithm',
  track: 'modelling',
  minutes: 12,
  question: 'How can a rule that only ever compares the current parameter value with one random neighbour end up drawing samples from the whole posterior?',
  summary: 'Explain how a chain of accept-or-reject steps visits parameter values in proportion to their posterior probability, carry out one step by hand, and say why step size matters.',
  prereqs: ['m06-intervals'],
  sources: [
    { book: 'sr', chapter: 9, section: '9.1' },
    { book: 'sr', chapter: 9, section: '9.2' },
    { note: '09 - Markov Chain Monte Carlo' },
  ],
  misconceptions: {
    'rejections-are-wasted': 'Thinking a rejected proposal should be dropped instead of recording the current value again',
    'high-acceptance-is-efficient': 'Judging a Metropolis chain by how many proposals it accepts',
    'sampler-is-optimiser': 'Expecting a sampler to climb to the most probable value and stay there',
    'needs-normalising-constant': 'Thinking the posterior must be normalised before it can be sampled',
  },

  setup({ E }) {
    const S = E.summary;
    // The island-hopping king: ten islands, population proportional to the island number.
    const pop = Array.from({ length: 10 }, (_, i) => i + 1), total = S.sum(pop);
    const walk = (weeks, seed) => {
      const r = new E.RNG(seed), visits = new Array(10).fill(0), path = [];
      let cur = 9;
      for (let w = 0; w < weeks; w++) {
        visits[cur]++; path.push(cur + 1);
        const prop = (cur + (r.uniform() < 0.5 ? -1 : 1) + 10) % 10;
        if (r.uniform() < pop[prop] / pop[cur]) cur = prop;
      }
      return { visits, path };
    };
    const longWeeks = 100000, long = walk(longWeeks, 'm27-king');
    const share = long.visits.map(v => v / longWeeks), target = pop.map(p => p / total);
    const maxErr = Math.max(...share.map((s, i) => Math.abs(s - target[i])));

    // Step size on a correlated two-parameter posterior: acceptance and effective sample size.
    const t = E.mcmc.targets.gaussian(0.9), nChains = 4, nDraws = 2000;
    const tune = [0.05, 1, 10].map(scale => {
      const runs = Array.from({ length: nChains }, (_, s) => E.mcmc.metropolis(t.logp, [0, 0], { steps: nDraws, scale, seed: s + 1 }));
      return { scale, accept: S.mean(runs.map(r => r.acceptRate)), ess: E.mcmc.ess(runs.map(r => r.chain.map(v => v[0]))) };
    });

    // One step by hand.
    const ex = { cur: 0.12, prop: 0.03, u: 0.4 };
    ex.ratio = ex.prop / ex.cur; ex.accepted = ex.u < ex.ratio;
    const pr = { from: 4, to: 2 };
    pr.ratio = pop[pr.to - 1] / pop[pr.from - 1];

    // Transfer: the globe-tossing posterior (6 water in 9 tosses, flat prior), sampled properly
    // and with a rule that refuses every downhill move.
    const W = 6, L = 3, logp = p => (p <= 0 || p >= 1 ? -Infinity : W * Math.log(p) + L * Math.log(1 - p));
    const gSteps = 10000, gScale = 0.1, gStart = 0.2;
    const globe = greedy => {
      const r = new E.RNG('m27-globe');
      let x = gStart, lx = logp(x);
      const chain = [];
      for (let s = 0; s < gSteps; s++) {
        const prop = x + gScale * r.normal(), lpv = logp(prop), u = Math.log(r.uniform());
        if (greedy ? lpv > lx : u < lpv - lx) { x = prop; lx = lpv; }
        chain.push(x);
      }
      const half = chain.slice(gSteps / 2);
      return { mean: S.mean(half), sd: S.sd(half), last: x };
    };
    const proper = globe(false), uphill = globe(true);
    const post = E.dist.beta(W + 1, L + 1), postSd = Math.sqrt(post.variance), mode = W / (W + L);

    return {
      pop, total, walk, share, target, maxErr, longWeeks, tune, nChains, nDraws, totalDraws: nChains * nDraws,
      ex, pr, W, L, gSteps, proper, uphill, postSd, postMean: post.mean, mode,
    };
  },

  claims: [
    c => c.total === 55,
    c => c.maxErr < 0.01,                                    // long-run visit shares match population shares
    c => Math.abs(c.share[9] / c.share[0] - 10) < 1.5,
    c => c.tune[0].accept > 0.9 && c.tune[2].accept < 0.1,
    c => c.tune[1].ess > 3 * c.tune[0].ess && c.tune[1].ess > 3 * c.tune[2].ess,
    c => c.tune[1].ess < 0.2 * c.totalDraws,                 // even the best step size is far from independent draws
    c => c.tune[1].accept > 0.2 && c.tune[1].accept < 0.5,
    c => Math.abs(c.ex.ratio - 0.25) < 1e-12 && c.ex.accepted === false,
    c => c.pr.ratio === 0.5,
    c => Math.abs(c.proper.sd - c.postSd) < 0.015 && Math.abs(c.proper.mean - c.postMean) < 0.015,   // the real rule recovers the posterior
    c => c.uphill.sd < 0.005 && Math.abs(c.uphill.last - c.mode) < 0.01,                              // the uphill-only rule parks at the mode
    c => c.postSd > 0.1,
  ],

  steps: [
    {
      kind: 'read', phase: 'hook',
      title: 'A king with a contract',
      body: md`
A king rules a ring of ten islands. Island 1 has the smallest population, island 2 has twice as many people, and so on up to island 10 with ten times as many.

He has promised to spend time on each island **in proportion to its population**. He wants a rule that needs no schedule and no census, only a comparison between where he is and one neighbour.

The rule, each week:

1. Flip a coin to pick the neighbouring island on the left or on the right. That is the **proposal**.
2. If the proposal has more people than the current island, go.
3. If it has fewer, go with probability (proposal population) / (current population). Otherwise stay another week.`,
    },
    {
      kind: 'predict', phase: 'hook',
      title: 'Where does he end up spending his time?',
      body: c => md`
He follows the rule for a very long time. Each move depends only on where he is now, never on where he has been.

The populations are proportional to 1, 2, ..., 10, which add up to ${c.total}. What share of his weeks will he have spent on island 10, the largest?`,
      input: 'numeric',
      answer: c => ({ value: c.target[9], tol: 0.02 }),
      digits: 3,
      reveal: c => md`
That is $10/${c.total}$, exactly island 10's share of the population, if the rule keeps its promise. A purely local rule, with no memory and no map, would then reproduce the whole distribution.

The next figure lets you check that claim by running the journey.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'Watch it settle',
      body: md`
Bars: the share of weeks spent on each island so far. Dashed line: each island's share of the population.

Increase the number of weeks. Early on the bars are ragged, because the king has only been to a few islands.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          controls: [{ id: 'weeks', label: 'weeks', options: [20, 100, 500, 2000, 20000], value: 20 }, { id: 'again', label: 'New journey', type: 'button' }],
          view: s => {
            const w = c.walk(s.weeks, `m27-${s.again}`), sh = w.visits.map(v => v / s.weeks);
            const err = Math.max(...sh.map((v, i) => Math.abs(v - c.target[i])));
            return {
              x: [0.3, 10.7], y: [0, 0.4], xLabel: 'island', yLabel: 'share of weeks',
              bars: { xs: c.pop, hs: sh, width: 0.8, label: 'weeks spent' },
              curves: [{ x: c.pop, y: c.target, color: 1, dash: true, label: 'population share' }],
              points: [{ xs: c.pop, ys: c.target, color: 1, r: 3.5 }],
              readout: `After **${s.weeks}** weeks the largest gap between a bar and its target is ${pct(err, 1)}.`,
              out: { err },
            };
          },
        },
      }),
      goal: 'Find a journey length where every bar is within 2 percentage points of its target.',
      done: (c, w) => w.err < 0.02,
      solution: () => ({ weeks: 20000 }),
      feedback: {
        right: c => md`
The bars settle onto the line. In a separate run of ${big(c.longWeeks)} weeks he spent ${pct(c.share[9], 1)} of them on island 10 (its population share is ${pct(c.target[9], 1)}) and ${pct(c.share[0], 1)} on island 1 (share ${pct(c.target[0], 1)}).

The match is a long-run property. A short journey is a poor picture of the distribution, which is why real samplers run for thousands of steps.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'From islands to parameters',
      body: md`
The king's rule is the **Metropolis algorithm**. Replace the pieces:

- islands → **parameter values**
- [[b:population share]] (the dashed line) → [[b:posterior probability]] at that value
- [[a:weeks spent]] (the bars) → [[a:samples]] from the posterior

$$P(\text{accept}) = \min\!\left(1,\ \frac{\qb{\text{posterior at proposal}}}{\qb{\text{posterior at current value}}}\right)$$

This simple rule requires a **symmetric proposal**: jumping from A to B must be as likely as jumping from B to A. (Metropolis-Hastings corrects the ratio for asymmetric proposals.)

A rejected proposal still produces a sample: the current value, recorded again. The sequence of samples is a **Markov chain**, because each one depends only on the one before.

The rule uses only a *ratio* of two posterior values. The normalising constant, the part of a posterior that is hard to compute, is the same on top and bottom and cancels. Prior times likelihood is all you need.`,
    },
    {
      kind: 'read', phase: 'name',
      title: 'Step size, and how much a chain is worth',
      body: c => md`
With continuous parameters the proposal is a random jump from the current point. How far it jumps is the **step size**, and you choose it.

Consecutive samples are correlated, since each starts from the last. The **effective sample size** is the number of independent samples that would carry the same information as the correlated ones.

Metropolis on a posterior for two strongly correlated parameters (a narrow diagonal ridge), ${c.nChains} chains of ${big(c.nDraws)} samples, ${big(c.totalDraws)} in total:

${c.tune.map(t => `- step size ${t.scale}: ${pct(t.accept, 0)} of proposals accepted, effective sample size about **${fmt(t.ess, 0)}**`).join('\n')}

Tiny steps are accepted but barely move. Huge jumps land where the posterior is negligible and are rejected, so the chain sits still. Both waste samples.`,
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example: one step',
      body: c => md`
A Metropolis chain sits at a parameter value where prior times likelihood is **${c.ex.cur}**. It proposes a value where prior times likelihood is **${c.ex.prop}**. The computer then draws a uniform random number between 0 and 1 and gets **${c.ex.u}**. What is the next sample?`,
      lines: [
        c => md`Form the ratio, proposal over current: $${c.ex.prop} / ${c.ex.cur} = ${fmt(c.ex.ratio, 2)}$. Neither number is a normalised posterior probability, and it does not matter: the missing constant would divide both.`,
        c => md`The ratio is below 1, so the move is downhill. It is accepted with probability $\min(1, ${fmt(c.ex.ratio, 2)}) = ${fmt(c.ex.ratio, 2)}$.`,
        c => md`Accept if the uniform number is below that probability. Here $${c.ex.u} > ${fmt(c.ex.ratio, 2)}$, so the proposal is **rejected**.`,
        md`The next sample is the **current value again**. The chain gets one sample longer either way.`,
      ],
      ask: md`Why is the current value recorded again after a rejection, instead of skipping that step?`,
      options: [
        { text: 'Staying put is how a more probable value collects more samples than its neighbours. Dropping the repeats would undercount it', correct: true, why: md`The king's extra weeks on a large island are what make his time proportional to population. Remove them and every visited value would count once, whatever its probability.` },
        { text: 'It should not be: a repeated value is a duplicate and adds nothing', misconception: 'rejections-are-wasted', why: md`The repeats carry the information. The proportions in the sample come from how often each value is visited, repeats included.` },
        { text: 'So that the chain reaches a round number of samples', misconception: 'slip', why: md`The length of the chain is not the reason. Without the repeats the sample would have the wrong proportions.` },
      ],
    },
    {
      kind: 'numeric', phase: 'practice', id: 'accept-prob-downhill', support: true,
      title: 'Your turn',
      body: c => md`
A king hops between islands whose populations are proportional to the island number. He is on island ${c.pr.from} and the coin proposes island ${c.pr.to}.

$$P(\text{move}) = \min\!\left(1,\ \frac{\text{population of the proposal}}{\text{population of the current island}}\right)$$

With what probability does he move?`,
      answer: c => ({ value: c.pr.ratio, tol: 0.005 }),
      hints: [c => md`The proposal is smaller, so the ratio is below 1: divide ${c.pr.to} by ${c.pr.from}.`],
      feedback: {
        right: c => md`$${c.pr.to}/${c.pr.from} = ${fmt(c.pr.ratio, 2)}$. Half the time he sails. The other half he stays, and that week counts as another week on island ${c.pr.from}.`,
        wrong: c => md`The probability is the proposal's population over the current one: $${c.pr.to}/${c.pr.from}$.`,
      },
    },
    {
      kind: 'interact', phase: 'practice', id: 'tune-step-size',
      title: 'Tune it yourself',
      body: md`
A Metropolis chain on a posterior for two strongly correlated parameters. Shading shows the posterior. Dots are samples. The line plot underneath is the first parameter over time (a **trace plot**).

Set the step size and draw at least 500 samples so that the effective sample size is **above 40**. A good trace looks like a fuzzy band, not a slow wander or a staircase.`,
      widget: () => ({
        type: 'chain',
        params: { target: 'gaussian', targetArg: 0.9, sampler: 'metropolis', n: 0, maxN: 2000, seed: 3, controls: [{ id: 'scale', label: 'step size', min: 0.05, max: 10, step: 0.05, value: 0.05 }] },
      }),
      check: (c, w) => (w.n >= 500 && w.ess > 40 ? true : { ok: false, msg: w.n < 500 ? md`Draw at least 500 samples first (use **+500**).` : w.acceptRate > 0.7 ? md`Almost everything is accepted, but the chain crawls: effective sample size ${fmt(w.ess, 0)}. Take bigger steps.` : md`Most proposals are rejected, so the trace is a staircase: effective sample size ${fmt(w.ess, 0)}. Take smaller steps.` }),
      solution: () => ({ scale: 1, n: 2000 }),
      wrongExample: () => ({ scale: 0.05, n: 500 }),
      hints: [md`Start around 1 and press **+500**. Read the acceptance rate and effective sample size under the plot.`, c => md`In the four-chain comparison, the step size that did best accepted about ${pct(c.tune[1].accept, 0)} of its proposals.`],
      feedback: {
        right: (c, w) => md`${w.n} samples, ${pct(w.acceptRate, 0)} accepted, effective sample size about ${fmt(w.ess, 0)}. Even well tuned, Metropolis gets only a fraction of its samples' worth on a correlated posterior, because a random jump rarely points along the ridge. That inefficiency is what Hamiltonian Monte Carlo fixes, in the next lesson.`,
        wrong: md`Not yet.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'high-acceptance-claim',
      body: c => md`
A colleague runs Metropolis on a posterior for two strongly correlated parameters with a step size of ${c.tune[0].scale}. Of ${big(c.totalDraws)} proposals, ${pct(c.tune[0].accept, 0)} are accepted. "Almost nothing was rejected, so this is an excellent chain."

What is the sound reply?`,
      options: c => [
        { text: 'High acceptance here means the steps are tiny. Consecutive samples are nearly copies, so the chain is worth far fewer samples than its length', correct: true, why: md`With this step size the ${big(c.totalDraws)} samples were worth about ${fmt(c.tune[0].ess, 0)} independent ones. A step size of ${c.tune[1].scale} accepted only ${pct(c.tune[1].accept, 0)} and was worth about ${fmt(c.tune[1].ess, 0)}.` },
        { text: 'Agreed: every rejection wastes a sample, so the best chain accepts the most', misconception: 'high-acceptance-is-efficient', why: md`A rejection is not waste, it is part of how the proportions come out right. What matters is how far the chain travels per sample, and tiny steps travel almost nowhere.` },
        { text: 'The chain is invalid, because a correct sampler must reject about half its proposals', misconception: 'slip', why: md`No acceptance rate is required for validity. In the long run this chain also converges to the posterior. It is only slow, so a finite run is a poor sample.` },
      ],
      hints: [md`Ask how far the chain moves in one accepted step, and what that does to the correlation between consecutive samples.`],
    },
    {
      kind: 'choice', phase: 'transfer', id: 'uphill-only-rule',
      title: 'A tempting shortcut',
      body: c => md`
You toss a globe ${c.W + c.L} times and it lands on water ${c.W} times. With a flat prior the posterior for the proportion of water has mean ${fmt(c.postMean, 2)} and standard deviation ${fmt(c.postSd, 2)}.

To "save time", a colleague changes the Metropolis rule: accept a proposal **only if it is more probable** than the current value. They run ${big(c.gSteps)} steps. What do the samples look like?`,
      options: c => [
        { text: 'A spike at the most probable value, with almost no spread: the uncertainty is gone', correct: true, why: md`A rule that never goes downhill climbs to the peak and stops. Run this way, the second half of the chain has a standard deviation of $${fmt(c.uphill.sd, 4)}$ and sits at ${fmt(c.uphill.last, 2)}, the posterior mode. The ordinary rule, with the same proposals, gives a standard deviation of ${fmt(c.proper.sd, 2)}. The occasional downhill moves are what make the chain a sample of the whole posterior.` },
        { text: 'The same posterior, reached in fewer steps', misconception: 'sampler-is-optimiser', why: md`That treats sampling as a search for the best value. The aim is to visit every value in proportion to its probability, and less probable values can only be reached by going downhill.` },
        { text: 'A flat spread over all values between 0 and 1', misconception: 'slip', why: md`Refusing downhill moves concentrates the chain. It cannot wander away from the peak once it is there.` },
        { text: 'Nothing can be said without the normalising constant of the posterior', misconception: 'needs-normalising-constant', why: md`Both rules compare two values of prior times likelihood, and the constant cancels in the comparison. That is not the problem here.` },
      ],
      hints: [md`Follow the chain: once it stands on the most probable value, which proposals can it accept?`],
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-metropolis',
      title: 'From memory',
      body: md`Without looking back: write out one step of the Metropolis algorithm, and say why it never needs the normalising constant of the posterior.`,
      model: md`
Propose a random jump from the current parameter value. Compute the ratio of the posterior at the proposal to the posterior at the current value. Accept the proposal with probability min(1, ratio). If it is rejected, record the current value again.

Only the ratio is used, and the normalising constant is the same in its numerator and denominator, so it cancels. In the long run the values are visited in proportion to their posterior probability, but the samples are correlated, so a chain is worth its effective sample size, not its length.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: c => md`
- **Metropolis**: propose a random jump, accept with probability min(1, posterior at proposal / posterior at current), otherwise record the current value again.
- In the long run, values are visited in proportion to their posterior probability. A short chain can be badly off: the guarantee is about the long run.
- Only ratios are needed, so the normalising constant never has to be computed.
- Samples are **correlated**. The **effective sample size** says how much you learned: about ${fmt(c.tune[1].ess, 0)} from ${big(c.totalDraws)} samples at the best step size tried here.
- Step size is a trade-off: too small crawls, too large is rejected. A high acceptance rate is not the goal.

Next: Hamiltonian Monte Carlo, which uses the slope of the posterior to propose moves along the ridge instead of at random.`,
    },
  ],
};
