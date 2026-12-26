import { md } from '../../../app/runtime/md.js';

const list = xs => (xs.length === 0 ? 'none' : xs.length === 1 ? xs[0] : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);
// An adjacency matrix as a KaTeX array: row labels (from) in the first colour, column labels (to) in the second.
const matrixTex = (nodes, m) => `\\begin{array}{c|${'c'.repeat(nodes.length)}} & ${nodes.map(n => `\\qb{${n}}`).join(' & ')} \\\\ \\hline ${nodes.map((r, i) => `\\qa{${r}} & ${m[i].join(' & ')}`).join(' \\\\ ')} \\end{array}`;

export default {
  id: 'c06-graphs',
  title: 'Graphs, adjacency matrices and the limits of DAGs',
  track: 'causal',
  minutes: 13,
  question: 'How do you turn a causal story into an object you and a computer can calculate with, and what kind of story does that object refuse to hold?',
  summary: 'Read and build a causal graph, name the relatives of a node, write the graph as an adjacency matrix, and say what a DAG cannot represent.',
  prereqs: ['c04-counterfactuals'],
  sources: [{ book: 'molak', chapter: 4 }, { note: '04 - Graphical Models' }],
  misconceptions: {
    'arrow-for-any-influence': 'Drawing an arrow for every influence, direct or not',
    'parents-are-all-ancestors': 'Confusing parents and children with ancestors and descendants',
    'adjacency-row-col': 'Swapping the roles of rows (from) and columns (to) in an adjacency matrix',
    'adjacency-symmetric': 'Reading the adjacency matrix of a directed graph as symmetric',
    'zero-diagonal-is-dag': 'Thinking a matrix with a zero diagonal and no mirrored pair must be acyclic',
    'reverse-arrow-to-fix-cycle': 'Removing a cycle by reversing or dropping an arrow and keeping the causal reading',
  },

  setup({ E }) {
    const D = E.dag;
    const sorted = xs => xs.slice().sort();
    const matrix = g => g.nodes.map(r => g.nodes.map(k => (D.hasEdge(g, r, k) ? 1 : 0)));
    const withEdge = (g, a, b) => ({ nodes: g.nodes.slice(), edges: [...g.edges, [a, b]] });

    // 1. Build a graph from a description.
    const names = { S: 'season', R: 'rain', P: 'sprinkler on', W: 'pavement wet', L: 'pavement slippery' };
    const target = { nodes: Object.keys(names), edges: [['S', 'R'], ['S', 'P'], ['R', 'W'], ['P', 'W'], ['W', 'L']] };
    const targetPos = { S: [0.5, 0], R: [0.1, 0.42], P: [0.9, 0.42], W: [0.28, 1], L: [0.72, 1] };       // a pentagon: no arrow can run behind a third node
    const key = e => e.join('>');
    const score = edges => {
      const T = new Set(target.edges.map(key)), L = new Set(edges.map(key));
      const reversed = edges.filter(([a, b]) => !T.has(key([a, b])) && T.has(key([b, a]))).length;
      const extra = edges.filter(([a, b]) => !T.has(key([a, b])) && !T.has(key([b, a]))).length;
      const missing = target.edges.filter(([a, b]) => !L.has(key([a, b])) && !L.has(key([b, a]))).length;
      return { reversed, extra, missing, match: reversed + extra + missing === 0 && edges.length === target.edges.length };
    };
    const built = { parW: sorted(D.parents(target, 'W')), chS: sorted(D.children(target, 'S')), ancL: sorted(D.ancestors(target, 'L')), desS: sorted(D.descendants(target, 'S')), adjSL: D.adjacent(target, 'S', 'L') };
    const mT = matrix(target);

    // 2. A five-node graph for the family vocabulary.
    const fam = D.parse('A -> B; A -> C; B -> D; C -> D; D -> E');
    const famPos = { A: [0.05, 0.5], B: [0.35, 0.05], C: [0.35, 0.95], D: [0.65, 0.5], E: [0.95, 0.5] };
    const rel = { chB: sorted(D.children(fam, 'B')), desB: sorted(D.descendants(fam, 'B')), ancB: sorted(D.ancestors(fam, 'B')) };

    // 3. Three nodes: the worked matrix, and another one to fill in.
    const g3 = { nodes: ['A', 'B', 'C'], edges: [['A', 'B'], ['C', 'A'], ['C', 'B']] };
    const m3 = matrix(g3);
    const gFill = { nodes: ['A', 'B', 'C'], edges: [['B', 'A'], ['B', 'C'], ['A', 'C']] };
    const mFill = matrix(gFill);

    // 4. Four nodes: read a matrix.
    const g4 = { nodes: ['A', 'B', 'C', 'D'], edges: [['A', 'C'], ['B', 'D'], ['D', 'A'], ['D', 'C']] };
    const m4 = matrix(g4);
    const colSum = g4.nodes.map((_, j) => E.summary.sum(m4.map(r => r[j])));
    const rowSum = m4.map(r => E.summary.sum(r));
    const par4 = Object.fromEntries(g4.nodes.map(n => [n, sorted(D.parents(g4, n))]));
    const roots4 = g4.nodes.filter(n => par4[n].length === 0);
    // Four candidate extra entries and whether the result is still acyclic.
    const adds = { BA: ['B', 'A'], CC: ['C', 'C'], CD: ['C', 'D'], AB: ['A', 'B'] };
    const addOk = Object.fromEntries(Object.entries(adds).map(([k, [a, b]]) => [k, D.isAcyclic(withEdge(g4, a, b))]));
    const mAB = matrix(withEdge(g4, 'A', 'B'));
    const diagZeroAB = mAB.every((r, i) => r[i] === 0);
    const noMirrorAB = mAB.every((r, i) => r.every((v, j) => !(v && mAB[j][i])));

    // 5. A feedback loop, and the same loop unrolled in time.
    const loop = { nodes: ['D', 'S', 'P'], edges: [['D', 'S'], ['S', 'P'], ['P', 'D']] };
    const perStep = loop.nodes.length;
    const unrolled = D.parse('D1 -> S1 -> P1 -> D2 -> S2 -> P2');
    const un = { acyclic: D.isAcyclic(unrolled), d1BeforeD2: D.ancestors(unrolled, 'D2').includes('D1'), p2BeforeD1: D.ancestors(unrolled, 'D1').includes('P2'), nodes: unrolled.nodes.length, steps: unrolled.nodes.length / perStep };
    const manySteps = 50;

    return {
      names, target, targetPos, score, built, mT, wrongBuild: [['R', 'S'], ['S', 'P'], ['R', 'W'], ['P', 'W'], ['W', 'L'], ['S', 'L']],
      fam, famPos, rel, g3, m3, gFill, mFill, g4, m4, colSum, rowSum, par4, roots4, addOk, diagZeroAB, noMirrorAB,
      loop, loopAcyclic: D.isAcyclic(loop), loopOpen: D.isAcyclic({ nodes: loop.nodes, edges: loop.edges.slice(0, 2) }), unrolled, un, perStep, manySteps, manyNodes: manySteps * perStep,
      edgeCount3: g3.edges.length, onesIn3: E.summary.sum(m3.flat()), onesInT: E.summary.sum(mT.flat()),
    };
  },

  claims: [
    c => c.score(c.target.edges).match === true && c.score([]).match === false && c.score([]).missing === 5,
    c => { const s = c.score(c.wrongBuild); return s.reversed === 1 && s.extra === 1 && s.missing === 0 && !s.match; },
    c => c.built.parW.join() === 'P,R' && c.built.chS.join() === 'P,R' && c.built.ancL.join() === 'P,R,S,W' && c.built.desS.length === 4 && c.built.adjSL === false,
    c => c.onesInT === c.target.edges.length && JSON.stringify(c.mT[0]) === '[0,1,1,0,0]',                // row S of the sprinkler matrix: arrows to R and P
    c => c.rel.chB.join() === 'D' && c.rel.desB.join() === 'D,E' && c.rel.ancB.join() === 'A',
    c => JSON.stringify(c.m3) === '[[0,1,0],[0,0,0],[1,1,0]]' && c.onesIn3 === c.edgeCount3,
    c => JSON.stringify(c.mFill) === '[[0,0,1],[1,0,1],[0,0,0]]',
    c => JSON.stringify(c.m4) === '[[0,0,1,0],[0,0,0,1],[0,0,0,0],[1,0,1,0]]',
    c => c.roots4.join() === 'B' && c.colSum.join() === '1,0,2,1' && c.rowSum.join() === '1,1,0,2',
    c => c.addOk.BA === true && c.addOk.CC === false && c.addOk.CD === false && c.addOk.AB === false,
    c => c.diagZeroAB === true && c.noMirrorAB === true,                     // a cycle can hide off the diagonal and without a mirrored pair
    c => c.loopAcyclic === false && c.loopOpen === true,
    c => c.un.acyclic === true && c.un.d1BeforeD2 === true && c.un.p2BeforeD1 === false && c.un.steps === 2 && c.un.nodes === 6,
    c => c.manyNodes === 150,
  ],

  steps: [
    {
      kind: 'predict', phase: 'hook',
      title: 'From a story to arrows',
      body: md`
A causal story about five variables:

- The **season** affects whether it **rains** and whether the **sprinkler** is on.
- Rain and the sprinkler each make the **pavement wet**.
- A wet pavement is **slippery**.

You are about to draw this as a graph in which an arrow $A \rightarrow B$ reads "$A$ is a cause of $B$". The season plainly matters for how slippery the pavement is.

Should the graph have an arrow from season to slippery?`,
      options: [
        { text: 'No: the season reaches slipperiness only through rain, sprinkler and wetness, and those arrows already say so', correct: true, why: md`An arrow stands for a **direct** cause, relative to the variables in the graph. An influence that passes through other variables is carried by the chain of arrows.` },
        { text: 'Yes: the season affects slipperiness, and every influence needs its arrow', misconception: 'arrow-for-any-influence', why: md`An extra arrow would claim something the story does not: that the season makes the pavement slippery in some way *other* than by wetting it.` },
        { text: 'Only if the influence is strong enough', misconception: 'arrow-is-association', why: md`An arrow carries no strength. It says a direct effect exists (of any size), and its absence says there is none.` },
      ],
      reveal: md`Five sentences, five arrows, and none from season to slippery. Build the graph next and check that the season still reaches slipperiness along the arrows.`,
    },
    {
      kind: 'interact', phase: 'explore', id: 'build-sprinkler-graph',
      title: 'Build the graph',
      body: md`
Turn this description into a graph. Click one node, then another, to draw an arrow from the first to the second.

- The **season** (S) affects whether it **rains** (R) and whether the **sprinkler** is on (P).
- Rain and the sprinkler each make the **pavement wet** (W).
- A wet pavement is **slippery** (L).
- Nothing else affects anything directly.`,
      widget: c => ({
        type: 'dag',
        params: {
          graph: { nodes: c.target.nodes, edges: [] }, pos: c.targetPos, labels: c.names, mode: 'edit', height: 330,
          out: (st, info) => c.score(info.original.edges),
          readout: (st, info) => md`Arrows drawn: **${info.original.edges.length}**.`,
        },
      }),
      check: (c, w) => (w.match ? true : { ok: false, msg: md`Compared with the description: ${w.missing} missing, ${w.reversed} pointing the wrong way, ${w.extra} that the description does not contain.${w.extra ? ' Only direct causes get an arrow. For example, the season does make the pavement slippery, but only through rain, sprinkler and wetness, so there is no arrow from S to L.' : ''}` }),
      solution: c => ({ edges: c.target.edges.map(e => e.slice()) }),
      wrongExample: c => ({ edges: c.wrongBuild.map(e => e.slice()) }),
      hints: [md`Each sentence names causes and effects. The arrow starts at the cause.`, md`Five arrows: two out of S, two into W, one from W to L.`],
      feedback: {
        right: md`
Five arrows. Start at $S$ and follow them: you can reach $R$, $P$, $W$ and $L$. So the graph does say that the season matters for slipperiness, without any arrow from $S$ to $L$: the influence runs along $S \rightarrow R \rightarrow W \rightarrow L$ and $S \rightarrow P \rightarrow W \rightarrow L$.`,
        wrong: md`Not yet. Compare each sentence of the description with the arrows you drew.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'A graph and its family words',
      body: c => md`
A **graph** is a set of **nodes** (here: variables) and a set of **edges** joining pairs of nodes. Causal graphs use **directed** edges, arrows: $A \rightarrow B$ reads "$A$ is a direct cause of $B$".

The family words follow the arrows:

- $S$ is a **parent** of $R$, and $R$ a **child** of $S$: there is an arrow $S \rightarrow R$. The parents of $W$ are ${list(c.built.parW)}.
- $S$ is an **ancestor** of $L$, and $L$ a **descendant** of $S$: you can walk from $S$ to $L$ along arrows, always in the direction they point. Parents count as ancestors. The ancestors of $L$ are ${list(c.built.ancL)}.

In a causal graph, intervening on a node can change only its descendants.`,
      widget: c => ({ type: 'dag', params: { graph: c.target, pos: c.targetPos, labels: c.names, mode: 'view', height: 300 } }),
    },
    {
      kind: 'read', phase: 'name',
      title: 'The same graph as a table',
      body: c => md`
An **adjacency matrix** stores a graph as a square table with one row and one column per node:

$$M_{\qa{i}\,\qb{j}} = 1 \text{ if there is an arrow from } \qa{i} \text{ to } \qb{j}, \text{ else } 0$$

$$${matrixTex(c.target.nodes, c.mT)}$$

- A [[a:row]] is where arrows **start**: row $S$ has 1s under $R$ and $P$, the children of $S$.
- A [[b:column]] is where arrows **end**: column $W$ has 1s in rows $R$ and $P$, the parents of $W$.

Every arrow in the figure is exactly one 1 in the table: ${c.target.edges.length} arrows, ${c.onesInT} ones. This is the form in which software holds a graph.`,
      widget: c => ({ type: 'dag', params: { graph: c.target, pos: c.targetPos, labels: c.names, mode: 'view', height: 300 } }),
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example: from a graph to its matrix',
      body: md`
Write the adjacency matrix of this three-node graph. Rows are "from", columns are "to", in the order $A$, $B$, $C$.`,
      widget: c => ({ type: 'dag', params: { graph: c.g3, pos: { A: [0.1, 0.9], B: [0.9, 0.9], C: [0.5, 0.05] }, mode: 'view', height: 200 } }),
      lines: [
        md`Start with a table of zeros and take one arrow at a time. Its tail picks the row, its head picks the column.`,
        md`$A \rightarrow B$: a 1 in row $A$, column $B$.`,
        md`$C \rightarrow A$: a 1 in row $C$, column $A$. $C \rightarrow B$: a 1 in row $C$, column $B$.`,
        c => md`
Nothing else gets a 1.

$$${matrixTex(c.g3.nodes, c.m3)}$$

Check: ${c.edgeCount3} arrows, ${c.onesIn3} ones.`,
        md`Read it back. Column $B$ has 1s in rows $A$ and $C$: the parents of $B$. Row $B$ is empty: $B$ has no children.`,
      ],
      ask: md`The matrix has a 1 in row $A$, column $B$ and a 0 in row $B$, column $A$. Why is it not symmetric?`,
      options: [
        { text: 'The edges are directed: an arrow from A to B is a different statement from an arrow from B to A', correct: true, why: md`"$A$ causes $B$" and "$B$ causes $A$" are different claims, so they sit in different cells. Only an undirected graph, whose edges have no direction, has a symmetric matrix.` },
        { text: 'It is symmetric in content: the mirror cell could equally well hold the 1', misconception: 'adjacency-symmetric', why: md`Moving the 1 to row $B$, column $A$ would reverse the arrow, and the graph would then say that $B$ causes $A$.` },
        { text: 'Because rows list the parents and columns list the children', misconception: 'adjacency-row-col', why: md`It is the other way round, and that is not the reason. A row holds the arrows that start at a node (its children), a column those that end there (its parents).` },
      ],
    },
    {
      kind: 'table', phase: 'practice', id: 'fill-adjacency', support: true,
      title: 'Fill in a matrix',
      body: md`
An adjacency matrix has a 1 in row $i$, column $j$ if there is an arrow **from** $i$ **to** $j$, and 0 otherwise. Take one arrow at a time: its tail picks the row, its head the column.

Fill in the matrix for this graph. The diagonal is given.`,
      widget: c => ({ type: 'dag', params: { graph: c.gFill, pos: { A: [0.1, 0.9], C: [0.9, 0.9], B: [0.5, 0.05] }, mode: 'view', height: 200 } }),
      rows: c => c.gFill.nodes.map(n => `from ${n}`),
      cols: c => c.gFill.nodes.map(n => `to ${n}`),
      cells: c => c.mFill.map((row, i) => row.map((v, j) => (i === j ? { value: v, given: true } : { value: v, tol: 0 }))),
      hints: [md`The arrows are $B \rightarrow A$, $B \rightarrow C$ and $A \rightarrow C$.`, md`$B \rightarrow A$ is a 1 in row "from B", column "to A". The cell "from A", "to B" stays 0.`],
      feedback: {
        right: md`Three arrows, three ones. Row $B$ holds two of them (its children $A$ and $C$), column $C$ holds two (its parents $A$ and $B$), and row $C$ is empty: nothing starts at $C$.`,
        wrong: md`Rows are where an arrow starts and columns where it ends. Check each arrow: $B \rightarrow A$, $B \rightarrow C$, $A \rightarrow C$.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'read-matrix-root',
      title: 'Reading a matrix',
      body: md`
The adjacency matrix of a graph with four nodes. No picture this time. Rows are "from", columns are "to": a 1 in row $i$, column $j$ is an arrow from $i$ to $j$.

Which node has **no parents**?`,
      widget: c => ({ type: 'heat', params: { rows: c.g4.nodes.map(n => `from ${n}`), cols: c.g4.nodes.map(n => `to ${n}`), values: c.m4, cellText: true, digits: 0, clip: [0, 1], cellHeight: 34 } }),
      options: c => c.g4.nodes.map(n => ({
        text: n,
        correct: c.roots4.includes(n),
        ...(c.roots4.includes(n) ? {} : { misconception: c.rowSum[c.g4.nodes.indexOf(n)] === 0 ? 'adjacency-row-col' : 'slip' }),
        why: c.roots4.includes(n)
          ? md`The column "to ${n}" holds only zeros, so no arrow ends in $${n}$. A column lists a node's parents, and a row lists its children.`
          : md`The column "to ${n}" has a 1 in the row of ${list(c.par4[n])}, so $${n}$ has ${c.par4[n].length === 1 ? 'a parent' : 'parents'}.${c.rowSum[c.g4.nodes.indexOf(n)] === 0 ? ` Its *row* is empty, which means it has no children.` : ''}`,
      })),
      hints: [md`Arrows *into* a node are found in its column.`],
    },
    {
      kind: 'numeric', phase: 'practice', id: 'count-descendants',
      title: 'Descendants',
      body: md`
In a directed graph, a child of a node is one arrow away from it. A descendant is any node you can reach from it by following arrows forwards.

In this graph, how many **descendants** does $B$ have?`,
      widget: c => ({ type: 'dag', params: { graph: c.fam, pos: c.famPos, mode: 'view', height: 220 } }),
      answer: c => ({ value: c.rel.desB.length, tol: 0 }),
      hints: [md`Start at $B$ and follow arrows forwards only. You may not walk back against an arrow.`],
      feedback: {
        right: c => md`${list(c.rel.desB)}. $B$ has one child (${list(c.rel.chB)}), and that child's child is a descendant too. $C$ is not one: there is no way from $B$ to $C$ along the arrows. And $A$ lies upstream: it is the only ancestor of $B$.`,
        wrong: c => md`Follow the arrows out of $B$: first to ${list(c.rel.chB)}, then onwards. Count every node reached. $A$ and $C$ cannot be reached from $B$.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'keep-it-acyclic',
      title: 'Acyclic',
      body: md`
A **cycle** is a walk along arrows that returns to its starting node. A **directed acyclic graph (DAG)** has only arrows and no cycle. Almost every method in this track assumes one.

This adjacency matrix (rows "from", columns "to") is a DAG. You may add a single 1. Which of these additions leaves it a DAG?`,
      widget: c => ({ type: 'heat', params: { rows: c.g4.nodes.map(n => `from ${n}`), cols: c.g4.nodes.map(n => `to ${n}`), values: c.m4, cellText: true, digits: 0, clip: [0, 1], cellHeight: 34 } }),
      options: [
        { text: 'row B, column A', correct: true, why: md`$B$ has no parents, so no walk can come back to it. The other three options each close a cycle, and the last of them shows that reading the matrix is not enough: with $A \rightarrow B$ added the diagonal is all zeros and no two cells mirror each other, yet $A \rightarrow B \rightarrow D \rightarrow A$ is a cycle.` },
        { text: 'row C, column C', misconception: 'slip', why: md`A 1 on the diagonal is an arrow from $C$ to itself: a cycle of length one.` },
        { text: 'row C, column D', misconception: 'slip', why: md`The matrix already has a 1 in row D, column C. Both arrows together give $C \rightarrow D \rightarrow C$.` },
        { text: 'row A, column B', misconception: 'zero-diagonal-is-dag', why: md`It looks harmless: the diagonal stays zero and no cell is mirrored. But $B \rightarrow D$ and $D \rightarrow A$ are already there, so $A \rightarrow B \rightarrow D \rightarrow A$ closes a cycle through three nodes.` },
      ],
      hints: [md`For each candidate arrow, ask whether you can already walk from its head back to its tail.`],
    },
    {
      kind: 'choice', phase: 'practice', id: 'missing-arrow-claims',
      title: 'What an arrow claims',
      body: md`
In a causal graph, $A \rightarrow B$ says that $B$ "listens to" $A$: the assignment that computes $B$ has $A$ among its inputs, so setting $A$ to a different value can change $B$.

You are drawing a graph and are unsure about one pair of variables. Which choice is the **stronger assumption**?`,
      options: [
        { text: 'Leaving the arrow out', correct: true, why: md`A missing arrow claims that $A$ has no direct effect on $B$ at all, for any unit. An arrow only says that an effect is *allowed*: it fixes no sign, no size and no functional form, and an effect close to zero is still compatible with it. The assumptions of a causal graph are carried by the arrows that are absent.` },
        { text: 'Drawing the arrow', misconception: 'arrow-is-association', why: md`An arrow permits an effect of any size, including a negligible one. It rules out much less than its absence does.` },
        { text: 'Neither: both are claims of the same strength', why: md`They are not symmetric. An arrow allows a whole range of mechanisms. Its absence allows exactly one: no direct effect.` },
      ],
      hints: [md`Ask which choice rules out more possible worlds.`],
    },
    {
      kind: 'choice', phase: 'transfer', id: 'feedback-loop',
      title: 'A loop',
      body: md`
A market, in three sentences: higher **demand** (D) makes producers raise **supply** (S). Higher supply lowers the **price** (P). A lower price raises demand.

Try to draw all three arrows on the diagram: $D \rightarrow S$, $S \rightarrow P$, $P \rightarrow D$.

Can a DAG on these three nodes hold the whole description?`,
      widget: c => ({ type: 'dag', params: { graph: { nodes: c.loop.nodes, edges: [] }, pos: { D: [0.15, 0.1], S: [0.85, 0.1], P: [0.5, 0.95] }, labels: { D: 'demand', S: 'supply', P: 'price' }, mode: 'edit', height: 230 } }),
      options: [
        { text: 'No: the third arrow closes a cycle', correct: true, why: md`Any two of the arrows are fine. All three lead from $D$ back to $D$, and the diagram refuses the third. This is a real limit, not a drawing problem: a DAG orders its variables so that causes come before effects, and a **feedback loop** has no such order. Neither do two quantities that settle each other at the same moment.` },
        { text: 'Yes: three nodes and three arrows fit easily', misconception: 'slip', why: md`Three arrows fit in a triangle only if they do not chase each other round it. These do.` },
        { text: 'Yes, if one of the arrows is reversed or left out', misconception: 'reverse-arrow-to-fix-cycle', why: md`That removes the cycle, but then the graph says something the description does not (for example that price drives supply), or drops a part of the mechanism.` },
      ],
      hints: [md`Draw two of the arrows, then try the third. Where does a walk along the arrows end up?`],
    },
    {
      kind: 'choice', phase: 'transfer', id: 'unrolled-in-time',
      title: 'Unrolling in time',
      body: md`
A market has a feedback loop: demand raises supply, supply lowers the price, the price changes demand. One way to draw it without a cycle: give each variable a copy per time step. Demand now ($D1$) acts on supply now ($S1$), that on the price ($P1$), and the price acts on demand at the **next** step ($D2$).

Which statement about this unrolled graph is true?`,
      widget: c => ({ type: 'dag', params: { graph: c.unrolled, pos: { D1: [0.02, 0.5], S1: [0.21, 0.5], P1: [0.4, 0.5], D2: [0.6, 0.5], S2: [0.79, 0.5], P2: [0.98, 0.5] }, mode: 'view', height: 120 } }),
      options: [
        { text: 'It has no cycle, and D1 is an ancestor of D2', correct: true, why: c => md`Every arrow points forwards in time, so no walk returns to its start. The loop became a chain: demand influences its own later value. The cost is size. This graph needs ${c.perStep} nodes per time step (${c.un.nodes} for ${c.un.steps} steps, ${c.manyNodes} for ${c.manySteps}), and you must choose a time step fine enough that nothing happens "at once" within it.` },
        { text: 'It still contains the cycle D, S, P, D', misconception: 'slip', why: md`$D1$ and $D2$ are different nodes: demand at two different times. Following the arrows never brings you back to a node you left.` },
        { text: 'P2 is an ancestor of D1', misconception: 'parents-are-all-ancestors', why: md`That would be a later price causing an earlier demand. All arrows point forwards in time, so $P2$ is a descendant of $D1$, not an ancestor.` },
      ],
      hints: [md`Follow the arrows from $D1$. Do you ever arrive at $D1$ again?`],
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-graphs',
      title: 'From memory',
      body: md`Without looking back: what do parent, child, ancestor and descendant mean, how does an adjacency matrix store an arrow, and what can a DAG not represent?`,
      model: md`
A parent of a node has an arrow straight into it, and the node is its child. An ancestor is any node from which you can reach it by following arrows forwards, and the node is then its descendant. Parents are ancestors.

An adjacency matrix has a 1 in row $i$, column $j$ for an arrow from $i$ to $j$. A row lists a node's children and a column its parents, and for a directed graph the matrix is not symmetric.

A DAG has no cycle, so it cannot hold a feedback loop or two variables that determine each other at once. Unrolling in time removes the cycle at the cost of a copy of every variable per time step.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: md`
- A graph is nodes plus edges. Causal graphs use directed edges, and the arrows define **parents**, **children**, **ancestors** and **descendants**.
- An arrow is a **direct** cause relative to the variables in the graph. Indirect influence is carried by chains of arrows.
- An **adjacency matrix** has a 1 in row $i$, column $j$ for an arrow from $i$ to $j$. A column lists a node's parents, a row its children.
- A **DAG** has no cycle. Its matrix has a zero diagonal, but a zero diagonal alone does not rule out longer cycles.
- A DAG cannot hold a feedback loop. Unrolling in time restores an order, at the price of one copy of every variable per time step.
- An arrow says "a direct effect is allowed" and nothing about its size, sign or form. The strong claims are the missing arrows.

Next: the assumptions that connect a graph to data.`,
    },
  ],
};
