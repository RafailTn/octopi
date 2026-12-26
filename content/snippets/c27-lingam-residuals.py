import numpy as np

rng = np.random.default_rng(27)
N = 1000

# Same linear mechanism, two kinds of noise. X causes Y in both.
x_gauss = rng.normal(0, 1, N)
y_gauss = x_gauss + 0.5 * rng.normal(0, 1, N)

x_unif = rng.uniform(-1, 1, N)
y_unif = x_unif + 0.5 * rng.uniform(-1, 1, N)


def residuals(cause, effect):
    """Residuals of a straight-line fit of `effect` on `cause`."""
    slope, intercept = np.polyfit(cause, effect, 1)
    return effect - (intercept + slope * cause)


res_xy = residuals(x_unif, y_unif)   # true direction: against x
res_yx = residuals(y_unif, x_unif)   # reversed: against y

# Both are uncorrelated with their predictor (least squares
# guarantees it), but only res_xy is independent of it.
print(np.corrcoef(x_unif, res_xy)[0, 1])
print(np.corrcoef(y_unif, res_yx)[0, 1])
