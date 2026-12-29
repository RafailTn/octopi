# Golem Reef teaching review

Scope covers all 53 home lessons and the three borrowed appearances on Golem Reef. The page numbers below count PDF pages in McElreath, *Statistical Rethinking*, second edition, 8 December 2019 compilation. Subtract 16 for printed pages. The comparison uses the [authoring guide](../../docs/AUTHORING.md) and [teaching research](../../docs/research/teaching-practice.md), particularly prediction, guided comparison, explicit feedback and retrieval before restudy.

I checked the commission descriptions, opening and prediction substitutions, original widget tasks and both game settings against relevant passages. I ran the source widgets’ calculations at both settings. The entries distinguish model assumptions from examples used to practise a principle. Some calculations extend the text. This is a review of adaptations, not a proof of every original grading variant or an evaluation of delayed learning. The numbers below are observations from the seeded widgets and may change if their seeds or data change.

## Comparison checks

| Appearance | PDF pages | Check and boundary |
| --- | --- | --- |
| m01-golems | 21–23 | Two simulated firing mechanisms yield almost the same mean. Similar predictions alone cannot identify the mechanism. |
| m02-forking-data | 37–40 | Three and nine surviving paths for one and three blue marbles. These are counts of ordered paths with replacement. |
| m03-globe | 44–49 | The first water hit and six hits in nine tosses assume independent uniform landings. Targeting the water would change the experiment. |
| m04-grid | 56–57 | The maximum relative discrepancy falls between the five- and fifty-point grids. The observations stay fixed. |
| m05-quap | 58–60 | The comparison uses the exact beta posterior. The normal approximation can put mass beyond the support even when its mode agrees. |
| m06-intervals | 71–73 | Three water hits in three tosses yield unequal widths at the same mass for equal-tail and highest-density intervals. |
| m07-loss | 74–77 | Same posterior, median under absolute loss and mean under quadratic loss. Separate wind example uses the quantile implied by asymmetric linear costs. |
| m08-ppc | 81–84, fig. 3.7 | Each replica draws one chance for the whole watch. Compare water hits with switches. The fitted tally can look ordinary while order deserves investigation. A tail fraction does not assign probability to the model. |
| m09-why-normal | 90–94 | Compare standardised sums and products. Large multiplicative factors need not produce a normal distribution on the original scale. |
| m10-gaussian-model | 97–102 | The slider changes the prior SD for the population mean. Simulated individuals also include observation scatter. |
| m11-linear-regression | 117–126 | Ten then 352 adults. The displayed interval is for conditional mean height, narrower than a corresponding individual prediction interval. |
| m12-splines | 134–138 | Seven knot heights drive a piecewise linear temperature curve. The later cubic basis and the earlier adult-height regression are separate examples. |
| m13-spurious | 148–156 | Removing the age trend changes the marriage slope. Residualisation alone does not establish a causal graph. |
| m18-counterfactual-plots | 154–164 | Set age at marriage to two standardised values. The equations propagate changes through assumed paths. These are conditional simulations of interventions. |
| m14-masked | 164–172 | Compare single-predictor and joint fits for primate milk. Conditional slopes can emerge once the other measurement is held fixed. |
| m15-categorical | 173–178 | Exchanging a baseline preserves fitted means. Independent priors of seemingly comparable size under different coding can imply unequal prior spreads. |
| m16-multicollinearity | 183–189 | More measurement separation narrows individual slope uncertainty while the sum was already relatively precise. |
| m17-post-treatment | 191–196 | Within either trial compare the two estimates at fixed protection. Across trials the strength of the treatment itself changes. |
| c08-chains-forks-colliders | 181–182, 196–200 | Linked. Selection by the sum of two independent proposal scores produces a negative sample correlation in the selected group. |
| c09-d-separation | 205–206 | Linked. Conditioning on A blocks the chain. Adding D opens the second path through its collider parent B. |
| c10-backdoor | 205–209 | Linked. Adjusting for Z blocks the common-cause path and leaves the mediator route open. Timing alone does not identify a sufficient set. |
| m20-overfitting | 214–221 | Compare the degree-four fit with seven deletion fits. They demonstrate sensitivity to one species. A separate predictive error check is needed to choose a model. |
| m21-entropy | 225–233 | The curve averages log probabilities over both rainy and dry days with the given frequencies. Its highest score is attained at the true frequency. |
| m22-regularising | 234–237 | A narrow normal prior pulls all four slopes toward zero. It can harm out-of-sample performance when the model loses signal. |
| m23-waic | 240–249 | Compare paired pointwise differences. Reading two marginal score uncertainties independently would lose covariance. WAIC estimates predictive performance without physically withholding observations. |
| m24-prediction-vs-causation | 249–255, 191–196 | The forecasting and treatment rankings can differ. The coefficient needs a defensible causal adjustment strategy. |
| m25-interactions | 259–270 | Both fits have separate intercepts and the same number of posterior draws. Only the second permits slopes to differ. |
| m26-continuous-interactions | 273–279 | At each shade level the plot varies water. The slope across water levels is smaller in high shade here. |
| m27-metropolis | 286–291 | The bars show time shares after two journey lengths. Rejected proposals contribute repeated positions to the tally. |
| m28-hmc | 293–299 | Five and 34 leapfrog steps produce different displacements. Longer paths can double back. A displacement is not an independence test. |
| m29-diagnostics | 309–318 | Four short and long traces stay in separate modes. Stable-looking individual chains cannot establish mixing or relative mode mass. |
| m30-maxent-links | 324–330 | Ten labelled pebbles can split evenly across five buckets in 113,400 ways. The counting argument uses equally likely allocations. |
| m31-logistic | 349–356 | The same fitted log odds become bounded probabilities. A one-unit change in log odds gives different absolute risk changes at different baselines. |
| m32-aggregated-binomial | 364–369 | Changing department weights changes a marginal rate while leaving each department’s rates fixed. Trial counts remain essential. |
| m33-poisson | 369–382 | Plot axes change the appearance of the fitted population relationship. In the separate monastery example the log exposure is an offset with coefficient one. |
| m34-multinomial-survival | 383–388 | Changing the pivot reverses a coefficient’s sign while leaving career probabilities intact. |
| m54-censored-survival | 390–393 | Dropping waits that outlast the observation window favours shorter waits. Extending the window reduces this distortion in the simulation. |
| m35-overdispersion | 397–403 | Lower concentration increases beta-binomial spread while holding the mean count at eight. |
| m36-zero-inflation | 404–407 | Hold active-day rate fixed and increase the silent-day probability. The resulting zero fraction increases without identifying the source of each zero. |
| m37-ordered | 408–417 | Moving the latent score changes category mass while preserving the ordered support. No equal spacing of observed ratings is required. |
| m51-ordered-predictors | 419–424 | Increasing symmetric Dirichlet concentration reduces the typical largest step. This is a prior comparison. |
| m38-partial-pooling | 434–445 | The animated path joins raw proportions to fitted estimates. Intermediate positions illustrate shrinkage, not independent observations. |
| m39-funnel | 451–455 | Re-expressing the same draws removes scale dependence from the sampling coordinates. Actual sampling still requires diagnostic checks. |
| m40-new-clusters | 456–461 | One new actor effect per posterior draw yields a wider probability interval here than a fitted actor’s interval. |
| m41-varying-slopes | 467–474 | Change the correlation between the intercept and the slope. At zero correlation the morning reading no longer updates the contrast in this Gaussian model. |
| m47-cross-classified-slopes | 477–483 | Each point is an actor, with two treatment shares. Comparing different treatment pairs cannot by itself measure block variation. |
| m44-social-relations | 491–495 | Simulated gifts replace the book’s household data. Both settings hold dyad spread fixed and household effects at zero, isolating correlation between directions. |
| m45-gaussian-processes | 498–505 | A faster covariance decay gives more turns in these seeded prior functions. Distance is a covariance input, not a causal explanation. |
| m52-phylogenetic-gp | 507–513 | Increasing tree weight changes the slope interval. Including the true zero in this simulation does not establish that one covariance function suits every tree. |
| m42-measurement-missing | 519–527 | The two views show a fitted correction and its relation to measurement uncertainty. A latent value remains an estimate. |
| m53-imputing-missing | 533–543 | The display compares slope intervals from the complete-case and two imputation fits. It does not show the actual missing values. |
| m48-discrete-absences | 545–549 | The meadow adaptation uses bee counts in place of birdsong, and an unobserved orchid in place of a cat. Two and five visits change posterior odds without directly detecting the orchid. |
| m46-mechanistic | 569–576 | Joint changes to predator and prey rates improve the chosen fit. The same cycle could be compatible with other rates. |
| m49-hidden-minds | 559–564 | Changing a mixture weight reproduces the majority-colour share approximately. This does not reveal the strategy of a particular child. |
| m50-nut-cracking | 565–568 | The two curves use the same growth mechanism. A negative signed gap means the likelihood beats the prior-informed reference fit. It does not establish a unique mechanism. |
| m43-science-selection | 181–182, 581–583 | The two-group publication exercise extends the book’s discussion of incentives. With the effect fixed, increasing group size increases power and reduces exaggeration among significant estimates here. |

