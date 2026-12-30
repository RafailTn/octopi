import { md, fmt, pct } from '../../../app/runtime/md.js';

export default {
  id: 'm43-science-selection',
  title: 'Science as selection',
  track: 'modelling',
  minutes: 12,
  question: 'Why do the most newsworthy studies so often seem the least trustworthy, even if newsworthiness and trustworthiness have nothing to do with each other?',
  summary: 'Show how selecting on a combined score creates an association among the selected, apply the same reasoning to a literature filtered on significance, and say what openness does about it.',
  prereqs: ['m46-mechanistic', 'c08-chains-forks-colliders'],
  sources: [
    { book: 'sr', chapter: 17 },
    { book: 'sr', chapter: 6 },
    { note: '17 - Horoscopes' },
    { note: '06 - The Haunted DAG and The Causal Terror' },
  ],
  misconceptions: {
    'selection-as-causation': 'Reading an association created by how cases were selected as a link between the traits themselves',
    'unbiased-survives-selection': 'Assuming estimates that are unbiased before selection stay unbiased among those selected',
  },

  setup({ E }) {
    const S = E.summary, N01 = E.dist.normal();

    // The book's example, simulated with our own seeded generator: proposals scored on newsworthiness
    // and trustworthiness, independent by construction, and the top share by total score is funded.
    const nProp = 200, cache = new Map();
    const panel = (sharePct, again = 0) => {
      const key = `${sharePct}|${again}`;
      if (!cache.has(key)) {
        const r = new E.RNG(`m43-proposals-${again}`);
        const nw = Array.from({ length: nProp }, () => r.normal(0, 1)), tw = Array.from({ length: nProp }, () => r.normal(0, 1));
        const score = nw.map((v, i) => v + tw[i]);
        const k = Math.max(3, Math.round(nProp * sharePct / 100));
        const cut = S.sorted(score)[nProp - k];
        const sel = score.map(v => v >= cut);
        const pick = (xs, keep) => xs.filter((_, i) => sel[i] === keep);
        const corAll = S.cor(nw, tw), corSel = k >= nProp ? corAll : S.cor(pick(nw, true), pick(tw, true));
        cache.set(key, { nw, tw, sel, k, cut, corAll, corSel, nwIn: pick(nw, true), twIn: pick(tw, true), nwOut: pick(nw, false), twOut: pick(tw, false) });
      }
      return cache.get(key);
    };
    const top = panel(10), all = panel(100);
    // The same rule on a very large pool, to separate the effect from the luck of one panel of 200.
    const big = (() => {
      const r = new E.RNG('m43-big-pool'), n = 40000, a = [], b = [];
      for (let i = 0; i < n; i++) { a.push(r.normal(0, 1)); b.push(r.normal(0, 1)); }
      const sc = a.map((v, i) => v + b[i]), cut = S.sorted(sc)[Math.round(n * 0.9)];
      return { n, corAll: S.cor(a, b), corSel: S.cor(a.filter((_, i) => sc[i] >= cut), b.filter((_, i) => sc[i] >= cut)) };
    })();
    const cutR = S.round(top.cut, 1), lowT = -0.5, needN = cutR - lowT;

    // The publication filter. A two-group study with n per group and outcome SD 1 (treated as known):
    // estimate ~ Normal(d, sqrt(2/n)).
    const alpha = 0.05, zc = N01.quantile(1 - alpha / 2);
    const design = (d, n) => {
      const se = Math.sqrt(2 / n), ncp = d / se;
      const pUp = 1 - N01.cdf(zc - ncp), pDown = N01.cdf(-zc - ncp), power = pUp + pDown;
      // Mean of the estimates that reach significance (truncated normal, both tails).
      const meanPub = se * (ncp * power + N01.pdf(zc - ncp) - N01.pdf(zc + ncp)) / power;
      return { d, n, se, power, meanPub, ratio: meanPub / d, wrongSign: pDown / power, minSig: zc * se };
    };
    // Common random numbers so that the histogram changes smoothly with the sliders.
    const K = 4000, rr = new E.RNG('m43-studies');
    const z = Array.from({ length: K }, () => rr.normal(0, 1));
    const simulate = (d, n) => {
      const se = Math.sqrt(2 / n), est = z.map(v => d + se * v), pub = est.filter(e => Math.abs(e) / se > zc);
      return { est, pub, share: pub.length / K, meanPub: pub.length ? S.mean(pub) : NaN };
    };
    const ref = design(0.2, 50), refSim = simulate(0.2, 50), bigN = design(0.2, 400), mid = design(0.2, 200);
    const powerMatches = Math.abs(ref.power - E.tests.powerTwoSample(0.2, 50, alpha));

    // How many significant findings are true: 1,000 hypotheses, 10% real, 20% power.
    const ppv = (() => {
      const m = 1000, prior = 0.1, power = 0.2;
      const real = m * prior, tp = real * power, fp = (m - real) * alpha;
      return { m, prior, power, real, nulls: m - real, tp, fp, value: tp / (tp + fp) };
    })();

    return { nProp, panel, top, all, big, cutR, lowT, needN, alpha, zc, design, simulate, K, ref, refSim, bigN, mid, powerMatches, ppv };
  },

  claims: [
    c => c.top.k === 20 && c.all.k === 200,
    c => Math.abs(c.all.corAll) < 0.15 && Math.abs(c.big.corAll) < 0.02,         // independent in the pool
    c => c.top.corSel < -0.5 && c.big.corSel < -0.6 && c.big.corSel > -0.9,      // strongly negative among the funded
    c => !(c.all.corSel < -0.5),                                                 // the explore step starts unsolved
    c => [1, 2, 3].every(a => c.panel(10, a).corSel < -0.3),                     // other panels show it too
    c => c.cutR > 1.2 && c.cutR < 2.4 && Math.abs(c.needN - (c.cutR + 0.5)) < 1e-12,
    c => c.powerMatches < 1e-12,
    c => c.ref.power > 0.15 && c.ref.power < 0.2 && Math.abs(c.ref.se - 0.2) < 1e-12,
    c => c.ref.minSig > 1.9 * c.ref.d,                                           // nothing near the truth can be significant
    c => c.ref.ratio > 2 && c.ref.ratio < 3,
    c => Math.abs(c.refSim.meanPub - c.ref.meanPub) < 0.03 && Math.abs(c.refSim.share - c.ref.power) < 0.02,
    c => Math.abs(c.mid.se - 0.1) < 1e-12 && Math.abs(c.mid.minSig - 0.196) < 0.0005 && c.mid.power > 0.45 && c.mid.power < 0.6,
    c => c.bigN.power > 0.8 && c.bigN.ratio < 1.15,
    c => c.ppv.tp === 20 && c.ppv.fp === 45 && Math.abs(c.ppv.value - 20 / 65) < 1e-12,
  ],

  steps: [
    {
      kind: 'read', phase: 'hook',
      title: 'A funding panel',
      body: c => md`
This panel is the book's funding-panel example from the chapter on confounding and colliders (chapter 6); the last chapter steps back from single models. Its claim: science works less like a chain of proofs and more like **selection**. Many studies are proposed, some are funded, fewer are published, fewer still are repeated. What a reader sees is what survived each filter.

Start with one filter. A panel receives **${c.nProp} grant proposals** and scores each on two things: **newsworthiness** and **trustworthiness**. The scores here are **simulated**, and built to be unrelated: across all ${c.nProp} proposals their correlation is ${fmt(c.all.corAll, 2)}.

The panel adds the two scores and funds the **top 10%**: ${c.top.k} proposals.`,
    },
    {
      kind: 'predict', phase: 'hook',
      title: 'Among the funded',
      body: c => md`
Newsworthiness and trustworthiness are unrelated among the ${c.nProp} proposals. The panel funds the ${c.top.k} with the highest total score.

Among those ${c.top.k} funded proposals, how are the two scores related?`,
      options: [
        { text: 'Clearly negatively: the more newsworthy, the less trustworthy', correct: true, why: md`A proposal can reach a high total with two good scores, or with one outstanding score and one mediocre one. The second kind is more common, and it puts a high score next to a low one.` },
        { text: 'Not at all, as in the full set', misconception: 'selection-as-causation', why: md`The funded are not a fair sample of the proposals. They were chosen by a rule that uses both scores.` },
        { text: 'Positively: funded proposals are good on both', why: md`A few are. But to be funded a proposal only needs a high *sum*, and most reach it by being very strong on one score.` },
      ],
      reveal: c => md`Among the ${c.top.k} funded proposals the correlation is **${fmt(c.top.corSel, 2)}**. Nothing links the two scores in any single proposal. The panel's rule made the association. Next you can turn the rule up and down.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'Turn the filter',
      body: c => md`
Each dot is one simulated proposal. The slider sets what share the panel funds, always the highest totals. The dashed line is the funding line: everything above and to the right of it is funded.

Start by funding everyone, then make the panel more selective. Press **New proposals** for another set of ${c.nProp}.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          controls: [{ id: 'share', label: 'share funded (%)', min: 5, max: 100, step: 5, value: 100 }, { id: 'again', label: 'New proposals', type: 'button' }],
          height: 330,
          view: s => {
            const p = c.panel(s.share, s.again);
            return {
              x: [-3.5, 3.5], y: [-3.5, 3.5], xLabel: 'newsworthiness', yLabel: 'trustworthiness',
              curves: s.share < 100 ? [{ x: [Math.max(-3.5, p.cut - 3.5), 3.5], y: [Math.min(3.5, p.cut + 3.5), p.cut - 3.5], color: 1, dash: true }] : [],
              points: [
                { xs: p.nwOut, ys: p.twOut, color: 'var(--muted)', r: 3, opacity: 0.6 },
                { xs: p.nwIn, ys: p.twIn, color: 0, r: 4 },
              ],
              legend: [{ label: 'funded', color: 0, kind: 'dot' }, { label: 'not funded', color: 'var(--muted)', kind: 'dot' }, { label: 'funding line', color: 1, dash: true }],
              readout: md`Funded: **${p.k}** of ${c.nProp}. Correlation among the funded: **${fmt(p.corSel, 2)}**. Among all proposals: ${fmt(p.corAll, 2)}.`,
              out: { corSel: p.corSel, k: p.k },
            };
          },
        },
      }),
      goal: 'Make the panel selective enough that the correlation among the funded falls below −0.5.',
      done: (c, w) => w.corSel < -0.5,
      solution: () => ({ share: 10 }),
      feedback: {
        right: (c, w) => md`
With ${w.k} funded the correlation among them is ${fmt(w.corSel, 2)}. The funded dots sit in a band along the funding line, and that band slopes downwards.

One panel of ${c.nProp} is a small sample, so the number moves from set to set. On a pool of ${c.big.n.toLocaleString('en-GB')} simulated proposals, with a correlation of ${fmt(c.big.corAll, 2)} overall, the top 10% have a correlation of **${fmt(c.big.corSel, 2)}**. The stricter the filter, the stronger the effect.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'Selection-distortion',
      body: c => md`
This is the **selection-distortion effect**: selecting cases on a result creates associations among the selected that do not exist in the pool. A proposal is [[a:funded]] when

$$\text{newsworthiness} + \text{trustworthiness} \ \ge\ \qb{\text{cut-off}}$$

In the figure the [[b:funding line]] is that cut-off (here ${fmt(c.top.cut, 2)}), and the [[a:funded proposals]] lie just beyond it. Once you know a proposal was funded, learning that it is low on one score tells you it must be high on the other.

In the language of causal diagrams, "funded" is a common effect of the two scores, and looking only at funded proposals is conditioning on a collider. That mechanism is taught in the causal track (chains, forks and colliders) and is not repeated here.

The chapter's point is that science is full of such filters: funding, peer review, publication, citation. Each one selects on how things came out.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          height: 310,
          view: () => {
            const p = c.top;
            return {
              x: [-3.5, 3.5], y: [-3.5, 3.5], xLabel: 'newsworthiness', yLabel: 'trustworthiness',
              curves: [{ x: [Math.max(-3.5, p.cut - 3.5), 3.5], y: [Math.min(3.5, p.cut + 3.5), p.cut - 3.5], color: 1, dash: true }],
              points: [{ xs: p.nwOut, ys: p.twOut, color: 'var(--muted)', r: 3, opacity: 0.6 }, { xs: p.nwIn, ys: p.twIn, color: 0, r: 4 }],
              legend: [{ label: 'funded', color: 0, kind: 'dot' }, { label: 'not funded', color: 'var(--muted)', kind: 'dot' }, { label: 'funding line', color: 1, dash: true }],
            };
          },
        },
      }),
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example: the publication filter',
      body: c => md`
The same reasoning applies to a filter on results. (The exaggeration simulation below is this lesson's own illustration, not a result from the book.) Many labs study one treatment whose true effect is **${c.ref.d} standard deviations**. Each compares two groups of ${c.ref.n} and tests at $\alpha = ${c.alpha}$ (two-sided). Only labs with $p < ${c.alpha}$ publish. What does the published literature say the effect is? (Simplification: the outcome's standard deviation is treated as known.)`,
      lines: [
        c => md`Standard error of the difference between two groups of ${c.ref.n}: $\sqrt{2/${c.ref.n}} = ${fmt(c.ref.se, 2)}$.`,
        c => md`The two-sided test cuts off estimates at an absolute value of about $${fmt(c.zc, 2)} \times ${fmt(c.ref.se, 2)} = ${fmt(c.ref.minSig, 3)}$. Estimates close to the true effect of ${c.ref.d} fall short in either direction.`,
        c => md`Each lab's estimate is scattered around ${c.ref.d} with that standard error. The share that clears the bar is the power: ${pct(c.ref.power, 0)}.`,
        c => md`The average of the estimates that clear it is **${fmt(c.ref.meanPub, 2)}**, which is ${fmt(c.ref.ratio, 1)} times the truth. A simulation of ${c.K.toLocaleString('en-GB')} labs gives ${fmt(c.refSim.meanPub, 2)}.`,
      ],
      ask: md`Every lab's estimate is unbiased. Why is the published average so far above the truth?`,
      options: [
        { text: 'Most published estimates exaggerate the small positive effect. A few can even point the other way.', correct: true, why: md`The filter keeps both tails. With the true effect above zero, estimates more often clear the positive cutoff than the negative one. That leaves the published average too high.` },
        { text: 'It cannot be: averaging unbiased estimates always gives the truth', misconception: 'unbiased-survives-selection', why: md`Averaging *all* of them does. Averaging a subset chosen for being large does not.` },
        { text: 'Small studies tend to overestimate effects', misconception: 'slip', why: md`A small study is noisier in both directions. The two-sided filter keeps extremes in both directions. Here many more of them are positive.` },
      ],
    },
    {
      kind: 'numeric', phase: 'practice', id: 'needed-newsworthiness', support: true,
      body: c => md`
A panel scores proposals on newsworthiness $N$ and trustworthiness $T$ and funds those with

$$N + T \ \ge\ ${fmt(c.cutR, 1)}$$

You learn that a funded proposal has a trustworthiness score of $T = ${c.lowT}$. What is the **lowest** newsworthiness score it can have?`,
      answer: c => ({ value: c.needN, tol: 0.05 }),
      digits: 1,
      hints: [c => md`Rearrange the rule: $N \ge ${fmt(c.cutR, 1)} - T$.`],
      feedback: {
        right: c => md`$N \ge ${fmt(c.cutR, 1)} - (${c.lowT}) = ${fmt(c.needN, 1)}$. Among funded proposals, a weak score on one side guarantees a strong score on the other. That guarantee, repeated over all funded proposals, is the negative correlation.`,
        wrong: c => md`The total must reach ${fmt(c.cutR, 1)}. With $T = ${c.lowT}$, newsworthiness has to supply $${fmt(c.cutR, 1)} + ${-c.lowT} = ${fmt(c.needN, 1)}$.`,
      },
    },
    {
      kind: 'numeric', phase: 'practice', id: 'smallest-significant',
      body: c => md`
A lab compares two groups of **${c.mid.n}** people each. The outcome has standard deviation 1, so the standard error of the difference in means is $\sqrt{2/n}$. The lab publishes only if the two-sided test gives $p < ${c.alpha}$, so the estimate must lie more than about ${fmt(c.zc, 2)} standard errors from zero in either direction.

What is the approximate **absolute-value cutoff** for publication, in standard deviations?`,
      answer: c => ({ value: c.mid.minSig, tol: 0.004 }),
      digits: 3,
      hints: [c => md`The standard error is $\sqrt{2/${c.mid.n}} = ${fmt(c.mid.se, 1)}$.`, c => md`Multiply it by ${fmt(c.zc, 2)}.`],
      feedback: {
        right: c => md`$${fmt(c.zc, 2)} \times ${fmt(c.mid.se, 1)} = ${fmt(c.mid.minSig, 3)}$. If the true effect is ${c.mid.d}, the truth now just clears the bar, the power is ${pct(c.mid.power, 0)}, and the average published estimate is ${fmt(c.mid.ratio, 2)} times the truth. With 50 per group it was ${fmt(c.ref.ratio, 1)} times.`,
        wrong: c => md`Standard error $\sqrt{2/${c.mid.n}} = ${fmt(c.mid.se, 1)}$, times ${fmt(c.zc, 2)}: ${fmt(c.mid.minSig, 3)}.`,
      },
    },
    {
      kind: 'interact', phase: 'practice', id: 'filter-at-power',
      title: 'The filter at different power',
      body: c => md`
${c.K.toLocaleString('en-GB')} simulated labs run the same two-group study and publish only if $p < ${c.alpha}$. Pale bars: every lab's estimate. Solid bars: the published ones. The solid line marks the true effect and the dashed line the average published estimate.

**Find a design in which the average published estimate is within 15% of the truth** (exaggeration below 1.15).`,
      widget: c => ({
        type: 'fnplot',
        params: {
          height: 300,
          controls: [
            { id: 'd', label: 'true effect (SD units)', min: 0.05, max: 1, step: 0.05, value: c.ref.d },
            { id: 'size', label: 'sample size per group', min: 10, max: 400, step: 10, value: c.ref.n },
          ],
          view: s => {
            const g = c.design(s.d, s.size), sim = c.simulate(s.d, s.size);
            const lo = -1.2, hi = 2, w = 0.05, nb = Math.round((hi - lo) / w);
            const count = xs => { const h = new Array(nb).fill(0); for (const e of xs) { const i = Math.floor((e - lo) / w); if (i >= 0 && i < nb) h[i]++; } return h.map(v => v / c.K); };
            const xs = Array.from({ length: nb }, (_, i) => lo + (i + 0.5) * w), all = count(sim.est), pub = count(sim.pub);
            const top = Math.max(...all) * 1.2;
            return {
              x: [lo, hi], y: [0, top], xLabel: 'estimated effect (SD units)', yLabel: 'share of labs',
              bars: [{ xs, hs: all, width: w, color: 'var(--muted)', label: 'all labs' }, { xs, hs: pub, width: w, color: 0, label: 'published (p < 0.05)' }],
              vlines: [{ x: s.d, label: 'truth' }, { x: g.meanPub, dash: true }],
              readout: md`Power **${pct(g.power, 0)}**. Average published estimate **${fmt(g.meanPub, 2)}** against a true ${fmt(s.d, 2)}: exaggerated **${fmt(g.ratio, 2)}** times. Published with the wrong sign: ${pct(g.wrongSign, 1)}.`,
              out: { power: g.power, ratio: g.ratio },
            };
          },
        },
      }),
      check: (c, w) => (w.ratio < 1.15 ? true : { ok: false, msg: md`The published average is ${fmt(w.ratio, 2)} times the truth, at ${pct(w.power, 0)} power. The filter removes less when more labs pass it.` }),
      solution: c => ({ d: c.bigN.d, size: c.bigN.n }),
      hints: [md`Both sliders act through power: the share of labs that reach significance.`, md`Raise the sample size, or the true effect, until power is above about 80%.`],
      feedback: {
        right: (c, w) => md`
At ${pct(w.power, 0)} power the published average is ${fmt(w.ratio, 2)} times the truth, because most labs publish and the filter removes little. For a true effect of ${c.ref.d}, going from ${c.ref.n} to ${c.bigN.n} per group takes the exaggeration from ${fmt(c.ref.ratio, 1)} times to ${fmt(c.bigN.ratio, 2)} times.

Low power does not only mean missed effects. Here the filter inflates the average published estimate, so a follow-up sized from that average risks having too little power.`,
        wrong: md`Not yet.`,
      },
    },
    {
      kind: 'numeric', phase: 'practice', id: 'share-of-findings-real',
      body: c => md`
The filter also lets through effects that do not exist. A field tests **${c.ppv.m.toLocaleString('en-GB')} hypotheses**. ${pct(c.ppv.prior, 0)} of them are real effects. Every study has ${pct(c.ppv.power, 0)} power and uses $\alpha = ${c.alpha}$.

What share of the **significant** results are real effects?`,
      answer: c => ({ value: c.ppv.value, tol: 0.012 }),
      digits: 2,
      hints: [
        c => md`Count two groups: real effects that reach significance (${c.ppv.real} real, ${pct(c.ppv.power, 0)} power) and null effects that reach it (${c.ppv.nulls} nulls, ${pct(c.alpha, 0)} each).`,
        c => md`$${c.ppv.tp}$ true positives and $${c.ppv.fp}$ false positives. Divide the first by the total.`,
      ],
      feedback: {
        right: c => md`$${c.ppv.tp} / (${c.ppv.tp} + ${c.ppv.fp}) = ${fmt(c.ppv.value, 2)}$. Fewer than a third of the significant findings are real, with every test done correctly and nobody cheating. The two levers are the ones the chapter names first: the quality of the hypotheses (the ${pct(c.ppv.prior, 0)}) and the quality of the measurements (the power). This number is a property of the whole set of findings. It is not the probability that one particular finding is false, and it is not a p-value.`,
        wrong: c => md`Real and significant: $${c.ppv.real} \times ${c.ppv.power} = ${c.ppv.tp}$. Null and significant: $${c.ppv.nulls} \times ${c.alpha} = ${c.ppv.fp}$. The share that is real is $${c.ppv.tp} / ${c.ppv.tp + c.ppv.fp} = ${fmt(c.ppv.value, 2)}$.`,
      },
    },
    {
      kind: 'choice', phase: 'transfer', id: 'admitted-students',
      title: 'An admissions office',
      body: md`
The funding panel sends its selection rule to a college admissions office. The college admits applicants on the sum of an exam score and a rating of their sporting achievements. Among its **admitted** students, the two are clearly negatively correlated: the better the athlete, the lower the exam score.

The dean wants to cap training hours. Should the admissions office recommend a cap on this evidence?`,
      options: [
        { text: 'The admission rule alone could produce this pattern. Check the full applicant pool before drawing conclusions about training.', correct: true, why: md`Admission needs a high sum. A student admitted with a modest exam score must have a high sports rating, and the reverse. Even if the scores were unrelated across all applicants, selecting on the sum could give a negative correlation among those admitted. A causal claim about training would need further evidence.` },
        { text: 'The dean is right: the correlation is strong, so training lowers exam scores', misconception: 'selection-as-causation', why: md`The strength of an association among selected cases says how strict the selection was, not how the traits affect each other.` },
        { text: 'The dean is right, provided the correlation is statistically significant', misconception: 'correlation-is-causation', why: md`A test would show the correlation among admitted students is real. It is real. The question is where it comes from, and the admission rule is enough to produce it.` },
        { text: 'No conclusion is possible, because admitted students are too few', why: md`More admitted students would only estimate the same selection-made correlation more precisely.` },
      ],
      hints: [md`Who is missing from the data, and what did they have in common?`],
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-selection',
      title: 'From memory',
      body: md`Without looking back: what is the selection-distortion effect, how does a significance filter on publication show it, and what can an individual researcher do about selection in their own work?`,
      model: md`
Selecting cases on a result creates patterns among the selected that are absent in the pool: fund the top proposals by newsworthiness plus trustworthiness and the two become negatively correlated among the funded, though unrelated overall.

Publishing only significant results is the same kind of filter. At low power in this example, most published estimates exaggerate the small positive effect. A few even have the wrong sign. With weak hypotheses many published findings can be false. A researcher controls openness: fix the design and analysis before the data, report every analysis and not only the ones that came out, and release data and code.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: c => md`
- A literature is the output of **selection**. What survives a filter that looks at results is not a fair sample of results.
- **Selection-distortion**: among the top 10% of proposals by total score, two unrelated scores had a correlation of ${fmt(c.top.corSel, 2)} (about ${fmt(c.big.corSel, 2)} in a very large pool).
- Publishing only $p < ${c.alpha}$ inflates the average estimate here. At ${pct(c.ref.power, 0)} power the average published estimate was ${fmt(c.ref.ratio, 1)} times the truth; at ${pct(c.bigN.power, 0)} power, ${fmt(c.bigN.ratio, 2)} times.
- With weak hypotheses and low power, most significant findings can be false even when every test is done correctly (${fmt(c.ppv.value, 2)} real in the example).
- Statistics is one part of this system and cannot rescue the others. The part you control is **openness**: register the design and the analysis plan before the data, say where you departed from it, and release data and code. The data and the analysis are the product, and the paper is the notice that they exist.

This is the last lesson of the modelling track.`,
    },
  ],
};
