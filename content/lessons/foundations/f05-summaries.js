import { md, fmt, pct } from '../../../app/runtime/md.js';

const big = x => Math.round(x).toLocaleString('en-US');

export default {
  id: 'f05-summaries',
  title: 'Centre, spread, quantiles and log scales',
  track: 'foundations',
  minutes: 13,
  question: 'One number has to stand for a whole set of measurements. Which one, and when does the obvious choice, the mean, mislead?',
  summary: 'Choose between mean and median, compute an SD and a z-score, read quartiles off a box plot, and explain why skewed positive data are examined on a log scale.',
  prereqs: ['f04-continuous'],
  sources: [
    { text: 'Foundations: descriptive summaries (mean, median, standard deviation, quartiles) and log scales.' },
    { text: 'The skewed example is real GDP per person in 2000 for 170 countries, the rgdppc_2000 column of the rugged dataset distributed with Statistical Rethinking. The waiting times in the transfer question are simulated.' },
  ],
  misconceptions: {
    'mean-equals-median': 'Expecting the mean and the median to agree for any data set',
    'sd-is-robust': 'Thinking the standard deviation is unaffected by extreme values',
    'difference-not-ratio': 'Reading a fold change as a difference, not a ratio',
  },
  data: { d: 'rethinking/rugged' },

  setup({ data, E }) {
    const S = E.summary;

    // A small data set with one value the learner can drag.
    const fixed = [3, 4, 4, 5, 6, 7];
    const start = 6, far = 60, goalAt = 40;
    const withValue = v => [...fixed, v];
    const stats = v => ({ mean: S.mean(withValue(v)), median: S.median(withValue(v)) });

    // Worked example: variance and SD by hand.
    const xs = [2, 4, 4, 5, 10];
    const xMean = S.mean(xs);
    const devs = xs.map(x => x - xMean);
    const sq = devs.map(d => d * d);
    const sumSq = S.sum(sq);
    const xVar = S.variance(xs), xSd = S.sd(xs);

    // Supported practice: a second small set.
    const ys = [3, 3, 5, 7, 7];
    const yMean = S.mean(ys);
    const yDevs = ys.map(y => y - yMean);
    const ySumSq = S.sum(yDevs.map(d => d * d));
    const yVar = S.variance(ys), ySd = S.sd(ys);

    // z-scores.
    const zq = { mean: 62, sd: 8, value: 78, low: 54 };
    zq.z = (zq.value - zq.mean) / zq.sd;
    zq.zLow = (zq.low - zq.mean) / zq.sd;

    // Real, right-skewed data: GDP per person in 2000, one value per country.
    const rows = data.d.filter(r => r.rgdppc_2000 !== null && r.rgdppc_2000 !== undefined);
    const vals = rows.map(r => r.rgdppc_2000), names = rows.map(r => r.country);
    const n = vals.length;
    const mean = S.mean(vals), median = S.median(vals), sd = S.sd(vals);
    const q1 = S.quantile(vals, 0.25), q3 = S.quantile(vals, 0.75);
    const belowMean = vals.filter(v => v < mean).length / n;
    const atOrAboveQ3 = vals.filter(v => v >= q3).length / n;

    const logs = vals.map(v => Math.log10(v));
    const logMean = S.mean(logs), logMedian = S.median(logs), logSd = S.sd(logs);
    const hist = S.histogram(logs, { bins: 11, lo: 2.6, hi: 4.8 });
    const centers = hist.counts.map((_, i) => hist.lo + (i + 0.5) * hist.width);

    // Fold changes.
    const fc = { from: 0.5, to: 4 };
    fc.ratio = fc.to / fc.from;
    fc.log2 = Math.log2(fc.ratio);
    const pairs = [[1000, 2000], [20000, 40000]].map(([a, b]) => ({ a, b, diff: b - a, log2: Math.log2(b / a) }));

    // Transfer: simulated waiting times, right-skewed.
    const r = new E.RNG('f05-waits');
    const waits = Array.from({ length: 200 }, () => Math.round(Math.exp(r.normal(3, 1))));
    const w = { n: waits.length, mean: S.mean(waits), median: S.median(waits), max: S.max(waits) };
    w.belowMean = waits.filter(v => v < w.mean).length / w.n;
    w.atOrBelowMedian = waits.filter(v => v <= w.median).length / w.n;

    return {
      fixed, start, far, goalAt, stats, s0: stats(start), sFar: stats(far),
      xs, xMean, devs, devSum: S.sum(devs), sq, sumSq, xVar, xSd,
      ys, yMean, yDevs, ySumSq, yVar, ySd, zq,
      n, vals, names, mean, median, sd, q1, q3, iqr: q3 - q1, min: S.min(vals), max: S.max(vals),
      belowMean, atOrAboveQ3, meanOverMedian: mean / median, q3OverQ1: q3 / q1, maxOverMin: S.max(vals) / S.min(vals),
      rawSkew: (mean - median) / sd, logSkew: (logMean - logMedian) / logSd,
      logMean, logMedian, logSd, geoMean: 10 ** logMean, hist, centers, histMax: Math.max(...hist.counts),
      inHist: S.sum(hist.counts),
      fc, pairs, log10s: [100, 1000, 10000, 100000].map(v => ({ v, l: Math.log10(v) })),
      halfLog2: Math.log2(0.5), doubleLog2: Math.log2(2), w,
    };
  },

  claims: [
    c => c.s0.mean === 5 && c.s0.median === 5,
    c => c.sFar.median === 5 && c.sFar.mean > 12 && c.sFar.mean < 13,
    c => c.stats(c.goalAt).median === c.s0.median,
    c => c.xMean === 5 && c.devSum === 0 && c.sumSq === 36 && c.xVar === 9 && c.xSd === 3,
    c => c.yMean === 5 && c.ySumSq === 16 && c.yVar === 4 && c.ySd === 2,
    c => c.zq.z === 2 && c.zq.zLow === -1,
    // the real data: 170 countries, all positive, right-skewed
    c => c.n === 170 && c.min > 0 && c.vals.every(Number.isFinite),
    c => c.meanOverMedian > 1.5 && c.belowMean > 0.65 && c.belowMean < 0.7,
    // "mean minus one SD" is negative, as the reporting question says
    c => c.sd > c.mean,
    c => c.max > 4 * c.q3 && c.maxOverMin > 100,
    c => Math.abs(c.atOrAboveQ3 - 0.25) < 0.01,
    // on the log scale mean and median nearly agree, relative to the spread
    c => Math.abs(c.logSkew) < c.rawSkew / 2 && Math.abs(c.logSkew) < 0.2,
    c => Math.abs(c.geoMean / c.median - 1) < 0.1 && c.geoMean < 0.6 * c.mean,
    c => c.inHist === c.n,
    c => c.fc.log2 === 3 && c.pairs[0].log2 === 1 && c.pairs[1].log2 === 1,
    c => c.halfLog2 === -1 && c.doubleLog2 === 1,
    c => c.log10s.every((o, i) => Math.abs(o.l - (i + 2)) < 1e-12),
    // the simulated waits: median well below the mean, most waits below the mean
    c => c.w.median < 0.7 * c.w.mean && c.w.belowMean > 0.6 && c.w.atOrBelowMedian >= 0.5,
  ],

  steps: [
    {
      kind: 'read', phase: 'hook',
      title: 'Two ways to say "typical"',
      body: c => md`
Seven measurements: **${[...c.fixed, c.start].sort((a, b) => a - b).join(', ')}**.

To describe them with one number, you have two standard choices:

- The **mean**: add the values and divide by how many there are. Here ${fmt(c.s0.mean, 0)}.
- The **median**: sort the values and take the middle one (with an even number of values, the average of the middle two). Here also ${fmt(c.s0.median, 0)}.

Both describe the **centre** of the data. For these seven values they agree. They do not always.`,
    },
    {
      kind: 'predict', phase: 'hook',
      title: 'One wrong digit',
      body: c => md`
The seven values are ${[...c.fixed, c.start].sort((a, b) => a - b).join(', ')}, with mean ${fmt(c.s0.mean, 0)} and median ${fmt(c.s0.median, 0)}.

One of the two 6s turns out to be a typing error: it should have been **${c.far}**. After the correction, which summary has moved more?`,
      options: [
        { text: 'The mean', correct: true, why: md`The mean uses the size of every value, so one very large value drags it up.` },
        { text: 'The median', why: md`The median only cares about which value is in the middle of the sorted list. Making the largest value larger does not change the middle.` },
        { text: 'Both move by the same amount', misconception: 'mean-equals-median', why: md`They respond very differently: one uses the size of every value, the other only their order.` },
      ],
      reveal: md`Next you will move that value yourself and watch both summaries.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'Drag one value away',
      body: md`
Six values are fixed, on the lower row. The seventh, alone on the upper row, is yours to move.

Drag it to the right and watch the two vertical lines: the mean (solid) and the median (dashed).`,
      widget: c => ({
        type: 'fnplot',
        params: {
          height: 210, yTicks: [], grid: false,
          points: [{ x: c.start, y: 0.3 }],
          view: s => {
            s.points[0].y = 0.3;   // keep the draggable value on its row
            const v = s.points[0].x;
            const st = c.stats(v);
            const seen = new Map();
            const ys = c.fixed.map(x => { const k = seen.get(x) || 0; seen.set(x, k + 1); return -0.4 + 0.22 * k; });
            return {
              x: [0, 70], y: [-1, 1], xLabel: 'value',
              points: [{ xs: c.fixed, ys, color: 1, r: 6 }],
              vlines: [{ x: st.mean, color: 2, width: 2.5 }, { x: st.median, color: 3, width: 2.5, dash: true }],
              texts: [
                { x: v, y: 0.3, text: 'your value', dx: v > 55 ? -12 : 12, dy: 4, anchor: v > 55 ? 'end' : 'start' },
                { x: st.mean, y: 0.82, text: 'mean', dx: 6 },
                { x: st.median, y: -0.82, text: 'median', dx: -6, anchor: 'end' },
              ],
              readout: md`Your value: **${v.toFixed(1)}**. Mean **${st.mean.toFixed(2)}**, median **${st.median.toFixed(2)}**.`,
              out: { outlier: v, mean: st.mean, median: st.median },
            };
          },
        },
      }),
      goal: c => `Drag your value to ${c.goalAt} or beyond.`,
      done: (c, w) => w.outlier >= c.goalAt,
      solution: c => ({ points: [{ x: c.far, y: 0.3 }] }),
      hints: [md`Press on the dot on the upper row and pull it to the right.`],
      feedback: {
        right: (c, w) => md`
With your value at ${fmt(w.outlier, 1)}, the mean is **${fmt(w.mean, 1)}**, larger than six of the seven values, and the median is **${fmt(w.median, 1)}**.

The mean follows the far value wherever it goes. The median moved only while your value was crossing the middle of the others, then stopped.`,
      },
    },
    {
      kind: 'predict', phase: 'explore', input: 'numeric',
      title: 'Real data with a long tail',
      body: c => md`
Real data: **GDP per person** in the year 2000 for **${c.n} countries**, in dollars. Every dot is one country. All values are positive.

The two dashed lines mark the mean, ${big(c.mean)}, and the median, ${big(c.median)}.

What share of the ${c.n} countries has a GDP per person **below the mean**? Give your guess as a percentage.`,
      widget: c => ({
        type: 'strip',
        params: {
          groups: [{ label: 'countries', values: c.vals, tips: c.names }],
          x: [0, 60000], xLabel: 'GDP per person in 2000 (dollars)', box: false, rowHeight: 130,
          marks: () => [{ x: c.mean, label: `mean ${big(c.mean)}` }, { x: c.median, label: `median ${big(c.median)}` }],
        },
      }),
      answer: c => ({ value: c.belowMean, tol: 0.05 }),
      digits: 2,
      hints: [md`If the data were symmetric the answer would be about half. Look at where the dots pile up relative to the mean.`],
      reveal: c => md`
**${pct(c.belowMean)}** of the countries are below the mean. The mean is ${fmt(c.meanOverMedian, 1)} times the median, and the richest country has ${big(c.maxOverMin)} times the GDP per person of the poorest.

Data like these, with a crowd of small values and a long tail of large ones, are **right-skewed**. The mean is pulled into the tail. On this axis the crowd is also squashed against zero, so its shape cannot be seen.`,
    },
    {
      kind: 'interact', phase: 'explore', id: 'find-q3',
      title: 'The same countries on a log axis',
      body: c => md`
GDP per person in 2000 for ${c.n} countries, now on a **log axis**: each tick is ten times the one before. The crowd is spread out and the tail is pulled in.

A **quantile** is a value with a stated share of the data below it. The median is the 50% quantile. The **quartiles** $Q_1$ and $Q_3$ have 25% and 75% of the data below them. The box runs from $Q_1$ to $Q_3$, with a line at the median.

Drag the threshold to $Q_3$: the value with a quarter of the countries at or above it.`,
      widget: c => ({
        type: 'strip',
        params: {
          groups: [{ label: 'countries', values: c.vals, tips: c.names }],
          x: [300, 90000], xLog: true, xLabel: 'GDP per person in 2000 (dollars, log axis)', box: true, rowHeight: 120,
          threshold: 1000, thresholdLabel: 'threshold',
        },
      }),
      check: (c, w) => Math.abs(w.frac[0] - 0.25) < 0.02,
      solution: c => ({ threshold: c.q3 }),
      hints: [md`The readout gives the share of countries at or above the threshold. You want about 25%.`, md`$Q_3$ is the right-hand edge of the box.`],
      feedback: {
        right: c => md`
$Q_3$ is about ${big(c.q3)}, the right edge of the box. The left edge, $Q_1$, is about ${big(c.q1)}, and the line inside is the median, ${big(c.median)}. The box holds the middle half of the countries.

Like the median, the quartiles ignore how extreme the extremes are: the largest value, ${big(c.max)}, could be ten times larger and no quartile would move.`,
        wrong: (c, w) => md`${pct(w.frac[0], 1)} of the countries are at or above the threshold. Move it until that is about 25%.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'Centre and spread',
      body: md`
Write $x_1, \dots, x_n$ for the values and $\bar{x}$ for their mean.

- The [[c:mean]], $\qc{\bar{x}} = \frac{x_1 + \dots + x_n}{n}$, uses the size of every value. A value far from the rest, an **outlier**, drags it along: in the dot figure, [[c:the solid line]] followed your value.
- The [[d:median]] uses only the order of the values. It is **robust**: [[d:the dashed line]] stayed put.
- The **standard deviation** (SD), written $s$, measures **spread**: a typical distance between a value and the mean, in the data's own units. Its square is the **variance**.

$$s = \sqrt{\frac{(x_1 - \bar{x})^2 + \dots + (x_n - \bar{x})^2}{n - 1}}$$

- A **z-score** says how far a value is from the mean, counted in SDs: $z = (x - \bar{x}) / s$.`,
    },
    {
      kind: 'read', phase: 'name',
      title: 'Quartiles and the log scale',
      body: c => md`
A **box plot** draws a box from $Q_1$ to $Q_3$ with a line at the median. The width of the box, $Q_3 - Q_1$, is the **interquartile range** (IQR): a measure of spread that, like the median, is robust.

A **log scale** turns multiplication into addition: each step of 1 on a $\log_{10}$ scale is a factor of 10 (${c.log10s.map(o => `$\\log_{10} ${o.v} = ${o.l}$`).join(', ')}). Equal distances mean equal **ratios**.

The figure shows the ${c.n} GDP values as a histogram of their $\log_{10}$. The long tail is gone: the mean of the logs (${fmt(c.logMean, 2)}) and their median (${fmt(c.logMedian, 2)}) nearly agree. Transformed back, $10^{${fmt(c.logMean, 2)}}$ is about ${big(c.geoMean)}, close to the median of ${big(c.median)} and far from the raw mean of ${big(c.mean)}.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          height: 260,
          view: () => ({
            x: [c.hist.lo, c.hist.hi], y: [0, c.histMax * 1.25], xLabel: 'log10 of GDP per person (3 is 1,000 dollars, 4 is 10,000)', yLabel: 'countries',
            bars: { xs: c.centers, hs: c.hist.counts, width: c.hist.width, color: 1 },
            vlines: [{ x: c.logMean }, { x: c.logMedian, dash: true }],
            texts: [
              { x: c.logMean, y: c.histMax * 1.16, text: 'mean of logs', dx: -6, anchor: 'end' },
              { x: c.logMedian, y: c.histMax * 1.16, text: 'median of logs (dashed)', dx: 6 },
            ],
          }),
        },
      }),
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example: an SD by hand',
      body: c => md`Find the standard deviation of the five values **${c.xs.join(', ')}**.`,
      lines: [
        c => md`The mean: $(${c.xs.join(' + ')}) / ${c.xs.length} = ${fmt(c.xMean, 0)}$.`,
        c => md`Each value's deviation from the mean: ${c.devs.join(', ')}. They add up to ${c.devSum}.`,
        c => md`Squared: ${c.sq.join(', ')}. Their sum is ${c.sumSq}.`,
        c => md`Divide by $n - 1 = ${c.xs.length - 1}$: the variance is $${c.sumSq} / ${c.xs.length - 1} = ${fmt(c.xVar, 0)}$. (The deviations are measured from the sample's own mean, which sits closer to these values than the true mean would. Dividing by $n$ would make the variance too small on average, and $n - 1$ corrects that.)`,
        c => md`Take the square root to return to the original units: $s = \sqrt{${fmt(c.xVar, 0)}} = ${fmt(c.xSd, 0)}$.`,
      ],
      ask: md`Why are the deviations squared before they are averaged?`,
      options: c => [
        { text: 'The raw deviations always add up to zero, so their average says nothing about spread. Squaring makes every term count as a distance', correct: true, why: md`Deviations below the mean cancel those above it exactly: here ${c.devs.join(', ')} add up to ${c.devSum}. After squaring, every value adds to the total according to how far it is from the mean.` },
        { text: 'Squaring makes far-away values count less, which protects the SD against outliers', misconception: 'sd-is-robust', why: md`The opposite: squaring makes far-away values count more. The value ${c.xs[c.xs.length - 1]} contributes ${c.sq[c.sq.length - 1]} of the total ${c.sumSq}. The SD, like the mean, is sensitive to outliers.` },
        { text: 'Squaring puts the deviations into the same units as the data', misconception: 'slip', why: md`Squaring gives squared units. It is the square root in the last line that returns to the units of the data.` },
      ],
    },
    {
      kind: 'numeric', phase: 'practice', id: 'sd-by-hand', support: true,
      title: 'Your turn, with the first steps done',
      body: c => md`
Five values: **${c.ys.join(', ')}**. Their mean is ${fmt(c.yMean, 0)}, and their deviations from the mean are ${c.yDevs.join(', ')}.

Square the deviations, add them up, divide by $n - 1$, and take the square root. What is the standard deviation?`,
      answer: c => ({ value: c.ySd, tol: 0.01 }),
      digits: 1,
      hints: [c => md`The squared deviations add up to ${c.ySumSq}.`, c => md`The variance is $${c.ySumSq} / ${c.ys.length - 1} = ${fmt(c.yVar, 0)}$. The SD is its square root.`],
      feedback: {
        right: c => md`The squared deviations add up to ${c.ySumSq}, the variance is $${c.ySumSq} / ${c.ys.length - 1} = ${fmt(c.yVar, 0)}$, and $s = \sqrt{${fmt(c.yVar, 0)}} = ${fmt(c.ySd, 0)}$: a typical distance from the mean of ${fmt(c.yMean, 0)}.`,
        wrong: c => md`The squared deviations add up to ${c.ySumSq}. Divide by $n - 1 = ${c.ys.length - 1}$ to get the variance, ${fmt(c.yVar, 0)}, then take the square root.`,
      },
    },
    {
      kind: 'numeric', phase: 'practice', id: 'z-score',
      title: 'A z-score',
      body: c => md`
The marks in an exam have **mean ${c.zq.mean}** and **SD ${c.zq.sd}**.

What is the z-score of a mark of **${c.zq.value}**?`,
      answer: c => ({ value: c.zq.z, tol: 0.01 }),
      digits: 1,
      hints: [c => md`How far is ${c.zq.value} above the mean of ${c.zq.mean}? Divide that distance by the SD.`],
      feedback: {
        right: c => md`$(${c.zq.value} - ${c.zq.mean}) / ${c.zq.sd} = ${fmt(c.zq.z, 0)}$: two SDs above the mean. A mark of ${c.zq.low} would have $z = ${fmt(c.zq.zLow, 0)}$, one SD below. Z-scores put measurements with different units on a common scale.`,
        wrong: c => md`Subtract the mean, then divide by the SD: $(${c.zq.value} - ${c.zq.mean}) / ${c.zq.sd}$.`,
      },
    },
    {
      kind: 'numeric', phase: 'practice', id: 'log2-fold',
      title: 'A fold change',
      body: c => md`
On a log scale, equal distances mean equal ratios. Going from ${big(c.pairs[0].a)} to ${big(c.pairs[0].b)} and going from ${big(c.pairs[1].a)} to ${big(c.pairs[1].b)} are both a doubling, so both are a step of ${fmt(c.pairs[0].log2, 0)} on a $\log_2$ scale, although the raw differences are ${big(c.pairs[0].diff)} and ${big(c.pairs[1].diff)}.

The ratio of two values is called a **fold change**, and its $\log_2$ is a common way to report it.

A concentration rises from **${c.fc.from}** to **${c.fc.to}**. What is the $\log_2$ fold change?`,
      answer: c => ({ value: c.fc.log2, tol: 0.01 }),
      digits: 1,
      hints: [c => md`First the ratio: ${c.fc.to} divided by ${c.fc.from}.`, md`How many doublings give that ratio? $2 \times 2 \times \dots$`],
      feedback: {
        right: c => md`
$${c.fc.to} / ${c.fc.from} = ${c.fc.ratio}$, and $\log_2 ${c.fc.ratio} = ${fmt(c.fc.log2, 0)}$: three doublings.

Logs also make increases and decreases symmetric. A doubling is $${fmt(c.doubleLog2, 0)}$ and a halving is $${fmt(c.halfLog2, 0)}$, whereas as raw ratios they are 2 and 0.5, which do not look like opposites.`,
        wrong: c => md`The ratio is $${c.fc.to} / ${c.fc.from} = ${c.fc.ratio}$, not the difference ${c.fc.to - c.fc.from}. The $\log_2$ of the ratio is the number of doublings needed to reach it.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'report-skewed',
      title: 'One line in a table',
      body: c => md`
GDP per person for ${c.n} countries is strongly right-skewed: mean ${big(c.mean)}, SD ${big(c.sd)}, median ${big(c.median)}, quartiles ${big(c.q1)} and ${big(c.q3)} (all in dollars).

You have one line in a table to describe a typical country and the spread. Which pair is the better choice on the raw scale?`,
      options: c => [
        { text: 'Mean and SD', misconception: 'mean-is-typical', why: md`Here ${pct(c.belowMean)} of the countries lie below the mean, so it is not typical, and "mean minus one SD" is ${big(c.mean - c.sd)}, a negative number for a quantity that cannot be negative. Mean and SD describe symmetric data well, not these.` },
        { text: 'Median and quartiles (or IQR)', correct: true, why: md`Half the countries are below the median and half of them lie between the quartiles, whatever the shape of the tail. The other sound option is to take logs first and then report the mean and SD of the logs.` },
        { text: 'Smallest and largest value', why: md`Each of those is a single observation, the most extreme one at its end. They say nothing about where the bulk of the countries lies.` },
      ],
      hints: [md`Which summaries are unaffected by how far the long tail stretches?`],
    },
    {
      kind: 'choice', phase: 'transfer', id: 'waits-mean-median',
      title: 'Waiting times',
      body: c => md`
A hospital reports on ${c.w.n} emergency-department visits (the data here are simulated). The **mean** wait was **${fmt(c.w.mean, 0)} minutes** and the **median** wait was **${fmt(c.w.median, 0)} minutes**.

Which statement follows from these two numbers?`,
      options: c => [
        { text: `At least half of the patients waited ${fmt(c.w.median, 0)} minutes or less, so a typical patient waited well under the mean`, correct: true, why: md`That is what a median says. The mean is higher because a minority of very long waits (the longest was ${c.w.max} minutes) pulls it up: ${pct(c.w.belowMean)} of these patients waited less than the mean.` },
        { text: `About half of the patients waited longer than ${fmt(c.w.mean, 0)} minutes`, misconception: 'mean-is-typical', why: md`That would describe the median, not the mean. Half the patients waited ${fmt(c.w.median, 0)} minutes or less, and only ${pct(1 - c.w.belowMean)} waited as long as the mean or longer.` },
        { text: 'One of the two numbers must be a mistake: mean and median should agree', misconception: 'mean-equals-median', why: md`They agree only for roughly symmetric data. Waiting times are positive with a long right tail, and then the mean sits above the median.` },
        { text: 'A few very short waits are pulling the mean down', misconception: 'slip', why: md`The mean is above the median, not below it. It is being pulled up, by a few very long waits. Short waits cannot go below zero, so they cannot pull far.` },
      ],
      hints: [md`What does the median tell you about half of the patients? Which summary responds to a few extreme values?`],
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-summaries',
      title: 'From memory',
      body: md`Without looking back: how do the mean and the median differ in what they respond to, what does a standard deviation measure, and what does a log scale do to right-skewed data?`,
      model: md`
The mean uses the size of every value, so outliers and long tails pull it; the median uses only the order of the values and is robust. For right-skewed data the mean sits above the median and above most of the values.

The standard deviation is a typical distance between a value and the mean: the square root of the summed squared deviations divided by $n - 1$. A z-score counts distance from the mean in SDs.

A log scale turns ratios into differences, so it spreads out the crowd of small values and pulls in the long tail.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: c => md`
- The **mean** uses the size of every value and follows outliers. The **median** uses only their order and is robust.
- The **SD** is a typical distance from the mean (the square root of the variance, which divides by $n - 1$). A **z-score** is a distance from the mean counted in SDs.
- **Quartiles** cut the data at 25%, 50% and 75%. A box plot draws them, and the **IQR** is the width of the box.
- Right-skewed positive data pull the mean into the tail. For GDP per person, ${pct(c.belowMean)} of countries lie below the mean.
- A **log scale** turns ratios into differences, spreads out the crowd of small values and reins in the tail. Fold changes are often reported as $\log_2$.

Every summary in this lesson was computed from one sample. The next lesson asks how much such a summary would change if you drew the sample again.`,
    },
  ],
};
