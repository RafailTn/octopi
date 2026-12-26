// One namespace for lessons: `E.dist.normal(0, 1)`, `E.tests.bh(p)`, `new E.RNG(1)`.
import * as special from './special.js';
import * as dist from './dist.js';
import * as summary from './summary.js';
import * as tests from './tests.js';
import * as linalg from './linalg.js';
import * as fit from './fit.js';
import * as bayes from './bayes.js';
import * as mcmc from './mcmc.js';
import * as dag from './dag.js';
import * as scm from './scm.js';
import * as causal from './causal.js';
import * as optim from './optim.js';
import * as ml from './ml.js';
import { RNG, rng, hashSeed } from './rng.js';

export const E = { special, dist, summary, tests, linalg, fit, bayes, mcmc, dag, scm, causal, optim, ml, RNG, rng, hashSeed };
export { special, dist, summary, tests, linalg, fit, bayes, mcmc, dag, scm, causal, optim, ml, RNG, rng, hashSeed };
export default E;
