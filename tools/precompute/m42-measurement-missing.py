"""WaffleDivorce with measurement error (Statistical Rethinking m15.1 and m15.2).

m15.1: error on the outcome (divorce rate). Its draws are saved.
m15.2: error on outcome and on the marriage-rate predictor. Only posterior means go into `extra`.
"""
import sys, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).parent))
import numpy as np, pymc as pm
from lib import load, save, posterior_arrays

d = load("rethinking/WaffleDivorce")
std = lambda x: (x - x.mean()) / x.std(ddof=1)
Dr, Mr, Ar = (np.array(d[k], dtype=float) for k in ("Divorce", "Marriage", "MedianAgeMarriage"))
D_obs, M_obs, A = std(Dr), std(Mr), std(Ar)
D_sd = np.array(d["Divorce SE"], dtype=float) / Dr.std(ddof=1)
M_sd = np.array(d["Marriage SE"], dtype=float) / Mr.std(ddof=1)
N = len(A)

with pm.Model():
    a = pm.Normal("a", 0, 0.2); bA = pm.Normal("bA", 0, 0.5); bM = pm.Normal("bM", 0, 0.5); sigma = pm.Exponential("sigma", 1)
    D_true = pm.Normal("D_true", a + bA * A + bM * M_obs, sigma, shape=N)
    pm.Normal("D_obs", D_true, D_sd, observed=D_obs)
    i1 = pm.sample(1000, tune=1000, chains=4, random_seed=151, target_accept=0.95, progressbar=False)

with pm.Model():
    a = pm.Normal("a", 0, 0.2); bA = pm.Normal("bA", 0, 0.5); bM = pm.Normal("bM", 0, 0.5); sigma = pm.Exponential("sigma", 1)
    M_true = pm.Normal("M_true", 0, 1, shape=N)
    pm.Normal("M_obs", M_true, M_sd, observed=M_obs)
    D_true = pm.Normal("D_true", a + bA * A + bM * M_true, sigma, shape=N)
    pm.Normal("D_obs", D_true, D_sd, observed=D_obs)
    i2 = pm.sample(1000, tune=1000, chains=4, random_seed=152, target_accept=0.95, progressbar=False)

from lib import split_rhat
p2 = posterior_arrays(i2, ["a", "bA", "bM", "sigma", "D_true", "M_true"])
m2 = {k: np.round(v.reshape(-1, *v.shape[2:]).mean(axis=0), 5).tolist() for k, v in p2.items()}
m2["sd"] = {k: round(float(p2[k].std(ddof=1)), 5) for k in ("a", "bA", "bM", "sigma")}
m2["rhat_max"] = round(max(split_rhat(v.reshape(v.shape[0], v.shape[1], -1)[:, :, j]) for v in p2.values() for j in range(int(np.prod(v.shape[2:])))), 4)
if not m2["rhat_max"] < 1.02: raise SystemExit("m15.2 R-hat too high")
r = lambda x: np.round(x, 5).tolist()
save("m42-measurement-missing", posterior_arrays(i1, ["a", "bA", "bM", "sigma", "D_true"]),
     extra={"D_obs": r(D_obs), "D_sd": r(D_sd), "M_obs": r(M_obs), "M_sd": r(M_sd), "A": r(A), "loc": d["Loc"], "m15_2": m2})
print({k: round(float(v.mean()), 3) for k, v in posterior_arrays(i1, ["a", "bA", "bM", "sigma"]).items()}, {k: m2[k] for k in ("a", "bA", "bM", "sigma")}, m2["rhat_max"])
