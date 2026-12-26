import { md, fmt, pct } from '../../../app/runtime/md.js';

const NDOTS = 20;

export default {
  id: 'm54-censored-survival',
  title: 'Survival models and right censoring',
  track: 'modelling', minutes: 12,
  question: 'What does a cat still waiting for adoption tell you about the average wait?',
  summary: 'Build an exponential likelihood from events and unfinished waits and recognise informative censoring.',
  prereqs: ['m33-poisson', 'f04-continuous'],
  sources: [
    { book: 'sr', chapter: 11, section: '11.4' },
    { note: '11b - God Spiked the Integers - Multinomial, Categorical, and Survival Models' },
  ],
  misconceptions: {
    'censored-is-missing': 'Treating a censored waiting time as a missing value that carries no information',
    'censored-as-event': 'Treating the time observed so far as the time of the event',
  },

  setup({ E }) {
    const S = E.summary;
    // Censoring. Simulated shelter: waiting time to adoption is exponential with mean 50 days. Cats arrive
    // at a uniform random time during a study of `window` days, so each cat has been watched for U(0, window) days.
    const trueMean = 50, nCats = 200, nShelters = 200;
    const shelter = (window, rng) => {
      let sumEv = 0, nEv = 0, sumAll = 0;
      for (let i = 0; i < nCats; i++) {
        const t = rng.exponential(1 / trueMean), c = rng.unif(0, window), d = Math.min(t, c);
        sumAll += d; if (t <= c) { sumEv += d; nEv++; }
      }
      return { drop: nEv ? sumEv / nEv : NaN, asEvent: sumAll / nCats, cens: nEv ? sumAll / nEv : NaN, fracCens: 1 - nEv / nCats };
    };
    const cache = new Map();
    const study = window => {
      if (!cache.has(window)) {
        const rng = new E.RNG(`m34-shelter-${window}`), reps = Array.from({ length: nShelters }, () => shelter(window, rng));
        const sum = key => {
          const v = reps.map(o => o[key]).filter(Number.isFinite);
          return { mean: S.mean(v), lo: S.quantile(v, 0.055), hi: S.quantile(v, 0.945), dots: Array.from({ length: NDOTS }, (_, i) => S.quantile(v, (i + 0.5) / NDOTS)) };
        };
        cache.set(window, { drop: sum('drop'), asEvent: sum('asEvent'), cens: sum('cens'), fracCens: S.mean(reps.map(o => o.fracCens)) });
      }
      return cache.get(window);
    };
    const s100 = study(100), s1000 = study(1000);

    // Worked example and the practice item: followed units, events, summed times.
    const mk = o => ({ ...o, cens: (o.sumEv + o.sumCens) / o.nEv, drop: o.sumEv / o.nEv, asEvent: (o.sumEv + o.sumCens) / o.n });
    const ex = mk({ n: 40, nEv: 25, sumEv: 700, sumCens: 800 });
    const pr = mk({ n: 60, nEv: 20, sumEv: 400, sumCens: 1400 });
    // Transfer: a relapse study.
    const trial = { n: 120, months: 24, relapsed: 36, meanRelapsed: 9 };

    return { trueMean, nCats, nShelters, study, s100, s1000, ex, pr, trial };
  },

  claims: [
    c => c.s100.fracCens > 0.3 && c.s100.fracCens < 0.6,
    c => c.s100.drop.hi < c.trueMean && c.s100.asEvent.hi < c.trueMean,  // both shortcuts are too low
    c => c.s100.cens.lo < c.trueMean && c.trueMean < c.s100.cens.hi && Math.abs(c.s100.cens.mean - c.trueMean) < 2,
    c => Math.abs(c.s100.drop.mean - c.trueMean) > 5 && Math.abs(c.s1000.drop.mean - c.trueMean) < 5,
    c => [20, 60, 200, 500, 1000].every(w => Math.abs(c.study(w).cens.mean - c.trueMean) < 2.5),   // censored likelihood is close at every length
    c => [20, 100, 1000].every(w => { const st = c.study(w); return [st.drop, st.asEvent, st.cens].every(e => e.dots[0] > 0 && e.dots[NDOTS - 1] < 90); }),   // the dots fit the axis
    c => c.study(20).cens.hi - c.study(20).cens.lo > 2 * (c.s1000.cens.hi - c.s1000.cens.lo),      // a short study is less certain
    c => c.ex.cens === 60 && c.ex.drop === 28 && c.ex.asEvent === 37.5,
    c => c.pr.cens === 90 && c.pr.drop === 20 && c.pr.asEvent === 30,
    c => c.trial.relapsed / c.trial.n === 0.3,
  ],

  steps: [
    {
      kind: 'predict', phase: 'hook',
      title: 'Waiting for something that has not happened yet',
      body: c => md`
An animal shelter records the days each cat waits before adoption. Suppose the waiting time follows an exponential distribution with a true mean of ${c.trueMean} days.

The study runs for 100 days, and cats arrive throughout. When it closes, some cats are still waiting. Their waiting times are **censored**: you know only that the wait is longer than what you have seen so far.

A colleague drops the cats that are still waiting and averages the waits of the adopted ones. That average will be:`,
      options: c => [
        { text: `Well below ${c.trueMean} days`, correct: true, why: md`A cat with a long wait is more likely to still be waiting when the study closes, so dropping the censored cats removes mostly long waits.` },
        { text: `About ${c.trueMean} days`, misconception: 'censored-is-missing', why: md`It would be if censoring removed cats at random. It does not: the longer a cat's wait, the more likely the study closes first.` },
        { text: `Well above ${c.trueMean} days`, why: md`The cats removed are the slow ones, so what remains is too fast, not too slow.` },
      ],
      reveal: c => md`
In ${c.nShelters} simulated shelters of ${c.nCats} cats each, about ${pct(c.s100.fracCens, 0)} of the cats were still waiting at the close, and dropping them gave an average estimate of **${fmt(c.s100.drop.mean, 1)} days** against a true mean of ${c.trueMean}.

A second shortcut, counting each censored cat's wait so far as if it were an adoption time, gave ${fmt(c.s100.asEvent.mean, 1)} days. Next: whether a longer study rescues either shortcut.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'How long must the study run?',
      body: c => md`
Each lane shows one way of estimating the mean wait, applied to ${c.nShelters} **simulated** shelters (${c.nCats} cats each, true mean wait ${c.trueMean} days). The ${c.nShelters} estimates are drawn as ${NDOTS} equally likely values, one dot each.

The top lane uses the **censored likelihood**, which keeps the cats still waiting and uses what is known about them: their wait is longer than the days seen so far. A longer study censors fewer cats.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          controls: [{ id: 'window', label: 'study length (days)', min: 20, max: 1000, step: 20, value: 100 }],
          height: 300,
          view: s => {
            const st = c.study(s.window);
            return {
              x: [0, 90], y: [-0.12, 3], xLabel: 'estimated mean days to adoption',
              yCats: ['censored dropped', 'censored counted as adopted', 'censored likelihood'],
              dotplots: [
                { values: st.cens.dots, base: 2, height: 0.85, bins: 45, color: 0 },
                { values: st.asEvent.dots, base: 1, height: 0.85, bins: 45, color: 1 },
                { values: st.drop.dots, base: 0, height: 0.85, bins: 45, color: 2 },
              ],
              vlines: [{ x: c.trueMean, label: 'true mean', dash: true }],
              readout: md`Study of **${s.window}** days: ${pct(st.fracCens, 0)} of cats still waiting at the close. Average estimate with the censored cats dropped: **${fmt(st.drop.mean, 1)}**. Counted as adopted: **${fmt(st.asEvent.mean, 1)}**. Censored likelihood: **${fmt(st.cens.mean, 1)}**.`,
              out: { dropErr: Math.abs(st.drop.mean - c.trueMean), fracCens: st.fracCens },
            };
          },
        },
      }),
      goal: 'Find a study length at which dropping the censored cats gives an average estimate within 5 days of the truth.',
      done: (c, w) => w.dropErr < 5,
      solution: () => ({ window: 1000 }),
      feedback: {
        right: (c, w) => md`It takes a study many times longer than the typical wait, with only ${pct(w.fracCens, 0)} of cats censored, before the shortcut is close. The censored likelihood is centred near the truth at every study length on the slider. With a short study its dots spread widely, which is honest: few adoptions were seen, so there is little information.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'What a censored case tells you',
      body: c => md`
A model of waiting times is a **survival model**. A cat still waiting after $t$ days is not a missing value: it tells you that $T > t$. Assume independent censoring, so the end of follow-up gives no extra clue to the underlying wait. For an exponential with rate $\lambda$ (mean $1/\lambda$), the likelihood has two kinds of term:

- an adopted cat contributes the density $\lambda e^{-\lambda t}$;
- a censored cat contributes $P(T > t) = e^{-\lambda t}$.

The figure shows three estimators of the mean wait for a 100-day study. For the exponential each is a simple ratio:

- [[a:censored likelihood]]: $\qa{\text{days of all cats} \,/\, \text{adoptions}}$
- [[b:censored counted as adopted]]: $\qb{\text{days of all cats} \,/\, \text{all cats}}$
- [[c:censored dropped]]: $\qc{\text{days of adopted cats} \,/\, \text{adoptions}}$

Only the first is centred on the true mean. The other two make waits look too short.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          height: 280,
          view: () => {
            const st = c.s100;
            return {
              x: [0, 90], y: [-0.12, 3], xLabel: 'estimated mean days to adoption (100-day study)',
              yCats: ['censored dropped', 'censored counted as adopted', 'censored likelihood'],
              dotplots: [
                { values: st.cens.dots, base: 2, height: 0.85, bins: 45, color: 0 },
                { values: st.asEvent.dots, base: 1, height: 0.85, bins: 45, color: 1 },
                { values: st.drop.dots, base: 0, height: 0.85, bins: 45, color: 2 },
              ],
              vlines: [{ x: c.trueMean, label: 'true mean', dash: true }],
            };
          },
        },
      }),
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example: the censored estimate',
      body: c => md`
A shelter followed ${c.ex.n} cats. ${c.ex.nEv} were adopted, after waits that add up to ${c.ex.sumEv} days. The other ${c.ex.n - c.ex.nEv} are still waiting, and their waits so far add up to ${c.ex.sumCens} days. Assume exponential waiting times with rate $\lambda$ and find the value of the mean wait $1/\lambda$ at which the likelihood peaks.`,
      lines: [
        md`Each adopted cat contributes $\lambda e^{-\lambda t}$, with logarithm $\log\lambda - \lambda t$. Each censored cat contributes $e^{-\lambda t}$, with logarithm $-\lambda t$.`,
        c => md`Add the logarithms over all ${c.ex.n} cats. $\log\lambda$ appears once per adoption, and $-\lambda t$ once per cat: $${c.ex.nEv}\log\lambda - \lambda\,(${c.ex.sumEv} + ${c.ex.sumCens})$.`,
        c => md`Set the derivative with respect to $\lambda$ to zero: $${c.ex.nEv}/\lambda - ${c.ex.sumEv + c.ex.sumCens} = 0$, so $\lambda = ${c.ex.nEv}/${c.ex.sumEv + c.ex.sumCens}$ per day.`,
        c => md`The estimated mean wait is $1/\lambda = ${c.ex.sumEv + c.ex.sumCens}/${c.ex.nEv} = ${fmt(c.ex.cens, 0)}$ days: all days waited, divided by the number of adoptions.`,
        c => md`The shortcuts: dropping the censored cats gives $${c.ex.sumEv}/${c.ex.nEv} = ${fmt(c.ex.drop, 0)}$ days, and counting them as adopted gives $${c.ex.sumEv + c.ex.sumCens}/${c.ex.n} = ${fmt(c.ex.asEvent, 1)}$ days.`,
      ],
      ask: md`Why do the censored cats add to the days in the numerator but not to the count in the denominator?`,
      options: [
        { text: 'Their term is the probability of waiting longer than t, which records days survived without an adoption and has no factor for an adoption happening', correct: true, why: md`The denominator counts the $\log\lambda$ terms, and only an observed adoption brings one. A censored cat shows time passing with no event, which is evidence for a lower rate.` },
        { text: 'Their wait so far is the best guess of their adoption day, so only their days are usable', misconception: 'censored-as-event', why: md`If the wait so far were treated as an adoption day, the cat would count in the denominator too, giving the shortcut that is too short. The true adoption day is later by an unknown amount.` },
        { text: 'They are missing values, and the numerator is only a convenient correction for the sample size', misconception: 'censored-is-missing', why: md`Nothing is corrected by hand. The ratio falls out of the likelihood once each censored cat contributes the probability of what was observed about it: no adoption in $t$ days.` },
      ],
    },
    {
      kind: 'numeric', phase: 'practice', id: 'count-events', support: true,
      title: 'Build the denominator',
      body: c => md`A shelter tracks ${c.ex.n} cats. At closing time ${c.ex.n - c.ex.nEv} have yet to be adopted. In the exponential estimate, divide total time observed by the number of events. What denominator should you use?`,
      answer: c => ({ value: c.ex.nEv, tol: 0 }),
      hints: [md`Subtract the unfinished waits from the total number followed.`],
      feedback: {
        right: c => md`Only the ${c.ex.nEv} adoptions contribute a rate factor to the likelihood.`,
        wrong: md`Every cat contributes time, but only observed adoptions count as events.`,
      },
    },
    {
      kind: 'numeric', phase: 'practice', id: 'censored-mean-wait',
      body: c => md`
A shelter followed ${c.pr.n} cats and assumes exponential waiting times. ${c.pr.nEv} cats were adopted, after waits that add up to ${c.pr.sumEv} days. The other ${c.pr.n - c.pr.nEv} are still waiting, and their waits so far add up to ${c.pr.sumCens.toLocaleString('en-US')} days.

Using the censored likelihood, what is the estimated mean number of days to adoption?`,
      answer: c => ({ value: c.pr.cens, tol: 0.5 }),
      unit: 'days',
      hints: [md`Censored cats add to the days waited (the numerator) but not to the number of adoptions (the denominator).`, c => md`$(${c.pr.sumEv} + ${c.pr.sumCens})$ divided by ${c.pr.nEv}.`],
      feedback: {
        right: c => md`$(${c.pr.sumEv} + ${c.pr.sumCens}) / ${c.pr.nEv} = ${fmt(c.pr.cens, 0)}$ days. Dropping the censored cats would have given $${c.pr.sumEv}/${c.pr.nEv} = ${fmt(c.pr.drop, 0)}$ days, and counting them as adopted $${c.pr.sumEv + c.pr.sumCens}/${c.pr.n} = ${fmt(c.pr.asEvent, 0)}$ days. Both are too short, because both ignore that the censored waits are still growing.`,
        wrong: c => md`Every cat's days go in the numerator: ${c.pr.sumEv} + ${c.pr.sumCens}. Only the ${c.pr.nEv} adoptions go in the denominator. (${fmt(c.pr.drop, 0)} is the answer with the censored cats dropped, ${fmt(c.pr.asEvent, 0)} with them counted as adopted.)`,
      },
    },
    {
      kind: 'choice', phase: 'transfer', id: 'relapse-censoring',
      title: 'A different waiting time',
      body: c => md`
A study follows ${c.trial.n} patients for ${c.trial.months} months after treatment and records the time to relapse. At the end, ${c.trial.relapsed} patients have relapsed, after ${c.trial.meanRelapsed} months on average. The other ${c.trial.n - c.trial.relapsed} have not relapsed.

The report states: "mean time to relapse: ${c.trial.meanRelapsed} months". What is the sound reading?`,
      options: c => [
        { text: `The mean time to relapse is longer than ${c.trial.meanRelapsed} months, probably much longer: the ${c.trial.n - c.trial.relapsed} patients without relapse each have a time above ${c.trial.months} months and belong in the likelihood`, correct: true, why: md`${pct(1 - c.trial.relapsed / c.trial.n, 0)} of the patients are censored, and they are the ones with the longest times. Each contributes the probability of no relapse in ${c.trial.months} months.` },
        { text: 'It is right as stated: patients who did not relapse have no relapse time, so they cannot inform the mean', misconception: 'censored-is-missing', why: c => md`They do inform it. Each one says the time to relapse exceeds ${c.trial.months} months, which is strong evidence against a short mean.` },
        { text: `Set the patients without relapse to ${c.trial.months} months and average over all ${c.trial.n}: that gives the mean without bias`, misconception: 'censored-as-event', why: c => md`That treats the end of the study as the day of relapse. Their true times are longer than ${c.trial.months} months, so this average is still too short.` },
        { text: `The mean is shorter than ${c.trial.meanRelapsed} months, because the patients most at risk relapsed before the study could record them`, misconception: 'slip', why: md`Every patient was followed from treatment, so early relapses were recorded. What is cut off is the long times, not the short ones.` },
      ],
      hints: [md`Which patients are left out of the average: those with short times or those with long ones?`],
    },
    {
      kind: 'choice', phase: 'transfer', id: 'informative-exit',
      title: 'When follow-up depends on the wait',
      body: md`A shelter transfers the cats staff expect to wait longest. Their subsequent adoptions are unknown. What assumption should you question before treating the transfers like a fixed study end?`,
      options: [
        { text: 'Independent censoring', correct: true, why: md`The transfer decision contains information about the underlying wait. Model the predictors of transfer and assess remaining dependence.` },
        { text: 'Whether the transferred cats contributed any time', misconception: 'censored-is-missing', why: md`Their observed days are real. The problem is why observation stopped.` },
        { text: 'Whether a transfer counts as an adoption', misconception: 'censored-as-event', why: md`The outcome is adoption. A transfer ends observation without recording that outcome.` },
      ],
      hints: [md`Would a long expected wait make an early exit more likely?`],
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-survival', title: 'From memory',
      body: md`What does a right-censored wait contribute to an exponential likelihood? How do you estimate the mean and when could censoring be informative?`,
      model: md`An unfinished wait contributes $P(T>t)=e^{-\lambda t}$. With independent censoring and at least one event, divide total observed time by observed events. A decision to stop following cases based on their likely waiting times can violate independence.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: md`
- A **censored** observation carries information: the event had not happened by time $t$, which has probability $P(T > t)$. Put that term in the likelihood.
- Dropping censored cases, or counting them as events, makes waiting times look too short.

Next: counts that vary more than a binomial or Poisson model allows.`,
    },
  ],
};
