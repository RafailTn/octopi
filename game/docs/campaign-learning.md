# The commission comparisons

The [commission ledger](campaign-commission-ledger.md) lists 151 appearances. Lantern Point has five instruments and [Saltstone](saltstone-learning.md) has three. The [remaining 143](../lib/campaign-plates.js) cover 132 home lessons and 11 visiting records. Each entry names a step, a local action, two settings and an interpretation. A visiting record uses its original lesson, data and completion. Its local setting and testimony belong to the district where the player opens it.

## When the comparison appears

The first encounter keeps the prediction, guided investigation, explanation, worked examples, fading, transfer and free recall of the original lesson. The extra controls on the desk operate the existing widgets. They never submit a response. After recall the player can try the comparison on the finish page or reopen it in the Journal. Some second settings reproduce a worked solution, so these controls belong only on completed records. A comparison is voluntary and earns no grade, ink or review credit.

On opening, the keeper checks the district's own guardian result and the related resident story separately. A passed checkpoint adds its institutional entry. Completed resident work adds its consequences. Neither source can substitute for the other. The practice data do not establish that a historical event happened. For example, the same beetle counts can lead to different forecasts under different models, but none could identify who signed a ship's order.

The [authoring guide](../../docs/AUTHORING.md) and [teaching research](../../docs/research/teaching-practice.md) inform the sequence. A directed comparison gives the learner an explicit variable to change, then a short explanation. The widget remains free to manipulate. Closing it disposes of the figure and the temporary settings. Reopening starts the comparison again.

## Wrecklight checks

| Record | Fixed assumptions and manipulation | Counterexample to keep visible |
| --- | --- | --- |
| F09 · night-watch bells | Two-sided normal test, effect 0.5 and sample size 20 in both positions. Tighten the critical value from approximately 1.96 to 2.58. Inspect each bell for its denominator. | Fewer false bells under the null can coincide with more misses under a particular alternative. Neither error rate identifies a caller. |
| F10 · survey reel | Start with one survey, then reveal 100 seeded 95% t intervals for normal nitrate measurements with mean 10 mg/L, SD 3 and sample size 20. The bootstrap exercise stays separate. | A fixed interval covers or misses the fixed mean. A precise estimate from returnees can still exclude an entire class of voyages. |
| F11 · botanist’s ruler | Move along the fitted line of set A up to the largest observed light exposure. Dragging beyond it triggers a warning. Compare the influential point in C and the curved pattern in B using the original selector. | Similar correlations can come from different patterns. Even a strong slope in range does not establish a cause. |
| F12 · alarm docket | One or twenty independent true-null tests at 5% give a family risk of 5% or about 64%. Separately compare the seeded 1,000-test mixtures with 0% and 15% real effects. | The share false among calls differs from the chance of any false alarm. Nine copies of a report supply no additional independent tests. The Postman must have found the dispatch before the practice copies are associated with the Widow. |

## Other islands and borrowed records

- The Lattice tests a change in measurement against a change in the thing measured. In MM02 swap the order of the two matrices while fixing the beam. In MM06 change both the basis and the coordinates so the image stays at (1, 2). A hidden projection component need not be zero. In borrowed F02 hold lamp prevalence steady and switch from 20 corrupt manuscripts among 1,000 to 18 among 67 flags. Varying prevalence is a different operation.
- Golem Reef makes the chosen comparison explicit. M07 contrasts absolute and squared losses on the same globe grid. A second pair uses the source wind forecast with equal costs or a threefold cost per unit underestimated. The latter targets the 75th percentile. No tide costs are supplied. M15 relabels a baseline with fitted means fixed, separately from changing priors. M17 compares the two fungus lanes at a fixed protection level. M33 labels a day's exposure and a week's exposure before comparing rates.
- Arrowhead distinguishes an identification claim from a calculation. C08 opens chain, fork and collider diagrams. Selected records can induce association across an otherwise closed path. C13 orders model, identification, estimation and refutation. A successful placebo check cannot rule out every source of bias. A good fit alone never recovers the unobserved historical intervention.

## Source review

The [independent adaptation review](teaching-review.md) lists each island’s records and puzzle checks. The references below describe the earlier spot checks.

Run the following to inspect each placement's home source notes, exact step and widget, raw input positions, interpretation and story. The report reads the canonical lesson files at run time, so visiting records cite the same sources as their home versions.

```sh
node game/tools/study-sources.mjs > /tmp/octopi-study-sources.tsv
```

The [existing lesson audit](../../docs/lesson-audit.md) and [district review](district-review.md) cover the underlying curriculum. The following are targeted checks against local editions, with PDF page numbers including front matter. The introductory Foundations exercises retain their own statistics references. The book checks sample the interpretations and assumptions. They do not constitute a fresh line-by-line audit of every assessment.

- Deisenroth, Faisal and Ong, *Mathematics for Machine Learning*, 11 December 2019 draft. Projection (88), eigenvalues (112–113), SVD (125–131), Lagrangian (240–241), EM (373) and soft margins (385–386). Keep the course's caution about stationary points. Repeated fitting alone cannot certify a global maximum.
- McElreath, *Statistical Rethinking*, second edition. Posterior predictive averaging (81–82), multicollinearity (183, 189), overfitting (240, 255), censoring (390, 393), partial pooling and divergences (443, 449–450), Gaussian processes (507–508) and missingness (531, 544). A simulated replica checks the model against a chosen discrepancy. Agreement on that statistic can hide a failure elsewhere.
- Molak, *Causal Inference and Discovery in Python*, 2023. Outcomes (58), equivalence (111), front-door (138, 145), backdoor (169, 208), positivity (184, 187), SUTVA (191), doubly robust estimation (242, 245), TMLE (252, 254), cross-fitting (256, 260), LiNGAM (382) and acyclicity (387). The comparison must retain the graph and support assumptions. Splitting data cannot create observations in an empty stratum.

## Verification

```sh
node --test --test-isolation=none game/test/campaign-study.test.mjs game/test/campaign-ledger.test.mjs
.pixi/envs/default/bin/python game/tools/check-wrecklight-lessons.py
.pixi/envs/default/bin/python game/tools/check-campaign-studies.py
```

The browser checks run in disposable voyages. They play Wrecklight's four lessons using the answer harness, exercise the new guided controls and open comparisons after recall. The Journal check opens all 143 new placements on a 390-pixel viewport, switches settings in both directions, closes the plots and compares progress and the save file. Selected instruments also receive keyboard and touch input at phone and desktop sizes. Recognition, comprehension and delayed transfer still need tests with unfamiliar players.
