// Riddle types. Every unit of the course is given one; a companion's hint is
// useful only on riddles of its own type. Kept here, not in the content, so the
// lessons stay as they are. Keyed by unitKey from content/course.js.

export const TYPES = {
  chance: { label: 'Chance', mark: '⚄' },
  inference: { label: 'Inference', mark: '⊢' },
  algebra: { label: 'Algebra', mark: '⊞' },
  calculus: { label: 'Calculus', mark: '∂' },
  models: { label: 'Models', mark: '∿' },
  causes: { label: 'Causes', mark: '→' },
};

export const UNIT_TYPES = {
  'foundations/0': 'chance',      // Chance
  'foundations/1': 'inference',   // Sampling and testing
  'maths/0': 'algebra',           // Linear algebra
  'maths/1': 'algebra',           // Analytic geometry
  'maths/2': 'algebra',           // Matrix decompositions
  'maths/3': 'calculus',          // Vector calculus
  'maths/4': 'chance',            // Probability
  'maths/5': 'calculus',          // Continuous optimisation
  'maths/6': 'models',            // Models meet data
  'maths/7': 'algebra',           // Principal component analysis
  'maths/8': 'models',            // Gaussian mixtures
  'maths/9': 'calculus',          // Support vector machines
  'modelling/0': 'inference',     // Bayesian updating
  'modelling/1': 'models',        // Linear models
  'modelling/2': 'causes',        // Many variables and DAGs
  'modelling/3': 'models',        // Overfitting and interactions
  'modelling/4': 'inference',     // Markov chain Monte Carlo
  'modelling/5': 'models',        // Generalised linear models
  'modelling/6': 'models',        // Multilevel models
  'modelling/7': 'models',        // Beyond the standard model
  'causal/0': 'causes',           // The ladder of causation
  'causal/1': 'causes',           // Graphs
  'causal/2': 'causes',           // From graph to estimate
  'causal/3': 'causes',           // Estimators
  'causal/4': 'causes',           // Causal discovery
};

// The type of a lesson's riddles, from its home unit. `meta` is findLesson(id).
export const typeOfUnit = unitKey => UNIT_TYPES[unitKey] || 'inference';
export const typeOfLesson = meta => typeOfUnit(meta?.unitKey);
