// Trial problems for "Continuous distributions". Templates draw fresh numbers
// for each attempt; every probability is computed with the engine.
import { md, fmt, pct } from '../../../app/runtime/md.js';
import { normal } from '../../../engine/dist.js';

const pick = (rng, xs) => xs[rng.int(xs.length)];
const Z = normal(0, 1);

const FAMILIES = [
  { text: 'the unknown probability that a seed germinates, with middle values more plausible than values near 0 or 1', answer: 'beta' },
  { text: 'the waiting time until the next call at a help desk where calls follow a Poisson process at a steady rate', answer: 'exp' },
  { text: 'the error of a kitchen scale if small errors are common, large errors are rare and the errors are symmetric around zero', answer: 'normal' },
];
const FAMILY_WHY = {
  beta: { beta: md`A beta density can favour the middle of the unit interval. It models uncertainty about a probability. A count of germinated seeds would be discrete.`, exp: md`An exponential describes positive waiting times with no upper limit. A share cannot go above 1.`, normal: md`A normal curve gives weight to values below 0 and above 1, which a share can never take.`, uniform: md`A uniform says every share is equally plausible. It is a special case of the beta, but it cannot express that some shares are more likely than others.` },
  exp: { beta: md`A beta is confined between 0 and 1; a waiting time is any positive number of minutes.`, exp: md`Poisson arrivals at a steady rate give exponential waiting times: positive, with short waits most common and a long tail.`, normal: md`Waiting times cannot be negative and are skewed, with a long right tail. A normal is symmetric and allows negative values.`, uniform: md`A uniform needs a fixed maximum wait and makes every wait equally likely. With random arrivals, short waits are the most common.` },
  normal: { beta: md`A beta is confined between 0 and 1; a scale error can be negative or positive.`, exp: md`An exponential only takes positive values and is skewed. The error here is symmetric around 0.`, normal: md`Small symmetric errors, with large ones rare in both directions: the normal is the usual description.`, uniform: md`A uniform would make a large error as likely as a small one, inside a fixed range. Here large errors are rare.` },
};

