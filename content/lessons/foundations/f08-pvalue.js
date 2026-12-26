import { md, fmt } from '../../../app/runtime/md.js';

export default {
  id: 'f08-pvalue',
  title: 'Null, test statistic and p-value by shuffling',
  track: 'foundations',
  minutes: 12,
  question: 'Two small groups differ a little. How do you tell a real difference from the noise that sixteen numbers always show?',
  summary: 'Build a null distribution by shuffling labels, read a p-value off it, and say precisely what that number means.',
  prereqs: ['f06-sampling-variation'],
  sources: [{ text: 'Foundations: the permutation test, the standard introduction to testing by simulation.' }],

  setup({ E }) {
    // Two small groups with a real but modest difference, fixed by seed.
    const r = new E.RNG('f08-data');
    const treated = Array.from({ length: 8 }, () => E.summary.round(r.normal(1.0, 1), 1));
    const control = Array.from({ length: 8 }, () => E.summary.round(r.normal(0.0, 1), 1));
    const observed = E.summary.mean(treated) - E.summary.mean(control);
    const pooled = [...treated, ...control];
    const draw = rng => {
      const s = rng.shuffle(pooled);
      return E.summary.mean(s.slice(0, 8)) - E.summary.mean(s.slice(8));
    };
    // Reference run for the numbers quoted in the text (same logic as the figure).
    const ref = E.tests.permutationTest(treated, control, { reps: 20000, seed: 8, alternative: 'greater' });
    const ex = { count: 46, reps: 2000 }, pr = { count: 85, reps: 5000 };
    // The transfer case: a small study whose p-value is unremarkable.
    const small = { n: 5, p: 0.21 };
    const dots = 40, dotsIn = 2;
    return {
      treated, control, observed, pooled, draw, pRef: ref.p, ex, pEx: ex.count / ex.reps, pr, pPr: pr.count / pr.reps, small,
      dots, dotsIn, alpha: dotsIn / dots, z05: E.dist.normal().quantile(0.95),
    };
  },

  claims: [
    c => c.observed > 0.5 && c.observed < 2,
    c => c.pRef > 0.001 && c.pRef < 0.2,
    c => Math.abs(c.z05 - 1.645) < 0.001,
    c => c.alpha === 0.05,
    c => Math.abs(c.pEx - 0.023) < 1e-12 && Math.abs(c.pPr - 0.017) < 1e-12,
  ],

  steps: [
    {
      kind: 'read', phase: 'hook',
      title: 'Is the difference real?',
      body: c => md`
Eight samples got a treatment, eight did not. You measured one number per sample.

- **Treated:** ${c.treated.join(', ')}
- **Control:** ${c.control.join(', ')}

The treated mean is higher by **${fmt(c.observed, 2)}**. That difference is your **test statistic**: one number that summarises what you care about.

Sixteen noisy numbers show *some* difference even when the treatment does nothing. The question is whether ${fmt(c.observed, 2)} is more than noise would give.`,
    },
    {
      kind: 'predict', phase: 'hook',
      title: 'Peel off the labels',
      body: md`
Suppose the treatment truly does nothing. Then "treated" and "control" are meaningless stickers on sixteen numbers.

If you peeled the stickers off, stuck them back on **at random**, and recomputed the difference in means, what would you see across many re-stickerings?`,
      options: [
        { text: 'Differences scattered around zero, sometimes positive, sometimes negative', correct: true, why: md`Random labels have no connection to the values, so neither group is favoured on average.` },
        { text: 'The same difference every time', why: md`The sixteen values stay the same, but which eight count as "treated" changes, so the two means change.` },
        { text: 'Differences scattered around the observed one', why: md`That would mean random stickers still "know" which samples were treated.` },
      ],
      reveal: md`Next you will build that scatter yourself and see where your real result falls in it.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'Build the scatter',
      body: c => md`
Each press shuffles the sixteen labels and records the difference in means. The vertical line marks what you observed, **${fmt(c.observed, 2)}**.

Watch two things: where the pile centres, and what share of shuffles lands at or beyond the line.`,
      widget: c => ({
        type: 'sim',
        params: {
          seed: 8, draw: c.draw, x: [-2.5, 2.5], bins: 50, statLabel: 'difference in means (treated − control)',
          marks: () => [{ x: c.observed, label: `observed ${c.observed.toFixed(2)}` }],
          tail: () => ({ from: c.observed, dir: 'ge', label: 'shuffles at or beyond the observed difference' }),
          batches: [1, 100, 1000],
        },
      }),
      goal: 'Record at least 2,000 shuffles.',
      done: (c, w) => w.n >= 2000,
      solution: { n: 3000 },
      feedback: {
        right: (c, w) => md`
The pile centres on zero, as predicted. Out of ${w.n} shuffles, ${w.tailCount} gave a difference of ${fmt(c.observed, 2)} or more: a share of **${fmt(w.tailFrac, 3)}**.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'Three names for what you just built',
      body: c => md`
- The **null hypothesis** is the assumption you shuffled under: the labels do not matter.
- The [[b:null distribution]] is the pile: every value the test statistic takes when the null is true.
- The [[a:p-value]] is the share of that pile at least as extreme as what you observed.

$$\qa{p} = \frac{\qa{\text{shuffles at or beyond the observed value}}}{\qb{\text{all shuffles}}}$$

For your sixteen samples a long run gives $\qa{p} \approx ${fmt(c.pRef, 3)}$. Read it as: *if the labels did not matter*, a difference this large would still turn up in about ${fmt(100 * c.pRef, 1)}% of experiments.`,
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example',
      body: c => md`A colleague runs the same procedure on their data: **${c.ex.reps} shuffles**, of which **${c.ex.count}** gave a difference at least as large as the observed one. Find their one-sided p-value.`,
      lines: [
        md`The null: their group labels do not matter. Shuffling the labels is how the null was simulated.`,
        c => md`Count the shuffles at least as extreme as the real result: ${c.ex.count}.`,
        c => md`Divide by all shuffles: $p = ${c.ex.count} / ${c.ex.reps} = ${fmt(c.pEx, 3)}$.`,
        c => md`Careful implementations report $(${c.ex.count} + 1)/(${c.ex.reps} + 1)$: the real labelling is itself one possible arrangement, so a p-value can never be exactly zero.`,
      ],
      ask: md`Why count the shuffles *at or beyond* the observed value, and not only those exactly equal to it?`,
      options: [
        { text: 'Any single exact value is rare whether or not the null is true, so only "this extreme or more" measures how surprising the result is', correct: true, why: md`With a fine-grained statistic almost no shuffle matches the observed value exactly. The tail asks the useful question: how often does chance do at least this well?` },
        { text: 'Larger differences are more likely to be real effects', misconception: 'p-is-prob-null', why: md`The count is made entirely under the null, where no effect is real. It says nothing yet about which hypothesis is true.` },
        { text: 'It makes the p-value smaller', misconception: 'slip', why: md`It makes it larger: the tail includes the exact matches and everything beyond them.` },
      ],
    },
    {
      kind: 'numeric', phase: 'practice', id: 'p-from-counts', support: true,
      body: c => md`
Your turn, same recipe. Another lab runs **${c.pr.reps} shuffles**, and **${c.pr.count}** of them give a difference at least as large as the observed one.

$$p = \frac{\text{shuffles at or beyond the observed value}}{\text{all shuffles}}$$

What is the one-sided p-value?`,
      answer: c => ({ value: c.pPr, tol: 0.0006 }),
      digits: 3,
      hints: [c => md`Divide ${c.pr.count} by ${c.pr.reps}.`],
      feedback: {
        right: c => md`$${c.pr.count} / ${c.pr.reps} = ${fmt(c.pPr, 3)}$.`,
        wrong: c => md`The p-value is a share of the shuffles: the ${c.pr.count} extreme ones out of all ${c.pr.reps}.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'p-meaning',
      body: c => md`A shuffle test gives a p-value of ${fmt(c.pEx, 3)}. Which statement is correct?`,
      options: c => [
        { text: `If the labels did not matter, a difference this large or larger would turn up in about ${fmt(100 * c.pEx, 1)}% of experiments`, correct: true, why: md`A p-value is computed *assuming the null is true*. It is a statement about the data given the null.` },
        { text: `There is a ${fmt(100 * c.pEx, 1)}% probability that the treatment does nothing`, misconception: 'p-is-prob-null', why: md`This flips the conditional. The p-value is P(data this extreme | null), not P(null | data). Getting the second needs a prior, which is where the modelling track goes.` },
        { text: `There is a ${fmt(100 * (1 - c.pEx), 1)}% probability that the treatment works`, misconception: 'one-minus-p-is-prob-real', why: md`Same mistake in another form: $1 - p$ is not the probability that the effect is real.` },
        { text: 'The treatment effect is large', misconception: 'sig-means-important', why: md`A p-value mixes effect size with sample size and noise. A tiny effect can give a tiny p with enough data, and a large effect can give a large p with too little.` },
      ],
      hints: [md`Ask: under what assumption were the shuffles generated?`],
    },
    {
      kind: 'interact', phase: 'practice', id: 'alpha-tail',
      title: 'Where "too extreme" starts',
      body: c => md`
Before looking at data, people often fix a **significance level** $\alpha$: the share of the null distribution they will call "too extreme to be chance".

Here a null distribution is drawn as **${c.dots} equally likely outcomes**, one dot each. **Drag the boundary so that the tail beyond it holds 5% of them.**`,
      widget: c => ({ type: 'dist', params: { family: 'normal', args: () => [0, 1], x: [-3.5, 3.5], shade: 'upper', handles: [0.5], dots: c.dots, xLabel: 'test statistic under the null (in standard deviations)' } }),
      check: (c, w) => (w.dotsIn === c.dotsIn ? true : { ok: false, msg: `The tail holds ${w.dotsIn} of ${c.dots} dots, which is ${fmt(100 * w.dotsIn / c.dots, 1)}%. Aim for 5%.` }),
      solution: c => ({ a: c.z05 }),
      hints: [c => md`5% of ${c.dots} dots is ${c.dotsIn} dots.`, md`Move right to shrink the tail. The boundary ends up a little past 1.6 standard deviations.`],
      feedback: {
        right: c => md`${c.dotsIn} dots of ${c.dots}: 5%. The boundary sits near **${fmt(c.z05, 2)}** standard deviations, and anything beyond it has $p < 0.05$ in a one-sided test. Note what $\alpha$ is: how often you will cry wolf when nothing is there.`,
        wrong: md`Count the highlighted dots.`,
      },
    },
    {
      kind: 'order', phase: 'practice', id: 'test-recipe',
      body: md`Put the logic of a significance test in order.`,
      items: [
        'State the null hypothesis: what "nothing going on" means here',
        'Choose a test statistic that would be large if something were going on',
        'Work out how that statistic behaves when the null is true',
        'Compute the statistic on your real data',
        'Report how often the null gives a value at least that extreme',
      ],
      hints: [md`The observed value is compared against the null distribution, so the null distribution has to be defined first.`],
      feedback: {
        right: md`Every test you will meet is this recipe with a different statistic and a different way of getting the null distribution.`,
        wrong: md`Start from the assumption ("nothing going on"), then decide what to measure, then learn how that measurement behaves under the assumption, and only then look at the data.`,
      },
    },
    {
      kind: 'recall', phase: 'transfer', id: 'design-a-shuffle',
      title: 'What could you legitimately shuffle?',
      body: md`A school randomly assigns **whole classrooms** to a new reading programme or usual teaching. It records individual scores. Each class has the same size.

Plan a two-sided test of no effect. Specify the statistic, what to shuffle, and what to count.`,
      model: md`Compare the absolute difference in mean scores. Reassign treatment labels to **whole classes**, preserving the original number treated. Keep classmates together because they shared an assignment. Count differences at least as large as observed. Shuffling individual children would simulate a different experiment.`,
    },
    {
      kind: 'choice', phase: 'transfer', id: 'nonsig-small-study',
      title: 'Does the pilot rule out a useful effect?',
      body: c => md`
A pilot randomly assigns a new fertiliser or none on **${c.small.n} plots each**. The fertilised plots yield more on average, and a shuffle test gives $p = ${fmt(c.small.p, 2)}$.

The report concludes: "the fertiliser has no effect". What is the sound reading?`,
      options: c => [
        { text: 'The data are compatible with no effect and also with a real one; ten plots cannot tell them apart', correct: true, why: md`A p-value of ${fmt(c.small.p, 2)} says chance alone often produces a gap this size. With so few plots, chance produces large gaps easily, so a real effect could be hidden in there.` },
        { text: 'Correct: the test shows the fertiliser does nothing', misconception: 'nonsig-means-no-effect', why: md`Failing to rule out chance is not the same as showing there is nothing. The null was assumed, not demonstrated.` },
        { text: `There is a ${fmt(100 * c.small.p, 0)}% probability that the fertiliser does nothing`, misconception: 'p-is-prob-null', why: md`The p-value is the probability of data this extreme *if* the null holds, not the probability of the null.` },
        { text: 'The shuffle test is not valid for plots, only for treated samples', misconception: 'slip', why: md`The recipe needs only labels that would be arbitrary under the null. Plots qualify.` },
      ],
      hints: [md`How easily would ten noisy numbers split into two groups with different means by accident?`],
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-p-value',
      title: 'From memory',
      body: md`Without looking back: what is a p-value, and what are two things it is **not**?`,
      model: md`
A p-value is the share of the null distribution at least as extreme as the observed result: how often chance alone, **with the null assumed true**, does at least this well.

It is **not** the probability that the null is true, $1 - p$ is **not** the probability that the effect is real, and it does **not** measure how large or important an effect is. A large p-value does not show there is no effect.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: c => md`
- The **null hypothesis** is a precise version of "nothing going on". Here: the labels are arbitrary.
- The **test statistic** is one number chosen to be large when something *is* going on.
- The **null distribution** is how that number behaves under the null. Shuffling builds it directly from the data.
- The **p-value** is the share of the null distribution at least as extreme as what you saw. For your sixteen samples it is about **${fmt(c.pRef, 3)}**.
- The **significance level** $\alpha$ is a cut-off chosen in advance, and it is your false-alarm rate when the null is true.

Next: what $\alpha$ costs you in missed effects, and how sample size buys them back.`,
    },
  ],
};
