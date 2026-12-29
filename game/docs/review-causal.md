# Arrowhead Keys source review

I compared the 33 local lessons and two visiting records with the original PDFs, the [authoring guide](../../docs/AUTHORING.md) and [teaching research](../../docs/research/teaching-practice.md). Page numbers below count PDF pages including front matter. The default reference is Aleksander Molak, *Causal Inference and Discovery in Python* (2023). SR denotes Richard McElreath, *Statistical Rethinking* (second edition).

I checked the playable comparisons against the selected lesson steps and both starting positions. Numerical readings below refer to the course simulations. Some lessons use simplified or additional examples. Source references identify the relevant argument, without attributing the game’s examples or parameters to the author.

## The 35 appearances

| Record | PDF pages | Comparison and limits |
| --- | --- | --- |
| c01-confounding | 34, 37–38 | The figure compares all 1,095 days with a temperature window spanning 18.5–21.5 °C. The new prompt distinguishes this from exact conditioning and from the later drug example. |
| c02-scm | 45, 47–51 | Compare choosing B with giving everyone B in the bookstore model. Only B’s structural rule is replaced. A remains upstream. |
| c03-do | 50–51, 76–79 | Keep all 80 patients. The doctor’s choices select different severities. The forced comparison uses the same population under both assignments. |
| c04-counterfactuals | 56–59 | Follow one person’s line from one cup to zero, retaining the inferred background. The alternative time is a model prediction. |
| m13-spurious | SR 151–157, Molak 72–76 | The horizontal axis switches to marriage-rate residuals after linear adjustment for median age at marriage. A reduced slope cannot establish the graph. |
| m17-post-treatment | SR 191–194, Molak 72–76 | Within each protection setting compare both fits. Adjusting for later infection blocks part of the treatment mechanism. Changing protection separately changes the true effect. |
| c06-graphs | 92–94 | Compare season → rain → wet → slippery with the graph adding the sprinkler route. An indirect connection needs no extra direct arrow. |
| c07-assumptions-graph | 103–105, 106–107 | The alarm plot uses a window of smoke readings. A small sample correlation only checks a prediction. Direction and exact independence require extra justification. |
| c08-chains-forks-colliders | 107–112 | The editable graph and third stop distinguish the chain and fork from the collider. Interpreting dependence from open paths needs faithfulness. |
| c09-d-separation | 125–126 | A stays conditioned on. Adding D opens the path through B because D descends from that collider. X → B ← C → Y is noncausal and starts with an outgoing arrow. |
| c10-backdoor | 132–133 | The dispatch controls condition on observed variables. Z blocks the fork. M would block the mediated effect and C would open a collider. |
| c11-frontdoor | 138, 145 | From zero to stronger hidden confounding the naive slope becomes more negative while the front-door estimate stays near −0.42. All directed paths pass through M and both back-door conditions hold. |
| c12-do-calculus-iv | 146–148, SR 485–486 | The dial changes ability’s effect on wages. The instrument keeps its relevance, independence and exclusion in the simulated linear system. The exercise never introduces another route from the instrument. |
| c13-four-steps | 157–165 | Restore the four seals, then run the same placebo test with Q and without it. Both pass even though the unadjusted original estimate is biased. |
| c14-assumptions | 185–188 | The logistic assignment rule keeps both probabilities positive. Moving from k = 0 to k = 4 sends the median effective sample size from 499 to 79 of 500. This illustrates weak practical overlap. |
| c15-matching | 202–203 | Reversing the target changes the target population, the pairs and the estimate. Matching on observed age offers no protection from hidden confounding. |
| c16-propensity-ipw | 214–215 | Only two weights start at one. Treated women and untreated men already carry their weights. Setting the remaining cells to 7 and 4 restores 14 men and 8 women per arm. |
| c17-meta-learners | 219–220 | An additive S-learner misses changing effects. Allowing an interaction lowers error against the simulated profile effects. This does not identify individual outcomes. |
| c18-x-learner | 231–234 | The selector switches fitted curves on the same simulated sample. Its readout lists all three errors. Imputed contrasts remain estimates. |
| c19-doubly-robust | 244–246 | One nuisance model is misspecified at a time. Consistency requires identification and regularity conditions. The two good simulation averages give no finite-sample guarantee. |
| c20-double-ml | 256–257, 260 | At two neighbours, excluding the evaluation rows removes self-prediction in this example. The neighbour count and the number of folds have distinct roles. |
| c30-tmle | 252–253 | The outcome model omits X1 in both settings. The targeting step corrects the example only when the assignment model includes X1. |
| c21-trees-uplift | 269, 285–286 | Splitting and estimating on the same data inflates the gap when the truth is zero. Held-out estimation still fluctuates. The filed consequence now discusses group uplift. |
| c34-policy-value | 214, 272, 288–289 | Keep the offer rule fixed. At 20% assignment the plain matched mean is 14 and weighting gives 20. At 50% the means agree. The lesson supplies a worked expected-response calculation beyond the book’s prose. |
| c31-deep-causal | 302–304 | The exercise shares curvature in simple regression fits as a stand-in for a shared representation. Comparing 8 and 128 treated observations cannot establish that one architecture always wins. |
| c22-synthetic-control | 325–328 | Restoring the donor improves pre-period fit. Donor exposure or spillover could still invalidate the comparison. The simulator displays post-event data, so the prompt no longer implies a hidden period. |
| c23-where-graphs-come-from | 348–350, 420 | The intervention cuts incoming arrows to B. The three proposed maps make distinct predictions for this experiment. |
| c24-discovery-assumptions | 111–112, 355–356 | Reversing A → B preserves the skeleton and unshielded collider at D. The comparison shows observational equivalence. |
| c25-pc | 369–373 | Six removals reduce ten adjacencies to four in the example. Finite tests, hidden causes and faithfulness matter before reading directions. |
| c26-ges | 374–375 | P → S changes both fit and penalty. The displayed objects are individual DAGs. A score does not necessarily resolve arrows inside an equivalence class. |
| c27-lingam | 382–383, 386 | The reversed fit stays fixed while the noise changes from Gaussian to uniform. Inspect residual dependence even with zero linear correlation. Identification requires the linear acyclic independent-noise assumptions. |
| c32-notears | 387–389 | Reversing A → B breaks a cycle without deleting an edge. A zero acyclicity measure establishes only that the graph has no directed cycle. |
| c33-deci | 400–401, 406–408 | The exercise enumerates 25 three-node DAGs with regression scores. This is a teaching model of structural uncertainty. Edge probabilities sum mass over graphs containing the edge. |
| c28-hidden-confounding | 414–415, 420 | W already causes both variables in the simulation. The switch intervenes on X, cutting W → X. The observed and interventional slopes differ. |
| c29-project | 157–165, 428–430 | Regression and weighting agree on the biased crude estimate. Adjustment for A and G follows the tutoring graph. No estimate transfers to a floodgate. |

