// Trial problems for "Centre, spread, quantiles and log scales". Templates draw
// fresh numbers for each attempt; every summary is computed here.
import { md, fmt } from '../../../app/runtime/md.js';

const pick = (rng, xs) => xs[rng.int(xs.length)];
const big = n => n.toLocaleString('en-US');
const sum = xs => xs.reduce((a, b) => a + b, 0);
const median = xs => { const s = [...xs].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };

export default {
  lesson: 'f05-summaries',
  sources: [{ text: 'Foundations: descriptive summaries (mean, median, standard deviation, z-scores) and log scales. The measurements, exams, incomes and prices are invented examples; every summary is computed from them.' }],
  misconceptions: { 'raw-not-relative': 'Comparing raw scores from scales with different centres and spreads' },
  problems: [
    {
      id: 'typo-mean',
      make: rng => {
        const xs = [];
        while (xs.length < 7) { const v = 12 + rng.int(30); if (!xs.includes(v)) xs.push(v); }
        const max = Math.max(...xs), typed = xs.map(v => (v === max ? v * 10 : v));
        const m = sum(xs) / 7, mt = sum(typed) / 7;
        return {
          kind: 'numeric', title: 'One extra zero',
          body: md`The crew recorded seven soundings on the Flats. The original values were **${xs.join(', ')}**. The clerk typed **${max * 10}** in place of **${max}**.

What is the mean of the seven values including the typing error?`,
          answer: { value: mt, tol: 0.05 }, digits: 2,
          hints: [md`Add the seven typed values, with ${max * 10} in place of ${max}, and divide by 7.`, md`The true values add up to ${sum(xs)}. The typo adds ${max * 9} to that.`],
          feedback: {
            right: md`The typed values add up to ${sum(typed)}, so the mean is ${fmt(mt, 2)}, up from ${fmt(m, 2)}. The median is ${median(xs)} either way because the largest value stayed last in the ordered list.`,
            wrong: md`The typed values add up to $${sum(xs)} + ${max * 9} = ${sum(typed)}$. Divided by 7 that is ${fmt(mt, 2)}.`,
          },
        };
      },
    },
    {
      id: 'sd-five',
      make: rng => {
        let ys, mean;
        do {
          ys = Array.from({ length: 4 }, () => 2 + rng.int(18));
          const rest = (5 - (sum(ys) % 5)) % 5;
          ys.push(rest + 5 * (1 + rng.int(3)));
          mean = sum(ys) / 5;
        } while (new Set(ys).size < 4);
        const ss = sum(ys.map(y => (y - mean) ** 2)), sd = Math.sqrt(ss / 4);
        return {
          kind: 'numeric', title: 'A standard deviation',
          body: md`The five tide readings are **${ys.join(', ')}**. What is their sample standard deviation? Use $n - 1$ in the denominator.`,
          answer: { value: sd, tol: 0.05 }, digits: 2,
          hints: [md`The mean is ${mean}. Find each value's distance from it and square it.`, md`The squared distances add up to ${ss}. Divide by 4, then take the square root.`],
          feedback: {
            right: md`The mean is ${mean}, the squared deviations add up to ${ss}, the variance is $${ss} / 4 = ${fmt(ss / 4, 2)}$ and the SD is $\sqrt{${fmt(ss / 4, 2)}} = ${fmt(sd, 2)}$.`,
            wrong: (_, x) => Math.abs(x - Math.sqrt(ss / 5)) < 0.05
              ? md`Dividing by 5 gives ${fmt(Math.sqrt(ss / 5), 2)}. The question asks for $n - 1 = 4$: $\sqrt{${ss} / 4} = ${fmt(sd, 2)}$.`
              : md`From the mean, ${mean}, the squared deviations add up to ${ss}. Divide by 4 and take the square root: ${fmt(sd, 2)}.`,
          },
        };
      },
    },
    {
      id: 'relative-score',
      make: rng => {
        const sA = pick(rng, [4, 6]), zA = pick(rng, [1.5, 2]), sB = pick(rng, [10, 12]), zB = pick(rng, [0.5, 1]);
        const xA = 60 + zA * sA, xB = 70 + zB * sB;      // xB is always the higher raw score
        const [nA, nB] = rng.int(2) ? ['Asha', 'Ben'] : ['Ben', 'Asha'];
        const asha = nA === 'Asha';
        const lineA = `${nA} scored **${xA}** in an exam with mean **60** and SD **${sA}**.`;
        const lineB = `${nB} scored **${xB}** in an exam with mean **70** and SD **${sB}**.`;
        const zText = md`${nA}: $z = (${xA} - 60)/${sA} = ${zA}$. ${nB}: $z = (${xB} - 70)/${sB} = ${zB}$.`;
        return {
          kind: 'choice', title: 'Two exams',
          body: md`${asha ? lineA : lineB} ${asha ? lineB : lineA}

Compare the scores in standard deviations above each exam’s mean. Who has the higher standardised score?`,
          options: [
            { text: 'Asha', correct: asha, misconception: asha ? undefined : 'raw-not-relative', why: asha ? md`${zText} ${nA} is further above the class mean, measured in SDs.` : md`Asha has the higher raw score, but her exam was centred higher. ${zText}` },
            { text: 'Ben', correct: !asha, misconception: asha ? 'raw-not-relative' : undefined, why: asha ? md`Ben has the higher raw score, but his exam was centred higher. ${zText}` : md`${zText} ${nA} is further above the class mean, measured in SDs.` },
            { text: 'Neither: they are equally far above their class means', why: md`${zText} The z-scores differ.` },
          ],
          hints: [md`A raw score means little without its exam: turn each into a z-score.`, md`$z = (\text{score} - \text{mean}) / \text{SD}$ for each student.`],
        };
      },
    },
    {
      id: 'log-midpoint',
      make: rng => {
        const a = pick(rng, [500, 800, 2000, 3000]), f = pick(rng, [4, 16, 25, 100]);
        const b = a * f, mid = a * Math.sqrt(f), arith = (a + b) / 2;
        return {
          kind: 'numeric', title: 'Halfway on a log axis',
          body: md`Two ports report average incomes of **${big(a)}** and **${big(b)}** in the same currency. What income lies halfway between them on a logarithmic scale?`,
          answer: { value: mid, rel: 0.01 }, digits: 0,
          hints: [md`On a log axis, equal distances are equal ratios, not equal differences.`, md`Halfway means the same ratio on each side: find $m$ with $m / ${a} = ${b} / m$.`],
          feedback: {
            right: md`$m = \sqrt{${big(a)} \times ${big(b)}} = ${big(mid)}$. It is ${Math.sqrt(f)} times the lower value, and the higher value is ${Math.sqrt(f)} times it: equal steps on a log axis.`,
            wrong: (_, x) => Math.abs(x - arith) < arith * 0.01
              ? md`${big(arith)} is halfway on an ordinary axis, where equal distances are equal differences. On a log axis equal distances are equal ratios, so the midpoint is $\sqrt{${big(a)} \times ${big(b)}} = ${big(mid)}$.`
              : md`Find the value with the same ratio to each end: $\sqrt{${big(a)} \times ${big(b)}} = ${big(mid)}$.`,
          },
        };
      },
    },
    {
      id: 'mean-median-skew',
      make: rng => {
        const right = rng.int(2) === 1;
        const s = right
          ? (() => { const med = pick(rng, [240, 280, 320]); return { text: md`House prices in a port town (in thousands): the **median is ${med}** and the **mean is ${med + pick(rng, [60, 90, 120])}**.` }; })()
          : (() => { const med = pick(rng, [68, 72, 75]); return { text: md`Scores on an easy piloting test (out of 100): the **median is ${med}** and the **mean is ${med - pick(rng, [6, 9, 12])}**.` }; })();
        return {
          kind: 'choice', title: 'Mean against median',
          body: md`${s.text}

Most values form a symmetric cluster. A few extreme values shift the mean but barely move the median. Which shape would explain the difference?`,
          options: [
            { text: 'A long tail of high values', correct: right, why: right ? md`A few very high values pull the mean up while the median, the middle value, hardly moves. That explains this gap. The two summaries alone cannot establish tail shape.` : md`A long tail of high values would pull the mean **above** the median. Here the mean is below it.` },
            { text: 'A long tail of low values', correct: !right, why: right ? md`A long tail of low values would pull the mean **below** the median. Here the mean is above it.` : md`A few very low scores pull the mean down while the median hardly moves. That explains this gap. The two summaries alone cannot establish tail shape.` },
            { text: 'Roughly symmetric', misconception: 'mean-equals-median', why: md`The question says a few distant observations moved the mean. Which side would pull it in the observed direction?` },
          ],
          hints: [md`Extreme values pull the mean towards them; the median hardly moves.`, md`Is the mean above or below the median here? Which way has it been pulled?`],
        };
      },
    },
  ],
};
