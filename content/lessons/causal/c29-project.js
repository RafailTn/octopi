import { md, fmt } from '../../../app/runtime/md.js';

const LABELS = { T: 'tutoring (0/1)', Y: 'exam score', A: 'job hours', G: 'prior grades', M: 'study hours', C: 'shortlisted' };
const POS = { A: [0.3, 0], G: [0.7, 0], T: [0.06, 0.45], Y: [0.94, 0.45], M: [0.5, 0.7], C: [0.5, 1] };
const GIVEN = 'G -> T; G -> Y; T -> M; M -> Y; T -> Y; A; C';
const TARGET = [['G', 'T'], ['G', 'Y'], ['T', 'M'], ['M', 'Y'], ['T', 'Y'], ['A', 'T'], ['A', 'Y'], ['T', 'C'], ['Y', 'C']];
const SETS = ['nothing', 'A', 'A, G', 'A, G, M', 'A, G, C'];
const has = (edges, a, b) => edges.some(e => e[0] === a && e[1] === b);

export default {
  id: 'c29-project',
  title: 'A causal project, start to finish',
  track: 'causal',
  minutes: 16,
  question: 'Students who took tutoring score higher. How do you get from that table to a causal claim you can defend, and how do you say what would overturn it?',
  summary: 'Carry one causal question through the whole routine: estimand, graph, adjustment set, two estimators, a placebo refutation, and a statement of what would overturn the answer.',
  prereqs: ['c13-four-steps', 'c10-backdoor', 'c16-propensity-ipw', 'c14-assumptions', 'c28-hidden-confounding'],
  sources: [
    { book: 'molak', chapter: 15 },
    { book: 'molak', chapter: 7 },
    { note: '07 - The Four-Step Process of Causal Inference' },
    { note: '15 - Epilogue' },
    { note: '08 - Causal Models - Assumptions and Challenges' },
    { text: 'All data in this lesson are simulated from a known structural model; the tutoring scenario is a labelled stand-in, not a real study.' },
  ],
  misconceptions: {
    'estimators-agree-so-graph-right': 'Taking agreement between two estimators as evidence that the adjustment set is right',
    'procedure-is-estimand': 'Naming a procedure (a regression coefficient) when asked for the quantity to be estimated',
    'placebo-sees-hidden-confounding': 'Expecting a placebo or random-cause test to detect an unmeasured confounder or a wrong adjustment set',
  },

  setup({ E }) {
    const L = E.special.logistic, S = E.summary;
    // The generating model. `s` is the strength of a hidden common cause U (0 in the main world).
    const coef = { direct: 0.6, tm: 1.0, my: 0.5, aT: -0.8, gT: 0.8, aY: -0.7, gY: 0.9 };
    const world = (s, direct, my) => E.scm.scm({
      U: { f: (v, u) => u }, A: { f: (v, u) => u }, G: { f: (v, u) => u },
      T: { parents: ['A', 'G', 'U'], f: (v, u) => (u < L(coef.aT * v.A + coef.gT * v.G + s * v.U) ? 1 : 0), noise: r => r.uniform() },
      M: { parents: ['T'], f: (v, u) => coef.tm * v.T + u },
      Y: { parents: ['T', 'M', 'A', 'G', 'U'], f: (v, u) => direct * v.T + my * v.M + coef.aY * v.A + coef.gY * v.G + s * v.U + u },
      C: { parents: ['T', 'Y'], f: (v, u) => 0.7 * v.T + 0.7 * v.Y + u },
    });
    const n = 2000;
    const model = world(0, coef.direct, coef.my);
    const d = model.simulate(n, 'c29-world');
    const truth = model.ate('T', 'Y', 1, 0, 500, 7);            // shared noise: exact for this linear model
    const nTreated = S.sum(d.T);
    const naive = E.causal.naiveDifference(d.T, d.Y);
    const by = (k, t) => S.mean(d[k].filter((_, i) => d.T[i] === t));
    const groups = { g1: by('G', 1), g0: by('G', 0), a1: by('A', 1), a0: by('A', 0) };

    // The graph the learner should arrive at, and its adjustment sets.
    const g = { nodes: ['A', 'G', 'T', 'M', 'Y', 'C'], edges: TARGET };
    const adjSets = E.dag.adjustmentSets(g, 'T', 'Y');
    const validAll = E.dag.adjustmentSets(g, 'T', 'Y', { minimal: false });

    // Two estimators under five adjustment sets.
    const est = SETS.map(label => {
      const cols = label === 'nothing' ? [] : label.split(', ').map(k => d[k]);
      const r = E.causal.regressionAdjust(d.T, d.Y, cols);
      const e = cols.length ? E.causal.propensity(d.T, cols).e : d.T.map(() => nTreated / n);
      const w = E.causal.ipw(d.T, d.Y, e);
      return { label, reg: r.effect, lo: r.effect - 1.96 * r.se, hi: r.effect + 1.96 * r.se, ipw: w.effect, effN: w.effectiveN };
    });
    const main = est[2];
    const X = [d.A, d.G];

    // Refutation 1: placebo treatment (shuffle T, keep everything else, re-estimate).
    const rng = new E.RNG('c29-placebo');
    const nPlacebo = 100, nDots = 20;
    const placeboOf = (dd, r, keys = ['A', 'G']) => Array.from({ length: nPlacebo }, () => E.causal.regressionAdjust(r.shuffle(dd.T.slice()), dd.Y, keys.map(k => dd[k])).effect);
    const placebo = placeboOf(d, rng);
    const plMean = S.mean(placebo), plSd = S.sd(placebo);
    const plMaxAbs = Math.max(...placebo.map(Math.abs));
    const plDots = Array.from({ length: nDots }, (_, i) => S.quantile(placebo, (i + 0.5) / nDots));
    // Refutation 2: add a random common cause.
    const noise = Array.from({ length: n }, () => rng.normal());
    const rcc = E.causal.regressionAdjust(d.T, d.Y, [...X, noise]).effect;
    const zShown = Math.round(main.reg * 100) / 100 / (Math.round(plSd * 1000) / 1000);
    // The same placebo test run with the mediator wrongly included in the adjustment set.
    const plMed = S.mean(placeboOf(d, new E.RNG('c29-placebo-mediator'), ['A', 'G', 'M']));

    // Sensitivity: worlds where tutoring does nothing at all, but a hidden U of strength s pushes T and Y.
    const strengths = Array.from({ length: 21 }, (_, i) => i / 10);
    const sens = strengths.map(s => { const dd = world(s, 0, 0).simulate(n, 'c29-sens'); return E.causal.regressionAdjust(dd.T, dd.Y, [dd.A, dd.G]).effect; });
    const tipIndex = sens.findIndex(v => v >= main.reg);
    const tip = strengths[tipIndex];
    const dTip = world(tip, 0, 0).simulate(n, 'c29-sens');
    const plTip = placeboOf(dTip, new E.RNG('c29-placebo-tip'));
    const plTipMean = S.mean(plTip);
    // Benchmarks: how strongly do the measured confounders act, in the same units (log-odds on T, units of Y)?
    const pBeta = E.causal.propensity(d.T, X).fit.beta, yBeta = E.causal.regressionAdjust(d.T, d.Y, X).fit.beta;
    const bench = { aT: pBeta[1], gT: pBeta[2], aY: yBeta[2], gY: yBeta[3] };
    const benchMax = Math.max(...Object.values(bench).map(Math.abs));

    return { coef, n, nTreated, naive, truth, groups, adjSets, validAll, est, main, placebo, nPlacebo, nDots, plDots, plMean, plSd, plMaxAbs, plMed, rcc, zShown, strengths, sens, tip, tipIndex, plTipMean, bench, benchMax };
  },

  claims: [
    c => Math.abs(c.truth - (c.coef.direct + c.coef.tm * c.coef.my)) < 1e-9 && Math.abs(c.truth - 1.1) < 1e-9,
    c => c.nTreated > 900 && c.nTreated < 1100,
    c => c.naive / c.truth > 1.7 && c.naive / c.truth < 2 && Math.abs((c.naive - c.main.reg) / c.naive - 0.5) < 0.08,
    c => c.naive > c.truth + 0.8,                                              // the raw difference is far too large
    c => c.groups.g1 > c.groups.g0 + 0.4 && c.groups.a1 < c.groups.a0 - 0.4,   // the tutored had better prior grades and fewer job hours
    c => JSON.stringify(c.adjSets) === '[["A","G"]]' && c.validAll.length === 1,   // the only valid backdoor set
    c => c.est[2].lo < c.truth && c.truth < c.est[2].hi,                       // the regression interval covers the truth
    c => Math.abs(c.est[2].ipw - c.truth) < 0.1 && Math.abs(c.est[2].ipw - c.est[2].reg) < 0.1,
    c => c.est[0].reg > 1.5 && c.est[0].ipw > 1.5 && c.est[1].reg > 1.5 && c.est[1].ipw > 1.5,   // too few adjustments: both too high
    c => c.est[3].reg < 0.75 && c.est[3].ipw < 0.75 && c.est[4].reg < 0.75 && c.est[4].ipw < 0.75,   // mediator or collider: both too low
    c => c.est[3].hi < c.truth && c.est[4].hi < c.truth && c.est[1].lo > c.truth,
    c => Math.abs(c.est[3].reg - c.coef.direct) < 0.1,                         // adjusting for M leaves the direct effect
    c => Math.abs(c.est[3].reg - c.est[3].ipw) < 0.15,                         // and the two estimators still agree there
    c => Math.abs(c.plMean) < 0.02 && c.plSd < 0.07 && c.plMaxAbs < 0.2,       // placebo estimates sit at zero
    c => Math.abs(c.plMed) < 0.02,                                             // also with the wrong adjustment set
    c => c.zShown > 15 && Math.abs(c.zShown - c.main.reg / c.plSd) < 0.3,
    c => Math.abs(c.rcc - c.main.reg) < 0.01,                                  // a random extra covariate changes nothing
    c => c.sens.every((v, i) => i === 0 || v > c.sens[i - 1]) && Math.abs(c.sens[0]) < 0.1,   // spurious estimate grows with hidden strength
    c => c.tipIndex > 0 && c.sens[c.tipIndex] >= c.main.reg && c.sens[c.tipIndex - 1] < c.main.reg,
    c => c.tip > c.benchMax && c.benchMax > 0.6,                               // U would have to beat every measured confounder
    c => Math.abs(c.plTipMean) < 0.03,                                         // the placebo test cannot see hidden confounding
  ],

  steps: [
    {
      kind: 'read', phase: 'hook',
      title: 'One question, carried all the way',
      body: c => md`
This lesson is one project. You make each decision. The data are **simulated** from a structural model you will only see near the end.

The scenario: ${c.n.toLocaleString('en-GB')} students. ${c.nTreated.toLocaleString('en-GB')} took a tutoring programme ($T = 1$), the rest did not. Each has an exam score $Y$. Tutored students score **${fmt(c.naive, 2)}** points higher on average.

The question: *does tutoring raise the exam score, and by how much?*

The route is the four steps of a causal analysis: **model, identify, estimate, refute**.`,
      widget: () => ({ type: 'code', params: { file: 'c29-project-dowhy.py', start: 1, caption: 'the four steps as DoWhy calls, in the style of the notes' } }),
    },
    {
      kind: 'predict', phase: 'hook',
      title: 'Before any analysis',
      body: c => md`
Among ${c.n.toLocaleString('en-GB')} simulated students, those who took tutoring score ${fmt(c.naive, 2)} points higher on the exam than those who did not. On standardised scales, the tutored students' prior grades average ${fmt(c.groups.g1, 2)} against ${fmt(c.groups.g0, 2)} for the others, and their weekly hours in a paid job average ${fmt(c.groups.a1, 2)} against ${fmt(c.groups.a0, 2)}.

If **every** student were tutored, compared with **none**, how would the average gain compare with ${fmt(c.naive, 2)}?`,
      options: [
        { text: c => `About ${fmt(c.naive, 2)}: that is what the data show`, misconception: 'see-is-do', why: md`The data show a difference between two groups that differ in more than tutoring. That is seeing, not doing.` },
        { text: 'Smaller: the tutored students were ahead for other reasons too', correct: true, why: md`Better prior grades and fewer job hours both raise scores and both go with tutoring, so part of the gap would be there without any tutoring.` },
        { text: 'Larger: tutoring must be even more effective than it looks', why: md`That would need the tutored students to be the ones who would otherwise score lower. Here they are the ones with better grades and more free time.` },
      ],
      reveal: md`How much smaller is what the project has to find out. Start with the graph.`,
    },
    {
      kind: 'interact', phase: 'explore', id: 'draw-expert-graph',
      title: 'Model: draw what the experts told you',
      body: md`
A study asks whether a tutoring programme ($T$) raises exam scores ($Y$). Part of the causal graph is drawn: prior grades ($G$) affect both who takes tutoring and the exam score, and tutoring acts partly through study hours ($M$).

Add what three people told you:

1. "Students with long hours in a paid job ($A$) are less likely to sign up for tutoring."
2. "Long job hours also lower exam scores, for reasons that have nothing to do with tutoring."
3. "The scholarship shortlist ($C$) was drawn up after the exam, from whether the student had been tutored and from the exam score."

Click a node, then a second node, to draw an arrow from the first to the second.`,
      widget: () => ({
        type: 'dag',
        params: {
          graph: GIVEN, pos: POS, labels: LABELS, exposure: 'T', outcome: 'Y', mode: 'edit', showPaths: false, height: 320,
          readout: (st) => md`${st.edges.length} arrows drawn. The finished graph has ${TARGET.length}.`,
        },
      }),
      check: (c, w) => {
        const missing = TARGET.filter(([a, b]) => !has(w.edges, a, b));
        const extra = w.edges.filter(([a, b]) => !has(TARGET, a, b));
        if (!missing.length && !extra.length) return true;
        const rev = missing.find(([a, b]) => has(w.edges, b, a));
        if (rev) return { ok: false, msg: md`The arrow between $${rev[0]}$ and $${rev[1]}$ points the wrong way. An arrow runs from cause to effect: which of the two was fixed first?` };
        if (extra.length) return { ok: false, msg: md`The arrow $${extra[0][0]} \rightarrow ${extra[0][1]}$ is not something anyone told you. Click the same pair until it is removed.` };
        return { ok: false, msg: md`${missing.length} arrow${missing.length === 1 ? ' is' : 's are'} still missing. Statement 3 alone needs two.` };
      },
      solution: () => ({ edges: TARGET }),
      hints: [md`Statement 1 is $A \rightarrow T$. Statement 2 is $A \rightarrow Y$.`, md`Statement 3 says $C$ was decided from two things, so two arrows point into $C$: $T \rightarrow C$ and $Y \rightarrow C$.`],
      feedback: {
        right: md`This graph is the model. It holds your assumptions in a form you can check and others can attack. The arrows you left out are assumptions as well: for instance, that job hours do not affect prior grades, and that nothing unmeasured affects both tutoring and the exam score.`,
        wrong: md`Not yet. Compare each statement with the arrows on the diagram.`,
      },
    },
    {
      kind: 'interact', phase: 'explore', id: 'choose-adjustment-set',
      title: 'Identify: choose the adjustment set',
      body: md`
A causal graph for a study of tutoring ($T$) and exam score ($Y$): prior grades ($G$) and job hours ($A$) each affect both, tutoring also works through study hours ($M$), and a scholarship shortlist ($C$) was drawn up from tutoring status and exam score.

The target is the **total** effect of tutoring on the exam score. Click nodes to adjust for them. Find a set that blocks every non-causal path and leaves both causal paths open.`,
      widget: () => ({ type: 'dag', params: { graph: { nodes: ['A', 'G', 'T', 'M', 'Y', 'C'], edges: TARGET }, pos: POS, labels: LABELS, exposure: 'T', outcome: 'Y', mode: 'condition', height: 320 } }),
      check: (c, w) => (w.validBackdoor ? true : {
        ok: false,
        msg: w.conditioned.includes('M') ? md`$M$ is how part of the effect travels. Adjusting for it removes that part.`
          : w.conditioned.includes('C') ? md`$C$ is a collider on $T \rightarrow C \leftarrow Y$. Adjusting for it opens a path that was closed.`
          : md`A backdoor path is still open. Look for rows marked "backdoor" and "open".`,
      }),
      solution: () => ({ conditioned: ['A', 'G'] }),
      wrongExample: () => ({ conditioned: ['A', 'G', 'M'] }),
      hints: [md`There are two backdoor paths, one through $A$ and one through $G$. Each is a fork.`, md`Leave $M$ (a mediator) and $C$ (a collider) alone.`],
      feedback: {
        right: c => md`$\{A, G\}$ is the only valid set here (${c.validAll.length} of the 16 subsets of $A, G, M, C$ passes). The estimand is now a statistical one: compare tutored and untutored students with the same job hours and prior grades, then average over all students.`,
        wrong: md`Not yet. Check each row of the path list.`,
      },
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'Estimate: two estimators',
      body: c => md`
The graph says: adjust for job hours ($A$) and prior grades ($G$), and for nothing else.

Two estimators that use an adjustment set in different ways:

- **regression adjustment** models the outcome: $Y$ given $T$ and the set;
- **inverse probability weighting** (IPW) models the treatment: the chance of being tutored given the set, then reweights.

Each row is one adjustment set. The dashed line is the raw difference, ${fmt(c.naive, 2)}.`,
      goal: 'Try the sets, then finish on the one the graph supports: A, G.',
      widget: c => ({
        type: 'fnplot',
        params: {
          controls: [{ id: 'adjust', label: 'adjust for', options: SETS, value: 'nothing' }],
          height: 320, grid: false,
          view: s => {
            const k = SETS.indexOf(s.adjust), row = i => SETS.length - 1 - i, e = c.est[k];
            return {
              x: [0, 2.4], y: [-0.6, SETS.length - 0.4], xLabel: 'estimated effect of tutoring on the exam score',
              yCats: SETS.slice().reverse(),
              rects: [{ x1: 0, x2: 2.4, y1: row(k) - 0.42, y2: row(k) + 0.42, color: 'var(--foreground)', opacity: 0.08 }],
              intervals: c.est.map((q, i) => ({ y: row(i) + 0.14, lo: q.lo, hi: q.hi, mid: q.reg, color: 0, opacity: i === k ? 1 : 0.35, label: `regression, adjusting for ${q.label}` })),
              points: c.est.map((q, i) => ({ x: q.ipw, y: row(i) - 0.16, color: 1, r: 5.5, opacity: i === k ? 1 : 0.35, tip: `IPW, adjusting for ${q.label}: ${q.ipw.toFixed(2)}` })),
              vlines: [{ x: c.naive, label: 'raw difference', dash: true }],
              legend: [{ label: 'regression adjustment, 95% interval', color: 0, kind: 'line' }, { label: 'inverse probability weighting', color: 1, kind: 'dot' }],
              readout: md`Adjusting for **${s.adjust}**: regression ${fmt(e.reg, 2)} (95% interval ${fmt(e.lo, 2)} to ${fmt(e.hi, 2)}), IPW ${fmt(e.ipw, 2)}.`,
            };
          },
        },
      }),
      done: (c, w) => w.adjust === 'A, G',
      solution: () => ({ adjust: 'A, G' }),
      feedback: {
        right: c => md`With $\{A, G\}$: regression ${fmt(c.main.reg, 2)}, IPW ${fmt(c.main.ipw, 2)}. About half the raw difference of ${fmt(c.naive, 2)} was confounding, as you predicted. Notice that every row produced a tidy number. Nothing in the output marks the rows that adjust for the mediator $M$ or the collider $C$ as wrong. Only the graph does.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'The steps you just took',
      body: c => md`
**Model.** The graph, drawn from what people know, not from the table.

**Identify.** The target is the **average treatment effect**, $E[Y \mid do(T = 1)] - E[Y \mid do(T = 0)]$. The backdoor criterion turns it into something the table can give:

$$E_{A,G}\big[\,E[Y \mid T = 1, A, G] - E[Y \mid T = 0, A, G]\,\big]$$

**Estimate.** Two estimators of that one expression: [[a:regression adjustment]] gives ${fmt(c.main.reg, 2)} (95% interval ${fmt(c.main.lo, 2)} to ${fmt(c.main.hi, 2)}) and [[b:inverse probability weighting]] gives ${fmt(c.main.ipw, 2)}.

**Refute.** Still to come: try to break the result, then say what would overturn it.

The estimators take the adjustment set as given. In the figure every row is a confident number, and only the row $A, G$ answers the question.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          height: 300, grid: false,
          view: () => ({
            x: [0, 2.4], y: [-0.6, SETS.length - 0.4], xLabel: 'estimated effect of tutoring on the exam score',
            yCats: SETS.slice().reverse(),
            rects: [{ x1: 0, x2: 2.4, y1: 2 - 0.42, y2: 2 + 0.42, color: 'var(--foreground)', opacity: 0.08 }],
            intervals: c.est.map((q, i) => ({ y: SETS.length - 1 - i + 0.14, lo: q.lo, hi: q.hi, mid: q.reg, color: 0, opacity: i === 2 ? 1 : 0.35 })),
            points: c.est.map((q, i) => ({ x: q.ipw, y: SETS.length - 1 - i - 0.16, color: 1, r: 5.5, opacity: i === 2 ? 1 : 0.35 })),
            vlines: [{ x: c.naive, label: 'raw difference', dash: true }],
            legend: [{ label: 'regression adjustment, 95% interval', color: 0, kind: 'line' }, { label: 'inverse probability weighting', color: 1, kind: 'dot' }],
          }),
        },
      }),
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example: refute with a placebo treatment',
      body: c => md`
The estimate is ${fmt(c.main.reg, 2)} (regression, adjusting for job hours and prior grades). Now try to break it with a **placebo treatment** test: replace the real treatment by one that cannot have an effect and run the same pipeline.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          height: 240, yTicks: [], grid: false,
          view: () => ({
            x: [-0.3, 1.4], y: [0, 1], xLabel: 'estimated effect',
            dotplots: [{ values: c.plDots, color: 1, bins: 60 }],
            vlines: [{ x: c.main.reg, label: 'real treatment' }, { x: 0, label: 'zero', dash: true, anchor: 'end' }],
            readout: md`${c.nPlacebo} placebo runs shown as ${c.nDots} dots (5% of the runs each).`,
          }),
        },
      }),
      lines: [
        md`**Shuffle the tutoring column**, so each student gets the tutoring status of a random other student. Job hours, prior grades and exam scores stay where they were. A shuffled column cannot affect anyone's score.`,
        c => md`**Run the same pipeline** (same adjustment set, same estimator) and repeat ${c.nPlacebo} times. The placebo estimates have mean ${fmt(c.plMean, 3)} and standard deviation ${fmt(c.plSd, 3)}. The largest in absolute value is ${fmt(c.plMaxAbs, 2)}.`,
        c => md`**Compare.** The real estimate is $${fmt(c.main.reg, 2)} / ${fmt(c.plSd, 3)} \approx ${fmt(c.zShown, 0)}$ placebo standard deviations from zero. The pipeline does not manufacture an effect out of nothing: test passed.`,
        c => md`**A second attempt.** Add a column of pure noise as an extra "confounder". The estimate moves from ${fmt(c.main.reg, 3)} to ${fmt(c.rcc, 3)}: also passed.`,
      ],
      ask: md`Both attempts to break the result failed. What has been shown?`,
      options: [
        { text: 'That the pipeline does not produce an effect from a treatment that has none, and is not thrown off by an irrelevant column. Whether the graph is missing a confounder was not tested', correct: true, why: md`A refutation test can fail a result, never prove it. Both tests reuse your adjustment set, so neither can tell you that the set is wrong.` },
        { text: 'That the estimate is the true effect of tutoring', misconception: 'refutation-is-proof', why: md`Passing means these attempts to break the result failed. An unmeasured common cause of tutoring and exam score would bias the estimate and still pass both tests.` },
        { text: 'That there is no unmeasured confounding', misconception: 'placebo-sees-hidden-confounding', why: md`Shuffling the treatment destroys its link to every other variable, measured or not, so the placebo estimate is near zero whether or not a hidden confounder exists.` },
      ],
    },
    {
      kind: 'numeric', phase: 'practice', id: 'total-effect-from-model', support: true,
      title: 'The hidden truth',
      body: c => md`
Here is part of the structural model that generated a simulated study of tutoring ($T$, 0 or 1), study hours ($M$), job hours ($A$), prior grades ($G$) and exam score ($Y$), with $\varepsilon$ for noise:

$$M = ${fmt(c.coef.tm, 1)}\,T + \varepsilon_M$$

$$Y = ${fmt(c.coef.direct, 1)}\,T + ${fmt(c.coef.my, 1)}\,M ${fmt(c.coef.aY, 1)}\,A + ${fmt(c.coef.gY, 1)}\,G + \varepsilon_Y$$

In a linear model the **total effect** is the sum over all directed paths from $T$ to $Y$ of the product of the coefficients along each path.

What is the true average effect on $Y$ of setting $T = 1$ rather than $T = 0$?`,
      answer: c => ({ value: c.truth, tol: 0.01 }),
      digits: 1,
      hints: [md`There are two directed paths from $T$ to $Y$: the direct arrow, and the one through $M$.`, md`Multiply the coefficients along the path through $M$, then add the direct coefficient.`],
      feedback: {
        right: c => md`$${fmt(c.coef.direct, 1)} + ${fmt(c.coef.tm, 1)} \times ${fmt(c.coef.my, 1)} = ${fmt(c.truth, 1)}$. The regression adjusted for $A$ and $G$ gave ${fmt(c.main.reg, 2)} with a 95% interval of ${fmt(c.main.lo, 2)} to ${fmt(c.main.hi, 2)}, which contains it, and IPW gave ${fmt(c.main.ipw, 2)}. Adjusting for $M$ as well gave ${fmt(c.est[3].reg, 2)}: the direct effect of ${fmt(c.coef.direct, 1)}, a correct answer to a different question. The raw difference of ${fmt(c.naive, 2)} was nearly twice the truth.`,
        wrong: c => md`Direct path: ${fmt(c.coef.direct, 1)}. Path through $M$: ${fmt(c.coef.tm, 1)} $\times$ ${fmt(c.coef.my, 1)}. The total effect is their sum.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'name-the-estimand',
      title: 'Say what you want to estimate',
      body: c => md`
A table has ${c.n.toLocaleString('en-GB')} students, a 0/1 treatment $T$ (took tutoring) and an outcome $Y$ (exam score). The question is: "if every student were tutored, compared with none being tutored, how much higher would the exam score be on average?"

Which quantity is that?`,
      options: [
        { text: 'E[Y | T = 1] − E[Y | T = 0], the difference between the two observed groups', misconception: 'see-is-do', why: md`That compares two groups of students that may differ in much more than tutoring. It describes what was seen, not what would happen.` },
        { text: 'E[Y | do(T = 1)] − E[Y | do(T = 0)], averaged over all students', correct: true, why: md`This is the **average treatment effect** (ATE): the same population under two interventions. Everything else in a project exists to estimate this from data in which nobody intervened.` },
        { text: 'The same do-contrast, but only among students who took tutoring', misconception: 'ate-att-same', why: md`That is the effect on the treated (ATT). It is a legitimate estimand, but the question asked about every student.` },
        { text: 'The coefficient of T in a regression that holds every other measured variable fixed', misconception: 'procedure-is-estimand', why: md`That names a procedure, not a target. Whether a coefficient means anything causal depends on which variables are held fixed, and that is decided by the graph.` },
      ],
      hints: [md`The question describes two hypothetical worlds for the *same* students. Which notation sets a variable by intervention?`],
    },
    {
      kind: 'choice', phase: 'practice', id: 'two-estimators-agree',
      title: 'Two estimators agree',
      body: c => md`
A project asks for the effect of a 0/1 treatment on an outcome. The graph gives the adjustment set $\{A, G\}$. Regression adjustment gives **${fmt(c.main.reg, 2)}** and inverse probability weighting gives **${fmt(c.main.ipw, 2)}**, both using that set.

What does the agreement between the two tell you?`,
      options: [
        { text: 'The graph is right: two methods would not agree on a wrong adjustment set', misconception: 'estimators-agree-so-graph-right', why: c => md`They would. In this lesson's simulation (true effect ${fmt(c.truth, 1)}), adjusting for a mediator as well gave ${fmt(c.est[3].reg, 2)} and ${fmt(c.est[3].ipw, 2)}: close to each other and both well below the truth. Both estimators take the adjustment set as given.` },
        { text: 'The answer does not hinge on one modelling choice: an outcome model and a treatment model lead to the same place', correct: true, why: md`Regression would be off if the outcome model were badly wrong, IPW if the treatment model were. Agreement makes a modelling artefact less likely. It says nothing about the graph, because both were handed the same adjustment set.` },
        { text: 'The estimate is precise, so more data would not change it', misconception: 'slip', why: md`Agreement between methods on one data set is not a statement about sampling error. Both use the same rows, so they share the same luck of the draw.` },
      ],
      hints: [md`Ask what the two estimators have in common and what they do not.`],
    },
    {
      kind: 'interact', phase: 'practice', id: 'sensitivity-tipping-point',
      title: 'What would change the conclusion',
      body: c => md`
A simulated study of tutoring and exam scores gives an adjusted estimate of ${fmt(c.main.reg, 2)}. It rests on one untestable assumption: nothing unmeasured affects both tutoring and the exam score.

Suppose it is false. The curve comes from simulated worlds in which tutoring does **nothing**, and a hidden variable $U$ (say, support at home) pushes both tutoring and the exam score with strength $s$ (in log-odds for tutoring, in points for the score). Each world was put through the same pipeline.

Find the **smallest** $s$ at which a world with no effect at all produces an estimate at least as large as ${fmt(c.main.reg, 2)}.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          controls: [{ id: 's', label: 'strength of the hidden cause, s', min: 0, max: 2, step: 0.1, value: 0 }],
          height: 290,
          view: st => {
            const i = Math.round(st.s * 10), v = c.sens[i];
            return {
              x: [0, 2], y: [-0.2, 2.6], xLabel: 'strength s of a hidden common cause', yLabel: 'estimate when the true effect is 0',
              curves: [{ x: c.strengths, y: c.sens, color: 1 }],
              points: [{ x: st.s, y: v, r: 6, color: 0 }],
              hlines: [{ y: c.main.reg, label: 'the estimate from the real data', dash: true }],
              readout: md`At $s = ${fmt(st.s, 1)}$ a world with **no effect** gives an estimate of **${fmt(v, 2)}**. The estimate to explain is ${fmt(c.main.reg, 2)}.`,
              out: { spurious: v },
            };
          },
        },
      }),
      check: (c, w) => {
        const i = Math.round(w.s * 10);
        if (i === c.tipIndex) return true;
        return { ok: false, msg: i < c.tipIndex ? md`At $s = ${fmt(w.s, 1)}$ the no-effect world gives ${fmt(c.sens[i], 2)}, still below ${fmt(c.main.reg, 2)}. A stronger hidden cause is needed.` : md`At $s = ${fmt(w.s, 1)}$ the no-effect world gives ${fmt(c.sens[i], 2)}, more than enough. Find the smallest $s$ that reaches ${fmt(c.main.reg, 2)}.` };
      },
      solution: c => ({ s: c.tip }),
      hints: [md`Move the slider until the point first reaches the dashed line.`],
      feedback: {
        right: c => md`$s = ${fmt(c.tip, 1)}$. For scale, the strongest measured confounder acts with about ${fmt(c.benchMax, 2)} in the same units. So the statement to put in the report is: *the effect would be explained away entirely by an unmeasured common cause stronger than job hours or prior grades. A weaker one would shrink it but not remove it.* Note what does not protect you: in that no-effect world the placebo test still passes (placebo mean ${fmt(c.plTipMean, 3)}).`,
        wrong: md`Not there yet.`,
      },
    },
    {
      kind: 'order', phase: 'practice', id: 'five-step-routine',
      title: 'The routine',
      body: md`
Molak's book closes with a five-step routine for a causal project. Put the steps in order.`,
      items: [
        'Start with one sharply defined causal question',
        'Collect expert knowledge: literature, domain experts, earlier experiments',
        'Draft one or more hypothetical graphs',
        'Check whether the effect is identifiable from the data you have',
        'Estimate, then try to falsify the result',
      ],
      hints: [md`A graph encodes what you know, so the knowledge has to be gathered first. Identifiability is a property of a graph, so the graph comes before it.`],
      feedback: {
        right: md`In practice the steps loop: a failed identifiability check sends you back for more knowledge or more variables, and a failed refutation sends you back to the graph. A result that survives is not confirmed. It is only not yet refuted.`,
        wrong: md`The question comes first. Knowledge feeds the graph, the graph decides identifiability, and only an identified effect is worth estimating and testing.`,
      },
    },
    {
      kind: 'choice', phase: 'transfer', id: 'trial-extension-project',
      title: 'Another project',
      body: c => md`
A streaming service wants the **total** effect of a free-trial extension on how long customers stay subscribed. An analyst adjusts for every column in the table, including "hours watched in the month after the offer". Regression and inverse probability weighting agree closely, and a placebo-treatment test passes. The report says the estimate is confirmed.

For comparison: in a simulated study with a true total effect of ${fmt(c.truth, 1)}, adjusting for a variable on the causal path as well gave ${fmt(c.est[3].reg, 2)} (regression) and ${fmt(c.est[3].ipw, 2)} (IPW), and the placebo test with that adjustment set still passed (placebo mean ${fmt(c.plMed, 3)}).

What is the sound assessment?`,
      options: [
        { text: 'The estimate is probably too small: hours watched after the offer lies on the causal path, so adjusting for it removes part of the effect, and neither check can detect that', correct: true, why: md`The extension plausibly works by getting people to watch more. Adjusting for a mediator leaves only the part of the effect that does not run through it. Agreement between estimators and a passed placebo test both take the adjustment set as given. Only the graph flags the problem.` },
        { text: 'Sound: a passed placebo test shows the pipeline measures the real effect', misconception: 'refutation-is-proof', why: md`A placebo test shows that the pipeline finds nothing when there is nothing. It passed in the simulation too, with an estimate far from the truth.` },
        { text: 'Sound: two different estimators would not agree on a wrong answer', misconception: 'estimators-agree-so-graph-right', why: c => md`They do when they share a wrong adjustment set: ${fmt(c.est[3].reg, 2)} and ${fmt(c.est[3].ipw, 2)} in the simulation, against a truth of ${fmt(c.truth, 1)}.` },
        { text: 'Sound: adjusting for every available column is the safest choice', misconception: 'control-for-everything', why: md`Adjusting for a mediator removes part of the effect, and adjusting for a collider adds a spurious part. The adjustment set has to come from a graph.` },
      ],
      hints: [md`When was "hours watched in the month after the offer" determined, relative to the treatment?`, md`Which of the four steps (model, identify, estimate, refute) went wrong?`],
    },
    {
      kind: 'choice', phase: 'transfer', id: 'transport-or-imitate',
      title: 'Take the tutoring project to another city',
      body: md`One city randomised tutoring. A second city has only pupil records and teachers’ past decisions. Which plan estimates the effect in the second city if all relevant effect modifiers are measured, their values overlap and conditional effects carry across cities?`,
      options: [
        { text: 'Average trial effects within pupil groups using the second city’s group shares', correct: true, why: md`This is **data fusion**. The trial supplies conditional effects and the records supply the target population mix. The assumptions justify putting them together.` },
        { text: 'Learn to copy the second city’s teachers', why: md`**Imitation learning** predicts the action a teacher would take. That alone cannot reveal outcomes under alternative decisions.` },
        { text: 'Report the first city’s overall trial effect unchanged', why: md`Different mixes of pupils can give different averages even if effects within groups transfer perfectly.` },
      ],
      hints: [md`Which source tells you how common each pupil group is in the target city?`],
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-project',
      title: 'From memory',
      body: md`Without looking back: what are the steps of a causal project from question to report, what does agreement between two estimators show, and what can a passed refutation test not tell you?`,
      model: md`
Start from one sharp causal question and its estimand (for example the average treatment effect). Gather expert knowledge and draw the graph. Use the graph to check identifiability and choose the adjustment set. Estimate, then try to refute, and report how strong an unmeasured confounder would have to be to overturn the result.

Two estimators agreeing guards against a modelling artefact. It says nothing about the graph, because both were given the same adjustment set.

A passed placebo or random-cause test shows the pipeline does not invent effects. It cannot see an unmeasured confounder or a wrong adjustment set, so it never proves the estimate.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: c => md`
- **Question and estimand first.** "The effect of $T$ on $Y$ over all students" is a target. "A coefficient" is not.
- **The graph is the model.** It comes from knowledge, not from the table, and the arrows you leave out are assumptions too.
- **Identification decides the adjustment set.** Estimators run on any set without complaint, including sets with a mediator or a collider. Here the raw difference was ${fmt(c.naive, 2)}, the adjusted estimate ${fmt(c.main.reg, 2)} and the truth ${fmt(c.truth, 1)}.
- **Two estimators agreeing** guards against a modelling artefact, not against a wrong graph.
- **Refutation can fail a result, never prove it.** A placebo test cannot see an unmeasured confounder, so say how strong one would have to be to change the conclusion.

The book's closing advice: keep the question narrow, write down where each arrow came from, expect to iterate, and treat a discovered or drawn graph as a hypothesis.`,
    },
  ],
};
