// One final transfer problem for each island foe and each course district.
// Prompt, exact numeric result, strategy after a miss, worked reasoning.
export const bosses = {
  'noise-gremlin': ['To set the signal lamps I toss four independent fair coins. You know at least one is heads. What is the probability of at least three heads?', 1/3, 'Remove one outcome from the sample space.', 'Of 15 remaining outcomes, four have three heads and one has four.'],
  outlier: ['Five tide readings average 12. Remove the largest and the mean falls by 3. Replace that largest value with twice the new mean. What is the resulting mean?', 10.8, 'Rebuild the four-reading total first.', 'The four sum to 36. Add 18 and divide by five.'],
  'base-rate-basilisk': ['Two in every hundred have my mark. A test detects 90% of marks but flags 5% of the unmarked. Given a flag, what is the probability of a mark?', 18/67, 'Imagine 1,000 travellers.', 'Among 1,000 there are 18 true flags and 49 false ones.'],
  'forking-paths-hydra': ['To condemn one vessel I run 20 independent tests under true nulls at level .05, each with false positive probability .05. What is the probability of at least two false positives?', 1-.95**20-20*.05*.95**19, 'Subtract the probabilities of zero and one.', 'The binomial complement is 1 − .95²⁰ − 20 × .05 × .95¹⁹.'],
  'commutator-imp': ['Two instruments steer a beam. A maps (x,y) to (x+y,y). B maps it to (x,2y). On (2,3), what is the first coordinate of (AB−BA)v?',3,'Apply the rightmost map first.','AB gives (8,6) and BA gives (5,6).'],
  'singular-shade': ['The shadow projector’s rows of A are (1,2) and (2,4). Among solutions of Ax=(5,10), what is the squared length of the shortest x?',5,'The shortest solution lies in the row space.','The shortest solution is (1,2), perpendicular to the null space.'],
  'saddle-wyvern': ['On my mountain surface f=x²+6xy+4y² the gradient vanishes at the origin. What is the determinant of its Hessian there?',-20,'Both off-diagonal entries are mixed derivatives.','2 × 8 − 6² = −20, so the point is a saddle.'],
  'dimension-leviathan': ['The Orrery’s centred data matrix has 8 observations and 30 features. What is the smallest possible number of zero eigenvalues of its 30 × 30 covariance matrix?',23,'Centring costs one independent row.','Rank is at most 7, leaving at least 23 null directions.'],
  'flat-prior-phantom': ['I call my prior flat, but only log θ is uniform, from 0 to log 16. A lantern flashes with probability θ/16. After one observed flash, what is the posterior probability that 2 ≤ θ ≤ 8?',.4,'Transform the prior density to the θ scale before multiplying by the likelihood.','The prior density is proportional to 1/θ. The flash likelihood θ/16 cancels it, leaving a uniform posterior on [1,16]. The interval has mass 6/15.'],
  'overdispersion-ogre': ['Given λ, my spore count is Poisson. Across sites E[λ]=4 and Var(λ)=9. What is the marginal variance-to-mean ratio?',13/4,'Use both terms of total variance.','The variance is 4 + 9. Divide by the marginal mean of 4.'],
  'divergence-djinn': ['My trail sampler’s chain has 1,200 draws and lag correlations ρₖ=(1/2)ᵏ. Using all positive lags, what is its effective sample size for the mean?',400,'Sum the geometric tail, then use 1 + 2Σρₖ.','The tail sums to one. The variance inflation is three.'],
  'overfit-kraken': ['Two Golems forecast three unseen observations. A assigned the observed outcomes probabilities .8, .5 and .25 respectively and B assigned .4 each. What is A’s total log predictive score minus B’s, in bits?',Math.log2(.1/.064),'Take the base-two logarithm of the likelihood ratio.','The score difference is log₂(.1/.064).'],
  confounder: ['The physicians compare registers. In low and high risk strata, treated risks are .1 and .5, untreated risks .2 and .8. Assume exchangeability within strata and positivity. If 30% are high risk, what is the standardised treated minus untreated risk?',-.16,'Use the same target weights in both arms.','0.7 × (−.1) + 0.3 × (−.3) = −.16.'],
  'mediator-mimic': ['In the courier’s linear structural model M=3X+U and Y=2X−4M+V, by how much does the total effect per unit of X differ from the controlled direct effect? Give total minus direct.',-12,'Trace the path through M.','The mediated path contributes 3 × (−4).'],
  'collider-golem': ['At the admissions door independent switches A and B activate with probabilities .2 and .5. I admit only cases with at least one active switch. What is P(A and B both active | admitted)?',1/6,'Compute the admission probability by complement.','Both occur with probability .1. Admission has probability .6.'],
  'simpsons-chimera': ['The two infirmaries report by risk. In two strata, treated successes are 9/10 and 18/90. Control successes are 72/90 and 1/10. What is the equal-stratum treated minus control risk difference minus the crude difference?',.56,'Compare within strata first, then pool the counts.','The balanced difference is .10. The crude difference is .27 − .73 = −.46.'],
};

