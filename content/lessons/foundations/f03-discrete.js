import { md, fmt, pct } from '../../../app/runtime/md.js';

const big = n => n.toLocaleString('en-US');

export default {
  id: 'f03-discrete',
  title: 'Counting distributions: binomial, hypergeometric, Poisson',
  track: 'foundations',
  minutes: 13,
  question: 'A student guesses every answer on a ten-question quiz. How likely is a pass, and what decides which formula answers questions like that?',
  summary: 'Recognise which counting distribution fits a situation (binomial, hypergeometric or Poisson) and read a tail probability from it.',
  prereqs: ['f01-randomness', 'f02-conditional'],
  sources: [{ text: 'Foundations: the binomial, hypergeometric and Poisson distributions. Every probability is computed from the distribution functions in the engine; the quiz, town, committee and lottery are invented examples, and the overdispersion check is a seeded simulation.' }],
  misconceptions: {
    'with-replacement': 'Treating draws without replacement from a small pool as independent trials',
    'count-means-poisson': 'Assuming any count of events follows a Poisson distribution',
    'mean-is-most-likely': 'Expecting the mean count to be what happens most of the time',
  },

  setup({ E }) {
    const D = E.dist;

    // Binomial: a 10-question quiz, 5 options each, guessed blindly.
    const n = 10, optionsPerQ = 5, p = 1 / optionsPerQ, pass = 5;
    const b = D.binomial(n, p);
    const pmf = Array.from({ length: n + 1 }, (_, k) => b.pdf(k));
    const mode = E.summary.argmax(pmf);
    const tail = 1 - b.cdf(pass - 1);

    // Binomial mean question.
    const n2 = 20, p2 = 0.15;

    // Hypergeometric, worked example: a committee chosen by lot.
    const N = 40, K = 8, draws = 3;
    const pAll = D.hypergeometric(N, K, draws).pdf(draws);
    const pAllProduct = (K / N) * ((K - 1) / (N - 1)) * ((K - 2) / (N - 2));
    const pAllBinom = D.binomial(draws, K / N).pdf(draws);

    // Supported practice: two bulbs from a box.
    const box = { N: 20, K: 5, draws: 2 };
    box.p = D.hypergeometric(box.N, box.K, box.draws).pdf(box.draws);
    box.product = (box.K / box.N) * ((box.K - 1) / (box.N - 1));
    box.binom = (box.K / box.N) ** 2;

    // Small pool versus large pool: 20% successes, 10 drawn.
    const drawn = 10, share = 0.2;
    const hyperAt = Npool => D.hypergeometric(Npool, Math.round(Npool * share), drawn);
    const bin10 = D.binomial(drawn, share);
    const small = hyperAt(20), large = hyperAt(1000);
    const maxDiff = d => Math.max(...Array.from({ length: drawn + 1 }, (_, k) => Math.abs(d.pdf(k) - bin10.pdf(k))));

    // Poisson.
    const lamSd3 = 9, lamDemo = 2, chars = 1000;
    const poisBinDiff = Math.max(...Array.from({ length: 31 }, (_, k) => Math.abs(D.poisson(lamDemo).pdf(k) - D.binomial(chars, lamDemo / chars).pdf(k))));

    // Overdispersion: how large does the sample variance of 50 Poisson(4) counts get?
    const od = { plots: 50, mean: 4, variance: 19, reps: 10000 };
    const r = new E.RNG('f03-overdispersion');
    const vars = [];
    for (let i = 0; i < od.reps; i++) vars.push(E.summary.variance(Array.from({ length: od.plots }, () => r.poisson(od.mean))));
    od.maxVar = E.summary.max(vars);
    od.q99 = E.summary.quantile(vars, 0.99);

    // Transfer: a 6-from-49 lottery.
    const lot = { N: 49, K: 6, n: 6 };
    const lh = D.hypergeometric(lot.N, lot.K, lot.n), lb = D.binomial(lot.n, lot.K / lot.N);
    lot.p0 = lh.pdf(0);
    lot.p3 = 1 - lh.cdf(2);
    lot.p3Binom = 1 - lb.cdf(2);
    lot.mean = lh.mean;

    return {
      n, optionsPerQ, p, pass, pmf, mode, tail, binMean: b.mean, pmfSum: E.summary.sum(pmf),
      n2, p2, mean2: D.binomial(n2, p2).mean, pQuarter: 0.25, meanQuarter: D.binomial(n, 0.25).mean,
      N, K, draws, pAll, pAllProduct, pAllBinom, binomOver: pAllBinom / pAll, box,
      drawn, share, small0: small.pdf(0), bin0: bin10.pdf(0), smallSd: Math.sqrt(small.variance), binSd10: Math.sqrt(bin10.variance),
      smallDiff: maxDiff(small), largeDiff: maxDiff(large), smallK: Math.round(20 * share),
      lamSd3, sdAt9: Math.sqrt(D.poisson(lamSd3).variance), lamDemo, chars, poisBinDiff,
      od, lot,
    };
  },

  claims: [
    c => Math.abs(c.pmfSum - 1) < 1e-12,
    c => c.mode === 2 && Math.abs(c.binMean - 2) < 1e-12,
    c => c.tail > 0.03 && c.tail < 0.035,
    c => Math.abs(c.mean2 - 3) < 1e-12,
    c => c.meanQuarter === 2.5,
    // the product of conditional probabilities is the hypergeometric probability
    c => Math.abs(c.pAll - c.pAllProduct) < 1e-12 && c.pAll > 0.0056 && c.pAll < 0.0058,
    c => Math.abs(c.pAllBinom - 0.008) < 1e-12 && c.binomOver > 1.3 && c.binomOver < 1.5,
    c => Math.abs(c.box.p - c.box.product) < 1e-12,
    // the independent-draws shortcut is outside the tolerance of the practice question
    c => c.box.binom - c.box.p > 0.006,
    // small pool: clearly different from the binomial; large pool: nearly identical
    c => c.small0 < 0.05 && c.bin0 > 0.1 && c.smallSd < c.binSd10,
    c => c.smallDiff > 0.05 && c.largeDiff < 0.005,
    c => c.sdAt9 === 3,
    c => c.poisBinDiff < 0.001,
    // a variance of 19 is far outside what 50 Poisson counts with mean 4 produce
    c => c.od.maxVar < c.od.variance / 1.5 && c.od.q99 < 8,
    c => c.lot.p0 > 0.43 && c.lot.p0 < 0.44 && c.lot.p3 > 0.018 && c.lot.p3 < 0.019,
    c => c.lot.p3Binom > c.lot.p3 * 1.2,
  ],

  steps: [
    {
      kind: 'read', phase: 'hook',
      title: 'Guessing through a quiz',
      body: c => md`
A quiz has **${c.n} multiple-choice questions**. Each has ${c.optionsPerQ} options, one of them right. A student who has not prepared guesses every answer blindly, so each question is answered correctly with probability ${fmt(c.p, 1)}, independently of the others.

The pass mark is **${c.pass} correct**.

On average the student gets ${c.n} × ${fmt(c.p, 1)} = ${fmt(c.binMean, 0)} right. But the number correct is random: it could be 0, or 2, or, with luck, ${c.pass} or more.`,
    },
    {
      kind: 'predict', phase: 'hook', input: 'numeric',
      title: 'Pass by luck?',
      body: c => md`
${c.n} questions, each guessed correctly with probability ${fmt(c.p, 1)}, pass mark ${c.pass}.

What is the probability that the student **passes by pure guessing**? Give your gut answer, as a percentage or a decimal.`,
      answer: c => ({ value: c.tail, tol: 0.02 }),
      digits: 3,
      hints: [md`There is no need to calculate. Commit to a rough figure.`],
      reveal: c => md`
A pass needs at least ${c.pass} correct, more than double the average of ${fmt(c.binMean, 0)}.

To see where the number comes from, you need the probability of every possible score. The next figure shows them all.`,
    },
    {
      kind: 'interact', phase: 'explore', id: 'tail-five',
      title: 'Every score and its probability',
      body: c => md`
A quiz has ${c.n} questions, each guessed correctly with probability ${fmt(c.p, 1)}. Each bar is the probability of one possible number of correct answers. The sliders change the number of questions $n$ and the probability $p$ of a correct guess.

How likely are **${c.pass} or more** correct? With $n = ${c.n}$ and $p = ${fmt(c.p, 1)}$, drag the boundary so that the highlighted bars are ${c.pass}, ${c.pass + 1}, ${c.pass + 2} and up.`,
      widget: c => ({
        type: 'dist',
        params: {
          family: 'binomial',
          controls: [
            { id: 'n', label: 'questions $n$', min: 1, max: 40, step: 1, value: c.n },
            { id: 'p', label: 'probability of a correct guess $p$', min: 0.05, max: 0.95, step: 0.05, value: c.p },
          ],
          x: s => [0, s.n], shade: 'upper', handles: [2], xLabel: 'number of correct answers',
        },
      }),
      check: (c, w) => {
        if (w.n !== c.n || Math.abs(w.p - c.p) > 1e-9) return { ok: false, msg: md`Set $n = ${c.n}$ and $p = ${fmt(c.p, 1)}$ first.` };
        return Math.round(w.a) === c.pass;
      },
      solution: c => ({ n: c.n, p: c.p, a: c.pass }),
      hints: [md`The readout under the plot names the highlighted region, for example P(X ≥ 2).`, c => md`Drag the boundary to ${c.pass}. The readout should say P(X ≥ ${c.pass}).`],
      feedback: {
        right: c => md`
$P(X \ge ${c.pass}) = ${fmt(c.tail, 3)}$: about ${pct(c.tail, 1)}. Passing by pure guessing happens, but only about once in ${fmt(1 / c.tail, 0)} attempts.

The most likely score is ${c.mode}, yet it happens only ${pct(c.pmf[c.mode])} of the time: scores of 1 (${pct(c.pmf[1])}) and 3 (${pct(c.pmf[3])}) are common too.`,
        wrong: (c, w) => md`The highlighted region is now ${Math.round(w.a)} and up, with probability ${fmt(w.prob, 3)}. You want ${c.pass} and up.`,
      },
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'A count from a finite pool',
      body: c => md`
A second way to produce a count. In a town, ${pct(c.share)} of the people are left-handed. You pick **${c.drawn} different people** at random and count the left-handers.

Nobody can be picked twice, so each pick changes who is left. The bars show the exact probabilities. The dots show what the quiz calculation would give ($n = ${c.drawn}$, $p = ${fmt(c.share, 1)}$), which pretends the picks are independent.

The town starts with 1,000 people. Shrink it and watch the bars pull away from the dots.`,
      widget: c => ({
        type: 'dist',
        params: {
          family: 'hypergeometric',
          controls: [{ id: 'N', label: 'people in the town', min: 20, max: 1000, step: 10, value: 1000 }],
          args: s => [s.N, Math.round(s.N * c.share), c.drawn],
          x: [0, c.drawn], shade: 'none', xLabel: `left-handers among ${c.drawn} people picked (bars: exact)`,
          compare: () => [{ family: 'binomial', args: [c.drawn, c.share], label: `independent picks, n = ${c.drawn}, p = ${c.share}` }],
        },
      }),
      goal: 'Shrink the town to 20 people.',
      done: (c, w) => w.N <= 20,
      solution: { N: 20 },
      hints: [md`Drag the slider all the way to the left.`],
      feedback: {
        right: c => md`
In a town of 20 there are only ${c.smallK} left-handers to find, and picking ${c.drawn} people uses up half the town. Zero left-handers has probability ${fmt(c.small0, 3)}, against ${fmt(c.bin0, 3)} if the picks were independent, and the distribution is narrower.

With 1,000 people the two were nearly identical: no bar differed from its dot by more than ${fmt(c.largeDiff, 3)}. When the picks are a small fraction of the pool, removing one person barely changes the odds.`,
      },
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'A count with no fixed number of trials',
      body: c => md`
A third way. Count the typing errors on a page. There is no meaningful "number of trials": every one of roughly ${big(c.chars)} characters is a chance for an error, and each chance is tiny. All that matters is the average number of errors per page, written $\lambda$ (lambda).

The bars show the distribution this produces. The dots show the quiz calculation with ${big(c.chars)} trials and $p = \lambda/${c.chars}$.

The readout gives the mean and the SD (standard deviation, a measure of spread defined two lessons on). Raise $\lambda$ and compare the two.`,
      widget: c => ({
        type: 'dist',
        params: {
          family: 'poisson',
          controls: [{ id: 'lam', label: 'mean errors per page $\\lambda$', min: 0.5, max: 15, step: 0.5, value: c.lamDemo }],
          x: [0, 30], shade: 'none', xLabel: 'errors on a page (bars: Poisson)',
          compare: s => [{ family: 'binomial', args: [c.chars, s.lam / c.chars], label: `${big(c.chars)} trials, p = λ/${c.chars}` }],
        },
      }),
      goal: 'Raise λ until the SD is at least 3.',
      done: (c, w) => w.sd >= 3,
      solution: c => ({ lam: c.lamSd3 }),
      hints: [md`Compare the SD in the readout with the mean as you move the slider. Try squaring the SD.`],
      feedback: {
        right: (c, w) => md`
At $\lambda = ${fmt(w.lam, 1)}$ the SD is ${fmt(w.sd, 2)}, and the SD squared (called the **variance**) is ${fmt(w.sd * w.sd, 1)}: the same as the mean. One number sets both the centre and the spread.

The dots stayed on the bars throughout: many trials with a small $p$ give very nearly the same distribution, with $\lambda = n \times p$.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'A distribution and its tail',
      body: c => md`
A **probability distribution** lists every possible outcome with its probability. In the figures, [[b:each bar]] is one entry of that list, $\qb{P(X = k)}$, where $X$ is the count. Because the list is complete, the bars add up to 1.

A **tail probability** adds up everything at or beyond a boundary. For the quiz it was the [[a:highlighted bars]]:

$$\qa{P(X \ge ${c.pass})} = \qb{P(X = ${c.pass})} + \qb{P(X = ${c.pass + 1})} + \dots + \qb{P(X = ${c.n})} = ${fmt(c.tail, 3)}$$

The **mean** of a distribution is the average count over many repetitions. It need not be a likely outcome, or even a possible one: with $p = ${fmt(c.pQuarter, 2)}$ the quiz would average ${fmt(c.meanQuarter, 1)} correct answers.`,
    },
    {
      kind: 'read', phase: 'name',
      title: 'Three ways to produce a count',
      body: c => md`
The three figures were three named distributions. They differ in how the count comes about.

- **Binomial** (the quiz): a **fixed number of trials** $n$, each **independent**, each with the **same probability** $p$ of success. Mean $n \times p$.
- **Hypergeometric** (the town): $n$ draws **without replacement** from a pool of $N$ items of which $K$ are successes. The draws are not independent. It is close to the binomial when the pool is much larger than the draw.
- **Poisson** (the typing errors): events with **no fixed number of trials**, many chances and each one unlikely. Its single number $\lambda$ is both its mean and its variance.

To choose between them, ask how the count is produced, not what is being counted.`,
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example: a committee chosen by lot',
      body: c => md`
A department has **${c.N} staff**, of whom **${c.K} are statisticians**. **${c.draws}** people are chosen by lot for a committee. Find the probability that all ${c.draws} are statisticians.`,
      lines: [
        c => md`Nobody can be chosen twice, so these are draws without replacement from a pool: hypergeometric, with $N = ${c.N}$, $K = ${c.K}$, $n = ${c.draws}$.`,
        c => md`First pick: ${c.K} statisticians among ${c.N} people, so $${c.K}/${c.N} = ${fmt(c.K / c.N, 1)}$.`,
        c => md`Second pick, given the first was a statistician: ${c.K - 1} remain among ${c.N - 1} people, so $${c.K - 1}/${c.N - 1}$.`,
        c => md`Third pick, given the first two were: $${c.K - 2}/${c.N - 2}$.`,
        c => md`Multiply the three: $\frac{${c.K}}{${c.N}} \times \frac{${c.K - 1}}{${c.N - 1}} \times \frac{${c.K - 2}}{${c.N - 2}} = ${fmt(c.pAll, 4)}$.`,
        c => md`Treating the picks as independent would give $${fmt(c.K / c.N, 1)}^${c.draws} = ${fmt(c.pAllBinom, 3)}$, about ${fmt(c.binomOver, 1)} times too large.`,
      ],
      ask: c => md`Why is the second factor ${c.K - 1}/${c.N - 1} and not ${c.K}/${c.N} again?`,
      options: c => [
        { text: 'The first statistician chosen is no longer in the pool, so both the statisticians left and the people left are one fewer', correct: true, why: md`Each factor is a conditional probability: the chance of a statistician *given* the picks already made. Without replacement, every pick changes the pool for the next.` },
        { text: `It should be ${c.K}/${c.N} each time: every pick has the same ${pct(c.K / c.N)} chance`, misconception: 'with-replacement', why: md`That would be true only if each chosen person were put back before the next pick. Here the pool shrinks, and in a pool of ${c.N} that matters: the shortcut gives ${fmt(c.pAllBinom, 3)} where the right answer is ${fmt(c.pAll, 4)}.` },
        { text: 'Later picks are always less likely to succeed than earlier ones', why: md`Not always. Had the first pick *not* been a statistician, the second factor would have been ${c.K}/${c.N - 1}, which is larger than ${c.K}/${c.N}. The factor depends on what was drawn before.` },
      ],
    },
    {
      kind: 'numeric', phase: 'practice', id: 'both-faulty', support: true,
      title: 'Two bulbs from a box',
      body: c => md`
A box holds **${c.box.N} bulbs**, of which **${c.box.K} are faulty**. You take **${c.box.draws}** at random, without putting the first back.

The probability that the first is faulty is ${c.box.K}/${c.box.N}. Given that, ${c.box.K - 1} faulty bulbs remain among ${c.box.N - 1}.

What is the probability that **both** are faulty?`,
      answer: c => ({ value: c.box.p, tol: 0.003 }),
      digits: 3,
      hints: [md`Multiply the two conditional probabilities.`, c => md`$\frac{${c.box.K}}{${c.box.N}} \times \frac{${c.box.K - 1}}{${c.box.N - 1}}$`],
      feedback: {
        right: c => md`$\frac{${c.box.K}}{${c.box.N}} \times \frac{${c.box.K - 1}}{${c.box.N - 1}} = ${fmt(c.box.p, 4)}$. This is a hypergeometric probability: ${c.box.draws} draws without replacement from a pool of ${c.box.N} holding ${c.box.K} successes.`,
        wrong: c => md`Multiply $\frac{${c.box.K}}{${c.box.N}} \times \frac{${c.box.K - 1}}{${c.box.N - 1}}$. Treating the draws as independent, $(${c.box.K}/${c.box.N})^2 = ${fmt(c.box.binom, 4)}$, is not the same, because the box changes after the first draw.`,
      },
    },
    {
      kind: 'numeric', phase: 'practice', id: 'binomial-mean',
      title: 'An average count',
      body: c => md`
You plant ${c.n2} seeds. Each one germinates with probability ${fmt(c.p2, 2)}, independently of the others.

What is the mean number of seeds that germinate?`,
      answer: c => ({ value: c.mean2, tol: 0.05 }),
      digits: 1,
      hints: [md`Which distribution is this: a fixed number of independent trials with the same probability?`, md`Multiply the number of trials by the probability of success.`],
      feedback: {
        right: c => md`This is a binomial count, and its mean is $n \times p = ${c.n2} \times ${fmt(c.p2, 2)} = ${fmt(c.mean2, 0)}$.`,
        wrong: c => md`The count is binomial (${c.n2} independent trials, each with probability ${fmt(c.p2, 2)}), and the mean of a binomial is $n \times p$.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'not-binomial',
      title: 'Which count is not binomial?',
      body: md`
The binomial needs a fixed number of independent trials with the same success probability. Which of these counts does **not** meet those conditions?`,
      options: [
        { text: 'The number of heads in 20 flips of a coin', why: md`Twenty trials, independent, each with the same probability of heads. This is binomial.` },
        { text: 'The number of red cards among 5 cards dealt from a shuffled deck of 52, of which 26 are red', correct: true, why: md`The cards are dealt **without replacement** from a finite pool, so the deals are not independent. If the first card is red, only 25 red cards remain among 51, and the probability for the next card has changed. This count is hypergeometric.` },
        { text: 'The number of sixes in 12 rolls of a die', why: md`Twelve trials, independent, each with probability 1/6 of a six. This is binomial.` },
      ],
      hints: [md`In which case does the result of one trial change the probabilities for the next?`],
    },
    {
      kind: 'choice', phase: 'practice', id: 'poisson-variance',
      title: 'Is it Poisson?',
      body: c => md`
An ecologist counts seedlings in ${c.od.plots} plots of equal size. The counts have **mean ${fmt(c.od.mean, 1)}** and **variance ${fmt(c.od.variance, 1)}** (the variance is the SD squared).

Is a Poisson distribution a good description of these counts?`,
      options: c => [
        { text: 'Yes: they are counts of events, so they are Poisson', misconception: 'count-means-poisson', why: md`Being a count is not enough. A Poisson with mean ${c.od.mean} has variance ${c.od.mean}, and these counts have variance ${c.od.variance}.` },
        { text: 'No: the variance is far larger than the mean', correct: true, why: md`A Poisson has variance equal to its mean. In ${big(c.od.reps)} simulated sets of ${c.od.plots} Poisson counts with mean ${c.od.mean}, the largest variance seen was ${fmt(c.od.maxVar, 1)}, nowhere near ${c.od.variance}. Counts that vary more than a Poisson allows are called **overdispersed**, which usually means the rate differs from plot to plot. The modelling track handles that with other distributions.` },
        { text: 'It cannot be judged without knowing the number of trials', why: md`The Poisson has no number of trials. Its one number is the mean, and that fixes the variance too, so the mean and variance are enough to see a mismatch.` },
      ],
      hints: [md`What does the Poisson say about the relation between the mean and the variance?`],
    },
    {
      kind: 'choice', phase: 'transfer', id: 'lottery-matches',
      title: 'A lottery ticket',
      body: c => md`
A lottery draws **${c.lot.n} different numbers** from 1 to ${c.lot.N}. Before the draw you chose ${c.lot.K} numbers for your ticket.

Which distribution describes **how many of your numbers are drawn**?`,
      options: c => [
        { text: `Hypergeometric: ${c.lot.n} draws without replacement from a pool of ${c.lot.N} that holds your ${c.lot.K} numbers`, correct: true, why: md`A drawn number cannot be drawn again, and ${c.lot.n} draws from only ${c.lot.N} is not a negligible share of the pool. It gives no match with probability ${fmt(c.lot.p0, 3)} and three or more matches with probability ${fmt(c.lot.p3, 4)}.` },
        { text: `Binomial: ${c.lot.n} trials, each matching with probability ${c.lot.K}/${c.lot.N}`, misconception: 'with-replacement', why: md`That treats the draws as independent, as if each ball were put back. It would give three or more matches with probability ${fmt(c.lot.p3Binom, 4)}, where the correct value is ${fmt(c.lot.p3, 4)}.` },
        { text: 'Poisson: matches are rare events', misconception: 'count-means-poisson', why: md`A Poisson count has no upper limit and no fixed number of trials. Here there are exactly ${c.lot.n} draws from a known finite pool, and more than ${c.lot.K} matches is impossible.` },
        { text: 'None: a lottery is too unpredictable to have a distribution', why: md`A single draw is unpredictable, but the long-run frequencies of 0, 1, 2, ... matches are fixed by the rules of the draw. That list of frequencies is the distribution.` },
      ],
      hints: [md`Can the same number be drawn twice? How large is the pool compared with the number of draws?`],
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-counting-distributions',
      title: 'From memory',
      body: md`Without looking back: name the three counting distributions and the situation each one describes. Then say what a tail probability is.`,
      model: md`
The **binomial** counts successes in a fixed number of independent trials that all have the same success probability. The **hypergeometric** counts successes in draws without replacement from a finite pool, where each draw changes the pool. The **Poisson** counts events when there is no fixed number of trials, only many unlikely chances, and its mean equals its variance.

A tail probability is the total probability of all outcomes at or beyond a boundary, such as "5 or more correct".`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: c => md`
- A **probability distribution** lists every outcome with its probability, and the probabilities add up to 1.
- **Binomial**: successes in $n$ independent trials with the same probability $p$. Mean $n \times p$.
- **Hypergeometric**: successes in $n$ draws *without replacement* from a pool of $N$ items containing $K$ successes. Close to the binomial when the pool is much larger than the draw.
- **Poisson**: counts of events with no fixed number of trials. One number, and variance = mean.
- A **tail probability** adds up everything at or beyond a boundary. Guessing through the quiz gives ${c.pass} or more correct with probability ${fmt(c.tail, 3)}.

The next lesson moves from counts to quantities that vary continuously.`,
    },
  ],
};
