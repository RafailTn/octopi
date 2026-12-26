import { md, fmt, pct } from '../../../app/runtime/md.js';

const STRATS = ['follow the majority', 'follow the minority', 'maverick', 'random', 'follow the first'];
const CHOICES = ['unchosen colour', 'majority colour', 'minority colour'];

// Pr(choice | strategy) for one child. first = 1 if the majority colour was shown first.
const strategyRows = first => [
  [0, 1, 0],
  [0, 0, 1],
  [1, 0, 0],
  [1 / 3, 1 / 3, 1 / 3],
  first ? [0, 1, 0] : [0, 0, 1],
];
// Marginal choice probabilities: sum over strategies of share times Pr(choice | strategy).
const mix = (p, first) => {
  const rows = strategyRows(first), t = [0, 0, 0];
  p.forEach((ps, s) => rows[s].forEach((v, j) => { t[j] += ps * v; }));
  return t;
};

export default {
  id: 'm49-hidden-minds',
  title: 'Hidden minds and observed behaviour',
  track: 'modelling',
  minutes: 14,
  question: 'About 45% of children copy the majority colour. Does that mean 45% of children are majority-followers, and if not, how do you recover the shares of the strategies behind the choices?',
  summary: 'Write the likelihood of a choice as a mixture over hidden strategies, read strategy shares from a posterior, and say which shares the data can and cannot separate.',
  prereqs: ['m36-zero-inflation', 'm34-multinomial-survival', 'm46-mechanistic'],
  sources: [
    { book: 'sr', chapter: 16, section: '16.2' },
    { note: '16 - Generalized Linear Madness' },
  ],
  misconceptions: {
    'behaviour-is-strategy': 'Reading the share of children who made a choice as the share who used the strategy that produces it',
    'multiply-strategies': 'Multiplying the contributions of different strategies to one choice, where they add',
    'more-children-fixes-it': 'Expecting more children to separate strategies that predict the same choices',
  },

  setup({ E }) {
    const S = E.summary;
    // A simulated stand-in for a children-choose-a-colour experiment (not the book's data).
    // Each child sees four demonstrators: three pick one colour (the majority), one picks another
    // (the minority). The majority colour is shown first to about half the children. The child
    // then picks one of three boxes: unchosen colour (1), majority colour (2), minority colour (3).
    const pTrue = [0.25, 0.10, 0.15, 0.20, 0.30];
    const N = 629;
    const r = new E.RNG('m49-boxes');
    const first = [], y = [];
    for (let i = 0; i < N; i++) {
      const f = r.bernoulli(0.5) ? 1 : 0, s = r.categorical(pTrue);
      const c = s === 0 ? 2 : s === 1 ? 3 : s === 2 ? 1 : s === 3 ? 1 + r.int(3) : f ? 2 : 3;
      first.push(f); y.push(c);
    }
    // cnt[f][j]: children shown order f who chose option j (0 unchosen, 1 majority, 2 minority).
    const cnt = [[0, 0, 0], [0, 0, 0]];
    for (let i = 0; i < N; i++) cnt[first[i]][y[i] - 1]++;
    const nOrder = [cnt[0][0] + cnt[0][1] + cnt[0][2], cnt[1][0] + cnt[1][1] + cnt[1][2]];
    const shareY = [0, 1, 2].map(j => (cnt[0][j] + cnt[1][j]) / N);
    const majShare = shareY[1];

    const softmax = z => { const e = [...z, 0].map(Math.exp), s = e.reduce((a, b) => a + b); return e.map(v => v / s); };
    // Log posterior in the 4 free logits (the fifth is fixed at 0). With a Dirichlet(4, ..., 4)
    // prior, the density on these coordinates is proportional to the product of p_s^4.
    const logLik = p => { let s = 0; for (let f = 0; f < 2; f++) { const t = mix(p, f); for (let j = 0; j < 3; j++) s += cnt[f][j] * Math.log(t[j]); } return s; };
    const logPost = z => { const p = softmax(z); return logLik(p) + 4 * p.reduce((a, v) => a + Math.log(v), 0); };
    const q = E.fit.quap(logPost, [0, 0, 0, 0], ['a', 'b', 'c', 'd']);
    const run = E.mcmc.metropolis(logPost, [q.coef.a, q.coef.b, q.coef.c, q.coef.d], { steps: 20000, scale: 0.15, seed: 'm49-post' });
    const draws = run.chain.slice(2000).filter((_, i) => i % 10 === 0).map(softmax);
    const post = STRATS.map((_, k) => {
      const x = draws.map(d => d[k]);
      return { mean: S.mean(x), lo: S.pi(x, 0.89)[0], hi: S.pi(x, 0.89)[1] };
    });
    const col = k => draws.map(d => d[k]);
    const corRandomMaverick = S.cor(col(3), col(2)), corRandomMajority = S.cor(col(3), col(0));

    // Identifiability: uniform random choosing is the same behaviour as an equal blend of
    // follow-majority, follow-minority and maverick.
    const shiftD = 0.03, pBlend = pTrue.map((v, k) => (k === 3 ? v - 3 * shiftD : k < 3 ? v + shiftD : v));
    const blendGap = Math.max(...[0, 1].flatMap(f => mix(pTrue, f).map((v, j) => Math.abs(v - mix(pBlend, f)[j]))));
    // Design: if the majority colour is always shown first, follow-first and follow-majority coincide.
    const pSwap = pTrue.map((v, k) => (k === 0 ? v + 0.1 : k === 4 ? v - 0.1 : v));
    const swapGapOne = Math.max(...mix(pTrue, 1).map((v, j) => Math.abs(v - mix(pSwap, 1)[j])));
    const swapGapBoth = Math.max(...[0, 1].flatMap(f => mix(pTrue, f).map((v, j) => Math.abs(v - mix(pSwap, f)[j]))));

    // Worked example and practice numbers.
    const ex = { p: pTrue, f: 1, theta: mix(pTrue, 1) };
    const pr1 = { p: [0.3, 0.1, 0.2, 0.3, 0.1] }; pr1.value = pr1.p[2] + pr1.p[3] / 3;
    const pr2 = { p: [0.2, 0.1, 0.1, 0.3, 0.3] }; pr2.value = mix(pr2.p, 0)[2];
    // Two-strategy explore: a share r choose at random, the rest follow the majority.
    const twoMaj = rr => (1 - rr) + rr / 3;
    const rSol = (1 - majShare) * 1.5, rSolRound = Math.round(rSol * 100) / 100;
    const twoProbs = rr => [rr / 3, twoMaj(rr), rr / 3];
    // Quiz transfer: four options, share correct, share who know.
    const quiz = { k: 4, obs: 0.61 }; quiz.know = (quiz.obs - 1 / quiz.k) / (1 - 1 / quiz.k);
    const llTrue = logLik(pTrue), llBlend = logLik(pBlend);
    return {
      N, pTrue, cnt, nOrder, shareY, majShare, post, q, softmax, mix, ex, pr1, pr2, twoMaj, twoProbs, rSol, rSolRound,
      quiz, blendGap, swapGapOne, swapGapBoth, shiftD, pBlend, corRandomMaverick, corRandomMajority, acceptRate: run.acceptRate,
      nDraws: draws.length, llGap: Math.abs(llTrue - llBlend), widthRandom: post[3].hi - post[3].lo,
      widthFirst: post[4].hi - post[4].lo, mapP: softmax([q.coef.a, q.coef.b, q.coef.c, q.coef.d]),
    };
  },

  claims: [
    c => c.N === 629 && c.cnt[0].concat(c.cnt[1]).reduce((a, b) => a + b, 0) === 629,
    c => Math.abs(c.majShare - 0.45) < 0.02,                                           // behaviour near 45% majority colour
    c => c.pTrue[0] < 0.3 && c.majShare > c.pTrue[0] + 0.15,                           // behaviour share well above the strategy share
    c => c.post.every((s, k) => c.pTrue[k] > s.lo && c.pTrue[k] < s.hi),               // intervals hold the design values
    c => c.post[0].mean < c.majShare - 0.15,                                           // majority-strategy share far below the behaviour share
    c => c.widthRandom > c.widthFirst && c.widthRandom > 0.15,                         // random is the least well pinned
    c => c.corRandomMaverick < -0.2 && c.corRandomMajority < -0.2,                     // the trade-off behind it
    c => c.blendGap < 1e-12 && c.swapGapOne < 1e-12 && c.swapGapBoth > 0.05,           // exact non-identifiability, and the design that breaks one
    c => Math.abs(c.ex.theta[1] - (c.pTrue[0] + c.pTrue[4] + c.pTrue[3] / 3)) < 1e-12,
    c => Math.abs(c.ex.theta.reduce((a, b) => a + b) - 1) < 1e-12,
    c => Math.abs(c.pr1.value - 0.3) < 1e-12 && Math.abs(c.pr2.value - 0.5) < 1e-12,
    c => Math.abs(c.twoMaj(c.rSol) - c.majShare) < 1e-12 && Math.abs(c.twoMaj(c.rSolRound) - c.majShare) < 0.007,
    c => c.twoProbs(c.rSol)[0] > c.shareY[0] + 0.03,                                   // the two-strategy mixture misses the unchosen share
    c => Math.abs(c.quiz.know - 0.48) < 1e-9,
    c => c.acceptRate > 0.2 && c.acceptRate < 0.7 && c.nDraws === 1800,
  ],

  steps: [
    {
      kind: 'read', phase: 'hook',
      title: 'A choice you can see, a mind you cannot',
      body: c => md`
A **simulated** experiment, modelled on a well-known one with children (the book's data are not used here). Each of ${c.N} children watches four other children pick one of three coloured boxes. Three pick the same colour (the **majority** colour) and one picks another (the **minority** colour). The third colour was **unchosen**. The majority colour was shown first to about half the children. Then the child picks a box.

- Chose the unchosen colour: **${pct(c.shareY[0], 0)}**
- Chose the majority colour: **${pct(c.shareY[1], 0)}**
- Chose the minority colour: **${pct(c.shareY[2], 0)}**

What you want to know is not the choice but the **strategy** behind it. A child could copy the crowd, copy whoever went first, choose at random, or deliberately avoid what others chose. The strategy is never observed.`,
    },
    {
      kind: 'predict', phase: 'hook',
      title: 'How many are majority-followers?',
      body: c => md`${pct(c.majShare, 0)} of the children chose the majority colour. Suppose some children follow the majority, and the others use strategies that pick the majority colour only sometimes, or never. What share of children are majority-followers?`,
      options: [
        { text: 'About the same, around 45%', misconception: 'behaviour-is-strategy', why: md`That would need every majority choice to come from a majority-follower. Children who pick at random, or who copy the first demonstrator, also land on the majority colour some of the time.` },
        { text: 'Fewer than 45%', correct: true, why: md`Other strategies produce majority choices too, so some of the 45% are not majority-followers.` },
        { text: 'More than 45%', why: md`Majority-followers always choose the majority colour, so they are inside the 45%. Their share cannot exceed it.` },
      ],
      reveal: md`The behaviour is a blend of several strategies. Next you will build a blend of just two and see that the same 45% can come from very different mixtures.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'Two strategies, one number',
      body: c => md`
Suppose only two strategies exist: a share $r$ of children choose **at random** (each box with probability 1/3) and the rest **follow the majority**. The bars compare what this mixture predicts with what the children did.

Move the slider until the predicted share choosing the majority colour matches the observed ${pct(c.majShare, 1)}.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          height: 280, controls: [{ id: 'r', label: 'share choosing at random, r', min: 0, max: 1, step: 0.01, value: 0 }],
          view: s => {
            const t = c.twoProbs(s.r);
            return {
              x: [-0.6, 2.6], y: [0, 1], xCats: CHOICES, yLabel: 'share of children',
              bars: [{ xs: [-0.19, 0.81, 1.81], hs: t, width: 0.36, color: 0 }, { xs: [0.19, 1.19, 2.19], hs: c.shareY, width: 0.36, color: 1 }],
              legend: [{ label: 'two-strategy mixture', color: 0, kind: 'box' }, { label: 'observed', color: 1, kind: 'box' }],
              readout: md`Predicted majority-colour share: **${pct(t[1], 1)}**. Observed: **${pct(c.majShare, 1)}**.`,
              out: { pm: t[1] },
            };
          },
        },
      }),
      goal: c => `Match the predicted majority-colour share to the observed ${pct(c.majShare, 1)} (within one percentage point).`,
      done: (c, w) => Math.abs(w.pm - c.majShare) < 0.01,
      solution: c => ({ r: c.rSolRound }),
      hints: [md`At $r = 0$ everyone follows the majority, so the predicted share is 100%. Raise $r$ and it falls towards one third.`],
      feedback: {
        right: (c, w) => md`
With ${pct(w.r, 0)} random choosers and ${pct(1 - w.r, 0)} majority-followers, the mixture predicts the right majority share. The majority-followers are only ${pct(1 - w.r, 0)} of children, far below ${pct(c.majShare, 0)}.

But look at the other two bars: this mixture predicts ${pct(c.twoProbs(w.r)[0], 0)} choosing the unchosen colour and the data show ${pct(c.shareY[0], 0)}. One summary number cannot pick a mixture. The full pattern of choices, and the order the colours were shown, can.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'Five strategies, five choice patterns',
      body: md`
A **strategy** is a hypothesis about how a mind turns what it saw into a choice. Each strategy implies a probability for each box. The table shows five, for a child who was shown the **majority** colour first (change the control to see the other order).

- **follow the majority** copies the colour three demonstrators chose;
- **follow the minority** copies the colour one demonstrator chose;
- **maverick** picks the unchosen colour;
- **random** picks each box with probability 1/3, ignoring the demonstrators;
- **follow the first** copies the first colour shown.

Only the last row changes with the order. That is what lets the data tell it apart from the first two.`,
      widget: () => ({
        type: 'heat',
        params: {
          rows: STRATS, cols: CHOICES, cellText: true, digits: 2, clip: [0, 1],
          controls: [{ id: 'order', label: 'colour shown first', options: ['majority colour', 'minority colour'], value: 'majority colour' }],
          values: s => strategyRows(s.order === 'majority colour' ? 1 : 0),
        },
      }),
    },
    {
      kind: 'read', phase: 'name',
      title: 'Add up over the hidden strategy',
      body: md`
Each child has some strategy $s$, unknown to you. Give the five strategies shares $p_1, \dots, p_5$ that sum to 1, with a weak Dirichlet prior (all concentrations 4). The chance of choice $j$ **averages over the strategy** the child might be using:

$$\qa{\Pr(y = j)} = \sum_{s=1}^{5} \qb{p_s}\,\qc{\Pr(j \mid s)}$$

[[a:the probability of the choice]] is a sum of [[b:the share of each strategy]] times [[c:the probability that strategy gives that choice]]. This is the marginalising you met for zero inflation, with five routes to a choice instead of two. The strategy is never sampled, only summed out.

This is a **mixture of process models**, not a GLM. There is no linear predictor and no link. The parameters are shares of kinds of mind, and each strategy is a theory written down before looking at the data.`,
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example: one child, five routes',
      body: c => md`
Take shares $p = (${c.ex.p.map(v => fmt(v, 2)).join(', ')})$ for (majority, minority, maverick, random, first). A child was shown the **majority** colour first. What is the probability that this child picks the majority colour?`,
      lines: [
        c => md`Follow the majority picks it for sure: $${fmt(c.ex.p[0], 2)} \times 1 = ${fmt(c.ex.p[0], 2)}$.`,
        c => md`Follow the first also picks it, because the majority colour came first: $${fmt(c.ex.p[4], 2)} \times 1 = ${fmt(c.ex.p[4], 2)}$.`,
        c => md`Random picks it a third of the time: $${fmt(c.ex.p[3], 2)} \times \tfrac{1}{3} = ${fmt(c.ex.p[3] / 3, 3)}$. Minority and maverick contribute 0.`,
        c => md`Add the routes: $${fmt(c.ex.p[0], 2)} + ${fmt(c.ex.p[4], 2)} + ${fmt(c.ex.p[3] / 3, 3)} = ${fmt(c.ex.theta[1], 3)}$.`,
      ],
      ask: md`Why are the routes added, not multiplied?`,
      options: [
        { text: 'A child uses one strategy, so the routes are alternatives: the choice arises through the first or the second or the third', correct: true, why: md`Alternative, exclusive routes to one outcome add. Multiplying would be the probability of using several strategies at once.` },
        { text: 'Adding keeps the answer below 1, which multiplying cannot do', misconception: 'multiply-strategies', why: md`Products of probabilities are also below 1. The reason is what the routes mean, not the size of the result.` },
        { text: 'The strategies are independent of each other', why: md`Independence is not the point. A child has one strategy, so the strategies are mutually exclusive, which is the opposite of independent.` },
      ],
    },
    {
      kind: 'numeric', phase: 'practice', id: 'p-unchosen', support: true,
      body: c => md`
Shares of (majority, minority, maverick, random, first): $(${c.pr1.p.map(v => fmt(v, 1)).join(', ')})$. Only the maverick and the random strategy can pick the unchosen colour, with probabilities 1 and 1/3:

$$\Pr(\text{unchosen}) = p_{\text{maverick}} + \tfrac{1}{3}\,p_{\text{random}}$$

What is the probability that a child picks the unchosen colour?`,
      answer: c => ({ value: c.pr1.value, tol: 0.01 }),
      digits: 2,
      hints: [md`Maverick contributes its whole share. Random contributes a third of its share.`],
      feedback: {
        right: c => md`$${fmt(c.pr1.p[2], 1)} + ${fmt(c.pr1.p[3], 1)}/3 = ${fmt(c.pr1.value, 2)}$.`,
        wrong: c => md`Maverick adds ${fmt(c.pr1.p[2], 1)}, random adds ${fmt(c.pr1.p[3], 1)} / 3 = ${fmt(c.pr1.p[3] / 3, 2)}. The sum is ${fmt(c.pr1.value, 2)}.`,
      },
    },
    {
      kind: 'numeric', phase: 'practice', id: 'p-minority-first',
      body: c => md`
Shares of (majority, minority, maverick, random, first): $(${c.pr2.p.map(v => fmt(v, 1)).join(', ')})$. A child was shown the **minority** colour first. What is the probability that this child picks the minority colour?`,
      answer: c => ({ value: c.pr2.value, tol: 0.01 }),
      digits: 2,
      hints: [md`Which strategies pick the minority colour when it was shown first? Follow the first now copies the minority colour.`, md`Three strategies contribute: minority, follow the first, and a third of random.`],
      feedback: {
        right: c => md`$${fmt(c.pr2.p[1], 1)} + ${fmt(c.pr2.p[4], 1)} + ${fmt(c.pr2.p[3], 1)}/3 = ${fmt(c.pr2.value, 2)}$.`,
        wrong: c => md`With the minority colour shown first, follow the first picks it too. Add the minority share ${fmt(c.pr2.p[1], 1)}, the follow-the-first share ${fmt(c.pr2.p[4], 1)} and a third of random, ${fmt(c.pr2.p[3] / 3, 2)}: ${fmt(c.pr2.value, 2)}.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'read-posterior',
      title: 'Reading strategy shares',
      body: c => md`
The figure shows 89% posterior intervals for the five strategy shares, fitted to the ${c.N} simulated children (Metropolis sampling). The dots are the shares used to simulate the data, which a real study would not know.

${pct(c.majShare, 0)} of children chose the majority colour. What does the posterior say about the share of **majority-followers**?`,
      widget: c => ({
        type: 'fnplot',
        params: {
          height: 300,
          view: () => ({
            x: [0, 0.5], y: [-0.5, 4.5], xLabel: 'share of children using the strategy', yCats: STRATS,
            intervals: c.post.map((s, k) => ({ y: k, lo: s.lo, hi: s.hi, mid: s.mean, color: 0 })),
            points: [{ xs: c.pTrue, ys: [0, 1, 2, 3, 4], color: 2, r: 4, label: 'share used to simulate' }],
            legend: [{ label: '89% interval, posterior mean', color: 0, kind: 'line' }, { label: 'share used to simulate', color: 2, kind: 'dot' }],
          }),
        },
      }),
      options: c => [
        { text: `About ${pct(c.post[0].mean, 0)}, far below the ${pct(c.majShare, 0)} of majority choices`, correct: true, why: md`The posterior mean is ${pct(c.post[0].mean, 0)} with an 89% interval from ${pct(c.post[0].lo, 0)} to ${pct(c.post[0].hi, 0)}. Following the first and random choosing account for most of the other majority choices.` },
        { text: `About ${pct(c.majShare, 0)}, because that is how many chose the majority colour`, misconception: 'behaviour-is-strategy', why: md`That reads the behaviour as the strategy. Other strategies also produce majority choices, and the model accounts for them.` },
        { text: `Anywhere from 0% to ${pct(c.majShare, 0)}: the data cannot say`, why: md`The data do constrain it: the interval is ${pct(c.post[0].lo, 0)} to ${pct(c.post[0].hi, 0)}. Order of presentation is what separates follow the majority from follow the first.` },
      ],
      hints: [md`Look at the first row of the figure, not at the choice shares.`],
    },
    {
      kind: 'choice', phase: 'practice', id: 'why-random-wide',
      title: 'Why is the random share so uncertain?',
      body: c => md`
In the figure of intervals, the **random** strategy has the widest interval, about ${pct(c.widthRandom, 0)} wide. The follow-the-first interval is about ${pct(c.widthFirst, 0)} wide. In the posterior draws, the random share is negatively correlated with the maverick share (${fmt(c.corRandomMaverick, 2)}) and with the follow-the-majority share (${fmt(c.corRandomMajority, 2)}).

Why?`,
      options: c => [
        { text: 'Choosing at random predicts the same choice probabilities as an equal blend of follow the majority, follow the minority and maverick, so the data cannot tell them apart', correct: true, why: md`Take $${fmt(3 * c.shiftD, 2)}$ from random and give $${fmt(c.shiftD, 2)}$ to each of those three. Every choice probability, in both orders, is unchanged (the largest change is zero to machine precision). Only the prior leans on the split, so the posterior stretches along that trade-off.` },
        { text: 'Random choosers are rare, so there are too few of them to count', misconception: 'more-children-fixes-it', why: md`Share size is not the cause. The same blend of the other three strategies would give the same data however many children there were, so more children would not separate them.` },
        { text: 'The sampler did not converge for that parameter', why: md`The Metropolis run accepted ${pct(c.acceptRate, 0)} of proposals and the interval is a correct summary of the posterior. The width is real: the data are compatible with a wide range of splits.` },
      ],
      hints: [md`What would a group of children look like in which a third each chose the majority, minority and unchosen colours on purpose?`],
    },
    {
      kind: 'numeric', phase: 'transfer', id: 'quiz-guess-mixture',
      title: 'The same idea in a quiz',
      body: c => md`
A multiple-choice test has ${c.quiz.k} options per question, one correct. Each student either **knows** the answer and gets it right, or **guesses** at random among the ${c.quiz.k} options. In a class, **${pct(c.quiz.obs, 0)}** of answers to one question are correct.

What share of students know the answer? (The hidden state is know or guess; the observation is right or wrong.)`,
      answer: c => ({ value: c.quiz.know, tol: 0.015 }),
      digits: 2,
      hints: [md`Write the chance of a correct answer as a sum over the two routes: know, or guess and happen to be right.`, c => md`$\text{share correct} = p + (1 - p)/${c.quiz.k}$. Solve for $p$.`],
      feedback: {
        right: c => md`$p + (1 - p)/${c.quiz.k} = ${fmt(c.quiz.obs, 2)}$ gives $p = (${fmt(c.quiz.obs, 2)} - ${fmt(1 / c.quiz.k, 2)})/(1 - ${fmt(1 / c.quiz.k, 2)}) = ${fmt(c.quiz.know, 2)}$. Fewer students know the answer than the ${pct(c.quiz.obs, 0)} correct: guessers are right too, the same pattern as the colour boxes.`,
        wrong: c => md`Guessers are right a quarter of the time, so some correct answers are lucky. Solve $p + (1 - p)/${c.quiz.k} = ${fmt(c.quiz.obs, 2)}$: $p = ${fmt(c.quiz.know, 2)}$, not ${fmt(c.quiz.obs, 2)}.`,
      },
    },
    {
      kind: 'choice', phase: 'transfer', id: 'design-order',
      title: 'A design that cannot separate two strategies',
      body: c => md`
A new version of the experiment always shows the **majority** colour first, to every child. The strategy shares are the same as before. Compared with the version that mixes the order, what changes about what the data can tell you?`,
      options: c => [
        { text: 'Follow the majority and follow the first now predict identical choices, so only their sum can be learned', correct: true, why: md`When the majority colour always comes first, both strategies always pick it. Moving a tenth of the share from one to the other changes no choice probability (no change at all). With both orders present the same move changes some probability by ${fmt(c.swapGapBoth, 2)}, so the mixed order is what identifies them.` },
        { text: 'Nothing: the model has five shares and the data have three choices, in both versions', misconception: 'more-children-fixes-it', why: md`With both orders the data have six cells (three choices by two orders), and the model separates the five shares. With one order there are only three cells, two of which are free, and two strategies coincide.` },
        { text: 'The data now identify follow the first better, because every child saw the same thing', why: md`The opposite: with a single order, follow the first is indistinguishable from follow the majority. The variation in what children saw is what separates them.` },
      ],
      hints: [md`Under which strategies does the order of presentation change the choice?`],
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-hidden-minds',
      title: 'From memory',
      body: md`Without looking back: why is the share of children who made a choice not the share who used the strategy that produces it? How does a mixture model recover the strategy shares, and what can still go wrong?`,
      model: md`
Several strategies can produce the same choice, so the share making a choice mixes all of them. The model gives each strategy a share and the probability of each choice under it, then adds over strategies to get the likelihood. The strategy is summed out, never sampled.

What the data cannot separate stays uncertain: random choosing looks like an equal blend of three deterministic strategies, and a design that always shows the same order cannot split follow the majority from follow the first. The shares are conditional on the strategy list being right.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: c => md`
- Behaviour is not strategy. ${pct(c.majShare, 0)} of simulated children chose the majority colour, but the posterior for majority-followers is about ${pct(c.post[0].mean, 0)}.
- Write each strategy as the probability of each choice it implies, give the strategies shares with a Dirichlet prior, and **add over strategies** to get the likelihood of a choice: $\Pr(y=j) = \sum_s p_s \Pr(j \mid s)$.
- It is a **mixture of process models**, not a GLM: the parameters are shares of kinds of mind, and each strategy is a theory.
- What strategies predict identically cannot be separated by the data: random choosing against a blend of three deterministic strategies, or follow the majority against follow the first if order never varies. Design the experiment to break such ties.
- The shares are conditional on the list of strategies. A strategy you left out is attributed to the ones you included.

Next: a second model built from a scientific process, a growth equation for chimpanzees cracking nuts.`,
    },
  ],
};
