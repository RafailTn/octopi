import numpy as np
from sklearn.linear_model import LinearRegression

# gps, hippocampus, memory: the three observed columns.
# Motivation was never measured and appears nowhere below.

# Step 1: effect of X on M
lr_mx = LinearRegression()
lr_mx.fit(X=gps.reshape(-1, 1), y=hippocampus)

# Step 2: effect of M on Y, holding X fixed
lr_ymx = LinearRegression()
lr_ymx.fit(X=np.array([gps, hippocampus]).T, y=memory)

# Step 3: multiply the two coefficients
effect = lr_mx.coef_[0] * lr_ymx.coef_[1]
