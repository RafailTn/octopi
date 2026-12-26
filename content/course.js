// The course map: tracks, units and lesson order. A lesson's file lives at
// content/lessons/<track id>/<lesson id>.js. Titles here must match the files
// (the validator checks).
//
// A concept is taught once. Where another book covers the same ground, its unit
// links to the existing lesson with R('<id>') or S('<id>') instead of repeating
// it; the repeat exposure comes from spaced review and the unit checkpoints.

const L = (id, title, minutes = 10) => ({ id, title, minutes });
// R: a lesson that lives in another track and is taken here, in sequence.
// S: a lesson that lives in another track and is listed here for reference only.
const R = id => ({ ref: id });
const S = id => ({ ref: id, see: true });

export const BOOKS = {
  sr: 'Statistical Rethinking (McElreath, 2nd ed.)',
  molak: 'Causal Inference and Discovery in Python (Molak)',
  mml: 'Mathematics for Machine Learning (Deisenroth, Faisal, Ong)',
};

export const tracks = [
  {
    id: 'foundations', title: 'Foundations', short: 'Foundations', blurb: 'Probability, sampling variation and what a p-value is. Nothing assumed.',
    units: [
      { title: 'Chance', lessons: [
        L('f01-randomness', 'Randomness and long-run frequency'),
        L('f02-conditional', 'Conditional probability and Bayes by counting'),
        L('f03-discrete', 'Counting distributions: binomial, hypergeometric, Poisson'),
        L('f04-continuous', 'Continuous distributions'),
        L('f05-summaries', 'Centre, spread, quantiles and log scales'),
      ] },
      { title: 'Sampling and testing', lessons: [
        L('f06-sampling-variation', 'Sampling variation and the standard error'),
        L('f07-clt', 'Why bell curves appear: the central limit theorem'),
        L('f08-pvalue', 'Null, test statistic and p-value by shuffling'),
        L('f09-power', 'Two kinds of error, power and effect size'),
        L('f10-intervals', 'Confidence intervals and the bootstrap'),
        L('f11-correlation', 'Correlation and the least-squares line'),
        L('f12-many-tests', 'Many tests at once'),
      ] },
    ],
  },
  {
    id: 'maths', title: 'Mathematics for machine learning', short: 'Maths for ML', blurb: 'Deisenroth, Faisal and Ong, chapter by chapter: linear algebra, geometry, decompositions, calculus and optimisation, then the four methods built on them.',
    units: [
      { title: 'Linear algebra (ch. 2)', lessons: [
        L('mm01-systems', 'Systems of linear equations as geometry'),
        L('mm02-matrices', 'Matrices and matrix products'),
        L('mm03-elimination', 'Solving systems by elimination'),
        L('mm04-span-independence', 'Span and linear independence'),
        L('mm05-basis-rank', 'Basis, dimension and rank'),
        L('mm06-linear-maps', 'Linear maps and change of basis'),
        L('mm34-affine-spaces', 'Affine spaces and affine maps'),
      ] },
      { title: 'Analytic geometry (ch. 3)', lessons: [
        L('mm07-norms-inner-products', 'Norms and inner products'),
        L('mm08-angles-orthogonality', 'Angles and orthogonality'),
        L('mm09-projections', 'Orthogonal projections and Gram–Schmidt'),
        L('mm35-complements-function-spaces', 'Orthogonal complements and inner products of functions'),
        L('mm10-rotations', 'Orthonormal bases and rotations'),
      ] },
      { title: 'Matrix decompositions (ch. 4)', lessons: [
        L('mm11-determinant-trace', 'Determinant and trace'),
        L('mm12-eigenvectors', 'Eigenvalues and eigenvectors'),
        L('mm13-cholesky-diagonalisation', 'Cholesky and diagonalisation'),
        L('mm14-svd', 'The singular value decomposition'),
        L('mm15-low-rank', 'Low-rank approximation'),
      ] },
      { title: 'Vector calculus (ch. 5)', lessons: [
        L('mm16-derivatives-taylor', 'Derivatives and Taylor series'),
        L('mm17-gradients', 'Partial derivatives and gradients'),
        L('mm18-jacobians', 'Jacobians and the chain rule'),
        L('mm36-matrix-gradients', 'Gradients of matrices'),
        L('mm19-backpropagation', 'Backpropagation and automatic differentiation'),
        L('mm20-hessians', 'Hessians and second-order approximation'),
      ] },
      { title: 'Probability (ch. 6)', lessons: [
        S('f02-conditional'),
        L('mm40-expectation-independence', 'Expectation, variance and independence'),
        L('mm21-multivariate-gaussian', 'Covariance and the multivariate Gaussian'),
        L('mm22-conjugacy-change-of-variables', 'Conjugacy, the exponential family and change of variables'),
      ] },
      { title: 'Continuous optimisation (ch. 7)', lessons: [
        L('mm23-gradient-descent', 'Gradient descent, step size and momentum'),
        L('mm24-lagrange', 'Constraints and Lagrange multipliers'),
        L('mm25-convexity', 'Convexity and duality'),
        L('mm41-inequality-duality', 'Inequality constraints and Lagrangian duality'),
      ] },
      { title: 'Models meet data (ch. 8–9)', lessons: [
        S('m20-overfitting'),
        S('m22-regularising'),
        L('mm26-mle-map', 'Maximum likelihood and MAP as optimisation'),
        S('c06-graphs'),
        L('mm37-graphical-models', 'Probabilistic models and directed graphical models'),
        S('m23-waic'),
        L('mm27-least-squares-projection', 'Least squares as projection'),
        S('m11-linear-regression'),
        L('mm38-bayesian-linear-regression', 'Bayesian linear regression'),
      ] },
      { title: 'Principal component analysis (ch. 10)', lessons: [
        L('mm28-pca', 'PCA: maximum variance and projection'),
        L('mm29-pca-practice', 'PCA in practice'),
        L('mm42-latent-pca', 'PCA as a model of noisy measurements', 12),
      ] },
      { title: 'Gaussian mixtures (ch. 11)', lessons: [
        L('mm30-mixtures', 'Gaussian mixtures and responsibilities'),
        L('mm31-em', 'The EM algorithm'),
      ] },
      { title: 'Support vector machines (ch. 12)', lessons: [
        L('mm32-svm-margin', 'Separating hyperplanes and the margin'),
        L('mm33-svm-kernels', 'The dual SVM and kernels'),
        L('mm39-svm-numerical', 'Fitting an SVM numerically: hinge loss and stochastic gradient descent'),
      ] },
    ],
  },
  {
    id: 'modelling', title: 'Statistical modelling', short: 'Modelling', blurb: 'Statistical Rethinking, chapter by chapter: Bayesian models you build, fit and criticise.',
    units: [
      { title: 'Bayesian updating (ch. 1–3)', lessons: [
        L('m01-golems', 'Golems: hypotheses are not models'),
        L('m02-forking-data', 'The garden of forking data'),
        L('m03-globe', 'Globe tossing: Bayesian updating'),
        L('m04-grid', 'Grid approximation and priors'),
        L('m05-quap', 'Quadratic approximation, and where it fails'),
        L('m06-intervals', 'Sampling to summarise: PI and HPDI'),
        L('m07-loss', 'Point estimates and loss functions'),
        L('m08-ppc', 'Posterior predictive checks'),
      ] },
      { title: 'Linear models (ch. 4)', lessons: [
        L('m09-why-normal', 'Why normal: adding, multiplying, logs'),
        L('m10-gaussian-model', 'A Gaussian model and prior predictive simulation'),
        L('m11-linear-regression', 'Linear regression'),
        L('m12-splines', 'Polynomials and splines'),
      ] },
      { title: 'Many variables and DAGs (ch. 5–6)', lessons: [
        L('m13-spurious', 'Spurious association'),
        L('m18-counterfactual-plots', 'Counterfactual plots: what if we changed one predictor?'),
        L('m14-masked', 'Masked relationships'),
        L('m15-categorical', 'Categorical predictors'),
        L('m16-multicollinearity', 'Multicollinearity'),
        L('m17-post-treatment', 'Post-treatment bias'),
        R('c08-chains-forks-colliders'),
        R('c09-d-separation'),
        R('c10-backdoor'),
      ] },
      { title: 'Overfitting and interactions (ch. 7–8)', lessons: [
        L('m20-overfitting', 'Overfitting: in-sample and out-of-sample'),
        L('m21-entropy', 'Entropy, divergence and log score'),
        L('m22-regularising', 'Regularising priors'),
        L('m23-waic', 'Cross-validation, WAIC and PSIS'),
        L('m24-prediction-vs-causation', 'Prediction is not causation; robust regression'),
        L('m25-interactions', 'Interactions with a category'),
        L('m26-continuous-interactions', 'Continuous interactions'),
      ] },
      { title: 'Markov chain Monte Carlo (ch. 9)', lessons: [
        L('m27-metropolis', 'The Metropolis algorithm'),
        L('m28-hmc', 'Hamiltonian Monte Carlo'),
        L('m29-diagnostics', 'Chain diagnostics and wild chains'),
      ] },
      { title: 'Generalised linear models (ch. 10–12)', lessons: [
        L('m30-maxent-links', 'Maximum entropy and link functions'),
        L('m31-logistic', 'Logistic regression: relative and absolute effects'),
        L('m32-aggregated-binomial', 'Aggregated binomial and the admissions paradox'),
        L('m33-poisson', 'Poisson regression and offsets'),
        L('m34-multinomial-survival', 'Multinomial models and pivot categories', 12),
        L('m54-censored-survival', 'Survival models and right censoring', 12),
        L('m35-overdispersion', 'Over-dispersion: beta-binomial and gamma-Poisson'),
        L('m36-zero-inflation', 'Zero inflation'),
        L('m37-ordered', 'Ordered categories'),
        L('m51-ordered-predictors', 'Ordered predictors and the Dirichlet prior'),
      ] },
      { title: 'Multilevel models (ch. 13–14)', lessons: [
        L('m38-partial-pooling', 'Partial pooling and shrinkage'),
        L('m39-funnel', 'Divergences, the funnel and non-centring'),
        L('m40-new-clusters', 'Predicting new clusters and post-stratification'),
        L('m41-varying-slopes', 'Varying slopes and correlated effects'),
        L('m47-cross-classified-slopes', 'Cross-classified varying slopes'),
        L('m44-social-relations', 'The social relations model'),
        L('m45-gaussian-processes', 'Gaussian processes'),
        L('m52-phylogenetic-gp', 'Species are not independent: a Gaussian process on a family tree'),
      ] },
      { title: 'Beyond the standard model (ch. 15–17)', lessons: [
        L('m42-measurement-missing', 'Measurement error and missing data'),
        L('m53-imputing-missing', 'Imputing missing predictors'),
        L('m48-discrete-absences', 'Discrete absences and categorical errors'),
        L('m46-mechanistic', 'Mechanistic models and differential equations'),
        L('m49-hidden-minds', 'Hidden minds and observed behaviour'),
        L('m50-nut-cracking', 'Differential equations for nut cracking'),
        L('m43-science-selection', 'Science as selection'),
      ] },
    ],
  },
  {
    id: 'causal', title: 'Causal inference and discovery', short: 'Causal inference', blurb: 'Molak, chapter by chapter: from confounding to estimating effects to learning graphs.',
    units: [
      { title: 'The ladder of causation (ch. 1–3)', lessons: [
        L('c01-confounding', 'Confounding and Simpson’s paradox'),
        L('c02-scm', 'The ladder of causation and structural models'),
        L('c03-do', 'Interventions: the do-operator'),
        L('c04-counterfactuals', 'Counterfactuals: abduction, action, prediction'),
        R('m13-spurious'),
        R('m17-post-treatment'),
      ] },
      { title: 'Graphs (ch. 4–6)', lessons: [
        L('c06-graphs', 'Graphs, adjacency matrices and the limits of DAGs'),
        L('c07-assumptions-graph', 'Markov, faithfulness, minimality, sufficiency'),
        L('c08-chains-forks-colliders', 'Chains, forks, colliders and equivalence classes'),
        L('c09-d-separation', 'The d-separation game'),
        L('c10-backdoor', 'Estimand first: the backdoor criterion'),
        L('c11-frontdoor', 'The frontdoor criterion'),
        L('c12-do-calculus-iv', 'do-calculus and instrumental variables'),
      ] },
      { title: 'From graph to estimate (ch. 7–8)', lessons: [
        L('c13-four-steps', 'Model, identify, estimate, refute'),
        L('c14-assumptions', 'Positivity, exchangeability, SUTVA and selection bias'),
      ] },
      { title: 'Estimators (ch. 9–11)', lessons: [
        L('c15-matching', 'ATE, ATT, ATC and matching'),
        L('c16-propensity-ipw', 'Propensity scores and inverse probability weighting'),
        L('c17-meta-learners', 'Heterogeneous effects: S- and T-learners'),
        L('c18-x-learner', 'The X-learner'),
        L('c19-doubly-robust', 'Doubly robust estimation'),
        L('c20-double-ml', 'Double machine learning'),
        L('c30-tmle', 'Targeted maximum likelihood, one step'),
        L('c21-trees-uplift', 'Causal trees and uplift evaluation'),
        L('c34-policy-value', 'What is a targeting rule worth?'),
        L('c31-deep-causal', 'Deep learning for effects: TARNet, SNet, CausalBert'),
        L('c22-synthetic-control', 'Synthetic control'),
      ] },
      { title: 'Causal discovery (ch. 12–15)', lessons: [
        L('c23-where-graphs-come-from', 'Where graphs come from; experiments'),
        L('c24-discovery-assumptions', 'Discovery: assumptions and metrics'),
        L('c25-pc', 'The PC algorithm, step by step'),
        L('c26-ges', 'Score-based search: GES'),
        L('c27-lingam', 'Using the noise: ANM and LiNGAM'),
        L('c32-notears', 'Continuous optimisation: NOTEARS'),
        L('c33-deci', 'Learning a distribution over graphs: DECI'),
        L('c28-hidden-confounding', 'Hidden confounding and interventions: FCI and ENCO'),
        L('c29-project', 'A causal project, start to finish'),
      ] },
    ],
  },
];

const owned = () => tracks.flatMap(t => t.units.flatMap((u, i) => u.lessons.filter(l => !l.ref).map(l => ({ ...l, track: t.id, unit: u.title, unitKey: `${t.id}/${i}` }))));
let cache = null;
export const allLessons = () => (cache ||= owned());
export const findLesson = id => allLessons().find(l => l.id === id);
export const findTrack = id => tracks.find(t => t.id === id);

// A unit's rows in order: its own lessons, and lessons linked from another track (`linked: true`).
export const unitEntries = (track, unit) => unit.lessons.map(l => (l.ref ? (findLesson(l.ref) ? { ...findLesson(l.ref), linked: true, see: Boolean(l.see) } : null) : findLesson(l.id)));
export const unitKey = (track, i) => `${track.id}/${i}`;

// The order a learner following the map meets the lessons: track by track,
// with a linked lesson taken where it is first needed.
export function pathOrder() {
  const seen = new Set(), out = [];
  for (const t of tracks) for (const u of t.units) for (const l of unitEntries(t, u)) if (l && !l.see && !seen.has(l.id)) { seen.add(l.id); out.push(l); }
  return out;
}
