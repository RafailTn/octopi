import { md, fmt } from '../../../app/runtime/md.js';

export default {
  id: 'c22-synthetic-control',
  title: 'Synthetic control',
  track: 'causal',
  minutes: 14,
  question: 'One unit received an intervention on a known day and there is no control group. How do you estimate what it would have done without the intervention, and when should you believe the estimate?',
  summary: 'Estimate the effect of an intervention on a single unit from a weighted average of untreated units that tracked it beforehand, and judge the result by its pre-period fit, its donors and placebo runs.',
  prereqs: ['c04-counterfactuals', 'c14-assumptions', 'f08-pvalue'],
  sources: [
    { book: 'molak', chapter: 11 },
    { note: '11 - Deep Learning, NLP, and Beyond' },
  ],
  misconceptions: {
    'gap-without-prefit': 'Reading a gap after the intervention as an effect although the synthetic control did not track the unit beforehand',
    'donors-assumed-clean': 'Assuming the comparison units were untouched by the intervention without checking',
    'fit-excludes-coincidence': 'Thinking a close pre-period fit and clean placebo runs rule out a second event at the same time',
    'weights-are-regression': 'Treating the donor weights as free regression coefficients, so that the stand-in can leave the range of the donors',
  },

  setup({ E }) {
    const S = E.summary;
    const T = 181, PRE = 166, EFFECT = 12;
    const names = ['Instagram', 'TikTok', 'LinkedIn', 'Pinterest', 'Reddit'];
    // Simulated daily search interest. Two shared slow-moving factors, a weekly rhythm, and noise.
    // Without the intervention the target is a fixed mix of the first three donors.
    const build = seed => {
      const r = new E.RNG(seed), f1 = [], f2 = [];
      let a = 0, b = 0;
      for (let t = 0; t < T; t++) { a = 0.95 * a + r.normal(0, 1); b = 0.9 * b + r.normal(0, 1); f1.push(a); f2.push(b); }
      const spec = [[62, 2.0, 0.5], [48, 0.6, 1.8], [30, 1.2, -0.8], [40, -0.5, 1.0], [25, 0.3, 0.3]];
      const donors = spec.map(([lv, l1, l2]) => f1.map((v, t) => lv + l1 * v + l2 * f2[t] + 3 * Math.sin((2 * Math.PI * t) / 7) * (lv / 50) + r.normal(0, 1.2)));
      const wTrue = [0.55, 0.3, 0.15, 0, 0];
      const y0 = f1.map((_, t) => donors.reduce((s, d, j) => s + wTrue[j] * d[t], 0) + r.normal(0, 1.2));
      return { donors, treated: y0.map((v, t) => v + (t >= PRE ? EFFECT : 0)) };
    };
    const d = build('c22-7');
    const rms = g => Math.sqrt(S.mean(g.map(v => v * v)));
    const cache = new Map();
    const fit = mask => {
      if (!cache.has(mask)) {
        const idx = [0, 1, 2, 3, 4].filter(j => (mask >> j) & 1);
        if (!idx.length) cache.set(mask, null);
        else {
          const s = E.causal.syntheticControl(d.treated, idx.map(j => d.donors[j]), PRE);
          cache.set(mask, { idx, weights: s.weights, synthetic: s.synthetic, gap: s.gap, preRmse: s.preRmse, effect: s.effect, preGap: S.mean(s.gap.slice(0, PRE)) });
        }
      }
      return cache.get(mask);
    };
    const full = fit(31), noTop = fit(30), low = fit(28);
    // Simpler comparisons over the pre-period.
    const pre = xs => xs.slice(0, PRE);
    const singleRmse = d.donors.map(dn => rms(pre(dn).map((v, t) => d.treated[t] - v)));
    const bestSingle = S.argmin(singleRmse);
    const avg = d.treated.map((_, t) => S.mean(d.donors.map(dn => dn[t])));
    const avgRmse = rms(pre(avg).map((v, t) => d.treated[t] - v));
    // Unconstrained regression on the same donors (no intercept), for comparison.
    const ols = E.fit.ols(pre(d.treated).map((_, t) => d.donors.map(dn => dn[t])), pre(d.treated));
    const olsRmse = rms(ols.residuals), olsSum = S.sum(ols.beta);
    // Placebo in space: pretend each donor was treated, build it from the other donors.
    const ratio = s => rms(s.gap.slice(PRE)) / s.preRmse;
    const placebos = d.donors.map((dn, j) => {
      const s = E.causal.syntheticControl(dn, d.donors.filter((_, k) => k !== j), PRE);
      return { name: names[j], gap: s.gap, preRmse: s.preRmse, effect: s.effect, ratio: ratio(s) };
    });
    const treatedRatio = rms(full.gap.slice(PRE)) / full.preRmse;
    const rank = 1 + placebos.filter(p => p.ratio >= treatedRatio).length;
    const placeboP = rank / (placebos.length + 1);
    const maxPlaceboRatio = Math.max(...placebos.map(p => p.ratio));
    const maxAbsPlacebo = placebos[S.argmax(placebos.map(p => Math.abs(p.effect)))];
    // A few more simulated worlds, so that the headline does not rest on one draw.
    const worlds = [];
    for (let s = 0; s < 8; s++) { const w = build(`c22-w${s}`); worlds.push(E.causal.syntheticControl(w.treated, w.donors, PRE).effect); }
    // A donor that the intervention also touched: the heaviest donor rises by `spill` from the same day.
    const spill = 8, heavy = S.argmax(full.weights);
    const dirty = d.donors.map((dn, j) => (j === heavy ? dn.map((v, t) => v + (t >= PRE ? spill : 0)) : dn));
    const contam = E.causal.syntheticControl(d.treated, dirty, PRE);
    const spillCase = { spill, donor: names[heavy], w: S.round(full.weights[heavy], 2), clean: S.round(full.effect, 1), engine: contam.effect };
    spillCase.answer = spillCase.clean - spillCase.w * spill;
    // Worked arithmetic for one day (inputs chosen by hand).
    const day = (w, v, obs) => { const synth = w.reduce((s, wj, j) => s + wj * v[j], 0); return { w, v, obs, synth, gap: obs - synth }; };
    const ex = day([0.6, 0.3, 0.1], [60, 50, 30], 68), pr = day([0.5, 0.4, 0.1], [70, 40, 20], 61);
    const days = Array.from({ length: T }, (_, t) => t);
    const levels = d.donors.map(dn => S.mean(pre(dn)));
    return {
      T, PRE, POST: T - PRE, EFFECT, names, days, treated: d.treated, donors: d.donors, fit, full, noTop, low,
      singleRmse, bestSingle, avgRmse, olsRmse, olsSum, placebos, treatedRatio, rank, placeboP, maxPlaceboRatio, maxAbsPlacebo,
      worldsMean: S.mean(worlds), worldsMin: S.min(worlds), worldsMax: S.max(worlds), nWorlds: worlds.length,
      ex, pr, spillCase, levels, treatedLevel: S.mean(pre(d.treated)), wSum: S.sum(full.weights), wMin: S.min(full.weights),
    };
  },

  claims: [
    c => c.POST === 15 && c.donors.length === 5,
    c => Math.abs(c.wSum - 1) < 1e-9 && c.wMin >= 0,
    c => Math.abs(c.full.effect - c.EFFECT) < 0.5 && c.full.preRmse < 1.5,
    c => c.full.preRmse < c.singleRmse[c.bestSingle] / 3 && c.full.preRmse < c.avgRmse / 3,
    c => c.olsRmse <= c.full.preRmse + 1e-9 && c.full.preRmse - c.olsRmse < 0.1,
    c => c.names[c.bestSingle] === 'TikTok',
    c => c.levels[0] > c.treatedLevel && c.levels.slice(1).every(v => v < c.treatedLevel),   // only Instagram runs above the target
    c => c.noTop.preRmse > 4 && c.noTop.effect - c.EFFECT > 3 && c.noTop.preGap > 3,
    c => Math.abs(c.noTop.weights[0] - 1) < 1e-6,                                             // everything on the highest remaining donor
    c => c.low.preRmse > 10 && c.low.effect - c.EFFECT > 5,
    c => [...Array(32).keys()].filter(m => m && !(m & 1)).every(m => c.fit(m).preRmse > 4),   // no pool without Instagram fits
    c => c.rank === 1 && Math.abs(c.placeboP - 1 / 6) < 1e-12,
    c => c.treatedRatio > 3 * c.maxPlaceboRatio,
    c => c.maxAbsPlacebo.name === 'Instagram' && c.maxAbsPlacebo.preRmse > 5 * c.full.preRmse,
    c => Math.abs(c.worldsMean - c.EFFECT) < 0.5 && c.worldsMin > c.EFFECT - 1.5 && c.worldsMax < c.EFFECT + 1.5,
    c => Math.abs(c.ex.synth - 54) < 1e-9 && Math.abs(c.ex.gap - 14) < 1e-9,
    c => Math.abs(c.pr.synth - 53) < 1e-9 && Math.abs(c.pr.gap - 8) < 1e-9,
    c => c.spillCase.donor === 'Instagram' && c.spillCase.w > 0.4,
    c => Math.abs(c.spillCase.answer - c.spillCase.engine) < 0.1 && c.spillCase.engine < c.EFFECT - 3,   // a touched donor hides part of the effect
  ],

  steps: [
    {
      kind: 'read', phase: 'hook',
      title: 'One treated unit and no control group',
      body: c => md`
On one particular day, the owner of a social platform posts a message that makes headlines. Did it change how often people search for the platform?

You have daily search interest for the platform for ${c.T} days: ${c.PRE} before the post and ${c.POST} after. There is exactly **one treated unit**. You cannot randomise, and you cannot average over many treated units.

What you need is the **counterfactual**: the platform's search interest over those ${c.POST} days had the post not happened. The effect is then observed minus counterfactual.

You also have the same series for ${c.donors.length} other platforms that the post did not affect: the **donor pool**.

The series here are **simulated** to resemble the search-interest example in Molak's chapter 11 (the names are borrowed, the numbers are not real). The true effect built in is a rise of **${c.EFFECT}** points from day ${c.PRE} on.`,
    },
    {
      kind: 'predict', phase: 'hook',
      title: 'Which stand-in?',
      body: c => md`
A platform received an intervention on day ${c.PRE} of ${c.T}. ${c.donors.length} other platforms did not. You need a stand-in that shows what the target platform would have done without the intervention.

Which of these would you trust most?`,
      options: [
        { text: 'A weighted average of the donors, with weights chosen so that it tracks the target as closely as possible before the intervention', correct: true, why: md`It uses the long pre-period to learn which mix of donors behaves like the target.` },
        { text: 'The single donor that looks most like the target', why: md`One donor rarely matches both the level and the ups and downs of the target.` },
        { text: 'The plain average of all donors', why: md`Equal weights treat a platform that moves with the target the same as one that does not.` },
      ],
      reveal: c => md`
Measure each candidate by its typical miss over the ${c.PRE} pre-period days (root mean squared error, RMSE):

- closest single donor (${c.names[c.bestSingle]}): ${fmt(c.singleRmse[c.bestSingle], 1)}
- plain average of the five donors: ${fmt(c.avgRmse, 1)}
- best weighted average: **${fmt(c.full.preRmse, 1)}**

That weighted average is the **synthetic control**. Next you will build one and see what its quality depends on.`,
    },
    {
      kind: 'interact', phase: 'explore', id: 'choose-donor-pool',
      title: 'Choose the donor pool',
      body: c => md`
A **synthetic control** is a weighted average of untreated units (donors). The weights are non-negative, sum to 1, and are chosen to track the treated unit **before** the intervention.

Simulated daily search interest for a platform over ${c.T} days, with an intervention on day ${c.PRE}. The solid line is the target, the dashed line its synthetic control, and the shaded curve at the bottom is the gap between them. The shaded band is the period after the intervention.

The pool starts without Instagram. **Change the pool until the pre-period RMSE (the typical miss before the intervention) is below 1.5**, then read the estimated effect.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          controls: c.names.map((nm, j) => ({ id: `d${j}`, label: nm, type: 'toggle', value: j !== 0 })),
          height: 340, directLabels: false,
          view: s => {
            const mask = c.names.reduce((m, _, j) => m | (s[`d${j}`] ? 1 << j : 0), 0), f = c.fit(mask);
            const base = {
              x: [0, c.T - 1], y: [-12, 95], xLabel: 'day', yLabel: 'search interest',
              vlines: [{ x: c.PRE, label: 'intervention', dash: true, anchor: 'end' }], hlines: [{ y: 0 }],
              bands: [{ x1: c.PRE, x2: c.T - 1, color: 2, opacity: 0.1 }],
              texts: [{ x: c.PRE / 2, y: 89, text: 'before: weights are fitted here', anchor: 'middle' }],
            };
            if (!f) return { ...base, curves: [{ x: c.days, y: c.treated, color: 0, label: 'target (observed)' }], readout: md`Select at least one donor.`, out: { preRmse: Infinity, effect: NaN, hasTop: false } };
            return {
              ...base,
              curves: [
                { x: c.days, y: c.treated, color: 0, label: 'target (observed)' },
                { x: c.days, y: f.synthetic, color: 1, dash: true, label: 'synthetic control' },
                { x: c.days, y: f.gap, color: 2, area: true, label: 'gap: observed minus synthetic' },
              ],
              readout: md`Weights: ${f.idx.map((j, k) => `${c.names[j]} ${fmt(f.weights[k], 2)}`).join(', ')}. Pre-period RMSE **${fmt(f.preRmse, 2)}**. Mean gap before the intervention ${(Math.abs(f.preGap) < 0.05 ? 0 : f.preGap).toFixed(1)}, after it **${fmt(f.effect, 1)}** (true effect ${c.EFFECT}).`,
              out: { preRmse: f.preRmse, effect: f.effect, hasTop: !!s.d0 },
            };
          },
        },
      }),
      check: (c, w) => (w.preRmse < 1.5 ? true : { ok: false, msg: !w.hasTop ? md`Pre-period RMSE is ${fmt(w.preRmse, 1)}. Look at the dashed line: it runs below the target the whole time. Every donor in this pool sits lower than the target, and a weighted average cannot climb above its highest member.` : md`Pre-period RMSE is ${fmt(w.preRmse, 1)}. Give the fit more donors to mix.` }),
      solution: () => ({ d0: true }),
      hints: [md`The synthetic control can only lie between the lowest and the highest donor in the pool. Which platform is missing from the top?`, md`Add Instagram.`],
      feedback: {
        right: (c, w) => md`
Pre-period RMSE ${fmt(w.preRmse, 2)}, estimated effect **${fmt(w.effect, 1)}** against a true ${c.EFFECT}.

Without Instagram the best the method could do was to put all the weight on ${c.names[1]}, with an RMSE of ${fmt(c.noTop.preRmse, 1)} and an "effect" of ${fmt(c.noTop.effect, 1)}. The gap was already ${fmt(c.noTop.preGap, 1)} on average **before** the intervention, so much of the excess was never an effect. A usable pool needs donors on both sides of the target.`,
        wrong: md`Not yet.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'The synthetic control and the gap',
      body: c => md`
On day $t$, write $\qa{Y_t}$ for the [[a:treated unit]] and $X_{j,t}$ for donor $j$. The [[b:synthetic control]] is

$$\qb{\hat Y_t} = \sum_j w_j X_{j,t}, \qquad w_j \ge 0, \quad \sum_j w_j = 1$$

The weights $w_j$ are fitted on the pre-period only, to make $\qb{\hat Y_t}$ follow $\qa{Y_t}$ there. After the intervention, $\qb{\hat Y_t}$ stands in for the counterfactual, and the [[c:gap]]

$$\qc{\text{gap}_t} = \qa{Y_t} - \qb{\hat Y_t}$$

is that day's effect estimate. The average gap after the intervention is the overall estimate: ${fmt(c.full.effect, 1)} here, for a true ${c.EFFECT}.

Two things carry the argument, and the data can check only the first:

- the mix tracked the unit before (**pre-period fit**), and
- the donors were **not affected** by the intervention, and nothing else hit the treated unit that day.`,
    },
    {
      kind: 'read', phase: 'name',
      title: 'In code',
      body: md`
Molak fits the same model with CausalPy. The formula names the target and the donors, and the leading \`0\` removes the intercept, so the prediction is purely a mix of donors.

Instead of solving a constrained optimisation, this version is Bayesian: the weights get a prior under which they are non-negative and sum to 1, and the result is a posterior for the weights and for the gap. The constraint, the pre-period check and the caveats are the same.`,
      widget: () => ({ type: 'code', params: { file: 'c22-synthetic-control-causalpy.py', start: 1, highlight: [9, 15], caption: 'CausalPy, after Molak chapter 11 (simplified)' } }),
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example: one day by hand',
      body: c => md`
A synthetic control uses three donors with weights ${c.ex.w.join(', ')}. Before the intervention it followed the treated unit closely. On a day after the intervention, the donors stand at ${c.ex.v.join(', ')} (in the same order) and the treated unit at ${c.ex.obs}. Estimate the effect on that day.`,
      lines: [
        c => md`Synthetic value: $${c.ex.w.map((w, j) => `${w} \\times ${c.ex.v[j]}`).join(' + ')} = ${fmt(c.ex.synth, 0)}$. This is the estimate of where the treated unit would stand without the intervention.`,
        c => md`Gap: observed minus synthetic, $${c.ex.obs} - ${fmt(c.ex.synth, 0)} = ${fmt(c.ex.gap, 0)}$.`,
        md`That is the effect estimate for this one day. Repeat for every day after the intervention and average the gaps for the overall estimate.`,
        c => md`Check the range: the synthetic value ${fmt(c.ex.synth, 0)} lies between the lowest donor (${Math.min(...c.ex.v)}) and the highest (${Math.max(...c.ex.v)}), as any average with such weights must.`,
      ],
      ask: md`What justifies reading the weighted donor average as the treated unit's path without the intervention?`,
      options: [
        { text: 'The mix followed the treated unit before the intervention, and the donors were not touched by it, so if their relationship is stable the mix keeps showing the untreated path', correct: true, why: md`Both parts are needed. The first can be checked in the pre-period. The second, and the stability, are assumptions about the world.` },
        { text: 'The weights are non-negative and sum to 1', misconception: 'weights-are-regression', why: md`The constraints keep the stand-in inside the range of the donors. They say nothing about whether the donors are a fair comparison.` },
        { text: 'The donors are a control group, as in a randomised experiment', misconception: 'donors-assumed-clean', why: md`Nothing was randomised. The donors are whatever untreated units exist, and their suitability has to be argued and checked.` },
      ],
    },
    {
      kind: 'numeric', phase: 'practice', id: 'gap-one-day', support: true,
      title: 'Your turn: one day',
      body: c => md`
A synthetic control uses three donors with weights ${c.pr.w.join(', ')}:

$$\text{synthetic} = \sum_j w_j \times \text{donor}_j, \qquad \text{gap} = \text{observed} - \text{synthetic}$$

On a day after the intervention, the donors stand at ${c.pr.v.join(', ')} (in the same order) and the treated unit stands at ${c.pr.obs}.

What is the estimated effect on that day?`,
      answer: c => ({ value: c.pr.gap, tol: 0.05 }),
      hints: [c => md`Synthetic value: $${c.pr.w.map((w, j) => `${w} \\times ${c.pr.v[j]}`).join(' + ')}$.`, c => md`That is ${fmt(c.pr.synth, 0)}. Subtract it from ${c.pr.obs}.`],
      feedback: {
        right: c => md`Synthetic: $${c.pr.w.map((w, j) => `${w} \\times ${c.pr.v[j]}`).join(' + ')} = ${fmt(c.pr.synth, 0)}$. Gap: $${c.pr.obs} - ${fmt(c.pr.synth, 0)} = ${fmt(c.pr.gap, 0)}$.`,
        wrong: c => md`First the weighted average of the donors, ${fmt(c.pr.synth, 0)}, then observed minus that: $${c.pr.obs} - ${fmt(c.pr.synth, 0)} = ${fmt(c.pr.gap, 0)}$.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'why-constraints',
      body: c => md`
In a synthetic control the donor weights must be **non-negative** and **sum to 1**.

In one simulated example with five donors, dropping those rules and running an ordinary regression of the target on the donors fits the pre-period at least as well (RMSE ${fmt(c.olsRmse, 2)} against ${fmt(c.full.preRmse, 2)}). So the rules are not there to improve the fit.

What are they for?`,
      options: [
        { text: 'They keep the synthetic unit inside the range of the donors: on every day it lies between the lowest and the highest donor', correct: true, why: md`A weighted average with such weights can only **interpolate**. A regression with free coefficients can combine donors into something none of them resembles, and with many donors and few days it can fit pre-period noise. The price: if the target lies outside the donors' range, no weights can reach it.` },
        { text: 'They make the weights easier to compute', misconception: 'slip', why: md`The constrained problem is harder, not easier. Ordinary regression has a closed-form solution.` },
        { text: 'They guarantee that the donors were not affected by the intervention', misconception: 'donors-assumed-clean', why: md`Nothing in the fitting can guarantee that. It is an assumption about the world that you have to defend.` },
      ],
      hints: [md`Think about what a weighted average with weights between 0 and 1 can and cannot produce from a set of numbers.`],
    },
    {
      kind: 'choice', phase: 'practice', id: 'poor-pre-fit',
      body: c => md`
An analyst builds a synthetic control for a platform's daily search interest from three donors that all have much lower search interest than the target.

The synthetic control misses the target by ${fmt(c.low.preRmse, 1)} points on a typical **pre-intervention** day (RMSE). After the intervention the average gap is ${fmt(c.low.effect, 1)} points, and the analyst reports that as the effect.

What should you make of it?`,
      options: [
        { text: 'Not much: the stand-in did not reproduce the target even before the intervention, so the later gap is not evidence about the intervention', correct: true, why: c => md`The pre-period is the only place where the synthetic control can be checked against reality. If it fails there, the gap afterwards mixes the effect with a mismatch that was there all along. In the simulation behind these numbers the true effect is ${c.EFFECT}.` },
        { text: 'The effect is real and large, because the gap after the intervention is large', misconception: 'gap-without-prefit', why: md`A large gap means little unless the gap was near zero before. Here it was not.` },
        { text: 'Subtract the pre-period RMSE from the gap to get the effect', misconception: 'gap-without-prefit', why: md`RMSE is an unsigned typical miss, not an offset you can subtract. And a pool that cannot track the level may not track the movements either.` },
      ],
      hints: [md`What is the one check you can run on a counterfactual prediction?`],
    },
    {
      kind: 'predict', phase: 'practice',
      title: 'How large a gap arises by chance?',
      body: c => md`
A synthetic control built from five donors gives an average gap of ${fmt(c.full.effect, 1)} after the intervention. There is one treated unit, so the usual standard error is not available.

Try this instead. Take a donor, say Pinterest, which received **no** intervention. Pretend it was treated on the same day and build a synthetic Pinterest from the other four donors.

What do you expect its gap after that day to be?`,
      options: [
        { text: 'Somewhere near zero, but not exactly zero', correct: true, why: md`Nothing happened to it, so any gap is the method's own noise. That noise is what you want to measure.` },
        { text: 'Exactly zero, since nothing happened to it', why: md`The synthetic control is an imperfect prediction. It misses even when nothing happens.` },
        { text: 'About the same as the gap for the treated platform', why: md`That would be the result if the treated platform's gap were also just noise. Finding out whether it is, is the point of the exercise.` },
      ],
      reveal: c => md`
This is a **placebo in space**: run the identical procedure on each unit that was not treated. The collection of placebo gaps shows how large a gap the method produces when there is no effect.

One complication. A donor that the others cannot reproduce gets a large gap for that reason alone. ${c.maxAbsPlacebo.name}, the highest series, has a placebo gap of ${fmt(c.maxAbsPlacebo.effect, 1)}, but its pre-period RMSE is ${fmt(c.maxAbsPlacebo.preRmse, 1)}. So units are compared on a **ratio**: RMSE of the gap after the intervention, divided by RMSE before.`,
    },
    {
      kind: 'numeric', phase: 'practice', id: 'placebo-rank-p',
      title: 'A p-value from placebos',
      body: c => md`
Simulated search interest: one platform received an intervention on day ${c.PRE}, five donors did not. Each line is the gap (observed minus synthetic) for one unit: the treated platform, and each donor treated as a placebo and rebuilt from the other four.

Ratio of the gap's RMSE after the intervention to its RMSE before: treated platform **${fmt(c.treatedRatio, 1)}**; placebos ${c.placebos.map(p => `${p.name} ${fmt(p.ratio, 1)}`).join(', ')}.

Suppose the intervention did nothing and the treated platform was no different from the donors. Then its ratio would be equally likely to take any rank among the six. What is the probability that it ranks first, as it does here?`,
      widget: c => ({
        type: 'fnplot',
        params: {
          height: 300, directLabels: false,
          view: () => ({
            x: [0, c.T - 1], y: [-32, 32], xLabel: 'day', yLabel: 'gap: observed minus synthetic',
            curves: [
              ...c.placebos.map((p, j) => ({ x: c.days, y: p.gap, color: 'var(--muted)', ...(j === 0 ? { label: 'placebos (the five donors)' } : {}) })),
              { x: c.days, y: c.full.gap, color: 0, width: 2.5, label: 'treated platform' },
            ],
            vlines: [{ x: c.PRE, label: 'intervention', dash: true, anchor: 'end' }], hlines: [{ y: 0 }],
            bands: [{ x1: c.PRE, x2: c.T - 1, color: 2, opacity: 0.1 }],
          }),
        },
      }),
      answer: c => ({ value: c.placeboP, tol: 0.006 }),
      digits: 3,
      hints: [md`Six units, each equally likely to have the largest ratio.`],
      feedback: {
        right: c => md`$1/6 \approx ${fmt(c.placeboP, 3)}$. This is a permutation-style p-value: the share of units with a ratio at least as large as the treated one, computed as if the treated unit were exchangeable with the donors. With five donors it can never be smaller than 1/6, however large the effect, which is one reason for the rule of thumb of 5 to 25 donors that Molak quotes. The ratio itself (${fmt(c.treatedRatio, 1)} against at most ${fmt(c.maxPlaceboRatio, 1)} for a placebo) tells you more here than the p-value does.`,
        wrong: c => md`One of six equally likely ranks: $1/6 \approx ${fmt(c.placeboP, 3)}$.`,
      },
    },
    {
      kind: 'numeric', phase: 'practice', id: 'touched-donor',
      title: 'A donor that was not left alone',
      body: c => md`
A synthetic control for a platform's search interest puts a weight of **${fmt(c.spillCase.w, 2)}** on the donor ${c.spillCase.donor}. The average gap after the intervention is **${fmt(c.spillCase.clean, 1)}** points.

Now suppose the intervention also touched that donor: from the same day on, people look for an alternative platform, and search interest for ${c.spillCase.donor} runs **${c.spillCase.spill} points higher** than it otherwise would have. The weights were fitted before the intervention, so they do not change.

What average gap does the method report in that case?`,
      answer: c => ({ value: c.spillCase.answer, tol: 0.15 }),
      digits: 1,
      hints: [c => md`The synthetic control is a weighted sum. If one donor rises by ${c.spillCase.spill}, by how much does the sum rise?`, c => md`The synthetic control rises by $${fmt(c.spillCase.w, 2)} \times ${c.spillCase.spill}$ on every day after the intervention. The gap shrinks by the same amount.`],
      feedback: {
        right: c => md`The synthetic control rises by $${fmt(c.spillCase.w, 2)} \times ${c.spillCase.spill} = ${fmt(c.spillCase.w * c.spillCase.spill, 1)}$, so the gap falls to about ${fmt(c.spillCase.answer, 1)}. Rerunning the simulation with the touched donor gives ${fmt(c.spillCase.engine, 1)}, against a true effect of ${c.EFFECT}. The pre-period fit is unchanged and looks as good as before: nothing in the data flags the problem. That donors are free of the intervention has to be argued from knowledge of the setting.`,
        wrong: c => md`The synthetic control rises by weight times the donor's rise, $${fmt(c.spillCase.w, 2)} \times ${c.spillCase.spill} = ${fmt(c.spillCase.w * c.spillCase.spill, 1)}$. Subtract that from ${fmt(c.spillCase.clean, 1)}.`,
      },
    },
    {
      kind: 'choice', phase: 'transfer', id: 'congestion-charge',
      title: 'A city and a congestion charge',
      body: md`
A city introduces a congestion charge on 1 March. An analyst builds a synthetic control for its weekly car traffic from twelve other cities, none of them nearby. It tracks the city closely for three years before the charge. Afterwards traffic runs well below the synthetic control, and no placebo city shows a gap nearly as large.

Which explanation does this analysis still **not** rule out?`,
      options: [
        { text: 'A new metro line opened in the same city in the same month', correct: true, why: md`The method attributes everything that changes for the treated unit at that time, and not for the donors, to the intervention. A second event with the same timing is indistinguishable from it. Only knowledge of what else happened can separate them.` },
        { text: 'A national rise in fuel prices that spring', misconception: 'fit-excludes-coincidence', why: md`A shared shock moves the donor cities as well, and so the synthetic control. That is exactly what the method removes.` },
        { text: 'Ordinary week-to-week noise in traffic counts', misconception: 'refutation-is-proof', why: md`The placebo runs measure how large a gap noise produces. They do not make noise impossible, but they do address it.` },
        { text: 'The city always having had more traffic than most of the donor cities', misconception: 'gap-without-prefit', why: md`A difference in level is what the weights handle. The close fit over three years shows the mix reproduced the city, level included.` },
      ],
      hints: [md`Which kind of event would move the treated city but leave every donor city untouched?`],
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-synthetic-control',
      title: 'From memory',
      body: md`Without looking back: how is a synthetic control built, how is the effect read from it, and what must hold before you believe that effect?`,
      model: md`
A synthetic control is a weighted average of untreated donor units, with non-negative weights that sum to 1, fitted so that it tracks the treated unit before the intervention. The effect estimate is the gap between the observed series and the synthetic one after the intervention.

It is only as good as its pre-period fit, which the data can check, and as the assumptions the data cannot check: the donors were not affected by the intervention, their relationship to the treated unit stayed stable, and nothing else happened to the treated unit at the same time. Placebo runs on the donors show how large a gap arises with no intervention.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: c => md`
- **Setting:** one treated unit, a few untreated donors, a long series before the intervention.
- **Build:** a weighted average of donors that tracks the treated unit in the pre-period. Weights are non-negative and sum to 1, so the stand-in stays inside the donors' range.
- **Read:** the effect is the gap between observed and synthetic afterwards. Here: ${fmt(c.full.effect, 1)} for a true ${c.EFFECT}, and between ${fmt(c.worldsMin, 1)} and ${fmt(c.worldsMax, 1)} in ${c.nWorlds} further simulated worlds.
- **Check:** the pre-period fit. A pool with every donor on one side of the target cannot fit, and its gap is not an effect. Placebo runs on the donors show how large a gap appears with no intervention.
- **Assume:** donors are unaffected by the intervention (a touched donor with weight ${fmt(c.spillCase.w, 2)} cut the estimate to ${fmt(c.spillCase.engine, 1)}), and nothing else hit the treated unit at the same time.

This closes the estimation part of the track. So far the causal graph was always given. Next: where graphs come from.`,
    },
  ],
};
