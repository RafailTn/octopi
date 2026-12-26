import { md, fmt } from '../../../app/runtime/md.js';

// Draw a small graph with PAG end marks inside fnplot. Coordinates: x in [0, 2.45], y in [0, 1] (y up).
// edges: { a, b, ma, mb, dash } with marks 'tail' | 'arrow' | 'circle' at the a end and the b end.
function drawGraph(pos, nodes, edges, hidden = []) {
  const segments = [], points = [], texts = [];
  const R = 0.1, HEAD = 0.055;
  for (const e of edges) {
    const [x1, y1] = pos[e.a], [x2, y2] = pos[e.b];
    const d = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / d, uy = (y2 - y1) / d;
    const ends = [{ x: x1 + ux * R, y: y1 + uy * R, sx: ux, sy: uy, mark: e.ma }, { x: x2 - ux * R, y: y2 - uy * R, sx: -ux, sy: -uy, mark: e.mb }];
    segments.push({ x1: ends[0].x, y1: ends[0].y, x2: ends[1].x, y2: ends[1].y, color: 'var(--foreground)', width: 1.8, dash: e.dash ? '6 4' : '' });
    for (const q of ends) {
      if (q.mark === 'arrow') {
        for (const s of [1, -1]) {
          const c = Math.cos(0.45), sn = Math.sin(0.45) * s;
          segments.push({ x1: q.x, y1: q.y, x2: q.x + HEAD * (q.sx * c - q.sy * sn), y2: q.y + HEAD * (q.sx * sn + q.sy * c), color: 'var(--foreground)', width: 1.8 });
        }
      } else if (q.mark === 'circle') {
        points.push({ x: q.x, y: q.y, r: 6, color: 'var(--foreground)' }, { x: q.x, y: q.y, r: 3.6, color: 'var(--background)' });
      }
    }
  }
  for (const n of nodes) {
    points.push({ x: pos[n][0], y: pos[n][1], r: 17, color: hidden.includes(n) ? 'var(--muted)' : 0, opacity: 0.22 });
    texts.push({ x: pos[n][0], y: pos[n][1], text: n, anchor: 'middle', dy: 5 });
  }
  return { segments, points, texts };
}

const MARK = { arrow: ['<', '>'], circle: ['o', 'o'], tail: ['-', '-'] };
const edgeText = e => `${e.a} ${MARK[e.ma][0]}-${MARK[e.mb][1]} ${e.b}`;

