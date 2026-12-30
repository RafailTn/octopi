import { md, fmt, pct } from '../../../app/runtime/md.js';

const big = n => n.toLocaleString('en-US');

// Whole-number counts for `total` cases: how many have the condition, and how the test sorts them.
// `falsePos` is the share of cases without the condition that the test flags (1 - specificity).
function tally(total, prev, sens, falsePos) {
  const pos = Math.round(total * prev), neg = total - pos;
  const tp = Math.round(pos * sens), fn = pos - tp;
  const fp = Math.round(neg * falsePos), tn = neg - fp;
  return { total, pos, neg, tp, fn, fp, tn, flagged: tp + fp, unflagged: fn + tn, ppv: tp / (tp + fp) };
}

export default {
  id: 'f02-conditional',
  title: 'Conditional probability and Bayes by counting',
  track: 'foundations',
  minutes: 12,
  question: 'A test that is right 90% of the time comes back positive. Why can the chance that you have the condition still be far below 90%?',
  summary: 'Read joint, marginal and conditional probabilities off counts, and work out what share of positive results are real when the condition is rare.',
  prereqs: ['f01-randomness'],
  sources: [{ text: 'Foundations: conditional probability and Bayes\' rule taught with natural frequencies (counts of people), the format in which base-rate problems are solved most reliably. The tests, filters and detectors are invented examples with round numbers; every count is computed from the stated rates.' }],
  misconceptions: {
    'joint-vs-conditional': 'Dividing by the whole population when the question is about one group within it',
    'needs-total': 'Thinking a conditional probability cannot be found without the population size',
    'evidence-neglect': 'Keeping the base rate as the answer and ignoring what the test result adds',
  },

  setup() {
    // Main example: a screening test given to 1,000 people.
    const total = 1000, prev = 0.02, sens = 0.90, spec = 0.95;
    const t = tally(total, prev, sens, 1 - spec);

    // The figure: counts for any base rate and specificity (both in per cent), sensitivity fixed unless given.
    const at = (prevPct, specPct, sensPct = 100 * sens) => tally(total, prevPct / 100, sensPct / 100, (100 - specPct) / 100);
    // Smallest base rate on the slider (whole per cent) at which half the positives are real.
    let prevNeeded = null;
    for (let k = 1; k <= 30 && prevNeeded === null; k++) if (at(k, 100 * spec).ppv >= 0.5) prevNeeded = k;
    // Specificity that does the same job at the original base rate.
    let specNeeded = null;
    for (let s = 95; s <= 99 && specNeeded === null; s++) if (at(100 * prev, s).ppv >= 0.5) specNeeded = s;

    // Worked example: a rarer condition and a slightly worse test.
    const m = tally(1000, 0.01, 0.90, 0.10);
    // Supported practice: a spam filter.
    const spam = { prev: 0.04, sens: 0.75, falsePos: 0.10, ...tally(1000, 0.04, 0.75, 0.10) };
    // Unsupported practice: an inspection camera, rates only.
    const cam = { prev: 0.10, sens: 0.80, falsePos: 0.10, ...tally(1000, 0.10, 0.80, 0.10) };
    // Transfer: an excellent fraud detector and a very rare target.
    const rare = { prev: 0.001, sens: 0.99, spec: 0.99, per: tally(100000, 0.001, 0.99, 0.01) };
    rare.ppv = (rare.sens * rare.prev) / (rare.sens * rare.prev + (1 - rare.spec) * (1 - rare.prev));

    return {
      total, prev, sens, spec, t, at, prevNeeded, specNeeded, m, spam, cam, rare,
      joint: t.tp / total, margPos: t.flagged / total,
      bayesTrue: sens * prev, bayesFalse: (1 - spec) * (1 - prev),
      bayes: (sens * prev) / (sens * prev + (1 - spec) * (1 - prev)),
      ppvAtSpecNeeded: specNeeded === null ? NaN : at(100 * prev, specNeeded).ppv,
      ppvPerfectSens: at(100 * prev, 100 * spec, 100).ppv,
    };
  },

  claims: [
    c => c.t.pos === 20 && c.t.neg === 980,
    c => c.t.tp === 18 && c.t.fn === 2 && c.t.fp === 49 && c.t.tn === 931,
    c => c.t.flagged === 67 && c.t.flagged + c.t.unflagged === c.total,
    c => Math.abs(c.t.ppv - 18 / 67) < 1e-12 && c.t.ppv > 0.26 && c.t.ppv < 0.28,
    // the formula and the counting give the same number
    c => Math.abs(c.bayes - c.t.ppv) < 1e-12,
    c => Math.abs(c.joint / c.margPos - c.t.ppv) < 1e-12,
    c => Math.abs(c.bayesTrue - c.joint) < 1e-12 && Math.abs(c.bayesTrue + c.bayesFalse - c.margPos) < 1e-12,
    // the figure starts at the main example and its goal is not yet met there
    c => c.at(2, 95).tp === c.t.tp && c.at(2, 95).fp === c.t.fp,
    c => c.prevNeeded === 6 && c.at(c.prevNeeded, 95).ppv >= 0.5 && c.at(c.prevNeeded - 1, 95).ppv < 0.5,
    c => c.specNeeded === 99 && c.ppvAtSpecNeeded > 0.5 && c.at(2, 98).ppv < 0.5,
    // perfect sensitivity alone does not reach one half at the original base rate and specificity
    c => c.ppvPerfectSens < 0.5,
    c => c.m.pos === 10 && c.m.tp === 9 && c.m.fp === 99 && c.m.flagged === 108 && c.m.ppv > 0.08 && c.m.ppv < 0.09,
    c => c.spam.pos === 40 && c.spam.tp === 30 && c.spam.fn === 10 && c.spam.fp === 96 && c.spam.tn === 864 && c.spam.flagged === 126,
    c => c.cam.tp === 80 && c.cam.fp === 90 && Math.abs(c.cam.ppv - 80 / 170) < 1e-12,
    // the sensitivity mistaken for the answer is far outside the numeric tolerance
    c => Math.abs(c.cam.sens - c.cam.ppv) > 0.2,
    c => c.rare.per.tp === 99 && c.rare.per.fp === 999 && Math.abs(c.rare.per.ppv - c.rare.ppv) < 1e-12,
    c => c.rare.ppv > 0.085 && c.rare.ppv < 0.095,
  ],

  steps: [
    {
      kind: 'read', phase: 'hook',
      title: 'A good test and a rare condition',
      body: c => md`
A screening test for a disease is given to **${big(c.total)}** people. Three facts describe the situation:

- **${pct(c.prev)}** of the people have the disease. This share is the **base rate** (or prevalence).
- Of the people who have the disease, the test is positive for **${pct(c.sens)}**. This is its **sensitivity**.
- Of the people who do not have it, the test is correctly negative for **${pct(c.spec)}**. This is its **specificity**. The other ${pct(1 - c.spec)} test positive by mistake.

By both measures the test is good. The numbers are invented, chosen to be round.`,
    },
    {
      kind: 'predict', phase: 'hook', input: 'numeric',
      title: 'One positive result',
      body: c => md`
One of these people tests positive.

Base rate ${pct(c.prev)}, sensitivity ${pct(c.sens)}, specificity ${pct(c.spec)}. What is the probability that this person **has the disease**? Give your gut answer, as a percentage or a decimal.`,
      answer: c => ({ value: c.t.ppv, tol: 0.05 }),
      digits: 2,
      hints: [md`There is no need to calculate yet. The next steps work it out by counting.`],
      reveal: c => md`
Most people say something near ${pct(c.sens)}, because that is the number attached to "positive".

No formula is needed to see where the much smaller answer comes from. It is enough to count people, which you will do next.`,
    },
    {
      kind: 'numeric', phase: 'explore', id: 'ppv-from-icons',
      title: 'Count the positives',
      body: c => md`
Each icon is one of **${big(c.total)}** people. **${c.t.pos}** have the disease, and the test is positive for **${c.t.tp}** of them. **${c.t.neg}** do not have it, and the test is positive for **${c.t.fp}** of them by mistake.

The two groups that tested positive are emphasised. Among the people who **test positive**, what share has the disease?`,
      widget: c => ({
        type: 'icons',
        params: {
          total: c.total, cols: 50, block: 10,
          groups: [
            { label: 'disease, test positive', count: c.t.tp, color: 0, shape: 'square' },
            { label: 'disease, test negative', count: c.t.fn, color: 1, shape: 'ring' },
            { label: 'no disease, test positive', count: c.t.fp, color: 2, shape: 'cross' },
          ],
          rest: 'no disease, test negative',
          highlight: () => [0, 2],
        },
      }),
      answer: c => ({ value: c.t.ppv, tol: 0.006 }),
      digits: 3,
      hints: [md`You are only looking at people who tested positive, so they are the denominator. How many are there in total?`, c => md`$${c.t.tp} / (${c.t.tp} + ${c.t.fp})$`],
      feedback: {
        right: c => md`
$${c.t.tp} / ${c.t.flagged} = ${fmt(c.t.ppv, 3)}$. About ${pct(c.t.ppv)} of positive results are real: roughly one in four.

The test errs on only ${pct(1 - c.spec)} of the people without the disease, but there are ${c.t.neg} of those, so ${pct(1 - c.spec)} of them (${c.t.fp}) outnumbers ${pct(c.sens)} of the ${c.t.pos} who have it (${c.t.tp}).`,
        wrong: c => md`Divide the positives who have the disease by all positives: $${c.t.tp} / (${c.t.tp} + ${c.t.fp})$. The ${big(c.total)} is not the denominator, because the question is only about people who tested positive.`,
      },
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'What would make a positive trustworthy?',
      body: c => md`
The same ${big(c.total)} people, with two things you can change: how common the disease is, and how rarely the test raises a false alarm. Sensitivity stays at ${pct(c.sens)}.

At a base rate of ${pct(c.prev)}, only about ${pct(c.t.ppv)} of positives are real. Change the settings and watch the two emphasised groups. Try more than one way.`,
      widget: c => ({
        type: 'icons',
        params: {
          total: c.total, cols: 50, block: 10,
          controls: [
            { id: 'prev', label: 'base rate (%)', min: 1, max: 30, step: 1, value: 100 * c.prev },
            { id: 'spec', label: 'specificity (%)', min: 80, max: 99, step: 1, value: 100 * c.spec },
          ],
          groups: s => {
            const k = c.at(s.prev, s.spec);
            return [
              { label: 'disease, test positive', count: k.tp, color: 0, shape: 'square' },
              { label: 'disease, test negative', count: k.fn, color: 1, shape: 'ring' },
              { label: 'no disease, test positive', count: k.fp, color: 2, shape: 'cross' },
            ];
          },
          rest: 'no disease, test negative',
          highlight: () => [0, 2],
          readout: s => {
            const k = c.at(s.prev, s.spec);
            return md`**${k.flagged}** people test positive, and **${k.tp}** of them have the disease. Share of positives that are real: ${k.tp} / ${k.flagged} = **${k.ppv.toFixed(2)}**`;
          },
          out: s => ({ ppv: c.at(s.prev, s.spec).ppv }),
        },
      }),
      goal: 'Make at least half of the positive results belong to people who have the disease.',
      done: (c, w) => w.ppv >= 0.5, explainAfterGoal: true,
      solution: c => ({ prev: c.prevNeeded }),
      hints: [md`Raise the base rate, or raise the specificity. Watch which group of icons each one changes.`],
      feedback: {
        right: (c, w) => md`
Now **${pct(w.ppv)}** of positives are real (base rate ${w.prev}%, specificity ${w.spec}%).

With the original test, a base rate of ${c.prevNeeded}% is enough. At the original ${pct(c.prev)} base rate, specificity has to reach ${c.specNeeded}% (giving ${pct(c.ppvAtSpecNeeded)}). Even a test that caught every case would not get there at ${pct(c.spec)} specificity (${pct(c.ppvPerfectSens)}): it adds two true positives and removes no false ones.

The same test is trustworthy or not depending on how rare its target is.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'Three kinds of probability in one picture',
      body: c => md`
Treat a share of the ${big(c.total)} people as a probability. Write [[a:disease and positive]] for the ${c.t.tp} and [[c:no disease but positive]] for the ${c.t.fp}.

- **Joint probability**: both things at once. $P(\text{disease and positive}) = \qa{${c.t.tp}}/${c.total} = ${fmt(c.joint, 3)}$.
- **Marginal probability**: one thing, ignoring the other. $P(\text{positive}) = (\qa{${c.t.tp}} + \qc{${c.t.fp}})/${c.total} = ${fmt(c.margPos, 3)}$.
- **Conditional probability**: one thing *among the cases where* the other holds. The bar "$\mid$" is read "given".

$$P(\text{disease} \mid \text{positive}) = \frac{\qa{${c.t.tp}}}{\qa{${c.t.tp}} + \qc{${c.t.fp}}} = ${fmt(c.t.ppv, 3)}$$

Conditioning means restricting attention to one group and taking a share within it. In general, conditional = joint ÷ marginal: $P(A \mid B) = P(A \text{ and } B) / P(B)$.`,
    },
    {
      kind: 'read', phase: 'name',
      title: 'Bayes\' rule is the counting, written down',
      body: c => md`
You were given $P(\text{positive} \mid \text{disease})$ and wanted $P(\text{disease} \mid \text{positive})$. **Bayes' rule** turns one into the other. With $D$ for disease and $+$ for a positive test:

$$P(D \mid +) = \frac{\qa{P(+ \mid D)\,P(D)}}{\qa{P(+ \mid D)\,P(D)} + \qc{P(+ \mid \text{no } D)\,P(\text{no } D)}}$$

- $\qa{${fmt(c.sens, 2)} \times ${fmt(c.prev, 2)} = ${fmt(c.bayesTrue, 3)}}$: the true positives, ${c.t.tp} of ${big(c.total)}.
- $\qc{${fmt(1 - c.spec, 2)} \times ${fmt(1 - c.prev, 2)} = ${fmt(c.bayesFalse, 3)}}$: the false positives, ${c.t.fp} of ${big(c.total)}.

$$P(D \mid +) = \frac{${fmt(c.bayesTrue, 3)}}{${fmt(c.bayesTrue, 3)} + ${fmt(c.bayesFalse, 3)}} = ${fmt(c.bayes, 3)}$$

The same ${c.t.tp}/${c.t.flagged} as before. When the formula feels opaque, go back to counting.`,
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example: a rarer condition',
      body: c => md`
Another test is given to **${big(c.m.total)}** people. **1%** have the condition. The test is positive for **90%** of those who have it, and also for **10%** of those who do not. A person tests positive. Find the probability that they have the condition.`,
      lines: [
        c => md`Split the people by the base rate: 1% of ${big(c.m.total)} is **${c.m.pos}** with the condition, leaving **${c.m.neg}** without.`,
        c => md`True positives: 90% of ${c.m.pos} is **${c.m.tp}**.`,
        c => md`False positives: 10% of ${c.m.neg} is **${c.m.fp}**.`,
        c => md`Everyone who tests positive: $${c.m.tp} + ${c.m.fp} = ${c.m.flagged}$.`,
        c => md`Share of positives who have the condition: $${c.m.tp} / ${c.m.flagged} = ${fmt(c.m.ppv, 3)}$, about ${pct(c.m.ppv)}. A positive result here is a reason for a second test, not a diagnosis.`,
      ],
      ask: c => md`Why is the last division by ${c.m.flagged}, and not by ${c.m.pos} or by ${big(c.m.total)}?`,
      options: c => [
        { text: `The question is about a person known to have tested positive, so the ${c.m.flagged} people who tested positive are the group to take a share of`, correct: true, why: md`"Given a positive test" restricts attention to the positives. The denominator of a conditional probability is always the group named after "given".` },
        { text: `Dividing by ${c.m.pos} would be just as good: it also compares the ${c.m.tp} with a group they belong to`, misconception: 'confusion-of-inverse', why: md`$${c.m.tp}/${c.m.pos} = ${fmt(c.m.tp / c.m.pos, 2)}$ is the share of people with the condition who test positive: $P(\text{positive} \mid \text{condition})$. The question asks for the reverse.` },
        { text: `Dividing by ${big(c.m.total)} would be more accurate, because it uses everyone`, misconception: 'joint-vs-conditional', why: md`$${c.m.tp}/${c.m.total}$ is the joint probability of having the condition *and* testing positive. It ignores that this person is already known to be positive.` },
      ],
    },
    {
      kind: 'table', phase: 'practice', id: 'count-table', support: true,
      title: 'Your turn, with the table laid out',
      body: c => md`
A spam filter checks **${big(c.spam.total)}** emails.

- ${pct(c.spam.prev)} are spam (the row totals are given).
- The filter flags ${pct(c.spam.sens)} of the spam.
- It also flags ${pct(c.spam.falsePos)} of the genuine emails.

Fill in the counts. The bottom row is the sum of the two rows above it.`,
      rows: ['spam', 'genuine', 'all emails'],
      cols: ['flagged', 'not flagged', 'total'],
      cells: c => [
        [{ value: c.spam.tp }, { value: c.spam.fn }, { value: c.spam.pos, given: true }],
        [{ value: c.spam.fp }, { value: c.spam.tn }, { value: c.spam.neg, given: true }],
        [{ value: c.spam.flagged }, { value: c.spam.unflagged }, { value: c.spam.total, given: true, text: big(c.spam.total) }],
      ],
      hints: [
        c => md`Top row: ${pct(c.spam.sens)} of ${c.spam.pos} are flagged, and the rest of the ${c.spam.pos} are not.`,
        c => md`Middle row: ${pct(c.spam.falsePos)} of ${c.spam.neg} are flagged, and the rest are not. Then add each column.`,
      ],
      feedback: {
        right: c => md`
The "flagged" column holds **${c.spam.tp}** spam emails next to **${c.spam.fp}** genuine ones. So the share of flagged emails that are spam is $${c.spam.tp}/${c.spam.flagged} = ${fmt(c.spam.ppv, 2)}$: most of what lands in the spam folder is genuine.`,
        wrong: c => md`Work row by row. Spam: ${pct(c.spam.sens)} of ${c.spam.pos} flagged. Genuine: ${pct(c.spam.falsePos)} of ${c.spam.neg} flagged. Then add each column.`,
      },
    },
    {
      kind: 'numeric', phase: 'practice', id: 'ppv-from-rates',
      title: 'From rates alone',
      body: c => md`
An inspection camera checks parts on a production line. **${pct(c.cam.prev)}** of parts are defective. The camera rejects **${pct(c.cam.sens)}** of the defective parts, and also rejects **${pct(c.cam.falsePos)}** of the good ones.

A part is rejected. What is the probability that it is defective?`,
      answer: c => ({ value: c.cam.ppv, tol: 0.006 }),
      digits: 3,
      hints: [c => md`Imagine ${big(c.cam.total)} parts. How many are defective, and how many of those are rejected?`, c => md`${c.cam.tp} defective parts are rejected and ${c.cam.fp} good ones. The rejected parts are the denominator.`],
      feedback: {
        right: c => md`Of ${big(c.cam.total)} parts, ${c.cam.pos} are defective and ${c.cam.tp} of them are rejected. Of the ${c.cam.neg} good parts, ${c.cam.fp} are rejected. So $${c.cam.tp} / (${c.cam.tp} + ${c.cam.fp}) = ${fmt(c.cam.ppv, 3)}$: fewer than half of the rejected parts are defective.`,
        wrong: c => md`Count ${big(c.cam.total)} parts: ${c.cam.pos} defective, of which ${c.cam.tp} are rejected, and ${c.cam.neg} good, of which ${c.cam.fp} are rejected. The answer is the defective share of all rejected parts. It is not ${pct(c.cam.sens)}: that is the share of defective parts that get rejected.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'which-conditional',
      title: 'Which way round?',
      body: c => md`
A test is given to ${big(c.total)} people: ${c.t.pos} have the disease, ${c.t.flagged} test positive, and ${c.t.tp} are both.

Two conditional probabilities can be formed, $${c.t.tp}/${c.t.pos} = ${fmt(c.t.tp / c.t.pos, 2)}$ and $${c.t.tp}/${c.t.flagged} = ${fmt(c.t.ppv, 2)}$. Which question does **${fmt(c.t.tp / c.t.pos, 2)}** answer?`,
      options: c => [
        { text: 'Of the people who have the disease, what share tests positive?', correct: true, why: md`$${c.t.tp}/${c.t.pos}$ has the people with the disease as its denominator, so it is $P(\text{positive} \mid \text{disease})$: the sensitivity.` },
        { text: 'Of the people who test positive, what share has the disease?', misconception: 'confusion-of-inverse', why: md`That one has the positives as its denominator: $P(\text{disease} \mid \text{positive}) = ${c.t.tp}/${c.t.flagged} = ${fmt(c.t.ppv, 2)}$. Swapping the two is a very common error: $P(A \mid B)$ and $P(B \mid A)$ are different numbers.` },
        { text: 'What share of all the people has the disease and tests positive?', misconception: 'joint-vs-conditional', why: md`That is the joint probability, with all ${big(c.total)} people as the denominator: $${c.t.tp}/${c.total} = ${fmt(c.joint, 3)}$.` },
      ],
      hints: [md`Look at the denominator. It tells you which group you are standing in.`],
    },
    {
      kind: 'choice', phase: 'transfer', id: 'rare-target',
      title: 'An excellent detector, a very rare target',
      body: c => md`
A bank's fraud detector flags **${pct(c.rare.sens)}** of fraudulent card payments and wrongly flags only **${pct(1 - c.rare.spec)}** of legitimate ones. Only **1 in ${big(Math.round(1 / c.rare.prev))}** payments is fraudulent.

The detector flags a payment. How likely is it that the payment is fraudulent?`,
      options: c => [
        { text: `About ${pct(c.rare.sens)}`, misconception: 'base-rate-neglect', why: md`${pct(c.rare.sens)} is $P(\text{flagged} \mid \text{fraud})$. The question asks for $P(\text{fraud} \mid \text{flagged})$, which also depends on how rare fraud is.` },
        { text: `About ${pct(c.rare.ppv)}`, correct: true, why: md`Count ${big(c.rare.per.total)} payments: ${c.rare.per.pos} are fraudulent and ${c.rare.per.tp} of them are flagged. Of the other ${big(c.rare.per.neg)}, ${pct(1 - c.rare.spec)} are flagged: ${c.rare.per.fp}. So $${c.rare.per.tp} / (${c.rare.per.tp} + ${c.rare.per.fp}) = ${fmt(c.rare.ppv, 2)}$. Even an excellent detector produces mostly false alarms when its target is this rare.` },
        { text: `About ${pct(c.rare.prev, 1)}: fraud is that rare whatever the detector says`, misconception: 'evidence-neglect', why: md`The flag does carry information: it raises the probability from ${pct(c.rare.prev, 1)} to about ${pct(c.rare.ppv)}, roughly ${fmt(c.rare.ppv / c.rare.prev, 0)} times higher. It just does not raise it to near certainty.` },
        { text: 'It cannot be worked out without the total number of payments', misconception: 'needs-total', why: md`The total cancels. Any convenient total gives the same share. Per ${big(c.rare.per.total)} payments there are ${c.rare.per.tp} true flags and ${c.rare.per.fp} false ones.` },
      ],
      hints: [md`Pick a convenient total, such as 100,000 payments, and count true flags and false flags.`],
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-conditional',
      title: 'From memory',
      body: md`Without looking back: what is the difference between $P(A \mid B)$ and $P(B \mid A)$, and why can a positive result from a good test still be wrong most of the time?`,
      model: md`
$P(A \mid B)$ is the share of the $B$ cases in which $A$ holds, and $P(B \mid A)$ is the share of the $A$ cases in which $B$ holds. The denominators are different groups, so the two numbers generally differ.

When a condition is rare, the people without it vastly outnumber those with it. A small error rate applied to that large group produces more false positives than the test's high hit rate produces true positives from the small group. Counting both kinds of positive, and dividing the true ones by all of them, is Bayes' rule.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: c => md`
- A **joint** probability is the share of everyone for whom two things hold at once. A **marginal** probability is the share for whom one thing holds. A **conditional** probability is a share *within* a group: joint ÷ marginal.
- $P(A \mid B)$ and $P(B \mid A)$ are different numbers. For the screening test they were ${fmt(c.sens, 2)} and ${fmt(c.t.ppv, 2)}.
- What a positive result means depends on the **base rate**. With a rare target, false positives from the large "no" group can outnumber true positives from the small "yes" group.
- **Bayes' rule** turns one conditional into the other. It is the counting written as a formula.

Two places this returns. A p-value is $P(\text{data this extreme} \mid \text{no effect})$, and reading it as $P(\text{no effect} \mid \text{data})$ is the same swap you avoided here. And in the modelling track, the base rate becomes a *prior* and Bayes' rule becomes the whole method.`,
    },
  ],
};
