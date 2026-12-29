import { md, fmt } from '../../../app/runtime/md.js';

export default {
  id: 'c11-frontdoor',
  title: 'The frontdoor criterion',
  track: 'causal',
  minutes: 13,
  question: 'The only confounder was never measured, so no adjustment set exists. Can the effect still be recovered from the columns you do have?',
  summary: 'Identify a causal effect despite an unmeasured confounder by going through a mediator, compute it in the linear case, and check the three conditions that make it legitimate.',
  prereqs: ['c10-backdoor'],
  sources: [{ book: 'molak', chapter: 6 }, { note: '06 - Nodes, Edges, and Statistical (In)dependence' }],
  misconceptions: {
    'frontdoor-skip-adjust': 'Estimating the mediator-to-outcome half of a frontdoor analysis without adjusting for the treatment',
    'estimator-warns': 'Expecting a fitted model to report when its identifying assumptions fail',
    'mediator-absorbs-confounding': 'Thinking a mediator removes confounding even when the confounder reaches the mediator directly',
  },

  setup({ E }) {
    // U = motivation (never measured), X = GPS use, M = hippocampal volume, Y = spatial memory.
    const A = -0.6, B = 0.7, directCoef = -0.3;
    const world = (cU, extra = {}) => E.scm.linearScm(
      { X: { U: -1 }, M: { X: A, ...(extra.M || {}) }, Y: { M: B, U: cU, ...(extra.Y || {}) } },
      { order: ['U', 'X', 'M', 'Y'], sd: { M: 0.5 } });
    const run = (m, n, seed) => {
      const d = m.simulate(n, seed), fd = E.causal.frontdoorLinear(d.X, d.M, d.Y), nv = E.causal.regressionAdjust(d.X, d.Y);
      return { truth: m.totalEffect('X', 'Y'), naive: nv.effect, naiveSe: nv.se, fd: fd.effect, a: fd.xToM, b: fd.mToY, d };
    };
    const n = 4000;
    const mainRun = run(world(0.6), n, 'c11-world');
    const { d: dMain, ...main } = mainRun;
    // The first regression with the collider Y added by mistake.
    const aWithY = E.fit.olsCols([dMain.X, dMain.Y], dMain.M).beta[1];
    // The same world with the confounding strength (U -> Y) varied, for the slider.
    const strip = r => { const { d, ...rest } = r; return rest; };
    const grid = Array.from({ length: 16 }, (_, i) => i / 10).map(cU => ({ cU, ...strip(run(world(cU), 5000, 'c11-grid')) }));
    const gMain = grid[6];
    // Two worlds that break a condition.
    const leak = strip(run(world(0.6, { M: { U: 0.5 } }), n, 'c11-leak'));               // U also affects M
    const direct = strip(run(world(0.6, { Y: { X: directCoef } }), n, 'c11-direct'));    // part of the effect bypasses M
    const graph = 'U -> X; U -> Y; X -> M; M -> Y';
    const gLeak = graph + '; U -> M', gDirect = graph + '; X -> Y';
    const g = E.dag.parse(graph);
    const pos = { U: [0.5, 0.0], X: [0.08, 0.9], M: [0.5, 0.9], Y: [0.92, 0.9] };
    const labels = { X: 'GPS use', M: 'hippocampal volume', Y: 'spatial memory', U: 'motivation (not measured)' };

    // A second simulated study, for practice: same diagram, other strengths.
    const pm = E.scm.linearScm({ X: { U: 1 }, M: { X: 0.8 }, Y: { M: 0.5, U: 0.9 } }, { order: ['U', 'X', 'M', 'Y'], sd: { M: 0.5 } });
    const prac = { n: 3000, ...strip(run(pm, 3000, 'c11-practice')) };

    // Transfer: smoking -> tar -> cancer risk score, with an unmeasured genotype behind smoking and cancer.
    const sm = E.scm.linearScm({ X: { U: 1 }, M: { X: 0.9 }, Y: { M: 0.5, U: 0.8 } }, { order: ['U', 'X', 'M', 'Y'], sd: { M: 0.5 } });
    const ds = sm.simulate(5000, 'c11-smoking');
    const sFd = E.causal.frontdoorLinear(ds.X, ds.M, ds.Y);
    const smoke = {
      n: 5000, truth: sm.totalEffect('X', 'Y'), fd: sFd.effect, a: sFd.xToM, b: sFd.mToY,
      naive: E.causal.regressionAdjust(ds.X, ds.Y).effect,
      xGivenM: E.fit.olsCols([ds.X, ds.M], ds.Y).beta[1],                 // coefficient of X with the mediator held fixed
      bPlain: E.fit.simpleRegression(ds.M, ds.Y).slope,                  // second half without adjusting for X
    };
    smoke.noAdjust = smoke.a * smoke.bPlain;

    return {
      A, B, directCoef, n, main, aWithY, grid, gMain, leak, direct, graph, gLeak, gDirect, pos, labels, prac, smoke,
      backdoorSets: E.dag.adjustmentSets(g, 'X', 'Y', { observed: ['X', 'M', 'Y'] }),
      fdOk: E.dag.isFrontdoorSet(g, 'X', 'Y', ['M']),
      fdLeak: E.dag.isFrontdoorSet(E.dag.parse(gLeak), 'X', 'Y', ['M']),
      fdDirect: E.dag.isFrontdoorSet(E.dag.parse(gDirect), 'X', 'Y', ['M']),
      xmOk: E.dag.isBackdoorSet(g, 'X', 'M', []),
      xmBad: E.dag.isBackdoorSet(g, 'X', 'M', ['Y']),
      myPlain: E.dag.isBackdoorSet(g, 'M', 'Y', []),
      myX: E.dag.isBackdoorSet(g, 'M', 'Y', ['X']),
      mediated: A * B,
    };
  },

  claims: [
    c => Math.abs(c.main.truth - (-0.42)) < 1e-12 && Math.abs(c.mediated - c.main.truth) < 1e-12,
    c => c.backdoorSets.length === 0,                                        // no observed backdoor set exists
    c => c.fdOk === true && c.fdLeak === false && c.fdDirect === false,
    c => c.xmOk === true && c.xmBad === false && c.myPlain === false && c.myX === true,
    c => Math.abs(c.main.fd - c.main.truth) < 0.03,                          // frontdoor recovers the truth
    c => c.main.naive + 1.96 * c.main.naiveSe < c.main.truth - 0.2,          // naive is clearly too negative
    c => Math.abs(c.main.a - c.A) < 0.02 && Math.abs(c.main.b - c.B) < 0.05,
    c => Math.abs(c.aWithY - c.A) > 0.05,                                    // adjusting for the collider Y spoils the first half
    c => Math.abs(c.grid[0].naive - c.grid[0].truth) < 0.04,                 // no confounding: naive is fine
    c => c.grid.every(r => Math.abs(r.fd - r.truth) < 0.05),                 // frontdoor holds at every strength
    c => c.grid.every((r, i) => i === 0 || r.naive < c.grid[i - 1].naive),   // naive drifts steadily
    c => c.grid[15].naive < 2 * c.main.truth && c.grid[5].naive > 2 * c.main.truth,
    c => c.grid[12].naive < 2 * c.main.truth,                                // the explore solution
    c => c.gMain.cU === 0.6 && c.gMain.naive < c.gMain.truth - 0.2,
    c => Math.abs(c.leak.fd - c.leak.truth) > 0.3,                           // leak: frontdoor is badly biased
    c => Math.abs(c.direct.truth - (-0.72)) < 1e-12 && Math.abs(c.direct.fd - c.mediated) < 0.03,   // direct path: only the mediated part
    c => Math.abs(c.prac.truth - 0.4) < 1e-12 && Math.abs(c.prac.fd - c.prac.truth) < 0.03 && c.prac.naive > c.prac.truth + 0.3,
    c => Math.abs(c.smoke.truth - 0.45) < 1e-12 && Math.abs(c.smoke.fd - c.smoke.truth) < 0.03,
    c => c.smoke.naive > c.smoke.truth + 0.3 && c.smoke.noAdjust > c.smoke.truth + 0.2,
    c => c.smoke.xGivenM > 0.2 && Math.abs(c.smoke.xGivenM - c.smoke.truth) > 0.05,
  ],

  steps: [
    {
      kind: 'read', phase: 'hook',
      title: 'A confounder nobody measured',
      body: md`
People who use GPS a lot ($X$) tend to have worse spatial memory ($Y$). Does GPS use *cause* the decline?

A sceptic offers another story: **motivation** ($U$). Unmotivated people lean on GPS more, and they also put less effort into learning their surroundings. Motivation would then be a common cause of both, and no study of GPS and memory recorded it.

In the diagram, dashed means unobserved. The backdoor path $X \leftarrow U \rightarrow Y$ is open, and the only variable on it is the one you do not have.

One more piece of knowledge: GPS use is thought to act on memory by changing the **hippocampus**, a brain structure whose volume ($M$) you *can* measure. $M$ is a **mediator**: it sits on the causal path from $X$ to $Y$.`,
      widget: c => ({ type: 'dag', params: { graph: c.graph, pos: c.pos, labels: c.labels, exposure: 'X', outcome: 'Y', unobserved: ['U'], mode: 'view', showVerdict: false } }),
    },
    {
      kind: 'predict', phase: 'hook',
      title: 'Three columns, one missing',
      body: md`
You have three measured columns: GPS use $X$, hippocampal volume $M$ and spatial memory $Y$. Motivation $U$ causes both $X$ and $Y$ and is not in the data. The effect of $X$ on $Y$ travels only through $M$.

Assume the linear model in the diagram, independent disturbances and sufficient overlap. Can the causal effect of $X$ on $Y$ be recovered from these three columns?`,
      widget: c => ({ type: 'dag', params: { graph: c.graph, pos: c.pos, exposure: 'X', outcome: 'Y', unobserved: ['U'], mode: 'view', showPaths: false, showVerdict: false } }),
      options: [
        { text: 'No. Without U the backdoor path cannot be blocked, so nothing can be done', why: md`The first half is right: no measured variable blocks $X \leftarrow U \rightarrow Y$, so the backdoor criterion offers nothing. But the backdoor criterion is not the only route to an effect.` },
        { text: 'Yes: regress Y on X and M, and read the coefficient of X', misconception: 'mediator-as-confounder', why: md`$M$ is not on the backdoor path, so it blocks nothing there. It is on the causal path, so holding it fixed removes the effect you are after.` },
        { text: 'Yes, but it takes two regressions, not one', correct: true, why: md`The effect travels $X \rightarrow M \rightarrow Y$. Each of the two arrows can be estimated cleanly, and the two pieces combine.` },
      ],
      reveal: md`
No single regression of $Y$ on the measured columns gives the effect: there is no valid adjustment set. The way out is to stop treating $X \rightarrow Y$ as one problem. Split it into the effect of $X$ on $M$ and the effect of $M$ on $Y$, identify each one separately, and put them back together.

First see that it works. Then take it apart.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'Turn the confounding up',
      body: c => md`
A **simulated** study follows the diagram, so the truth is known: the effect of $X$ on $Y$ is ${fmt(c.main.truth, 2)}. The slider sets how strongly motivation affects memory (the $U \rightarrow Y$ arrow). At each setting 5,000 simulated people are generated and two estimates are computed from $X$, $M$ and $Y$ alone:

- **naive**: the slope of $Y$ on $X$;
- **frontdoor**: (slope of $M$ on $X$) × (coefficient of $M$ in a regression of $Y$ on $M$ and $X$).

At zero there is no confounding. The two estimates can still differ by sampling error.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          controls: [{ id: 'cU', label: 'strength of motivation → memory', min: 0, max: 1.5, step: 0.1, value: 0 }],
          height: 300,
          view: s => {
            const i = Math.round(s.cU * 10), r = c.grid[i];
            return {
              x: [-0.05, 1.55], y: [-1.3, 0], xLabel: 'strength of the U → Y arrow', yLabel: 'estimated effect of X on Y',
              curves: [
                { x: c.grid.map(q => q.cU), y: c.grid.map(q => q.fd), color: 0, label: 'frontdoor' },
                { x: c.grid.map(q => q.cU), y: c.grid.map(q => q.naive), color: 1, dash: true, label: 'naive: Y on X' },
              ],
              points: [{ xs: [r.cU], ys: [r.naive], color: 1, r: 5 }, { xs: [r.cU], ys: [r.fd], color: 0, r: 5 }],
              hlines: [{ y: c.main.truth, label: 'true effect' }],
              readout: md`Naive **${fmt(r.naive, 2)}**, frontdoor **${fmt(r.fd, 2)}**, truth ${fmt(r.truth, 2)}.`,
              out: { naive: r.naive, fd: r.fd },
            };
          },
        },
      }),
      goal: 'Make the confounding strong enough that the naive estimate falls below twice the true effect (more than twice as negative).',
      done: (c, w) => w.naive < 2 * c.main.truth,
      solution: () => ({ cU: 1.2 }),
      feedback: { right: (c, w) => md`Naive ${fmt(w.naive, 2)} against a truth of ${fmt(c.main.truth, 2)}, while the frontdoor estimate sits at ${fmt(w.fd, 2)}. The frontdoor calculation uses only measured columns. Under this model its population target stays fixed. Finite-sample estimates can still vary.` },
    },
    {
      kind: 'read', phase: 'name',
      title: 'Two halves and a product',
      body: c => md`
The effect of $X$ on $Y$ is a chain of two effects, and each one can be identified with the backdoor criterion.

- **$X$ on $M$.** The only backdoor path is $X \leftarrow U \rightarrow Y \leftarrow M$. Two arrows meet at $Y$, so $Y$ is a collider and the path is already blocked. Adjust for nothing: the slope $a$ of $M$ on $X$.
- **$M$ on $Y$.** The backdoor path $M \leftarrow X \leftarrow U \rightarrow Y$ is open, and $X$ lies on it. Adjust for $X$: the coefficient $b$ of $M$ in a regression of $Y$ on $M$ and $X$.

In a linear model, effects multiply along a chain:

$$\qa{\text{frontdoor estimate}} = a \times b$$

With the $U \rightarrow Y$ arrow at ${c.gMain.cU}, the [[a:frontdoor estimate]] is ${fmt(c.gMain.fd, 2)} and the [[b:naive slope]] is ${fmt(c.gMain.naive, 2)}. The truth is ${fmt(c.gMain.truth, 2)}.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          height: 280,
          view: () => ({
            x: [-0.05, 1.55], y: [-1.3, 0], xLabel: 'strength of the U → Y arrow', yLabel: 'estimated effect of X on Y',
            curves: [
              { x: c.grid.map(q => q.cU), y: c.grid.map(q => q.fd), color: 0, label: 'frontdoor' },
              { x: c.grid.map(q => q.cU), y: c.grid.map(q => q.naive), color: 1, dash: true, label: 'naive: Y on X' },
            ],
            points: [{ xs: [c.gMain.cU], ys: [c.gMain.naive], color: 1, r: 5 }, { xs: [c.gMain.cU], ys: [c.gMain.fd], color: 0, r: 5 }],
            hlines: [{ y: c.main.truth, label: 'true effect' }],
          }),
        },
      }),
    },
    {
      kind: 'read', phase: 'name',
      title: 'The frontdoor criterion',
      body: md`
A set of mediators $M$ satisfies the **frontdoor criterion** for the effect of $X$ on $Y$ if:

1. $M$ intercepts **every** causal path from $X$ to $Y$ (full mediation);
2. there is no open backdoor path from $X$ to $M$;
3. every backdoor path from $M$ to $Y$ is blocked by $X$.

Then the effect is identified even with an unmeasured confounder of $X$ and $Y$. With linear relationships the estimate is two regressions and a product, as in the code. In general the product becomes the **frontdoor formula**:

$$P(y \mid do(x)) = \sum_{m} P(m \mid x) \sum_{x'} P(y \mid x', m)\, P(x')$$

The inner sum is the effect of $M$ on $Y$ adjusted for $X$ (second half). The outer sum weights it by how $X$ moves $M$ (first half).`,
      widget: { type: 'code', params: { file: 'c11-frontdoor-linear.py', start: 1, highlight: [9, 13, 16], caption: 'frontdoor adjustment, linear case (after the chapter 6 notes)' } },
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example: GPS and memory',
      body: c => md`
A simulated study of ${c.n.toLocaleString('en-GB')} people follows the diagram $U \rightarrow X$, $U \rightarrow Y$, $X \rightarrow M \rightarrow Y$, with motivation $U$ withheld. Estimate the effect of one more unit of GPS use $X$ on spatial memory $Y$.`,
      widget: c => ({ type: 'dag', params: { graph: c.graph, pos: c.pos, exposure: 'X', outcome: 'M', unobserved: ['U'], mode: 'view', showVerdict: false, height: 240 } }),
      lines: [
        c => md`**First half.** The backdoor path from $X$ to $M$ is blocked at the collider $Y$, so regress $M$ on $X$ alone: slope $a = ${fmt(c.main.a, 2)}$.`,
        c => md`**Second half.** The backdoor path from $M$ to $Y$ runs through $X$, so regress $Y$ on $M$ and $X$: the coefficient of $M$ is $b = ${fmt(c.main.b, 2)}$.`,
        c => md`**Combine.** One unit of $X$ moves $M$ by $a$, and each unit of $M$ moves $Y$ by $b$: $${fmt(c.main.a, 2)} \times ${fmt(c.main.b, 2)} \approx ${fmt(c.main.fd, 2)}$.`,
        c => md`**Compare.** The simulation was built with a true effect of ${fmt(c.main.truth, 2)}. The naive slope of $Y$ on $X$ in the same data is ${fmt(c.main.naive, 2)}: motivation makes GPS look far more harmful than it is.`,
      ],
      ask: md`In the first half, why regress $M$ on $X$ alone, and not on $X$ and $Y$ "to be safe"?`,
      options: [
        { text: 'Y is a collider on the path X ← U → Y ← M. Adjusting for it opens that path and lets motivation into the estimate', correct: true, why: c => md`The path is blocked only while $Y$ is left alone. In these data the slope of $X$ becomes ${fmt(c.aWithY, 2)} once $Y$ is added, against ${fmt(c.main.a, 2)} without it and a true value of ${c.A}.` },
        { text: 'Y lies on no path between X and M, so adding it would change nothing', misconception: 'control-for-everything', why: c => md`It lies on $X \leftarrow U \rightarrow Y \leftarrow M$, as a collider. Adding it moves the slope from ${fmt(c.main.a, 2)} to ${fmt(c.aWithY, 2)}.` },
        { text: 'Y is the outcome, and an outcome may never appear as a predictor in any regression', misconception: 'slip', why: md`The second half does use $Y$ as the outcome and that is fine, but no such general rule exists. The reason is specific: $Y$ is a common effect of $U$ and $M$.` },
      ],
    },
    {
      kind: 'interact', phase: 'practice', id: 'second-half-backdoor', support: true,
      title: 'Second half: M on Y',
      body: md`
The diagram has $U \rightarrow X$, $U \rightarrow Y$, $X \rightarrow M$ and $M \rightarrow Y$, with $U$ unmeasured (dashed). Here $M$ is treated as the cause of interest and $Y$ as the outcome.

A path is blocked when any non-collider on it is adjusted for. The backdoor path $M \leftarrow X \leftarrow U \rightarrow Y$ is open, and you cannot adjust for $U$.

**Click a measured node to close the path.**`,
      widget: c => ({ type: 'dag', params: { graph: c.graph, pos: c.pos, exposure: 'M', outcome: 'Y', unobserved: ['U'], mode: 'condition' } }),
      check: (c, w) => w.validBackdoor,
      solution: () => ({ conditioned: ['X'] }),
      hints: [md`Which measured node lies on $M \leftarrow X \leftarrow U \rightarrow Y$?`],
      feedback: {
        right: md`Adjusting for $X$ blocks the path, because $X$ is a chain node on it. So the coefficient of $M$ in a regression of $Y$ on $M$ and $X$ is the effect of $M$ on $Y$. The treatment itself is the adjustment variable for the second half.`,
        wrong: md`The path $M \leftarrow X \leftarrow U \rightarrow Y$ is still open. One of its middle nodes is measured.`,
      },
    },
    {
      kind: 'numeric', phase: 'practice', id: 'frontdoor-product',
      title: 'Put the halves together',
      body: c => md`
A simulated study of ${c.prac.n.toLocaleString('en-GB')} units follows the diagram $U \rightarrow X$, $U \rightarrow Y$, $X \rightarrow M \rightarrow Y$, with $U$ unmeasured and all relationships linear. Three regressions on the measured columns give:

- $M$ on $X$: slope of $X$ is **${fmt(c.prac.a, 2)}**
- $Y$ on $M$ and $X$: coefficient of $M$ is **${fmt(c.prac.b, 2)}**
- $Y$ on $X$: slope of $X$ is **${fmt(c.prac.naive, 2)}**

What is the frontdoor estimate of the effect on $Y$ of one more unit of $X$?`,
      answer: c => ({ value: c.prac.fd, tol: 0.012 }),
      digits: 2,
      hints: [md`One of the three numbers is the confounded slope and is not used.`, md`Multiply the slope of $M$ on $X$ by the coefficient of $M$ in the regression of $Y$ on $M$ and $X$.`],
      feedback: {
        right: c => md`$${fmt(c.prac.a, 2)} \times ${fmt(c.prac.b, 2)} \approx ${fmt(c.prac.fd, 2)}$. This world was built with a true effect of ${fmt(c.prac.truth, 2)}. The slope of $Y$ on $X$, ${fmt(c.prac.naive, 2)}, contains the confounding by $U$ and plays no part.`,
        wrong: c => md`Effects multiply along the chain $X \rightarrow M \rightarrow Y$: $${fmt(c.prac.a, 2)} \times ${fmt(c.prac.b, 2)}$. The slope of $Y$ on $X$ (${fmt(c.prac.naive, 2)}) is the confounded one.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'frontdoor-leak',
      title: 'When the mediator is itself confounded',
      body: c => md`
GPS use $X$ affects spatial memory $Y$ only through hippocampal volume $M$, and unmeasured motivation $U$ causes both $X$ and $Y$. The frontdoor recipe multiplies the slope of $M$ on $X$ by the coefficient of $M$ in a regression of $Y$ on $M$ and $X$.

Now suppose motivation also affects the hippocampus directly (the extra arrow $U \rightarrow M$ in this diagram). The true effect of $X$ on $Y$ is still ${fmt(c.leak.truth, 2)}. What does the recipe return on ${c.n.toLocaleString('en-GB')} simulated people from this world?`,
      widget: c => ({ type: 'dag', params: { graph: c.gLeak, pos: c.pos, exposure: 'X', outcome: 'M', unobserved: ['U'], mode: 'view', showVerdict: false } }),
      options: [
        { text: c => `A biased answer (${fmt(c.leak.fd, 2)}), with no warning`, correct: true, why: md`$X \leftarrow U \rightarrow M$ is now an open backdoor path into the mediator, so the slope of $M$ on $X$ no longer measures the effect of $X$ on $M$. The second regression is contaminated too, since $U$ now links $M$ and $Y$ even with $X$ held fixed. Both regressions still run and the product still looks like an estimate.` },
        { text: c => `Still about ${fmt(c.leak.truth, 2)}: the mediator absorbs the confounding`, misconception: 'mediator-absorbs-confounding', why: md`A mediator only helps if the confounder cannot reach it except through $X$. Here it can.` },
        { text: 'An error, because the criterion is violated', misconception: 'estimator-warns', why: md`Regressions do not know the diagram. The criterion is checked by you, on the graph, before any fitting.` },
      ],
      hints: [md`Look for a path from $X$ to $M$ that starts with an arrow into $X$ and has no collider on it.`],
    },
    {
      kind: 'numeric', phase: 'practice', id: 'frontdoor-partial-mediation',
      title: 'When the mediator carries only part of the effect',
      body: c => md`
A linear world with an unmeasured confounder $U$ of $X$ and $Y$. $X$ changes $M$ by ${c.A} per unit, and $M$ changes $Y$ by ${c.B} per unit. $X$ also acts on $Y$ **directly**, bypassing $M$, with coefficient ${c.directCoef}. The total effect of $X$ on $Y$ is therefore ${fmt(c.direct.truth, 2)}.

Someone applies the frontdoor recipe with $M$ as the mediator, on a large sample. About what number does it return?`,
      answer: c => ({ value: c.mediated, tol: 0.03 }),
      digits: 2,
      hints: [md`The recipe multiplies the effect of $X$ on $M$ by the effect of $M$ on $Y$. Which part of the total effect is that?`],
      feedback: {
        right: c => md`It returns only the part that goes through $M$: $${c.A} \times ${c.B} = ${fmt(c.mediated, 2)}$ (${fmt(c.direct.fd, 2)} on ${c.n.toLocaleString('en-GB')} simulated people), and misses the direct part. The total is ${fmt(c.direct.truth, 2)}. The direct arrow cannot be rescued either: estimating it would need the backdoor through $U$ closed, which is the original problem.`,
        wrong: c => md`The recipe sees only the route $X \rightarrow M \rightarrow Y$: $${c.A} \times ${c.B} = ${fmt(c.mediated, 2)}$. The direct part (${c.directCoef}) is missed, so condition 1, full mediation, matters.`,
      },
    },
    {
      kind: 'choice', phase: 'transfer', id: 'smoking-tar-frontdoor',
      title: 'A different study',
      body: c => md`
Smoking ($X$) is thought to raise a cancer risk score ($Y$) only by depositing tar in the lungs ($M$). An unmeasured genotype may cause both smoking and cancer. It does not affect tar except through smoking. In ${c.smoke.n.toLocaleString('en-GB')} **simulated** people from this diagram the true effect of $X$ on $Y$ is ${fmt(c.smoke.truth, 2)}, and four analyses of the measured columns give four numbers.

Which analysis estimates the effect of smoking on the risk score?`,
      options: c => [
        { text: `(slope of M on X) × (coefficient of M in Y on M and X) = ${fmt(c.smoke.fd, 2)}`, correct: true, why: md`Smoking to tar needs no adjustment, tar to risk needs smoking held fixed, and the two effects multiply. The genotype is never used.` },
        { text: `The coefficient of X in a regression of Y on X and M = ${fmt(c.smoke.xGivenM, 2)}`, misconception: 'mediator-as-confounder', why: md`This treats tar as an adjustment variable. With tar held fixed, smoking has no causal route left to the risk score, so this coefficient is pure confounding by the genotype. A mediator is used very differently in a frontdoor analysis than a confounder is in a backdoor one.` },
        { text: `(slope of M on X) × (slope of Y on M alone) = ${fmt(c.smoke.noAdjust, 2)}`, misconception: 'frontdoor-skip-adjust', why: md`The second half left the backdoor path $M \leftarrow X \leftarrow U \rightarrow Y$ open. The slope of $Y$ on $M$ alone is ${fmt(c.smoke.bPlain, 2)}, with smoking held fixed it is ${fmt(c.smoke.b, 2)}.` },
        { text: `The slope of Y on X = ${fmt(c.smoke.naive, 2)}`, misconception: 'correlation-is-causation', why: md`The path through the genotype is open, so this slope mixes the effect with the confounding.` },
      ],
      hints: [md`Split the effect into smoking on tar and tar on risk. Which of the two halves has an open backdoor path, and through which measured variable does it run?`],
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-frontdoor',
      title: 'From memory',
      body: md`Without looking back: when a confounder of $X$ and $Y$ is unmeasured, how does a mediator $M$ let you estimate the effect in a linear model? Give the two regressions, say what each adjusts for and why, and state the three conditions of the frontdoor criterion.`,
      model: md`
Split the effect into two halves. Regress $M$ on $X$ with no adjustment: the backdoor path from $X$ to $M$ runs through the collider $Y$ and is already blocked. Regress $Y$ on $M$ and $X$: the backdoor path from $M$ to $Y$ runs through $X$, so $X$ is adjusted for. Multiply the slope of $X$ in the first by the coefficient of $M$ in the second.

The conditions: $M$ intercepts every causal path from $X$ to $Y$, there is no open backdoor path from $X$ to $M$, and every backdoor path from $M$ to $Y$ is blocked by $X$. If one fails, the regressions still run and give a wrong number.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: c => md`
- With an unmeasured confounder of $X$ and $Y$ there may be no backdoor adjustment set. A **mediator** can still identify the effect: the **frontdoor criterion**.
- The recipe: effect of $X$ on $M$ (no adjustment, the collider $Y$ blocks the backdoor), effect of $M$ on $Y$ (adjusting for $X$), then combine. In a linear model, multiply. In the GPS simulation that gave ${fmt(c.main.fd, 2)} for a truth of ${fmt(c.main.truth, 2)}, where the naive slope was ${fmt(c.main.naive, 2)}.
- The estimate never touches the confounder, so its strength does not matter.
- The three conditions: $M$ intercepts every causal path, no open backdoor from $X$ to $M$, and $X$ blocks every backdoor from $M$ to $Y$. Break the second or third and the answer is biased. Break the first and you get only the mediated part. Nothing in the output tells you.
- A mediator that carries the whole effect and is untouched by the confounder is a strong claim. It comes from subject knowledge, not from the data.

Next: do-calculus, the general rules behind both criteria, and what to do when neither door is available.`,
    },
  ],
};
