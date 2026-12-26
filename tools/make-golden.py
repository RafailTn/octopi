"""Reference values for the JavaScript engine, from scipy/statsmodels.
Run:  pixi run python tools/make-golden.py
"""
import json, pathlib
import numpy as np
from scipy import stats, special
from statsmodels.stats.multitest import multipletests

out = {}
xs = [-3.5, -1.2, -0.3, 0.0, 0.7, 1.96, 4.2]
out["pnorm"] = [[x, float(stats.norm.cdf(x))] for x in xs + [-8.0, 8.0]]
out["qnorm"] = [[p, float(stats.norm.ppf(p))] for p in [1e-9, 1e-4, 0.01, 0.2, 0.5, 0.8, 0.975, 0.9999]]
out["lgamma"] = [[x, float(special.gammaln(x))] for x in [0.1, 0.5, 1.0, 2.5, 10.0, 100.5, 1234.0]]
out["ibeta"] = [[x, a, b, float(special.betainc(a, b, x))] for (x, a, b) in
                [(0.1, 2, 3), (0.5, 0.5, 0.5), (0.9, 10, 2), (0.3, 50, 100), (0.02, 1, 30), (0.7, 7.5, 3.25)]]
out["igamma"] = [[a, x, float(special.gammainc(a, x))] for (a, x) in [(0.5, 0.2), (2, 3), (10, 5), (10, 20), (100, 90), (3.3, 0.01)]]

def cont(name, d, pts, qs=(0.025, 0.3, 0.5, 0.9, 0.999)):
    out[name] = {"pdf": [[x, float(d.pdf(x))] for x in pts], "cdf": [[x, float(d.cdf(x))] for x in pts],
                 "q": [[p, float(d.ppf(p))] for p in qs], "mean": float(d.mean()), "var": float(d.var())}
def disc(name, d, pts, qs=(0.025, 0.3, 0.5, 0.9, 0.999)):
    out[name] = {"pdf": [[k, float(d.pmf(k))] for k in pts], "cdf": [[k, float(d.cdf(k))] for k in pts],
                 "q": [[p, float(d.ppf(p))] for p in qs], "mean": float(d.mean()), "var": float(d.var())}

cont("normal(1.5,2)", stats.norm(1.5, 2), [-4, 0, 1.5, 3, 9])
cont("studentT(3)", stats.t(3), [-5, -1, 0, 0.5, 2.5, 12])
cont("studentT(30,1,2)", stats.t(30, 1, 2), [-5, -1, 0, 0.5, 2.5, 12])
cont("gamma(2.5,1.5)", stats.gamma(2.5, scale=1 / 1.5), [0.01, 0.5, 1, 3, 8])
cont("gamma(0.5,2)", stats.gamma(0.5, scale=1 / 2), [0.01, 0.5, 1, 3])
cont("beta(2,5)", stats.beta(2, 5), [0.01, 0.2, 0.5, 0.9])
cont("beta(0.5,0.5)", stats.beta(0.5, 0.5), [0.01, 0.2, 0.5, 0.9])
cont("beta(40,7)", stats.beta(40, 7), [0.5, 0.8, 0.85, 0.95])
cont("exponential(0.7)", stats.expon(scale=1 / 0.7), [0, 0.5, 2, 9])
disc("binomial(20,0.3)", stats.binom(20, 0.3), [0, 3, 6, 12, 20])
disc("binomial(400,0.02)", stats.binom(400, 0.02), [0, 3, 8, 20])
disc("poisson(4.2)", stats.poisson(4.2), [0, 2, 4, 9, 20])
disc("poisson(60)", stats.poisson(60), [30, 55, 60, 80])
# scipy hypergeom(M=N total, n=K successes, N=n draws)
disc("hypergeometric(410,27,3)", stats.hypergeom(410, 27, 3), [0, 1, 2, 3])
disc("hypergeometric(50,20,12)", stats.hypergeom(50, 20, 12), [0, 3, 5, 8, 12])
disc("betaBinomial(12,2,3)", stats.betabinom(12, 2, 3), [0, 2, 5, 9, 12])
# nbinom(n=phi, p=phi/(phi+mu))
disc("negBinomial(5,2)", stats.nbinom(2, 2 / (2 + 5)), [0, 1, 5, 12, 30])

tabs = [[[3, 0], [24, 383]], [[7, 0], [200, 203]], [[1, 2], [30, 377]], [[8, 2], [1, 5]], [[10, 10], [10, 10]], [[0, 5], [5, 0]], [[12, 5], [29, 2]]]
out["fisher"] = [{"table": t, **{alt: float(stats.fisher_exact(t, alternative=alt)[1]) for alt in ("greater", "less", "two-sided")}} for t in tabs]

rng = np.random.default_rng(7)
ps = [list(map(float, rng.uniform(size=40) ** 2)), [0.001, 0.008, 0.039, 0.041, 0.042, 0.06, 0.074, 0.205, 0.212, 0.216, 0.222, 0.251, 0.269, 0.275, 0.34, 0.341, 0.384, 0.569, 0.594, 0.696, 0.762, 0.94, 0.942, 0.975, 0.986], [0.5], [0.03, 0.03, 0.03]]
out["bh"] = [{"p": p, "q": list(map(float, multipletests(p, method="fdr_bh")[1])), "holm": list(map(float, multipletests(p, method="holm")[1]))} for p in ps]

x = rng.normal(0.4, 1.3, 17); y = rng.normal(0, 0.9, 23)
tt = stats.ttest_ind(x, y, equal_var=False)
ci = stats.t.interval(0.95, len(x) - 1, loc=x.mean(), scale=stats.sem(x))
out["welch"] = {"x": x.tolist(), "y": y.tolist(), "t": float(tt.statistic), "p": float(tt.pvalue), "df": float(tt.df), "ci": [float(ci[0]), float(ci[1])],
                "quantiles": [[p, float(np.quantile(x, p))] for p in (0.1, 0.25, 0.5, 0.93)], "sd": float(x.std(ddof=1)),
                "pearson": float(stats.pearsonr(x, y[:17])[0]), "spearman": float(stats.spearmanr(x, y[:17])[0])}

pathlib.Path("test/golden/core.json").write_text(json.dumps(out))
print("wrote test/golden/core.json", len(out), "groups")
