// Small dense linear algebra on arrays of arrays. Sizes here are tiny (a few
// parameters, a few hundred rows), so clarity beats speed.

export const zeros = (n, m) => Array.from({ length: n }, () => new Array(m).fill(0));
export const eye = n => Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)));
export const transpose = A => A[0].map((_, j) => A.map(r => r[j]));
export const dot = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; };
export const matvec = (A, v) => A.map(r => dot(r, v));
export const add = (a, b) => a.map((x, i) => x + b[i]);
export const sub = (a, b) => a.map((x, i) => x - b[i]);
export const scale = (a, k) => a.map(x => x * k);
export const norm = a => Math.sqrt(dot(a, a));

export function matmul(A, B) {
  const n = A.length, m = B[0].length, k = B.length;
  const C = zeros(n, m);
  for (let i = 0; i < n; i++) for (let l = 0; l < k; l++) { const a = A[i][l]; if (a !== 0) for (let j = 0; j < m; j++) C[i][j] += a * B[l][j]; }
  return C;
}

// X'X and X'y in one pass, with optional weights.
export function crossprod(X, y, w) {
  const p = X[0].length, A = zeros(p, p), b = new Array(p).fill(0);
  for (let i = 0; i < X.length; i++) {
    const wi = w ? w[i] : 1, r = X[i];
    for (let j = 0; j < p; j++) {
      const rj = r[j] * wi;
      if (y) b[j] += rj * y[i];
      for (let k = j; k < p; k++) A[j][k] += rj * r[k];
    }
  }
  for (let j = 0; j < p; j++) for (let k = 0; k < j; k++) A[j][k] = A[k][j];
  return { A, b };
}

// Lower Cholesky factor of a symmetric positive-definite matrix. Returns null if not PD.
export function cholesky(A, jitter = 0) {
  const n = A.length, L = zeros(n, n);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j <= i; j++) {
      let s = A[i][j] + (i === j ? jitter : 0);
      for (let k = 0; k < j; k++) s -= L[i][k] * L[j][k];
      if (i === j) { if (!(s > 0)) return null; L[i][i] = Math.sqrt(s); }
      else L[i][j] = s / L[j][j];
    }
  }
  return L;
}

export function cholSolve(L, b) {
  const n = L.length, y = new Array(n), x = new Array(n);
  for (let i = 0; i < n; i++) { let s = b[i]; for (let k = 0; k < i; k++) s -= L[i][k] * y[k]; y[i] = s / L[i][i]; }
  for (let i = n - 1; i >= 0; i--) { let s = y[i]; for (let k = i + 1; k < n; k++) s -= L[k][i] * x[k]; x[i] = s / L[i][i]; }
  return x;
}

// General solve and inverse by Gaussian elimination with partial pivoting.
export function solve(A, b) {
  const n = A.length;
  const M = A.map((r, i) => [...r, ...(Array.isArray(b[0]) ? b[i] : [b[i]])]);
  const m = M[0].length;
  for (let c = 0; c < n; c++) {
    let piv = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[piv][c])) piv = r;
    if (Math.abs(M[piv][c]) < 1e-300) throw new Error('singular matrix');
    [M[c], M[piv]] = [M[piv], M[c]];
    for (let r = 0; r < n; r++) {
      if (r === c) continue;
      const f = M[r][c] / M[c][c];
      if (f !== 0) for (let k = c; k < m; k++) M[r][k] -= f * M[c][k];
    }
  }
  const out = M.map((r, i) => r.slice(n).map(v => v / M[i][i]));
  return Array.isArray(b[0]) ? out : out.map(r => r[0]);
}
export const inverse = A => solve(A, eye(A.length));

export function logdet(A) {
  const L = cholesky(A);
  if (!L) return NaN;
  let s = 0;
  for (let i = 0; i < L.length; i++) s += Math.log(L[i][i]);
  return 2 * s;
}