## Other instruments

The eight optional exhibits contrast a logged gap with finite replicas, a mean curve with its noise band, a mediator with a controlled value, held-out households with held-out villages, single with multiple chains, bounded with unbounded counts, four with four hundred trials, and hits with missed storms. In the mediator sketch the outgoing path remains when evacuation is fixed. The shrinkage calculation uses an illustrative beta prior and binomial sampling, distinct from the varying-intercept model of the tadpole chapter. The alarm shelf omits both quiet outcomes.

The guardian finals use conditional Bernoulli sampling with a shared chance, a change of regression scale, a population covariance calculation, a slope difference, a long-run effective sample size, a log-odds change, a normal observation with known sampling variance and an exponential survival likelihood. Independent recalculations are in [the review tests](../test/review-modelling.test.mjs).

The Phantom’s density transformation extends the globe example using a bounded log-uniform prior. The Ogre uses total variance for mixed Poisson counts. The Djinn uses the asymptotic autocorrelation sum for a stationary chain’s mean. This calculation does not diagnose divergent Hamiltonian trajectories. The Kraken uses products of probabilities for independent unseen outcomes and the equivalent sum of log scores. A sum of probabilities has no joint log score here.

The old light and tide gauge fieldwork use simulated observations. The light needs a common weather process and conditional independence across nights. The gauge compares root mean squared errors on fresh observations. A finite sample can favour either fit. The [fieldwork checks](teaching-review.md) document both corrections.

The original prediction, guided task, named concept, worked example, practice, transfer and recall stay in the course. The extra plates replay completed records only. Neither manipulating an exhibit nor reading a witness creates a second assessment.