export default {
  id: 'c28-hidden-confounding',
  title: 'Hidden confounding and interventions: FCI and ENCO',
  track: 'causal',
  minutes: 14,
  question: 'A discovery algorithm draws an arrow from X to Y. What if the two only share a cause that nobody measured, and how would you ever find out?',
  summary: 'Say what the PC algorithm gets wrong when a common cause is unmeasured, read the edge marks FCI uses to admit it, and explain why interventional data settles what observational data cannot.',
  prereqs: ['c25-pc', 'c07-assumptions-graph', 'c03-do', 'c32-notears'],
  sources: [
    { book: 'molak', chapter: 14 },
    { note: '14 - Causal Discovery - Advanced Deep Learning and Beyond' },
    { note: '13 - Causal Discovery - From Assumptions to Applications' },
    { text: 'The two FCI outputs shown were cross-checked with causal-learn (fci, Fisher z test, 20,000 simulated rows, three seeds).' },
  ],
  misconceptions: {
    'discovered-arrow-is-causal': 'Reading a discovered arrow as a causal effect without asking whether an unmeasured common cause could have produced it',
    'circle-means-arrow': 'Reading a circle mark as a tail, so that o-> becomes a definite causal arrow',
    'circle-means-no-arrow': 'Reading a circle mark as "no arrow here" when it means "not determined"',
    'bidirected-is-feedback': 'Reading a bidirected edge as two variables causing each other, when it marks a hidden common cause',
    'flexible-model-absorbs-confounder': 'Expecting a flexible or neural model to make up for a confounder that was never measured',
  },

  setup({ E }) {
    const D = E.dag;
    const subsets = items => items.reduce((acc, it) => acc.concat(acc.map(s => [...s, it])), [[]]);

    // ---- Example 1 (the one in the notes): W is a common cause of X and Y and is never recorded.
    const graph1 = 'W -> X; W -> Y; Q -> Y; X -> Z';
    const full1 = D.parse(graph1);
    const obs1 = ['X', 'Y', 'Z', 'Q'];
    const pc1 = D.pc(obs1, D.oracle(full1));                    // perfect independence answers, observed variables only
    const sepXY = subsets(['Z', 'Q']).filter(S => D.dSeparated(full1, 'X', 'Y', S));
    const has = (list, a, b) => list.some(e => e[0] === a && e[1] === b);
    const model = E.scm.linearScm({ X: { W: 1 }, Y: { Q: 0.6, W: 0.8 }, Z: { X: 0.5 } }, { order: ['W', 'Q', 'X', 'Y', 'Z'] });
    const n = 2000;
    const dObs = model.simulate(n, 'c28-obs');
    const pcData = D.pc(obs1, E.causal.ciTest(dObs, 0.01));     // the same algorithm on finite data
    const dDo = model.simulate(n, 'c28-obs', { do: { X: (v, u) => u * Math.SQRT2 } });   // X set at random, same spread
    const line = d => { const f = E.fit.simpleRegression(d.X, d.Y); return { a: f.intercept, b: f.slope, lo: f.slope - 1.96 * f.seSlope, hi: f.slope + 1.96 * f.seSlope }; };
    const fitObs = line(dObs), fitDo = line(dDo);
    const pcAsDag = D.parse('X -> Y; Q -> Y; X -> Z');          // one DAG in the class PC reports
    const pcAdjust = D.adjustmentSets(pcAsDag, 'X', 'Y');

    // FCI's first stage: keep PC's adjacencies, put an arrowhead wherever a collider was found, a circle everywhere else.
    // For these two small graphs the later FCI rules change nothing (checked against causal-learn).
    const pagOf = r => r.skeleton.map(([a, b]) => {
      const into = (from, at) => r.colliders.some(([p, c, q]) => c === at && (p === from || q === from));
      return { a, b, ma: into(b, a) ? 'arrow' : 'circle', mb: into(a, b) ? 'arrow' : 'circle' };
    });
    const pag1 = pagOf(pc1);

    // ---- Example 2: U is a hidden common cause of X and Y; A and B are measured causes of each.
    const graph2 = 'A -> X; U -> X; U -> Y; B -> Y';
    const full2 = D.parse(graph2);
    const pc2 = D.pc(['A', 'X', 'Y', 'B'], D.oracle(full2));
    const pc2b = D.pc(['B', 'Y', 'X', 'A'], D.oracle(full2));   // same answers, variables listed in another order
    const pag2 = pagOf(pc2);
    const xy = r => (has(r.directed, 'X', 'Y') ? 'X → Y' : has(r.directed, 'Y', 'X') ? 'Y → X' : 'none');

    // Pictures for the fnplot graph drawer.
    const pos1 = { W: [1.0, 0.88], X: [0.55, 0.5], Y: [1.5, 0.5], Q: [2.05, 0.88], Z: [0.55, 0.1] };
    const views = {
      'PC output': { nodes: obs1, edges: [...pc1.directed.map(([a, b]) => ({ a, b, ma: 'tail', mb: 'arrow' })), ...pc1.undirected.map(([a, b]) => ({ a, b, ma: 'tail', mb: 'tail' }))] },
      'FCI output': { nodes: obs1, edges: pag1 },
      'the truth': { nodes: full1.nodes, edges: full1.edges.map(([a, b]) => ({ a, b, ma: 'tail', mb: 'arrow', dash: a === 'W' })) },
    };
    const sample = d => ({ xs: d.X.slice(0, 400), ys: d.Y.slice(0, 400) });
    // Transfer: the second world again, as a sleep survey (U = work stress, never recorded).
    const survey = { A: 'Screen', X: 'Sleep', Y: 'Mood', B: 'Daylight' };
    const surveyText = pag2.map(e => edgeText({ ...e, a: survey[e.a], b: survey[e.b] }));

    return {
      graph1, graph2, pc1, pcData, sepXY, n, fitObs, fitDo, pcAdjust, pag1, pag2, pc2, pc2b, pos1, views,
      truth: model.totalEffect('X', 'Y'),
      pc1Directed: pc1.directed.map(e => e.join(' → ')), pc1Undirected: pc1.undirected.map(e => e.join(' - ')),
      pag1Text: pag1.map(edgeText), pag2Text: pag2.map(edgeText),
      xyFirst: xy(pc2), xySecond: xy(pc2b),
      ptsObs: sample(dObs), ptsDo: sample(dDo),
      sdObs: E.summary.sd(dObs.X), sdDo: E.summary.sd(dDo.X),
      surveyText, nSubsets: subsets(['Z', 'Q']).length,
    };
  },

  claims: [
    // Example 1: with W hidden, no measured set separates X and Y, so PC keeps an edge and orients it X -> Y.
    c => c.sepXY.length === 0,
    c => JSON.stringify(c.pc1.skeleton) === '[["X","Y"],["X","Z"],["Q","Y"]]',
    c => JSON.stringify(c.pc1.directed) === '[["X","Y"],["Q","Y"]]' && JSON.stringify(c.pc1.undirected) === '[["X","Z"]]',
    c => JSON.stringify(c.pc1.colliders) === '[["X","Y","Q"]]' && JSON.stringify(c.pc1.sepsets['Q|X']) === '[]',
    c => JSON.stringify(c.pcData.directed) === JSON.stringify(c.pc1.directed) && JSON.stringify(c.pcData.undirected) === JSON.stringify(c.pc1.undirected),
    c => c.truth === 0,
    c => JSON.stringify(c.pcAdjust) === '[[]]',                              // PC's graph says: no adjustment needed
    c => c.fitObs.lo > 0.3 && c.fitObs.b < 0.5,                              // the observational slope is clearly not zero
    c => c.fitDo.lo < 0 && c.fitDo.hi > 0 && Math.abs(c.fitDo.b) < 0.06,     // under intervention it is compatible with zero
    c => Math.abs(c.sdObs - c.sdDo) < 0.1,
    // FCI marks, against the causal-learn output
    c => JSON.stringify(c.pag1Text) === '["X o-> Y","X o-o Z","Q o-> Y"]',
    c => JSON.stringify(c.pag2Text) === '["A o-> X","X <-> Y","B o-> Y"]',
    // Example 2: two colliders demand an arrowhead at both ends of X - Y; PC's answer depends on the order of the variables.
    c => JSON.stringify(c.pc2.sepsets['A|Y']) === '[]' && JSON.stringify(c.pc2.sepsets['B|X']) === '[]',
    c => c.pc2.colliders.length === 2 && c.pc2.colliders.some(k => k[1] === 'X' && k.includes('Y')) && c.pc2.colliders.some(k => k[1] === 'Y' && k.includes('X')),
    c => c.xyFirst === 'Y → X' && c.xySecond === 'X → Y',
    c => JSON.stringify(c.surveyText) === '["Screen o-> Sleep","Sleep <-> Mood","Daylight o-> Mood"]' && c.nSubsets === 4,
  ],

  steps: [
    {
      kind: 'predict', phase: 'hook',
      title: 'A common cause nobody recorded',
      body: md`
Every discovery method so far assumed **causal sufficiency**: no unmeasured common causes. Here is a world where that fails. $W$ causes both $X$ and $Y$, and $W$ is not in your table (dashed).

You run the PC algorithm on the four measured variables $X, Y, Z, Q$, with perfect answers to every independence question. What does it report between $X$ and $Y$?`,
      widget: c => ({ type: 'dag', params: { graph: c.graph1, pos: { W: [0.4, 0], X: [0.12, 0.5], Y: [0.68, 0.5], Q: [0.95, 0], Z: [0.12, 1] }, unobserved: ['W'], mode: 'view', height: 270 } }),
      options: [
        { text: 'No edge: X does not cause Y, and Y does not cause X', why: md`That is the truth, but PC cannot reach it. To remove the edge it needs some measured set that makes $X$ and $Y$ independent, and the only variable that would do it is $W$.` },
        { text: 'An undirected edge X - Y: related, direction unknown', why: md`PC does keep an edge, but it goes further and orients it, because of what it sees at $Q$.` },
        { text: 'A directed edge X → Y', correct: true, why: md`It keeps the edge because nothing measured separates the two, and the collider rule then orients it.` },
        { text: 'A directed edge Y → X', why: md`PC does direct the edge, but the other way: $Q$ and $X$ are independent, so PC makes $Y$ a collider.` },
      ],
      reveal: c => md`
PC reports ${c.pc1Directed.map(e => `**${e}**`).join(' and ')}, with ${c.pc1Undirected.join(', ')} left undirected.

Two steps, each correct under PC's assumptions:

1. No subset of the measured variables makes $X$ and $Y$ independent (${c.sepXY.length} of the ${c.nSubsets} subsets of $\{Z, Q\}$ do), so the edge stays.
2. $Q$ and $X$ are independent and both are linked to $Y$, so PC declares a collider: $X \rightarrow Y \leftarrow Q$.

A directed edge in PC's output is a claim that $X$ causes $Y$. Here it is false: the association is all $W$. The answers were perfect. The assumption was wrong.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'Test the arrow: seeing and doing',
      body: c => md`
PC's arrow $X \rightarrow Y$ says: set $X$ higher and $Y$ will follow. In a simulation of this world (${c.n.toLocaleString('en-GB')} rows, $W$ hidden, no arrow from $X$ to $Y$) that can be tried.

The plot shows 400 of the rows, with the fitted line from all of them. In the observed data, $X$ takes whatever value $W$ and its own noise give it. In the second dataset, $X$ was **set at random** with the same spread, in the same simulated world.`,
      goal: 'Switch to the data where X was set by intervention, and compare the two slopes.',
      widget: c => ({
        type: 'fnplot',
        params: {
          controls: [{ id: 'data', label: 'data', options: ['observed', 'X set by intervention'], value: 'observed' }],
          height: 300,
          view: s => {
            const obs = s.data === 'observed', f = obs ? c.fitObs : c.fitDo, p = obs ? c.ptsObs : c.ptsDo;
            return {
              x: [-4.5, 4.5], y: [-4.5, 4.5], xLabel: obs ? 'X (observed)' : 'X (set at random)', yLabel: 'Y',
              points: [{ xs: p.xs, ys: p.ys, color: obs ? 1 : 0, r: 2.5, opacity: 0.55, ring: false }],
              curves: [{ fn: x => f.a + f.b * x, color: 'var(--foreground)', width: 2.5 }],
              readout: obs
                ? md`**Observed:** slope ${fmt(f.b, 2)} (95% interval ${fmt(f.lo, 2)} to ${fmt(f.hi, 2)}). $W$ pushes $X$ and $Y$ the same way.`
                : md`**Intervention:** slope ${fmt(f.b, 2)} (95% interval ${fmt(f.lo, 2)} to ${fmt(f.hi, 2)}). Setting $X$ cut the arrow $W \rightarrow X$, and the association went with it.`,
              out: { intervened: !obs },
            };
          },
        },
      }),
      done: (c, w) => w.data === 'X set by intervention',
      solution: () => ({ data: 'X set by intervention' }),
      feedback: {
        right: c => md`The slope falls from ${fmt(c.fitObs.b, 2)} to ${fmt(c.fitDo.b, 2)}, with an interval that includes 0, as the true effect of ${fmt(c.truth, 0)} requires. An experiment answers the question. The rest of the lesson is about what you can say honestly without one.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'FCI: marks that admit doubt',
      body: md`
**FCI** (Fast Causal Inference) uses the same independence tests as PC but drops causal sufficiency. Its output is not a DAG but a **partial ancestral graph** (PAG). Each end of an edge carries one of three marks:

- an **arrowhead** at a node: that node is *not* a cause of the node at the other end;
- a **tail**: that node *is* a cause of the other;
- a **circle**: not determined. It could be an arrowhead or a tail.

So \`X o-> Y\` reads: $Y$ does not cause $X$, and whether $X$ causes $Y$ is open. \`X <-> Y\`, a **bidirected** edge, reads: neither causes the other, so a hidden common cause links them (assuming no selection bias).

Switch the figure between PC's output, FCI's output and the truth for the four measured variables.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          controls: [{ id: 'show', label: 'show', options: ['PC output', 'FCI output', 'the truth'], value: 'FCI output' }],
          height: 270, yTicks: [], xTicks: [], grid: false,
          view: s => {
            const v = c.views[s.show];
            const text = {
              'PC output': md`**PC:** ${c.pc1Directed.join(', ')}, ${c.pc1Undirected.join(', ')}. A confident arrow from $X$ to $Y$ that does not exist.`,
              'FCI output': md`**FCI:** ${c.pag1Text.map(t => `\`${t}\``).join(', ')}. The circle at $X$ says: $X$ may cause $Y$, or something hidden may cause both. The arrowhead at $Y$ says: $Y$ does not cause $X$.`,
              'the truth': md`**Truth:** $W$ (grey, never measured) causes both $X$ and $Y$. There is no arrow between $X$ and $Y$.`,
            }[s.show];
            return { x: [0, 2.45], y: [0, 1], ...drawGraph(c.pos1, v.nodes, v.edges, ['W']), readout: text };
          },
        },
      }),
    },
    {
      kind: 'read', phase: 'name',
      title: 'What settles a circle',
      body: md`
FCI keeps the same three adjacencies as PC in this world. The difference is in the claims: where PC wrote an arrow, FCI wrote an arrowhead it can justify and a circle for what it cannot know. The price is a weaker answer.

A circle is settled by information from outside the observational table:

- an **intervention**: setting $X$ removes every arrow into $X$, so any association with $Y$ that remains is an effect of $X$;
- **expert knowledge** that rules an orientation in or out.

**ENCO** learns a graph from observational *and* interventional data. Its guarantee of finding the correct DAG needs interventions on every variable. **DECI** learns a distribution over graphs with a NOTEARS-style acyclicity penalty and estimates effects from the same fitted model. It assumes no hidden confounding.`,
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example: when the data prove a hidden cause',
      body: md`
A second world. $U$ is hidden and causes $X$ and $Y$. $A$ causes $X$, $B$ causes $Y$. You measure $A, X, Y, B$ and get perfect answers to every independence question. Work out the marks on the edge between $X$ and $Y$.`,
      widget: c => ({ type: 'dag', params: { graph: c.graph2, pos: { U: [0.5, 0], A: [0.05, 0.9], X: [0.33, 0.9], Y: [0.67, 0.9], B: [0.95, 0.9] }, unobserved: ['U'], mode: 'view', height: 240 } }),
      lines: [
        md`**Which pairs stay linked?** No measured set separates $X$ and $Y$ (that would need $U$), so the edge $X - Y$ stays, as do $A - X$ and $B - Y$. $A$ and $Y$ are independent with nothing held fixed, and so are $B$ and $X$.`,
        md`**Collider rule at $X$.** $A$ and $Y$ are independent and both are linked to $X$: arrowheads **into $X$**, from $A$ and from $Y$.`,
        md`**Collider rule at $Y$.** $B$ and $X$ are independent and both are linked to $Y$: arrowheads **into $Y$**, from $B$ and from $X$.`,
        c => md`**Combine.** The edge between $X$ and $Y$ has an arrowhead at both ends. FCI writes ${c.pag2Text.map(t => `\`${t}\``).join(', ')}. The bidirected edge is a positive finding: the data did not just allow for a hidden common cause, they detected one.`,
        c => md`**PC on the same answers** must draw one arrow. With the variables listed as $A, X, Y, B$ this course's PC returns **${c.xyFirst}**. Listed in reverse it returns **${c.xySecond}**. Same data, opposite claims.`,
      ],
      ask: md`Why can PC not report what FCI reports for the edge between $X$ and $Y$?`,
      options: [
        { text: 'PC assumes no hidden common causes, so its output has only arrows and undirected edges between measured variables. An edge with an arrowhead at both ends cannot be written in it', correct: true, why: md`The two collider findings contradict each other inside PC's language, so PC keeps whichever orientation it reached first. FCI's language has a mark for exactly this case.` },
        { text: 'PC uses weaker independence tests than FCI', misconception: 'slip', why: md`Both use the same tests, and here both were given perfect answers. They differ in what they assume and in what they are able to write down.` },
        { text: 'X and Y cause each other in a loop, and a DAG cannot contain a loop', misconception: 'bidirected-is-feedback', why: md`There is no loop. Arrowheads at both ends say that neither variable causes the other. What links them is $U$.` },
      ],
    },
    {
      kind: 'choice', phase: 'practice', id: 'read-circle-arrow', support: true,
      title: 'Read one edge',
      body: md`
FCI was run on four measured variables and printed the three edges at the bottom of this excerpt. The marks: an arrowhead \`>\` at a node means that node is **not** a cause of the other. A tail \`-\` means it **is**. A circle \`o\` means **not determined**.

Assuming no selection bias, what does \`X o-> Y\` tell you?`,
      widget: () => ({ type: 'code', params: { file: 'c28-hidden-confounding-fci.py', start: 1, highlight: [12], caption: 'FCI with causal-learn, in the style of the notes' } }),
      options: [
        { text: 'X causes Y', misconception: 'circle-means-arrow', why: md`That would be written \`X --> Y\`, with a tail at $X$. The circle means FCI could not establish it.` },
        { text: 'Y does not cause X. X causes Y, or the two share a hidden cause, or both of these hold', correct: true, why: md`The arrowhead at $Y$ rules out $Y$ as a cause of $X$. The circle at $X$ leaves open whether $X$ is a cause of $Y$. The edge itself says no measured set separates them.` },
        { text: 'X and Y certainly share a hidden common cause', misconception: 'slip', why: md`That stronger statement is written \`X <-> Y\`, with arrowheads at both ends. One circle means it is only a possibility.` },
        { text: 'There is no arrow from X to Y: the circle marks its absence', misconception: 'circle-means-no-arrow', why: md`A circle is not a finding. It says the data could not decide between an arrowhead and a tail at that end, so an arrow from $X$ to $Y$ remains possible.` },
      ],
      hints: [md`Read the two ends separately: what does the mark at $Y$ rule out, and what does the mark at $X$ leave open?`],
    },
    {
      kind: 'numeric', phase: 'practice', id: 'effect-under-hidden-cause',
      title: 'What the arrow would promise',
      body: c => md`
A world: $W$ causes $X$ and $Y$, $Q$ causes $Y$, $X$ causes $Z$. $W$ is unmeasured. Nothing else causes anything.

PC, run on the measured variables, reports $X \rightarrow Y$ with no common cause, so by its graph no adjustment is needed. In ${c.n.toLocaleString('en-GB')} simulated rows, regressing $Y$ on $X$ gives a slope of ${fmt(c.fitObs.b, 2)}.

You now set $X$ yourself, one unit higher, in every row. By how much does $Y$ change on average?`,
      answer: c => ({ value: c.truth, tol: 0.02 }),
      digits: 1,
      hints: [md`Follow the arrows out of $X$ in the true graph. Where do they lead?`, md`Setting $X$ by hand leaves $W$ where it was.`],
      feedback: {
        right: c => md`By ${fmt(c.truth, 0)}. There is no directed path from $X$ to $Y$ in the true graph, so setting $X$ leaves $Y$ alone. The slope of ${fmt(c.fitObs.b, 2)} measures how $X$ and $Y$ move together, and they move together only because $W$ moves both. In the simulated intervention the slope was ${fmt(c.fitDo.b, 2)}.`,
        wrong: c => md`The slope of ${fmt(c.fitObs.b, 2)} would be the answer if PC's graph were right. In the true graph the only arrow out of $X$ goes to $Z$, so the effect of $X$ on $Y$ is ${fmt(c.truth, 0)}.`,
      },
    },
    {
      kind: 'interact', phase: 'practice', id: 'intervention-resolves-circle',
      title: 'What an intervention removes',
      body: md`
A world with a hidden variable $W$ that causes both $X$ and $Y$ (also $Q \rightarrow Y$ and $X \rightarrow Z$). From observation alone, FCI could only say \`X o-> Y\`: an effect of $X$ on $Y$, or a hidden common cause, or both.

Click a node to **intervene** on it. Setting a variable by hand removes every arrow into it. Find an intervention on a measured variable after which no open path links $X$ and $Y$.`,
      widget: c => ({
        type: 'dag',
        params: {
          graph: c.graph1, pos: { W: [0.4, 0], X: [0.12, 0.5], Y: [0.68, 0.5], Q: [0.95, 0], Z: [0.12, 1] }, unobserved: ['W'], exposure: 'X', outcome: 'Y', mode: 'do', height: 270,
          readout: (st, info) => (info.nOpen ? md`**${info.nOpen}** open path between $X$ and $Y$: they are associated in this data.` : md`No open path between $X$ and $Y$: in this data they are independent.`),
        },
      }),
      check: (c, w) => {
        if (w.intervened.includes('W')) return { ok: false, msg: md`$W$ was never measured, so you cannot set it. Reset and choose among $X$, $Y$, $Z$ and $Q$.` };
        if (w.dSeparated) return true;
        return { ok: false, msg: w.intervened.length ? md`The path $X \leftarrow W \rightarrow Y$ is still open. Which arrow on it can you remove by setting its target?` : md`Nothing is set yet. Click a node to intervene on it.` };
      },
      solution: () => ({ intervened: ['X'] }),
      wrongExample: () => ({ intervened: ['Q'] }),
      hints: [md`The open path is $X \leftarrow W \rightarrow Y$. An intervention removes arrows that point *into* the node you set.`, md`Setting $X$ removes $W \rightarrow X$.`],
      feedback: {
        right: (c, w) => (w.intervened.includes('X')
          ? md`Setting $X$ removes $W \rightarrow X$. Any association left between $X$ and $Y$ would have to be an effect of $X$ on $Y$, and none is left (slope ${fmt(c.fitDo.b, 2)} in the simulation). The circle is resolved: hidden common cause, no effect.`
          : md`Setting $Y$ removes $W \rightarrow Y$ (and $Q \rightarrow Y$), which shows that $Y$ does not cause $X$. To learn whether $X$ causes $Y$ you would set $X$: that removes $W \rightarrow X$, and in the simulation the slope drops to ${fmt(c.fitDo.b, 2)}.`),
        wrong: md`An open path still links $X$ and $Y$.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'which-method-hidden-cause',
      title: 'Pick the method',
      body: md`
Three discovery methods:

- **FCI**: independence tests, no assumption of causal sufficiency, returns a graph with arrowhead, tail and circle marks.
- **ENCO**: a neural method that learns from observational and interventional data. Its guarantee needs interventions on every variable.
- **DECI**: a deep generative model that learns a graph and estimates effects from it. It assumes no hidden confounding.

You have observational data only, and you suspect an unmeasured common cause. Which statement is right?`,
      options: [
        { text: 'DECI is the safe choice: a flexible neural model can absorb a hidden confounder', misconception: 'flexible-model-absorbs-confounder', why: md`Flexibility in the functions does not help. DECI assumes there is no hidden confounder, so it would turn the confounded association into an edge, as PC did, and then estimate an effect from that edge.` },
        { text: 'FCI is the method whose output stays valid here, at the price of circle marks', correct: true, why: md`Of the three, only FCI drops causal sufficiency. It still needs faithfulness and reliable independence tests, and what it returns is weaker: marks such as \`o->\` in place of arrows.` },
        { text: 'ENCO, because it resolves edge directions', misconception: 'slip', why: md`ENCO earns that from interventional data, and you have none here.` },
      ],
      hints: [md`Check each method's requirement against what you have: no interventions, and a possible hidden common cause.`],
    },
    {
      kind: 'choice', phase: 'transfer', id: 'pag-sleep-survey',
      title: 'A sleep survey',
      body: c => md`
A survey records evening screen time, hours of sleep, mood and daylight exposure for several thousand adults. Nobody recorded work stress. FCI is run on the four columns and prints:

${c.surveyText.map(t => `- \`${t}\``).join('\n')}

