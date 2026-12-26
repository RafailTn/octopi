import { md, fmt } from '../../../app/runtime/md.js';

const CODING = ['indicator variable', 'index variable'];

// Quantile dots stacked in lanes, drawn with fnplot `points`: returns a function (values, base) -> { xs, ys }.
// `height` and `left` must match the widget's height and left margin so that stacked dots just touch.
const laneMaker = ({ height, left, x, y, bins, r }) => {
  const innerH = height - 14 - 46, bw = (x[1] - x[0]) / bins, dy = (2 * r * (y[1] - y[0])) / innerH;
  void left;
  return (values, base) => {
    const count = new Map(), xs = [], ys = [];
    for (const v of [...values].sort((a, b) => a - b)) {
      if (v < x[0] || v > x[1]) continue;
      const k = Math.min(bins - 1, Math.floor((v - x[0]) / bw)), level = count.get(k) || 0;
      count.set(k, level + 1); xs.push(x[0] + (k + 0.5) * bw); ys.push(base + (level + 0.5) * dy);
    }
    return { xs, ys };
  };
};

export default {
  id: 'm15-categorical',
  title: 'Categorical predictors',
  track: 'modelling',
  minutes: 12,
  question: 'How do you put a label such as sex or species group into the formula for a mean, and how do you then say whether two groups differ?',
  summary: 'Code a category as an index variable, compute the difference between categories as a contrast from the posterior, and avoid concluding that groups differ because one estimate is clearly non-zero and another is not.',
  prereqs: ['m14-masked'],
  sources: [
    { book: 'sr', chapter: 5, section: '5.3' },
    { note: '05 - The Many Variables and The Spurious Waffles' },
  ],
  misconceptions: {
    'sig-vs-nonsig-is-difference': 'Concluding that two groups differ because one estimate is clearly non-zero and the other is not',
    'baseline-coding-is-neutral': 'Assuming a baseline-plus-difference coding treats all categories alike in the prior',
  },
  data: { h: 'rethinking/Howell1', milk: 'rethinking/milk' },

  setup({ data, E }) {
    const S = E.summary, lp = E.fit.lp;
    const z89 = E.dist.normal(0, 1).quantile(0.945);
    const contrast = (q, i, j) => { const mean = q.mode[i] - q.mode[j], sd = Math.sqrt(q.cov[i][i] + q.cov[j][j] - 2 * q.cov[i][j]); return { mean, sd, lo: mean - z89 * sd, hi: mean + z89 * sd }; };
    const qdots = (xs, n) => Array.from({ length: n }, (_, i) => S.quantile(xs, (i + 0.5) / n));

    // ---- Sex in Howell1 (all ages): h ~ Normal(a[sex], sigma); a_j ~ Normal(178, 20); sigma ~ Uniform(0, 50).
    const H = data.h.map(r => r.height), male = data.h.map(r => r.male);
    const qs = E.fit.quap(([aF, aM, ls]) => {
      const s = Math.exp(ls);
      let v = lp.normal(aF, 178, 20) + lp.normal(aM, 178, 20) + lp.uniform(s, 0, 50);
      for (let i = 0; i < H.length; i++) v += lp.normal(H[i], male[i] ? aM : aF, s);
      return v;
    }, [140, 140, 3], ['aF', 'aM', 'ls']);
    const sex = { aF: qs.mode[0], aM: qs.mode[1], sdF: qs.se[0], sdM: qs.se[1], sigma: Math.exp(qs.mode[2]), diff: contrast(qs, 1, 0), nF: male.filter(m => !m).length, nM: male.filter(m => m).length };
    const draws = qs.sample(4000, 'm15-sex');
    const dF = draws.map(d => d.aF), dM = draws.map(d => d.aM), dDiff = draws.map(d => d.aM - d.aF);
    sex.dotsF = qdots(dF, 30); sex.dotsM = qdots(dM, 30);
    sex.byDraws = { mean: S.mean(dDiff), pi: S.pi(dDiff, 0.89) };
    sex.sdIndep = Math.sqrt(sex.sdF ** 2 + sex.sdM ** 2);
    // Prior spread of each group's mean under the two codings; sd is the prior SD of the difference parameter.
    const priorSdMale = (coding, sd) => (coding === CODING[0] ? Math.sqrt(20 ** 2 + sd ** 2) : 20);
    const priorDots = sd => Array.from({ length: 40 }, (_, i) => E.dist.normal(178, sd).quantile((i + 0.5) / 40));
    const priorSd = { female: 20, maleIndicator: priorSdMale(CODING[0], 10), maleIndex: 20 };

    // ---- Clade in milk: K ~ Normal(a[clade], sigma); a_j ~ Normal(0, 0.5); sigma ~ Exponential(1). All 29 species (K has no missing values).
    const K = S.standardize(data.milk.map(r => r['kcal.per.g']));
    const clades = [...new Set(data.milk.map(r => r.clade))].sort(), cid = data.milk.map(r => clades.indexOf(r.clade));
    const qc = E.fit.quap(t => {
      const s = Math.exp(t[4]);
      let v = lp.exponential(s, 1);
      for (let j = 0; j < 4; j++) v += lp.normal(t[j], 0, 0.5);
      for (let i = 0; i < K.length; i++) v += lp.normal(K[i], t[cid[i]], s);
      return v;
    }, [0, 0, 0, 0, 0]);
    const clade = clades.map((name, j) => ({ name, n: cid.filter(c => c === j).length, mean: qc.mode[j], sd: qc.se[j], lo: qc.mode[j] - z89 * qc.se[j], hi: qc.mode[j] + z89 * qc.se[j] }));
    const pairs = [];
    for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) pairs.push({ label: `${clades[j]} − ${clades[i]}`, i, j, ...contrast(qc, j, i) });
    const excl = x => x.lo > 0 || x.hi < 0;

    // ---- "Clearly non-zero in one group, not in the other": two independent estimates and their difference.
    const diffOf = (m1, s1, m2, s2) => { const mean = m1 - m2, sd = Math.sqrt(s1 * s1 + s2 * s2); return { mean, sd, lo: mean - z89 * sd, hi: mean + z89 * sd }; };
    const ex = { m1: 0.15, s1: 0.02, m2: 0.02, s2: 0.1 };
    const exDiff = diffOf(ex.m1, ex.s1, ex.m2, ex.s2);
    return {
      n: H.length, sex, priorSd, priorSdMale, priorDots, clades, clade, pairs, excl, z89, diffOf, ex, exDiff,
      nMilk: K.length, sigmaMilk: Math.exp(qc.mode[4]),
      nPairsIncl: pairs.filter(p => !excl(p)).length,
      minClade: Math.min(...clade.map(k => k.n)), maxClade: Math.max(...clade.map(k => k.n)),
      s2Needed: Math.sqrt((exDiff.mean / z89) ** 2 - ex.s1 ** 2),
    };
  },

  claims: [
    c => c.n === 544 && c.nMilk === 29,
    c => Math.abs(c.sex.aF - 134.91) < 0.02 && Math.abs(c.sex.aM - 142.58) < 0.02 && Math.abs(c.sex.sigma - 27.31) < 0.02,   // the notes' estimates
    c => Math.abs(c.sex.diff.mean - 7.67) < 0.05 && Math.abs(c.sex.diff.lo - 3.9) < 0.15 && Math.abs(c.sex.diff.hi - 11.4) < 0.15,
    c => Math.abs(c.sex.sdIndep - c.sex.diff.sd) < 0.01,                        // the two means are nearly independent in the posterior
    c => Math.abs(c.sex.byDraws.mean - c.sex.diff.mean) < 0.15 && Math.abs(c.sex.byDraws.pi[0] - c.sex.diff.lo) < 0.3 && Math.abs(c.sex.byDraws.pi[1] - c.sex.diff.hi) < 0.3,
    c => Math.abs(c.priorSd.maleIndicator - 22.36) < 0.01,
    c => c.priorSdMale(CODING[0], 10) > 20 && c.priorSdMale(CODING[1], 10) === 20,
    c => c.clade.length === 4 && c.clade.every(k => c.excl(k)),                 // every clade mean has an interval that excludes zero
    c => c.nPairsIncl >= 1 && c.nPairsIncl < 6,                                 // yet some pairs of clades cannot be told apart
    c => c.minClade === 5 && c.maxClade === 9,
    c => c.ex.m1 - c.z89 * c.ex.s1 > 0 && c.ex.m2 - c.z89 * c.ex.s2 < 0,        // group 1 clearly non-zero, group 2 not
    c => c.exDiff.lo < 0 && c.exDiff.hi > 0,                                    // and still the difference is not clearly non-zero
    c => Math.abs(c.exDiff.sd - 0.102) < 0.001,
    c => c.s2Needed > 0.07 && c.s2Needed < 0.085,
    c => c.diffOf(c.ex.m1, c.ex.s1, c.ex.m2, 0.06).lo > 0 && c.ex.m2 - c.z89 * 0.06 < 0,   // the interact's solution: clear difference, group 2 still spans zero
  ],

  steps: [
    {
      kind: 'read', phase: 'hook',
      title: 'A predictor that is a label',
      body: c => md`
Sex, species group, tissue, country: a **categorical variable** takes one of several unordered labels. How do you put a label into the formula for a mean?

The traditional way is an **indicator variable** (a dummy variable): a column $m_i$ that is 1 for males and 0 for females. For the heights of all ${c.n} people in the Howell data:

$$\mu_i = \alpha + \beta_m\, m_i$$

For a female the mean is $\alpha$. For a male it is $\alpha + \beta_m$. So $\alpha$ is the average female height and $\beta_m$ is the **difference** between the male and female averages.

Take the priors $\alpha \sim \text{Normal}(178, 20)$ and $\beta_m \sim \text{Normal}(0, 10)$, in centimetres.`,
    },
    {
      kind: 'predict', phase: 'hook',
      title: 'Before any data',
      body: md`
With the indicator coding, the female mean is $\alpha$ and the male mean is $\alpha + \beta_m$, with independent priors $\alpha \sim \text{Normal}(178, 20)$ and $\beta_m \sim \text{Normal}(0, 10)$.

Before seeing any data, which group's average height is this model more uncertain about?`,
      options: [
        { text: 'Males', correct: true, why: md`The male mean is a sum of two uncertain quantities, so its prior is wider than the prior for $\alpha$ alone.` },
        { text: 'Neither: the prior treats the sexes alike', misconception: 'baseline-coding-is-neutral', why: md`It would if each sex had its own parameter with the same prior. Here males are coded as "female plus something", and the something is uncertain too.` },
        { text: 'Females', why: md`The female mean is $\alpha$ alone, with prior standard deviation 20. Adding $\beta_m$ can only add uncertainty.` },
      ],
      reveal: c => md`Variances of independent quantities add, so the prior standard deviation of the male mean is $\sqrt{20^2 + 10^2} \approx ${fmt(c.priorSd.maleIndicator, 1)}$ cm against 20 cm for females. Nothing you know about heights justifies that asymmetry. It comes from the coding alone.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'Two ways to code a category',
      body: md`
Each lane shows the prior for one group's average height as 40 equally likely values, one dot each.

With the **indicator variable**, the male mean is $\alpha + \beta_m$. The slider sets how uncertain you are about the difference $\beta_m$. Widen it and watch the male lane.

The **index variable** coding gives each sex its own mean with its own $\text{Normal}(178, 20)$ prior, and has no difference parameter.`,
      widget: c => {
        const geom = { height: 260, left: 104, x: [90, 266], y: [-0.15, 2], bins: 32, r: 4.6 };
        const lane = laneMaker(geom);
        return {
          type: 'fnplot',
          params: {
            controls: [
              { id: 'coding', label: 'coding', options: CODING, value: CODING[0] },
              { id: 'sd', label: 'prior SD of the difference (cm)', min: 2, max: 20, step: 1, value: 10 },
            ],
            height: geom.height, margin: { left: geom.left },
            view: s => {
              const sdM = c.priorSdMale(s.coding, s.sd), f = lane(c.priorDots(20), 1), m = lane(c.priorDots(sdM), 0);
              return {
                x: geom.x, y: geom.y, xLabel: 'average height before seeing data (cm)', yCats: ['male mean', 'female mean'],
                points: [{ ...f, color: 0, r: geom.r, ring: false, opacity: 0.95 }, { ...m, color: 1, r: geom.r, ring: false, opacity: 0.95 }],
                readout: md`Prior standard deviation of the female mean: **20 cm**. Of the male mean: **${fmt(sdM, 1)} cm**.`,
                out: { sdMale: sdM, equal: Math.abs(sdM - 20) < 1e-9 },
              };
            },
          },
        };
      },
      goal: 'Find the coding under which both sexes have the same prior spread, wherever the slider is.',
      done: (c, w) => w.coding === CODING[1] && w.equal,
      solution: () => ({ coding: CODING[1] }),
      feedback: {
        right: md`
With an index variable no category is the baseline, so none inherits extra prior uncertainty: the two lanes are identical. With the indicator coding the male lane is always wider, and the more uncertain you are about the difference, the wider it gets.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'Index variables and contrasts',
      body: c => md`
An **index variable** numbers the categories (1 = female, 2 = male; the numbers are only labels) and gives each its own parameter:

$$\mu_i = \alpha_{\text{sex}[i]}, \qquad \alpha_j \sim \text{Normal}(178, 20)$$

Read $\alpha_{\text{sex}[i]}$ as "the $\alpha$ belonging to person $i$'s sex". Every category gets the same prior, and the model looks the same for two categories or twenty.

The figure shows the posteriors after fitting to all ${c.n} people, as 30 equally likely values each: [[a:the female mean]] $\qa{\alpha_1}$, near ${fmt(c.sex.aF, 1)} cm, and [[b:the male mean]] $\qb{\alpha_2}$, near ${fmt(c.sex.aM, 1)} cm. (Children are included, so both are low.)

The difference is no longer a parameter. You compute it from the posterior, and it is called a **contrast**:

$$\text{contrast} = \qb{\alpha_2} - \qa{\alpha_1}$$`,
      widget: c => {
        const geom = { height: 240, left: 104, x: [128, 150], y: [-0.15, 2], bins: 40, r: 4.6 };
        const lane = laneMaker(geom);
        return {
          type: 'fnplot',
          params: {
            height: geom.height, margin: { left: geom.left },
            view: () => ({
              x: geom.x, y: geom.y, xLabel: 'average height (cm)', yCats: ['male mean', 'female mean'],
              points: [{ ...lane(c.sex.dotsF, 1), color: 0, r: geom.r, ring: false, opacity: 0.95 }, { ...lane(c.sex.dotsM, 0), color: 1, r: geom.r, ring: false, opacity: 0.95 }],
            }),
          },
        };
      },
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example: a contrast',
      body: c => md`
The index-variable model, fitted to ${c.n} people, gives a female mean of ${fmt(c.sex.aF, 1)} cm (posterior SD ${fmt(c.sex.sdF, 1)}) and a male mean of ${fmt(c.sex.aM, 1)} cm (posterior SD ${fmt(c.sex.sdM, 1)}). Find the posterior of the contrast, male minus female.`,
      lines: [
        c => md`Its mean is the difference of the means: $${fmt(c.sex.aM, 1)} - ${fmt(c.sex.aF, 1)} \approx ${fmt(c.sex.diff.mean, 1)}$ cm.`,
        c => md`The two means are estimated from different people, so their posteriors are almost independent, and variances of independent quantities add: $\sqrt{${fmt(c.sex.sdF, 1)}^2 + ${fmt(c.sex.sdM, 1)}^2} \approx ${fmt(c.sex.sdIndep, 1)}$ cm.`,
        c => md`An 89% interval for a normal posterior is the mean plus or minus ${fmt(c.z89, 1)} standard deviations: about ${fmt(c.sex.diff.lo, 1)} to ${fmt(c.sex.diff.hi, 1)} cm.`,
        c => md`The general method needs no formula: draw many samples from the posterior and subtract, draw by draw. 4,000 draws give a mean of ${fmt(c.sex.byDraws.mean, 1)} cm and an 89% interval of ${fmt(c.sex.byDraws.pi[0], 1)} to ${fmt(c.sex.byDraws.pi[1], 1)} cm. Anything computed from parameters has a posterior of its own.`,
      ],
      ask: md`Why compute the contrast, instead of comparing the two separate intervals by eye?`,
      options: [
        { text: 'The difference is a quantity with its own uncertainty, which depends on both spreads and on how the two estimates vary together', correct: true, why: md`Two intervals drawn side by side do not show how the estimates vary together, and the spread of a difference is not the spread of either part. Only the contrast answers "how different are they?".` },
        { text: 'If two 89% intervals overlap, the difference cannot be clearly non-zero, and that check is enough', misconception: 'overlap-means-nonsig', why: md`Overlap does not settle it. Two intervals can overlap while the interval of their difference lies entirely on one side of zero, because the spread of the difference is smaller than the two spreads added end to end.` },
        { text: 'The separate intervals are wrong once a model has more than one category', misconception: 'slip', why: md`Each interval is a correct summary of its own parameter. It simply answers a different question.` },
      ],
    },
    {
      kind: 'numeric', phase: 'practice', id: 'se-of-difference', support: true,
      body: c => md`
A study estimates the effect of a treatment separately in two groups, from different people:

- group 1: ${c.ex.m1} with standard error ${c.ex.s1}
- group 2: ${c.ex.m2} with standard error ${c.ex.s2}

For independent estimates, the standard error of the difference is $\sqrt{s_1^2 + s_2^2}$. What is the standard error of group 1 minus group 2?`,
      answer: c => ({ value: c.exDiff.sd, tol: 0.004 }),
      digits: 3,
      hints: [c => md`Square both standard errors, add them, take the square root: $\sqrt{${c.ex.s1}^2 + ${c.ex.s2}^2}$.`],
      feedback: {
        right: c => md`$\sqrt{${c.ex.s1}^2 + ${c.ex.s2}^2} \approx ${fmt(c.exDiff.sd, 3)}$. The difference is $${c.ex.m1} - ${c.ex.m2} = ${fmt(c.exDiff.mean, 2)}$, so an 89% interval runs from ${fmt(c.exDiff.lo, 2)} to ${fmt(c.exDiff.hi, 2)}. The imprecise estimate dominates the uncertainty of the difference.`,
        wrong: c => md`Variances add: $${c.ex.s1}^2 + ${c.ex.s2}^2 = ${fmt(c.ex.s1 ** 2 + c.ex.s2 ** 2, 4)}$, and the square root is about ${fmt(c.exDiff.sd, 3)}.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'works-in-one-not-other',
      body: c => md`
A paper reports the effect of a treatment in two groups: ${c.ex.m1} with standard error ${c.ex.s1} in group 1, and ${c.ex.m2} with standard error ${c.ex.s2} in group 2. The first interval is far from zero. The second comfortably includes zero.

The paper concludes: "the treatment works in group 1 but not in group 2, so the groups respond differently." Is the last part supported?`,
      options: [
        { text: 'No: the difference between the groups has to be estimated directly, and here its interval includes zero', correct: true, why: c => md`The difference is ${fmt(c.exDiff.mean, 2)} with standard error ${fmt(c.exDiff.sd, 2)}: an 89% interval from ${fmt(c.exDiff.lo, 2)} to ${fmt(c.exDiff.hi, 2)}. "Clearly non-zero" and "not clearly non-zero" each compare one estimate with zero. Neither compares the estimates with each other.` },
        { text: 'Yes: one effect is clearly non-zero and the other is not', misconception: 'sig-vs-nonsig-is-difference', why: md`That compares each estimate with zero. The claim is about the two estimates compared with each other, which is a different comparison with its own uncertainty.` },
        { text: c => `Yes: ${c.ex.m1} is much larger than ${c.ex.m2}`, why: c => md`The estimate for group 2 is so imprecise that values near ${c.ex.m1} are quite plausible for it too.` },
        { text: 'No, but only because the treatment has no effect in group 2, so there is nothing to compare', misconception: 'nonsig-means-no-effect', why: md`"Not clearly different from zero" is not "zero". Group 2 was measured too imprecisely to say much either way.` },
      ],
      hints: [md`Which comparison was made for each group, and which comparison is the claim about?`],
    },
    {
      kind: 'interact', phase: 'practice', id: 'difference-needs-precision',
      title: 'What would it take?',
      body: c => md`
Top two rows: two group estimates with 89% intervals. Bottom row: their difference.

Group 1 stays at ${c.ex.m1} with standard error ${c.ex.s1}, and the estimate for group 2 stays at ${c.ex.m2}. **Reduce the standard error of group 2 until the interval for the difference lies entirely above zero.**`,
      widget: c => ({
        type: 'fnplot',
        params: {
          controls: [{ id: 's2', label: 'standard error of group 2', min: 0.02, max: 0.15, step: 0.005, value: c.ex.s2 }],
          height: 230, xLabel: 'effect',
          view: s => {
            const d = c.diffOf(c.ex.m1, c.ex.s1, c.ex.m2, s.s2), iv = (m, sd) => ({ lo: m - c.z89 * sd, hi: m + c.z89 * sd, mid: m });
            return {
              x: [-0.3, 0.4], y: [-0.6, 2.6], yCats: ['group 1 − group 2', 'group 2', 'group 1'],
              intervals: [{ y: 2, ...iv(c.ex.m1, c.ex.s1), color: 1, label: 'group 1' }, { y: 1, ...iv(c.ex.m2, s.s2), color: 1, label: 'group 2' }, { y: 0, lo: d.lo, hi: d.hi, mid: d.mean, color: 0, label: 'difference' }],
              vlines: [{ x: 0, dash: true }],
              readout: md`Difference ${fmt(d.mean, 2)}, standard error ${fmt(d.sd, 3)}, 89% interval ${fmt(d.lo, 3)} to ${fmt(d.hi, 3)}. The interval for group 2 alone ${c.ex.m2 - c.z89 * s.s2 > 0 ? 'excludes' : 'includes'} zero.`,
              out: { lo: d.lo, g2lo: c.ex.m2 - c.z89 * s.s2 },
            };
          },
        },
      }),
      check: (c, w) => (w.lo > 0 ? true : { ok: false, msg: md`The interval for the difference still reaches down to ${fmt(w.lo, 3)}. Group 2 needs to be measured more precisely.` }),
      solution: () => ({ s2: 0.06 }),
      hints: [md`Slide the standard error of group 2 down and watch the bottom row.`, c => md`The difference is clear once the standard error of group 2 is below about ${fmt(c.s2Needed, 2)}.`],
      feedback: {
        right: (c, w) => md`
With a standard error of ${fmt(w.s2, 3)} for group 2, the difference is clearly positive. Look at group 2's own interval: it **still includes zero**.

So "clearly non-zero in one, not in the other" can come without a clear difference (where you started), and a clear difference can come while one group is still "not clearly non-zero" (where you are now). Neither description determines the other. Compute the contrast.`,
        wrong: md`Not yet.`,
      },
    },
    {
      kind: 'interact', phase: 'practice', id: 'clade-contrasts',
      title: 'Four clades',
      body: c => md`
Milk energy $K$ (standardised) for ${c.nMilk} primate species in four clades, modelled with an index variable: $\mu_i = \alpha_{\text{clade}[i]}$, each $\alpha_j \sim \text{Normal}(0, 0.5)$.

The top four rows are the clade means with 89% intervals. Each lies entirely on one side of zero, the average over all species. The bottom row is the **contrast** for the pair you choose.

**Find a pair of clades whose contrast interval includes zero.**`,
      widget: c => ({
        type: 'fnplot',
        params: {
          controls: [{ id: 'pair', label: 'contrast', options: c.pairs.map(p => p.label), value: c.pairs.find(p => c.excl(p)).label }],
          height: 280, xLabel: 'milk energy (standard deviations)',
          view: s => {
            const p = c.pairs.find(q => q.label === s.pair);
            return {
              x: [-2.2, 2.2], y: [-0.7, 4.6],
              yCats: ['contrast', ...c.clade.map(k => k.name).reverse()],
              intervals: [
                ...c.clade.map((k, j) => ({ y: 4 - j, lo: k.lo, hi: k.hi, mid: k.mean, color: j === p.i || j === p.j ? 1 : 'var(--muted)', label: `${k.name} (${k.n} species)` })),
                { y: 0, lo: p.lo, hi: p.hi, mid: p.mean, color: 0, label: p.label },
              ],
              vlines: [{ x: 0, dash: true }],
              readout: md`**${p.label}**: ${fmt(p.mean, 2)}, 89% interval ${fmt(p.lo, 2)} to ${fmt(p.hi, 2)}. ${c.excl(p) ? 'The interval excludes zero.' : 'The interval **includes zero**.'}`,
              out: { includesZero: !c.excl(p) },
            };
          },
        },
      }),
      check: (c, w) => (w.includesZero ? true : { ok: false, msg: md`This contrast interval lies entirely on one side of zero. Try two clades whose means are on the same side.` }),
      solution: c => ({ pair: c.pairs.find(p => !c.excl(p)).label }),
      hints: [md`Two clades that are both above average, or both below, are the likely candidates.`],
      feedback: {
        right: c => md`
Each clade mean is clearly above or below the overall average, yet ${c.nPairsIncl} of the 6 pairwise contrasts have intervals that include zero. "Is this clade different from average?" and "are these two clades different from each other?" are separate questions, and each needs its own computation.

With between ${c.minClade} and ${c.maxClade} species per clade, all of these intervals are wide. An interval that includes zero does not show that two clades are the same.`,
        wrong: md`Not yet.`,
      },
    },
    {
      kind: 'choice', phase: 'transfer', id: 'two-schools',
      title: 'A different study',
      body: md`
A new teaching method is tried in two schools. In school A, with 600 pupils, test scores end up clearly above the district average. In school B, with 40 pupils, scores are not clearly different from the district average.

A report says: "The method works better in school A than in school B." Which statement is justified?`,
      options: [
        { text: 'Whether A and B differ is a separate question: estimate the difference between the two schools directly, with its own interval', correct: true, why: md`Each school was compared with the district average, not with the other school. With 40 pupils the estimate for B is imprecise, and its interval may well cover the result for A.` },
        { text: 'The report is right: A is clearly above average and B is not', misconception: 'sig-vs-nonsig-is-difference', why: md`That is a claim about A against B, but the evidence given is about each school against the average.` },
        { text: 'The method does not work in school B', misconception: 'nonsig-means-no-effect', why: md`"Not clearly different from average" with 40 pupils means the data are too thin to say, not that the effect is zero.` },
      ],
      hints: [md`Which comparison was made for each school, and which comparison is the claim about?`],
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-categorical',
      title: 'From memory',
      body: md`Without looking back: how does an index variable code a category, and what does it gain over an indicator variable? What is a contrast, and why does "clearly non-zero in one group, not in the other" not show that the groups differ?`,
      model: md`
An index variable gives every category its own parameter, $\mu_i = \alpha_{\text{group}[i]}$, all with the same prior. An indicator variable codes one category as a baseline and the others as baseline plus a difference, which gives the non-baseline categories more prior uncertainty.

A contrast is the difference between two categories, computed from the posterior (draw by draw), with its own interval.

Comparing each group with zero is not comparing the groups with each other. The difference has its own uncertainty, and an imprecise estimate that includes zero is not evidence of no effect.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: c => md`
- A categorical predictor can be coded with **indicator variables** (a baseline plus differences) or an **index variable** (one parameter per category).
- Index variables give every category the same prior and work unchanged for any number of categories. With indicators, non-baseline categories carry extra prior uncertainty (${fmt(c.priorSd.maleIndicator, 1)} against 20 cm in the height example).
- Differences between categories are **contrasts**, computed from the posterior. Male minus female height: ${fmt(c.sex.diff.mean, 1)} cm, 89% interval ${fmt(c.sex.diff.lo, 1)} to ${fmt(c.sex.diff.hi, 1)}.
- "Clearly non-zero" in one group and "not clearly non-zero" in another does **not** show that the groups differ. The difference has its own uncertainty.
- An interval that includes zero is not evidence of no effect. The 89% used here is a convention, not a test.

Next: what happens when two predictors carry almost the same information.`,
    },
  ],
};
