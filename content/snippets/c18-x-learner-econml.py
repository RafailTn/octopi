from lightgbm import LGBMRegressor
from sklearn.linear_model import LogisticRegression

def tree():
    return LGBMRegressor(n_estimators=50, max_depth=10)

estimate = model.estimate_effect(
    identified_estimand=estimand,
    method_name='backdoor.econml.metalearners.XLearner',
    target_units='ate',
    method_params={
        'init_params': {
            # first stage: outcome models of the two arms
            # (mu_0, mu_1)
            'models': [tree(), tree()],
            # second stage: models of the imputed effects
            # (tau_0, tau_1; the book writes nu_0, nu_1)
            'cate_models': [tree(), tree()],
            # the weights that blend the second-stage models
            'propensity_model': LogisticRegression(),
        },
        'fit_params': {},
    })

effect_pred = model.causal_estimator.effect(X_new)
