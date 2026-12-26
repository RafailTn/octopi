import { md, fmt, pct } from '../../../app/runtime/md.js';

// Two decimals without a signed zero.
const f2 = x => fmt(Math.abs(x) < 0.005 ? 0 : x, 2);

export default {
  id: 'c13-four-steps',
  title: 'Model, identify, estimate, refute',
  track: 'causal',
  minutes: 15,
  question: 'An estimate survives every robustness check you throw at it. Does that make it right?',
  summary: 'Run a causal analysis as four separate steps, say which step each mistake belongs to, and say what a passed refutation test does and does not tell you.',
  prereqs: ['c12-do-calculus-iv'],
  sources: [{ book: 'molak', chapter: 7 }, { note: '07 - The Four-Step Process of Causal Inference' }],
  misconceptions: {
    'better-estimator-fixes-estimand': 'Expecting a more flexible estimator to repair a wrong adjustment set',
    'refuters-useless': 'Concluding that refutation tests carry no information because passing proves nothing',
  },

  setup({ E }) {
    const S = E.summary;
    // The five-variable example: S and Q upstream, P a common effect of X and Y. True effect of X on Y: 0.7.
    const graph = 'S -> Q; S -> Y; Q -> X; Q -> Y; X -> Y; X -> P; Y -> P';
    const pos = { S: [0.5, 0.0], Q: [0.2, 0.38], X: [0.08, 0.7], Y: [0.92, 0.7], P: [0.5, 1.0] };
    const g = E.dag.parse(graph);
    const model = E.scm.linearScm({ Q: { S: 0.8 }, X: { Q: 0.9 }, Y: { X: 0.7, Q: 0.8, S: 0.6 }, P: { X: 0.8, Y: 0.8 } }, { order: ['S', 'Q', 'X', 'Y', 'P'] });
    const truth = model.totalEffect('X', 'Y');
    const n = 1000, reps = 100, keep = 0.8;
    const d = model.simulate(n, 'c13-world');
    const est = (x, y, cols) => E.causal.regressionAdjust(x, y, cols).effect;
    const inRange = (v, xs) => v >= S.quantile(xs, 0.025) && v <= S.quantile(xs, 0.975);

    // Three analyses of the same data, each put through the same three refuters.
    const analyses = [
      { key: 'adjust for Q', set: ['Q'] },
      { key: 'adjust for nothing', set: [] },
      { key: 'adjust for Q and P', set: ['Q', 'P'] },
    ].map(a => {
      const cols = a.set.map(k => d[k]);
      const fit = E.causal.regressionAdjust(d.X, d.Y, cols);
      const rng = new E.RNG(`c13-refute-${a.set.join('')}`);
      const placebo = [], common = [], subset = [];
      const m = Math.round(keep * n);
      for (let r = 0; r < reps; r++) {
        placebo.push(est(rng.shuffle(d.X), d.Y, cols));                                     // treatment replaced by a shuffled copy
        common.push(est(d.X, d.Y, [...cols, Array.from({ length: n }, () => rng.normal())])); // an invented covariate added
        const idx = rng.permutation(n).slice(0, m);                                         // a random 80% of the rows
        subset.push(est(idx.map(i => d.X[i]), idx.map(i => d.Y[i]), cols.map(c => idx.map(i => c[i]))));
      }
      const runs = { 'placebo treatment': placebo, 'random common cause': common, 'data subset': subset };
      const range = {};
      for (const k of Object.keys(runs)) range[k] = { lo: S.quantile(runs[k], 0.025), hi: S.quantile(runs[k], 0.975), min: S.min(runs[k]), max: S.max(runs[k]), mid: S.mean(runs[k]) };
      return {
        ...a, valid: E.dag.isBackdoorSet(g, 'X', 'Y', a.set), effect: fit.effect, se: fit.se, runs, range,
        placeboMean: S.mean(placebo), placeboLo: S.quantile(placebo, 0.025), placeboHi: S.quantile(placebo, 0.975),
        commonShift: Math.max(...common.map(v => Math.abs(v - fit.effect))),
        subsetLo: S.min(subset), subsetHi: S.max(subset),
        pass: { 'placebo treatment': inRange(0, placebo), 'random common cause': inRange(fit.effect, common), 'data subset': inRange(fit.effect, subset) },
      };
    });
    const refuters = ['placebo treatment', 'random common cause', 'data subset'];

    // Practice: the same diagram with one more common cause of X and Y.
    const graphB = graph + '; W -> X; W -> Y';
    const posB = { ...pos, W: [0.62, 0.36] };
    const setsB = E.dag.adjustmentSets(E.dag.parse(graphB), 'X', 'Y');

    // Practice: the chapter's first example. U is unobserved, Z carries the whole effect.
    const graphGps = 'U -> X; U -> Y; X -> Z; Z -> Y';
    const gGps = E.dag.parse(graphGps);
    const gps = {
      backdoor: E.dag.adjustmentSets(gGps, 'X', 'Y', { observed: ['X', 'Z', 'Y'] }).length,
      frontdoor: E.dag.isFrontdoorSet(gGps, 'X', 'Y', ['Z']),
      instrument: E.dag.isInstrument(gGps, 'Z', 'X', 'Y'),
    };

    // Transfer: fit on 800 units, score predictions on the 200 held out.
    const nTrain = 800, tr = Array.from({ length: nTrain }, (_, i) => i), te = Array.from({ length: n - nTrain }, (_, i) => nTrain + i);
    const yTe = te.map(i => d.Y[i]), sst = S.variance(yTe) * (yTe.length - 1);
    const holdout = [['X'], ['X', 'Q'], ['X', 'Q', 'P']].map(names => {
      const f = E.fit.olsCols(names.map(k => tr.map(i => d[k][i])), tr.map(i => d.Y[i]));
      const sse = te.reduce((s, i) => s + (d.Y[i] - f.beta[0] - names.reduce((a, k, j) => a + f.beta[j + 1] * d[k][i], 0)) ** 2, 0);
      return { label: `Y on ${names.join(', ').replace(/, ([^,]*)$/, ' and $1')}`, coef: f.beta[1], r2: 1 - sse / sst };
    });

    // A fragile estimate: thirty units with no relation between X and Y, plus one far-out unit.
    const fr = new E.RNG('c13-fragile'), m2 = 30;
    const fx = Array.from({ length: m2 }, () => fr.normal()), fy = Array.from({ length: m2 }, () => fr.normal());
    fx[0] = 6; fy[0] = 7;
    const keep2 = 24;
    const slope = idx => E.fit.simpleRegression(idx.map(i => fx[i]), idx.map(i => fy[i]));
    const all = Array.from({ length: m2 }, (_, i) => i);
    const subsetOf = k => (k === 0 ? all : new E.RNG(`c13-fragile-sub-${k}`).permutation(m2).slice(0, keep2));
    const fragFull = slope(all).slope, fragRest = slope(all.slice(1)).slope;
    const fragSubs = Array.from({ length: 200 }, (_, k) => slope(subsetOf(k + 1)).slope);
    let firstDrop = 1;
    while (subsetOf(firstDrop).includes(0)) firstDrop++;

    return {
      graph, pos, truth, n, reps, keep, analyses, refuters, graphB, posB, setsB, graphGps, gps, nTrain, holdout,
      sets: E.dag.adjustmentSets(g, 'X', 'Y'),
      good: analyses[0], naive: analyses[1], coll: analyses[2],
      fx, fy, m2, keep2, subsetOf, slope, fragFull, fragRest, fragSubs, firstDrop,
      fragLo: S.min(fragSubs), fragHi: S.max(fragSubs), fragCollapse: fragSubs.filter(v => v < fragFull / 2).length / fragSubs.length,
    };
  },

  claims: [
    c => Math.abs(c.truth - 0.7) < 1e-12,
    c => JSON.stringify(c.sets) === '[["Q"]]',
    c => JSON.stringify(c.setsB) === '[["Q","W"]]',
    c => c.gps.backdoor === 0 && c.gps.frontdoor === true && c.gps.instrument === false,
    c => c.good.valid === true && c.naive.valid === false && c.coll.valid === false,
    c => Math.abs(c.good.effect - c.truth) < 1.96 * c.good.se,                 // the right analysis recovers the truth
    c => c.naive.effect > c.truth + 0.5,                                        // the open backdoor inflates it
    c => c.coll.effect < 0,                                                     // collider adjustment flips the sign
    c => c.analyses.every(a => Math.abs(a.placeboMean) < 0.02),                 // placebo effect vanishes for all three
    c => c.analyses.every(a => a.commonShift < 0.02),                           // a random covariate moves nothing
    c => c.analyses.every(a => c.refuters.every(r => a.pass[r])),               // every analysis passes every refuter
    c => c.analyses.every(a => a.subsetHi - a.subsetLo < 0.12),
    c => c.holdout[2].r2 > c.holdout[1].r2 + 0.02 && c.holdout[1].r2 > c.holdout[0].r2,   // the collider model predicts best
    c => c.holdout[2].coef < 0 && Math.abs(c.holdout[1].coef - c.truth) < 0.12 && c.holdout[0].coef > c.truth + 0.5,
    c => c.fragFull > 0.5 && Math.abs(c.fragRest) < 0.25,                       // the slope is carried by one unit
    c => c.fragCollapse > 0.1 && c.fragCollapse < 0.35,
    c => c.fragLo < 0.25 && c.fragHi > 0.6,
    c => c.firstDrop >= 1 && !c.subsetOf(c.firstDrop).includes(0),
  ],

  steps: [
    {
      kind: 'read', phase: 'hook',
      title: 'Two answers, three checks',
      body: c => md`
Two analysts estimate the effect of $X$ on $Y$ from the same ${c.n.toLocaleString('en-GB')} **simulated** units. They adjust for different variables and disagree:

- Analyst A reports **${fmt(c.good.effect, 2)}**.
- Analyst B reports **${fmt(c.naive.effect, 2)}**.

At least one of them is far from the truth. To find out who, both run three standard robustness checks:

1. **Placebo treatment.** Replace $X$ by a shuffled copy and estimate again. The "effect" should be about zero.
2. **Random common cause.** Add a column of random numbers as an extra control. The estimate should not move.
3. **Data subset.** Estimate again on a random ${pct(c.keep, 0)} of the rows. The estimate should not move.`,
    },
    {
      kind: 'predict', phase: 'hook',
      title: 'Who passes?',
      body: c => md`
Two analysts estimate the same effect from the same data and get ${fmt(c.good.effect, 2)} and ${fmt(c.naive.effect, 2)}. Each runs three checks on their own analysis: a shuffled treatment should give zero, a random extra control should change nothing, and a random ${pct(c.keep, 0)} subset should give the same answer.

What do you expect?`,
      options: [
        { text: 'The analysis that is far from the truth fails at least one check', misconception: 'refutation-is-proof', why: md`That is what one would hope from a validation step. These checks do not work like a validation set, as you are about to see.` },
        { text: 'Both analyses pass all three checks', correct: true, why: md`Each check disturbs the data and watches whether the estimating procedure reacts sensibly. A procedure can react sensibly and still be aimed at the wrong quantity.` },
        { text: 'Both analyses fail, because random columns and shuffles always shift an estimate', why: md`They shift it only by noise. A random column is related to nothing, so adjusting for it removes nothing.` },
      ],
      reveal: md`The world is simulated, so the true effect is known and each analysis can be judged. Run the checks yourself.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'Can the checks tell right from wrong?',
      body: c => md`
The data come from this world: $S$ and $Q$ are upstream of $X$ and $Y$, and $P$ is caused by both. The true effect of $X$ on $Y$ is **${fmt(c.truth, 1)}**.

Three analyses of the same data: analyst A adjusted for $Q$, analyst B for nothing, and a third adjusts for $Q$ and $P$. The histogram shows ${c.reps} runs of the chosen check. The lines mark the analysis's own estimate and the true effect.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          controls: [
            { id: 'analysis', label: 'analysis', options: c.analyses.map(a => a.key), value: c.analyses[0].key },
            { id: 'refuter', label: 'check', options: c.refuters, value: 'data subset' },
          ],
          height: 280,
          view: s => {
            const a = c.analyses.find(q => q.key === s.analysis), runs = a.runs[s.refuter];
            const w = 0.02, lo = -0.4, nb = 110, hs = new Array(nb).fill(0);
            for (const v of runs) { const b = Math.floor((v - lo) / w); if (b >= 0 && b < nb) hs[b]++; }
            const top = Math.max(...hs);
            const expected = s.refuter === 'placebo treatment' ? 'zero' : 'the original estimate';
            return {
              x: [lo, lo + nb * w], y: [0, top * 1.35], xLabel: 'estimate after the check changed the data', yLabel: 'runs',
              bars: { xs: hs.map((_, i) => lo + (i + 0.5) * w), hs, width: w },
              vlines: [{ x: a.effect, label: `estimate ${a.effect.toFixed(2)}`, labelY: 0 }, { x: c.truth, label: 'true effect', dash: true, labelY: 1 }],
              readout: md`**${a.key}** gives ${fmt(a.effect, 2)} (true effect ${fmt(c.truth, 1)}). After **${s.refuter}** the estimates run from ${f2(Math.min(...runs))} to ${f2(Math.max(...runs))}; a sound analysis should give ${expected}. Verdict: **${a.pass[s.refuter] ? 'passes' : 'fails'}**.`,
              out: { wrong: !a.valid, passes: a.pass[s.refuter] },
            };
          },
        },
      }),
      goal: 'Show an analysis that is wrong about the effect passing the placebo treatment check.',
      done: (c, w) => w.wrong && w.refuter === 'placebo treatment' && w.passes,
      solution: c => ({ analysis: c.analyses[1].key, refuter: 'placebo treatment' }),
      feedback: {
        right: c => md`
Both wrong analyses pass all three checks. "Adjust for nothing" reports ${fmt(c.naive.effect, 2)} and "adjust for Q and P" reports ${fmt(c.coll.effect, 2)}, against a true ${fmt(c.truth, 1)}, and no check complains.

The reason: these checks disturb the data and watch the *procedure*. A confounded regression is a perfectly stable procedure aimed at the wrong quantity. Shuffle its treatment and it gives zero. Add noise columns or drop rows and it does not move.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'Four jobs, kept apart',
      body: md`
The three analyses differed in what they adjusted for, and that was decided before any check ran. Libraries such as DoWhy make this explicit by splitting an analysis into four steps, one call each.

1. **Model.** Draw the causal diagram. This is where your assumptions go.
2. **Identify.** From the diagram alone, work out which observable quantity equals the effect. That quantity is the **estimand**, for example "the association of $X$ and $Y$ at fixed $Q$".
3. **Estimate.** Apply a statistical method to the data to turn the estimand into a number, the **estimate**.
4. **Refute.** Try to break the result with checks it ought to survive. The checks are called **refuters**.

Each step can fail in its own way, and a later step cannot repair an earlier one.`,
      widget: { type: 'code', params: { file: 'c13-four-steps-dowhy.py', start: 1, highlight: [4, 9, 12, 17], caption: 'the four steps in DoWhy' } },
    },
    {
      kind: 'read', phase: 'name',
      title: 'Two families of refuter',
      body: c => md`
The figure shows the three refuters applied to the correct analysis (adjust for $Q$, estimate ${fmt(c.good.effect, 2)}). Each bar spans the middle 95% of ${c.reps} runs, the thin line all of them.

- A [[a:nullifying]] refuter changes the data so that the true effect is zero, and checks that the estimate follows. The placebo treatment is one: its runs average ${f2(c.good.placeboMean)}.
- An [[b:invariant]] refuter changes something that should not matter, and checks that the estimate stays put. Random common cause: the estimate never moved by more than $${fmt(c.good.commonShift, 3)}$. Data subset: it stayed between ${fmt(c.good.subsetLo, 2)} and ${fmt(c.good.subsetHi, 2)}.

A failed refuter is evidence of a problem. A passed one says only that this attempt to break the result failed. None of them examines the diagram.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          height: 230,
          view: () => ({
            x: [-0.25, 1], y: [-0.6, 2.6], xLabel: 'estimate after the refuter changed the data',
            yCats: ['data subset', 'random common cause', 'placebo treatment'],
            intervals: c.refuters.map((r, i) => { const q = c.good.range[r]; return { y: 2 - i, lo: q.lo, hi: q.hi, mid: q.mid, lo2: q.min, hi2: q.max, color: i === 0 ? 0 : 1 }; }),
            vlines: [{ x: 0, label: 'zero', dash: true, labelY: 0 }, { x: c.good.effect, label: `estimate ${c.good.effect.toFixed(2)}`, labelY: 0 }],
          }),
        },
      }),
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example: all four steps',
      body: c => md`
Run the four steps for the effect of $X$ on $Y$ in the simulated world of ${c.n.toLocaleString('en-GB')} units, where the true effect is ${fmt(c.truth, 1)}.`,
      widget: c => ({ type: 'dag', params: { graph: c.graph, pos: c.pos, exposure: 'X', outcome: 'Y', mode: 'view', conditioned: ['Q'], height: 300 } }),
      lines: [
        md`**Model.** The diagram: $S \rightarrow Q$, $S \rightarrow Y$, $Q \rightarrow X$, $Q \rightarrow Y$, $X \rightarrow Y$, and $P$ caused by both $X$ and $Y$.`,
        md`**Identify.** Two backdoor paths, $X \leftarrow Q \rightarrow Y$ and $X \leftarrow Q \leftarrow S \rightarrow Y$. Both pass through $Q$, so adjusting for $Q$ blocks them. $P$ is a collider on $X \rightarrow P \leftarrow Y$: leave it alone. The estimand is the association of $X$ and $Y$ at fixed $Q$.`,
        c => md`**Estimate.** A linear regression of $Y$ on $X$ and $Q$: the coefficient of $X$ is ${fmt(c.good.effect, 2)}.`,
        c => md`**Refute.** Placebo treatment: 95% of ${c.reps} shuffles give between ${f2(c.good.placeboLo)} and ${f2(c.good.placeboHi)}, around zero as it should be. Random common cause and data subset leave the estimate where it was. No refuter found a problem.`,
      ],
      ask: md`Suppose every value in the data were replaced by random noise, keeping the column names. Which step would still give exactly the same result?`,
      options: [
        { text: 'Identify', correct: true, why: md`Identification reads only the diagram. The estimand "adjust for $Q$" is a consequence of your assumptions, not of the data. That is why it can be done, and checked, before any data exist.` },
        { text: 'Estimate', misconception: 'slip', why: md`Estimation is where the data come in: it fits a model to them, so noise in gives noise out.` },
        { text: 'Refute', misconception: 'slip', why: md`Each refuter changes the data in some way and estimates again, so it depends on the data as much as the estimate does.` },
      ],
    },
    {
      kind: 'interact', phase: 'practice', id: 'identify-by-hand', support: true,
      title: 'Identify by hand',
      body: md`
Step 1 is done for you: here is a diagram. You want the effect of $X$ on $Y$.

Do step 2. A valid adjustment set blocks every non-causal path between $X$ and $Y$, leaves the causal path open, and contains nothing caused by $X$. A chain or fork is blocked by adjusting for its middle node. A collider (two arrows meeting) blocks its path until you adjust for it.

**Click nodes to adjust for them until the set is valid.** You need no data for this.`,
      widget: c => ({ type: 'dag', params: { graph: c.graphB, pos: c.posB, exposure: 'X', outcome: 'Y', mode: 'condition' } }),
      check: (c, w) => (w.validBackdoor ? true : { ok: false, msg: w.conditioned.includes('P') ? md`$P$ is caused by both $X$ and $Y$: a collider. Adjusting for it opens $X \rightarrow P \leftarrow Y$.` : md`${w.nOpenBackdoor} non-causal path${w.nOpenBackdoor === 1 ? ' is' : 's are'} still open. Look at the rows of the path list that say "open".` }),
      solution: c => ({ conditioned: c.setsB[0] }),
      wrongExample: () => ({ conditioned: ['Q', 'W', 'P'] }),
      hints: [md`Two of the backdoor paths leave $X$ through $Q$. One more leaves through $W$.`, md`$P$ is a common effect of $X$ and $Y$. Leave it alone.`],
      feedback: {
        right: c => md`$\{${c.setsB[0].join(', ')}\}$ is the smallest valid set: $Q$ blocks both paths that run through it, and $W$ blocks the fork $X \leftarrow W \rightarrow Y$. The estimand is "the association between $X$ and $Y$ at fixed $Q$ and $W$". DoWhy's \`identify_effect()\` does this search for you.`,
        wrong: md`Not yet. Check each row of the path list.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'which-estimand',
      title: 'What identification returns',
      body: md`
DoWhy's \`identify_effect()\` looks for three kinds of estimand: backdoor, frontdoor and instrumental variable.

You give it this diagram for the effect of $X$ on $Y$. $U$ is declared in the graph but is **not** a column of the data. Which kind of estimand does it find?`,
      widget: c => ({ type: 'dag', params: { graph: c.graphGps, pos: { U: [0.5, 0.0], X: [0.08, 0.9], Z: [0.5, 0.9], Y: [0.92, 0.9] }, exposure: 'X', outcome: 'Y', unobserved: ['U'], mode: 'view', showVerdict: false, height: 230 } }),
      options: [
        { text: 'Frontdoor only', correct: true, why: md`No measured variable blocks $X \leftarrow U \rightarrow Y$, so there is no backdoor set. $Z$ is caused by $X$, so it is not an instrument for $X$. But $Z$ intercepts the only causal path, has no open backdoor from $X$, and its backdoor to $Y$ is blocked by $X$. Declaring $U$ in the graph, though it is unmeasured, is what tells the library to avoid the backdoor route.` },
        { text: 'Backdoor, adjusting for Z', misconception: 'mediator-as-confounder', why: md`$Z$ lies on the causal path $X \rightarrow Z \rightarrow Y$, not on the backdoor path. Adjusting for it would remove the effect and leave the confounding.` },
        { text: 'Instrumental variable, with Z as the instrument', misconception: 'instrument-any-predictor', why: md`An instrument for $X$ must reach $Y$ only through $X$. Here $Z$ is downstream of $X$ and affects $Y$ directly.` },
        { text: 'None: with an unobserved confounder nothing can be identified', why: md`An unmeasured confounder rules out the backdoor here, not identification as a whole. A mediator that carries the whole effect opens the frontdoor.` },
      ],
      hints: [md`Where does $Z$ sit: before $X$, between $X$ and $Y$, or after $Y$?`],
    },
    {
      kind: 'choice', phase: 'practice', id: 'better-estimator-wrong-estimand',
      title: 'Which step went wrong?',
      body: c => md`
In a simulated world of ${c.n.toLocaleString('en-GB')} units the true effect of $X$ on $Y$ is ${fmt(c.truth, 1)}, and $Q$ is a common cause of both. A linear regression of $Y$ on $X$ and $Q$ gives **${fmt(c.good.effect, 2)}**.

A colleague skipped identification, regressed $Y$ on $X$ alone and got **${fmt(c.naive.effect, 2)}**. They propose to fix it by swapping the linear regression for a flexible machine-learning model of $Y$ given $X$.

Will that help?`,
      options: [
        { text: 'No. Their estimand is wrong, and a better estimator only estimates the wrong quantity more accurately', correct: true, why: md`The association between $X$ and $Y$ really is about that large in this world. It is just not the causal effect, because the path through $Q$ is open. That is an identification error, and no estimator can undo it.` },
        { text: 'Yes. A flexible model can learn the confounding from the data', misconception: 'better-estimator-fixes-estimand', why: md`A model of $Y$ given $X$ never sees $Q$, however flexible it is. Which variables belong in the model is decided by the diagram, at step 2.` },
        { text: 'Yes, as long as it predicts Y better on held-out data', misconception: 'prediction-is-causation', why: md`Predictive accuracy does not identify causal effects. A model can predict $Y$ from $X$ very well by exploiting the confounded association.` },
      ],
      hints: [md`Ask which of the four steps went wrong for the colleague.`],
    },
    {
      kind: 'order', phase: 'practice', id: 'four-steps-order',
      title: 'The order of the steps',
      body: md`Put the four steps of a causal analysis in order.`,
      items: [
        'Model: draw the causal diagram that states your assumptions',
        'Identify: derive from the diagram which observable quantity equals the effect',
        'Estimate: compute that quantity from the data with a statistical method',
        'Refute: disturb the data and check that the estimate reacts as it should',
      ],
      hints: [md`Identification needs the diagram but not the data. Estimation needs the estimand.`],
      feedback: {
        right: md`Assumptions first, then the estimand, then the number, then the attempt to break it.`,
        wrong: md`You cannot derive an estimand without a diagram, cannot estimate without an estimand, and cannot refute an estimate you do not have yet.`,
      },
    },
    {
      kind: 'interact', phase: 'practice', id: 'fragile-subset',
      title: 'What a refuter can catch',
      body: c => md`
Refuters do catch some bad analyses. Here are ${c.m2} simulated units and a regression of $Y$ on $X$ with slope ${fmt(c.fragFull, 2)}.

The data subset refuter estimates again on a random part of the rows. Each press of **New subset** keeps a random ${c.keep2} of the ${c.m2} units (faded dots are left out) and fits the line again.

**Draw subsets until one leaves out the unit at the far top right.**`,
      widget: c => ({
        type: 'fnplot',
        params: {
          controls: [{ id: 'again', label: 'New subset', type: 'button' }],
          height: 300, directLabels: false,
          view: s => {
            const idx = c.subsetOf(s.again), inSet = new Set(idx), f = c.slope(idx);
            const out = c.fx.map((_, i) => i).filter(i => !inSet.has(i));
            return {
              x: [-3, 7], y: [-3.5, 8], xLabel: 'X', yLabel: 'Y',
              curves: [{ fn: x => f.intercept + f.slope * x, label: 'fitted line' }],
              points: [
                { xs: idx.map(i => c.fx[i]), ys: idx.map(i => c.fy[i]), color: 1, label: 'kept', r: 4.5 },
                { xs: out.map(i => c.fx[i]), ys: out.map(i => c.fy[i]), color: 'var(--muted)', opacity: 0.35, label: 'left out', r: 4.5 },
              ],
              readout: s.again === 0 ? md`All ${c.m2} units: slope **${fmt(f.slope, 2)}**.` : md`Subset ${s.again}: slope **${f2(f.slope)}** (all units: ${fmt(c.fragFull, 2)}).`,
              out: { dropped: !inSet.has(0), slope: f.slope },
            };
          },
        },
      }),
      check: (c, w) => (w.dropped === true ? true : { ok: false, msg: w.again === 0 ? md`No subset has been drawn yet. Press **New subset**.` : md`This subset still contains the far unit, and the slope is ${f2(w.slope)}. Draw another.` }),
      solution: c => ({ again: c.firstDrop }),
      hints: [md`Each subset leaves out 6 of the 30 units at random, so the far unit is left out about one time in five. Keep pressing.`],
      feedback: {
        right: (c, w) => md`
Without that one unit the slope is ${f2(w.slope)}. The other ${c.m2 - 1} units were simulated with no relation between $X$ and $Y$ at all.

Over 200 subsets the slope ranged from ${f2(c.fragLo)} to ${fmt(c.fragHi, 2)}, and in ${pct(c.fragCollapse, 0)} of them it fell below half the original. An estimate that depends on which rows you happen to keep fails the data subset refuter.`,
        wrong: md`Keep drawing subsets until the far unit is faded.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'passed-refuters-conclusion',
      title: 'Three passes',
      body: c => md`
A causal analysis gives an effect of ${fmt(c.naive.effect, 2)}. It passes three refuters: with a shuffled (placebo) treatment the effect is about zero, a random extra control does not move the estimate, and random ${pct(c.keep, 0)} subsets of the data give the same answer.

What can you conclude?`,
      options: [
        { text: 'These attempts to break it failed. Whether the diagram is right is still an open question', correct: true, why: c => md`In a simulated world with a true effect of ${fmt(c.truth, 1)}, a regression with an open backdoor path gave exactly this number and passed all three. A refuter can show that something is wrong. Surviving one shows only that this particular test found nothing.` },
        { text: 'The causal model is correct', misconception: 'refutation-is-proof', why: md`Refutation works like falsification in science: a failed test counts against the model, but a passed one does not prove it. The assumptions in the diagram (for example, no unmeasured confounder) are not examined by these three tests.` },
        { text: 'The estimate is close to the true effect', misconception: 'refutation-is-proof', why: c => md`In the simulated world this exact analysis passed all three tests while being off by ${fmt(c.naive.effect - c.truth, 2)}.` },
        { text: 'Nothing: refutation tests are uninformative', misconception: 'refuters-useless', why: md`They are informative when they fail. An estimate that changes with a random column, survives a shuffled treatment or depends on a few rows has been caught.` },
      ],
      hints: [md`What do these three tests disturb, and what do they never look at?`],
    },
    {
      kind: 'choice', phase: 'transfer', id: 'holdout-is-not-refutation',
      title: 'Borrowing a validation set',
      body: c => md`
A team used to predictive modelling validates its causal analysis the way it validates any model: fit on ${c.nTrain} units, score on the ${c.n - c.nTrain} held out. The data are **simulated**: $X$ raises $Y$ by ${fmt(c.truth, 1)}, $Q$ causes both $X$ and $Y$, and $P$ is caused by both $X$ and $Y$.

- **${c.holdout[0].label}:** coefficient of $X$ ${fmt(c.holdout[0].coef, 2)}, hold-out $R^2$ ${fmt(c.holdout[0].r2, 2)}
- **${c.holdout[1].label}:** coefficient of $X$ ${fmt(c.holdout[1].coef, 2)}, hold-out $R^2$ ${fmt(c.holdout[1].r2, 2)}
- **${c.holdout[2].label}:** coefficient of $X$ ${fmt(c.holdout[2].coef, 2)}, hold-out $R^2$ ${fmt(c.holdout[2].r2, 2)}

Which model's coefficient should be reported as the effect of $X$, and what did the hold-out score contribute?`,
      options: c => [
        { text: `${c.holdout[1].label}. The hold-out score measures prediction, and here it ranks a causally wrong model first`, correct: true, why: md`The diagram says: adjust for the common cause $Q$, leave the common effect $P$ alone. $P$ is partly made of $Y$, so it predicts $Y$ very well on new data too, while adjusting for it turns the coefficient of $X$ negative. Held-out data check whether a pattern repeats, not whether it is causal. Validation of a causal estimate has to come from the diagram and from attempts to refute it.` },
        { text: `${c.holdout[2].label}: the best hold-out score, so the most trustworthy coefficient`, misconception: 'prediction-is-causation', why: c => md`It predicts best because $P$ carries information about $Y$. Its coefficient of $X$ is ${fmt(c.holdout[2].coef, 2)} where the truth is ${fmt(c.truth, 1)}.` },
        { text: `${c.holdout[2].label}, provided it also passes the placebo, random-cause and subset refuters`, misconception: 'refutation-is-proof', why: c => md`It does pass all three in this simulation, and its coefficient is still ${fmt(c.coll.effect, 2)} on the full data. Neither a hold-out score nor these refuters examine the adjustment set.` },
        { text: `${c.holdout[0].label}: the fewest predictors, so the least risk of overfitting`, misconception: 'slip', why: c => md`Overfitting is not the problem here. This model leaves the backdoor path through $Q$ open and reports ${fmt(c.holdout[0].coef, 2)}.` },
      ],
      hints: [md`Which of the three models uses a valid adjustment set? Decide that from the description of $Q$ and $P$, before looking at the scores.`],
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-four-steps',
      title: 'From memory',
      body: md`Without looking back: name the four steps of a causal analysis and say what each one needs as input. Then name the two families of refuter with one example each, and say what a passed refuter does and does not show.`,
      model: md`
**Model**: draw the causal diagram, from subject knowledge. **Identify**: derive the estimand from the diagram alone, with no data. **Estimate**: compute the estimand from the data with a statistical method. **Refute**: disturb the data and check that the estimate reacts as it should.

A nullifying refuter, such as a placebo (shuffled) treatment, should drive the effect to zero. An invariant refuter, such as a random common cause or a data subset, should leave it unchanged.

A failed refuter is evidence of a problem. A passed one shows only that this attempt to break the result failed: an analysis with the wrong adjustment set can pass them all, because they do not examine the diagram.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: c => md`
- A causal analysis has four steps: **model** (the diagram), **identify** (the estimand, from the diagram alone), **estimate** (a number, from the estimand and the data), **refute** (attempts to break it).
- A mistake in identification cannot be fixed in estimation: the unadjusted regression gave ${fmt(c.naive.effect, 2)} for a true ${fmt(c.truth, 1)}, however well it was fitted.
- **Nullifying** refuters (placebo treatment) should drive the effect to zero. **Invariant** refuters (random common cause, data subset) should leave it where it was.
- A failed refuter is evidence of a problem. A passed one is not proof: all three analyses of the simulated world passed all three tests, and only one was right.
- A hold-out score does not fill the gap either. It measures prediction, and a causally wrong model can predict well.

What the refuters cannot check is the diagram itself. The next lesson looks at the assumptions every estimate rests on.

**Optional lab** in \`content/labs/c13-dowhy.py\`. Remove the confounder-to-outcome arrow from the assumed graph. Does the placebo expose the error?`,
    },
  ],
};
