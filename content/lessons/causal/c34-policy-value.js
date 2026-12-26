import { md, fmt, pct, num } from '../../../app/runtime/md.js';

export default {
  id: 'c34-policy-value',
  title: 'What is a targeting rule worth?',
  track: 'causal',
  minutes: 13,
  question: 'A model recommends one of three offers for each customer. Before you use it, how much would following it earn per customer, and is it really better than the simpler rule beside it?',
  summary: 'Estimate the value of a targeting rule with the expected-response metric on randomised held-out data, apply it to rules with several treatment arms, and use intervals to tell a real difference between rules, or a supported recommendation, from noise.',
  prereqs: ['c21-trees-uplift', 'c17-meta-learners', 'c16-propensity-ipw'],
  sources: [
    { book: 'molak', chapter: 10 },
    { note: '10 - Advanced Estimators, Experiments, and Evaluations' },
  ],
  misconceptions: {
    'matched-average-is-value': 'Averaging the outcomes of units whose actual treatment matched the recommendation, without weighting by the inverse of the assignment probability',
    'train-value-is-value': 'Judging a targeting rule on the same data that were used to fit the model behind it',
    'point-estimate-settles-it': 'Ranking two rules by their estimated values without asking how much those estimates vary',
  },

  setup({ E }) {
    const S = E.summary, L = E.linalg;

    // ---- hook: a stylised experiment, numbers chosen by hand (expected counts, no noise) ----
    const toy = { n: 1000, share: 0.5, pEmail: 0.2, engEmail: 30, engNot: 20, othEmail: 8, othNot: 10 };
    // rule: email the engaged half, leave the others
    toy.truth = toy.share * toy.engEmail + (1 - toy.share) * toy.othNot;
    const toyAt = p => {
      const mEng = toy.n * toy.share * p, mOth = toy.n * (1 - toy.share) * (1 - p);
      const naive = (mEng * toy.engEmail + mOth * toy.othNot) / (mEng + mOth);
      const weighted = (mEng * toy.engEmail / p + mOth * toy.othNot / (1 - p)) / toy.n;
      return { mEng, mOth, naive, weighted };
    };
    Object.assign(toy, toyAt(toy.pEmail));
    toy.at = toyAt;

    // ---- a simulated randomised campaign with three arms ----
    // arm 0 no email, arm 1 discount code, arm 2 free delivery. Outcome: net revenue over the next month,
    // after the cost of the offer. Engagement decides which offer works; past spend only moves the level.
    const arms = ['no email', 'discount code', 'free delivery'];
    const P = [0.5, 0.25, 0.25];
    const tau = (a, x) => (a === 0 ? 0 : a === 1 ? -1 + 3 * x[0] : -1 - 2.5 * x[0]);
    const mu = (a, x) => 5 + 2 * x[1] + tau(a, x);
    const world = (n, seed) => {
      const r = new E.RNG(seed), X = [], t = [], y = [];
      for (let i = 0; i < n; i++) {
        const x = [r.normal(0, 1), r.normal(0, 1), r.normal(0, 1)], a = r.categorical(P);
        X.push(x); t.push(a); y.push(mu(a, x) + r.normal(0, 2));
      }
      return { X, t, y, n };
    };
    const nTrain = 600, nTest = 3000;
    const train = world(nTrain, 'c34-train'), test = world(nTest, 'c34-test');
    const armRows = (d, a) => d.X.map((x, i) => i).filter(i => d.t[i] === a);

    // T-learner style: one outcome model per arm. A linear one and a flexible one (3 nearest neighbours).
    const lin = [0, 1, 2].map(a => { const ids = armRows(train, a); return E.fit.ols(ids.map(i => [1, ...train.X[i]]), ids.map(i => train.y[i])); });
    const knn = [0, 1, 2].map(a => { const ids = armRows(train, a); return E.causal.learners.knn(3)(ids.map(i => train.X[i]), ids.map(i => train.y[i])); });
    const linPred = (a, x) => L.dot([1, ...x], lin[a].beta);
    const best = f => x => S.argmax([0, 1, 2].map(a => f(a, x)));
    const rules = {
      linear: best(linPred),
      knn: best((a, x) => knn[a](x)),
      none: () => 0, discount: () => 1, delivery: () => 2,
    };
    // per-unit interval for the recommended offer against no email (linear models, normal approximation)
    const z = E.special.qnorm(0.975);
    const unitCI = x => {
      const k = rules.linear(x);
      if (k === 0) return null;
      const g = [1, ...x], b = lin[k].beta.map((v, j) => v - lin[0].beta[j]);
      const C = lin[k].cov.map((row, i) => row.map((v, j) => v + lin[0].cov[i][j]));
      const est = L.dot(g, b), se = Math.sqrt(L.dot(g, L.matvec(C, g)));
      return { k, est, lo: est - z * se, hi: est + z * se };
    };
    rules.cautious = x => { const u = unitCI(x); return u && u.lo > 0 ? u.k : 0; };

    // the expected-response metric: (1/N) sum over matched units of y / P(arm)
    const terms = (d, pi) => d.X.map((x, i) => (pi(x) === d.t[i] ? d.y[i] / P[d.t[i]] : 0));
    const value = (d, pi) => S.sum(terms(d, pi)) / d.n;
    const truth = (d, pi) => S.mean(d.X.map(x => mu(pi(x), x)));
    const V = {}, Vtrain = {}, Vtrue = {}, T = {};
    for (const k of Object.keys(rules)) { T[k] = terms(test, rules[k]); V[k] = S.sum(T[k]) / nTest; Vtrain[k] = value(train, rules[k]); Vtrue[k] = truth(test, rules[k]); }

    // worked example: the linear rule on the test set, arm by arm
    const recX = test.X.map(rules.linear);
    const ex = [0, 1, 2].map(a => {
      const matched = test.X.map((x, i) => i).filter(i => recX[i] === a && test.t[i] === a);
      const sum = S.round(S.sum(matched.map(i => test.y[i])), 0);
      return { rec: recX.filter(v => v === a).length, m: matched.length, sum, w: sum / P[a] };
    });
    ex.value = S.sum(ex.map(e => e.w)) / nTest;
    ex.naive = S.sum(ex.map(e => e.sum)) / S.sum(ex.map(e => e.m));

    // practice: everyone gets free delivery
    const del = armRows(test, 2);
    const allDel = { m: del.length, sum: S.round(S.sum(del.map(i => test.y[i])), 0) };
    allDel.value = allDel.sum / P[2] / nTest;

    // paired bootstrap of differences in value between rules on the test set
    const reps = 1000, rb = new E.RNG('c34-bootstrap'), dCaut = [], dNone = [];
    for (let r = 0; r < reps; r++) {
      let s1 = 0, s2 = 0;
      for (let j = 0; j < nTest; j++) { const i = rb.int(nTest); s1 += T.linear[i] - T.cautious[i]; s2 += T.linear[i] - T.none[i]; }
      dCaut.push(s1 / nTest); dNone.push(s2 / nTest);
    }
    const ci = xs => [S.quantile(xs, 0.025), S.quantile(xs, 0.975)];
    const dots = xs => Array.from({ length: 40 }, (_, i) => S.quantile(xs, (i + 0.5) / 40));
    const boot = {
      caut: { est: V.linear - V.cautious, ci: ci(dCaut), dots: dots(dCaut), truth: Vtrue.linear - Vtrue.cautious },
      none: { est: V.linear - V.none, ci: ci(dNone), dots: dots(dNone), truth: Vtrue.linear - Vtrue.none },
    };

    // per-unit intervals
    const cis = test.X.map(unitCI).filter(u => u);
    const unit = { rec: cis.length, cover: cis.filter(u => u.lo <= 0).length };
    unit.share = unit.cover / unit.rec;
    const coverTrue = test.X.map((x, i) => ({ u: unitCI(x), x })).filter(o => o.u && o.u.lo <= 0).map(o => tau(o.u.k, o.x));
    unit.truePos = coverTrue.filter(v => v > 0).length / coverTrue.length;
    unit.trueMean = S.mean(coverTrue);

    // transfer: appointment reminders, three arms (counts chosen by hand)
    const clinic = { n: 2000, nNew: 400, p: { none: 0.3, text: 0.6, call: 0.1 }, calledNew: 40, attCalledNew: 30, textedOld: 960, attTextedOld: 864 };
    clinic.value = (clinic.attCalledNew / clinic.p.call + clinic.attTextedOld / clinic.p.text) / clinic.n;
    clinic.naive = (clinic.attCalledNew + clinic.attTextedOld) / (clinic.calledNew + clinic.textedOld);

    return {
      toy, arms, P, nTrain, nTest, V, Vtrain, Vtrue, ex, allDel, boot, unit, clinic,
      bestSingle: ['none', 'discount', 'delivery'].reduce((a, b) => (V[a] >= V[b] ? a : b)),
    };
  },

  claims: [
    // hook arithmetic
    c => c.toy.truth === 20 && c.toy.mEng === 100 && c.toy.mOth === 400,
    c => Math.abs(c.toy.naive - 14) < 1e-9 && Math.abs(c.toy.weighted - 20) < 1e-9,
    c => Math.abs(c.toy.at(0.5).naive - c.toy.truth) < 1e-9,                          // equal probabilities: plain average works
    c => [0.1, 0.3, 0.7, 0.9].every(p => Math.abs(c.toy.at(p).weighted - c.toy.truth) < 1e-9),   // weighting works for any design
    // the main simulation
    c => Math.abs(c.ex.value - c.V.linear) < 0.01,       // hand calculation (rounded sums) = metric
    c => c.ex[0].rec > 500 && c.ex[1].rec > 500 && c.ex[2].rec > 500,                    // each arm is recommended to many
    c => c.bestSingle === 'none' && c.V.linear > c.V.none + 0.8,
    c => Math.abs(c.V.linear - c.Vtrue.linear) < 0.35 && Math.abs(c.V.none - c.Vtrue.none) < 0.35,
    c => Math.abs(c.allDel.value - c.V.delivery) < 0.01,
    c => c.allDel.value < c.V.none,                                                    // free delivery for all is worse than no email
    // train vs test
    c => c.Vtrain.knn > c.Vtrain.linear && c.V.linear > c.V.knn,                        // ranking flips
    c => c.Vtrain.knn - c.V.knn > c.Vtrain.linear - c.V.linear,                         // the flexible model drops more
    c => c.V.knn > c.V.none && c.Vtrue.linear > c.Vtrue.knn,
    // intervals for differences
    c => c.boot.caut.ci[0] < -0.05 && c.boot.caut.ci[1] > 0.05 && c.boot.caut.truth > 0.05,   // the test set cannot separate them, though a difference exists
    c => c.boot.none.ci[0] > 0.5,
    // per-unit intervals
    c => c.unit.share > 0.2 && c.unit.share < 0.35,
    c => c.V.cautious < c.V.linear && c.Vtrue.cautious < c.Vtrue.linear,                 // dropping them does not help here
    c => c.unit.truePos > 0.9 && c.unit.trueMean > 0 && c.unit.trueMean < 1,
    // transfer
    c => Math.abs(c.clinic.value - 0.87) < 1e-9 && Math.abs(c.clinic.naive - 0.894) < 1e-9,
    c => c.clinic.calledNew === c.clinic.nNew * c.clinic.p.call && c.clinic.textedOld === (c.clinic.n - c.clinic.nNew) * c.clinic.p.text,
  ],

  steps: [
    {
      kind: 'predict', phase: 'hook',
      title: 'Score a rule from an experiment',
      body: c => md`
A shop ran an experiment on ${c.toy.n.toLocaleString('en')} customers: each was emailed with probability ${fmt(c.toy.pEmail, 1)}, by a coin flip. Emails are costly, so few were sent. Half the customers are engaged. The figures below are stylised, chosen to keep the arithmetic easy:

- engaged: average spend ${c.toy.engEmail} if emailed, ${c.toy.engNot} if not;
- the others: ${c.toy.othEmail} if emailed, ${c.toy.othNot} if not.

The rule to score: **email the engaged, leave the others alone**. In the experiment, the customers who happened to get what the rule recommends are the ${c.toy.mEng} engaged customers who were emailed and the ${c.toy.mOth} others who were not.

What is the plain average spend of those ${c.toy.mEng + c.toy.mOth} customers?`,
      options: c => [
        { text: `${fmt(c.toy.naive, 0)}`, correct: true, why: md`$(${c.toy.mEng} \times ${c.toy.engEmail} + ${c.toy.mOth} \times ${c.toy.othNot}) / ${c.toy.mEng + c.toy.mOth}$.` },
        { text: `${fmt(c.toy.truth, 0)}`, why: md`That is what the rule would earn per customer. The plain average differs, because the two groups are not in the matched set in their true proportions.` },
        { text: `${c.toy.engEmail}`, why: md`That is the spend of the engaged customers who were emailed, only ${c.toy.mEng} of the ${c.toy.mEng + c.toy.mOth} matched customers.` },
      ],
      reveal: c => md`
The matched customers average **${fmt(c.toy.naive, 0)}**. But following the rule would give every engaged customer an email (spend ${c.toy.engEmail}) and every other customer none (spend ${c.toy.othNot}), so it earns ${fmt(c.toy.truth, 0)} per customer.

The plain average is too low because only ${pct(c.toy.pEmail, 0)} of the engaged were emailed and so matched, against ${pct(1 - c.toy.pEmail, 0)} of the others: the matched set is mostly the low spenders.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'When does the plain average work?',
      body: c => md`
The same shop and the same rule (email the engaged half, leave the others). The slider changes the **experiment**: the probability with which each customer was emailed. The rule's true value, ${fmt(c.toy.truth, 0)} per customer, does not depend on it.

The solid curve is the plain average over matched customers. The dashed curve divides each matched customer's spend by the probability of the arm they were in, then averages over **all** ${c.toy.n.toLocaleString('en')} customers.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          controls: [{ id: 'p', label: 'probability of an email in the experiment', min: 0.1, max: 0.9, step: 0.05, value: 0.2 }],
          height: 290,
          view: s => {
            const r = c.toy.at(s.p);
            return {
              x: [0.1, 0.9], y: [8, 32], xLabel: 'probability of an email in the experiment', yLabel: 'estimated value of the rule',
              curves: [
                { fn: p => c.toy.at(p).naive, color: 0, label: 'plain average of matched' },
                { fn: p => c.toy.at(p).weighted, color: 1, dash: true, label: 'weighted by 1 / P(arm)' },
              ],
              points: [{ xs: [s.p, s.p], ys: [r.naive, r.weighted], color: 0, r: 5 }],
              vlines: [{ x: s.p, dash: true }],
              readout: md`Emailed with probability **${fmt(s.p, 2)}**: ${num(r.mEng)} engaged and ${num(r.mOth)} other customers matched. Plain average **${num(r.naive, 1)}**, weighted **${num(r.weighted, 1)}**, true value ${c.toy.truth}.`,
              out: { naive: r.naive },
            };
          },
        },
      }),
      goal: 'Find the experiment design in which the plain average of matched customers equals the true value.',
      done: (c, w) => Math.abs(w.naive - c.toy.truth) < 0.5,
      solution: () => ({ p: 0.5 }),
      feedback: {
        right: c => md`
At probability ${fmt(0.5, 1)} the two groups are matched at the same rate, so the matched set has them in their true proportions and the plain average is right. At any other design it is pulled towards the group that is matched more often.

The weighted estimate is ${fmt(c.toy.truth, 0)} at every design: dividing by the arm's probability scales each matched group back up to the size it has in the whole population.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'The expected response',
      body: md`
A **targeting rule** $\pi$ (also called a policy) assigns each unit one arm: $\pi(x)$ is the arm recommended for a unit with features $x$. Its **value** is the average outcome if every unit got its recommended arm.

In a randomised test set where unit $i$ got arm $T_i$ with known probability $P(T_i)$, the **expected response** metric (Zhao and colleagues, 2017) estimates it:

$$\hat V(\pi) = \frac{1}{N} \sum_{i=1}^{N} \qa{\mathbf{1}[T_i = \pi(x_i)]} \, \frac{Y_i}{\qb{P(T_i)}}$$

The [[a:indicator]] keeps only units whose actual arm matches the recommendation; the others contribute zero. Dividing by [[b:the arm's probability]] is inverse probability weighting: each matched unit stands for $1/P$ units like it. The sum is divided by all $N$ units, not by the matched ones.

The estimate is unbiased when the $P(T_i)$ are the true assignment probabilities, as in a randomised experiment, and it becomes noisy when some are small. Unlike the normalised weighting estimator, it divides by $N$ rather than by the sum of the weights.`,
    },
    {
      kind: 'read', phase: 'name',
      title: 'Rules with several arms',
      body: c => md`
With $k$ arms, a model of effects (for example a T-learner with one outcome model per arm) predicts each unit's outcome under every arm, and the rule picks the arm with the highest prediction. When the outcome already includes the cost of the offer, "no email" wins wherever no offer is predicted to pay for itself.

The expected response handles any number of arms and a continuous or binary outcome with the same formula. That is why Molak uses it to compare models on a three-arm email experiment.

The uplift curve and uplift by decile (from the lesson on causal trees and uplift) rank units for **one** treatment against control. Their area summaries are known as the **Qini coefficient** and the **area under the uplift curve (AUUC)**, both designed for a binary treatment and a binary outcome. They judge a ranking. The expected response judges a finished rule: one number, in the outcome's units, that you can compare with "email nobody".`,
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example: a three-arm rule',
      body: c => md`
A simulated shop randomised ${c.nTest.toLocaleString('en')} test customers to **${c.arms[0]}** (probability ${fmt(c.P[0], 2)}), **${c.arms[1]}** (${fmt(c.P[1], 2)}) or **${c.arms[2]}** (${fmt(c.P[2], 2)}). The outcome is net revenue over the next month, after the cost of the offer. A linear outcome model per arm, fitted on ${c.nTrain} other customers, recommends for each test customer the arm with the highest predicted revenue. Estimate the rule's value.`,
      lines: [
        c => md`The rule recommends ${c.arms[0]} to ${c.ex[0].rec}, the ${c.arms[1]} to ${c.ex[1].rec} and ${c.arms[2]} to ${c.ex[2].rec} customers.`,
        c => md`Keep the matched customers: ${c.ex[0].m} got ${c.arms[0]} as recommended (revenue summed: ${c.ex[0].sum}), ${c.ex[1].m} got the ${c.arms[1]} (${c.ex[1].sum}), ${c.ex[2].m} got ${c.arms[2]} (${c.ex[2].sum}).`,
        c => md`Divide each sum by its arm's probability: $${c.ex[0].sum}/${fmt(c.P[0], 2)} = ${fmt(c.ex[0].w, 0)}$, $${c.ex[1].sum}/${fmt(c.P[1], 2)} = ${fmt(c.ex[1].w, 0)}$, $${c.ex[2].sum}/${fmt(c.P[2], 2)} = ${fmt(c.ex[2].w, 0)}$.`,
        c => md`Add and divide by all ${c.nTest.toLocaleString('en')} customers: $\hat V = ${fmt(c.ex[0].w + c.ex[1].w + c.ex[2].w, 0)} / ${c.nTest} = ${fmt(c.ex.value, 2)}$ per customer.`,
        c => md`Compare: sending nobody an email scores ${fmt(c.V.none, 2)} on the same test set. In the simulation the true values are ${fmt(c.Vtrue.linear, 2)} and ${fmt(c.Vtrue.none, 2)}.`,
      ],
      ask: c => md`Why is the discount code sum divided by ${fmt(c.P[1], 2)} but the no-email sum by ${fmt(c.P[0], 2)}?`,
      options: [
        { text: 'A customer recommended a discount was matched only if the coin gave them one, which happened a quarter of the time, so each matched one stands for four such customers; for no email it is two', correct: true, why: md`The weight undoes the chance of being matched, which differs between arms. Without it the no-email customers, matched twice as often, would dominate the estimate.` },
        { text: 'The discount is worth less per customer, so its revenue is scaled up to compensate', misconception: 'slip', why: md`The weight depends only on the design of the experiment, not on how well an offer works.` },
        { text: 'It makes no difference: the matched customers can simply be averaged', misconception: 'matched-average-is-value', why: c => md`The plain average of the matched customers here is ${fmt(c.ex.naive, 2)}, not ${fmt(c.ex.value, 2)}. With unequal arm probabilities, the matched set does not have the recommended groups in their true proportions.` },
      ],
    },
    {
      kind: 'numeric', phase: 'practice', id: 'value-all-delivery', support: true,
      title: 'A baseline rule',
      body: c => md`
A randomised test set has ${c.nTest.toLocaleString('en')} customers. Each got no email with probability ${fmt(c.P[0], 2)}, a discount code with ${fmt(c.P[1], 2)} and free delivery with ${fmt(c.P[2], 2)}. The outcome is net revenue after the cost of the offer.

Score the rule "give **everyone** free delivery". The customers who got free delivery are the matched ones: there are ${c.allDel.m}, and their net revenue sums to ${c.allDel.sum}.

Use $\hat V(\pi) = \frac{1}{N} \sum_i \mathbf{1}[T_i = \pi(x_i)] \, Y_i / P(T_i)$. What is the rule's value per customer?`,
      answer: c => ({ value: c.allDel.value, tol: 0.01 }),
      digits: 2,
      hints: [md`Only one arm is ever recommended, so there is one sum and one probability.`, c => md`Divide ${c.allDel.sum} by ${fmt(c.P[2], 2)}, then by ${c.nTest}.`],
      feedback: {
        right: c => md`$${c.allDel.sum} / ${fmt(c.P[2], 2)} / ${c.nTest} = ${fmt(c.allDel.value, 2)}$. For a single-arm rule the metric is close to the mean revenue in that arm. It is below the ${fmt(c.V.none, 2)} of emailing nobody: free delivery for all costs more than it brings.`,
        wrong: c => md`Matched sum divided by the arm's probability, divided by all customers: $${c.allDel.sum} / ${fmt(c.P[2], 2)} / ${c.nTest}$.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'train-vs-test-value',
      title: 'Which value to believe',
      body: c => md`
Two models of the same three-arm email experiment were fitted on ${c.nTrain} customers: a linear outcome model per arm, and a flexible one (each prediction is the mean of the 3 nearest customers in that arm). Each model's rule sends every customer the offer with the highest predicted net revenue. Expected response per customer:

- on the ${c.nTrain} **training** customers: linear ${fmt(c.Vtrain.linear, 2)}, flexible ${fmt(c.Vtrain.knn, 2)};
- on ${c.nTest.toLocaleString('en')} randomised **test** customers: linear ${fmt(c.V.linear, 2)}, flexible ${fmt(c.V.knn, 2)}.

Emailing nobody scores ${fmt(c.V.none, 2)} on the test set. How should these be read?`,
      options: [
        { text: 'Judge the rules on the test set. Training values are inflated, most for the flexible model, whose recommendations were fitted to the noise of those same customers', correct: true, why: c => md`A training customer with a lucky high revenue in some arm pulls its neighbours' prediction for that arm up, and is then recommended that arm and matched. On fresh customers that luck is gone. In the simulation the true values are ${fmt(c.Vtrue.linear, 2)} (linear) and ${fmt(c.Vtrue.knn, 2)} (flexible).` },
        { text: 'Prefer the flexible rule: it has the highest value', misconception: 'train-value-is-value', why: md`Its highest value is on the data it was fitted to. A rule earns money on customers it has not seen, and there it scores lower than the linear one.` },
        { text: 'Both values fell, so both models are useless', why: c => md`Both still beat emailing nobody on the test set (${fmt(c.V.linear, 2)} and ${fmt(c.V.knn, 2)} against ${fmt(c.V.none, 2)}). A drop from training to test is expected; the test value is the one that counts.` },
      ],
      hints: [md`Which customers did each model's recommendations get to see before they were scored?`],
    },
    {
      kind: 'choice', phase: 'practice', id: 'unit-interval-covers-zero',
      title: 'Intervals for single customers',
      body: c => md`
The linear models also give each customer a 95% confidence interval for the effect of the offer recommended to them, against no email. Of the ${c.unit.rec.toLocaleString('en')} test customers recommended an offer, ${c.unit.cover} (${pct(c.unit.share, 0)}) have an interval that includes zero.

A colleague says: "For those ${c.unit.cover} customers the offer does nothing. Send them no email." What does an interval that includes zero tell you about a customer like that?`,
      options: [
        { text: 'The data are compatible with no effect, or a negative one, for customers like this: the recommendation is weakly supported. Whether dropping it helps is checked by scoring the cautious rule on test data', correct: true, why: c => md`The **cautious rule** (no email wherever the interval includes zero) scores ${fmt(c.V.cautious, 2)} on the test set, against ${fmt(c.V.linear, 2)} for the original rule. In the simulation ${pct(c.unit.truePos, 0)} of those customers truly gain from their offer, on average by ${fmt(c.unit.trueMean, 2)}, so dropping them gives a little away. With a weaker model or a costlier offer it could go the other way.` },
        { text: 'The offer has no effect for these customers', misconception: 'nonsig-means-no-effect', why: md`An interval that includes zero also includes positive effects. It says the data cannot pin the effect down, not that it is zero.` },
        { text: 'Each interval has a 95% probability of containing that customer\'s effect, and zero is inside, so these customers are probably unaffected', misconception: 'ci-prob-this-interval', why: md`The 95% is a property of the procedure across repeated samples, and the interval is for the average effect among customers with these features, not a fact about one person.` },
      ],
      hints: [md`What values does an interval from, say, -0.3 to 1.2 include besides zero?`],
    },
    {
      kind: 'choice', phase: 'practice', id: 'paired-bootstrap-difference',
      title: 'Is one rule really better?',
      body: c => md`
On ${c.nTest.toLocaleString('en')} randomised test customers, a targeting rule built on linear models scores ${fmt(c.boot.caut.est, 2)} more net revenue per customer than its **cautious** version (which sends no email wherever a customer's effect interval includes zero), and ${fmt(c.boot.none.est, 2)} more than emailing nobody.

To see how much these differences could vary, the test customers were resampled with replacement 1,000 times (a **bootstrap**) and both differences recomputed each time. The figure shows each set of differences as 40 equally likely values. The 95% bootstrap intervals are ${fmt(c.boot.caut.ci[0], 2)} to ${fmt(c.boot.caut.ci[1], 2)} against the cautious rule, and ${fmt(c.boot.none.ci[0], 2)} to ${fmt(c.boot.none.ci[1], 2)} against emailing nobody.

What do they say?`,
      widget: c => ({
        type: 'fnplot',
        params: {
          height: 260, grid: false,
          view: () => ({
            x: [-0.5, 2], y: [0, 2], xLabel: 'linear rule minus the other rule (net revenue per customer)',
            yCats: ['vs cautious rule', 'vs no email'],
            dotplots: [{ values: c.boot.caut.dots, base: 0, height: 0.9, color: 0, bins: 40 }, { values: c.boot.none.dots, base: 1, height: 0.9, color: 1, bins: 40 }],
            vlines: [{ x: 0, label: 'no difference', dash: true }],
          }),
        },
      }),
      options: [
        { text: 'The linear rule clearly beats emailing nobody; this test set cannot tell whether it beats its cautious version', correct: true, why: c => md`The first interval sits well above zero. The second reaches below zero, so a difference of zero, or a small one in either direction, is compatible with these data. Here the simulation knows the truth: the original rule is better by ${fmt(c.boot.caut.truth, 2)}, which a larger test set could confirm.` },
        { text: 'The rule and its cautious version are equally good', misconception: 'nonsig-means-no-effect', why: c => md`An interval that includes zero does not show the difference is zero; it also includes differences up to ${fmt(c.boot.caut.ci[1], 2)}. In this simulation the true difference is ${fmt(c.boot.caut.truth, 2)}.` },
        { text: c => `There is a 95% probability that the true difference from the cautious rule lies between ${fmt(c.boot.caut.ci[0], 2)} and ${fmt(c.boot.caut.ci[1], 2)}`, misconception: 'ci-prob-this-interval', why: md`The 95% describes the procedure: intervals built this way cover the true difference in about 95% of test sets. It is not a probability for this one interval.` },
        { text: c => `The original rule is better by ${fmt(c.boot.caut.est, 2)}; that settles the choice`, misconception: 'point-estimate-settles-it', why: md`That is one test set's estimate. The bootstrap shows how much it would move with another sample of customers, and here that includes zero.` },
      ],
      hints: [md`For each lane, ask whether zero is inside the spread of the dots.`],
    },
    {
      kind: 'numeric', phase: 'transfer', id: 'clinic-three-reminders',
      title: 'Reminders at a clinic',
      body: c => md`
A clinic randomised ${c.clinic.n.toLocaleString('en')} patients to no reminder (probability ${fmt(c.clinic.p.none, 1)}), a text message (${fmt(c.clinic.p.text, 1)}) or a phone call (${fmt(c.clinic.p.call, 1)}). The outcome is whether the patient attended (1) or not (0).

Proposed rule: **call new patients, text everyone else**. Of the ${c.clinic.nNew} new patients, ${c.clinic.calledNew} happened to be called, and ${c.clinic.attCalledNew} of them attended. Of the ${c.clinic.n - c.clinic.nNew} other patients, ${c.clinic.textedOld} happened to be texted, and ${c.clinic.attTextedOld} of them attended.

Estimate the attendance rate if the clinic followed the rule for all patients.`,
      answer: c => ({ value: c.clinic.value, tol: 0.005 }),
      digits: 3,
      hints: [md`Each matched group's attendances, divided by that arm's probability, then everything divided by all patients.`],
      feedback: {
        right: c => md`$(${c.clinic.attCalledNew} / ${fmt(c.clinic.p.call, 1)} + ${c.clinic.attTextedOld} / ${fmt(c.clinic.p.text, 1)}) / ${c.clinic.n} = ${fmt(c.clinic.value, 2)}$. With a 0/1 outcome the value is a rate. The plain matched rate, $${c.clinic.attCalledNew + c.clinic.attTextedOld} / ${c.clinic.calledNew + c.clinic.textedOld} = ${fmt(c.clinic.naive, 3)}$, is too high: calls are rare, so the new patients are under-represented among the matched.`,
        wrong: c => md`Weight each group: $${c.clinic.attCalledNew} / ${fmt(c.clinic.p.call, 1)}$ and $${c.clinic.attTextedOld} / ${fmt(c.clinic.p.text, 1)}$, add, and divide by ${c.clinic.n}, not by the ${c.clinic.calledNew + c.clinic.textedOld} matched patients.`,
      },
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-policy-value',
      title: 'From memory',
      body: md`Without looking back: how do you estimate what a targeting rule with several arms would earn, from a randomised experiment? Why must the data be held out, and what do intervals add, both for the difference between two rules and for a single unit's recommendation?`,
      model: md`
The rule recommends one arm per unit. In a randomised test set, keep the units whose actual arm matches the recommendation, divide each one's outcome by the probability of the arm it got, add these up and divide by all units: this is the expected response. Without the weights the matched units are not in their true proportions.

The data must not have been used to fit the model, or the rule's value is inflated by noise it was fitted to, most for flexible models.

A bootstrap interval for the difference between two rules shows whether the test set can tell them apart. A unit whose effect interval includes zero has a weakly supported recommendation; it does not show the effect is zero, and whether dropping such units helps is itself checked on test data.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: c => md`
- A **targeting rule** gives each unit one arm. Its **value** is the average outcome if everyone followed it.
- The **expected response** estimates it from randomised held-out data: matched units only, each outcome divided by its arm's probability, summed and divided by all units. It works for any number of arms and for continuous or binary outcomes. Here the linear rule scored ${fmt(c.V.linear, 2)} against ${fmt(c.V.none, 2)} for emailing nobody.
- The plain average of matched units is right only when every recommended arm had the same probability.
- Training-set values flatter flexible models. Bootstrap intervals show when two rules cannot be told apart; a unit's interval covering zero means weak support, not no effect.
- Qini and AUUC summarise uplift curves for one binary treatment; they rank, the expected response scores a rule.

Next: deep learning models for treatment effects.`,
    },
  ],
};
