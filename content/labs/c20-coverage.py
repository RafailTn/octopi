"""How often do nominal 95% intervals cover the known slope?"""
import argparse
import numpy as np
from econml.dml import LinearDML
from sklearn.linear_model import RidgeCV
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import PolynomialFeatures


def trial(seed, degree):
    rng = np.random.default_rng(seed)
    q, u, v = rng.normal(size=(3, 500))
    hours = 5 + q**2 + u
    earnings = 2*hours + q**2 + v

    # EconML uses its cross-fitting splits to select the ridge penalty.
    def learner():
        return make_pipeline(PolynomialFeatures(degree, include_bias=False),
                             RidgeCV(alphas=[0.01, 1., 10.]))

    fit = LinearDML(model_y=learner(), model_t=learner(), cv=2, random_state=seed)
    fit.fit(earnings, hours, W=q[:, None])
    lo, hi = fit.ate_interval(alpha=0.05)
    return fit.ate(), lo <= 2 <= hi


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--runs", type=int, default=100)
    args = parser.parse_args()
    if args.runs < 1:
        parser.error("Use a positive number of runs")
    for degree in (1, 2):
        estimates, hits = zip(*(trial(i, degree) for i in range(args.runs)))
        print("Degree", degree, "mean slope", np.mean(estimates),
              "coverage", np.mean(hits), "over", args.runs, "samples")
