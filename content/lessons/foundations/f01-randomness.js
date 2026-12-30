import { md, fmt, pct } from '../../../app/runtime/md.js';

// Length of the longest run of identical neighbours in an array.
function longestRun(xs) {
  let best = 0, cur = 0;
  for (let i = 0; i < xs.length; i++) {
    cur = i > 0 && xs[i] === xs[i - 1] ? cur + 1 : 1;
    if (cur > best) best = cur;
  }
  return best;
}

// Exact P(longest run of heads or tails <= m) in n fair flips, by tracking the current run length.
function probMaxRunAtMost(n, m) {
  let p = new Array(m + 1).fill(0);
  p[1] = 1;
  for (let i = 1; i < n; i++) {
    const q = new Array(m + 1).fill(0);
    for (let r = 1; r <= m; r++) {
      q[1] += 0.5 * p[r];
      if (r + 1 <= m) q[r + 1] += 0.5 * p[r];
    }
    p = q;
  }
  return p.reduce((a, b) => a + b, 0);
}

const big = n => n.toLocaleString('en-US');
const show = flips => flips.map(f => (f ? 'H' : 'T')).join('');

export default {
  id: 'f01-randomness',
  title: 'Randomness and long-run frequency',
  track: 'foundations',
  minutes: 12,
  question: 'No one can predict a single coin flip. So what exactly does "the probability of heads is 0.5" claim?',
  summary: 'Say what a probability means as a long-run frequency, explain why proportions settle without the coin having a memory, and recognise the gambler\'s fallacy and the streaks that real randomness produces.',
  prereqs: [],
  sources: [{ text: 'Foundations: probability as long-run relative frequency, independence and runs. Every number in this lesson comes from a seeded coin-flip simulation or an exact calculation.' }],
  misconceptions: {
    'long-run-exact': 'Expecting the observed proportion to equal the probability exactly',
    'hot-hand':'Expecting a streak in independent events to continue',
    'streak-vs-next': 'Giving the probability of the whole streak when asked about the next outcome alone',
    'random-looks-even': 'Expecting a short random sequence to alternate and avoid streaks',
    'count-evens-out': 'Thinking the count of heads closes in on exactly half as flips accumulate',
  },

  setup({ E }) {
    const flipsOf = (seed, n) => { const r = new E.RNG(seed); return Array.from({ length: n }, () => r.bernoulli(0.5)); };

    // Hook: ten flips.
    const first = flipsOf('f01-first', 10);
    const firstHeads = E.summary.sum(first);

    // Running proportions for the figure: three sequences per press of "New sequences".
    const NAMES = ['A', 'B', 'C'];
    const runs = (again, n) => NAMES.map((name, j) => {
      const r = new E.RNG(`f01-run-${again}-${j}`);
      const xs = [], ys = [];
      let heads = 0, next = 1, at10 = NaN;
      for (let i = 1; i <= n; i++) {
        heads += r.bernoulli(0.5);
        if (i === 10) at10 = heads / 10;
        if (i === next || i === n) { xs.push(i); ys.push(heads / i); next = Math.max(i + 1, Math.ceil(i * 1.03)); }
      }
      return { name, xs, ys, final: heads / n, at10 };
    });

    // Worked example: an early excess of heads is diluted, not repaid.
    const ex = { n1: 100, h1: 60, n2: 9900 };
    ex.h2 = ex.n2 / 2;
    ex.excess1 = ex.h1 - ex.n1 / 2;
    ex.prop1 = ex.h1 / ex.n1;
    ex.n = ex.n1 + ex.n2;
    ex.h = ex.h1 + ex.h2;
    ex.prop = ex.h / ex.n;
    ex.excess = ex.h - ex.n / 2;

    // Count versus proportion: exact spread of the number of heads.
    const sdCount = n => Math.sqrt(E.dist.binomial(n, 0.5).variance);
    const nSmall = 100, nBig = 10000;

    // Gambler's fallacy: what follows five heads in a row, in one long sequence?
    const nLong = 200000, streak = 5;
    const long = flipsOf('f01-long', nLong);
    let after = 0, afterHeads = 0, run = 0;
    for (let i = 0; i < nLong; i++) {
      if (run >= streak) { after++; afterHeads += long[i]; }
      run = long[i] ? run + 1 : 0;
    }

    // Longest run in 100 flips: seeded simulation, cross-checked against the exact calculation.
    const nFlips = 100, reps = 20000;
    const rr = new E.RNG('f01-longest');
    const longest = [];
    for (let k = 0; k < reps; k++) longest.push(longestRun(Array.from({ length: nFlips }, () => rr.bernoulli(0.5))));
    const runMedian = E.summary.median(longest);
    const runCut = 5;
    const shareAtLeastCut = longest.filter(v => v >= runCut).length / reps;
    const exactAtLeastCut = 1 - probMaxRunAtMost(nFlips, runCut - 1);
    const lowQ = E.summary.quantile(longest, 0.05), highQ = E.summary.quantile(longest, 0.95);
    const drawLongest = rng => longestRun(Array.from({ length: nFlips }, () => rng.bernoulli(0.5)));

    // Real versus invented sequence of 20.
    const nShort = 20;
    let real = null;
    for (let i = 0; !real; i++) {
      const f = flipsOf(`f01-real-${i}`, nShort), h = E.summary.sum(f);
      if (longestRun(f) >= 4 && h >= 9 && h <= 11) real = f;
    }
    const fake = 'HTHHTHTTHTHHTHTTHTHH'.split('').map(ch => (ch === 'H' ? 1 : 0));
    const pShortRuns = probMaxRunAtMost(nShort, longestRun(fake));
    const pRealRuns = 1 - probMaxRunAtMost(nShort, 3);

    // Transfer: a roulette wheel with one green pocket.
    const wheel = { pockets: 37, red: 18, streak: 8 };
    wheel.pRed = wheel.red / wheel.pockets;
    wheel.pRun = wheel.pRed ** (wheel.streak + 1);

    return {
      first: show(first), firstHeads, firstProp: firstHeads / 10,
      runs, NAMES, ex,
      nSmall, nBig, sdCountSmall: sdCount(nSmall), sdCountBig: sdCount(nBig), sdPropSmall: sdCount(nSmall) / nSmall, sdPropBig: sdCount(nBig) / nBig,
      nLong, streak, after, afterHeads, afterShare: afterHeads / after,
      pTwo: 0.5 ** 2, pFive: 0.5 ** 5,
      nFlips, reps, runMedian, runCut, shareAtLeastCut, exactAtLeastCut, lowQ, highQ, drawLongest,
      nShort, real: show(real), fake: show(fake), realRun: longestRun(real), fakeRun: longestRun(fake),
      realHeads: E.summary.sum(real), fakeHeads: E.summary.sum(fake),
      pShortRuns, pRealRuns, wheel,
    };
  },

  claims: [
    c => c.first.length === 10 && c.firstHeads >= 0 && c.firstHeads <= 10,
    // the worked example: the excess of 10 heads is still there, and the proportion is 0.501
    c => c.ex.excess1 === 10 && c.ex.excess === 10 && c.ex.n === 10000 && c.ex.h === 5010,
    c => Math.abs(c.ex.prop1 - 0.6) < 1e-12 && Math.abs(c.ex.prop - 0.501) < 1e-12,
    c => c.sdCountSmall === 5 && c.sdCountBig === 50,
    c => Math.abs(c.sdPropSmall - 0.05) < 1e-12 && Math.abs(c.sdPropBig - 0.005) < 1e-12,
    // after five heads the next flip is still heads about half the time
    c => c.after > 5000 && Math.abs(c.afterShare - 0.5) < 0.015,
    c => c.pTwo === 0.25 && c.pFive === 1 / 32,
    // the longest run in 100 flips is typically 6 or 7, and a run of 5 or more is close to certain
    c => c.runMedian >= 6 && c.runMedian <= 7 && Number.isInteger(c.runMedian),
    c => Math.abs(c.shareAtLeastCut - c.exactAtLeastCut) < 0.005,
    c => c.exactAtLeastCut > 0.95,
    c => c.lowQ >= 4 && c.highQ <= 12 && c.lowQ < c.highQ,
    // the invented sequence has no run longer than 2, which is rare; the real one has a run of 4 or more
    c => c.fakeRun === 2 && c.realRun >= 4,
    c => c.realHeads >= 9 && c.realHeads <= 11 && c.fakeHeads >= 9 && c.fakeHeads <= 11,
    c => c.pShortRuns < 0.03 && c.pRealRuns > 0.7,
    c => c.runs(0, 5000).every(s => Math.abs(s.final - 0.5) < 0.03),
    c => c.wheel.pRed > 0.48 && c.wheel.pRed < 0.49 && c.wheel.pRun < 0.002,
  ],

  steps: [
    {
      kind: 'read', phase: 'hook',
      title: 'Ten flips nobody could predict',
      body: c => md`
A fair coin was flipped ten times (H is heads, T is tails). The flips are simulated:

\`${c.first}\`

That is ${c.firstHeads} heads out of 10, a proportion of ${fmt(c.firstProp, 1)}. Nobody could have predicted any single one of those flips, and nobody could have predicted the ${c.firstHeads} either.

A process like this, where individual outcomes cannot be predicted, is called **random**. Yet people say "the probability of heads is 0.5" as if it were a fact about the coin. The question is what that sentence claims.`,
    },
    {
      kind: 'predict', phase: 'hook',
      title: 'Keep flipping',
      body: md`
Suppose you keep flipping: not 10 times but 10,000 times, tracking the **proportion** of heads so far (heads divided by flips) as you go.

What do you expect that proportion to do?`,
      options: [
        { text: 'Wander at first, then settle close to 0.5', correct: true, why: md`Early on, each flip moves the proportion a lot. Later, one more flip barely changes it, and the proportion stays near 0.5.` },
        { text: 'Reach exactly 0.5 and stay there', misconception: 'long-run-exact', why: md`It gets close, but it has no reason to hit 0.5 exactly, and it keeps moving a little with every flip.` },
        { text: 'Keep swinging as widely as it did in the first ten flips', why: md`With 10 flips, a proportion of 0.3 or 0.7 is unremarkable. With 10,000 flips it essentially never happens.` },
      ],
      reveal: md`Next you will watch three such sequences and see which of these happens.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'Three sequences',
      body: md`
Three separate sequences of simulated flips, A, B and C. Each line shows the proportion of heads so far. The horizontal axis is stretched so that the early flips are visible (each tick is ten times the one before).

Raise the number of flips. Press "New sequences" a few times on the way and see what changes and what does not.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          xLog: true, height: 320,
          controls: [
            { id: 'n', label: 'number of flips', min: 50, max: 10000, step: 50, value: 50 },
            { id: 'again', label: 'New sequences', type: 'button' },
          ],
          view: s => {
            const seqs = c.runs(s.again, s.n);
            const dev = Math.max(...seqs.map(q => Math.abs(q.final - 0.5)));
            const early = seqs.map(q => q.at10);
            return {
              x: [1, 10000], y: [0, 1], xLabel: 'flips so far', yLabel: 'proportion of heads so far',
              curves: [
                ...seqs.map((q, j) => ({ x: q.xs, y: q.ys, color: 0, dash: j === 1 ? '7 3' : j === 2 ? '2 3' : '', width: 1.8 })),
                { x: [1, 10000], y: [0.5, 0.5], color: 1, dash: true, width: 2 },
              ],
              texts: [
                { x: 10000, y: 0.5, anchor: 'end', dx: -6, dy: 18, text: 'probability of heads: 0.5' },
                { x: 1, y: 0.94, dx: 8, text: 'solid, dashed, dotted: sequences A, B, C' },
              ],
              readout: md`After **${big(s.n)}** flips the proportions are ${seqs.map(q => `${q.name}: **${q.final.toFixed(3)}**`).join(', ')}. After the first 10 flips they were ${early.map(v => v.toFixed(1)).join(', ')}.`,
              out: { maxDev: dev, earlyLo: Math.min(...early), earlyHi: Math.max(...early) },
            };
          },
        },
      }),
      goal: 'Raise the number of flips to at least 5,000.',
      done: (c, w) => w.n >= 5000, explainAfterGoal: true,
      solution: { n: 5000 },
      hints: [md`Drag the "number of flips" slider to the right.`],
      feedback: {
        right: (c, w) => md`
After ${big(w.n)} flips, the largest gap from 0.5 across the three sequences is about **${w.maxDev.toFixed(3)}**. After their first 10 flips, the same three sequences stood anywhere from ${fmt(w.earlyLo, 1)} to ${fmt(w.earlyHi, 1)}.

Each sequence follows its own path. Over many flips the proportion tends towards 0.5. The next flip is still unpredictable.`,
      },
    },
    {
      kind: 'predict', phase: 'explore', input: 'numeric',
      title: 'How streaky is a fair coin?',
      body: c => md`
The proportion settles. That does not mean the flips alternate neatly on the way.

A **run** is a stretch of identical outcomes in a row: \`HHH\` is a run of 3, and so is \`TTT\`.

You flip a fair coin ${c.nFlips} times and look for the longest run of either kind. How long do you expect the **longest run** to be? Give your best guess.`,
      answer: c => ({ value: c.runMedian, tol: 1 }),
      digits: 0,
      hints: [md`There are almost 100 places where a run could start.`],
      reveal: c => md`
In ${big(c.reps)} simulated sequences of ${c.nFlips} flips, the middle value of the longest run was **${c.runMedian}**, and 90% of sequences had a longest run between ${c.lowQ} and ${c.highQ}.

Most people guess lower. Random sequences are streakier than intuition expects.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'Count the streaks',
      body: c => md`
Each press flips a simulated fair coin ${c.nFlips} times and records the longest run. The highlighted bars are sequences whose longest run was **${c.runCut} or more**.

Build up the picture and watch that share.`,
      widget: c => ({
        type: 'sim',
        params: {
          seed: 3, draw: c.drawLongest, discrete: true, x: [2, 16], statLabel: `longest run in ${c.nFlips} flips`,
          tail: () => ({ from: c.runCut, dir: 'ge', label: `sequences with a run of ${c.runCut} or more` }),
          batches: [1, 100, 1000],
        },
      }),
      goal: 'Record at least 2,000 sequences.',
      done: (c, w) => w.n >= 2000,
      solution: { n: 2000 },
      hints: [md`Press +1,000 twice.`],
      feedback: {
        right: (c, w) => md`
Of your ${big(w.n)} sequences, ${big(w.tailCount)} (**${pct(w.tailFrac, 1)}**) contained a run of ${c.runCut} or more. The exact probability is ${pct(c.exactAtLeastCut, 1)}.

A run of ${c.runCut} somewhere in ${c.nFlips} flips is not a sign that anything unusual is going on. Its *absence* would be the surprise.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'Probability is a long-run frequency',
      body: md`
The **probability** of an outcome is the proportion of times it happens in a very long run of repetitions: its **long-run frequency**.

$$\qa{\text{proportion of heads so far}} = \frac{\text{heads so far}}{\text{flips so far}} \;\longrightarrow\; \qb{P(\text{heads})}$$

In the line plot, [[a:each wandering line]] is the left-hand side for one sequence, and [[b:the level dashed line]] is the probability it approaches.

"The probability of heads is 0.5" is therefore not a statement about the next flip. It is a statement about what the proportion of heads approaches over many flips. That the proportion settles this way is called the **law of large numbers**.`,
    },
    {
      kind: 'read', phase: 'name',
      title: 'Flips have no memory',
      body: c => md`
Two events are **independent** when knowing one tells you nothing about the other. Separate flips of a coin are independent: the coin is the same object on every flip, and nothing in it records what came before.

For independent events, the probability that *all* of them happen is the product of their probabilities. Two heads in a row:

$$P(\text{H then H}) = 0.5 \times 0.5 = ${fmt(c.pTwo, 2)}$$

Independence is also why streaks are common. Nothing stops a run once it has started, so in ${c.nFlips} flips a run of ${c.runCut} or more turns up ${pct(c.exactAtLeastCut)} of the time, as the histogram showed.`,
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example: where does an early excess go?',
      body: c => md`
A fair coin starts with a lucky stretch: **${c.ex.h1} heads in the first ${c.ex.n1} flips**. Suppose the next ${big(c.ex.n2)} flips then split perfectly evenly. What is the proportion of heads after all ${big(c.ex.n)} flips, and what happened to the early excess?`,
      lines: [
        c => md`After ${c.ex.n1} flips the proportion is $${c.ex.h1}/${c.ex.n1} = ${fmt(c.ex.prop1, 2)}$. Half of ${c.ex.n1} is ${c.ex.n1 / 2}, so there is an excess of **${c.ex.excess1} heads**.`,
        c => md`The next ${big(c.ex.n2)} flips add ${big(c.ex.h2)} heads: exactly half, so no excess of tails.`,
        c => md`Total: $${c.ex.h1} + ${c.ex.h2} = ${c.ex.h}$ heads in ${big(c.ex.n)} flips. The proportion is $${c.ex.h}/${c.ex.n} = ${fmt(c.ex.prop, 3)}$.`,
        c => md`Half of ${big(c.ex.n)} is ${big(c.ex.n / 2)}, so the excess is still **${c.ex.excess} heads**. Nothing was paid back, and the proportion went from ${fmt(c.ex.prop1, 2)} to ${fmt(c.ex.prop, 3)} anyway.`,
      ],
      ask: md`Why did the proportion move so close to 0.5 although the excess of heads never shrank?`,
      options: c => [
        { text: 'The same excess is divided by a much larger number of flips, so it counts for less and less', correct: true, why: md`$${c.ex.excess1}/${c.ex.n1}$ is a large share and $${c.ex.excess}/${c.ex.n}$ is a tiny one. The proportion settles by **dilution**: early luck is swamped, not cancelled.` },
        { text: 'The later flips produced extra tails to balance the early heads', misconception: 'gamblers-fallacy', why: md`They did not: the later flips split exactly evenly, and the excess of ${c.ex.excess} heads is still there at the end. The coin never compensates.` },
        { text: `The excess of heads fell from ${c.ex.excess1} to almost zero`, misconception: 'slip', why: md`Check the last line: the count is still ${c.ex.excess} above half. Only the proportion changed.` },
      ],
    },
    {
      kind: 'numeric', phase: 'practice', id: 'five-heads', support: true,
      title: 'Before the flips',
      body: md`
Separate coin flips are independent, so the probability that all of them come up heads is the product of the single-flip probabilities. Two heads in a row: $0.5 \times 0.5 = 0.25$.

You are about to flip a fair coin five times. What is the probability of getting **five heads**?`,
      answer: c => ({ value: c.pFive, tol: 0.0015 }),
      digits: 3,
      hints: [md`Multiply 0.5 by itself, once per flip.`, md`$0.5 \times 0.5 \times 0.5 \times 0.5 \times 0.5$`],
      feedback: {
        right: c => md`$0.5^5 = 1/32 \approx ${fmt(c.pFive, 3)}$. Rare, when you ask *before* flipping. Once some of the flips have happened, they are no longer uncertain, and only the remaining flips enter the product.`,
        wrong: md`For independent flips, multiply: $0.5 \times 0.5 \times 0.5 \times 0.5 \times 0.5 = 0.5^5$.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'after-streak',
      title: 'After the flips',
      body: md`
A fair coin has just come up heads **five times in a row**.

What is the probability that the next flip is heads?`,
      options: c => [
        { text: 'Less than 0.5: tails is due', misconception: 'gamblers-fallacy', why: md`This is the **gambler's fallacy**. The coin has no memory and no mechanism for evening things out. In a simulated sequence of ${big(c.nLong)} flips, a run of ${c.streak} heads was followed by another flip ${big(c.after)} times, and that flip was heads in ${pct(c.afterShare, 1)} of them.` },
        { text: 'Exactly 0.5', correct: true, why: md`The coin is the same coin it was six flips ago. In a simulated sequence of ${big(c.nLong)} flips, a run of ${c.streak} heads was followed by another flip ${big(c.after)} times, and that flip was heads in **${pct(c.afterShare, 1)}** of them.` },
        { text: 'More than 0.5: heads is on a streak', misconception: 'hot-hand', why: md`A streak would carry information only if you doubted the coin was fair. For a coin known to be fair, the past flips change nothing. In a simulated sequence of ${big(c.nLong)} flips, the flip after ${c.streak} heads was heads in ${pct(c.afterShare, 1)} of ${big(c.after)} cases.` },
        { text: `About ${fmt(0.5 ** 6, 3)}: six heads in a row is very unlikely`, misconception: 'streak-vs-next', why: md`That is the probability of six heads in a row asked *before any flip*. Five of those heads have already happened. The question is about one flip.` },
      ],
      hints: [md`Ask what physical mechanism could make the coin behave differently on the sixth flip.`],
    },
    {
      kind: 'choice', phase: 'practice', id: 'count-vs-proportion',
      title: 'Count or proportion?',
      body: c => md`
After ${c.nSmall} flips of a fair coin you expect about ${c.nSmall / 2} heads. After ${big(c.nBig)} flips you expect about ${big(c.nBig / 2)}.

In which sense does the longer sequence end up "closer to half"?`,
      options: c => [
        { text: 'The proportion is typically closer to 0.5, but the count of heads is typically further from exactly half', correct: true, why: md`With ${c.nSmall} flips, the number of heads typically misses ${c.nSmall / 2} by about ${fmt(c.sdCountSmall, 0)}. With ${big(c.nBig)} flips it typically misses ${big(c.nBig / 2)} by about ${fmt(c.sdCountBig, 0)}: ten times more. As proportions, those gaps are ${fmt(c.sdPropSmall, 2)} and ${fmt(c.sdPropBig, 3)}: ten times less. ("Typically" here is the standard deviation, a measure of spread defined in a later lesson.)` },
        { text: 'Both the proportion and the count of heads are typically closer to half', misconception: 'count-evens-out', why: md`The count does not home in on exactly half. Its typical gap from half grows from about ${fmt(c.sdCountSmall, 0)} heads at ${c.nSmall} flips to about ${fmt(c.sdCountBig, 0)} at ${big(c.nBig)} flips. Only the gap divided by the number of flips shrinks.` },
        { text: `Neither: ${big(c.nBig)} flips are just as variable as ${c.nSmall}`, why: md`The proportion of heads is far steadier with ${big(c.nBig)} flips: its typical gap from 0.5 falls from ${fmt(c.sdPropSmall, 2)} to ${fmt(c.sdPropBig, 3)}.` },
      ],
      hints: [md`A gap of 50 heads is large for 100 flips. How large is it as a share of 10,000 flips?`],
    },
    {
      kind: 'choice', phase: 'practice', id: 'real-or-invented',
      title: 'Which one is real?',
      body: c => md`
One of these sequences of ${c.nShort} flips came from a simulated fair coin. The other was written by hand to "look random".

- **Sequence 1:** \`${c.fake}\`
- **Sequence 2:** \`${c.real}\`

Which one came from the coin?`,
      options: c => [
        { text: 'Sequence 1', misconception: 'random-looks-even', why: md`Its longest run is only ${c.fakeRun}. Just ${pct(c.pShortRuns, 1)} of fair sequences of ${c.nShort} flips have no run longer than ${c.fakeRun}. It switches too often, which is the signature of a person avoiding streaks.` },
        { text: 'Sequence 2', correct: true, why: md`It contains a run of ${c.realRun}, and ${pct(c.pRealRuns, 0)} of fair sequences of ${c.nShort} flips have a run of 4 or more. Sequence 1 never repeats more than ${c.fakeRun} times, which only ${pct(c.pShortRuns, 1)} of fair sequences manage. (Each exact sequence of ${c.nShort} flips is equally likely. What differs is how common each *kind* of sequence is.)` },
        { text: 'There is no way to make an informed guess', why: md`You cannot be certain, but you can compare how common each kind of sequence is. Only ${pct(c.pShortRuns, 1)} of fair sequences of ${c.nShort} flips have no run longer than ${c.fakeRun}, as sequence 1 does.` },
      ],
      hints: [md`Find the longest run in each sequence, then recall how long runs get in real coin flips.`],
    },
    {
      kind: 'choice', phase: 'transfer', id: 'roulette-red',
      title: 'A different game',
      body: c => md`
A roulette wheel has **${c.wheel.pockets} pockets**: ${c.wheel.red} red, ${c.wheel.red} black and 1 green. Each spin lands in one pocket, all equally likely, and spins are independent.

Red has just come up **${c.wheel.streak} times in a row**. What is the probability that the next spin is red?`,
      options: c => [
        { text: `${c.wheel.red}/${c.wheel.pockets}, about ${fmt(c.wheel.pRed, 3)}, as on any spin`, correct: true, why: md`The wheel has ${c.wheel.red} red pockets out of ${c.wheel.pockets} on every spin, and independent spins carry no trace of earlier ones. The long-run frequency of red is ${fmt(c.wheel.pRed, 3)} whatever came before.` },
        { text: `Well below ${fmt(c.wheel.pRed, 3)}: black is overdue`, misconception: 'gamblers-fallacy', why: md`The wheel has no memory. The long-run share of red settles at ${fmt(c.wheel.pRed, 3)} because the streak is diluted by the spins that follow, not because black makes up for it.` },
        { text: `Well above ${fmt(c.wheel.pRed, 3)}: red is running hot`, misconception: 'hot-hand', why: md`The spins are stated to be independent and the pockets equally likely, so a streak tells you nothing about the next spin.` },
        { text: `About $${fmt(c.wheel.pRun, 4)}$: ${c.wheel.streak + 1} reds in a row is extremely unlikely`, misconception: 'streak-vs-next', why: md`$(${c.wheel.red}/${c.wheel.pockets})^{${c.wheel.streak + 1}}$ is the probability of ${c.wheel.streak + 1} reds in a row asked before the first spin. ${c.wheel.streak} of them have already happened. Only one spin is still uncertain.` },
      ],
      hints: [md`Count the red pockets. Has anything about the wheel changed since the first spin?`],
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-long-run',
      title: 'From memory',
      body: md`Without looking back: what does "the probability of heads is 0.5" mean, and why is it wrong to expect tails after a run of heads?`,
      model: md`
It means that over a very long run of flips the proportion of heads settles close to 0.5: probability is a long-run frequency, not a prediction of the next flip.

Flips are independent, so a run of heads changes nothing about the next flip. Expecting tails to be "due" is the gambler's fallacy. The proportion settles because early excesses are diluted by the growing number of flips, not because later flips cancel them. Streaks are a normal part of random sequences.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: c => md`
- A **random** process has unpredictable single outcomes but predictable long-run behaviour.
- The **probability** of an outcome is its **long-run frequency**: the proportion it settles to over many repetitions.
- The proportion settles by dilution, not by compensation. The count of heads typically drifts further from exactly half even as the proportion closes in on 0.5.
- **Independent** events do not inform each other, and their probabilities multiply. Believing that tails is "due" after a streak is the **gambler's fallacy**.
- Streaks are normal. In ${c.nFlips} fair flips the longest run is typically about ${c.runMedian}.

Next: what happens to a probability when you do learn something relevant, which is conditional probability.`,
    },
  ],
};