export default {
  lesson: 'f04-continuous',
  sources: [{ text: 'Foundations: density curves, the 68-95-99.7 pattern of the normal and the common continuous families. Every probability is computed from the distribution functions in the engine; the heights, scores, waiting times and scales are invented examples.' }],
  problems: [
    {
      id: 'normal-between',
      make: rng => {
        const mu = pick(rng, [165, 170, 175]), sd = pick(rng, [6, 7, 8]);
        const [j, l] = pick(rng, [[1, 2], [2, 1], [1, 1], [2, 2]]);
        const a = mu - j * sd, b = mu + l * sd, p = Z.cdf(l) - Z.cdf(-j);
        const rule = { 1: 0.34, 2: 0.475 };
        return {
          kind: 'numeric', title: 'Between two heights',
          body: md`Heights in the infirmary survey are approximately normally distributed with a **mean of ${mu} cm** and a **standard deviation of ${sd} cm**. What fraction of people are between **${a} cm and ${b} cm** tall?`,
          answer: { value: p, tol: 0.012 }, digits: 3,
          hints: [md`Say each limit in SDs from the mean: ${a} cm is ${j} SD below it and ${b} cm is ${l} SD above it.`, md`About 68% of a normal lies within 1 SD of the mean and 95% within 2 SD, split equally between the two sides.`],
          feedback: {
            right: md`From ${j} SD below the mean to the mean holds about ${pct(rule[j], 1)}, and from the mean to ${l} SD above about ${pct(rule[l], 1)}. Together about ${pct(rule[j] + rule[l], 1)}; the exact normal area is ${fmt(p, 3)}.`,
            wrong: md`Split the range at the mean. Each side is half of the 68% (for 1 SD) or 95% (for 2 SD) pattern: ${pct(rule[j], 1)} below and ${pct(rule[l], 1)} above, about ${pct(rule[j] + rule[l], 1)} in all.`,
          },
        };
      },
    },
    {
      id: 'outside-both-tails',
      make: rng => {
        const k = pick(rng, [1, 2]), mu = pick(rng, [50, 60, 100]), sd = pick(rng, [5, 10, 15]);
        const p = 2 * (1 - Z.cdf(k));
        return {
          kind: 'numeric', title: 'Far from the mean',
          body: md`The workshop makes bolts with approximately normally distributed lengths. The mean is **${mu} mm** and the standard deviation is **${sd} mm**. Inspectors reject bolts more than **${k * sd} mm** shorter or longer than the mean. About what fraction do they reject?`,
          answer: { value: p, tol: k === 1 ? 0.01 : 0.006 }, digits: 3,
          hints: [md`${k * sd} mm is ${k} SD. What share of a normal lies within ${k} SD of the mean?`, md`Everything outside that band is rejected: both tails together.`],
          feedback: {
            right: md`About ${k === 1 ? '68%' : '95%'} of bolts are within ${k} SD of the mean, so about ${k === 1 ? '32%' : '5%'} are outside it, half in each tail. The exact normal share is ${fmt(p, 3)}.`,
            wrong: (_, x) => Math.abs(x - p / 2) < 0.008
              ? md`${fmt(p / 2, 3)} is one tail only. Bolts that are too short are rejected as well as bolts that are too long, so both tails count: ${fmt(p, 3)}.`
              : md`Within ${k} SD of the mean lies about ${k === 1 ? '68%' : '95%'}. The rest, about ${k === 1 ? '32%' : '5%'}, is rejected.`,
          },
        };
      },
    },
    {
      id: 'waiting-longer',
      make: rng => {
        const m = pick(rng, [4, 5, 8, 10]), ratio = pick(rng, [0.5, 1, 1.5, 2]), t = m * ratio;
        const p = Math.exp(-ratio);
        return {
          kind: 'numeric', title: 'A long wait',
          body: md`Waiting times at the harbour taxi rank follow an exponential distribution with a **mean of ${m} minutes**. What is the probability of waiting **longer than ${fmt(t, 1)} minutes**?`,
          answer: { value: p, tol: 0.01 }, digits: 3,
          hints: [md`For an exponential waiting time with mean $m$, $P(T > t) = e^{-t/m}$.`, md`Here $t/m = ${fmt(t, 1)}/${m} = ${fmt(ratio, 1)}$, so the answer is $e^{-${fmt(ratio, 1)}}$.`],
          feedback: {
            right: md`$P(T > ${fmt(t, 1)}) = e^{-${fmt(t, 1)}/${m}} = e^{-${fmt(ratio, 1)}} = ${fmt(p, 3)}$.${ratio === 1 ? ' Note that this is well under one half: the exponential is skewed, so most waits are shorter than the mean.' : ''}`,
            wrong: md`Use the tail formula of the exponential: $e^{-t/m} = e^{-${fmt(t, 1)}/${m}} = ${fmt(p, 3)}$.`,
          },
        };
      },
    },
    {
      id: 'tall-density',
      step: {
        kind: 'choice', title: 'A tall curve',
        body: md`A probability density curve at the Weather Station peaks at **2.5**. Which statement must be true?`,
        options: [
          { text: 'A density can reach 2.5. Its total area must still be 1.', correct: true, why: md`Probability is area, not height. A uniform distribution on an interval 0.4 units wide has height $1 / 0.4 = 2.5$ everywhere, and its area is $0.4 \times 2.5 = 1$.` },
          { text: 'Something is wrong: no probability can be more than 1', misconception: 'density-is-probability', why: md`The height of a density is not a probability. Only areas under it are, and those stay at or below 1. A narrow distribution has to be tall to enclose an area of 1.` },
          { text: 'The most common value has a probability of 2.5%', misconception: 'density-is-probability', why: md`For a continuous quantity, any single exact value has probability 0. The height is a density: probability per unit of the measurement.` },
          { text: 'The measurement is very variable', why: md`A narrow peak can contain very little mass while the rest lies far away. Peak height alone cannot determine variability.` },
        ],
        hints: [md`For a density, what has to add up to 1: its height or the area under it?`, md`A curve can be tall if it is narrow. Think of a uniform distribution on an interval 0.4 units wide.`],
      },
    },
    {
      id: 'choose-family',
      make: rng => {
        const sc = pick(rng, FAMILIES);
        const opt = (key, text) => ({ text, correct: key === sc.answer, why: FAMILY_WHY[sc.answer][key], misconception: key === 'normal' && sc.answer !== 'normal' ? 'normal-for-everything' : undefined });
        return {
          kind: 'choice', title: 'Choosing a family',
          body: md`Which distribution should the harbour office use to describe ${sc.text}?`,
          options: [opt('normal', 'Normal'), opt('beta', 'Beta'), opt('exp', 'Exponential'), opt('uniform', 'Uniform')],
          hints: [md`Start with the range of possible values: any number, only positive numbers, or only between 0 and 1?`, md`Then the shape: symmetric, or skewed with a long tail?`],
        };
      },
    },
  ],
};
