import { md, fmt, pct } from '../../../app/runtime/md.js';

export default {
  id: 'c16-propensity-ipw',
  title: 'Propensity scores and inverse probability weighting',
  track: 'causal',
  minutes: 14,
  question: 'The treated and the untreated differ in who they are. Can you reweight the people you have so that the two groups look alike, and when does that trick fail?',
  summary: 'Compute inverse probability weights from propensity scores, check that they balance the measured confounders, and recognise when extreme weights or a wrong propensity model make the estimate unreliable.',
  prereqs: ['c14-assumptions', 'c15-matching'],
  sources: [{ book: 'molak', chapter: 9 }, { note: '09 - From Matching to Meta-Learners' }],
  misconceptions: {
    'weight-ignores-arm': 'Weighting untreated units by 1/e instead of 1/(1 - e)',
    'weights-only-equalise-size': 'Thinking weighting works by making the two groups the same size',
    'extreme-weights-are-errors': 'Treating very large weights as mistakes that can be capped at no cost',
    'balanced-means-is-balance': 'Taking balance of covariate means for balance of the whole distribution',
    'accurate-propensity-is-good': 'Wanting a propensity model that predicts treatment as accurately as possible',
  },

  setup({ E }) {
    const S = E.summary, C = E.causal, TRUE = 2;
    // The drug example from the notes: counts by sex and treatment.
    const drug = { menT: 2, menC: 12, womenT: 6, womenC: 2 };
    drug.eMen = drug.menT / (drug.menT + drug.menC); drug.eWomen = drug.womenT / (drug.womenT + drug.womenC);
    drug.wMenT = 1 / drug.eMen; drug.wWomenT = 1 / drug.eWomen; drug.wMenC = 1 / (1 - drug.eMen); drug.wWomenC = 1 / (1 - drug.eWomen);
    const tidy = v => Math.round(v * 1e9) / 1e9;   // remove floating-point dust such as 13.999999
    drug.pseudo = [[drug.menT * drug.wMenT, drug.womenT * drug.wWomenT], [drug.menC * drug.wMenC, drug.womenC * drug.wWomenC]].map(row => row.map(tidy));
    drug.men = drug.menT + drug.menC; drug.women = drug.womenT + drug.womenC;
    drug.wWomenTr = tidy(drug.wWomenT); drug.wMenCr = tidy(drug.wMenC);
    // Recovery scores for the drug study: women recover better, the drug adds the same amount for everyone.
    drug.y0 = { men: 50, women: 70 }; drug.effect = 5;
    drug.y1 = { men: drug.y0.men + drug.effect, women: drug.y0.women + drug.effect };
    drug.nT = drug.menT + drug.womenT; drug.nC = drug.menC + drug.womenC;
    drug.rawT = (drug.menT * drug.y1.men + drug.womenT * drug.y1.women) / drug.nT;
    drug.rawC = (drug.menC * drug.y0.men + drug.womenC * drug.y0.women) / drug.nC;
    drug.naive = drug.rawT - drug.rawC;
    drug.N = drug.men + drug.women;
    drug.wT = (drug.pseudo[0][0] * drug.y1.men + drug.pseudo[0][1] * drug.y1.women) / drug.N;
    drug.wC = (drug.pseudo[1][0] * drug.y0.men + drug.pseudo[1][1] * drug.y0.women) / drug.N;
    drug.ipw = drug.wT - drug.wC;
    // The same numbers through the engine, one row per patient.
    {
      const t = [], y = [], e = [];
      const add = (k, ti, yi, ei) => { for (let i = 0; i < k; i++) { t.push(ti); y.push(yi); e.push(ei); } };
      add(drug.menT, 1, drug.y1.men, drug.eMen); add(drug.menC, 0, drug.y0.men, drug.eMen);
      add(drug.womenT, 1, drug.y1.women, drug.eWomen); add(drug.womenC, 0, drug.y0.women, drug.eWomen);
      drug.engine = C.ipw(t, y, e).effect;
    }
    // The pseudo-population figure: men to the left of zero, women to the right, one lane per group.
    const popFig = (wm, wu) => {
      const lanes = [
        { y: 2, men: drug.men, women: drug.women },
        { y: 1, men: drug.menT * wm, women: drug.pseudo[0][1] },
        { y: 0, men: drug.pseudo[1][0], women: drug.womenC * wu },
      ];
      const mx = [], my = [], wx = [], wy = [];
      for (const l of lanes) {
        for (let k = 1; k <= l.men; k++) { mx.push(-k); my.push(l.y); }
        for (let k = 1; k <= l.women; k++) { wx.push(k); wy.push(l.y); }
      }
      return {
        x: [-21.5, 21.5], y: [-0.6, 2.6], xLabel: 'weighted count (men to the left, women to the right)',
        yCats: ['untreated', 'treated', 'everyone'],
        points: [{ xs: mx, ys: my, color: 0, r: 4.5, label: 'men' }, { xs: wx, ys: wy, color: 1, r: 4.5, label: 'women' }],
        vlines: [{ x: 0 }],
        readout: md`**Treated:** ${drug.menT} men × ${wm} = **${drug.menT * wm}** men, and ${drug.pseudo[0][1]} women. **Untreated:** ${drug.pseudo[1][0]} men, and ${drug.womenC} women × ${wu} = **${drug.womenC * wu}** women. **Everyone:** ${drug.men} men, ${drug.women} women.`,
        out: { tm: drug.menT * wm, uw: drug.womenC * wu },
      };
    };
    // A second small study for practice: a flu vaccine, age group the only confounder.
    const vac = { oldT: 9, oldC: 3, youngT: 4, youngC: 16 };
    vac.eOld = vac.oldT / (vac.oldT + vac.oldC); vac.eYoung = vac.youngT / (vac.youngT + vac.youngC);
    vac.w = [[tidy(1 / vac.eYoung), tidy(1 / vac.eOld)], [tidy(1 / (1 - vac.eYoung)), tidy(1 / (1 - vac.eOld))]];
    vac.old = vac.oldT + vac.oldC; vac.young = vac.youngT + vac.youngC;
    vac.pseudo = [[tidy(vac.youngT / vac.eYoung), tidy(vac.oldT / vac.eOld)], [tidy(vac.youngC / (1 - vac.eYoung)), tidy(vac.oldC / (1 - vac.eOld))]];

    // A world with two confounders. a1, a2 set how strongly they drive treatment. The effect is 2 for everyone.
    const gen = (seed, n, a1, a2) => {
      const r = new E.RNG(seed), d = { x1: [], x2: [], t: [], y: [] };
      for (let i = 0; i < n; i++) {
        const u = r.normal(), v = r.normal(), ti = r.bernoulli(E.special.logistic(a1 * u + a2 * v)) ? 1 : 0;
        d.x1.push(u); d.x2.push(v); d.t.push(ti); d.y.push(TRUE * ti + 1.5 * u + v + r.normal());
      }
      return d;
    };
    // Moderate confounding, 2,000 units: the balance demonstration.
    const d = gen('c16-main', 2000, 1.2, 0.8);
    const e = C.propensity(d.t, [d.x1, d.x2]).e;
    const w = C.ipw(d.t, d.y, e);
    const main = {
      n: d.t.length, naive: C.naiveDifference(d.t, d.y), ipw: w.effect, ess: w.effectiveN,
      smdRaw: [C.smd(d.x1, d.t), C.smd(d.x2, d.t)], smdW: [C.smd(d.x1, d.t, w.weights), C.smd(d.x2, d.t, w.weights)],
    };
    // Histogram of the propensity score by group, raw and weighted, as shares within each group.
    const edges = S.linspace(0, 1, 21), mids = edges.slice(0, -1).map((v, i) => (v + edges[i + 1]) / 2);
    const hist = (g, weighted) => {
      const h = new Array(20).fill(0); let tot = 0;
      for (let i = 0; i < e.length; i++) if (d.t[i] === g) { const k = Math.min(19, Math.floor(e[i] * 20)), wi = weighted ? w.weights[i] : 1; h[k] += wi; tot += wi; }
      return h.map(v => v / tot);
    };
    main.mids = mids;
    main.hist = { raw: [hist(1, false), hist(0, false)], weighted: [hist(1, true), hist(0, true)] };
    main.histMax = Math.max(...main.hist.raw.flat(), ...main.hist.weighted.flat());
    // The strip figure: the first 300 units, one dot each, at their propensity score. Dot area follows the weight.
    const nStrip = 300, jr = new E.RNG('c16-jitter'), jit = Array.from({ length: nStrip }, () => jr.unif(-0.3, 0.3));
    const wMean = (g, weighted) => { let a = 0, b = 0; for (let i = 0; i < e.length; i++) if (d.t[i] === g) { const wi = weighted ? w.weights[i] : 1; a += wi * e[i]; b += wi; } return a / b; };
    main.eMean = { raw: [wMean(1, false), wMean(0, false)], weighted: [wMean(1, true), wMean(0, true)] };
    const eOf = g => e.filter((_, i) => d.t[i] === g);
    main.overlap = [Math.max(S.min(eOf(1)), S.min(eOf(0))), Math.min(S.max(eOf(1)), S.max(eOf(0)))];
    main.maxW = Math.max(...w.weights);
    const rOf = wi => Math.min(10, Math.max(2, Math.round(2 * 2.1 * Math.sqrt(wi)) / 2));
    const stripFig = weighted => {
      const pts = [];
      for (const g of [1, 0]) {
        const by = new Map();
        for (let i = 0; i < nStrip; i++) if (d.t[i] === g) { const r = weighted ? rOf(w.weights[i]) : 3; if (!by.has(r)) by.set(r, { xs: [], ys: [] }); by.get(r).xs.push(e[i]); by.get(r).ys.push(g + jit[i]); }
        for (const [r, q] of by) pts.push({ xs: q.xs, ys: q.ys, color: g === 1 ? 0 : 1, r, opacity: 0.45, ring: false });
      }
      const m = main.eMean[weighted ? 'weighted' : 'raw'], smd = weighted ? main.smdW : main.smdRaw;
      const key = weighted ? [1, 5, 20].map((wi, k) => ({ xs: [0.12 + 0.2 * k], ys: [2.05], color: 'var(--muted)', r: rOf(wi), opacity: 0.6, ring: false })) : [];
      return {
        x: [0, 1], y: [-0.6, 2.5], xLabel: 'estimated propensity score', yCats: ['untreated', 'treated', ''],
        bands: [{ x1: main.overlap[0], x2: main.overlap[1], color: 'var(--muted)', opacity: 0.08 }],
        points: [...pts, ...key],
        segments: [0, 1].map(g => ({ x1: m[1 - g], x2: m[1 - g], y1: g - 0.45, y2: g + 0.45, color: 'var(--foreground)', width: 3 })),
        texts: [
          ...(weighted ? [1, 5, 20].map((wi, k) => ({ x: 0.12 + 0.2 * k + 0.035, y: 2.05, text: `weight ${wi}`, anchor: 'start' })) : [{ x: 0.5, y: 2.05, text: 'every unit counts once' }]),
        ],
        legend: [{ label: 'treated', color: 0, kind: 'dot' }, { label: 'untreated', color: 1, kind: 'dot' }, { label: weighted ? 'weighted mean score of the group' : 'mean score of the group', color: 'var(--foreground)', kind: 'line' }],
        readout: md`SMD of $x_1$: **${fmt(smd[0], 2)}**. SMD of $x_2$: **${fmt(smd[1], 2)}**. Mean score: treated ${fmt(m[0], 2)}, untreated ${fmt(m[1], 2)}. Estimated effect: **${fmt(weighted ? main.ipw : main.naive, 2)}** (truth ${TRUE}).`,
        out: { maxSmd: Math.max(...smd.map(Math.abs)) },
      };
    };

    // Extreme weights: one number and a toy effective sample size.
    const eHigh = 0.98, wHigh = 1 / (1 - eHigh);
    const toyW = [1, 1, 1, 9], toyEss = S.sum(toyW) ** 2 / S.sum(toyW.map(v => v * v));

    // Strong confounding, 500 units, 200 simulated datasets: what clipping does to bias and spread.
    const clips = Array.from({ length: 21 }, (_, i) => i / 100), reps = 200;
    const est = clips.map(() => []), essAt = clips.map(() => []), maxW = clips.map(() => []), naives = [], half = [];
    for (let k = 0; k < reps; k++) {
      const q = gen(`c16-rep-${k}`, 500, 2, 1.2), qe = C.propensity(q.t, [q.x1, q.x2]).e;
      clips.forEach((cl, j) => { const r = C.ipw(q.t, q.y, qe, { clip: cl }); est[j].push(r.effect); essAt[j].push(r.effectiveN); maxW[j].push(Math.max(...r.weights)); });
      naives.push(C.naiveDifference(q.t, q.y)); half.push(C.ipw(q.t, q.y, qe, { clip: 0.5 }).effect);
    }
    const clip = clips.map((cl, j) => {
      const bias = S.mean(est[j]) - TRUE, sd = S.sd(est[j]);
      return { clip: cl, bias, sd, rmse: Math.sqrt(bias * bias + sd * sd), ess: S.mean(essAt[j]), maxW: S.mean(maxW[j]), est: est[j] };
    });
    const best = clip[S.argmin(clip.map(r => r.rmse))];
    const halfIsNaive = Math.max(...half.map((v, k) => Math.abs(v - naives[k])));
    const naiveBias = S.mean(naives) - TRUE;
    const lo = -1.5, hi = 4.5, bw = 0.125, nb = Math.round((hi - lo) / bw);
    const bmid = Array.from({ length: nb }, (_, i) => lo + (i + 0.5) * bw);
    const count = xs => { const h = new Array(nb).fill(0); for (const v of xs) h[Math.max(0, Math.min(nb - 1, Math.floor((v - lo) / bw)))]++; return h; };
    const estRange = [Math.min(...clip.flatMap(r => r.est)), Math.max(...clip.flatMap(r => r.est))];
    clip.forEach(r => { r.hist = count(r.est); r.dots = Array.from({ length: 40 }, (_, i) => S.quantile(r.est, (i + 0.5) / 40)); });
    const histTop = Math.max(...clip.flatMap(r => r.hist));

    // A wrong propensity model: treatment and outcome depend on x squared, the model is given x only.
    const r = new E.RNG('c16-wrong'), x = [], xx = [], t = [], y = [];
    for (let i = 0; i < 2000; i++) {
      const u = r.normal(), ti = r.bernoulli(E.special.logistic(1.2 * (u * u - 1))) ? 1 : 0;
      x.push(u); xx.push(u * u); t.push(ti); y.push(TRUE * ti + 1.5 * u * u + r.normal());
    }
    const e1 = C.propensity(t, [x]).e, e2 = C.propensity(t, [x, xx]).e, w1 = C.ipw(t, y, e1), w2 = C.ipw(t, y, e2);
    const wrong = {
      naive: C.naiveDifference(t, y), lin: w1.effect, quad: w2.effect,
      smdX: C.smd(x, t, w1.weights), smdXX: C.smd(xx, t, w1.weights), smdXXfixed: C.smd(xx, t, w2.weights),
      eLo: S.min(e1), eHi: S.max(e1),
    };
    return { TRUE, drug, popFig, vac, stripFig, nStrip, main, eHigh, wHigh, toyW, toyEss, clip, best, reps, estRange, halfIsNaive, naiveBias, bmid, histTop, wrong };
  },

  claims: [
    c => Math.abs(c.drug.naive - 120 / 7) < 1e-9 && Math.abs(c.drug.ipw - c.drug.effect) < 1e-9 && Math.abs(c.drug.engine - c.drug.effect) < 1e-9,
    c => c.drug.pseudo[0][1] === 8 && c.drug.pseudo[1][0] === 14 && c.drug.N === 22,
    c => c.vac.pseudo.every(row => row[0] === c.vac.young && row[1] === c.vac.old) && c.vac.w[0][0] === 5 && c.vac.w[1][1] === 4,
    c => c.main.eMean.raw[0] - c.main.eMean.raw[1] > 0.2 && Math.abs(c.main.eMean.weighted[0] - c.main.eMean.weighted[1]) < 0.03,
    c => c.main.overlap[0] < 0.05 && c.main.overlap[1] > 0.95 && c.main.maxW > 20,
    c => c.clip.every(r => r.dots[0] > -1.5 && r.dots[39] < 4.5),
    c => Math.abs(c.drug.wMenT - 7) < 1e-9 && Math.abs(c.drug.wWomenC - 4) < 1e-9,
    c => c.drug.pseudo.every(row => Math.abs(row[0] - 14) < 1e-9 && Math.abs(row[1] - 8) < 1e-9) && c.drug.men === 14 && c.drug.women === 8,
    c => c.main.naive > c.TRUE + 1.5,                                             // confounded
    c => Math.abs(c.main.ipw - c.TRUE) < 0.15,                                    // IPW recovers the effect
    c => c.main.smdRaw.every(v => v > 0.5) && c.main.smdW.every(v => Math.abs(v) < 0.1),
    c => c.main.ess > 900 && c.main.ess < 1300,
    c => Math.abs(c.wHigh - 50) < 1e-9 && Math.abs(c.toyEss - 144 / 84) < 1e-12,
    c => c.clip[0].sd > 1.5 * c.best.sd && c.clip[0].rmse > 1.3 * c.best.rmse,     // unclipped is noisy
    c => c.estRange[0] > -1.5 && c.estRange[1] < 4.5,                                  // every estimate is inside the plotted range
    c => c.best.clip >= 0.01 && c.best.clip <= 0.03,
    c => c.clip.every((r, i) => i === 0 || r.bias > c.clip[i - 1].bias),           // bias grows with every step of clipping
    c => c.clip[20].bias > 1 && c.clip[20].sd < c.clip[0].sd / 2,
    c => c.clip[0].ess < c.clip[5].ess && c.clip[5].ess < c.clip[20].ess,
    c => c.halfIsNaive < 1e-9 && c.naiveBias > 2,                                  // clipping at 0.5 is the unweighted comparison
    c => Math.abs(c.wrong.lin - c.wrong.naive) < 0.1 && c.wrong.lin > c.TRUE + 1.5,  // the wrong model removes nothing
    c => Math.abs(c.wrong.smdX) < 0.05 && c.wrong.smdXX > 0.5,
    c => Math.abs(c.wrong.quad - c.TRUE) < 0.2 && Math.abs(c.wrong.smdXXfixed) < 0.05,
    c => c.wrong.eLo > 0.3 && c.wrong.eHi < 0.6,
  ],

  steps: [
    {
      kind: 'read', phase: 'hook',
      title: 'Two groups that are not alike',
      body: c => md`
A drug study with ${c.drug.N} patients (the counts are the book's example, the recovery scores are made up for this lesson). Sex is the only confounder.

- **Men:** ${c.drug.menT} got the drug, ${c.drug.menC} did not.
- **Women:** ${c.drug.womenT} got the drug, ${c.drug.womenC} did not.

Women recover better with or without the drug: untreated men score ${c.drug.y0.men}, untreated women ${c.drug.y0.women}. The drug adds ${c.drug.effect} points for everyone.

The treated group is mostly women, the untreated group mostly men. So the plain comparison, treated mean ${fmt(c.drug.rawT, 1)} against untreated mean ${fmt(c.drug.rawC, 1)}, gives a difference of **${fmt(c.drug.naive, 1)}**, more than three times the true ${c.drug.effect}.`,
    },
    {
      kind: 'predict', phase: 'hook', input: 'numeric',
      title: 'Make the rare cases count for more',
      body: c => md`
The whole sample has ${c.drug.men} men and ${c.drug.women} women. The treated group has only ${c.drug.menT} men (and ${c.drug.womenT} women).

You cannot recruit more treated men. But you can let each one **count more than once**.

How many men should each treated man count for, so that the treated group contains as many men as the whole sample?`,
      answer: c => ({ value: c.drug.wMenT, tol: 0.05 }),
      digits: 0,
      reveal: c => md`${c.drug.menT} treated men have to stand in for all ${c.drug.men} men, so each counts ${fmt(c.drug.wMenT, 0)} times. Next you set the weights yourself and see what they do to both groups.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'Rebuild both groups',
      body: c => md`
Each dot is one counted patient: men to the left of the centre line, women to the right. The top row is the whole sample (${c.drug.men} men, ${c.drug.women} women).

The two common groups need only a small correction, already applied: the ${c.drug.womenT} treated women count as ${c.drug.pseudo[0][1]}, the ${c.drug.menC} untreated men as ${c.drug.pseudo[1][0]}.

The two **rare** groups are yours to set: the ${c.drug.menT} treated men and the ${c.drug.womenC} untreated women.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          height: 250, xTickFormat: v => String(Math.abs(v)),
          controls: [
            { id: 'wm', label: 'each treated man counts as', min: 1, max: 10, step: 1, value: 1 },
            { id: 'wu', label: 'each untreated woman counts as', min: 1, max: 10, step: 1, value: 1 },
          ],
          view: s => c.popFig(s.wm, s.wu),
        },
      }),
      goal: 'Set the two weights so that the treated row and the untreated row both match the row for everyone.',
      done: (c, w) => w.tm === c.drug.men && w.uw === c.drug.women,
      solution: c => ({ wm: c.drug.wMenT, wu: c.drug.wWomenC }),
      feedback: {
        right: c => md`
A treated man counts ${fmt(c.drug.wMenT, 0)} times and an untreated woman ${fmt(c.drug.wWomenC, 0)} times. All three rows now read ${c.drug.men} men and ${c.drug.women} women.

Look at where the weights came from. ${c.drug.menT} of ${c.drug.men} men were treated, a share of $${c.drug.menT}/${c.drug.men}$, and the weight is $${c.drug.men}/${c.drug.menT} = ${fmt(c.drug.wMenT, 0)}$. ${c.drug.womenC} of ${c.drug.women} women were untreated, and the weight is $${c.drug.women}/${c.drug.womenC} = ${fmt(c.drug.wWomenC, 0)}$. Each weight is one over the probability of the treatment the patient actually got.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'Propensity score and inverse probability weights',
      body: c => md`
The **propensity score** of a unit is its probability of being treated, given its confounders $X$:

$$e(X) = P(T = 1 \mid X)$$

Here $e = ${c.drug.menT}/${c.drug.men}$ for [[a:men]] and $e = ${c.drug.womenT}/${c.drug.women}$ for [[b:women]].

**Inverse probability weighting (IPW)** gives each unit the weight 1 / P(the treatment it got):

$$w = \frac{1}{e(X)} \text{ if treated}, \qquad w = \frac{1}{1 - e(X)} \text{ if untreated}$$

A treated [[a:man]] gets $1/\qa{e} = ${fmt(c.drug.wMenT, 0)}$, an untreated [[b:woman]] $1/(1-\qb{e}) = ${fmt(c.drug.wWomenC, 0)}$. The weighted sample is a **pseudo-population**: each row of the figure has the mix of the whole sample, so sex no longer predicts treatment, and the weighted difference in mean outcomes estimates the ATE.

With many confounders nobody hands you $e(X)$. You **estimate** it, usually by a logistic regression of treatment on the confounders.`,
      widget: c => ({ type: 'fnplot', params: { height: 250, xTickFormat: v => String(Math.abs(v)), view: () => c.popFig(c.drug.wMenT, c.drug.wWomenC) } }),
    },
    {
      kind: 'read', phase: 'name',
      title: 'What the score can and cannot do, and why not match on it',
      body: md`
The result behind the method (Rosenbaum and Rubin, 1983): if adjusting for the measured confounders $X$ removes confounding, then adjusting for the single number $e(X)$ removes it too, provided every unit has some chance of either treatment (positivity).

Two limits follow directly.

- The score is built from **measured** variables and balances only those. A confounder you did not measure stays unbalanced.
- A unit with $e(X)$ near 0 or 1 almost never appears in one of the groups, so its rare counterpart gets an enormous weight.

The book's verdict on **matching on the score** (the PSM approach) is negative, for three reasons.

- The score squeezes many covariates into one number, so information is thrown away.
- Two units that look very different can have the same score, and then they get matched.
- The **PSM paradox**: matching works by pairing the most similar units, but the closer the scores are to 0.5 (the ideal, close to a randomised design), the more every unit is an equally good match for every other, so the matching stops being about similarity.

It also cannot rescue you from hidden confounding: like any score-based method it needs every confounder measured, and otherwise the bias can be arbitrary. Weighting by the score is the use that works.`,
    },
    {
      kind: 'read', phase: 'name',
      title: 'IPW in practice: formula and DoWhy',
      body: md`
One formula note. The book writes IPW as the treated sum of $y/e$ divided by the number of treated, minus the analogous control term. This lesson divides each group's weighted sum by the sum of its weights instead (the normalised form), which is steadier when some weights are large; with weights summing to the group size the two coincide.

In DoWhy only the method name changes from the matching call. The book says that estimator is weighted least squares, which is a linear model, and that scores near 0 or 1 are often filtered at 0.01 and 0.99 or at 0.05 and 0.95. The snippet's \`weighting_scheme\` and clipping arguments are DoWhy options set here to match this lesson, not something the book specifies.`,
      widget: { type: 'code', params: { file: 'c16-propensity-ipw-dowhy.py', start: 1, highlight: [4, 7, 8, 9], caption: 'Inverse probability weighting with DoWhy (after chapter 9 of the book)' } },
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example: the weighted estimate',
      body: c => md`
The drug study: men ${c.drug.menT} treated and ${c.drug.menC} untreated, women ${c.drug.womenT} treated and ${c.drug.womenC} untreated. Recovery scores: treated men ${c.drug.y1.men}, treated women ${c.drug.y1.women}, untreated men ${c.drug.y0.men}, untreated women ${c.drug.y0.women}. The plain difference in means is ${fmt(c.drug.naive, 1)}.

Compute the IPW estimate of the average effect.`,
      lines: [
        c => md`**Propensity scores.** Men: $e = ${c.drug.menT}/${c.drug.men}$. Women: $e = ${c.drug.womenT}/${c.drug.women}$.`,
        c => md`**Weights.** Treated: $1/e$, so ${fmt(c.drug.wMenT, 0)} for a man and $${c.drug.women}/${c.drug.womenT}$ for a woman. Untreated: $1/(1-e)$, so $${c.drug.men}/${c.drug.menC}$ for a man and ${fmt(c.drug.wWomenC, 0)} for a woman.`,
        c => md`**Weighted counts.** Treated: ${c.drug.menT} × ${fmt(c.drug.wMenT, 0)} = ${c.drug.pseudo[0][0]} men and ${c.drug.pseudo[0][1]} women. Untreated: ${c.drug.pseudo[1][0]} men and ${c.drug.womenC} × ${fmt(c.drug.wWomenC, 0)} = ${c.drug.pseudo[1][1]} women.`,
        c => md`**Weighted mean, treated.** $(${c.drug.pseudo[0][0]} \times ${c.drug.y1.men} + ${c.drug.pseudo[0][1]} \times ${c.drug.y1.women}) / ${c.drug.N} = ${fmt(c.drug.wT, 2)}$.`,
        c => md`**Weighted mean, untreated.** $(${c.drug.pseudo[1][0]} \times ${c.drug.y0.men} + ${c.drug.pseudo[1][1]} \times ${c.drug.y0.women}) / ${c.drug.N} = ${fmt(c.drug.wC, 2)}$.`,
        c => md`**Difference.** $${fmt(c.drug.wT, 2)} - ${fmt(c.drug.wC, 2)} = ${fmt(c.drug.ipw, 0)}$, the effect that was built in. The unweighted comparison gave ${fmt(c.drug.naive, 1)}.`,
      ],
      ask: md`Why does the weighted difference recover the effect when the plain difference does not?`,
      options: [
        { text: 'After weighting, both groups have the same mix of men and women, so the difference between them can no longer come from sex', correct: true, why: md`Sex still affects recovery, but it is now equally represented on both sides of the comparison. In the pseudo-population sex does not predict treatment, and a variable that does not predict treatment cannot confound.` },
        { text: 'After weighting, the two groups have the same size', misconception: 'weights-only-equalise-size', why: md`They do both sum to the sample size, but that is not what helps. Doubling every untreated patient would also change the sizes and leave the difference in means exactly where it was. What matters is the composition of each group.` },
        { text: 'The weights remove the effect of sex on recovery', misconception: 'slip', why: c => md`Women still score ${c.drug.y0.women - c.drug.y0.men} points higher than men in the weighted data. The weights change who is counted how often, never anyone's outcome.` },
      ],
    },
    {
      kind: 'table', phase: 'practice', id: 'ipw-weights-table', support: true,
      title: 'Your turn: four weights',
      body: c => md`
A flu-vaccine study, with age group as the only confounder:

- **Under 60:** ${c.vac.youngT} vaccinated, ${c.vac.youngC} not.
- **60 and over:** ${c.vac.oldT} vaccinated, ${c.vac.oldC} not.

The propensity score $e$ is the share vaccinated in the age group. The inverse probability weight is $1/e$ for a vaccinated person and $1/(1-e)$ for an unvaccinated one.

A vaccinated person under 60 has $e = ${c.vac.youngT}/${c.vac.young}$ and weight ${fmt(c.vac.w[0][0], 0)}. Fill in the other three **weights**.`,
      rows: ['vaccinated', 'not vaccinated'],
      cols: ['under 60', '60 and over'],
      cells: c => [[{ value: c.vac.w[0][0], given: true }, { value: c.vac.w[0][1], tol: 0.012 }], [{ value: c.vac.w[1][0], tol: 0.012 }, { value: c.vac.w[1][1], tol: 0.012 }]],
      hints: [c => md`60 and over: $e = ${c.vac.oldT}/${c.vac.old}$. A vaccinated person there gets $${c.vac.old}/${c.vac.oldT}$.`, c => md`Unvaccinated under 60: the probability of being unvaccinated is $${c.vac.youngC}/${c.vac.young}$, so the weight is $${c.vac.young}/${c.vac.youngC}$.`],
      feedback: {
        right: c => md`Weights ${fmt(c.vac.w[0][1], 2)}, ${fmt(c.vac.w[1][0], 2)} and ${fmt(c.vac.w[1][1], 0)}. Multiply each by its head count and both rows become ${c.vac.pseudo[0][0]} under 60 and ${c.vac.pseudo[0][1]} over: the whole sample, twice. The largest weights go to the people who got the treatment that was unlikely for them.`,
        wrong: c => md`Each weight is 1 / (probability of the treatment that person got). For the unvaccinated that probability is $1 - e$. Check: head count times weight should give ${c.vac.young} in the left column and ${c.vac.old} in the right.`,
      },
    },
    {
      kind: 'interact', phase: 'practice', id: 'ipw-balance-check',
      title: 'Did the weights work? Check balance',
      body: c => md`
A simulated study of ${c.main.n} units with two continuous confounders, $x_1$ and $x_2$. Both raise the chance of treatment and both raise the outcome. The true effect is ${c.TRUE} for every unit, and the plain difference in means is ${fmt(c.main.naive, 2)}.

Each dot is one unit (${c.nStrip} shown) at its estimated propensity score. The shaded band is the range where both groups have units.

The **standardised mean difference (SMD)** of a covariate is the difference between its two group means, divided by its standard deviation. A common rule of thumb calls a covariate balanced when its SMD is within ±0.1.

**Make both confounders balanced.**`,
      widget: c => ({
        type: 'fnplot',
        params: {
          controls: [{ id: 'weighted', label: 'apply inverse probability weights (dot area = weight)', type: 'toggle', value: false }],
          height: 300, grid: false,
          view: s => c.stripFig(s.weighted),
        },
      }),
      check: (c, w) => w.maxSmd < 0.1,
      solution: () => ({ weighted: true }),
      hints: [md`Tick the box under the plot and read the two SMDs.`],
      feedback: {
        right: c => md`
Unweighted, the treated crowd the high scores and the untreated the low ones: SMDs of ${fmt(c.main.smdRaw[0], 2)} and ${fmt(c.main.smdRaw[1], 2)}. Weighted, the few treated units at low scores and the few untreated units at high scores become large dots, the two group means of the score meet, the SMDs fall to ${fmt(c.main.smdW[0], 2)} and ${fmt(c.main.smdW[1], 2)}, and the estimate moves from ${fmt(c.main.naive, 2)} to ${fmt(c.main.ipw, 2)}.

The balance check uses covariates and treatment only, never the outcome, so you can run it before looking at any result.`,
        wrong: (c, w) => md`The largest SMD is ${fmt(w.maxSmd, 2)}. The groups still differ in their confounders.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'balance-what-it-shows',
      body: c => md`
A study weights its units by inverse propensity scores estimated from two measured confounders. The standardised mean differences of those two confounders drop from ${fmt(c.main.smdRaw[0], 2)} and ${fmt(c.main.smdRaw[1], 2)} to ${fmt(c.main.smdW[0], 2)} and ${fmt(c.main.smdW[1], 2)}.

What does this balance check establish?`,
      options: [
        { text: 'The weighted groups are comparable on the mean of these two covariates. It says nothing about confounders that were not measured', correct: true, why: md`Weights are built from measured covariates and can only balance those. Whether they form a sufficient adjustment set is a claim about the causal diagram. Strictly, an SMD also checks only the mean of a covariate, not its whole distribution.` },
        { text: 'The estimate is now free of confounding', misconception: 'propensity-balances-unobserved', why: md`Only of confounding through the covariates in the propensity model. An unmeasured common cause stays unbalanced, and no check on measured variables can reveal it.` },
        { text: 'The propensity model predicts treatment accurately', misconception: 'accurate-propensity-is-good', why: md`Balance and predictive accuracy are different things. A model that predicts treatment almost perfectly signals that the groups barely overlap, which is bad news for weighting.` },
      ],
      hints: [md`Which variables went into the weights?`],
    },
    {
      kind: 'numeric', phase: 'practice', id: 'effective-sample-size',
      title: 'When one unit counts for fifty',
      body: c => md`
An untreated unit with propensity score ${c.eHigh} had only a ${pct(1 - c.eHigh, 0)} chance of being untreated, so its inverse probability weight is $1/${fmt(1 - c.eHigh, 2)} = ${fmt(c.wHigh, 0)}$. The untreated average then leans heavily on that one unit and its noise.

The **effective sample size** measures the damage: the number of equally weighted units that would give the same precision,

$$n_{\text{eff}} = \frac{(\sum w_i)^2}{\sum w_i^2}.$$

Four units have weights ${c.toyW.join(', ')}. What is their effective sample size?`,
      answer: c => ({ value: c.toyEss, tol: 0.03 }),
      digits: 2,
      hints: [c => md`The sum of the weights is ${c.toyW.reduce((a, b) => a + b, 0)}. The sum of their squares is ${c.toyW.reduce((a, b) => a + b * b, 0)}.`],
      feedback: {
        right: c => md`$${c.toyW.reduce((a, b) => a + b, 0)}^2 / ${c.toyW.reduce((a, b) => a + b * b, 0)} = ${fmt(c.toyEss, 2)}$. Four units, but the information of fewer than two, because one dominates. With equal weights the formula returns 4. In a simulated study of ${c.main.n} units with two moderately strong confounders, the effective sample size after weighting was about ${fmt(c.main.ess, 0)}.`,
        wrong: c => md`Square the sum of the weights, then divide by the sum of the squared weights: $${c.toyW.reduce((a, b) => a + b, 0)}^2 / ${c.toyW.reduce((a, b) => a + b * b, 0)}$.`,
      },
    },
    {
      kind: 'interact', phase: 'practice', id: 'find-a-clip',
      title: 'Clipping: trade spread for bias',
      body: c => md`
A simulated world where two confounders drive treatment so strongly that many propensity scores are close to 0 or 1. There are 500 units and the true effect is ${c.TRUE}.

A standard remedy for huge weights is **clipping**: scores below a floor are raised to it and scores above one minus the floor are lowered to it, which caps every weight.

The IPW estimate was computed in **${c.reps} simulated datasets**. Each row shows those estimates as 40 equally likely values: without clipping (top) and with your clip (bottom). The **root mean squared error (RMSE)** combines bias and spread into the typical distance from the truth.

**Move the clip to bring the RMSE within 5% of the best achievable.**`,
      widget: c => ({
        type: 'fnplot',
        params: {
          controls: [{ id: 'clip', label: 'clip propensity scores to [clip, 1 − clip]', min: 0, max: 0.2, step: 0.01, value: 0 }],
          height: 300, grid: false,
          view: s => {
            const r = c.clip[Math.round(s.clip * 100)];
            return {
              x: [-1.5, 4.5], y: [0, 2.05], xLabel: `IPW estimate across ${c.reps} simulated datasets`,
              yCats: ['your clip', 'no clipping', ''],
              dotplots: [{ values: r.dots, base: 0, height: 0.9, color: 0, bins: 48 }, { values: c.clip[0].dots, base: 1, height: 0.9, color: 1, bins: 48 }],
              vlines: [{ x: c.TRUE, label: 'true effect', dash: true }],
              readout: md`Clip **${fmt(r.clip, 2)}**: bias **${fmt(r.bias, 2)}**, spread (SD) **${fmt(r.sd, 2)}**, RMSE **${fmt(r.rmse, 3)}**. Average largest weight ${fmt(r.maxW, 0)}, average effective sample size ${fmt(r.ess, 0)} of 500.`,
              out: { rmse: r.rmse, bias: r.bias, sd: r.sd },
            };
          },
        },
      }),
      check: (c, w) => (w.rmse <= c.best.rmse * 1.05 ? true : { ok: false, msg: w.clip < c.best.clip ? md`RMSE ${fmt(w.rmse, 3)}. Here spread dominates (SD ${fmt(w.sd, 2)} against bias ${fmt(w.bias, 2)}): a few huge weights make the estimate jump between datasets. Clip more.` : md`RMSE ${fmt(w.rmse, 3)}. Here bias dominates (${fmt(w.bias, 2)} against SD ${fmt(w.sd, 2)}): the whole pile has slid away from the truth, towards the confounded answer. Clip less.` }),
      solution: c => ({ clip: c.best.clip }),
      wrongExample: () => ({ clip: 0.15 }),
      hints: [md`Watch bias and SD separately. The best clip is where neither is much larger than the other.`, md`It is a small value, well below the common default of 0.05.`],
      feedback: {
        right: c => md`
At a clip of ${fmt(c.best.clip, 2)} the RMSE is ${fmt(c.best.rmse, 3)}, against ${fmt(c.clip[0].rmse, 3)} unclipped (SD ${fmt(c.clip[0].sd, 2)}) and ${fmt(c.clip[5].rmse, 3)} at 0.05 (bias ${fmt(c.clip[5].bias, 2)}). Clipping trades variance for bias: the capped units were weighted up for a reason. Taken to the limit, a clip of 0.5 gives every unit the same weight, which is the plain confounded comparison again.

In real data you see one dataset and no truth, so you cannot tune the clip like this. Report the largest weights and the effective sample size, and show the estimate at a few clip values. Heavy dependence on the clip is a sign of poor overlap, which no weighting scheme repairs.`,
        wrong: md`Not yet.`,
      },
    },
    {
      kind: 'choice', phase: 'transfer', id: 'wrong-propensity-model',
      title: 'Balanced, and still wrong?',
      body: c => md`
A simulated clinic study of 2,000 patients. Patients whose blood pressure $x$ (standardised) is **unusual in either direction**, very low or very high, are more likely to be referred to a specialist, and they also have higher follow-up scores whether referred or not. Both depend on $x^2$. The true effect of referral on the score is ${c.TRUE}.

An analyst fits a logistic regression of referral on $x$, computes inverse probability weights, and checks balance: the standardised mean difference of $x$ is ${fmt(c.wrong.smdX, 2)}. The plain difference in means was ${fmt(c.wrong.naive, 2)}.

What should you expect of the weighted estimate?`,
      options: [
        { text: 'It stays close to the plain difference: a model that is linear in x cannot see a U-shaped dependence, so the weights correct almost nothing', correct: true, why: c => md`A logistic regression linear in $x$ can only say that referral gets more likely as $x$ rises, or less. Neither is true here, so its fitted scores all lie between ${fmt(c.wrong.eLo, 2)} and ${fmt(c.wrong.eHi, 2)}, the weights are nearly equal, and the estimate is **${fmt(c.wrong.lin, 2)}**. Adding $x^2$ to the propensity model gives **${fmt(c.wrong.quad, 2)}**. The warning sign was there: under the first model the SMD of $x^2$ is ${fmt(c.wrong.smdXX, 2)}.` },
        { text: c => `It is close to ${c.TRUE}: the confounder is in the model and its SMD is near zero`, misconception: 'balanced-means-is-balance', why: c => md`The mean of $x$ is balanced, and it was balanced before weighting too, because referred patients are extreme in both directions. What differs between the groups is the spread of $x$: the SMD of $x^2$ is ${fmt(c.wrong.smdXX, 2)}. The weighted estimate is ${fmt(c.wrong.lin, 2)}.` },
        { text: 'It cannot be trusted because blood pressure is an unmeasured confounder', misconception: 'slip', why: md`Blood pressure is measured and is in the model. The trouble is the shape the model allows, not a missing variable.` },
        { text: 'It is too noisy to use, because the weights are extreme', misconception: 'slip', why: c => md`The opposite: the fitted scores all lie between ${fmt(c.wrong.eLo, 2)} and ${fmt(c.wrong.eHi, 2)}, so every weight is close to 2. Calm weights are no evidence that the propensity model is right.` },
      ],
      hints: [md`Which patients are referred more often: those with high $x$, or those with $x$ far from the average in either direction? Can "more likely as $x$ rises" describe that?`],
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-ipw',
      title: 'From memory',
      body: md`Without looking back: what is a propensity score, what weight does inverse probability weighting give a treated and an untreated unit, what does a balance check show and not show, and what goes wrong when scores are close to 0 or 1?`,
      model: md`
The propensity score is a unit's probability of being treated given its confounders, $e(X) = P(T = 1 \mid X)$, and it has to be estimated. IPW weights a treated unit by $1/e$ and an untreated unit by $1/(1-e)$, which builds a pseudo-population where the measured confounders no longer predict treatment.

A balance check (standardised mean differences before and after weighting) shows that the weighted groups agree on the measured covariates. It says nothing about unmeasured confounders, and the propensity model must have the right shape.

Scores near 0 or 1 give enormous weights, a small effective sample size and a noisy estimate. Clipping reduces the noise and adds bias.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: c => md`
- The **propensity score** $e(X) = P(T=1 \mid X)$ summarises the measured confounders in one number. It has to be estimated.
- **IPW** weights each unit by 1 / P(the treatment it got): $1/e$ if treated, $1/(1-e)$ if not. The weighted sample is a pseudo-population in which the measured confounders no longer predict treatment. In the drug study it turned ${fmt(c.drug.naive, 1)} into ${fmt(c.drug.ipw, 0)}.
- **Check balance** with standardised mean differences before and after weighting. Balance is only ever shown for what you measured.
- **Extreme weights** shrink the effective sample size. Clipping reduces the spread and adds bias. Sensitivity to the clip is a symptom of poor overlap.
- **The propensity model must be right.** One that misses how treatment depends on the confounders leaves the confounding in place (${fmt(c.wrong.lin, 2)} against a truth of ${c.TRUE} in the $x^2$ study).

Next: effects that differ from unit to unit, and models that estimate them.`,
    },
  ],
};
