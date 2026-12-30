import { md, fmt, pct } from '../../../app/runtime/md.js';

export default {
  id: 'c15-matching',
  title: 'ATE, ATT, ATC and matching',
  track: 'causal',
  minutes: 12,
  question: 'A course helped the people who took it. Would it help the people who did not take it by the same amount, and how do you estimate either number without a trial?',
  summary: 'Tell the ATE, ATT and ATC apart, estimate each by nearest-neighbour matching, and say what a match must be similar on for the comparison to be causal.',
  prereqs: ['c10-backdoor', 'c14-assumptions'],
  sources: [{ book: 'molak', chapter: 9 }, { note: '09 - From Matching to Meta-Learners' }],
  misconceptions: {
    'matching-fixes-unmeasured': 'Believing that matched units are comparable on everything, including what was not matched on',
    'nearest-is-near': 'Trusting a nearest-neighbour match without checking how far away the neighbour is',
    'control-effect-not-estimable': 'Thinking no effect can be estimated for units that were never treated',
    'all-units-matched': 'Expecting every unit to be used in every matching estimate, whatever the estimand',
  },

  setup({ E }) {
    const S = E.summary;
    // Simulated job-training data (thousands of dollars). Younger people take the course more often
    // and gain more from it; older people earn more regardless. Every unit's own effect is known.
    const r = new E.RNG('c15-course'), n = 500;
    const age = [], t = [], y = [], tau = [];
    const effectAt = a => 10 + 0.4 * (35 - a);
    for (let i = 0; i < n; i++) {
      const a = Math.round(r.unif(20, 50) * 10) / 10;
      const ti = r.bernoulli(E.special.logistic(-(a - 35) / 6)) ? 1 : 0;
      const base = 20 + 0.8 * (a - 20) + r.normal(0, 1.5);
      const te = effectAt(a);
      age.push(a); t.push(ti); tau.push(te); y.push(base + ti * te);
    }
    const analyse = keep => {
      const idx = age.map((_, i) => i).filter(i => keep(i));
      const d = { age: idx.map(i => age[i]), t: idx.map(i => t[i]), y: idx.map(i => y[i]), tau: idx.map(i => tau[i]) };
      const truth = { ATE: S.mean(d.tau), ATT: S.mean(d.tau.filter((_, i) => d.t[i] === 1)), ATC: S.mean(d.tau.filter((_, i) => d.t[i] === 0)) };
      const est = {};
      for (const k of ['ATT', 'ATC', 'ATE']) {
        const m = E.causal.matching(d.t, d.y, [d.age], { estimand: k });
        est[k] = { effect: m.effect, gap: S.mean(m.pairs.map(p => Math.abs(d.age[p.unit] - d.age[p.match]))), segs: m.pairs.map(p => ({ x1: d.age[p.unit], y1: d.y[p.unit], x2: d.age[p.match], y2: d.y[p.match] })) };
      }
      return { ...d, n: idx.length, n1: S.sum(d.t), truth, est, naive: E.causal.naiveDifference(d.t, d.y) };
    };
    const cut = 32;
    const full = analyse(() => true), trim = analyse(i => !(t[i] === 0 && age[i] < cut));
    const share1 = full.n1 / full.n;
    const r1 = v => Math.round(v * 10) / 10;
    const attR = r1(full.truth.ATT), atcR = r1(full.truth.ATC);
    const ateFromParts = share1 * attR + (1 - share1) * atcR;
    const meanAge = g => S.mean(full.age.filter((_, i) => full.t[i] === g));
    // Two-unit toy from the notes: same covariate, one treated, one not.
    const toy = { a: 9, b: 1.5 }; toy.diff = toy.a - toy.b;
    // Chance that a given row has at least one exact twin among 999 others, d fair binary covariates.
    const twin = d => 1 - Math.pow(1 - Math.pow(2, -d), 999);
    // One figure for every step: the people, and a line for each matched pair.
    const fig = (d, k) => {
      const e = d.est[k];
      const pts = g => ({ xs: d.age.filter((_, i) => d.t[i] === g), ys: d.y.filter((_, i) => d.t[i] === g) });
      return {
        x: [19, 51], y: [15, 55], xLabel: 'age', yLabel: 'earnings (thousands)',
        segments: e.segs.map(sg => ({ ...sg, width: 1, opacity: 0.35 })),
        points: [{ ...pts(1), color: 0, r: 3, label: 'took the course' }, { ...pts(0), color: 1, r: 3, label: 'did not' }],
      };
    };
    // Five people for the worked example and the practice step that follows it.
    const mini = { age: [24, 40, 25, 37, 41], t: [1, 1, 0, 0, 0], y: [38, 44, 24, 35, 37], name: ['A', 'B', 'C', 'D', 'E'] };
    for (const k of ['ATT', 'ATC']) {
      const m = E.causal.matching(mini.t, mini.y, [mini.age], { estimand: k });
      mini[k] = { effect: m.effect, pairs: m.pairs.map(q => ({ unit: q.unit, match: q.match, diff: mini.t[q.unit] === 1 ? mini.y[q.unit] - mini.y[q.match] : mini.y[q.match] - mini.y[q.unit] })) };
    }
    mini.used = new Set(mini.ATT.pairs.map(q => q.match));
    const row = i => `**${mini.name[i]}:** age ${mini.age[i]}, ${mini.t[i] ? 'took the course' : 'did not'}, earns ${mini.y[i]}`;
    mini.list = mini.age.map((_, i) => `- ${row(i)}`).join('\n');
    // The transfer case: a tutoring study that reports an ATT (the number is a premise of the question).
    const tutor = { att: 8 };
    return { fig, mini, tutor, profiles10: 2 ** 10, tau20: effectAt(20), tau50: effectAt(50), full, trim, cut, n, share1, attR, atcR, ateFromParts, age1: meanAge(1), age0: meanAge(0), toy, twin5: twin(5), twin10: twin(10), twin18: twin(18) };
  },

  claims: [
    c => c.full.n === 500 && c.full.n1 > 200 && c.full.n1 < 300,
    c => c.full.truth.ATT > c.full.truth.ATE + 1.5 && c.full.truth.ATE > c.full.truth.ATC + 1.5,     // the three estimands differ
    c => Math.abs(c.full.truth.ATT - 12.0) < 0.1 && Math.abs(c.full.truth.ATC - 7.9) < 0.1 && Math.abs(c.full.truth.ATE - 9.84) < 0.1,
    c => Math.abs(c.ateFromParts - c.full.truth.ATE) < 0.05,                                        // ATE is the share-weighted average
    c => c.full.naive < c.full.truth.ATC - 3,                                                        // naive is below all three
    c => c.age1 < c.age0 - 5,
    c => ['ATT', 'ATC', 'ATE'].every(k => Math.abs(c.full.est[k].effect - c.full.truth[k]) < 0.3),  // matching recovers each
    c => c.full.est.ATT.gap < 0.5,
    c => Math.abs(c.trim.truth.ATT - c.full.truth.ATT) < 1e-9,                                       // the treated group is unchanged
    c => c.trim.est.ATT.effect < c.trim.truth.ATT - 2 && c.trim.est.ATT.gap > 3,                     // no overlap: ATT matching is biased
    c => Math.abs(c.trim.est.ATC.effect - c.trim.truth.ATC) < 0.3,                                   // ATC is still fine
    c => c.toy.diff === 7.5 && c.tau20 === 16 && c.tau50 === 4,
    c => c.mini.ATT.effect === 10.5 && c.mini.ATC.effect === 10 && !c.mini.used.has(3) && c.mini.used.size === 2,
    c => c.mini.ATC.pairs.length === 3 && c.mini.ATC.pairs.find(q => q.unit === 3).match === 1,
    c => c.profiles10 === 1024,
    c => c.twin5 > 0.999 && Math.abs(c.twin10 - 0.623) < 0.001 && c.twin18 < 0.005,
  ],

  steps: [
    {
      kind: 'read', phase: 'hook',
      title: 'One course, 500 different effects',
      body: c => md`
A simulated job-training study: ${c.n} people, of whom ${c.full.n1} took a course. The outcome is earnings 18 months later, in thousands of dollars.

Because the data are simulated, each person's own **treatment effect** is known: their earnings with the course minus their earnings without it. In real data you never see this, since each person is observed in only one of the two states.

Two facts about this world:

- **Younger people gain more** from the course. A 20-year-old gains ${fmt(c.tau20, 0)}, a 50-year-old gains ${fmt(c.tau50, 0)}.
- **Younger people take it more often.** The average course-taker is ${fmt(c.age1, 0)} years old, the average non-taker ${fmt(c.age0, 0)}.

Averaged over all ${c.n} people, the effect is **${fmt(c.full.truth.ATE, 1)}**. That is the **average treatment effect (ATE)**.`,
    },
    {
      kind: 'predict', phase: 'hook',
      title: 'Average over whom?',
      body: c => md`
In a simulated job-training study of ${c.n} people, the effect of a course on earnings, averaged over everyone, is ${fmt(c.full.truth.ATE, 1)} (the ATE). Younger people gain more from the course, and the ${c.full.n1} people who took it are younger on average.

You could also average the effect only over the people who took the course. That is the **average treatment effect on the treated (ATT)**. How does it compare with the ATE?`,
      options: [
        { text: 'The ATT is larger', correct: true, why: md`The treated group is tilted towards the people with large effects.` },
        { text: 'They are equal: both are averages of the same effect', misconception: 'ate-att-same', why: md`They average the same per-person effects, but over different sets of people. They would be equal if everyone had the same effect, or (up to chance) if the treated were a random subset.` },
        { text: 'The ATT is smaller', misconception: 'slip', why: md`It would be if the people who took the course were the ones who gain least. Here it is the other way round.` },
      ],
      reveal: c => md`
- **ATT** (those who took the course): **${fmt(c.full.truth.ATT, 1)}**
- **ATE** (everyone): **${fmt(c.full.truth.ATE, 1)}**
- **ATC**, the **average treatment effect on the controls** (those who did not take it): **${fmt(c.full.truth.ATC, 1)}**

Three questions, three true answers. In real data none of them can be read off, because nobody's own effect is observed. Next: a way to estimate each.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'Give each person a partner',
      body: c => md`
Each dot is a person. Older people earn more with or without the course, so the plain difference in mean earnings, course-takers minus the rest, is only ${fmt(c.full.naive, 1)}.

**Nearest-neighbour matching** pairs a person with the person of the *other* group closest in age (a partner can be reused). Each line joins one pair. The estimate is the average earnings difference within pairs, treated minus control.

The selector decides **who is given a partner**: every treated person (ATT), every control (ATC), or both (ATE).`,
      widget: c => ({
        type: 'fnplot',
        params: {
          controls: [{ id: 'estimand', label: 'who gets a partner', options: ['ATT', 'ATC', 'ATE'], value: 'ATT' }],
          height: 340,
          view: s => {
            const d = c.full, e = d.est[s.estimand];
            return { ...c.fig(d, s.estimand), readout: md`**${s.estimand}** by matching: **${fmt(e.effect, 2)}** from ${e.segs.length} pairs (true ${s.estimand}: ${fmt(d.truth[s.estimand], 2)}). Average age gap within a pair: ${fmt(e.gap, 2)} years.`, out: { effect: e.effect } };
          },
        },
      }),
      goal: 'A funder asks what the course would do for the people who have not taken it. Select the estimate that answers this.',
      done: (c, w) => w.estimand === 'ATC',
      solution: () => ({ estimand: 'ATC' }),
      feedback: {
        right: c => md`
The ATC: ${fmt(c.full.est.ATC.effect, 2)} by matching, against a true value of ${fmt(c.full.truth.ATC, 2)}. Matching recovers all three: ATT ${fmt(c.full.est.ATT.effect, 2)} (true ${fmt(c.full.truth.ATT, 2)}), ATE ${fmt(c.full.est.ATE.effect, 2)} (true ${fmt(c.full.truth.ATE, 2)}). Had you reported the ATT, the funder would expect a much larger gain than the remaining, older people would get.

The lines are nearly vertical: partners are almost the same age, so the earnings difference within a pair is not an age difference.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'Three estimands',
      body: c => md`
Write $\tau_i$ for person $i$'s own effect. An **estimand** is the quantity you set out to estimate. Here there are three, and they differ in whom they average over:

$$\qa{ATT} = \frac{1}{N_1}\sum_{\qa{i\,:\,T_i = 1}} \tau_i \qquad \qb{ATC} = \frac{1}{N_0}\sum_{\qb{i\,:\,T_i = 0}} \tau_i$$

The ATT averages over [[a:the people who took the course]], the ATC over [[b:the people who did not]], the ATE over all $N$. With $p = N_1 / N$ the share treated:

$$ATE = p \cdot \qa{ATT} + (1 - p) \cdot \qb{ATC}$$

So the ATE always lies between the other two. Here: ${fmt(c.full.truth.ATT, 1)}, ${fmt(c.full.truth.ATC, 1)}, and ${fmt(c.full.truth.ATE, 1)} between them.

The three coincide when every unit has the same effect, or (up to chance) when treatment is randomised. In observational data with varying effects they differ.`,
      widget: c => ({ type: 'fnplot', params: { height: 320, view: () => c.fig(c.full, 'ATE') } }),
    },
    {
      kind: 'read', phase: 'name',
      title: 'Matching as an estimator',
      body: md`
$\tau_i$ is never observed, because one of a person's two outcomes is missing. **Matching** fills it in with the outcome of the most similar person in the other group. For the ATT:

$$\widehat{ATT} = \frac{1}{N_1}\sum_{\qa{i\,:\,T_i = 1}} \bigl(Y_i - Y_{j(i)}\bigr)$$

where $j(i)$ is the control matched to [[a:treated person]] $i$. Each line in the figure is one term of this sum. For the ATC every [[b:control]] gets a treated partner, and for the ATE everyone gets one.

The comparison is causal only if the matching variables **close every backdoor path**. Matching is a way of adjusting for a set of variables. It balances what you matched on and nothing else, and it does not find the right set for you.`,
      widget: c => ({ type: 'fnplot', params: { height: 320, view: () => c.fig(c.full, 'ATT') } }),
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example: an ATT by hand',
      body: c => md`
Five people, earnings in thousands. Age is the only confounder. Estimate the **ATT** by nearest-neighbour matching on age.

${c.mini.list}`,
      lines: [
        md`**Who gets a partner?** For the ATT, each treated person: A and B.`,
        c => md`**Match A** (age ${c.mini.age[0]}). The controls are aged ${c.mini.age.slice(2).join(', ')}. The nearest is ${c.mini.name[c.mini.ATT.pairs[0].match]}. Difference: $${c.mini.y[0]} - ${c.mini.y[c.mini.ATT.pairs[0].match]} = ${c.mini.ATT.pairs[0].diff}$.`,
        c => md`**Match B** (age ${c.mini.age[1]}). The nearest control is ${c.mini.name[c.mini.ATT.pairs[1].match]}. Difference: $${c.mini.y[1]} - ${c.mini.y[c.mini.ATT.pairs[1].match]} = ${c.mini.ATT.pairs[1].diff}$.`,
        c => md`**Average the differences.** $\widehat{ATT} = (${c.mini.ATT.pairs.map(q => q.diff).join(' + ')}) / ${c.mini.ATT.pairs.length} = ${fmt(c.mini.ATT.effect, 1)}$.`,
      ],
      ask: md`Control D (age 37) appears in no pair. Why is that not a mistake?`,
      options: [
        { text: 'For the ATT only treated people are given partners. A control is used only if it is the nearest one to some treated person', correct: true, why: md`The ATT averages over the treated, so the sum has one term per treated person. D would get a partner of its own in an ATC or ATE estimate.` },
        { text: 'It is a mistake: every person must be used, so D should be paired with B as well', misconception: 'all-units-matched', why: md`That describes matching for the ATE, where every unit gets a partner. For the ATT, D's outcome is needed only as a stand-in, and B has a closer one.` },
        { text: 'D is an outlier in age and was rightly dropped', misconception: 'slip', why: md`D's age is unremarkable. It is simply not the closest control to A or to B.` },
      ],
    },
    {
      kind: 'numeric', phase: 'practice', id: 'ate-from-parts', support: true,
      title: 'From two averages to one',
      body: c => md`
In a study, ${pct(c.share1, 1)} of the people were treated. The ATT is ${c.attR} and the ATC is ${c.atcR}.

With $p$ the share treated, $ATE = p \cdot ATT + (1 - p) \cdot ATC$.

What is the ATE?`,
      answer: c => ({ value: c.ateFromParts, tol: 0.06 }),
      digits: 2,
      hints: [c => md`Weight the ATT by ${fmt(c.share1, 3)} and the ATC by ${fmt(1 - c.share1, 3)}.`],
      feedback: {
        right: c => md`$${fmt(c.share1, 3)} \times ${c.attR} + ${fmt(1 - c.share1, 3)} \times ${c.atcR} = ${fmt(c.ateFromParts, 2)}$. Everyone is either treated or a control, so the ATE is the average of ATT and ATC weighted by the size of each group.`,
        wrong: c => md`Weight each group's average by its share: $${fmt(c.share1, 3)} \times ${c.attR} + ${fmt(1 - c.share1, 3)} \times ${c.atcR}$.`,
      },
    },
    {
      kind: 'numeric', phase: 'practice', id: 'atc-by-hand',
      title: 'An ATC by hand',
      body: c => md`
Five people, earnings in thousands. Age is the only confounder.

${c.mini.list}

Estimate the **ATC** by nearest-neighbour matching on age.`,
      answer: c => ({ value: c.mini.ATC.effect, tol: 0.06 }),
      digits: 1,
      hints: [md`For the ATC each control (C, D, E) gets the treated person closest in age. A treated person can be used more than once.`, md`Each difference is the treated partner's earnings minus the control's own.`],
      feedback: {
        right: c => md`${c.mini.ATC.pairs.map(q => `${c.mini.name[q.unit]} with ${c.mini.name[q.match]}: $${c.mini.y[q.match]} - ${c.mini.y[q.unit]} = ${q.diff}$`).join('. ')}. The average is ${fmt(c.mini.ATC.effect, 1)}. The ATT from the same five people is ${fmt(c.mini.ATT.effect, 1)}: other units get partners, so another number comes out.`,
        wrong: c => md`Pair each control with the nearest treated person: ${c.mini.ATC.pairs.map(q => `${c.mini.name[q.unit]} with ${c.mini.name[q.match]}`).join(', ')}. Take treated minus control in each pair, then average the ${c.mini.ATC.pairs.length} differences.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'dowhy-target-units',
      title: 'In DoWhy',
      body: md`
The funder has enough money for another course. “What would the training do for people who **haven’t taken it**?”

The DoWhy listing uses distance matching on the job-training data. The graph identifies age as the confounder, so the estimate adjusts for age. As written, the call estimates the ATE.

Which change to the call answers the funder’s question?`,
      widget: { type: 'code', params: { file: 'c15-matching-dowhy.py', start: 1, highlight: [15], caption: 'Matching with DoWhy (after chapter 9 of the book)' } },
      options: [
        { text: "target_units='atc'", correct: true, why: md`\`target_units\` chooses the estimand. With \`'atc'\` every control is given a treated partner, so the average is over the people who did not take the course.` },
        { text: "target_units='att'", misconception: 'ate-att-same', why: md`That gives partners to the people who took the course and answers "how much did it help them". The funder asks about the others.` },
        { text: "Nothing: the ATE already covers everyone, so it covers them too", misconception: 'ate-att-same', why: md`The ATE averages over course-takers and the rest together. When effects vary, that average is not the effect for either group.` },
        { text: "method_params={'distance_metric': 'minkowski', 'p': 1}", misconception: 'slip', why: md`This changes how closeness is measured. With one matching variable it changes nothing at all, and it never changes who is given a partner.` },
      ],
      hints: [md`Look for the argument that says which units the effect is averaged over.`],
    },
    {
      kind: 'interact', phase: 'practice', id: 'overlap-which-estimand',
      title: 'Matching without overlap',
      body: c => md`
Simulated job-training data: ${c.n} people, age across, earnings up. Older people earn more with or without the course. Lines join each person to the partner nearest in age from the other group.

Suppose the study had recruited **no controls younger than ${c.cut}**. The switch removes them. The treated group is unchanged, so the true ATT stays ${fmt(c.full.truth.ATT, 1)}.

**Remove the young controls, then select the estimand whose matching estimate can still be trusted.**`,
      widget: c => ({
        type: 'fnplot',
        params: {
          controls: [{ id: 'estimand', label: 'who gets a partner', options: ['ATT', 'ATC'], value: 'ATT' }, { id: 'drop', label: `remove controls younger than ${c.cut}`, type: 'toggle', value: false }],
          height: 340,
          view: s => {
            const d = s.drop ? c.trim : c.full, e = d.est[s.estimand];
            return { ...c.fig(d, s.estimand), readout: md`**${s.estimand}** by matching: **${fmt(e.effect, 2)}** (true ${s.estimand} in this sample: ${fmt(d.truth[s.estimand], 2)}). Average age gap within a pair: **${fmt(e.gap, 2)}** years.`, out: { gap: e.gap } };
          },
        },
      }),
      check: (c, w) => (w.drop && w.estimand === 'ATC' ? true : { ok: false, msg: !w.drop ? md`First remove the controls younger than ${c.cut} with the switch.` : md`Look at the pairs on the left: the lines slant, and the average age gap within a pair is ${fmt(w.gap, 1)} years. A young treated person is being compared with a control who is ${c.cut} or older.` }),
      solution: () => ({ estimand: 'ATC', drop: true }),
      hints: [md`Matching needs someone comparable to match *to*. For which group are comparable partners still available at every age?`],
      feedback: {
        right: c => md`
With the young controls gone, the ATT estimate falls to ${fmt(c.trim.est.ATT.effect, 2)} (truth ${fmt(c.trim.truth.ATT, 2)}): each young treated person is paired with an older control who earns more than they would have, and the age gap within pairs grows from ${fmt(c.full.est.ATT.gap, 1)} to ${fmt(c.trim.est.ATT.gap, 1)} years. This is a positivity failure. The algorithm still returns a partner for everyone.

The ATC estimate is ${fmt(c.trim.est.ATC.effect, 2)} (truth ${fmt(c.trim.truth.ATC, 2)}). Every remaining control is ${c.cut} or older, and there are treated people at all those ages. The funder can use this estimate for the people in the remaining control group. To plan places for younger people too, the office needs evidence about younger controls. Always look at the match distances.`,
        wrong: md`Remove the young controls and compare the age gaps of the two estimands.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'what-matching-justifies',
      title: 'What a match buys',
      body: md`
A hospital compares patients who chose a new physiotherapy programme with patients of the **same age and sex** who did not. The programme patients recover faster than their matched partners.

What does the matching justify?`,
      options: [
        { text: 'The difference in recovery is not explained by age or sex. Anything else that differs between the groups is still a possible explanation', correct: true, why: md`Matching balances what you matched on and nothing more. It identifies a causal effect only if the matching variables block every backdoor path, which is an assumption about the diagram and not something matching checks.` },
        { text: 'The difference is causal, because matched patients are comparable', misconception: 'matching-fixes-unmeasured', why: md`They are comparable on age and sex. If, say, fitter or more motivated patients choose the programme and also recover faster, that path is still open.` },
        { text: 'Nothing, unless the patients were matched on every variable in the records', misconception: 'control-for-everything', why: md`More matching variables is not automatically better. Matching on a collider or on something affected by the treatment creates bias, exactly as adjusting for it in a regression does.` },
      ],
      hints: [md`Matching is one way of adjusting for a set of variables. The backdoor criterion decides whether that set is enough.`],
    },
    {
      kind: 'numeric', phase: 'practice', id: 'profiles-count',
      title: 'Many matching variables',
      body: md`
One matching variable was easy. Now suppose 1,000 people are each described by **10** yes/no characteristics, and you want exact matches: a partner who agrees on all ten.

How many different profiles (combinations of answers) are there?`,
      answer: c => ({ value: c.profiles10, tol: 0.5 }),
      hints: [md`Each characteristic doubles the number of possible profiles.`],
      feedback: {
        right: c => md`
$2^{10} = ${c.profiles10}$ profiles, about as many as there are people. If each characteristic is an independent fair coin flip, the chance that a given person has an exact twin among the other 999 is $1 - (1 - 2^{-d})^{999}$ for $d$ characteristics: ${pct(c.twin5, 1)} for $d = 5$, ${pct(c.twin10, 0)} for $d = 10$, ${pct(c.twin18, 1)} for $d = 18$.

This is the **curse of dimensionality**: with many matching variables even the nearest neighbour is far away.`,
        wrong: md`Two answers for each of ten characteristics: $2 \times 2 \times \dots \times 2$, ten times.`,
      },
    },
    {
      kind: 'choice', phase: 'transfer', id: 'tutoring-att-vs-atc',
      title: 'From volunteers to everyone',
      body: c => md`
A school offers voluntary after-school tutoring. Pupils who were furthest behind signed up most often, and they are also the ones tutoring helps most. A study matches each tutored pupil to an untutored pupil with the same earlier grades and reports a gain of **${c.tutor.att} points**. Assume earlier grades close every backdoor path.

The ministry now plans to enrol all the pupils who did not sign up, and budgets on a gain of ${c.tutor.att} points for each of them. What is wrong with that?`,
      options: [
        { text: c => `The ${c.tutor.att} points are an ATT. The pupils who did not sign up are the controls, their average effect is the ATC, and here it is smaller`, correct: true, why: md`Effects vary between pupils, and the pupils who signed up are the ones who gain most. To answer the ministry, give every untutored pupil a tutored partner and average those differences.` },
        { text: c => `Nothing: matching removed the confounding, so ${c.tutor.att} points is the effect of tutoring`, misconception: 'ate-att-same', why: md`Matching made the comparison fair for the pupils who were given partners, the tutored ones. "The effect" is one number only if every pupil has the same effect.` },
        { text: 'No effect can be estimated for the others, because none of them was tutored', misconception: 'control-effect-not-estimable', why: md`Their missing outcome, with tutoring, can be filled in from tutored pupils with the same earlier grades, provided such pupils exist. That is the ATC.` },
        { text: 'The gain for the others will be larger, because they have had no help so far', misconception: 'slip', why: md`The study's pupils had no tutoring before it either. What differs is who they are: the remaining pupils are those tutoring helps less.` },
      ],
      hints: [md`Which pupils were given a partner in the study, and which pupils is the ministry asking about?`],
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-estimands-matching',
      title: 'From memory',
      body: md`Without looking back: what are the ATE, ATT and ATC, when do they differ, how does nearest-neighbour matching estimate each, and what two things must hold for a matching estimate to be a causal effect?`,
      model: md`
The ATE is the average of the unit-level effects over everyone, the ATT over the treated units, the ATC over the controls. The ATE is their average weighted by group size. They differ when effects vary between units and treatment is related to that variation.

Matching fills in each unit's unobserved outcome with the outcome of the most similar unit in the other group, and averages the treated-minus-control differences. Giving partners to the treated estimates the ATT, to the controls the ATC, to everyone the ATE.

The matching variables must close every backdoor path (matching balances nothing else), and there must be overlap: comparable partners must exist for the units being matched.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: c => md`
- **ATE** averages the effect over everyone, **ATT** over the treated, **ATC** over the controls. Here the true values were ${fmt(c.full.truth.ATE, 1)}, ${fmt(c.full.truth.ATT, 1)} and ${fmt(c.full.truth.ATC, 1)}. They differ whenever effects vary between units and treatment is related to that variation.
- **Matching** fills in each unit's unobserved outcome with the outcome of its most similar unit in the other group. Who gets a partner decides the estimand.
- "Similar" must mean similar on a set of variables that satisfies the backdoor criterion. Matching does not find that set for you, and it does nothing about confounders you did not measure.
- Matching needs **overlap**. Without comparable units the algorithm still returns partners, and the estimate is biased. Check the match distances.
- With many matching variables, close matches stop existing.

Next: the propensity score, which turns many confounders into one number.`,
    },
  ],
};
