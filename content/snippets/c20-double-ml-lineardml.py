from econml.dml import LinearDML
from lightgbm import LGBMRegressor

# Two nuisance models, fitted with cross-fitting.
dml = LinearDML(
    model_y=LGBMRegressor(n_estimators=50, max_depth=10),
    model_t=LGBMRegressor(n_estimators=50, max_depth=10),
    discrete_treatment=False,  # hours of training is a dose
    cv=4,                      # number of cross-fitting folds
)
dml.fit(Y=earnings, T=hours, X=None, W=confounders)

theta = dml.ate()                     # effect of one more hour
lo, hi = dml.ate_interval(alpha=0.05)
