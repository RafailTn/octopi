// Trial problems for "Counting distributions: binomial, hypergeometric, Poisson".
// Templates draw fresh numbers for each attempt; every probability is computed
// from the engine's distribution functions.
import { md, fmt } from '../../../app/runtime/md.js';
import { binomial, hypergeometric, poisson } from '../../../engine/dist.js';

const pick = (rng, xs) => xs[rng.int(xs.length)];
const choose = (n, k) => { let c = 1; for (let i = 1; i <= k; i++) c = (c * (n - k + i)) / i; return Math.round(c); };

const SCENARIOS = [
  { text: 'The number of faulty chips among **5 chosen at random, without putting any back**, from a tray of **30 chips that contains 4 faulty ones**.', answer: 'hyper' },
  { text: 'The number of sixes in **20 independent rolls** of a fair die.', answer: 'binom' },
  { text: 'The number of emails arriving in an inbox in **one hour**, when they arrive independently at a steady average rate of **6 an hour**, with no fixed number that could arrive.', answer: 'pois' },
];
const WHY = {
  binom: { hyper: md`The binomial needs the same chance on every try. Drawing without replacement from a small tray changes the chance after each faulty chip is taken out, which is what the hypergeometric allows for.`, binom: md`A fixed number of independent tries (20 rolls), each with the same chance of success (1/6): a binomial count.`, pois: md`There is no fixed number of tries here and no upper limit on the count: that calls for the Poisson, not the binomial.` },
  hyper: { hyper: md`A fixed number drawn without replacement from a finite pool with a known number of "successes": a hypergeometric count.`, binom: md`Dice do not run out: every roll has the same chance, so the hypergeometric, which is for drawing without replacement from a finite pool, does not apply.`, pois: md`There is no finite pool to draw from here.` },
  pois: { hyper: md`The chips form a fixed pool of 30 with a known number faulty, and exactly 5 are drawn. A Poisson count has no fixed number of tries.`, binom: md`There are exactly 20 rolls, so the count is capped at 20. A Poisson count has no fixed number of tries and no cap.`, pois: md`Events arriving independently at a steady average rate, with no fixed number of tries: a Poisson count with mean 6.` },
  normal: { hyper: md`The count is a small whole number between 0 and 4; a normal curve is continuous and would give weight to impossible values.`, binom: md`The count is a whole number from 0 to 20, and its exact distribution is known: the binomial.`, pois: md`The count is a whole number with an exact distribution already: the Poisson with mean 6.` },
};

