import { md, fmt, pct } from '../../../app/runtime/md.js';

export default {
  id: 'c21-trees-uplift',
  title: 'Causal trees and uplift evaluation',
  track: 'causal',
  minutes: 14,
  question: 'A campaign helps some customers, does nothing for others and puts some off. How do you find out who is who, and how do you check the answer when no individual effect is ever observed?',
  summary: 'Tell uplift from response rate, explain how a causal tree splits on effect differences and why its leaf effects need held-out data, and judge a model of individual effects with uplift by decile and an uplift curve.',
  prereqs: ['c20-double-ml', 'c17-meta-learners'],
  sources: [
    { book: 'molak', chapter: 10 },
    { book: 'molak', chapter: 9 },
    { note: '10 - Advanced Estimators, Experiments, and Evaluations' },
  ],
  misconceptions: {
    'response-is-uplift': 'Ranking units by how likely the outcome is, instead of by how much the treatment changes it',
    'reuse-finds-subgroups': 'Trusting subgroup effects estimated on the same data that chose the subgroups',
    'more-treatment-more-gain': 'Assuming that treating more units can only add to the total gain',
  },

  setup({ E }) {
    const S = E.summary, C = E.causal;

    // ---- four response types in a shop of 200 customers (a stylised picture, counts chosen by hand) ----
    const types = { pers: 40, sure: 50, dnd: 20, lost: 90 };
    const total = types.pers + types.sure + types.dnd + types.lost;
    // group order in the figure: 0 persuadables, 1 sure things, 2 do-not-disturbs, 3 lost causes
    const policies = {
      'nobody': [],
      'everyone': [0, 1, 2, 3],
      'those who buy without an email': [1, 2],
      'those who buy when emailed': [0, 1],
      'persuadables only': [0],
    };
    const sizes = [types.pers, types.sure, types.dnd, types.lost];
    const policy = name => {
      const g = policies[name], emails = S.sum(g.map(k => sizes[k]));
      const purchases = types.sure + (g.includes(0) ? types.pers : 0) + (g.includes(2) ? 0 : types.dnd);
      return { groups: g, emails, purchases, extra: purchases - (types.sure + types.dnd) };
    };
    const base = policy('nobody').purchases, buyers = policy('those who buy without an email'), responders = policy('those who buy when emailed');

    const names = ['engagement', 'past spend', 'tenure'];
    // A randomised email campaign. The effect of the email depends on engagement only;
    // past spend predicts the outcome strongly but does not change the effect.
    const world = (n, seed, het = true) => {
      const r = new E.RNG(seed), d = { x1: [], x2: [], x3: [], t: [], y: [], tau: [] };
      for (let i = 0; i < n; i++) {
        const a = r.normal(0, 1), b = r.normal(0, 1), g = r.normal(0, 1), t = r.bernoulli(0.5) ? 1 : 0, tau = het ? 0.5 + 1.5 * a : 0.5;
        d.x1.push(a); d.x2.push(b); d.x3.push(g); d.t.push(t); d.tau.push(tau); d.y.push(2 * b + tau * t + r.normal(0, 1));
      }
      d.X = [d.x1, d.x2, d.x3];
      return d;
    };
    const eff = (d, ids) => S.mean(ids.filter(i => d.t[i] === 1).map(i => d.y[i])) - S.mean(ids.filter(i => d.t[i] === 0).map(i => d.y[i]));
    const all = n => Array.from({ length: n }, (_, i) => i);

    // ---- the campaign world ----
    const N = 2000, camp = world(N, 'c21-campaign'), ids = all(N);
    const ate = eff(camp, ids), trueAte = S.mean(camp.tau);
    // An ordinary regression stump: the split that best predicts the outcome.
    let stump = null;
    camp.X.forEach((col, j) => {
      const vals = col.slice().sort((a, b) => a - b);
      for (let q = 1; q < 10; q++) {
        const cut = vals[Math.floor((q / 10) * N)], L = ids.filter(i => col[i] <= cut), R = ids.filter(i => col[i] > cut);
        const gain = (L.length * R.length) / N * (S.mean(L.map(i => camp.y[i])) - S.mean(R.map(i => camp.y[i]))) ** 2;
        if (!stump || gain > stump.gain) stump = { gain, j, cut, effL: eff(camp, L), effR: eff(camp, R) };
      }
    });
    stump.feature = names[stump.j];
    // The causal tree, honest version. The engine splits on the first half of a seeded permutation and estimates on the second.
    const tree = C.causalTree(camp.t, camp.y, camp.X, { depth: 1, honest: true, names }).tree;
    const fi = names.indexOf(tree.feature);
    const held = new E.RNG(1).permutation(N).slice(Math.floor(N / 2));
    const hi = held.filter(i => camp.X[fi][i] > tree.cut), lo = held.filter(i => camp.X[fi][i] <= tree.cut);
    const means = g => ({ t: S.round(S.mean(g.filter(i => camp.t[i] === 1).map(i => camp.y[i])), 2), c: S.round(S.mean(g.filter(i => camp.t[i] === 0).map(i => camp.y[i])), 2) });
    const mHi = means(hi), mLo = means(lo);
    const leaf = {
      cut: tree.cut, nHeld: held.length, nHi: hi.length, nLo: lo.length, hiT: mHi.t, hiC: mHi.c, loT: mLo.t, loC: mLo.c,
      hiEst: mHi.t - mHi.c, loEst: mLo.t - mLo.c, engineHi: tree.right.effect, engineLo: tree.left.effect,
      trueHi: S.mean(hi.map(i => camp.tau[i])), trueLo: S.mean(lo.map(i => camp.tau[i])),
    };

    // ---- a world with the same effect for everyone: does a tree find heterogeneity anyway? ----
    const nNull = 400, nRep = 40, gapsReuse = [], gapsHonest = [];
    for (let s = 0; s < nRep; s++) {
      const w = world(nNull, `c21-null-${s}`, false);
      const a = C.causalTree(w.t, w.y, w.X, { depth: 1, honest: false }).tree;
      gapsReuse.push(Math.abs(a.left.effect - a.right.effect));
      const h = C.causalTree(w.t, w.y, w.X, { depth: 1, honest: true }).tree;
      const build = new E.RNG(1).permutation(nNull).slice(0, nNull / 2);       // the half the engine used to choose the split
      const claimed = eff(w, build.filter(i => w.X[h.feature][i] <= h.cut)) - eff(w, build.filter(i => w.X[h.feature][i] > h.cut));
      gapsHonest.push((h.left.effect - h.right.effect) * Math.sign(claimed));
    }
    const gaps = { reuse: gapsReuse, honest: gapsHonest };
    const gapMean = { reuse: S.mean(gapsReuse), honest: S.mean(gapsHonest) };
    const gapSe = { reuse: S.sd(gapsReuse) / Math.sqrt(nRep), honest: S.sd(gapsHonest) / Math.sqrt(nRep) };

    // ---- uplift evaluation on a held-out test set ----
    const train = world(1000, 'c21-train'), nTest = 2000, test = world(nTest, 'c21-evaluation'), tid = all(nTest);
    const tl = C.tLearner(train.t, train.y, train.X);
    const rows = tid.map(i => test.X.map(col => col[i]));
    const rr = new E.RNG('c21-random');
    const scores = { 'causal model': rows.map(tl.predict), 'predicted spend': rows.map(tl.m0), 'random': tid.map(() => rr.uniform()) };
    const points = 20, curves = {}, area = {}, trueGain = {};
    const end = C.upliftCurve(scores.random, test.t, test.y, 1)[1].gain;
    for (const k of Object.keys(scores)) {
      curves[k] = C.upliftCurve(scores[k], test.t, test.y, points);
      area[k] = S.mean(curves[k].map(p => p.gain - p.frac * end));
      const order = tid.slice().sort((a, b) => scores[k][b] - scores[k][a]);
      trueGain[k] = curves[k].map(p => S.sum(order.slice(0, Math.round(p.frac * nTest)).map(i => test.tau[i])));
    }
    const randAreas = [];
    for (let s = 0; s < 30; s++) { const r2 = new E.RNG(`c21-rand-${s}`), cv = C.upliftCurve(tid.map(() => r2.uniform()), test.t, test.y, points); randAreas.push(S.mean(cv.map(p => p.gain - p.frac * end))); }
    const model = curves['causal model'], best = model[S.argmax(model.map(p => p.gain))];
    const order = tid.slice().sort((a, b) => scores['causal model'][b] - scores['causal model'][a]);
    const dec = (from, to) => { const g = order.slice(from, to), yt = g.filter(i => test.t[i] === 1).map(i => test.y[i]), yc = g.filter(i => test.t[i] === 0).map(i => test.y[i]); return { t: S.round(S.mean(yt), 2), c: S.round(S.mean(yc), 2), n: g.length }; };
    const top = dec(0, nTest / 10), bottom = dec(nTest - nTest / 10, nTest);
    top.uplift = top.t - top.c; bottom.uplift = bottom.t - bottom.c;
    // One point of the curve by hand: the top 30%.
    const cutFrac = 0.3, part = dec(0, Math.round(cutFrac * nTest));
    part.gain = (part.t - part.c) * part.n; part.curve = model[Math.round(cutFrac * points)].gain;

    // ---- transfer: reminder calls at a clinic (pilot percentages chosen by hand) ----
    const clinic = { calls: 100, A: { called: 90, not: 86 }, B: { called: 55, not: 35 } };
    clinic.extraA = clinic.calls * (clinic.A.called - clinic.A.not) / 100;
    clinic.extraB = clinic.calls * (clinic.B.called - clinic.B.not) / 100;

    return {
      types, total, policies, policy, base, buyers, responders,
      names, N, ate, trueAte, stump, tree, leaf, nNull, nRep, gaps, gapMean, gapSe, gapMinReuse: Math.min(...gapsReuse),
      nTest, curves, area, trueGain, end, best, top, bottom, part, cutFrac, points, clinic,
      randAreaMean: S.mean(randAreas), randAreaSd: S.sd(randAreas),
      spendCor: S.cor(scores['predicted spend'], test.y), shareHarmed: test.tau.filter(v => v < 0).length / nTest,
      trueAtBest: trueGain['causal model'][Math.round(best.frac * points)], trueAtAll: S.sum(test.tau),
    };
  },

  claims: [
    c => c.total === 200 && c.base === 70,
    c => c.buyers.extra === -20 && c.buyers.emails === 70,                       // emailing the likely buyers loses sales
    c => c.responders.extra === 40 && c.responders.emails === 90,
    c => c.policy('persuadables only').extra === 40 && c.policy('persuadables only').emails === 40,
    c => c.policy('everyone').extra === 20,
    c => Object.keys(c.policies).every(k => c.policy(k).extra < 40 || c.policy(k).emails >= 40),   // nothing beats persuadables only
    c => Math.abs(c.ate - c.trueAte) < 0.25 && c.trueAte > 0.3,
    c => c.stump.feature === 'past spend',                                      // an outcome tree splits on the outcome predictor
    c => Math.abs(c.stump.effL - c.stump.effR) < 0.5,                           // and finds no effect difference there
    c => c.tree.feature === 'engagement',                                       // the causal tree splits on the effect modifier
    c => Math.abs(c.leaf.hiEst - c.leaf.engineHi) < 0.011 && Math.abs(c.leaf.loEst - c.leaf.engineLo) < 0.011,   // the hand calculation is the engine's leaf effect
    c => Math.abs(c.leaf.hiEst - c.leaf.trueHi) < 0.3 && Math.abs(c.leaf.loEst - c.leaf.trueLo) < 0.4,
    c => c.leaf.trueHi - c.leaf.trueLo > 1.5 && c.leaf.nHeld === 1000,
    c => c.gapMean.reuse > 0.7 && c.gapMinReuse > 0.2,                          // reuse finds a gap in every dataset although none exists
    c => Math.abs(c.gapMean.honest) < 2.5 * c.gapSe.honest && Math.abs(c.gapMean.honest) < 0.3,   // honest gaps are centred on zero
    c => c.area['causal model'] > c.randAreaMean + 4 * c.randAreaSd,            // the causal model beats random orderings
    c => Math.abs(c.area['predicted spend'] - c.randAreaMean) < 2 * c.randAreaSd,   // ranking by predicted spend does not
    c => Math.abs(c.randAreaMean) < c.randAreaSd,                               // random orderings average to the diagonal
    c => c.spendCor > 0.7,
    c => c.best.frac >= 0.4 && c.best.frac <= 0.85 && c.best.gain > 1.25 * c.end,
    c => c.trueAtBest > 1.25 * c.trueAtAll,                                     // true in the simulation as well, not only in the estimate
    c => c.top.uplift > 1.5 && c.bottom.uplift < -0.5,
    c => c.part.n === 600 && Math.abs(c.part.gain - c.part.curve) < 6.1 && c.part.gain > c.end,
    c => c.shareHarmed > 0.3 && c.shareHarmed < 0.45,
    c => Math.abs(c.clinic.extraA - 4) < 1e-9 && Math.abs(c.clinic.extraB - 20) < 1e-9,
  ],

  steps: [
    {
      kind: 'read', phase: 'hook',
      title: 'Four kinds of customer',
      body: c => md`
A shop can send a promotional email. For any one customer there are four possibilities, depending on what they would do **with** and **without** the email:

- **Persuadable**: buys only if emailed.
- **Sure thing**: buys either way.
- **Lost cause**: buys neither way.
- **Do-not-disturb**: buys only if *not* emailed. The email puts them off.

Picture a shop with ${c.total} customers: ${c.types.pers} persuadables, ${c.types.sure} sure things, ${c.types.lost} lost causes and ${c.types.dnd} do-not-disturbs. This is a stylised picture: real customers are not this clear-cut, and nobody's type is ever observed, because no customer is seen both with and without the email.

With no emails at all, the ${c.types.sure} sure things and the ${c.types.dnd} do-not-disturbs buy: **${c.base} purchases**.`,
    },
    {
      kind: 'predict', phase: 'hook',
      title: 'Email the likely buyers?',
      body: c => md`
A shop has ${c.total} customers: ${c.types.pers} buy only if emailed, ${c.types.sure} buy either way, ${c.types.lost} never buy, and ${c.types.dnd} buy only if **not** emailed. With no emails there are ${c.base} purchases.

A colleague proposes: "Email the customers who are most likely to buy." The customers who buy without any email are the ${c.types.sure} sure things and the ${c.types.dnd} do-not-disturbs. Email exactly those ${c.buyers.emails}.

What happens to the number of purchases?`,
      options: [
        { text: c => `It falls from ${c.base} to ${c.buyers.purchases}`, correct: true, why: md`The sure things buy as before, and the do-not-disturbs stop buying. Nobody was won.` },
        { text: c => `It stays at ${c.base}: these customers were buying anyway`, why: md`That holds for the sure things. The other part of the group buys only when left alone.` },
        { text: 'It rises: the email reaches the people most inclined to buy', misconception: 'response-is-uplift', why: md`Being likely to buy is not the same as being changed by the email. The only customers the email can win are those who would not buy without it, and none of them is in this group.` },
      ],
      reveal: c => md`
Purchases fall by ${-c.buyers.extra}. "Who buys?" and "whom does the email change?" are different questions. Next you will try other ways of choosing whom to email.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'Whom to email',
      body: c => md`
Each icon is one of the ${c.total} customers, drawn by type. Choose whom to email: the emailed groups are emphasised, and the readout counts emails sent and purchases made.

Two of the rules pick customers by an **outcome**: who buys without an email, and who buys when emailed. Compare them with the rule that picks by what the email **changes**.`,
      widget: c => ({
        type: 'icons',
        params: {
          total: c.total, cols: 20, block: 10,
          controls: [{ id: 'policy', label: 'email', options: Object.keys(c.policies), value: 'nobody' }],
          groups: () => [
            { label: 'persuadable: buys only if emailed', count: c.types.pers, color: 0, shape: 'square' },
            { label: 'sure thing: buys either way', count: c.types.sure, color: 1, shape: 'dot' },
            { label: 'do-not-disturb: buys only if not emailed', count: c.types.dnd, color: 3, shape: 'cross' },
          ],
          rest: 'lost cause: never buys',
          highlight: s => c.policies[s.policy],
          readout: s => {
            const p = c.policy(s.policy);
            return md`Emails sent: **${p.emails}**. Purchases: **${p.purchases}**, which is ${p.extra === 0 ? 'the same as' : `**${Math.abs(p.extra)} ${p.extra > 0 ? 'more' : 'fewer'}** than`} with no emails (${c.base}).${p.emails ? ` Extra purchases per email: ${fmt(p.extra / p.emails, 2)}.` : ''}`;
          },
          out: s => { const p = c.policy(s.policy); return { emails: p.emails, extra: p.extra }; },
        },
      }),
      goal: c => `Find the rule that adds ${c.types.pers} purchases with the fewest emails.`,
      done: (c, w) => w.extra === c.types.pers && w.emails === c.types.pers,
      solution: () => ({ policy: 'persuadables only' }),
      feedback: {
        right: c => md`
Emailing only the persuadables adds ${c.types.pers} purchases with ${c.types.pers} emails: every email changes an outcome.

Emailing "those who buy when emailed" adds the same ${c.responders.extra} purchases but needs ${c.responders.emails} emails, because it cannot tell a persuadable from a sure thing: both buy after an email. Emailing everyone adds only ${c.policy('everyone').extra}, because the do-not-disturbs are lost.`,
      },
    },
    {
      kind: 'predict', phase: 'explore',
      title: 'A tree that predicts spend',
      body: c => md`
Types are never observed, so in practice you look for *kinds* of customer for whom the effect is large. A simulated shop emails a **random half** of ${c.N.toLocaleString('en')} customers and records what each spends afterwards. It knows three things about each: engagement, past spend and tenure.

An ordinary regression tree looks for the single yes/no question that best predicts **spend**. In this simulation past spend predicts spend strongly, but the email works equally well for big and small spenders. Engagement barely predicts spend, but it decides how well the email works.

Which variable does the ordinary tree split on first?`,
      options: [
        { text: 'Past spend', correct: true, why: md`It is asked to predict the outcome, and past spend predicts the outcome best.` },
        { text: 'Engagement', misconception: 'prediction-is-causation', why: md`Engagement matters for the *effect*, but an ordinary tree is not rewarded for finding effect differences, only for predicting spend.` },
        { text: 'Tenure', why: md`Tenure does nothing in this simulation, neither for spend nor for the effect.` },
      ],
      reveal: c => md`
It splits on **${c.stump.feature}**, and the email's effect is about the same on both sides: ${fmt(c.stump.effL, 2)} below the cut and ${fmt(c.stump.effR, 2)} above.

A **causal tree** changes the question. For each candidate split it computes the treatment effect on each side (mean spend of the emailed minus mean spend of the others) and keeps the split whose two sides **differ most in effect**. On the same data it picks **${c.tree.feature}**.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'A tree in a world with nothing to find',
      body: c => md`
A causal tree searches many splits for the largest gap in effect. Test it where the answer is known: ${c.nRep} simulated datasets of ${c.nNull} customers in which the email has **exactly the same effect on everyone**. The true gap between any two groups is zero.

Each dot is one dataset. It shows the gap the tree reports: the effect in the leaf it called "higher" minus the effect in the leaf it called "lower". The top lane uses the **same customers** to choose the split and to estimate the two leaf effects.

The switch adds a lane for **honest estimation**: a random half of the customers chooses the split, and the other half estimates the leaf effects.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          controls: [{ id: 'honest', label: 'add honest estimation (leaf effects from the held-out half)', type: 'toggle', value: false }],
          grid: false, height: 300,
          view: s => {
            const lane = (key, base, color) => ({ values: c.gaps[key], base, height: 0.85, color, bins: 36 });
            const key = s.honest ? 'honest' : 'reuse', mean = c.gapMean[key];
            return {
              x: [-2, 2.5], y: [0, 2], xLabel: 'reported gap between the two leaf effects',
              yCats: ['honest', 'same data'],
              dotplots: [lane('reuse', 1, 1), ...(s.honest ? [lane('honest', 0, 4)] : [])],
              vlines: [{ x: 0, label: 'true gap: 0', dash: true }],
              segments: [
                { x1: c.gapMean.reuse, y1: 1, x2: c.gapMean.reuse, y2: 1.9, color: 1, width: 2.5 },
                ...(s.honest ? [{ x1: c.gapMean.honest, y1: 0, x2: c.gapMean.honest, y2: 0.9, color: 4, width: 2.5 }] : []),
              ],
              texts: [
                { x: c.gapMean.reuse + 0.05, y: 1.9, text: `mean ${c.gapMean.reuse.toFixed(2)}`, anchor: 'start' },
                ...(s.honest ? [{ x: c.gapMean.honest - 0.05, y: 0.9, text: `mean ${c.gapMean.honest.toFixed(2)}`, anchor: 'end' }] : []),
              ],
              readout: md`${s.honest ? 'Honest estimation' : 'Same data for splitting and estimating'}: mean reported gap **${fmt(mean, 2)}** (standard error ${fmt(c.gapSe[key], 2)}), ${c.gaps[key].filter(v => v > 0).length} of ${c.nRep} datasets above zero.`,
              out: { mean },
            };
          },
        },
      }),
      goal: 'Find the setting where the mean reported gap is within 0.3 of the true gap, zero.',
      done: (c, w) => Math.abs(w.mean) < 0.3,
      solution: () => ({ honest: true }),
      feedback: {
        right: c => md`
With the same data for both jobs, every one of the ${c.nRep} datasets reports a gap above zero (mean ${fmt(c.gapMean.reuse, 2)}, smallest ${fmt(c.gapMinReuse, 2)}) although there is none: the split was kept *because* its gap was the largest of many noisy ones.

With honest estimation the gaps scatter on both sides of zero, with a mean of ${fmt(c.gapMean.honest, 2)} (standard error ${fmt(c.gapSe.honest, 2)}). The single honest gaps are still noisy, because each job now gets half the data. Honesty removes the bias, at a price in precision.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'Uplift, and a tree that splits on it',
      body: c => md`
**Uplift** is the marketing name for the conditional average treatment effect. In a randomised campaign, for customers with features $x$, it is

$$\tau(x) = E[Y \mid \text{emailed}, x] - E[Y \mid \text{not emailed}, x]$$

The first term alone is a **response rate**. It is high for sure things and persuadables alike. In the icon array, the gain from emailing a group was

$$\text{extra purchases} = \qa{\text{persuadables}} - \qd{\text{do-not-disturbs}}$$

so only the [[a:customers the email wins]] and the [[d:customers it loses]] count.

A **causal tree** estimates $\tau$ for a group of customers (a **leaf**) as in any randomised experiment, mean outcome of the emailed minus mean outcome of the rest, and splits where the leaves differ most. **Honest estimation** means that one half of the data chooses the splits and the other half estimates the leaf effects.`,
    },
    {
      kind: 'read', phase: 'name',
      title: 'From one tree to a forest',
      body: md`
Before opening the code, the shopkeeper sets down two mailing lists. “One ranks people by what they’ll spend. The other ranks them by how much the email will change what they spend. How could I test which list to use?”

One tree gives a coarse picture. Every customer in a leaf gets the same number. A **causal forest** grows many honest trees on random subsamples and averages their predictions, which gives a smoother estimate per customer.

In EconML the usual entry point is \`CausalForestDML\`. It first partials out the outcome and the treatment as in double machine learning, then grows the forest on the residuals. Its output, like that of any model of uplift, is one predicted effect per customer.

A forest does not change what is needed for a causal reading. Here the email was randomised. With observational data, all confounders still have to be among the features.`,
      widget: { type: 'code', params: { file: 'c21-trees-uplift-forest.py', highlight: [9, 10, 15], caption: 'EconML CausalForestDML (minimal example)' } },
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example: an honest leaf',
      body: c => md`
On the simulated campaign (${c.N.toLocaleString('en')} customers, a random half emailed), one half of the customers chose the split: **${c.tree.feature}**, cut at ${fmt(c.leaf.cut, 2)}. Estimate the two leaf effects from the other ${c.leaf.nHeld.toLocaleString('en')} customers.`,
      lines: [
        c => md`Take only the held-out half. Of these, ${c.leaf.nHi} have engagement above ${fmt(c.leaf.cut, 2)} and ${c.leaf.nLo} below.`,
        c => md`Above the cut: the emailed spent ${fmt(c.leaf.hiT, 2)} on average, the others ${fmt(c.leaf.hiC, 2)}. Leaf effect: $${fmt(c.leaf.hiT, 2)} - ${fmt(c.leaf.hiC, 2)} = ${fmt(c.leaf.hiEst, 2)}$.`,
        c => md`Below the cut: the emailed spent ${fmt(c.leaf.loT, 2)}, the others ${fmt(c.leaf.loC, 2)}. Leaf effect: $${fmt(c.leaf.loT, 2)} - (${fmt(c.leaf.loC, 2)}) = ${fmt(c.leaf.loEst, 2)}$.`,
        c => md`Check against the simulation, where the truth is known: the true average effects in the two leaves are ${fmt(c.leaf.trueHi, 2)} and ${fmt(c.leaf.trueLo, 2)}.`,
      ],
      ask: md`Why are the leaf means taken from the half that did **not** choose the split?`,
      options: [
        { text: 'The noise in the held-out half had no influence on which split was chosen, so the chosen split is not favoured by that noise', correct: true, why: md`The splitting half picks a split partly because its own noise made the gap look large. In the other half the same split meets fresh, unrelated noise, so the estimated gap is as likely to fall on either side of the truth. It is the idea behind cross-fitting in double machine learning: one set of rows must not both make a choice and judge it.` },
        { text: 'Half the data means smaller leaves, and smaller leaves have smaller gaps', misconception: 'slip', why: md`Smaller leaves give noisier estimates, which spreads the gaps wider. It does not pull them towards zero.` },
        { text: 'The held-out half is used to find a better split', misconception: 'reuse-finds-subgroups', why: md`The held-out half takes no part in choosing. If it did, its estimates would be contaminated in the same way.` },
      ],
    },
    {
      kind: 'table', phase: 'practice', id: 'uplift-by-decile', support: true,
      title: 'Checking predicted effects without seeing true ones',
      body: c => md`
A model gives each of ${c.nTest.toLocaleString('en')} customers in a **randomised** test set a predicted uplift. No true individual effect is available to compare it with, but groups can be checked. Sort the customers by predicted uplift and cut them into tenths. Inside each tenth some were emailed and some not, by the coin flip, so

$$\text{observed uplift} = \text{mean spend, emailed} - \text{mean spend, not emailed}$$

Fill in the observed uplift for the top and the bottom tenth.`,
      rows: ['top tenth (highest predicted uplift)', 'bottom tenth (lowest predicted uplift)'],
      cols: ['emailed: mean spend', 'not emailed: mean spend', 'observed uplift'],
      cells: c => [
        [{ value: c.top.t, given: true }, { value: c.top.c, given: true }, { value: c.top.uplift, tol: 0.015 }],
        [{ value: c.bottom.t, given: true }, { value: c.bottom.c, given: true }, { value: c.bottom.uplift, tol: 0.015 }],
      ],
      hints: [md`Each tenth is a small randomised experiment: subtract the second column from the first.`, md`Mind the signs: subtracting a negative number adds.`],
      feedback: {
        right: c => md`Top tenth: ${fmt(c.top.uplift, 2)}. Bottom tenth: ${fmt(c.bottom.uplift, 2)}, so those customers spend less when emailed. The average over everyone is ${fmt(c.end / c.nTest, 2)}. A model whose top group shows a high observed uplift and whose bottom group a low one is ranking customers well. This is the **uplift by decile** check.`,
        wrong: c => md`Emailed mean minus not-emailed mean in each row: $${fmt(c.top.t, 2)} - (${fmt(c.top.c, 2)})$ and $${fmt(c.bottom.t, 2)} - (${fmt(c.bottom.c, 2)})$.`,
      },
    },
    {
      kind: 'numeric', phase: 'practice', id: 'gain-at-cutoff',
      title: 'One point of the uplift curve',
      body: c => md`
An **uplift curve** shows, for every cut-off, the estimated total gain from treating only the best-ranked customers: the observed uplift in that group times the number of customers in it.

A randomised test set has ${c.nTest.toLocaleString('en')} customers, sorted by a model's predicted uplift. In the top ${pct(c.cutFrac, 0)} (${c.part.n} customers) the emailed spent ${fmt(c.part.t, 2)} on average and the others ${fmt(c.part.c, 2)}.

What is the estimated total gain in spend from emailing exactly this group?`,
      answer: c => ({ value: c.part.gain, tol: 1.5 }),
      digits: 0,
      hints: [md`First the observed uplift in the group, then scale it up to the whole group.`],
      feedback: {
        right: c => md`Uplift $${fmt(c.part.t, 2)} - (${fmt(c.part.c, 2)}) = ${fmt(c.part.t - c.part.c, 2)}$ per customer, times ${c.part.n} customers: about ${fmt(c.part.gain, 0)}. Emailing all ${c.nTest.toLocaleString('en')} customers gives an estimated ${fmt(c.end, 0)} here: less, with more than three times the emails.`,
        wrong: c => md`Uplift per customer is $${fmt(c.part.t, 2)} - (${fmt(c.part.c, 2)}) = ${fmt(c.part.t - c.part.c, 2)}$. Multiply by the ${c.part.n} customers in the group.`,
      },
    },
    {
      kind: 'interact', phase: 'practice', id: 'uplift-curve-peak',
      title: 'The uplift curve',
      body: c => md`
The **uplift curve** of a randomised test set of ${c.nTest.toLocaleString('en')} customers: sort them by a score, take the top fraction, and plot the estimated total gain from emailing that group (emailed mean minus not-emailed mean in the group, times its size). This is a Qini-style curve; exact definitions vary between papers.

The dashed line is what an ordering unrelated to the effect gives on average. Every curve ends at the same point, the gain from emailing everyone.

**With the causal model's ordering, move the cut-off to where the estimated gain is highest.**`,
      widget: c => ({
        type: 'fnplot',
        params: {
          controls: [
            { id: 'order', label: 'sort customers by', options: Object.keys(c.curves), value: 'causal model' },
            { id: 'frac', label: 'fraction emailed', min: 0.05, max: 1, step: 0.05, value: 1 },
          ],
          height: 320, directLabels: false,
          view: s => {
            const cv = c.curves[s.order], k = Math.round(s.frac * c.points), p = cv[k];
            const top = Math.max(...Object.values(c.curves).flatMap(q => q.map(u => u.gain)));
            return {
              x: [0, 1], y: [Math.min(-0.15 * top, ...cv.map(u => u.gain)), 1.15 * top], xLabel: 'fraction of customers emailed, best-ranked first', yLabel: 'estimated total gain in spend',
              curves: [{ x: cv.map(u => u.frac), y: cv.map(u => u.gain), color: 0, label: `ordered by ${s.order}` }, { x: [0, 1], y: [0, c.end], color: 1, dash: true, label: 'unrelated ordering (expected)' }],
              points: [{ xs: [p.frac], ys: [p.gain], color: 0, r: 6 }],
              vlines: [{ x: p.frac, dash: true }],
              readout: md`Emailing the top **${pct(p.frac, 0)}** by ${s.order}: estimated gain **${fmt(p.gain, 0)}**. Emailing everyone: ${fmt(c.end, 0)}.`,
              out: { gain: p.gain },
            };
          },
        },
      }),
      check: (c, w) => (w.order !== 'causal model' ? { ok: false, msg: md`Switch the ordering back to the causal model for this task.` } : w.gain >= 0.97 * c.best.gain ? true : { ok: false, msg: md`The estimated gain here is ${fmt(w.gain, 0)}. Somewhere on this curve it is higher.` }),
      solution: c => ({ order: 'causal model', frac: c.best.frac }),
      hints: [md`The curve rises while the customers being added have a positive effect, and falls once they have a negative one.`, md`Look for the highest point of the curve and move the cut-off there.`],
      feedback: {
        right: c => md`
The curve peaks near **${pct(c.best.frac, 0)}** with an estimated gain of ${fmt(c.best.gain, 0)}, against ${fmt(c.end, 0)} for emailing everyone. Past the peak you are mostly adding customers whom the email puts off (about ${pct(c.shareHarmed, 0)} of all customers in this simulation).

Because the data are simulated, the estimate can be checked: the true total effect of emailing that top group is ${fmt(c.trueAtBest, 0)}, and of emailing everyone ${fmt(c.trueAtAll, 0)}. The curve is an estimate from a finite test set and it wobbles, but its message holds.`,
        wrong: md`Not yet.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'spend-model-ranking',
      body: c => md`
A shop wants to choose whom to email. A colleague proposes the customers with the highest **predicted spend**. Their spend model is good: its predictions correlate ${fmt(c.spendCor, 2)} with actual spend in a randomised test set.

One summary of an uplift curve is its average height above the straight line of an unrelated ordering. For random orderings of this test set it averages ${fmt(c.randAreaMean, 0)}, with a standard deviation of ${fmt(c.randAreaSd, 0)}.

- ordering by a causal model's predicted uplift: ${fmt(c.area['causal model'], 0)}
- ordering by predicted spend: ${fmt(c.area['predicted spend'], 0)}

What do these numbers say?`,
      options: [
        { text: 'These results show no clear improvement over random ordering for predicted spend. Ranking by uplift looks much stronger.', correct: true, why: md`The spend score lies only a little over one standard deviation above the random average. That leaves room for chance variation. The uplift score stands much farther above it. The shopkeeper chooses the uplift list for the next trial and keeps a random comparison group to check how well it works.` },
        { text: 'The spend model needs to be more accurate before it can be used for targeting', misconception: 'prediction-is-causation', why: md`A perfect spend model would rank customers by spend even better, and spend is still unrelated to the effect here. The target is wrong, not the fit.` },
        { text: 'High spenders should not be emailed', misconception: 'response-is-uplift', why: md`A weak ranking gives no reason to infer that high spenders are harmed. Here the email works equally well on average for big and small spenders.` },
      ],
      hints: [md`Compare each value with what random orderings give, including their spread.`],
    },
    {
      kind: 'choice', phase: 'transfer', id: 'clinic-reminder-calls',
      title: 'A clinic with 100 phone calls',
      body: c => md`
A clinic can make ${c.clinic.calls} reminder calls before appointments. A randomised pilot gave these attendance rates:

- **Group A** (long-standing patients): ${c.clinic.A.called}% attend when called, ${c.clinic.A.not}% when not called.
- **Group B** (new patients): ${c.clinic.B.called}% attend when called, ${c.clinic.B.not}% when not called.

Both groups have far more than ${c.clinic.calls} patients. Where should the calls go to add the most attended appointments?`,
      options: c => [
        { text: `Group B: about ${fmt(c.clinic.extraB, 0)} extra attended appointments, against about ${fmt(c.clinic.extraA, 0)} in group A`, correct: true, why: md`What a call changes is the difference between the two rates: ${c.clinic.B.called - c.clinic.B.not} points in group B and ${c.clinic.A.called - c.clinic.A.not} in group A. Multiply by ${c.clinic.calls} calls.` },
        { text: `Group A: ${c.clinic.A.called}% of called patients attend, the highest rate`, misconception: 'response-is-uplift', why: md`That is a response rate. Almost all of those patients would have come without the call, so the call changes little.` },
        { text: 'Group A: patients who reliably attend are the ones worth investing in', misconception: 'response-is-uplift', why: md`Reliable attendance without a call is exactly why a call adds little there. The question is what the call changes.` },
        { text: 'It makes no difference: the pilot was randomised, so the effect of a call is the same for everyone', misconception: 'ate-is-individual', why: md`Randomisation makes each within-group comparison fair. It does not make the effect equal across groups, and here the two effects differ fivefold.` },
      ],
      hints: [md`For each group, work out how many of 100 called patients attend, and how many of the same 100 would have attended without a call.`],
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-uplift-trees',
      title: 'From memory',
      body: md`Without looking back: what is uplift and how does it differ from a response rate? What does a causal tree split on, why are its leaf effects estimated on held-out data, and how can a model of individual effects be checked when no individual effect is observed?`,
      model: md`
Uplift is the conditional average treatment effect: the outcome with treatment minus the outcome without, for a kind of unit. A response rate is only the first of those two terms, so it is high for units that would have had the outcome anyway.

A causal tree splits where the estimated treatment effect differs most between the two sides, not where the outcome differs most. Because the split is the winner of a search, estimating the leaf effects on the same data reports differences even when there are none; honest estimation uses one half to split and the other to estimate.

In a randomised test set, sort units by predicted effect and compare treated with untreated inside each group (uplift by decile), or accumulate that into an uplift curve and compare it with a random ordering.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: c => md`
- **Uplift** is the effect of the treatment for a kind of unit. It is not the **response rate**: emailing the ${c.buyers.emails} likely buyers in the stylised shop changed purchases by ${c.buyers.extra}.
- An ordinary tree splits where the **outcome** differs most, a **causal tree** where the **treatment effect** differs most. Here the first chose ${c.stump.feature}, the second ${c.tree.feature}.
- **Honest estimation**: one half of the data chooses the splits, the other estimates the leaf effects. Reusing the same data reported a mean gap of ${fmt(c.gapMean.reuse, 2)} where the true gap was zero. A **causal forest** averages many honest trees.
- Individual effects are never observed, so models of uplift are judged on groups in randomised data: **uplift by decile** and the **uplift curve**.
- A good outcome predictor can be a useless effect ranker, and treating everyone can gain less than treating some.

Next: what a targeting rule is actually worth, and how to put an interval on it.`,
    },
  ],
};
