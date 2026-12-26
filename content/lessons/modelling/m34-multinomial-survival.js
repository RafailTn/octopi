import { md, fmt, pct } from '../../../app/runtime/md.js';

export default {
  id: 'm34-multinomial-survival',
  title: 'Multinomial models and pivot categories',
  track: 'modelling',
  minutes: 12,
  question: 'Can changing the reference career reverse a slope without changing a single prediction?',
  summary: 'Interpret multinomial predictions and convert coefficients between pivot categories.',
  prereqs: ['m31-logistic', 'm33-poisson'],
  sources: [
    { book: 'sr', chapter: 11, section: '11.3' },
    { note: '11b - God Spiked the Integers - Multinomial, Categorical, and Survival Models' },
  ],
  misconceptions: {
    'zero-score-impossible': 'Confusing a zero log score with zero probability',
    'coef-sign-is-direction': 'Reading the sign of a multinomial coefficient as the direction in which that category\'s probability moves',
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

    const centred = score.map(v => v - score[1]);
    return { centred, income, score, pCareer, shiftGap, N, counts, q, pivots, probs, pivotGap, p2at0: probs(0)[1], p2at1: probs(1)[1],
      tb, tbNew, commute, busAt0, busAt1,
      nRows: data.ucb.length, admit, reject, pBinom, lamAdmit, lamReject, pPois };
  },

  claims: [
    c => c.centred[1] === 0 && c.centred.every((x, i) => Math.abs(Math.exp(x) * c.pCareer[1] - c.pCareer[i]) < 1e-12),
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
      kind: 'example', phase: 'example', title: 'Make the second career the pivot',
      body: c => md`Three careers have scores $${c.score.join(', ')}$. Rewrite them with career 2 as the reference.`,
      lines: [
        c => md`The reference score is $${c.score[1]}$.`,
        c => md`Subtract it from every score to get $${c.centred.join(', ')}$.`,
        c => md`Apply softmax again. The probabilities are still $${c.pCareer.map(p => fmt(p)).join(', ')}$.`,
      ],
      ask: md`Why does the common shift cancel?`,
      options: [
        { text: 'Every exponential gets the same multiplier', correct: true, why: md`The numerator and denominator both acquire that factor.` },
        { text: 'A zero score rules out the reference career', misconception: 'zero-score-impossible', why: md`Its exponential is positive. Zero means the reference level on the score scale.` },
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
      kind: 'numeric', phase: 'practice', id: 'softmax-third',
      title: 'From scores to a probability',
      body: c => md`Three possible destinations have softmax scores $${c.centred.join(', ')}$. What is the probability of the third destination? Give three decimal places.`,
      answer: c => ({ value: c.pCareer[2], tol: 0.00051 }), digits: 3,
      hints: [md`Exponentiate all three scores before normalising.`],
      feedback: {
        right: c => md`The last exponential divided by their sum gives $${fmt(c.pCareer[2], 3)}$.`,
        wrong: md`The pivot contributes $e^0$ to the denominator. Include it even when its score is zero.`,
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
      kind: 'recall', phase: 'recap', id: 'recall-pivot-censoring',
      title: 'From memory',
      body: md`Without looking back: in a multinomial model, what is the pivot, and why can the sign of a coefficient not be read as the direction of a probability?`,
      model: md`
The softmax depends only on differences between scores, so one category, the pivot, has its score fixed at 0 and $K$ categories need $K - 1$ linear models. Every coefficient is the change in log-odds of a category against the pivot. Another pivot gives other coefficients, even other signs, with the same predictions, and a category's probability depends on all the scores. Read predicted probabilities.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: md`
- **Softmax** turns one score per category into probabilities. Only score differences matter, so one category, the **pivot**, is fixed at 0 and $K$ categories need $K - 1$ linear models.
- Every multinomial coefficient is **relative to the pivot**. Changing the pivot changes the coefficients, even their signs, and leaves the predictions untouched. Interpret predicted probabilities.
- A multinomial model can be fitted as independent Poisson counts, with $p_k = \lambda_k / \sum_j \lambda_j$.
`,
    },
  ],
};
