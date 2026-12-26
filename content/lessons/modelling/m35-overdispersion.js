import { md, fmt, pct } from '../../../app/runtime/md.js';

export default {
  id: 'm35-overdispersion',
  title: 'Over-dispersion: beta-binomial and gamma-Poisson',
  track: 'modelling',
  minutes: 14,
  question: 'A binomial model of twelve admission counts is very sure of a gender gap. How do you tell that its confidence rests on a spread the data do not have, and what do you fit instead?',
  summary: 'Recognise counts that vary more than a binomial or Poisson model allows, and model the extra variation with a beta-binomial or gamma-Poisson likelihood.',
  prereqs: ['m32-aggregated-binomial', 'm33-poisson'],
  sources: [{ book: 'sr', chapter: 12, section: '12.1' }, { note: '12 - Monsters and Mixtures' }],
  misconceptions: {
    'overdispersion-more-data': 'Expecting extra variation between units to shrink as each unit gets more observations',
    'mean-right-so-se-right': 'Trusting binomial or Poisson standard errors because the point estimate looks fine',
    'mixture-finds-cause': 'Thinking a beta-binomial or gamma-Poisson model identifies the cause of the extra variation or estimates each unit',
    'dispersion-moves-mean': 'Expecting a dispersion parameter to change the fitted mean rather than the expected scatter around it',
  },
  data: { ucb: 'rethinking/UCBadmit', kline: 'rethinking/Kline' },

  setup({ data, E }) {
    const S = E.summary, lp = E.fit.lp, logistic = E.special.logistic;

    // ---- UC Berkeley admissions, department ignored: 12 rows (6 departments x 2 genders) ----
    const rows = data.ucb.map(d => ({ label: `${d.dept} ${d['applicant.gender']}`, k: d.admit, n: d.applications, rate: d.admit / d.applications, g: d['applicant.gender'] === 'male' ? 0 : 1 }));
    const nApps = S.sum(rows.map(r => r.n)), pAll = S.sum(rows.map(r => r.k)) / nApps;
    const first = rows[0], firstBin = E.dist.binomial(first.n, pAll);
    const shared = rows.map(r => { const b = E.dist.binomial(r.n, pAll); return { lo: b.quantile(0.025), hi: b.quantile(0.975) }; });
    const nInsideShared = rows.filter((r, i) => r.k >= shared[i].lo && r.k <= shared[i].hi).length;
    const rateMin = Math.min(...rows.map(r => r.rate)), rateMax = Math.max(...rows.map(r => r.rate));

    // Binomial model with one intercept per gender (the model that is confounded by department).
    const qBin = E.fit.quap(t => rows.reduce((s, r) => s + lp.binomialLogit(r.k, r.n, t[r.g]), lp.normal(t[0], 0, 1.5) + lp.normal(t[1], 0, 1.5)), [0, 0], ['am', 'af']);
    // Beta-binomial: theta = phi + 2, phi ~ Exponential(1), fitted on log(phi) (the extra t[2] is the Jacobian).
    const qBB = E.fit.quap(t => {
      const phi = Math.exp(t[2]), th = phi + 2;
      return rows.reduce((s, r) => { const p = logistic(t[r.g]); return s + lp.betaBinomial(r.k, r.n, p * th, (1 - p) * th); },
        lp.normal(t[0], 0, 1.5) + lp.normal(t[1], 0, 1.5) + lp.exponential(phi, 1) + t[2]);
    }, [0, 0, 0], ['am', 'af', 'lphi']);
    // The same binomial model with an intercept per department and a male offset.
    const depts = [...new Set(data.ucb.map(d => d.dept))], di = data.ucb.map(d => depts.indexOf(d.dept));
    const qDept = E.fit.quap(t => rows.reduce((s, r, i) => s + lp.binomialLogit(r.k, r.n, t[di[i]] + (r.g === 0 ? t[6] : 0)), t.reduce((s, v) => s + lp.normal(v, 0, 1.5), 0)), [0, 0, 0, 0, 0, 0, 0]);
    const daDept = { mean: qDept.mode[6], sd: qDept.se[6] };
    const diff = q => ({ mean: q.mode[0] - q.mode[1], sd: Math.sqrt(q.cov[0][0] + q.cov[1][1] - 2 * q.cov[0][1]) });
    const daBin = diff(qBin), daBB = diff(qBB);
    const z89 = 1.5982;
    const daBBlo = daBB.mean - z89 * daBB.sd, daBBhi = daBB.mean + z89 * daBB.sd;
    const theta = Math.exp(qBB.coef.lphi) + 2;
    const bbDraws = qBB.sample(4000, 'm35-bb');
    const thetaMean = S.mean(bbDraws.map(d => Math.exp(d.lphi) + 2));
    // 89% predictive range of each row's admission rate at the posterior mode (parameter uncertainty ignored).
    const ppc = {
      binomial: rows.map(r => { const b = E.dist.binomial(r.n, logistic(qBin.mode[r.g])); return { lo: b.quantile(0.055) / r.n, hi: b.quantile(0.945) / r.n, mid: b.mean / r.n }; }),
      'beta-binomial': rows.map(r => { const p = logistic(qBB.mode[r.g]), b = E.dist.betaBinomial(r.n, p * theta, (1 - p) * theta); return { lo: b.quantile(0.055) / r.n, hi: b.quantile(0.945) / r.n, mid: p }; }),
    };
    const inside = m => rows.filter((r, i) => r.rate >= ppc[m][i].lo && r.rate <= ppc[m][i].hi).length;
    const nInside = { binomial: inside('binomial'), 'beta-binomial': inside('beta-binomial') };

    // ---- The dispersion slider: 20 trials, mean probability 0.4 ----
    const wN = 20, wP = 0.4, sdBin = Math.sqrt(wN * wP * (1 - wP)), sdBin2 = (2 * sdBin).toFixed(2);
    const bbSd = th => Math.sqrt(E.dist.betaBinomial(wN, wP * th, (1 - wP) * th).variance);
    const thetaDouble = Math.round(((wN - 4) / 3) * 10) / 10;           // (theta + n) / (theta + 1) = 4
    const bbExtreme = th => { const d = E.dist.betaBinomial(wN, wP * th, (1 - wP) * th); return d.cdf(2) + 1 - d.cdf(13); };
    const binExtreme = (() => { const d = E.dist.binomial(wN, wP); return d.cdf(2) + 1 - d.cdf(13); })();

    // ---- Gamma-Poisson ----
    const gpEx = { mu: 30, phi: 5 }; gpEx.variance = gpEx.mu + gpEx.mu ** 2 / gpEx.phi;
    // Oceanic tools: lambda = exp(a[contact]) * population^b[contact] / g, as in the notes. b, g, phi on the log scale.
    const kl = data.kline.map(d => ({ culture: d.culture, pop: d.population, tools: d.total_tools, c: d.contact === 'high' ? 1 : 0 }));
    const lam = (t, d) => (Math.exp(t[d.c]) * d.pop ** Math.exp(t[2 + d.c])) / Math.exp(t[4]);
    const prior = t => lp.normal(t[0], 1, 1) + lp.normal(t[1], 1, 1) + [2, 3, 4].reduce((s, j) => s + lp.exponential(Math.exp(t[j]), 1) + t[j], 0);
    const qP = E.fit.quap(t => kl.reduce((s, d) => s + lp.poisson(d.tools, lam(t, d)), prior(t)), [1, 1, -1.5, -1.5, 0], ['a0', 'a1', 'lb0', 'lb1', 'lg']);
    const qG = E.fit.quap(t => { const phi = Math.exp(t[5]); return kl.reduce((s, d) => s + lp.gammaPoisson(d.tools, lam(t, d), phi), prior(t) + lp.exponential(phi, 1) + t[5]); },
      [1, 1, -1.5, -1.5, 0, 0], ['a0', 'a1', 'lb0', 'lb1', 'lg', 'lphi']);
    const phiK = Math.exp(qG.coef.lphi);
    const bInt = q => ({ mid: Math.exp(q.coef.lb0), lo: Math.exp(q.coef.lb0 - z89 * q.se[2]), hi: Math.exp(q.coef.lb0 + z89 * q.se[2]) });
    const bP = bInt(qP), bG = bInt(qG);
    const klP = kl.map(d => { const m = lam(qP.mode, d), b = E.dist.poisson(m); return { m, lo: b.quantile(0.055), hi: b.quantile(0.945) }; });
    const klG = kl.map(d => { const m = lam(qG.mode, d), b = E.dist.negBinomial(m, phiK); return { m, lo: b.quantile(0.055), hi: b.quantile(0.945) }; });
    const outside = pr => kl.filter((d, i) => d.tools < pr[i].lo || d.tools > pr[i].hi).map(d => d.culture);
    const outP = outside(klP), outG = outside(klG);
    const iT = kl.findIndex(d => d.culture === 'Trobriand');

    // ---- Practice: a count that is uniform over 0..10 (p-bar 0.5, theta 2) ----
    const pr = { n: 10, p: 0.5, theta: 2 };
    pr.binVar = pr.n * pr.p * (1 - pr.p); pr.factor = (pr.theta + pr.n) / (pr.theta + 1);
    pr.variance = E.dist.betaBinomial(pr.n, pr.p * pr.theta, (1 - pr.p) * pr.theta).variance;

    // ---- Transfer: simulated exam passes in 24 schools whose pass probabilities differ ----
    const rs = new E.RNG('m35-schools'), schTheta = 8, schP = 0.7;
    const schools = Array.from({ length: 24 }, () => { const n = 40 + rs.int(81), k = rs.betaBinomial(n, schP * schTheta, (1 - schP) * schTheta); return { n, k }; });
    const schN = S.sum(schools.map(o => o.n)), schRate = S.sum(schools.map(o => o.k)) / schN;
    const schDisp = schools.reduce((t, o) => t + (o.k - o.n * schRate) ** 2 / (o.n * schRate * (1 - schRate)), 0) / (schools.length - 1);
    const schMin = Math.min(...schools.map(o => o.k / o.n)), schMax = Math.max(...schools.map(o => o.k / o.n));

    const ci = d => ({ mid: d.mean, lo: d.mean - z89 * d.sd, hi: d.mean + z89 * d.sd });
    const forest = { bin: ci(daBin), dept: ci(daDept), bb: ci(daBB) };

    return { rows, nApps, pAll, first, firstMean: firstBin.mean, firstSd: Math.sqrt(firstBin.variance), shared, nInsideShared, rateMin, rateMax,
      qBin, qBB, daBin, daBB, daDept, daBBlo, daBBhi, theta, thetaMean, ppc, nInside,
      wN, wP, sdBin, sdBin2, bbSd, thetaDouble, bbExtreme, binExtreme, gpEx,
      kl, phiK, bP, bG, klP, klG, outP, outG, iT, pr, schools, schN, schRate, schDisp, schMin, schMax, forest };
  },

  claims: [
    c => c.rows.length === 12 && c.nApps === 4526 && Math.abs(c.pAll - 0.388) < 0.001,
    c => c.nInsideShared === 2,                                        // only 2 of 12 rows fit one shared probability
    c => c.first.label === 'A male' && c.first.k === 512 && c.first.k > c.firstMean + 10 * c.firstSd,
    c => c.daBin.mean > 0.5 && c.daBin.sd < 0.08,                      // binomial: confident male advantage
    c => c.daDept.mean < 0 && c.daDept.mean > -0.3 && c.daDept.sd < 0.1,   // with department: no male advantage
    c => Math.abs(c.daBB.mean) < 0.2 && c.daBB.sd > 0.4,               // beta-binomial: small and very uncertain
    c => c.daBBlo < 0 && c.daBBhi > 0,
    c => c.theta > 2 && c.theta < 5,
    c => c.nInside.binomial <= 3 && c.nInside['beta-binomial'] >= 11,
    c => Math.abs(c.bbSd(c.thetaDouble) / c.sdBin - 2) < 0.05,
    c => c.bbSd(1000) / c.sdBin < 1.02 && c.bbSd(40) / c.sdBin > 1.1,
    c => c.bbExtreme(c.thetaDouble) > 10 * c.binExtreme,
    c => c.gpEx.variance === 210,
    c => c.phiK > 1 && c.phiK < 20,
    c => (c.bG.hi - c.bG.lo) > 1.5 * (c.bP.hi - c.bP.lo),              // gamma-Poisson is less sure about the exponent
    c => c.outP.includes('Trobriand') && c.outP.length > c.outG.length && !c.outG.includes('Trobriand'),
    c => c.daBBlo < c.daDept.mean && c.daDept.mean < c.daBBhi,         // the beta-binomial interval contains the with-department answer
    c => c.forest.bin.lo > 0,
    c => Math.abs(c.thetaMean - c.theta) < 1.5 && c.thetaMean > 2,
    c => Math.abs(c.pr.variance - 10) < 1e-9 && c.pr.factor === 4 && c.pr.binVar === 2.5,
    c => c.schools.length === 24 && c.schDisp > 3 && c.schMax - c.schMin > 0.3,
  ],

  steps: [
    {
      kind: 'read', phase: 'hook',
      title: 'Twelve rows, one probability?',
      body: c => md`
The UC Berkeley admissions table has 12 rows: six departments, each split by applicant gender. In total ${pct(c.pAll, 1)} of the ${c.nApps.toLocaleString('en-US')} applications were admitted.

Suppose you ignore department and model every row as binomial with **one shared probability** of ${fmt(c.pAll, 3)}. A binomial model does not only fix the mean of a count. It also fixes its spread: the variance must be $np(1-p)$, with nothing left to tune.

Take the first row: ${c.first.n} male applicants to department A. The shared-probability model expects about ${fmt(c.firstMean, 0)} admissions, give or take ${fmt(c.firstSd, 0)} (one standard deviation). The table says **${c.first.k}**.`,
    },
    {
      kind: 'predict', phase: 'hook',
      title: 'How many rows fit?',
      body: c => md`
For each of the 12 rows, compute the range that holds the central 95% of a binomial count with that row's number of applications and the shared probability ${fmt(c.pAll, 3)}.

If the model were right, you would expect 11 or 12 of the rows to fall inside their range. How many do?`,
      input: 'numeric',
      answer: c => ({ value: c.nInsideShared, tol: 1 }),
      digits: 0,
      reveal: c => md`
The observed admission rates run from ${pct(c.rateMin, 0)} to ${pct(c.rateMax, 0)}, far more spread than sampling noise around one probability can produce, so nearly every row misses its range.

Counts that vary more than the binomial (or Poisson) variance allows are **over-dispersed**. The usual cause is that the rows do not share one probability. Something the model leaves out, here the department, makes the probability differ from row to row.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'Let the probability vary',
      body: c => md`
Take that cause literally: give each row **its own** probability of success, drawn from a distribution with average ${c.wP}, then draw a count out of ${c.wN} trials with it. A number $\theta$ sets how tightly the rows' probabilities cluster around the average: large $\theta$, rows nearly alike.

Bars: the resulting distribution of the count. Dots: the plain binomial with ${c.wN} trials and probability ${c.wP}, whose SD is ${fmt(c.sdBin, 2)}.

Watch the mean and the tails as you move $\theta$.`,
      widget: c => ({
        type: 'dist',
        params: {
          family: 'betaBinomial',
          controls: [{ id: 'theta', label: 'dispersion θ', min: 0.5, max: 60, step: 0.1, value: 40 }],
          args: s => [c.wN, c.wP * s.theta, (1 - c.wP) * s.theta],
          x: [0, c.wN], yMax: 0.2, xLabel: `successes out of ${c.wN}`,
          compare: () => [{ family: 'binomial', args: [c.wN, c.wP], label: 'binomial, same mean' }],
        },
      }),
      goal: c => `Lower θ until the SD of the bars is twice the binomial's (about ${c.sdBin2}).`,
      done: (c, w) => Math.abs(w.sd / c.sdBin - 2) < 0.1,
      solution: c => ({ theta: c.thetaDouble }),
      feedback: {
        right: c => md`
The mean has not moved, but the tails are much heavier: a count of 2 or fewer, or 14 or more, has probability ${pct(c.bbExtreme(c.thetaDouble), 0)} at $\theta = ${fmt(c.thetaDouble, 1)}$ against ${pct(c.binExtreme, 1)} under the binomial.

Slide $\theta$ back up and the bars settle onto the dots: the binomial is the limit in which every row has the same probability.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'The beta-binomial',
      body: c => md`
The distribution you just moved is the [[b:beta-binomial]]. Each row's probability is drawn from a beta distribution with

- mean $\bar p$, the average probability across rows;
- **dispersion parameter** $\theta$: large $\theta$, rows nearly alike; small $\theta$, rows very different. (With $\bar p = 0.5$, $\theta = 2$ makes every probability from 0 to 1 equally likely.)

The per-row probabilities are never seen. The model averages over them. The count keeps the binomial mean $n\bar p$, and its variance is the [[c:binomial]] variance times a factor that grows as $\theta$ falls:

$$\qb{\text{variance}} = \qc{n\bar p(1-\bar p)}\times\frac{\theta + n}{\theta + 1}$$

In the figure $\theta = ${fmt(c.thetaDouble, 1)}$ and $n = ${c.wN}$: the factor is about 4, so the [[b:bars]] have twice the SD of the [[c:dots]].`,
      widget: c => ({
        type: 'dist',
        params: {
          family: 'betaBinomial',
          args: () => [c.wN, c.wP * c.thetaDouble, (1 - c.wP) * c.thetaDouble],
          x: [0, c.wN], yMax: 0.2, xLabel: `successes out of ${c.wN}`,
          compare: () => [{ family: 'binomial', args: [c.wN, c.wP], label: 'binomial, same mean' }],
        },
      }),
    },
    {
      kind: 'read', phase: 'name',
      title: 'The gamma-Poisson',
      body: c => md`
The same idea for counts with no upper limit. A [[c:Poisson]] count has variance equal to its mean $\lambda$. In the [[b:gamma-Poisson]] model (also called negative binomial) each observation gets its own rate, drawn from a gamma distribution with mean $\lambda$. The count keeps the mean $\lambda$ and has

$$\qb{\text{variance}} = \qc{\lambda} + \frac{\lambda^2}{\phi}$$

Here the direction is reversed: a **small** $\phi$ means more dispersion, and a very large $\phi$ gives back the Poisson. The excess grows with the square of the mean, so over-dispersion shows most in large counts.

The figure has $\lambda = ${c.gpEx.mu}$. Move $\phi$ to see both ends.`,
      widget: c => ({
        type: 'dist',
        params: {
          family: 'negBinomial',
          controls: [{ id: 'phi', label: 'dispersion φ', min: 1, max: 200, step: 1, value: c.gpEx.phi }],
          args: s => [c.gpEx.mu, s.phi],
          x: [0, 80], yMax: 0.08, xLabel: 'count',
          compare: () => [{ family: 'poisson', args: [c.gpEx.mu], label: 'Poisson, same mean' }],
        },
      }),
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example: the gender gap, refitted',
      body: c => md`
The 12 admission rows, department still ignored. Estimate the difference in log-odds of admission, male minus female, first with a binomial model and then with a beta-binomial. Each has one intercept per gender. (Fitted by quadratic approximation, the beta-binomial on $\log(\theta - 2)$, so the numbers are approximate. Bars in the figure are 89% intervals.)`,
      widget: c => ({
        type: 'fnplot',
        params: {
          height: 220, margin: { left: 170 },
          view: () => ({
            x: [-1.3, 1.3], y: [-0.6, 2.6], xLabel: 'log-odds of admission, male minus female',
            yCats: ['binomial + department', 'beta-binomial', 'binomial'],
            intervals: [
              { y: 2, ...c.forest.bin, color: 1 },
              { y: 1, ...c.forest.bb, color: 0 },
              { y: 0, ...c.forest.dept, color: 'var(--muted)' },
            ],
            vlines: [{ x: 0, dash: true }],
          }),
        },
      }),
      lines: [
        c => md`**Binomial:** difference ${fmt(c.daBin.mean, 2)}, standard error ${fmt(c.daBin.sd, 2)}. A confident male advantage.`,
        c => md`That model assumes every row of one gender shares one probability. The observed rates run from ${pct(c.rateMin, 0)} to ${pct(c.rateMax, 0)}, so the assumption fails and the standard error cannot be trusted.`,
        c => md`**Beta-binomial**, with $\theta = \phi + 2$ and $\phi \sim \text{Exponential}(1)$ so that $\theta$ stays above 2: the fit puts $\theta$ near ${fmt(c.theta, 1)} (posterior mode), close to the minimum. The rows' probabilities are spread over most of the range.`,
        c => md`Its difference is ${fmt(c.daBB.mean, 2)}, standard error ${fmt(c.daBB.sd, 2)}: an 89% interval from ${fmt(c.daBBlo, 2)} to ${fmt(c.daBBhi, 2)}, easily spanning zero.`,
        c => md`Check against a model that knows the cause: a binomial with an intercept per department gives ${fmt(c.daDept.mean, 2)}, standard error ${fmt(c.daDept.sd, 2)}. The beta-binomial interval contains it. The first binomial interval does not.`,
      ],
      ask: md`Both models saw the same 12 rows and have the same two intercepts. Why does the beta-binomial hold the gender difference so much less firmly?`,
      options: [
        { text: 'It lets rows of the same gender have different probabilities, so the 12 rows count as 12 noisy looks at two averages and not as 4,526 independent applications', correct: true, why: md`The binomial's precision came from treating every application as an independent draw with its gender's probability. Once rows may differ for reasons the model does not include, most of that precision goes. The wide interval does not show that there is no gender difference: it is wide in both directions.` },
        { text: 'It has worked out which department each row belongs to and adjusted for it', misconception: 'mixture-finds-cause', why: md`It knows nothing about departments and estimates no row's own probability. It only stops assuming that rows of the same gender are alike. The model with department gets a narrow interval. The beta-binomial gets a wide one.` },
        { text: 'It has one more parameter, and every extra parameter widens the intervals of the others by about this much', why: md`One parameter on 12 rows does not triple a standard error by itself. What matters is what $\theta$ says: with $\theta$ near 2, rows vary enormously around their gender's average.` },
      ],
    },
    {
      kind: 'numeric', phase: 'practice', id: 'betabinomial-variance', support: true,
      title: 'A beta-binomial variance',
      body: c => md`
A beta-binomial count has $n = ${c.pr.n}$ trials, average probability $\bar p = ${c.pr.p}$ and dispersion $\theta = ${c.pr.theta}$.

$$\text{variance} = n\bar p(1-\bar p)\times\frac{\theta + n}{\theta + 1}$$

The binomial part is $${c.pr.n} \times ${c.pr.p} \times ${1 - c.pr.p} = ${c.pr.binVar}$. What is the variance of the count?`,
      answer: c => ({ value: c.pr.variance, tol: 0.05 }),
      digits: 1,
      hints: [c => md`The factor is $(${c.pr.theta} + ${c.pr.n})/(${c.pr.theta} + 1)$.`],
      feedback: {
        right: c => md`$${c.pr.binVar} \times ${c.pr.factor} = ${fmt(c.pr.variance, 0)}$, four times the binomial variance. With $\bar p = 0.5$ and $\theta = 2$ every probability is equally likely, and then every count from 0 to ${c.pr.n} is equally likely too.`,
        wrong: c => md`Multiply the binomial variance ${c.pr.binVar} by the factor $(${c.pr.theta} + ${c.pr.n})/(${c.pr.theta} + 1) = ${c.pr.factor}$.`,
      },
    },
    {
      kind: 'numeric', phase: 'practice', id: 'gammapoisson-variance',
      title: 'A gamma-Poisson variance',
      body: c => md`A gamma-Poisson (negative binomial) count has mean $\lambda = ${c.gpEx.mu}$ and dispersion $\phi = ${c.gpEx.phi}$. What is its variance?`,
      answer: c => ({ value: c.gpEx.variance, tol: 0.5 }),
      digits: 0,
      hints: [md`The Poisson variance is the mean. The gamma-Poisson adds a term to it.`, md`$\text{variance} = \lambda + \lambda^2/\phi$.`],
      feedback: {
        right: c => md`$${c.gpEx.mu} + ${c.gpEx.mu}^2/${c.gpEx.phi} = ${c.gpEx.variance}$, seven times the Poisson variance of ${c.gpEx.mu}.`,
        wrong: c => md`$\lambda + \lambda^2/\phi = ${c.gpEx.mu} + ${c.gpEx.mu ** 2}/${c.gpEx.phi}$. The second term is the excess over the Poisson variance.`,
      },
    },
    {
      kind: 'interact', phase: 'practice', id: 'ppc-admission-rows',
      title: 'Which model expects these rows?',
      body: md`
The UC Berkeley admissions table: 12 rows (six departments by applicant gender), modelled with one intercept per gender and no department.

Dots: the observed admission rate in each row. Bars: the range in which the fitted model expects 89% of such rows to fall (computed at the posterior mode, ignoring parameter uncertainty).

**Select the model whose ranges contain at least 10 of the 12 observed rates.**`,
      widget: c => ({
        type: 'fnplot',
        params: {
          controls: [{ id: 'model', label: 'model', options: ['binomial', 'beta-binomial'], value: 'binomial' }],
          height: 400,
          view: s => {
            const pr = c.ppc[s.model], n = c.rows.length, y = i => n - 1 - i;
            return {
              x: [0, 1], y: [-0.7, n - 0.3], xLabel: 'admission rate', yCats: c.rows.map(r => r.label).reverse(),
              intervals: pr.map((p, i) => ({ y: y(i), lo: p.lo, hi: p.hi, color: 1 })),
              points: [{ xs: c.rows.map(r => r.rate), ys: c.rows.map((r, i) => y(i)), color: 0, r: 4.5 }],
              readout: md`**${s.model}**: ${c.nInside[s.model]} of ${n} observed rates fall inside the model's 89% range.`,
              out: { inside: c.nInside[s.model] },
            };
          },
        },
      }),
      check: (c, w) => (w.inside >= 10 ? true : { ok: false, msg: md`Only ${w.inside} of 12 rows fall inside these ranges. The ranges are narrow because this model allows only binomial scatter around one probability per gender.` }),
      solution: () => ({ model: 'beta-binomial' }),
      hints: [md`Which model expects rows of the same gender to differ from one another?`],
      feedback: {
        right: c => md`The binomial's ranges are narrow, and ${12 - c.nInside.binomial} of 12 rows miss them. The beta-binomial's ranges are very wide, and ${c.nInside['beta-binomial']} of 12 rows fall inside. Wide is the accurate description here: without department, the model cannot say where a row will land, and it says so.`,
        wrong: md`Count the dots that sit on their bar.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'kline-gamma-poisson',
      title: 'Tools, refitted',
      body: c => md`
The Oceanic tools data: 10 island societies, the number of tool types in each, modelled from population size and contact rate. Under a Poisson model the Trobriand islands are expected to have about ${fmt(c.klP[c.iT].m, 0)} tool types, with an 89% predictive range of ${c.klP[c.iT].lo} to ${c.klP[c.iT].hi}. They have ${c.kl[c.iT].tools}.

The mean model is the power-law form $\lambda = e^{\alpha}P^{\beta}/\gamma$ from the Poisson lesson, with $P$ the raw population. You keep that mean and swap the Poisson likelihood for a gamma-Poisson. What changes most?`,
      options: [
        { text: 'The uncertainty: wider predictive ranges and a less precisely estimated effect of population', correct: true, why: c => md`
The fit gives $\phi \approx ${fmt(c.phiK, 1)}$ (posterior mode, quadratic approximation), far from the large values that would mean the Poisson is adequate. The 89% range for the Trobriand islands becomes ${c.klG[c.iT].lo} to ${c.klG[c.iT].hi}, and societies outside their range drop from ${c.outP.length} of 10 to ${c.outG.length}.

For low-contact societies the exponent on population is ${fmt(c.bP.mid, 2)} (89% interval ${fmt(c.bP.lo, 2)} to ${fmt(c.bP.hi, 2)}) under Poisson and ${fmt(c.bG.mid, 2)} (${fmt(c.bG.lo, 2)} to ${fmt(c.bG.hi, 2)}) under gamma-Poisson. A model that expects more scatter treats each society as weaker evidence about the trend.` },
        { text: 'The fitted curve: it bends to pass close to every society, including the Trobriand islands', misconception: 'dispersion-moves-mean', why: md`The model for the mean is the same in both fits. $\phi$ changes how much scatter around the mean is expected. It gives the mean no extra freedom to chase single points.` },
        { text: 'Nothing: 10 observations are too few for a dispersion parameter to make any difference', why: md`Ten points do not pin $\phi$ down well, but they are enough to show that the Poisson spread is too narrow, and the wider spread changes every interval.` },
      ],
      hints: [md`Which part of the model does $\phi$ enter: the mean, or the variance around it?`],
    },
    {
      kind: 'choice', phase: 'transfer', id: 'schools-dispersion',
      title: 'A different table',
      body: c => md`
**Simulated data:** ${c.schools.length} schools enter between 40 and 120 pupils each for the same exam. Overall ${pct(c.schRate, 0)} of the ${c.schN.toLocaleString('en-US')} pupils pass, and the schools' pass rates run from ${pct(c.schMin, 0)} to ${pct(c.schMax, 0)}.

A dispersion statistic (Pearson chi-square divided by its degrees of freedom) is about 1 when counts scatter as one shared probability predicts. Here it is **${fmt(c.schDisp, 1)}**.

An analyst wants a standard error for the overall pass rate. What is the sound reading?`,
      options: [
        { text: 'Schools have different pass probabilities for reasons not in the model, so the model should let the probability vary between schools, and the binomial standard error is too small', correct: true, why: md`Over-dispersion is heterogeneity the model leaves out. A beta-binomial lets each school draw its own pass probability, and the uncertainty about the average then reflects the number of schools and not thousands of interchangeable pupils. (The data were simulated exactly that way.)` },
        { text: 'The pass rates are noisy because schools are small, and entering more pupils per school would bring the statistic back to 1', misconception: 'overdispersion-more-data', why: md`The statistic already allows for each school's size. More pupils make each school's rate more precise, which makes real differences between schools easier to see. Over-dispersion does not shrink with sample size.` },
        { text: 'The pooled pass rate is a fine estimate of the average, so its binomial standard error can be used as it is', misconception: 'mean-right-so-se-right', why: md`The point estimate may be fine, but a binomial standard error assumes binomial variance. With several times that variance in the data it is too small, as it was for the admissions gender gap.` },
        { text: 'A beta-binomial fit will show which schools are better than average', misconception: 'mixture-finds-cause', why: md`It describes how much schools vary. It does not estimate any school's own probability or say why schools differ. Multilevel models do the first of these.` },
      ],
      hints: [md`Recall what made the 12 admission rows vary more than one shared probability allowed.`],
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-overdispersion',
      title: 'From memory',
      body: md`Without looking back: what is over-dispersion and what usually causes it? How do the beta-binomial and the gamma-Poisson deal with it, which way does each dispersion parameter run, and what happens to your intervals if you ignore it?`,
      model: md`
Over-dispersion is counts varying more than a binomial or Poisson model allows, given the mean. The usual cause is heterogeneity the model leaves out: units that do not share one probability or rate.

The beta-binomial gives each row its own probability from a beta distribution (mean $\bar p$, dispersion $\theta$, smaller $\theta$ means more spread). The gamma-Poisson gives each row its own rate from a gamma distribution, with variance $\lambda + \lambda^2/\phi$ (smaller $\phi$ means more spread). Both keep the mean and widen the variance.

Ignoring over-dispersion makes intervals too narrow. These models describe the extra variation without explaining it or estimating each row.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: c => md`
- Binomial and Poisson models fix the variance once the mean is known. Counts that vary more are **over-dispersed**, and the usual reason is **heterogeneity the model leaves out**: units that do not share one probability or rate.
- The **beta-binomial** gives each row its own probability from a beta distribution with mean $\bar p$ and dispersion $\theta$. Smaller $\theta$, more spread.
- The **gamma-Poisson** gives each row its own rate. Variance $\lambda + \lambda^2/\phi$. Smaller $\phi$, more spread.
- Ignoring over-dispersion makes intervals too narrow: the admissions gender difference went from ${fmt(c.daBin.mean, 2)} (standard error ${fmt(c.daBin.sd, 2)}) to ${fmt(c.daBB.mean, 2)} (standard error ${fmt(c.daBB.sd, 2)}).
- These models describe the extra variation without explaining it, and they do not estimate each row's own probability.

Next: zero inflation, a mixture of two processes that both produce zeros.`,
    },
  ],
};