// Matrix exponential by scaling and squaring with a Taylor series (small matrices).
export function expm(A) {
  const n = A.length;
  let nrm = 0;
  for (const r of A) nrm = Math.max(nrm, r.reduce((s, v) => s + Math.abs(v), 0));
  if (!Number.isFinite(nrm)) return A.map(r => r.map(() => NaN));   // non-finite input: no answer, and the squaring count below would never end
  const sq = Math.max(0, Math.ceil(Math.log2(nrm || 1)) + 1);
  const B = A.map(r => r.map(v => v / 2 ** sq));
  let term = eye(n), sum = eye(n);
  for (let k = 1; k <= 18; k++) { term = matmul(term, B).map(r => r.map(v => v / k)); sum = sum.map((r, i) => r.map((v, j) => v + term[i][j])); }
  for (let i = 0; i < sq; i++) sum = matmul(sum, sum);
  return sum;
}

export const trace = A => A.reduce((s, r, i) => s + r[i], 0);
export const diag = A => A.map((r, i) => r[i]);

// Design matrix helper: columns from arrays, with an optional leading intercept.
export function design(cols, intercept = true) {
  const n = cols[0].length;
  return Array.from({ length: n }, (_, i) => [...(intercept ? [1] : []), ...cols.map(c => c[i])]);
}

// ---- matrix structure and decompositions (Mathematics for Machine Learning track) ----
// Vectors are plain arrays, matrices are arrays of rows. Lists of vectors (bases,
// eigenvectors) are arrays of vectors, so `vectors[k]` is always one vector.
const maxAbs = A => { let m = 0; for (const r of A) for (const v of r) m = Math.max(m, Math.abs(v)); return m; };
const unit = v => { const n = norm(v); return n > 0 ? scale(v, 1 / n) : v.slice(); };
// Fix the sign of a vector so that its largest-magnitude component is positive
// (the first such component when several tie to within rounding).
function signOf(v) {
  let m = 0;
  for (const x of v) m = Math.max(m, Math.abs(x));
  for (const x of v) if (Math.abs(x) >= m * (1 - 1e-9)) return x < 0 ? -1 : 1;
  return 1;
}

export const outer = (a, b) => a.map(x => b.map(y => x * y));
export const frobenius = A => Math.sqrt(A.reduce((s, r) => s + dot(r, r), 0));
export const rotation2 = theta => [[Math.cos(theta), -Math.sin(theta)], [Math.sin(theta), Math.cos(theta)]];
// Angle between two vectors in radians, in [0, pi]. NaN if either is the zero vector.
export const angle = (a, b) => Math.acos(Math.max(-1, Math.min(1, dot(a, b) / (norm(a) * norm(b)))));
export function pnorm(v, p = 2) {
  if (p === Infinity) return v.reduce((m, x) => Math.max(m, Math.abs(x)), 0);
  if (p === 1) return v.reduce((s, x) => s + Math.abs(x), 0);
  if (p === 2) return norm(v);
  return Math.pow(v.reduce((s, x) => s + Math.pow(Math.abs(x), p), 0), 1 / p);
}

// Determinant by elimination with partial pivoting. Exactly 0 when a pivot column
// is exactly zero; a numerically singular matrix may give something like 1e-16.
export function det(A) {
  const n = A.length, M = A.map(r => r.slice());
  let d = 1;
  for (let c = 0; c < n; c++) {
    let piv = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[piv][c])) piv = r;
    if (M[piv][c] === 0) return 0;
    if (piv !== c) { [M[c], M[piv]] = [M[piv], M[c]]; d = -d; }
    d *= M[c][c];
    for (let r = c + 1; r < n; r++) {
      const f = M[r][c] / M[c][c];
      if (f !== 0) for (let k = c; k < n; k++) M[r][k] -= f * M[c][k];
    }
  }
  return d;
}

// Reduced row echelon form. `pivots` are the pivot column indices, one per non-zero
// row of R. Entries below `tol` (default 1e-10 times the largest entry of A) count as zero.
export function rref(A, tol) {
  const n = A.length, m = A[0].length, R = A.map(r => r.slice()), pivots = [];
  const eps = tol ?? 1e-10 * maxAbs(A);
  let row = 0;
  for (let c = 0; c < m && row < n; c++) {
    let piv = row;
    for (let r = row + 1; r < n; r++) if (Math.abs(R[r][c]) > Math.abs(R[piv][c])) piv = r;
    if (Math.abs(R[piv][c]) <= eps) { for (let r = row; r < n; r++) R[r][c] = 0; continue; }
    [R[row], R[piv]] = [R[piv], R[row]];
    const p = R[row][c];
    for (let k = c; k < m; k++) R[row][k] /= p;
    R[row][c] = 1;
    for (let r = 0; r < n; r++) {
      if (r === row) continue;
      const f = R[r][c];
      if (f !== 0) { for (let k = c; k < m; k++) R[r][k] -= f * R[row][k]; R[r][c] = 0; }
    }
    pivots.push(c); row++;
  }
  for (const r of R) for (let k = 0; k < m; k++) if (Math.abs(r[k]) <= eps * 1e-3 || r[k] === 0) r[k] = 0;   // tidy rounding dust and -0
  return { R, pivots };
}

