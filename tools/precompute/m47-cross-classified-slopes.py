"""Chimpanzee prosocial experiment: actor and block as cross-classified clusters (Statistical Rethinking m14.2 / m14.3).

treatment = 1 + prosoc_left + 2 * condition (four treatments). Two fits, both non-centred:
  slopes: logit p = g[tid] + alpha[actor, tid] + beta[block, tid]; each cluster type has its own 4-d MVNormal(0, S) via LKJ(2)
  icpt:   logit p = g[tid] + a_actor + b_block (varying intercepts only), the simpler comparison model
"""
import sys, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).parent))
import numpy as np, pymc as pm, arviz as az
from lib import load, save, posterior_arrays

d = load("rethinking/chimpanzees")
actor = np.array(d["actor"]) - 1; block = np.array(d["block"]) - 1
tid = np.array(d["prosoc_left"]) + 2 * np.array(d["condition"])
y = np.array(d["pulled_left"])
nA, nB, nT = int(actor.max() + 1), int(block.max() + 1), 4

def waic(idata):
    ll = idata["log_likelihood"]["L"].values
    ll = ll.reshape(-1, ll.shape[-1])
    lppd = np.log(np.exp(ll).mean(axis=0)).sum(); pw = ll.var(axis=0, ddof=1).sum()
    pt = -2 * (np.log(np.exp(ll).mean(axis=0)) - ll.var(axis=0, ddof=1))
    return {"waic": float(-2 * (lppd - pw)), "p": float(pw), "pt": pt}

with pm.Model() as m_slopes:
    g = pm.Normal("g", 0, 1, shape=nT)
    cA, RhoA, sigA = pm.LKJCholeskyCov("chol_actor", n=nT, eta=2.0, sd_dist=pm.Exponential.dist(1.0, shape=nT), compute_corr=True)
    cB, RhoB, sigB = pm.LKJCholeskyCov("chol_block", n=nT, eta=2.0, sd_dist=pm.Exponential.dist(1.0, shape=nT), compute_corr=True)
    zA = pm.Normal("z_actor", 0, 1, shape=(nA, nT)); zB = pm.Normal("z_block", 0, 1, shape=(nB, nT))
    alpha = pm.Deterministic("alpha", pm.math.dot(zA, cA.T)); beta = pm.Deterministic("beta", pm.math.dot(zB, cB.T))
    pm.Deterministic("Rho_actor", RhoA); pm.Deterministic("Rho_block", RhoB)
    pm.Deterministic("sigma_actor", sigA); pm.Deterministic("sigma_block", sigB)
    p = pm.math.invlogit(g[tid] + alpha[actor, tid] + beta[block, tid])
    pm.Bernoulli("L", p, observed=y)
    id1 = pm.sample(1000, tune=1500, chains=4, target_accept=0.95, random_seed=4387510, progressbar=False, idata_kwargs={"log_likelihood": True})
div1 = int(id1["sample_stats"]["diverging"].values.sum()); print("divergences slopes:", div1)
w1 = waic(id1)

with pm.Model() as m_icpt:
    g = pm.Normal("g", 0, 1, shape=nT)
    sa = pm.Exponential("sa", 1.0); sb = pm.Exponential("sb", 1.0)
    za = pm.Normal("za", 0, 1, shape=nA); zb = pm.Normal("zb", 0, 1, shape=nB)
    a = pm.Deterministic("a_actor", za * sa); b = pm.Deterministic("b_block", zb * sb)
    p = pm.math.invlogit(g[tid] + a[actor] + b[block])
    pm.Bernoulli("L", p, observed=y)
    id2 = pm.sample(1000, tune=1500, chains=4, target_accept=0.95, random_seed=4387511, progressbar=False, idata_kwargs={"log_likelihood": True})
print("divergences icpt:", int(id2["sample_stats"]["diverging"].values.sum()))
w2 = waic(id2)
dpt = w1["pt"] - w2["pt"]; dse = float(np.sqrt(len(dpt) * dpt.var(ddof=1)))
print(w1["waic"], w2["waic"], "dse", dse)

arrs = posterior_arrays(id1, ["g", "alpha", "beta", "Rho_actor", "Rho_block", "sigma_actor", "sigma_block"])
arrs.update({"i_" + k: v for k, v in posterior_arrays(id2, ["g", "sa", "sb", "a_actor", "b_block"]).items()})
save("m47-cross-classified-slopes", arrs, extra={
    "divergences": {"slopes": div1, "icpt": int(id2["sample_stats"]["diverging"].values.sum())},
    "waic": {"slopes": w1["waic"], "icpt": w2["waic"]},
    "dwaic_se": dse,
    "pwaic": {"slopes": w1["p"], "icpt": w2["p"]},
}, keep=300, digits=3)
