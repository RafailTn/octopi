import { md, fmt, pct } from '../../../app/runtime/md.js';

// Scatter of one predictor against another quantity, with the imputed species drawn as posterior means and 89% intervals.
// axis 'x': imputed neocortex on the x axis (milk energy against neocortex); axis 'y': imputed neocortex on the y axis.
const imputedScatter = (c, fit, axis) => {
  const f = c.fits[fit], obsX = axis === 'x' ? c.obsIdx.map(i => c.B[i]) : c.obsIdx.map(i => c.M[i]);
  const obsY = axis === 'x' ? c.obsIdx.map(i => c.K[i]) : c.obsIdx.map(i => c.B[i]);
  const impX = axis === 'x' ? f.impMean : c.miss.map(i => c.M[i]), impY = axis === 'x' ? c.miss.map(i => c.K[i]) : f.impMean;
  const segments = c.miss.map((i, j) => (axis === 'x'
    ? { x1: f.impLo[j], y1: impY[j], x2: f.impHi[j], y2: impY[j], color: 0, width: 1.5 }
    : { x1: impX[j], y1: f.impLo[j], x2: impX[j], y2: f.impHi[j], color: 0, width: 1.5 }));
  return {
    x: axis === 'x' ? [-3, 3] : [-2.4, 2.4], y: axis === 'x' ? [-2.2, 2.4] : [-3, 3],
    xLabel: axis === 'x' ? 'neocortex percent (standardised)' : 'log body mass (standardised)',
    yLabel: axis === 'x' ? 'milk energy (standardised)' : 'neocortex percent (standardised)',
    segments,
    points: [
      { xs: obsX, ys: obsY, color: 1, r: 4, label: 'observed (17 species)' },
      { xs: impX, ys: impY, color: 0, r: 4, ring: true, label: 'imputed: posterior mean and 89% interval', tip: j => `${c.species[c.miss[j]]}: imputed ${f.impMean[j].toFixed(2)}` },
    ],
  };
};

