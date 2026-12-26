from dowhy import CausalModel
from sklearn.linear_model import LogisticRegression
from lightgbm import LGBMRegressor

model = CausalModel(data=df,
                    treatment='took_a_course',
                    outcome='earnings',
                    common_causes=['experience'])
estimand = model.identify_effect()

estimate = model.estimate_effect(
    identified_estimand=estimand,
    method_name='backdoor.econml.dr.LinearDRLearner',
    target_units='ate',
    method_params={
        'init_params': {
            # treatment model, then outcome model
            'model_propensity': LogisticRegression(),
            'model_regression': LGBMRegressor(max_depth=5),
        },
        'fit_params': {},
    })
print(estimate.value)
