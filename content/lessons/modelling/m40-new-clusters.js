import { md, fmt, pct } from '../../../app/runtime/md.js';

export default {
  id: 'm40-new-clusters',
  title: 'Predicting new clusters and post-stratification',
  track: 'modelling',
  minutes: 14,
  question: 'A chimpanzee that was never in the experiment arrives. What can a model fitted to seven other chimpanzees honestly say about it?',
  summary: 'Choose between predicting for an observed cluster, an average cluster and a new cluster, and reweight cluster estimates to a population with post-stratification.',
  prereqs: ['m39-funnel'],
  sources: [
    { book: 'sr', chapter: 13, section: '13.3' },
    { book: 'sr', chapter: 13, section: '13.5' },
    { note: '13 - Models With Memory' },
  ],
  misconceptions: {
    'average-is-new-cluster': 'Using the interval for the average cluster as the prediction for one new cluster',
    'weights-fix-selection': 'Expecting reweighting to repair a sample selected on the outcome',
  },
  data: { post: 'precomputed/m40-new-clusters' },

  setup({ data, E }) {
    const { mean, pi } = E.summary, lg = E.special.logistic;
    const D = data.post.draws, S = data.post.summary, nDraws = D.a_bar.length;
    const treatments = data.post.extra.treatments, obs = data.post.extra.obs;
    const sigmaA = S.sigma_a.mean, sigmaG = S.sigma_g.mean, aBar = S.a_bar.mean;
    // A new actor: one intercept per posterior draw from that draw's population of actors.
    const rng = new E.RNG('m40-new-actor');
    const aSim = D.a_bar.map((ab, i) => rng.normal(ab, D.sigma_a[i]));
    // Predicted probability of pulling left, per treatment, block effect set to zero (an average block).
    const predict = intercepts => treatments.map((_, t) => intercepts.map((a, i) => lg(a + D.b[i][t])));
    const summarise = pt => pt.map(xs => { const [lo, hi] = pi(xs, 0.89); return { mean: mean(xs), lo, hi, width: hi - lo }; });
    const who = ['actor 1', 'actor 2', 'actor 3', 'actor 4', 'actor 5', 'actor 6', 'actor 7', 'average actor', 'new actor'];
    const raw = { 'average actor': predict(D.a_bar), 'new actor': predict(aSim) };
    for (let j = 0; j < 7; j++) raw[`actor ${j + 1}`] = predict(D.a.map(a => a[j]));
    const pred = Object.fromEntries(who.map(k => [k, summarise(raw[k])]));
    const lines = Array.from({ length: 50 }, (_, i) => treatments.map((_, t) => raw['new actor'][t][i * 10]));
    // Twenty equally likely values of each prediction under the first treatment, for the quantile dotplot.
    const nDots = 20, q20 = xs => Array.from({ length: nDots }, (_, i) => E.summary.quantile(xs, (i + 0.5) / nDots));
    const dots = { actor: q20(raw['actor 1'][0]), average: q20(raw['average actor'][0]), fresh: q20(raw['new actor'][0]) };
    const below = xs => xs.filter(v => v < 0.5).length;
    // The treatment contrast L/N minus R/N on the probability scale: same log-odds shift, different result.
    const contrast = k => mean(raw[k][1].map((p, i) => p - raw[k][0][i]));
    const dLogOdds = mean(D.b.map(b => b[1] - b[0]));
    const ex = { a: 2.1, b: 0.4 };
    ex.p = lg(ex.a + ex.b);
    // Worked example and the practice item after it: a new actor inside one posterior draw.
    const one = (abar, sig, z, b) => { const a = abar + sig * z; return { abar, sig, z, b, a, eta: a + b, p: lg(a + b), pAvg: lg(abar + b) }; };
    const w1 = one(0.6, 2.0, -1.2, 0.4), w2 = one(0.5, 1.8, 1.0, -0.2);

    // Post-stratification, simulated: four kinds of place, equal numbers surveyed, very unequal numbers of households.
    const strata = [
      { name: 'city', pop: 20000, rate: 0.04 }, { name: 'town', pop: 5000, rate: 0.10 },
      { name: 'village', pop: 1000, rate: 0.30 }, { name: 'hamlet', pop: 200, rate: 0.60 },
    ];
    const nTested = 20, r2 = new E.RNG('m40-poststrat');
    for (const s of strata) s.hits = r2.binomial(nTested, s.rate);
    const totalPop = E.summary.sum(strata.map(s => s.pop));
    const wPop = strata.map(s => s.pop / totalPop), wEqual = strata.map(() => 1 / strata.length);
    const truthPop = E.summary.sum(strata.map((s, i) => wPop[i] * s.rate));
    const rawRate = E.summary.sum(strata.map(s => s.hits)) / (nTested * strata.length);
    const nPs = 2000;
    const rateDraws = strata.map(s => Array.from({ length: nPs }, () => r2.beta(1 + s.hits, 1 + nTested - s.hits)));   // flat prior per stratum
    const weighted = w => Array.from({ length: nPs }, (_, i) => E.summary.sum(w.map((wi, k) => wi * rateDraws[k][i])));
    const ps = { equal: weighted(wEqual), pop: weighted(wPop) };
    const psSum = Object.fromEntries(Object.entries(ps).map(([k, xs]) => { const [lo, hi] = pi(xs, 0.89); return [k, { mean: mean(xs), lo, hi }]; }));
    const psDots = { equal: Array.from({ length: 40 }, (_, i) => E.summary.quantile(ps.equal, (i + 0.5) / 40)), pop: Array.from({ length: 40 }, (_, i) => E.summary.quantile(ps.pop, (i + 0.5) / 40)) };
    const two = { nA: 900, pA: 0.1, nB: 100, pB: 0.6 };
    two.ps = (two.nA * two.pA + two.nB * two.pB) / (two.nA + two.nB); two.naive = (two.pA + two.pB) / 2;

    return {
      nDraws, treatments, obs, sigmaA, sigmaG, aBar, who, pred, lines, ex, dLogOdds, nDots, dots, w1, w2,
      belowActor: below(dots.actor), belowAverage: below(dots.average), belowNew: below(dots.fresh),
      c2: contrast('actor 2'), cAvg: contrast('average actor'), c1: contrast('actor 1'),
      a2: S.a.mean[1], nObs: data.post.extra.n, divergences: data.post.extra.divergences, rhat: data.post.rhat_max,
      strata, nTested, wPop, truthPop, rawRate, psSum, psDots, two, totalPop,
    };
  },

  claims: [
    c => c.nObs === 504 && c.nDraws === 500 && c.rhat < 1.02 && c.divergences === 0,
    c => Math.abs(c.sigmaA - 2.0) < 0.2 && Math.abs(c.sigmaG - 0.2) < 0.1 && Math.abs(c.aBar - 0.6) < 0.15,   // the usual m13.4 values
    c => c.sigmaA > 5 * c.sigmaG,
    c => c.pred['new actor'][0].width > 1.5 * c.pred['average actor'][0].width,
    c => c.pred['average actor'][0].width > 1.5 * c.pred['actor 1'][0].width,
    c => c.pred['new actor'][0].width > 0.8,                                 // a new actor could be almost anything
    c => c.pred['actor 2'].every(p => p.mean > 0.95) && c.a2 > 3,
    c => c.dLogOdds > 0.3 && c.cAvg > 0.08 && c.c2 < 0.02 && c.c2 > 0,       // same log-odds shift, tiny change near the ceiling
    c => Math.abs(c.ex.p - 0.924) < 0.001,
    c => Math.abs(c.w1.a - -1.8) < 1e-9 && Math.abs(c.w1.eta - -1.4) < 1e-9 && Math.abs(c.w1.p - 0.198) < 0.001 && Math.abs(c.w1.pAvg - 0.731) < 0.001,
    c => Math.abs(c.w2.eta - 2.1) < 1e-9 && Math.abs(c.w2.p - 0.891) < 0.001,
    c => c.belowActor >= c.nDots - 3 && c.belowNew >= 3 && c.belowNew <= c.nDots - 3,   // actor 1 is mostly below one half; a new actor is on both sides
    c => Math.abs(c.two.ps - 0.15) < 1e-12 && Math.abs(c.two.naive - 0.35) < 1e-12,
    c => c.rawRate > 2 * c.truthPop,
    c => c.psSum.pop.lo < c.truthPop && c.truthPop < c.psSum.pop.hi,         // post-stratified interval covers the population rate
    c => c.psSum.equal.lo > c.truthPop,                                      // the unweighted one does not
    c => c.wPop[0] > 0.7,
  ],

  steps: [
    {
      kind: 'read', phase: 'hook',
      title: 'Two kinds of cluster at once',
      body: c => md`
Seven chimpanzees each pulled one of two levers, left or right, ${c.nObs} pulls in total. The four **treatments** combine which side delivered food to a second animal (R or L) with whether a partner was present (N for none, P for partner).

Every pull belongs to an **actor** (which chimpanzee) and to a **block** (which of six sessions). Both are clusters, and one model partially pools over both:

$$\text{logit}(p_i) = \alpha_{\text{actor}[i]} + \gamma_{\text{block}[i]} + \beta_{\text{treatment}[i]}$$

$$\alpha_j \sim \text{Normal}(\bar\alpha, \sigma_\alpha), \qquad \gamma_k \sim \text{Normal}(0, \sigma_\gamma)$$

Each cluster type has its own adaptive prior with its own standard deviation. Fitted with PyMC (4 chains, ${c.divergences} divergences), the posterior mean of $\sigma_\alpha$ is **${fmt(c.sigmaA, 2)}** and of $\sigma_\gamma$ is **${fmt(c.sigmaG, 2)}**, on the log-odds scale: actors differ a great deal (handedness), blocks hardly at all.`,
    },
    {
      kind: 'predict', phase: 'hook',
      title: 'A chimpanzee the model has never seen',
      body: md`
An eighth chimpanzee arrives. It has no $\alpha_8$: none of the seven estimated intercepts belongs to it.

You want an interval that honestly describes how often **this one new animal** might pull left. Which intercept should each posterior draw use?`,
      options: [
        { text: 'A value drawn from Normal(ᾱ, σ_α), using that draw\'s ᾱ and σ_α', correct: true, why: md`The adaptive prior is the model's description of the population of actors. A new actor is one more draw from it.` },
        { text: 'ᾱ, the average actor', misconception: 'average-is-new-cluster', why: md`That predicts for a hypothetical animal sitting exactly at the population mean. It leaves out the fact that real animals differ, which is the largest source of uncertainty here.` },
        { text: 'The intercept of the most similar observed actor', why: md`Nothing is known about the newcomer that would say which actor it resembles.` },
        { text: 'No prediction is possible without data on the new animal', misconception: 'pooling-all-or-none', why: md`It would be impossible in a no-pooling model, where each intercept stands alone. A multilevel model has estimated the population the newcomer comes from.` },
      ],
      reveal: md`The hyperparameters $\bar\alpha$ and $\sigma_\alpha$ are what generalises beyond the sample. Next you will see how different the prediction for a new actor looks from the prediction for an actor the model knows.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'Three predictions from one posterior',
      body: md`
The line is the posterior mean probability of pulling left under each treatment, and the band is the 89% interval. For observed actors, the dots are their actual shares of left pulls.

Look at a few actors, then the average actor, then a **new actor**. Compare the width of the band.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          controls: [
            { id: 'who', label: 'predict for', options: c.who, value: 'actor 1' },
            { id: 'sims', label: 'show 50 simulated new actors', type: 'toggle', value: false },
          ],
          height: 310,
          view: s => {
            const p = c.pred[s.who], xs = [0, 1, 2, 3], j = s.who.startsWith('actor') ? Number(s.who.slice(6)) - 1 : -1;
            const curves = [];
            if (s.sims) c.lines.forEach(l => curves.push({ x: xs, y: l, color: 'var(--muted)', width: 1, opacity: 0.45 }));
            curves.push({ x: xs, y: p.map(q => q.mean), color: 0, band: { lo: p.map(q => q.lo), hi: p.map(q => q.hi) }, label: `prediction for ${s.who === 'average actor' ? 'the average actor' : s.who === 'new actor' ? 'a new actor' : s.who}` });
            return {
              x: [-0.3, 3.3], y: [0, 1], xLabel: 'treatment', yLabel: 'probability of pulling left', xCats: c.treatments,
              curves,
              points: j >= 0 ? [{ xs, ys: c.obs[j], color: 1, r: 4.5, label: 'observed share' }] : [],
              legend: [{ label: '89% interval and mean', color: 0 }, ...(j >= 0 ? [{ label: 'observed share', color: 1, kind: 'dot' }] : []), ...(s.sims ? [{ label: 'one simulated new actor', color: 'var(--muted)' }] : [])],
              readout: md`**${s.who}**, treatment ${c.treatments[0]}: mean ${fmt(p[0].mean, 2)}, 89% interval ${fmt(p[0].lo, 2)} to ${fmt(p[0].hi, 2)} (width **${fmt(p[0].width, 2)}**).`,
              out: { isNew: s.who === 'new actor', width: p[0].width },
            };
          },
        },
      }),
      goal: 'Show the prediction for a new actor.',
      done: (c, w) => w.isNew === true,
      solution: () => ({ who: 'new actor', sims: true }),
      feedback: {
        right: c => md`
For treatment ${c.treatments[0]} the 89% interval has width ${fmt(c.pred['actor 1'][0].width, 2)} for actor 1, ${fmt(c.pred['average actor'][0].width, 2)} for the average actor and **${fmt(c.pred['new actor'][0].width, 2)}** for a new actor.

The new-actor band covers nearly the whole range, and that is the correct answer: with $\sigma_\alpha \approx ${fmt(c.sigmaA, 1)}$ on the log-odds scale, a new animal could be strongly left-handed, strongly right-handed or anything between. The band is not a statement about the treatment. Turn on the simulated actors to see that each individual still shows the same zig-zag.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'Three questions, three intercepts',
      body: c => md`
One posterior answers three different questions. They differ only in the intercept each posterior draw uses:

- a [[a:specific actor]]: its own $\qa{\alpha_j}$;
- the [[b:average actor]]: $\qb{\bar\alpha}$;
- a [[c:new actor]]: a fresh draw $\qc{\alpha_{\text{new}}} \sim \text{Normal}(\bar\alpha, \sigma_\alpha)$, made separately in every posterior draw.

The figure shows each prediction for treatment ${c.treatments[0]} as **${c.nDots} equally likely values**, one dot each. Count the dots below one half: ${c.belowActor} of ${c.nDots} for actor 1, ${c.belowAverage} for the average actor, ${c.belowNew} for a new actor. The new-actor row is spread out because it carries two uncertainties at once: where the population sits, and where one animal falls inside it.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          height: 300, margin: { left: 104 },
          view: () => ({
            x: [0, 1], y: [-0.1, 3], xLabel: `probability of pulling left, treatment ${c.treatments[0]}`, yCats: ['new actor', 'average actor', 'actor 1'],
            dotplots: [
              { values: c.dots.actor, base: 2, height: 0.9, bins: 25, color: 0 },
              { values: c.dots.average, base: 1, height: 0.9, bins: 25, color: 1 },
              { values: c.dots.fresh, base: 0, height: 0.9, bins: 25, color: 2 },
            ],
            vlines: [{ x: 0.5, dash: true }],
          }),
        },
      }),
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example: one draw, one new actor',
      body: c => md`
Take a single posterior draw with $\bar\alpha = ${c.w1.abar}$, $\sigma_\alpha = ${fmt(c.w1.sig, 1)}$ and, for treatment L/N, $\beta = ${c.w1.b}$. Simulate a new actor in this draw and find its probability of pulling left (average block, $\gamma = 0$).`,
      lines: [
        c => md`Draw a standard normal number for the new animal. Say it comes out as $z = ${c.w1.z}$.`,
        c => md`Turn it into an intercept from this draw's population: $\alpha_{\text{new}} = \bar\alpha + \sigma_\alpha z = ${c.w1.abar} + ${fmt(c.w1.sig, 1)} \times (${c.w1.z}) = ${fmt(c.w1.a, 1)}$.`,
        c => md`Add the treatment: log-odds $= ${fmt(c.w1.a, 1)} + ${c.w1.b} = ${fmt(c.w1.eta, 1)}$.`,
        c => md`Invert the logit: $p = 1 / (1 + e^{${fmt(-c.w1.eta, 1)}}) \approx ${fmt(c.w1.p, 3)}$. The average actor in the same draw has log-odds $${c.w1.abar} + ${c.w1.b}$ and $p \approx ${fmt(c.w1.pAvg, 3)}$.`,
        md`Repeat for every posterior draw, each with its own $\bar\alpha$, $\sigma_\alpha$, $\beta$ and a new $z$. The collection of $p$ values is the prediction for a new actor.`,
      ],
      ask: md`Why draw a new $z$ in every posterior draw instead of plugging in $\bar\alpha$?`,
      options: [
        { text: 'Because the new animal\'s position within the population is unknown, and that uncertainty has to appear in the prediction', correct: true, why: md`Plugging in $\bar\alpha$ assumes the newcomer sits exactly at the centre. The draw of $z$ puts in the spread among animals, $\sigma_\alpha$, which here is the larger part of what is unknown.` },
        { text: 'To average away the noise, which makes the interval narrower', misconception: 'average-is-new-cluster', why: md`It does the opposite. The extra draw adds variation, so the interval gets wider, as it should.` },
        { text: 'Because ᾱ is a biased estimate of the mean intercept', misconception: 'slip', why: md`Nothing is wrong with $\bar\alpha$ as a description of the centre. It answers a different question: the average actor, not a new one.` },
      ],
    },
    {
      kind: 'numeric', phase: 'practice', id: 'known-actor-prob', support: true,
      title: 'An actor the model knows',
      body: c => md`
Predicting for a chimpanzee that was in the experiment uses that actor's own intercept.

In one posterior draw of a logit model, actor 7 has intercept $\alpha_7 = ${c.ex.a}$ and the treatment has $\beta = ${c.ex.b}$. Ignore the block ($\gamma = 0$).

$$p = \frac{1}{1 + e^{-(\alpha_7 + \beta)}}$$

What is the probability that actor 7 pulls left in this draw?`,
      answer: c => ({ value: c.ex.p, tol: 0.01 }),
      digits: 3,
      hints: [c => md`Add the two terms to get the log-odds: $${c.ex.a} + ${c.ex.b}$.`, c => md`$p = 1 / (1 + e^{-${fmt(c.ex.a + c.ex.b, 1)}})$`],
      feedback: {
        right: c => md`Log-odds $${fmt(c.ex.a + c.ex.b, 1)}$, so $p \approx ${fmt(c.ex.p, 3)}$. Repeating this for every posterior draw gives a distribution of predictions for actor 7, and its spread comes only from uncertainty about $\alpha_7$ and $\beta$.`,
        wrong: c => md`The log-odds is $${c.ex.a} + ${c.ex.b} = ${fmt(c.ex.a + c.ex.b, 1)}$, and $1/(1 + e^{-${fmt(c.ex.a + c.ex.b, 1)}}) \approx ${fmt(c.ex.p, 3)}$.`,
      },
    },
    {
      kind: 'numeric', phase: 'practice', id: 'new-actor-one-draw',
      title: 'An actor it does not know',
      body: c => md`
A multilevel logit model has varying intercepts for individuals, $\alpha_j \sim \text{Normal}(\bar\alpha, \sigma_\alpha)$. One posterior draw has $\bar\alpha = ${c.w2.abar}$, $\sigma_\alpha = ${c.w2.sig}$ and a treatment coefficient $\beta = ${c.w2.b}$.

You simulate a **new individual** in this draw, and the standard normal number you draw for it is $z = ${fmt(c.w2.z, 1)}$.

What is this simulated individual's probability of the outcome under the treatment?`,
      answer: c => ({ value: c.w2.p, tol: 0.01 }),
      digits: 3,
      hints: [md`First turn $z$ into an intercept: $\bar\alpha + \sigma_\alpha z$.`, c => md`The log-odds is $${fmt(c.w2.a, 1)} + (${c.w2.b}) = ${fmt(c.w2.eta, 1)}$. Now invert the logit.`],
      feedback: {
        right: c => md`$\alpha_{\text{new}} = ${c.w2.abar} + ${c.w2.sig} \times ${fmt(c.w2.z, 1)} = ${fmt(c.w2.a, 1)}$, log-odds $${fmt(c.w2.eta, 1)}$, $p \approx ${fmt(c.w2.p, 3)}$. A different $z$ would give a very different $p$, which is why the new-individual interval is wide.`,
        wrong: c => md`$\alpha_{\text{new}} = ${c.w2.abar} + ${c.w2.sig} \times ${fmt(c.w2.z, 1)} = ${fmt(c.w2.a, 1)}$. Add $\beta$ to get ${fmt(c.w2.eta, 1)}, then $1/(1 + e^{-${fmt(c.w2.eta, 1)}}) \approx ${fmt(c.w2.p, 3)}$.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'ceiling-effect',
      body: c => md`
In a logit model of lever pulls by seven chimpanzees, moving from treatment R/N to L/N adds the same amount to the log-odds for every actor (about ${fmt(c.dLogOdds, 2)} at the posterior mean). The model has no interaction between actor and treatment.

On the probability scale, that change raises the average actor's probability of pulling left by ${fmt(c.cAvg, 2)}. For actor 2, who pulled left on every trial (intercept about ${fmt(c.a2, 1)}), it raises it by ${fmt(c.c2, 3)}.

Why so different?`,
      options: [
        { text: 'Actor 2 is already near a probability of 1, where a shift in log-odds barely moves the probability', correct: true, why: md`This is a ceiling effect of the logit link. Equal steps in log-odds are large steps in probability near 0.5 and tiny ones near 0 or 1. So on the outcome scale the treatment effect depends on the actor even though the linear model has no interaction term.` },
        { text: 'The model estimated a smaller treatment effect for actor 2', misconception: 'link-scale-effect', why: md`There is one set of treatment coefficients shared by all actors. Nothing in the model is specific to actor 2 except the intercept. The same coefficient on the log-odds scale is a different change on the probability scale.` },
        { text: 'Actor 2 has too little data for the effect to show', misconception: 'slip', why: md`Every actor has the same number of trials. The difference comes from where actor 2 sits on the logistic curve.` },
      ],
      hints: [md`Sketch the logistic curve. How steep is it at a log-odds of 0, and at a log-odds above 4?`],
    },
    {
      kind: 'numeric', phase: 'practice', id: 'poststrat-two-groups',
      title: 'From clusters to a population',
      body: c => md`
A related problem. You have an estimate for each cluster, and you want one number for a population in which the clusters are **not** represented as they were in your sample.

**Post-stratification** weights each cluster's estimate $p_i$ by its size $N_i$ in the population:

$$\frac{\sum_i N_i\, p_i}{\sum_i N_i}$$

A district has ${c.two.nA} households in town, where an estimated ${c.two.pA} keep chickens, and ${c.two.nB} households in the countryside, where an estimated ${c.two.pB} do.

What is the post-stratified share of all ${c.two.nA + c.two.nB} households that keep chickens?`,
      answer: c => ({ value: c.two.ps, tol: 0.005 }),
      digits: 2,
      hints: [md`Multiply each share by its number of households, add the two products, and divide by the total number of households.`, c => md`$(${c.two.nA} \times ${c.two.pA} + ${c.two.nB} \times ${c.two.pB}) / ${c.two.nA + c.two.nB}$`],
      feedback: {
        right: c => md`$(${fmt(c.two.nA * c.two.pA, 0)} + ${fmt(c.two.nB * c.two.pB, 0)}) / ${c.two.nA + c.two.nB} = ${fmt(c.two.ps, 2)}$. A plain average of the two shares would give ${fmt(c.two.naive, 2)}, which describes a district with equal numbers of town and country households.`,
        wrong: c => md`Expected households with chickens: $${c.two.nA} \times ${c.two.pA} = ${fmt(c.two.nA * c.two.pA, 0)}$ and $${c.two.nB} \times ${c.two.pB} = ${fmt(c.two.nB * c.two.pB, 0)}$. Divide their sum by ${c.two.nA + c.two.nB}: ${fmt(c.two.ps, 2)}.`,
      },
    },
    {
      kind: 'interact', phase: 'practice', id: 'poststrat-reweight',
      title: 'Reweighting a posterior',
      body: c => md`
A **simulated** survey of a region with four kinds of place: ${c.strata.map(s => `${s.name} (${s.pop.toLocaleString('en-GB')} households)`).join(', ')}. The surveyors visited ${c.nTested} households in each and found ${c.strata.map(s => s.hits).join(', ')} that keep chickens.

The dots are the posterior for "the share of households that keep chickens", computed once per posterior draw and shown as 40 equally likely values. The dashed line is the true share over all ${c.totalPop.toLocaleString('en-GB')} households, known here because the data are simulated.

**Choose the weights that make this an estimate for the region.**`,
      widget: c => ({
        type: 'fnplot',
        params: {
          controls: [{ id: 'weights', label: 'weight each kind of place by', options: ['households surveyed (equal)', 'households in the region'], value: 'households surveyed (equal)' }],
          height: 280, yTicks: [], grid: false,
          view: s => {
            const k = s.weights === 'households in the region' ? 'pop' : 'equal', q = c.psSum[k];
            return {
              x: [0, 0.4], y: [0, 1], xLabel: 'share of households that keep chickens',
              dotplots: [{ values: c.psDots[k], bins: 40, color: 0 }],
              vlines: [{ x: c.truthPop, dash: true, label: 'true share in the region' }, { x: c.rawRate, label: 'raw share in the sample', anchor: 'end' }],
              readout: md`Weights: **${s.weights}**. Posterior mean ${fmt(q.mean, 3)}, 89% interval ${fmt(q.lo, 3)} to ${fmt(q.hi, 3)}. True share in the region ${fmt(c.truthPop, 3)}.`,
              out: { pop: k === 'pop' },
            };
          },
        },
      }),
      check: (c, w) => (w.pop === true ? true : { ok: false, msg: md`With equal weights the estimate describes a region made of four equally large kinds of place. The city alone holds ${pct(c.wPop[0], 0)} of the households.` }),
      solution: () => ({ weights: 'households in the region' }),
      hints: [md`Post-stratification uses $N_i$, each group's size in the population you want to describe.`],
      feedback: {
        right: c => md`
The raw share in the sample is ${fmt(c.rawRate, 2)}. That is a fair summary of the ${c.nTested * c.strata.length} surveyed households and a poor one of the region, where the city alone is ${pct(c.wPop[0], 0)} of the households. Reweighted, the posterior mean is ${fmt(c.psSum.pop.mean, 3)} and the 89% interval contains the true ${fmt(c.truthPop, 3)}.

Nothing was refitted. The same per-group draws were combined with different weights. Here each group got a simple separate estimate. With many small groups you would take the estimates from a multilevel model instead: multilevel regression and post-stratification (MRP).`,
        wrong: md`Not yet.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'poststrat-fails',
      body: md`
Post-stratification corrects a sample in which some groups are over-represented. It reweights each group's estimate by the group's true share of the population.

In which situation does it **fail** to recover the population rate, however accurate the population shares are?`,
      options: [
        { text: 'Within each group, people entered the sample because of their outcome', correct: true, why: md`Reweighting fixes the mix of groups. It cannot fix a biased estimate inside a group. If, say, only people who already lean towards "yes" bother to answer a survey, every group's rate is too high and no set of weights repairs that.` },
        { text: 'Some groups are sampled far more heavily than their share of the population', misconception: 'weights-fix-selection', why: md`That is the situation post-stratification is designed for, as long as each group's own estimate is sound. The damaging case is selection on the outcome, which weights cannot touch.` },
        { text: 'Some groups have only a few sampled units', why: md`That makes those groups' estimates uncertain, which is where multilevel estimates help. It widens the interval. It does not bias the method.` },
      ],
      hints: [md`The weights change how groups are combined. What do they leave untouched?`],
    },
    {
      kind: 'choice', phase: 'transfer', id: 'new-tank',
      title: 'A new tank',
      body: md`
A multilevel model of tadpole survival was fitted to 48 tanks, with a varying intercept per tank, $\alpha_j \sim \text{Normal}(\bar\alpha, \sigma)$ on the log-odds scale. A 49th tank will be set up next season, and a colleague wants a prediction interval for the survival probability in it.

They report the 89% interval of $\text{logistic}(\bar\alpha)$. What is the sound comment?`,
      options: [
        { text: 'Too narrow: each posterior draw should simulate a tank intercept from Normal(ᾱ, σ) and use that', correct: true, why: md`The interval for $\text{logistic}(\bar\alpha)$ says where the centre of the population of tanks is. A real tank differs from the centre by an amount with standard deviation $\sigma$, and the prediction for one tank has to include it.` },
        { text: 'Fine: with no data on the new tank, the average tank is all the model can offer', misconception: 'average-is-new-cluster', why: md`The model offers more than the centre. It has also estimated how much tanks vary, and leaving that out understates the uncertainty about any one tank.` },
        { text: 'Use the interval of the largest observed tank instead, because it is the most precise', why: md`That is a statement about one particular tank that already exists. Precision about it says nothing about a different tank.` },
        { text: 'No interval can be given until the new tank has data', misconception: 'pooling-all-or-none', why: md`That would be true if each tank's intercept stood alone. The adaptive prior describes the population the new tank is drawn from.` },
      ],
      hints: [md`Ask what is uncertain: where the population of tanks is centred, or where one tank falls within it. Or both?`],
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-three-predictions',
      title: 'From memory',
      body: md`Without looking back: a multilevel model can make three kinds of prediction for a cluster. Name them, say which intercept each uses, and say which interval is widest and why. Then say in one sentence what post-stratification does.`,
      model: md`
For a **specific observed cluster**, use its own estimated intercept. For the **average cluster**, use the population mean $\bar\alpha$. For a **new cluster**, simulate an intercept from $\text{Normal}(\bar\alpha, \sigma)$ in every posterior draw.

The new-cluster interval is the widest, because it includes the variation among clusters on top of the uncertainty about the population. Post-stratification reweights each cluster's estimate by its size in the target population, draw by draw. It corrects an unrepresentative mix of clusters, but not selection on the outcome.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: c => md`
- A model can pool over several cluster types at once. Each gets its own standard deviation, and comparing them is informative: actors ${fmt(c.sigmaA, 1)}, blocks ${fmt(c.sigmaG, 1)}.
- Three predictions, three questions: a **specific** cluster (its own parameter), the **average** cluster ($\bar\alpha$), a **new** cluster (a draw from the adaptive prior).
- The new-cluster interval is the widest because it includes the variation among clusters. It is the right one for an unseen individual.
- On a logit scale the same shift in log-odds changes probabilities a lot near 0.5 and hardly at all near 0 or 1.
- **Post-stratification** reweights cluster estimates by population shares, draw by draw. It corrects an unrepresentative mix of clusters, not selection on the outcome.

Next: clusters that differ in their slopes as well as their intercepts.`,
    },
  ],
};
