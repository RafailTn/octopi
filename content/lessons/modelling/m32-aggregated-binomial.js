import { md, fmt, pct } from '../../../app/runtime/md.js';

const big = n => (Number.isFinite(n) ? Math.round(n).toLocaleString('en-GB') : '–');

export default {
  id: 'm32-aggregated-binomial',
  title: 'Aggregated binomial and the admissions paradox',
  track: 'modelling',
  minutes: 13,
  question: 'Women were admitted less often than men overall, yet not within departments. Which number is the effect of gender, and how do you model counts out of totals to find out?',
  summary: 'Fit a binomial model to counts out of varying totals, and say which causal question a gender effect with or without department answers.',
  prereqs: ['m31-logistic', 'm17-post-treatment', 'c08-chains-forks-colliders'],
  sources: [
    { book: 'sr', chapter: 11, section: '11.1' },
    { note: '11a - God Spiked the Integers - Binomial and Poisson Regression' },
  ],
  misconceptions: {
    'rows-are-information': 'Counting rows of a table as the amount of information, instead of the trials they hold',
    'adjusted-is-truth': 'Treating the estimate with more variables held fixed as the true effect and the other as a mistake',
    'gap-in-whole-needs-gap-in-parts': 'Expecting a difference in the totals to appear inside every subgroup',
    'total-is-direct': 'Reading an overall difference as the direct effect of the exposure',
  },
  data: { d: 'rethinking/UCBadmit' },

  setup({ data, E }) {
    const d = data.d, S = E.summary, logistic = E.special.logistic;
    const depts = [...new Set(d.map(r => r.dept))];
    const male = d.map(r => (r['applicant.gender'] === 'male' ? 1 : 0));
    const y = d.map(r => r.admit), n = d.map(r => r.applications);
    const tot = g => ({ admit: S.sum(d.filter((_, i) => male[i] === g).map(r => r.admit)), apps: S.sum(d.filter((_, i) => male[i] === g).map(r => r.applications)) });
    const m = tot(1), f = tot(0);
    const mRate = m.admit / m.apps, fRate = f.admit / f.apps;
    const row = (dept, g) => d.find((r, i) => r.dept === dept && male[i] === g);
    const byDept = depts.map(k => {
      const a = row(k, 1), b = row(k, 0);
      return { dept: k, mRate: a.admit / a.applications, fRate: b.admit / b.applications, mShare: a.applications / m.apps, fShare: b.applications / f.apps, rate: (a.admit + b.admit) / (a.applications + b.applications), fFrac: b.applications / (a.applications + b.applications) };
    });
    const nLowerF = byDept.filter(r => r.fRate < r.mRate).length;

    // Posterior draws from the quadratic approximation (the MAP fit and its curvature).
    const draws = (fit, seed, k = 4000) => { const L = E.linalg.cholesky(fit.cov), r = new E.RNG(seed); return Array.from({ length: k }, () => r.mvnormal(fit.beta, L)); };
    const summ = xs => ({ mean: S.mean(xs), lo: S.pi(xs, 0.89)[0], hi: S.pi(xs, 0.89)[1] });

    // m11.7: gender only. Columns: male, female.
    const X7 = d.map((_, i) => [male[i], 1 - male[i]]);
    const fit7 = E.fit.glm(X7, y, { family: 'binomial', trials: n, prior: { mean: [0, 0], sd: [1.5, 1.5] } });
    const d7 = draws(fit7, 'm32-m7');
    const diffA7 = summ(d7.map(v => v[0] - v[1])), diffP7 = summ(d7.map(v => logistic(v[0]) - logistic(v[1])));

    // m11.8: gender + department.
    const X8 = d.map((r, i) => [male[i], 1 - male[i], ...depts.map(k => (k === r.dept ? 1 : 0))]);
    const prior8 = { mean: new Array(8).fill(0), sd: new Array(8).fill(1.5) };
    const fit8 = E.fit.glm(X8, y, { family: 'binomial', trials: n, prior: prior8 });
    const d8 = draws(fit8, 'm32-m8');
    const diffA8 = summ(d8.map(v => v[0] - v[1]));
    const diffP8 = depts.map((_, j) => summ(d8.map(v => logistic(v[0] + v[2 + j]) - logistic(v[1] + v[2 + j]))));
    const diffP8min = Math.min(...diffP8.map(s => s.mean)), diffP8max = Math.max(...diffP8.map(s => s.mean));
    const diffP8notes = summ(d8.map(v => logistic(v[0]) - logistic(v[1])));   // the contrast printed in the notes (department term left out)
    // Practice: an odds ratio from the gender-only difference, as printed to two decimals.
    const d7r = S.round(diffA7.mean, 2), or7r = Math.exp(d7r);

    // The same model on one row per application (0/1 outcomes).
    const Xl = [], yl = [];
    d.forEach((r, i) => { for (let k = 0; k < r.applications; k++) { Xl.push(X8[i]); yl.push(k < r.admit ? 1 : 0); } });
    const fitLong = E.fit.glm(Xl, yl, { family: 'binomial', prior: prior8 });
    const maxBetaGap = Math.max(...fit8.beta.map((b, j) => Math.abs(b - fitLong.beta[j])));
    const maxSeGap = Math.max(...fit8.se.map((b, j) => Math.abs(b - fitLong.se[j])));

    // Bookkeeping: 6 successes in 9 trials at p = 0.2, as a count and as nine 0/1 rows.
    const ex = { k: 6, n: 9, p: 0.2 };
    const one = ex.p ** ex.k * (1 - ex.p) ** (ex.n - ex.k);
    const ways = Math.round(Math.exp(E.special.lchoose(ex.n, ex.k)));
    const devAgg = -2 * E.fit.lp.binomial(ex.k, ex.n, ex.p), devLong = -2 * Math.log(one);
    const devGapAt = p => -2 * (ex.k * Math.log(p) + (ex.n - ex.k) * Math.log(1 - p)) + 2 * E.fit.lp.binomial(ex.k, ex.n, p);

    // What if women had applied to departments the way men did? (direct standardisation)
    const fOverall = w => S.sum(byDept.map(r => ((1 - w) * r.fShare + w * r.mShare) * r.fRate));
    const wEqual = (mRate - fOverall(0)) / (fOverall(1) - fOverall(0));

    // A different world: an unobserved U drives both department and admission; gender has no direct effect.
    const world = E.scm.linearScm({ D: { G: 1, U: 1 }, A: { D: 1, U: 1 } }, { order: ['G', 'U', 'D', 'A'] });
    const sim = world.simulate(4000, 'm32-collider');
    const uTotal = E.causal.regressionAdjust(sim.G, sim.A).effect, uDirect = E.causal.regressionAdjust(sim.G, sim.A, [sim.D]).effect;

    // Transfer: promotions in a firm with two job grades and identical rates within each grade.
    const firm = { rate: { junior: 0.1, senior: 0.4 }, women: { junior: 80, senior: 20 }, men: { junior: 40, senior: 60 } };
    const overall = g => (g.junior * firm.rate.junior + g.senior * firm.rate.senior) / (g.junior + g.senior);
    firm.wRate = overall(firm.women); firm.mRate = overall(firm.men); firm.gap = firm.mRate - firm.wRate;

    return {
      depts, byDept, m, f, mRate, fRate, rawGap: mRate - fRate, nLowerF, nRows: d.length, nApps: m.apps + f.apps,
      diffA7, diffP7, or7: Math.exp(diffA7.mean), d7r, or7r, diffA8, or8: Math.exp(diffA8.mean), diffP8, diffP8min, diffP8max, diffP8notes,
      maxBetaGap, maxSeGap, nLong: yl.length, ex, one, devAgg, devLong, ways, devGap: devLong - devAgg, devGapAt,
      fOverall, wEqual, fStd: fOverall(1), uTotal, uDirect, uTrueTotal: world.totalEffect('G', 'A'), firm,
      graph: 'G -> D -> A; G -> A', pos: { G: [0.08, 0.85], D: [0.5, 0.1], A: [0.92, 0.85] },
      graphU: 'G -> D -> A; G -> A; U -> D; U -> A', posU: { G: [0.06, 0.9], D: [0.42, 0.1], A: [0.78, 0.9], U: [0.94, 0.1] },
      labels: { G: 'gender', D: 'department', A: 'admission' },
    };
  },

  claims: [
    c => c.nRows === 12 && c.depts.length === 6 && c.nApps === 4526 && c.nLong === 4526,
    c => c.m.admit === 1198 && c.m.apps === 2691 && c.f.admit === 557 && c.f.apps === 1835,
    c => Math.abs(c.rawGap - 0.142) < 0.001,
    c => c.nLowerF === 2,
    c => c.byDept[0].fRate > c.byDept[0].mRate,
    c => c.byDept[0].mShare + c.byDept[1].mShare > 0.5 && c.byDept[0].fShare + c.byDept[1].fShare < 0.1,   // men mostly A and B, women mostly C to F
    c => c.byDept.filter(r => r.fRate > r.mRate).length === 4,
    c => Math.abs(c.diffA7.mean - 0.61) < 0.01 && c.diffA7.lo > 0.48 && c.diffA7.hi < 0.73,          // notes: 0.61 [0.50, 0.71]
    c => Math.abs(c.diffP7.mean - 0.14) < 0.005 && c.diffP7.lo > 0.11 && c.diffP7.hi < 0.17,         // notes: 0.14 [0.12, 0.16]
    c => Math.abs(c.diffA8.mean + 0.10) < 0.01 && c.diffA8.lo < 0 && c.diffA8.hi > 0,                // notes: -0.10 [-0.22, 0.03]
    c => Math.abs(c.diffP8notes.mean + 0.02) < 0.01,                                                  // notes: -0.02
    c => c.diffP8max < 0 && c.diffP8min > -0.03,                                                      // within every department the modelled gap is small and favours women
    c => c.diffP8.every(s => s.hi > 0),
    c => c.or7 > 1.8 && c.or7 < 1.9 && c.or8 > 0.88 && c.or8 < 0.94 && Math.abs(c.or7r - c.or7) < 0.02,
    c => c.maxBetaGap < 1e-6 && c.maxSeGap < 1e-6,                                                    // aggregated and 0/1 forms give the same posterior
    c => c.ways === 84 && Math.abs(c.devAgg - 11.79) < 0.01 && Math.abs(c.devLong - 20.65) < 0.01,
    c => Math.abs(c.devGap - 2 * Math.log(84)) < 1e-9 && Math.abs(c.devGapAt(0.7) - c.devGap) < 1e-9, // the gap does not depend on p
    c => c.fStd > c.mRate && c.wEqual > 0.5 && c.wEqual < 0.8,
    c => c.byDept[0].fFrac < 0.15 && c.byDept[0].rate > 0.6 && c.byDept[5].rate < 0.1,
    c => c.uTrueTotal === 1 && Math.abs(c.uTotal - 1) < 0.1 && c.uDirect < -0.4,                      // conditioning on a collider invents a direct effect
    c => Math.abs(c.firm.wRate - 0.16) < 1e-12 && Math.abs(c.firm.mRate - 0.28) < 1e-12,
  ],

  steps: [
    {
      kind: 'read', phase: 'hook',
      title: 'Counts out of totals',
      body: c => md`
Six graduate departments at UC Berkeley, labelled A to F, each report two rows: applications and admissions for men, and for women. That is ${c.nRows} rows covering ${big(c.nApps)} applications.

Models here are fitted by quadratic approximation, not the book's MCMC (ulam), so numbers differ slightly from the book's tables.

Nobody recorded one row per applicant. Each row is a count of successes out of a known number of trials, which differs from row to row.

Summed over departments:

- men: ${big(c.m.admit)} admitted of ${big(c.m.apps)}, or ${pct(c.mRate, 1)}
- women: ${c.f.admit} admitted of ${big(c.f.apps)}, or ${pct(c.fRate, 1)}

Women were admitted at a rate about ${(100 * c.rawGap).toFixed(0)} percentage points lower. The question is what that gap is the effect of.`,
    },
    {
      kind: 'predict', phase: 'hook',
      title: 'Inside the departments',
      body: c => md`
Across six departments, ${pct(c.mRate, 1)} of male applicants were admitted and ${pct(c.fRate, 1)} of female applicants.

Now look inside the departments. In how many of the six did women have a **lower** admission rate than men?`,
      options: [
        { text: 'All six', misconception: 'gap-in-whole-needs-gap-in-parts', why: md`That is the natural guess: a gap in the total seems to need a gap in the parts. It does not.` },
        { text: 'Four or five', misconception: 'gap-in-whole-needs-gap-in-parts', why: md`Fewer than that.` },
        { text: 'Two', correct: true, why: md`In the other four, women were admitted at the higher rate.` },
        { text: 'None', why: md`Close, but two departments did admit a lower share of women.` },
      ],
      reveal: c => md`
Only **${c.nLowerF}** of 6. In department A, ${pct(c.byDept[0].fRate, 0)} of women were admitted against ${pct(c.byDept[0].mRate, 0)} of men.

Nothing contradictory is happening. The next figure shows where the overall gap comes from.`,
    },
    {
      kind: 'interact', phase: 'explore', id: 'apply-like-men',
      title: 'Where people applied',
      body: c => md`
Admissions to six departments, A to F. Bars: the share of each gender's applications that went to each department. Dots: each department's admission rate for men and for women.

The slider moves women's applications towards the men's pattern, keeping every department's admission rates as they were. **Find the setting where women's overall admission rate equals men's** (within one percentage point).`,
      widget: c => ({
        type: 'fnplot',
        params: {
          controls: [{ id: 'w', label: 'women apply like men', min: 0, max: 1, step: 0.01, value: 0 }],
          height: 320,
          view: s => {
            const xs = c.depts.map((_, i) => i), fShare = c.byDept.map(r => (1 - s.w) * r.fShare + s.w * r.mShare), fAll = c.fOverall(s.w);
            return {
              x: [-0.6, 5.6], y: [0, 1], xLabel: 'department', yLabel: 'proportion', xCats: c.depts,
              bars: [
                { xs: xs.map(x => x - 0.19), hs: c.byDept.map(r => r.mShare), width: 0.36, color: 1, opacity: 0.35, label: 'share of men’s applications' },
                { xs: xs.map(x => x + 0.19), hs: fShare, width: 0.36, color: 0, opacity: 0.35, label: 'share of women’s applications' },
              ],
              points: [
                { xs: xs.map(x => x - 0.19), ys: c.byDept.map(r => r.mRate), color: 1, r: 5.5, label: 'admission rate, men' },
                { xs: xs.map(x => x + 0.19), ys: c.byDept.map(r => r.fRate), color: 0, r: 5.5, label: 'admission rate, women' },
              ],
              readout: md`Overall admission rate: men **${pct(c.mRate, 1)}**, women **${pct(fAll, 1)}**. Gap (men minus women): **${(100 * (c.mRate - fAll)).toFixed(1)}** percentage points.`,
              out: { fAll, gap: c.mRate - fAll },
            };
          },
        },
      }),
      check: (c, w) => (Math.abs(w.gap) < 0.01 ? true : { ok: false, msg: w.gap > 0 ? md`Women's overall rate is still ${(100 * w.gap).toFixed(1)} points below men's. Move more of their applications towards A and B.` : md`Now women's overall rate is ${(-100 * w.gap).toFixed(1)} points *above* men's. Come back a little.` }),
      solution: c => ({ w: Math.round(c.wEqual * 100) / 100 }),
      hints: [md`Read the gap under the plot and move the slider until it is within 1 point of zero.`, c => md`The gap closes at about ${c.wEqual.toFixed(2)}.`],
      feedback: {
        right: c => md`
No dot moved. Only the bars did, and the gap closed. Push the slider to 1 and women's overall rate reaches ${pct(c.fStd, 1)}, above men's ${pct(c.mRate, 1)}.

Men mostly applied to A and B, which admit most applicants (${pct(c.byDept[0].rate, 0)} in A). Women mostly applied to C to F, which reject most (${pct(c.byDept[5].rate, 0)} admitted in F). The overall gap is produced by **where** people applied, combined with how selective each department is. (Holding each department's rates fixed while moving applicants is itself an assumption.)`,
        wrong: md`Not yet.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'The aggregated binomial model, twice',
      body: c => md`
A count of successes out of a known number of trials gets a binomial likelihood with a **different number of trials per row**. This is the **aggregated binomial** form:

$$A_i \sim \text{Binomial}(N_i,\ p_i)$$

Two linear models for the admissions, with [[b:men]] and [[a:women]] as in the figure:

- **Gender only**, $\text{logit}(p_i) = \alpha_{\text{gender}[i]}$. The contrast $\qb{\alpha_\text{male}} - \qa{\alpha_\text{female}}$ is ${c.diffA7.mean.toFixed(2)} log-odds (89% interval ${c.diffA7.lo.toFixed(2)} to ${c.diffA7.hi.toFixed(2)}), or ${c.diffP7.mean.toFixed(2)} in probability.
- **Gender and department**, $\text{logit}(p_i) = \alpha_{\text{gender}[i]} + \delta_{\text{dept}[i]}$. The same contrast is ${c.diffA8.mean.toFixed(2)} (${c.diffA8.lo.toFixed(2)} to ${c.diffA8.hi.toFixed(2)}).

The first compares all men with all women. The second compares men and women **who applied to the same department**. The two condition on different things, so they answer different questions, and both describe the data correctly. A reversal of this kind is known as Simpson's paradox.`,
    },
    {
      kind: 'read', phase: 'name',
      title: 'Two questions, one diagram',
      body: md`
A causal diagram for the admissions data. Gender $G$ can influence admission $A$ in two ways: directly, and through the choice of department $D$. Here $D$ is a **mediator**, a consequence of the exposure that lies on the way to the outcome (as in the lesson on post-treatment bias).

- The **total effect** of $G$ on $A$ runs along both paths. The gender-only model estimates it, if this diagram is right.
- The **direct effect** is what remains when the path through $D$ is closed. Conditioning on $D$ closes it, and that is what the department term $\delta_{\text{dept}}$ does.

So the two models are not rivals. Which one to report follows from which effect you want. That is a causal question, and the data cannot answer it for you.`,
      widget: c => ({ type: 'dag', params: { graph: c.graph, pos: c.pos, exposure: 'G', outcome: 'A', labels: c.labels, mode: 'view', showVerdict: false } }),
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example: one row of counts or nine rows of 0 and 1',
      body: c => md`
${c.ex.k} admissions out of ${c.ex.n} applications can be written as one aggregated row, "${c.ex.k} of ${c.ex.n}", or as nine rows such as 1, 1, 1, 1, 1, 1, 0, 0, 0. Do the two forms say the same thing about the admission probability $p$? Try $p = ${c.ex.p}$.`,
      lines: [
        c => md`Nine 0/1 rows: the probability of that one particular ordering is $${c.ex.p}^{${c.ex.k}} \times ${1 - c.ex.p}^{${c.ex.n - c.ex.k}} = ${fmt(c.one, 2)}$.`,
        c => md`The aggregated row does not care about the order. The number of orderings with ${c.ex.k} successes in ${c.ex.n} trials is $\frac{${c.ex.n}!}{${c.ex.k}!\,${c.ex.n - c.ex.k}!} = ${c.ways}$.`,
        c => md`Aggregated probability: ${c.ways} times the probability of one ordering.`,
        c => md`As deviance ($-2 \times$ log probability): ${c.devLong.toFixed(2)} for the nine rows, ${c.devAgg.toFixed(2)} for the aggregated row. The gap is $2\log ${c.ways} = ${c.devGap.toFixed(2)}$.`,
        c => md`Repeat with any other $p$ and the gap is again ${c.devGap.toFixed(2)}: the factor ${c.ways} does not involve $p$.`,
      ],
      ask: c => md`Why does the factor of ${c.ways} make no difference to the posterior for $p$?`,
      options: [
        { text: 'It multiplies the likelihood by the same constant at every value of p, and a constant cancels when the posterior is normalised', correct: true, why: md`The posterior is proportional to likelihood times prior. Scaling the likelihood by a number that does not depend on $p$ leaves the shape of the posterior, and so every estimate and interval, unchanged.` },
        { text: 'It does make a difference: nine rows hold more information than one', misconception: 'rows-are-information', why: md`The information is in the trials, not in how many rows they are spread over. One row that records 6 successes in 9 trials holds all nine trials.` },
        { text: 'Because 84 is small next to the number of applications', misconception: 'slip', why: md`Its size is irrelevant. Any factor, however large, cancels if it is the same for every value of $p$.` },
      ],
    },
    {
      kind: 'numeric', phase: 'practice', id: 'admit-odds-ratio', support: true,
      title: 'Your turn',
      body: c => md`
A binomial model of graduate admissions with one intercept per gender gives a contrast of $\alpha_\text{male} - \alpha_\text{female} = ${c.d7r.toFixed(2)}$ on the log-odds scale.

$$\text{odds ratio} = \exp(\alpha_\text{male} - \alpha_\text{female})$$

What is the odds ratio of admission, men against women?`,
      answer: c => ({ value: c.or7r, tol: 0.02 }),
      digits: 2,
      hints: [c => md`Compute $e^{${c.d7r.toFixed(2)}}$.`],
      feedback: {
        right: c => md`$e^{${c.d7r.toFixed(2)}} \approx ${c.or7r.toFixed(2)}$: overall, men's odds of admission were about ${c.or7r.toFixed(2)} times women's. That is a relative effect. On the probability scale the same model gives a difference of ${c.diffP7.mean.toFixed(2)} (89% interval ${c.diffP7.lo.toFixed(2)} to ${c.diffP7.hi.toFixed(2)}).`,
        wrong: c => md`Exponentiate the difference in log-odds: $e^{${c.d7r.toFixed(2)}} \approx ${c.or7r.toFixed(2)}$.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'within-dept-reading',
      body: c => md`
A binomial model of admissions to six departments has a term for gender and a term for department:

$$\text{logit}(p_i) = \alpha_{\text{gender}[i]} + \delta_{\text{dept}[i]}$$

It gives $\alpha_{\text{male}} - \alpha_{\text{female}} = ${c.diffA8.mean.toFixed(2)}$ on the log-odds scale (89% interval ${c.diffA8.lo.toFixed(2)} to ${c.diffA8.hi.toFixed(2)}). Without the department term the contrast was ${c.diffA7.mean.toFixed(2)}, and overall ${pct(c.mRate, 1)} of men and ${pct(c.fRate, 1)} of women were admitted.

Which reading of the estimate with the department term is right?`,
      options: c => [
        { text: `Among applicants to the same department, men's odds of admission are estimated at about ${c.or8.toFixed(2)} times women's, and the interval includes no difference`, correct: true, why: md`The department term compares like with like. $e^{${c.diffA8.mean.toFixed(2)}} \approx ${c.or8.toFixed(2)}$. On the probability scale the modelled gap is between ${Math.abs(100 * c.diffP8max).toFixed(1)} and ${Math.abs(100 * c.diffP8min).toFixed(1)} percentage points in women's favour, depending on the department, with every interval including zero.` },
        { text: 'The first model was wrong: men were not admitted at a higher rate overall', misconception: 'adjusted-is-truth', why: md`They were: ${pct(c.mRate, 1)} against ${pct(c.fRate, 1)}. The first model answered its own question correctly. The two models answer different questions.` },
        { text: 'This proves gender played no part in admissions', misconception: 'nonsig-means-no-effect', why: md`An interval that includes zero does not show the effect is zero. And this estimate concerns only what happens inside a department. Why women applied to the more selective departments is a separate matter that the model does not address.` },
      ],
      hints: [md`A coefficient in a model with $\delta_{\text{dept}}$ compares two applicants who share the same department.`],
    },
    {
      kind: 'choice', phase: 'practice', id: 'aggregated-vs-long',
      body: c => md`
A binomial model with gender and department terms was fitted to ${c.nRows} rows of counts (admissions out of applications). You could instead expand the table to one row per application: ${big(c.nLong)} rows, each with a 0 or 1.

Same model, same priors. How do the posterior estimates compare?`,
      options: [
        { text: 'They are the same', correct: true, why: md`A count of successes with its number of trials carries everything the binomial likelihood uses. Fitted both ways here, the largest difference in any coefficient or its standard deviation is below $10^{-6}$ (numerical noise). One caution: WAIC and PSIS are built from one log probability per row, so their values differ between the two forms and must not be compared across them.` },
        { text: 'The expanded data give narrower intervals, because there are many more rows', misconception: 'rows-are-information', why: md`The number of rows is not the amount of information. Twelve rows of counts already contain all the trials.` },
        { text: 'The aggregated data give different estimates, because adding up within a row loses information', why: md`Nothing the model needs is lost. The row keeps both the number of successes and the number of trials. What *would* lose information is turning each row into a proportion and dropping the number of trials.` },
      ],
      hints: [md`Does the order of the 0s and 1s within a department and gender tell you anything about the admission probability?`],
    },
    {
      kind: 'choice', phase: 'practice', id: 'dept-collider-u',
      title: 'A diagram with something missing',
      body: md`
Gender $G$ affects the department applied to, $D$, and may affect admission $A$ directly. Suppose there is also an unmeasured $U$ (say, academic preparation) that affects both the department a person applies to and whether they are admitted.

You condition on department, hoping for the direct effect of gender on admission. What happens? You can try it on the diagram.`,
      widget: c => ({ type: 'dag', params: { graph: c.graphU, pos: c.posU, exposure: 'G', outcome: 'A', unobserved: ['U'], labels: { ...c.labels, U: 'unmeasured' }, mode: 'condition', showVerdict: false } }),
      options: c => [
        { text: 'Conditioning on D opens a new non-causal path through U, so the estimate is no longer the direct effect', correct: true, why: md`$D$ is a collider on $G \rightarrow D \leftarrow U \rightarrow A$ (see the lesson on chains, forks and colliders). Inside one department, gender now carries information about $U$. In a simulated linear world built on this diagram with **no** direct effect at all, regressing $A$ on $G$ alone gives ${c.uTotal.toFixed(2)} (the true total effect is ${c.uTrueTotal}), and adding $D$ gives a "direct effect" of ${c.uDirect.toFixed(2)}.` },
        { text: 'Nothing changes: D still blocks the indirect path, which is all that matters', misconception: 'control-for-everything', why: md`It does block $G \rightarrow D \rightarrow A$. But $D$ now has two arrows pointing into it, from $G$ and from $U$, and conditioning on such a node opens the path that runs through it.` },
        { text: 'The total effect becomes biased too, so neither model can be used', why: md`In this diagram $U$ does not affect gender, so there is no backdoor path into $G$. The gender-only model still estimates the total effect.` },
      ],
      hints: [md`Look at the path $G \rightarrow D \leftarrow U \rightarrow A$. What kind of node is $D$ on it?`],
    },
    {
      kind: 'choice', phase: 'transfer', id: 'promotion-grades',
      title: 'Another table',
      body: c => md`
A firm reviews last year's promotions. Among junior staff ${pct(c.firm.rate.junior, 0)} were promoted and among senior staff ${pct(c.firm.rate.senior, 0)}, with the same rate for women and men within each grade. But ${c.firm.women.junior} of 100 women are junior, against ${c.firm.men.junior} of 100 men, so overall ${pct(c.firm.wRate, 0)} of women and ${pct(c.firm.mRate, 0)} of men were promoted.

The report concludes: "Within each grade the rates are identical, so gender plays no part in promotion here." What is the sound reading?`,
      options: c => [
        { text: 'The within-grade comparison shows no direct gap once grade is held fixed. The overall gap is real and runs through who holds which grade, which the report has not examined', correct: true, why: md`Grade sits between gender and promotion, as department did for admissions. Holding it fixed answers the direct question only (and only if nothing unmeasured drives both grade and promotion). The total gap of ${(100 * c.firm.gap).toFixed(0)} points arises because women are more often junior, and why that is so may itself involve gender.` },
        { text: 'The report is right: the comparison within grades is the correct one, and the overall gap is an artefact', misconception: 'adjusted-is-truth', why: md`Neither comparison is an artefact. Each conditions on something different and answers a different question. The within-grade one cannot speak to how people came to be in their grades.` },
        { text: 'The overall gap proves that the promotion panel favours men', misconception: 'total-is-direct', why: md`The overall gap is a total, through every path. Within a grade the panel promoted women and men at the same rate, so the gap does not come from the panel's decisions at that step.` },
        { text: 'The two results contradict each other, so one of the tables must contain an error', misconception: 'gap-in-whole-needs-gap-in-parts', why: md`They are arithmetically consistent: equal rates within grades, unequal shares of the grades. A gap in the whole does not need a gap in any part.` },
      ],
      hints: [md`Draw gender, grade and promotion as a diagram. Which path does holding grade fixed close?`],
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-admissions',
      title: 'From memory',
      body: md`Without looking back: in the admissions data, what do the gender-only model and the model with department each estimate, and when does conditioning on department fail to give the direct effect?`,
      model: md`
The gender-only model compares all men with all women. It estimates the total effect of gender on admission, which includes the path through the choice of department. The model with a department term compares applicants to the same department, which closes that path and leaves the direct effect. Both are correct answers to different questions, and the choice between them is causal, not a matter of fit.

Conditioning on department gives the direct effect only if nothing unmeasured affects both department and admission. If something does, department is a collider and conditioning on it opens a non-causal path.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: c => md`
- Counts out of totals are modelled directly: $A_i \sim \text{Binomial}(N_i, p_i)$, with $N_i$ free to differ by row. The posterior is the same as for one 0/1 row per trial. Never reduce the counts to proportions first.
- Overall, men were admitted more often by ${(100 * c.rawGap).toFixed(0)} percentage points. Within departments the estimated difference is small and its interval includes zero (log-odds ${c.diffA8.mean.toFixed(2)}).
- Both numbers are right. The first is a **total** effect, which includes the path through department choice. The second is a **direct** effect, with department held fixed. The reversal comes from what is conditioned on.
- Conditioning on a mediator gives the direct effect only if nothing unmeasured also drives the mediator and the outcome. Otherwise the mediator is a collider and conditioning on it biases the estimate.
- Which model to report follows from the causal question and the diagram, not from which one fits better.

Next: counts with no upper limit, and the Poisson model.`,
    },
  ],
};
