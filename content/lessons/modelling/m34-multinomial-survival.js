import { md, fmt, pct } from '../../../app/runtime/md.js';

const NDOTS = 20;

export default {
  id: 'm34-multinomial-survival',
  title: 'Multinomial models and censored survival',
  track: 'modelling',
  minutes: 15,
  question: 'How do you model a choice among three unordered options, and what do you do with a waiting time that has not ended yet?',
  summary: 'Model an outcome with more than two unordered categories through softmax scores relative to a pivot, read such a model from its predicted probabilities, and keep censored waiting times in a survival model instead of dropping them.',
  prereqs: ['m31-logistic', 'm33-poisson'],
  sources: [
    { book: 'sr', chapter: 11, section: '11.3' },
    { book: 'sr', chapter: 11, section: '11.4' },
    { note: '11b - God Spiked the Integers - Multinomial, Categorical, and Survival Models' },
  ],
  misconceptions: {
    'coef-sign-is-direction': 'Reading the sign of a multinomial coefficient as the direction in which that category\'s probability moves',
    'censored-is-missing': 'Treating a censored waiting time as a missing value that carries no information',
    'censored-as-event': 'Treating the time observed so far as the time of the event',
  },
  data: { ucb: 'rethinking/UCBadmit' },

  setup({ data, E }) {
    const S = E.summary;
    const softmax = s => { const m = Math.max(...s), e = s.map(v => Math.exp(v - m)), t = S.sum(e); return e.map(v => v / t); };

    // Three careers with incomes 1, 2, 5 and score = 0.5 * income (the notes' first example).
    const income = [1, 2, 5], score = income.map(v => 0.5 * v), pCareer = softmax(score);
    const pShift = softmax(score.map(v => v + 10));
    const shiftGap = Math.max(...pCareer.map((p, i) => Math.abs(p - pShift[i])));

    // Simulated: 500 people, family income in [0, 1] changes the odds of each career.
    const r = new E.RNG('m34-careers'), N = 500, aT = [0.5, 1, 1.5], bT = [-2, 0, 2];
    const x = [], y = [];
    for (let i = 0; i < N; i++) { const xi = r.uniform(); x.push(xi); y.push(r.categorical(softmax(aT.map((a, k) => a + bT[k] * xi)))); }
    const lp = E.fit.lp;
    const logPost = t => {
      let s = lp.normal(t[0], 0, 1.5) + lp.normal(t[1], 0, 1.5) + lp.normal(t[2], 0, 1) + lp.normal(t[3], 0, 1);
      for (let i = 0; i < N; i++) { const sc = [t[0] + t[2] * x[i], t[1] + t[3] * x[i], 0]; s += sc[y[i]] - E.special.logSumExp(sc); }
      return s;
    };
    const q = E.fit.quap(logPost, [0, 0, 0, 0], ['a1', 'a2', 'b1', 'b2']);
    const a3 = [q.coef.a1, q.coef.a2, 0], b3 = [q.coef.b1, q.coef.b2, 0];          // scores with career 3 as pivot
    const withPivot = k => ({ a: a3.map(v => v - a3[k]), b: b3.map(v => v - b3[k]) });
    const pivots = [0, 1, 2].map(withPivot);
    const probs = xi => softmax(a3.map((a, k) => a + b3[k] * xi));
    // The three pivots give the same probabilities.
    const pivotGap = Math.max(...[0, 0.5, 1].flatMap(xi => pivots.flatMap(pv => softmax(pv.a.map((a, k) => a + pv.b[k] * xi)).map((p, k) => Math.abs(p - probs(xi)[k])))));
    const counts = [0, 1, 2].map(k => y.filter(v => v === k).length);

    // Practice table: slopes rounded to one decimal with career 3 as pivot, to be rewritten with career 1 as pivot.
    const tb = b3.map(v => S.round(v, 1)), tbNew = tb.map(v => S.round(v - tb[0], 1));

    // Transfer: three ways to commute, car as pivot, intercepts 0, slopes on distance.
    const commute = { bus: -0.5, bike: -3 };
    const pCommute = d => softmax([commute.bus * d, commute.bike * d, 0]);
    const busAt0 = pCommute(0)[0], busAt1 = pCommute(1)[0];

    // Poisson trick on the UC Berkeley admissions table: 12 rows of admit and reject counts.
    const admit = S.sum(data.ucb.map(d => d.admit)), reject = S.sum(data.ucb.map(d => d.reject));
    const pBinom = admit / (admit + reject);
    const lamAdmit = admit / data.ucb.length, lamReject = reject / data.ucb.length;
    const pPois = lamAdmit / (lamAdmit + lamReject);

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

    return { income, score, pCareer, shiftGap, N, counts, q, pivots, probs, pivotGap, p2at0: probs(0)[1], p2at1: probs(1)[1],
      tb, tbNew, commute, busAt0, busAt1,
      nRows: data.ucb.length, admit, reject, pBinom, lamAdmit, lamReject, pPois, trueMean, nCats, nShelters, study, s100, s1000, ex, pr, trial };
  },

  claims: [
    c => Math.abs(c.pCareer.reduce((a, b) => a + b) - 1) < 1e-12 && c.pCareer[2] > 0.7,
    c => c.shiftGap < 1e-12,                                             // adding a constant to every score changes nothing
    c => c.pivotGap < 1e-12,                                             // every pivot implies the same probabilities
    c => c.pivots[2].b[1] < 0 && c.pivots[0].b[1] > 0 && c.pivots[1].b[1] === 0,   // career 2's slope flips sign with the pivot
    c => c.p2at1 < c.p2at0,                                              // while its probability falls with family income
    c => c.counts.reduce((a, b) => a + b) === 500,
    c => c.tb[2] === 0 && c.tb[0] < c.tb[1] && c.tb[1] < 0 && c.tbNew[0] === 0 && c.tbNew[1] > 0 && c.tbNew[2] > c.tbNew[1],
    c => Math.abs(c.busAt0 - 1 / 3) < 1e-12 && c.busAt1 > c.busAt0 + 0.02 && c.commute.bus < 0,   // negative slope, rising probability
    c => c.nRows === 12 && c.admit === 1755 && c.admit + c.reject === 4526,
    c => Math.abs(c.pBinom - c.pPois) < 1e-12 && Math.abs(c.pBinom - 0.388) < 0.001,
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
      kind: 'read', phase: 'hook',
      title: 'More than two outcomes',
      body: c => md`
A logistic regression handles an outcome with two categories. Now suppose each person chooses one of **three careers**, with no natural order among them.

Give each career a **score** $s_k$, any real number. The **softmax** turns the scores into probabilities:

$$P(k) = \frac{\exp(s_k)}{\exp(s_1) + \exp(s_2) + \exp(s_3)}$$

Example: three careers pay incomes of ${c.income.join(', ')}, and the score is half the income, so the scores are ${c.score.join(', ')}. The softmax gives probabilities **${c.pCareer.map(p => fmt(p, 2)).join(', ')}**. They are positive and add up to 1, whatever the scores are.`,
    },
    {
      kind: 'predict', phase: 'hook',
      title: 'Shift every score',
      body: c => md`
Three careers have scores ${c.score.join(', ')}, and the softmax turns them into probabilities ${c.pCareer.map(p => fmt(p, 2)).join(', ')}.

Add 10 to **every** score, giving ${c.score.map(v => v + 10).join(', ')}, and apply the softmax again. What happens to the three probabilities?`,
      options: [
        { text: 'Nothing: they are exactly the same', correct: true, why: md`Adding 10 multiplies every $\exp(s_k)$ by the same factor $e^{10}$, which cancels between numerator and denominator.` },
        { text: 'They all move closer to 1/3', why: md`That happens when scores are *divided* by something, shrinking their differences. A shift leaves the differences alone.` },
        { text: 'The highest-scoring career takes almost all the probability', why: md`That happens when scores are *multiplied* by something large. A shift leaves the differences alone.` },
      ],
      reveal: md`
Only **differences** between scores matter. So three scores cannot all be estimated: the data cannot tell one set from the same set shifted.

The fix is to pick one category as the **pivot** and fix its score at 0. Next you will see what that choice does to a fitted model.`,
    },
    {
      kind: 'interact', phase: 'explore', id: 'pivot-flips-slope',
      title: 'Same model, three sets of coefficients',
      body: c => md`
**Simulated** data: ${c.N} people each choose one of three careers (${c.counts.join(', ')} chose careers 1, 2, 3), and each person has a family income between 0 and 1. A model gives each non-pivot career a score of the form intercept + slope × family income, and the softmax turns the scores into the fitted probabilities drawn as curves.

With career 3 as pivot, career 2's slope is **${fmt(c.pivots[2].b[1], 2)}**. Choose the pivot that makes career 2's slope **positive**, and watch what the curves do.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          controls: [{ id: 'pivot', label: 'pivot', options: ['career 1', 'career 2', 'career 3'], value: 'career 3' }],
          view: s => {
            const k = Number(s.pivot.slice(-1)) - 1, pv = c.pivots[k];
            const row = j => (j === k ? `career ${j + 1}: pivot, score fixed at 0` : `career ${j + 1}: intercept ${fmt(pv.a[j], 2)}, slope **${fmt(pv.b[j], 2)}**`);
            return {
              x: [0, 1], y: [0, 1], xLabel: 'family income', yLabel: 'probability of choosing the career',
              curves: [0, 1, 2].map(j => ({ fn: xi => c.probs(xi)[j], label: `career ${j + 1}`, color: j, dash: j === 1 })),
              readout: md`
- ${row(0)}
- ${row(1)}
- ${row(2)}`,
              out: { b2: pv.b[1], k },
            };
          },
        },
      }),
      check: (c, w) => (w.b2 > 0 ? true : { ok: false, msg: w.k === 1 ? md`Career 2 is now the pivot itself, so its score is fixed at 0 and it has no slope. Try another.` : md`Career 2's slope is still negative. It is measured against the pivot, so change what it is measured against.` }),
      solution: () => ({ pivot: 'career 1' }),
      hints: [md`Career 2's slope is the change in its log-odds *against the pivot*. Against which career does career 2 gain ground as family income rises?`],
      feedback: {
        right: c => md`
With career 1 as pivot, career 2's slope is **+${fmt(c.pivots[0].b[1], 2)}**. With career 3 as pivot it was ${fmt(c.pivots[2].b[1], 2)}. The curves did not move at all: it is one model written three ways.

And the dashed curve *falls*: the probability of career 2 goes from ${pct(c.p2at0, 0)} at family income 0 to ${pct(c.p2at1, 0)} at 1, even under the pivot that gives it a positive slope. Career 2 gains on career 1 and loses to career 3, and career 3 wins overall.`,
        wrong: md`Not yet.`,
      },
    },
    {
      kind: 'predict', phase: 'explore',
      title: 'Waiting for something that has not happened yet',
      body: c => md`
A second kind of outcome that a count model does not fit: **how long until an event**. An animal shelter records the days each cat waits before adoption. Suppose the waiting time follows an exponential distribution with a true mean of ${c.trueMean} days.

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
      title: 'Softmax, pivot, multinomial',
      body: c => md`
A model for counts of several unordered categories is a **multinomial** model (called **categorical** when each row is one choice). Each category gets a score, and the softmax turns scores into probabilities:

$$P(\qb{\text{career 2}}) = \frac{\exp(\qb{s_2})}{\exp(\qa{s_1}) + \exp(\qb{s_2}) + \exp(\qc{s_3})}$$

Each curve in the figure is one such probability: [[a:career 1]], [[b:career 2]], [[c:career 3]].

- One category, the **pivot**, has its score fixed at 0. With $K$ categories you write $K - 1$ linear models. With $K = 2$ this is logistic regression.
- Every intercept and slope is **relative to the pivot**: a slope is the change in the log-odds of *this category against the pivot*.
- A category's probability depends on all the scores, so a coefficient's sign does not say which way its curve goes. Read the model from its predicted probabilities.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          height: 260,
          view: () => ({
            x: [0, 1], y: [0, 1], xLabel: 'family income', yLabel: 'probability of choosing the career',
            curves: [0, 1, 2].map(j => ({ fn: xi => c.probs(xi)[j], label: `career ${j + 1}`, color: j, dash: j === 1 })),
          }),
        },
      }),
    },
    {
      kind: 'predict', phase: 'name', input: 'numeric',
      title: 'The Poisson trick',
      body: c => md`
A multinomial model can be rewritten as independent Poisson models, one count per category. Software often does this because Poisson likelihoods are easier to work with.

The UC Berkeley admissions table shows it with two categories. Over its ${c.nRows} rows, ${c.admit.toLocaleString('en-US')} of ${(c.admit + c.reject).toLocaleString('en-US')} applications were admitted, so a binomial model with one shared probability estimates it as **${fmt(c.pBinom, 3)}**.

Instead, model the admissions per row as Poisson with rate $\lambda_1$ and the rejections per row as Poisson with rate $\lambda_2$. The best-fitting rates are the row averages, $\lambda_1 = ${fmt(c.lamAdmit, 2)}$ and $\lambda_2 = ${fmt(c.lamReject, 2)}$.

What do you expect $\lambda_1 / (\lambda_1 + \lambda_2)$ to be?`,
      answer: c => ({ value: c.pPois, tol: 0.005 }),
      digits: 3,
      reveal: md`
It is the binomial model's probability again: the share of the total rate that belongs to admissions. The two Poisson models carry the same information about the split as the one binomial model.

With $K$ categories it works the same way: $p_k = \lambda_k / \sum_j \lambda_j$.`,
    },
    {
      kind: 'read', phase: 'name',
      title: 'What a censored case tells you',
      body: c => md`
A model of waiting times is a **survival model**. A cat still waiting after $t$ days is not a missing value: it tells you that $T > t$. For an exponential with rate $\lambda$ (mean $1/\lambda$), the likelihood has two kinds of term:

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
      kind: 'table', phase: 'practice', id: 'repivot-slopes', support: true,
      title: 'Change the pivot',
      body: c => md`
A model of the choice among three careers has one slope on family income per career. With **career 3 as pivot** the slopes are ${c.tb.map(v => fmt(v, 1)).join(', ')} for careers 1, 2, 3.

Changing the pivot subtracts the new pivot's score from every score, so

$$\text{new slope} = \text{old slope} - \text{old slope of the new pivot}$$

Fill in the slopes with **career 1 as pivot**.`,
      rows: ['career 1', 'career 2', 'career 3'],
      cols: ['pivot: career 3', 'pivot: career 1'],
      cells: c => c.tb.map((v, k) => [{ value: v, given: true }, { value: c.tbNew[k], tol: 0.05 }]),
      hints: [c => md`The new pivot is career 1, whose old slope is ${fmt(c.tb[0], 1)}. Subtract that from each old slope.`, md`The pivot's own slope is always 0.`],
      feedback: {
        right: c => md`Subtracting ${fmt(c.tb[0], 1)} from each gives ${c.tbNew.map(v => fmt(v, 1)).join(', ')}. Career 2's slope changed sign, and the differences between slopes, which are all the data can inform, did not change.`,
        wrong: c => md`Subtract career 1's old slope, ${fmt(c.tb[0], 1)}, from every old slope. Career 1 itself becomes 0.`,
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
      kind: 'numeric', phase: 'transfer', id: 'bus-probability',
      title: 'A different choice',
      body: c => md`
A model of how people commute has three options: bus, bike and car, with **car as the pivot** (score 0). All intercepts are 0. The slopes on distance to work are **${c.commute.bus}** for bus and **${c.commute.bike}** for bike.

At distance 0 all three scores are 0, so the bus has probability 1/3. What is the probability of the bus at distance 1?`,
      answer: c => ({ value: c.busAt1, tol: 0.006 }),
      digits: 3,
      hints: [c => md`At distance 1 the scores are ${c.commute.bus} (bus), ${c.commute.bike} (bike) and 0 (car).`, c => md`$e^{${c.commute.bus}}$ divided by $e^{${c.commute.bus}} + e^{${c.commute.bike}} + e^{0}$.`],
      feedback: {
        right: c => md`$e^{${c.commute.bus}} / (e^{${c.commute.bus}} + e^{${c.commute.bike}} + 1) = ${fmt(c.busAt1, 3)}$. The bus has a **negative** slope and its probability **rose** from ${fmt(c.busAt0, 3)}. The slope says only that the bus loses ground to the car. The bike loses far more, and the bus picks up part of what the bike gives up.`,
        wrong: c => md`Apply the softmax to the scores at distance 1: ${c.commute.bus}, ${c.commute.bike} and 0. The bus's share is $e^{${c.commute.bus}}$ over the sum of the three exponentials.`,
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
      kind: 'recall', phase: 'recap', id: 'recall-pivot-censoring',
      title: 'From memory',
      body: md`Without looking back: (1) in a multinomial model, what is the pivot, and why can the sign of a coefficient not be read as the direction of a probability? (2) What does a censored waiting time contribute to the likelihood, and what goes wrong if censored cases are dropped?`,
      model: md`
(1) The softmax depends only on differences between scores, so one category, the pivot, has its score fixed at 0 and $K$ categories need $K - 1$ linear models. Every coefficient is the change in log-odds of a category against the pivot. Another pivot gives other coefficients, even other signs, with the same predictions, and a category's probability depends on all the scores. Read predicted probabilities.

(2) A censored case contributes $P(T > t)$, the probability that the event has not happened by the time seen so far ($e^{-\lambda t}$ for an exponential). Dropping censored cases removes mostly long waits, and counting them as events cuts those waits short, so both make waiting times look too short.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: md`
- **Softmax** turns one score per category into probabilities. Only score differences matter, so one category, the **pivot**, is fixed at 0 and $K$ categories need $K - 1$ linear models.
- Every multinomial coefficient is **relative to the pivot**. Changing the pivot changes the coefficients, even their signs, and leaves the predictions untouched. Interpret predicted probabilities.
- A multinomial model can be fitted as independent Poisson counts, with $p_k = \lambda_k / \sum_j \lambda_j$.
- A **censored** observation carries information: the event had not happened by time $t$, which has probability $P(T > t)$. Put that term in the likelihood.
- Dropping censored cases, or counting them as events, makes waiting times look too short.

Next: counts that vary more than a binomial or Poisson model allows.`,
    },
  ],
};
