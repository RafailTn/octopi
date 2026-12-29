import { md, fmt, pct } from '../../../app/runtime/md.js';

export default {
  id: 'c14-assumptions',
  title: 'Positivity, exchangeability, SUTVA and selection bias',
  track: 'causal',
  minutes: 12,
  question: 'You adjusted for the right variable and the software returned a number. What else has to be true before that number is the causal effect, and which of those things can the data confirm?',
  summary: 'Name the assumptions behind an adjusted estimate, see what happens when each fails, and tell which of them the data can check.',
  prereqs: ['c04-counterfactuals', 'c10-backdoor', 'c13-four-steps'],
  sources: [{ book: 'molak', chapter: 8 }, { note: '08 - Causal Models - Assumptions and Challenges' }],
  misconceptions: {
    'adjustment-needs-no-overlap': 'Believing that adjusting for a confounder works even where one treatment group has no units to compare',
    'more-data-fixes-bias': 'Expecting a larger sample of the same kind to remove a bias',
    'randomised-so-rollout': 'Reading a randomised treated-versus-untreated difference as the effect of treating everyone, when units affect each other',
    'sample-shows-its-selection': 'Expecting the data in hand to reveal how units were filtered into the sample',
    'survivors-are-everyone': 'Reading a pattern among the units that survived a filter as a pattern in all units',
  },

  setup({ E }) {
    const S = E.summary, logistic = E.special.logistic;
    const tau = 1;                                           // true effect in every simulation below
    // --- Positivity: Z confounds; `k` sets how strongly Z decides who is treated. -------------
    const f = z => z + 0.6 * Math.max(0, z) ** 2;            // outcome rises faster at high Z
    const nPos = 500, seeds = 20, ks = [0, 1, 2, 3, 4, 5, 6];
    const gen = (k, seed) => {
      const r = new E.RNG(seed), z = [], t = [], y = [];
      for (let i = 0; i < nPos; i++) { const zi = r.normal(); const ti = r.uniform() < logistic(k * zi) ? 1 : 0; z.push(zi); t.push(ti); y.push(f(zi) + tau * ti + r.normal(0, 0.5)); }
      return { z, t, y };
    };
    const rmse = xs => Math.sqrt(S.mean(xs.map(v => (v - tau) ** 2)));
    const nb = 40, edge = 0.05;
    const overlap = ks.map(k => {
      const ipws = [], regs = [], effNs = [], extremes = [];
      let shown = null;
      for (let s = 0; s < seeds; s++) {
        const d = gen(k, `c14-pos-${k}-${s}`);
        const e = E.causal.propensity(d.t, [d.z]).e, w = E.causal.ipw(d.t, d.y, e), reg = E.causal.regressionAdjust(d.t, d.y, [d.z]);
        ipws.push(w.effect); regs.push(reg.effect); effNs.push(w.effectiveN); extremes.push(e.filter(v => v < edge || v > 1 - edge).length / nPos);
        if (s === 0) {
          // The figure: each group's propensity scores as `nb` equally likely values (a quantile dotplot).
          const qs = g => { const v = e.filter((_, i) => d.t[i] === g); return Array.from({ length: nb }, (_, j) => S.quantile(v, (j + 0.5) / nb)); };
          const q1 = qs(1), q0 = qs(0), far = v => v < edge || v > 1 - edge;
          shown = { d, q1, q0, far1: q1.filter(far).length, far0: q0.filter(far).length, reg: reg.effect, beta: reg.fit.beta };
        }
      }
      return { k, ...shown, effN: S.median(effNs), extreme: S.mean(extremes), ipwRmse: rmse(ipws), regRmse: rmse(regs), regMean: S.mean(regs), ipwMean: S.mean(ipws) };
    });
    const first = overlap[0], last = overlap[overlap.length - 1];
    const effTarget = 100, solK = overlap.find(o => o.effN < effTarget).k;

    // --- Exchangeability: an unmeasured U drives treatment and outcome; Z overlaps perfectly. --
    const rx = new E.RNG('c14-exch-2'), nEx = 2000, ex = { z: [], u: [], t: [], y: [] };
    for (let i = 0; i < nEx; i++) { const z = rx.normal(), u = rx.normal(), t = rx.uniform() < logistic(0.8 * z + 1.2 * u) ? 1 : 0; ex.z.push(z); ex.u.push(u); ex.t.push(t); ex.y.push(z + 1.5 * u + tau * t + rx.normal()); }
    const exZ = E.causal.regressionAdjust(ex.t, ex.y, [ex.z]), exZU = E.causal.regressionAdjust(ex.t, ex.y, [ex.z, ex.u]);
    const exE = E.causal.propensity(ex.t, [ex.z]).e;
    const exExtreme = exE.filter(v => v < edge || v > 1 - edge).length / nEx;
    const exNaive = E.causal.naiveDifference(ex.t, ex.y), exLo = S.min(exE), exHi = S.max(exE);
    // --- A stratum table for the first practice step: counts of treated and untreated by level of Z. ---
    const strata = [{ label: 'Z low', t: 40, u: 160 }, { label: 'Z middle', t: 100, u: 100 }, { label: 'Z high', t: 200, u: 0 }].map(r => ({ ...r, e: r.t / (r.t + r.u) }));

    // --- SUTVA: units come in pairs; a unit's outcome also responds to its partner's treatment. -
    const direct = 1, spill = 0.5, pairs = 1000;
    const rs = new E.RNG('c14-sutva'), st = [], sy = [];
    for (let p = 0; p < pairs; p++) { const a = rs.uniform() < 0.5 ? 1 : 0, b = rs.uniform() < 0.5 ? 1 : 0; st.push(a, b); sy.push(direct * a + spill * b + rs.normal(), direct * b + spill * a + rs.normal()); }
    const sutvaNaive = E.causal.naiveDifference(st, sy), rollout = direct + spill;

    // --- Wald's bombers (the note's simulation): T engine hits, Y damage, C = came back. --------
    const rw = new E.RNG('c14-wald'), nW = 1000, wT = [], wY = [], wC = [];
    for (let i = 0; i < nW; i++) { const t = rw.unif(20, 110), y = t + rw.unif(0, 40); wT.push(t); wY.push(y); wC.push(t + y < 100 ? 1 : 0); }
    const back = wC.map((c, i) => (c ? i : -1)).filter(i => i >= 0), lost = wC.map((c, i) => (c ? -1 : i)).filter(i => i >= 0);
    const wald = { nBack: back.length, hitsBack: S.mean(back.map(i => wT[i])), hitsLost: S.mean(lost.map(i => wT[i])), maxBack: Math.max(...back.map(i => wT[i])) };


    // The second figure: the dataset at the strongest setting, with the fitted lines and (optionally) the true curves.
    const scatter = truth => {
      const o = last, d = o.d, [b0, bT, bZ] = o.beta;
      const inView = i => Math.abs(d.z[i]) < 3 && d.y[i] > -5 && d.y[i] < 11;
      const i1 = d.t.map((t, i) => (t === 1 && inView(i) ? i : -1)).filter(i => i >= 0), i0 = d.t.map((t, i) => (t === 0 && inView(i) ? i : -1)).filter(i => i >= 0);
      return {
        x: [-3, 3], y: [-5, 11], xLabel: 'Z', yLabel: 'Y',
        points: [
          { xs: i1.map(i => d.z[i]), ys: i1.map(i => d.y[i]), color: 0, r: 2.5, opacity: 0.55, label: 'treated' },
          { xs: i0.map(i => d.z[i]), ys: i0.map(i => d.y[i]), color: 1, r: 2.5, opacity: 0.55, label: 'untreated' },
        ],
        curves: [
          { fn: z => b0 + bT + bZ * z, color: 0 }, { fn: z => b0 + bZ * z, color: 1 },
          ...(truth ? [{ fn: z => f(z) + tau, color: 0, dash: true }, { fn: z => f(z), color: 1, dash: true }] : []),
        ],
        legend: [
          { label: 'treated', color: 0, kind: 'dot' }, { label: 'untreated', color: 1, kind: 'dot' },
          { label: 'fitted lines', color: 'var(--foreground)', kind: 'line' },
          ...(truth ? [{ label: 'true curves', color: 'var(--foreground)', kind: 'line', dash: true }] : []),
        ],
      };
    };

    return {
      tau, f, nPos, seeds, ks, overlap, first, last, effTarget, solK, nb, edge,
      nEx, exZ: exZ.effect, exZse: exZ.se, exZU: exZU.effect, exZUse: exZU.se, exExtreme, exNaive, exLo, exHi, strata,
      direct, spill, pairs, sutvaNaive, rollout,
      wald, nW, scatter,
    };
  },

  claims: [
    c => c.first.effN > 450 && c.last.effN < 100,                                  // weights concentrate as overlap goes
    c => c.overlap.every((o, i) => i === 0 || i > 4 || o.effN < c.overlap[i - 1].effN) && c.overlap.filter(o => o.k >= 4).every(o => o.effN < c.effTarget),   // falls, then stays low
    c => c.first.extreme === 0 && c.last.extreme > 0.5,
    c => c.first.ipwRmse < 0.12 && c.first.regRmse < 0.12,                          // both fine with full overlap
    c => c.last.ipwRmse > 5 * c.first.ipwRmse,                                      // weighting falls apart
    c => c.last.regRmse > 3 * c.first.regRmse && c.last.regMean < c.tau - 0.2,      // the straight-line model becomes biased
    c => Math.abs(c.first.regMean - c.tau) < 0.05,
    c => c.solK > 0 && c.overlap.find(o => o.k === c.solK).effN < c.effTarget,
    c => Math.abs(c.last.reg - c.tau) > 0.15,                                       // the dataset drawn in the scatter is off too
    c => c.exZ - c.tau > 0.5 && Math.abs(c.exZU - c.tau) < 2 * c.exZUse,            // hidden U biases; adjusting for it would fix it
    c => c.exExtreme < 0.01,                                                        // while overlap in Z is fine
    c => Math.abs(c.sutvaNaive - c.direct) < 0.12 && c.rollout === 1.5,
    c => c.wald.hitsBack < c.wald.hitsLost - 20 && c.wald.maxBack < 50,
    c => c.exLo > 0.02 && c.exHi < 0.98 && c.exNaive > c.exZ,                         // scores stay away from 0 and 1
    c => c.first.far1 === 0 && c.first.far0 === 0 && c.last.far1 + c.last.far0 > c.nb,   // what the dot figure shows
    c => c.strata[2].e === 1 && c.strata[0].e === 0.2 && c.strata[1].e === 0.5,
    c => c.last.ipwRmse > c.last.regRmse,
  ],

  steps: [
    {
      kind: 'read', phase: 'hook',
      title: 'Same sample size, same adjustment',
      body: c => md`
A simulated study of ${c.nPos} units. A covariate $Z$ affects both who gets treated and the outcome, so you adjust for it: you compare treated with untreated units **at the same value of $Z$**. The true effect of treatment is **${c.tau}** for every unit.

The study is run in two versions.

- **Version A:** treatment is a coin flip. Repeated ${c.seeds} times, the adjusted estimate is typically off by about ${fmt(c.first.ipwRmse, 2)}.
- **Version B:** $Z$ almost decides treatment. Units with high $Z$ are nearly all treated, units with low $Z$ nearly all untreated.

Both versions have ${c.nPos} units, the same confounder, and the same adjustment for it.`,
    },
    {
      kind: 'predict', phase: 'hook',
      title: 'What happens in version B?',
      body: c => md`
A simulated study of ${c.nPos} units adjusts for the one confounder $Z$. When treatment is a coin flip, the adjusted estimate is typically off by about ${fmt(c.first.ipwRmse, 2)} (the true effect is ${c.tau}).

Now $Z$ almost decides treatment: high-$Z$ units are nearly all treated, low-$Z$ units nearly all untreated. The sample size and the adjustment stay the same. What happens to the error of the adjusted estimate?`,
      options: [
        { text: 'It grows a lot: at most values of Z there is nobody from the other group to compare with', correct: true, why: md`Adjusting means comparing at the same $Z$. If one group is missing there, the comparison has to be invented.` },
        { text: 'It stays about the same: Z is adjusted for, and the sample is as large as before', misconception: 'adjustment-needs-no-overlap', why: md`Adjustment needs treated and untreated units at the same $Z$. The number of units did not change, but the number of comparable ones did.` },
        { text: 'It shrinks: a confounder that strong is easier to detect and remove', misconception: 'adjustment-needs-no-overlap', why: md`A stronger link between $Z$ and treatment makes the two groups more different in $Z$, which leaves less to compare.` },
      ],
      reveal: md`Next you turn version A into version B one notch at a time, and watch what the adjustment has left to work with.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'Weaken the overlap',
      body: c => md`
Each unit has a **propensity score**: its probability of being treated given its $Z$, here estimated by logistic regression. Each group's scores are drawn as **${c.nb} dots**, every dot standing for an equal share of the group. The shaded band runs from ${c.edge} to ${1 - c.edge}, and dots outside it are marked.

The slider sets how strongly $Z$ decides treatment: 0 is a coin flip, 6 is nearly deterministic.

An estimate that weights units by the inverse probability of the treatment they received leans on the few that got the unlikely treatment. The **effective sample size** says how many equally weighted units the weighted sample is worth.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          controls: [{ id: 'k', label: 'how strongly Z decides treatment', min: 0, max: 6, step: 1, value: 0 }],
          height: 300, grid: false,
          view: s => {
            const o = c.overlap[s.k], far = v => v < c.edge || v > 1 - c.edge;
            return {
              x: [0, 1], y: [-0.15, 1.9], xLabel: 'estimated propensity score P(treated | Z)', yCats: ['untreated', 'treated'],
              bands: [{ x1: c.edge, x2: 1 - c.edge }],
              dotplots: [
                { values: o.q0, base: 0, height: 0.78, bins: 40, color: 1, mark: far },
                { values: o.q1, base: 1, height: 0.78, bins: 40, color: 0, mark: far },
              ],
              readout: md`
In this dataset ${o.far1} of ${c.nb} treated dots and ${o.far0} of ${c.nb} untreated dots lie outside the band. Across ${c.seeds} such datasets the median effective sample size is **${fmt(o.effN, 0)}** of ${c.nPos}.

Typical error of the estimate (true effect ${c.tau}): weighting **${fmt(o.ipwRmse, 2)}**, regression on $T$ and $Z$ **${fmt(o.regRmse, 2)}**.`,
              out: { effN: o.effN },
            };
          },
        },
      }),
      goal: c => `Reduce the overlap until the median effective sample size is below ${c.effTarget}.`,
      done: (c, w) => w.effN < c.effTarget,
      solution: c => ({ k: c.solK }),
      feedback: {
        right: c => md`
With a coin flip every score is near one half, all ${c.nPos} units count, and both methods are typically off by about ${fmt(c.first.ipwRmse, 2)}. At the far end ${pct(c.last.extreme, 0)} of units have a score within ${c.edge} of 0 or 1, the sample is worth about ${fmt(c.last.effN, 0)} units, and the typical error is ${fmt(c.last.ipwRmse, 2)} for weighting and ${fmt(c.last.regRmse, 2)} for regression.

The sample size never changed. Comparable units became scarce. The logistic assignment rule still gives each treatment a positive probability at every finite value of $Z$.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'Positivity',
      body: c => md`
**Positivity** (also **overlap** or **common support**): at every value of the adjustment variables present in the population, both treatments have a probability above zero.

$$0 < P(\qa{T = 1} \mid Z = z) < 1$$

The middle term is the propensity score. Positivity fails where it reaches 0 or 1: there, [[a:treated units]] have no [[b:untreated units]] to be compared with, or the reverse.

The figure shows one dataset at the strongest setting. Where both groups have nearby observations, a model can **interpolate**. Outside a group’s observed range it must **extrapolate**, relying on assumptions about how its trend continues.

Estimated scores can flag poor overlap in the sample. They cannot prove population positivity or tell you whether an empty cell is empty by design.`,
      widget: c => ({ type: 'fnplot', params: { height: 300, view: () => c.scatter(false) } }),
    },
    {
      kind: 'read', phase: 'name',
      title: 'Three more conditions',
      body: md`
Good overlap is one of four conditions behind an adjusted estimate.

- **Exchangeability** (ignorability): among units with the same $Z$, the treated would have fared like the untreated had they not been treated, and the reverse. Written with the potential outcomes: $\{Y(0), Y(1)\} \perp T \mid Z$. This course treats it as *no unmeasured confounding*: $Z$ blocks every backdoor path. (That reading is a working simplification.)
- **SUTVA**: one unit's treatment does not change another unit's outcome (no **interference**), and "treated" means one thing (**consistency**, no hidden versions of the treatment).
- **No selection bias**: the way units entered the sample did not condition on a collider, a common effect of the variables you study.

Each can fail without any error message.`,
    },
    {
      kind: 'read', phase: 'name',
      title: 'Identifiability and modularity',
      body: md`
A causal effect is **identifiable** when it can be computed from the observed distribution $P(V)$ together with the causal graph: the estimand can be written with no $do()$ left in it. The back-door and front-door formulas are identifications. The conditions above are what you rely on when you estimate that formula from a sample. A quantity can be identifiable and still be poorly estimated from a small sample.

Reading $P(Y \mid do(T))$ off a graph also assumes **modularity**: an intervention on $T$ replaces only the mechanism of $T$, and every other mechanism stays as it was. Setting $T$ by hand should not, say, change how $Y$ responds to its other causes. Where an intervention shifts several mechanisms at once, the graph-surgery rule no longer describes it.`,
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example: precise and wrong',
      body: c => md`
A second simulated study, ${c.nEx} units, true effect ${c.tau}. The plain difference in means is ${fmt(c.exNaive, 2)}. You adjust for the measured covariate $Z$ and get **${fmt(c.exZ, 2)}**, with a standard error of ${fmt(c.exZse, 2)}. Go through the conditions to find what failed.`,
      lines: [
        c => md`**Positivity.** The propensity scores estimated from $Z$ run from ${fmt(c.exLo, 2)} to ${fmt(c.exHi, 2)}, and ${pct(c.exExtreme, 1)} of units lie outside ${c.edge} to ${1 - c.edge}. Overlap in $Z$ is fine.`,
        md`**SUTVA.** Each unit's outcome was simulated from its own treatment only, and treatment is one thing. Fine.`,
        c => md`**Sampling noise.** The estimate is ${fmt((c.exZ - c.tau) / c.exZse, 0)} standard errors above ${c.tau}. Chance does not explain it.`,
        c => md`**Exchangeability.** The simulation has a second common cause, $U$, which was not recorded. Adjusting for $Z$ and $U$ gives ${fmt(c.exZU, 2)} (standard error ${fmt(c.exZUse, 2)}). Given $Z$ alone, the treated had higher $U$ and would have scored higher anyway.`,
      ],
      ask: md`The propensity scores looked healthy. Why did that check not reveal the problem?`,
      options: [
        { text: 'The scores were estimated from Z, so they describe overlap in Z only. The score cannot establish balance on an unmeasured U', correct: true, why: md`Positivity and exchangeability are separate conditions. Overlap in the measured variables says nothing about variables that were not measured.` },
        { text: 'The check was done badly: with a hidden confounder the scores should pile up near 0 and 1', misconception: 'propensity-balances-unobserved', why: md`A propensity score is built from measured covariates and balances only those. A hidden cause of treatment can coexist with ordinary-looking scores estimated from $Z$.` },
        { text: 'With more units the adjusted estimate would have reached the true effect', misconception: 'more-data-fixes-bias', why: c => md`The standard error is already ${fmt(c.exZse, 2)}. More units of the same kind would tighten the estimate around the same wrong value.` },
      ],
    },
    {
      kind: 'table', phase: 'practice', id: 'positivity-strata', support: true,
      title: 'Check positivity in a table',
      body: c => md`
A study adjusts for $Z$, recorded in three levels. Counts of units:

- ${c.strata.map(r => `**${r.label}:** ${r.t} treated, ${r.u} untreated`).join('\n- ')}

Use each stratum’s observed share treated to estimate its propensity score, $P(T = 1 \mid Z = z)$. Positivity needs it strictly between 0 and 1 in every stratum.

Fill in the propensity score of each stratum.`,
      rows: c => c.strata.map(r => r.label),
      cols: ['P(T = 1 | Z)'],
      cells: c => c.strata.map(r => [{ value: r.e, tol: 0.006 }]),
      hints: [md`Divide the treated count by the total of the stratum.`],
      feedback: {
        right: c => md`${c.strata.map(r => `${r.t}/${r.t + r.u} = ${fmt(r.e, 2)}`).join(', ')}. The sample has no untreated units in the last stratum. A comparison there requires extrapolation or more data. The empty cell alone cannot tell us whether untreated units are impossible in that population.`,
        wrong: md`Each cell is treated divided by treated plus untreated, within that stratum.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'extrapolation-bias',
      title: 'Why the same model turns biased',
      body: c => md`
${c.nPos} simulated units in which $Z$ almost decides treatment. The regression $Y \sim T + Z$ fits two parallel straight lines. The true curves (dashed) bend upwards at high $Z$, and the true gap between them is ${c.tau} everywhere.

With treatment assigned by coin flip, this regression averaged ${fmt(c.first.regMean, 2)} over ${c.seeds} datasets. Here it averages **${fmt(c.last.regMean, 2)}**. The model is the same. Why is it now biased?`,
      widget: c => ({ type: 'fnplot', params: { height: 300, directLabels: false, view: () => c.scatter(true) } }),
      options: [
        { text: 'Each line is fitted where its own group lives and then extended into the other group\'s territory, where the straight-line assumption is wrong', correct: true, why: md`Random assignment gives the two groups the same distribution of $Z$ in expectation. Here the groups occupy different parts of a curved trend. Extending a fitted straight line into sparse regions can distort the estimated gap.` },
        { text: 'There are too few units', misconception: 'more-data-fixes-bias', why: c => md`There are ${c.nPos} units at both settings. More data of the same kind would make the wrong answer more precise, not more correct.` },
        { text: 'Z stopped being a confounder', misconception: 'slip', why: md`$Z$ is a stronger confounder than before, since it now almost decides the treatment. Adjusting for it is still right. The trouble is that the adjustment has no data to work with.` },
      ],
      hints: [md`Look at where the solid lines and dashed curves part, and which points are there to hold the lines in place.`],
    },
    {
      kind: 'numeric', phase: 'practice', id: 'sutva-rollout',
      title: 'Interference',
      body: c => md`
${c.pairs} households of two people (simulated). Each person is randomly offered a therapy or not. A person's wellbeing score rises by **${c.direct}** if they are treated, and by **${c.spill}** if their partner is treated, because living with someone who is doing better helps.

Treatment is randomised, so comparing treated with untreated people is fair. It gives ${fmt(c.sutvaNaive, 2)}.

By how much would the average score rise if **everyone** were treated, compared with no one?`,
      answer: c => ({ value: c.rollout, tol: 0.05 }),
      digits: 1,
      hints: [md`If everyone is treated, each person is treated and so is their partner.`],
      feedback: {
        right: c => md`$${c.direct} + ${c.spill} = ${c.rollout}$. The randomised comparison gave about ${fmt(c.sutvaNaive, 1)}, because the untreated group also contains people with a treated partner. With interference, "the effect of treatment" is no longer one number, and a clean experiment can answer a different question from the one you meant. The usual fix is to randomise whole clusters, here households.`,
        wrong: c => md`Each person gains ${c.direct} from their own treatment and ${c.spill} from their partner's: ${c.rollout} in total. The treated-versus-untreated comparison (${fmt(c.sutvaNaive, 2)}) misses the second part.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'versions-of-treatment',
      title: 'One version of treatment',
      body: md`
A study codes its treatment as "won a car: yes or no" and measures how pleased people are. Some winners received a new electric car, others a rusty twenty-year-old one without wheels.

What is the problem with the estimated "effect of winning a car"?`,
      options: [
        { text: 'The label covers different treatments, so the estimate is a blend that depends on the mix of cars in this study', correct: true, why: md`This is a failure of **consistency**: a unit labelled "treated" must have one well-defined outcome under treatment. With hidden versions, the estimate does not transfer to a setting with a different mix, and it describes neither car.` },
        { text: 'Winners and non-winners are not comparable', misconception: 'slip', why: md`That would be an exchangeability problem. Even in a perfectly fair lottery, the trouble with the two kinds of car remains.` },
        { text: 'One winner\'s prize changes another winner\'s reaction', misconception: 'slip', why: md`That would be interference. Here each person reacts to their own prize. The issue is that "prize" is not one thing.` },
      ],
      hints: [md`Ask what exactly a unit received when its treatment column says 1.`],
    },
    {
      kind: 'choice', phase: 'transfer', id: 'missing-planes',
      title: 'The missing planes',
      body: c => md`
1943. Bombers come back from missions with bullet holes, and the returning planes show few hits around the engines. The engineers have a limited amount of armour.

In a simulation of ${c.nW} planes, the ${c.wald.nBack} that came back had on average **${fmt(c.wald.hitsBack, 0)}** engine hits, and none of them had more than ${fmt(c.wald.maxBack, 0)}.

Where should the armour go?`,
      options: [
        { text: 'On the engines', correct: true, why: c => md`
This was the statistician Abraham Wald's answer: ask where the missing holes are. In the simulation the planes that were lost had on average **${fmt(c.wald.hitsLost, 0)}** engine hits. Few engine hits among the returned planes means that planes hit there mostly did not return.

Engine hits and overall damage both decide whether a plane comes back, so "came back" is a collider, and a sample of returned planes is conditioned on it (colliders are the subject of the lesson on chains, forks and colliders). **Selection bias** is conditioning on a collider through who gets into the sample. Here it has a name of its own, survivorship bias.

The collider need not sit between the variables you study. If treatment and outcome have **no** edge between them but both cause $C$, keeping only units with $C = 1$ makes them dependent anyway, so selection can create an association from nothing. Selecting on a descendant of $C$ does the same, more weakly.` },
        { text: 'Where the returning planes show the most holes', misconception: 'survivors-are-everyone', why: md`Those holes are in places a plane can be hit and still fly home. The planes hit elsewhere are not in the sample.` },
        { text: 'Evenly: the data show engines are rarely hit', misconception: 'survivors-are-everyone', why: md`The data show that engines are rarely hit *among planes that came back*. That is a different population from all planes that flew.` },
      ],
      hints: [md`Which planes are not in the data, and what would their holes look like?`],
    },
    {
      kind: 'choice', phase: 'transfer', id: 'which-is-checkable',
      title: 'What the records can confirm',
      body: md`
A city evaluates a job-training programme from its records of people who registered as unemployed and found work within a year: who enrolled in training, their later earnings, and an adjustment set $Z$ of age, education and earlier earnings.

Which of these can be checked directly from the records?`,
      options: [
        { text: 'Sample overlap in Z, meaning whether both enrolled and non-enrolled people occur across the observed range of Z', correct: true, why: md`Estimate the propensity score and look at its distribution in each group. This shows overlap in the variables that were measured. With many covariates it gets harder, because empty regions are everywhere in high dimensions.` },
        { text: 'Exchangeability: that nothing unmeasured, such as motivation, affects both enrolling and earnings', misconception: 'propensity-balances-unobserved', why: md`An unmeasured variable is by definition not in the records. This assumption comes from the diagram and from subject knowledge. Sensitivity analysis can ask how strong a hidden confounder would have to be, but it cannot rule one out.` },
        { text: 'That keeping only people who found work did not distort the comparison', misconception: 'sample-shows-its-selection', why: md`The people who were filtered out are not in the records, so the records alone cannot show what the filter did. Training and earning prospects may both affect finding work, which would make the filter a collider. You need to know how the sample was formed.` },
      ],
      hints: [md`Two of these are about things that are absent from the records.`],
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-assumptions',
      title: 'From memory',
      body: md`Without looking back: name the conditions an adjusted estimate of a causal effect rests on, say in a sentence what each one requires, and say which of them can be checked from the data.`,
      model: md`
**Positivity** (overlap): at every value of the adjustment variables, both treatments have probability strictly between 0 and 1. Otherwise the estimate rests on extrapolation. Estimated propensity scores help diagnose sample overlap but cannot prove population positivity.

**Exchangeability**: given the adjustment set, treated and untreated units are comparable, which this course reads as no unmeasured confounding. **SUTVA**: no interference between units, and one version of treatment. **No selection bias**: the sample was not formed by conditioning on a collider.

These three cannot be confirmed from the data in hand. They rest on the diagram and on knowing how the data came about.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: c => md`
- **Positivity (overlap):** each treatment has positive probability at every relevant value of the adjustment variables. Even weak overlap can make estimates unstable. The typical error of weighting went from ${fmt(c.first.ipwRmse, 2)} to ${fmt(c.last.ipwRmse, 2)} as overlap weakened, at the same sample size. Use estimated scores to inspect sample overlap.
- **Exchangeability:** given the adjustment set, no unmeasured confounding. It cannot be checked from the data. Adjusting for $Z$ alone gave ${fmt(c.exZ, 2)} for a true ${c.tau}, with good overlap.
- **SUTVA:** no interference between units, and one version of treatment. When it fails, "the effect" is not a single well-defined number.
- **Selection bias:** conditioning on a collider through who is in the sample. The units that would show it are the ones you do not have.

Next: matching, a way to pair comparable units from the two groups where overlap exists.`,
    },
  ],
};
