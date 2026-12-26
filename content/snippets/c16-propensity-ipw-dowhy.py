# Same graph and estimand as for matching: a new estimator.
estimate = model.estimate_effect(
    identified_estimand=estimand,
    method_name='backdoor.propensity_score_weighting',
    target_units='ate',
    method_params={
        'weighting_scheme': 'ips_normalized_weight',
        'min_ps_score': 0.05,     # propensity scores are clipped
        'max_ps_score': 0.95,     # to this range (a common convention)
    },
)
print(estimate.value)
