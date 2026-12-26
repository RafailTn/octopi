# Predict how the posterior interval changes when half the observations are removed.
library(rethinking)
set.seed(28)
x <- rnorm(160)
y <- 0.3 + 0.7*x + rnorm(length(x))
fit_sample <- function(n) {
  rows <- seq_len(n)
  fit <- ulam(alist(
    y ~ normal(mu, sigma),
    mu <- a + b*x,
    a ~ normal(0, 1),
    b ~ normal(0, 1),
    sigma ~ exponential(1)
  ), data = list(x=x[rows], y=y[rows]), chains=4, cores=2, seed=28)
  print(precis(fit, prob=0.95))
  traceplot(fit)
}
fit_sample(160)
fit_sample(80)
