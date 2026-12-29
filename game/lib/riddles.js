// District guardian finals. Boss mechanisms live in puzzles.js.
export const guardians = {
  foundations: [
    ['The court’s urn holds three white stones and two black ones. You draw two at random without replacement. Both are the same colour. What is the probability that both are white?',.75,'Count unordered matching pairs.','Of the four matching pairs, three are white and one is black. That gives 3/4.'],
    ['At the Weather Station, 1 in 10 tests looks for an effect that really exists. The test detects 80% of real effects and gives a false alarm 5% of the time when there is no effect. If a randomly chosen test gives a positive result, what is the probability it’s a false alarm?',.36,'Count expected discoveries in 1,000 tests.','The expected counts are 45 false positives and 80 true positives per 1,000 tests, giving 45/125.'],
  ],
  maths: [
    ['The frame must satisfy x + y = 4, y + z = 6 and x + 2y + z = 10. What is the dimension of the solution set?',1,'Check whether the third row adds a constraint.','The third is the sum of the first two. Three unknowns minus rank two leaves one free parameter.'],
    ['On the mirror plate, a line passes through (0, 0) and (1, 2). What is the squared distance from (3, 1) to that line?',5,'Subtract the orthogonal projection.','The projection is (1,2). The residual (2,−1) has squared norm 5.'],
    ['A lens has a 2 × 2 matrix with Frobenius norm 5. Its determinant has absolute value 12. What is the smaller singular value?',3,'The two singular values have product 12. Their squares sum to 25.','The singular values are 4 and 3.'],
    ['You stand at (1, 2) on the survey plate. What is the directional derivative of f(x, y) = x²y in the unit direction towards (4, 6)?',3.2,'Normalise the displacement before taking the dot product.','The gradient (4,1) dotted with (3/5,4/5) gives 16/5.'],
    ['Sensor readings X and Y have variances 4 and 9, respectively. Their correlation is −0.5. What is Var(2X + Y)?',13,'Include the cross term.','Covariance is −3. The variance is 16 + 9 − 12.'],
    ['Start at (1, 1) on f(x, y) = x² + 2y². Move by t times the negative gradient at that point. What value of t minimises f after this one step?',5/18,'Minimise (1−2t)²+2(1−4t)².','Set the derivative −20 + 72t equal to zero. This gives t = 20/72 = 5/18.'],
    ['Fit y = bx to the gauge readings (1, 2) and (2, 5). Add a penalty of 3b² to the sum of squared errors. Which value of b minimises this total?',1.5,'Differentiate the penalised sum.','The slope is Σxy / (Σx² + 3) = 12/8.'],
    ['The sky plate’s 2 × 2 covariance matrix has 5 on both diagonal entries and 3 on both off-diagonal entries. What fraction of the variance does the first principal component explain?',.8,'Try the directions (1, 1) and (1, −1). What are their eigenvalues?','The eigenvalues are 8 and 2, giving 8/10.'],
    ['A Gaussian mixture gives components 1 and 2 weights of 0.2 and 0.8, respectively. At x, component 1 has six times the density of component 2. Given x, what is the probability it came from component 1?',.6,'Weight before normalising.','The weights become 0.2 × 6 and 0.8 × 1. The share for component 1 is 1.2 / (1.2 + 0.8) = 0.6.'],
    ['The lens inspector uses a support vector machine in canonical form with w = (3, 4) and b = −2. What is the full distance between the two margin planes?',.4,'Both margins lie one functional unit from the centre.','The norm of w is 5, so the width is 2/5 = 0.4.'],
  ],
  modelling: [
    ['All kiln firings have the same success probability p and are independent given p. Start with a Beta(2, 3) prior for p. You see 3 successes in 5 firings. What is the probability that both of the next two firings succeed?',3/11,'Update again after the first predicted success.','The posterior is Beta(5,5). Multiply 5/10 by 6/11.'],
    ['The Gauge House predicts a mean of 8 − 3z, where z = (x − 10)/2. What is the intercept when you write this as a function of x?',23,'Evaluate at x=0.','At zero, z=−5, giving 8+15.'],
    ['In the forest simulation, U and V are independent and each has variance 1. Let X = U + V and Y = 3U. X has no causal effect on Y. What is the population slope when you regress Y on X alone?',1.5,'Divide covariance by predictor variance.','The covariance is 3 and the predictor variance is 2.'],
    ['The greenhouse model predicts a mean of 4 + 2x − 3z + 5xz. By how much does the slope with respect to x change as z rises from −1 to 2?',15,'Find the x coefficient at each z.','The slope changes by 5 × 3.'],
    ['Four independent stationary chains from the same distribution have 500 draws each. In each chain, the autocorrelations at all positive lags sum to 1.5. What is the approximate effective sample size for the mean across all four chains?',500,'Divide the total number of draws by (1 + 2 × the sum of the autocorrelations).','2,000 divided by 4 gives 500.'],
    ['The kiln has a 0.2 probability of failure. Each extra unit of heat adds ln(3) to the log odds of failure. If only heat increases by one unit, what is the new probability of failure?',3/7,'Multiply odds, not risk.','Odds move from 1/4 to 3/4, giving risk 3/7.'],
    ['The village sample has a mean of 10. The sampling distribution of that mean is normal with variance 4 and centre μ. Your prior for μ is normal with mean 2 and variance 1. What is the posterior mean of μ?',3.6,'Weight by inverse variance.','(10/4 + 2) / (1/4 + 1) = 3.6.'],
    ['Three independent lifetimes begin at time 0 and share a constant hazard. Two events occur at times 2 and 5. The third lifetime is right-censored at time 3. Assuming independent censoring, what is the maximum likelihood estimate of the hazard rate?',.2,'The censored subject contributes exposure.','Two events over 2 + 5 + 3 = 10 time units give a rate of 0.2.'],
  ],
  causal: [
    ['The warning office uses X = U and Y = 2X + U. You observe X = 3 for one person. What would Y have been for that same person under do(X = 1)?',5,'Keep the inferred disturbance fixed.','U stays at 3. With X set to 1, Y = 2 × 1 + 3 = 5.'],
    ['The only arrows in the courier diagram are Z → X, Z → Y, X → M, M → Y, X → C and Y → C. How many subsets of {Z, M, C} satisfy the backdoor criterion for the total effect of X on Y?',1,'Exclude descendants of X and block the fork.','Only {Z} blocks the path X ← Z → Y without including a descendant of X.'],
    ['Assume the front-door conditions hold. The probability of M = 1 is 0.8 for X = 1 and 0.2 for X = 0. After standardising over X, the risks are 0.7 for M = 1 and 0.1 for M = 0. What is the total risk difference for X = 1 minus X = 0?',.36,'Multiply the mediator shift by the adjusted risk contrast.','(0.8 − 0.2) × (0.7 − 0.1) = 0.36.'],
    ['Three districts report (treatment, outcome, probability of treatment) as (1, 4, 0.5), (0, 3, 0.25) and (1, 2, 0.25). What is the unnormalised Horvitz–Thompson estimate of the average treatment effect across the three districts?',4,'Use the probability of the treatment actually received.','(4/0.5 − 3/0.75 + 2/0.25)/3 = 4.'],
    ['The outlet network is a faithful directed acyclic graph with skeleton A—B—C—D and no unshielded colliders. How many ways can you orient the edges and stay in the same Markov equivalence class?',4,'Which vertex can serve as the single source?','Each of the four possible roots uniquely orients the chain outward.'],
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
  if (n === null) return false;
  const target = problem[1];
  // Compare to the inclusive endpoints directly. Subtracting two nearby
  // decimals first can reject the exact four-place answer shown by the duel.
  return n >= target - .00005 && n <= target + .00005;
}