// Basis of the null space read off the reduced row echelon form, one vector per
// free column (the textbook construction; not orthonormal). Empty list if trivial.
export function nullSpace(A, tol) {
  const { R, pivots } = rref(A, tol), m = A[0].length, out = [];
  for (let c = 0; c < m; c++) {
    if (pivots.includes(c)) continue;
    const v = new Array(m).fill(0);
    v[c] = 1;
    pivots.forEach((pc, i) => { v[pc] = -R[i][c] || 0; });
    out.push(v);
  }
  return out;
}

// Basis of the column space: the pivot columns of A itself.
export function columnSpace(A, tol) {
  return rref(A, tol).pivots.map(c => A.map(r => r[c]));
}

// Orthonormalise a list of vectors (modified Gram-Schmidt, applied twice for
// accuracy). A vector that depends on the earlier ones is dropped.
export function gramSchmidt(vectors, tol = 1e-10) {
  const Q = [];
  for (const v of vectors) {
    const n0 = norm(v);
    if (!(n0 > 0)) continue;
    let w = v.slice();
    for (let pass = 0; pass < 2; pass++) for (const q of Q) { const c = dot(q, w); for (let i = 0; i < w.length; i++) w[i] -= c * q[i]; }
    const n1 = norm(w);
    if (n1 > tol * n0) Q.push(scale(w, 1 / n1));
  }
  return Q;
}

// Thin QR by Householder reflections: A (n x m) = Q R with k = min(n, m), Q n x k
// with orthonormal columns and R k x m upper triangular with a non-negative diagonal.
export function qr(A) {
  const n = A.length, m = A[0].length, k = Math.min(n, m);
  const R = A.map(r => r.slice()), Q = eye(n);
  for (let j = 0; j < k; j++) {
    const v = new Array(n).fill(0);
    let s = 0;
    for (let i = j; i < n; i++) { v[i] = R[i][j]; s += v[i] * v[i]; }
    if (s === 0) continue;
    v[j] -= (R[j][j] > 0 ? -1 : 1) * Math.sqrt(s);
    const vv = dot(v, v);
    if (vv === 0) continue;
    for (let c = j; c < m; c++) { let d = 0; for (let i = j; i < n; i++) d += v[i] * R[i][c]; d *= 2 / vv; for (let i = j; i < n; i++) R[i][c] -= d * v[i]; }
    for (let r = 0; r < n; r++) { let d = 0; for (let i = j; i < n; i++) d += Q[r][i] * v[i]; d *= 2 / vv; for (let i = j; i < n; i++) Q[r][i] -= d * v[i]; }
    for (let i = j + 1; i < n; i++) R[i][j] = 0;
  }
  const Qt = Q.map(r => r.slice(0, k)), Rt = R.slice(0, k);
  for (let j = 0; j < k; j++) if (Rt[j][j] < 0) { for (let c = 0; c < m; c++) Rt[j][c] = -Rt[j][c] || 0; for (let r = 0; r < n; r++) Qt[r][j] = -Qt[r][j] || 0; }
  return { Q: Qt, R: Rt };
}

