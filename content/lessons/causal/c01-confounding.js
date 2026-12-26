import { md, fmt, pct } from '../../../app/runtime/md.js';

export default {
  id: 'c01-confounding',
  title: 'Confounding and Simpson’s paradox',
  track: 'causal',
  minutes: 13,
  question: 'Two things rise and fall together in your data. When does that tell you what would happen if you changed one of them, and how can the same table point in two opposite directions?',
  summary: 'Recognise a common cause behind a spurious association, and explain why the same table can support opposite conclusions depending on the causal story.',
  prereqs: ['f11-correlation'],
  sources: [{ book: 'molak', chapter: 1 }, { note: '01 - Causality - Hey, We Have Machine Learning, So Why Even Bother' }],
  misconceptions: {
    'bigger-r-is-causal': 'Taking the larger of two correlations for the causal one',
    'simpson-is-noise': 'Putting a reversal between pooled and split tables down to small samples',
    'simpson-is-interaction': 'Reading a Simpson reversal as the treatment working differently in the subgroups',
    'pooled-uses-all-data': 'Trusting the pooled comparison because it uses all the data at once',
  },

  setup({ E }) {
    const S = E.summary;
    // --- Ice cream and accidents: temperature drives both, ice cream does nothing. ---
    const ice = E.scm.linearScm(
      { ICE: { TMP: 10 }, ACC: { TMP: 0.4 } },
      { order: ['TMP', 'ICE', 'ACC'], sd: { TMP: 5, ICE: 40, ACC: 1.5 }, intercept: { TMP: 20 } },
    );
    const nDays = 1095;
    const d = ice.simulate(nDays, 'c01-ice');
    const rIceAcc = S.cor(d.ICE, d.ACC), rTmpAcc = S.cor(d.TMP, d.ACC);
    const trueIceEffect = ice.totalEffect('ICE', 'ACC');
    // Forcing ice cream sales to two very different values, same days otherwise.
    const banned = ice.simulate(nDays, 'c01-ice', { do: { ICE: 0 } }), flooded = ice.simulate(nDays, 'c01-ice', { do: { ICE: 400 } });
    const doDiff = S.mean(flooded.ACC) - S.mean(banned.ACC);
    const halfWidth = 1.5;
    const inBand = t => d.TMP.map((v, i) => (Math.abs(v - t) <= halfWidth ? i : -1)).filter(i => i >= 0);
    const rIn = idx => S.cor(idx.map(i => d.ICE[i]), idx.map(i => d.ACC[i]));
    const band20 = inBand(20);
    const rBand20 = rIn(band20);
    const temps = Array.from({ length: 13 }, (_, i) => 14 + i);
    const rBands = temps.map(t => rIn(inBand(t)));
    // The scatter, with or without the temperature window (used by the explore step and the naming step).
    const scatter = (band, t) => {
      const idx = inBand(t), inSet = new Set(idx);
      const xs = idx.map(i => d.ICE[i]), ys = idx.map(i => d.ACC[i]);
      const rest = d.ICE.map((_, i) => i).filter(i => !inSet.has(i));
      const r = xs.length > 2 ? S.cor(xs, ys) : 0;
      const base = { x: [0, 420], y: [0, 16], xLabel: 'ice creams sold that day', yLabel: 'accidents that day' };
      if (!band) return { ...base, points: [{ xs: d.ICE, ys: d.ACC, color: 1, r: 2.4, opacity: 0.6, label: 'all days' }], readout: md`All ${nDays} days: $r = ${fmt(rIceAcc, 2)}$.`, out: { rBand: null } };
      return {
        ...base,
        points: [
          { xs: rest.map(i => d.ICE[i]), ys: rest.map(i => d.ACC[i]), color: 1, r: 2, opacity: 0.4, label: 'all other days' },
          { xs, ys, color: 0, r: 3, label: `days between ${t - halfWidth} and ${t + halfWidth} °C` },
        ],
        readout: md`**${xs.length} days** between ${t - halfWidth} and ${t + halfWidth} °C. Among them the correlation between sales and accidents is **$r = ${fmt(r, 2)}$**. Across all days it is ${fmt(rIceAcc, 2)}.`,
        out: { rBand: r, nBand: xs.length },
      };
    };

    // --- Simpson's paradox: two drugs, blood clots, split by sex (the book's table, whole numbers). ---
    const T = {
      A: { women: { clots: 24, n: 80 }, men: { clots: 3, n: 42 } },
      B: { women: { clots: 17, n: 42 }, men: { clots: 6, n: 80 } },
    };
    for (const k of ['A', 'B']) T[k].all = { clots: T[k].women.clots + T[k].men.clots, n: T[k].women.n + T[k].men.n };
    const rate = (k, g) => T[k][g].clots / T[k][g].n;
    const nAll = T.A.all.n + T.B.all.n, nDrug = T.A.all.n;
    const shareWomenA = T.A.women.n / T.A.all.n, shareWomenB = T.B.women.n / T.B.all.n;
    // Pooled clot rate of a drug if it were given to w women and nDrug - w men, at its own within-sex rates.
    const mixRate = (k, w) => (w * rate(k, 'women') + (nDrug - w) * rate(k, 'men')) / nDrug;
    const sameMixA = mixRate('A', T.B.women.n);
    const ws = Array.from({ length: nDrug + 1 }, (_, w) => w);
    const wCross = S.max(ws.filter(w => mixRate('A', w) < rate('B', 'all')));
    const aBelowBAtEveryMix = ws.every(w => mixRate('A', w) < mixRate('B', w));
    const iconGroups = (k, w) => {
      const cw = Math.round(w * rate(k, 'women')), cm = Math.round((nDrug - w) * rate(k, 'men'));
      return [
        { label: 'women, clot', count: cw, color: 0, shape: 'square' },
        { label: 'women, no clot', count: w - cw, color: 0, shape: 'ring' },
        { label: 'men, clot', count: cm, color: 1, shape: 'square' },
        { label: 'men, no clot', count: nDrug - w - cm, color: 1, shape: 'ring' },
      ];
    };
    const iconsReal = ['A', 'B'].map(k => iconGroups(k, T[k].women.n).map(g => g.count));
    // The second story: the grouping variable comes AFTER the drug (the drug changes it), so the pooled table is the total effect.
    const effectStory2 = rate('A', 'all') - rate('B', 'all');
    const u = { noise: rng => rng.uniform() };
    const pY = (t, g) => rate(t ? 'A' : 'B', g ? 'women' : 'men');
    const story2 = E.scm.scm({
      T: { ...u, f: (_, e) => (e < T.A.all.n / nAll ? 1 : 0) },
      G: { ...u, parents: ['T'], f: (v, e) => (e < (v.T ? shareWomenA : shareWomenB) ? 1 : 0) },
      Y: { ...u, parents: ['T', 'G'], f: (v, e) => (e < pY(v.T, v.G) ? 1 : 0) },
    });
    const sim2 = story2.ate('T', 'Y', 1, 0, 30000, 'c01-s2');

    // --- The same reversal with a slope: exercise and cholesterol in three age groups (simulated). ---
    const groups = ['thirties', 'fifties', 'seventies'];
    const bEx = -5;
    const chol = E.scm.scm({
      AGE: { f: (_, e) => e, noise: rng => rng.int(3) },
      EX: { parents: ['AGE'], f: (v, e) => 2 + 2 * v.AGE + e, noise: rng => rng.normal(0, 0.8) },
      CHOL: { parents: ['AGE', 'EX'], f: (v, e) => 180 + 25 * v.AGE + bEx * v.EX + e, noise: rng => rng.normal(0, 6) },
    });
    const nChol = 240;
    const cd = chol.simulate(nChol, 'c01-chol');
    const pooled = E.fit.simpleRegression(cd.EX, cd.CHOL);
    const byGroup = groups.map((label, g) => {
      const idx = cd.AGE.map((a, i) => (a === g ? i : -1)).filter(i => i >= 0);
      const xs = idx.map(i => cd.EX[i]), ys = idx.map(i => cd.CHOL[i]);
      const f = E.fit.simpleRegression(xs, ys);
      return { label, xs, ys, slope: f.slope, intercept: f.intercept, lo: S.min(xs), hi: S.max(xs), n: idx.length };
    });

    return {
      d, nDays, rIceAcc, rTmpAcc, trueIceEffect, doDiff, halfWidth, rBand20, nBand20: band20.length, maxAbsRBand: S.max(rBands.map(Math.abs)), scatter,
      T, rate, nAll, nDrug, shareWomenA, shareWomenB, mixRate, sameMixA, wCross, aBelowBAtEveryMix, iconGroups, iconsReal, effectStory2, sim2,
      groups, bEx, cd, nChol, pooled, byGroup,
    };
  },

  claims: [
    c => c.rIceAcc > 0.5 && c.rIceAcc < 0.75,                       // a strong association
    c => c.trueIceEffect === 0 && c.doDiff === 0,                   // with no causal effect at all
    c => Math.abs(c.rBand20) < 0.12 && c.nBand20 > 200,             // it mostly disappears once temperature is held nearly fixed
    c => c.maxAbsRBand < 0.2,                                          // wherever the window is put, the correlation inside it is clearly smaller
    c => c.rTmpAcc > c.rIceAcc - 0.25,                              // the causal and the spurious r are of similar size
    c => c.T.A.all.clots === 27 && c.T.A.all.n === 122 && c.T.B.all.clots === 23 && c.T.B.all.n === 122,
    c => c.rate('A', 'all') > c.rate('B', 'all'),                   // pooled: A looks worse
    c => c.rate('A', 'women') < c.rate('B', 'women') && c.rate('A', 'men') < c.rate('B', 'men'),   // within each sex: A is better
    c => c.shareWomenA > 0.6 && c.shareWomenB < 0.4 && c.rate('B', 'women') > 4 * c.rate('B', 'men'),
    c => JSON.stringify(c.iconsReal) === '[[24,56,3,39],[17,25,6,74]]',                            // the icon arrays show the table exactly
    c => Math.abs(c.mixRate('A', c.T.A.women.n) - c.rate('A', 'all')) < 1e-12,
    c => c.sameMixA < c.rate('B', 'all') - 0.03 && c.aBelowBAtEveryMix,                           // same mix: A is lower, at any mix
    c => c.wCross > c.T.B.women.n && c.wCross < c.T.A.women.n,
    c => c.effectStory2 > 0.02 && Math.abs(c.sim2 - c.effectStory2) < 0.012,                      // second story: A really is worse
    c => c.pooled.slope > 3 && c.byGroup.every(g => g.slope < -3 && g.n > 50),
  ],

  steps: [
    {
      kind: 'read', phase: 'hook',
      title: 'A suspicious correlation',
      body: c => md`
A seaside town wants fewer swimming accidents. It has three years of daily records (simulated here, ${c.nDays} days) and looks for anything that moves together with the daily number of accidents.

One variable stands out: **daily ice cream sales**. The correlation between sales and accidents is **$r = ${fmt(c.rIceAcc, 2)}$**.

That number is an **association**: on days when one is high, the other tends to be high too. It describes how the two were *seen* together.`,
    },
    {
      kind: 'predict', phase: 'hook',
      title: 'Ban the ice cream?',
      body: c => md`
Ice cream sales and swimming accidents are correlated at $r = ${fmt(c.rIceAcc, 2)}$ across ${c.nDays} days. A councillor proposes banning ice cream to make swimming safer.

If the ban went ahead, what would you expect to happen to the number of accidents?`,
      options: [
        { text: 'They would fall, roughly in proportion to the correlation', misconception: 'correlation-is-causation', why: md`A correlation describes days as they happened. It does not say what follows from changing one of the variables by force.` },
        { text: 'Nothing: accidents would carry on as before', correct: true, why: md`Ice cream is not in the chain of events that leads to an accident. Something else drives both.` },
        { text: 'They would fall a little, because part of a correlation is always causal', misconception: 'correlation-is-causation', why: md`There is no such rule. A correlation of this size can be produced with no causal effect at all, and this one is.` },
      ],
      reveal: c => md`
Hot days sell ice cream. Hot days also fill the water with swimmers, and more swimmers means more accidents. **Temperature** drives both.

The data were simulated, so the mechanism is known: the rule that produces accidents contains temperature and noise, and no ice cream. Rerunning the same ${c.nDays} days with sales forced to 0, and again with sales forced to 400, changes the mean number of accidents by exactly ${fmt(c.doDiff, 0)}.

If temperature is the whole link, it should vanish among days that are equally warm. Check that next.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'Hold the temperature still',
      body: c => md`
Each dot is one day. Across all days the cloud rises: $r = ${fmt(c.rIceAcc, 2)}$.

Switch on the temperature window: the highlighted days all lie within ${c.halfWidth} °C of the chosen temperature. Then slide the window along and watch the correlation among the highlighted days.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          height: 320,
          controls: [
            { id: 'band', label: 'only days near one temperature', type: 'toggle', value: false },
            { id: 't', label: 'temperature (°C)', min: 14, max: 26, step: 1, value: 20 },
          ],
          view: s => c.scatter(s.band, s.t),
        },
      }),
      goal: 'Switch on the temperature window and read the correlation inside it.',
      done: (c, w) => w.band === true,
      solution: () => ({ band: true, t: 20 }),
      feedback: {
        right: c => md`
Among days of nearly the same temperature the rise is mostly gone: around 20 °C the correlation is ${fmt(c.rBand20, 2)}, against ${fmt(c.rIceAcc, 2)} over all days. Wherever you put the window it is never larger than ${fmt(c.maxAbsRBand, 2)} in size.

It is not exactly zero for two reasons: each window holds a limited number of days, and temperature still varies by up to ${2 * c.halfWidth} °C inside it.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'Spurious association',
      body: c => md`
The association between sales and accidents is real in the data and absent in the mechanism. Such an association is called **spurious**.

$$\qb{r(\text{sales}, \text{accidents})} = ${fmt(c.rIceAcc, 2)}$$

$$\qa{r(\text{sales}, \text{accidents} \mid \text{near 20 °C})} = ${fmt(c.rBand20, 2)}$$

- [[b:Across all days]] the two move together, because temperature moves both.
- [[a:Among days of one temperature]] temperature cannot move anything, and the association mostly goes with it.

Comparing only units that share a value of a third variable is called **stratifying** on that variable, or **adjusting for** it. The bar "$\mid$" reads "among days with".`,
      widget: c => ({ type: 'fnplot', params: { height: 300, view: () => c.scatter(true, 20) } }),
    },
    {
      kind: 'read', phase: 'name',
      title: 'The common cause',
      body: md`
The same story as a diagram. An arrow means "is a cause of".

Temperature has an arrow into sales and an arrow into accidents. There is **no arrow** from sales to accidents: that is why forcing sales changed nothing.

A variable that causes two others is their **common cause**. When the two are a treatment and an outcome you care about, it is called a **confounder**, and the association it produces between them is **confounding**.

A causal association and a spurious one look the same in a scatter plot. Nothing in the cloud of dots marks which is which. The diagram, which comes from knowing how the data arose, does.`,
      widget: () => ({ type: 'dag', params: { graph: 'T -> S; T -> A', pos: { T: [0.5, 0.05], S: [0.1, 0.9], A: [0.9, 0.9] }, labels: { T: 'temperature', S: 'ice cream sales', A: 'accidents' }, mode: 'view', height: 220 } }),
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example: which drug is safer?',
      body: c => md`
Two drugs, A and B, treat the same disease equally well, but both can cause blood clots. Records of ${c.nAll} patients, ${c.nDrug} on each drug (switch the figure between them):

- **Drug A:** ${c.T.A.women.clots} of ${c.T.A.women.n} women had a clot, and ${c.T.A.men.clots} of ${c.T.A.men.n} men.
- **Drug B:** ${c.T.B.women.clots} of ${c.T.B.women.n} women had a clot, and ${c.T.B.men.clots} of ${c.T.B.men.n} men.

Your patient is a woman. Which drug is safer for her?`,
      widget: c => ({
        type: 'icons',
        params: {
          total: c.nDrug, cols: 20, block: 10,
          controls: [{ id: 'drug', label: 'patients on', options: ['drug A', 'drug B'], value: 'drug A' }],
          groups: s => { const k = s.drug === 'drug A' ? 'A' : 'B'; return c.iconGroups(k, c.T[k].women.n); },
          readout: s => { const k = s.drug === 'drug A' ? 'A' : 'B'; return md`**Drug ${k}:** ${c.T[k].women.n} women and ${c.T[k].men.n} men. Clot rate ${pct(c.rate(k, 'women'), 1)} among the women, ${pct(c.rate(k, 'men'), 1)} among the men, **${pct(c.rate(k, 'all'), 1)}** over all ${c.nDrug}.`; },
        },
      }),
      lines: [
        c => md`**Pool everyone.** Drug A: ${c.T.A.all.clots} clots in ${c.T.A.all.n} patients, ${pct(c.rate('A', 'all'), 1)}. Drug B: ${c.T.B.all.clots} in ${c.T.B.all.n}, ${pct(c.rate('B', 'all'), 1)}. Pooled, B looks safer.`,
        c => md`**Split by sex.** Women: A ${pct(c.rate('A', 'women'), 1)}, B ${pct(c.rate('B', 'women'), 1)}. Men: A ${pct(c.rate('A', 'men'), 1)}, B ${pct(c.rate('B', 'men'), 1)}. A is lower among women **and** among men.`,
        c => md`**Look at who got which drug.** ${c.T.A.women.n} of the ${c.nDrug} patients on A are women, but only ${c.T.B.women.n} of the ${c.nDrug} on B. And women have far more clots than men on either drug.`,
        md`**So the pooled table compares two things at once:** drug A with drug B, and mostly-women with mostly-men. Sex is a common cause of which drug was given and of clots: a confounder.`,
        md`**Stratify on the confounder.** Sex was fixed before the drug was chosen, so within one sex the patients on A and on B differ in the drug only (as far as these records go). For a woman, and for a man, **A is safer**.`,
      ],
      ask: md`A reversal between the pooled table and every subgroup is called **Simpson's paradox**. Why can drug A have the lower clot rate in both sexes and still the higher rate overall?`,
      options: [
        { text: 'A pooled rate is an average over the patients who got that drug, and A was given mostly to the high-risk group', correct: true, why: c => md`The pooled rate of A is dominated by women (${pct(c.shareWomenA, 0)} of its patients), that of B by men (${pct(1 - c.shareWomenB, 0)}). The two averages use different weights, so they can order the drugs differently from every subgroup.` },
        { text: 'The subgroups are small, so their rates are mostly noise', misconception: 'simpson-is-noise', why: md`Sampling noise is not needed. The reversal would persist with a thousand times as many patients in the same proportions: it is arithmetic, not chance.` },
        { text: 'Drug A works differently in women and in men', misconception: 'simpson-is-interaction', why: md`A is better in both sexes. A difference in how well it works would not make the pooled table point the other way; unequal group sizes do.` },
      ],
    },
    {
      kind: 'interact', phase: 'practice', id: 'same-mix', support: true,
      title: 'Compare like with like',
      body: c => md`
Drug A was given to ${c.T.A.women.n} women and ${c.T.A.men.n} men, drug B to ${c.T.B.women.n} women and ${c.T.B.men.n} men. Clot rates: A ${pct(c.rate('A', 'women'), 1)} in women and ${pct(c.rate('A', 'men'), 1)} in men, B ${pct(c.rate('B', 'women'), 1)} and ${pct(c.rate('B', 'men'), 1)}. Pooled: A ${pct(c.rate('A', 'all'), 1)}, B ${pct(c.rate('B', 'all'), 1)}.

The figure shows the ${c.nDrug} patients on drug A. The slider changes how many of them are women, keeping A's clot rate within each sex.

**Give drug A to the same mix of patients that drug B got**, and read A's pooled rate.`,
      widget: c => ({
        type: 'icons',
        params: {
          total: c.nDrug, cols: 20, block: 10,
          controls: [{ id: 'w', label: 'women among the 122 patients on drug A', min: 0, max: c.nDrug, step: 1, value: c.T.A.women.n }],
          groups: s => c.iconGroups('A', s.w),
          readout: s => md`Drug A given to **${s.w} women and ${c.nDrug - s.w} men**: expected pooled clot rate **${pct(c.mixRate('A', s.w), 1)}**. Drug B as recorded (${c.T.B.women.n} women, ${c.T.B.men.n} men): **${pct(c.rate('B', 'all'), 1)}**.`,
          out: s => ({ rateA: c.mixRate('A', s.w) }),
        },
      }),
      check: (c, w) => (w.w === c.T.B.women.n ? true : { ok: false, msg: md`Drug A is now given to ${w.w} women. Drug B was given to ${c.T.B.women.n} women and ${c.T.B.men.n} men: set the same mix.` }),
      solution: c => ({ w: c.T.B.women.n }),
      hints: [c => md`Drug B's patients were ${c.T.B.women.n} women and ${c.T.B.men.n} men. Move the slider to ${c.T.B.women.n} women.`],
      feedback: {
        right: c => md`
With the same ${c.T.B.women.n} women and ${c.T.B.men.n} men, drug A's pooled rate would be ${pct(c.sameMixA, 1)}, below drug B's ${pct(c.rate('B', 'all'), 1)}. The pooled comparison now agrees with both subgroups.

A only looked worse because it was given to more women: its pooled rate passes B's once more than ${c.wCross} of its ${c.nDrug} patients are women. The reversal was made by who got which drug, and nothing else. (The icons show whole patients, so the counts are rounded.)`,
        wrong: md`Match the number of women to drug B's.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'two-correlations',
      title: 'Two correlations',
      body: c => md`
In a simulated seaside town, temperature causes swimming accidents and ice cream sales do not. Two correlations from the same ${c.nDays} days:

- temperature and accidents: $r = ${fmt(c.rTmpAcc, 2)}$
- ice cream sales and accidents: $r = ${fmt(c.rIceAcc, 2)}$

Suppose you were handed only these two numbers, without knowing how the data were made. What could you conclude?`,
      options: [
        { text: 'The larger correlation is the causal one', misconception: 'bigger-r-is-causal', why: md`Size does not mark causation. With different noise levels the spurious correlation could easily be the larger of the two.` },
        { text: 'Both variables cause accidents, temperature a little more', misconception: 'correlation-is-causation', why: md`This reads each correlation as an effect. The ice cream correlation exists entirely because of temperature.` },
        { text: 'Neither is causal, since correlation is not causation', why: md`"Correlation is not causation" means a correlation does not *prove* causation. It does not rule it out: temperature does cause accidents here.` },
        { text: 'Nothing about which relationship is causal: both are just associations', correct: true, why: md`A causal link and a spurious one leave the same kind of trace in the data. Telling them apart takes knowledge of how the data came about, or an experiment.` },
      ],
      hints: [md`Ask what in a correlation coefficient could reveal the mechanism behind it.`],
    },
    {
      kind: 'choice', phase: 'practice', id: 'same-table-other-story',
      title: 'Same numbers, another story',
      body: c => md`
A table of clots for two drugs, split into two groups of patients. The groups are defined by blood pressure **one week after starting the drug**, and high blood pressure raises the risk of clots.

- **High blood pressure after a week:** A ${c.T.A.women.clots} of ${c.T.A.women.n}, B ${c.T.B.women.clots} of ${c.T.B.women.n}
- **Normal:** A ${c.T.A.men.clots} of ${c.T.A.men.n}, B ${c.T.B.men.clots} of ${c.T.B.men.n}

Within each group A has the lower clot rate. Pooled, A has ${c.T.A.all.clots} clots in ${c.T.A.all.n} patients and B ${c.T.B.all.clots} in ${c.T.B.all.n}. Drug A leaves ${c.T.A.women.n} of its patients with high blood pressure, drug B only ${c.T.B.women.n}.

Which comparison tells you the safer drug for a new patient?`,
      widget: () => ({ type: 'dag', params: { graph: 'D -> P; P -> C; D -> C', pos: { D: [0.1, 0.9], P: [0.5, 0.05], C: [0.9, 0.9] }, labels: { D: 'drug', P: 'blood pressure a week later', C: 'clot' }, mode: 'view', height: 210 } }),
      options: [
        { text: 'The split one: A is safer, because A is lower in both groups', misconception: 'control-for-everything', why: md`Blood pressure after a week is a *result* of the drug, not something fixed before it. Comparing patients with the same later blood pressure removes one of the ways the drug does harm.` },
        { text: 'The pooled one: B is safer', correct: true, why: c => md`Raising blood pressure is part of what drug A *does*, so its harm belongs in the comparison. In a simulation of this story, giving everyone A instead of B changes the clot rate by ${fmt(100 * c.sim2, 1)} percentage points: A is worse. The numbers are those of a table split by sex, where splitting was right. The data cannot say which table to read. The causal story does.` },
        { text: 'Whichever comparison has more patients per cell', misconception: 'pooled-uses-all-data', why: md`Cell size affects precision. It does not decide which comparison answers the causal question.` },
      ],
      hints: [md`Does the grouping variable come before the drug or after it? Could the drug have changed it?`],
    },
    {
      kind: 'choice', phase: 'transfer', id: 'exercise-cholesterol',
      title: 'The same reversal with a slope',
      body: c => md`
A simulated study of ${c.nChol} people records hours of exercise per week and cholesterol. The line fitted to everyone **rises** by ${fmt(c.pooled.slope, 1)} units per extra hour. Split by age group (thirties, fifties, seventies), the line **falls** within every group, by ${c.byGroup.map(g => fmt(-g.slope, 1)).join(', ')} units per hour.

Here the older people exercise more, and they have higher cholesterol for reasons unrelated to exercise. Age is fixed before anyone's exercise habits.

What do these data say exercise does to cholesterol?`,
      widget: c => ({
        type: 'fnplot',
        params: {
          height: 320,
          controls: [{ id: 'split', label: 'split by age group', type: 'toggle', value: false }],
          view: s => {
            const base = { x: [0, 9], y: [140, 225], xLabel: 'exercise (hours per week)', yLabel: 'cholesterol' };
            const pooledLine = { fn: x => c.pooled.intercept + c.pooled.slope * x, color: 'var(--foreground)', dash: s.split, label: `everyone: slope ${fmt(c.pooled.slope, 1)}`, width: s.split ? 1.5 : 2.5 };
            if (!s.split) return { ...base, points: [{ xs: c.cd.EX, ys: c.cd.CHOL, color: 1, r: 3.2, opacity: 0.75, label: 'one person' }], curves: [pooledLine], readout: md`Fitted to everyone, cholesterol **rises** by ${fmt(c.pooled.slope, 1)} per extra hour of exercise.` };
            return {
              ...base,
              points: c.byGroup.map((g, i) => ({ xs: g.xs, ys: g.ys, color: [1, 2, 3][i], r: 3.2, opacity: 0.75 })),
              curves: [pooledLine, ...c.byGroup.map((g, i) => ({ fn: x => g.intercept + g.slope * x, domain: [g.lo, g.hi], color: [1, 2, 3][i], width: 3, label: `${g.label}: slope ${fmt(g.slope, 1)}` }))],
              readout: md`Within every age group cholesterol **falls** with exercise (slopes ${c.byGroup.map(g => fmt(g.slope, 1)).join(', ')}).`,
            };
          },
        },
      }),
      options: [
        { text: 'Exercise lowers it: age is a common cause, so the within-age slopes are the ones to read', correct: true, why: c => md`The pooled line mostly traces age: moving right along it means moving to older people. Within one age group that cannot happen, and the slopes come out near the ${fmt(c.bEx, 0)} per hour that the simulation was built with.` },
        { text: 'Exercise raises it: the pooled line uses all the people, so it is the most reliable', misconception: 'pooled-uses-all-data', why: md`More data makes a comparison more precise, not more causal. The pooled slope is a precise answer to a different question: how cholesterol differs between people who exercise more and less, age and all.` },
        { text: 'Nothing: opposite signs show that exercise has no consistent effect', why: md`The signs do not conflict once you see what each line compares. Every within-age slope is negative.` },
        { text: 'Exercise lowers it, because splitting by any further variable always brings a comparison closer to the truth', misconception: 'control-for-everything', why: md`The conclusion is right here, the reason is not. Splitting helps for a variable that comes before the exposure and causes both. Splitting by something the exposure itself changes hides part of its effect.` },
      ],
      hints: [md`Is age a cause of exercise and of cholesterol, or a result of exercise?`, md`Switch on the split in the figure and compare what moving to the right means along each line.`],
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-confounding',
      title: 'From memory',
      body: md`Without looking back: what is a confounder, what is Simpson's paradox, and what decides whether you should read the pooled table or the split one?`,
      model: md`
A confounder is a common cause of the treatment and the outcome. It makes them move together even when one has no effect on the other (a spurious association), and no summary of the data marks the association as spurious.

Simpson's paradox is a comparison that points one way in the pooled data and the other way in every subgroup, because the subgroups are unequally represented in the things compared.

The causal story decides. Split by a variable that comes before the treatment and causes both treatment and outcome. Do not split by a variable the treatment itself changes.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: c => md`
- An **association** says two variables were seen moving together. It does not say what happens when you change one of them.
- A **confounder** is a common cause of two variables. It produces a **spurious** association between them: ice cream and accidents, $r = ${fmt(c.rIceAcc, 2)}$ with no effect at all.
- **Stratifying** on the confounder (comparing like with like) removes that association.
- **Simpson's paradox:** a comparison can point one way pooled and the other way in every subgroup, because the subgroups are unequally represented.
- Whether to pool or to split is decided by the **causal story**, not by the table: split by what comes before the treatment and causes both, not by what the treatment changes.

Next: the three kinds of causal question, and a way to write a mechanism down so that it can be run. Later in this unit, "Spurious association" shows how a regression holds a variable fixed for all rows at once.`,
    },
  ],
};
