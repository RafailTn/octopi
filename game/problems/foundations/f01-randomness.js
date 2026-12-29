// Trial problems for "Randomness and long-run frequency". Templates draw fresh
// numbers for each attempt; every number in the text is computed here.
import { md, fmt, pct } from '../../../app/runtime/md.js';
import { binomial } from '../../../engine/dist.js';

const pick = (rng, xs) => xs[rng.int(xs.length)];

// The two hospitals: more than 60% boys in a day of 15 or of 45 births.
const pSmall = 1 - binomial(15, 0.5).cdf(9);    // 10 or more of 15
const pLarge = 1 - binomial(45, 0.5).cdf(27);   // 28 or more of 45

export default {
  lesson: 'f01-randomness',
  sources: [{ text: 'Foundations: probability as long-run relative frequency, independence and the variability of small samples. Every probability is computed exactly; the coins, dice, forecasts and hospitals are invented examples.' }],
  misconceptions: {
    'share-of-the-day': 'Reading a probability as a share of the time or the area',
    'one-case-tests-probability': 'Judging a probability by a single outcome',
    'unlikely-is-ruled-out': 'Treating an unlikely outcome as one that will not happen',
    'small-samples-steady': 'Expecting a small sample to be as steady as a large one',
  },
  problems: [
    {
      id: 'all-same',
      make: rng => {
        const n = 3 + rng.int(4);
        const one = 0.5 ** n, p = 2 * one;
        return {
          kind: 'numeric', title: 'All the same',
          body: md`At Lantern Point you flip a fair coin **${n} times**. The flips are independent. What is the probability of getting either all heads or all tails?`,
          answer: { value: p, tol: 0.0015 }, digits: 4,
          hints: [md`All heads has probability $0.5^{${n}}$: separate flips are independent, so their probabilities multiply.`, md`All tails is just as likely, and the two cannot both happen. Add them.`],
          feedback: {
            right: md`All heads has probability $0.5^{${n}} = ${fmt(one, 4)}$, and all tails the same. They cannot happen together, so add them: $2 \times ${fmt(one, 4)} = ${fmt(p, 4)}$.`,
            wrong: md`All heads alone has probability $0.5^{${n}} = ${fmt(one, 4)}$. The question also counts all tails, which is just as likely, so the answer is twice that: ${fmt(p, 4)}.`,
          },
        };
      },
    },
    {
      id: 'diluted-excess',
      make: rng => {
        const N = pick(rng, [10, 20, 40]), d = 3 + rng.int(Math.min(4, N / 2 - 2)), total = pick(rng, [100, 200, 1000]);
        const H = N / 2 + d, M = total - N, expected = H + M / 2, p = expected / total;
        return {
          kind: 'numeric', title: 'An early excess',
          body: md`The signalman’s fair coin has come up heads **${H} times in its first ${N} flips**, ${d} more than half. It is then flipped **${M} more times**, independently.

Given the flips you’ve already seen, what fraction of all ${total} flips do you expect to be heads? Give at least three decimal places or a fraction.`,
          answer: { value: p, tol: 0.00051 }, digits: 3,
          hints: [md`The coin has no memory: over the next ${M} flips you expect ${M / 2} heads, no more and no fewer.`, md`Expected heads in total: $${H} + ${M / 2}$. Divide by ${total}.`],
          feedback: {
            right: md`You expect $${H} + ${M / 2} = ${expected}$ heads in ${total} flips, a proportion of ${fmt(p, 3)}. The earlier excess contributes ${d}/${total} to the expected proportion above one half. The actual proportion could reach or cross one half by chance.`,
            wrong: (_, x) => Math.abs(x - 0.5) < 0.002
              ? md`Finishing exactly at one half would take ${d} fewer heads than expected on the new flips. The coin has no memory. Add half the new flips to the heads already recorded, then divide by the total number of flips.`
              : md`Count expected heads: the ${H} you already have plus half of the ${M} new flips, ${M / 2}. That makes ${expected} out of ${total}.`,
          },
        };
      },
    },
    {
      id: 'forecast-meaning',
      step: {
        kind: 'choice', title: 'A forecast',
        body: md`The Weather Station says there is a **30% chance of rain** tomorrow in your town. Over many days with that same forecast, what would you expect to see?`,
        options: [
          { text: 'Of the many days with a forecast like this one, it rains on about 30% of them', correct: true, why: md`A probability is a long-run share. Tomorrow either has rain or not; the 30% describes how often rain follows forecasts like this one, which you could check against a record of past forecasts.` },
          { text: 'It will rain for about 30% of tomorrow', misconception: 'share-of-the-day', why: md`That would be a statement about how long it rains, not how likely rain is. A 30% forecast can be followed by rain all day, or by none.` },
          { text: 'If it stays dry, the forecast was wrong', misconception: 'one-case-tests-probability', why: md`One day cannot confirm or refute a 30% forecast: rain and no rain are both compatible with it. Only the share over many such forecasts can.` },
          { text: 'Rain is unlikely, so it will stay dry', misconception: 'unlikely-is-ruled-out', why: md`Unlikely is not ruled out. On about three days in ten with this forecast, it rains.` },
        ],
        hints: [md`A probability describes many repetitions, not one day.`, md`Which option could you check against a long record of past forecasts and what happened after them?`],
      },
    },
    {
      id: 'at-least-one-six',
      make: rng => {
        const n = 3 + rng.int(4);
        const none = (5 / 6) ** n, p = 1 - none;
        return {
          kind: 'numeric', title: 'At least one six',
          body: md`You roll the harbour lottery’s fair six-sided die **${n} times**. Each roll is independent. What is the probability of getting **at least one six**?`,
          answer: { value: p, tol: 0.005 }, digits: 3,
          hints: [md`It is easier to find the chance of **no** six at all, then take it away from 1.`, md`No six on one roll has probability $5/6$. For ${n} independent rolls, multiply: $(5/6)^{${n}}$.`],
          feedback: {
            right: md`No six in ${n} rolls: $(5/6)^{${n}} = ${fmt(none, 3)}$. At least one six is everything else: $1 - ${fmt(none, 3)} = ${fmt(p, 3)}$.`,
            wrong: (_, x) => Math.abs(x - n / 6) < 0.01
              ? md`Adding $1/6$ for each roll gives ${fmt(n / 6, 3)}. That counts rolls with two or more sixes more than once, and with seven rolls it would pass 1. Use the complement: $1 - (5/6)^{${n}} = ${fmt(p, 3)}$.`
              : md`Find the chance of no six, $(5/6)^{${n}} = ${fmt(none, 3)}$, and take it from 1.`,
          },
        };
      },
    },
    {
      id: 'two-hospitals',
      step: {
        kind: 'choice', title: 'Two hospitals',
        body: md`Two coastal hospitals record every birth. The larger hospital records **45 births a day** and the smaller one **15**. In this model, each birth independently has a 50% chance of being a boy. Over a year, each hospital counts the days on which **more than 60%** of the babies born were boys.

Which hospital do you expect to have more days above that 60% threshold?`,
        options: [
          { text: 'The smaller hospital', correct: true, why: md`Small samples swing further from the long-run share. With 15 births, more than 60% boys means 10 or more, which happens on about ${pct(pSmall)} of days. With 45 births it means 28 or more, about ${pct(pLarge)} of days.` },
          { text: 'The larger hospital', why: md`More births a day make the daily share steadier, not wilder. More than 60% boys happens on about ${pct(pLarge)} of days at the larger hospital and ${pct(pSmall)} at the smaller.` },
          { text: 'About the same: each baby has the same chance of being a boy', misconception: 'small-samples-steady', why: md`The chance per baby is the same, but the share in one day's sample varies more when the sample is small: ${pct(pSmall)} of days at the smaller hospital against ${pct(pLarge)} at the larger.` },
        ],
        hints: [md`Which wanders further from half: the share of heads in 15 flips, or in 45?`, md`More than 60% of 15 is 10 or more boys; more than 60% of 45 is 28 or more.`],
      },
    },
  ],
};