export const guardians = {
  foundations: [
    ['The court’s urn holds three white and two black stones. Draw two without replacement. Given that their colours match, what is the probability both are white?',.75,'Count unordered matching pairs.','Three white pairs compete with one black pair.'],
    ['The Weather Station’s test has 80% power and a 5% false positive rate. One in ten hypotheses tested is genuinely non-null. Among significant results, what fraction are false positives?',.36,'Count expected discoveries in 1,000 tests.','45 false positives and 80 true positives give 45/125.'],
  ],
  maths: [
    ['Three frame constraints read x+y=4, y+z=6 and x+2y+z=10. What is the dimension of their solution set?',1,'Check whether the third row adds a constraint.','The third is the sum of the first two. Three unknowns minus rank two leaves one free parameter.'],
    ['On the mirror plate, what is the squared distance from (3,1) to the line spanned by (1,2)?',5,'Subtract the orthogonal projection.','The projection is (1,2). The residual (2,−1) has squared norm 5.'],
    ['The lens’s 2 × 2 matrix has Frobenius norm 5 and absolute determinant 12. What is its smaller singular value?',3,'Their squares sum to 25 and their product is 12.','The singular values are 4 and 3.'],
    ['On the survey plate at (1,2), what is the directional derivative of x²y along the unit direction toward (4,6)?',3.2,'Normalise the displacement before taking the dot product.','The gradient (4,1) dotted with (3/5,4/5) gives 16/5.'],
    ['Sensor X has variance 4, Y variance 9 and their correlation is −.5. What is Var(2X+Y)?',13,'Include the cross term.','Covariance is −3. The variance is 16 + 9 − 12.'],
    ['Guide the descent. Starting at (1,1) on f=x²+2y², what exact step length along the negative gradient minimises f after one step?',5/18,'Minimise (1−2t)²+2(1−4t)².','Its derivative is −20 + 72t.'],
    ['Calibrate the meridian gauge. Fit y=bx with no intercept to (1,2),(2,5). Add 3b² to the sum of squared errors. What b minimises this objective?',1.5,'Differentiate the penalised sum.','The slope is Σxy / (Σx² + 3) = 12/8.'],
    ['The sky plate’s covariance matrix has diagonal entries 5 and off-diagonal entries 3. What fraction of variance does the first principal component explain?',.8,'Find the eigenvalues along the two diagonals.','The eigenvalues are 8 and 2, giving 8/10.'],
    ['The sorter’s Gaussian mixture has weights .2 and .8. At x, component one has six times the density of component two. What is its posterior responsibility?',.6,'Weight before normalising.','1.2 divided by (1.2 + .8) gives .6.'],
    ['For the lens inspector’s canonical SVM with w=(3,4) and b=−2, what is the full distance between the two margin planes?',.4,'Both margins lie one functional unit from the centre.','The width is 2 divided by the norm of w.'],
  ],
  modelling: [
    ['The kiln’s firing model starts with a Beta(2,3) prior and sees 3 successes in 5 trials. What is the posterior predictive probability that the next two trials both succeed?',3/11,'Update again after the first predicted success.','The posterior is Beta(5,5). Multiply 5/10 by 6/11.'],
    ['The Gauge House regression uses z=(x−10)/2 and mean 8−3z. What is the intercept on the original x scale?',23,'Evaluate at x=0.','At zero, z=−5, giving 8+15.'],
    ['In the forest simulator U and V are independent with unit variance. X=U+V and Y=3U. X has no causal effect on Y. What population regression slope appears if Y is regressed on X alone?',1.5,'Divide covariance by predictor variance.','The covariance is 3 and the predictor variance is 2.'],
    ['For the greenhouse model with mean 4+2x−3z+5xz, what is the change in the slope of x as z moves from −1 to 2?',15,'Find the x coefficient at each z.','The slope changes by 5 × 3.'],
    ['The trail sampler’s four independent chains each have 500 retained draws. The sum of positive-lag autocorrelations within each chain is 1.5. What is the combined effective sample size for the mean?',500,'Use 1+2 times the lag sum as inflation.','2,000 divided by 4 gives 500.'],
    ['Baseline kiln failure risk is .2. A logistic regression coefficient is log 3. Holding other inputs fixed, what risk follows a one-unit increase?',3/7,'Multiply odds, not risk.','Odds move from 1/4 to 3/4, giving risk 3/7.'],
    ['A village reading has a group mean of 10 has sampling variance 4. Its normal prior has mean 2 and variance 1. What is the posterior mean?',3.6,'Weight by inverse variance.','(10/4 + 2) / (1/4 + 1) = 3.6.'],
    ['In the Foundry’s lifetime register, with independent right censoring and constant exponential hazard, events occur at times 2 and 5, and one subject is censored at 3. What is the maximum likelihood hazard?',.2,'The censored subject contributes exposure.','Two events over ten time units give .2.'],
  ],
  causal: [
    ['In the warning office model X=U and Y=2X+U, a subject has observed X=3. What is that same subject’s counterfactual Y under do(X=1)?',5,'Keep the inferred disturbance fixed.','U remains 3 under intervention.'],
    ['On the courier diagram the only arrows are Z→X, Z→Y, X→M, M→Y, X→C and Y→C. How many subsets of {Z,M,C} satisfy the backdoor criterion for the total effect of X on Y?',1,'Exclude descendants of X and block the fork.','Only {Z} qualifies.'],
    ['For the clerk’s mediation study, under the front-door assumptions, P(M=1 | X=1)=.8 and P(M=1 | X=0)=.2. The X-standardised risks for M=1 and M=0 are .7 and .1. What is the total risk difference for X=1 versus 0?',.36,'Multiply the mediator shift by the adjusted risk contrast.','(.8−.2) × (.7−.1) = .36.'],
    ['Three surveyed districts have (treatment, outcome, propensity) equal to (1,4,.5), (0,3,.25), (1,2,.25). What is the unnormalised Horvitz–Thompson ATE estimate, averaged over all units?',4,'Use the probability of the treatment actually received.','(4/.5 − 3/.75 + 2/.25)/3 = 4.'],
    ['The outlet network’s faithful DAG has skeleton A—B—C—D and no unshielded colliders. How many different edge orientations are in its Markov equivalence class?',4,'Which vertex can serve as the single source?','Each of the four possible roots uniquely orients the chain outward.'],
  ],
};

export function numericAnswer(raw) {
  const match = raw.trim().match(/^([+-]?(?:\d+(?:\.\d*)?|\.\d+))(?:\s*\/\s*(\d+(?:\.\d+)?))?$/);
  if (!match) return null;
  const n = Number(match[1]) / Number(match[2] ?? 1);
  return Number.isFinite(n) ? n : null;
}

export function correct(problem, raw) {
  const n=numericAnswer(raw);
  return n!==null && Math.abs(n - problem[1]) <= .00005;
}
