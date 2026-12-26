import { md, fmt, pct } from '../../../app/runtime/md.js';

export default {
  id: 'f04-continuous',
  title: 'Continuous distributions',
  track: 'foundations',
  minutes: 13,
  question: 'A height can be any value in a range, so no single value can be given a probability. How is probability assigned to a continuous quantity at all?',
  summary: 'Read probabilities as areas under a density curve, use the 68-95-99.7 pattern of the normal, and recognise Student\'s t, beta, exponential and gamma distributions by what they are for.',
  prereqs: ['f03-discrete'],
  sources: [{ text: 'Foundations: density curves and the common continuous families. Every probability in this lesson is computed from the distribution functions in the engine; the heights, scores and waiting times are invented examples.' }],
  misconceptions: {
    'normal-for-everything': 'Reaching for the normal distribution whatever range the quantity can take',
    'sd-percent-of-scale': 'Reading a fixed distance as a fixed share, without measuring it in SDs',
    'tail-not-halved': 'Giving both tails when the question asks for one side',
  },

  setup({ E }) {
    const D = E.dist;
    const z = D.normal(0, 1);
    const within = k => z.cdf(k) - z.cdf(-k);

    // The running example: heights, supposed normal.
    const h = { mean: 170, sd: 10, lo: 160, hi: 180, tall: 190 };
    const hd = D.normal(h.mean, h.sd);
    h.prob = hd.cdf(h.hi) - hd.cdf(h.lo);
    h.tail = 1 - hd.cdf(h.tall);
    h.tailK = (h.tall - h.mean) / h.sd;

    // The same curve as 40 equally likely values.
    const dots = 40, dotsMid = 38;
    const z95 = z.quantile(0.975);
    const dotLo = hd.quantile(0.5 / dots), dotHi = hd.quantile(1 - 0.5 / dots);
    const dotsAt = (a, b) => Array.from({ length: dots }, (_, i) => hd.quantile((i + 0.5) / dots)).filter(v => v >= a && v <= b).length;

    // Density is not probability: a narrow normal has a peak above 1.
    const narrowSd = 0.1;
    const narrowPeak = D.normal(0, narrowSd).pdf(0);
    const narrowBand = D.normal(0, narrowSd).cdf(0.01) - D.normal(0, narrowSd).cdf(-0.01);

    // Worked example: a score with mean 100 and SD 15.
    const sc = { mean: 100, sd: 15, lo: 70, hi: 130 };
    const scDist = D.normal(sc.mean, sc.sd);
    sc.prob = scDist.cdf(sc.hi) - scDist.cdf(sc.lo);
    sc.k = (sc.hi - sc.mean) / sc.sd;
    sc.wideSd = sc.hi - sc.mean;

    // Supported practice: apples.
    const ap = { mean: 150, sd: 20, lo: 130, hi: 170 };
    ap.prob = D.normal(ap.mean, ap.sd).cdf(ap.hi) - D.normal(ap.mean, ap.sd).cdf(ap.lo);

    // Student's t against the normal.
    const dfLow = 3, cut = 3;
    const tTailLow = 1 - D.studentT(dfLow).cdf(cut), zTail = 1 - z.cdf(cut);
    const df4 = 4;
    const t4cover = D.studentT(df4).cdf(z95) - D.studentT(df4).cdf(-z95);
    const t4cut = D.studentT(df4).quantile(0.975);

    // Beta.
    const wide = D.beta(2, 8), tight = D.beta(20, 80);

    // Exponential and gamma.
    const rate = 0.5, exDots = 20;
    const ex = D.exponential(rate);
    const exMedian = ex.quantile(0.5);
    const belowMean = ex.cdf(ex.mean);
    const g = D.gamma(5, rate);

    // Curves for the gallery of families.
    const gallery = {
      "Student's t": { x: [-6, 6], y: [0, 0.45], xLabel: 'value', curves: [{ fn: x => D.studentT(dfLow).pdf(x), label: "Student's t" }, { fn: x => z.pdf(x), label: 'normal' }] },
      'exponential and gamma': { x: [0, 25], y: [0, 0.55], xLabel: 'value', curves: [{ fn: x => ex.pdf(x), label: 'exponential' }, { fn: x => g.pdf(Math.max(1e-9, x)), label: 'gamma' }] },
      beta: { x: [0, 1], y: [0, 11], xLabel: 'proportion', curves: [{ fn: x => wide.pdf(Math.min(0.9999, Math.max(0.0001, x))), label: 'a = 2, b = 8' }, { fn: x => tight.pdf(Math.min(0.9999, Math.max(0.0001, x))), label: 'a = 20, b = 80' }] },
    };

    return {
      h, dots, dotsMid, z95, dotLo, dotHi, dotsAtStart: dotsAt(h.lo, h.hi), dotsAt95: dotsAt(h.mean - z95 * h.sd, h.mean + z95 * h.sd),
      narrowSd, narrowPeak, narrowBand,
      w1: within(1), w2: within(2), w3: within(3), sc, ap,
      dfLow, cut, tTailLow, zTail, tailRatio: tTailLow / zTail, df4, t4cover, t4cut,
      wideMean: wide.mean, wideSd: Math.sqrt(wide.variance), tightMean: tight.mean, tightSd: Math.sqrt(tight.variance),
      rate, exDots, exMean: ex.mean, exMedian, belowMean, gammaMean: g.mean, gammaMedian: g.quantile(0.5),
      gallery, families: Object.keys(gallery),
      normalBelow0: D.normal(0.2, 0.15).cdf(0),
    };
  },

  claims: [
    c => Math.abs(c.h.prob - c.w1) < 1e-12 && c.h.tailK === 2,
    c => Math.abs(c.h.tail - (1 - c.w2) / 2) < 1e-12 && c.h.tail > 0.022 && c.h.tail < 0.0235,
    // the dot version: 38 of 40 dots inside 1.96 SDs, and the starting boundaries do not meet the goal
    c => c.dotsAt95 === c.dotsMid && c.dotsAtStart !== c.dotsMid && c.dotsMid / c.dots === 0.95,
    c => c.dotLo < c.h.mean - c.z95 * c.h.sd && c.dotHi > c.h.mean + c.z95 * c.h.sd,
    c => c.narrowPeak > 3.9 && c.narrowPeak < 4.0,
    c => c.narrowBand > 0.07 && c.narrowBand < 0.09,
    // the 68-95-99.7 pattern
    c => Math.abs(c.w1 - 0.6827) < 0.0005 && Math.abs(c.w2 - 0.9545) < 0.0005 && Math.abs(c.w3 - 0.9973) < 0.0005,
    c => Math.abs(c.z95 - 1.96) < 0.001,
    c => c.sc.k === 2 && Math.abs(c.sc.prob - c.w2) < 1e-9,
    c => Math.abs(c.ap.prob - c.w1) < 1e-9,
    // t has heavier tails than the normal
    c => c.tailRatio > 20 && c.tailRatio < 23,
    c => c.t4cover > 0.87 && c.t4cover < 0.89 && c.t4cut > 2.7 && c.t4cut < 2.8,
    // beta
    c => Math.abs(c.wideMean - 0.2) < 1e-12 && Math.abs(c.tightMean - 0.2) < 1e-12 && c.tightSd < c.wideSd / 2,
    // exponential: mean above median; gamma likewise
    c => c.exMean === 2 && c.exMedian < c.exMean && Math.abs(c.exMedian - 2 * Math.LN2) < 1e-6,
    c => c.belowMean > 0.63 && c.belowMean < 0.64,
    c => c.gammaMean === 10 && c.gammaMedian < c.gammaMean,
    c => c.normalBelow0 > 0.05,
  ],

  steps: [
    {
      kind: 'read', phase: 'hook',
      title: 'When outcomes cannot be listed',
      body: c => md`
A count has separate possible values (0, 1, 2, ...), so its distribution can be drawn as bars, one probability per value.

A height is not like that. It can be ${c.h.mean} cm, or ${c.h.mean}.3, or ${c.h.mean}.3075, or anything in between. Such a quantity is **continuous**.

Suppose the heights of adults in some population are spread in a symmetric bell shape around **${c.h.mean} cm**, with nearly everyone between ${c.h.mean - 3 * c.h.sd} and ${c.h.mean + 3 * c.h.sd} cm. You are about to measure one person chosen at random.`,
    },
    {
      kind: 'predict', phase: 'hook',
      title: 'Exactly 180',
      body: md`
Heights are spread smoothly around 170 cm, nearly all between 140 and 200 cm.

What is the probability that the next person is **exactly** 180 cm tall, meaning 180.000000... with infinitely many zeros?`,
      options: [
        { text: 'Zero', correct: true, why: md`There are infinitely many values near 180, and "exactly 180" is a single one of them. No single point carries any probability.` },
        { text: 'Small, and the height of the bell curve at 180 tells you what it is', misconception: 'density-is-probability', why: md`The height of the curve is not a probability. It can even be greater than 1.` },
        { text: 'It depends on how precisely you can measure', why: md`That is a fair point about real instruments, which round. A height recorded as "180" really means "between 179.5 and 180.5", and that range does have a probability. The exact value 180 does not.` },
      ],
      reveal: md`For a continuous quantity, only **ranges** have probability. The next figure shows how a range gets one.`,
    },
    {
      kind: 'interact', phase: 'explore', id: 'area-between',
      title: 'A range has an area',
      body: c => md`
The curve describes heights that are bell-shaped around ${c.h.mean} cm. It is high where heights are common and low where they are rare.

The shaded area between the two boundaries is the probability that a height falls between them. Drag the boundaries to find the probability of a height **between ${c.h.lo} and ${c.h.hi} cm**.`,
      widget: c => ({ type: 'dist', params: { family: 'normal', args: () => [c.h.mean, c.h.sd], x: [c.h.mean - 4 * c.h.sd, c.h.mean + 4 * c.h.sd], shade: 'between', handles: [166, 172], xLabel: 'height (cm)' } }),
      check: (c, w) => {
        const lo = Math.min(w.a, w.b), hi = Math.max(w.a, w.b);
        return Math.abs(lo - c.h.lo) < 0.75 && Math.abs(hi - c.h.hi) < 0.75 ? true : { ok: false, msg: md`The boundaries are at ${fmt(lo, 1)} and ${fmt(hi, 1)} cm. Put them at ${c.h.lo} and ${c.h.hi}.` };
      },
      solution: c => ({ a: c.h.lo, b: c.h.hi }),
      hints: [md`Drag one boundary left and the other right. The readout under the plot gives their positions and the shaded area.`],
      feedback: {
        right: c => md`
The shaded area is **${fmt(c.h.prob, 3)}**: about ${pct(c.h.prob)} of people are between ${c.h.lo} and ${c.h.hi} cm.

The whole area under the curve is 1, so an area is a share of all people. Narrow the range and the area shrinks towards zero, which is why a single exact height has probability zero.`,
        wrong: md`Read the boundary positions in the readout under the plot.`,
      },
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'The same curve as forty people',
      body: c => md`
Here is the same distribution of heights drawn another way: as **${c.dots} equally likely heights**, one dot each. Dots pile up where the curve was high. Each dot stands for the same share of the area, 1 in ${c.dots}, so a probability can be read by **counting dots**.

The boundaries start at ${c.h.lo} and ${c.h.hi} cm. Widen them until the range holds 95% of the dots.`,
      widget: c => ({ type: 'dist', params: { family: 'normal', args: () => [c.h.mean, c.h.sd], x: [c.h.mean - 4 * c.h.sd, c.h.mean + 4 * c.h.sd], shade: 'between', handles: [c.h.lo, c.h.hi], dots: c.dots, xLabel: 'height (cm)' } }),
      goal: c => `Make the range hold ${c.dotsMid} of the ${c.dots} dots, leaving one dot outside on each side.`,
      done: (c, w) => w.dotsIn === c.dotsMid && Math.min(w.a, w.b) > c.dotLo && Math.max(w.a, w.b) < c.dotHi,
      solution: c => ({ a: c.h.mean - c.z95 * c.h.sd, b: c.h.mean + c.z95 * c.h.sd }),
      hints: [c => md`95% of ${c.dots} dots is ${c.dotsMid} dots. Move each boundary outwards until only the outermost dot on its side is left out.`],
      feedback: {
        right: c => md`
${c.dotsMid} of ${c.dots} dots: 95%. The boundaries sit near ${fmt(c.h.mean - c.z95 * c.h.sd, 0)} and ${fmt(c.h.mean + c.z95 * c.h.sd, 0)} cm, about 20 cm either side of the centre.

With the earlier boundaries, ${c.h.lo} and ${c.h.hi}, the range held ${c.dotsAtStart} of the ${c.dots} dots (${pct(c.dotsAtStart / c.dots)}), which is the area of ${fmt(c.h.prob, 3)} you found on the curve, read to the nearest dot.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'Density: probability is area',
      body: c => md`
The distribution of a continuous quantity is drawn as a **density**: [[b:a smooth curve]], high where values are common. Only ranges have probability, and the probability of a range is the [[a:area under the curve]] over that range. The total area is 1.

$$\qa{P(${c.h.lo} \le X \le ${c.h.hi})} = \qa{\text{shaded area}} \text{ under } \qb{\text{the density}} = ${fmt(c.h.prob, 3)}$$

In the dot version, every dot is an equal slice of that area, so counting dots measures area.

The **height** of a density is not a probability. A bell curve of width ${fmt(c.narrowSd, 1)} has a peak height of ${fmt(c.narrowPeak, 2)}, well above 1. Yet the probability of landing within 0.01 of its centre is the area of a thin strip: ${fmt(c.narrowBand, 3)}.`,
    },
    {
      kind: 'read', phase: 'name',
      title: 'The normal distribution',
      body: c => md`
The symmetric bell curve you have been using is the **normal distribution**. It is set by two numbers: its **mean** (where the centre is) and its **standard deviation**, or **SD** (how wide it is; the next lesson shows how an SD is computed). The heights had mean ${c.h.mean} and SD ${c.h.sd}.

Measured in SDs from the mean, every normal distribution is the same curve:

- within 1 SD of the mean: ${pct(c.w1, 1)}
- within 2 SDs: ${pct(c.w2, 1)}
- within 3 SDs: ${pct(c.w3, 1)}

95% lies within **${fmt(c.z95, 2)} SDs**, which is where the dot boundaries ended up. The two tails outside any such range are equal, because the curve is symmetric.`,
    },
    {
      kind: 'explore', phase: 'name',
      title: 'Other shapes for other quantities',
      body: c => md`
Not every quantity can be bell-shaped. Three more families, each drawn in the figure when you pick it:

- **Student's t**: like the normal but with **heavier tails**, more probability far from the centre. Its extra number, the **degrees of freedom**, grows with sample size, and the t approaches the normal as it grows. It appears when a mean is judged against a spread estimated from a small sample.
- **Beta**: lives between 0 and 1, so it suits a **proportion**. Its numbers $a$ and $b$ set the mean, $a/(a+b)$, and larger values make it narrower.
- **Exponential** and **gamma**: positive and **right-skewed**, with most values small and a few very large, like waiting times. The gamma adds a shape number that moves the peak away from zero.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          height: 280, yTicks: [], grid: false,
          controls: [{ id: 'fam', label: 'family', options: c.families, value: c.families[0] }],
          view: s => {
            const f = c.gallery[s.fam];
            return {
              x: f.x, y: f.y, xLabel: f.xLabel,
              curves: f.curves.map((cv, j) => ({ fn: cv.fn, label: cv.label, color: j, dash: j === 1, n: 400 })),
            };
          },
        },
      }),
      goal: 'Look at each family, and finish on the one whose curves stay between 0 and 1.',
      done: (c, w) => w.fam === 'beta',
      solution: { fam: 'beta' },
      hints: [md`Use the "family" selector under the figure. Read the horizontal axis of each one.`],
      feedback: {
        right: c => md`
The beta curves stop at 0 and 1, which is what a proportion needs. Both have mean ${fmt(c.wideMean, 1)}: with $a = 2$, $b = 8$ the SD is ${fmt(c.wideSd, 3)}, and with $a = 20$, $b = 80$ it is ${fmt(c.tightSd, 3)}.

The other two families differ from the normal in other ways. Beyond ${c.cut}, the t with ${c.dfLow} degrees of freedom holds about ${fmt(c.tailRatio, 0)} times the area the normal does. The exponential and gamma curves start at zero and trail off to the right.`,
      },
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example: a share from a mean and an SD',
      body: c => md`
A test score is normally distributed with **mean ${c.sc.mean}** and **SD ${c.sc.sd}**. Find the share of scores between **${c.sc.lo}** and **${c.sc.hi}**.`,
      lines: [
        c => md`Measure the upper boundary in SDs from the mean: $(${c.sc.hi} - ${c.sc.mean}) / ${c.sc.sd} = ${c.sc.k}$.`,
        c => md`The lower boundary: $(${c.sc.lo} - ${c.sc.mean}) / ${c.sc.sd} = -${c.sc.k}$. So the range is "within ${c.sc.k} SDs of the mean".`,
        c => md`Every normal distribution has ${pct(c.w2, 1)} of its area within ${c.sc.k} SDs of the mean.`,
        c => md`So about **${pct(c.sc.prob, 1)}** of scores lie between ${c.sc.lo} and ${c.sc.hi}.`,
      ],
      ask: md`Why can the same percentages be used for heights in centimetres and for test scores?`,
      options: c => [
        { text: 'Every normal curve is the same shape, shifted by its mean and stretched by its SD, so the area within a given number of SDs is the same for all of them', correct: true, why: md`Converting a value to "how many SDs from the mean" removes the units. One curve then serves for every normal distribution.` },
        { text: `A distance of ${c.sc.hi - c.sc.mean} from the mean always covers about ${pct(c.w2)} of a distribution`, misconception: 'sd-percent-of-scale', why: md`The ${c.sc.hi - c.sc.mean} points matter only relative to the SD. If the SD were ${c.sc.wideSd}, the same range would be within 1 SD and hold only ${pct(c.w1)}.` },
        { text: `The curve has a height of ${fmt(c.w2, 3)} at 2 SDs for every normal distribution`, misconception: 'density-is-probability', why: md`${fmt(c.w2, 3)} is an area between two boundaries, not a height. The height of the curve at a point changes with the SD and is not a probability.` },
      ],
    },
    {
      kind: 'numeric', phase: 'practice', id: 'within-one-sd', support: true,
      title: 'Apples',
      body: c => md`
In any normal distribution, about ${pct(c.w1)} of values lie within 1 SD of the mean, about ${pct(c.w2)} within 2 SDs and about ${pct(c.w3, 1)} within 3 SDs.

The weights of apples from an orchard are normally distributed with **mean ${c.ap.mean} g** and **SD ${c.ap.sd} g**. What share of apples weighs between **${c.ap.lo} g** and **${c.ap.hi} g**?`,
      answer: c => ({ value: c.ap.prob, tol: 0.008 }),
      digits: 2,
      hints: [c => md`How many SDs is ${c.ap.hi} above the mean? How many is ${c.ap.lo} below it?`, c => md`$(${c.ap.hi} - ${c.ap.mean}) / ${c.ap.sd} = 1$, so the range is the mean plus or minus 1 SD.`],
      feedback: {
        right: c => md`${c.ap.lo} and ${c.ap.hi} are 1 SD either side of ${c.ap.mean}, so the share is about ${pct(c.ap.prob, 1)}.`,
        wrong: c => md`Measure the boundaries in SDs: $(${c.ap.hi} - ${c.ap.mean})/${c.ap.sd} = 1$ and $(${c.ap.lo} - ${c.ap.mean})/${c.ap.sd} = -1$. The share within 1 SD of the mean is about ${pct(c.ap.prob)}.`,
      },
    },
    {
      kind: 'numeric', phase: 'practice', id: 'upper-tail',
      title: 'One tail',
      body: c => md`
Adult heights in a population are normally distributed with **mean ${c.h.mean} cm** and **SD ${c.h.sd} cm**.

What share of adults is **taller than ${c.h.tall} cm**?`,
      answer: c => ({ value: c.h.tail, tol: 0.004 }),
      digits: 3,
      hints: [c => md`How many SDs above the mean is ${c.h.tall}? What share lies within that many SDs?`, md`The share outside the range is split equally between the two tails. The question asks for one of them.`],
      feedback: {
        right: c => md`${c.h.tall} cm is ${c.h.tailK} SDs above the mean. About ${pct(c.w2, 1)} lies within ${c.h.tailK} SDs, leaving ${pct(1 - c.w2, 1)} outside, and by symmetry half of that is above: **${pct(c.h.tail, 1)}**.`,
        wrong: c => md`${c.h.tall} is ${c.h.tailK} SDs above the mean. ${pct(c.w2, 1)} of the area is within ${c.h.tailK} SDs, so ${pct(1 - c.w2, 1)} is outside. Only half of that is in the upper tail: ${pct(c.h.tail, 1)}.`,
      },
    },
    {
      kind: 'interact', phase: 'practice', id: 'exp-median',
      title: 'A skewed distribution',
      body: c => md`
The wait for the next customer at a quiet counter follows an exponential distribution with a **mean of ${fmt(c.exMean, 0)} minutes** (the dashed line). It is drawn as **${c.exDots} equally likely waits**, one dot each.

The **median** is the value with half the probability on each side. Drag the boundary to the median.`,
      widget: c => ({
        type: 'dist',
        params: {
          family: 'exponential', args: () => [c.rate], x: [0, 9.8], shade: 'lower', handles: [4], dots: c.exDots, dotBins: 14, xLabel: 'wait (minutes)',
          marks: () => [{ x: c.exMean, label: `mean ${c.exMean}` }],
        },
      }),
      check: (c, w) => (w.dotsIn === c.exDots / 2 ? true : { ok: false, msg: `${w.dotsIn} of the ${c.exDots} dots are below the boundary. The median has ${c.exDots / 2} on each side.` }),
      solution: c => ({ a: c.exMedian }),
      hints: [c => md`Count dots: you want ${c.exDots / 2} below the boundary and ${c.exDots / 2} above.`, md`The median is to the left of the mean.`],
      feedback: {
        right: c => md`
The median is about **${fmt(c.exMedian, 2)} minutes**, well below the mean of ${fmt(c.exMean, 0)}. In fact ${pct(c.belowMean)} of waits are shorter than the mean.

That is what a long right tail does: a few long waits pull the mean up, while the median stays with the bulk. The same holds for the gamma: with shape 5 and mean ${fmt(c.gammaMean, 0)}, its median is ${fmt(c.gammaMedian, 2)}.`,
        wrong: md`Count the dots on each side of the boundary.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 't-within',
      title: 'Heavier tails',
      body: c => md`
For a normal distribution, 95% of the area lies within ${fmt(c.z95, 2)} SDs of the centre.

A statistic follows a Student's t distribution with **${c.df4} degrees of freedom**, drawn on the same scale. How much of its area lies within ${fmt(c.z95, 2)} of the centre?`,
      options: c => [
        { text: 'Less than 95%', correct: true, why: md`Heavier tails mean more area outside any fixed boundary. Within ${fmt(c.z95, 2)} the t with ${c.df4} degrees of freedom holds only ${pct(c.t4cover, 1)}. To capture 95% the boundaries must move out to ${fmt(c.t4cut, 2)}.` },
        { text: 'Exactly 95%', misconception: 'normal-for-everything', why: md`That holds for the normal only. The t with ${c.df4} degrees of freedom has heavier tails, and holds ${pct(c.t4cover, 1)} within ${fmt(c.z95, 2)}.` },
        { text: 'More than 95%', why: md`That would need lighter tails than the normal. The t has heavier ones: it holds ${pct(c.t4cover, 1)} within ${fmt(c.z95, 2)}.` },
      ],
      hints: [md`Heavier tails means more of the area sits far from the centre.`],
    },
    {
      kind: 'choice', phase: 'transfer', id: 'family-for-proportion',
      title: 'Choosing a family',
      body: md`
A seed company wants a distribution to describe an unknown **germination rate**: the proportion of seeds of a new variety that will sprout. Which family can represent it without ever giving probability to impossible values?`,
      options: c => [
        { text: 'Normal', misconception: 'normal-for-everything', why: md`A normal curve extends without limit in both directions, so it gives some probability to proportions below 0 or above 1. A normal with mean 0.2 and SD 0.15 puts ${pct(c.normalBelow0)} of its area below zero.` },
        { text: 'Beta', correct: true, why: md`The beta distribution lives exactly on the range 0 to 1, and its two numbers let it be flat, peaked, or pushed against either end.` },
        { text: 'Gamma', why: md`A gamma is positive, which rules out negative proportions, but it has no upper limit, so it gives probability to proportions above 1.` },
        { text: "Student's t", why: md`Like the normal, the t extends without limit in both directions, and its heavier tails put even more probability outside 0 to 1.` },
      ],
      hints: [md`Ask where each distribution lives: which values it allows at all.`],
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-density',
      title: 'From memory',
      body: md`Without looking back: how do you read a probability from a density curve, why is the height of the curve not a probability, and what is the 68-95-99.7 pattern?`,
      model: md`
The probability that a continuous quantity falls in a range is the area under its density curve over that range, and the total area is 1. A single exact value has probability zero.

The height is a density, not a probability: it says where values are concentrated, and it can exceed 1 when the curve is narrow.

In every normal distribution, about 68% of values lie within 1 SD of the mean, about 95% within 2 SDs and about 99.7% within 3 SDs.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: c => md`
- For a continuous quantity, probability is **area under the density curve**. A single point has probability zero, and the curve's height is not a probability.
- A density can be drawn as equally likely dots, and then a probability is a count of dots.
- **Normal**: symmetric, set by mean and SD. About ${pct(c.w1)}, ${pct(c.w2)} and ${pct(c.w3, 1)} of values lie within 1, 2 and 3 SDs, and 95% within ${fmt(c.z95, 2)} SDs.
- **Student's t**: like the normal with heavier tails, approaching the normal as the degrees of freedom grow.
- **Beta**: lives on 0 to 1, so it suits proportions. **Exponential and gamma**: positive and right-skewed, with the mean above the median.

The next lesson is about summarising data: which number to report as the centre, how an SD is computed, and why skewed data are examined on a log scale.`,
    },
  ],
};
