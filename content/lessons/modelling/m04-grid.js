import { md, fmt, pct } from '../../../app/runtime/md.js';

export default {
  id: 'm04-grid',
  title: 'Grid approximation and priors',
  track: 'modelling',
  minutes: 13,
  question: 'Posterior ∝ prior × likelihood is one line. How do you actually compute a posterior from it, and how much can the prior change the result?',
  summary: 'Compute a posterior on a grid in five steps, judge how fine the grid must be, and predict how flat, step and peaked priors reshape the posterior.',
  prereqs: ['m03-globe'],
  sources: [
    { book: 'sr', chapter: 2, section: '2.4' },
    { note: '02 - Small Worlds and Large Worlds' },
  ],
  misconceptions: {
    'data-rescue-zero-prior': 'Expecting data to restore plausibility to values the prior set to zero',
    'prior-vanishes-with-data': 'Thinking the prior stops mattering as soon as there are data',
    'standardising-removes-prior': 'Thinking that dividing by the sum removes the prior from the posterior',
    'grid-cost-adds': 'Adding grid sizes across parameters where they multiply',
  },

  setup({ E }) {
    const S = E.summary;
    const W = 6, N = 9;
    const lik = (w, n) => p => E.dist.binomial(n, p).pdf(w);
    const exact = E.dist.beta(W + 1, N - W + 1);          // known closed form for a flat prior
    const peakExact = exact.pdf(W / N);

    // Five points by hand.
    const p5 = [0, 0.25, 0.5, 0.75, 1];
    const lik5 = p5.map(lik(W, N));
    const sum5 = S.sum(lik5);
    const post5 = lik5.map(v => v / sum5);
    const g5 = E.bayes.grid({ n: 5, likelihood: lik(W, N) });

    // Effect of grid size: join the grid points with straight lines and compare with the exact curve.
    const sizes = [5, 10, 20, 50, 100, 1000];
    const grids = Object.fromEntries(sizes.map(n => {
      const g = E.bayes.grid({ n, likelihood: lik(W, N) });
      const dens = g.posterior.map(v => v / g.step);
      let gap = 0;
      for (let j = 0; j <= 1000; j++) {
        const x = j / 1000, t = x / g.step, i = Math.min(n - 2, Math.floor(t));
        gap = Math.max(gap, Math.abs(dens[i] + (dens[i + 1] - dens[i]) * (t - i) - exact.pdf(x)));
      }
      return [n, { x: g.x, dens, mode: E.bayes.gridMode(g), rel: gap / peakExact }];
    }));
    const relTarget = 0.01;
    const firstGood = sizes.find(n => grids[n].rel < relTarget);

    // Three priors, and three amounts of data with the same share of water.
    const priors = {
      flat: () => 1,
      'step (zero below 0.5)': p => (p < 0.5 ? 0 : 1),
      'peaked at 0.5': p => Math.exp(-5 * Math.abs(p - 0.5)),
    };
    const names = Object.keys(priors), [FLAT, STEP, PEAK] = names;
    const tosses = [9, 36, 144];
    const fits = {};
    for (const name of names) for (const n of tosses) {
      const g = E.bayes.grid({ n: 1001, prior: priors[name], likelihood: lik((n * W) / N, n) });
      fits[`${name}|${n}`] = {
        x: g.x, post: g.posterior.map(v => v / g.step), prior: g.prior.map(v => v / g.step),
        mode: E.bayes.gridMode(g), mean: E.bayes.gridMean(g),
        below: g.x.reduce((a, x, i) => a + (x < 0.5 ? g.posterior[i] : 0), 0),
        peak: S.max(g.posterior) / g.step,
      };
    }
    const fit = (name, n) => fits[`${name}|${n}`];
    const backAt = tosses.find(n => Math.abs(fit(PEAK, n).mode - W / N) < 0.01);

    const perParam = 100, nParams = 3, evals3 = perParam ** nParams, evals10 = perParam ** 10;

    // Transfer: a three-value grid with an unequal prior (a machine with three settings).
    const defect = { rates: [0.1, 0.2, 0.4], prior: [0.6, 0.3, 0.1], n: 5, k: 2 };
    defect.lik = defect.rates.map(lik(defect.k, defect.n));
    defect.prod = defect.lik.map((v, i) => v * defect.prior[i]);
    defect.sum = S.sum(defect.prod);
    defect.post = defect.prod.map(v => v / defect.sum);
    defect.likOnly = defect.lik.map(v => v / S.sum(defect.lik));

    return { W, N, exactPdf: x => exact.pdf(x), peakExact, p5, lik5, sum5, post5, g5, sizes, grids, relTarget, firstGood, names, FLAT, STEP, PEAK, tosses, fit, backAt, perParam, nParams, evals3, evals10, defect };
  },

  claims: [
    c => c.g5.posterior.every((v, i) => Math.abs(v - c.post5[i]) < 1e-12),      // hand recipe equals E.bayes.grid
    c => Math.abs(c.post5[2] - 0.404) < 0.001 && Math.abs(c.post5[3] - 0.575) < 0.001,
    c => c.grids[5].rel > 0.2 && c.grids[20].rel < 0.02 && c.grids[100].rel < 0.001,
    c => c.firstGood === 50,
    c => c.sizes.every((n, i) => i === 0 || c.grids[n].rel < c.grids[c.sizes[i - 1]].rel),
    c => c.grids[5].mode === 0.75 && Math.abs(c.grids[100].mode - 2 / 3) < 1e-9,
    c => Math.abs(c.fit(c.FLAT, 9).below - 0.172) < 0.001,                      // the note's 0.1719
    c => c.fit(c.STEP, 9).below === 0,
    c => Math.abs(c.fit(c.STEP, 9).mode - c.fit(c.FLAT, 9).mode) < 1e-9,
    c => Math.abs(c.fit(c.PEAK, 9).mode - 0.528) < 0.001,
    c => c.fit(c.PEAK, 9).mode < 0.6 && c.fit(c.PEAK, 36).mode > 0.6 && c.fit(c.FLAT, 9).mode > 0.6 && c.fit(c.STEP, 9).mode > 0.6,
    c => c.backAt === 144,
    c => c.evals3 === 1e6 && c.evals10 === 1e20,
    c => Math.abs(c.defect.post[2] - 0.2473) < 0.0001 && Math.abs(c.defect.post.reduce((a, b) => a + b, 0) - 1) < 1e-12,
    c => c.defect.post[1] > c.defect.post[0] && c.defect.post[1] > c.defect.post[2] && c.defect.likOnly[2] > c.defect.likOnly[1],   // the prior changes which setting leads
  ],

  steps: [
    {
      kind: 'read', phase: 'hook',
      title: 'Making the model go',
      body: c => md`
The rule is short: posterior $\propto$ prior $\times$ likelihood. Carrying it out is the hard part, because $p$ can take infinitely many values and for most models no formula gives the posterior.

The simplest way round this is **grid approximation**: pick a finite list of values of $p$ (the **grid**), apply the rule at each one, and treat the result as a stand-in for the whole curve.

Take the globe data, **${c.W} W in ${c.N} tosses**, with a flat prior. On a grid of five values (${c.p5.join(', ')}) the most plausible value comes out as ${c.grids[5].mode}. The true peak is at two thirds, which lies between grid points. Five points are too few.`,
    },
    {
      kind: 'predict', phase: 'hook',
      title: 'How fine a grid?',
      body: c => md`
A grid of five values of $p$ was too coarse for the globe posterior (${c.W} W in ${c.N} tosses, flat prior, one parameter).

Roughly how many evenly spaced grid points do you need before a finer grid stops changing the picture?`,
      options: [
        { text: 'A few dozen to a hundred', correct: true, why: md`The posterior is a smooth single hump, and a smooth curve is captured well by a modest number of points.` },
        { text: 'Hundreds of thousands', why: md`A smooth, single-humped curve does not need that. More points cost time and add almost nothing here.` },
        { text: 'It never stops: every extra point changes the answer noticeably', why: md`Each refinement changes the answer by less than the one before. The approximation converges.` },
      ],
      reveal: md`Next you will change the grid size yourself and measure how far the grid is from the exact curve. (The exact curve is known for this simple model, which is what makes the comparison possible.)`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'Grid size',
      body: c => md`
The points are the grid posterior for ${c.W} W in ${c.N} tosses with a flat prior, joined by straight lines. The dashed line is the exact posterior.

The readout gives the largest gap between the two, as a share of the exact curve's peak height.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          controls: [{ id: 'size', label: 'grid points', options: c.sizes, value: 5 }],
          xLabel: 'share of water, p', yLabel: 'posterior (density)', height: 300,
          view: s => {
            const g = c.grids[s.size];
            return {
              x: [0, 1], y: [0, 3.6],
              curves: [
                { x: g.x, y: g.dens, color: 0, label: `grid, ${s.size} points` },
                { fn: c.exactPdf, color: 1, dash: true, label: 'exact posterior' },
              ],
              points: s.size <= 100 ? [{ xs: g.x, ys: g.dens, color: 0, r: s.size <= 20 ? 4 : 2.5 }] : [],
              readout: md`**${s.size} points.** Highest grid point at $p = ${fmt(g.mode, 3)}$. Largest gap to the exact curve: ${pct(g.rel, g.rel < 0.001 ? 3 : 1)} of the peak height.`,
              out: { rel: g.rel },
            };
          },
        },
      }),
      goal: c => `Find the smallest grid whose largest gap is under ${pct(c.relTarget, 0)} of the peak height.`,
      done: (c, w) => w.size === c.firstGood,
      solution: c => ({ size: c.firstGood }),
      feedback: {
        right: c => md`${c.firstGood} points are enough by that standard. The gap falls from ${pct(c.grids[5].rel, 0)} with 5 points to ${pct(c.grids[20].rel, 1)} with 20 and ${pct(c.grids[100].rel, 2)} with 100. Grid approximation has no cleverness in it: its accuracy is bought entirely with the number of points.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'Five steps',
      body: md`
Grid approximation is the marble counting, done at many values of $p$:

1. **Define the grid**: the values of $p$ to evaluate.
2. Compute the **prior** at each grid value.
3. Compute the **likelihood** of the data at each grid value.
4. **Multiply** prior by likelihood at each grid value.
5. **Standardise**: divide every product by the sum of all products.

$$\qa{\text{posterior}_i} = \frac{\text{prior}_i \times \text{likelihood}_i}{\sum_j \text{prior}_j \times \text{likelihood}_j}$$

Each [[a:grid point]] in the figure is one $\qa{\text{posterior}_i}$ (drawn as a density, so that grids of different sizes can share one axis). The [[b:exact posterior]] is what the points approach as the grid gets finer.`,
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example: five points by hand',
      body: c => md`
The globe data are ${c.W} W in ${c.N} tosses and the prior is flat. Find the grid posterior of $p = ${c.p5[3]}$ on the five-value grid ${c.p5.join(', ')}.`,
      lines: [
        c => md`**Grid and prior.** Five values of $p$. A flat prior is 1 at each of them.`,
        c => md`**Likelihood.** The binomial probability of ${c.W} W in ${c.N} tosses at each value: ${c.lik5.map(v => fmt(v, 4)).join(', ')}. It is zero at both ends: a globe that is all land or all water cannot give this mix.`,
        c => md`**Multiply.** Prior × likelihood leaves the likelihoods unchanged, since the prior is 1. Their sum is ${fmt(c.sum5, 4)}.`,
        c => md`**Standardise.** $${fmt(c.lik5[3], 4)} / ${fmt(c.sum5, 4)} \approx ${fmt(c.post5[3], 3)}$. On this grid, $p = ${c.p5[3]}$ gets posterior probability ${fmt(c.post5[3], 3)}.`,
      ],
      ask: md`Why is every product divided by the sum of all the products?`,
      options: [
        { text: 'The products only carry relative plausibility. Dividing by their sum makes them add up to 1 without changing any ratio between them', correct: true, why: md`This is the "divide by the sum of the ways" step from the marble lesson. The same constant divides every product, so the ranking and the ratios stay as they were.` },
        { text: 'It removes the influence of the prior, so the result reflects the data alone', misconception: 'standardising-removes-prior', why: md`The prior was multiplied into every product and stays there. Dividing all products by one constant changes none of their ratios.` },
        { text: 'The likelihoods are probabilities of each value of p and only need rescaling because the grid is coarse', misconception: 'likelihood-is-posterior', why: md`Each likelihood is the probability of the *data* at one value of $p$. They become plausibilities of $p$ only through prior × likelihood and standardising, on any grid.` },
      ],
    },
    {
      kind: 'numeric', phase: 'practice', id: 'grid-five-points', support: true,
      title: 'Your turn: another grid value',
      body: c => md`
Same grid, same data: a flat prior (1 everywhere) and the binomial likelihood of ${c.W} W in ${c.N} globe tosses at five values of $p$.

- $p = 0$: likelihood ${fmt(c.lik5[0], 4)}
- $p = 0.25$: likelihood ${fmt(c.lik5[1], 4)}
- $p = 0.5$: likelihood ${fmt(c.lik5[2], 4)}
- $p = 0.75$: likelihood ${fmt(c.lik5[3], 4)}
- $p = 1$: likelihood ${fmt(c.lik5[4], 4)}

Multiply by the prior, then divide by the sum of the products. What is the posterior probability of $p = 0.5$ on this grid?`,
      answer: c => ({ value: c.post5[2], tol: 0.008 }),
      digits: 3,
      hints: [md`With a flat prior, prior × likelihood is just the likelihood.`, c => md`The five products add up to ${fmt(c.sum5, 4)}.`],
      feedback: {
        right: c => md`$${fmt(c.lik5[2], 4)} / ${fmt(c.sum5, 4)} \approx ${fmt(c.post5[2], 3)}$. The five posterior values are ${c.post5.map(v => fmt(v, 3)).join(', ')}, and they add up to 1.`,
        wrong: c => md`Divide the product at $p = 0.5$ (${fmt(c.lik5[2], 4)}) by the sum of all five products (${fmt(c.sum5, 4)}).`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'step-prior-zero',
      title: 'A prior with a zero in it',
      body: c => md`
For ${c.W} W in ${c.N} globe tosses with a flat prior, the posterior gives probability ${fmt(c.fit(c.FLAT, 9).below, 2)} to $p < 0.5$.

Now use a **step prior** instead: zero for every $p$ below 0.5, constant above. It says "I am certain the globe is at least half water". The likelihood is still well above zero below 0.5.

What probability does the posterior give to $p < 0.5$ under the step prior?`,
      options: [
        { text: 'Exactly zero', correct: true, why: md`Posterior $\propto$ prior $\times$ likelihood, and zero times anything is zero. A prior of zero is a statement that no data can overturn, so use hard boundaries only where a value is truly impossible (a share below 0, a negative standard deviation). Above 0.5 the step prior is constant, so there the posterior keeps the shape of the likelihood and the peak does not move.` },
        { text: 'Less than before, but not zero, because the data still support those values', misconception: 'data-rescue-zero-prior', why: md`The data cannot rescue a value the prior has ruled out: the product is zero whatever the likelihood is.` },
        { text: 'The same as before: with data in hand, the prior no longer matters', misconception: 'prior-vanishes-with-data', why: md`The prior is one of the two factors in every product. It always matters, and here it wipes out half the range.` },
      ],
      hints: [md`Apply step 4 of the recipe at any grid value below 0.5.`],
    },
    {
      kind: 'interact', phase: 'practice', id: 'prior-pulls-peak',
      title: 'Three priors',
      body: c => md`
The figure shows the posterior for globe data, its prior, and what the data alone say (the likelihood, rescaled to enclose the same area). The **peaked prior** concentrates plausibility around $p = 0.5$ and falls off on both sides.

With the data fixed at ${c.W} W in ${c.N} tosses, **choose the prior that pulls the posterior peak below 0.6**.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          controls: [
            { id: 'prior', label: 'prior', options: c.names, value: c.FLAT },
            { id: 'tosses', label: 'tosses (two thirds W)', options: c.tosses, value: 9 },
          ],
          xLabel: 'share of water, p', yLabel: 'density', height: 300,
          view: s => {
            const f = c.fit(s.prior, s.tosses), flat = c.fit(c.FLAT, s.tosses);
            return {
              x: [0, 1], y: [0, Math.max(3.6, f.peak * 1.1)],
              curves: [
                { x: f.x, y: f.post, color: 0, area: true, label: 'posterior' },
                { x: f.x, y: f.prior, color: 1, dash: true, label: 'prior' },
                { x: flat.x, y: flat.post, color: 2, dash: '2 4', label: 'likelihood (rescaled)' },
              ],
              readout: md`Posterior peak at $p = ${fmt(f.mode, 3)}$, mean ${fmt(f.mean, 3)}. Posterior probability that $p < 0.5$: ${fmt(f.below, 3)}.`,
              out: { mode: f.mode, below: f.below },
            };
          },
        },
      }),
      check: (c, w) => (w.mode < 0.6 ? true : { ok: false, msg: w.prior === c.STEP ? md`The step prior removes everything below 0.5 but leaves the peak at ${fmt(w.mode, 3)}.` : w.prior === c.PEAK ? md`With ${w.tosses} tosses the data outweigh the peaked prior: the peak is at ${fmt(w.mode, 3)}. Go back to 9 tosses.` : md`With a flat prior the peak is where the likelihood peaks, ${fmt(w.mode, 3)}.` }),
      solution: c => ({ prior: c.PEAK, tosses: 9 }),
      hints: [md`Which prior has its own peak well below two thirds?`, md`Keep the number of tosses at 9.`],
      feedback: {
        right: c => md`The peaked prior moves the peak from ${fmt(c.fit(c.FLAT, 9).mode, 3)} to ${fmt(c.fit(c.PEAK, 9).mode, 3)}. The posterior is a compromise: nine tosses are not much evidence, so a prior with a definite opinion has a real say.`,
        wrong: md`Not yet.`,
      },
    },
    {
      kind: 'interact', phase: 'practice', id: 'data-overrule-prior',
      title: 'Data against the prior',
      body: md`
A prior peaked at $p = 0.5$ meets globe data in which two thirds of the tosses are W. With 9 tosses the posterior peak sits well below two thirds.

**Keep the peaked prior and find how many tosses bring the posterior peak within 0.01 of where the data alone peak.**`,
      widget: c => ({
        type: 'fnplot',
        params: {
          controls: [
            { id: 'prior', label: 'prior', options: c.names, value: c.PEAK },
            { id: 'tosses', label: 'tosses (two thirds W)', options: c.tosses, value: 9 },
          ],
          xLabel: 'share of water, p', yLabel: 'density', height: 300,
          view: s => {
            const f = c.fit(s.prior, s.tosses), flat = c.fit(c.FLAT, s.tosses);
            return {
              x: [0, 1], y: [0, Math.max(3.6, f.peak * 1.1)],
              curves: [
                { x: f.x, y: f.post, color: 0, area: true, label: 'posterior' },
                { x: f.x, y: f.prior, color: 1, dash: true, label: 'prior' },
                { x: flat.x, y: flat.post, color: 2, dash: '2 4', label: 'likelihood (rescaled)' },
              ],
              readout: md`**${s.tosses} tosses.** Posterior peak at $p = ${fmt(f.mode, 3)}$. The data alone peak at ${fmt(flat.mode, 3)}.`,
              out: { mode: f.mode, target: flat.mode },
            };
          },
        },
      }),
      check: (c, w) => (w.prior !== c.PEAK ? { ok: false, msg: md`Keep the peaked prior: the question is how much data it takes to overrule it.` } : Math.abs(w.mode - w.target) < 0.01 ? true : { ok: false, msg: md`With ${w.tosses} tosses the posterior peak is at ${fmt(w.mode, 3)}, still ${fmt(Math.abs(w.mode - w.target), 3)} away from ${fmt(w.target, 3)}. Add data.` }),
      solution: c => ({ prior: c.PEAK, tosses: c.backAt }),
      hints: [md`More tosses make the likelihood narrower and taller, so it dominates the product.`],
      feedback: {
        right: c => md`At ${c.backAt} tosses the peak is ${fmt(c.fit(c.PEAK, c.backAt).mode, 3)}: the posterior and the likelihood nearly coincide. A prior that leaves every value possible is gradually overruled by data. A prior with zeros (the step) is never overruled where it is zero.`,
        wrong: md`Not yet.`,
      },
    },
    {
      kind: 'numeric', phase: 'practice', id: 'grid-scaling',
      title: 'More than one parameter',
      body: c => md`
Grid approximation evaluates prior × likelihood at every combination of grid values. With ${c.perParam} values for one parameter, that is ${c.perParam} evaluations.

A model has **${c.nParams} parameters** and you use ${c.perParam} grid values for each. How many evaluations does the grid need?`,
      answer: c => ({ value: c.evals3, rel: 0.001 }),
      hints: [c => md`Every value of the first parameter is combined with every value of the second, and so on: $${c.perParam} \times ${c.perParam} \times \dots$`],
      feedback: {
        right: c => md`$${c.perParam}^{${c.nParams}}$, one million. With 10 parameters it would be $${c.perParam}^{10} = ${fmt(c.evals10, 0)}$, far beyond any computer. Grid approximation is a teaching tool: transparent, and limited to one or two parameters.`,
        wrong: c => md`The grid sizes multiply, they do not add: $${c.perParam}$ for each of the ${c.nParams} parameters, so $${c.perParam}^{${c.nParams}}$.`,
      },
    },
    {
      kind: 'numeric', phase: 'transfer', id: 'grid-defects',
      title: 'A machine with three settings',
      body: c => md`
A machine makes defective parts at a rate $p$ that depends on its setting: ${c.defect.rates.join(', ')}. From maintenance records, the three settings have prior probabilities ${c.defect.prior.join(', ')}.

You inspect ${c.defect.n} parts and find ${c.defect.k} defective. The binomial likelihood of that result at the three rates is ${c.defect.lik.map(v => fmt(v, 4)).join(', ')}.

What is the posterior probability that the machine is on the setting with $p = ${c.defect.rates[2]}$?`,
      answer: c => ({ value: c.defect.post[2], tol: 0.01 }),
      digits: 3,
      hints: [
        md`The three rates are the grid. Multiply each likelihood by its prior probability.`,
        c => md`The products are ${c.defect.prod.map(v => fmt(v, 4)).join(', ')}. Divide the last by their sum.`,
      ],
      feedback: {
        right: c => md`The products are ${c.defect.prod.map(v => fmt(v, 4)).join(', ')}, with sum ${fmt(c.defect.sum, 4)}, so the posterior is ${c.defect.post.map(v => fmt(v, 3)).join(', ')}. The rate ${c.defect.rates[2]} has the highest likelihood, but its low prior leaves it at ${fmt(c.defect.post[2], 3)}, and the setting with rate ${c.defect.rates[1]} leads. A grid does not have to be evenly spaced or fine: here it is the complete list of possibilities.`,
        wrong: c => md`Multiply each likelihood by its prior (${c.defect.prior.join(', ')}), add the three products, and divide the product for $p = ${c.defect.rates[2]}$ by that sum. Standardising the likelihoods alone leaves out the prior.`,
      },
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-grid',
      title: 'From memory',
      body: md`Without looking back: list the five steps of grid approximation, and say what a flat prior, a prior with zeros and a peaked prior each do to the posterior.`,
      model: md`
Define the grid, compute the prior at each grid value, compute the likelihood at each grid value, multiply the two, and standardise by dividing by the sum of the products.

A flat prior leaves the posterior with the shape of the likelihood. A prior that is zero somewhere keeps the posterior at zero there whatever the data say. A peaked prior pulls the posterior towards its own peak, strongly when data are few, and is overruled as data accumulate.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: md`
- **Grid approximation:** define the grid, compute the prior, compute the likelihood, multiply, standardise.
- A few dozen to a hundred points are plenty for one smooth parameter. The cost grows as (grid size) to the power (number of parameters), so the method does not scale.
- The posterior is always prior × likelihood. A **flat** prior leaves the shape of the likelihood. A **step** prior removes values for good. A **peaked** prior pulls the posterior towards its own peak.
- With more data, the likelihood dominates any prior that has no zeros.

Next: a method that replaces the grid with two numbers per parameter, and so scales to many parameters.`,
    },
  ],
};
