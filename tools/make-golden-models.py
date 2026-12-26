"""Reference values for the model-fitting, Bayesian and DAG parts of the engine.
Run:  pixi run python tools/make-golden-models.py
"""
import json, pathlib, itertools, warnings
import numpy as np
import networkx as nx
import statsmodels.api as sm
import arviz as az
from scipy import stats

warnings.filterwarnings("ignore")
rng = np.random.default_rng(42)
out = {}

n = 120
x1 = rng.normal(size=n); x2 = rng.normal(size=n) + 0.5 * x1
y = 1.5 + 0.8 * x1 - 0.4 * x2 + rng.normal(scale=0.7, size=n)
X = sm.add_constant(np.column_stack([x1, x2]))
m = sm.OLS(y, X).fit()
out["ols"] = {"x1": x1.tolist(), "x2": x2.tolist(), "y": y.tolist(), "beta": m.params.tolist(), "se": m.bse.tolist(), "sigma": float(np.sqrt(m.scale)), "r2": float(m.rsquared)}

p = 1 / (1 + np.exp(-(-0.3 + 1.1 * x1 - 0.7 * x2)))
yb = rng.binomial(1, p)
mb = sm.GLM(yb, X, family=sm.families.Binomial()).fit()
out["logit"] = {"y": yb.tolist(), "beta": mb.params.tolist(), "se": mb.bse.tolist(), "llf": float(mb.llf)}

trials = rng.integers(5, 30, size=n)
yk = rng.binomial(trials, p)
mk = sm.GLM(np.column_stack([yk, trials - yk]), X, family=sm.families.Binomial()).fit()
out["binom"] = {"y": yk.tolist(), "trials": trials.tolist(), "beta": mk.params.tolist(), "se": mk.bse.tolist()}

expo = rng.uniform(0.5, 3, size=n)
yp = rng.poisson(expo * np.exp(0.4 + 0.5 * x1 - 0.3 * x2))
mp = sm.GLM(yp, X, family=sm.families.Poisson(), offset=np.log(expo)).fit()
out["poisson"] = {"y": yp.tolist(), "offset": np.log(expo).tolist(), "beta": mp.params.tolist(), "se": mp.bse.tolist(), "llf": float(mp.llf)}

# WAIC and LOO from a log-likelihood matrix
S, N = 800, 40
mu = rng.normal(0.2, 0.15, size=S); sg = np.abs(rng.normal(1.0, 0.08, size=S))
obs = rng.normal(0.2, 1.0, size=N)
ll = stats.norm.logpdf(obs[None, :], mu[:, None], sg[:, None])
idata = az.from_dict({"posterior": {"mu": mu[None, :]}, "log_likelihood": {"y": ll[None, :, :]}})
l = az.loo(idata)
# WAIC by its definition (arviz 1.x no longer ships az.waic): lppd minus the summed pointwise variance
from scipy.special import logsumexp
lppd_i = logsumexp(ll, axis=0) - np.log(S); pw_i = ll.var(axis=0, ddof=1)
elpd_i = lppd_i - pw_i
out["waic"] = {"ll": ll.tolist(), "waic": float(-2 * elpd_i.sum()), "p_waic": float(pw_i.sum()), "se": float(np.sqrt(N * np.var(-2 * elpd_i, ddof=1))), "looic": float(-2 * l.elpd)}

# d-separation on random DAGs against networkx
cases = []
names = list("ABCDEF")
for trial in range(60):
    k = int(rng.integers(4, 7)); nodes = names[:k]
    edges = [(nodes[i], nodes[j]) for i in range(k) for j in range(i + 1, k) if rng.uniform() < 0.4]
    g = nx.DiGraph(); g.add_nodes_from(nodes); g.add_edges_from(edges)
    qs = []
    for _ in range(12):
        a, b = rng.choice(k, size=2, replace=False)
        rest = [nodes[i] for i in range(k) if i not in (a, b)]
        z = [v for v in rest if rng.uniform() < 0.35]
        qs.append({"x": nodes[a], "y": nodes[b], "z": z, "sep": bool(nx.is_d_separator(g, {nodes[a]}, {nodes[b]}, set(z)))})
    cases.append({"nodes": nodes, "edges": [list(e) for e in edges], "queries": qs})
out["dsep"] = cases

pathlib.Path("test/golden/models.json").write_text(json.dumps(out))
print("wrote test/golden/models.json")
