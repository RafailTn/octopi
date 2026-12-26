import { md, fmt, num } from '../../../app/runtime/md.js';

// A small network, enumerated exactly: cold night (C), heating on (H), damp walls (D), mould (M).
const pC1 = 0.3;
const pH1 = [0.2, 0.9];            // P(H = 1 | C = c)
const pD1 = [[0.3, 0.05], [0.8, 0.3]];   // P(D = 1 | C = c, H = h), indexed [c][h]
const pM1 = [0.1, 0.7];            // P(M = 1 | D = d)
const bern = (p, x) => (x ? p : 1 - p);
const joint = (c, h, d, m) => bern(pC1, c) * bern(pH1[c], h) * bern(pD1[c][h], d) * bern(pM1[d], m);

const states = [];
for (let c = 0; c < 2; c++) for (let h = 0; h < 2; h++) for (let d = 0; d < 2; d++) for (let m = 0; m < 2; m++) states.push({ c, h, d, m });
const prob = f => states.reduce((s, x) => s + (f(x) ? joint(x.c, x.h, x.d, x.m) : 0), 0);

const cptList = md`
- $p(C=1) = ${pC1}$
- $p(H=1 \mid C=0) = ${pH1[0]}$, $\;p(H=1 \mid C=1) = ${pH1[1]}$
- $p(D=1 \mid C=0, H=0) = ${pD1[0][0]}$, $\;p(D=1 \mid C=0, H=1) = ${pD1[0][1]}$, $\;p(D=1 \mid C=1, H=0) = ${pD1[1][0]}$, $\;p(D=1 \mid C=1, H=1) = ${pD1[1][1]}$
- $p(M=1 \mid D=0) = ${pM1[0]}$, $\;p(M=1 \mid D=1) = ${pM1[1]}$`;

