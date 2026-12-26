"""Reference values for the Mathematics for Machine Learning parts of the engine
(linalg additions, optim, ml), from numpy, scipy and scikit-learn.
Run:  pixi run python tools/make-golden-mml.py
"""
import json, pathlib, warnings
import numpy as np
from scipy import stats, linalg as sla
from sklearn.decomposition import PCA
from sklearn.mixture import GaussianMixture
from sklearn.svm import SVC, LinearSVC
from sklearn.linear_model import Ridge

warnings.filterwarnings("ignore")
rng = np.random.default_rng(7)
out = {}
L = lambda a: np.asarray(a).tolist()

# ---- matrices: det, rank, singular values, null space dimension, pseudo-inverse
mats = {
    "square4": rng.normal(size=(4, 4)),
    "singular3": np.array([[1.0, 2, 3], [4, 5, 6], [7, 8, 9]]),
    "tall5x3": rng.normal(size=(5, 3)),
    "wide3x5": rng.normal(size=(3, 5)),
    "rank2of4": rng.normal(size=(4, 2)) @ rng.normal(size=(2, 4)),
    "tall6x4rank3": rng.normal(size=(6, 3)) @ rng.normal(size=(3, 4)),
    "big12": rng.normal(size=(12, 12)),
}
out["mats"] = {}
for k, A in mats.items():
    r = int(np.linalg.matrix_rank(A))
    out["mats"][k] = {"A": L(A), "rank": r, "S": L(np.linalg.svd(A, compute_uv=False)), "nullity": A.shape[1] - r,
                      "pinv": L(np.linalg.pinv(A, rcond=1e-10)), "fro": float(np.linalg.norm(A)), "spec": float(np.linalg.norm(A, 2)),
                      "det": float(np.linalg.det(A)) if A.shape[0] == A.shape[1] else None}

# ---- symmetric eigenproblems (eigh is ascending; stored descending)
syms = {}
B = rng.normal(size=(5, 5)); syms["random5"] = (B + B.T) / 2
B = rng.normal(size=(8, 8)); syms["psd8"] = B @ B.T
Qr, _ = np.linalg.qr(rng.normal(size=(4, 4))); syms["repeated4"] = Qr @ np.diag([3.0, 3.0, 1.0, -2.0]) @ Qr.T
out["sym"] = {}
for k, A in syms.items():
    w, v = np.linalg.eigh(A)
    out["sym"][k] = {"A": L(A), "values": L(w[::-1]), "vectors": L(v[:, ::-1].T)}

# ---- general 2 x 2
out["eig2"] = []
for A in [np.array([[2.0, 1], [1, 3]]), np.array([[0.0, -1], [1, 0]]), np.array([[1.0, 2], [-3, 0.5]]), np.array([[4.0, 1], [2, 3]]), rng.normal(size=(2, 2))]:
    w = np.linalg.eigvals(A)
    w = sorted(w, key=lambda z: (-z.real, -z.imag))
    out["eig2"].append({"A": L(A), "re": [float(z.real) for z in w], "im": [float(z.imag) for z in w]})

# ---- QR with the sign convention diag(R) >= 0
A = mats["tall5x3"]
Q, R = np.linalg.qr(A)
sg = np.sign(np.diag(R)); Q = Q * sg; R = (R.T * sg).T
out["qr"] = {"A": L(A), "Q": L(Q), "R": L(R)}

# ---- projection onto a span
Bm = rng.normal(size=(5, 2)); b = rng.normal(size=5)
c = np.linalg.lstsq(Bm, b, rcond=None)[0]
out["project"] = {"basis": L(Bm.T), "b": L(b), "coords": L(c), "p": L(Bm @ c), "P": L(Bm @ np.linalg.pinv(Bm))}

# ---- PCA
Xp = rng.normal(size=(60, 4)) @ rng.normal(size=(4, 4)) + rng.normal(size=4)
m = PCA(n_components=3).fit(Xp)
out["pca"] = {"X": L(Xp), "mean": L(m.mean_), "variances": L(m.explained_variance_), "explained": L(m.explained_variance_ratio_),
              "components": L(m.components_), "recon2": L(PCA(n_components=2).fit(Xp).inverse_transform(PCA(n_components=2).fit_transform(Xp))),
              "cov": L(np.cov(Xp.T))}

# ---- multivariate normal: density, marginal, conditional
d = 4
mu = rng.normal(size=d); Bs = rng.normal(size=(d, d)); Sig = Bs @ Bs.T + 0.5 * np.eye(d)
xs = rng.normal(size=(5, d))
given, vals = [1, 3], [0.3, -0.7]
rest = [0, 2]
Sab = Sig[np.ix_(rest, given)]; Sbb = Sig[np.ix_(given, given)]
out["mvn"] = {"mu": L(mu), "Sigma": L(Sig), "x": L(xs), "logpdf": L(stats.multivariate_normal(mu, Sig).logpdf(xs)),
              "given": given, "vals": vals,
              "cond_mu": L(mu[rest] + Sab @ np.linalg.solve(Sbb, np.array(vals) - mu[given])),
              "cond_Sigma": L(Sig[np.ix_(rest, rest)] - Sab @ np.linalg.solve(Sbb, Sab.T))}

# ---- Gaussian mixture: EM from fixed initial parameters, a fixed number of iterations
def gmm_case(X, w0, m0, c0, iters):
    X2 = X.reshape(len(X), -1); k = len(w0); dd = X2.shape[1]
    m0a = np.asarray(m0, float).reshape(k, dd); c0a = np.asarray(c0, float).reshape(k, dd, dd)
    g = GaussianMixture(n_components=k, covariance_type="full", tol=0.0, reg_covar=1e-6, max_iter=iters,
                        weights_init=w0, means_init=m0a, precisions_init=np.linalg.inv(c0a)).fit(X2)
    return {"X": L(X), "init": {"weights": L(w0), "means": L(m0), "covs": L(c0)}, "iters": iters,
            "loglik": float(g.score(X2) * len(X2)), "weights": L(g.weights_), "means": L(g.means_.reshape(np.shape(m0))), "covs": L(g.covariances_.reshape(np.shape(c0)))}
