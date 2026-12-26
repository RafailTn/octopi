import { md, fmt } from '../../../app/runtime/md.js';

const tex = edges => edges.map(([a, b]) => `${a} \\rightarrow ${b}`).join(',\\; ');
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const big = n => n.toLocaleString('en-GB');

export default {
  id: 'c24-discovery-assumptions',
  title: 'Discovery: assumptions and metrics',
  track: 'causal',
  minutes: 13,
  question: 'An algorithm hands you a causal graph it learned from data. What is the best it could possibly have done, what did it have to assume, and how do you score what it returned?',
  summary: 'Say what causal discovery can recover at best and under which assumptions, and score a learned graph with structural Hamming distance, precision and recall.',
  prereqs: ['c07-assumptions-graph', 'c08-chains-forks-colliders', 'c23-where-graphs-come-from'],
  sources: [
    { book: 'molak', chapter: 13 },
    { note: '13 - Causal Discovery - From Assumptions to Applications' },
  ],
  misconceptions: {
    'more-data-orients-all': 'Expecting enough data to fix the direction of every arrow',
    'reversed-counts-as-found': 'Counting an arrow drawn the wrong way round as a correct arrow',
    'precision-is-recall': 'Confusing the share of drawn arrows that are right with the share of true arrows that were found',
    'metrics-without-truth': 'Expecting structure metrics to be computable on real data with no known graph',
    'benchmark-transfers': 'Taking a good benchmark score as proof that the graph learned from real data is right',
    'algorithm-flags-hidden': 'Expecting a method that assumes sufficiency to warn about a hidden common cause',
    'score-dag-not-class': 'Scoring an equivalence class against the true DAG and blaming the method for what data cannot tell',
  },

  setup({ E }) {
    const D = E.dag;
    // --- Faithfulness broken by cancelling paths: X -> Y directly (+0.6) and through M (1 * -0.6).
    const cancel = E.scm.linearScm({ M: { X: 1 }, Y: { X: 0.6, M: -0.6 } }, { order: ['X', 'M', 'Y'] });
    const nC = 2000;
    const dc = cancel.simulate(nC, 'c24-cancel');
    const fz = E.causal.fisherZ(dc.X, dc.Y), fzM = E.causal.fisherZ(dc.X, dc.Y, [dc.M]);
    const pcCancel = D.pc(['X', 'M', 'Y'], E.causal.ciTest(dc, 0.01));
    const faith = {
      n: nC, total: cancel.totalEffect('X', 'Y'), r: fz.r, p: fz.p, rGivenM: fzM.r, pGivenM: fzM.p,
      keepsXY: pcCancel.skeleton.some(e => e.join() === 'X,Y'), skeleton: pcCancel.skeleton,
    };

    // --- Sufficiency broken: U causes X and Y, and U is not in the data. X does not cause Y.
    const hidden = E.scm.linearScm({ X: { U: 1 }, Y: { U: 1 } }, { order: ['U', 'X', 'Y'] });
    const dh = hidden.simulate(nC, 'c24-hidden');
    const fh = E.causal.fisherZ(dh.X, dh.Y);
    const pcHidden = D.pc(['X', 'Y'], E.causal.ciTest({ X: dh.X, Y: dh.Y }, 0.01));
    const suff = { n: nC, r: fh.r, p: fh.p, effect: hidden.totalEffect('X', 'Y'), edge: pcHidden.skeleton.length === 1 };

    // --- The graph to recover, and what an ideal method can return.
    const truth = D.parse('A -> B; A -> C; B -> D; C -> D; D -> E');
    const pos = { A: [0.5, 0.0], B: [0.12, 0.42], C: [0.88, 0.42], D: [0.5, 0.62], E: [0.5, 1.0] };
    const cp = D.cpdag(truth);
    const cls = D.equivalenceClass(truth);
    const ideal = D.pc(truth.nodes, D.oracle(truth));               // PC with perfect independence answers
    const flip = (edges, k) => edges.map((e, i) => (i === k ? [e[1], e[0]] : e));
    const flipEquivalent = truth.edges.map((e, k) => { const g = { nodes: truth.nodes, edges: flip(truth.edges, k) }; return D.isAcyclic(g) && D.markovEquivalent(g, truth); });
    const bothFlipped = { nodes: truth.nodes, edges: flip(flip(truth.edges, 0), 1) };

    // --- Scoring a learned graph against the truth.
    const key = e => e.join('>');
    const score = edges => {
      const T = new Set(truth.edges.map(key)), L = new Set(edges.map(key));
      const pair = e => e.slice().sort().join('|');
      const Tp = new Set(truth.edges.map(pair)), Lp = new Set(edges.map(pair));
      const tp = edges.filter(e => T.has(key(e))).length;
      const reversed = edges.filter(e => !T.has(key(e)) && T.has(key([e[1], e[0]]))).length;
      const extra = edges.filter(e => !Tp.has(pair(e))).length;
      const missing = truth.edges.filter(e => !Lp.has(pair(e))).length;
      const g = { nodes: truth.nodes, edges };
      const acyclic = D.isAcyclic(g);
      void L;
      return {
        tp, reversed, extra, missing, nLearned: edges.length, acyclic,
        shd: D.shd(g, truth),
        shdClass: acyclic ? D.shd(D.cpdag(g), cp) : null,
        precision: edges.length ? tp / edges.length : 0,
        recall: tp / truth.edges.length,
      };
    };
    // Worked example: a learned graph with every kind of error.
    const learned = [['A', 'B'], ['C', 'A'], ['B', 'D'], ['A', 'D']];
    const sLearned = score(learned);
    // Practice: a second learned graph.
    const learned2 = [['A', 'B'], ['A', 'C'], ['D', 'B'], ['C', 'D'], ['D', 'E'], ['B', 'C']];
    const sLearned2 = score(learned2);
    // A cautious edit of the first learned graph: only its correct arrows.
    const learnedKeys = new Set(learned.map(key));
    const onlyRemoved = edges => edges.every(e => learnedKeys.has(key(e)));
    const cautious = learned.filter(e => truth.edges.some(t => key(t) === key(e)));
    const equivExample = [['B', 'A'], ['A', 'C'], ['B', 'D'], ['C', 'D'], ['D', 'E']];
    const nonEquivExample = [['A', 'B'], ['A', 'C'], ['B', 'D'], ['C', 'D'], ['E', 'D']];

    return {
      faith, suff, truth, pos, cp, classSize: cls.length, flipEquivalent, bothFlippedEquivalent: D.markovEquivalent(bothFlipped, truth),
      idealShd: D.shd(ideal, cp), idealDagShd: D.shd(ideal, truth),
      score, learned, sLearned, learned2, sLearned2, onlyRemoved, cautious, sCautious: score(cautious),
      equivExample, sEquiv: score(equivExample), nonEquivExample, sNonEquiv: score(nonEquivExample), sTruth: score(truth.edges),
    };
  },

  claims: [
    c => Math.abs(c.faith.total) < 1e-12,                                         // the two paths cancel exactly
    c => Math.abs(c.faith.r) < 0.05 && c.faith.p > 0.05,                          // so X and Y look independent
    c => Math.abs(c.faith.rGivenM) > 0.3 && c.faith.pGivenM < 1e-6,               // although X is a direct cause of Y
    c => c.faith.keepsXY === false && c.faith.skeleton.length === 2,              // PC drops the true edge X - Y
    c => c.suff.effect === 0 && c.suff.r > 0.4 && c.suff.p < 1e-6 && c.suff.edge, // hidden cause: a false X - Y edge
    c => c.cp.directed.length === 3 && c.cp.undirected.length === 2,
    c => c.cp.undirected.map(e => e.join('')).sort().join() === 'AB,AC',
    c => c.classSize === 3,
    c => c.flipEquivalent.join() === 'true,true,false,false,false' && c.bothFlippedEquivalent === false,
    c => c.idealShd === 0 && c.idealDagShd === 2,                                 // perfect tests recover the class, not the DAG
    c => c.sLearned.shd === 4 && c.sLearned.missing === 2 && c.sLearned.extra === 1 && c.sLearned.reversed === 1,
    c => c.sLearned.shd === c.sLearned.missing + c.sLearned.extra + c.sLearned.reversed,
    c => c.sLearned.tp === 2 && c.sLearned.precision === 0.5 && c.sLearned.recall === 0.4,
    c => c.sLearned2.tp === 4 && c.sLearned2.reversed === 1 && c.sLearned2.extra === 1 && c.sLearned2.missing === 0 && c.sLearned2.shd === 2,
    c => Math.abs(c.sLearned2.precision - 4 / 6) < 1e-12 && c.sLearned2.recall === 0.8,
    c => c.cautious.length === 2 && c.onlyRemoved(c.cautious) && c.sCautious.precision === 1 && c.sCautious.recall === 0.4 && c.sCautious.shd === 3,
    c => c.sTruth.shd === 0 && c.sTruth.shdClass === 0 && c.sTruth.precision === 1 && c.sTruth.recall === 1,
    c => c.sEquiv.shd === 1 && c.sEquiv.shdClass === 0,                           // an equivalent graph: wrong DAG, right class
    c => c.sNonEquiv.shd === 1 && c.sNonEquiv.shdClass > 0,
  ],

  steps: [
    {
      kind: 'read', phase: 'hook',
      title: 'From data back to a graph',
      body: c => md`
**Causal discovery** runs the usual logic backwards. Until now you drew a graph and asked what it implies about data. Discovery starts from data and asks which graph could have produced them.

To judge a discovery method you need a case where the answer is known. So take a simulated system of five variables whose true graph you built yourself:

$$${tex(c.truth.edges)}$$

A method is given data from this system and nothing else. Before scoring any real method, ask what a **perfect** one could return.`,
    },
    {
      kind: 'predict', phase: 'hook',
      title: 'The best possible answer',
      body: c => md`
The true graph has five arrows: $${tex(c.truth.edges)}$. Suppose every assumption of the method holds and the data are unlimited, so every question "are these two variables independent given those?" is answered correctly.

Which arrows could still be drawn the other way round without changing any independence the data can show?`,
      widget: c => ({ type: 'dag', params: { graph: c.truth, pos: c.pos, height: 320, mode: 'view' } }),
      options: [
        { text: 'A → B or A → C, one at a time', correct: true, why: md`Reversing either one creates no new collider and destroys none.` },
        { text: 'None: unlimited data fix every arrow', misconception: 'more-data-orients-all', why: md`More data sharpen the independence tests. They do not add information the independencies never contained.` },
        { text: 'Any of the five', misconception: 'graph-from-data-unique', why: md`Reversing $B \rightarrow D$, $C \rightarrow D$ or $D \rightarrow E$ changes which triples are colliders, and colliders leave a mark on the data.` },
      ],
      reveal: md`Next you will edit the true graph and see which changes the data could detect.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'Wrong graph, same data',
      body: c => md`
The diagram starts at the true graph, $${tex(c.truth.edges)}$.

To reverse an arrow, click its head and then its tail. The readout says how many arrows differ from the true graph, and whether your graph implies the **same independencies** as the truth (the same Markov equivalence class).`,
      widget: c => ({
        type: 'dag',
        params: {
          graph: c.truth, pos: c.pos, height: 320, mode: 'edit',
          out: (st, info) => c.score(info.original.edges),
          readout: (st, info) => {
            const s = c.score(info.original.edges);
            if (!s.acyclic) return md`This graph has a cycle. Press Reset.`;
            return md`Arrows that differ from the true graph: **${s.shd}**. Same independencies as the truth: **${s.shdClass === 0 ? 'yes' : 'no'}**${s.shdClass === 0 ? (s.shd ? ', so no data could tell this graph from the true one.' : '.') : ', so data could tell the two apart.'}`;
          },
        },
      }),
      goal: 'Make a graph that differs from the true one but implies the same independencies.',
      done: (c, w) => w.shd > 0 && w.shdClass === 0,
      solution: c => ({ edges: c.equivExample.map(e => e.slice()) }),
      feedback: {
        right: c => md`
Reversing $A \rightarrow B$ or $A \rightarrow C$ leaves the independencies alone. Reversing both makes $A$ a collider, and reversing any of the other three changes the collider at $D$: the data would show it.

So **${c.classSize} graphs** share the truth's independencies, and no method that reads independencies can pick the true one among them.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'The ceiling, and what it rests on',
      body: c => md`
From observational data, the best a method that reads independencies can return is the **Markov equivalence class** of the truth, drawn as a **CPDAG**. Here it has [[a:${c.cp.directed.length} directed edges]], which every graph in the class shares, and [[b:${c.cp.undirected.length} undirected edges]] ($A - B$ and $A - C$), which the data cannot orient. The PC algorithm given perfect test answers returns exactly this.

Even that ceiling holds only under the assumptions that link graphs to data: Markov, **faithfulness**, **causal sufficiency** and **minimality**. Minimality (taught for graphs in the assumptions lesson) says the graph has no arrow that could be removed while still fitting the distribution, and it is what lets a method prefer the sparsest graph that explains the data. When one of these fails, the output is wrong, not just incomplete. Two simulated cases, ${big(c.faith.n)} rows each:

- $X$ causes $Y$ by two paths that cancel. Their correlation is ${fmt(c.faith.r, 2)}, and PC **drops the true edge**.
- A hidden $U$ drives $X$ and $Y$, and $X$ has no effect on $Y$. Their correlation is ${fmt(c.suff.r, 2)}, and PC **draws a false edge**.`,
    },
    {
      kind: 'read', phase: 'name',
      title: 'Three numbers for a learned graph',
      body: md`
Compare a learned graph with the true one, edge by edge. Each learned arrow is [[a:correct]] (same link, same direction), **reversed** (same link, wrong direction) or **extra** (no such link in the truth). Each true link with no learned arrow is **missing**.

The **structural Hamming distance** counts the mistakes:

$$\text{SHD} = \text{missing} + \text{extra} + \text{reversed}$$

**Precision** and **recall** say which kind of mistake dominates:

$$\text{precision} = \frac{\qa{\text{correct arrows}}}{\qb{\text{arrows drawn}}} \qquad \text{recall} = \frac{\qa{\text{correct arrows}}}{\qc{\text{true arrows}}}$$

Low precision means invented or misdirected arrows among the [[b:arrows drawn]]. Low recall means many of the [[c:true arrows]] were not found. Conventions differ between libraries (some charge 2 for a reversal), so check which one a benchmark uses. Note also what the truth is: this lesson scores a method against the true CPDAG, while the book's gCastle numbers score against the true DAG, so a method that stops at the class pays for edges no method could orient.`,
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example: score a learned graph',
      body: c => md`
True graph: $${tex(c.truth.edges)}$.

A method returns: $${tex(c.learned)}$.

Find its SHD, precision and recall.`,
      lines: [
        c => md`Go through the ${c.sLearned.nLearned} learned arrows. $A \rightarrow B$ and $B \rightarrow D$ are in the truth with the same direction: **${c.sLearned.tp} correct**.`,
        c => md`$C \rightarrow A$: the truth has $A \rightarrow C$. **${c.sLearned.reversed} reversed.** $A \rightarrow D$: the truth has no link between $A$ and $D$. **${c.sLearned.extra} extra.**`,
        c => md`Go through the true links. Nothing was drawn between $C$ and $D$, nor between $D$ and $E$: **${c.sLearned.missing} missing**.`,
        c => md`SHD $= ${c.sLearned.missing} + ${c.sLearned.extra} + ${c.sLearned.reversed} = ${c.sLearned.shd}$.`,
        c => md`Precision $= ${c.sLearned.tp} / ${c.sLearned.nLearned} = ${fmt(c.sLearned.precision, 2)}$. Recall $= ${c.sLearned.tp} / ${c.truth.edges.length} = ${fmt(c.sLearned.recall, 2)}$.`,
      ],
      ask: md`The link between $A$ and $C$ is real, and the method found it. Why does $C \rightarrow A$ still count against precision here?`,
      options: [
        { text: 'An arrow is a claim about which variable causes which, and this claim is false: acting on C would not move A', correct: true, why: md`A causal graph is used to predict interventions. A reversed arrow predicts the wrong ones, so it is counted as a wrong arrow, and it adds 1 to the SHD.` },
        { text: 'It should not: finding the link is what matters, the direction is a detail', misconception: 'reversed-counts-as-found', why: md`The direction is the causal content. A graph with every link right and every arrow reversed would recommend exactly the wrong interventions.` },
        { text: 'Because precision is the share of true arrows that were found', misconception: 'precision-is-recall', why: md`That is recall. Precision divides by the arrows the method drew.` },
      ],
    },
    {
      kind: 'table', phase: 'practice', id: 'score-second-graph', support: true,
      title: 'Your turn, with the recipe',
      body: c => md`
True graph: $${tex(c.truth.edges)}$.

Learned graph: $${tex(c.learned2)}$.

A learned arrow is **correct** if the truth has the same arrow in the same direction.

$$\text{SHD} = \text{missing} + \text{extra} + \text{reversed}, \quad \text{precision} = \frac{\text{correct}}{\text{drawn}}, \quad \text{recall} = \frac{\text{correct}}{\text{true}}$$

Fill in the row.`,
      rows: ['learned graph'],
      cols: ['correct arrows', 'SHD', 'precision', 'recall'],
      cells: c => [[{ value: c.sLearned2.tp, tol: 0 }, { value: c.sLearned2.shd, tol: 0 }, { value: c.sLearned2.precision, tol: 0.006 }, { value: c.sLearned2.recall, tol: 0.006 }]],
      hints: [
        md`Sort the six learned arrows into correct, reversed and extra. Then check whether any true link has no learned arrow at all.`,
        c => md`${c.sLearned2.tp} learned arrows are correct, ${c.sLearned2.reversed} is reversed ($D \rightarrow B$) and ${c.sLearned2.extra} is extra ($B \rightarrow C$). No true link is missing.`,
      ],
      feedback: {
        right: c => md`${c.sLearned2.tp} of ${c.sLearned2.nLearned} learned arrows are correct: precision ${fmt(c.sLearned2.precision, 2)}. They cover ${c.sLearned2.tp} of the ${c.truth.edges.length} true arrows: recall ${fmt(c.sLearned2.recall, 2)}. One reversed arrow ($D \rightarrow B$) and one extra ($B \rightarrow C$) give SHD ${c.sLearned2.shd}.`,
        wrong: c => md`Correct: $A \rightarrow B$, $A \rightarrow C$, $C \rightarrow D$, $D \rightarrow E$. Reversed: $D \rightarrow B$. Extra: $B \rightarrow C$. Missing: none. The learned graph has ${c.sLearned2.nLearned} arrows and the truth has ${c.truth.edges.length}.`,
      },
    },
    {
      kind: 'interact', phase: 'practice', id: 'cautious-precision',
      title: 'Buy precision by deleting',
      body: c => md`
True graph: $${tex(c.truth.edges)}$.

The diagram shows a learned graph, $${tex(c.learned)}$: precision ${fmt(c.sLearned.precision, 2)}, recall ${fmt(c.sLearned.recall, 2)}, SHD ${c.sLearned.shd}.

A cautious method draws only the arrows it is sure of. **Delete arrows, without adding or reversing any, until precision is 1.** To delete an arrow, click its tail and then its head.`,
      widget: c => ({
        type: 'dag',
        params: {
          graph: { nodes: c.truth.nodes, edges: c.learned }, pos: c.pos, height: 320, mode: 'edit',
          out: (st, info) => ({ ...c.score(info.original.edges), onlyRemoved: c.onlyRemoved(info.original.edges) }),
          readout: (st, info) => { const s = c.score(info.original.edges); return md`${plural(s.nLearned, 'arrow')} drawn, ${s.tp} correct. Precision **${fmt(s.precision, 2)}**, recall **${fmt(s.recall, 2)}**, SHD **${s.shd}** (${s.missing} missing, ${s.extra} extra, ${s.reversed} reversed).`; },
        },
      }),
      check: (c, w) => {
        if (!w.onlyRemoved) return { ok: false, msg: md`Your graph has an arrow the method did not draw. Press Reset and only delete.` };
        if (w.nLearned === 0) return { ok: false, msg: md`With no arrows left there is nothing to be precise about. Keep the correct ones.` };
        if (w.precision < 1) return { ok: false, msg: md`Precision is ${fmt(w.precision, 2)}: ${plural(w.nLearned - w.tp, 'drawn arrow')} still not in the true graph with that direction.` };
        return true;
      },
      solution: c => ({ edges: c.cautious.map(e => e.slice()) }),
      hints: [md`Which two learned arrows are not in the true graph as drawn?`, md`Delete $C \rightarrow A$ (reversed in the truth) and $A \rightarrow D$ (no such link).`],
      feedback: {
        right: c => md`
Every arrow left is right: precision 1. Recall is still ${fmt(c.sCautious.recall, 2)}, because deleting found nothing new, and the SHD only fell from ${c.sLearned.shd} to ${c.sCautious.shd}: the deleted reversed arrow is now a missing one.

A method can reach high precision by saying little. That is why precision and recall are reported together, and why one SHD number hides which kind of error was made.`,
        wrong: md`Not yet. Delete the arrows that are wrong, keep the ones that are right.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'hidden-cause-edge',
      title: 'A column that is not in the table',
      body: c => md`
In a simulated system an unmeasured variable $U$ drives both $X$ and $Y$. $X$ has no effect on $Y$ at all.

Your table has only the columns $X$ and $Y$: ${big(c.suff.n)} rows, correlation ${fmt(c.suff.r, 2)}.

A discovery algorithm that assumes causal sufficiency is given this table. What does it report?`,
      options: [
        { text: 'An edge between X and Y', correct: true, why: md`$X$ and $Y$ are dependent and nothing in the table can separate them. Under sufficiency the only explanation left is a direct link. The assumption was false, so the edge is false. PC run on these simulated data reports exactly that edge.` },
        { text: 'No edge, because X does not cause Y', misconception: 'graph-from-data-unique', why: md`The algorithm cannot know that. It sees a strong dependence and has no measured variable that explains it away.` },
        { text: 'A warning that a variable is missing', misconception: 'algorithm-flags-hidden', why: md`A method that assumes sufficiency has no way to express "possibly confounded". Some methods do (FCI, later in this track), at the price of weaker conclusions.` },
      ],
      hints: [md`Sufficiency means the algorithm believes there are no unmeasured common causes. What is then the only way two variables can be dependent with nothing to condition on?`],
    },
    {
      kind: 'choice', phase: 'practice', id: 'family-linear-gaussian',
      title: 'Which family loses its footing?',
      body: md`
Discovery methods fall into four families, and each adds a requirement of its own to the shared assumptions:

- **constraint-based** (PC): independence tests that are reliable at your sample size;
- **score-based** (GES): a score, fit minus complexity, that suits the data;
- **functional** (ANM, LiNGAM): direction read from the shape of relationships and noise;
- **gradient-based** (NOTEARS): a chosen functional form, optimised smoothly.

Your variables are related linearly and all noise is Gaussian. You believe Markov, faithfulness, sufficiency and minimality hold.

Which family loses the specific property it depends on?`,
      options: [
        { text: 'Functional methods such as LiNGAM', correct: true, why: md`They find direction from asymmetries in the noise. With linear relations and Gaussian noise, both directions fit equally well and that asymmetry is absent.` },
        { text: 'Constraint-based methods such as PC', misconception: 'slip', why: md`Linear-Gaussian data are the easy case for PC: partial correlation is then a complete test of conditional independence.` },
        { text: 'Score-based methods such as GES', misconception: 'slip', why: md`A Gaussian score such as BIC is built for exactly this kind of data.` },
      ],
      hints: [md`Which family reads direction from a shape that linear relations with Gaussian noise do not have?`],
    },
    {
      kind: 'choice', phase: 'transfer', id: 'benchmark-to-real',
      title: 'From the benchmark to the hospital',
      body: c => md`
A team benchmarks PC on simulated linear data with a known graph. Scored against the true DAG it gets SHD ${c.idealDagShd}, and the ${c.idealDagShd} "errors" are undirected edges. Scored against the true CPDAG it gets SHD ${c.idealShd}.

They then run PC on real hospital records and write: "PC scored ${c.idealShd} in our benchmark, so the graph it learned from the records is the causal graph."

What is the sound reading?`,
      options: [
        { text: 'The benchmark shows PC reaches the ceiling when its assumptions hold. For the records there is no true graph to score against, and the assumptions may fail there', correct: true, why: md`SHD, precision and recall all need a known answer, which real data do not come with. And a hidden common cause or an unfaithful dependence in the records produces false or missing edges that no benchmark score reveals.` },
        { text: 'Sound: a method with no errors in a benchmark has been shown to recover causal graphs', misconception: 'benchmark-transfers', why: md`It was shown to recover the class of one simulated system built to satisfy its assumptions. The records were not built that way.` },
        { text: 'The benchmark score should have been reported as its distance from the true DAG: PC failed to orient two edges', misconception: 'score-dag-not-class', why: md`Those two edges cannot be oriented from independencies by any method. A method that returns an equivalence class is scored against the true class, where it made no mistake.` },
        { text: 'They should compute the SHD on the hospital records to confirm', misconception: 'metrics-without-truth', why: md`SHD compares the learned graph with the true one. For the records the true graph is exactly what is unknown.` },
      ],
      hints: [md`What is each metric computed from, and does the hospital have it?`],
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-discovery-ceiling',
      title: 'From memory',
      body: md`Without looking back: what is the most that discovery from observational data can return, and under which assumptions? How are SHD, precision and recall computed, and what do all three need?`,
      model: md`
From independencies in observational data, the best possible output is the **Markov equivalence class** of the true graph (a CPDAG), not one graph, and only if Markov, faithfulness, causal sufficiency and minimality hold. Cancelling paths or small samples lose true edges. Hidden common causes create false ones.

**SHD** is the number of missing, extra and reversed edges. **Precision** is correct arrows over arrows drawn, **recall** is correct arrows over true arrows. All three need the true graph, so they belong to simulations and benchmarks, and a class should be scored against the true class.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: c => md`
- Discovery reads regularities in data as statements about a graph. From independencies alone, the best possible output is a **Markov equivalence class**, drawn as a CPDAG: here ${c.cp.directed.length} directed and ${c.cp.undirected.length} undirected edges, standing for ${c.classSize} graphs.
- That holds only under **Markov**, **faithfulness**, **causal sufficiency** and **minimality**. Cancelling paths or small samples lose true edges. Unmeasured common causes create false ones.
- The four families (constraint-based, score-based, functional, gradient-based) each add a requirement of their own.
- **SHD** counts missing, extra and reversed edges. **Precision** and **recall** say which kind of error dominates. The worked graph had SHD ${c.sLearned.shd}, precision ${fmt(c.sLearned.precision, 2)} and recall ${fmt(c.sLearned.recall, 2)}.
- All three need a known truth, so they belong to simulations and benchmarks. Score a CPDAG against the true CPDAG.

Next: the PC algorithm, one independence test at a time.`,
    },
  ],
};
