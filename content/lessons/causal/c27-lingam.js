import { md, fmt } from '../../../app/runtime/md.js';

const KINDS = ['linear, Gaussian noise', 'linear, uniform noise', 'cubic, Gaussian noise'];
const KEY = { [KINDS[0]]: 'gauss', [KINDS[1]]: 'unif', [KINDS[2]]: 'cubic' };
const DIRS = ['Y on X (true direction)', 'X on Y (reversed)'];
const SHOWS = ['residuals', 'data and fit'];

export default {
  id: 'c27-lingam',
  title: 'Using the noise: ANM and LiNGAM',
  track: 'causal',
  minutes: 14,
  question: 'Two variables move together, and independence tests cannot say which one causes the other. Is there anything else in the data that can?',
  summary: 'Tell cause from effect in a pair of variables by checking in which direction the residuals are independent of the predictor, and say when that check has nothing to work with.',
  prereqs: ['c26-ges', 'c08-chains-forks-colliders'],
  sources: [{ book: 'molak', chapter: 13 }, { note: '13 - Causal Discovery - From Assumptions to Applications' }],
  misconceptions: {
    'uncorrelated-is-independent': 'Taking zero correlation between two variables for independence',
    'more-data-fixes-identifiability': 'Expecting a larger sample to recover something the distribution does not contain',
    'arrow-returned-is-evidence': 'Trusting an arrow because the algorithm returned one, without checking the assumption that makes it informative',
    'gaussian-noise-is-safe': 'Assuming normally distributed noise is the easy case for every method',
  },

  setup({ E }) {
    const S = E.summary;
    // Three worlds, all with X -> Y. Only the mechanism and the noise differ.
    const model = kind => E.scm.scm({
      X: { f: (_, u) => u, noise: r => (kind === 'unif' ? r.unif(-1, 1) : r.normal()) },
      Y: { parents: ['X'], f: (p, u) => (kind === 'cubic' ? p.X ** 3 + u : p.X + 0.5 * u), noise: r => (kind === 'unif' ? r.unif(-1, 1) : r.normal()) },
    });
    const method = (kind, x, y) => (kind === 'cubic' ? E.causal.anmDirection(x, y) : E.causal.lingamDirection(x, y));
    const poly = v => [v, v.map(u => u * u), v.map(u => u ** 3)];
    const nShow = 400;
    const show = {};
    for (const kind of ['gauss', 'unif', 'cubic']) {
      const d = model(kind).simulate(nShow, `c27-show-${kind}`);
      const zx = S.standardize(d.X), zy = S.standardize(d.Y);
      // Straight line for the linear worlds (LiNGAM), cubic polynomial for the nonlinear one (ANM).
      const fitOne = (a, b) => {
        const f = kind === 'cubic' ? E.fit.olsCols(poly(a), b) : E.fit.olsCols([a], b);
        const curve = t => f.beta[0] + f.beta[1] * t + (kind === 'cubic' ? f.beta[2] * t * t + f.beta[3] * t ** 3 : 0);
        return { pred: a, resp: b, res: f.residuals, curve, cor: S.cor(f.residuals, a) };
      };
      const sc = method(kind, d.X, d.Y);
      show[kind] = { xy: { ...fitOne(zx, zy), score: sc.forward }, yx: { ...fitOne(zy, zx), score: sc.backward }, direction: sc.direction };
    }
    // Uncorrelated is not independent: spread of the reversed residual in the tails and the middle of Y (uniform world).
    const spread = kind => {
      const { pred, res } = show[kind].yx, a = pred.map(Math.abs), q80 = S.quantile(a, 0.8), q50 = S.quantile(a, 0.5);
      return { outer: S.sd(res.filter((_, i) => a[i] > q80)), inner: S.sd(res.filter((_, i) => a[i] <= q50)) };
    };
    const spreadU = spread('unif'), spreadG = spread('gauss');
    // Many data sets per setting: how often is X -> Y chosen?
    const sizes = [50, 200, 800], nSets = 40, grid = {};
    for (const kind of ['gauss', 'unif', 'cubic']) for (const n of sizes) {
      const diffs = [];
      for (let s = 0; s < nSets; s++) {
        const d = model(kind).simulate(n, `c27-${kind}-${n}-${s}`), r = method(kind, d.X, d.Y);
        diffs.push(r.backward - r.forward);
      }
      grid[`${kind}-${n}`] = { diffs, correct: diffs.filter(v => v > 0).length };
    }
    const big = sizes[sizes.length - 1];
    // The check that the asymmetry has something to stand on: excess kurtosis of the residual (0 for a normal distribution).
    const kurt = kind => E.causal.excessKurtosis(show[kind].xy.res);
    const tr = { rows: 50000, kurt: 0.02 };
    return {
      show, nShow, spreadU, spreadG, sizes, nSets, grid, big, kurtU: kurt('unif'), kurtG: kurt('gauss'), half: nSets / 2, tr,
      corU: show.unif.yx.cor,
      gBig: grid[`gauss-${big}`].correct, uBig: grid[`unif-${big}`].correct, cBig: grid[`cubic-${big}`].correct,
      gAll: sizes.map(n => grid[`gauss-${n}`].correct), need: 39,
    };
  },

  claims: [
    // Gaussian: the two directions score alike, and neither stands out.
    c => Math.abs(c.show.gauss.xy.score - c.show.gauss.yx.score) < 0.03 && c.show.gauss.yx.score < 0.06,
    // Uniform noise: the reversed fit leaves clearly dependent residuals, the true one does not.
    c => c.show.unif.yx.score > 4 * c.show.unif.xy.score && c.show.unif.direction === 'x->y',
    c => c.show.cubic.yx.score > 1.8 * c.show.cubic.xy.score && c.show.cubic.direction === 'x->y',
    // Least squares makes every residual uncorrelated with its predictor.
    c => ['gauss', 'unif', 'cubic'].every(k => Math.abs(c.show[k].xy.cor) < 1e-9 && Math.abs(c.show[k].yx.cor) < 1e-9),
    c => c.spreadU.inner > 1.6 * c.spreadU.outer,
    c => Math.abs(c.spreadG.inner / c.spreadG.outer - 1) < 0.15,
    // Chance level for Gaussian at every sample size; near-perfect otherwise with enough data.
    c => c.gAll.every(k => k >= 12 && k <= 28),
    c => c.uBig >= c.need && c.cBig >= c.need,
    c => c.sizes.every(n => c.grid[`gauss-${n}`].correct < c.need) && c.grid['unif-50'].correct < c.need && c.grid['cubic-50'].correct < c.need,
    c => c.nSets === 40 && c.nShow === 400 && c.half === 20,
    c => c.kurtU < -1 && Math.abs(c.kurtG) < 0.4,                // uniform residuals are far from Gaussian, Gaussian ones are not
  ],

  steps: [
    {
      kind: 'read', phase: 'hook',
      title: 'Two variables, two arrows',
      body: md`
PC and GES both stop at a Markov equivalence class. With only two dependent variables that class is as uninformative as it gets: $X \rightarrow Y$ and $Y \rightarrow X$ imply the same (in)dependencies, so no independence test and no BIC score separates them.

**Functional causal discovery** looks somewhere else. It assumes a form for the mechanism, for example

$$Y = f(X) + N, \qquad N \text{ independent of } X,$$

where $N$ is the **noise**: everything else that moves $Y$. Then it asks whether the data can be written that way in one direction but not in the other.

The practical test: fit a regression in each direction and look at what is left over, the **residuals**. A correct model leaves residuals that are independent of the predictor.`,
    },
    {
      kind: 'predict', phase: 'hook',
      title: 'The plainest world',
      body: md`
$X$ is drawn from a normal distribution and $Y = X + 0.5 \times$ (normal noise). So $X$ causes $Y$, the relation is a straight line, and everything is Gaussian.

You regress $Y$ on $X$ (the true direction) and $X$ on $Y$ (reversed), and plot each set of residuals against its predictor.

What will you see?`,
      options: [
        { text: 'Two shapeless clouds. Nothing distinguishes the two directions', correct: true, why: md`In the linear-Gaussian world the reversed model is just as valid a description of the data as the true one.` },
        { text: 'A shapeless cloud for the true direction, a visible pattern for the reversed one', misconception: 'gaussian-noise-is-safe', why: md`That is what happens in the other two worlds of this lesson, but not here. The Gaussian case is the exception.` },
        { text: 'A visible pattern in both, because Y is noisier than X', misconception: 'slip', why: md`A straight-line fit removes the linear trend in either direction, and with Gaussian variables there is nothing else to find.` },
      ],
      reveal: c => md`
Both plots are shapeless. A dependence score between residual and predictor (0 means no sign of dependence) gives **${fmt(c.show.gauss.xy.score, 3)}** for the true direction and **${fmt(c.show.gauss.yx.score, 3)}** for the reversed one, on ${c.nShow} simulated pairs.

Least squares always makes the residual *uncorrelated* with the predictor. For jointly Gaussian variables, uncorrelated is the same as independent. So the reversed model also has "independent noise". Next, change the noise and look again.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'Look at the leftovers',
      body: c => md`
Three simulated worlds with ${c.nShow} pairs each, all generated with $X \rightarrow Y$:

- **linear, Gaussian noise:** $Y = X + 0.5N$, with $X$ and $N$ normal
- **linear, uniform noise:** the same line, with $X$ and $N$ uniform on $[-1, 1]$
- **cubic, Gaussian noise:** $Y = X^3 + N$

Variables are standardised. The linear worlds get a straight-line fit, the cubic world a cubic polynomial. Switch the direction of the regression and compare the residual plots.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          controls: [
            { id: 'kind', label: 'world', options: KINDS, value: KINDS[0] },
            { id: 'dir', label: 'regress', options: DIRS, value: DIRS[0] },
            { id: 'show', label: 'show', options: SHOWS, value: SHOWS[0] },
          ],
          height: 320,
          view: s => {
            const k = KEY[s.kind], rev = s.dir === DIRS[1], f = c.show[k][rev ? 'yx' : 'xy'], other = c.show[k][rev ? 'xy' : 'yx'];
            const pn = rev ? 'Y' : 'X', rn = rev ? 'X' : 'Y', resid = s.show === SHOWS[0];
            return {
              x: [-3.5, 3.5], y: resid ? [-2.6, 2.6] : [-3.5, 3.5],
              xLabel: `${pn} (standardised)`, yLabel: resid ? `residual of ${rn} given ${pn}` : `${rn} (standardised)`,
              points: [{ xs: f.pred, ys: resid ? f.res : f.resp, r: 2.5, color: rev ? 1 : 0, opacity: 0.7, ring: false }],
              curves: resid ? [] : [{ fn: f.curve, color: 2 }],
              hlines: resid ? [{ y: 0, dash: true }] : [],
              readout: md`Dependence between residual and ${pn}: **${fmt(f.score, 3)}** (other direction: ${fmt(other.score, 3)}). Their correlation is zero in every case, by construction of least squares.`,
              out: { score: f.score, reversed: rev, k },
            };
          },
        },
      }),
      goal: 'Find a world and a direction where the residual cloud clearly changes shape from left to right.',
      done: (c, w) => w.reversed && w.k !== 'gauss' && w.show === SHOWS[0],
      solution: () => ({ kind: KINDS[1], dir: DIRS[1], show: SHOWS[0] }),
      feedback: {
        right: c => md`
In the reversed direction the non-Gaussian worlds give themselves away. With uniform noise the cloud is a slanted parallelogram: the range of the residual depends on where you are along $Y$ (score ${fmt(c.show.unif.yx.score, 3)} against ${fmt(c.show.unif.xy.score, 3)} in the true direction). With the cubic mechanism the residual spread changes across $Y$ (score ${fmt(c.show.cubic.yx.score, 3)} against ${fmt(c.show.cubic.xy.score, 3)}).

In the Gaussian world both directions look the same.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'Independent residuals point the way',
      body: c => md`
The figure overlays both regressions for the uniform-noise world. Assume the model

$$Y = bX + N, \qquad N \text{ independent of } X$$

- In the true direction, the [[a:residual of Y given X]] is the noise $N$ itself: a band of the same height at every $X$.
- In the reversed direction, the [[b:residual of X given Y]] is $X - cY$. Both it and $Y$ are mixtures of the same two sources, $X$ and $N$, so it cannot be independent of $Y$ unless those sources are Gaussian (a theorem of Darmois and Skitovich). Its range narrows towards the ends of $Y$.

**Uncorrelated is not independent.** Least squares guarantees the first in either direction. Only the true direction gives the second, and only when the noise is not Gaussian.

**LiNGAM** (Linear Non-Gaussian Acyclic Model) builds discovery on this.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          height: 300, directLabels: false,
          view: () => {
            const u = c.show.unif, half = Math.floor(c.nShow / 2);
            return {
              x: [-2.6, 2.6], y: [-1.5, 1.5], xLabel: 'predictor (standardised)', yLabel: 'residual',
              points: [
                { xs: u.xy.pred.slice(0, half), ys: u.xy.res.slice(0, half), r: 2.6, color: 0, opacity: 0.75, ring: false, label: 'residual of Y given X (true direction)' },
                { xs: u.yx.pred.slice(0, half), ys: u.yx.res.slice(0, half), r: 2.6, color: 1, opacity: 0.75, ring: false, label: 'residual of X given Y (reversed)' },
              ],
              hlines: [{ y: 0, dash: true }],
              readout: md`Linear world with uniform noise, ${half} pairs per direction. Dependence score: **${fmt(u.xy.score, 3)}** in the true direction, **${fmt(u.yx.score, 3)}** reversed.`,
            };
          },
        },
      }),
    },
    {
      kind: 'read', phase: 'name',
      title: 'LiNGAM and ANM: what each assumes',
      body: md`
**LiNGAM** assumes linear mechanisms, independent **non-Gaussian** noise terms, an acyclic graph and no hidden confounders. In return it orients every edge, does not need the faithfulness assumption, and estimates the edge weights too.

The original LiNGAM is based on **independent component analysis** (ICA), which unmixes the data into independent non-Gaussian sources; it is not scale-invariant, which can cause estimation errors. **DirectLiNGAM** is the ICA-free variant: it uses a series of regressions to find the causal order, and it is the version that gCastle runs in the book. The fit-both-directions-and-test-the-residuals check below is the DirectLiNGAM idea in its simplest, two-variable form, not how ICA-based LiNGAM works.

The **additive noise model** (ANM) keeps the form $Y = f(X) + N$ but lets $f$ be a curve. There the asymmetry comes from the nonlinearity, and Gaussian noise is fine.

Both asymmetries show up in the same check: fit each direction, keep the one whose residuals are independent of the predictor. The one case neither can orient is a **straight line with Gaussian noise**.

The check you did by eye, in code:`,
      widget: { type: 'code', params: { file: 'c27-lingam-residuals.py', start: 1, highlight: [20, 21], caption: 'Residuals in both directions (in the style of the chapter notes)' } },
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example: orient one pair',
      body: c => md`
${c.nShow} simulated pairs $(X, Y)$ with a straight-line relation. Decide between $X \rightarrow Y$ and $Y \rightarrow X$, and say how far to trust the answer.`,
      lines: [
        md`**Fit both directions** with a straight line: $Y$ on $X$, and $X$ on $Y$. Keep the two sets of residuals.`,
        c => md`**Score the dependence** between each residual and its predictor (0 means none): **${fmt(c.show.unif.xy.score, 3)}** for $Y$ on $X$, **${fmt(c.show.unif.yx.score, 3)}** for $X$ on $Y$.`,
        md`**Pick the direction with the smaller score**, the one that leaves independent residuals: $X \rightarrow Y$.`,
        c => md`**Check what the method stands on.** The asymmetry exists only if the noise is not Gaussian. A rough check is the **excess kurtosis** of the residual, which is 0 for a normal distribution: here it is ${fmt(c.kurtU, 2)}, far from 0 (a flat-topped, uniform-like shape). The arrow has something to stand on.`,
        c => md`**Contrast.** The same recipe on ${c.nShow} linear-Gaussian pairs gives scores of ${fmt(c.show.gauss.xy.score, 3)} and ${fmt(c.show.gauss.yx.score, 3)} and a residual kurtosis of ${fmt(c.kurtG, 2)}. It still picks a direction, and that pick means nothing.`,
      ],
      ask: md`The comparison in step 3 already returned an arrow. Why is the check in step 4 needed?`,
      options: [
        { text: 'The comparison returns an arrow for any data. Only with non-Gaussian noise (or a nonlinear mechanism) does the smaller score carry information about direction', correct: true, why: md`The method fails silently: with linear-Gaussian data the two scores estimate the same quantity and the smaller one is chosen by sampling noise. Checking the assumption is the only way to know which situation you are in.` },
        { text: 'The kurtosis is a second, independent test of whether X causes Y', misconception: 'arrow-returned-is-evidence', why: md`Kurtosis says nothing about direction. It describes the shape of the noise, which decides whether the direction can be read from these data at all.` },
        { text: 'A non-zero kurtosis proves there is no hidden confounder', misconception: 'slip', why: md`No. LiNGAM assumes there is no hidden confounder, and nothing in this check tests that.` },
      ],
    },
    {
      kind: 'choice', phase: 'practice', id: 'uncorrelated-not-independent', support: true,
      title: 'Uncorrelated or independent?',
      body: c => md`
Two variables are **independent** when nothing about the distribution of one changes with the value of the other. Correlation measures only a straight-line trend.

In a simulated linear world with uniform noise ($X \rightarrow Y$), $X$ was regressed on $Y$, the reversed direction. Two facts about the residuals, from ${c.nShow} pairs:

- their correlation with $Y$ is zero (up to rounding error);
- their standard deviation is **${fmt(c.spreadU.outer, 2)}** among the 20% of points with the most extreme $Y$, and **${fmt(c.spreadU.inner, 2)}** among the half with $Y$ closest to its mean.

Are the residuals independent of $Y$?`,
      options: [
        { text: 'No. Knowing Y tells you how spread out the residual is, even though it does not tell you its mean', correct: true, why: c => md`Here the spread of the residual roughly halves in the tails of $Y$, so its distribution changes with $Y$. Least squares removes the straight-line trend and nothing more. (In the Gaussian world the same two numbers are ${fmt(c.spreadG.outer, 2)} and ${fmt(c.spreadG.inner, 2)}.)` },
        { text: 'Yes. A correlation of zero means independent', misconception: 'uncorrelated-is-independent', why: md`Zero correlation means no *linear* trend. It implies independence only in special cases, the jointly Gaussian one being the famous example. Here the spread of the residual depends on $Y$.` },
        { text: 'It cannot be decided, because the regression was fitted in the wrong direction', misconception: 'slip', why: md`Independence is a property of the two columns of numbers, whichever way the regression was run. The two standard deviations already answer it.` },
      ],
      hints: [md`Compare the two standard deviations. If the residual were independent of $Y$, would they differ?`],
    },
    {
      kind: 'choice', phase: 'practice', id: 'anm-direction',
      title: 'ANM on a curve',
      body: c => md`
An additive noise model assumes $\text{effect} = f(\text{cause}) + \text{noise}$, with the noise independent of the cause.

${c.nShow} simulated pairs were generated as $Y = X^3 + N$ with Gaussian $N$. A flexible curve was fitted in each direction and the dependence between residual and predictor was scored (0 means no sign of dependence):

- $Y$ regressed on $X$: **${fmt(c.show.cubic.xy.score, 3)}**
- $X$ regressed on $Y$: **${fmt(c.show.cubic.yx.score, 3)}**

Which direction does the method choose?`,
      options: [
        { text: 'X → Y, because that fit leaves the residuals that depend least on the predictor', correct: true, why: md`The true mechanism adds noise that knows nothing about $X$. Going backwards, no curve $g$ makes $X - g(Y)$ independent of $Y$: where the cubic is steep, $Y$ pins $X$ down tightly, and where it is flat, it does not.` },
        { text: 'Y → X, because that fit has the larger score', misconception: 'slip', why: md`The score measures *dependence* of the residual on the predictor. A large value is evidence against that direction.` },
        { text: 'Whichever fit has the smaller residual variance', misconception: 'better-fit-is-better-model', why: md`Goodness of fit is not the criterion. A reversed model can fit tightly and still leave residuals whose distribution changes with the predictor.` },
      ],
      hints: [md`A correct additive noise model leaves residuals that are independent of the predictor. Which score is closer to zero?`],
    },
    {
      kind: 'numeric', phase: 'practice', id: 'gaussian-coin-flip',
      title: 'An answer every time',
      body: c => md`
A pairwise residual-test routine (the DirectLiNGAM idea) fits a straight line in each direction, scores how strongly each residual depends on its predictor, and returns the direction with the smaller score. It always returns one.

You simulate **${c.nSets}** separate data sets from a **linear-Gaussian** world, each with ${c.big} pairs and each truly $X \rightarrow Y$, and run the routine on every one.

In how many of the ${c.nSets} do you expect it to say $X \rightarrow Y$?`,
      answer: c => ({ value: c.half, tol: 2 }),
      digits: 0,
      hints: [md`In the linear-Gaussian world both residuals are independent of their predictors. What decides which score comes out smaller?`, md`Sampling noise alone: a coin flip per data set.`],
      feedback: {
        right: c => md`
About half: ${c.half} of ${c.nSets} on average. In the simulation it said $X \rightarrow Y$ in **${c.gBig} of ${c.nSets}**. With uniform noise the same routine was right in ${c.uBig} of ${c.nSets}, and ANM on a cubic world in ${c.cBig} of ${c.nSets}.

This is an **identifiability** failure, the same kind as a Markov equivalence class: the information is not in the distribution. The danger is that the output looks the same either way: an arrow.`,
        wrong: c => md`Both scores estimate the same quantity (zero dependence), so which one is smaller is a coin flip: expect about ${c.half} of ${c.nSets}. The simulation gave ${c.gBig}.`,
      },
    },
    {
      kind: 'interact', phase: 'practice', id: 'more-data-or-different-data',
      title: 'More data, or different data?',
      body: c => md`
Each dot is one simulated data set with true direction $X \rightarrow Y$, put through the residual-independence method. Its height is the reversed score minus the true-direction score, so a dot **above zero** means the method chose correctly.

Find a setting where the method is right in at least **${c.need} of ${c.nSets}** data sets. Try to get there with the Gaussian world first.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          controls: [
            { id: 'kind', label: 'world', options: KINDS, value: KINDS[0] },
            { id: 'size', label: 'pairs per data set', options: c.sizes, value: c.sizes[0] },
          ],
          height: 280, xLabel: 'data set', yLabel: 'reversed score − true score',
          view: s => {
            const g = c.grid[`${KEY[s.kind]}-${s.size}`], idx = g.diffs.map((_, i) => i + 1);
            const [lo, hi] = KEY[s.kind] === 'cubic' ? [-0.3, 0.5] : [-0.16, 0.16];
            const pick = good => ({ xs: idx.filter((_, i) => (g.diffs[i] > 0) === good), ys: g.diffs.filter(v => (v > 0) === good).map(v => Math.max(lo + 0.01, Math.min(hi - 0.01, v))) });
            return {
              x: [0, c.nSets + 1], y: [lo, hi],
              points: [{ ...pick(true), color: 0, r: 4.5, ring: false, label: 'chose X → Y (correct)' }, { ...pick(false), color: 3, r: 4.5, ring: true, label: 'chose Y → X (wrong)' }],
              hlines: [{ y: 0 }],
              readout: md`Correct in **${g.correct} of ${c.nSets}** data sets.`,
              out: { correct: g.correct, k: KEY[s.kind] },
            };
          },
        },
      }),
      check: (c, w) => (w.correct >= c.need ? true : { ok: false, msg: w.k === 'gauss' ? md`${w.correct} of ${c.nSets}. In the Gaussian world the count hovers around half at every sample size (${c.gAll.join(', ')} for ${c.sizes.join(', ')} pairs). More data does not help, because there is nothing to find.` : md`${w.correct} of ${c.nSets}. The asymmetry exists in this world, but with so few pairs the scores are too noisy to show it reliably. Increase the sample size.` }),
      solution: c => ({ kind: KINDS[1], size: c.big }),
      wrongExample: c => ({ kind: KINDS[0], size: c.big }),
      hints: [md`Change the world, not only the sample size.`, md`Uniform noise or the cubic mechanism, with the largest sample size.`],
      feedback: {
        right: (c, w) => md`${w.correct} of ${c.nSets}. Two different limits are at work. In the non-Gaussian and nonlinear worlds the direction is identifiable, and small samples only add noise that more data removes. In the linear-Gaussian world the direction is not identifiable, and the count stays near half (${c.gAll.join(', ')}) however much data you add.`,
        wrong: md`Not yet.`,
      },
    },
    {
      kind: 'choice', phase: 'transfer', id: 'lingam-on-gaussian-table',
      title: 'A confident arrow',
      body: c => md`
A health survey records body mass index and systolic blood pressure for ${c.tr.rows.toLocaleString('en-GB')} adults. The relation is a clean straight line, both variables look normally distributed, and the residuals of the fitted line have an excess kurtosis of ${fmt(c.tr.kurt, 2)}.

A colleague runs a LiNGAM implementation on the two columns. It returns: blood pressure $\rightarrow$ body mass index.

What is the right reading?`,
      options: [
        { text: 'The arrow is not evidence of direction: with a linear relation and Gaussian noise the method has no asymmetry to use', correct: true, why: md`LiNGAM's guarantee needs non-Gaussian noise. When that fails the algorithm still prints a graph, so checking the assumption (here, the near-zero kurtosis of the residuals) is your job.` },
        { text: c => `With ${c.tr.rows.toLocaleString('en-GB')} rows the result is reliable`, misconception: 'more-data-fixes-identifiability', why: md`Sample size fixes noisy estimates. It does not fix non-identifiability: in a linear-Gaussian world the method is right about half the time at every sample size.` },
        { text: 'The software found an arrow, so the data must contain one. Switching to ANM would confirm it', misconception: 'arrow-returned-is-evidence', why: md`The routine returns an arrow for any input. ANM needs a nonlinear mechanism (or non-Gaussian noise) for the same reason, so a straight line with Gaussian noise is the one case neither method can orient.` },
        { text: 'Gaussian noise is the textbook case, so LiNGAM is at its most trustworthy here', misconception: 'gaussian-noise-is-safe', why: md`For this method it is the opposite. Gaussian noise is exactly what erases the difference between the two directions.` },
      ],
      hints: [md`Which of LiNGAM's assumptions does "both look normally distributed" put in doubt?`],
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-lingam',
      title: 'From memory',
      body: md`Without looking back: how does the residual check tell cause from effect in a pair of variables, what do LiNGAM and ANM each assume, and in which case does the check return an arrow that means nothing?`,
      model: md`
Fit a regression in each direction and ask in which one the residuals are **independent** of the predictor (not merely uncorrelated, which least squares guarantees both ways). That direction is the causal one.

**LiNGAM** assumes linear mechanisms with non-Gaussian noise. **ANM** assumes a nonlinear mechanism with additive noise. Both assume no hidden confounding.

With a **linear mechanism and Gaussian noise** both directions leave independent residuals. The method still returns an arrow, right about half the time at any sample size, so the assumption has to be checked before the arrow is believed.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: c => md`
- A correct causal model of the form $Y = f(X) + N$ leaves residuals **independent** of the predictor. Fit both directions and compare.
- **LiNGAM**: linear mechanism, non-Gaussian noise. **ANM**: nonlinear mechanism, additive noise. Both orient edges that PC and GES leave undirected, and both assume no hidden confounding.
- Uncorrelated is not independent. Least squares guarantees the first in any direction. Only the true direction gives the second.
- **Linear plus Gaussian is not identifiable.** The method still answers, and is right about half the time (${c.gBig} of ${c.nSets} here), at any sample size.
- So the first thing to check is whether the assumption that creates the asymmetry holds in your data.

Next: NOTEARS turns the search over graphs into continuous optimisation.`,
    },
  ],
};
