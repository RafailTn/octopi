# Lesson audit, 26 December 2026

I compared the contents and selected passages of the three PDFs in Downloads with the course map, lesson sources, explanations and selected exercises. The obsidian_vaults directory contained no PDFs. The two companion PDFs match the vault folder names and the books in the course map. This review covers the books, not every Markdown note.

All 138 lessons (1,901 steps) passed tools/validate.mjs. All three engine test files passed under Node. These checks cover executable claims, grading consistency and numerical examples. They cannot establish that a question has the right premise or that a theorem has all its hypotheses. The manual mathematical review was selective.

## Follow-up after editing

The course now contains 140 lessons and 1,928 steps. The four findings below were corrected. The chapter map records the original review, so references to missing material describe the earlier version.

| Area | Work completed |
|---|---|
| MML 1, 4, 6, 8 | mm01 now covers learning routes, mm15 relates decompositions, mm40 tests event families and mm26 computes training risk. |
| MML 7, 10, 11 | mm25 tests step sizes, mm41 distinguishes infima from minima, mm29 derives the wide-data Gram method, mm42 explores latent PCA and mm31 tests identical starts. |
| Statistical Rethinking 9–11, 14 | m30 tests prior constraints. m34 and m54 separate categorical models from censoring. HMC and joint IV scripts accompany m28 and c12. |
| Molak 6, 7, 10, 13–15 | c12 corrects identification and graph edits. c28 tests active experiment selection and c29 distinguishes transport from imitation. Python labs cover DoWhy, interval coverage and discovery benchmarking. |

All lessons passed validation. All 19 changed or new lessons passed browser walkthroughs. The new and split lessons also passed at narrow width. Engine, progress migration and review checks passed. Three Python scripts ran with temporary dependencies. The R scripts were not run because R was unavailable. See the [lab guide](../content/labs/README.md).

## Original findings in priority order

1. **Instrumental variables and do-calculus.** In content/lessons/causal/c12-do-calculus-iv.js lines 315–321 the opening groups instruments with methods identifying the full intervention distribution. A valid instrument alone generally does not identify that distribution. Teach the Wald ratio as identifying a slope under the stated linear model, consistent with the later caveat. In Rule 3 compute ancestors of W in the graph with arrows into X removed (Molak p. 119). For Z → X → W, Z is an ancestor of W in the original graph and ceases to be one after that removal. Also distinguish failure to find a rewrite by hand from a proof of nonidentifiability.
2. **EM convergence.** In maths/mm31-em.js lines 261, 384 and 393, replace the guarantee of ending at a local optimum. Exact EM updates cannot decrease the observed log likelihood when well defined. A stationary point can be a saddle, and unrestricted Gaussian mixtures can collapse. For a concrete exercise, start both components with identical means, variances and equal weights at the single-Gaussian fit. Responsibilities remain one half and EM cannot separate the groups. Compare with separated starts and reject degenerate fits before ranking runs.
3. **Gradient descent.** In maths/mm25-convexity.js lines 20 and 321–322 distinguish the guarantee about local minima from convergence of the algorithm. For f(x) = x², the update is x′ = (1 − 2η)x. From x = 1, η = 1 cycles and η = 1.1 diverges despite strict convexity. Link back to mm23 and ask learners to predict both outcomes.
4. **Dual bounds.** In maths/mm41-inequality-duality.js line 387 use infimum for the general dual function. Even a finite lower bound need not be attained, as for exp(x) over the real line. Use minimum when attainment is known.

## Chapter map

Numbers are lesson ID prefixes. Ranges include existing IDs only. The table credits shared lessons across tracks. A row means the learner encounters the listed material, without implying full exercise or software parity.

### Mathematics for Machine Learning

