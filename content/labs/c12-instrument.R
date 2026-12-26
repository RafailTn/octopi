# Compare the slope from a naive regression with the joint model.
library(rethinking)
set.seed(12)
z <- rnorm(400)
u <- rnorm(length(z))
ex <- rnorm(length(z))
ey <- rnorm(length(z))
fit_instrument <- function(strength) {
  x <- strength*z + u + ex
  y <- 0.5*x + u + ey
  print(coef(lm(y ~ x)))
  # Correlated disturbances represent the shared cause u.
  fit <- ulam(alist(
    c(y,x) ~ multi_normal(c(my,mx), Rho, sigma),
    my <- ay + effect*x,
    mx <- ax + first*z,
    c(ay,ax) ~ normal(0, 1),
    c(effect,first) ~ normal(0, 1),
    Rho ~ lkj_corr(2),
    sigma ~ exponential(1)
  ), data=list(y=y, x=x, z=z), chains=4, cores=2, seed=12)
  print(precis(fit, depth=2, prob=0.95))
}
fit_instrument(1)
fit_instrument(0.1)
