"""Chimpanzee lever pulls: actor and block varying intercepts (Statistical Rethinking m13.4, non-centred)."""
import sys, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).parent))
import numpy as np, pymc as pm
from lib import load, save, posterior_arrays

d = load("rethinking/chimpanzees")
L = np.array(d["pulled_left"]); actor = np.array(d["actor"]) - 1; block = np.array(d["block"]) - 1
treatment = np.array(d["prosoc_left"]) + 2 * np.array(d["condition"])
with pm.Model():
    a_bar = pm.Normal("a_bar", 0, 1.5); sigma_a = pm.Exponential("sigma_a", 1); sigma_g = pm.Exponential("sigma_g", 1)
    z = pm.Normal("z", 0, 1, shape=7); x = pm.Normal("x", 0, 1, shape=6)
    b = pm.Normal("b", 0, 0.5, shape=4)
    a = pm.Deterministic("a", a_bar + z * sigma_a); g = pm.Deterministic("g", x * sigma_g)
    pm.Bernoulli("L", pm.math.invlogit(a[actor] + g[block] + b[treatment]), observed=L)
    idata = pm.sample(2000, tune=2000, chains=4, target_accept=0.95, random_seed=40, progressbar=False)
div = int(np.asarray(idata["sample_stats"]["diverging"].values).sum())
# observed share of left pulls per actor and treatment, for the lesson's plots
obs = [[float(L[(actor == j) & (treatment == t)].mean()) for t in range(4)] for j in range(7)]
save("m40-new-clusters", posterior_arrays(idata, ["a_bar", "sigma_a", "sigma_g", "a", "g", "b"]),
     extra={"divergences": div, "obs": obs, "n": int(len(L)), "treatments": ["R/N", "L/N", "R/P", "L/P"]})
