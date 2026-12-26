import { md, fmt, pct } from '../../../app/runtime/md.js';

// Two decimals, without a signed or scientific-notation zero.
const f2 = x => fmt(Math.abs(x) < 0.005 ? 0 : x, 2);
const setText = Z => (Z.length ? `$\\{${Z.join(', ')}\\}$` : 'nothing');

export default {
  id: 'c10-backdoor',
  title: 'Estimand first: the backdoor criterion',
  track: 'causal',
  minutes: 15,
  question: 'Four regressions on the same data give four different answers for the effect of X, and all of them fit without complaint. How do you know, before touching the data, which controls give the causal effect?',
  summary: 'Read a causal diagram to choose a set of variables that satisfies the backdoor criterion, write the adjustment formula it licenses and compute it from a table, and spot controls that would ruin the estimate.',
  prereqs: ['c09-d-separation'],
  sources: [
    { book: 'molak', chapter: 6 },
    { book: 'sr', chapter: 6, section: '6.4' },
    { note: '06 - Nodes, Edges, and Statistical (In)dependence' },
    { note: '06 - The Haunted DAG and The Causal Terror' },
  ],
  misconceptions: {
    'pre-treatment-is-safe': 'Believing that any variable measured before the treatment is safe to adjust for',
    'need-every-confounder': 'Believing a causal effect cannot be estimated unless every common cause is itself measured',
    'more-data-fixes-bias': 'Expecting a larger sample to repair an estimate that answers the wrong question',
    'change-means-confounder': 'Concluding that a control was a confounder because adding it changed the coefficient',
  },
  data: { waffle: 'rethinking/WaffleDivorce' },

  setup({ data, E }) {
    const D = E.dag, S = E.summary;
    const ci = r => ({ b: r.effect, se: r.se, lo: r.effect - 1.96 * r.se, hi: r.effect + 1.96 * r.se });

    // 1. One world (simulated), many regressions. X affects Y only through M: total effect 0.6 * 0.5.
    const spec = { X: { Z: 0.9 }, M: { X: 0.6 }, Y: { M: 0.5, Z: 1.1 }, C: { X: 0.7, Y: 0.7 } };
    const model = E.scm.linearScm(spec, { order: ['Z', 'X', 'M', 'Y', 'C'] });
    const truth = model.totalEffect('X', 'Y');
    const nObs = 4000;
    const d = model.simulate(nObs, 'c10-world');
    const est = (...adj) => ci(E.causal.regressionAdjust(d.X, d.Y, adj.map(k => d[k])));
    const fits = [
      { label: 'Y ~ X', set: 'nothing', ...est() },
      { label: 'Y ~ X + Z', set: 'Z', ...est('Z') },
      { label: 'Y ~ X + Z + M', set: 'Z and M', ...est('Z', 'M') },
      { label: 'Y ~ X + Z + C', set: 'Z and C', ...est('Z', 'C') },
    ];
    const graph = 'Z -> X; Z -> Y; X -> M -> Y; X -> C; Y -> C';
    const pos = { Z: [0.5, 0.0], X: [0.08, 0.5], M: [0.5, 0.5], Y: [0.92, 0.5], C: [0.5, 1.0] };
    const g1 = D.parse(graph);
    // Every subset of {Z, M, C}, for the figure that pairs the diagram with the regression.
    const bySet = {};
    for (let mask = 0; mask < 8; mask++) {
      const Zs = ['Z', 'M', 'C'].filter((_, i) => (mask >> i) & 1);
      const e = est(...Zs);
      bySet[Zs.join()] = { ...e, valid: D.isBackdoorSet(g1, 'X', 'Y', Zs), covers: e.lo <= truth && truth <= e.hi };
    }
    const estFor = Zs => bySet[['Z', 'M', 'C'].filter(k => Zs.includes(k)).join()];

    // 2. The adjustment formula by hand: age group Z, drug X, recovery Y. Exact probabilities, no sampling.
    const drug = { pOld: 0.4, pX: [0.2, 0.8], pY: [[0.8, 0.9], [0.4, 0.5]] };   // pX[z], pY[z][x]
    const pZ = [1 - drug.pOld, drug.pOld];
    const doX = x => pZ[0] * drug.pY[0][x] + pZ[1] * drug.pY[1][x];
    const seeX = x => {
      const w = [0, 1].map(z => pZ[z] * (x ? drug.pX[z] : 1 - drug.pX[z])), tot = w[0] + w[1];
      return { p: (w[0] * drug.pY[0][x] + w[1] * drug.pY[1][x]) / tot, oldShare: w[1] / tot };
    };
    drug.pZ = pZ; drug.do1 = doX(1); drug.do0 = doX(0); drug.see1 = seeX(1); drug.see0 = seeX(0);
    drug.terms1 = [pZ[0] * drug.pY[0][1], pZ[1] * drug.pY[1][1]]; drug.terms0 = [pZ[0] * drug.pY[0][0], pZ[1] * drug.pY[1][0]];
    drug.effect = drug.do1 - drug.do0; drug.naive = drug.see1.p - drug.see0.p;
    drug.valid = D.isBackdoorSet(D.parse('Z -> X; Z -> Y; X -> Y'), 'X', 'Y', ['Z']);

    // 3. The confounder U is not measured, but its path can still be closed.
    const graph2 = 'U -> X; U -> A; A -> Y; B -> X; B -> Y; X -> Y';
    const pos2 = { U: [0.08, 0.0], A: [0.6, 0.0], X: [0.08, 0.75], Y: [0.92, 0.75], B: [0.5, 1.0] };
    const sets2 = D.adjustmentSets(D.parse(graph2), 'X', 'Y', { observed: ['A', 'B', 'X', 'Y'] });

    // 4. Two roads (Statistical Rethinking 6.4.2), with a simulated world built on it.
    const roads = 'A -> U; U -> X; A -> C; U -> B; C -> B; C -> Y; X -> Y';
    const roadsPos = { U: [0.08, 0.4], A: [0.5, 0.03], C: [0.92, 0.4], B: [0.5, 0.55], X: [0.08, 0.97], Y: [0.92, 0.97] };
    const gr = D.parse(roads);
    const roadsSets = D.adjustmentSets(gr, 'X', 'Y', { observed: ['A', 'B', 'C', 'X', 'Y'] });
    const roadsPaths = D.backdoorPaths(gr, 'X', 'Y').map(p => ({ text: D.pathString(gr, p), open: D.pathStatus(gr, p, []).open }));
    const bOpens = D.pathStatus(gr, ['X', 'U', 'B', 'C', 'Y'], ['B']).open;
    const trueXY = 0.5, nRoads = 2000;
    const world = E.scm.linearScm({ U: { A: 1 }, X: { U: 1 }, C: { A: 1 }, B: { U: 1, C: 1 }, Y: { X: trueXY, C: 1 } }, { order: ['A', 'U', 'C', 'X', 'B', 'Y'] }).simulate(nRoads, 'm19-two-roads');
    const rEst = (...adj) => ci(E.causal.regressionAdjust(world.X, world.Y, adj.map(k => world[k])));
    const rw = { none: rEst(), A: rEst('A'), C: rEst('C'), AB: rEst('A', 'B') };

    // 5. Waffle Houses and divorce (Statistical Rethinking 6.4.3), real data from the 50 states.
    const waffleGraph = 'S -> A; S -> M; S -> W; A -> M; A -> D; M -> D; W -> D';
    const wafflePos = { S: [0.08, 0.05], W: [0.92, 0.05], M: [0.5, 0.5], A: [0.08, 0.95], D: [0.92, 0.95] };
    const gw = D.parse(waffleGraph);
    const waffleSets = D.adjustmentSets(gw, 'W', 'D');
    const wafflePaths = D.backdoorPaths(gw, 'W', 'D').map(p => ({ text: D.pathString(gw, p), open: D.pathStatus(gw, p, []).open }));
    const z = S.standardize;
    const col = {
      S: data.waffle.map(r => r.South), A: z(data.waffle.map(r => r.MedianAgeMarriage)), M: z(data.waffle.map(r => r.Marriage)),
      D: z(data.waffle.map(r => r.Divorce)), W: z(data.waffle.map(r => r.WaffleHouses / r.Population)),
    };
    const wEst = (...adj) => ci(E.causal.regressionAdjust(col.W, col.D, adj.map(k => col[k])));
    const wf = { none: wEst(), S: wEst('S'), AM: wEst('A', 'M') };

    // 6. M-bias: a pre-treatment variable that should be left alone (simulated).
    const graph3 = 'P -> X; P -> W; Q -> W; Q -> Y; X -> Y';
    const g3 = D.parse(graph3);
    const mTrue = 0.4;
    const d3 = E.scm.linearScm({ X: { P: 1 }, W: { P: 1, Q: 1 }, Y: { X: mTrue, Q: 1 } }, { order: ['P', 'Q', 'X', 'W', 'Y'] }).simulate(4000, 'c10-mbias');

    // 7. The haunted DAG (Statistical Rethinking 6.3.2), simulated: which effect of G can be estimated?
    const haunted = 'G -> P; G -> C; P -> C; U -> P; U -> C';
    const hg = D.parse(haunted);
    const rg = new E.RNG('m18-grandparents-d'), nFam = 200, bGP = 1, bGC = 0, bPC = 1, bU = 2;
    const hG = [], hP = [], hC = [];
    for (let i = 0; i < nFam; i++) {
      const u = rg.bernoulli(0.5) ? 1 : -1, g = rg.normal(), p = rg.normal(bGP * g + bU * u, 1), c = rg.normal(bPC * p + bGC * g + bU * u, 1);
      hG.push(g); hP.push(p); hC.push(c);
    }
    const hTotal = ci(E.causal.regressionAdjust(hG, hC)), hDirect = ci(E.causal.regressionAdjust(hG, hC, [hP])), hParent = ci(E.causal.regressionAdjust(hP, hC));

    return {
      truth, nObs, fits, graph, pos, estFor, bySet, sets1: D.adjustmentSets(g1, 'X', 'Y'),
      drug,
      graph2, pos2, sets2,
      roads, roadsPos, roadsSets, roadsPaths, bOpens, trueXY, nRoads, rw,
      waffleGraph, wafflePos, waffleSets, wafflePaths, nBackdoor: wafflePaths.length, nBackdoorOpen: wafflePaths.filter(p => p.open).length, wf, nStates: data.waffle.length,
      graph3, mTrue, mOk: D.isBackdoorSet(g3, 'X', 'Y', []), mBad: D.isBackdoorSet(g3, 'X', 'Y', ['W']),
      m3plain: E.causal.regressionAdjust(d3.X, d3.Y).effect, m3adj: E.causal.regressionAdjust(d3.X, d3.Y, [d3.W]).effect,
      haunted, nFam, bGC, bPC, totalG: bGC + bGP * bPC, hTotal, hDirect, hParent,
      hTotalOk: D.isBackdoorSet(hg, 'G', 'C', []), hParentOk: D.isBackdoorSet(hg, 'P', 'C', ['G']),
    };
  },

  claims: [
    c => Math.abs(c.truth - 0.3) < 1e-12,
    c => c.fits[0].lo > c.truth + 0.2,                                   // unadjusted is clearly too high
    c => c.fits[1].lo < c.truth && c.truth < c.fits[1].hi,               // adjusting for Z recovers the truth
    c => Math.abs(c.fits[2].b) < 0.05,                                   // adjusting for the mediator removes the effect
    c => c.fits[3].hi < c.truth - 0.1 && c.fits[3].b < 0,                // adjusting for the collider biases it, here below zero
    c => JSON.stringify(c.sets1) === '[["Z"]]',
    c => Object.values(c.bySet).filter(e => e.valid).length === 1 && c.bySet.Z.valid && Object.values(c.bySet).every(e => e.valid === e.covers),
    // adjustment formula by hand
    c => Math.abs(c.drug.do1 - 0.74) < 1e-12 && Math.abs(c.drug.do0 - 0.64) < 1e-12 && Math.abs(c.drug.effect - 0.1) < 1e-12,
    c => c.drug.naive < -0.1 && c.drug.see1.oldShare > 0.7 && c.drug.see0.oldShare < 0.2 && c.drug.valid === true,
    c => JSON.stringify(c.sets2) === '[["A","B"]]',
    // two roads
    c => JSON.stringify(c.roadsSets) === '[["A"],["C"]]',
    c => c.roadsPaths.length === 2 && c.roadsPaths.filter(p => p.open).length === 1 && c.bOpens === true,
    c => c.rw.none.lo > c.trueXY + 0.1,
    c => c.rw.A.lo < c.trueXY && c.trueXY < c.rw.A.hi && c.rw.C.lo < c.trueXY && c.trueXY < c.rw.C.hi,
    c => c.rw.AB.hi < c.trueXY || c.rw.AB.lo > c.trueXY,                 // adding the collider B biases a valid set
    // waffles
    c => JSON.stringify(c.waffleSets) === '[["S"],["A","M"]]',
    c => c.nBackdoor === 4 && c.nBackdoorOpen === 3 && c.nStates === 50,
    c => c.wf.none.lo > 0 && c.wf.S.lo < 0 && c.wf.S.hi > 0 && c.wf.S.b < c.wf.none.b,
    c => Math.abs(c.wf.S.b - c.wf.AM.b) < 0.05,
    // M-bias
    c => c.mOk === true && c.mBad === false,
    c => Math.abs(c.m3plain - c.mTrue) < 0.05 && Math.abs(c.m3adj - c.mTrue) > 0.1,
    // haunted DAG
    c => c.hTotalOk === true && c.hParentOk === false && c.totalG === 1,
    c => c.hTotal.lo < c.totalG && c.totalG < c.hTotal.hi,
    c => c.hDirect.hi < -0.4 && c.hParent.lo > c.bPC + 0.3,
  ],

  steps: [
    {
      kind: 'read', phase: 'hook',
      title: 'Four regressions, one truth',
      body: c => md`
You want the effect of $X$ on $Y$: how much $Y$ would change if you *set* $X$ one unit higher yourself and let everything downstream follow.

The diagram shows a **simulated** world of five variables. In it the true effect of $X$ on $Y$ is **${fmt(c.truth, 2)}**, and ${c.nObs.toLocaleString('en-US')} observations were drawn from it without anyone setting anything.

Four analysts each regress $Y$ on $X$ and report the coefficient of $X$. They differ only in their controls:

${c.fits.map(f => `- \`${f.label}\``).join('\n')}

All four regressions run without a warning.`,
      widget: c => ({ type: 'dag', params: { graph: c.graph, pos: c.pos, exposure: 'X', outcome: 'Y', mode: 'view', showPaths: false, showVerdict: false, height: 300 } }),
    },
    {
      kind: 'predict', phase: 'hook',
      title: 'Which one is right?',
      body: c => md`
The diagram has the arrows $Z \rightarrow X$, $Z \rightarrow Y$, $X \rightarrow M \rightarrow Y$, $X \rightarrow C$ and $Y \rightarrow C$. The true effect of $X$ on $Y$ is ${fmt(c.truth, 2)}.

Which regression gives a 95% interval for the coefficient of $X$ that contains the true effect?`,
      widget: c => ({ type: 'dag', params: { graph: c.graph, pos: c.pos, exposure: 'X', outcome: 'Y', mode: 'view', showPaths: false, showVerdict: false, height: 300 } }),
      options: [
        { text: 'Y ~ X + Z only', correct: true, why: md`$Z$ is the common cause. $M$ carries the effect and $C$ is a common effect: both must be left out.` },
        { text: 'Y ~ X, with no controls', misconception: 'correlation-is-causation', why: md`The common cause $Z$ makes $X$ and $Y$ move together beyond what $X$ does to $Y$.` },
        { text: 'Y ~ X + Z + M', misconception: 'mediator-as-confounder', why: md`$M$ is how $X$ reaches $Y$. Holding it fixed removes the effect you are after.` },
        { text: 'Y ~ X + Z + C', misconception: 'collider-as-confounder', why: md`$C$ is caused by both $X$ and $Y$. Adjusting for a collider opens a path.` },
        { text: 'All three with controls: more controls can only help', misconception: 'control-for-everything', why: md`Two of the three controls do damage here. Whether a control helps depends on where it sits in the diagram.` },
      ],
      reveal: c => md`
- \`Y ~ X\`: ${f2(c.fits[0].b)} (95% interval ${f2(c.fits[0].lo)} to ${f2(c.fits[0].hi)})
- \`Y ~ X + Z\`: **${f2(c.fits[1].b)}** (${f2(c.fits[1].lo)} to ${f2(c.fits[1].hi)})
- \`Y ~ X + Z + M\`: ${f2(c.fits[2].b)} (${f2(c.fits[2].lo)} to ${f2(c.fits[2].hi)})
- \`Y ~ X + Z + C\`: ${f2(c.fits[3].b)} (${f2(c.fits[3].lo)} to ${f2(c.fits[3].hi)})

Only the second contains ${fmt(c.truth, 2)}. Nothing in the regression output says so. The diagram does, and the next figure lets you see how.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'Let the diagram choose the controls',
      body: md`
Every path between $X$ and $Y$ is a channel along which association can flow. The path that follows the arrows from $X$ to $Y$ is the effect itself. The others are not.

Click a node to adjust for it (it turns square). The list shows each path and whether it is open. Under it is the coefficient of $X$ from the regression with exactly those controls.`,
      widget: c => ({
        type: 'dag',
        params: {
          graph: c.graph, pos: c.pos, exposure: 'X', outcome: 'Y', mode: 'condition', height: 300,
          out: st => ({ b: c.estFor(st.conditioned).b }),
          readout: st => {
            const e = c.estFor(st.conditioned);
            return md`Regression of $Y$ on $X$, adjusting for ${setText(st.conditioned)}: coefficient of $X$ **${f2(e.b)}** (95% interval ${f2(e.lo)} to ${f2(e.hi)}). True effect: ${fmt(c.truth, 2)}.`;
          },
        },
      }),
      goal: 'Find the set of controls that leaves the causal path open and every other path blocked.',
      done: (c, w) => w.validBackdoor === true,
      solution: () => ({ conditioned: ['Z'] }),
      feedback: {
        right: c => md`
Adjusting for $Z$ alone: the path $X \leftarrow Z \rightarrow Y$ is blocked, the causal path through $M$ is open, and the collider $C$ keeps its own path blocked. The coefficient is ${f2(c.fits[1].b)}, and its interval contains ${fmt(c.truth, 2)}.

Of the eight possible sets of controls, this is the only one whose interval contains the truth. Adding $M$ blocks the causal path (${f2(c.fits[2].b)}). Adding $C$ opens $X \rightarrow C \leftarrow Y$ (${f2(c.fits[3].b)}, the wrong sign).`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'The backdoor criterion',
      body: c => md`
A **causal path** follows the arrows from $X$ to $Y$. A **backdoor path** is a path between $X$ and $Y$ that starts with an arrow pointing *into* $X$, such as $X \leftarrow Z \rightarrow Y$. An open backdoor path mixes something else into the association.

A set of variables satisfies the **backdoor criterion** for the effect of $X$ on $Y$ if

1. it blocks every backdoor path from $X$ to $Y$, and
2. it contains no descendant of $X$.

The second condition keeps out mediators such as $M$ and common effects such as $C$.

In the figure, each bar is the 95% interval for the coefficient of $X$ from one of the four regressions. Only [[a:adjusting for Z]] satisfies the criterion, and only that interval contains the true effect. The criterion needs the diagram and nothing else: it is settled before any data are used.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          xLabel: 'coefficient of X', yTicks: [], grid: false, height: 250,
          view: () => ({
            x: [-0.4, 1.2], y: [0.3, 4.7],
            intervals: c.fits.map((f, i) => ({ y: 4 - i, lo: f.lo, hi: f.hi, mid: f.b, color: i === 1 ? 0 : 'var(--muted)', label: f.label })),
            texts: c.fits.map((f, i) => ({ x: -0.38, y: 4 - i, text: `adjust for ${f.set}`, dy: -9 })),
            vlines: [{ x: c.truth, label: 'true effect', dash: true }],
          }),
        },
      }),
    },
    {
      kind: 'read', phase: 'name',
      title: 'Estimand, estimator, estimate',
      body: md`
Three words that are easy to mix up:

- the **estimand** is the quantity you want, written as a formula in terms of things the data can supply;
- the **estimator** is the procedure that computes it (a regression, a weighted average);
- the **estimate** is the number that comes out.

The backdoor criterion delivers the estimand. Write $P(Y \mid do(X = x))$ for the distribution of $Y$ when $X$ is *set* to $x$ for everyone, as opposed to $P(Y \mid X = x)$, the distribution among those who happen to have $X = x$. If a set $Z$ satisfies the criterion, then

$$P(Y \mid do(X = x)) = \sum_z \qa{P(Y \mid X = x, Z = z)}\,\qb{P(Z = z)}$$

This is the **adjustment formula**: take [[a:the outcome among units with this $x$, within one level of $Z$]], and average over [[b:how common each level of $Z$ is in the whole population]]. Everything on the right can be estimated from observational data. A regression with $Z$ as a control is one estimator of it, suited to relations that are linear and additive.`,
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example: the adjustment formula by hand',
      body: c => md`
A drug $X$, recovery $Y$ and age group $Z$, with $Z \rightarrow X$, $Z \rightarrow Y$ and $X \rightarrow Y$. ${pct(c.drug.pOld, 0)} of patients are older. Older patients get the drug more often (${pct(c.drug.pX[1], 0)} against ${pct(c.drug.pX[0], 0)}) and recover less often.

- Recovery among the younger: ${pct(c.drug.pY[0][1], 0)} with the drug, ${pct(c.drug.pY[0][0], 0)} without.
- Recovery among the older: ${pct(c.drug.pY[1][1], 0)} with the drug, ${pct(c.drug.pY[1][0], 0)} without.

Find $P(Y = 1 \mid do(X = 1))$: the recovery rate if everyone were given the drug.`,
      lines: [
        md`The only backdoor path is $X \leftarrow Z \rightarrow Y$. $Z$ blocks it and is not a descendant of $X$, so $\{Z\}$ satisfies the backdoor criterion and the adjustment formula applies.`,
        c => md`Younger patients: recovery with the drug times their share of all patients, $${c.drug.pY[0][1]} \times ${fmt(c.drug.pZ[0], 1)} = ${fmt(c.drug.terms1[0], 2)}$.`,
        c => md`Older patients: $${c.drug.pY[1][1]} \times ${fmt(c.drug.pZ[1], 1)} = ${fmt(c.drug.terms1[1], 2)}$.`,
        c => md`Add them: $P(Y = 1 \mid do(X = 1)) = ${fmt(c.drug.terms1[0], 2)} + ${fmt(c.drug.terms1[1], 2)} = ${fmt(c.drug.do1, 2)}$.`,
        c => md`Compare the recovery rate among patients who actually took the drug, $P(Y = 1 \mid X = 1) = ${fmt(c.drug.see1.p, 2)}$. It is lower because ${pct(c.drug.see1.oldShare, 0)} of those patients are older, against ${pct(c.drug.pOld, 0)} of all patients.`,
      ],
      ask: md`Why does the formula weight each age group by its share of **all** patients, and not by its share of the patients who took the drug?`,
      options: [
        { text: 'Under do(X = 1) everyone gets the drug, so the age mix is that of the whole population; the treated patients\' age mix reflects who was given the drug', correct: true, why: md`Setting $X$ yourself cuts the arrow $Z \rightarrow X$: age no longer decides who is treated. Weighting by $P(Z = z)$ rebuilds that situation from observational pieces.` },
        { text: 'It makes no difference: once Z appears in the formula, both weightings give the same number', misconception: 'see-is-do', why: c => md`Weighting by the age mix of the treated gives $P(Y = 1 \mid X = 1) = ${fmt(c.drug.see1.p, 2)}$, the observational quantity, not ${fmt(c.drug.do1, 2)}.` },
        { text: 'Older patients respond less to the drug, so they must count for less', misconception: 'slip', why: md`In this table the drug adds the same ten percentage points in both age groups. The weights are about how common each group is, not about how it responds.` },
      ],
    },
    {
      kind: 'numeric', phase: 'practice', id: 'adjustment-formula-control', support: true,
      title: 'Estimate recovery without treatment',
      body: c => md`
A drug $X$, recovery $Y$ and age group $Z$, with $Z \rightarrow X$, $Z \rightarrow Y$ and $X \rightarrow Y$. ${pct(c.drug.pZ[0], 0)} of patients are younger and ${pct(c.drug.pZ[1], 0)} older.

- **Without** the drug, ${pct(c.drug.pY[0][0], 0)} of the younger and ${pct(c.drug.pY[1][0], 0)} of the older recover.
- With the drug, ${pct(c.drug.pY[0][1], 0)} and ${pct(c.drug.pY[1][1], 0)}.

$$P(Y = 1 \mid do(X = 0)) = \sum_z P(Y = 1 \mid X = 0, Z = z)\,P(Z = z)$$

What is the recovery rate if **nobody** were given the drug?`,
      answer: c => ({ value: c.drug.do0, tol: 0.006 }),
      digits: 2,
      hints: [c => md`Two terms: recovery without the drug among the younger times ${fmt(c.drug.pZ[0], 1)}, plus the same for the older times ${fmt(c.drug.pZ[1], 1)}.`],
      feedback: {
        right: c => md`
$${c.drug.pY[0][0]} \times ${fmt(c.drug.pZ[0], 1)} + ${c.drug.pY[1][0]} \times ${fmt(c.drug.pZ[1], 1)} = ${fmt(c.drug.do0, 2)}$. With $P(Y = 1 \mid do(X = 1)) = ${fmt(c.drug.do1, 2)}$, the effect of the drug is $${fmt(c.drug.do1, 2)} - ${fmt(c.drug.do0, 2)} = +${fmt(c.drug.effect, 2)}$.

The raw comparison of treated and untreated patients gives $${fmt(c.drug.see1.p, 2)} - ${fmt(c.drug.see0.p, 2)} = ${fmt(c.drug.naive, 2)}$: the drug looks harmful, because the treated are mostly older.`,
        wrong: (c, x) => {
          if (Math.abs(x - 0.6) < 1e-6) return md`An equal average would work for equally common groups. What fraction of patients is younger?`;
          if (Math.abs(x - c.drug.do1) < 1e-6) return md`That matches the treated arm. Which rates describe patients without the drug?`;
          if (Math.abs(x - 64) < 1e-6) return md`Enter a proportion between 0 and 1, or include the percent sign.`;
          if (Math.abs(x - 1.2) < 1e-6) return md`A recovery probability cannot exceed one. Weight each rate by the share of patients it describes.`;
          return md`Weight each age group's recovery rate *without* the drug by that group's share of all patients: $${c.drug.pY[0][0]} \times ${fmt(c.drug.pZ[0], 1)} + ${c.drug.pY[1][0]} \times ${fmt(c.drug.pZ[1], 1)}$.`;
        },
      },
    },
    {
      kind: 'interact', phase: 'practice', id: 'unmeasured-confounder-path',
      title: 'When the confounder is not measured',
      body: md`
You want the effect of $X$ on $Y$. $U$ is a common cause of $X$ and (through $A$) of $Y$, but $U$ was **never measured** (dashed), so you cannot adjust for it. $A$ and $B$ are measured.

Click nodes to adjust for them. **Find a set of measured variables that satisfies the backdoor criterion.**`,
      widget: c => ({ type: 'dag', params: { graph: c.graph2, pos: c.pos2, exposure: 'X', outcome: 'Y', unobserved: ['U'], mode: 'condition' } }),
      check: (c, w) => (w.validBackdoor ? true : { ok: false, msg: md`${w.nOpenBackdoor} backdoor path${w.nOpenBackdoor === 1 ? ' is' : 's are'} still open. Each needs one adjusted chain or fork variable somewhere along it.` }),
      solution: () => ({ conditioned: ['A', 'B'] }),
      hints: [md`A path is blocked if *any* chain or fork variable on it is adjusted for. The path through $U$ also passes through something you did measure.`, md`There are two backdoor paths: one through $U$ and $A$, one through $B$.`],
      feedback: {
        right: md`$\{A, B\}$ works. You never needed $U$ itself: on $X \leftarrow U \rightarrow A \rightarrow Y$ the variable $A$ is the middle of a chain, and adjusting for it blocks the path. The criterion asks you to block **paths**, not to collect every common cause. It holds only as long as the diagram does: an extra arrow $U \rightarrow Y$ would open a path that nothing measured can block.`,
        wrong: md`Not yet. Check each row of the path list.`,
      },
    },
    {
      kind: 'interact', phase: 'practice', id: 'two-roads',
      title: 'Two roads',
      body: md`
You want the effect of $X$ on $Y$. $U$ is unobserved (dashed). $A$, $B$ and $C$ are measured. There are two backdoor paths:

- $X \leftarrow U \leftarrow A \rightarrow C \rightarrow Y$
- $X \leftarrow U \rightarrow B \leftarrow C \rightarrow Y$

**Adjust for a set of variables that satisfies the backdoor criterion.**`,
      widget: c => ({ type: 'dag', params: { graph: c.roads, pos: c.roadsPos, exposure: 'X', outcome: 'Y', unobserved: ['U'], mode: 'condition', height: 330 } }),
      check: (c, w) => (w.validBackdoor ? true : { ok: false, msg: w.conditioned.includes('B') && w.nOpenBackdoor > 0 ? md`$B$ is a collider on $X \leftarrow U \rightarrow B \leftarrow C \rightarrow Y$. That path was blocked, and adjusting for $B$ has opened it.` : md`The path $X \leftarrow U \leftarrow A \rightarrow C \rightarrow Y$ is still open. It has no collider, so it needs one of its measured variables adjusted for.` }),
      solution: () => ({ conditioned: ['C'] }),
      wrongExample: () => ({ conditioned: ['B'] }),
      hints: [md`One backdoor path is already blocked by a collider. Leave that one alone.`, md`The open path runs through $A$ and $C$. Either will do.`],
      feedback: {
        right: (c, w) => md`
Adjusting for {${w.conditioned.join(', ')}} works. The smallest valid sets are ${c.roadsSets.map(s => `{${s.join(', ')}}`).join(' and ')}: either blocks the first path, and the second needed nothing, because the collider $B$ already blocks it.

In ${c.nRoads.toLocaleString('en-US')} **simulated** observations with a true effect of ${c.trueXY}: no adjustment gives ${f2(c.rw.none.b)}, adjusting for $A$ gives ${f2(c.rw.A.b)} and for $C$ gives ${f2(c.rw.C.b)}. Two valid sets are two equivalent estimands, and their estimates agree up to sampling noise. Adding the collider $B$ to $\{A\}$ gives ${f2(c.rw.AB.b)} (95% interval ${f2(c.rw.AB.lo)} to ${f2(c.rw.AB.hi)}), which misses ${c.trueXY}.`,
        wrong: md`Not yet. Read the path list.`,
      },
    },
    {
      kind: 'numeric', phase: 'practice', id: 'waffle-open-backdoors',
      title: 'Backdoor waffles',
      body: c => md`
Across the ${c.nStates} US states, the number of Waffle House restaurants per person is positively associated with the divorce rate. One causal diagram for it: $S$ is whether a state is in the South, $A$ the median age at marriage, $M$ the marriage rate, $W$ Waffle Houses, $D$ the divorce rate.

The arrows are $S \rightarrow A$, $S \rightarrow M$, $S \rightarrow W$, $A \rightarrow M$, $A \rightarrow D$, $M \rightarrow D$ and $W \rightarrow D$. There are ${c.nBackdoor} backdoor paths from $W$ to $D$.

With nothing adjusted for, **how many of them are open?**`,
      widget: c => ({ type: 'dag', params: { graph: c.waffleGraph, pos: c.wafflePos, exposure: 'W', outcome: 'D', mode: 'view', showPaths: false, showVerdict: false, height: 300 } }),
      answer: c => ({ value: c.nBackdoorOpen, tol: 0 }),
      digits: 0,
      hints: [md`Every backdoor path starts $W \leftarrow S$. With nothing adjusted for, a path is blocked only if it passes through a collider.`, md`Look for a path on which two arrows point into $M$.`],
      feedback: {
        right: c => md`${c.nBackdoorOpen} are open. The blocked one is $W \leftarrow S \rightarrow M \leftarrow A \rightarrow D$, where $M$ is a collider. On $W \leftarrow S \rightarrow M \rightarrow D$ the same $M$ is the middle of a chain. "Collider" describes a variable's role on one path, not the variable.`,
        wrong: c => md`The paths are: ${c.wafflePaths.map(p => p.text).join('; ')}. Check each for a collider.`,
      },
    },
    {
      kind: 'interact', phase: 'practice', id: 'waffle-without-s',
      title: 'A second way to shut the door',
      body: md`
The waffle diagram: $S \rightarrow A$, $S \rightarrow M$, $S \rightarrow W$, $A \rightarrow M$, $A \rightarrow D$, $M \rightarrow D$ and $W \rightarrow D$. You want the effect of $W$ on $D$. Every backdoor path begins $W \leftarrow S$, so adjusting for $S$ blocks them all.

Suppose you could not use $S$. No path list this time. **Find a set without $S$ that satisfies the backdoor criterion.**`,
      widget: c => ({ type: 'dag', params: { graph: c.waffleGraph, pos: c.wafflePos, exposure: 'W', outcome: 'D', mode: 'condition', showPaths: false, showVerdict: false, height: 300 } }),
      check: (c, w) => (w.validBackdoor && !w.conditioned.includes('S') ? true : { ok: false, msg: w.conditioned.includes('S') ? md`That set uses $S$. Find one without it.` : w.conditioned.length === 1 && w.conditioned[0] === 'M' ? md`Adjusting for $M$ blocks the paths where $M$ is the middle of a chain, but it opens the one where $M$ is a collider, and $W \leftarrow S \rightarrow A \rightarrow D$ is untouched.` : md`${w.nOpenBackdoor} backdoor path${w.nOpenBackdoor === 1 ? ' is' : 's are'} still open.` }),
      solution: () => ({ conditioned: ['A', 'M'] }),
      wrongExample: () => ({ conditioned: ['M'] }),
      hints: [md`After $S$, every backdoor path continues through $A$ or $M$ or both.`, md`You need both of them.`],
      feedback: {
        right: c => md`
$\{A, M\}$ is the other smallest valid set. Adjusting for $M$ alone would open the collider path, but $A$ sits on that path too and blocks it.

In the real data from the ${c.nStates} states (variables standardised), the coefficient of Waffle Houses is ${f2(c.wf.none.b)} with no adjustment (95% interval ${f2(c.wf.none.lo)} to ${f2(c.wf.none.hi)}), ${f2(c.wf.S.b)} adjusting for $S$ (${f2(c.wf.S.lo)} to ${f2(c.wf.S.hi)}) and ${f2(c.wf.AM.b)} adjusting for $A$ and $M$. The two valid sets agree, as equivalent estimands should. Whether either number is a causal effect still rests on the diagram, a teaching example that probably leaves out other things that differ between states.`,
        wrong: md`Not yet.`,
      },
    },
    {
      kind: 'choice', phase: 'transfer', id: 'pre-treatment-collider',
      title: 'A rule of thumb, tested',
      body: c => md`
A common rule of thumb is "adjust for every variable measured before the treatment".

In this diagram $W$ is measured before $X$. $P$ causes $X$ and $W$. $Q$ causes $W$ and $Y$. Neither $P$ nor $Q$ is measured. The true effect of $X$ on $Y$ is ${fmt(c.mTrue, 2)}, and with no adjustment a regression on **simulated** data gives ${fmt(c.m3plain, 2)}.

What does adjusting for $W$ do?`,
      widget: c => ({ type: 'dag', params: { graph: c.graph3, pos: { P: [0.08, 0], Q: [0.92, 0], W: [0.5, 0.4], X: [0.08, 1], Y: [0.92, 1] }, exposure: 'X', outcome: 'Y', unobserved: ['P', 'Q'], mode: 'condition', showVerdict: false, height: 300 } }),
      options: [
        { text: c => `It biases the estimate (to ${fmt(c.m3adj, 2)})`, correct: true, why: md`$W$ is a collider on $X \leftarrow P \rightarrow W \leftarrow Q \rightarrow Y$. That backdoor path was blocked, so the empty set already satisfied the criterion. Adjusting for $W$ opens it. Try it on the diagram.` },
        { text: 'Nothing: W causes neither X nor Y', misconception: 'pre-treatment-is-safe', why: md`$W$ causes neither, and that is why no adjustment was needed. But adjusting for $W$ is not harmless: it is a collider, whenever it was measured.` },
        { text: 'It removes confounding by P and Q', misconception: 'collider-as-confounder', why: md`$P$ and $Q$ do not confound $X$ and $Y$ here: $P$ affects only $X$ and $W$, $Q$ only $Y$ and $W$. There was no open backdoor path to block.` },
      ],
      hints: [md`Trace the one backdoor path and name the role of $W$ on it: chain, fork or collider?`],
    },
    {
      kind: 'choice', phase: 'transfer', id: 'grandparents-total-effect',
      title: 'Which effect can be estimated at all?',
      body: c => md`
Grandparents' education $G$ influences parents' education $P$, and $P$ influences children's education $C$. $G$ may also act on $C$ directly. An **unmeasured** neighbourhood $U$ influences both $P$ and $C$.

In ${c.nFam} **simulated** families the direct effect of $G$ on $C$ is ${c.bGC}, and the total effect (direct plus through $P$) is ${c.totalG}. Three analyses:

- $C$ on $G$ alone: coefficient of $G$ ${f2(c.hTotal.b)}
- $C$ on $G$ and $P$: coefficient of $G$ ${f2(c.hDirect.b)}
- $C$ on $P$ alone: coefficient of $P$ ${f2(c.hParent.b)}

Which coefficient does the backdoor criterion license as a causal effect?`,
      widget: c => ({ type: 'dag', params: { graph: c.haunted, pos: { G: [0.08, 0.15], P: [0.5, 0.15], C: [0.5, 0.9], U: [0.92, 0.5] }, exposure: 'G', outcome: 'C', unobserved: ['U'], mode: 'view', showPaths: false, showVerdict: false, height: 280 } }),
      options: [
        { text: 'C on G alone: the total effect of G', correct: true, why: c => md`No arrow points into $G$, so there is no backdoor path and the empty set satisfies the criterion. The coefficient, ${f2(c.hTotal.b)} (95% interval ${f2(c.hTotal.lo)} to ${f2(c.hTotal.hi)}), estimates the total effect of ${c.totalG}. The path through $U$ is blocked at the collider $P$ as long as $P$ is left alone. The *direct* effect cannot be estimated without measuring $U$.` },
        { text: 'C on G and P: the direct effect of G', misconception: 'control-for-everything', why: c => md`$P$ is a descendant of $G$, and a collider of $G$ and $U$. Adjusting for it opens $G \rightarrow P \leftarrow U \rightarrow C$: the coefficient is ${f2(c.hDirect.b)} (95% interval ${f2(c.hDirect.lo)} to ${f2(c.hDirect.hi)}) where the truth is ${c.bGC}. More families would only narrow the interval around the wrong value.` },
        { text: 'C on P alone: the effect of P', misconception: 'correlation-is-causation', why: c => md`$P \leftarrow U \rightarrow C$ is an open backdoor path and $U$ is unmeasured. The coefficient ${f2(c.hParent.b)} overstates the true effect of ${c.bPC}.` },
      ],
      hints: [md`For each analysis, name the exposure, list the paths that start with an arrow into it, and check whether any control is a descendant of the exposure.`],
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-backdoor',
      title: 'From memory',
      body: md`Without looking back: state the two conditions of the backdoor criterion, write the adjustment formula it licenses, and name two kinds of variable that must be kept out of the adjustment set.`,
      model: md`
A set $Z$ satisfies the backdoor criterion for the effect of $X$ on $Y$ if it blocks every path between them that starts with an arrow into $X$, and contains no descendant of $X$.

Then $P(Y \mid do(X = x)) = \sum_z P(Y \mid X = x, Z = z)\,P(Z = z)$: the outcome within each level of $Z$, averaged over how common each level is in the whole population.

Keep out mediators (they carry the effect) and colliders or their descendants (adjusting for them opens a path), even when they were measured before the treatment. An unmeasured common cause is not fatal if a measured variable blocks its path.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: c => md`
- A **backdoor path** starts with an arrow into $X$. A set satisfies the **backdoor criterion** if it blocks every backdoor path and contains no descendant of $X$.
- The criterion gives the **estimand** before any data are used: the **adjustment formula** $\sum_z P(Y \mid X = x, Z = z)\,P(Z = z)$. Regression, matching and weighting are estimators of it.
- Several sets can be valid. They are equivalent estimands, and their estimates should agree up to noise.
- Block paths, not variables: an unmeasured common cause does no harm if a measured variable blocks its path. Mediators, colliders and their descendants stay out, whenever they were measured.
- The diagram carries the assumptions. In the simulated world only one of eight sets of controls recovered ${fmt(c.truth, 2)}, and every regression fitted without complaint.

Next: what to do when no measured set can block the backdoor, the frontdoor criterion.`,
    },
  ],
};
