import { md } from '../../../app/runtime/md.js';

// Fixed-decimal number that never prints "-0.00" or switches to scientific notation.
const f2 = (x, d = 2) => (Math.abs(x) < 0.5 * 10 ** -d ? (0).toFixed(d) : x.toFixed(d));
const setText = Z => (Z.length ? `$\\{${Z.join(', ')}\\}$` : 'nothing');

// Line under each diagram: the d-separation verdict for the current adjustment set.
const verdict = (st, info) => (info.nOpen === 0
  ? md`Adjusting for ${setText(st.conditioned)}: every path is blocked. $X$ and $Y$ are **d-separated**.`
  : md`Adjusting for ${setText(st.conditioned)}: **${info.nOpen}** path${info.nOpen > 1 ? 's are' : ' is'} open. $X$ and $Y$ are **d-connected**.`);

export default {
  id: 'c09-d-separation',
  title: 'The d-separation game',
  track: 'causal',
  minutes: 14,
  question: 'In a diagram with many variables, how do you tell which sets of controls leave two variables unrelated, and which sets create a relation that was not there?',
  summary: 'Decide for any path whether it is open or blocked given a set of adjusted variables, choose sets that d-separate or d-connect two variables, and say what that predicts about data.',
  prereqs: ['c08-chains-forks-colliders'],
  sources: [
    { book: 'molak', chapter: 6 },
    { book: 'sr', chapter: 6, section: '6.3' },
    { note: '06 - Nodes, Edges, and Statistical (In)dependence' },
    { note: '06 - The Haunted DAG and The Causal Terror' },
  ],
  misconceptions: {
    'off-path-is-harmless': 'Believing that adjusting for a variable that lies on no path between two others cannot change their association',
    'adjusting-only-removes': 'Believing that adjusting for a variable can only remove association, never create it',
    'open-path-forces-dependence': 'Reading an open path as a guarantee of dependence in the data, when open paths can cancel',
  },

  setup({ E }) {
    const G = E.dag;
    // Graph 1: a chain and a collider side by side.
    const g1 = 'X -> A -> Y; X -> B; Y -> B';
    const pos1 = { X: [0.08, 0.5], A: [0.5, 0.05], Y: [0.92, 0.5], B: [0.5, 0.95] };
    // Graph 2: one path, with a collider and a fork on it.
    const g2 = 'X -> A; B -> A; B -> Y';
    const pos2 = { X: [0.06, 0.15], A: [0.35, 0.85], B: [0.65, 0.15], Y: [0.94, 0.85] };
    // Graph 3: two paths, and a descendant of the collider.
    const g3 = 'X -> A -> Y; X -> B; C -> B; C -> Y; B -> D';
    const pos3 = { X: [0.06, 0.4], A: [0.5, 0.0], Y: [0.94, 0.4], B: [0.3, 0.6], C: [0.7, 0.6], D: [0.3, 1.0] };
    // Graph 4: the question without a path list.
    const g4 = 'X -> A -> B -> Y; C -> X; C -> D; Y -> D; D -> E';
    const pos4 = { X: [0.06, 0.25], A: [0.35, 0.0], B: [0.65, 0.0], Y: [0.94, 0.25], C: [0.2, 0.9], D: [0.55, 0.9], E: [0.9, 0.9] };
    // Graph 5: the worked example.
    const g5 = 'F -> X; F -> Y; X -> K; Y -> K; K -> L';
    const pos5 = { F: [0.5, 0.0], X: [0.08, 0.45], Y: [0.92, 0.45], K: [0.5, 0.6], L: [0.5, 1.0] };
    const P1 = G.parse(g1), P2 = G.parse(g2), P3 = G.parse(g3), P4 = G.parse(g4), P5 = G.parse(g5);
    const sep = (g, Z) => G.dSeparated(g, 'X', 'Y', Z);
    const nOpen = (g, Z) => G.allPaths(g, 'X', 'Y').filter(p => G.pathStatus(g, p, Z).open).length;
    const subsets = pool => Array.from({ length: 2 ** pool.length }, (_, mask) => pool.filter((_, i) => (mask >> i) & 1));

    // A linear world built on graph 3 (simulated), to check the predictions against data.
    const n = 2000;
    const d = E.scm.linearScm({ A: { X: 0.8 }, B: { X: 0.9, C: 0.9 }, Y: { A: 0.7, C: 0.8 }, D: { B: 1 } }, { order: ['X', 'C', 'A', 'B', 'Y', 'D'], sd: { D: 0.6 } }).simulate(n, 'c09-world');
    const pc = Z => E.causal.fisherZ(d.X, d.Y, Z.map(k => d[k]));
    // Every subset of {A, B, C, D}: the graph's verdict next to the partial correlation.
    const all = subsets(['A', 'B', 'C', 'D']).map(Z => { const t = pc(Z); return { Z, sep: sep(P3, Z), r: t.r, p: t.p }; });
    const sepSets = all.filter(s => s.sep), conSets = all.filter(s => !s.sep);
    const at = Z => all.find(s => s.Z.join() === Z.join());

    const options4 = [['B', 'E'], ['A', 'D'], ['C'], ['B', 'C', 'E']].map(Z => ({ Z, sep: sep(P4, Z), nOpen: nOpen(P4, Z) }));

    // Worked example: no set containing L separates X and Y.
    const g5WithL = subsets(['F', 'K', 'L']).filter(Z => Z.includes('L'));

    // Two open paths that cancel exactly: d-connected, yet no association.
    const cancel = { direct: -0.4, toM: 0.5, fromM: 0.8 };
    const cancelTotal = E.scm.linearScm({ M: { X: cancel.toM }, Y: { X: cancel.direct, M: cancel.fromM } }, { order: ['X', 'M', 'Y'] }).totalEffect('X', 'Y');
    const cancelOpen = nOpen(G.parse('X -> M -> Y; X -> Y'), []);

    // The haunted DAG (Statistical Rethinking 6.3.2): grandparents, parents, children, an unmeasured neighbourhood. Simulated.
    const haunted = 'G -> P; G -> C; P -> C; U -> P; U -> C';
    const hg = G.parse(haunted);
    const hPaths = G.allPaths(hg, 'G', 'C');
    const hOpenGivenP = hPaths.filter(p => G.pathStatus(hg, p, ['P']).open);
    const rg = new E.RNG('m18-grandparents-d'), nFam = 200, bGP = 1, bGC = 0, bPC = 1, bU = 2;
    const hU = [], hG = [], hP = [], hC = [];
    for (let i = 0; i < nFam; i++) {
      const u = rg.bernoulli(0.5) ? 1 : -1, g = rg.normal(), p = rg.normal(bGP * g + bU * u, 1), c = rg.normal(bPC * p + bGC * g + bU * u, 1);
      hU.push(u); hG.push(g); hP.push(p); hC.push(c);
    }
    const coef = (cols, j) => { const f = E.fit.olsCols(cols, hC); return { b: f.beta[j], lo: f.beta[j] - 1.96 * f.se[j], hi: f.beta[j] + 1.96 * f.se[j] }; };
    const hPG = coef([hP, hG], 2), hPGU = coef([hP, hG, hU], 2);
    const S = E.summary, pLo = S.quantile(hP, 0.45), pHi = S.quantile(hP, 0.6);
    const band = hP.map((v, i) => i).filter(i => hP[i] >= pLo && hP[i] <= pHi);

    return {
      g1, pos1, g2, pos2, g3, pos3, g4, pos4, g5, pos5, n, pc, all,
      g1Open0: nOpen(P1, []), g1Paths: G.allPaths(P1, 'X', 'Y').length, g1SepA: sep(P1, ['A']), g1SepAB: sep(P1, ['A', 'B']),
      g2Sep0: sep(P2, []), g2SepA: sep(P2, ['A']), g2SepB: sep(P2, ['B']), g2SepAB: sep(P2, ['A', 'B']),
      g3SepA: sep(P3, ['A']), g3SepAD: sep(P3, ['A', 'D']), g3SepAB: sep(P3, ['A', 'B']), g3SepAC: sep(P3, ['A', 'C']), g3SepD: sep(P3, ['D']), g3SepACD: sep(P3, ['A', 'C', 'D']),
      g3DescB: G.descendants(P3, 'B'), g3OnPath: G.allPaths(P3, 'X', 'Y').some(p => p.includes('D')),
      nSep: sepSets.length, nCon: conSets.length,
      maxSepR: Math.max(...sepSets.map(s => Math.abs(s.r))), minConR: Math.min(...conSets.map(s => Math.abs(s.r))), minSepP: Math.min(...sepSets.map(s => s.p)),
      r0: at([]).r, rA: at(['A']).r, rAD: at(['A', 'D']).r, rAB: at(['A', 'B']).r, rACD: at(['A', 'C', 'D']).r, rD: at(['D']).r,
      options4, g4Open0: nOpen(P4, []), g4Paths: G.allPaths(P4, 'X', 'Y').length,
      g5Paths: G.allPaths(P5, 'X', 'Y').length, g5SepF: sep(P5, ['F']), g5SepFL: sep(P5, ['F', 'L']), g5AnyWithL: g5WithL.some(Z => sep(P5, Z)), g5OnPath: G.allPaths(P5, 'X', 'Y').some(p => p.includes('L')),
      cancel, cancelTotal, cancelOpen,
      haunted, hNPaths: hPaths.length, hNOpenGivenP: hOpenGivenP.length, hOpenText: hOpenGivenP.map(p => G.pathString(hg, p)), hNOpen0: hPaths.filter(p => G.pathStatus(hg, p, []).open).length,
      nFam, bGP, bGC, bPC, bU, hPG, hPGU, corGU: S.cor(hG, hU), corGUband: S.cor(band.map(i => hG[i]), band.map(i => hU[i])), nBand: band.length,
    };
  },

  claims: [
    c => c.g1Paths === 2 && c.g1Open0 === 1 && c.g1SepA === true && c.g1SepAB === false,
    c => c.g2Sep0 === true && c.g2SepA === false && c.g2SepB === true && c.g2SepAB === true,
    c => c.g3SepA === true && c.g3SepAD === false && c.g3SepAB === false && c.g3SepAC === true && c.g3SepD === false && c.g3SepACD === true,
    c => c.g3DescB.join() === 'D' && c.g3OnPath === false,
    c => c.nSep + c.nCon === 16 && c.nSep > 0 && c.nCon > 0,
    c => c.maxSepR < 0.05 && c.minConR > 0.08 && c.minConR > 2 * c.maxSepR,                 // in this sample every verdict matches the data
    c => c.minSepP > 0.05,
    c => c.r0 > 0.2 && Math.abs(c.rA) < 0.05 && c.rAD < -0.1 && c.rAB < c.rAD && Math.abs(c.rACD) < 0.05,
    c => c.options4.map(o => o.sep).join() === 'false,false,false,true',
    c => c.g4Paths === 2 && c.g4Open0 === 1,
    c => c.g5Paths === 2 && c.g5SepF === true && c.g5SepFL === false && c.g5AnyWithL === false && c.g5OnPath === false,
    c => Math.abs(c.cancelTotal) < 1e-12 && c.cancelOpen === 2,
    // haunted DAG
    c => c.hNPaths === 3 && c.hNOpenGivenP === 2 && c.hNOpen0 === 2 && c.hOpenText.some(t => t.includes('U')),
    c => c.bGC === 0 && c.hPG.hi < -0.4,                                                    // grandparent coefficient confidently negative, truth 0
    c => c.hPGU.lo < 0 && c.hPGU.hi > 0,                                                    // with U in the model the truth is covered
    c => Math.abs(c.corGU) < 0.15 && c.corGUband < -0.5,
  ],

  steps: [
    {
      kind: 'read', phase: 'hook',
      title: 'Six variables, one question',
      body: c => md`
The diagram has six variables, and ${c.n.toLocaleString('en-US')} samples were **simulated** from it. You want to know how $X$ and $Y$ are related once other variables are **adjusted for** (held fixed, as a regression does with a control).

Two routes join $X$ and $Y$:

- $X \rightarrow A \rightarrow Y$, a chain;
- $X \rightarrow B \leftarrow C \rightarrow Y$, with a collider at $B$.

With nothing adjusted for, the correlation of $X$ and $Y$ is $${f2(c.r0)}$. Adjusting for $A$ (square in the diagram) blocks the chain, and the collider $B$ already blocks the other route: the partial correlation given $A$ is $${f2(c.rA)}$.`,
      widget: c => ({ type: 'dag', params: { graph: c.g3, pos: c.pos3, exposure: 'X', outcome: 'Y', mode: 'view', conditioned: ['A'], showPaths: false, height: 350 } }),
    },
    {
      kind: 'predict', phase: 'hook',
      title: 'A variable that is on no route',
      body: c => md`
A colleague wants to adjust for $D$ as well, "to be safe". $D$ is a child of $B$ (the arrow $B \rightarrow D$) and lies on **neither** route between $X$ and $Y$.

Given $A$ alone the partial correlation of $X$ and $Y$ is $${f2(c.rA)}$. What is it given $A$ and $D$?`,
      widget: c => ({ type: 'dag', params: { graph: c.g3, pos: c.pos3, exposure: 'X', outcome: 'Y', mode: 'view', conditioned: ['A'], showPaths: false, height: 350 } }),
      options: [
        { text: 'Clearly different from zero', correct: true, why: md`$D$ carries information about the collider $B$, so adjusting for $D$ partly adjusts for $B$.` },
        { text: 'Still about zero: D is on no route between X and Y', misconception: 'off-path-is-harmless', why: md`A natural reading, and wrong for one kind of variable: something caused by a collider.` },
        { text: 'Even closer to zero: one more control removes more association', misconception: 'adjusting-only-removes', why: md`Adjusting can create association as well as remove it. Here it creates one.` },
      ],
      reveal: c => md`
Given $A$ and $D$ the partial correlation is **$${f2(c.rAD)}$**. One extra control made two unrelated variables related. To see which controls do this in any diagram, you need a rule for whole routes, not just three variables at a time.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'Find what opens the route',
      body: md`
The same diagram with $A$ adjusted for. Click a node to adjust for it (it turns square), and click again to undo. The list shows every route between $X$ and $Y$ and whether association can pass along it ("open") or not ("blocked at" a node). Under it is the partial correlation in the simulated data.

(The tag in front of each route, causal or non-causal, belongs to the next lesson.)`,
      widget: c => ({
        type: 'dag',
        params: {
          graph: c.g3, pos: c.pos3, exposure: 'X', outcome: 'Y', mode: 'condition', conditioned: ['A'], height: 350,
          out: st => ({ r: c.pc(st.conditioned).r }),
          readout: (st, info) => md`${verdict(st, info)} Partial correlation of $X$ and $Y$ in the data: **$${f2(c.pc(st.conditioned).r)}$**.`,
        },
      }),
      goal: 'Keep A adjusted for and add exactly one more node that opens a route between X and Y.',
      done: (c, w) => w.conditioned.includes('A') && w.conditioned.length === 2 && w.nOpen > 0,
      solution: () => ({ conditioned: ['A', 'D'] }),
      feedback: {
        right: (c, w) => md`
Adjusting for ${setText(w.conditioned)} opens $X \rightarrow B \leftarrow C \rightarrow Y$, and the partial correlation becomes $${f2(w.r)}$. Two nodes do this: the collider $B$ itself ($${f2(c.rAB)}$) and its child $D$ ($${f2(c.rAD)}$, a weaker version of the same thing). Adding $C$ instead opens nothing.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'Paths, open and blocked',
      body: md`
A **path** between two variables is any route along the arrows of the diagram, ignoring which way they point. Association can travel along a path in either direction unless something on it stops it.

Walk along a path and look at each variable in the middle of it. Given a set $Z$ of adjusted variables, the path is **blocked** if at least one of these holds:

- it passes through the middle of a chain or a fork that **is** in $Z$;
- it passes through a collider that is **not** in $Z$, and none of whose **descendants** is in $Z$. (The descendants of a variable are its children, their children, and so on.)

Otherwise the path is **open**. One blocking variable is enough to block a path.

$X$ and $Y$ are **d-separated** by $Z$ when every path between them is blocked, and **d-connected** when at least one is open (d for "directional"). In the figure $Z = \{A, D\}$: $A$ blocks the chain, and $D$, a descendant of the collider $B$, opens the other path.`,
      widget: c => ({ type: 'dag', params: { graph: c.g3, pos: c.pos3, exposure: 'X', outcome: 'Y', mode: 'view', conditioned: ['A', 'D'], height: 350, readout: verdict } }),
    },
    {
      kind: 'read', phase: 'name',
      title: 'What d-separation says about data',
      body: c => md`
The rule is about the diagram. Its use is the promise it makes about data: if the diagram is right and $Z$ d-separates $X$ and $Y$, then $X$ and $Y$ are independent given $Z$.

The figure checks this in the simulated data for all 16 subsets of $\{A, B, C, D\}$, one dot per subset. The ${c.nSep} [[a:d-separating sets]] give partial correlations within $${f2(c.maxSepR)}$ of zero. The ${c.nCon} [[b:d-connecting sets]] give at least $${f2(c.minConR)}$ in size.

Only the first half is guaranteed. An open path allows dependence but does not force it: two open paths can cancel exactly. Assuming that this does not happen is an extra assumption, called faithfulness. (A partial correlation near zero stands for independence here because the simulated world is linear with normal noise.)`,
      widget: c => ({
        type: 'fnplot',
        params: {
          height: 230, directLabels: false, margin: { left: 104 },
          view: () => {
            const sepS = c.all.filter(s => s.sep), conS = c.all.filter(s => !s.sep);
            return {
              x: [-0.6, 0.6], y: [-0.6, 1.7], xLabel: 'partial correlation of X and Y given the set', yCats: ['d-connected', 'd-separated'],
              points: [
                // spread vertically so that dots with nearly the same value stay countable
                { xs: sepS.map(s => s.r), ys: sepS.map((_, i) => 1 + (i - (sepS.length - 1) / 2) * 0.16), color: 0, r: 5, opacity: 0.85, label: 'd-separating sets' },
                { xs: conS.map(s => s.r), ys: conS.map((_, i) => ((i % 3) - 1) * 0.16), color: 1, r: 5, opacity: 0.85, label: 'd-connecting sets' },
              ],
              vlines: [{ x: 0, dash: true }],
            };
          },
        },
      }),
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example: check a set against every path',
      body: md`
A new diagram: $F$ is a parent of $X$ and of $Y$; $X$ and $Y$ are both parents of $K$; and $K \rightarrow L$. Does the set $\{F, L\}$ d-separate $X$ and $Y$?`,
      widget: c => ({ type: 'dag', params: { graph: c.g5, pos: c.pos5, exposure: 'X', outcome: 'Y', mode: 'view', conditioned: ['F', 'L'], showPaths: false, height: 300 } }),
      lines: [
        c => md`List the paths. There are ${c.g5Paths}: $X \leftarrow F \rightarrow Y$ and $X \rightarrow K \leftarrow Y$. $L$ lies on neither.`,
        md`First path: $F$ is the middle of a fork and is in the set. **Blocked.**`,
        md`Second path: $K$ is a collider and is not in the set, which would block the path. But $L$ is a descendant of $K$ and is in the set, so the collider is opened. The path has no other middle variable. **Open.**`,
        md`One open path is enough: $\{F, L\}$ leaves $X$ and $Y$ **d-connected**. The set $\{F\}$ alone d-separates them.`,
      ],
      ask: md`Why can no set that contains $L$ d-separate $X$ and $Y$ in this diagram?`,
      options: [
        { text: 'L opens the collider K, and the path X → K ← Y has no chain or fork variable that could block it again', correct: true, why: md`An opened collider can be closed again only by another variable on the same path that is the middle of a chain or fork. This path has none.` },
        { text: 'Adding K to the set would close the path again, so some sets with L do work', misconception: 'collider-as-confounder', why: md`Adjusting for the collider itself opens the path fully. Only chain and fork variables block when adjusted for.` },
        { text: 'L is on no path, so it cannot matter; the path was open for another reason', misconception: 'off-path-is-harmless', why: md`With $\{F\}$ alone both paths are blocked. The only change in $\{F, L\}$ is $L$, a descendant of the collider.` },
      ],
    },
    {
      kind: 'interact', phase: 'practice', id: 'round-1-separate', support: true,
      title: 'Round 1',
      body: md`
A diagram with a chain $X \rightarrow A \rightarrow Y$ and a collider $X \rightarrow B \leftarrow Y$. Click a node to adjust for it (it turns square). The list shows every path between $X$ and $Y$ and its status.

The rule: a chain or fork variable blocks its path when it **is** adjusted for. A collider blocks its path when neither it nor a descendant is adjusted for.

**Make $X$ and $Y$ d-separated:** every path blocked.`,
      widget: c => ({ type: 'dag', params: { graph: c.g1, pos: c.pos1, exposure: 'X', outcome: 'Y', mode: 'condition', height: 260, readout: verdict } }),
      check: (c, w) => (w.dSeparated ? true : { ok: false, msg: w.conditioned.includes('B') ? md`Adjusting for the collider $B$ opened the path $X \rightarrow B \leftarrow Y$, which was blocked before. Leave $B$ alone.` : md`The chain through $A$ is still open.` }),
      solution: () => ({ conditioned: ['A'] }),
      wrongExample: () => ({ conditioned: ['A', 'B'] }),
      hints: [md`One path is already blocked. Only the other one needs work.`, md`A chain is blocked by adjusting for its middle variable.`],
      feedback: {
        right: md`$\{A\}$ blocks the chain, and the collider path was blocked from the start. Adjusting for $B$ as well would undo the work: no set containing $B$ d-separates $X$ and $Y$ here, because the path $X \rightarrow B \leftarrow Y$ has no other variable to block it with.`,
        wrong: md`Not yet. Every row of the path list has to say "blocked".`,
      },
    },
    {
      kind: 'interact', phase: 'practice', id: 'round-2-connect',
      title: 'Round 2',
      body: md`
A diagram with a single path between $X$ and $Y$: $X \rightarrow A \leftarrow B \rightarrow Y$. It has a collider at $A$ and a fork at $B$, and $X$ and $Y$ start out d-separated.

**Adjust for one node so that $X$ and $Y$ become d-connected.**`,
      widget: c => ({ type: 'dag', params: { graph: c.g2, pos: c.pos2, exposure: 'X', outcome: 'Y', mode: 'condition', height: 240, readout: verdict } }),
      check: (c, w) => (!w.dSeparated && w.conditioned.length === 1 ? true : { ok: false, msg: w.conditioned.length === 0 ? md`Nothing is adjusted for, and the collider $A$ blocks the path.` : w.conditioned.length > 1 ? md`Use a single node. With both adjusted, the fork $B$ blocks the path again.` : md`$B$ is the middle of a fork. Adjusting for it blocks the path a second time, it does not open it.` }),
      solution: () => ({ conditioned: ['A'] }),
      wrongExample: () => ({ conditioned: ['B'] }),
      hints: [md`Which kind of variable opens a path when you adjust for it?`],
      feedback: {
        right: md`Adjusting for the collider $A$ opens it. With $A$ open and the fork $B$ not adjusted for, nothing on the path blocks any more. You created an association between $X$ and $Y$ by adjusting.`,
        wrong: md`Not yet.`,
      },
    },
    {
      kind: 'interact', phase: 'practice', id: 'round-3-reclose',
      title: 'Round 3',
      body: md`
A diagram with a single path between $X$ and $Y$: $X \rightarrow A \leftarrow B \rightarrow Y$. This time $A$ is already adjusted for and has to stay that way: think of a dataset that was filtered on $A$ before you received it. $X$ and $Y$ are d-connected.

**Adjust for one more node to d-separate them again.**`,
      widget: c => ({ type: 'dag', params: { graph: c.g2, pos: c.pos2, exposure: 'X', outcome: 'Y', mode: 'condition', conditioned: ['A'], height: 240, readout: verdict } }),
      check: (c, w) => (!w.conditioned.includes('A') ? { ok: false, msg: md`That would work, but $A$ has to stay adjusted for. Click $A$ again and find another node.` } : w.dSeparated ? true : { ok: false, msg: md`The path is still open. It needs one variable that blocks.` }),
      solution: () => ({ conditioned: ['A', 'B'] }),
      hints: [md`The path is $X \rightarrow A \leftarrow B \rightarrow Y$. Apart from $A$, what kind of variable is $B$ on it?`],
      feedback: {
        right: md`$\{A, B\}$: the collider is open, but the fork at $B$ is adjusted for and blocks the path. An opened collider is not the end. Any chain or fork variable on the same path can close it again.`,
        wrong: md`Not yet.`,
      },
    },
    {
      kind: 'interact', phase: 'practice', id: 'round-4-selected-on-d',
      title: 'Round 4, with data',
      body: c => md`
A diagram with two paths between $X$ and $Y$: $X \rightarrow A \rightarrow Y$ and $X \rightarrow B \leftarrow C \rightarrow Y$, plus the arrow $B \rightarrow D$. Under it is the partial correlation of $X$ and $Y$ in ${c.n.toLocaleString('en-US')} simulated samples, given the current set.

The samples were selected on $D$, so $D$ is adjusted for whether you like it or not.

**Keep $D$ adjusted and make $X$ and $Y$ d-separated.**`,
      widget: c => ({
        type: 'dag',
        params: {
          graph: c.g3, pos: c.pos3, exposure: 'X', outcome: 'Y', mode: 'condition', conditioned: ['D'], height: 350,
          out: st => ({ r: c.pc(st.conditioned).r }),
          readout: (st, info) => md`${verdict(st, info)} In the simulated data the partial correlation of $X$ and $Y$ given ${setText(st.conditioned)} is **$${f2(c.pc(st.conditioned).r)}$**.`,
        },
      }),
      check: (c, w) => (!w.conditioned.includes('D') ? { ok: false, msg: md`$D$ has to stay adjusted for: the samples were selected on it. Click $D$ again.` } : w.dSeparated ? true : { ok: false, msg: md`${w.nOpen} path${w.nOpen > 1 ? 's are' : ' is'} still open, and the partial correlation is $${f2(w.r)}$. Each open path needs a chain or fork variable that is adjusted for.` }),
      solution: () => ({ conditioned: ['D', 'A', 'C'] }),
      hints: [md`Two paths are open: the chain through $A$, and the path through $B$ and $C$, whose collider was opened by $D$.`, md`On $X \rightarrow B \leftarrow C \rightarrow Y$ the variable $C$ is the middle of a fork.`],
      feedback: {
        right: c => md`
Given $\{A, C, D\}$ every path is blocked, and the partial correlation in the data is $${f2(c.rACD)}$: no detectable association in ${c.n.toLocaleString('en-US')} samples.

Compare the other sets. Nothing adjusted: $${f2(c.r0)}$. Only $\{A\}$: $${f2(c.rA)}$. $\{A, D\}$: $${f2(c.rAD)}$, an association made purely by adjusting for the collider's descendant. A selected sample is already adjusted for whatever it was selected on.`,
        wrong: md`Not yet. Check each row of the path list.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'no-path-list',
      title: 'Final round, no path list',
      body: md`
Trace the paths yourself this time. The diagram has the arrows $X \rightarrow A \rightarrow B \rightarrow Y$, $C \rightarrow X$, $C \rightarrow D$, $Y \rightarrow D$ and $D \rightarrow E$.

Which of these sets d-separates $X$ and $Y$?`,
      widget: c => ({ type: 'dag', params: { graph: c.g4, pos: c.pos4, exposure: 'X', outcome: 'Y', mode: 'view', showPaths: false, height: 300 } }),
      options: c => {
        const why = [
          md`$B$ blocks the chain along the top. But $E$ is a descendant of the collider $D$, so adjusting for it opens $X \leftarrow C \rightarrow D \leftarrow Y$, and nothing else in the set blocks that path.`,
          md`$A$ blocks the chain along the top. But $D$ is a collider on $X \leftarrow C \rightarrow D \leftarrow Y$, and adjusting for it opens that path.`,
          md`$C$ lies on the lower path, which the collider $D$ already blocks. The chain $X \rightarrow A \rightarrow B \rightarrow Y$ is untouched and stays open.`,
          md`$B$ blocks the chain along the top. $E$ opens the collider $D$ on the lower path, but $C$ is the middle of a fork on that same path and blocks it again.`,
        ];
        const tag = ['off-path-is-harmless', 'collider-as-confounder', 'slip', null];
        return c.options4.map((o, i) => ({ text: `{${o.Z.join(', ')}}`, correct: o.sep, why: why[i], ...(tag[i] ? { misconception: tag[i] } : {}) }));
      },
      hints: [md`There are two paths: $X \rightarrow A \rightarrow B \rightarrow Y$ and $X \leftarrow C \rightarrow D \leftarrow Y$. Check each set against both.`, md`$E$ is caused by the collider $D$. Adjusting for it counts as opening $D$.`],
    },
    {
      kind: 'numeric', phase: 'transfer', id: 'haunted-dag-open-paths',
      title: 'A control haunted by something unmeasured',
      body: md`
Grandparents' education $G$ influences parents' education $P$, which influences children's education $C$. $G$ may also influence $C$ directly, and that direct arrow is what an analyst wants to isolate. Parents and children share a neighbourhood $U$ that the grandparents do not, and $U$ was **never measured** (dashed), so it cannot be adjusted for.

The analyst adjusts for $P$, to shut off the route through the parents.

There are three paths between $G$ and $C$. **How many of them are open when $P$ is adjusted for?**`,
      widget: c => ({ type: 'dag', params: { graph: c.haunted, pos: { G: [0.08, 0.15], P: [0.5, 0.15], C: [0.5, 0.9], U: [0.92, 0.5] }, exposure: 'G', outcome: 'C', unobserved: ['U'], mode: 'view', showPaths: false, height: 280 } }),
      answer: c => ({ value: c.hNOpenGivenP, tol: 0 }),
      digits: 0,
      hints: [md`The paths are $G \rightarrow C$, $G \rightarrow P \rightarrow C$ and $G \rightarrow P \leftarrow U \rightarrow C$. Name the role of $P$ on each of the last two.`, md`$P$ is the middle of a chain on one path and a collider on the other.`],
      feedback: {
        right: c => md`
${c.hNOpenGivenP}: the direct arrow, and $G \rightarrow P \leftarrow U \rightarrow C$. Adjusting for $P$ blocks the chain $G \rightarrow P \rightarrow C$ as intended, but $P$ is also a collider of $G$ and $U$, and adjusting for it opens that path. Nothing measured can close it again.

In ${c.nFam} **simulated** families with a direct effect of exactly ${c.bGC}, the regression of $C$ on $P$ and $G$ gives $G$ a coefficient of **${f2(c.hPG.b)}** (95% interval ${f2(c.hPG.lo)} to ${f2(c.hPG.hi)}). Among parents with nearly the same education, those with highly educated parents of their own tend to come from the worse neighbourhood (correlation of $G$ and $U$: ${f2(c.corGUband)} in a narrow band of $P$, ${f2(c.corGU)} overall), and the neighbourhood then lowers the child's education. With $U$ in the model the coefficient is ${f2(c.hPGU.b)}.`,
        wrong: c => md`Check each path given $\{P\}$: $G \rightarrow C$ has no middle variable and is open. $G \rightarrow P \rightarrow C$ is a chain blocked at $P$. On $G \rightarrow P \leftarrow U \rightarrow C$, $P$ is a collider, so adjusting for it opens the path, and $U$ cannot be adjusted for. That makes ${c.hNOpenGivenP}.`,
      },
    },
    {
      kind: 'choice', phase: 'transfer', id: 'separation-versus-dependence',
      title: 'What the diagram does not promise',
      body: c => md`
A diagram has two paths from $X$ to $Y$, and with nothing adjusted for both are open: $X \rightarrow Y$ and $X \rightarrow M \rightarrow Y$. So $X$ and $Y$ are d-connected.

In the world behind it, one unit of $X$ changes $Y$ by $${c.cancel.direct}$ directly, changes $M$ by ${c.cancel.toM}, and one unit of $M$ changes $Y$ by ${c.cancel.fromM}.

What does d-connection tell you about the correlation of $X$ and $Y$ in data from this world?`,
      options: [
        { text: 'Nothing certain: here the two paths cancel, and X and Y are uncorrelated although they are d-connected', correct: true, why: c => md`Through $M$: $${c.cancel.toM} \times ${c.cancel.fromM} = ${f2(c.cancel.toM * c.cancel.fromM, 1)}$. Directly: $${c.cancel.direct}$. The total is ${f2(c.cancelTotal, 0)}. The guarantee runs one way only: d-separated implies independent. From d-connected to dependent you need the extra assumption that no such exact cancellation occurs.` },
        { text: 'They must be correlated: an open path always carries association', misconception: 'open-path-forces-dependence', why: md`An open path allows association. It does not fix its size, and two paths can carry equal and opposite amounts.` },
        { text: 'They must be uncorrelated: two open paths block each other', misconception: 'slip', why: md`Paths do not block each other. They cancel here only because these particular numbers were chosen to. With other numbers the correlation would be clear.` },
      ],
      hints: [md`Multiply along the path through $M$ and add the direct arrow.`],
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-d-separation',
      title: 'From memory',
      body: md`Without looking back: when is a path blocked, given a set of adjusted variables? When are two variables d-separated, and what does that promise about data?`,
      model: md`
A path is blocked if it passes through a chain or fork variable that is adjusted for, or through a collider that is not adjusted for and has no adjusted descendant. One blocking variable is enough. Adjusting for a collider or one of its descendants opens it.

Two variables are d-separated by a set when every path between them is blocked. If the diagram is right, they are then independent given that set. The converse is not guaranteed: d-connected variables are usually dependent, but open paths can cancel.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: c => md`
- A **path** is any route between two variables along the arrows, ignoring their direction.
- A chain or fork variable **blocks** its path when you adjust for it. A collider blocks its path when you leave it and all its descendants alone, and opens when you adjust for it or for any descendant.
- $X$ and $Y$ are **d-separated** by a set when every path is blocked. One open path makes them d-connected.
- If the diagram is right, d-separation implies independence given the set. In the simulated data, adjusting for $A$ gave $${f2(c.rA)}$ and adding the collider's child $D$ gave $${f2(c.rAD)}$.
- Adjusting can create association as well as remove it. A selected sample is already adjusted for whatever it was selected on, and an unmeasured variable can turn a sensible control into a collider.

Next: use these rules to choose what to adjust for when you want a causal effect, the backdoor criterion.`,
    },
  ],
};
