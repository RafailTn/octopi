import { md, fmt, pct } from '../../../app/runtime/md.js';

export default {
  id: 'm36-zero-inflation',
  title: 'Zero inflation',
  track: 'modelling',
  minutes: 13,
  question: 'A ledger of daily counts has far more zeros than a Poisson allows. How do you model counts whose zeros come from two different processes, and what goes wrong if you do not?',
  summary: 'Write the likelihood for counts whose zeros come from two different processes, recover both parameters from simulated data, and say what a plain Poisson model reports when the extra zeros are ignored.',
  prereqs: ['m33-poisson', 'm35-overdispersion'],
  sources: [{ book: 'sr', chapter: 12, section: '12.2' }, { note: '12 - Monsters and Mixtures' }],
  misconceptions: {
    'every-zero-is-off': 'Reading every zero count as a case where the process was switched off',
    'poisson-absorbs-zeros': 'Thinking a Poisson model is unharmed by extra zeros because it already allows zeros',
    'more-zeros-more-information': 'Expecting more zeros to pin down the share of switched-off cases better',
    'drop-the-zeros': 'Removing zero counts before modelling as if they carried no information',
    'routes-multiply': 'Multiplying the probabilities of alternative routes to the same outcome, where they add',
  },

  setup({ E }) {
    const { logistic } = E.special, lp = E.fit.lp;
    const pTrue = 0.2, lamTrue = 1, N = 365;
    // One simulated year: each day the monks drink (no manuscripts) or work (Poisson manuscripts).
    const simulate = (seed, p, lam, n) => {
      const r = new E.RNG(seed), y = [];
      for (let i = 0; i < n; i++) y.push(r.bernoulli(p) ? 0 : r.poisson(lam));
      return y;
    };
    const tally = y => { const c = new Array(Math.max(...y) + 1).fill(0); for (const v of y) c[v]++; return c; };
    const pZero = (p, lam) => p + (1 - p) * Math.exp(-lam);
    const zipPmf = (k, p, lam) => (k === 0 ? pZero(p, lam) : (1 - p) * Math.exp(lp.poisson(k, lam)));
    const zipLL = (cnt, p, lam) => cnt.reduce((s, n, k) => (n ? s + n * Math.log(zipPmf(k, p, lam)) : s), 0);
    const poisLL = (cnt, lam) => cnt.reduce((s, n, k) => s + n * lp.poisson(k, lam), 0);
    // Priors as in the notes: logit(p) ~ Normal(-1.5, 1), log(lambda) ~ Normal(1, 0.5).
    const fitZip = (cnt, prior = true) => E.fit.quap(([ap, al]) => zipLL(cnt, logistic(ap), Math.exp(al)) + (prior ? lp.normal(ap, -1.5, 1) + lp.normal(al, 1, 0.5) : 0), [-1.5, 0], ['ap', 'al']);
    const fitPois = cnt => E.fit.quap(([al]) => poisLL(cnt, Math.exp(al)) + lp.normal(al, 1, 0.5), [0], ['al']);
    const summarise = (q, seed) => {
      const d = q.sample(4000, seed), ps = d.map(v => logistic(v.ap)), ls = d.map(v => Math.exp(v.al));
      return { p: E.summary.mean(ps), lam: E.summary.mean(ls), pPI: E.summary.pi(ps, 0.89), lamPI: E.summary.pi(ls, 0.89) };
    };

    const y = simulate('m36-3', pTrue, lamTrue, N), cnt = tally(y);
    const share = cnt.map(n => n / N), meanY = E.summary.mean(y);
    const zip = fitZip(cnt), est = summarise(zip, 'm36-post');
    const pois = fitPois(cnt), lamPois = Math.exp(pois.coef.al);
    const mle = fitZip(cnt, false), pMle = logistic(mle.coef.ap), lamMle = Math.exp(mle.coef.al), llMax = zipLL(cnt, pMle, lamMle);
    const llPoisBest = poisLL(cnt, meanY);
    const pSol = Math.round(pMle * 100) / 100, lamSol = Math.round(lamMle * 20) / 20, lamStart = Math.round(meanY * 20) / 20;
    const gapSol = llMax - zipLL(cnt, pSol, lamSol), gapStart = llMax - zipLL(cnt, 0, lamStart);

    // Is the bias systematic? 200 simulated years, both models fitted to each.
    const reps = 200, repPois = [], repZipLam = [], repZipP = [];
    for (let i = 0; i < reps; i++) {
      const c = tally(simulate(`m36-rep-${i}`, pTrue, lamTrue, N));
      const q = fitZip(c);
      repPois.push(Math.exp(fitPois(c).coef.al)); repZipLam.push(Math.exp(q.coef.al)); repZipP.push(logistic(q.coef.ap));
    }
    const rep = { reps, pois: E.summary.mean(repPois), zipLam: E.summary.mean(repZipLam), zipP: E.summary.mean(repZipP), poisBelow: repPois.filter(v => v < lamTrue).length };

    // A slow monastery: with a low working rate most zeros are ordinary, and p is hard to pin down.
    // Flat priors on a grid (p in 0..1, lambda in 0..3), so that only the data speak.
    const gridP = cnt0 => {
      const G = 120, ps = Array.from({ length: G }, (_, i) => (i + 0.5) / G), ls = Array.from({ length: G }, (_, j) => (3 * (j + 0.5)) / G);
      const ll = ps.map(p => ls.map(l => zipLL(cnt0, p, l))), mx = Math.max(...ll.flat());
      const marg = ll.map(row => row.reduce((a, v) => a + Math.exp(v - mx), 0)), tot = E.summary.sum(marg);
      let acc = 0; const cdf = marg.map(m => (acc += m / tot));
      const q = u => ps[cdf.findIndex(v => v >= u)];
      return { lo: q(0.055), hi: q(0.945), dots: Array.from({ length: 20 }, (_, i) => q((i + 0.5) / 20)), mean: E.summary.sum(marg.map((m, i) => (m / tot) * ps[i])) };
    };
    const lamSlow = 0.3, ySlow = simulate('m36-slow', pTrue, lamSlow, N), cntSlow = tally(ySlow);
    const gFast = gridP(cnt), gSlow = gridP(cntSlow);

    const zeroTrue = pZero(pTrue, lamTrue), exP = 0.3, exLam = 2;
    const poisPmf = (k, lam) => Math.exp(lp.poisson(k, lam));
    const exK = 3, exWorkZero = (1 - exP) * Math.exp(-exLam), exPk = zipPmf(exK, exP, exLam);
    const p1 = { p: 0.1, lam: 1.5 }, p2 = { p: 0.25, lam: 1, k: 2 };
    const maxShow = 5;
    return {
      pTrue, lamTrue, N, y, cnt, share, meanY, maxK: cnt.length - 1, zipPmf, zipLL, pZero,
      zeroTrue, workZeroTrue: (1 - pTrue) * Math.exp(-lamTrue), poisZeroTrue: Math.exp(-lamTrue),
      exP, exLam, exZero: pZero(exP, exLam), exK, exWorkZero, exPk, exPoisK: poisPmf(exK, exLam),
      p1, p1Zero: pZero(p1.p, p1.lam), p2, p2Pois: poisPmf(p2.k, p2.lam), p2Ans: zipPmf(p2.k, p2.p, p2.lam), maxShow,
      est, lamPois, poisZeroFit: Math.exp(-lamPois), pMle, lamMle, llMax, llPoisBest, pSol, lamSol, lamStart, gapSol, gapStart,
      rep, expectMean: (1 - pTrue) * lamTrue,
      drankGivenZero: pTrue / zeroTrue,
      lamSlow, zeroSlow: cntSlow[0] / N, gFast, gSlow,
      widthFast: gFast.hi - gFast.lo, widthSlow: gSlow.hi - gSlow.lo,
    };
  },

  claims: [
    c => c.y.length === 365 && c.cnt.reduce((a, b) => a + b, 0) === 365,
    c => Math.abs(c.zeroTrue - (0.2 + 0.8 * Math.exp(-1))) < 1e-12,
    c => Math.abs(c.exZero - (0.3 + 0.7 * Math.exp(-2))) < 1e-12,
    c => c.share[0] > c.poisZeroFit + 0.03,                           // the plain Poisson fit under-predicts the zeros
    c => c.est.pPI[0] < c.pTrue && c.pTrue < c.est.pPI[1],            // the mixture recovers p
    c => c.est.lamPI[0] < c.lamTrue && c.lamTrue < c.est.lamPI[1],    // and lambda
    c => c.lamPois < c.est.lamPI[0],                                  // the plain Poisson rate sits below the mixture's interval
    c => Math.abs(c.lamPois - c.meanY) < 0.02,
    c => Math.abs(c.exPk - 0.7 * (8 * Math.exp(-2) / 6)) < 1e-12 && Math.abs(c.exZero - c.exP - c.exWorkZero) < 1e-12,
    c => Math.abs(c.p1Zero - (0.1 + 0.9 * Math.exp(-1.5))) < 1e-12 && Math.abs(c.p2Ans - 0.75 * Math.exp(-1) / 2) < 1e-12,
    c => Math.abs(c.expectMean - 0.8) < 1e-12,
    c => c.gSlow.dots.length === 20 && c.gSlow.dots[19] < 0.6 && c.gFast.dots[19] < 0.6,
    c => c.workZeroTrue > c.pTrue,                                      // most zero days were working days
    c => c.gapStart > 3 && c.gapSol < 0.5,                              // widget: start fails, solution passes
    c => c.llMax - c.llPoisBest > 3,
    c => Math.abs(c.rep.pois - c.expectMean) < 0.02 && Math.abs(c.rep.zipLam - c.lamTrue) < 0.05 && Math.abs(c.rep.zipP - c.pTrue) < 0.03,
    c => c.rep.poisBelow > 0.95 * c.rep.reps,
    c => Math.abs(c.drankGivenZero - 0.2 / (0.2 + 0.8 * Math.exp(-1))) < 1e-12,
    c => c.widthSlow > 2 * c.widthFast && c.gSlow.lo < c.pTrue && c.pTrue < c.gSlow.hi && c.gFast.lo < c.pTrue && c.pTrue < c.gFast.hi,                              // low rate: p is poorly identified
  ],

  steps: [
    {
      kind: 'read', phase: 'hook',
      title: 'Two ways to get nothing',
      body: md`
A monastery copies manuscripts. On a working day the monks finish a small number of them: a Poisson count with some rate $\lambda$. A working day can end with zero manuscripts just by chance.

On some days the monks open the wine cellar instead, and nobody works. Those days produce zero manuscripts **for certain**.

You only see the daily count. A zero in the ledger does not say which kind of day it was.

So the zeros come from **two processes**: days when nothing could happen, and days when something could have happened but did not. Counts like this are called **zero-inflated**: they contain more zeros than a single Poisson distribution allows.`,
    },
    {
      kind: 'predict', phase: 'hook',
      title: 'How many zeros?',
      body: md`
Suppose the monks drink on 20% of days, and on working days they finish manuscripts at a rate of $\lambda = 1$ per day.

A Poisson count with rate 1 is zero with probability $e^{-1} \approx 0.37$.

What share of **all** days end with zero manuscripts?`,
      input: 'numeric',
      answer: c => ({ value: c.zeroTrue, tol: 0.03 }),
      digits: 3,
      reveal: c => md`
Add the two routes to a zero:

- drinking day: probability ${fmt(c.pTrue, 1)}, zero for certain
- working day with no output: $0.8 \times e^{-1} = ${fmt(c.workZeroTrue, 3)}$

A plain Poisson with rate 1 would give only ${fmt(c.poisZeroTrue, 3)}. The gap is the inflation. Next you will see what a plain Poisson does when it is forced to fit a ledger like this.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'Fit a year by hand',
      body: c => md`
Bars: a **simulated** year of ${c.N} days from the monastery (true values $p = ${c.pTrue}$ for the share of drinking days and $\lambda = ${c.lamTrue}$). Dots: what the model with your slider values predicts.

The sliders start at the best a **plain Poisson** can do: $p = 0$ and $\lambda$ equal to the mean count. Compare the dots with the bars at 0 and at 1.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          controls: [
            { id: 'p', label: 'p: share of drinking days', min: 0, max: 0.6, step: 0.01, value: 0 },
            { id: 'lam', label: 'λ: rate on working days', min: 0.3, max: 2, step: 0.05, value: c.lamStart },
          ],
          directLabels: false,
          view: s => {
            const ks = c.cnt.map((_, k) => k), pm = ks.map(k => c.zipPmf(k, s.p, s.lam));
            const ll = c.zipLL(c.cnt, s.p, s.lam), gap = c.llMax - ll;
            return {
              x: [-0.6, c.maxK + 0.6], y: [0, 0.6], xLabel: 'manuscripts completed in a day', yLabel: 'share of days',
              bars: { xs: ks, hs: c.share, width: 0.7, color: 0 },
              curves: [{ x: ks, y: pm, color: 1, dash: true }],
              points: [{ xs: ks, ys: pm, color: 1, r: 4.5 }],
              legend: [{ label: 'simulated year', color: 0, kind: 'box' }, { label: 'model with your values', color: 1, kind: 'dot' }],
              readout: md`Model: **${pct(pm[0], 1)}** zeros (observed ${pct(c.share[0], 1)}). Log-likelihood ${ll.toFixed(1)}, which is **${Math.max(gap, 0).toFixed(1)}** below the best possible.`,
              out: { ll, gap, zeroModel: pm[0] },
            };
          },
        },
      }),
      goal: 'Move both sliders until the log-likelihood is within 0.5 of the best possible.',
      done: (c, w) => w.gap < 0.5,
      solution: c => ({ p: c.pSol, lam: c.lamSol }),
      hints: [md`Raising $p$ lifts the zero dot and lowers all the others. Raising $\lambda$ moves weight from low counts to high counts.`, c => md`Try $p$ near ${fmt(c.pSol, 2)} and $\lambda$ near ${fmt(c.lamSol, 2)}.`],
      feedback: {
        right: (c, w) => md`$p = ${fmt(w.p, 2)}$, $\lambda = ${fmt(w.lam, 2)}$. The plain Poisson you started from was ${fmt(c.gapStart, 1)} log-likelihood units worse: with one rate it cannot have this many zeros and so few days with exactly 1 at the same time. Notice how you did it: the *shape* of the positive counts fixes $\lambda$, and then the zeros left over fix $p$. No day was ever labelled.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'The mixture likelihood',
      body: c => md`
Call $\qa{p}$ the probability of a [[a:drinking day]] and $\qb{\lambda}$ the rate on a [[b:working day]]. The figure splits the distribution for $\qa{p} = ${c.pTrue}$, $\qb{\lambda} = ${c.lamTrue}$ by the kind of day. Each bar is one term:

$$P(y = 0) = \qa{p} + \qb{(1 - p)\,e^{-\lambda}}$$

$$P(y = k) = \qb{(1 - p)\,\frac{\lambda^{k} e^{-\lambda}}{k!}} \quad \text{for } k > 0$$

A positive count can only come from a working day, so it carries the factor $(1 - p)$ and no other term.

This is a **mixture model**: one outcome, more than one process that could have produced it, and a likelihood that adds up the routes. Together the two lines are the **zero-inflated Poisson** distribution.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          height: 280, directLabels: false,
          view: () => {
            const ks = Array.from({ length: c.maxShow + 1 }, (_, k) => k);
            const work = ks.map(k => (k === 0 ? c.workZeroTrue : c.zipPmf(k, c.pTrue, c.lamTrue)));
            return {
              x: [-0.7, c.maxShow + 0.7], y: [0, 0.4], xLabel: 'manuscripts completed in a day', yLabel: 'probability',
              bars: [
                { xs: [-0.2], hs: [c.pTrue], width: 0.38, color: 0 },
                { xs: ks.map(k => (k === 0 ? 0.2 : k)), hs: work, width: 0.38, color: 1 },
              ],
              legend: [{ label: 'drinking day (always zero)', color: 0, kind: 'box' }, { label: 'working day (Poisson)', color: 1, kind: 'box' }],
            };
          },
        },
      }),
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example',
      body: c => md`
A workshop is shut on a share $p = ${c.exP}$ of days. On open days its output is Poisson with rate $\lambda = ${c.exLam}$. Find the probability that a day ends with zero items, and the probability that it ends with exactly ${c.exK}.`,
      lines: [
        c => md`Route 1 to a zero: the workshop is shut. Probability $p = ${c.exP}$, and the count is then zero for certain.`,
        c => md`Route 2 to a zero: the workshop is open **and** the Poisson count is zero. Both must happen, so multiply: $${fmt(1 - c.exP, 1)} \times e^{-${c.exLam}} = ${fmt(1 - c.exP, 1)} \times ${fmt(Math.exp(-c.exLam), 3)} = ${fmt(c.exWorkZero, 3)}$.`,
        c => md`A day takes one route or the other, never both, so add: $P(y = 0) = ${c.exP} + ${fmt(c.exWorkZero, 3)} = ${fmt(c.exZero, 3)}$.`,
        c => md`A count of ${c.exK} has only one route, an open day: $P(y = ${c.exK}) = ${fmt(1 - c.exP, 1)} \times \frac{${c.exLam}^{${c.exK}} e^{-${c.exLam}}}{${c.exK}!} = ${fmt(1 - c.exP, 1)} \times ${fmt(c.exPoisK, 3)} = ${fmt(c.exPk, 3)}$.`,
      ],
      ask: md`Why are the two routes to a zero **added**, while inside the second route the two probabilities are **multiplied**?`,
      options: [
        { text: 'The routes are alternatives that cannot both happen on one day, so their probabilities add. Inside a route, two things must both happen, so their probabilities multiply', correct: true, why: md`"Shut" and "open with no output" are mutually exclusive ways to reach the same count. "Open" and "zero output given open" are two conditions that must hold together.` },
        { text: 'Being shut and producing nothing are independent events, and probabilities of independent events add', misconception: 'independent-vs-exclusive', why: md`Independence is what licenses multiplying, not adding. The routes add because they are mutually exclusive, which is a different property.` },
        { text: 'Either would do: multiplying the two routes gives the same total', misconception: 'routes-multiply', why: c => md`Multiplying gives $${c.exP} \times ${fmt(c.exWorkZero, 3)} = ${fmt(c.exP * c.exWorkZero, 3)}$, the probability of something impossible: a day that is both shut and open.` },
      ],
    },
    {
      kind: 'numeric', phase: 'practice', id: 'zip-prob-zero', support: true,
      title: 'Your turn: a zero',
      body: c => md`
In a zero-inflated Poisson model, zeros arise two ways: with probability $p$ the process is switched off (a certain zero), and otherwise the count is Poisson with rate $\lambda$, which is zero with probability $e^{-\lambda}$.

$$P(y = 0) = p + (1 - p)\,e^{-\lambda}$$

For $p = ${c.p1.p}$ and $\lambda = ${c.p1.lam}$ (so $e^{-\lambda} \approx ${fmt(Math.exp(-c.p1.lam), 3)}$), what is the probability of observing a zero?`,
      answer: c => ({ value: c.p1Zero, tol: 0.006 }),
      digits: 3,
      hints: [c => md`$${c.p1.p} + ${fmt(1 - c.p1.p, 1)} \times ${fmt(Math.exp(-c.p1.lam), 3)}$.`],
      feedback: {
        right: c => md`$${c.p1.p} + ${fmt(1 - c.p1.p, 1)} \times ${fmt(Math.exp(-c.p1.lam), 3)} = ${fmt(c.p1Zero, 3)}$. Here most zeros are the chance kind, because the process is rarely switched off.`,
        wrong: c => md`Add the certain zeros, $p = ${c.p1.p}$, to the chance zeros from the active process, $(1-p)\,e^{-\lambda} = ${fmt(1 - c.p1.p, 1)} \times ${fmt(Math.exp(-c.p1.lam), 3)}$.`,
      },
    },
    {
      kind: 'numeric', phase: 'practice', id: 'zip-prob-positive',
      title: 'A positive count',
      body: c => md`
Daily counts follow a zero-inflated Poisson distribution: with probability $p = ${c.p2.p}$ the process is switched off and the count is zero, and otherwise the count is Poisson with rate $\lambda = ${c.p2.lam}$.

A plain Poisson count with rate ${c.p2.lam} equals ${c.p2.k} with probability ${fmt(c.p2Pois, 3)}.

What is the probability that a day's count is exactly ${c.p2.k}?`,
      answer: c => ({ value: c.p2Ans, tol: 0.004 }),
      digits: 3,
      hints: [md`Which kinds of day can produce a positive count?`, c => md`Only an active day can, and a day is active with probability $1 - p = ${fmt(1 - c.p2.p, 2)}$.`],
      feedback: {
        right: c => md`$${fmt(1 - c.p2.p, 2)} \times ${fmt(c.p2Pois, 3)} = ${fmt(c.p2Ans, 3)}$. A positive count has one route only, through an active day, so the Poisson probability is scaled down by $(1 - p)$.`,
        wrong: c => md`A switched-off day never gives ${c.p2.k}. The count must come from an active day (probability ${fmt(1 - c.p2.p, 2)}) **and** the Poisson must give ${c.p2.k} (probability ${fmt(c.p2Pois, 3)}): multiply the two.`,
      },
    },
    {
      kind: 'numeric', phase: 'practice', id: 'plain-poisson-rate',
      title: 'Ignoring the inflation',
      body: c => md`
A monastery drinks on a share $p = ${c.pTrue}$ of days (zero manuscripts for certain) and otherwise produces Poisson counts with rate $\lambda = ${c.lamTrue}$.

Someone fits a **plain Poisson** model to the daily counts, knowing nothing about drinking days. A plain Poisson has one parameter, and its estimate lands on the mean count over all days.

With many days of data, what rate does the plain Poisson model report?`,
      answer: c => ({ value: c.expectMean, tol: 0.02 }),
      digits: 2,
      hints: [md`Average over both kinds of day: a drinking day contributes 0, a working day contributes $\lambda$ on average.`, c => md`$${c.pTrue} \times 0 + ${fmt(1 - c.pTrue, 1)} \times ${c.lamTrue}$.`],
      feedback: {
        right: c => md`
$(1 - p)\lambda = ${fmt(c.expectMean, 1)}$. The plain model is not estimating $\lambda$ badly. It is estimating something else: the average over both kinds of day.

A check by simulation: in ${c.rep.reps} simulated years of ${c.N} days, the plain Poisson rate averaged ${fmt(c.rep.pois, 2)} and was below ${c.lamTrue} in ${c.rep.poisBelow} of them. The zero-inflated model fitted to the same years averaged $\lambda$ = ${fmt(c.rep.zipLam, 2)} and $p$ = ${fmt(c.rep.zipP, 2)}.`,
        wrong: c => md`A Poisson allows some zeros, an amount tied to its rate, so the extra zeros can only be absorbed by lowering the rate. The mean count over all days is $${c.pTrue} \times 0 + ${fmt(1 - c.pTrue, 1)} \times ${c.lamTrue}$.`,
      },
    },
    {
      kind: 'numeric', phase: 'practice', id: 'drinking-given-zero',
      title: 'One zero in the ledger',
      body: c => md`
A monastery drinks on a share $p = ${c.pTrue}$ of days and otherwise produces Poisson counts with $\lambda = ${c.lamTrue}$. Overall, a share ${fmt(c.zeroTrue, 3)} of days end with zero manuscripts: ${fmt(c.pTrue, 1)} from drinking days plus ${fmt(c.workZeroTrue, 3)} from working days with no output.

You pick one zero day from the ledger. What is the probability that it was a drinking day?`,
      answer: c => ({ value: c.drankGivenZero, tol: 0.01 }),
      digits: 2,
      hints: [md`Bayes' rule: P(drinking | zero) = P(drinking and zero) / P(zero).`, c => md`Of all zero days (${fmt(c.zeroTrue, 3)}), the drinking ones are ${fmt(c.pTrue, 1)}.`],
      feedback: {
        right: c => md`$${fmt(c.pTrue, 1)} / ${fmt(c.zeroTrue, 3)} = ${fmt(c.drankGivenZero, 2)}$. It is above the ${fmt(c.pTrue, 1)} you would give before seeing the count, because drinking always gives zero and working only sometimes does. It is still below one half: most zero days here were working days. The model gives a probability for each day, never a label, yet it estimates the overall share of drinking days well.`,
        wrong: c => md`${fmt(c.pTrue, 1)} is the probability before seeing the count, and a zero does not prove drinking either, since a working day ends with nothing ${pct(c.poisZeroTrue, 0)} of the time. Divide the drinking zeros (${fmt(c.pTrue, 1)}) by all zeros (${fmt(c.zeroTrue, 3)}).`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'slow-monastery-lane',
      title: 'Which monastery is which?',
      body: c => md`
Two **simulated** monasteries both drink on ${pct(c.pTrue, 0)} of days. One is productive (rate $\lambda = ${c.lamTrue}$ on working days). The other is slow (rate $\lambda = ${c.lamSlow}$), so most of its working days end with zero anyway.

A zero-inflated Poisson model was fitted to ${c.N} days from each, with flat priors so that only the data speak. Each lane shows one posterior distribution of $p$, the share of drinking days, as 20 equally likely values. The dashed line is the true value.

Which lane belongs to the **slow** monastery?`,
      widget: c => ({
        type: 'fnplot',
        params: {
          height: 260,
          view: () => ({
            x: [0, 0.6], y: [-0.1, 2], xLabel: 'p: share of drinking days', yCats: ['monastery B', 'monastery A'],
            dotplots: [
              { values: c.gSlow.dots, base: 1, height: 0.85, color: 0, bins: 30 },
              { values: c.gFast.dots, base: 0, height: 0.85, color: 1, bins: 30 },
            ],
            vlines: [{ x: c.pTrue, label: 'true p', dash: true }],
          }),
        },
      }),
      options: [
        { text: 'Monastery A, the wide one', correct: true, why: c => md`With a low rate, "more drinking days and a higher working rate" and "fewer drinking days and a lower rate" predict nearly the same ledger, so the data say little about $p$: the 89% interval runs from ${fmt(c.gSlow.lo, 2)} to ${fmt(c.gSlow.hi, 2)}, against ${fmt(c.gFast.lo, 2)} to ${fmt(c.gFast.hi, 2)} for the productive monastery. The model still runs and still prints an estimate, but with data like these the prior you choose will do much of the talking.` },
        { text: 'Monastery B, the narrow one: the slow monastery has more zeros to learn from', misconception: 'more-zeros-more-information', why: c => md`It has more zeros (${pct(c.zeroSlow, 0)} of days), but they are ambiguous. A zero is informative about drinking only if working days seldom produce one.` },
        { text: 'It cannot be told: both have the same number of days and the same true p', why: md`The same amount of data can carry very different amounts of information about a parameter. Here it depends on how often a working day gives zero.` },
      ],
      hints: [md`In which monastery does a zero look almost the same whether the monks drank or worked?`],
    },
    {
      kind: 'choice', phase: 'transfer', id: 'fishing-survey-zeros',
      title: 'A different count',
      body: md`
A park survey asks each visiting group how many fish it caught that day. Many groups report zero. Some groups did not fish at all. The others fished, and each caught a count that depends on how good the fishing was. The survey did not record who fished.

The park wants to know the catch rate of the groups that fished. Which description of the zeros is right?`,
      options: [
        { text: 'They are a mixture: groups that did not fish, plus groups that fished and caught nothing. A single-rate Poisson fitted to all groups would understate the catch rate of those who fished', correct: true, why: md`The same structure as the monastery: a switched-off process that always gives zero, and an active one that sometimes does. Whether the two-process story holds is an assumption to check, for instance by simulating from the fitted model and comparing its share of zeros with the survey's.` },
        { text: 'Every group that reported zero did not fish', misconception: 'every-zero-is-off', why: md`A group that fishes at a modest catch rate will often go home with nothing by chance.` },
        { text: 'Zeros carry no information about the catch rate, so groups reporting zero should be dropped before modelling', misconception: 'drop-the-zeros', why: md`Some of those zeros come from groups that fished. Dropping them removes the unlucky anglers and biases the catch rate upwards, and it throws away what you need to estimate the share that did not fish.` },
        { text: 'A plain Poisson already allows zeros, so it handles them without a second process', misconception: 'poisson-absorbs-zeros', why: md`A Poisson allows an amount of zeros tied to its rate. Extra zeros can only be absorbed by lowering the rate, which is then the average over all groups, not the rate of those who fished.` },
      ],
      hints: [md`Map it onto the monks: which groups are "drinking", which are "working with no output"?`],
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-zero-inflation',
      title: 'From memory',
      body: md`Without looking back: write the zero-inflated Poisson probability of a zero and of a positive count $k$. What does a plain Poisson model report when it is fitted to such counts, and when is the share of switched-off cases hard to estimate?`,
      model: md`
With $p$ the probability that the process is switched off and $\lambda$ the rate when it is active: $P(0) = p + (1-p)e^{-\lambda}$, and $P(k) = (1-p)\,\text{Poisson}(k \mid \lambda)$ for $k > 0$. The two routes to a zero add, and a positive count has only the active route.

A plain Poisson fitted to these counts reports the overall mean, $(1-p)\lambda$, which is below the active rate $\lambda$.

The share $p$ is hard to estimate when the active process itself produces mostly zeros (a low $\lambda$), because the two kinds of zero then look alike.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: c => md`
- A zero can mean "the process was off" or "the process was on and produced nothing". When both happen, counts are **zero-inflated**.
- The **mixture likelihood** adds the routes: $P(0) = p + (1-p)e^{-\lambda}$, and $P(k) = (1-p)\,\text{Poisson}(k \mid \lambda)$ for $k > 0$.
- In a full model each part gets its own linear model and link: logit for $p$, log for $\lambda$. They need not use the same predictors.
- Ignoring the inflation makes a Poisson model report $(1-p)\lambda$ in place of $\lambda$: here about ${fmt(c.rep.pois, 2)} when the truth was ${c.lamTrue}.
- The model never labels a single zero, but it recovers the population share $p$, as long as the active process does not produce mostly zeros itself.

The habit behind this lesson is general: imagine the process, simulate from it, write the likelihood, and confirm that you get the known parameters back before trusting the model on real data. Next: outcomes that are ordered categories.`,
    },
  ],
};
