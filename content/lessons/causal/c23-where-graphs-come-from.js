import { md, fmt } from '../../../app/runtime/md.js';

const list = xs => (xs.length === 0 ? 'nothing' : xs.length === 1 ? xs[0] : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);
const big = n => n.toLocaleString('en-GB');

export default {
  id: 'c23-where-graphs-come-from',
  title: 'Where graphs come from; experiments',
  track: 'causal',
  minutes: 12,
  question: 'Every estimate so far started from a causal graph. Where does the graph come from, and when data cannot tell which way an arrow points, which experiment can?',
  summary: 'Name the three sources of a causal graph, and pick the experiment or the piece of expert knowledge that orients an edge which observational data cannot.',
  prereqs: ['c03-do', 'c08-chains-forks-colliders'],
  sources: [
    { book: 'molak', chapter: 12 },
    { book: 'molak', chapter: 13 },
    { note: '12 - Can I Have a Causal Graph, Please' },
    { note: '13 - Causal Discovery - From Assumptions to Applications' },
  ],
  misconceptions: {
    'any-experiment-orients': 'Expecting any experiment on a system to settle the direction of every arrow',
    'experiment-gives-whole-graph': 'Reading one experiment as revealing the whole causal graph',
    'randomisation-needs-confounders': 'Thinking a randomised experiment still needs the confounders measured',
    'intervention-moves-ancestors': 'Expecting an intervention to change the causes of the variable that was set',
    'knowledge-is-truth': 'Treating expert knowledge as ground truth about the graph',
    'randomisation-is-exact': 'Thinking randomisation balances the groups exactly in every single trial',
    'more-data-fixes-confounding': 'Expecting a larger observational sample to remove confounding',
    'search-is-feasible': 'Underestimating how fast the number of possible graphs grows',
  },

  setup({ E }) {
    const cor = E.summary.cor;
    // --- A confounded world (the book's example): a campaign Z makes product pages brighter (B) and raises sales (S).
    const shop = E.scm.linearScm({ B: { Z: 1 }, S: { B: 0.3, Z: 1.2 } }, { order: ['Z', 'B', 'S'] });
    const truth = shop.totalEffect('B', 'S');
    const nShop = 2000;
    const obs = shop.simulate(nShop, 'c23-obs');
    const rct = shop.simulate(nShop, 'c23-exp', { do: { B: (v, u) => u } });       // brightness set by a coin, not by the campaign
    const fObs = E.fit.simpleRegression(obs.B, obs.S), fRct = E.fit.simpleRegression(rct.B, rct.S);
    const shopFit = {
      obs: fObs.slope, obsLo: fObs.slope - 1.96 * fObs.seSlope,
      rct: fRct.slope, rctLo: fRct.slope - 1.96 * fRct.seSlope, rctHi: fRct.slope + 1.96 * fRct.seSlope,
      corZBobs: cor(obs.Z, obs.B), corZBrct: cor(rct.Z, rct.B),
    };

    // --- Three Markov-equivalent graphs on A, B, C. The hidden truth is the fork.
    const names = ['A', 'B', 'C'];
    const cands = {
      chain: { name: 'chain', label: 'A \\rightarrow B \\rightarrow C', g: E.dag.parse('A -> B -> C'), order: ['A', 'B', 'C'] },
      fork: { name: 'fork', label: 'A \\leftarrow B \\rightarrow C', g: E.dag.parse('B -> A; B -> C'), order: ['B', 'A', 'C'] },
      back: { name: 'reversed chain', label: 'A \\leftarrow B \\leftarrow C', g: E.dag.parse('C -> B -> A'), order: ['C', 'B', 'A'] },
    };
    const keys = Object.keys(cands);
    for (const k of keys) {
      const c = cands[k], coefs = {};
      for (const [a, b] of c.g.edges) (coefs[b] ||= {})[a] = 0.8;
      c.model = E.scm.linearScm(coefs, { order: c.order });
      c.moves = Object.fromEntries(names.map(v => [v, E.dag.descendants(c.g, v).slice().sort()]));   // what the graph predicts will respond to do(v)
    }
    const classSize = E.dag.equivalenceClass(cands.chain.g).length;
    const sameClass = E.dag.markovEquivalent(cands.chain.g, cands.fork.g) && E.dag.markovEquivalent(cands.fork.g, cands.back.g);
    const indep = k => JSON.stringify(E.dag.impliedIndependencies(cands[k].g, { observed: names }));
    const sameIndep = indep('chain') === indep('fork') && indep('fork') === indep('back');

    // Observational data from the true world (the fork).
    const nAbc = 1000;
    const o = cands.fork.model.simulate(nAbc, 'c23-abc');
    const obsAbc = { rAC: cor(o.A, o.C), rAB: cor(o.A, o.B), rBC: cor(o.B, o.C), partial: E.causal.fisherZ(o.A, o.C, [o.B]) };

    // Every experiment (randomise one variable) in every candidate world: does each other variable respond?
    const experiment = (k, v) => {
      const d = cands[k].model.simulate(nAbc, `c23-${k}-do-${v}`, { do: { [v]: (vals, u) => u } });
      return Object.fromEntries(names.filter(n => n !== v).map(n => [n, cor(d[v], d[n])]));
    };
    const sims = {};
    let simsAgree = true;
    for (const k of keys) {
      sims[k] = {};
      for (const v of names) {
        sims[k][v] = experiment(k, v);
        for (const n of names.filter(x => x !== v)) {
          const responds = cands[k].moves[v].includes(n), r = Math.abs(sims[k][v][n]);
          if (responds ? r < 0.3 : r > 0.1) simsAgree = false;
        }
      }
    }
    // How many different predictions do the three candidates make for an experiment on v?
    const distinct = v => new Set(keys.map(k => JSON.stringify(cands[k].moves[v]))).size;
    // Which experiments tell the chain (candidate 1) from the fork (candidate 2)?
    const tellsApart = names.filter(v => JSON.stringify(cands.chain.moves[v]) !== JSON.stringify(cands.fork.moves[v]));
    // After do(A) moves nothing, which of the three survive?
    const surviveA = keys.filter(k => cands[k].moves.A.length === 0);
    // Experiments that give a different prediction for each of the three graphs.
    const fullyIdentifying = names.filter(v => distinct(v) === 3);

    // Expert knowledge as forbidden and required edges, applied to the three candidates.
    const all = Object.values(cands).map(c => c.g);
    const has = (g, a, b) => E.dag.hasEdge(g, a, b);
    const left = ({ forbid = [], require = [] }) => all.filter(g => forbid.every(([a, b]) => !has(g, a, b)) && require.every(([a, b]) => has(g, a, b)));
    const know = {
      forbidCB: left({ forbid: [['C', 'B']] }).length,
      plusRequireBA: left({ forbid: [['C', 'B']], require: [['B', 'A']] }),
      plusForbidAC: left({ forbid: [['C', 'B'], ['A', 'C']] }).length,
      plusForbidBC: left({ forbid: [['C', 'B'], ['B', 'C']] }).length,
    };
    // Knowledge and an experiment together: C -> B forbidden, and do(A) moved nothing.
    const combined = keys.filter(k => !has(cands[k].g, 'C', 'B') && cands[k].moves.A.length === 0);
    const edgeKey = edges => edges.map(e => e.join('>')).sort().join();
    const pairKey = edges => edges.map(e => e.slice().sort().join('-')).sort().join();
    const judge = edges => {
      if (pairKey(edges) !== pairKey(cands.chain.g.edges)) return { ok: false, msg: md`Keep exactly the two links $A - B$ and $B - C$. The observational data fixed those: only the directions are open.` };
      if (edges.some(([a, b]) => a === 'C' && b === 'B')) return { ok: false, msg: md`This graph still has $C \rightarrow B$, which the engineer ruled out. Click $B$ then $C$ to reverse it.` };
      if (edges.some(([a]) => a === 'A')) return { ok: false, msg: md`This graph has an arrow out of $A$, so turning dial $A$ should have moved something. It moved nothing.` };
      return edgeKey(edges) === edgeKey(cands.fork.g.edges);
    };

    // Number of DAGs on n labelled nodes (Robinson's recurrence).
    const choose = (n, k) => { let r = 1; for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i; return Math.round(r); };
    const nDags = [1];
    for (let n = 1; n <= 10; n++) { let t = 0; for (let k = 1; k <= n; k++) t += (k % 2 ? 1 : -1) * choose(n, k) * 2 ** (k * (n - k)) * nDags[n - k]; nDags.push(t); }

    return {
      truth, nShop, shopFit, cands, keys, names, classSize, sameClass, sameIndep, nAbc, obsAbc, sims, simsAgree, distinct, tellsApart, surviveA, fullyIdentifying,
      know, combined, judge, nDags,
      startEdit: cands.back.g.edges.map(e => e.slice()), forkEdges: cands.fork.g.edges.map(e => e.slice()),
    };
  },

  claims: [
    c => Math.abs(c.truth - 0.3) < 1e-12,
    c => c.shopFit.obsLo > c.truth + 0.4,                                        // the observational slope is far too high
    c => c.shopFit.rctLo < c.truth && c.truth < c.shopFit.rctHi,                 // the experiment covers the truth
    c => c.shopFit.corZBobs > 0.6 && Math.abs(c.shopFit.corZBrct) < 0.05,        // randomisation disconnects B from Z
    c => c.classSize === 3 && c.sameClass && c.sameIndep,
    c => c.obsAbc.rAC > 0.3 && c.obsAbc.partial.p > 0.2 && Math.abs(c.obsAbc.partial.r) < 0.05,
    c => c.simsAgree,                                                            // all 9 simulated experiments match the graphs' predictions
    c => JSON.stringify(c.tellsApart) === '["A","B"]',
    c => JSON.stringify(c.surviveA) === '["fork","back"]',
    c => JSON.stringify(c.fullyIdentifying) === '["B"]' && c.distinct('A') === 2 && c.distinct('C') === 2,
    c => c.know.forbidCB === 2 && c.know.plusRequireBA.length === 1 && c.know.plusForbidAC === 2 && c.know.plusForbidBC === 0,
    c => JSON.stringify(c.know.plusRequireBA[0].edges.map(e => e.join('>')).sort()) === '["B>A","B>C"]',   // what is left is the true fork
    c => JSON.stringify(c.combined) === '["fork"]',
    c => c.judge(c.forkEdges) === true && c.judge(c.startEdit) !== true && c.judge(c.cands.chain.g.edges) !== true,
    c => c.nDags[2] === 3 && c.nDags[3] === 25 && c.nDags[4] === 543 && c.nDags[5] === 29281 && Math.abs(c.nDags[10] / 4.175098976430598e18 - 1) < 1e-9,
  ],

  steps: [
    {
      kind: 'read', phase: 'hook',
      title: 'A sealed box with three dials',
      body: c => md`
Every estimator so far started from a causal graph. None asked where the graph came from.

Take a sealed control box with three dials, $A$, $B$ and $C$, that drift by themselves. You log ${big(c.nAbc)} readings (simulated):

- $A$ and $C$ move together: correlation ${fmt(c.obsAbc.rAC, 2)};
- among readings with the same $B$, they do not: partial correlation ${fmt(c.obsAbc.partial.r, 2)}.

Three wirings give exactly this pattern, and they are Markov equivalent, so no amount of logging separates them:

- the chain $${c.cands.chain.label}$
- the fork $${c.cands.fork.label}$
- the reversed chain $${c.cands.back.label}$`,
    },
    {
      kind: 'predict', phase: 'hook',
      title: 'One experiment',
      body: c => md`
A sealed box has three dials. The logged readings fit three wirings equally well: $${c.cands.chain.label}$, $${c.cands.fork.label}$ and $${c.cands.back.label}$.

You are allowed **one experiment**: take one dial, turn it to values chosen by coin flips, and watch the other two.

Which dial is guaranteed to reveal the wiring, whichever of the three is the true one?`,
      options: [
        { text: 'B, the middle dial', correct: true, why: md`Each of the three wirings puts something different downstream of $B$.` },
        { text: 'A, an end dial', why: md`If nothing responds, two wirings are still possible.` },
        { text: 'Any dial: an experiment always settles the wiring', misconception: 'any-experiment-orients', why: md`An experiment only shows what is downstream of the dial you turn. Two wirings can agree about that.` },
        { text: 'None: one experiment cannot separate three wirings', why: md`One well-placed experiment can, if the three wirings predict three different results.` },
      ],
      reveal: md`Next you will run each possible experiment on the diagram and compare what the three wirings predict.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'Try each experiment',
      body: md`
The diagram shows the first candidate, the chain. **Click a dial to randomise it**: the arrows into it are cut, because the coin now decides its value.

Under the diagram you see what each of the three candidate wirings predicts for that experiment, and what the box actually did (a simulated experiment on the hidden true wiring).`,
      widget: c => ({
        type: 'dag',
        params: {
          graph: 'A -> B -> C', pos: { A: [0.08, 0.5], B: [0.5, 0.5], C: [0.92, 0.5] }, height: 150, mode: 'do',
          out: st => ({ distinct: st.intervened.length === 1 ? c.distinct(st.intervened[0]) : 0 }),
          readout: st => {
            if (st.intervened.length === 0) return md`No dial randomised yet.`;
            if (st.intervened.length > 1) return md`One experiment: randomise a single dial. Click a dial again to release it.`;
            const v = st.intervened[0], others = c.names.filter(n => n !== v), r = c.sims.fork[v];
            return md`
**Randomise ${v}.** Predicted to respond: in the chain, **${list(c.cands.chain.moves[v])}**; in the fork, **${list(c.cands.fork.moves[v])}**; in the reversed chain, **${list(c.cands.back.moves[v])}**. That is ${c.distinct(v)} different predictions from 3 candidates.

What the box did: correlation of ${v} with ${others[0]} is ${fmt(r[others[0]], 2)}, with ${others[1]} is ${fmt(r[others[1]], 2)}.`;
          },
        },
      }),
      goal: 'Find the one dial whose randomisation gives a different prediction under each of the three candidates.',
      done: (c, w) => w.intervened.length === 1 && w.distinct === 3,
      solution: () => ({ intervened: ['B'] }),
      feedback: {
        right: c => md`
Randomising $B$ moves ${list(c.cands.chain.moves.B)} in the chain, ${list(c.cands.fork.moves.B)} in the fork and ${list(c.cands.back.moves.B)} in the reversed chain: three wirings, three results.

In the box, both other dials responded (correlations ${fmt(c.sims.fork.B.A, 2)} and ${fmt(c.sims.fork.B.C, 2)}). The true wiring is the **fork**. Randomising $A$ or $C$ gives only two different predictions, so it can leave two candidates standing.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'What an experiment adds to a graph',
      body: md`
A **randomised experiment** sets one variable with a random device. On the graph that is $do()$: every arrow **into** [[a:the variable you set]] is cut, and the rest stays. So afterwards:

$$\text{responds to } do(\qa{V}) \;\Longrightarrow\; \text{is a } \qb{\text{descendant}} \text{ of } \qa{V}$$

Only [[b:descendants]] of [[a:the variable you set]] can respond. Its causes cannot, because their arrows into it were cut.

That is why an experiment orients edges that observation leaves open, and only edges that the candidate graphs disagree about **downstream of** [[a:the variable you set]]. In the box, the middle dial touches both open edges, so setting it orients both.

Each experiment tests one variable. It tells you what is downstream of it, not how the rest of the system is wired.`,
    },
    {
      kind: 'read', phase: 'name',
      title: 'Three sources of a graph',
      body: md`
A causal graph comes from three sources, and real projects mix them.

- **Experiments.** They cut confounding by design. They are costly, sometimes impossible, and give group averages, one tested arrow at a time.
- **Domain knowledge**: what you, your field and the literature believe about the system. It is cheap and often right, and also prone to bias and overconfidence. It is not ground truth.
- **Causal discovery** (also called causal structure learning): algorithms that try to recover the graph from data. It is fast, but rests on assumptions such as no hidden common causes, and from observational data it usually returns an equivalence class, not one graph.

Discovery proposes, knowledge constrains, and a well-chosen experiment settles what is left.`,
    },
    {
      kind: 'predict', phase: 'name', id: 'count-dags',
      title: 'Why not try every graph?',
      body: c => md`
Why not skip experts and experiments, list every possible graph, and let an algorithm pick the best?

With 2 variables there are ${c.nDags[2]} directed acyclic graphs (no arrow, or an arrow either way). With 3 variables there are ${c.nDags[3]}. How many are there with **4** variables?`,
      options: c => [
        { text: `${c.nDags[4]}`, correct: true, why: md`Each extra variable multiplies the count by far more than the one before.` },
        { text: '64', misconception: 'search-is-feasible', why: md`That is $2^6$, the number of ways to switch 6 undirected links on or off. Each link can also point either way, as long as no cycle forms.` },
        { text: '50', misconception: 'search-is-feasible', why: md`Doubling is far too slow: the count grows faster than exponentially.` },
      ],
      reveal: c => md`
The counts run ${c.nDags[3]}, ${c.nDags[4]}, ${big(c.nDags[5])} for 3, 4 and 5 variables, and about $${fmt(c.nDags[10], 2)}$ for 10. Listing every graph is hopeless beyond a handful of variables.

Discovery algorithms cope by making assumptions that prune the search. Those assumptions, and the algorithms, are the subject of the next lessons.`,
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example: one A/B test, one arrow',
      body: c => md`
A shop sees that product pages with brighter colours sell more. In ${big(c.nShop)} simulated page views, a regression of sales $S$ on brightness $B$ gives a slope of **${fmt(c.shopFit.obs, 2)}**. Marketing campaigns $Z$ both brighten the pages and bring in keen buyers. The effect built into the simulation is ${fmt(c.truth, 1)}.

The shop runs an A/B test. What does it add to the graph?`,
      widget: () => ({ type: 'dag', params: { graph: 'Z -> B; Z -> S; B -> S', pos: { Z: [0.5, 0.08], B: [0.1, 0.9], S: [0.9, 0.9] }, labels: { Z: 'campaign', B: 'brightness', S: 'sales' }, height: 230, mode: 'view' } }),
      lines: [
        c => md`Observed, brightness follows the campaign (correlation ${fmt(c.shopFit.corZBobs, 2)}), so the slope ${fmt(c.shopFit.obs, 2)} mixes the effect with the backdoor path $B \leftarrow Z \rightarrow S$.`,
        md`In the A/B test a coin sets the brightness of each page. That cuts the arrow $Z \rightarrow B$, and the backdoor path no longer exists.`,
        c => md`Check: in the experiment the correlation of brightness with the campaign is ${fmt(c.shopFit.corZBrct, 2)}.`,
        c => md`The slope of sales on brightness is now **${fmt(c.shopFit.rct, 2)}**, with a 95% confidence interval from ${fmt(c.shopFit.rctLo, 2)} to ${fmt(c.shopFit.rctHi, 2)}. The built-in ${fmt(c.truth, 1)} lies inside it.`,
        md`Sales responded to $do(B)$, so sales is a descendant of brightness. The graph gains **one arrow**, $B \rightarrow S$. Whether it is direct or runs through something not drawn (attention, time on page), the experiment does not say.`,
      ],
      ask: md`The campaign was never measured in the A/B test. Why is the result still unconfounded?`,
      options: c => [
        { text: 'The coin is independent of every other cause of sales, measured or not, so no cause of sales differs systematically between bright and dull pages', correct: true, why: md`Randomisation removes the arrows into the treatment, whatever they come from. It does not make the two groups identical in any one sample: it makes their differences unsystematic, and the interval accounts for the chance part.` },
        { text: 'Randomisation makes the two groups of pages identical in every respect', misconception: 'randomisation-is-exact', why: md`In any one experiment the groups differ by chance. What randomisation guarantees is that the differences are not systematic.` },
        { text: `With ${big(c.nShop)} page views the campaign averages out by itself`, misconception: 'more-data-fixes-confounding', why: md`The observational data had just as many page views and the slope was still far too high. Sample size does not remove a backdoor path. Cutting the arrow does.` },
      ],
    },
    {
      kind: 'numeric', phase: 'practice', id: 'survivors-after-do-a', support: true,
      title: 'An experiment that only half decides',
      body: c => md`
Three graphs fit the observational data equally well: $${c.cands.chain.label}$, $${c.cands.fork.label}$ and $${c.cands.back.label}$.

Rule: setting a variable by experiment can move only its descendants.

You randomise $A$. Neither $B$ nor $C$ responds.

How many of the three graphs are still possible?`,
      answer: c => ({ value: c.surviveA.length, tol: 0 }),
      digits: 0,
      hints: [md`For each graph, list what is downstream of $A$. A graph survives if it predicts what you saw: nothing moves.`],
      feedback: {
        right: c => md`Two: $${c.cands.fork.label}$ and $${c.cands.back.label}$. In both, $A$ has no descendants, so setting it moves nothing. The experiment ruled out the chain from $A$ but left the edge between $B$ and $C$ unoriented.`,
        wrong: c => md`Only $${c.cands.chain.label}$ puts anything downstream of $A$, so only that graph is ruled out. The other two remain.`,
      },
    },
    {
      kind: 'interact', phase: 'practice', id: 'choose-experiment',
      title: 'Choose the experiment',
      body: c => md`
Two candidate graphs are left, and they are Markov equivalent, so observation cannot choose:

- candidate 1: $${c.cands.chain.label}$ (drawn below);
- candidate 2: $${c.cands.fork.label}$.

You can afford **one** experiment that randomises a single variable.

Click the variable to intervene on, so that the two candidates predict **different** results.`,
      widget: () => ({
        type: 'dag',
        params: {
          graph: 'A -> B -> C', pos: { A: [0.08, 0.5], B: [0.5, 0.5], C: [0.92, 0.5] }, height: 150, mode: 'do',
          readout: st => (st.intervened.length === 0 ? md`Candidate 1. No intervention chosen yet.` : st.intervened.length > 1 ? md`One experiment only: choose a single variable.` : md`Candidate 1 with $${st.intervened[0]}$ randomised. What would candidate 2 predict for the same experiment?`),
        },
      }),
      check: (c, w) => {
        if (w.intervened.length !== 1) return { ok: false, msg: md`Choose exactly one variable to randomise.` };
        const v = w.intervened[0];
        if (c.tellsApart.includes(v)) return true;
        return { ok: false, msg: md`Randomising $${v}$ changes ${list(c.cands.chain.moves[v])} under candidate 1 and ${list(c.cands.fork.moves[v])} under candidate 2. Both predict the same, so the result cannot choose between them. Intervene where the two graphs disagree about what is downstream.` };
      },
      solution: () => ({ intervened: ['B'] }),
      wrongExample: () => ({ intervened: ['C'] }),
      hints: [md`An intervention on a variable can only move its descendants. List the descendants of each variable in both candidates.`, md`The candidates disagree about the arrow between $A$ and $B$. Randomise one of its two ends.`],
      feedback: {
        right: (c, w) => {
          const v = w.intervened[0], r = c.sims.fork[v], others = c.names.filter(n => n !== v);
          return md`
Randomising $${v}$ should move ${list(c.cands.chain.moves[v])} under candidate 1, and ${list(c.cands.fork.moves[v])} under candidate 2. The predictions differ, so the experiment decides.

In a simulated experiment on ${big(c.nAbc)} units from the fork, the correlation of $${v}$ with $${others[0]}$ is ${fmt(r[others[0]], 2)} and with $${others[1]}$ is ${fmt(r[others[1]], 2)}, as candidate 2 predicts. Either end of the disputed arrow works. Randomising $C$ would not: both candidates have nothing downstream of $C$.`;
        },
        wrong: md`Not yet. Compare what each candidate says is downstream of the variable you picked.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'forbidden-required',
      title: 'Knowledge as required and forbidden edges',
      body: c => md`
Discovery software accepts expert knowledge as **forbidden edges** ("this arrow cannot exist") and **required edges** ("this arrow exists"). The excerpt shows how gCastle takes them.

Of the three graphs $${c.cands.chain.label}$, $${c.cands.fork.label}$ and $${c.cands.back.label}$, an expert forbids $C \rightarrow B$. That leaves ${c.know.forbidCB}.

Which second statement leaves exactly one graph?`,
      widget: () => ({ type: 'code', params: { file: 'c23-where-graphs-come-from-priori.py', start: 1, highlight: [6, 7], caption: 'gCastle: expert knowledge passed to PC' } }),
      options: c => [
        { text: 'Required: B → A', correct: true, why: md`Only $${c.cands.fork.label}$ has both $B \rightarrow C$ and $B \rightarrow A$. One graph is left. The answer is only as good as the expert: the algorithm fits everything else around these edges without questioning them.` },
        { text: 'Forbidden: A → C', misconception: 'slip', why: md`None of the three graphs has an arrow between $A$ and $C$, so this rules nothing out. ${c.know.plusForbidAC} graphs remain.` },
        { text: 'Forbidden: B → C', misconception: 'knowledge-is-truth', why: md`With both directions between $B$ and $C$ forbidden, ${c.know.plusForbidBC} of the three graphs remain. The knowledge now contradicts what the data say about $B$ and $C$ being linked, and nothing in the software tells you which of the two is wrong.` },
      ],
      hints: [md`After the first statement the survivors are the chain $A \rightarrow B \rightarrow C$ and the fork $A \leftarrow B \rightarrow C$. Where do they differ?`],
    },
    {
      kind: 'interact', phase: 'practice', id: 'orient-from-evidence',
      title: 'Orient the edges yourself',
      body: md`
Observational data on three variables left the links $A - B$ and $B - C$, with no link between $A$ and $C$ and no collider at $B$. The diagram starts at one graph of that class.

Two more pieces of evidence arrive:

- an engineer who built the system rules out $C \rightarrow B$;
- an experiment randomised $A$, and neither $B$ nor $C$ responded.

**Edit the diagram into the one graph that fits everything.** Click an arrow's head and then its tail to reverse it.`,
      widget: c => ({
        type: 'dag',
        params: {
          graph: { nodes: c.names, edges: c.startEdit }, pos: { A: [0.08, 0.5], B: [0.5, 0.5], C: [0.92, 0.5] }, height: 150, mode: 'edit',
          readout: st => md`Current graph: ${st.edges.length ? st.edges.map(([a, b]) => `$${a} \\rightarrow ${b}$`).join(', ') : 'no arrows'}.`,
        },
      }),
      check: (c, w) => c.judge(w.edges),
      solution: c => ({ edges: c.forkEdges.map(e => e.slice()) }),
      hints: [md`The engineer's statement fixes the direction between $B$ and $C$.`, md`The experiment says $A$ has no descendants, so no arrow may leave $A$.`],
      feedback: {
        right: c => md`$${c.cands.fork.label}$. The engineer's knowledge oriented $B \rightarrow C$, and the experiment showed nothing is downstream of $A$, which orients $B \rightarrow A$. Neither source alone was enough: each left two of the three graphs.`,
        wrong: md`Not yet. Use the engineer's statement for the edge between $B$ and $C$ and the experiment for the edge between $A$ and $B$.`,
      },
    },
    {
      kind: 'choice', phase: 'transfer', id: 'tutoring-trial',
      title: 'A school trial',
      body: md`
A school district assigns pupils to a tutoring programme **by lottery**. A year later the tutored pupils score higher on the maths test, with a 95% confidence interval that excludes zero. Family income, which affects test scores, was not recorded.

What does this result let you add to a causal graph of what drives test scores?`,
      options: [
        { text: 'One arrow: tutoring is a cause of test scores, directly or through something not drawn', correct: true, why: md`The lottery cut every arrow into tutoring, so the scores responding means they are downstream of it. Whether the path runs through homework habits, confidence or attendance, the trial does not say.` },
        { text: 'Nothing reliable, because family income was not measured', misconception: 'randomisation-needs-confounders', why: md`The lottery is independent of income, so income cannot differ systematically between the groups. Measuring confounders is what observational studies need.` },
        { text: 'The graph of what drives test scores', misconception: 'experiment-gives-whole-graph', why: md`The trial set one variable. It says nothing about how income, school and motivation relate to each other or to the scores.` },
        { text: 'That tutoring raises the score of each tutored pupil', misconception: 'ate-is-individual', why: md`A two-group trial estimates an average over the group. Some pupils may gain a lot, some nothing, some may lose.` },
      ],
      hints: [md`Which variable was set by the random device, and which was watched?`],
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-graph-sources',
      title: 'From memory',
      body: md`Without looking back: name the three sources of a causal graph with one weakness each, and say what a randomised experiment does to the graph and which edges it can therefore orient.`,
      model: md`
The sources are **experiments** (costly, group averages, one variable at a time), **domain knowledge** (prone to bias and overconfidence) and **causal discovery** from data (rests on assumptions such as no hidden common causes, and usually returns an equivalence class).

A randomised experiment cuts every arrow into the variable it sets, so only that variable's descendants can respond. It separates candidate graphs that disagree about what is downstream of that variable, and no others. Expert knowledge enters discovery as required and forbidden edges and helps only as far as it is correct.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: c => md`
- A causal graph comes from **experiments**, **domain knowledge**, **discovery from data**, or a mixture. None is ground truth alone.
- A randomised experiment cuts every arrow **into** the variable it sets. What still moves with it is downstream of it. In the shop, the slope went from ${fmt(c.shopFit.obs, 2)} observed to ${fmt(c.shopFit.rct, 2)} in the experiment (built-in effect ${fmt(c.truth, 1)}).
- Observation alone cannot separate Markov-equivalent graphs. An intervention can, if the candidates disagree about what is downstream of the variable you set. For three graphs on a line, only the middle variable does that for all three.
- Expert knowledge enters discovery as **required** and **forbidden** edges. It helps exactly as much as it is correct.
- Trying every graph is not an option: ${c.nDags[3]} graphs for 3 variables, ${c.nDags[4]} for 4, ${big(c.nDags[5])} for 5.

Next: what discovery algorithms assume, and how to score their output.`,
    },
  ],
};
