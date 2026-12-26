"""Predict the direction of confounding before comparing the two slopes."""
import numpy as np
import networkx as nx
import pandas as pd
from dowhy import CausalModel

rng = np.random.default_rng(13)
q, noise_x, noise_y = rng.normal(size=(3, 1000))
x = q + noise_x
y = 2*x + q + noise_y
data = pd.DataFrame(dict(Q=q, X=x, Y=y))
model = CausalModel(data=data, treatment="X", outcome="Y",
                    graph=nx.DiGraph([("Q", "X"), ("Q", "Y"), ("X", "Y")]))
target = model.identify_effect()
estimate = model.estimate_effect(target, method_name="backdoor.linear_regression")
print(target)
print("Truth, crude, adjusted:", 2, np.polyfit(x, y, 1)[0], estimate.value)
print(model.refute_estimate(target, estimate, method_name="placebo_treatment_refuter",
                            placebo_type="permute", num_simulations=50, random_seed=13))
# Remove Q -> Y from the assumed graph only. Can the placebo detect that error?
