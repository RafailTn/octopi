"""Cafe robot: varying intercepts and slopes with an LKJ prior on their correlation (Statistical Rethinking m14.1).

Simulated data (seeds as in the learner's chapter notes). Two fits:
  corr:  (a_cafe, b_cafe) ~ MVNormal([a, b], S), S built from sigma_cafe and R ~ LKJ(2)
  indep: a_cafe ~ Normal(a, sigma_a), b_cafe ~ Normal(b, sigma_b)   (no correlation: pooling within each type only)
"""
import sys, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).parent))
import numpy as np, pymc as pm
from lib import save, posterior_arrays

a, b, sigma_a, sigma_b, rho = 3.5, -1.0, 1.0, 0.5, -0.7
Mu = np.array([a, b]); sig = np.array([sigma_a, sigma_b])
Sigma = np.diag(sig) @ np.array([[1, rho], [rho, 1]]) @ np.diag(sig)
N_cafes, N_visits = 20, 10
ve = np.random.default_rng(5).multivariate_normal(Mu, Sigma, size=N_cafes)
a_cafe, b_cafe = ve[:, 0], ve[:, 1]
afternoon = np.tile([0, 1], N_visits * N_cafes // 2)
cafe = np.repeat(np.arange(N_cafes), N_visits)
wait = np.random.default_rng(22).normal(a_cafe[cafe] + b_cafe[cafe] * afternoon, 0.5)

with pm.Model():
    a_bar = pm.Normal("a", 5.0, 2.0); b_bar = pm.Normal("b", -1.0, 0.5)
    chol, Rho, sigma_cafe = pm.LKJCholeskyCov("chol_cov", n=2, eta=2.0, sd_dist=pm.Exponential.dist(1.0, shape=2), compute_corr=True)
    z = pm.Normal("z", 0, 1, shape=(N_cafes, 2))
    ab = pm.Deterministic("ab_cafe", pm.math.stack([a_bar, b_bar]) + pm.math.dot(z, chol.T))
    pm.Deterministic("rho", Rho[0, 1]); pm.Deterministic("sigma_cafe", sigma_cafe)
    sigma = pm.Exponential("sigma", 1.0)
    pm.Normal("wait", ab[cafe, 0] + ab[cafe, 1] * afternoon, sigma, observed=wait)
    idata = pm.sample(1000, tune=1000, chains=4, target_accept=0.95, random_seed=867530, progressbar=False)
arrs = posterior_arrays(idata, ["a", "b", "sigma", "sigma_cafe", "rho", "ab_cafe"])
print("divergences corr:", int(idata["sample_stats"]["diverging"].values.sum()))

with pm.Model():
    a_bar = pm.Normal("a", 5.0, 2.0); b_bar = pm.Normal("b", -1.0, 0.5)
    sa = pm.Exponential("sa", 1.0); sb = pm.Exponential("sb", 1.0)
    za = pm.Normal("za", 0, 1, shape=N_cafes); zb = pm.Normal("zb", 0, 1, shape=N_cafes)
    ac = a_bar + za * sa; bc = b_bar + zb * sb
    pm.Deterministic("ab_indep", pm.math.stack([ac, bc], axis=1))
    sigma = pm.Exponential("sigma", 1.0)
    pm.Normal("wait", ac[cafe] + bc[cafe] * afternoon, sigma, observed=wait)
    idata2 = pm.sample(1000, tune=1000, chains=4, target_accept=0.95, random_seed=867531, progressbar=False)
arrs.update(posterior_arrays(idata2, ["ab_indep"]))
print("divergences indep:", int(idata2["sample_stats"]["diverging"].values.sum()))

save("m41-varying-slopes", arrs, extra={
    "truth": {"a": a, "b": b, "sigma_a": sigma_a, "sigma_b": sigma_b, "rho": rho, "sigma": 0.5},
    "a_cafe": np.round(a_cafe, 5).tolist(), "b_cafe": np.round(b_cafe, 5).tolist(),
    "cafe": cafe.tolist(), "afternoon": afternoon.tolist(), "wait": np.round(wait, 5).tolist(),
})
