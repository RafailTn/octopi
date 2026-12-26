from dowhy import CausalModel
from lightgbm import LGBMRegressor

model = CausalModel(
    data=earnings_train,
    treatment='took_a_course',
    outcome='earnings',
    effect_modifiers='python_proficiency',
    graph=gml_string,
)
estimand = model.identify_effect()

# S-learner: one model, treatment is one of its features
s_estimate = model.estimate_effect(
    identified_estimand=estimand,
    method_name='backdoor.econml.metalearners.SLearner',
    target_units='ate',
    method_params={
        'init_params': {
            'overall_model':
                LGBMRegressor(n_estimators=500, max_depth=10),
        },
        'fit_params': {},
    })

# T-learner: two models, one per treatment arm
t_estimate = model.estimate_effect(
    identified_estimand=estimand,
    method_name='backdoor.econml.metalearners.TLearner',
    target_units='ate',
    method_params={
        'init_params': {
            'models': [
                LGBMRegressor(n_estimators=200, max_depth=10),
                LGBMRegressor(n_estimators=200, max_depth=10),
            ],
        },
        'fit_params': {},
    })

# estimated effect for each new unit (no treatment column needed)
X_new = earnings_test.drop(columns=['true_effect', 'took_a_course'])
effect_pred = model.causal_estimator.effect(X_new)
