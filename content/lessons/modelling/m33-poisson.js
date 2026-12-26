import { md, fmt, pct } from '../../../app/runtime/md.js';

const big = n => (Number.isFinite(n) ? Math.round(n).toLocaleString('en-GB') : '–');

export default {
  id: 'm33-poisson',
  title: 'Poisson regression and offsets',
  track: 'modelling',
  minutes: 13,
  question: 'How do you model a count that has no upper limit, read its coefficients, and compare counts that were collected over different lengths of time?',
  summary: 'Fit and read a Poisson regression with a log link, choose priors by simulating on the count scale, and use an offset when exposure differs between observations.',
  prereqs: ['m32-aggregated-binomial', 'f03-discrete'],
  sources: [
    { book: 'sr', chapter: 11, section: '11.2' },
    { note: '11a - God Spiked the Integers - Binomial and Poisson Regression' },
  ],
  misconceptions: {
    'log-coef-is-additive': 'Reading a coefficient on the log scale as a fixed number of extra counts per unit',
    'prior-median-is-mean': 'Judging a prior on the log scale by its centre and ignoring what exponentiating does to its upper half',
    'divide-by-exposure-first': 'Dividing counts by exposure before fitting, instead of modelling the count with an offset',
    'model-knows-exposure': 'Assuming a model accounts for unequal observation windows it was never told about',
    'offset-is-estimated': 'Treating the offset as a slope to be estimated instead of a known term with coefficient 1',
  },
  data: { d: 'rethinking/Kline' },

  setup({ data, E }) {
    const d = data.d, S = E.summary, N01 = E.dist.normal(0, 1);
    const draws = (fit, seed, k = 2000) => { const L = E.linalg.cholesky(fit.cov), r = new E.RNG(seed); return Array.from({ length: k }, () => r.mvnormal(fit.beta, L)); };
    const pi89 = xs => S.pi(xs, 0.89);

    // Priors on the log scale. If alpha ~ Normal(m, s) then lambda = exp(alpha) is log-normal.
    const flat = { m: 0, s: 10 }, weak = { m: 3, s: 0.5 };
    const lnMean = p => Math.exp(p.m + p.s ** 2 / 2);
    const flatMean = lnMean(flat), weakMean = lnMean(weak);
    const flatBelow1 = N01.cdf((Math.log(1) - flat.m) / flat.s), flatAbove1000 = 1 - N01.cdf((Math.log(1000) - flat.m) / flat.s);
    const z89 = N01.quantile(0.945), weakLo = Math.exp(weak.m - z89 * weak.s), weakHi = Math.exp(weak.m + z89 * weak.s);

    // Prior predictive curves: fixed standard-normal draws, rescaled by whichever prior is chosen.
    const rz = new E.RNG('m33-prior'), zA = Array.from({ length: 1000 }, () => rz.normal()), zB = zA.map(() => rz.normal());
    const priors = { a: { 'Normal(0, 10)': flat, 'Normal(3, 0.5)': weak }, b: { 'Normal(0, 10)': { m: 0, s: 10 }, 'Normal(0, 0.2)': { m: 0, s: 0.2 } } };
    const priorCurves = (ka, kb) => {
      const pa = priors.a[ka], pb = priors.b[kb];
      const ab = zA.map((z, i) => [pa.m + pa.s * z, pb.m + pb.s * zB[i]]);
      const sane = ab.filter(([a, b]) => Math.exp(a + 2 * Math.abs(b)) <= 100 && Math.exp(a - 2 * Math.abs(b)) >= 1).length / ab.length;
      return { ab, sane };
    };
    const saneGrid = Object.keys(priors.a).map(ka => Object.keys(priors.b).map(kb => priorCurves(ka, kb).sane));

    // Oceanic tool kits: tools ~ Poisson, log lambda = a[contact] + b[contact] * P, P = standardised log population.
    const logPop = d.map(r => Math.log(r.population)), mLog = S.mean(logPop), sLog = S.sd(logPop);
    const P = logPop.map(v => (v - mLog) / sLog), high = d.map(r => (r.contact === 'high' ? 1 : 0)), T = d.map(r => r.total_tools);
    const X = d.map((_, i) => [1 - high[i], high[i], (1 - high[i]) * P[i], high[i] * P[i]]);
    const fit = E.fit.glm(X, T, { family: 'poisson', prior: { mean: [3, 3, 0, 0], sd: [0.5, 0.5, 0.2, 0.2] } });
    const [aLow, aHigh, bLow, bHigh] = fit.beta;
    const post = draws(fit, 'm33-kline');
    const pMax = (Math.log(300000) - mLog) / sLog, yMax = 120;
    const grid = S.linspace(-1.6, pMax, 60);
    const band = g => { const q = grid.map(x => pi89(post.map(v => Math.exp(v[g] + v[2 + g] * x)))); return { mean: grid.map(x => S.mean(post.map(v => Math.exp(v[g] + v[2 + g] * x)))), lo: q.map(v => v[0]), hi: q.map(v => Math.min(v[1], yMax)) }; };
    const bands = [band(0), band(1)];
    const popOf = p => Math.exp(mLog + p * sLog);
    const crossP = (aHigh - aLow) / (bLow - bHigh), crossPop = popOf(crossP);
    const maxHighPop = Math.max(...d.filter((_, i) => high[i]).map(r => r.population));
    const hawaii = d.find(r => r.culture === 'Hawaii'), pHawaii = (Math.log(hawaii.population) - mLog) / sLog;
    const hawaiiLow = Math.exp(aLow + bLow * pHawaii), hawaiiHigh = Math.exp(aHigh + bHigh * pHawaii);
    // Reading the coefficients, with the numbers as they would be printed.
    const bLowR = S.round(bLow, 2), multLowR = Math.exp(bLowR), bHighR = S.round(bHigh, 2), multHighR = Math.exp(bHighR);
    const lam = [0, 1, 2].map(p => Math.exp(aLow + bLow * p));
    const lam1R = S.round(lam[1], 1), next = lam1R * S.round(multLowR, 2);

    // Scientific (power-law) mean: lambda = exp(a[contact]) * population^b[contact] / g, as SR 11.2.1. a ~ N(1, 1); b, g ~ Exp(1) on the log scale.
    const lp = E.fit.lp, kl = d.map((r, i) => ({ culture: r.culture, pop: r.population, tools: r.total_tools, c: high[i] }));
    const plam = (t, r) => (Math.exp(t[r.c]) * r.pop ** Math.exp(t[2 + r.c])) / Math.exp(t[4]);
    const fitPow = rows => E.fit.quap(t => rows.reduce((s, r) => s + lp.poisson(r.tools, plam(t, r)), lp.normal(t[0], 1, 1) + lp.normal(t[1], 1, 1) + [2, 3, 4].reduce((s2, j) => s2 + lp.exponential(Math.exp(t[j]), 1) + t[j], 0)), [1, 1, -1.5, -1.5, 0], ['a0', 'a1', 'lb0', 'lb1', 'lg']);
    const iH = d.findIndex(r => r.culture === 'Hawaii'), keep = d.map((_, i) => i !== iH);
    const fitNoH = E.fit.glm(X.filter((_, i) => keep[i]), T.filter((_, i) => keep[i]), { family: 'poisson', prior: { mean: [3, 3, 0, 0], sd: [0.5, 0.5, 0.2, 0.2] } });
    const bLowNoH = fitNoH.beta[2];
    const qPow = fitPow(kl), qNoH = fitPow(kl.filter(r => r.culture !== 'Hawaii'));
    const powLow = Math.exp(qPow.coef.lb0), powLowNoH = Math.exp(qNoH.coef.lb0);

    // Two monasteries (simulated): one logs manuscripts per day, the other per week.
    const rm = new E.RNG('m33-monastery'), trueOld = 1.5, trueNew = 0.5, nDays = 30, nWeeks = 4;
    const yOld = Array.from({ length: nDays }, () => rm.poisson(trueOld)), yNew = Array.from({ length: nWeeks }, () => rm.poisson(trueNew * 7));
    const yAll = [...yOld, ...yNew], mon = [...yOld.map(() => 0), ...yNew.map(() => 1)], logDays = mon.map(m => (m ? Math.log(7) : 0));
    const Xm = mon.map(m => [1, m]), prM = { mean: [0, 0], sd: [1, 1] };
    const fitOff = E.fit.glm(Xm, yAll, { family: 'poisson', offset: logDays, prior: prM });
    const fitNo = E.fit.glm(Xm, yAll, { family: 'poisson', prior: prM });
    const dm = draws(fitOff, 'm33-monks', 4000);
    const rate = xs => ({ mean: S.mean(xs), lo: pi89(xs)[0], hi: pi89(xs)[1] });
    const lamOld = rate(dm.map(v => Math.exp(v[0]))), lamNew = rate(dm.map(v => Math.exp(v[0] + v[1])));
    const noOld = Math.exp(fitNo.beta[0]), noNew = Math.exp(fitNo.beta[0] + fitNo.beta[1]);
    // Practice: an expected count from a rate and an exposure.
    const prRate = S.round(lamNew.mean, 2), prDays = 30, prCount = prRate * prDays;

    return {
      d, P, high, T, mLog, sLog, popOf, flatMean, weakMean, flatBelow1, flatAbove1000, weakLo, weakHi,
      priors, priorCurves, saneGrid, pMax, yMax, fit, aLow, aHigh, bLow, bHigh, grid, bands, crossP, crossPop, maxHighPop, hawaii, hawaiiLow, hawaiiHigh,
      multLow: Math.exp(bLow), bLowR, multLowR, bHighR, multHighR, lam, lam1R, next, nSoc: d.length, nHigh: S.sum(high),
      trueOld, trueNew, nDays, nWeeks, yNew, meanOld: S.mean(yOld), meanNew: S.mean(yNew), lamOld, lamNew, noOld, noNew, weekExpected: trueNew * 7,
      prRate, prDays, prCount, powLow, powLowNoH, bLowNoH,
    };
  },

  claims: [
    c => c.nSoc === 10 && c.nHigh === 5,
    c => c.flatMean > 1e21 && c.flatMean < 1e22,                                   // exp(50)
    c => Math.abs(c.flatBelow1 - 0.5) < 1e-9 && Math.abs(c.flatAbove1000 - 0.245) < 0.002,
    c => Math.abs(c.weakMean - 22.76) < 0.01 && c.weakLo > 8 && c.weakHi < 46,     // notes: "about 20"
    c => c.saneGrid[1][1] > 0.9 && c.saneGrid[0][0] < 0.1 && c.saneGrid[0][1] < 0.5 && c.saneGrid[1][0] < 0.5,
    c => c.fit.converged,
    c => Math.abs(c.aLow - 3.32) < 0.01 && Math.abs(c.aHigh - 3.61) < 0.01,        // book precis of m11.10: 3.32, 3.61
    c => Math.abs(c.bLow - 0.38) < 0.01 && Math.abs(c.bHigh - 0.19) < 0.01,        // book: 0.38, 0.19 (0.20 by MCMC)
    c => c.bLowR === 0.38 && Math.abs(c.multLow - c.multLowR) < 0.01 && c.bHighR === 0.19,
    c => c.lam[2] - c.lam[1] > c.lam[1] - c.lam[0] && Math.abs(c.lam[2] / c.lam[1] - c.lam[1] / c.lam[0]) < 1e-9,
    c => Math.abs(c.next - c.lam[2]) < 0.5,                                        // the rounded working lands on the model's own value
    c => c.crossPop > 3 * c.maxHighPop && c.crossPop < c.hawaii.population,        // the curves cross beyond every high-contact society
    c => c.hawaiiHigh < c.hawaiiLow,
    c => c.meanNew > 2 * c.meanOld && c.noNew > 2 * c.noOld,                       // without the offset the weekly monastery looks more productive
    c => c.lamNew.hi < c.lamOld.lo,                                                // with it, clearly less
    c => c.lamOld.lo < c.trueOld && c.trueOld < c.lamOld.hi && c.lamNew.lo < c.trueNew && c.trueNew < c.lamNew.hi,
    c => c.weekExpected === 3.5,
    c => c.powLow > 0 && c.powLow < 1 && c.powLowNoH > 0 && Math.abs(c.bLow - c.bLowNoH) > Math.abs(c.powLow - c.powLowNoH),   // Hawaii pulls the log-linear slope more than the power-law exponent
  ],

  steps: [
    {
      kind: 'read', phase: 'hook',
      title: 'Counts with no ceiling',
      body: c => md`
A binomial model needs to know the number of trials. Many counts have no such number. How many tools does a society use? There is no "out of".

For these the usual likelihood is the **Poisson distribution**, which you met as the limit of a binomial with many trials and a small chance each. It has one parameter, $\lambda$, the expected count. Its variance is also $\lambda$, which is something to check in real data.

The example: ${c.nSoc} historical island societies in Oceania. For each you know the number of distinct tool types, the population, and whether contact with other islands was low or high. The idea to test: larger populations sustain larger tool kits.

$\lambda$ must be positive, so the linear model goes on $\log \lambda$, the **log link**:

$$T_i \sim \text{Poisson}(\lambda_i), \qquad \log \lambda_i = \alpha + \beta P_i$$`,
    },
    {
      kind: 'predict', phase: 'hook',
      title: 'A harmless-looking prior',
      body: md`
Take a Poisson model for the number of tool types in a society with only an intercept, $\log \lambda = \alpha$, and give it a prior that looks vague: $\alpha \sim \text{Normal}(0, 10)$.

Before any data, what does this prior say the **mean** number of tools is?`,
      options: [
        { text: 'About 1', misconception: 'prior-median-is-mean', why: md`That is the prior *median*: $e^0 = 1$. The mean is much larger, because exponentiating stretches the upper half of the prior enormously.` },
        { text: 'About 20', why: md`That would be a sensible belief, but it is not what Normal(0, 10) on the log scale implies.` },
        { text: 'About 22,000', why: md`That is $e^{10}$, the value one prior standard deviation above the centre. The mean is far beyond it.` },
        { text: 'More than a billion billion', correct: true, why: md`If $\alpha$ is normal, $\lambda = e^\alpha$ is log-normal, with mean $e^{\mu + \sigma^2/2} = e^{50}$.` },
      ],
      reveal: c => md`
The mean of $e^\alpha$ is $e^{0 + 10^2/2} = e^{50} \approx ${fmt(c.flatMean, 1)}$ tools.

The same prior puts ${pct(c.flatBelow1, 0)} of its mass on fewer than one tool and ${pct(c.flatAbove1000, 0)} on more than a thousand. It is not vague. It is a strong claim that tool kits are either nearly empty or absurdly large.

Compare $\alpha \sim \text{Normal}(3, 0.5)$: prior mean ${c.weakMean.toFixed(0)} tools, with 89% of the mass between ${c.weakLo.toFixed(0)} and ${c.weakHi.toFixed(0)}. The next figure shows what such priors imply once there is a slope as well.`,
    },
    {
      kind: 'interact', phase: 'explore', id: 'prior-lines',
      title: 'Priors you can see',
      body: md`
A Poisson model for tool counts: $\log \lambda_i = \alpha + \beta P_i$, where $P$ is log population, standardised (0 is an average society, 1 is one standard deviation larger).

Each line is one draw from the priors: a possible relationship between population and expected tool count, before seeing data.

**Choose priors under which at least 90% of the lines stay between 1 and 100 tools across the whole range.**`,
      widget: c => ({
        type: 'fnplot',
        params: {
          controls: [
            { id: 'pa', label: 'prior for α', options: Object.keys(c.priors.a), value: 'Normal(0, 10)' },
            { id: 'pb', label: 'prior for β', options: Object.keys(c.priors.b), value: 'Normal(0, 10)' },
          ],
          height: 310,
          view: s => {
            const pc = c.priorCurves(s.pa, s.pb);
            return {
              x: [-2, 2], y: [0, 100], xLabel: 'log population (standardised)', yLabel: 'expected number of tools',
              curves: pc.ab.slice(0, 60).map(([a, b]) => ({ fn: x => Math.min(Math.exp(a + b * x), 100), color: 0, width: 1.2, opacity: 0.45, n: 120 })),
              readout: md`**${pct(pc.sane, 0)}** of 1,000 prior draws stay between 1 and 100 tools over this range (60 are drawn).`,
              out: { sane: pc.sane },
            };
          },
        },
      }),
      check: (c, w) => (w.sane >= 0.9 ? true : { ok: false, msg: w.pb === 'Normal(0, 10)' ? md`With a wide prior on $\beta$, most lines shoot off the top on one side and hug zero on the other: only ${pct(w.sane, 0)} stay in range. A slope of 10 on the log scale multiplies the count by $e^{10}$ per standard deviation of log population.` : md`The slopes are now gentle, but the wide prior on $\alpha$ puts most lines flat against zero or off the top: only ${pct(w.sane, 0)} stay in range.` }),
      solution: () => ({ pa: 'Normal(3, 0.5)', pb: 'Normal(0, 0.2)' }),
      wrongExample: () => ({ pa: 'Normal(3, 0.5)', pb: 'Normal(0, 10)' }),
      hints: [md`Change one prior at a time and watch what kind of line disappears.`, md`Both priors need to be the narrower one.`],
      feedback: {
        right: (c, w) => md`
${pct(w.sane, 0)} of the lines now describe societies that could exist, and steep relationships are still possible if the data ask for them.

A prior has to be judged on the **outcome scale**. Numbers that look modest on the log scale become explosive after exponentiating.`,
        wrong: md`Not yet.`,
      },
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'The fitted model',
      body: c => md`
The model for the ${c.nSoc} island societies gives each contact level its own intercept and its own slope:

$$\log \lambda_i = \alpha_{\text{contact}[i]} + \beta_{\text{contact}[i]} P_i$$

with priors $\alpha \sim \text{Normal}(3, 0.5)$ and $\beta \sim \text{Normal}(0, 0.2)$. Lines are posterior means of $\lambda$, bands are 89% intervals, points are the societies. (All fits in this lesson use quadratic approximation, not the book's MCMC, so numbers differ slightly from the book's tables.)

The fit is a straight line on the log scale. Switch the horizontal axis to see what that means in people.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          controls: [{ id: 'axis', label: 'horizontal axis', options: ['standardised log population', 'population'], value: 'standardised log population' }],
          height: 330, directLabels: false,
          view: s => {
            const nat = s.axis === 'population', tx = p => (nat ? c.popOf(p) / 1000 : p);
            const xs = c.grid.map(tx), grp = g => c.d.map((_, i) => i).filter(i => c.high[i] === g);
            const pts = g => ({ xs: grp(g).map(i => tx(c.P[i])), ys: grp(g).map(i => c.T[i]), color: g, r: 5, tip: k => `${c.d[grp(g)[k]].culture}: ${c.T[grp(g)[k]]} tools, population ${c.d[grp(g)[k]].population.toLocaleString('en-GB')}` });
            return {
              x: nat ? [0, 300] : [-1.6, c.pMax], y: [0, c.yMax], xLabel: nat ? 'population (thousands)' : 'log population (standardised)', yLabel: 'number of tool types',
              curves: [
                { x: xs, y: c.bands[0].mean, band: { x: xs, lo: c.bands[0].lo, hi: c.bands[0].hi }, color: 0, label: 'low contact' },
                { x: xs, y: c.bands[1].mean, band: { x: xs, lo: c.bands[1].lo, hi: c.bands[1].hi }, color: 1, dash: true, label: 'high contact' },
              ],
              points: [pts(0), pts(1)],
              texts: [{ x: tx(c.P[9]), y: c.T[9], text: 'Hawaii', anchor: 'end', dx: -9, dy: 4 }],
              readout: md`At Hawaii's population (${(c.hawaii.population / 1000).toFixed(0)} thousand) the model expects **${c.hawaiiLow.toFixed(0)}** tools with low contact and **${c.hawaiiHigh.toFixed(0)}** with high contact.`,
              out: { nat },
            };
          },
        },
      }),
      goal: 'Switch the horizontal axis to population.',
      done: (c, w) => w.nat === true,
      solution: () => ({ axis: 'population' }),
      feedback: {
        right: c => md`
On the population scale the curves bend: each further thousand people adds fewer tools than the last.

Notice the crossing. Beyond about ${(c.crossPop / 1000).toFixed(0)} thousand people the model says a high-contact society would have *fewer* tools than a low-contact one. No high-contact society in the data is larger than ${(c.maxHighPop / 1000).toFixed(1)} thousand, so that part of the dashed line is extrapolation, held up by nothing but the assumed shape. Hawaii, alone at the far right, has a large say in where the low-contact line goes.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'Reading a Poisson regression',
      body: c => md`
**Poisson regression** is a Poisson likelihood with a log link:

$$\log \lambda_i = \alpha + \beta x_i \quad\Longleftrightarrow\quad \lambda_i = e^{\alpha}\,\left(e^{\beta}\right)^{x_i}$$

- $e^{\alpha}$ is the expected count at $x = 0$.
- Each unit of $x$ **multiplies** the expected count by $e^{\beta}$. A coefficient is a change in the log of the count, so its effect is a factor, not a number of counts.

In the fitted tool model, the slope for [[a:low-contact societies]] is ${c.bLow.toFixed(2)} and for [[b:high-contact societies]] ${c.bHigh.toFixed(2)}, per standard deviation of log population. The [[a:solid]] and [[b:dashed]] curves are these two exponentials.

Because exponentials run away, two things need care: priors (judge them on the count scale, as you did) and predictions far outside the data.`,
    },
    {
      kind: 'read', phase: 'name',
      title: 'A mean with a reason: diminishing returns',
      body: c => md`
The log-linear model has no reason behind its shape. A model built from a story gives each society $\lambda_i = e^{\alpha_{\text{contact}[i]}}\, P_i^{\,\beta_{\text{contact}[i]}} / \gamma$, where here $P_i$ is the raw **population**, $\beta$ is the exponent that controls how fast tools grow with population, and $\gamma$ is a rate at which tools are lost.

With $0 < \beta < 1$ each extra person adds fewer tools than the one before (diminishing returns), and the curves cannot cross at huge populations the way the straight-line-on-the-log-scale curves did. It is still a Poisson model: only the formula for $\lambda$ changed.

Fitted by quadratic approximation with $\alpha \sim \text{Normal}(1, 1)$ and $\beta, \gamma \sim \text{Exponential}(1)$, the exponent for low-contact societies is **${fmt(c.powLow, 2)}**.

Hawaii is far larger than any other society, so it has high **leverage** on the low-contact curve. In the log-linear model dropping Hawaii moves the low-contact slope from ${fmt(c.bLow, 2)} to ${fmt(c.bLowNoH, 2)} per standard deviation. In the power-law model the exponent moves only from ${fmt(c.powLow, 2)} to ${fmt(c.powLowNoH, 2)}: a model with a sensible shape is less at the mercy of one extreme point.`,
    },
    {
      kind: 'predict', phase: 'name',
      title: 'Different windows',
      body: c => md`
A simulated example. You own a monastery that records the number of manuscripts finished **each day**: ${c.nDays} daily counts, mean ${c.meanOld.toFixed(2)}.

You are thinking of buying a second monastery. It only kept **weekly** totals: ${c.yNew.join(', ')} over ${c.nWeeks} weeks, mean ${c.meanNew.toFixed(2)}.

You stack the ${c.nDays + c.nWeeks} counts and fit a Poisson regression with an indicator for the second monastery. What does it conclude?`,
      options: [
        { text: 'The second monastery is more than twice as productive', correct: true, why: md`The model sees larger numbers in the second monastery's rows and has no way of knowing that each of those rows covers seven days.` },
        { text: 'The second monastery is less productive, because the model adjusts for the length of the records', misconception: 'model-knows-exposure', why: md`It cannot adjust for something it was not told. Nothing in the data handed to it says "week".` },
        { text: 'Nothing: counts from different time windows cannot be put in one model', why: md`They can, and the fix is one extra term. But the naive fit does run, and gives a confident wrong answer.` },
      ],
      reveal: c => md`
The naive fit estimates ${c.noOld.toFixed(2)} manuscripts per row for the first monastery and ${c.noNew.toFixed(2)} for the second.

The cure is to model a **rate**. If $\mu_i$ is the expected count in a record that covers $\tau_i$ days (its **exposure**), the daily rate is $\lambda_i = \mu_i / \tau_i$, so

$$\log \mu_i = \log \tau_i + \alpha + \beta\,\text{monastery}_i$$

The term $\log \tau_i$ is called an **offset**: a column of known numbers ($\log 1 = 0$ for a daily record, $\log 7$ for a weekly one) added to the linear model with its coefficient fixed at 1.

With the offset: ${c.lamOld.mean.toFixed(2)} per day (89% interval ${c.lamOld.lo.toFixed(2)} to ${c.lamOld.hi.toFixed(2)}) against ${c.lamNew.mean.toFixed(2)} per day (${c.lamNew.lo.toFixed(2)} to ${c.lamNew.hi.toFixed(2)}). The simulation used ${c.trueOld} and ${c.trueNew}.`,
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example: from a coefficient to tools',
      body: c => md`
For low-contact societies the fitted tool model has intercept $\alpha = ${c.aLow.toFixed(2)}$ and slope $\beta = ${c.bLowR.toFixed(2)}$ per standard deviation of log population $P$. What does it expect at $P = 0$ and $P = 1$, and what does the slope mean?`,
      lines: [
        c => md`At $P = 0$: $\lambda = e^{${c.aLow.toFixed(2)}} \approx ${c.lam[0].toFixed(1)}$ tools.`,
        c => md`The slope as a factor: $e^{${c.bLowR.toFixed(2)}} \approx ${c.multLowR.toFixed(2)}$, about ${(100 * (c.multLowR - 1)).toFixed(0)}% more tools per unit of $P$.`,
        c => md`At $P = 1$: $${c.lam[0].toFixed(1)} \times ${c.multLowR.toFixed(2)} \approx ${c.lam[1].toFixed(1)}$ tools, a gain of ${(c.lam[1] - c.lam[0]).toFixed(1)}.`,
        c => md`The next unit multiplies by ${c.multLowR.toFixed(2)} again, from a larger base: ${c.lam[2].toFixed(1)} tools at $P = 2$, a gain of ${(c.lam[2] - c.lam[1]).toFixed(1)}.`,
        md`This uses the posterior mean of each coefficient. For an interval, compute the same quantity from each posterior draw.`,
      ],
      ask: md`The slope is the same at every step. Why is the gain in tools larger for the second step than for the first?`,
      options: [
        { text: 'Equal steps on the log scale are equal factors on the count scale, and the same factor applied to a larger count adds more', correct: true, why: md`The gain in tools depends on where you start, which is why an effect from a log-link model should be reported together with the baseline it applies to.` },
        { text: 'It should not be: a slope of this size adds the same number of tools per unit', misconception: 'log-coef-is-additive', why: md`A constant gain would be a straight line on the count scale. This model is a straight line on the *log* scale.` },
        { text: 'Larger societies have a steeper slope in this model', misconception: 'slip', why: md`The slope $\beta$ is one number for all low-contact societies. What changes is the count it multiplies.` },
      ],
    },
    {
      kind: 'numeric', phase: 'practice', id: 'tool-factor-high', support: true,
      title: 'Your turn',
      body: c => md`
A Poisson regression of the number of tool types on standardised log population $P$ gives, for high-contact societies, a slope of $\beta = ${c.bHighR.toFixed(2)}$.

$$\log \lambda = \alpha + \beta P \quad\Rightarrow\quad \text{one unit of } P \text{ multiplies } \lambda \text{ by } e^{\beta}$$

By what **factor** is the expected number of tools multiplied when $P$ goes up by 1?`,
      answer: c => ({ value: c.multHighR, tol: 0.02 }),
      digits: 2,
      hints: [c => md`Compute $e^{${c.bHighR.toFixed(2)}}$.`],
      feedback: {
        right: c => md`$e^{${c.bHighR.toFixed(2)}} \approx ${c.multHighR.toFixed(2)}$: about ${(100 * (c.multHighR - 1)).toFixed(0)}% more tools per standard deviation of log population, against ${(100 * (c.multLowR - 1)).toFixed(0)}% for low-contact societies.`,
        wrong: c => md`A step of $\beta$ on the log scale is a factor of $e^{\beta}$ on the count scale: $e^{${c.bHighR.toFixed(2)}} \approx ${c.multHighR.toFixed(2)}$. It is a ratio, not a number of tools.`,
      },
    },
    {
      kind: 'numeric', phase: 'practice', id: 'tools-next-step',
      body: c => md`
A Poisson regression with a log link expects ${c.lam1R.toFixed(1)} tool types for a society at $P = 1$ (standardised log population). Its slope is $\beta = ${c.bLowR.toFixed(2)}$ per unit of $P$.

How many tool types does it expect at $P = 2$?`,
      answer: c => ({ value: c.next, tol: 0.6 }),
      digits: 1,
      hints: [md`One more unit of $P$ multiplies the expected count by $e^{\beta}$.`, c => md`$e^{${c.bLowR.toFixed(2)}} \approx ${c.multLowR.toFixed(2)}$. Multiply ${c.lam1R.toFixed(1)} by it.`],
      feedback: {
        right: c => md`$${c.lam1R.toFixed(1)} \times e^{${c.bLowR.toFixed(2)}} \approx ${c.next.toFixed(1)}$. Adding the slope to the count, or adding the previous gain again, would both undershoot: the model multiplies.`,
        wrong: c => md`Multiply, do not add: $${c.lam1R.toFixed(1)} \times e^{${c.bLowR.toFixed(2)}} = ${c.lam1R.toFixed(1)} \times ${c.multLowR.toFixed(2)} \approx ${c.next.toFixed(1)}$.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'offset-coefficient',
      body: md`
A Poisson regression for counts recorded over different exposures $\tau_i$ (days observed, area searched, distance driven) includes an offset:

$$\log \mu_i = \log \tau_i + \alpha + \beta x_i$$

What coefficient does the offset $\log \tau_i$ get?`,
      options: c => [
        { text: 'Exactly 1, fixed in advance and not estimated', correct: true, why: md`It comes from the definition $\mu = \lambda\tau$: double the exposure and the expected count doubles. A rate of ${c.trueNew} per day means ${c.weekExpected.toFixed(1)} expected in a week. Because the offset absorbs the exposure, $e^{\alpha}$ and $e^{\alpha + \beta}$ are rates per unit of exposure.` },
        { text: 'Whatever the data say: it is estimated like any other slope', misconception: 'offset-is-estimated', why: md`You could fit that model, but it asks a different question (does the count grow faster or slower than exposure?). An offset encodes the assumption that the count is proportional to exposure.` },
        { text: 'It has none: the counts are divided by exposure before fitting', misconception: 'divide-by-exposure-first', why: md`Dividing first turns counts into non-integers that are no longer Poisson, and discards how much information each record carries. A week of data says more about the rate than a day does.` },
      ],
      hints: [md`Start from $\lambda = \mu / \tau$ and take logs.`],
    },
    {
      kind: 'numeric', phase: 'practice', id: 'offset-expected-count',
      body: c => md`
A Poisson regression with an offset for the number of days each record covers estimates a rate of ${c.prRate.toFixed(2)} manuscripts per day for a monastery.

How many manuscripts does the model expect in a record that covers ${c.prDays} days?`,
      answer: c => ({ value: c.prCount, tol: 0.3 }),
      digits: 1,
      hints: [md`$\log \mu = \log \tau + \log \lambda$, so $\mu = \lambda \times \tau$.`],
      feedback: {
        right: c => md`$${c.prRate.toFixed(2)} \times ${c.prDays} = ${c.prCount.toFixed(1)}$. The offset makes the expected count proportional to the exposure, and leaves the rate as the thing the other parameters describe.`,
        wrong: c => md`The expected count is the rate times the exposure: $${c.prRate.toFixed(2)} \times ${c.prDays} = ${c.prCount.toFixed(1)}$.`,
      },
    },
    {
      kind: 'choice', phase: 'transfer', id: 'junction-exposure',
      title: 'Road junctions',
      body: md`
A city counts accidents at 40 road junctions. Some junctions were monitored for 6 months, others for 3 years. The question is whether junctions with a roundabout have a lower accident rate than junctions with traffic lights.

Which model fits the question?`,
      options: [
        { text: 'Poisson regression of the accident count on junction type, with log(months monitored) as an offset', correct: true, why: md`The count is expected to be proportional to how long a junction was watched. The offset builds that in, so the coefficient of junction type is a ratio of accident *rates* per month, and the counts keep the weight their monitoring time gives them.` },
        { text: 'Divide each count by its months monitored, then fit a Poisson regression to the rates', misconception: 'divide-by-exposure-first', why: md`The rates are no longer counts, so a Poisson likelihood does not apply, and a junction watched for 3 years would count for no more than one watched for 6 months.` },
        { text: 'Poisson regression of the accident count on junction type alone', misconception: 'model-knows-exposure', why: md`Then a junction watched for 3 years looks six times as dangerous as an identical one watched for 6 months. If monitoring time differs by junction type, the comparison is biased.` },
        { text: 'A binomial model, with the months monitored as the number of trials', why: md`Months are not trials with at most one accident each: a junction can have several accidents in a month, and the count has no upper limit.` },
      ],
      hints: [md`What plays the role of the days and weeks in the monastery example?`],
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-poisson',
      title: 'From memory',
      body: md`Without looking back: how do you read a coefficient in a Poisson regression, and what is an offset for?`,
      model: md`
A Poisson regression puts the linear model on the log of the expected count. A coefficient $\beta$ is a change in that log, so one unit of the predictor multiplies the expected count by $e^{\beta}$: a constant factor, not a constant number of counts. Priors and extrapolations must be checked on the count scale, because exponentials explode.

When observations cover different exposures (time, area, population), add the log of the exposure as an offset, a known term with its coefficient fixed at 1. The expected count is then proportional to the exposure, and the other parameters describe a rate per unit of exposure.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: c => md`
- Use **Poisson regression** for counts with no known upper limit. Mean and variance of a Poisson count are both $\lambda$.
- The **log link**, $\log\lambda = \alpha + \beta x$, keeps $\lambda$ positive. Coefficients act as multipliers: one unit of $x$ multiplies the expected count by $e^{\beta}$ (${c.multLowR.toFixed(2)} for the low-contact tool kits).
- Priors on the log scale explode after exponentiating. Normal(0, 10) on an intercept implies a prior mean of $e^{50}$. Simulate from the prior and look at counts.
- A curve that is straight on the log scale implies things far from the data that nobody intended, such as the crossing lines at Hawaii's population.
- When records cover different **exposures**, add $\log(\text{exposure})$ as an **offset** with its coefficient fixed at 1. The other parameters then describe rates.

Next: outcomes with more than two unordered categories, and survival times.`,
    },
  ],
};
