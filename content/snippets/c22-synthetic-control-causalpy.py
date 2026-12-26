import pandas as pd
import causalpy as cp

data = pd.read_csv('data/gt_social_media_data.csv',
                   index_col='date', parse_dates=True)
treatment_index = pd.to_datetime('2022-10-28')

# weights get a Dirichlet prior: each in [0, 1], summing to 1
model = cp.pymc_models.WeightedSumFitter()

# the leading 0 in the formula means: no intercept
results = cp.pymc_experiments.SyntheticControl(
    data,
    treatment_index,
    formula='twitter ~ 0 + tiktok + linkedin + instagram',
    model=model,
)
results.summary()   # donor weights and pre-period fit
results.plot()      # observed vs synthetic, gap, cumulative gap
