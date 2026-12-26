"""Primate milk with neocortex percent missing for 12 of 29 species (Statistical Rethinking 15.2.2).

Four fits of K ~ Normal(a + bB*B + bM*M, sigma), all with the book's priors:
  cc    complete cases only (17 species), as m15.4
  fill  missing B replaced by 0, the mean of the observed standardised values (mean imputation)
  imp   each missing B a parameter, B ~ Normal(nu, sigma_B), as m15.3
  joint (M, B) ~ MVNormal((muM, muB), S) with LKJ(2) correlation, as m15.5
"""
import sys, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).parent))
import numpy as np, pymc as pm, pytensor.tensor as pt
from lib import load, save, posterior_arrays

d = load("rethinking/milk")
std = lambda x: (x - np.nanmean(x)) / np.nanstd(x, ddof=1)
K = std(np.array(d["kcal.per.g"], dtype=float))
M = std(np.log(np.array(d["mass"], dtype=float)))
Braw = np.array([np.nan if v is None else v / 100 for v in d["neocortex.perc"]], dtype=float)
B = std(Braw)
miss = np.where(np.isnan(B))[0]; obs = np.where(~np.isnan(B))[0]
N, NM = len(K), len(miss)
kw = dict(draws=2500, tune=1000, chains=4, target_accept=0.95, progressbar=False)

def regression(Bv, Mv, Kv):
    a = pm.Normal("a", 0, 0.5); bB = pm.Normal("bB", 0, 0.5); bM = pm.Normal("bM", 0, 0.5); sigma = pm.Exponential("sigma", 1)
    pm.Normal("K", a + bB * Bv + bM * Mv, sigma, observed=Kv)

with pm.Model():
    regression(B[obs], M[obs], K[obs])
    i_cc = pm.sample(random_seed=1531, **kw)

with pm.Model():
    regression(np.where(np.isnan(B), 0.0, B), M, K)
    i_fill = pm.sample(random_seed=1532, **kw)

def merged(Bi):
    Bm = pt.as_tensor_variable(np.where(np.isnan(B), 0.0, B))
    return pt.set_subtensor(Bm[miss], Bi)

with pm.Model():
    nu = pm.Normal("nu", 0, 0.5); sigma_B = pm.Exponential("sigma_B", 1)
    Bi = pm.Flat("B_impute", shape=NM)
    Bm = merged(Bi)
    pm.Potential("B_model", pm.logp(pm.Normal.dist(nu, sigma_B), Bm).sum())
    regression(Bm, M, K)
    i_imp = pm.sample(random_seed=1533, **kw)

with pm.Model():
    mu = pm.Normal("muMB", 0, 0.5, shape=2)
    chol, corr, sds = pm.LKJCholeskyCov("S", n=2, eta=2, sd_dist=pm.Exponential.dist(1.0, shape=2), compute_corr=True)
    pm.Deterministic("rho", corr[0, 1]); pm.Deterministic("sdMB", sds)
    Bi = pm.Flat("B_impute", shape=NM)
    Bm = merged(Bi)
    MB = pt.stack([pt.as_tensor_variable(M), Bm], axis=1)
    pm.Potential("MB_model", pm.logp(pm.MvNormal.dist(mu, chol=chol), MB).sum())
    regression(Bm, M, K)
    i_joint = pm.sample(random_seed=1534, **kw)

arrays = {}
for tag, idata, names in (("cc", i_cc, ["bB", "bM"]), ("fill", i_fill, ["bB", "bM"]),
                          ("imp", i_imp, ["bB", "bM", "nu", "sigma_B", "B_impute"]),
                          ("joint", i_joint, ["bB", "bM", "rho", "muMB", "sdMB", "B_impute"])):
    for k, v in posterior_arrays(idata, names).items():
        arrays[f"{tag}_{k}"] = v
r = lambda x: np.round(x, 5).tolist()
# Slope intervals from all draws (the saved draws are thinned, which makes interval widths noisy).
slopes = {f"{t}_{k}": [round(float(np.quantile(arrays[f"{t}_{k}"], p)), 4) for p in (0.055, 0.5, 0.945)] + [round(float(arrays[f"{t}_{k}"].mean()), 4)]
          for t in ("cc", "fill", "imp", "joint") for k in ("bB", "bM")}
save("m53-imputing-missing", arrays, keep=400,
     extra={"K": r(K), "M": r(M), "B": [None if np.isnan(v) else round(float(v), 5) for v in B], "miss": miss.tolist(), "slopes": slopes, "species": d["species"]})
print(slopes)
for k in ("cc_bB", "cc_bM", "fill_bB", "fill_bM", "imp_bB", "imp_bM", "joint_bB", "joint_bM", "joint_rho"):
    v = arrays[k].ravel(); print(k, round(float(v.mean()), 3), round(float(v.std()), 3))
print("imp B", np.round(arrays["imp_B_impute"].reshape(-1, NM).mean(0), 2), np.round(arrays["imp_B_impute"].reshape(-1, NM).std(0), 2))
print("joint B", np.round(arrays["joint_B_impute"].reshape(-1, NM).mean(0), 2), np.round(arrays["joint_B_impute"].reshape(-1, NM).std(0), 2))
