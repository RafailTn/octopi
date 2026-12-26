import { md, fmt, pct } from '../../../app/runtime/md.js';

export default {
  id: 'c02-scm',
  title: 'The ladder of causation and structural models',
  track: 'causal',
  minutes: 13,
  question: 'Customers who buy one book often buy another. Why does that not tell you what happens when you hand the first book out, and what would you have to write down to know?',
  summary: 'Sort a question onto the right rung of the ladder of causation, and read, draw and simulate a structural causal model.',
  prereqs: ['c01-confounding'],
  sources: [{ book: 'molak', chapter: 2 }, { note: '02 - Judea Pearl and the Ladder of Causation' }, { note: '04 - Graphical Models' }],
  misconceptions: {
    'assignment-is-equation': 'Treating a structural assignment as an equation that can be rearranged or run in any order',
    'same-data-same-mechanism': 'Expecting two models that produce the same data to agree about interventions',
  },

  setup({ E }) {
    const S = E.summary;
    // --- The bookstore (the book's example): two binary variables, A causes B. ---
    const cutA = 0.61, cutB = 0.2, scaleB = 0.5;
    const book = E.scm.scm({
      A: { noise: rng => rng.uniform(), f: (_, u) => (u > cutA ? 1 : 0) },
      B: { parents: ['A'], f: (v, u) => (v.A + scaleB * u > cutB ? 1 : 0) },
    });
    const nBook = 1000;
    const bd = book.simulate(nBook, 'c02-bookshop');
    const pA = 1 - cutA;
    const pBgivenA1 = 1 - E.special.pnorm((cutB - 1) / scaleB), pBgivenA0 = 1 - E.special.pnorm(cutB / scaleB);
    const pAgivenB = (pA * pBgivenA1) / (pA * pBgivenA1 + (1 - pA) * pBgivenA0);
    const count = (a, b) => bd.A.filter((v, i) => v === a && bd.B[i] === b).length;
    const n = { both: count(1, 1), aOnly: count(1, 0), bOnly: count(0, 1), neither: count(0, 0) };
    n.A = n.both + n.aOnly; n.B = n.both + n.bOnly;
    const simPA = n.A / nBook, simPAgivenB = n.both / n.B;
    const forced = book.simulate(nBook, 'c02-bookshop', { do: { B: 1 } });
    const simPAdoB = S.mean(forced.A);
    const sameBuyers = forced.A.every((v, i) => v === bd.A[i]);
    const worlds = ['the records', 'book B given to everyone'];

    // --- A three-variable linear model with adjustable coefficients. Noise is drawn once. ---
    const nLin = 300, r = new E.RNG('c02-noise');
    const U = { Z: [], X: [], Y: [] };
    for (let i = 0; i < nLin; i++) { U.Z.push(r.normal()); U.X.push(r.normal()); U.Y.push(r.normal()); }
    const aZX = 1, bXY = 0.5, cZY = 1;
    const run = (b, cz) => {
      const Z = U.Z, X = Z.map((z, i) => aZX * z + U.X[i]), Y = X.map((x, i) => b * x + cz * Z[i] + U.Y[i]);
      return { Z, X, Y, fit: E.fit.simpleRegression(X, Y) };
    };
    const unitOf = (uz, ux, uy) => { const z = uz, x = aZX * z + ux, y = bXY * x + cZY * z + uy; return { uz, ux, uy, z, x, y }; };
    const unit = unitOf(1, 0.5, -0.2), unit2 = unitOf(-1, 2, 0.3);
    const start = run(0.8, 0), target = run(0, 1.6);

    // --- Two models with opposite arrows and the same observational distribution. ---
    const k = 0.8, sdE = 0.6;
    const fwd = E.scm.linearScm({ Y: { X: k } }, { order: ['X', 'Y'], sd: { X: 1, Y: sdE } });
    const rev = E.scm.linearScm({ X: { Y: k } }, { order: ['Y', 'X'], sd: { Y: 1, X: sdE } });
    const nTwo = 4000, xSet = 2;
    const f = fwd.simulate(nTwo, 'c02-fwd'), g = rev.simulate(nTwo, 'c02-rev');
    const two = {
      rF: S.cor(f.X, f.Y), rR: S.cor(g.X, g.Y), sdF: [S.sd(f.X), S.sd(f.Y)], sdR: [S.sd(g.X), S.sd(g.Y)],
      doF: S.mean(fwd.simulate(nTwo, 'c02-fwd', { do: { X: xSet } }).Y), doR: S.mean(rev.simulate(nTwo, 'c02-rev', { do: { X: xSet } }).Y),
      obsR: S.mean(g.Y),
    };

    return {
      cutA, cutB, scaleB, nBook, pA, pAgivenB, n, simPA, simPAgivenB, simPAdoB, sameBuyers, worlds,
      nLin, aZX, bXY, cZY, run, unit, unit2, start, target, k, sdE, xSet, nTwo, two,
      graph: 'Z -> X; Z -> Y; X -> Y', pos: { Z: [0.5, 0.05], X: [0.1, 0.9], Y: [0.9, 0.9] },
    };
  },

  claims: [
    c => Math.abs(c.pA - 0.39) < 1e-12,
    c => Math.abs(c.simPA - c.pA) < 0.035,
    c => Math.abs(c.pAgivenB - 0.637) < 0.002 && Math.abs(c.simPAgivenB - c.pAgivenB) < 0.05,
    c => c.n.both + c.n.aOnly + c.n.bOnly + c.n.neither === c.nBook,
    c => c.simPAdoB === c.simPA && c.sameBuyers,                  // forcing B leaves every customer's A exactly as it was
    c => c.simPAgivenB > c.simPA + 0.15,                          // seeing B says a lot about A
    c => Math.abs(c.unit.x - 1.5) < 1e-12 && Math.abs(c.unit.y - 1.55) < 1e-12,
    c => Math.abs(c.unit2.x - 1) < 1e-12 && Math.abs(c.unit2.y + 0.2) < 1e-12,
    c => Math.abs(c.start.fit.slope - 0.8) < 0.1,                 // no confounding: the slope is the coefficient
    c => c.target.fit.slope > 0.6,                                // no effect, still a clear slope
    c => Math.abs(c.two.rF - c.two.rR) < 0.03 && Math.abs(c.two.rF - 0.8) < 0.03,
    c => [...c.two.sdF, ...c.two.sdR].every(s => Math.abs(s - 1) < 0.05),
    c => Math.abs(c.two.doF - c.k * c.xSet) < 0.05 && Math.abs(c.two.doR) < 0.05 && c.two.doR === c.two.obsR,
  ],

  steps: [
    {
      kind: 'read', phase: 'hook',
      title: 'What the sales records show',
      body: c => md`
An online bookstore looks at the records of ${c.nBook} customers (simulated here).

- **${pct(c.simPA, 0)}** of all customers bought book A.
- Among the ${c.n.B} customers who bought book B, **${pct(c.simPAgivenB, 0)}** bought book A.

So a customer with book B is much more likely than average to have book A. The marketing team has an idea: send book B to **every** customer for free, and sales of book A should go up.`,
    },
    {
      kind: 'predict', phase: 'hook',
      title: 'Give book B to everyone',
      body: c => md`
In the bookstore's records, ${pct(c.simPA, 0)} of all ${c.nBook} customers bought book A, and ${pct(c.simPAgivenB, 0)} of those who bought book B did.

One more fact about this world, which the records do not show: people buy book B mostly *because* they have read book A. Nothing about owning B makes anyone want A.

The shop sends book B to every customer for free. What share of customers then buy book A?`,
      options: [
        { text: c => `About ${pct(c.simPAgivenB, 0)}, the share among people who have B`, misconception: 'see-is-do', why: md`That share describes customers who *chose* B, and most of them chose it because they already had A. Handing B out does not turn anyone into that kind of customer.` },
        { text: c => `About ${pct(c.simPA, 0)}, as before`, correct: true, why: md`Buying A does not depend on B in this world, so changing B by force cannot reach it.` },
        { text: 'Nearly everyone', misconception: 'correlation-is-causation', why: md`That would need B to cause A strongly. The cause runs the other way here.` },
      ],
      reveal: md`In a simulated world this can be tried: rerun the same customers with book B handed to all of them, and count. Do that next.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'See, then do',
      body: c => md`
Each icon is one of the ${c.nBook} customers. Filled squares own book B. The first block of icons, in the first colour, are the customers who bought book A.

In **the records**, the customers with book B are highlighted: the share of them who bought A is what the bookstore *saw*.

Now switch to the world in which book B is given to everyone, and compare the share who buy A.`,
      widget: c => ({
        type: 'icons',
        params: {
          total: c.nBook, cols: 40, block: 10,
          controls: [{ id: 'world', label: 'world', options: c.worlds, value: c.worlds[0] }],
          groups: s => (s.world === c.worlds[0]
            ? [
              { label: 'bought A and B', count: c.n.both, color: 0, shape: 'square' },
              { label: 'bought A only', count: c.n.aOnly, color: 0, shape: 'ring' },
              { label: 'bought B only', count: c.n.bOnly, color: 1, shape: 'square' },
              { label: 'bought neither', count: c.n.neither, color: 1, shape: 'dot' },
            ]
            : [
              { label: 'bought A, was given B', count: c.n.A, color: 0, shape: 'square' },
              { label: 'did not buy A, was given B', count: c.nBook - c.n.A, color: 1, shape: 'square' },
            ]),
          highlight: s => (s.world === c.worlds[0] ? [0, 2] : []),
          readout: s => (s.world === c.worlds[0]
            ? md`**Seeing.** ${c.n.B} customers bought B (highlighted). Of those, ${c.n.both} bought A: **${pct(c.simPAgivenB, 0)}**. Of all ${c.nBook} customers, ${c.n.A} bought A: ${pct(c.simPA, 0)}.`
            : md`**Doing.** All ${c.nBook} customers now have B. ${c.n.A} of them buy A: **${pct(c.simPAdoB, 0)}**, the same ${c.n.A} customers as before.`),
        },
      }),
      goal: 'Switch to the world in which book B is given to everyone.',
      done: (c, w) => w.world === c.worlds[1],
      solution: c => ({ world: c.worlds[1] }),
      feedback: {
        right: c => md`
With B forced on everyone, ${pct(c.simPAdoB, 0)} buy A: exactly the customers who bought it before, not one more.

Seeing that someone has B told you a lot about A (${pct(c.simPAgivenB, 0)} against ${pct(c.simPA, 0)}). Giving someone B changes nothing about A. The records held the first number. They could not have given you the second.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'The ladder of causation',
      body: c => md`
The two numbers answer two different kinds of question. Judea Pearl orders such questions on a **ladder of causation** with three rungs.

- **Rung 1, association (seeing).** Among customers who have B, how many have A?
$$P(A \mid B) = \frac{\qa{\text{A and B}}}{\qa{\text{A and B}} + \qb{\text{B only}}} = ${pct(c.simPAgivenB, 0).replace('%', '\\%')}$$
- **Rung 2, intervention (doing).** If B is *given* to everyone, how many buy A? Here ${pct(c.simPAdoB, 0)}.
- **Rung 3, counterfactual (imagining).** This customer bought B and A. Would she have bought A had she never got B? A question about one case and a past that did not happen.

Data alone sit on rung 1. Each rung needs more than the one below can supply.`,
      widget: c => ({
        type: 'icons',
        params: {
          total: c.nBook, cols: 40, block: 10,
          groups: [
            { label: 'bought A and B', count: c.n.both, color: 0, shape: 'square' },
            { label: 'bought A only', count: c.n.aOnly, color: 0, shape: 'ring' },
            { label: 'bought B only', count: c.n.bOnly, color: 1, shape: 'square' },
            { label: 'bought neither', count: c.n.neither, color: 1, shape: 'dot' },
          ],
          highlight: [0, 2],
        },
      }),
    },
    {
      kind: 'read', phase: 'name',
      title: 'A model you can run',
      body: c => md`
The "more" is the mechanism. A **structural causal model** (SCM) writes it as a recipe. This one generated the bookstore ($A$, $B$ are 1 for "buys", 0 for "does not"):

$$A := [\,U_A > ${c.cutA}\,] \qquad B := [\,A + ${c.scaleB}\,U_B > ${c.cutB}\,]$$

The square brackets mean "1 if true, 0 if false".

- $U_A$ (uniform between 0 and 1) and $U_B$ (standard normal) are **noise terms**: everything that affects a variable and is not in the model. They are independent of each other.
- The sign $:=$ is an **assignment**, not an equation: $B$ is *computed from* $A$. Nothing computes $A$ from $B$, which is why forcing $B$ left $A$ alone.

An SCM implies a **graph**: an arrow into each variable from every variable on the right-hand side of its assignment. Noise terms are usually not drawn.`,
      widget: () => ({ type: 'dag', params: { graph: 'A -> B', pos: { A: [0.2, 0.5], B: [0.8, 0.5] }, labels: { A: 'buys book A', B: 'buys book B' }, mode: 'view', height: 130 } }),
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example: run a model for one unit',
      body: c => md`
A model with three variables and straight-line assignments, and its graph:

$$Z := U_Z \qquad X := ${c.aZX}\cdot Z + U_X$$
$$Y := ${c.bXY}\,X + ${c.cZY}\cdot Z + U_Y$$

One unit draws the noise values $U_Z = ${c.unit.uz}$, $U_X = ${c.unit.ux}$ and $U_Y = ${c.unit.uy}$. Find its $Z$, $X$ and $Y$. Doing this for many units is what **simulating** from an SCM means.`,
      widget: c => ({ type: 'dag', params: { graph: c.graph, pos: c.pos, mode: 'view', height: 220 } }),
      lines: [
        c => md`$Z$ has no arrow coming in, so it is its noise: $Z = ${c.unit.z}$.`,
        c => md`$X$ has one parent, $Z$, which is now known: $X = ${c.aZX} \times ${c.unit.z} + ${c.unit.ux} = ${c.unit.x}$.`,
        c => md`$Y$ has two parents, $X$ and $Z$, both known: $Y = ${c.bXY} \times ${c.unit.x} + ${c.cZY} \times ${c.unit.z} + (${c.unit.uy}) = ${fmt(c.unit.y, 2)}$.`,
        md`The order was $Z$, then $X$, then $Y$: parents before children.`,
      ],
      ask: md`Why did $Z$ have to be computed before $X$, and $X$ before $Y$?`,
      options: [
        { text: 'Each assignment needs the values of the variable\'s direct causes, so those must exist first', correct: true, why: md`$:=$ computes a variable from its parents and its own noise. The graph gives the order: follow the arrows.` },
        { text: 'It did not: these are equations, so they can be solved in any order', misconception: 'assignment-is-equation', why: md`As algebra the three lines could be rearranged. As a mechanism they cannot: $X$ is made from $Z$, and nothing in the model makes $Z$ from $X$.` },
        { text: 'Variables are computed in order of how much noise they have', why: md`The noise sizes play no part. The order comes from which variable feeds which.` },
      ],
    },
    {
      kind: 'numeric', phase: 'practice', id: 'run-one-unit', support: true,
      title: 'Another unit',
      body: c => md`
A structural causal model with three variables:

$$Z := U_Z \qquad X := ${c.aZX}\cdot Z + U_X$$
$$Y := ${c.bXY}\,X + ${c.cZY}\cdot Z + U_Y$$

A unit draws $U_Z = ${c.unit2.uz}$, $U_X = ${c.unit2.ux}$ and $U_Y = ${c.unit2.uy}$. The first two steps are done: $Z = ${c.unit2.z}$, and $X = ${c.unit2.z} + ${c.unit2.ux} = ${c.unit2.x}$.

What is this unit's $Y$?`,
      answer: c => ({ value: c.unit2.y, tol: 0.01 }),
      digits: 2,
      hints: [c => md`Put $X = ${c.unit2.x}$ and $Z = ${c.unit2.z}$ into the assignment for $Y$, then add $U_Y$.`],
      feedback: {
        right: c => md`$Y = ${c.bXY} \times ${c.unit2.x} + ${c.cZY} \times (${c.unit2.z}) + ${c.unit2.uy} = ${fmt(c.unit2.y, 2)}$. Parents first, then the child.`,
        wrong: c => md`$Y = ${c.bXY} \times X + ${c.cZY} \times Z + U_Y$ with $X = ${c.unit2.x}$, $Z = ${c.unit2.z}$ and $U_Y = ${c.unit2.uy}$.`,
      },
    },
    {
      kind: 'numeric', phase: 'practice', id: 'share-from-recipe',
      title: 'From the recipe to the data',
      body: c => md`
In a structural causal model of a bookstore, a customer buys book A when their noise term is large enough:

$$A := [\,U_A > ${c.cutA}\,]$$

The brackets mean 1 if true and 0 if false. $U_A$ is uniform between 0 and 1, so every value in that range is equally likely. What share of customers buy book A?`,
      answer: c => ({ value: c.pA, tol: 0.005 }),
      digits: 2,
      hints: [md`What share of the interval from 0 to 1 lies above the threshold?`],
      feedback: {
        right: c => md`$1 - ${c.cutA} = ${fmt(c.pA, 2)}$. Running the recipe for ${c.nBook} simulated customers gave ${fmt(c.simPA, 3)}: the same up to sampling noise. The recipe fixes the distribution of the data, and the data are one sample from it.`,
        wrong: c => md`$A$ is 1 when $U_A$ is above ${c.cutA}. For a uniform number between 0 and 1 that happens with probability $1 - ${c.cutA}$.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'graph-to-model',
      title: 'From a graph to its model',
      body: md`
A structural causal model implies a graph: an arrow into each variable from every variable on the right-hand side of its assignment.

Which model does this graph belong to? ($f$ stands for "some function of", $U$ for a noise term.)`,
      widget: c => ({ type: 'dag', params: { graph: c.graph, pos: c.pos, mode: 'view', height: 220 } }),
      options: [
        { text: md`$Z := U_Z$, $\;X := f(Z, U_X)$, $\;Y := f(X, U_Y)$`, misconception: 'slip', why: md`This drops the arrow from $Z$ to $Y$: $Z$ would then affect $Y$ only by way of $X$.` },
        { text: md`$X := U_X$, $\;Z := f(X, U_Z)$, $\;Y := f(X, Z, U_Y)$`, misconception: 'assignment-is-equation', why: md`Here $Z$ is computed from $X$, which is the arrow $X \rightarrow Z$. The graph shows $Z \rightarrow X$, and the direction is the whole content of an assignment.` },
        { text: md`$Z := U_Z$, $\;X := f(Z, U_X)$, $\;Y := f(X, Z, U_Y)$`, correct: true, why: md`$Z$ has no incoming arrow, so only noise. $X$ has one arrow, from $Z$. $Y$ has two, from $X$ and $Z$.` },
      ],
      hints: [md`For each node, list the arrows pointing into it. Those are the variables its assignment uses.`],
    },
    {
      kind: 'interact', phase: 'practice', id: 'slope-without-effect',
      title: 'Change the recipe, watch the data',
      body: c => md`
${c.nLin} units simulated from

$$Z := U_Z \qquad X := Z + U_X \qquad Y := b\,X + c\,Z + U_Y$$

The noise draws stay fixed. The sliders change $b$ and $c$, and every unit is recomputed. The solid line is the least-squares fit of $Y$ on $X$. The dashed line has slope $b$: what the recipe says $X$ does to $Y$.

Build a world in which **$X$ has no effect on $Y$ at all, yet the fitted slope is above 0.5**.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          height: 320,
          controls: [
            { id: 'b', label: 'b: effect of X on Y', min: -1, max: 1.5, step: 0.1, value: 0.8 },
            { id: 'cz', label: 'c: effect of Z on Y', min: 0, max: 2, step: 0.1, value: 0 },
          ],
          view: s => {
            const w = c.run(s.b, s.cz), fit = w.fit;
            return {
              x: [-5.5, 5.5], y: [-11, 11], xLabel: 'X', yLabel: 'Y',
              points: [{ xs: w.X, ys: w.Y, color: 1, r: 3, opacity: 0.7, label: 'simulated units' }],
              curves: [
                { fn: x => fit.intercept + fit.slope * x, color: 0, label: `fitted: slope ${fmt(fit.slope, 2)}` },
                { fn: x => s.b * x, color: 'var(--foreground)', dash: true, label: `recipe: slope ${fmt(s.b, 1)}` },
              ],
              readout: md`$Y := ${fmt(s.b, 1)}\,X + ${fmt(s.cz, 1)}\,Z + U_Y$. Fitted slope of $Y$ on $X$: **${fmt(fit.slope, 2)}**. Effect of $X$ written in the recipe: **${fmt(s.b, 1)}**.`,
              out: { slope: fit.slope },
            };
          },
        },
      }),
      check: (c, w) => (Math.abs(w.b) > 1e-9 ? { ok: false, msg: md`$b$ is ${fmt(w.b, 1)}, so $X$ still has an effect on $Y$. Set $b$ to 0 first.` } : w.slope > 0.5 ? true : { ok: false, msg: md`$X$ has no effect now, and the fitted slope is ${fmt(w.slope, 2)}. Something else has to connect $X$ and $Y$: raise $c$.` }),
      solution: () => ({ b: 0, cz: 1.6 }),
      hints: [md`Set $b$ to 0. Then look for another way for $X$ and $Y$ to move together.`, md`$Z$ already feeds $X$. Let it feed $Y$ too: raise $c$.`],
      feedback: {
        right: (c, w) => md`
With $b = 0$ the assignment for $Y$ no longer contains $X$, and the cloud still rises with slope ${fmt(w.slope, 2)}. All of it comes from $Z$, which feeds both $X$ and $Y$: confounding, built by hand.

The fitted line describes the data (rung 1). The dashed line describes the mechanism. They coincide only when nothing else connects $X$ and $Y$.`,
        wrong: md`Set $b$ to 0 and raise $c$ until the fitted slope passes 0.5.`,
      },
    },
    {
      kind: 'order', phase: 'practice', id: 'ladder-order',
      title: 'Which rung?',
      body: md`
A doctor asks three questions about a drug. Put them in order from **rung 1 (association)** at the top to **rung 3 (counterfactual)** at the bottom.`,
      items: [
        'Among the patients in the records who took the drug, what share recovered?',
        'If I prescribe the drug to all my patients, what share will recover?',
        'This patient took the drug and recovered. Would she have recovered without it?',
      ],
      hints: [md`Rung 1 compares things as they are found. Rung 2 changes something and looks. Rung 3 asks about one specific unit in a world that did not happen.`],
      feedback: {
        right: md`Filtering records is seeing: perhaps the drug was given mainly to mild cases. Prescribing is doing, which a randomised trial can answer. Asking what would have happened to one patient who already has an outcome is imagining, and needs more than either.`,
        wrong: md`Ask of each question: am I describing groups as they are, changing something on purpose, or asking about an alternative past of one person?`,
      },
    },
    {
      kind: 'choice', phase: 'transfer', id: 'two-worlds',
      title: 'Same data, two mechanisms',
      body: c => md`
Two different worlds, each simulated ${c.nTwo} times:

- **World 1:** $X := U_X$, then $Y := ${c.k}\,X + U_Y$
- **World 2:** $Y := U_Y$, then $X := ${c.k}\,Y + U_X$

The noise is scaled so that both variables have mean 0 and standard deviation 1 in both worlds. The observed correlation between $X$ and $Y$ is ${fmt(c.two.rF, 2)} in world 1 and ${fmt(c.two.rR, 2)} in world 2: the two scatter plots look the same.

In each world you now **set** $X$ to ${c.xSet} for every unit. What happens to the average of $Y$?`,
      options: [
        { text: c => `It moves to about ${fmt(c.k * c.xSet, 1)} in both, since the data are the same`, misconception: 'same-data-same-mechanism', why: md`The data are the same, the mechanisms are not. Identical rung-1 information, different rung-2 answers.` },
        { text: c => `It moves to about ${fmt(c.k * c.xSet, 1)} in world 1 and stays near 0 in world 2`, correct: true, why: c => md`In world 1, $Y$ is computed from $X$, so it follows: the simulation gives ${fmt(c.two.doF, 2)}. In world 2, $Y$ is computed before $X$ and never looks at it: the simulated mean is $${fmt(c.two.doR, 2)}$, exactly what it was. No amount of data on $X$ and $Y$ alone tells these worlds apart.` },
        { text: 'It stays near 0 in both', misconception: 'slip', why: md`In world 1 the assignment for $Y$ contains $X$, so forcing $X$ moves $Y$.` },
      ],
      hints: [md`In each world, check whether the assignment for $Y$ mentions $X$.`],
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-ladder-scm',
      title: 'From memory',
      body: md`Without looking back: name the three rungs of the ladder of causation with one question for each, and say what a structural causal model consists of.`,
      model: md`
Rung 1 is association (seeing): among units that have $B$, how many have $A$? Rung 2 is intervention (doing): if $B$ is set for everyone, what happens to $A$? Rung 3 is counterfactual (imagining): for this one unit, given what happened, what would have happened otherwise? Data alone answer only rung 1.

A structural causal model gives each variable an assignment $:=$ that computes it from its direct causes and its own independent noise term. It implies a graph (an arrow from each right-hand-side variable), and it is simulated by drawing the noise and computing parents before children.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: c => md`
- The **ladder of causation** has three rungs: **association** (seeing), **intervention** (doing), **counterfactual** (imagining). Data alone live on rung 1.
- A **structural causal model** lists, for each variable, an assignment $:=$ that computes it from its direct causes and an independent **noise term**.
- The SCM implies a **graph**: an arrow into each variable from everything on the right-hand side of its assignment.
- To **simulate**, draw the noise and compute the variables in causal order, parents first.
- Two SCMs can produce the same data and still disagree about what happens when you act. In the bookstore, ${pct(c.simPAgivenB, 0)} of the customers seen with B had A, while giving B to everyone left A at ${pct(c.simPA, 0)}.

Next: the notation for doing, $do(\cdot)$, and what an intervention does to a model and its graph.`,
    },
  ],
};
