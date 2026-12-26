import { md, fmt, num, pct } from '../../../app/runtime/md.js';

const nice = x => String(Number(Number(x).toFixed(2)) + 0);
const vec = v => `(${v.map(nice).join(', ')})`;
const mat = M => `\\begin{pmatrix} ${M.map(r => r.map(nice).join(' & ')).join(' \\\\ ')} \\end{pmatrix}`;

// fnplot draws 640 wide; with both axis labels the plotting area is (640 - 58 - 18) by (height - 14 - 46).
// Choosing the x range as this ratio times the y range gives both axes the same scale, so right angles look right.
const ratio = height => (640 - 58 - 18) / (height - 14 - 46);

export default {
  id: 'mm28-pca',
  title: 'PCA: maximum variance and projection',
  track: 'maths',
  minutes: 15,
  question: 'If each data point may keep only one number, along which direction should you measure it so that the least is lost?',
  summary: 'Centre a data cloud, find the direction of largest variance as the top eigenvector of the covariance matrix, and show that the same direction gives the smallest reconstruction error.',
  prereqs: ['mm09-projections', 'mm12-eigenvectors', 'mm13-cholesky-diagonalisation', 'mm21-multivariate-gaussian', 'mm27-least-squares-projection'],
  sources: [
    { book: 'mml', chapter: 10, section: '10.1' },
    { book: 'mml', chapter: 10, section: '10.2' },
    { book: 'mml', chapter: 10, section: '10.3' },
  ],
  misconceptions: {
    'pc1-is-regression-line': 'Taking the first principal component for the least-squares regression line',
    'eigenvalue-is-entry': 'Reading eigenvalues off the entries of a matrix that is not triangular',
    'max-variance-is-an-axis': 'Thinking no direction can carry more variance than the most variable measured variable',
  },

  setup({ E }) {
    const L = E.linalg, ML = E.ml, deg = Math.PI / 180;
    const cloud = (seed, n, mean, lam, angleDeg) => {
      const R = L.rotation2(angleDeg * deg), Sigma = L.matmul(L.matmul(R, [[lam[0], 0], [0, lam[1]]]), L.transpose(R));
      const rng = new E.RNG(seed), C = L.cholesky(Sigma);
      return Array.from({ length: n }, () => rng.mvnormal(mean, C).map(v => E.summary.round(v, 1)));
    };
    const unit = a => [Math.cos(a * deg), Math.sin(a * deg)];
    const angleOf = b => { let a = Math.atan2(b[1], b[0]) / deg; if (a < 0) a += 180; return a >= 180 ? a - 180 : a; };

    // Explored cloud: length and width of 40 simulated shells (mm).
    const X = cloud('mm28-shells', 40, [30, 18], [6, 0.8], 35), n = X.length;
    const pca = ML.pca(X), S = ML.covariance(X), mean = pca.mean;
    const Xc = X.map(r => L.sub(r, mean));
    const varAlong = a => { const b = unit(a); return Xc.reduce((s, r) => s + L.dot(r, b) ** 2, 0) / (n - 1); };
    const total = pca.totalVariance, bestAngle = angleOf(pca.components[0]);
    let bestDeg = 0;
    for (let a = 0; a < 180; a++) if (varAlong(a) > varAlong(bestDeg)) bestDeg = a;
    const eig = L.eigSym(S);

    // Worked example.
    const A = [[5, 2], [2, 2]], eA = L.eigSym(A), trA = L.trace(A), detA = L.det(A);
    const a1 = [2, 1], a2 = [1, -2], Aa1 = L.matvec(A, a1), Aa2 = L.matvec(A, a2);
    // Supported practice.
    const B = [[3, 1], [1, 3]], bDir = [1, 1], Bb = L.matvec(B, bDir), bVar = L.dot(bDir, Bb) / L.dot(bDir, bDir), eB = L.eigSym(B);
    // Unsupported practice.
    const C = [[7, 2], [2, 4]], eC = L.eigSym(C), trC = L.trace(C), detC = L.det(C);
    // Score and reconstruction.
    const rMean = [4, 2], rB = [0.6, 0.8], rX = [9, 7];
    const rC = L.sub(rX, rMean), rZ = L.dot(rB, rC), rRec = L.add(rMean, L.scale(rB, rZ)), rErr = L.norm(L.sub(rX, rRec)) ** 2;
    // Sign.
    const flip = pca.components[0].map(v => -v);
    const varFlip = Xc.reduce((s, r) => s + L.dot(r, flip) ** 2, 0) / (n - 1);

    // Transfer: two instruments measuring the same samples (simulated).
    const T = cloud('mm28-instruments', 40, [50, 50], [4, 1.5], 45);
    const tp = ML.pca(T), tS = ML.covariance(T), tMean = tp.mean;
    const pcSlope = tp.components[0][1] / tp.components[0][0];
    const regSlope = tS[0][1] / tS[0][0], regSlopeXonY = tS[1][1] / tS[0][1];
    const perp = slope => { const nrm = Math.hypot(1, slope); return T.reduce((s, r) => s + ((r[1] - tMean[1] - slope * (r[0] - tMean[0])) / nrm) ** 2, 0); };
    const vert = slope => T.reduce((s, r) => s + (r[1] - tMean[1] - slope * (r[0] - tMean[0])) ** 2, 0);

    return {
      X, n, S, mean, Xc, varAlong, total, bestAngle, bestDeg, eig, pca, unit, dot: L.dot,
      A, eA, trA, detA, a1, a2, Aa1, Aa2, B, bDir, Bb, bVar, eB, C, eC, trC, detC,
      rMean, rB, rX, rC, rZ, rRec, rErr, varFlip,
      T, tMean, pcSlope, regSlope, regSlopeXonY, perp, vert,
    };
  },

  claims: [
    c => Math.abs(c.eig.values[0] - c.pca.variances[0]) < 1e-9 && Math.abs(c.eig.values[0] + c.eig.values[1] - c.total) < 1e-9,
    c => Math.abs(c.S[0][0] + c.S[1][1] - c.total) < 1e-9,
    c => c.pca.variances[0] > Math.max(c.S[0][0], c.S[1][1]) + 0.3,
    c => Math.abs(c.varAlong(c.bestAngle) - c.pca.variances[0]) < 1e-9,
    c => Math.abs(c.bestDeg - c.bestAngle) <= 0.5 && c.bestDeg > 10 && c.bestDeg < 80,
    c => [0, 20, 60, 90, 135].every(a => c.varAlong(a) <= c.pca.variances[0] + 1e-12),
    c => Math.abs(c.varAlong(0) - c.S[0][0]) < 1e-9 && Math.abs(c.varAlong(90) - c.S[1][1]) < 1e-9,
    c => Math.abs(c.eA.values[0] - 6) < 1e-9 && Math.abs(c.eA.values[1] - 1) < 1e-9 && c.trA === 7 && Math.abs(c.detA - 6) < 1e-9,
    c => c.Aa1[0] === 12 && c.Aa1[1] === 6 && c.Aa2[0] === 1 && c.Aa2[1] === -2,
    c => c.bVar === 4 && Math.abs(c.eB.values[0] - 4) < 1e-9,
    c => Math.abs(c.eC.values[0] - 8) < 1e-9 && Math.abs(c.eC.values[1] - 3) < 1e-9 && c.trC === 11 && Math.abs(c.detC - 24) < 1e-9,
    c => Math.abs(c.rZ - 7) < 1e-9 && Math.abs(c.rRec[0] - 8.2) < 1e-9 && Math.abs(c.rRec[1] - 7.6) < 1e-9 && Math.abs(c.rErr - 1) < 1e-9,
    c => Math.abs(c.varFlip - c.pca.variances[0]) < 1e-9,
    c => c.regSlope > 0 && c.pcSlope > c.regSlope + 0.2 && c.regSlopeXonY > c.pcSlope,
    c => c.perp(c.pcSlope) < c.perp(c.regSlope) && c.vert(c.regSlope) < c.vert(c.pcSlope),
  ],

  steps: [
    {
      kind: 'read', phase: 'hook',
      title: 'Two numbers down to one',
      body: c => md`
You have measured the length and the width of ${c.n} shells, in millimetres (simulated data). Long shells tend to be wide, so the two numbers partly repeat each other.

Suppose each shell may keep only **one** number. Pick a direction in the length-width plane, and record how far along that direction each shell lies, measured from the average shell.

The shells differ: the variance of length is ${fmt(c.S[0][0], 2)} mm² and the variance of width is ${fmt(c.S[1][1], 2)} mm². A good single number should keep as much of that spread as possible.`,
    },
    {
      kind: 'predict', phase: 'hook',
      title: 'Can a slanted direction beat both axes?',
      body: c => md`
Length has variance ${fmt(c.S[0][0], 2)}, width has variance ${fmt(c.S[1][1], 2)}, and the two are positively correlated.

You measure each shell's position along some slanted direction instead of along the length axis or the width axis. Can the variance of that one number be **larger than ${fmt(c.S[0][0], 2)}**?`,
      options: c => [
        { text: 'Yes: along the direction in which the cloud is stretched, the spread is larger than along either axis', correct: true, why: md`The best direction here carries a variance of ${fmt(c.pca.variances[0], 2)}. You will find it next.` },
        { text: 'No: no combination can vary more than the most variable measurement', misconception: 'max-variance-is-an-axis', why: md`A slanted direction picks up spread from both variables at once. When they are correlated, the contributions add up to more than either alone.` },
        { text: 'It makes no difference: every direction has the same variance', why: md`That would be true only for a perfectly round cloud. This one is stretched.` },
      ],
      reveal: md`The figure lets you turn the direction and read the variance along it.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'Turn the direction',
      body: md`
The cloud has been **centred**: the average shell sits at the origin. The line is your direction. Each shell is dropped at a right angle onto the line, and its landing point is its one number.

The readout gives the variance of the landing points along the line, and the variance left across it (the mean squared length of the thin connecting segments).`,
      widget: c => {
        const H = 420, yr = 5, xr = yr * ratio(H);
        return {
          type: 'fnplot',
          params: {
            height: H,
            controls: [{ id: 'angle', label: 'angle of the direction (degrees)', min: 0, max: 179, step: 1, value: 0 }],
            view: s => {
              const b = c.unit(s.angle), z = c.Xc.map(r => c.dot(r, b));
              const along = c.varAlong(s.angle), edge = Math.min(xr / Math.max(1e-9, Math.abs(b[0])), yr / Math.max(1e-9, Math.abs(b[1]))), reach = 0.9 * edge;
              return {
                x: [-xr, xr], y: [-yr, yr], xLabel: 'length − mean (mm)', yLabel: 'width − mean (mm)',
                segments: [
                  { x1: -edge * b[0], y1: -edge * b[1], x2: edge * b[0], y2: edge * b[1], color: 0, width: 2 },
                  ...c.Xc.map((r, i) => ({ x1: r[0], y1: r[1], x2: z[i] * b[0], y2: z[i] * b[1], width: 1, opacity: 0.7 })),
                ],
                points: [
                  { xs: c.Xc.map(r => r[0]), ys: c.Xc.map(r => r[1]), color: 1, r: 4, ring: false },
                  { xs: z.map(v => v * b[0]), ys: z.map(v => v * b[1]), color: 0, r: 2.5, ring: false },
                ],
                texts: [{ x: reach * b[0], y: reach * b[1], text: 'b', dx: 8, dy: -6 }],
                readout: `angle ${s.angle}° · variance along b = **${num(along, 2)}** · variance across b = ${num(c.total - along, 2)} · sum = ${num(c.total, 2)}`,
                out: { along },
              };
            },
          },
        };
      },
      goal: 'Find the angle at which the variance along the direction is largest.',
      done: (c, w) => Math.abs(w.angle - c.bestDeg) <= 1,
      solution: c => ({ angle: c.bestDeg }),
      feedback: {
        right: c => md`
At about ${c.bestDeg}° the landing points are spread with variance ${fmt(c.pca.variances[0], 2)}, more than along the length axis (${fmt(c.S[0][0], 2)}) or the width axis (${fmt(c.S[1][1], 2)}).

Two more things to notice. The sum of the two variances in the readout never changed: it is always ${fmt(c.total, 2)}. So at the angle where the variance **along** the line is largest, the variance **across** it, ${fmt(c.pca.variances[1], 2)}, is the smallest it can be.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'The direction is an eigenvector',
      body: c => md`
Subtract the mean from every data point (**centring**). For a unit vector $\qa{b}$, a point's coordinate along it is $z = \qa{b}^\top(x - \bar{x})$, and the variance of those coordinates is

$$\operatorname{Var}(z) = \qa{b}^\top S\,\qa{b}$$

where $S$ is the covariance matrix of the data. Here $S = ${mat(c.S)}$.

$S$ is symmetric, so it has orthogonal eigenvectors. Written in that basis, $\qa{b}^\top S\,\qa{b}$ is a weighted average of the eigenvalues, with weights that add to 1. It is largest when all the weight is on the largest eigenvalue:

- the best direction $\qa{b_1}$ is the eigenvector of $S$ with the **largest eigenvalue**: the **first principal component**;
- the variance along it **is** that eigenvalue, $\lambda_1 = ${fmt(c.eig.values[0], 2)}$.

In the figure, $\qa{b_1}$ is the line at ${fmt(c.bestAngle, 1)}°. Its opposite $-\qa{b_1}$ is the same line: a principal component is fixed only up to sign.`,
    },
    {
      kind: 'read', phase: 'name',
      title: 'The same direction loses the least',
      body: c => md`
Keeping only $z$, the best guess for the original point is its landing point on the line, $\tilde{x} = \bar{x} + z\,b$: the **reconstruction**. What is lost is the connecting segment, which stands at a right angle to the line.

By Pythagoras, for each centred point: squared length = $z^2$ + squared distance to the line. Averaged over the data (with the same $n - 1$ divisor as the variance):

$$\underbrace{\lambda_1 + \lambda_2}_{\text{total variance}} = \underbrace{b^\top S\,b}_{\text{kept}} + \underbrace{\text{mean squared distance}}_{\text{lost}}$$

The total (${fmt(c.total, 2)} here, the sum of the eigenvalues and also the trace of $S$) does not depend on $b$. So the direction of **maximum variance** is also the direction of **minimum squared reconstruction error**. With $b = b_1$ the part lost is $\lambda_2 = ${fmt(c.eig.values[1], 2)}$, the variance along the second eigenvector.

The distances are **perpendicular** to the line, not vertical. That distinguishes this from regression.`,
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example',
      body: c => md`Centred data have covariance matrix $S = ${mat(c.A)}$. Find the first principal component and the share of the variance it keeps.`,
      lines: [
        c => md`Eigenvalues from trace ${c.trA} and determinant ${nice(c.detA)}: $\lambda^2 - ${c.trA}\lambda + ${nice(c.detA)} = (\lambda - ${nice(c.eA.values[0])})(\lambda - ${nice(c.eA.values[1])})$, so $\lambda_1 = ${nice(c.eA.values[0])}$ and $\lambda_2 = ${nice(c.eA.values[1])}$.`,
        c => md`Eigenvector for $\lambda_1$: $S${vec(c.a1)} = ${vec(c.Aa1)} = ${nice(c.eA.values[0])}\,${vec(c.a1)}$. Scale to unit length: $b_1 = ${vec(c.a1)}/\sqrt{${c.dot(c.a1, c.a1)}}$.`,
        c => md`The variance along $b_1$ is $\lambda_1 = ${nice(c.eA.values[0])}$. The total variance is the trace, ${c.trA}. Share kept: $${nice(c.eA.values[0])}/${c.trA} \approx ${pct(c.eA.values[0] / c.trA, 0).replace('%', '\\%')}$.`,
        c => md`What is lost by keeping one number per point: a mean squared distance of $\lambda_2 = ${nice(c.eA.values[1])}$, along $b_2 = ${vec(c.a2)}/\sqrt{${c.dot(c.a1, c.a1)}}$, which is orthogonal to $b_1$.`,
        c => md`Compare with the axes: the variances of the two measured variables are the diagonal entries, ${c.A[0][0]} and ${c.A[1][1]}. Both are below ${nice(c.eA.values[0])}.`,
      ],
      ask: md`Why can no direction have a variance above the largest eigenvalue?`,
      options: c => [
        { text: 'In the basis of eigenvectors, the variance along a unit vector is a weighted average of the eigenvalues, and an average cannot exceed its largest term', correct: true, why: md`If $b = c_1 b_1 + c_2 b_2$ with $c_1^2 + c_2^2 = 1$, then $b^\top S\,b = \lambda_1 c_1^2 + \lambda_2 c_2^2$. That reaches $\lambda_1$ only when $c_2 = 0$, that is, when $b$ is $\pm b_1$.` },
        { text: `Because ${nice(c.eA.values[0])} is the largest entry of S`, misconception: 'eigenvalue-is-entry', why: md`It is not an entry of $S$ at all: the largest entry is ${c.A[0][0]}. Eigenvalues are read off the entries only for a diagonal matrix.` },
        { text: `Because the total variance is ${c.trA} and some must be left for the other direction`, misconception: 'slip', why: md`The total does bound the variance, but by ${c.trA}, not by ${nice(c.eA.values[0])}. The sharper bound comes from the eigenvalues.` },
      ],
    },
    {
      kind: 'numeric', phase: 'practice', id: 'variance-along-direction', support: true,
      title: 'Variance along a direction',
      body: c => md`
The variance of centred data along a unit vector $b$ is $b^\top S\,b$.

Take $S = ${mat(c.B)}$ and the direction $b = ${vec(c.bDir)}/\sqrt{${c.dot(c.bDir, c.bDir)}}$. Then $S\,${vec(c.bDir)} = ${vec(c.Bb)}$, and $b^\top S\,b = \dfrac{${vec(c.bDir)} \cdot ${vec(c.Bb)}}{2}$.

What is the variance along $b$?`,
      answer: c => ({ value: c.bVar, tol: 0.01 }),
      hints: [c => md`$${vec(c.bDir)} \cdot ${vec(c.Bb)} = ${c.dot(c.bDir, c.Bb)}$. Divide by 2, the squared length of $${vec(c.bDir)}$.`],
      feedback: {
        right: c => md`$b^\top S\,b = ${c.dot(c.bDir, c.Bb)}/2 = ${c.bVar}$. Since $S\,${vec(c.bDir)}$ is ${c.bVar} times $${vec(c.bDir)}$, this $b$ is an eigenvector with eigenvalue ${c.bVar}: it is the first principal component, and ${c.bVar} exceeds the variance ${c.B[0][0]} of either variable.`,
        wrong: c => md`Compute $${vec(c.bDir)} \cdot ${vec(c.Bb)}$ and divide by 2. The division is needed because $${vec(c.bDir)}$ has squared length 2, and the formula wants a unit vector.`,
      },
    },
    {
      kind: 'numeric', phase: 'practice', id: 'largest-variance',
      title: 'The most any direction can carry',
      body: c => md`Centred data have covariance matrix $S = ${mat(c.C)}$. What is the largest variance that the data can have along any single direction?`,
      answer: c => ({ value: c.eC.values[0], tol: 0.01 }),
      hints: [md`The largest variance along a direction is the largest eigenvalue of $S$.`, c => md`Trace ${c.trC}, determinant ${nice(c.detC)}: solve $\lambda^2 - ${c.trC}\lambda + ${nice(c.detC)} = 0$.`],
      feedback: {
        right: c => md`The eigenvalues solve $\lambda^2 - ${c.trC}\lambda + ${nice(c.detC)} = 0$: they are ${nice(c.eC.values[0])} and ${nice(c.eC.values[1])}. The first principal component carries variance ${nice(c.eC.values[0])} out of a total of ${c.trC}.`,
        wrong: c => md`The answer is not a diagonal entry: ${c.C[0][0]} is only the variance along the first axis. Find the eigenvalues from trace ${c.trC} and determinant ${nice(c.detC)}, and take the larger.`,
      },
    },
    {
      kind: 'table', phase: 'practice', id: 'score-and-reconstruction',
      title: 'One number, and back again',
      body: c => md`
A data set has mean $\bar{x} = ${vec(c.rMean)}$ and first principal component $b_1 = ${vec(c.rB)}$ (a unit vector).

For the point $x = ${vec(c.rX)}$, find its coordinate $z$ along $b_1$ and its reconstruction $\tilde{x}$ from that one number.`,
      rows: ['$z$', 'first entry of $\\tilde{x}$', 'second entry of $\\tilde{x}$'],
      cols: ['value'],
      cells: c => [[{ value: c.rZ, tol: 0.01 }], [{ value: c.rRec[0], tol: 0.01 }], [{ value: c.rRec[1], tol: 0.01 }]],
      hints: [c => md`Centre first: $x - \bar{x} = ${vec(c.rC)}$. Then $z = b_1^\top(x - \bar{x})$.`, md`$\tilde{x} = \bar{x} + z\,b_1$: go back to the mean, then $z$ steps along $b_1$.`],
      feedback: {
        right: c => md`$x - \bar{x} = ${vec(c.rC)}$, so $z = ${c.rB[0]}\cdot${c.rC[0]} + ${c.rB[1]}\cdot${c.rC[1]} = ${nice(c.rZ)}$ and $\tilde{x} = ${vec(c.rMean)} + ${nice(c.rZ)}\,${vec(c.rB)} = ${vec(c.rRec)}$. It differs from $x$ by a segment of squared length ${nice(c.rErr)}, at a right angle to $b_1$.`,
        wrong: c => md`Subtract the mean before projecting: $x - \bar{x} = ${vec(c.rC)}$, $z = b_1^\top(x - \bar{x})$. Then add the mean back: $\tilde{x} = \bar{x} + z\,b_1$. Projecting the uncentred $x$ is the usual slip.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'component-sign',
      title: 'Two programs, two answers',
      body: c => md`
Two programs compute the first principal component of the same data. One returns $b_1 = ${vec(c.rB)}$, the other $${vec(c.rB.map(v => -v))}$.

What should you conclude?`,
      options: [
        { text: 'Both are right. They describe the same line; every coordinate z just changes sign', correct: true, why: md`If $b$ is a unit eigenvector, so is $-b$, with the same eigenvalue and the same variance. The reconstructions $\bar{x} + z\,b$ are identical, because $z$ and $b$ flip together.` },
        { text: 'One program has a bug: the principal component is unique', misconception: 'eigenvector-unique', why: md`An eigenvector is fixed only up to a non-zero multiple. Requiring unit length still leaves two choices, $b$ and $-b$.` },
        { text: 'The second has found the direction of minimum variance', misconception: 'slip', why: md`The direction of minimum variance is at a right angle to $b_1$, not opposite to it.` },
        { text: 'The data must have been centred differently', misconception: 'slip', why: md`Centring changes the mean that is subtracted, not the sign of an eigenvector of the covariance matrix.` },
      ],
      hints: [md`Do $b$ and $-b$ span different lines?`],
    },
    {
      kind: 'choice', phase: 'transfer', id: 'pc1-versus-regression',
      title: 'Two lines through one cloud',
      body: c => md`
Two instruments measure the same ${c.T.length} samples (simulated). Both readings are noisy. The figure shows the cloud and two straight lines through its mean, drawn with equal scales on both axes.

One line is the least-squares regression of instrument B on instrument A. The other is the first principal component. Which is the first principal component, and why do the two differ?`,
      widget: c => {
        const H = 400, yr = 6, xr = yr * ratio(H), mx = c.tMean[0], my = c.tMean[1];
        return {
          type: 'fnplot',
          params: {
            height: H, directLabels: false,
            view: () => ({
              x: [mx - xr, mx + xr], y: [my - yr, my + yr], xLabel: 'instrument A', yLabel: 'instrument B',
              curves: [
                { fn: x => my + c.pcSlope * (x - mx), color: 0, label: 'line 1' },
                { fn: x => my + c.regSlope * (x - mx), color: 3, dash: true, label: 'line 2' },
              ],
              points: [{ xs: c.T.map(r => r[0]), ys: c.T.map(r => r[1]), color: 1, r: 4, ring: false }],
              readout: `slope of line 1 = ${num(c.pcSlope, 2)} · slope of line 2 = ${num(c.regSlope, 2)}`,
            }),
          },
        };
      },
      options: c => [
        { text: 'Line 1, the steeper. It minimises the squared perpendicular distances from the points to the line; the regression line minimises vertical distances only, which makes it flatter', correct: true, why: md`The first principal component treats both variables alike and measures distance at a right angle to the line. Regression treats A as given and measures error in B alone, so its slope (${fmt(c.regSlope, 2)}) is pulled towards zero compared with ${fmt(c.pcSlope, 2)}. Regressing A on B instead gives a third line, steeper than both (slope ${fmt(c.regSlopeXonY, 2)} in this picture).` },
        { text: 'Line 2, the flatter. A principal component is the least-squares line under another name', misconception: 'pc1-is-regression-line', why: md`They solve different problems. Least squares minimises vertical distances; the first principal component minimises perpendicular distances. Line 2 is the regression line.` },
        { text: 'They should coincide, since each is the best line through the cloud; one of them is drawn wrongly', misconception: 'pc1-is-regression-line', why: md`"Best" means two different things here: smallest vertical error for regression, smallest perpendicular error for the principal component. The two agree only when the points lie exactly on a line.` },
        { text: 'Line 1, because PCA uses B as the outcome more efficiently than regression does', misconception: 'pca-uses-labels', why: md`Line 1 is right, the reason is not. PCA has no outcome variable: swap the two axes and you get the same line. Regression is the method that singles out one variable as the outcome.` },
      ],
      hints: [md`Which distances does each method minimise: vertical, or at a right angle to the line?`, md`If you swapped the two axes, which of the two methods would give the same line as before?`],
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-pca',
      title: 'From memory',
      body: md`Without looking back: how do you find the first principal component of a data set, what does its eigenvalue tell you, and in what two senses is that direction the best?`,
      model: md`
Centre the data and form the covariance matrix $S$. The first principal component is the unit eigenvector of $S$ with the largest eigenvalue, fixed only up to sign.

Its eigenvalue is the variance of the data along that direction, and it is the largest variance any direction can have. Because the total variance (the sum of the eigenvalues) is fixed, the same direction also minimises the mean squared perpendicular distance between the points and their reconstructions on the line. That error equals the sum of the remaining eigenvalues.

The distances are perpendicular, not vertical, so the first principal component is not the regression line.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: md`
- **Centre** the data. The variance of the coordinates along a unit vector $b$ is $b^\top S\,b$, with $S$ the covariance matrix.
- The direction of largest variance, the **first principal component**, is the eigenvector of $S$ with the largest eigenvalue, and that eigenvalue is the variance captured. Its sign is arbitrary.
- Total variance = variance kept + mean squared perpendicular distance lost. So maximum variance and **minimum reconstruction error** pick the same direction.
- Further components are the next eigenvectors, each orthogonal to the earlier ones.
- PCA minimises **perpendicular** distances and has no outcome variable. Least squares minimises **vertical** distances. They give different lines.

Next: how many components to keep, why units matter, and how PCA is computed in practice.`,
    },
  ],
};