// Eigendecomposition of a symmetric matrix by cyclic Jacobi rotations. Values are
// in descending order; vectors[k] is the unit eigenvector of values[k], signed so
// that its largest-magnitude component is positive. Only the symmetric part of A is used.
export function eigSym(A) {
  const n = A.length, M = A.map((r, i) => r.map((v, j) => (v + A[j][i]) / 2)), V = eye(n);
  const total = M.reduce((s, r) => s + dot(r, r), 0);
  for (let sweep = 0; sweep < 100; sweep++) {
    let off = 0;
    for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) off += M[p][q] * M[p][q];
    if (off <= 1e-32 * total) break;
    for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) {
      const apq = M[p][q];
      if (apq === 0) continue;
      const th = (M[q][q] - M[p][p]) / (2 * apq);
      const t = (th >= 0 ? 1 : -1) / (Math.abs(th) + Math.sqrt(th * th + 1)), c = 1 / Math.sqrt(t * t + 1), s = t * c;
      for (let k = 0; k < n; k++) { const a = M[k][p], b = M[k][q]; M[k][p] = c * a - s * b; M[k][q] = s * a + c * b; }
      for (let k = 0; k < n; k++) { const a = M[p][k], b = M[q][k]; M[p][k] = c * a - s * b; M[q][k] = s * a + c * b; }
      M[p][q] = M[q][p] = 0;
      for (let k = 0; k < n; k++) { const a = V[k][p], b = V[k][q]; V[k][p] = c * a - s * b; V[k][q] = s * a + c * b; }
    }
  }
  const order = Array.from({ length: n }, (_, i) => i).sort((a, b) => M[b][b] - M[a][a] || a - b);
  return {
    values: order.map(i => M[i][i]),
    vectors: order.map(i => { const v = unit(V.map(r => r[i])), sg = signOf(v); return v.map(x => x * sg || 0); }),
  };
}

// Eigenvalues and eigenvectors of a general real 2 x 2 matrix. Real case: values
// descending with im = 0 and unit eigenvectors (a defective matrix has only one,
// so the second is null). Complex case: a conjugate pair, im > 0 first, vectors null.
export function eig2(A) {
  const [[a, b], [c, d]] = A, m = (a + d) / 2, sc = Math.max(Math.abs(a), Math.abs(b), Math.abs(c), Math.abs(d));
  let disc = ((a - d) / 2) ** 2 + b * c;
  if (Math.abs(disc) <= 1e-14 * sc * sc) disc = 0;
  if (disc < 0) {
    const im = Math.sqrt(-disc);
    return { values: [{ re: m, im }, { re: m, im: -im }], vectors: [null, null], real: false };
  }
  const r = Math.sqrt(disc), values = [{ re: m + r, im: 0 }, { re: m - r, im: 0 }];
  const vec = l => {
    const u = [b, l - a], w = [l - d, c], v = norm(u) >= norm(w) ? u : w;
    if (norm(v) <= 1e-12 * sc) return null;
    const q = unit(v), sg = signOf(q);
    return q.map(x => x * sg || 0);
  };
  let vectors;
  if (disc === 0) vectors = Math.abs(b) <= 1e-12 * sc && Math.abs(c) <= 1e-12 * sc ? [[1, 0], [0, 1]] : [vec(m), null];
  else vectors = [vec(m + r), vec(m - r)];
  return { values, vectors, real: true };
}