export default {
  lesson: 'f03-discrete',
  sources: [{ text: 'Foundations: the binomial, hypergeometric and Poisson distributions. Every probability is computed from the distribution functions in the engine; the quizzes, seeds, marbles and help desk are invented examples.' }],
  misconceptions: { 'normal-for-everything': 'Reaching for the normal distribution for any quantity' },
  problems: [
    {
      id: 'guess-exactly',
      make: rng => {
        const n = pick(rng, [8, 10, 12]), m = pick(rng, [4, 5]), k = pick(rng, [2, 3, 4]);
        const p = binomial(n, 1 / m).pdf(k), c = choose(n, k);
        return {
          kind: 'numeric', title: 'Exactly right by guessing',
          body: md`The pilots’ exam has **${n} questions**, each with **${m} options** and one right answer. A student guesses independently on each question, with all options equally likely.

What is the probability of getting **exactly ${k}** right?`,
          answer: { value: p, tol: 0.003 }, digits: 3,
          hints: [md`This is a binomial count: ${n} independent tries, each a success with probability $1/${m}$.`, md`$P(X = ${k}) = \binom{${n}}{${k}} \left(\tfrac{1}{${m}}\right)^{${k}} \left(\tfrac{${m - 1}}{${m}}\right)^{${n - k}}$, and $\binom{${n}}{${k}} = ${c}$.`],
          feedback: {
            right: md`There are $\binom{${n}}{${k}} = ${c}$ ways to choose which ${k} answers are right, each with probability $(1/${m})^{${k}} (${m - 1}/${m})^{${n - k}}$. Altogether ${fmt(p, 3)}.`,
            wrong: md`Multiply the number of ways to choose the ${k} right answers, ${c}, by the probability of one particular pattern, $(1/${m})^{${k}} (${m - 1}/${m})^{${n - k}}$. That gives ${fmt(p, 3)}.`,
          },
        };
      },
    },
    {
      id: 'seeds-nearly-all',
      make: rng => {
        const n = pick(rng, [10, 12]), g = pick(rng, [0.7, 0.8, 0.9]);
        const d = binomial(n, g), p = d.pdf(n) + d.pdf(n - 1);
        return {
          kind: 'numeric', title: 'Nearly all of them',
          body: md`Each seed in the nursery packet germinates with probability **${g}**, independently of the others. You plant **${n} seeds**. What is the probability that **at least ${n - 1}** of them germinate?`,
          answer: { value: p, tol: 0.005 }, digits: 3,
          hints: [md`At least ${n - 1} means exactly ${n - 1} or exactly ${n}. Find each and add.`, md`$P(${n}) = ${g}^{${n}}$ and $P(${n - 1}) = ${n} \times ${g}^{${n - 1}} \times ${fmt(1 - g, 1)}$.`],
          feedback: {
            right: md`All ${n}: $${g}^{${n}} = ${fmt(d.pdf(n), 3)}$. Exactly ${n - 1}: $${n} \times ${g}^{${n - 1}} \times ${fmt(1 - g, 1)} = ${fmt(d.pdf(n - 1), 3)}$. Together ${fmt(p, 3)}.`,
            wrong: md`Add the probability of exactly ${n - 1}, ${fmt(d.pdf(n - 1), 3)}, and of all ${n}, ${fmt(d.pdf(n), 3)}: ${fmt(p, 3)}. The factor ${n} counts which seed is the one that fails.`,
          },
        };
      },
    },
    {
      id: 'marbles-without-replacement',
      make: rng => {
        const R = pick(rng, [6, 8]), B = pick(rng, [4, 5, 7]), n = 4, k = pick(rng, [1, 2, 3]);
        const N = R + B, p = hypergeometric(N, R, n).pdf(k);
        const ways = choose(R, k) * choose(B, n - k), all = choose(N, n);
        return {
          kind: 'numeric', title: 'A handful of marbles',
          body: md`The signalman’s bag holds **${R} red** and **${B} blue** marbles. You take **${n}** at random, without putting any back. What is the probability that exactly **${k}** of them are red?`,
          answer: { value: p, tol: 0.003 }, digits: 3,
          hints: [md`Count the ways: choose ${k} of the ${R} red marbles and ${n - k} of the ${B} blue ones.`, md`Divide by the number of ways to choose any ${n} of the ${N}: $\binom{${N}}{${n}} = ${all}$.`],
          feedback: {
            right: md`There are $\binom{${R}}{${k}}\binom{${B}}{${n - k}} = ${ways}$ hands with exactly ${k} red, out of $\binom{${N}}{${n}} = ${all}$ hands in all: ${fmt(p, 3)}.`,
            wrong: md`Without replacement the chance changes after each draw, so this is not binomial. Count hands: ${ways} with exactly ${k} red, out of ${all}, which is ${fmt(p, 3)}.`,
          },
        };
      },
    },
    {
      id: 'help-desk-quiet',
      make: rng => {
        const rate = pick(rng, [1.5, 2, 2.5]), t = pick(rng, [1, 2]);
        const mu = rate * t, d = poisson(mu), p = d.pdf(0) + d.pdf(1);
        return {
          kind: 'numeric', title: 'A quiet spell',
          body: md`Calls reach the harbour help desk as a Poisson process with a constant rate of **${rate} an hour**. What is the probability of **at most one** call in a period of **${t === 1 ? 'one hour' : `${t} hours`}**?`,
          answer: { value: p, tol: 0.005 }, digits: 3,
          hints: [md`Over ${t === 1 ? 'one hour' : `${t} hours`} the expected number of calls is ${fmt(mu, 1)}. Use a Poisson distribution with that mean.`, md`$P(X \le 1) = P(0) + P(1) = e^{-${fmt(mu, 1)}}\,(1 + ${fmt(mu, 1)})$.`],
          feedback: {
            right: md`With mean $${fmt(mu, 1)}$, $P(0) = e^{-${fmt(mu, 1)}} = ${fmt(d.pdf(0), 3)}$ and $P(1) = ${fmt(mu, 1)}\,e^{-${fmt(mu, 1)}} = ${fmt(d.pdf(1), 3)}$. Together ${fmt(p, 3)}.`,
            wrong: md`Scale the rate to the period first: ${rate} an hour for ${t === 1 ? 'one hour' : `${t} hours`} gives a mean of ${fmt(mu, 1)}. Then add $P(0)$ and $P(1)$: ${fmt(p, 3)}.`,
          },
        };
      },
    },
    {
      id: 'which-count',
      make: rng => {
        const sc = pick(rng, SCENARIOS);
        const opt = (key, text) => ({ text, correct: key === sc.answer, why: (key === 'normal' ? WHY.normal : WHY[key])[sc.answer],
          misconception: key === sc.answer ? undefined : key === 'normal' ? 'normal-for-everything' : key === 'binom' && sc.answer === 'hyper' ? 'with-replacement' : key === 'pois' && sc.answer === 'binom' ? 'count-means-poisson' : undefined });
        return {
          kind: 'choice', title: 'Which distribution?',
          body: md`${sc.text}

Which distribution should the clerk use for this count?`,
          options: [opt('binom', 'Binomial'), opt('hyper', 'Hypergeometric'), opt('pois', 'Poisson'), opt('normal', 'Normal')],
          hints: [md`Is there a fixed number of tries? Does the chance stay the same from one try to the next?`, md`Binomial: fixed tries, same chance. Hypergeometric: a fixed number drawn without replacement from a finite pool. Poisson: events at a steady rate, no fixed number of tries.`],
        };
      },
    },
  ],
};