X2 = np.vstack([rng.normal([0, 0], 0.6, size=(40, 2)), rng.normal([5, 5], 0.8, size=(50, 2)), rng.normal([-4, 6], 0.5, size=(30, 2))])
X1 = np.concatenate([rng.normal(-3, 0.7, 60), rng.normal(2.5, 1.1, 90)])
out["gmm2"] = gmm_case(X2, [0.3, 0.3, 0.4], [[1.0, 0.5], [4.0, 4.0], [-3.0, 5.0]], [np.eye(2).tolist()] * 3, 25)
out["gmm1"] = gmm_case(X1, [0.5, 0.5], [-1.0, 1.0], [1.0, 1.0], 30)

# ---- SVMs
Xa = np.vstack([rng.normal([2, 2], 0.6, size=(20, 2)), rng.normal([-2, -2], 0.6, size=(20, 2))]); ya = np.array([1] * 20 + [-1] * 20)
Xt = rng.normal(scale=2.5, size=(12, 2))
s1 = SVC(kernel="linear", C=1.0, tol=1e-10).fit(Xa, ya)
sh = SVC(kernel="linear", C=1e6, tol=1e-10).fit(Xa, ya)
# liblinear penalises the intercept; intercept_scaling=100 makes that negligible (1000 stops it converging)
ls = LinearSVC(loss="hinge", C=1.0, tol=1e-12, max_iter=2_000_000, intercept_scaling=100.0, dual=True, random_state=0).fit(Xa, ya)
# overlapping classes, so that some alphas sit at the bound C
Xo = np.vstack([rng.normal([1, 1], 1.2, size=(30, 2)), rng.normal([-1, -1], 1.2, size=(30, 2))]); yo = np.array([1] * 30 + [-1] * 30)
so = SVC(kernel="linear", C=0.5, tol=1e-10).fit(Xo, yo)
# a ring around a blob: not linearly separable
th = rng.uniform(0, 2 * np.pi, 40)
Xc = np.vstack([rng.normal(0, 0.5, size=(40, 2)), np.column_stack([3 * np.cos(th), 3 * np.sin(th)]) + rng.normal(0, 0.3, size=(40, 2))]); yc = np.array([1] * 40 + [-1] * 40)
sr = SVC(kernel="rbf", gamma=0.5, C=1.0, tol=1e-10).fit(Xc, yc)
sp = SVC(kernel="poly", degree=2, gamma=1.0, coef0=1.0, C=1.0, tol=1e-10).fit(Xc, yc)
full = lambda s, n: (lambda a: (a.__setitem__(s.support_, np.abs(s.dual_coef_[0])), a)[1])(np.zeros(n))
out["svm"] = {
    "sep": {"X": L(Xa), "y": L(ya), "Xt": L(Xt), "w": L(s1.coef_[0]), "b": float(s1.intercept_[0]), "dec": L(s1.decision_function(Xt)), "support": sorted(L(s1.support_)), "alphas": L(full(s1, 40)),
            "hard_w": L(sh.coef_[0]), "hard_b": float(sh.intercept_[0]), "linearsvc_dec": L(ls.decision_function(Xt))},
    "overlap": {"X": L(Xo), "y": L(yo), "C": 0.5, "w": L(so.coef_[0]), "b": float(so.intercept_[0]), "dec": L(so.decision_function(Xt)), "support": sorted(L(so.support_))},
    "ring": {"X": L(Xc), "y": L(yc), "Xt": L(Xt), "rbf_dec": L(sr.decision_function(Xt)), "rbf_b": float(sr.intercept_[0]), "rbf_support": sorted(L(sr.support_)),
             "poly_dec": L(sp.decision_function(Xt)), "poly_b": float(sp.intercept_[0])},
}

# ---- Bayesian linear regression (closed form, the BayesianRidge model with fixed alpha and beta), ridge, ML
n = 25
x = rng.uniform(-1, 1, n); y = np.sin(3 * x) + rng.normal(0, 0.2, n)
Phi = np.vander(x, 4, increasing=True)
alpha, beta = 2.0, 25.0
Sn = np.linalg.inv(alpha * np.eye(4) + beta * Phi.T @ Phi); mn = beta * Sn @ Phi.T @ y
xq = np.array([-0.9, 0.0, 0.4, 1.5]); Pq = np.vander(xq, 4, increasing=True)
th = np.linalg.lstsq(Phi, y, rcond=None)[0]
out["blr"] = {"x": L(x), "y": L(y), "alpha": alpha, "beta": beta, "mean": L(mn), "cov": L(Sn), "xq": L(xq),
              "pred_mean": L(Pq @ mn), "pred_var": L(1 / beta + np.einsum("ij,jk,ik->i", Pq, Sn, Pq)),
              "log_evidence": float(stats.multivariate_normal(np.zeros(n), Phi @ Phi.T / alpha + np.eye(n) / beta).logpdf(y)),
              "ridge": L(Ridge(alpha=0.7, fit_intercept=False, solver="cholesky").fit(Phi, y).coef_),
              "mle_theta": L(th), "mle_sigma2": float(np.mean((y - Phi @ th) ** 2)),
              "gauss_mu": float(y.mean()), "gauss_sigma": float(y.std())}

pathlib.Path("test/golden/mml.json").write_text(json.dumps(out))
print("wrote test/golden/mml.json")