// Thin singular value decomposition by one-sided Jacobi: A (n x m) ~ U diag(S) V'
// with k = min(n, m), U n x k, V m x k (singular vectors are the COLUMNS of U and V)
// and S descending. Signs: the largest-magnitude component of each column of V is
// positive. Columns of U belonging to zero singular values are completed to an
// orthonormal set.
export function svd(A) {
  const n = A.length, m = A[0].length;
  if (n < m) { const t = svdCols(A); return finishSvd(t.v, t.s, t.u); }      // rows of A are the columns of A'
  const t = svdCols(transpose(A));
  return finishSvd(t.u, t.s, t.v);
}
function finishSvd(u, s, v) {
  for (let k = 0; k < s.length; k++) if (signOf(v[k]) < 0) { v[k] = v[k].map(x => -x || 0); u[k] = u[k].map(x => -x || 0); }
  return { U: transpose(u), S: s, V: transpose(v) };
}
// cols: m vectors of length n >= m (the columns of a tall matrix). Returns lists of
// left vectors u[k] (length n), right vectors v[k] (length m) and values s[k].
function svdCols(cols) {
  const m = cols.length, n = cols[0].length, W = cols.map(c => c.slice()), V = eye(m);
  const tiny = 1e-28 * W.reduce((s, c) => s + dot(c, c), 0);
  for (let sweep = 0; sweep < 60; sweep++) {
    let rotated = false;
    for (let p = 0; p < m; p++) for (let q = p + 1; q < m; q++) {
      const al = dot(W[p], W[p]), be = dot(W[q], W[q]), ga = dot(W[p], W[q]);
      if (ga === 0 || al <= tiny || be <= tiny || Math.abs(ga) <= 1e-15 * Math.sqrt(al * be)) continue;
      rotated = true;
      const z = (be - al) / (2 * ga), t = (z >= 0 ? 1 : -1) / (Math.abs(z) + Math.sqrt(1 + z * z)), c = 1 / Math.sqrt(1 + t * t), s = c * t;
      for (const [x, y] of [[W[p], W[q]], [V[p], V[q]]]) for (let i = 0; i < x.length; i++) { const a = x[i], b = y[i]; x[i] = c * a - s * b; y[i] = s * a + c * b; }
    }
    if (!rotated) break;
  }
  const sv = W.map(norm), order = sv.map((_, i) => i).sort((a, b) => sv[b] - sv[a] || a - b);
  const s = order.map(i => sv[i]), v = order.map(i => V[i]), u = [];
  for (let k = 0; k < m; k++) {
    if (s[k] > 1e-13 * s[0] && s[k] > 0) { u.push(scale(W[order[k]], 1 / s[k])); continue; }
    // zero singular value: take the standard basis vector furthest from the span so far
    let best = null, bn = -1;
    for (let i = 0; i < n; i++) {
      const e = new Array(n).fill(0);
      e[i] = 1;
      for (let pass = 0; pass < 2; pass++) for (const q of u) { const c = dot(q, e); for (let j = 0; j < n; j++) e[j] -= c * q[j]; }
      const en = norm(e);
      if (en > bn + 1e-12) { bn = en; best = e; }
    }
    u.push(scale(best, 1 / bn));
  }
  return { u, s, v };
}

// Rank: the number of singular values above `tol` (default 1e-10 times the largest).
export function rank(A, tol) {
  const { S } = svd(A), eps = tol ?? 1e-10 * S[0];
  return S.filter(s => s > eps).length;
}

// Best rank-k approximation in the Frobenius and spectral norms (Eckart-Young).
export function lowRank(A, k) {
  const { U, S, V } = svd(A), n = A.length, m = A[0].length, out = zeros(n, m);
  for (let r = 0; r < Math.min(k, S.length); r++) for (let i = 0; i < n; i++) { const us = U[i][r] * S[r]; for (let j = 0; j < m; j++) out[i][j] += us * V[j][r]; }
  return out;
}

export const spectralNorm = A => svd(A).S[0];

// Moore-Penrose pseudo-inverse (singular values below 1e-10 of the largest are dropped).
export function pinv(A) {
  const { U, S, V } = svd(A), n = A.length, m = A[0].length, out = zeros(m, n);
  for (let r = 0; r < S.length; r++) {
    if (!(S[r] > 1e-10 * S[0])) continue;
    for (let j = 0; j < m; j++) { const vs = V[j][r] / S[r]; for (let i = 0; i < n; i++) out[j][i] += vs * U[i][r]; }
  }
  return out;
}

// Orthogonal projection of b onto the span of the basis vectors (which need not be
// orthonormal). `coords` are the coefficients on the given vectors, so p = sum coords[i] * basis[i];
// when the vectors are dependent the minimum-norm coefficients are returned.
export function project(b, basisVectors) {
  const B = transpose(basisVectors), coords = matvec(pinv(B), b), p = matvec(B, coords);
  return { p, coords, residual: sub(b, p) };
}
export function projectionMatrix(basisVectors) {
  const B = transpose(basisVectors);
  return matmul(B, pinv(B));
}

// Symmetric (to rounding) and with a Cholesky factor.
export function isPosDef(A) {
  const n = A.length, eps = 1e-10 * Math.max(maxAbs(A), 1e-300);
  if (A.some(r => r.length !== n)) return false;
  for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) if (Math.abs(A[i][j] - A[j][i]) > eps) return false;
  return cholesky(A) !== null;
}

// Matrix of the linear map A (given in the standard basis) expressed in the basis
// whose vectors are the columns of B: inverse(B) A B.
export const changeOfBasis = (A, B) => solve(B, matmul(A, B));
