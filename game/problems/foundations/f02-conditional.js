// Trial problems for "Conditional probability and Bayes by counting". Templates
// draw fresh rates for each attempt; every count is computed from them.
import { md, fmt, pct } from '../../../app/runtime/md.js';

const pick = (rng, xs) => xs[rng.int(xs.length)];
const big = n => n.toLocaleString('en-US');
const ppvOf = (p, se, f) => (se * p) / (se * p + f * (1 - p));

export default {
  lesson: 'f02-conditional',
  sources: [{ text: 'Foundations: conditional probability and Bayes\' rule with natural frequencies. The tests, filters and factory checks are invented examples with round numbers; every count and share is computed from the stated rates.' }],
  problems: [
    {
      id: 'share-of-positives',
      make: rng => {
        const N = 20000, p = pick(rng, [0.005, 0.01, 0.02]), se = pick(rng, [0.9, 0.95, 0.99]), f = pick(rng, [0.05, 0.08, 0.1]);
        const sick = Math.round(N * p), healthy = N - sick, tp = Math.round(sick * se), fp = Math.round(healthy * f);
        const share = tp / (tp + fp);
        return {
          kind: 'numeric', title: 'Positive results',
          body: md`The court reviews an infirmary file. A screening test is used on **${big(N)} people**. The condition affects **${pct(p, 1)}** of them. The test detects **${pct(se)}** of the people who have it, and wrongly flags **${pct(f)}** of the people who do not.

Of the people who test positive, what share actually have the condition?`,
          answer: { value: share, tol: 0.01 }, digits: 3,
          hints: [md`Work in counts. How many of the ${big(N)} have the condition, and how many of those test positive?`, md`How many of the ${big(healthy)} without the condition are flagged anyway? The positives are the two groups added together.`],
          feedback: {
            right: md`${big(sick)} people have the condition and ${big(tp)} of them test positive. Of the ${big(healthy)} without it, ${big(fp)} are flagged. So ${big(tp)} of the ${big(tp + fp)} positives are real: ${pct(share)}.`,
            wrong: (_, x) => Math.abs(x - se) < 0.01
              ? md`${pct(se)} is the share of people with the condition who test positive. The question asks the reverse: the share of positives who have the condition. Here that is ${big(tp)} of ${big(tp + fp)}, ${pct(share)}, because false positives from the large healthy group outnumber the true ones.`
              : md`Count the true positives, ${big(tp)}, and the false positives, ${big(fp)}. The share of positives that are real is ${big(tp)} out of ${big(tp + fp)}.`,
          },
        };
      },
    },
    {
      id: 'inspection-table',
      make: rng => {
        const N = 5000, d = pick(rng, [0.02, 0.04]), se = pick(rng, [0.9, 0.95]), f = pick(rng, [0.03, 0.05]);
        const bad = Math.round(N * d), good = N - bad;
        const tp = Math.round(bad * se), fn = bad - tp, fp = Math.round(good * f), tn = good - fp;
        return {
          kind: 'table', title: 'An inspection machine',
          body: md`The lamp factory makes **${big(N)} parts** a day, and **${pct(d)}** of them are defective. An inspection machine rejects **${pct(se)}** of defective parts, and also rejects **${pct(f)}** of good parts by mistake.

Fill in how many parts of each kind are rejected and passed in a day.`,
          rows: ['defective', 'good'], cols: ['rejected', 'passed'],
          cells: [[{ value: tp, tol: 0 }, { value: fn, tol: 0 }], [{ value: fp, tol: 0 }, { value: tn, tol: 0 }]],
          hints: [md`Start with the row totals: ${pct(d)} of ${big(N)} is ${big(bad)} defective parts, which leaves ${big(good)} good ones.`, md`Each row splits its total: ${pct(se)} of the ${big(bad)} defective parts are rejected, and ${pct(f)} of the ${big(good)} good parts.`],
          feedback: {
            right: md`Of ${big(bad)} defective parts, ${big(tp)} are rejected and ${big(fn)} slip through. Of ${big(good)} good parts, ${big(fp)} are rejected and ${big(tn)} pass. So ${big(fp)} of the ${big(tp + fp)} rejected parts are good ones.`,
            wrong: md`Each row must add up to its total: ${big(bad)} defective parts and ${big(good)} good ones. Split each by the machine's rejection rate for that kind of part.`,
          },
        };
      },
    },
    {
      id: 'second-positive',
      make: rng => {
        const p = pick(rng, [0.01, 0.02]), se = pick(rng, [0.9, 0.95]), f = pick(rng, [0.05, 0.1]);
        const one = ppvOf(p, se, f), two = ppvOf(one, se, f);
        return {
          kind: 'numeric', title: 'Positive twice',
          body: md`In the infirmary’s screening exercise a condition affects **${pct(p)}** of people. A test detects **${pct(se)}** of cases and wrongly flags **${pct(f)}** of people without the condition. Someone tests positive, takes the same test again, and is positive a second time. Assume the two results are independent once you know whether the person has the condition.

What is the probability that this person has the condition?`,
          answer: { value: two, tol: 0.01 }, digits: 3,
          hints: [md`Treat the people who tested positive once as a new group. What share of them have the condition? That share is the starting point for the second test.`, md`After one positive, ${pct(one, 1)} have the condition. Repeat the same calculation with that as the base rate.`],
          feedback: {
            right: md`After one positive the share is $\frac{${se} \times ${p}}{${se} \times ${p} + ${f} \times ${fmt(1 - p, 2)}} = ${fmt(one, 3)}$. The second positive starts from there: $\frac{${se} \times ${fmt(one, 3)}}{${se} \times ${fmt(one, 3)} + ${f} \times ${fmt(1 - one, 3)}} = ${fmt(two, 3)}$.`,
            wrong: (_, x) => Math.abs(x - one) < 0.01
              ? md`${fmt(one, 3)} is the probability after one positive. The second positive is new evidence: use ${fmt(one, 3)} as the base rate and update again, which gives ${fmt(two, 3)}.`
              : md`Update twice. After the first positive the probability is ${fmt(one, 3)}; using that as the base rate for the second gives ${fmt(two, 3)}.`,
          },
        };
      },
    },
    {
      id: 'which-way-round',
      step: {
        kind: 'choice', title: 'Which way round?',
        body: md`The correspondence clerk’s report on a spam filter says: "**98% of spam emails are flagged** by the filter." Which probability is that number?`,
        options: [
          { text: md`$P(\text{flagged} \mid \text{spam})$`, correct: true, why: md`The sentence starts from spam emails and gives the share of them that are flagged. The group you start from goes after the bar.` },
          { text: md`$P(\text{spam} \mid \text{flagged})$`, misconception: 'confusion-of-inverse', why: md`That is the share of flagged emails that are spam, which depends on how much ordinary mail is flagged too. It can be far from 98%.` },
          { text: md`$P(\text{spam and flagged})$`, misconception: 'joint-vs-conditional', why: md`That is the share of all emails that are both spam and flagged. It also depends on how common spam is.` },
          { text: md`$P(\text{flagged})$`, why: md`That is the share of all emails that are flagged, spam or not. The sentence is about spam emails only.` },
        ],
        hints: [md`Which group does the sentence start from: all emails, flagged emails, or spam emails?`, md`In $P(A \mid B)$, $B$ is the group you start from and $A$ is what you count within it.`],
      },
    },
    {
      id: 'half-positives-real',
      make: rng => {
        const se = pick(rng, [0.8, 0.9]), f = pick(rng, [0.02, 0.05, 0.1]);
        const p = f / (se + f);
        return {
          kind: 'numeric', title: 'When half are real',
          body: md`The ship’s doctor uses a test that detects **${pct(se)}** of people who have a condition, and wrongly flags **${pct(f)}** of people who do not. How common would the condition have to be for **exactly half** of the positive results to be real? Give the share of people who have it.`,
          answer: { value: p, tol: 0.003 }, digits: 3,
          hints: [md`Half the positives are real when there are as many true positives as false positives.`, md`True positives: $${se}\,p$. False positives: $${f}\,(1 - p)$. Set them equal and solve for $p$.`],
          feedback: {
            right: md`Setting $${se}\,p = ${f}\,(1 - p)$ gives $p = \frac{${f}}{${se} + ${f}} = ${fmt(p, 3)}$, about ${pct(p, 1)}. Below that, most positives are false, however good the test sounds.`,
            wrong: md`Write the true positives as $${se}\,p$ and the false positives as $${f}\,(1 - p)$, set them equal and solve: $p = ${f} / (${se} + ${f}) = ${fmt(p, 3)}$.`,
          },
        };
      },
    },
  ],
};
