from dowhy import CausalModel

# 1. model: the data plus the graph you are willing to defend
model = CausalModel(
    data=df, treatment='T', outcome='Y', graph=gml_graph)

# 2. identify: turn the graph into an estimand (here, backdoor)
estimand = model.identify_effect()

# 3. estimate: any estimator that respects the estimand
estimate = model.estimate_effect(
    identified_estimand=estimand,
    method_name='backdoor.linear_regression')

# 4. refute: try to break the result
placebo = model.refute_estimate(
    estimand=estimand,
    estimate=estimate,
    method_name='placebo_treatment_refuter')
