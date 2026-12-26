from dowhy import CausalModel

# 1. Model: the graph carries your assumptions
model = CausalModel(
    data=df, treatment='X', outcome='Y',
    graph=gml_string)

# 2. Identify: turn the graph into an estimand
estimand = model.identify_effect()

# 3. Estimate: turn the estimand and the data into a number
estimate = model.estimate_effect(
    identified_estimand=estimand,
    method_name='backdoor.linear_regression')

# 4. Refute: try to break the estimate
placebo = model.refute_estimate(
    estimand=estimand, estimate=estimate,
    method_name='placebo_treatment_refuter')
random_cause = model.refute_estimate(
    estimand=estimand, estimate=estimate,
    method_name='random_common_cause')
subset = model.refute_estimate(
    estimand=estimand, estimate=estimate,
    method_name='data_subset_refuter', subset_fraction=0.8)
