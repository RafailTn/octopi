# Driftwood Isle teaching review

Foundations is a bridge course. The three books support many of its principles, while several exercises teach additional introductory statistics. Page numbers count PDF pages including front matter. **M** means Deisenroth, Faisal and Ong, *Mathematics for Machine Learning*. **R** means McElreath, *Statistical Rethinking*, second edition. **C** means Molak, *Causal Inference and Discovery in Python*. Where a row says “supplement”, the cited passage gives context and the exercise follows the course’s own definitions. The harbour stories and trial datasets are fictional.

I compared the keeper briefs, predictions, activities, readouts and conclusions with the original lessons, the [authoring guide](../../docs/AUTHORING.md) and [teaching research](../../docs/research/teaching-practice.md). The [checks](../test/foundations-review.test.mjs) cover sequence, recall, grade keys and solution functions. The optional plates ask for a decision about the observed quantity and give feedback on it. They confer no extra academic credit. This review does not certify every possible generated response or measure delayed transfer with players.

## Lessons

| ID | PDF pages | Check |
| --- | --- | --- |
| f01-randomness | M 201, 211–212 and R 49 | Independent flips leave the next chance unchanged. Long-run frequency gives no compensating force. The shells are a separate practice population. |
| f02-conditional | M 185–186, 190–191 and R 65–66 | In the lamp, 18 true flags and 49 false flags give 18/67. The recalibration thresholds of 6% and 99% apply on whole-percent dials, changing one control at a time. |
| f03-discrete | M 211–212 and R 49 | A passing score pools the binomial upper tail under independent uniform guesses. Sampling without replacement and Poisson counts are supplementary contrasts. |
| f04-continuous | M 187 and R 94 | Area in a height band is probability. An exact continuous height has zero mass. A peak alone does not establish spread. |
| f05-summaries | M 195–198 and R 59–60 | Keep individual observations visible when contrasting the mean and median. A positive log axis measures ratios. The sample SD trial explicitly requests n−1. |
| f06-sampling-variation | M 197–201 and R 461 | More pupils reduce sampling variation under the sampling model. More fish from only the shallows still target the shallows. Five casts are illustrative. |
| f07-clt | R 91–94 and M 201 | The shape applies to averages of independent waits. The plate now asks the learner to distinguish one draw from a mean of 30 before revealing the labels. Thirty is an example, never a universal threshold. |
| f08-pvalue | C 44, 68, 219 and R 29 | Supplemental randomisation test. Shuffle eight labels per group under exchangeability, holding all sixteen measurements fixed. Count differences at least as large in the stated direction. This gives no probability of guilt. |
| f09-power | R 78 and C 68 | Supplemental two-sided normal test. Holding sample size and effect fixed, raising the absolute threshold lowers both false alarms and power. |
| f10-intervals | R 29, 74, 461 | Supplemental percentile bootstrap and repeated-study coverage. Confidence describes the procedure. A narrow interval for returnees does not cure selection. |
| f11-correlation | M 196–198, 308 and C 44, 68 | Compare scatterplots before trusting a fitted line. Least squares minimises squared vertical errors. The slope alone does not identify an intervention. |
| f12-many-tests | R 29, 84 and C 68 | Supplemental multiple testing, Bonferroni and Benjamini–Hochberg. Separate the chance of any false alarm, the realised false fraction and its expectation. The Hydra asks for at least two under a different model. Copied reports fail independence. |

## Physical puzzles and exhibits

| ID | Independent check |
| --- | --- |
| noise-gremlin | F01–02. Of 16 equally likely strings remove TTTT. Four strings with three heads and one with four give 5/15. Reject the empty tray. |
| outlier | F05. Removing 24 leaves 36 across four. A replacement of 18 yields 54/5. Hint now asks for an operation. This test load does not license deleting extreme observations. |
| base-rate-basilisk | F02. The pooled share is 18/67. Impossible and empty trays receive the same guidance on the board and lamp. |
| forking-paths-hydra | F03 and F12. Under 20 independent true nulls the complement is 1 − .95²⁰ − 20 × .05 × .95¹⁹ ≈ .2642. Incomplete pin counts no longer display spurious probabilities. |
| foundations/0 | F02. The guardian has three matching white pairs versus one black pair. The exhibit distinguishes 4/20 corrupt among flags from 4/6 flagged among corrupt. |
| foundations/1 | F09–10. Expected false and true positives per thousand are 45 and 80. Conditioning on significance gives .36. The separate departure roll cannot supply missing records. |

Field prompts are indexed by boss position and first attempt within the group. These are the unrounded first-cycle keys, checked against the generator.

| Position | Attempts 0, 1, 2, 3 | Reasoning |
| --- | --- | --- |
| foundations/0 | 3/5, 4/25, 7/12, 2/5 | Complement, independent replacement, disjoint exclusions, odds to chance. |
| foundations/1 | 6, 5, 9/5, 4 | Ordered median, mean, change divided by five, quartile difference. |
| foundations/2 | 2/7, 7, 5/7, 5/7 | Flagged denominator, expected defective ships, complement, odds update. |
| foundations/3 | .4, .025, .19, .75 | Sum exact rejection probabilities, divide budget, complement with independence, observed false fraction. |

## Trial bank

Each group uses the references for its home lesson above. The validator exercises the generated keys and feedback. The history test additionally checks 512 seeds against the expectation calculated from the displayed counts.

| ID | Check |
| --- | --- |
| all-same | Two disjoint constant sequences, each with chance 2 to the power −n. |
| diluted-excess | H cannot exceed N. Divide known heads plus half the remaining flips by the total. The tolerance rejects .5 even after 1,000 flips. |
| forecast-meaning | Calibration is assessed over comparable forecasts. |
| at-least-one-six | Complement of avoiding a six on every independent roll. |
| two-hospitals | Fixed daily counts give strict thresholds 10 and 28. Compare expected days. |
| share-of-positives | True positives divided by all positives. |
| inspection-table | Each rejection rate applies within its own row. |
| second-positive | Square each likelihood conditional on status and update the prior once. Keep intermediate precision. |
| which-way-round | The starting group is spam. |
| half-positives-real | Equate true and false positive masses. |
| guess-exactly | Independent uniform guesses, binomial point mass. |
| seeds-nearly-all | Add the two disjoint upper outcomes. |
| marbles-without-replacement | Count favourable hands divided by all hands. |
| help-desk-quiet | Constant-rate Poisson model, sum zero and one call. |
| which-count | Distinguish finite depletion, independent fixed trials and event arrivals. |
| normal-between | Difference of standard normal CDF values. |
| outside-both-tails | Double the single tail for symmetric rejection limits. |
| waiting-longer | Exponential survival uses time divided by the mean. |
| tall-density | A peak at 2.5 permits unit area and does not determine variability. |
| choose-family | Beta describes the uncertain germination probability. A realised batch fraction is discrete. Middle values are favoured to exclude a uniform density. |
| typo-mean | The largest stays largest so the middle observation is unchanged. |
| sd-five | Divide squared deviations by four before taking a square root. |
| relative-score | Compare z-scores. Actual ranks would require more information. |
| log-midpoint | Equal ratios give a geometric mean. |
| mean-median-skew | The question now specifies a displaced mean and otherwise symmetric cluster. Two summaries alone cannot establish tail shape. |