## Other puzzles and evidence

- **Warning Quays.** The bell model distinguishes observing silence from cutting the rope (50–51). The Twin Sluices use a common risk mix, 30% high risk, giving 22% versus 38% (37–38, 132–133). The first guardian holds inferred noise fixed, giving 2 × 1 + 3 = 5 (58). The field questions now put the lower risk first and specify the reference group and units.
- **Arcade of Messengers.** The dispatch rule selects on a common effect (109–111). The courier model has direct gain 2 and indirect gain 3 × −4 = −12. The suggested lesson now points to the worked two-route example in C07. The guardian has just one valid basic back-door set, Z (132–133).
- **Unentered Court.** A copied register cannot create an untreated cracked hull (185–187). In the Blind Registry, B is present among all four admitted without A and one of two admitted with A. Comparing these fractions shows induced dependence (109–111). The guardian’s front-door difference is (0.8 − 0.2) × (0.7 − 0.1) = 0.36 (138).
- **Two Infirmaries.** Ward weights of 5 and 1.25 use the reciprocal of the probability of treatment. The guardian uses the complement for controls and divides the signed total by all three people, giving 4 (214). The striped blanket identifies two visits by one patient. It cannot by itself justify a treatment comparison.
- **Emergency Outlets.** Both one-arrow maps fit dependence (111–112). The guardian’s four-node path allows one outward orientation per root with no unshielded collider. The infirmary scales move the pooled difference from −46 to +10 percentage points. The new conclusion states the comparability and target assumptions before calling the difference causal (37–38, 188, 191).
- **Fieldwork and hearings.** The channel model draws new weather samples at each setting, so means can differ even with no effect. Fire severity is a possible common cause and the observed association cannot settle the effect of sending engines. The independent-score shortlist, gate-repair and tutoring investigations use explicit selection or standardisation assumptions. The historical desk keeps two-sided water levels missing. Its conditional simulations cannot recover the unobserved historical intervention (50–51, 57–58, 109–111, 132–133).

## Teaching checks and limits

The [regression checks](../test/keys-source-review.test.mjs) load each appearance from the course, including both borrowed records. They check a prediction before guided work, an example, practice with an independent item, transfer, recall before recap and identity of grading, solution, feedback and widget definitions. The comparisons are post-recall practice. The original guided activity remains available and an optional finding supplies no academic credit.

This review covers each adaptation and the relevant passages. It does not independently reproduce every textbook implementation or rederive every unchanged assessment. Learner comprehension and delayed transfer require player sessions.
