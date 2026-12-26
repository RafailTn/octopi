import { md, fmt, num, pct } from '../../../app/runtime/md.js';

const nice = x => String(Number(Number(x).toFixed(2)) + 0);
const mat = M => `\\begin{pmatrix} ${M.map(r => r.map(nice).join(' & ')).join(' \\\\ ')} \\end{pmatrix}`;
const tex = p => p.replace('%', '\\%');
const ratio = height => (640 - 58 - 18) / (height - 14 - 46);   // x range / y range that gives fnplot equal scales (both axis labels set)

export default {
  id: 'mm29-pca-practice',
  title: 'PCA in practice',
  track: 'maths',
  minutes: 15,
  question: 'You have run PCA. How many components should you keep, would the answer change if you had recorded the data in other units, and what has PCA not told you?',
  summary: 'Read a table of explained variance, decide when to standardise, compute PCA from the singular value decomposition, rebuild data from a few components, and name what PCA does not do.',
  prereqs: ['mm28-pca', 'mm14-svd', 'mm15-low-rank'],
  sources: [
    { book: 'mml', chapter: 10, section: '10.4' },
    { book: 'mml', chapter: 10, section: '10.5' },
    { book: 'mml', chapter: 10, section: '10.6' },
  ],
  misconceptions: {
    'small-variance-is-noise': 'Assuming the components with small variance contain only noise',
    'standardising-fixes-everything': 'Thinking that standardising makes PCA find whatever direction matters for the task',
  },

  setup({ E }) {
    const L = E.linalg, ML = E.ml, S = E.summary;
    const cum = xs => xs.map((_, i) => xs.slice(0, i + 1).reduce((s, v) => s + v, 0));
    const firstReach = (cs, level) => cs.findIndex(v => v >= level - 1e-12) + 1;

    // Height and weight of 30 adults (simulated): height in metres, weight in kilograms.
    const r1 = new E.RNG('mm29-people');
    const people = Array.from({ length: 30 }, () => {
      const zh = r1.normal(0, 1), e = r1.normal(0, 1);
      return [S.round(1.7 + 0.08 * zh, 2), S.round(70 + 12 * (0.6 * zh + 0.8 * e), 0)];
    });
    const units = { metres: 1, centimetres: 100, millimetres: 1000 };
    const pcaIn = (unit, std) => {
      const X = people.map(r => [r[0] * units[unit], r[1]]);
      const p = ML.pca(std ? ML.standardise(X).Z : X), cov = ML.covariance(X);
      return { load: p.components[0].map(Math.abs), share: p.explained[0], varH: cov[0][0], varW: cov[1][1] };
    };
    const inM = pcaIn('metres', false), inCm = pcaIn('centimetres', false), inMm = pcaIn('millimetres', false);
    const stdM = pcaIn('metres', true), stdMm = pcaIn('millimetres', true);
    const corHW = S.cor(people.map(r => r[0]), people.map(r => r[1]));

    // Six exam scores for 12 students (simulated): two underlying abilities plus noise.
    const tests = ['algebra', 'geometry', 'statistics', 'reading', 'writing', 'vocabulary'];
    const loadA = [0.9, 0.8, 0.85, 0.2, 0.15, 0.2], loadB = [0.2, 0.25, 0.15, 0.9, 0.85, 0.8];
    const r2 = new E.RNG('mm29-exams');
    const scores = Array.from({ length: 12 }, () => {
      const fa = r2.normal(0, 1), fb = r2.normal(0, 1);
      return tests.map((_, j) => S.round(60 + 10 * (loadA[j] * fa + loadB[j] * fb + r2.normal(0, 0.35)), 0));
    });
    const students = scores.map((_, i) => `student ${i + 1}`);
    const Z = ML.standardise(scores).Z, n = Z.length, d = tests.length;
    const pz = ML.pca(Z);
    const explained = pz.explained, cumulative = cum(explained), kStar = firstReach(cumulative, 0.9);
    const recon = Array.from({ length: d + 1 }, (_, k) => pz.reconstruct(k));
    const lostTable = recon.map(R => R.map((row, i) => row.map((v, j) => Z[i][j] - v)));
    const maxErr = lostTable.map(T => Math.max(...T.flat().map(Math.abs)));
    const mse = lostTable.map(T => T.flat().reduce((s, v) => s + v * v, 0) / (n - 1));
    const dropped = Array.from({ length: d + 1 }, (_, k) => pz.variances.slice(k).reduce((s, v) => s + v, 0));
    const errLevel = 0.75, kErr = maxErr.findIndex(v => v < errLevel);
    // The same PCA through the SVD of the centred table.
    const Zc = Z.map(r => L.sub(r, pz.mean)), sv = L.svd(Zc);
    const svVar = sv.S.map(s => (s * s) / (n - 1));
    const low2 = L.lowRank(Zc, 2), rec2 = recon[2].map(r => L.sub(r, pz.mean));
    const svdGap = Math.max(...low2.flat().map((v, i) => Math.abs(v - rec2.flat()[i])));
    const vAlign = Math.abs(L.dot(L.transpose(sv.V)[0], pz.components[0]));

    // Worked example and practice numbers.
    const exL = [6.4, 2.8, 0.5, 0.3], exTot = S.sum(exL), exShare = exL.map(v => v / exTot), exCum = cum(exShare), exK = firstReach(exCum, 0.9), exLost = exL.slice(exK).reduce((s, v) => s + v, 0);
    const pL = [5, 3, 1.5, 0.5], pTot = S.sum(pL), pShare = pL.map(v => v / pTot), pCum = cum(pShare), pK = firstReach(pCum, 0.9);
    const svN = 17, svS = 12, svAns = (svS * svS) / (svN - 1);
    const rho = 0.8, corrEig = L.eigSym([[1, rho], [rho, 1]]), corrShare = corrEig.values[0] / (corrEig.values[0] + corrEig.values[1]);
    // Units decision: income and age.
    const incSd = 9000, ageSd = 12, incVar = incSd ** 2, ageVar = ageSd ** 2, incShare = incVar / (incVar + ageVar);

    // Transfer: two groups that differ along the low-variance variable (simulated).
    const r3 = new E.RNG('mm29-groups');
    const pts = Array.from({ length: 60 }, (_, i) => {
      const g = i % 2;
      return { g, x: [S.round(r3.normal(0, 3), 1), S.round((g ? 0.9 : -0.9) + r3.normal(0, 0.45), 1)] };
    });
    const G = pts.map(p => p.x), pg = ML.pca(G);
    const acc = j => { const hit = pts.filter((p, i) => (pg.scores[i][j] > 0) === (p.g === 1)).length / pts.length; return Math.max(hit, 1 - hit); };

    return {
      people, units, pcaIn, inM, inCm, inMm, stdM, stdMm, corHW,
      tests, students, scores, Z, n, d, pz, explained, cumulative, kStar, recon, lostTable, maxErr, mse, dropped, errLevel, kErr,
      svVar, svdGap, vAlign, sv1: sv.S[0],
      exL, exTot, exShare, exCum, exK, exLost, pL, pTot, pShare, pCum, pK, svN, svS, svAns, rho, corrEig, corrShare,
      incSd, ageSd, incShare,
      pts, G, pg, acc1: acc(0), acc2: acc(1),
    };
  },

  claims: [
    c => c.inM.load[1] > 0.99 && c.inM.load[0] < 0.05,
    c => c.inMm.load[0] > 0.95 && c.inMm.load[1] < 0.3,
    c => c.inCm.load[0] > 0.2 && c.inCm.load[0] < 0.9,
    c => Math.abs(c.stdM.load[0] - Math.SQRT1_2) < 1e-9 && Math.abs(c.stdMm.load[0] - Math.SQRT1_2) < 1e-9,
    c => Math.abs(c.stdM.share - (1 + c.corHW) / 2) < 1e-9 && c.corHW > 0.3,
    c => Math.abs(c.pz.totalVariance - c.d) < 1e-9,
    c => c.explained[0] < 0.9 && c.kStar >= 2 && c.kStar <= 4,
    c => c.mse.every((v, k) => Math.abs(v - c.dropped[k]) < 1e-9),
    c => c.kErr >= 2 && c.kErr <= 5 && c.maxErr[1] >= c.errLevel && c.maxErr[c.d] < 1e-9,
    c => c.svVar.every((v, j) => Math.abs(v - c.pz.variances[j]) < 1e-9),
    c => c.svdGap < 1e-9 && Math.abs(c.vAlign - 1) < 1e-9,
    c => Math.abs(c.exTot - 10) < 1e-12 && c.exK === 2 && Math.abs(c.exLost - 0.8) < 1e-12 && Math.abs(c.exCum[1] - 0.92) < 1e-12,
    c => c.pTot === 10 && c.pShare[0] === 0.5 && Math.abs(c.pCum[1] - 0.8) < 1e-12 && c.pK === 3,
    c => c.svAns === 9,
    c => Math.abs(c.corrShare - 0.9) < 1e-9 && Math.abs(c.corrEig.values[0] - 1.8) < 1e-9,
    c => c.incShare > 0.999,
    c => c.pg.explained[0] > 0.85 && c.acc1 < 0.65 && c.acc2 > 0.9,
    c => Math.abs(c.pg.components[0][0]) > 0.98,
  ],

  steps: [
    {
      kind: 'read', phase: 'hook',
      title: 'The same people, measured twice',
      body: c => md`
The height and weight of ${c.people.length} adults are recorded (simulated data): height in **metres**, weight in **kilograms**. In those units the variance of height is ${fmt(c.inM.varH, 4)} and the variance of weight is ${fmt(c.inM.varW, 0)}.

You run PCA on the two columns. The first principal component comes out as $(${fmt(c.inM.load[0], 3)},\ ${fmt(c.inM.load[1], 3)})$: almost exactly the weight axis, with ${pct(c.inM.share, 3)} of the variance. The analysis seems to say that these people differ in weight and hardly at all in height.

A colleague has the same measurements, but with height entered in **millimetres**.`,
    },
    {
      kind: 'predict', phase: 'hook',
      title: 'Does the unit matter?',
      body: c => md`
PCA on height in metres and weight in kilograms gives a first principal component that is almost purely weight.

The same ${c.people.length} people, with height in millimetres and weight still in kilograms: what does the first principal component look like now?`,
      options: c => [
        { text: 'It is almost purely height', correct: true, why: md`In millimetres the variance of height is a million times larger, ${fmt(c.inMm.varH, 0)} against ${fmt(c.inMm.varW, 0)} for weight. PCA follows the variance, so it now follows height.` },
        { text: 'The same as before: PCA finds the structure of the data, and the people have not changed', misconception: 'pca-scale-free', why: md`PCA finds directions of large variance, and a variance is measured in squared units. Change the unit and the variance changes, and the directions with it.` },
        { text: 'The same direction, but with a different share of variance explained', misconception: 'pca-scale-free', why: md`Both change. Rescaling one variable stretches the cloud along that axis, which turns the direction of largest spread.` },
      ],
      reveal: md`Try the units yourself in the next figure.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'One data set, three unit systems',
      body: md`
The bars show the two entries of the first principal component (their sizes, ignoring sign): how much of it is height and how much is weight. Choose the unit in which height is recorded. Weight stays in kilograms.

The switch **standardise first** divides each variable by its own standard deviation before PCA.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          height: 300,
          controls: [
            { id: 'unit', label: 'height in', options: Object.keys(c.units), value: 'metres' },
            { id: 'std', label: 'standardise first', type: 'toggle', value: false },
          ],
          view: s => {
            const r = c.pcaIn(s.unit, s.std);
            return {
              x: [-0.6, 1.6], y: [0, 1.05], xLabel: 'variable', yLabel: 'size of its entry in PC1', xCats: ['height', 'weight'],
              bars: { xs: [0, 1], hs: r.load, width: 0.5, color: 0 },
              readout: s.std
                ? `standardised: both variances are 1 · PC1 = (${r.load[0].toFixed(2)}, ${r.load[1].toFixed(2)}) · share of variance on PC1 = **${num(100 * r.share, 1)}%**`
                : `variance of height = ${num(r.varH, r.varH < 1 ? 4 : 0)} · variance of weight = ${num(r.varW, 0)} · PC1 = (${r.load[0].toFixed(2)}, ${r.load[1].toFixed(2)}) · share of variance on PC1 = **${num(100 * r.share, 1)}%**`,
              out: { loadH: r.load[0], share: r.share },
            };
          },
        },
      }),
      goal: 'Find a setting in which the first principal component is almost purely height (entry above 0.95).',
      done: (c, w) => w.loadH > 0.95,
      solution: () => ({ unit: 'millimetres', std: false }),
      feedback: {
        right: c => md`
In millimetres, height has by far the larger variance and the first component is height. In metres it was weight. In centimetres it is a mixture, $(${fmt(c.inCm.load[0], 2)},\ ${fmt(c.inCm.load[1], 2)})$. Three answers from one data set: PCA on raw data depends on the units.

With **standardise first** switched on, the unit no longer matters: the component is $(${fmt(c.stdM.load[0], 2)},\ ${fmt(c.stdM.load[1], 2)})$ in every unit system, equal parts height and weight.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'Standardise, or not',
      body: c => md`
To **standardise** a variable, subtract its mean and divide by its standard deviation. Every variable then has variance 1 and no unit. PCA of standardised data is the eigendecomposition of the **correlation matrix** instead of the covariance matrix.

For two standardised variables with correlation $r$, the first component is always $(1, 1)/\sqrt{2}$ (when $r > 0$) with variance $1 + r$. For height and weight here, $r = ${fmt(c.corHW, 2)}$, so the first component holds $(1 + r)/2 = ${tex(pct(c.stdM.share, 1))}$ of the variance.

When to standardise:

- variables in **different units** (metres and kilograms): standardise, or the result reflects your choice of units;
- variables in the **same unit**, where a larger spread means something (pixel brightness, lengths all in millimetres): you may leave them as they are.

Either way it is a decision that changes the result. Say which you made.`,
    },
    {
      kind: 'explore', phase: 'name',
      title: 'How many components?',
      body: c => md`
Now a wider table: scores of ${c.n} students in ${c.d} tests (simulated, standardised). PCA gives ${c.d} components with eigenvalues $\lambda_1 \ge \dots \ge \lambda_${c.d}$. The **share of variance explained** by component $j$ is

$$\frac{\lambda_j}{\lambda_1 + \dots + \lambda_${c.d}}$$

The bars show these shares, largest first (a **scree plot**). The line adds them up from the left: the cumulative share kept by the first $k$ components.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          height: 320, directLabels: false,
          controls: [{ id: 'k', label: 'components kept, k', min: 1, max: c.d, step: 1, value: 1 }],
          view: s => {
            const idx = c.explained.map((_, j) => j + 1), kept = idx.filter(j => j <= s.k), drop = idx.filter(j => j > s.k);
            return {
              x: [0.4, c.d + 0.6], y: [0, 1.05], xLabel: 'component', yLabel: 'share of variance',
              bars: [
                { xs: kept, hs: kept.map(j => c.explained[j - 1]), width: 0.6, color: 0, label: 'kept' },
                ...(drop.length ? [{ xs: drop, hs: drop.map(j => c.explained[j - 1]), width: 0.6, color: 1, opacity: 0.55, label: 'dropped' }] : []),
              ],
              curves: [{ x: idx, y: c.cumulative, color: 3, label: 'cumulative share' }],
              points: [{ xs: idx, ys: c.cumulative, color: 3, r: 3.5, ring: false }, { x: s.k, y: c.cumulative[s.k - 1], color: 3, r: 6.5 }],
              hlines: [{ y: 0.9, label: '90%', dash: true }],
              readout: `k = ${s.k} · share of component ${s.k} = ${num(100 * c.explained[s.k - 1], 1)}% · cumulative share of the first ${s.k} = **${num(100 * c.cumulative[s.k - 1], 1)}%**`,
              out: { cum: c.cumulative[s.k - 1] },
            };
          },
        },
      }),
      goal: 'Find the smallest k whose components together explain at least 90% of the variance.',
      done: (c, w) => w.k === c.kStar,
      solution: c => ({ k: c.kStar }),
      feedback: {
        right: c => md`
The first ${c.kStar} components hold ${pct(c.cumulative[c.kStar - 1], 1)} of the variance; one fewer holds only ${pct(c.cumulative[c.kStar - 2], 1)}. So ${c.kStar} numbers per student carry most of what ${c.d} test scores say.

The 90% line is a convention, not a law. The other common guide is the shape of the bars: keep the components before the bars level off.`,
      },
    },
    {
      kind: 'explore', phase: 'name',
      title: 'Rebuilding the table',
      body: c => md`
Keeping $k$ components means storing $k$ coordinates per student. From them each row can be rebuilt: mean plus the $k$ coordinates times their components.

The heatmap shows the standardised score table rebuilt from $k$ components, one row per student, one column per test. Switch the view to compare it with the original table, or to see what is lost: the original minus the rebuilt table.`,
      widget: c => ({
        type: 'heat',
        params: {
          rows: c.students, cols: c.tests, diverging: true, clip: [-2, 2], cellHeight: 22,
          controls: [
            { id: 'k', label: 'components kept, k', min: 1, max: c.d, step: 1, value: 1 },
            { id: 'view', label: 'show', options: ['rebuilt table', 'original table', 'what is lost'], value: 'rebuilt table' },
          ],
          values: s => (s.view === 'what is lost' ? c.lostTable[s.k] : s.view === 'original table' ? c.Z : c.recon[s.k]),
          readout: s => `k = ${s.k} · largest error in any cell = ${num(c.maxErr[s.k], 2)} · mean squared error per student = ${num(c.mse[s.k], 2)} of a total variance of ${c.d}`,
          out: s => ({ maxErr: c.maxErr[s.k] }),
        },
      }),
      goal: c => `Find the smallest k for which every rebuilt score is within ${c.errLevel} of the original (in standard deviations).`,
      done: (c, w) => w.k === c.kErr,
      solution: c => ({ k: c.kErr, view: 'what is lost' }),
      feedback: {
        right: c => md`
With $k = ${c.kErr}$ the largest error in any cell is ${fmt(c.maxErr[c.kErr], 2)}; with one component fewer it is ${fmt(c.maxErr[c.kErr - 1], 2)}. With all ${c.d} components the table comes back exactly.

The total squared error has a simple form: per student it equals the sum of the **dropped eigenvalues**. At $k = ${c.kErr}$ that is ${fmt(c.dropped[c.kErr], 2)} out of ${c.d}, which is 1 minus the cumulative share from the scree plot. The two figures are two views of the same numbers.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'PCA through the SVD',
      body: c => md`
PCA is usually computed without forming the covariance matrix. Take the centred data matrix $X$ ($n$ rows, one per observation) and its singular value decomposition $X = U\Sigma V^\top$. Then

$$S = \frac{X^\top X}{n - 1} = V\,\frac{\Sigma^2}{n-1}\,V^\top$$

which is an eigendecomposition of $S$. So:

- the principal components are the columns of $V$ (the right singular vectors);
- the variance along component $j$ is $\lambda_j = \sigma_j^2/(n-1)$;
- rebuilding from $k$ components is the best rank-$k$ approximation of $X$, as in the lesson on low-rank approximation.

For the score table, $\sigma_1 = ${fmt(c.sv1, 2)}$ and $n = ${c.n}$ give $\lambda_1 = ${fmt(c.svVar[0], 2)}$, the same value the covariance route gives. The SVD route is numerically more accurate, and cheaper when there are many more variables than observations.`,
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example',
      body: c => md`A PCA of four variables returns the eigenvalues ${c.exL.join(', ')}. How many components are needed to keep 90% of the variance, and what is lost?`,
      lines: [
        c => md`Total variance: $${c.exL.join(' + ')} = ${nice(c.exTot)}$.`,
        c => md`Shares: $${c.exL.map(v => `${v}/${nice(c.exTot)}`).join(',\\ ')}$, that is ${c.exShare.map(v => pct(v, 0)).join(', ')}.`,
        c => md`Cumulative: ${c.exCum.map(v => pct(v, 0)).join(', ')}. The first value at or above 90% is at $k = ${c.exK}$.`,
        c => md`Lost by keeping ${c.exK}: the dropped eigenvalues, $${c.exL.slice(c.exK).join(' + ')} = ${nice(c.exLost)}$. That is the mean squared reconstruction error, ${pct(c.exLost / c.exTot, 0)} of the total.`,
      ],
      ask: md`Why does the reconstruction error equal the sum of the dropped eigenvalues?`,
      options: [
        { text: 'The components are orthogonal, so the total variance splits into one part per component. Rebuilding from the first k discards exactly the coordinates along the others, whose variances are their eigenvalues', correct: true, why: md`This is Pythagoras in several dimensions: squared distance from the mean = sum of squared coordinates along the orthogonal components. Drop some coordinates and you lose their squares, no more and no less.` },
        { text: 'Because the dropped components contain only measurement noise', misconception: 'small-variance-is-noise', why: md`Nothing in PCA says so. A component with small variance is a direction in which the data vary little. Whether that variation is noise or the signal you care about depends on the problem.` },
        { text: 'Because the eigenvalues of a covariance matrix always add up to 1', misconception: 'slip', why: md`They add up to the total variance (the trace). The shares add up to 1, the eigenvalues do not.` },
      ],
    },
    {
      kind: 'table', phase: 'practice', id: 'explained-variance-table', support: true,
      title: 'Read the eigenvalues',
      body: c => md`
The share of variance explained by a component is its eigenvalue divided by the sum of all eigenvalues.

A PCA of four variables returns the eigenvalues ${c.pL.join(', ')}. Fill in the table. Give shares as decimals or percentages.`,
      rows: ['share explained by the first component', 'cumulative share of the first two', 'smallest $k$ that keeps at least 90%'],
      cols: ['value'],
      cells: c => [[{ value: c.pShare[0], tol: 0.006 }], [{ value: c.pCum[1], tol: 0.006 }], [{ value: c.pK, tol: 0.01 }]],
      hints: [c => md`The eigenvalues add up to ${c.pTot}.`, c => md`Cumulative shares: ${c.pCum.map(v => pct(v, 0)).join(', ')}.`],
      feedback: {
        right: c => md`Total ${c.pTot}. First component: $${c.pL[0]}/${c.pTot} = ${tex(pct(c.pShare[0], 0))}$. First two: $${c.pL[0] + c.pL[1]}/${c.pTot} = ${tex(pct(c.pCum[1], 0))}$, short of 90%. Three components keep ${pct(c.pCum[2], 0)}, so $k = ${c.pK}$.`,
        wrong: c => md`Add the eigenvalues: ${c.pTot}. Divide each by that total, then add the shares from the left: ${c.pCum.map(v => pct(v, 0)).join(', ')}. Take the first position where the running total reaches 90%.`,
      },
    },
    {
      kind: 'numeric', phase: 'practice', id: 'variance-from-singular-value',
      title: 'From a singular value to a variance',
      body: c => md`A centred data matrix has ${c.svN} rows (observations). Its largest singular value is ${c.svS}. What is the variance of the data along the first principal component?`,
      answer: c => ({ value: c.svAns, tol: 0.05 }),
      hints: [md`$\lambda_j = \sigma_j^2/(n - 1)$.`],
      feedback: {
        right: c => md`$\lambda_1 = ${c.svS}^2/(${c.svN} - 1) = ${c.svS ** 2}/${c.svN - 1} = ${c.svAns}$. Singular values of the centred data and eigenvalues of the covariance matrix carry the same information, on different scales.`,
        wrong: c => md`Square the singular value and divide by $n - 1 = ${c.svN - 1}$, the same divisor as in the covariance matrix. The singular value itself, ${c.svS}, is not a variance.`,
      },
    },
    {
      kind: 'numeric', phase: 'practice', id: 'share-from-correlation',
      title: 'Two standardised variables',
      body: c => md`Two variables are standardised and have correlation ${c.rho}, so PCA works on the correlation matrix $${mat([[1, c.rho], [c.rho, 1]])}$. What share of the total variance does the first principal component explain?`,
      answer: c => ({ value: c.corrShare, tol: 0.006 }),
      hints: [md`Find the eigenvalues from the trace and the determinant, or recall that they are $1 + r$ and $1 - r$.`, md`The total variance of two standardised variables is 2.`],
      feedback: {
        right: c => md`The eigenvalues are $1 + ${c.rho} = ${nice(c.corrEig.values[0])}$ and $1 - ${c.rho} = ${nice(c.corrEig.values[1])}$. The share is $${nice(c.corrEig.values[0])}/2 = ${tex(pct(c.corrShare, 0))}$. The stronger the correlation, the more one component can stand in for both variables.`,
        wrong: c => md`The eigenvalues of this matrix are $1 + ${c.rho}$ and $1 - ${c.rho}$, and they add up to 2. The share is the larger one divided by 2. It is not ${c.rho} itself.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'units-decision',
      title: 'Income and age',
      body: c => md`
A survey records yearly income in euros (standard deviation about ${c.incSd.toLocaleString('en-GB')}) and age in years (standard deviation about ${c.ageSd}). An analyst runs PCA on the two raw columns and reports: "the first component explains more than 99.9% of the variance, so one dimension describes these people."

What is the right reading?`,
      options: c => [
        { text: 'The first component is simply income. The 99.9% reflects that euros give large numbers, and says nothing about whether age matters', correct: true, why: md`The variances are ${c.incSd.toLocaleString('en-GB')}² and ${c.ageSd}², so income holds ${pct(c.incShare, 4)} of the raw variance whatever its relation to age. Record income in thousands of euros and the result changes. With different units, standardise first.` },
        { text: 'Income and age are almost perfectly correlated', misconception: 'pca-scale-free', why: md`A dominant first component of raw data can come from scale alone. Here it would appear even if income and age were unrelated.` },
        { text: 'Age can be dropped from any later analysis without loss', misconception: 'variance-is-signal', why: md`Age has a small variance only because years are small numbers compared with euros. That is a fact about units, not about usefulness.` },
        { text: 'The analysis is fine, because PCA does not depend on how the variables are scaled', misconception: 'pca-scale-free', why: md`It does. Variance is measured in squared units, and PCA follows the variance.` },
      ],
      hints: [md`Compare the two variances. What would happen with income in thousands of euros?`],
    },
    {
      kind: 'choice', phase: 'transfer', id: 'wide-gram',
      title: 'More pixels than photographs',
      body: md`A centred matrix $X$ has 30 photographs as rows and 10,000 pixels as columns. Solve the smaller **Gram matrix** problem $XX^\top u=\lambda u$ for a unit vector $u$ and $\lambda>0$. Which unit vector gives the corresponding direction in pixel space?`,
      options: [
        { text: 'Xᵀu divided by √λ', correct: true, why: md`Multiply the equation by $X^\top$. Then $X^\top X(X^\top u)=\lambda X^\top u$. Its squared length is $u^\top XX^\top u=\lambda$, so divide by $\sqrt\lambda$. This avoids forming the pixel-by-pixel matrix.` },
        { text: 'Use u directly', why: md`Its entries describe photographs. A pixel direction needs one entry per column of $X$.` },
        { text: 'Xᵀu divided by λ', why: md`The eigenvalue gives squared length. Dividing by length gives a unit vector.` },
      ],
      hints: [md`Map from rows to columns, then compute the squared length of the result.`],
    },
    {
      kind: 'choice', phase: 'transfer', id: 'variance-is-not-importance',
      title: 'Keeping the big component',
      body: c => md`
Sixty samples belong to two groups (simulated; both variables in the same unit, so no standardising). In the figure, group B is the upper band of points and group A the lower. The first principal component, drawn as the line, holds ${pct(c.pg.explained[0], 0)} of the variance. To simplify a later classifier, you keep only each sample's coordinate along that component.

How well can the two groups be told apart from that one number?`,
      widget: c => {
        const H = 380, yr = 5.2, xr = yr * ratio(H), b = c.pg.components[0], m = c.pg.mean;
        const edge = Math.min(xr / Math.abs(b[0]), yr / Math.max(1e-9, Math.abs(b[1]))) * 0.98;
        const of = g => c.pts.filter(p => p.g === g);
        return {
          type: 'fnplot',
          params: {
            height: H,
            view: () => ({
              x: [-xr, xr], y: [-yr, yr], xLabel: 'variable 1', yLabel: 'variable 2',
              segments: [{ x1: m[0] - edge * b[0], y1: m[1] - edge * b[1], x2: m[0] + edge * b[0], y2: m[1] + edge * b[1], color: 3, width: 2 }],
              points: [
                { xs: of(0).map(p => p.x[0]), ys: of(0).map(p => p.x[1]), color: 0, r: 4.5, ring: false, label: 'group A' },
                { xs: of(1).map(p => p.x[0]), ys: of(1).map(p => p.x[1]), color: 1, r: 4.5, ring: false, label: 'group B' },
              ],
              texts: [{ x: -0.95 * xr, y: 0.72 * yr, text: 'the line is the first principal component' }],
            }),
          },
        };
      },
      options: c => [
        { text: 'Hardly better than guessing. PCA never saw the group labels: it kept the direction of largest spread, and the groups differ along the direction it threw away', correct: true, why: md`Splitting the samples by the sign of the first coordinate gets ${pct(c.acc1, 0)} right, close to a coin flip. The discarded second component, with only ${pct(c.pg.explained[1], 0)} of the variance, gets ${pct(c.acc2, 0)} right. Large variance is not the same as usefulness for a prediction.` },
        { text: `Very well: the component holds ${pct(c.pg.explained[0], 0)} of the variance, so it holds about that much of the information about the groups`, misconception: 'variance-is-signal', why: md`Variance explained measures spread kept, not information about any particular question. Here nearly all the spread is unrelated to the groups.` },
        { text: 'Very well: PCA looks for the direction that separates the groups best', misconception: 'pca-uses-labels', why: md`PCA uses only the positions of the points. It has no access to group labels, so it cannot aim at separating them.` },
        { text: 'Badly, but only because the variables were not standardised. Standardising would make the first component separate the groups', misconception: 'standardising-fixes-everything', why: md`Standardising removes the dependence on units. It does not tell PCA about the groups, and after it the first component is whatever direction then has the largest spread.` },
      ],
      hints: [md`Along which direction of the figure do the two groups differ? Is that the direction of the line?`],
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-pca-practice',
      title: 'From memory',
      body: md`Without looking back: how do you decide how many components to keep, why and when should variables be standardised before PCA, how is PCA computed from the SVD, and what does PCA not do?`,
      model: md`
Each component explains a share of the variance equal to its eigenvalue over the sum of all eigenvalues. Keep enough components to reach a chosen cumulative share, or stop where the scree plot levels off. The mean squared reconstruction error is the sum of the dropped eigenvalues.

PCA depends on units, because it follows variance. Variables in different units should be standardised, which amounts to PCA of the correlation matrix.

From the SVD of the centred data, $X = U\Sigma V^\top$, the components are the columns of $V$ and the variances are $\sigma_j^2/(n-1)$.

PCA does not use labels or outcomes, so a high-variance component need not be useful for prediction, and components are fixed only up to sign.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: md`
- **Explained variance**: $\lambda_j$ over the sum of the eigenvalues. Choose $k$ from the cumulative share or the shape of the scree plot. What is lost is the sum of the dropped eigenvalues.
- **Units matter.** Raw-data PCA changes when a variable is rescaled. Standardise variables that have different units, and report the choice.
- **Computation**: SVD of the centred data, $X = U\Sigma V^\top$. Components are the columns of $V$, variances are $\sigma_j^2/(n-1)$, and rebuilding from $k$ components is the best rank-$k$ approximation.
- **Limits**: PCA sees no labels. Large variance does not mean importance for a task, small variance does not mean noise, and a component's sign is arbitrary. It finds straight directions only.

Next, see how one hidden quantity and two noisy measurements can produce a principal direction.`,
    },
  ],
};
