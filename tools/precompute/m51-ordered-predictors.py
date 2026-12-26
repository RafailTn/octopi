"""Trolley ratings with education as an ordered predictor (Statistical Rethinking m12.6 / m12.7).

mono: phi = bE * sum(delta[0:E]) + bA*action + bI*intention + bC*contact, delta ~ Dirichlet(2, ..., 2) over 7 steps
lin:  phi = bE * edu_norm + ...  (education scored 0 to 1, equal steps), the comparison model
Cutpoints ~ Normal(0, 1.5) (ordered), slopes ~ Normal(0, 1).
"""
import sys, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).parent))
import numpy as np, pymc as pm
from lib import load, save, posterior_arrays

LEVELS = ["Elementary School", "Middle School", "Some High School", "High School Graduate",
          "Some College", "Bachelor's Degree", "Master's Degree", "Graduate Degree"]
d = load("rethinking/Trolley")
R = np.array(d["response"]) - 1
A, I, C = (np.array(d[k]) for k in ("action", "intention", "contact"))
E = np.array([LEVELS.index(e) for e in d["edu"]])           # 0..7
step_mask = (np.arange(7)[None, :] < E[:, None]).astype(float)  # row i: 1 for steps below level E_i
init_k = np.linspace(-2, 2, 6)

def fit(mono, seed):
    with pm.Model():
        kappa = pm.Normal("kappa", 0, 1.5, shape=6, transform=pm.distributions.transforms.ordered, initval=init_k)
        bA, bI, bC, bE = (pm.Normal(n, 0, 1) for n in ("bA", "bI", "bC", "bE"))
        if mono:
            delta = pm.Dirichlet("delta", a=np.full(7, 2.0))
            edu = pm.math.dot(step_mask, delta)
        else:
            edu = E / 7.0
        phi = bE * edu + bA * A + bI * I + bC * C
        pm.OrderedLogistic("R", eta=phi, cutpoints=kappa, observed=R)
        return pm.sample(1000, tune=1000, chains=4, random_seed=seed, progressbar=False)

mono = fit(True, 1805)
lin = fit(False, 1806)
pm_ = posterior_arrays(mono, ["bE", "bA", "bI", "bC", "delta", "kappa"])
pl = posterior_arrays(lin, ["bE"])
counts = np.bincount(E, minlength=8).tolist()
save("m51-ordered-predictors", {**pm_, "bE_lin": pl["bE"]}, extra={"levels": LEVELS, "counts": counts})
