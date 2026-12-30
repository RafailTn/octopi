import { md, fmt, num } from '../../../app/runtime/md.js';

const tidy = x => Math.round(x * 1e9) / 1e9 + 0;
const vec = v => `(${v.join(', ')})`;
const mat = M => `\\begin{pmatrix} ${M.map(r => r.join(' & ')).join(' \\\\ ')} \\end{pmatrix}`;

// A 10 x 10 picture of a house, brightness 0 (dark) to 9 (bright). Drawn for this lesson.
const HOUSE = [
  '0000330000',
  '0003993000',
  '0039999300',
  '0399999930',
  '3999999993',
  '0666666660',
  '0669966660',
  '0669962260',
  '0666662260',
  '0666662260',
];

export default {
  id: 'mm15-low-rank',
  title: 'Low-rank approximation',
  track: 'maths',
  minutes: 14,
  question: 'If a table or a picture has to be described with far fewer numbers than it contains, which description loses the least?',
  summary: 'Write a matrix as a sum of rank-1 pieces weighted by its singular values, keep the largest ones, and say how large the error is and why no other matrix of that rank does better.',
  prereqs: ['mm05-basis-rank', 'mm14-svd'],
  sources: [{ book: 'mml', chapter: 4, section: '4.6' }, { book: 'mml', chapter: 4, section: '4.7' }],
  misconceptions: {
    'low-rank-is-cropping': 'Thinking a low-rank approximation keeps some rows or columns of the matrix and deletes the rest',
    'error-is-sum-dropped': 'Adding up all dropped singular values to get the spectral-norm error',
    'pieces-equally-important': 'Expecting every rank-1 piece of a matrix to matter about equally',
    'rank-one-is-constant': 'Thinking a rank-1 matrix must have all entries equal',
    'low-rank-always-works': 'Expecting every matrix to be well approximated by a few pieces',
  },

  setup({ E }) {
    const L = E.linalg;
    const colOf = (M, j) => M.map(r => r[j]);
    const maxAbs = M => Math.max(...M.flat().map(Math.abs));
    const msub = (P, Q) => P.map((r, i) => L.sub(r, Q[i])), madd = (P, Q) => P.map((r, i) => L.add(r, Q[i]));

    // The picture.
    const A = HOUSE.map(r => [...r].map(Number));
    const m = A.length, n = A[0].length;
    const sv = L.svd(A);
    const rank = L.rank(A);
    const S = sv.S.slice(0, rank);
    const approx = Array.from({ length: rank + 1 }, (_, k) => L.lowRank(A, k));
    const diff = k => msub(A, approx[k]);
    const err = approx.map((_, k) => (k < rank ? L.spectralNorm(diff(k)) : 0));
    const maxPix = approx.map((_, k) => maxAbs(diff(k)));
    const stored = k => k * (m + n + 1);
    const pieces = S.map((s, i) => L.outer(colOf(sv.U, i), colOf(sv.V, i)).map(r => r.map(x => s * x)));
    const pieceRank = pieces.map(P => L.rank(P));
    const sumPieces = pieces.reduce((acc, P) => madd(acc, P), L.zeros(m, n));
    const limit = 5;
    const kStar = err.findIndex(e => e < limit);
    const sumSq = S.reduce((a, s) => a + s * s, 0);
    const share2 = (S[0] * S[0] + S[1] * S[1]) / sumSq;
    const both = k => A.map((r, i) => [...r, NaN, ...approx[k][i]]);
    const weights = k => S.map((s, i) => (i < k ? `**${num(s, 1)}**` : num(s, 1))).join(', ');

    // Worked example.
    const T = [[3, 1], [1, 3]];
    const svT = L.svd(T);
    const tPieces = svT.S.map((s, i) => L.outer(colOf(svT.U, i), colOf(svT.V, i)).map(r => r.map(x => tidy(s * x))));
    const tS = svT.S.map(tidy);
    const tErr = L.spectralNorm(msub(T, tPieces[0]));

    // Supported practice: an outer product.
    const ou = [1, 2], ov = [3, 1, 2];
    const outer = L.outer(ou, ov);

    // Storage.
    const bigM = 200, bigN = 100, bigK = 10;
    const bigFull = bigM * bigN, bigLow = bigK * (bigM + bigN + 1);

    // Error from a list of singular values.
    const sX = [20, 9, 4, 1], sY = [6, 6, 6, 6], keep = 2;
    const diagM = s => s.map((v, i) => s.map((_, j) => (i === j ? v : 0)));
    const diagErr = s => L.spectralNorm(msub(diagM(s), L.lowRank(diagM(s), keep)));
    const errX = tidy(diagErr(sX)), errY = tidy(diagErr(sY));
    const sumDroppedX = sX.slice(keep).reduce((a, b) => a + b, 0);

    // Which rank-1 matrix is closest.
    const B = [[1, -2], [2, -1]];
    const sB = L.svd(B).S.map(tidy);
    const B1 = L.lowRank(B, 1).map(r => r.map(tidy));
    const cropCol = [[B[0][0], 0], [B[1][0], 0]], cropRow = [B[0].slice(), [0, 0]], halved = B.map(r => r.map(x => x / 2));
    const dist = M => L.spectralNorm(msub(B, M));
    const bErr = { best: dist(B1), col: dist(cropCol), row: dist(cropRow), halved: dist(halved) };

    // Transfer: a noisy table that is nearly rank 1 (simulated).
    const shops = ['shop A', 'shop B', 'shop C', 'shop D', 'shop E', 'shop F'];
    const products = ['bread', 'milk', 'eggs', 'rice', 'tea'];
    const size = [2, 3, 4, 5, 6, 8], pop = [5, 4, 3, 2, 1];
    const truth = L.outer(size, pop);
    const rng = new E.RNG('mm15-shop-sales');
    const sold = truth.map(r => r.map(v => Math.max(0, Math.round(v + rng.normal(0, 2)))));
    const sSold = L.svd(sold).S;
    const rebuilt = Array.from({ length: products.length + 1 }, (_, k) => L.lowRank(sold, k));
    const rmse = M => Math.sqrt(M.flat().reduce((a, v, i) => a + (v - truth.flat()[i]) ** 2, 0) / truth.flat().length);
    const rmseSold = rmse(sold), rmseK = rebuilt.map(rmse);
    const soldBoth = k => sold.map((r, i) => [...r, NaN, ...rebuilt[k][i].map(x => Math.abs(x) < 1e-12 ? 0 : x)]);
    const soldWeights = k => sSold.map((s, i) => (i < k ? `**${num(s, 1)}**` : num(s, 1))).join(', ');

    return {
      A, m, n, rank, S, approx, err, maxPix, stored, pieces, pieceRank, sumPieces, limit, kStar, share2, both, weights, maxA: maxAbs(A),
      T, tPieces, tS, tErr, tSum: madd(tPieces[0], tPieces[1]), tPieceRank: L.rank(tPieces[0]),
      ou, ov, outer, outerRank: L.rank(outer),
      bigM, bigN, bigK, bigFull, bigLow,
      sX, sY, keep, errX, errY, sumDroppedX,
      B, sB, B1, cropCol, cropRow, halved, bErr, halvedRank: L.rank(halved), cropRank: L.rank(cropCol),
      shops, products, truth, sold, sSold, rebuilt, rmseSold, rmseK, soldBoth, soldWeights, truthRank: L.rank(truth), maxSold: maxAbs(sold),
    };
  },

  claims: [
    c => c.m === 10 && c.n === 10 && c.rank === 7 && c.S.length === 7,
    c => c.S.every((s, i) => i === 0 || s < c.S[i - 1]) && c.S[0] > 3 * c.S[1] && c.share2 > 0.9,
    c => c.err.every((e, k) => (k < c.rank ? Math.abs(e - c.S[k]) < 1e-8 : e === 0)),
    c => c.maxPix.every((p, k) => p <= c.err[k] + 1e-8),
    c => c.kStar === 4 && c.err[3] > c.limit && c.err[4] < c.limit && c.stored(c.kStar) === 84,
    c => c.pieceRank.every(r => r === 1),
    c => c.sumPieces.every((r, i) => r.every((v, j) => Math.abs(v - c.A[i][j]) < 1e-9)),
    c => c.approx[c.rank].every((r, i) => r.every((v, j) => Math.abs(v - c.A[i][j]) < 1e-9)) && c.approx[0].flat().every(v => v === 0),
    c => c.tS[0] === 4 && c.tS[1] === 2 && c.tPieces[0].flat().every(v => v === 2) && c.tPieces[1][0][0] === 1 && c.tPieces[1][0][1] === -1 && c.tPieces[1][1][0] === -1 && c.tPieces[1][1][1] === 1,
    c => c.tSum.every((r, i) => r.every((v, j) => v === c.T[i][j])) && Math.abs(c.tErr - 2) < 1e-9 && c.tPieceRank === 1,
    c => c.outer[0].join() === '3,1,2' && c.outer[1].join() === '6,2,4' && c.outerRank === 1,
    c => c.bigFull === 20000 && c.bigLow === 3010,
    c => c.errX === 4 && c.errY === 6 && c.sumDroppedX === 5,
    c => c.sB[0] === 3 && c.sB[1] === 1 && c.B1[0].join() === '1.5,-1.5' && c.B1[1].join() === '1.5,-1.5',
    c => Math.abs(c.bErr.best - 1) < 1e-9 && c.bErr.col > 2 && c.bErr.row > 2 && c.bErr.halved > 1.4 && c.halvedRank === 2 && c.cropRank === 1,
    c => c.truthRank === 1 && c.sSold[0] > 10 * c.sSold[1],
    c => c.rmseK[1] < c.rmseSold && c.rmseK.slice(2).every(r => r > c.rmseK[1]) && c.rmseK[0] > c.rmseSold,
    c => Math.abs(c.rmseK[5] - c.rmseSold) < 1e-9,
  ],

  steps: [
    {
      kind: 'predict', phase: 'hook',
      title: 'A picture in seven pieces',
      body: c => md`
The figure is a small greyscale picture: a ${c.m}×${c.n} matrix of brightness values from 0 (dark) to ${c.maxA} (bright), ${c.m * c.n} numbers in all.

Its rank is ${c.rank}. The singular value decomposition lets you write it exactly as a sum of ${c.rank} simple pieces, each with its own weight, and add them one after another.

Before you try it: how do you expect the picture to be spread over the ${c.rank} pieces?`,
      widget: c => ({ type: 'heat', params: { rows: c.A.map(() => ''), cols: c.A[0].map(() => ''), values: c.A, clip: [0, c.maxA], width: 420, cellHeight: 34, digits: 0 } }),
      options: [
        { text: 'Very unevenly: the first one or two pieces already give most of it', correct: true, why: md`For this picture, and for most tables and images with some regularity in them, a few pieces carry nearly everything.` },
        { text: 'Evenly: each piece adds about a seventh of the picture', misconception: 'pieces-equally-important', why: md`That happens only for matrices whose singular values are all about equal. Pictures with large uniform areas are far from that.` },
        { text: 'Nothing recognisable appears until all seven are added', misconception: 'pieces-equally-important', why: md`The pieces come sorted by weight, and the heaviest ones hold the large shapes. Only fine detail is left for the last ones.` },
      ],
      reveal: c => md`The weights of the seven pieces are ${c.S.map(s => fmt(s, 1)).join(', ')}. The first is about ${fmt(c.S[0] / c.S[1], 0)} times the second. Next you will add the pieces yourself.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'Add the pieces one at a time',
      body: c => md`
On the left is the picture. On the right is the sum of the first few pieces, heaviest first. The slider sets how many pieces are used.

Under the figure, the **error** is one number for how far the sum is from the picture: the largest singular value of the difference between the two (the most that the difference can stretch any arrow). No single pixel can be off by more than this.

Each piece costs ${c.m + c.n + 1} numbers to store.`,
      widget: c => ({
        type: 'heat',
        params: {
          rows: c.A.map(() => ''),
          cols: s => [...c.A[0].map((_, j) => (j === 0 ? 'the picture' : '')), '', ...c.A[0].map((_, j) => (j === 0 ? 'sum of pieces' : ''))],
          values: s => c.both(s.k), clip: [0, c.maxA], cellHeight: 29, digits: 1,
          controls: [{ id: 'k', label: 'pieces used', min: 0, max: c.rank, step: 1, value: 1 }],
          out: s => ({ err: c.err[s.k], stored: c.stored(s.k) }),
        },
      }),
      live: (c, w) => md`Pieces used: **${w.k}** · numbers stored: **${w.stored}** of ${c.m * c.n} · error: **${num(c.err[w.k], 2)}** · weights (used ones in bold): ${c.weights(w.k)}`,
      goal: c => `Use the smallest number of pieces that brings the error below ${c.limit}.`,
      done: (c, w) => w.k === c.kStar,
      solution: c => ({ k: c.kStar }),
      feedback: {
        right: c => md`
With ${c.kStar} pieces the error is ${fmt(c.err[c.kStar], 2)} and the house is clearly there, from ${c.stored(c.kStar)} stored numbers.

Compare the error with the list of weights at each setting of the slider: the error is always the weight of the **first piece you left out**. With all ${c.rank} pieces the sum is the picture exactly.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'Rank-1 pieces',
      body: c => md`
Multiply out the SVD $A = U\Sigma V^\top$ one singular value at a time and it becomes a sum:

$$A = \sigma_1 u_1 v_1^\top + \sigma_2 u_2 v_2^\top + \dots + \sigma_r u_r v_r^\top$$

where $r$ is the rank of $A$. The weights are the singular values, largest first.

Each $u_i v_i^\top$ is an **outer product**: a column $u_i$ times a row $v_i^\top$, giving a whole matrix whose entry in row $a$ and column $b$ is (entry $a$ of $u_i$) × (entry $b$ of $v_i$). Every row of it is a multiple of the same row pattern $v_i^\top$, so its rank is 1.

The figure shows single pieces of the picture, with negative values in a second colour. Compare the rows of one piece: each shows the same pattern of light and dark, only stronger or weaker.`,
      widget: c => ({
        type: 'heat',
        params: {
          rows: c.A.map(() => ''), cols: c.A[0].map(() => ''), diverging: true, clip: [-c.maxA, c.maxA], width: 420, cellHeight: 34, digits: 1,
          controls: [{ id: 'i', label: 'piece', options: ['1', '2', '3', '4'], value: '1' }],
          values: s => c.pieces[Number(s.i) - 1],
        },
      }),
      live: (c, w) => md`Piece ${w.i}: $\sigma_{${w.i}} u_{${w.i}} v_{${w.i}}^\top$ with weight $\sigma_{${w.i}}$ = **${num(c.S[Number(w.i) - 1], 1)}**`,
    },
    {
      kind: 'read', phase: 'name',
      title: 'Truncating, and why it is the best you can do',
      body: md`
Keep the first $k$ pieces and drop the rest:

$$A = \underbrace{\qa{\sigma_1 u_1 v_1^\top + \dots + \sigma_k u_k v_k^\top}}_{\qa{A_k}} + \qd{\sigma_{k+1} u_{k+1} v_{k+1}^\top + \dots}$$

[[a:The kept part]] $\qa{A_k}$ has rank $k$: it is the **rank-$k$ approximation** of $A$, the right-hand panel of the earlier figure.

[[d:The dropped part]] is the error. Measure a matrix by its largest singular value, called its **spectral norm** and written $\|\cdot\|_2$. The dropped part is itself a sum of pieces whose largest weight is $\qd{\sigma_{k+1}}$, so

$$\|A - \qa{A_k}\|_2 = \qd{\sigma_{k+1}}$$

The **Eckart–Young theorem** says this cannot be beaten: no matrix of rank $k$ is closer to $A$.

Storing $A_k$ for an $m \times n$ matrix takes $k(m + n + 1)$ numbers in place of $mn$.`,
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example',
      body: c => md`Split $T = ${mat(c.T)}$ into its rank-1 pieces, and find its best rank-1 approximation and the error.`,
      lines: [
        c => md`The SVD of $T$ has $\sigma_1 = ${c.tS[0]}$ with $u_1 = v_1 = \tfrac{1}{\sqrt2}(1, 1)$, and $\sigma_2 = ${c.tS[1]}$ with $u_2 = v_2 = \tfrac{1}{\sqrt2}(1, -1)$.`,
        c => md`First piece: $u_1 v_1^\top = \tfrac12\begin{pmatrix} 1 & 1 \\ 1 & 1 \end{pmatrix}$, and with its weight $\sigma_1 u_1 v_1^\top = ${mat(c.tPieces[0])}$.`,
        c => md`Second piece: $u_2 v_2^\top = \tfrac12\begin{pmatrix} 1 & -1 \\ -1 & 1 \end{pmatrix}$, and with its weight $\sigma_2 u_2 v_2^\top = ${mat(c.tPieces[1])}$. Check: $${mat(c.tPieces[0])} + ${mat(c.tPieces[1])} = ${mat(c.T)}$.`,
        c => md`Best rank-1 approximation: keep the heavier piece, $T_1 = ${mat(c.tPieces[0])}$. It replaces every entry by the average of all four.`,
        c => md`Error: $T - T_1 = ${mat(c.tPieces[1])}$, the dropped piece. Its spectral norm is its weight, $\sigma_2 = ${c.tS[1]}$.`,
      ],
      ask: c => md`Line 4 calls $${mat(c.tPieces[0])}$ a rank-1 matrix. Why does a single piece $\sigma\,u v^\top$ always have rank 1?`,
      options: [
        { text: 'Every column of it is a multiple of u, so its columns span only a line', correct: true, why: md`Column $b$ of $u v^\top$ is $u$ times entry $b$ of $v$. All columns point along $u$, so there is one independent column. The same holds for rows and $v$.` },
        { text: 'It does not: a 2×2 matrix with no zero entries has rank 2', misconception: 'rank-is-dimension', why: md`Rank counts independent columns, not non-zero entries. Here the second column is a copy of the first.` },
        { text: 'Because all its entries are equal, which is what rank 1 means', misconception: 'rank-one-is-constant', why: c => md`Equal entries are a special case. The second piece, $${mat(c.tPieces[1])}$, has rank 1 as well, and its entries differ: each row is a multiple of $(1, -1)$.` },
      ],
    },
    {
      kind: 'table', phase: 'practice', id: 'outer-product-entries', support: true,
      title: 'Build a rank-1 piece',
      body: c => md`
An outer product $u v^\top$ is the matrix whose entry in row $a$ and column $b$ is (entry $a$ of $u$) × (entry $b$ of $v$).

Fill in $u v^\top$ for $u = ${vec(c.ou)}$ and $v = ${vec(c.ov)}$.`,
      rows: c => c.ou.map(x => `$u$ entry ${x}`),
      cols: c => c.ov.map(x => `$v$ entry ${x}`),
      cells: c => c.outer.map(r => r.map(v => ({ value: v, tol: 0.01 }))),
      hints: [c => md`The first row is $${c.ou[0]} \times ${vec(c.ov)}$.`],
      feedback: {
        right: c => md`$u v^\top = ${mat(c.outer)}$. The second row is ${c.ou[1]} times the first: one row pattern, repeated with different strengths. Five numbers ($u$ and $v$) describe all six entries, and for larger matrices the saving grows quickly.`,
        wrong: c => md`Each row is a multiple of $v$: row 1 is $${c.ou[0]} \times ${vec(c.ov)}$ and row 2 is $${c.ou[1]} \times ${vec(c.ov)}$.`,
      },
    },
    {
      kind: 'numeric', phase: 'practice', id: 'storage-of-rank-k',
      title: 'What compression saves',
      body: c => md`
A greyscale image is a ${c.bigM}×${c.bigN} matrix: ${c.bigFull.toLocaleString('en-GB')} numbers.

Its rank-${c.bigK} approximation is stored as ${c.bigK} pieces. Each piece needs one singular value, one left singular vector and one right singular vector.

How many numbers does the rank-${c.bigK} approximation take to store?`,
      answer: c => ({ value: c.bigLow, tol: 0.5 }),
      hints: [c => md`A left singular vector has ${c.bigM} entries (one per row) and a right singular vector has ${c.bigN} (one per column).`, c => md`One piece: $${c.bigM} + ${c.bigN} + 1$ numbers.`],
      feedback: {
        right: c => md`$${c.bigK} \times (${c.bigM} + ${c.bigN} + 1)$ = ${c.bigLow.toLocaleString('en-GB')} numbers, about ${fmt((100 * c.bigLow) / c.bigFull, 0)}% of the original ${c.bigFull.toLocaleString('en-GB')}. Whether that is a good trade depends on how small the dropped singular values are.`,
        wrong: c => md`Each piece is $\sigma_i u_i v_i^\top$: 1 number for $\sigma_i$, ${c.bigM} for $u_i$ and ${c.bigN} for $v_i$. Multiply by the ${c.bigK} pieces. The pieces are not full ${c.bigM}×${c.bigN} matrices when stored this way.`,
      },
    },
    {
      kind: 'table', phase: 'practice', id: 'error-from-singular-values',
      title: 'Read the error off the singular values',
      body: c => md`
Two 4×4 matrices have these singular values:

- $X$: ${c.sX.join(', ')}
- $Y$: ${c.sY.join(', ')}

Each is replaced by its best rank-${c.keep} approximation. Give the error of each, measured in the spectral norm (the largest singular value of the difference).`,
      rows: ['error for $X$', 'error for $Y$'],
      cols: ['spectral norm'],
      cells: c => [[{ value: c.errX, tol: 0.01 }], [{ value: c.errY, tol: 0.01 }]],
      hints: [md`The difference is made of the dropped pieces. Its largest singular value is the largest dropped one.`],
      feedback: {
        right: c => md`The error is the first dropped singular value: ${c.errX} for $X$ and ${c.errY} for $Y$. For $X$ that is small next to its largest singular value, ${c.sX[0]}. For $Y$ the error is as large as $Y$ itself: when the singular values do not fall, no low-rank matrix is a good stand-in. The identity matrix is like that.`,
        wrong: c => md`Keeping ${c.keep} pieces drops the third and fourth. In the spectral norm the error is the larger of the dropped singular values, the third one. It is not their sum (for $X$ that would be ${c.sumDroppedX}).`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'best-rank-one-not-cropping',
      title: 'Which rank-1 matrix is closest?',
      body: c => md`
The matrix $B = ${mat(c.B)}$ has singular values ${c.sB[0]} and ${c.sB[1]}.

Which of these is its best rank-1 approximation, the rank-1 matrix whose difference from $B$ has the smallest spectral norm?`,
      options: c => [
        { text: md`$${mat(c.B1)}$`, correct: true, why: c => md`This is $\sigma_1 u_1 v_1^\top$. Its distance from $B$ is $\sigma_2 = ${fmt(c.bErr.best, 0)}$, and by the Eckart–Young theorem no rank-1 matrix is closer. Notice that none of its entries is an entry of $B$.` },
        { text: md`$${mat(c.cropCol)}$`, misconception: 'low-rank-is-cropping', why: c => md`Keeping one column and deleting the other does give a rank-1 matrix, but its distance from $B$ is ${fmt(c.bErr.col, 2)}, more than twice the best possible.` },
        { text: md`$${mat(c.cropRow)}$`, misconception: 'low-rank-is-cropping', why: c => md`Keeping one row gives rank 1, at a distance of ${fmt(c.bErr.row, 2)} from $B$. The best approximation mixes all rows and columns.` },
        { text: md`$${mat(c.halved)}$`, why: c => md`Halving every entry does not lower the rank: this matrix still has rank ${c.halvedRank}. It is also ${fmt(c.bErr.halved, 1)} away from $B$.` },
      ],
      hints: [md`A rank-1 matrix has rows that are multiples of one another. Which candidates qualify?`, md`The best one is the first piece of the SVD, $\sigma_1 u_1 v_1^\top$, and generally contains none of the original entries.`],
    },
    {
      kind: 'interact', phase: 'transfer', id: 'denoise-sales-table',
      title: 'A noisy table',
      body: c => md`
A chain records how many units of ${c.products.length} products each of ${c.shops.length} shops sold in a week (simulated data, left panel). Sales are roughly (size of the shop) × (popularity of the product), a rank-1 pattern, plus week-to-week noise.

The right panel (columns marked with an arrow) rebuilds the table from its heaviest pieces. The weights of all pieces are listed under the figure.

Set the number of pieces so that the rebuilt table keeps the pattern and leaves out the noise.`,
      widget: c => ({
        type: 'heat',
        params: {
          rows: c.shops,
          cols: [...c.products, '', ...c.products.map(p => `→ ${p}`)],
          values: s => c.soldBoth(s.k), clip: [0, c.maxSold], cellHeight: 30, cellText: true, digits: 0,
          controls: [{ id: 'k', label: 'pieces kept', min: 1, max: c.products.length, step: 1, value: c.products.length }],
        },
      }),
      live: (c, w) => md`Pieces kept: **${w.k}** · weights (kept ones in bold): ${c.soldWeights(w.k)}`,
      check: (c, w) => (w.k === 1 ? true : { ok: false, msg: 'You are still keeping pieces whose weights are tiny next to the first. Look at where the list of weights drops.' }),
      solution: () => ({ k: 1 }),
      hints: [md`A pattern of the form (shop) × (product) is one outer product.`, md`One weight is far larger than the others, which are all of similar small size. Small, similar weights are what noise looks like.`],
      feedback: {
        right: c => md`
One piece. The first weight, ${fmt(c.sSold[0], 1)}, stands far above the rest (${c.sSold.slice(1).map(s => fmt(s, 1)).join(', ')}), which are of similar size: the signature of one real pattern plus noise.

In this simulation the noise-free table is known. A typical cell of the recorded table is off from it by ${fmt(c.rmseSold, 2)} units, and a typical cell of the rank-1 table by ${fmt(c.rmseK[1], 2)}. Dropping the small pieces removed more noise than signal. The same idea underlies filling in and smoothing large tables of ratings or measurements, and principal component analysis later in this course.`,
        wrong: md`Compare the weights. Keep the pieces that stand out, and drop the ones that are small and all about the same size.`,
      },
    },
    {
      kind: 'choice', phase: 'transfer', id: 'decomposition-family',
      title: 'Which decomposition survives?',
      body: md`A rectangular ratings table $X$ has more columns than rows. You want directions in column space coordinates. Which route gives the right singular vectors?`,
      options: [
        { text: 'Diagonalise the symmetric matrix XᵀX', correct: true, why: md`Insert $X=U\Sigma V^\top$. Then $X^\top X=V\Sigma^\top\Sigma V^\top$. Its orthonormal eigenvectors can serve as the columns of $V$. Direct SVD avoids squaring the condition number.` },
        { text: 'Diagonalise X directly', misconception: 'slip', why: md`The eigenvector equation needs a square matrix. An SVD also works for rectangular tables.` },
        { text: 'Take an ordinary positive-definite Cholesky factor of XᵀX', why: md`With more columns than rows the columns are dependent. The Gram matrix has a zero eigenvalue, so it is only positive semidefinite.` },
      ],
      hints: [md`Which product has one row and column per variable?`],
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-low-rank',
      title: 'From memory',
      body: md`Without looking back: how is a matrix written as a sum of rank-1 pieces, what is its rank-$k$ approximation, how large is the error, and what does the Eckart–Young theorem say?`,
      model: md`
From the SVD, $A = \sigma_1 u_1 v_1^\top + \dots + \sigma_r u_r v_r^\top$: each piece is an outer product of a left and a right singular vector, has rank 1, and is weighted by its singular value. The rank-$k$ approximation $A_k$ keeps the $k$ pieces with the largest singular values.

The error $A - A_k$ consists of the dropped pieces, and its spectral norm (largest singular value) is $\sigma_{k+1}$, the first one dropped. The Eckart–Young theorem says no matrix of rank $k$ is closer to $A$. Storing $A_k$ takes $k(m + n + 1)$ numbers, which pays off when the singular values fall quickly.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: md`
- The SVD writes a matrix as a sum of **rank-1 pieces** $\sigma_i u_i v_i^\top$, each an outer product weighted by a singular value.
- The **rank-$k$ approximation** keeps the $k$ heaviest pieces. It is not a selection of rows or columns.
- Its error in the spectral norm is the first dropped singular value, $\sigma_{k+1}$, not the sum of the dropped ones.
- **Eckart–Young**: no matrix of rank $k$ is closer.
- It takes $k(m + n + 1)$ numbers in place of $mn$, and it works well only when the singular values fall quickly. Small, similar singular values at the end of the list often are noise.

Next: derivatives, the tool for finding the best parameters of a model. The decompositions of this unit return when principal component analysis is built from them.`,
    },
  ],
};
