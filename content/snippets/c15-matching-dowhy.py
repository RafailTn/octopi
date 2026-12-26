from dowhy import CausalModel

# age -> took_a_course, age -> earnings, took_a_course -> earnings
model = CausalModel(
    data=earnings_data,
    treatment='took_a_course',
    outcome='earnings',
    graph=gml_string,
)
estimand = model.identify_effect()        # backdoor: adjust for age

estimate = model.estimate_effect(
    identified_estimand=estimand,
    method_name='backdoor.distance_matching',
    target_units='ate',                   # or 'att', 'atc'
    method_params={'distance_metric': 'minkowski', 'p': 2},
)
print(estimate.value)
