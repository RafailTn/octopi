import { md, fmt } from '../../../app/runtime/md.js';

// Fixed-decimal number that never prints "-0.00" or switches to scientific notation.
const f2 = (x, d = 2) => (Math.abs(x) < 0.5 * 10 ** -d ? (0).toFixed(d) : x.toFixed(d));

export default {
  id: 'c07-assumptions-graph',
  title: 'Markov, faithfulness, minimality, sufficiency',
  track: 'causal',
  minutes: 13,
  question: 'A causal graph is a drawing and data are numbers. What exactly does the drawing promise about the numbers, and when may you read the numbers back into a drawing?',
  summary: 'Name the four assumptions that connect a causal graph to data, say which direction each one licenses, and build a case where faithfulness fails.',
  prereqs: ['c06-graphs'],
  sources: [{ book: 'molak', chapter: 5 }, { note: '05 - Forks, Chains, and Immoralities' }],
  misconceptions: {
    'markov-is-two-way': 'Reading the Markov condition backwards: from independence in the data to separation in the graph',
    'connected-means-dependent': 'Expecting the Markov condition to promise dependence wherever the graph has a connection',
    'cancellation-means-no-arrow': 'Taking a zero correlation as proof that the arrows are wrong',
    'real-effect-always-significant': 'Expecting any real effect to give a significant test',
    'extra-arrow-is-harmless': 'Thinking an extra arrow, drawn just in case, costs nothing',
  },

  setup({ E }) {
    const S = E.summary;
    // 1. Fire -> smoke -> alarm signal (simulated, standardised units).
    const nFire = 2000;
    const fire = E.scm.linearScm({ S: { F: 0.9 }, A: { S: 0.8 } }, { order: ['F', 'S', 'A'] }).simulate(nFire, 'c07-fire');
    const fireRaw = E.causal.fisherZ(fire.F, fire.A);
    const fireGivenS = E.causal.fisherZ(fire.F, fire.A, [fire.S]);
    const hw = 0.35;
    const inWin = s => fire.S.map((v, i) => (Math.abs(v - s) <= hw ? i : -1)).filter(i => i >= 0);
    const rWin = s => { const idx = inWin(s); return S.cor(idx.map(i => fire.F[i]), idx.map(i => fire.A[i])); };
    const centres = [-1.5, -1, -0.5, 0, 0.5, 1, 1.5];
    const rWins = centres.map(rWin);
    const fireFig = (band, s) => {
      const idx = inWin(s), inSet = new Set(idx);
      const rest = fire.F.map((_, i) => i).filter(i => !inSet.has(i));
      const base = { x: [-3.5, 3.5], y: [-4.5, 4.5], xLabel: 'size of the fire', yLabel: 'alarm signal' };
      if (!band) return { ...base, points: [{ xs: fire.F, ys: fire.A, color: 1, r: 2.2, opacity: 0.6, label: 'all moments' }], readout: md`All ${nFire} moments: $r = ${f2(fireRaw.r)}$.`, out: { rWin: null } };
      const r = rWin(s);
      return {
        ...base,
        points: [
          { xs: rest.map(i => fire.F[i]), ys: rest.map(i => fire.A[i]), color: 1, r: 2, opacity: 0.35, label: 'all other moments' },
          { xs: idx.map(i => fire.F[i]), ys: idx.map(i => fire.A[i]), color: 0, r: 3.4, label: `smoke between ${f2(s - hw)} and ${f2(s + hw)}` },
        ],
        readout: md`**${idx.length} moments** with smoke between ${f2(s - hw)} and ${f2(s + hw)}. Among them the correlation of fire and alarm is **$r = ${f2(r)}$**. Across all moments it is ${f2(fireRaw.r)}.`,
        out: { rWin: r, nWin: idx.length },
      };
    };

    // 2. A thermostat: two routes from outside temperature X to indoor temperature Y that can cancel.
    //    X -> Y directly (d, how leaky the house is), and X -> R -> Y (the heating R reacts to the cold and warms the house).
    const aXR = -0.8, cRY = 0.75, indirect = aXR * cRY, dCancel = -indirect, n = 600;
    const rng = new E.RNG('c07-cancel');
    const X = [], uR = [], uY = [];
    for (let i = 0; i < n; i++) { X.push(rng.normal()); uR.push(rng.normal()); uY.push(rng.normal()); }
    const R = X.map((x, i) => aXR * x - uR[i]);
    const cancelAt = d => {
      const Y = X.map((x, i) => d * x + cRY * R[i] + uY[i]);
      const z = E.causal.fisherZ(X, Y), line = E.fit.simpleRegression(X, Y);
      const total = E.scm.linearScm({ R: { X: aXR }, Y: { X: d, R: cRY } }, { order: ['X', 'R', 'Y'] }).totalEffect('X', 'Y');
      return { Y, r: z.r, p: z.p, slope: line.slope, intercept: line.intercept, total };
    };
    const grid = Array.from({ length: 25 }, (_, i) => Math.round(i * 5) / 100);
    const sweep = grid.map(d => ({ d, ...cancelAt(d), Y: undefined }));
    const quiet = sweep.filter(s => s.p > 0.05);
    const at = cancelAt(dCancel);
    const atGivenR = E.causal.fisherZ(X, at.Y, [R]);
    const atDirect = E.causal.regressionAdjust(X, at.Y, [R]);
    const start = cancelAt(1);
    const exDirect = 1, exTotal = exDirect + indirect;
    const weakD = 0.65, weak = sweep.find(s => s.d === weakD);

    // 3. A hidden common cause of fire and alarm that the drawn graph leaves out.
    const hid = E.scm.linearScm({ F: { U: 0.9 }, S: { F: 0.9 }, A: { S: 0.8, U: 0.9 } }, { order: ['U', 'F', 'S', 'A'] }).simulate(nFire, 'c07-hidden');
    const hidGivenS = E.causal.fisherZ(hid.F, hid.A, [hid.S]);
    const hidGivenSU = E.causal.fisherZ(hid.F, hid.A, [hid.S, hid.U]);

    // 4. Minimality: what each graph predicts.
    const chainImplied = E.dag.impliedIndependencies(E.dag.parse('F -> S -> A'));
    const fullImplied = E.dag.impliedIndependencies(E.dag.parse('F -> S -> A; F -> A'));

    return {
      nFire, fireRaw, fireGivenS, hw, fireFig, rWin0: rWin(0), nWin0: inWin(0).length, maxAbsRWin: S.max(rWins.map(Math.abs)),
      aXR, cRY, indirect, dCancel, n, X, cancelAt, sweep, quiet, nQuiet: quiet.length,
      quietLo: quiet[0].d, quietHi: quiet[quiet.length - 1].d, at: { r: at.r, p: at.p, total: at.total }, atGivenR, atDirect,
      startR: start.r, exDirect, exTotal, weakD, weak: { total: weak.total, r: weak.r, p: weak.p }, hidGivenS, hidGivenSU, chainImplied, fullImplied,
    };
  },

  claims: [
    c => c.fireRaw.r > 0.4 && c.fireRaw.p < 1e-6,                         // fire and alarm are clearly associated
    c => Math.abs(c.fireGivenS.r) < 0.05 && c.fireGivenS.p > 0.05,        // and not detectably so once smoke is known
    c => Math.abs(c.rWin0) < 0.1 && c.nWin0 > 150 && c.maxAbsRWin < 0.1,   // the figure's smoke window shows the same thing
    c => Math.abs(c.indirect + 0.6) < 1e-12 && Math.abs(c.dCancel - 0.6) < 1e-12 && Math.abs(c.at.total) < 1e-12, // the routes cancel exactly at d = 0.6
    c => Math.abs(c.exTotal - 0.4) < 1e-12,
    c => Math.abs(c.at.r) < 0.03 && c.at.p > 0.05,                         // no detectable correlation at the cancelling value
    c => c.atGivenR.r > 0.3 && Math.abs(c.atDirect.effect - 0.6) < 0.08,   // but the direct arrow is visible given R
    c => c.startR > 0.2,                                                   // the widget starts far from cancellation
    c => c.sweep.filter(s => Math.abs(s.r) < 0.03).every(s => Math.abs(s.d - 0.6) < 0.051), // only d near 0.6 passes the check
    c => c.nQuiet === 4 && c.quietLo === 0.5 && c.quietHi === 0.65,
    c => c.weak.total > 0.04 && c.weak.p > 0.05,                           // a real net effect that 600 samples do not detect
    c => c.hidGivenS.r > 0.2 && c.hidGivenS.p < 1e-6 && Math.abs(c.hidGivenSU.r) < 0.05,
    c => c.chainImplied.length === 1 && c.chainImplied[0].given.join() === 'S' && c.fullImplied.length === 0,
  ],

  steps: [
    {
      kind: 'read', phase: 'hook',
      title: 'Two languages',
      body: c => md`
A fire alarm does not sense fire. It senses smoke:

$$\text{fire} \rightarrow \text{smoke} \rightarrow \text{alarm}$$

A simulated building follows this graph, with ${c.nFire} recorded moments. The size of the fire and the alarm signal are clearly correlated: **$r = ${f2(c.fireRaw.r)}$**.

The graph is a drawing. The correlation is a number. To use one to reason about the other you need translation rules, and each rule is an **assumption**. Start with what this drawing promises about the numbers.`,
    },
    {
      kind: 'predict', phase: 'hook',
      title: 'Hold the smoke fixed',
      body: c => md`
A simulated world follows the graph fire $\rightarrow$ smoke $\rightarrow$ alarm. Over ${c.nFire} recorded moments, fire size and alarm signal are correlated at $r = ${f2(c.fireRaw.r)}$.

Now compare only moments with the **same amount of smoke**. Among those, what correlation between fire and alarm do you expect?`,
      options: [
        { text: 'About the same as before', why: md`That would need a second route from fire to the alarm that bypasses smoke. The graph has none.` },
        { text: 'About zero', correct: true, why: md`Smoke is the only route from fire to alarm. With smoke known, fire has nothing more to tell.` },
        { text: 'Negative', why: md`A sign flip needs a second route pulling the other way. This graph has a single route.` },
      ],
      reveal: md`The graph makes a prediction about data here, and a prediction can be checked. Look at the moments with the same smoke next.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'Moments with the same smoke',
      body: c => md`
Each dot is one recorded moment: the size of the fire across, the alarm signal up (simulated, in standardised units). Across all moments the cloud rises: $r = ${f2(c.fireRaw.r)}$.

Switch on the smoke window: the highlighted moments all have nearly the same amount of smoke. Slide the window along and watch the correlation among them.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          height: 320,
          controls: [
            { id: 'band', label: 'only moments with similar smoke', type: 'toggle', value: false },
            { id: 's', label: 'amount of smoke', min: -1.5, max: 1.5, step: 0.5, value: 0 },
          ],
          view: s => c.fireFig(s.band, s.s),
        },
      }),
      goal: 'Switch on the smoke window and read the correlation inside it.',
      done: (c, w) => w.band === true,
      solution: () => ({ band: true, s: 0 }),
      feedback: {
        right: c => md`
Among the ${c.nWin0} moments with smoke near 0 the correlation is ${f2(c.rWin0)}, against ${f2(c.fireRaw.r)} over all moments, and it is never larger than ${f2(c.maxAbsRWin)} in size wherever the window sits. (The window has some width and holds a limited number of moments, so it is not exactly zero.)

Using all ${c.nFire} moments at once, the partial correlation of fire and alarm given smoke is $${f2(c.fireGivenS.r)}$ (Fisher z test, $p = ${fmt(c.fireGivenS.p, 2)}$): no detectable association, as the graph predicts.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'Independence and conditional independence',
      body: md`
Two variables are **independent**, written $X \perp Y$, when knowing one tells you nothing about the other: $P(X, Y) = P(X)\,P(Y)$, or equivalently $P(Y \mid X) = P(Y)$.

They are **conditionally independent given $Z$**, written $X \perp Y \mid Z$, when that holds within each value of $Z$: $P(X, Y \mid Z) = P(X \mid Z)\,P(Y \mid Z)$. Fire and alarm are connected over all moments but independent once smoke is fixed.

The symbol has two readings. $\perp_P$ is a statement about the data-generating distribution. $\perp_G$ is a statement about the graph (separation, defined later). The Markov condition and faithfulness link the two.`,
    },
    {
      kind: 'read', phase: 'name',
      title: 'The causal Markov condition',
      body: c => md`
$$\qb{r(\text{fire}, \text{alarm})} = ${f2(c.fireRaw.r)}$$

$$\qa{r(\text{fire}, \text{alarm} \mid \text{smoke})} = ${f2(c.fireGivenS.r)}$$

[[b:Over all moments]] fire and alarm are connected through smoke. [[a:With smoke fixed]], nothing in the graph links them: say they are then **separated in the graph**. (The exact rule for "separated" is d-separation, two lessons from now. The plain reading is enough here.)

The rule that turned this into a prediction is the **causal Markov condition**: every variable is independent of its non-descendants once you know its parents. Its consequence:

$$\text{separated in the graph} \;\Rightarrow\; \text{independent in the data}$$

A test never proves independence. It only fails to find dependence. Here the independence is known to be true because the world was built that way.`,
      widget: c => ({ type: 'fnplot', params: { height: 300, view: () => c.fireFig(true, 0) } }),
    },
    {
      kind: 'read', phase: 'name',
      title: 'Four assumptions',
      body: md`
The Markov condition goes from the graph to the data. Three more assumptions complete the translation.

- **Causal Markov condition.** Separated in the graph $\Rightarrow$ independent in the data. It lets a graph make testable predictions.
- **Faithfulness.** The reverse: independent in the data $\Rightarrow$ separated in the graph. Needed to learn a graph *from* data.
- **Causal minimality.** The graph has no arrow that could be removed while the Markov condition still holds.
- **Causal sufficiency.** No unmeasured common cause of two variables in the graph.

The rest of the lesson shows how each of the last three can fail.`,
      widget: () => ({ type: 'dag', params: { graph: 'F -> S -> A', pos: { F: [0.1, 0.5], S: [0.5, 0.5], A: [0.9, 0.5] }, labels: { F: 'fire', S: 'smoke', A: 'alarm' }, mode: 'view', height: 120 } }),
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example: two routes',
      body: c => md`
A house with a thermostat. The outside temperature $X$ reaches the indoor temperature $Y$ by two routes (linear model, standardised units):

- **Direct:** $X \rightarrow Y$ with coefficient $${c.exDirect}$. Warmth leaks in through the walls.
- **Indirect:** $X \rightarrow R$ with coefficient $${c.aXR}$ (the warmer it is outside, the less the heating $R$ runs), then $R \rightarrow Y$ with coefficient $${c.cRY}$ (heating warms the house).

What is the net effect of $X$ on $Y$?`,
      widget: () => ({ type: 'dag', params: { graph: 'X -> Y; X -> R; R -> Y', pos: { X: [0.1, 0.9], R: [0.5, 0.05], Y: [0.9, 0.9] }, labels: { X: 'outside temperature', R: 'heating', Y: 'indoor temperature' }, mode: 'view', height: 220 } }),
      lines: [
        c => md`**Along a route, multiply.** The indirect route is worth $${c.aXR} \times ${c.cRY} = ${f2(c.indirect)}$: one unit warmer outside means ${-c.aXR} less heating, and each unit of heating is worth ${c.cRY} indoors.`,
        c => md`**Across routes, add.** Net effect $= ${c.exDirect} + (${f2(c.indirect)}) = ${f2(c.exTotal)}$. The thermostat eats part of what leaks in.`,
        c => md`**Now a better-insulated house**, with a direct coefficient of $${f2(c.dCancel)}$: net effect $= ${f2(c.dCancel)} + (${f2(c.indirect)}) = 0$. The thermostat eats all of it.`,
        md`In that house the indoor temperature does not move with the outside temperature at all, although $X$ is wired to $Y$ twice. Every arrow is still in the graph.`,
      ],
      ask: md`Why does the indirect route count *against* the direct one here?`,
      options: [
        { text: 'The product of its coefficients is negative: X lowers R, and R raises Y, so through this route X lowers Y', correct: true, why: md`The sign of a route is the product of the signs along it. Had both coefficients been positive, the indirect route would have added to the direct one.` },
        { text: 'Because R is a common cause of X and Y, and common causes distort effects', misconception: 'mediator-as-confounder', why: md`$R$ is not a cause of $X$: the arrow runs from $X$ to $R$. The heating lies *on* a causal route from $X$ to $Y$, so what it carries is part of the effect of $X$.` },
        { text: 'An indirect route always weakens a direct effect', misconception: 'slip', why: md`Only when its product has the opposite sign. Routes add, whatever their signs.` },
      ],
    },
    {
      kind: 'interact', phase: 'practice', id: 'make-effect-disappear', support: true,
      title: 'Make an effect disappear',
      body: c => md`
A thermostat world, simulated for ${c.n} days. Outside temperature $X$ reaches indoor temperature $Y$ directly, and through the heating $R$: $X \rightarrow R$ is $${c.aXR}$ and $R \rightarrow Y$ is $${c.cRY}$, so the indirect route is worth $${c.aXR} \times ${c.cRY} = ${f2(c.indirect)}$. The slider sets the direct coefficient of $X \rightarrow Y$.

**Tune the direct effect until the correlation between $X$ and $Y$ is as close to zero as you can get it.** Every arrow stays in the graph the whole time.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          controls: [{ id: 'd', label: 'direct effect X → Y', min: 0, max: 1.2, step: 0.05, value: 1 }],
          height: 300,
          view: s => {
            const k = c.cancelAt(s.d);
            return {
              x: [-3.5, 3.5], y: [-5, 5], xLabel: 'X (outside temperature)', yLabel: 'Y (indoor temperature)',
              points: [{ xs: c.X, ys: k.Y, color: 1, r: 2.2, label: `${c.n} simulated days` }],
              curves: [{ fn: x => k.intercept + k.slope * x, color: 0, label: 'least-squares line' }],
              readout: md`Direct $${f2(s.d)}$, indirect $${f2(c.indirect)}$, net effect of $X$ on $Y$: **$${f2(k.total)}$**. Correlation of $X$ and $Y$ in this sample: **$${f2(k.r, 3)}$**.`,
              out: { r: k.r, total: k.total },
            };
          },
        },
      }),
      check: (c, w) => (Math.abs(w.r) < 0.03 ? true : { ok: false, msg: md`The correlation is still $${f2(w.r, 3)}$. The indirect route contributes $${f2(c.indirect)}$, so look for the direct effect that offsets it.` }),
      solution: c => ({ d: c.dCancel }),
      hints: [c => md`The indirect route is worth $${f2(c.indirect)}$. Which direct effect adds up with it to zero?`],
      feedback: {
        right: c => md`
At a direct effect of $${f2(c.dCancel)}$ the two routes cancel exactly: the net effect is $0$ and the sample correlation is $${f2(c.at.r, 3)}$ ($p = ${fmt(c.at.p, 2)}$), no detectable association in ${c.n} days.

Yet $X$ is wired to $Y$ twice. Compare days with the same heating and the arrow shows itself: the partial correlation of $X$ and $Y$ given $R$ is $${f2(c.atGivenR.r)}$.`,
        wrong: md`Not there yet. Watch the correlation in the readout and move the slider until it is within 0.03 of zero.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'which-rule-breaks',
      title: 'Which rule breaks?',
      body: c => md`
In a simulated house with a thermostat, the graph has $X \rightarrow Y$ and $X \rightarrow R \rightarrow Y$ (outside temperature, heating, indoor temperature). The direct effect is $${f2(c.dCancel)}$ and the route through the heating is worth $${f2(c.indirect)}$. In ${c.n} days of data, $X$ and $Y$ are uncorrelated: $r = ${f2(c.at.r, 3)}$.

Which translation rule between graph and data breaks here?`,
      options: [
        { text: 'Faithfulness: an independence in the data that does not correspond to a separation in the graph', correct: true, why: md`The independence comes from the particular coefficient values, not from the wiring. An algorithm that trusts faithfulness would wrongly delete the link between $X$ and $Y$. Absence of correlation is not absence of causation.` },
        { text: 'The causal Markov condition: the graph predicted a dependence that is missing', misconception: 'connected-means-dependent', why: md`Markov makes predictions only from separations. $X$ and $Y$ are connected, so Markov predicted nothing about them and nothing it said was contradicted.` },
        { text: 'Neither: the correlation is zero, so the arrows from X must be wrong', misconception: 'cancellation-means-no-arrow', why: md`The arrows are right: this world was built with them, and holding $R$ fixed reveals the direct one. The zero is a coincidence of the numbers.` },
      ],
      hints: [md`Which rule goes from the data to the graph?`],
    },
    {
      kind: 'choice', phase: 'practice', id: 'markov-one-way',
      title: 'A one-way street',
      body: md`
The causal Markov condition is a one-way street. Assuming it holds for your graph, and assuming nothing else, which conclusion does it let you draw?`,
      options: [
        { text: 'Two variables are independent in the data, so the nodes are separated in the graph', misconception: 'markov-is-two-way', why: md`This is the reverse direction. It needs a different assumption, faithfulness.` },
        { text: 'Two nodes are connected in the graph, so the variables are dependent in the data', misconception: 'connected-means-dependent', why: md`Markov promises nothing about connected nodes. A connection *allows* dependence. Whether it always *produces* dependence is again the faithfulness question.` },
        { text: 'Two nodes are separated in the graph, so the variables are independent in the data', correct: true, why: md`Markov goes from the graph to the data, and only for separations. It turns missing connections into testable predictions.` },
      ],
      hints: [md`With the graph fire $\rightarrow$ smoke $\rightarrow$ alarm, you start from a property of the graph (smoke is the only route) and predict a property of the data.`],
    },
    {
      kind: 'choice', phase: 'practice', id: 'weak-effect-finite-sample',
      title: 'Almost cancelled',
      body: c => md`
A simulated house with a thermostat: outside temperature $X$ reaches indoor temperature $Y$ directly with coefficient $${f2(c.weakD)}$ and through the heating with $${f2(c.indirect)}$, so the net effect is a real $${f2(c.weak.total)}$.

In ${c.n} days of data the correlation of $X$ and $Y$ is $${f2(c.weak.r, 3)}$, and a test of "no correlation" gives $p = ${fmt(c.weak.p, 2)}$.

What is the sound reading?`,
      options: [
        { text: 'An association was not detected, which is not the same as independence: a weak effect and no effect look alike at this sample size', correct: true, why: c => md`On these ${c.n} days, every direct effect from $${f2(c.quietLo)}$ to $${f2(c.quietHi)}$ gives $p > 0.05$, though only $${f2(c.dCancel)}$ cancels exactly. Exact cancellation needs one precise coefficient and is thought to be rare. The practical threat to faithfulness is this one: weak or nearly cancelling effects that a finite sample cannot tell from zero.` },
        { text: 'X and Y are independent, so by faithfulness there is no connection between them in the graph', misconception: 'nonsig-means-no-effect', why: md`A non-significant test does not show independence. Faithfulness speaks about independence in the true distribution, which a sample only estimates. Here the true net effect is not zero.` },
        { text: 'Something is wrong with the test: a real effect always gives a small p-value', misconception: 'real-effect-always-significant', why: md`A test detects an effect only when the sample is large enough for its size. A weak effect is often missed.` },
      ],
      hints: [md`Is the true net effect zero? What does a p-value above 0.05 allow you to conclude?`],
    },
    {
      kind: 'choice', phase: 'practice', id: 'extra-arrow-minimality',
      title: 'An arrow just in case',
      body: c => md`
Data come from the plain chain fire $\rightarrow$ smoke $\rightarrow$ alarm. A cautious colleague draws the chain **plus** a direct arrow fire $\rightarrow$ alarm, "just in case".

The chain predicts ${c.chainImplied.length} independence (fire and alarm given smoke). The colleague's graph, with every pair joined, predicts ${c.fullImplied.length}.

Do the data violate the causal Markov condition for the colleague's graph?`,
      options: [
        { text: 'Yes. Fire and alarm are independent given smoke, but the graph joins them', misconception: 'connected-means-dependent', why: md`An extra arrow breaks no Markov prediction, because Markov only speaks about separated nodes. What the extra arrow violates is minimality (and faithfulness).` },
        { text: 'It depends on how strong the fire to alarm arrow is', misconception: 'arrow-is-association', why: md`A graph carries no strengths, only which arrows exist. The colleague's graph makes no independence claim whatever the strengths.` },
        { text: 'No. A graph that predicts no independencies cannot be contradicted by any data', correct: true, why: md`Markov is satisfied trivially, so Markov alone cannot prefer the right graph. **Causal minimality** closes the gap: fire $\rightarrow$ alarm can be removed while Markov still holds, so the colleague's graph is not minimal. The extra arrow is not harmless either: the graph has lost its one testable prediction.` },
      ],
      hints: [md`Markov turns separations into predictions. How many separations does a graph have when every pair of nodes is joined by an arrow?`],
    },
    {
      kind: 'choice', phase: 'transfer', id: 'hidden-common-cause',
      title: 'What the graph leaves out',
      body: c => md`
You draw fire $\rightarrow$ smoke $\rightarrow$ alarm and predict: fire and alarm are independent given smoke.

In a new simulated building the partial correlation of fire ($F$) and alarm ($A$) given smoke ($S$) is $${f2(c.hidGivenS.r)}$, far from zero in ${c.nFire} samples. The reason is in the diagram: an electrical fault $U$ both starts fires and trips the alarm circuit directly. Nobody recorded $U$ (dashed).

Which assumption did your three-node graph violate?`,
      widget: () => ({ type: 'dag', params: { graph: 'U -> F; U -> A; F -> S -> A', pos: { U: [0.5, 0.0], F: [0.08, 0.9], S: [0.5, 0.9], A: [0.92, 0.9] }, unobserved: ['U'], labels: { F: 'fire', S: 'smoke', A: 'alarm', U: 'electrical fault (not recorded)' }, mode: 'view', height: 230 } }),
      options: [
        { text: 'Causal sufficiency: there is an unmeasured common cause of two variables in the graph', correct: true, why: c => md`With a hidden common cause, the graph you drew is missing a connection, so its Markov predictions fail. Had $U$ been measured and drawn, the prediction would be independence given smoke *and* $U$, and the data agree: that partial correlation is $${f2(c.hidGivenSU.r)}$.` },
        { text: 'Faithfulness: two routes cancelled', misconception: 'slip', why: md`Cancellation hides a dependence. Here a dependence shows up that the drawn graph said should not exist, which is the opposite problem.` },
        { text: 'None: a partial correlation this size can be sampling noise', misconception: 'slip', why: c => md`With ${c.nFire} samples a partial correlation of $${f2(c.hidGivenS.r)}$ is far outside what noise produces ($p < 10^{-6}$).` },
      ],
      hints: [md`Compare the graph you drew (three nodes) with the diagram of the real building (four nodes). What is the extra node doing?`],
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-four-assumptions',
      title: 'From memory',
      body: md`Without looking back: name the four assumptions that connect a causal graph to data, say what each one states, and give one way faithfulness can fail.`,
      model: md`
The causal Markov condition: nodes separated in the graph are independent in the data (graph to data). Faithfulness: variables independent in the data are separated in the graph (data to graph). Causal minimality: no arrow can be removed from the graph without breaking the Markov condition. Causal sufficiency: no unmeasured common cause of two variables in the graph.

Faithfulness fails when two routes cancel exactly, so that connected variables are uncorrelated, and in practice whenever an effect is too weak for the sample to detect. None of the four can be verified from the data alone.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: md`
- **Causal Markov condition.** Separated in the graph $\Rightarrow$ independent in the data. This is what lets a graph make testable predictions and tell you what to adjust for.
- **Faithfulness.** Independent in the data $\Rightarrow$ separated in the graph. Needed to learn graphs from data. It fails when routes cancel exactly, and in practice whenever an effect is too weak for the sample to detect.
- **Causal minimality.** No arrow in the graph can be removed without breaking Markov. It rules out arrows that do no work.
- **Causal sufficiency.** No unmeasured common cause of two variables in the graph. Often the hardest to defend.
- None of these can be checked from the data alone. They are stated, argued for, and probed.

Next: the three building blocks every path is made of.`,
    },
  ],
};
