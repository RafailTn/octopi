import { md, fmt, pct } from '../../../app/runtime/md.js';

// Fixed-decimal number that never prints "-0.00" or switches to scientific notation.
const f2 = (x, d = 2) => (Math.abs(x) < 0.5 * 10 ** -d ? (0).toFixed(d) : x.toFixed(d));

export default {
  id: 'c08-chains-forks-colliders',
  title: 'Chains, forks, colliders and equivalence classes',
  track: 'causal',
  minutes: 14,
  question: 'Two things that have nothing to do with each other look related as soon as you study only the cases that were selected. Which arrangements of three variables do that, and what do they let data say about the direction of arrows?',
  summary: 'Recognise a chain, a fork and a collider by what conditioning on the middle variable does, explain how selecting or conditioning on a common effect creates an association, and say which arrows observational data can and cannot orient.',
  prereqs: ['m13-spurious', 'm17-post-treatment'],
  sources: [
    { book: 'molak', chapter: 5 },
    { book: 'sr', chapter: 6, section: '6.3' },
    { note: '05 - Forks, Chains, and Immoralities' },
    { note: '06 - The Haunted DAG and The Causal Terror' },
  ],
  misconceptions: {
    'selection-is-harmless': 'Believing that selecting cases cannot create an association, because selection changes no individual case',
    'collider-any-two-arrows': 'Treating every variable with two arrows into it as detectable from data, even when its two parents are joined',
  },

  setup({ E }) {
    const S = E.summary, G = E.dag;

    // 1. Funding panel (simulated): newsworthiness and trustworthiness are independent; the top share by their sum is funded.
    const rp = new E.RNG('m18-proposals'), nProp = 200;
    const nw = [], tw = [];
    for (let i = 0; i < nProp; i++) { nw.push(rp.normal()); tw.push(rp.normal()); }
    const score = nw.map((v, i) => v + tw[i]);
    const order = score.map((v, i) => i).sort((a, b) => score[b] - score[a]);
    const select = sharePct => {
      const k = Math.round(nProp * sharePct / 100);
      const inSet = new Array(nProp).fill(false);
      order.slice(0, k).forEach(i => { inSet[i] = true; });
      const cut = k >= nProp ? Math.min(...score) - 0.5 : (score[order[k - 1]] + score[order[k]]) / 2;
      const sel = order.slice(0, k);
      return { k, inSet, cut, cor: S.cor(sel.map(i => nw[i]), sel.map(i => tw[i])) };
    };
    const corAll = S.cor(nw, tw), top10 = select(10);
    const corTarget = -0.7;
    const shares = []; for (let s = 5; s <= 100; s += 5) shares.push(s);
    const firstBelow = shares.slice().reverse().find(s => select(s).cor < corTarget);   // most generous panel that reaches the target

    // 2. The three structures, simulated (Molak's collision-detector example), 1,000 moments each.
    const n = 1000;
    const pair = (d, x, y, z) => ({ raw: E.causal.fisherZ(d[x], d[y]), given: E.causal.fisherZ(d[x], d[y], [d[z]]) });
    const chain = pair(E.scm.linearScm({ D: { O: 1 }, A: { D: 1 } }, { order: ['O', 'D', 'A'] }).simulate(n, 'c08-chain'), 'O', 'A', 'D');
    const fork = pair(E.scm.linearScm({ D: { L: 1 }, S: { L: 1 } }, { order: ['L', 'D', 'S'] }).simulate(n, 'c08-fork'), 'D', 'S', 'L');
    const collider = pair(E.scm.linearScm({ D: { L: 1, G: 1 } }, { order: ['L', 'G', 'D'], sd: { D: 0.5 } }).simulate(n, 'c08-collider-a'), 'L', 'G', 'D');

    // 3. A collider with nothing but arithmetic: two fair numbers and their sum.
    const slice = (faces, total) => {
      const combos = [];
      for (let a = 1; a <= faces; a++) for (let b = 1; b <= faces; b++) combos.push([a, b]);
      const kept = combos.filter(([a, b]) => a + b === total);
      return { faces, total, nAll: combos.length, kept, corAll: S.cor(combos.map(p => p[0]), combos.map(p => p[1])), corKept: S.cor(kept.map(p => p[0]), kept.map(p => p[1])) };
    };
    const ex = slice(3, 4), dice = slice(6, 7);

    // 4. Fingerprints read off the graphs, and equivalence classes.
    const gChain = G.parse('A -> B -> C'), gFork = G.parse('A <- B -> C'), gCollider = G.parse('A -> B <- C'), gTriangle = G.parse('A -> B <- C; A -> C');
    const print = g => [G.dSeparated(g, 'A', 'C', []) ? 0 : 1, G.dSeparated(g, 'A', 'C', ['B']) ? 0 : 1];
    const fingerprints = [print(gChain), print(gFork), print(gCollider)];
    const same = (e1, e2) => e1.length === e2.length && e1.every(([a, b]) => e2.some(([p, q]) => p === a && q === b));
    const judge = edges => {
      const g = { nodes: ['A', 'B', 'C'], edges };
      return {
        equiv: G.markovEquivalent(g, gChain), unchanged: same(edges, gChain.edges),
        sameSkeleton: JSON.stringify(G.skeleton(g)) === JSON.stringify(G.skeleton(gChain)), nColliders: G.vStructures(g).length,
      };
    };
    // A four-node graph whose class leaves exactly one edge unoriented.
    const g4 = G.parse('W -> A -> B <- C');
    const cp4 = G.cpdag(g4);
    const reversible = g4.edges.map(([a, b]) => ({
      from: a, to: b,
      ok: G.markovEquivalent({ nodes: g4.nodes, edges: g4.edges.map(e => (e[0] === a && e[1] === b ? [b, a] : e)) }, g4),
    }));

    // 5. Age, happiness and marriage: the agent-based simulation from Statistical Rethinking 6.3.1.
    const rh = new E.RNG('m18-happiness');
    const happyLevels = S.linspace(-2, 2, 20);
    let people = [];
    for (let year = 0; year < 1000; year++) {
      for (const p of people) {
        p.age += 1;
        if (!p.married && p.age >= 18 && rh.bernoulli(E.special.logistic(p.h - 4))) p.married = 1;
      }
      people = people.filter(p => p.age <= 65);
      for (const h of happyLevels) people.push({ age: 1, h, married: 0 });
    }
    const adults = people.filter(p => p.age > 17);
    const A = adults.map(p => (p.age - 18) / (65 - 18)), H = adults.map(p => p.h), Mar = adults.map(p => p.married);
    const slope = cols => { const f = E.fit.olsCols(cols, H); return { b: f.beta[1], lo: f.beta[1] - 1.96 * f.se[1], hi: f.beta[1] + 1.96 * f.se[1], gap: f.beta[2] }; };
    const hM = slope([A, Mar]), hNo = slope([A]);
    const meanH = (m, lo, hi) => S.mean(adults.filter(p => p.married === m && p.age >= lo && p.age <= hi).map(p => p.h));

    return {
      nProp, nw, tw, select, corAll, top10: { k: top10.k, cor: top10.cor }, corTarget, firstBelow, corAtFirst: select(firstBelow).cor, corFull: select(100).cor,
      n, chain, fork, collider, ex, dice,
      fingerprints, judge,
      chainClassSize: G.equivalenceClass(gChain).length, colliderClassSize: G.equivalenceClass(gCollider).length,
      triangleClassSize: G.equivalenceClass(gTriangle).length, triangleImplied: G.impliedIndependencies(gTriangle).length, triangleV: G.vStructures(gTriangle).length,
      cp4, reversible, class4Size: G.equivalenceClass(g4).length,
      nAdults: adults.length, marriedShare: S.mean(Mar), hM, hNo,
      youngMarried: meanH(1, 18, 30), oldMarried: meanH(1, 54, 65), youngSingle: meanH(0, 18, 30), oldSingle: meanH(0, 54, 65),
    };
  },

  claims: [
    // funding panel
    c => Math.abs(c.corAll) < 0.15,
    c => c.top10.k === 20 && c.top10.cor < -0.5,
    c => Math.abs(c.corFull - c.corAll) < 1e-9 && c.corFull > c.corTarget,                  // the explore figure starts short of the goal
    c => c.firstBelow >= 10 && c.firstBelow <= 50 && c.corAtFirst < c.corTarget,             // and its solution reaches it
    // three structures
    c => c.chain.raw.r > 0.5 && Math.abs(c.chain.given.r) < 0.06 && c.chain.given.p > 0.05,
    c => c.fork.raw.r > 0.4 && Math.abs(c.fork.given.r) < 0.06 && c.fork.given.p > 0.05,
    c => Math.abs(c.collider.raw.r) < 0.04 && c.collider.raw.p > 0.05 && c.collider.given.r < -0.6,
    // sums
    c => c.ex.nAll === 9 && c.ex.kept.length === 3 && Math.abs(c.ex.corAll) < 1e-12 && Math.abs(c.ex.corKept + 1) < 1e-12,
    c => c.dice.nAll === 36 && c.dice.kept.length === 6 && Math.abs(c.dice.corAll) < 1e-12 && Math.abs(c.dice.corKept + 1) < 1e-12,
    // fingerprints and classes
    c => JSON.stringify(c.fingerprints) === '[[1,0],[1,0],[0,1]]',
    c => c.chainClassSize === 3 && c.colliderClassSize === 1,
    c => c.triangleClassSize === 6 && c.triangleImplied === 0 && c.triangleV === 0,
    c => c.judge([['B', 'A'], ['B', 'C']]).equiv && !c.judge([['B', 'A'], ['B', 'C']]).unchanged,
    c => !c.judge([['A', 'B'], ['C', 'B']]).equiv && c.judge([['A', 'B'], ['C', 'B']]).nColliders === 1,
    c => c.judge([['A', 'B'], ['B', 'C']]).unchanged,
    c => c.reversible.filter(e => e.ok).length === 1 && c.reversible.find(e => e.ok).from === 'W' && c.reversible.find(e => e.ok).to === 'A',
    c => c.cp4.undirected.length === 1 && c.cp4.undirected[0].join() === 'A,W' && c.cp4.directed.length === 2 && c.class4Size === 2,
    // age, happiness, marriage
    c => c.nAdults === 960,
    c => c.hM.hi < -0.4,                                                                      // marital status in the model: clearly negative slope
    c => c.hNo.lo < 0 && c.hNo.hi > 0 && Math.abs(c.hNo.b) < 0.1,                             // without it: no slope, the truth
    c => c.hM.gap > 0.8,
    c => c.youngMarried > c.oldMarried && c.youngSingle > c.oldSingle,
  ],

  steps: [
    {
      kind: 'read', phase: 'hook',
      title: 'Why do exciting results seem less reliable?',
      body: c => md`
A funding panel receives ${c.nProp} proposals. Each gets a score for **trustworthiness** (how rigorous it is) and one for **newsworthiness** (how exciting the result would be).

In this **simulated** pool the two scores were drawn independently of each other. Their correlation is ${f2(c.corAll)}: rigorous proposals are no more and no less exciting than sloppy ones.

The panel adds the two scores and funds the proposals with the highest totals. This is the rule a college might use to admit students on exam and sports scores. Now the funding office has to decide whether it can judge all proposals from the winners alone.`,
    },
    {
      kind: 'predict', phase: 'hook',
      title: 'Look only at the winners',
      body: c => md`
The panel funds the top 10% by total score, ${c.top10.k} proposals of ${c.nProp}.

Among the **funded** proposals only, how are trustworthiness and newsworthiness related?`,
      options: [
        { text: 'Negatively: the more newsworthy funded proposals tend to be less trustworthy', correct: true, why: md`A proposal that is weak on one score can clear a high bar on the total only by being strong on the other.` },
        { text: 'Not at all: they were independent in the pool, and selection changes no proposal', misconception: 'selection-is-harmless', why: md`Selection changes no proposal, but it changes which ones you look at. The funded set is not a random sample of the pool.` },
        { text: 'Positively: funded proposals are good on both', why: md`Compared with the pool, funded proposals are above average on both scores. Compared with each other, strength on one goes with weakness on the other.` },
      ],
      reveal: c => md`
Among the ${c.top10.k} funded proposals the correlation is **${f2(c.top10.cor)}**, against ${f2(c.corAll)} in the full pool. Next you will move the funding bar yourself and watch the association appear.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'Move the bar',
      body: md`
Each dot is one proposal. The dashed diagonal is the funding bar: proposals above it are funded.

The figure starts with every proposal funded. Lower the funded share step by step and read the correlation among the funded proposals under the plot.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          controls: [{ id: 'share', label: 'share of proposals funded (%)', min: 5, max: 100, step: 5, value: 100 }],
          height: 340, directLabels: false,
          view: s => {
            const sel = c.select(s.share), idx = c.nw.map((_, i) => i);
            const inI = idx.filter(i => sel.inSet[i]), outI = idx.filter(i => !sel.inSet[i]);
            return {
              x: [-3.2, 3.2], y: [-3.2, 3.2], xLabel: 'newsworthiness', yLabel: 'trustworthiness',
              points: [
                { xs: outI.map(i => c.nw[i]), ys: outI.map(i => c.tw[i]), color: 'var(--muted)', r: 3, opacity: 0.5, label: 'not funded' },
                { xs: inI.map(i => c.nw[i]), ys: inI.map(i => c.tw[i]), color: 0, r: 4, label: 'funded' },
              ],
              segments: s.share < 100 ? [{ x1: sel.cut - 3.2, y1: 3.2, x2: 3.2, y2: sel.cut - 3.2, color: 'var(--foreground)', dash: '5 4' }] : [],
              readout: md`Funded: **${sel.k}** of ${c.nProp}. Correlation among funded proposals: **${f2(sel.cor)}**.`,
              out: { cor: sel.cor, k: sel.k },
            };
          },
        },
      }),
      goal: c => `Make the panel selective enough that the correlation among funded proposals falls below ${c.corTarget}.`,
      done: (c, w) => w.cor < c.corTarget,
      solution: c => ({ share: c.firstBelow }),
      feedback: {
        right: (c, w) => md`
Funding ${w.share}% gives a correlation of **${f2(w.cor)}** among the ${w.k} funded proposals. No dot moved. The funded set is a band along the diagonal bar, and inside such a band more of one score has to come with less of the other.

A panel as generous as ${c.firstBelow}% already takes the correlation below ${c.corTarget}.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'A collider, and what conditioning on it does',
      body: c => md`
In a causal diagram an arrow means "directly influences". The variable at the tail of an arrow is a **parent**, the one at its head a **child**. Trustworthiness $T$ and newsworthiness $N$ are both parents of selection $S$:

$$T \rightarrow \qa{S} \leftarrow N$$

A variable with two arrows pointing into it is a **collider**. Its two parents are unrelated across all proposals. They become related once you **condition on** the collider, which means looking within one value of it, here among the [[a:funded proposals]] only (top 10% shown).

$$T \perp N \qquad\text{but}\qquad T \not\perp N \mid \qa{S}$$

Read $\perp$ as "is independent of" and $\mid$ as "given". Selecting a sample on $S$, stratifying by $S$ and adding $S$ to a regression all condition on it. The association this creates is called **collider bias**, or **selection bias** when the sample selection did it.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          height: 300, directLabels: false,
          view: () => {
            const sel = c.select(10), idx = c.nw.map((_, i) => i);
            const inI = idx.filter(i => sel.inSet[i]), outI = idx.filter(i => !sel.inSet[i]);
            return {
              x: [-3.2, 3.2], y: [-3.2, 3.2], xLabel: 'newsworthiness N', yLabel: 'trustworthiness T',
              points: [
                { xs: outI.map(i => c.nw[i]), ys: outI.map(i => c.tw[i]), color: 'var(--muted)', r: 3, opacity: 0.5, label: 'not funded' },
                { xs: inI.map(i => c.nw[i]), ys: inI.map(i => c.tw[i]), color: 0, r: 4, label: 'funded (S = 1)' },
              ],
              segments: [{ x1: sel.cut - 3.2, y1: 3.2, x2: 3.2, y2: sel.cut - 3.2, color: 'var(--foreground)', dash: '5 4' }],
              readout: md`All proposals: correlation **${f2(c.corAll)}**. Funded only: **${f2(sel.cor)}**.`,
            };
          },
        },
      }),
    },
    {
      kind: 'predict', phase: 'name',
      title: 'The other two arrangements',
      body: c => md`
Three variables in a row can be arranged in two more ways. Both examples are **simulated**, ${c.n.toLocaleString('en-US')} moments in a car with a collision detector.

A **chain**: an obstacle triggers the detector, and the detector triggers the alert.

$$\text{obstacle} \rightarrow \text{detector} \rightarrow \text{alert}$$

Obstacle and alert are correlated ($r = ${f2(c.chain.raw.r)}$). Among moments with the same detector reading, the correlation is $${f2(c.chain.given.r)}$: the alert sees the road only through the detector.

A **fork**: a llama walks onto the road. The detector reacts, and so does the driver's stress.

$$\text{detector} \leftarrow \text{llama} \rightarrow \text{stress}$$

Detector and stress are correlated ($r = ${f2(c.fork.raw.r)}$), although neither causes the other. Among moments with the same llama, what do you expect?`,
      options: [
        { text: 'About zero', correct: true, why: md`The llama is all the two have in common. With it held fixed, what remains in each is its own separate noise.` },
        { text: 'About the same as before', why: md`That would need a link between detector and stress that does not pass through the llama. The fork has none.` },
        { text: 'Clearly negative, as among the funded proposals', misconception: 'collider-as-confounder', why: md`The llama is a common cause, not a common effect. Holding a common cause fixed removes the shared part. It does not make the two effects trade off.` },
      ],
      reveal: c => md`
Given the llama, the correlation of detector and stress is $${f2(c.fork.given.r)}$ (a correlation "given" a third variable is a **partial correlation**: the correlation left after the third variable's linear contribution is removed from both).

So a chain and a fork behave alike: the ends are associated, and conditioning on the middle variable removes the association. This is the common cause from the lesson on spurious association and the mediator from the lesson on post-treatment bias. The collider does the reverse.`,
    },
    {
      kind: 'read', phase: 'name',
      title: 'Compare the paths before and after conditioning',
      body: c => md`
Call what conditioning on the middle variable does the **fingerprint** of a structure. The figure shows it in the simulated car data (the collider there is llama → detector ← sun glare).

- **Chain** $A \rightarrow B \rightarrow C$ and **fork** $A \leftarrow B \rightarrow C$: ends [[b:associated]], and [[a:independent given the middle]].
- **Collider** $A \rightarrow B \leftarrow C$: ends [[b:independent]], and [[a:associated given the middle]].

`,
      widget: c => ({
        type: 'fnplot',
        params: {
          height: 250, directLabels: false, margin: { left: 80 },
          view: () => {
            const rows = [c.chain, c.fork, c.collider];
            return {
              x: [-1, 1], y: [-0.6, 2.6], xLabel: 'correlation between the two end variables', yCats: ['collider', 'fork', 'chain'],
              points: [
                { xs: rows.map(r => r.raw.r), ys: [2.14, 1.14, 0.14], color: 1, r: 6, label: 'nothing held fixed' },
                { xs: rows.map(r => r.given.r), ys: [1.86, 0.86, -0.14], color: 0, r: 6, label: 'middle variable held fixed' },
              ],
              vlines: [{ x: 0, dash: true }],
            };
          },
        },
      }),
    },
    {
      kind: 'read', phase: 'name',
      title: 'Which arrows remain undecided?',
      body: c => md`The chain, the reversed chain $A \leftarrow B \leftarrow C$ and the fork share one fingerprint, so no independence found in data can tell them apart. Graphs that imply exactly the same independencies are **Markov equivalent**.

The test: two diagrams are Markov equivalent exactly when they have the same **skeleton** (the connections, ignoring arrowheads) and the same **v-structures**: colliders whose two parents are not joined to each other (also called **immoralities**). If the parents are joined, the collider leaves no fingerprint: a triangle of three joined variables implies ${c.triangleImplied} independencies, however its arrows point.`,
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example: a collider made of arithmetic',
      body: c => md`
$A$ and $C$ are two independent draws, each ${Array.from({ length: c.ex.faces }, (_, i) => i + 1).join(', ').replace(/, (\d)$/, ' or $1')} with equal chance, and $B = A + C$, so $A \rightarrow B \leftarrow C$. Find the correlation of $A$ and $C$ overall, and among the cases with $B = ${c.ex.total}$.`,
      lines: [
        c => md`Overall there are ${c.ex.nAll} equally likely combinations of $(A, C)$. Every value of $C$ goes with every value of $A$ equally often, so the correlation is exactly ${f2(c.ex.corAll, 0)}.`,
        c => md`Condition on the collider: keep only the combinations with $A + C = ${c.ex.total}$. They are ${c.ex.kept.map(p => `$(${p[0]}, ${p[1]})$`).join(', ')}: ${c.ex.kept.length} of the ${c.ex.nAll}.`,
        md`Within this slice, every step up in $A$ is a step down in $C$. The points lie on one falling straight line.`,
        c => md`So the correlation of $A$ and $C$ given $B = ${c.ex.total}$ is exactly $${f2(c.ex.corKept, 0)}$. The funded proposals are a noisier version of the same slice: a band along the bar instead of a line.`,
      ],
      ask: md`$A$ and $C$ were drawn independently. Why are they perfectly related among the cases with the same $B$?`,
      options: [
        { text: 'Fixing the sum leaves only combinations in which a larger A is paired with a smaller C; nothing about how A or C is drawn has changed', correct: true, why: md`Conditioning chooses which cases you look at. The trade-off is a property of the chosen set, like the levels in two glasses when a fixed amount of water is shared between them.` },
        { text: 'Conditioning on B reveals a hidden common cause of A and C', misconception: 'collider-as-confounder', why: md`There is none: the two draws are independent by construction. $B$ is a common effect, and the association exists only inside its slices.` },
        { text: 'Knowing B changes the value of A, which then changes C', misconception: 'arrow-is-association', why: md`Nothing changes any value. The arrows run from $A$ and $C$ into $B$, and looking at $B$ afterwards moves neither.` },
      ],
    },
    {
      kind: 'numeric', phase: 'practice', id: 'sum-slice-correlation', support: true,
      title: 'Your turn, with the cases listed',
      body: c => md`
Two fair six-sided dice are rolled: $A$ and $C$. Their total is $B = A + C$, so $A \rightarrow B \leftarrow C$. Over all ${c.dice.nAll} combinations the correlation of $A$ and $C$ is ${f2(c.dice.corAll, 0)}.

Now keep only the rolls with $B = ${c.dice.total}$:

${c.dice.kept.map(p => `$(${p[0]}, ${p[1]})$`).join(', ')}

What is the correlation of $A$ and $C$ among these rolls?`,
      answer: c => ({ value: c.dice.corKept, tol: 0.011 }),
      digits: 0,
      hints: [md`Plot the six pairs in your head: do they scatter, or do they lie on one straight line?`, md`Points on one falling straight line have the most negative correlation there is.`],
      feedback: {
        right: c => md`$${f2(c.dice.corKept, 0)}$. Each step up in $A$ is exactly one step down in $C$, so the six rolls lie on one falling line. Two independent dice are perfectly related once their total is held fixed.`,
        wrong: c => md`Within the slice, $C = ${c.dice.total} - A$ exactly: a falling straight line, so the correlation is $${f2(c.dice.corKept, 0)}$.`,
      },
    },
    {
      kind: 'table', phase: 'practice', id: 'fingerprint-table',
      title: 'The three fingerprints',
      body: md`
For each structure, say whether the two end variables $A$ and $C$ are associated. Enter **1** for associated and **0** for independent.

- Chain: $A \rightarrow B \rightarrow C$
- Fork: $A \leftarrow B \rightarrow C$
- Collider: $A \rightarrow B \leftarrow C$`,
      rows: ['chain', 'fork', 'collider'],
      cols: ['nothing conditioned on', 'conditioned on B'],
      cells: c => c.fingerprints.map(row => row.map(v => ({ value: v, tol: 0 }))),
      hints: [md`A common cause and a mediator behave alike. A common effect does the reverse.`, md`Chain and fork: 1 then 0.`],
      feedback: {
        right: md`Chain and fork: associated, then independent given the middle. Collider: independent, then associated given the middle. Two rows are identical, and that is why data alone cannot always orient arrows.`,
        wrong: md`In a chain or fork the association runs through $B$, so fixing $B$ removes it. In a collider there is no association until $B$ is fixed.`,
      },
    },
    {
      kind: 'interact', phase: 'practice', id: 'redraw-chain-equivalent',
      title: 'Same data, different arrows',
      body: md`
Here is the chain $A \rightarrow B \rightarrow C$. **Redraw it as a different graph that implies exactly the same independencies.**

To turn an arrow around, click its head and then its tail (for $A \rightarrow B$: click $B$, then $A$). The readout tells you where you stand.`,
      widget: c => ({
        type: 'dag',
        params: {
          graph: 'A -> B -> C', pos: { A: [0.1, 0.5], B: [0.5, 0.5], C: [0.9, 0.5] }, height: 170, mode: 'edit',
          out: (st, info) => c.judge(info.original.edges),
          readout: (st, info) => {
            const j = c.judge(info.original.edges);
            if (j.unchanged) return md`This is the original chain.`;
            if (!j.sameSkeleton) return md`The connections changed. Keep exactly $A - B$ and $B - C$, and change only directions.`;
            return j.equiv ? md`Different arrows, **same independencies** as the chain: ends associated, independent given $B$.` : md`**Different independencies**: $B$ is now a collider, so $A$ and $C$ are independent until you condition on $B$.`;
          },
        },
      }),
      check: (c, w) => {
        if (w.unchanged) return { ok: false, msg: md`This is still the original chain. Turn at least one arrow around.` };
        if (!w.sameSkeleton) return { ok: false, msg: md`Keep the same two connections, $A - B$ and $B - C$. Press Reset and change only the direction of an arrow.` };
        if (!w.equiv) return { ok: false, msg: md`Both arrows now point into $B$. That is a collider, and it has the reverse fingerprint: data could tell this graph from the chain.` };
        return true;
      },
      solution: () => ({ edges: [['B', 'A'], ['B', 'C']] }),
      wrongExample: () => ({ edges: [['A', 'B'], ['C', 'B']] }),
      hints: [md`Which other three-variable structure has the same fingerprint as the chain?`, md`Turn $A \rightarrow B$ around to get the fork $A \leftarrow B \rightarrow C$.`],
      feedback: {
        right: c => md`Same skeleton, no v-structure in either graph: Markov equivalent. The chain's **Markov equivalence class** has ${c.chainClassSize} members, the two chains and the fork. The collider $A \rightarrow B \leftarrow C$ is alone in its class (${c.colliderClassSize} member), which is why a v-structure is the one arrangement whose arrows data can orient.`,
        wrong: md`Not yet. Read the line under the diagram.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'orientable-arrow',
      title: 'What can be oriented',
      body: md`
A graph with four variables and three arrows: $W \rightarrow A$, $A \rightarrow B$ and $C \rightarrow B$. It has one v-structure, $A \rightarrow B \leftarrow C$.

Exactly one of the three arrows can be turned around without changing any implied independence. Which one?`,
      widget: () => ({ type: 'dag', params: { graph: 'W -> A -> B <- C', pos: { W: [0.08, 0.15], A: [0.36, 0.15], B: [0.64, 0.85], C: [0.92, 0.15] }, height: 210, mode: 'view' } }),
      options: c => {
        const why = {
          'W>A': md`Reversed, it gives $W \leftarrow A \rightarrow B \leftarrow C$: the same skeleton and the same single v-structure at $B$. No independence test can choose between the two directions. A picture of the whole class keeps the arrows that all ${c.class4Size} members share and draws the rest as plain lines, here $W - A \rightarrow B \leftarrow C$. That picture is called the **CPDAG** of the class.`,
          'A>B': md`Reversing it removes the v-structure at $B$ and makes a new one at $A$ ($W \rightarrow A \leftarrow B$). The implied independencies change, so data can tell.`,
          'C>B': md`Reversing it removes the v-structure at $B$: $A \rightarrow B \rightarrow C$ is a chain. The implied independencies change, so data can tell.`,
        };
        return [1, 0, 2].map(i => c.reversible[i]).map(e => ({ text: `${e.from} → ${e.to}`, correct: e.ok, why: why[`${e.from}>${e.to}`], ...(e.ok ? {} : { misconception: 'graph-from-data-unique' }) }));
      },
      hints: [md`For each arrow, turn it around in your head and ask: is the skeleton the same, and are the v-structures the same?`],
    },
    {
      kind: 'choice', phase: 'transfer', id: 'age-happiness-marriage',
      title: 'Should marital status enter the regression?',
      body: c => md`
A **simulated** society of ${c.nAdults} adults aged 18 to 65, built with these rules:

- Happiness is fixed at birth and **never changes with age**.
- Each year an unmarried adult may marry, and happier people are more likely to.
- Marriage is permanent.

${pct(c.marriedShare, 0)} of the adults are married.

You regress happiness on age (rescaled so that 0 is age 18 and 1 is age 65) and, to be careful, you add marital status as a control. What slope do you get for age?`,
      options: [
        { text: 'Clearly negative: within each marital status, older people are less happy', correct: true, why: c => md`
Marital status is a collider of age and happiness, and the regression conditions on it. The slope is **${f2(c.hM.b)}** (95% interval ${f2(c.hM.lo)} to ${f2(c.hM.hi)}). Without marital status it is ${f2(c.hNo.b)} (${f2(c.hNo.lo)} to ${f2(c.hNo.hi)}), which is consistent with the truth: no effect of age.

Among the married, the young ones are the very happy early marriers (average happiness ${f2(c.youngMarried)} at ages 18 to 30), and more ordinary people join them over the years (${f2(c.oldMarried)} at ages 54 to 65). Among the single, the happiest keep leaving (${f2(c.youngSingle)} down to ${f2(c.oldSingle)}). Both trends describe the groups correctly. Neither is age changing anyone's happiness.` },
        { text: 'About zero, because age does not affect happiness', misconception: 'control-for-everything', why: md`That is the truth about this society, and the regression without marital status recovers it. Adding the control breaks it: a control is not harmless just because it is related to the outcome.` },
        { text: 'Clearly positive, because older people are more often married and married people are happier', misconception: 'collider-as-confounder', why: md`That describes the two arrows into marriage. But the regression compares people of the *same* marital status, and within each status the pattern runs the other way.` },
      ],
      hints: [md`Which variable has two arrows pointing into it, and what does adding it to a regression do to its two parents?`],
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-three-structures',
      title: 'From memory',
      body: md`Without looking back: name the three ways three variables can be arranged in a row, and say for each what conditioning on the middle variable does. Then say which of them data alone cannot tell apart, and why.`,
      model: md`
A chain $A \rightarrow B \rightarrow C$ and a fork $A \leftarrow B \rightarrow C$: the ends are associated, and conditioning on the middle makes them independent. A collider $A \rightarrow B \leftarrow C$: the ends are independent, and conditioning on the middle (or selecting a sample on it) makes them associated.

Chains and forks imply the same independencies, so they are Markov equivalent and data alone cannot choose between them. Two graphs are Markov equivalent when they share the skeleton and the v-structures (colliders with unjoined parents), so a v-structure is what lets data orient arrows.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: c => md`
- **Chain** $A \rightarrow B \rightarrow C$ and **fork** $A \leftarrow B \rightarrow C$: ends associated, independent given the middle.
- **Collider** $A \rightarrow B \leftarrow C$: ends independent, associated given the middle. Among the top 10% of the proposals, two independent scores had a correlation of ${f2(c.top10.cor)}.
- Conditioning includes selecting a sample, stratifying, and adding a predictor to a regression. A regression gives no warning: the slope of ${f2(c.hM.b)} for age came with a narrow interval.
- Graphs with the same skeleton and the same v-structures are **Markov equivalent**: no independence in observational data separates them. Chain and fork are equivalent, and a collider with unjoined parents stands alone.
- The simulations agree with the fingerprints, but a correlation near zero in a sample only says "not detected".

Next: the same three rules applied to whole paths through a larger diagram, as d-separation.`,
    },
  ],
};
