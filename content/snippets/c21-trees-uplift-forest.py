from econml.dml import CausalForestDML
from lightgbm import LGBMRegressor, LGBMClassifier

cf = CausalForestDML(
    model_y=LGBMRegressor(n_estimators=50, max_depth=10),
    model_t=LGBMClassifier(n_estimators=50, max_depth=10),
    discrete_treatment=True,
    cv=4,              # cross-fitting folds, nuisance models
    n_estimators=500,  # number of causal trees to average
    honest=True,       # split on one half, estimate on the other
)
cf.fit(Y=spend_train, T=email_train, X=features_train)

# one predicted effect per customer
uplift_pred = cf.effect(features_test)
