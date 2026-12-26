# Optional textbook labs

The lessons run offline without these packages. Run the scripts from the repository root. Each generates its own data. Make a prediction before running, change one assumption, then explain the difference.

## Python

Use a separate Python 3.12 environment. The project’s default environment has newer pandas and NetworkX APIs than DoWhy 0.12 expects. The pins below keep the exercise compatible without changing the app.

```sh
python3.12 -m venv /tmp/octopi-labs
/tmp/octopi-labs/bin/python -m pip install 'dowhy==0.12' 'networkx==3.3' 'pandas==2.3.3' 'econml==0.17.1' 'causal-learn==0.1.4.8'
/tmp/octopi-labs/bin/python content/labs/c13-dowhy.py
/tmp/octopi-labs/bin/python content/labs/c20-coverage.py --runs 100
/tmp/octopi-labs/bin/python content/labs/c26-benchmark.py
```

- **c13, Molak 7.** Predict whether confounding inflates or depresses the crude slope. Compare it with the adjusted slope and the known effect. Delete only the Q to Y edge from the assumed graph and repeat. A near-zero placebo result can coexist with a biased estimate. DoWhy 0.12 may print a pandas deprecation warning about positional indexing.
- **c20, Molak 10.** Both nuisance models tune ridge penalties. Predict whether a penalty can rescue a missing squared term. Compare the fraction of intervals containing the known slope across independent samples. Increase the number of runs to reduce Monte Carlo error. What does cross-fitting leave unresolved?
- **c26, Molak 13.** Draw the data-generating graph first. Compare PC and GES on the same rows, then compare PC with and without a time constraint. The extra and missed counts ignore direction. Inspect arrows separately. Reduce the sample size and explain why a correct constraint may change nothing.

## R

Use R with the rethinking package and its working Stan toolchain. Run in an R session if you want to inspect the trace plots interactively.

```r
source("content/labs/m28-hmc.R")
source("content/labs/c12-instrument.R")
```

- **m28, Statistical Rethinking §9.4.** Compare the two slope intervals. Check trace mixing, effective sample sizes, divergences and R-hat before interpreting uncertainty. Smaller samples usually give wider intervals, with sampling variation.
- **c12, Statistical Rethinking §14.3.** Draw the arrows from the common cause into exposure and outcome. The joint model represents this dependence through correlated errors. Compare the naive slope with the posterior for the structural effect. Weaken the first stage, then change the slope prior and check sensitivity. A correlated error model alone cannot validate exclusion.
