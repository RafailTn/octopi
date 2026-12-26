"""Reed frog tadpole survival: varying intercepts per tank (Statistical Rethinking m13.2)."""
import sys, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).parent))
import numpy as np, pymc as pm
from lib import load, save, posterior_arrays

d = load("rethinking/reedfrogs")
S, N = np.array(d["surv"]), np.array(d["density"]); tank = np.arange(len(S))
with pm.Model():
    a_bar = pm.Normal("a_bar", 0, 1.5); sigma = pm.Exponential("sigma", 1)
    a = pm.Normal("a", a_bar, sigma, shape=len(S))
    pm.Binomial("S", N, pm.math.invlogit(a[tank]), observed=S)
    idata = pm.sample(1000, tune=1000, chains=4, random_seed=13, progressbar=False)
save("m38-partial-pooling", posterior_arrays(idata, ["a_bar", "sigma", "a"]), extra={"surv": S.tolist(), "density": N.tolist()})