A colleague summarises: "Screen time causes poor sleep, and sleep and mood cause each other." Which correction is right?`,
      options: [
        { text: 'Sleep does not cause screen time, but whether screen time causes sleep is not determined. Neither sleep nor mood causes the other: something unmeasured drives both', correct: true, why: md`\`o->\`: the arrowhead at Sleep is a finding, the circle at Screen is an admission. \`<->\`: an arrowhead at each end says neither is a cause of the other, which (without selection bias) leaves a hidden common cause, such as the stress nobody recorded.` },
        { text: 'No correction is needed: an edge that ends in an arrowhead is a causal arrow', misconception: 'circle-means-arrow', why: md`Only a tail at the other end would make it one. The circle at Screen means FCI could not tell a cause from a variable that merely shares a hidden cause with Sleep.` },
        { text: 'The circle shows that screen time has no effect on sleep', misconception: 'circle-means-no-arrow', why: md`A circle means "not determined", not "no arrow". An effect of screen time on sleep is still possible. An experiment that sets screen time would settle it.` },
        { text: 'The first half is wrong but the second is right: a two-headed edge is a feedback loop', misconception: 'bidirected-is-feedback', why: md`A bidirected edge rules out both directions of causation between the two variables. It points to a common cause outside the table.` },
      ],
      hints: [md`Read each end of each edge by itself: arrowhead means "not a cause of the other end", circle means "not determined".`],
    },
    {
      kind: 'choice', phase: 'transfer', id: 'active-intervention',
      title: 'Choose the next experiment',
      body: md`**Active Bayesian causal inference** (ABCI) can choose an experiment by its expected information gain. Two candidate graphs fit a factory log equally well. Your goal is to distinguish them. Which equally costly experiment should you prefer?`,
      options: [
        { text: 'One where the graphs predict clearly separated response distributions', correct: true, why: md`The response can change the relative posterior probabilities of the graphs. Average this gain over possible responses before choosing.` },
        { text: 'One where both graphs predict the same large improvement', why: md`A large benefit may be useful for production, but identical predictions cannot distinguish the graphs.` },
        { text: 'One where both graphs predict identical, very noisy outcomes', why: md`High uncertainty in the measurements does not guarantee information about the graph.` },
      ],
      hints: [md`Which observation could change the odds between the graphs?`],
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-hidden-confounding',
      title: 'From memory',
      body: md`Without looking back: what can PC get wrong when a common cause is unmeasured, what do the three edge marks of FCI mean (and how do you read \`o->\` and \`<->\`), and what settles a circle?`,
      model: md`
PC assumes no unmeasured common causes. When one exists it can return a confident arrow that is false, even with perfect independence answers, and the arrow can depend on the order of the variables.

FCI drops the assumption. An arrowhead at a node means it is not a cause of the other end, a tail means it is, and a circle means not determined. \`X o-> Y\`: $Y$ does not cause $X$, and $X$ may cause $Y$ or share a hidden cause with it. \`X <-> Y\`: neither causes the other, so a hidden common cause links them.

A circle is settled from outside the observational data: by an intervention, which removes the arrows into the variable that is set, or by expert knowledge.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: md`
- PC assumes no unmeasured common causes. When one exists, PC can return a **confident wrong arrow** even with perfect independence answers, and its answer can depend on the order of the variables.
- **FCI** drops that assumption. It returns a PAG whose edge ends are arrowheads ("not a cause of the other"), tails ("a cause") or circles ("not determined"). \`o->\` means possibly confounded. \`<->\` means a hidden common cause.
- A circle is not "no arrow". It marks what the data could not decide.
- An **intervention** removes the arrows into the variable you set, so it separates "X causes Y" from "something causes both". **ENCO** builds discovery on such data.
- **DECI** combines discovery and effect estimation in one model, and still assumes no hidden confounding.
- A discovered graph is a hypothesis to check against domain knowledge, not a result.

Next: one causal project from question to refutation.`,
    },
  ],
};