export default {
  id: 'mm37-graphical-models',
  title: 'Probabilistic models and directed graphical models',
  track: 'maths',
  minutes: 14,
  question: 'A model with many variables has a joint distribution too big to write down. How does a graph shrink it, and how do you run it forwards to simulate and backwards to infer?',
  summary: 'Write a model as a joint distribution, factorise it along a directed graph, simulate it by ancestral sampling, and invert it to get a posterior by enumeration.',
  prereqs: ['mm26-mle-map', 'f02-conditional'],
  sources: [
    { book: 'mml', chapter: 8, section: '8.4' },
    { book: 'mml', chapter: 8, section: '8.5' },
  ],
  misconceptions: {
    'factor-on-all-earlier': 'Conditioning each factor on every earlier variable instead of only its parents',
    'no-edge-means-independent': 'Reading a missing arrow between two nodes as independence',
    'posterior-is-likelihood': 'Reporting the likelihood of the evidence as the posterior probability of the cause',
    'forget-marginalise': 'Ignoring the unobserved nodes instead of summing them out',
  },

  setup({ E }) {
    const g = E.dag.parse('C -> H; C -> D; H -> D; D -> M');
    const total = prob(() => true);
    const nParams = 1 + 2 + 4 + 2;
    const nFull = 2 ** 4 - 1;

    // Inference by enumeration: p(C = 1 | evidence), evidence on H and M (null = not observed).
    const post = (h, m) => {
      const ev = x => (h === null || x.h === h) && (m === null || x.m === m);
      return prob(x => ev(x) && x.c === 1) / prob(ev);
    };
    const options = [null, 1, 0];
    const table = [];
    options.forEach(h => options.forEach(m => table.push({ h, m, p: post(h, m) })));
    const pCgivenM = post(null, 1);
    const pM = prob(x => x.m === 1);
    const likM = [0, 1].map(c => prob(x => x.c === c && x.m === 1) / prob(x => x.c === c));
    const pMnoMould = 1 - pM;

    // Ancestral sampling with a fixed seed, then conditioning by keeping the samples that show mould.
    const rng = new E.RNG('mm37-ancestral');
    const N = 20000;
    let nM = 0, nCM = 0;
    for (let i = 0; i < N; i++) {
      const c = Number(rng.bernoulli(pC1));
      const h = Number(rng.bernoulli(pH1[c]));
      const d = Number(rng.bernoulli(pD1[c][h]));
      const m = Number(rng.bernoulli(pM1[d]));
      if (m === 1) { nM++; if (c === 1) nCM++; }
    }

    // Conditional independence read from the graph, checked on the numbers.
    const condM = (c, h, d) => prob(x => x.c === c && x.h === h && x.d === d && x.m === 1) / prob(x => x.c === c && x.h === h && x.d === d);
    let maxGap = 0;
    states.forEach(x => { maxGap = Math.max(maxGap, Math.abs(condM(x.c, x.h, x.d) - pM1[x.d])); });
    const pH = prob(x => x.h === 1), pHM = prob(x => x.h === 1 && x.m === 1);
    const hmGap = Math.abs(pHM - pH * pM);
    const sep = {
      mGivenD: E.dag.dSeparated(g, 'M', 'C', ['D']) && E.dag.dSeparated(g, 'M', 'H', ['D']),
      hm: E.dag.dSeparated(g, 'H', 'M', []),
      cd: E.dag.dSeparated(g, 'C', 'D', []),
    };

    // Worked example and practice entries of the joint.
    const exState = { c: 1, h: 1, d: 1, m: 0 };
    const exJoint = joint(1, 1, 1, 0);
    const p1State = { c: 0, h: 0, d: 1, m: 1 };
    const p1Joint = joint(0, 0, 1, 1);
    const p2State = { c: 1, h: 0, d: 1, m: 1 };
    const p2Joint = joint(1, 0, 1, 1);
    const bayes = (pCprior, l1, l0) => (pCprior * l1) / (pCprior * l1 + (1 - pCprior) * l0);

    // Plates: a latent centre mu shared by n readings.
    const tau = 2, sigma = 1;
    const r2 = new E.RNG('mm37-plate');
    const x1 = [], x2 = [];
    for (let i = 0; i < 20000; i++) {
      const mu = r2.normal(0, tau);
      x1.push(mu + r2.normal(0, sigma));
      x2.push(mu + r2.normal(0, sigma));
    }
    const corrExact = tau ** 2 / (tau ** 2 + sigma ** 2);
    const corrSim = E.summary.cor(x1, x2);

    return {
      g, total, nParams, nFull, post, table, pCgivenM, pM, likM, pMnoMould, N, nM, nCM,
      maxGap, hmGap, sep, exState, exJoint, p1State, p1Joint, p2State, p2Joint, bayes,
      tau, sigma, corrExact, corrSim,
    };
  },

  claims: [
    c => Math.abs(c.total - 1) < 1e-12,
    c => c.nParams === 9 && c.nFull === 15,
    c => Math.abs(c.pCgivenM - 0.093 / 0.268) < 1e-9 && c.pCgivenM > 0.3,
    c => Math.abs(c.pM - 0.268) < 1e-9 && Math.abs(c.likM[0] - 0.25) < 1e-9 && Math.abs(c.likM[1] - 0.31) < 1e-9,
    c => Math.abs(c.bayes(0.3, c.likM[1], c.likM[0]) - c.pCgivenM) < 1e-9,
    // simulation agrees with enumeration
    c => Math.abs(c.nCM / c.nM - c.pCgivenM) < 0.02 && Math.abs(c.nM / c.N - c.pM) < 0.01,
    // exactly one evidence combination makes a cold night more than 75% probable
    c => c.table.filter(r => r.p > 0.75).length === 1 && c.table.find(r => r.h === 1 && r.m === 1).p > 0.75,
    c => Math.abs(c.table.find(r => r.h === null && r.m === null).p - 0.3) < 1e-12,
    // independence read from the graph
    c => c.maxGap < 1e-12 && c.sep.mGivenD === true,
    c => c.hmGap > 0.01 && c.sep.hm === false && c.sep.cd === false,
    // entries of the joint
    c => Math.abs(c.exJoint - 0.0243) < 1e-12 && Math.abs(c.p1Joint - 0.1176) < 1e-12 && Math.abs(c.p2Joint - 0.0168) < 1e-12,
    // plate example
    c => Math.abs(c.corrExact - 0.8) < 1e-12 && Math.abs(c.corrSim - c.corrExact) < 0.02,
  ],

  steps: [
    {
      kind: 'read', phase: 'hook',
      title: 'Four yes/no facts about a flat',
      body: md`
On a given night four things may be true of a flat: it is a **cold night** (C), the **heating is on** (H), the **walls are damp** (D), and **mould** (M) is visible next morning. Each is yes or no.

A **probabilistic model** says how likely every combination is: a joint distribution $p(C, H, D, M)$. With four yes/no variables that is 16 numbers adding to one, so 15 free numbers. With 30 variables it would be over a billion.

Nobody states a billion numbers. The model is built from small pieces that follow how the story unfolds: cold nights come first, they make heating likely, cold and heating together decide dampness, and dampness decides mould.`,
    },
    {
      kind: 'predict', phase: 'hook',
      title: 'Mould tells you about the night',
      body: c => md`
Before looking at the flat, a night is cold with probability ${pC1}. You then see mould on the wall. Mould is caused by damp, damp is more likely on cold nights, so mould carries some information about the night.

After seeing mould, how does the probability that the night was cold compare with ${pC1}?`,
      options: c => [
        { text: 'It goes up, but only to a modest value', correct: true, why: md`It rises to about ${fmt(c.pCgivenM, 2)}. Mould is common on mild nights too, so it is weak evidence about the night.` },
        { text: 'It stays at the prior, because mould is not on the same night as the cold', why: md`Mould sits at the end of a chain of causes that starts at the cold night, so it is informative about it. It is not certain evidence.` },
        { text: 'It jumps above 90%, since cold nights cause damp and damp causes mould', misconception: 'posterior-is-likelihood', why: md`Cold raises the chance of mould only from ${fmt(c.likM[0], 2)} to ${fmt(c.likM[1], 2)}. Evidence that is nearly as likely under both causes moves the probability very little.` },
        { text: 'It goes down, since mould can happen without cold', why: md`Mould is more likely on a cold night than on a mild one, so seeing it raises the probability of cold.` },
      ],
      reveal: md`You will compute this exactly. First, see how different pieces of evidence move it.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'Evidence moves the probability of a cold night',
      body: c => md`
The model below has the same four variables. Choose what you have observed about the heating and the mould. The right-hand bar is the probability of a cold night **given** that evidence, computed from the full joint distribution. The left-hand bar is the probability before looking.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          height: 300,
          controls: [
            { id: 'h', label: 'heating', options: ['not observed', 'on', 'off'], value: 'not observed' },
            { id: 'm', label: 'mould', options: ['not observed', 'seen', 'not seen'], value: 'not observed' },
          ],
          view: s => {
            const h = s.h === 'on' ? 1 : s.h === 'off' ? 0 : null;
            const m = s.m === 'seen' ? 1 : s.m === 'not seen' ? 0 : null;
            const p = c.post(h, m);
            return {
              x: [-0.6, 1.6], y: [0, 1], xCats: ['before looking', 'given the evidence'], yLabel: 'probability of a cold night',
              bars: [{ xs: [0, 1], hs: [pC1, p], width: 0.5, color: 0 }],
              texts: [{ x: 0, y: pC1 + 0.05, text: num(pC1, 2) }, { x: 1, y: Math.min(p + 0.05, 0.98), text: num(p, 2) }],
              readout: md`Heating **${s.h}**, mould **${s.m}**: p(cold night | evidence) = **${num(p, 2)}**`,
              out: { p },
            };
          },
        },
      }),
      goal: 'Find the evidence that makes a cold night more than 75% probable.',
      done: (c, w) => w.p > 0.75,
      solution: () => ({ h: 'on', m: 'seen' }),
      feedback: {
        right: c => md`
Heating on **and** mould seen gives ${fmt(c.table.find(r => r.h === 1 && r.m === 1).p, 2)}. Heating alone gives ${fmt(c.table.find(r => r.h === 1 && r.m === null).p, 2)}: it is a direct effect of the cold night. Mould alone gives only ${fmt(c.pCgivenM, 2)}, because it is two steps downstream.

Every one of these numbers comes from one joint distribution, conditioned on different evidence.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'Factorise along the graph',
      body: c => md`
Draw an arrow from each variable to the variables that depend on it directly. The graph below is a **directed acyclic graph**: arrows, no loops. The **parents** of a node are the nodes with an arrow into it (see the lesson on graphs).

The product rule always allows $p(C,H,D,M) = p(C)\,p(H \mid C)\,p(D \mid C,H)\,p(M \mid C,H,D)$. A **directed graphical model** adds a modelling claim: each variable depends on the earlier ones **only through its parents**. The last factor becomes $p(M \mid D)$, and the joint is a product with one factor per node:

$$p(x_1,\dots,x_K) = \prod_{k=1}^{K} p\big(x_k \mid \operatorname{pa}(x_k)\big)$$

Here that is $p(C)\,p(H \mid C)\,p(D \mid C,H)\,p(M \mid D)$. Each factor is a small table (a **conditional probability table**). They need ${c.nParams} free numbers instead of ${c.nFull}, and the saving grows quickly with the number of variables.`,
      widget: () => ({
        type: 'dag',
        params: {
          graph: 'C -> H; C -> D; H -> D; D -> M',
          pos: { C: [0.1, 0.5], H: [0.45, 0.1], D: [0.5, 0.9], M: [0.9, 0.9] },
          labels: { C: 'cold night', H: 'heating on', D: 'damp walls', M: 'mould' },
          mode: 'view', showPaths: false, showVerdict: false,
        },
      }),
    },
    {
      kind: 'read', phase: 'name',
      title: 'Inference runs the model backwards',
      body: c => md`
The tables describe how causes produce effects. Usually you see an effect and want the cause. **Bayesian inference** is that inversion. Call the unknown $\theta$ (the cold night) and the observation $x$ (the mould):

$$\underbrace{p(\theta \mid x)}_{\text{posterior}} = \frac{\overbrace{p(x \mid \theta)}^{\text{likelihood}}\;\overbrace{p(\theta)}^{\text{prior}}}{\underbrace{p(x)}_{\text{marginal likelihood}}}, \qquad p(x) = \sum_{\theta} p(x \mid \theta)\,p(\theta)$$

The likelihood is the same object as in maximum likelihood, now with the parameter treated as a random variable that has a prior. The marginal likelihood $p(x)$ is only the normaliser: it makes the posterior add to one.

Nodes you neither know nor ask about (here heating and damp) are **summed out**. With mould seen: $p(M=1 \mid C=1) = ${fmt(c.likM[1], 2)}$ and $p(M=1 \mid C=0) = ${fmt(c.likM[0], 2)}$, each obtained by adding the joint over $H$ and $D$. The marginal likelihood is $p(M=1) = ${fmt(c.pM, 3)}$.`,
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example: one entry of the joint',
      body: c => md`
Use the tables below. What is the probability of the night on which it is cold, the heating is on, the walls are damp and there is **no** mould: $p(C=1, H=1, D=1, M=0)$?

${cptList}`,
      lines: [
        c => md`Factorise along the graph: $p(C{=}1)\,p(H{=}1 \mid C{=}1)\,p(D{=}1 \mid C{=}1, H{=}1)\,p(M{=}0 \mid D{=}1)$.`,
        c => md`First factor: $p(C=1) = ${pC1}$. Second: $p(H=1 \mid C=1) = ${pH1[1]}$.`,
        c => md`Third: $p(D=1 \mid C=1, H=1) = ${pD1[1][1]}$. Fourth is a "no", so use the complement: $p(M=0 \mid D=1) = 1 - ${pM1[1]} = ${fmt(1 - pM1[1], 1)}$.`,
        c => md`Multiply: $${pC1} \times ${pH1[1]} \times ${pD1[1][1]} \times ${fmt(1 - pM1[1], 1)} = ${fmt(c.exJoint, 4)}$.`,
      ],
      ask: md`Why can this product of four small numbers stand for the probability of all four facts together?`,
      options: [
        { text: 'The product rule gives it exactly, and the graph says each variable depends on the earlier ones only through its parents, so each factor only needs its parents', correct: true, why: md`The product rule is always valid. The graph's claim is that $M$ depends on $C$ and $H$ only through $D$, so $p(M \mid C, H, D)$ shrinks to $p(M \mid D)$, and similarly for the others.` },
        { text: 'Because the four variables are independent of each other', misconception: 'no-edge-means-independent', why: md`If they were independent the joint would be $p(C)p(H)p(D)p(M)$. Here $H$ depends on $C$, $D$ on both, and $M$ on $D$: the conditional factors carry those dependencies.` },
        { text: 'Because each factor is conditioned on all the variables that come before it', misconception: 'factor-on-all-earlier', why: md`That version is the plain product rule and needs the full 15 numbers. The saving comes from conditioning only on parents.` },
      ],
    },
    {
      kind: 'numeric', phase: 'practice', id: 'joint-entry', support: true,
      title: 'Another entry',
      body: c => md`
With the tables below, the joint factorises as $p(C)\,p(H \mid C)\,p(D \mid C,H)\,p(M \mid D)$.

${cptList}

What is $p(C=0, H=0, D=1, M=1)$? The four factors are $p(C=0)$, $p(H=0 \mid C=0)$, $p(D=1 \mid C=0, H=0)$ and $p(M=1 \mid D=1)$.`,
      answer: c => ({ value: c.p1Joint, tol: 0.002 }),
      digits: 4,
      hints: [md`$p(C=0) = 0.7$ and $p(H=0 \mid C=0) = 1 - 0.2$.`, md`$p(D=1 \mid C=0, H=0) = 0.3$ and $p(M=1 \mid D=1) = 0.7$.`],
      feedback: {
        right: c => md`$0.7 \times 0.8 \times 0.3 \times 0.7 = ${fmt(c.p1Joint, 4)}$.`,
        wrong: c => md`Multiply the four factors: $0.7 \times 0.8 \times 0.3 \times 0.7$. Take complements for the "0" outcomes: $p(C=0) = 1 - 0.3$ and $p(H=0 \mid C=0) = 1 - 0.2$.`,
      },
    },
    {
      kind: 'numeric', phase: 'practice', id: 'joint-entry-unsupported',
      title: 'An entry with a different pattern',
      body: c => md`
Same network and tables:

${cptList}

What is $p(C=1, H=0, D=1, M=1)$?`,
      answer: c => ({ value: c.p2Joint, tol: 0.001 }),
      digits: 4,
      hints: [md`Pick the factor for each node using its parents' values: $D$'s parents are $C=1$ and $H=0$.`],
      feedback: {
        right: c => md`$p(C=1)\,p(H=0 \mid C=1)\,p(D=1 \mid C=1, H=0)\,p(M=1 \mid D=1) = 0.3 \times 0.1 \times 0.8 \times 0.7 = ${fmt(c.p2Joint, 4)}$.`,
        wrong: c => md`For $H=0$ given $C=1$ use $1 - 0.9 = 0.1$. For $D=1$ with $C=1$, $H=0$ use $0.8$. The product is $0.3 \times 0.1 \times 0.8 \times 0.7$.`,
      },
    },
    {
      kind: 'numeric', phase: 'practice', id: 'invert-posterior',
      title: 'Invert it',
      body: c => md`
Summing out heating and damp gives the likelihood of mould under each state of the night: $p(M=1 \mid C=1) = ${fmt(c.likM[1], 2)}$ and $p(M=1 \mid C=0) = ${fmt(c.likM[0], 2)}$. The prior is $p(C=1) = ${pC1}$.

You see mould. What is $p(C=1 \mid M=1)$?`,
      answer: c => ({ value: c.pCgivenM, tol: 0.01 }),
      digits: 3,
      hints: [
        c => md`Numerator: likelihood times prior, for the cold night: $${fmt(c.likM[1], 2)} \times ${pC1}$.`,
        c => md`The denominator is the marginal likelihood: add the same product for the mild night, $${fmt(c.likM[0], 2)} \times ${fmt(1 - pC1, 1)}$.`,
      ],
      feedback: {
        right: c => md`$\dfrac{${fmt(c.likM[1], 2)} \times ${pC1}}{${fmt(c.likM[1], 2)} \times ${pC1} + ${fmt(c.likM[0], 2)} \times ${fmt(1 - pC1, 1)}} = \dfrac{${fmt(c.likM[1] * pC1, 3)}}{${fmt(c.pM, 3)}} = ${fmt(c.pCgivenM, 3)}$. Mild nights are so much more common that they produce most of the mould.`,
        wrong: c => md`Answering ${fmt(c.likM[1], 2)} reports the likelihood, not the posterior. Compute $${fmt(c.likM[1], 2)} \times ${pC1} = ${fmt(c.likM[1] * pC1, 3)}$ and divide by the marginal likelihood ${fmt(c.pM, 3)}.`,
      },
    },
    {
      kind: 'order', phase: 'practice', id: 'ancestral-order',
      title: 'Simulating the model',
      body: md`
A directed graphical model can be run forwards to generate data: **ancestral sampling** draws each node after its parents. Put the steps for one simulated night in a valid order.`,
      items: [
        'Draw C from p(C)',
        'Draw H from p(H | C), using the value of C just drawn',
        'Draw D from p(D | C, H), using the values just drawn',
        'Draw M from p(M | D), using the value of D just drawn',
      ],
      hints: [md`A node can only be drawn once all its parents have values. Which node has no parents?`],
      feedback: {
        right: md`Parents first. Here the order is forced, because $D$ needs both $C$ and $H$. Repeating this many times produces nights distributed exactly as the joint $p(C,H,D,M)$.`,
        wrong: md`Each draw uses the values of its parents, so those must exist first. Start with the node that has none, and go on to children whose parents are all drawn.`,
      },
    },
    {
      kind: 'numeric', phase: 'practice', id: 'simulate-posterior',
      title: 'Conditioning by simulation',
      body: c => md`
Simulate ${c.N.toLocaleString('en-GB')} nights by ancestral sampling. Mould appears on ${c.nM.toLocaleString('en-GB')} of them. Of those, ${c.nCM.toLocaleString('en-GB')} were cold nights.

Keeping only the nights that match the evidence (mould seen) estimates the posterior. What is the estimated probability that a night was cold, given mould?`,
      answer: c => ({ value: c.nCM / c.nM, tol: 0.005 }),
      digits: 3,
      hints: [md`Among the nights you keep, count the share that were cold.`],
      feedback: {
        right: c => md`$${c.nCM} / ${c.nM} = ${fmt(c.nCM / c.nM, 3)}$, close to the exact ${fmt(c.pCgivenM, 3)} from enumeration. Dividing by all ${c.N.toLocaleString('en-GB')} nights would give the joint probability of cold and mould instead. Simulation scales to models whose tables are too big to enumerate; enumeration is exact for small ones.`,
        wrong: c => md`Only the ${c.nM} nights with mould are kept. Divide the cold ones among them, ${c.nCM}, by ${c.nM}, not by the total ${c.N}.`,
      },
    },
    {
      kind: 'choice', phase: 'transfer', id: 'read-independence',
      title: 'Reading independence from the graph',
      body: md`
In the graph $C \to H$, $C \to D$, $H \to D$, $D \to M$, each variable depends on its parents. Which statement follows from the graph structure alone, whatever numbers are in the tables?`,
      options: c => [
        { text: 'Once the damp is known, M carries no further information about C or H', correct: true, why: md`$M$'s only parent is $D$, so $p(M \mid C, H, D) = p(M \mid D)$. This holds for every choice of tables; the enumeration here agrees to machine precision. (In graph language, $D$ blocks every path from $M$ to $C$ and to $H$.)` },
        { text: 'H and M are independent, because no arrow joins them', misconception: 'no-edge-means-independent', why: md`A missing arrow does not mean independence. $H$ affects $D$, and $D$ affects $M$, so $H$ and $M$ are dependent unless something on that path is known.` },
        { text: 'C and D are independent, because the cold night acts only through the heating', misconception: 'no-edge-means-independent', why: md`There is a direct arrow $C \to D$ as well as the route through $H$. Dependence needs only one open path.` },
        { text: 'Every pair of variables is independent given the other two', why: md`Neighbours joined by an arrow are never independent, whatever else is known. $C$ and $H$ stay dependent.` },
      ],
      hints: [md`Look for a node whose only parent separates it from everything else.`],
      feedback: {
        right: md`The general rules for deciding which independences a graph implies (d-separation) are the subject of the lesson on the d-separation game; here you needed only the factorisation.`,
      },
    },
    {
      kind: 'numeric', phase: 'transfer', id: 'plate-correlation',
      title: 'The same idea, with plates',
      body: c => md`
The model behind maximum likelihood for a mean is also a graph. A hidden centre $\mu$ has a prior $\text{Normal}(0, ${c.tau})$, and each reading is $x_n \sim \text{Normal}(\mu, ${c.sigma})$. All the readings arrow in from $\mu$. Drawing $N$ identical copies of a node is shown with a **plate**: a box around $x_n$ labelled $n = 1..N$. The joint is
$$p(\mu)\prod_{n=1}^{N} p(x_n \mid \mu)$$

Given $\mu$ the readings are independent. But if $\mu$ is not known, two readings share it. The correlation between two readings, with $\mu$ unobserved, is $\tau^2/(\tau^2 + \sigma^2)$, here with $\tau = ${c.tau}$ and $\sigma = ${c.sigma}$.

What is that correlation?`,
      answer: c => ({ value: c.corrExact, tol: 0.01 }),
      digits: 2,
      hints: [md`Two readings share the variance of $\mu$ ($\tau^2$) and each also has its own noise variance $\sigma^2$.`],
      feedback: {
        right: c => md`$${c.tau}^2/(${c.tau}^2 + ${c.sigma}^2) = ${fmt(c.corrExact, 2)}$. A simulation of 20,000 pairs gives ${fmt(c.corrSim, 2)}. The readings are independent **given** $\mu$ and dependent when $\mu$ is summed out: a common parent creates dependence between its children until you condition on it.`,
        wrong: c => md`The shared part of each reading is $\mu$, with variance $\tau^2 = ${c.tau ** 2}$. The total variance of one reading is $\tau^2 + \sigma^2 = ${c.tau ** 2 + c.sigma ** 2}$. Their ratio is the correlation.`,
      },
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-graphical-models',
      title: 'From memory',
      body: md`Without looking back: how does a directed graphical model write a joint distribution, how do you simulate from it, and how do you get a posterior from it?`,
      model: md`
The joint is a product with one factor per node, each conditioned only on that node's parents: $p(x_1,\dots,x_K) = \prod_k p(x_k \mid \operatorname{pa}(x_k))$. That needs far fewer numbers than the full table.

To simulate, draw nodes in an order where parents come first (ancestral sampling). To get a posterior, fix the observed nodes, sum out the unobserved nodes you do not ask about, and normalise: posterior = likelihood × prior / marginal likelihood. Simulation does the same by keeping the samples that match the evidence.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: md`
- A **probabilistic model** is a joint distribution over everything: data, parameters and hidden quantities.
- A **directed graphical model** factorises it into one factor per node given its parents. The graph carries a modelling claim, and it saves parameters.
- **Ancestral sampling** draws parents before children and generates data from the model.
- **Bayesian inference** inverts the model: posterior = likelihood × prior / marginal likelihood, summing out nodes you do not observe.
- A missing arrow does not mean independence; the graph implies conditional independences, which the d-separation lesson develops. A **plate** abbreviates repeated copies of a node.

Next: least squares as a projection, and then the Bayesian version of linear regression, whose parameters have a posterior of their own.`,
    },
  ],
};