| Chapter | Lessons | Scope and remaining work |
|---|---|---|
| 1 | — | Missing orientation. Add a route from a prediction problem to the mathematical prerequisites and the two reading paths. |
| 2 | mm01–06, mm34 | Systems, spaces, rank, maps and affine geometry. |
| 3 | mm07–10, mm35 | Inner products, complements, functions, projections and rotations. |
| 4 | mm11–15 | Main decompositions and approximation. Add the relationship diagram from §4.7 as a comparison exercise. |
| 5 | mm16–20, mm36 | Scalar, vector and matrix derivatives, backpropagation and Taylor approximations. |
| 6 | f01–05, mm21–22, mm40 | Applied probability, Gaussian models and transformations. Add a formal sample space, event family and probability measure exercise for §6.1. |
| 7 | mm23–25, mm41 | Descent, constraints, convexity and duality. See corrections above. |
| 8 | mm26, mm37, m20, m22–23 | Estimation, graphs and selection. Link the shared lessons with an explicit data-to-empirical-risk exercise for §§8.1–2. |
| 9 | mm27, mm38, m11 | Least squares, projection and Bayesian regression. |
| 10 | mm28–29 | Variance, reconstruction and SVD. §10.5 gets a computational remark. Add a wide-data example deriving the smaller Gram eigenproblem and a §10.7 latent Gaussian model with observation noise. |
| 11 | mm30–31 | Mixtures, responsibilities and EM. See convergence correction. |
| 12 | mm32–33, mm39 | Margins, dual, kernels and numerical fitting. |

### Statistical Rethinking, second edition

| Chapter | Lessons | Scope and remaining work |
|---|---|---|
| 1 | m01 | Models and scientific reasoning. |
| 2 | m02–05 | Bayesian updating, grids and quadratic approximation. |
| 3 | m06–08 | Intervals, decisions and posterior prediction. |
| 4 | m09–12 | Normal models, regression and nonlinear curves. |
| 5 | m13–15, m18 | Spurious and masked associations, categories and counterfactual plots. |
| 6 | m16–17, c08–10 | Collinearity, post-treatment bias, colliders and adjustment. Retain the causal links. |
| 7 | m20–24 | Predictive accuracy, regularization and comparison. |
| 8 | m25–26 | Interactions and their interpretation. |
| 9 | m27–29 | Metropolis, HMC and diagnostics. Add a reproducible ulam fit for §9.4 if R fluency is expected. |
| 10 | m30 | Entropy and links. Add §10.3 on choosing priors under constraints. |
| 11 | m31–34 | Binomial, Poisson, categorical and survival models. Split m34 for more practice with censoring. |
| 12 | m35–37, m51 | Overdispersion, zeros, ordered outcomes and predictors. |
| 13 | m38–40, m47 | Pooling, multiple clusters, parameterization and prediction. |
| 14 | m41, m44–45, m47, m52, c12 | Slopes, instruments, social relations and Gaussian processes. Add a joint Bayesian IV fit for §14.3. |
| 15 | m42, m48, m53 | Measurement, missingness and discrete errors. |
| 16 | m46, m49–50 | Mechanistic models, hidden behavior and dynamics. |
| 17 | m43 | Publication selection and scientific practice. |

### Causal Inference and Discovery in Python

| Chapter | Lessons | Scope and remaining work |
|---|---|---|
| 1 | c01 | Motivation and confounding. |
| 2 | c02–04 | Structural models, interventions and counterfactuals. |
| 3 | c03, m13, m17 | Observational versus interventional regression across tracks. |
| 4 | c06 | Graph vocabulary and structure. |
| 5 | c07–08 | Assumptions, chains, forks and colliders. |
| 6 | c09–12 | Separation, identification and instruments. See Rule 3 above. |
| 7 | c13, c29 | Four-step workflow and refutation. Add a complete DoWhy run for package proficiency. |
| 8 | c14 | Assumptions and threats to identification. |
| 9 | c15–18, c21 | Matching, weighting and heterogeneous effects. |
| 10 | c19–21, c30, c34 | Robust estimation, DML, trees and policy evaluation. Add hands-on tuning and interval coverage checks in EconML. |
| 11 | c22, c31 | Deep models, text and synthetic control. The text scenarios precede any need to fit a transformer. |
| 12 | c23 | Sources of graph knowledge. |
| 13 | c24–27, c32–33 | Constraint, score, asymmetry and gradient methods. Add a common-data benchmark with expert constraints. |
| 14 | c28, c33 | DECI and hidden confounding. ENCO gets a brief introduction. Add ABCI for the active discovery extension. |
| 15 | c29 | Project workflow. The outlook on data fusion and imitation learning merits an optional extension. |

For a conceptual companion the highest priority is correcting the claims, then filling MML §§6.1 and 10.5–7. For independent book replacement, also require unseen chapter problems and executable R/Python labs. No learner performance evidence was available to establish mastery.