export default {
  id: 'm53-imputing-missing',
  title: 'Imputing missing predictors',
  track: 'modelling',
  minutes: 13,
  question: 'Neocortex size is missing for 12 of 29 primate species. Can a model use those species anyway, and what does it need to assume to do so?',
  summary: 'Fit a regression in which each missing predictor value is a parameter with its own sub-model, read the imputed values and their uncertainty, and say when no imputation model can rescue the analysis.',
  prereqs: ['m42-measurement-missing', 'm14-masked'],
  sources: [
    { book: 'sr', chapter: 15, section: '15.2.2' },
    { book: 'sr', chapter: 15, section: '15.2.3' },
    { note: '15 - Missing Data and Other Opportunities' },
  ],
  misconceptions: {
    'imputation-adds-noise': 'Thinking that adding unknown values as parameters must make the other estimates less certain',
    'imputed-is-data': 'Treating an imputed value as if it were a measurement, or thinking the imputation line in the model plays the same role for observed and missing values',
    'mean-imputation-safe': 'Filling a missing value with a constant as if it had been observed',
    'imputation-is-automatic': 'Believing a missing value can always be imputed from the observed rows, whatever caused it to be missing',
    'adjust-cause-of-missingness': 'Adjusting for the cause of missingness even when that cause is itself a consequence of the outcome',
    'absence-of-record-is-absence': 'Coding "no record of X" as "no X"',
  },
  data: { milk: 'rethinking/milk', post: 'precomputed/m53-imputing-missing' },

  setup({ data, E }) {
    const S = E.summary, post = data.post, ex = post.extra, d = data.milk;
    // The lesson standardises the data the same way as the PyMC script (tools/precompute/m53-imputing-missing.py).
    const stdObs = xs => { const o = xs.filter(x => x !== null), m = S.mean(o), s = S.sd(o); return xs.map(x => (x === null ? null : (x - m) / s)); };
    const K = stdObs(d.map(r => r['kcal.per.g'])), M = stdObs(d.map(r => Math.log(r.mass))), B = stdObs(d.map(r => (r['neocortex.perc'] === null ? null : r['neocortex.perc'] / 100)));
    const dataErr = Math.max(...K.map((v, i) => Math.abs(v - ex.K[i])), ...M.map((v, i) => Math.abs(v - ex.M[i])), ...B.map((v, i) => (v === null ? (ex.B[i] === null ? 0 : 1) : Math.abs(v - ex.B[i]))));
    const miss = B.map((b, i) => (b === null ? i : -1)).filter(i => i >= 0), obsIdx = B.map((b, i) => (b === null ? -1 : i)).filter(i => i >= 0);
    const species = d.map(r => r.species);
    const q = (xs, p) => S.quantile(xs, p);
    // Slope intervals come from all 10,000 draws of each fit (stored in extra.slopes as [5.5%, 50%, 94.5%, mean]).
    const summ = v => ({ lo: v[0], hi: v[2], mean: v[3] });
    const dr = post.draws;
    const fits = {};
    for (const tag of ['cc', 'fill', 'imp', 'joint']) {
      const f = { bB: summ(ex.slopes[`${tag}_bB`]), bM: summ(ex.slopes[`${tag}_bM`]) };
      if (dr[`${tag}_B_impute`]) {
        const cols = miss.map((_, j) => dr[`${tag}_B_impute`].map(row => row[j]));
        f.impMean = cols.map(S.mean); f.impSd = cols.map(S.sd); f.impLo = cols.map(x => q(x, 0.055)); f.impHi = cols.map(x => q(x, 0.945));
        f.impSlope = E.fit.simpleRegression(miss.map(i => M[i]), f.impMean).slope;   // do the imputed values follow body mass?
      }
      fits[tag] = f;
    }
    const width = (tag, k) => fits[tag][k].hi - fits[tag][k].lo;
    const obsSlope = E.fit.simpleRegression(obsIdx.map(i => M[i]), obsIdx.map(i => B[i])).slope;
    const obsCor = S.cor(obsIdx.map(i => M[i]), obsIdx.map(i => B[i]));

    // The joint imputation model's estimates of the predictor distribution (posterior means).
    const sm = post.summary;
    const rho = sm.joint_rho.mean, muM = sm.joint_muMB.mean[0], muB = sm.joint_muMB.mean[1], sdM = sm.joint_sdMB.mean[0], sdB = sm.joint_sdMB.mean[1];
    const r2 = x => S.round(x, 2);
    const R = { rho: r2(rho), muM: r2(muM), muB: r2(muB), sdM: r2(sdM), sdB: r2(sdB) };
    const condMean = m => R.muB + R.rho * (R.sdB / R.sdM) * (m - R.muM);
    const condSd = R.sdB * Math.sqrt(1 - R.rho ** 2);
    // Worked example: the mountain gorilla, the heaviest species with a missing neocortex value.
    const iG = species.indexOf('G gorilla beringei'), jG = miss.indexOf(iG);
    const gM = r2(M[iG]), gSlope = r2(R.rho * R.sdB / R.sdM), gMean = r2(R.muB + gSlope * (gM - R.muM));
    // Practice: the Bolivian squirrel monkey, a small species with very energetic milk.
    const iS = species.indexOf('Saimiri boliviensis'), jS = miss.indexOf(iS);
    const sMval = r2(M[iS]), sMean = condMean(sMval);

    // Transfer (SR 15.2.3, in a new setting): guild G -> growth P -> surviving records W -> missingness R.
    const gT = 'G -> P; P -> W; W -> R; G -> G*; R -> G*';
    const gt = E.dag.parse(gT);
    const tFacts = { open0: !E.dag.dSeparated(gt, 'P', 'R', []), closedW: E.dag.dSeparated(gt, 'P', 'R', ['W']), wDesc: E.dag.descendants(gt, 'P').includes('W') };

    return {
      N: d.length, nMiss: miss.length, nObs: obsIdx.length, K, M, B, miss, obsIdx, species, dataErr, rhat: post.rhat_max,
      fits, width, obsSlope, obsCor, rho, R, condSd, condMean,
      iG, jG, gM, gSlope, gMean, gK: K[iG], iS, jS, sMval, sMean, sK: K[iS],
      gT, tFacts,
    };
  },

  claims: [
    c => c.N === 29 && c.nMiss === 12 && c.nObs === 17 && c.dataErr < 1e-4,
    c => c.rhat < 1.02,
    // Close to the book's precis tables (m15.4, m15.3, m15.5): book values 0.59, 0.50, 0.58 for bB and -0.63, -0.55, -0.65 for bM.
    c => Math.abs(c.fits.cc.bB.mean - 0.59) < 0.06 && Math.abs(c.fits.imp.bB.mean - 0.50) < 0.06 && Math.abs(c.fits.joint.bB.mean - 0.58) < 0.06,
    c => Math.abs(c.fits.cc.bM.mean + 0.63) < 0.06 && Math.abs(c.fits.imp.bM.mean + 0.55) < 0.06 && Math.abs(c.fits.joint.bM.mean + 0.65) < 0.06,
    c => Math.abs(c.rho - 0.60) < 0.05,
    // Imputing narrows the intervals of both slopes, compared with dropping the 12 species.
    c => ['bB', 'bM'].every(k => c.width('imp', k) < c.width('cc', k) && c.width('joint', k) < c.width('cc', k)),
    // The simple imputation moves both slopes toward zero; the joint one moves them back toward the complete-case values.
    c => ['bB', 'bM'].every(k => Math.abs(c.fits.imp[k].mean) < Math.abs(c.fits.joint[k].mean) && Math.abs(c.fits.joint[k].mean) <= Math.abs(c.fits.cc[k].mean) + 0.02),
    c => ['imp', 'joint', 'cc'].every(t => c.fits[t].bB.lo > 0 && c.fits[t].bM.hi < 0),
    // The simple imputation ignores body mass; the joint one follows it.
    c => Math.abs(c.fits.imp.impSlope) < 0.25 * c.obsSlope && c.fits.joint.impSlope > 0.5 * c.obsSlope && c.obsSlope > 0.4,
    // Imputed values are much less certain than an observation, and the joint model is surer than the simple one.
    c => c.fits.imp.impSd.every(s => s > 0.7) && c.fits.joint.impSd.every((s, j) => s < c.fits.imp.impSd[j]),
    c => c.jG >= 0 && c.jS >= 0 && c.gM > 1.5 && c.sMval < -0.8,
    // The worked example's shortcut is close to the full model for the gorilla, not for the squirrel monkey (whose milk is very energetic).
    c => Math.abs(c.gMean - c.fits.joint.impMean[c.jG]) < 0.15,
    c => c.fits.joint.impMean[c.jS] > c.sMean + 0.3 && c.sK > 1,
    c => c.condSd > c.fits.joint.impSd[c.jG] && c.condSd < c.R.sdB,
    // Mean imputation gives a similar slope here, so the lesson does not claim it is far off in these data.
    c => Math.abs(c.fits.fill.bB.mean - c.fits.imp.bB.mean) < 0.1,
    c => c.tFacts.open0 && c.tFacts.closedW && c.tFacts.wDesc,
  ],

  steps: [
    {
      kind: 'read', phase: 'hook',
      title: 'Twelve empty cells',
      body: c => md`
A table of primate milk has ${c.N} species. For each you know the energy content of the milk ($K$) and the body mass ($M$, used on the log scale). You want both slopes in

$$K_i \sim \text{Normal}(\alpha + \beta_B B_i + \beta_M M_i,\ \sigma)$$

where $B$ is the neocortex as a percentage of the brain. But $B$ is missing for **${c.nMiss}** species, among them four lemurs, two macaques, two gibbons and the mountain gorilla. All variables are standardised.

The usual software default is **complete-case analysis**: drop every row with a gap, which here leaves ${c.nObs} species and throws away ${c.nMiss} perfectly good values of $K$ and $M$.`,
    },
    {
      kind: 'predict', phase: 'hook',
      title: 'More unknowns, more certainty?',
      body: c => md`
An alternative keeps all ${c.N} species and treats each of the ${c.nMiss} missing neocortex values as an extra unknown for the model to estimate.

Compared with the complete-case fit on ${c.nObs} species, what happens to the width of the posterior interval for the body-mass slope $\beta_M$?`,
      options: [
        { text: 'It gets narrower', correct: true, why: c => md`The ${c.nMiss} species bring observed milk energy and body mass, and that information is no longer thrown away.` },
        { text: 'It gets wider: twelve more unknowns add uncertainty', misconception: 'imputation-adds-noise', why: md`The unknowns do carry uncertainty, but each comes with real data on $K$ and $M$. The extra information outweighs it here.` },
        { text: 'It stays the same: made-up values cannot add information', why: md`Nothing is made up. The imputed values are uncertain, and the information comes from the observed $K$ and $M$ of those species.` },
      ],
      reveal: c => md`
The 89% interval for $\beta_M$ goes from a width of ${fmt(c.width('cc', 'bM'), 2)} with ${c.nObs} species to ${fmt(c.width('imp', 'bM'), 2)} with all ${c.N}. Next you will see all the slopes side by side.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'Three ways to handle the gaps',
      body: md`
Each row is a slope for milk energy: the dot is the posterior mean, the bar the 89% interval. All models were fitted with PyMC using the same priors.

Add the two models that impute the missing values, one at a time, and compare each slope with the complete-case version.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          controls: [{ id: 'show', label: 'models shown', options: ['complete cases only', '+ imputation from neocortex alone', '+ imputation using body mass'], value: 'complete cases only' }],
          height: 280, xLabel: 'slope (standard deviations of milk energy per standard deviation of predictor)',
          view: s => {
            const level = ['complete cases only', '+ imputation from neocortex alone', '+ imputation using body mass'].indexOf(s.show);
            const rowsFor = (tag, k, y, color, label) => ({ y, lo: c.fits[tag][k].lo, hi: c.fits[tag][k].hi, mid: c.fits[tag][k].mean, color, label });
            const rows = [rowsFor('cc', 'bB', 5, 1, 'complete cases'), rowsFor('cc', 'bM', 2, 1)];
            if (level >= 1) rows.push(rowsFor('imp', 'bB', 4, 0, 'imputed'), rowsFor('imp', 'bM', 1, 0));
            if (level >= 2) rows.push(rowsFor('joint', 'bB', 3, 4, 'imputed with mass'), rowsFor('joint', 'bM', 0, 4));
            const w = t => md`$\beta_B$ ${fmt(c.width(t, 'bB'), 2)}, $\beta_M$ ${fmt(c.width(t, 'bM'), 2)}`;
            return {
              x: [-1.4, 1.4], y: [-0.6, 5.6],
              yCats: ['βM, imputed with mass', 'βM, imputed', 'βM, complete cases', 'βB, imputed with mass', 'βB, imputed', 'βB, complete cases'],
              intervals: rows,
              vlines: [{ x: 0, dash: true }],
              readout: md`Interval widths. Complete cases: ${w('cc')}.${level >= 1 ? md` Imputed: ${w('imp')}.` : ''}${level >= 2 ? md` Imputed with mass: ${w('joint')}.` : ''}`,
              out: { level },
            };
          },
        },
      }),
      goal: 'Show all three models.',
      done: (c, w) => w.level === 2,
      solution: () => ({ show: '+ imputation using body mass' }),
      feedback: {
        right: c => md`
Both imputation models give narrower intervals than the complete-case fit, for both slopes, because ${c.nMiss} more species contribute their milk energy and body mass. The simple imputation also moves both slopes a little toward zero ($\beta_B$ from ${fmt(c.fits.cc.bB.mean, 2)} to ${fmt(c.fits.imp.bB.mean, 2)}); the version that uses body mass moves them back (${fmt(c.fits.joint.bB.mean, 2)}).

In these data the conclusions do not change: all three intervals for $\beta_B$ are above zero and all for $\beta_M$ below. The difference lies in how the gaps are filled, which the next figures show.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'A missing value is a parameter',
      body: c => md`
**Bayesian imputation** gives each missing value its own parameter and adds a model for the variable that has gaps:

$$\qa{B_i} \sim \text{Normal}(\nu,\ \sigma_B)$$

For the ${c.nObs} species where $B_i$ is observed, this line is a likelihood: it estimates $\nu$ and $\sigma_B$, the mean and spread of neocortex values. For the ${c.nMiss} where it is missing, the same line is a **prior** for the [[a:unknown $B_i$]], learned from the observed species. The regression of $K$ on $B$ and $M$ then updates that prior, so each [[a:imputed value]] gets a posterior distribution.

In practice the model builds one vector of length ${c.N} that holds the observed values and the ${c.nMiss} parameters at the missing positions, and uses it where the data would go. The figure shows the posterior means and 89% intervals of the [[a:imputed values]] against the [[b:observed species]].`,
      widget: c => ({ type: 'fnplot', params: { height: 320, view: () => imputedScatter(c, 'imp', 'x') } }),
    },
    {
      kind: 'interact', phase: 'name', id: 'imputation-follows-mass',
      title: 'Let the imputation use body mass',
      body: c => md`
The plot shows neocortex against log body mass. Among the ${c.nObs} complete species the two are clearly correlated (correlation ${fmt(c.obsCor, 2)}): larger primates have a larger neocortex percentage.

The model $B_i \sim \text{Normal}(\nu, \sigma_B)$ ignores that. A better one models both predictors together:

$$(M_i, B_i) \sim \text{MVNormal}\big((\mu_M, \mu_B),\ \mathbf{S}\big)$$

where the covariance matrix $\mathbf{S}$ contains their correlation $\rho$. **Choose the imputation model whose imputed values keep the association that the observed species show.**`,
      widget: c => ({
        type: 'fnplot',
        params: {
          controls: [{ id: 'model', label: 'imputation model', options: ['neocortex alone', 'neocortex and body mass together'], value: 'neocortex alone' }],
          height: 320,
          view: s => {
            const tag = s.model === 'neocortex alone' ? 'imp' : 'joint';
            return {
              ...imputedScatter(c, tag, 'y'),
              readout: md`Slope of the imputed means on body mass: **${fmt(c.fits[tag].impSlope, 2)}** (observed species: ${fmt(c.obsSlope, 2)}).`,
              out: { tag },
            };
          },
        },
      }),
      check: (c, w) => (w.tag === 'joint' ? true : { ok: false, msg: md`With neocortex alone the imputed values sit in a flat band whatever the body mass (slope ${fmt(c.fits.imp.impSlope, 2)}), while the observed species rise.` }),
      solution: () => ({ model: 'neocortex and body mass together' }),
      hints: [md`Look at whether the open points rise from left to right like the filled ones.`],
      feedback: {
        right: c => md`
The joint model estimates $\rho \approx ${fmt(c.rho, 2)}$ from the data and uses it: a heavy species gets a high imputed neocortex, a light one a low value. The intervals are also narrower, because body mass now carries information about each missing value. The mountain gorilla's imputed value moves from ${fmt(c.fits.imp.impMean[c.jG], 2)} to ${fmt(c.fits.joint.impMean[c.jG], 2)}.

The multivariate normal is the simplest model of the association. If you know more about how the two variables relate, use that instead.`,
        wrong: md`Not yet.`,
      },
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example: the mountain gorilla',
      body: c => md`
The joint model estimates (posterior means) $\mu_M = ${fmt(c.R.muM, 2)}$, $\mu_B = ${fmt(c.R.muB, 2)}$, $\sigma_M = ${fmt(c.R.sdM, 2)}$, $\sigma_B = ${fmt(c.R.sdB, 2)}$ and $\rho = ${fmt(c.R.rho, 2)}$. The mountain gorilla has log body mass $M = ${fmt(c.gM, 2)}$ (standardised) and no neocortex value. Ignoring the milk data for a moment, what does the predictor model alone predict for its $B$?`,
      lines: [
        md`For a bivariate normal, the mean of $B$ given $M$ is $\mu_B + \rho \dfrac{\sigma_B}{\sigma_M}(M - \mu_M)$, and its standard deviation is $\sigma_B\sqrt{1-\rho^2}$.`,
        c => md`Slope: $\rho\, \sigma_B / \sigma_M = ${fmt(c.R.rho, 2)} \times ${fmt(c.R.sdB, 2)} / ${fmt(c.R.sdM, 2)} \approx ${fmt(c.gSlope, 2)}$.`,
        c => md`Mean: $${fmt(c.R.muB, 2)} + ${fmt(c.gSlope, 2)} \times (${fmt(c.gM, 2)} - ${fmt(c.R.muM, 2)}) \approx ${fmt(c.gMean, 2)}$.`,
        c => md`The full model gives a posterior mean of ${fmt(c.fits.joint.impMean[c.jG], 2)} with standard deviation ${fmt(c.fits.joint.impSd[c.jG], 2)}, while $\sigma_B\sqrt{1-\rho^2} \approx ${fmt(c.condSd, 2)}$. The mean is close; the full posterior is a little narrower.`,
      ],
      ask: 'Why is the full posterior for the gorilla a little narrower than the prediction from body mass alone?',
      options: [
        { text: 'The regression of milk energy on neocortex also carries information: the gorilla\'s observed milk energy constrains its B', correct: true, why: md`Once $\beta_B$ is estimated, a species' milk energy says something about its neocortex. The imputed value combines the body-mass prediction with that information, so its posterior is narrower than either alone.` },
        { text: 'The imputed value is treated as known once it has been estimated', misconception: 'imputed-is-data', why: md`The imputed value keeps a whole posterior distribution, with a standard deviation that is large compared with the spread of the data. It is never fixed at one number.` },
        { text: 'The gorilla is the heaviest species, and extreme values are estimated more precisely', misconception: 'slip', why: md`Distance from the mean does not shrink the conditional standard deviation $\sigma_B\sqrt{1-\rho^2}$, which is the same for every body mass.` },
      ],
    },
    {
      kind: 'numeric', phase: 'practice', id: 'conditional-sd-imputation', support: true,
      body: c => md`
An imputation model treats two standardised predictors as bivariate normal. Its estimates are $\sigma_B = ${fmt(c.R.sdB, 2)}$ for the predictor with gaps and a correlation of $\rho = ${fmt(c.R.rho, 2)}$ with the fully observed one. Before the outcome is taken into account, the prior standard deviation of a missing value given the observed predictor is

$$\sigma_B\sqrt{1-\rho^2}$$

What is it?`,
      answer: c => ({ value: c.condSd, tol: 0.01 }),
      digits: 2,
      hints: [md`Square $\rho$, subtract it from 1, take the square root, then multiply by $\sigma_B$.`],
      feedback: {
        right: c => md`$${fmt(c.R.sdB, 2)} \times \sqrt{1 - ${fmt(c.R.rho, 2)}^2} \approx ${fmt(c.condSd, 2)}$. Knowing the correlated predictor removes part of the spread: with $\rho = 0$ the prior would have the full $\sigma_B$, and only with $|\rho|$ near 1 would it shrink to almost nothing.`,
        wrong: c => md`$\sqrt{1 - ${fmt(c.R.rho, 2)}^2} = ${fmt(Math.sqrt(1 - c.R.rho ** 2), 2)}$, and multiplied by ${fmt(c.R.sdB, 2)} that gives ${fmt(c.condSd, 2)}.`,
      },
    },
    {
      kind: 'numeric', phase: 'practice', id: 'conditional-mean-imputation',
      body: c => md`
In a model of primate milk, neocortex percent $B$ and log body mass $M$ (both standardised) are modelled as bivariate normal with $\mu_M = ${fmt(c.R.muM, 2)}$, $\mu_B = ${fmt(c.R.muB, 2)}$, $\sigma_M = ${fmt(c.R.sdM, 2)}$, $\sigma_B = ${fmt(c.R.sdB, 2)}$ and $\rho = ${fmt(c.R.rho, 2)}$.

The Bolivian squirrel monkey has $M = ${fmt(c.sMval, 2)}$ and no neocortex value. From the predictor model alone, before the milk data are used, what is the mean of its $B$?`,
      answer: c => ({ value: c.sMean, tol: 0.03 }),
      digits: 2,
      hints: [md`The mean of $B$ given $M$ is $\mu_B + \rho\,(\sigma_B/\sigma_M)(M - \mu_M)$.`],
      feedback: {
        right: c => md`
About ${fmt(c.sMean, 2)}: a light species is expected to have a low neocortex percentage.

The full model, though, puts it at ${fmt(c.fits.joint.impMean[c.jS], 2)}. This species' milk is very energetic ($K = ${fmt(c.sK, 2)}$), and since $\beta_B > 0$, energetic milk is evidence for a larger neocortex. The imputation uses every part of the model, the outcome included.`,
        wrong: c => md`$${fmt(c.R.muB, 2)} + ${fmt(c.R.rho, 2)} \times (${fmt(c.R.sdB, 2)}/${fmt(c.R.sdM, 2)}) \times (${fmt(c.sMval, 2)} - ${fmt(c.R.muM, 2)}) \approx ${fmt(c.sMean, 2)}$.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'imputation-line-roles',
      title: 'One line, two jobs',
      body: md`
A regression of milk energy on neocortex percent $B$ includes the line

$$B_i \sim \text{Normal}(\nu,\ \sigma_B)$$

with $\nu$ and $\sigma_B$ estimated. $B$ is observed for some species and missing for others. Which statement about this line is right?`,
      options: [
        { text: 'For observed species it is a likelihood that informs ν and σ_B; for missing species it is a prior for the unknown B_i', correct: true, why: md`The same distribution plays both roles, which is why the prior for a missing value is learned from the observed ones, like the population distribution in a multilevel model.` },
        { text: 'It applies only to the missing species; the observed values enter only through the regression', misconception: 'imputed-is-data', why: md`If the observed values did not enter this line, nothing would tell the model what $\nu$ and $\sigma_B$ are, and the prior for the missing values would be uninformed.` },
        { text: 'It replaces each missing value with ν, the estimated mean', misconception: 'mean-imputation-safe', why: md`Each missing value is a parameter with a whole posterior distribution, which the regression shifts away from $\nu$ depending on that species' milk energy.` },
        { text: 'It claims that neocortex percentages follow a bell curve, which is false since they are bounded', misconception: 'slip', why: md`A Gaussian here describes the values by a mean and a variance only. It is a conservative choice, though a bounded or thick-tailed model would be better if you know more.` },
      ],
      hints: [md`Ask what the line does for a row where $B_i$ is a number, and for one where it is a parameter.`],
    },
    {
      kind: 'choice', phase: 'practice', id: 'mean-fill-milk',
      title: 'Why not just fill in the mean?',
      body: c => md`
In the primate milk data (${c.N} species, neocortex missing for ${c.nMiss}) an analyst fills each missing standardised neocortex value with 0, the mean of the observed values, and fits the regression. The neocortex slope comes out at ${fmt(c.fits.fill.bB.mean, 2)}, close to the ${fmt(c.fits.imp.bB.mean, 2)} from Bayesian imputation.

What is the problem with the filled-in analysis, even here?`,
      options: [
        { text: 'It tells the model the 12 values are known exactly, and places every gap at the average whatever the species\' body mass', correct: true, why: c => md`The imputation models give these values posterior standard deviations around ${fmt(c.fits.joint.impSd[c.jG], 1)}, not 0, and the joint model puts the mountain gorilla at ${fmt(c.fits.joint.impMean[c.jG], 2)}, far from 0. That the slope agrees here is luck of these data, not a property of the method.` },
        { text: 'None: the slopes agree, so the shortcut is justified', misconception: 'mean-imputation-safe', why: md`Agreement in one data set does not make the method sound. Filling with a constant contradicts the observed correlation with body mass and hides the uncertainty about the missing values.` },
        { text: 'It uses fewer species than a complete-case analysis', misconception: 'slip', why: c => md`It uses all ${c.N}. Its fault is how it treats the ${c.nMiss} it fills in.` },
      ],
      hints: [md`How certain is the model about a value you typed in, and does that value depend on body mass?`],
    },
    {
      kind: 'choice', phase: 'transfer', id: 'no-statistical-rescue',
      title: 'What the surviving records can tell us',
      body: md`
A historian asks whether medieval towns with a merchant guild ($G$) grew faster ($P$). Whether a town had a guild is known only where written town records survive ($W$), and records survive mainly in towns that grew, because growing towns kept archives. So $G \rightarrow P \rightarrow W \rightarrow R$, where $R$ marks a missing guild value, and the guild column with gaps, $G^*$, depends on both $G$ and $R$. Growth is known for every town. For an entire range of low growth rates, no guild records survive. You have no independent information about guilds in that range.

What can the surviving records alone establish about all the towns, without extrapolating?`,
      widget: c => ({ type: 'dag', params: { graph: c.gT, pos: { G: [0.1, 0.15], P: [0.5, 0.15], W: [0.9, 0.15], R: [0.9, 0.85], 'G*': [0.1, 0.85] }, mode: 'view' } }),
      options: [
        { text: 'We can compare the recorded towns. Extending that comparison to all towns requires assumptions about guilds at low growth rates.', correct: true, why: md`At a given growth rate $P$, the graph blocks the path from $G$ to missingness $R$. Where records survive, we can estimate the share of towns with guilds at that growth rate. In the gap there is no overlap. Different guild histories there could give exactly the same surviving records.` },
        { text: 'Adjust for W: it is the cause of missingness, so conditioning on it closes the path', misconception: 'adjust-cause-of-missingness', why: md`Conditioning on $W$ does block $R \leftarrow W \leftarrow P$, but $W$ is a consequence of the outcome $P$. Conditioning on it biases the estimate of $G \rightarrow P$.` },
        { text: 'Impute G inside the model from the towns with records', misconception: 'imputation-is-automatic', why: md`No town in the missing growth range has an observed guild status. A model fitted elsewhere would have to extrapolate into that range.` },
        { text: 'Code every missing value as "no guild", since no guild is documented', misconception: 'absence-of-record-is-absence', why: md`That assumes every town with a guild left a record. It is the strongest imputation model of all, and here it would make guilds and growth look linked by construction.` },
      ],
      hints: [md`At each growth rate, can you find any towns whose guild status you know?`],
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-imputing-missing',
      title: 'From memory',
      body: md`Without looking back: how does a Bayesian model impute a missing predictor value, what does the imputation gain over dropping incomplete rows, and when can it not help?`,
      model: md`
Each missing value becomes a parameter, and the variable with gaps gets its own model, such as a normal distribution or a joint normal with a correlated predictor. For observed rows that model is a likelihood that estimates its parameters; for missing rows it is the prior, which the rest of the model, the outcome included, then updates. The other variables of the incomplete rows are kept, so estimates are usually more precise than with complete cases, and the imputed values keep their uncertainty. Imputation needs credible assumptions about how values arise and go missing. If no records survive across an entire range of outcomes, predictions for that range require extrapolation or independent evidence.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: c => md`
- **Bayesian imputation**: each missing value is a parameter, and the variable with gaps has its own model. That model is a likelihood where values are observed and a prior where they are missing.
- Keeping the ${c.nMiss} incomplete species narrowed both slope intervals compared with the ${c.nObs} complete cases, because their milk energy and body mass are used.
- Modelling the predictors jointly ($\rho \approx ${fmt(c.rho, 2)}$) lets body mass inform each missing neocortex value. The outcome informs it too.
- Filling gaps with a constant claims knowledge you do not have, even when it happens to give a similar slope.
- Imputation is only as good as its generative model. Where no records survive at any growth rate in a whole range, the other towns alone cannot tell us how common guilds were there.

Next: missing values that are discrete, such as an unknown category, which need a different trick.`,
    },
  ],
};
