// District guardian finals. Boss mechanisms live in puzzles.js.
export const guardians = {
  foundations: [
    ['The Archive keeps a practice urn for sorting records. It holds three white stones and two black ones. You draw two at random without replacement. The clerk files the pair under “same colour”. What is the probability that both are white?',.75,'Count unordered matching pairs.','Of the four matching pairs, three are white and one is black. That gives 3/4.'],
    ['The Weather Station clerk asks, “How often is a flag wrong?” One test in ten looks for an effect that really exists. The test detects 80% of real effects and gives a false alarm 5% of the time when there is no effect. If a randomly chosen test gives a positive result, what is the probability it’s a false alarm?',.36,'Count expected discoveries in 1,000 tests.','The expected counts are 45 false positives and 80 true positives per 1,000 tests, giving 45/125.'],
  ],
  maths: [
    ['The Surveyor lays a three-slider frame on the bench. Its settings must satisfy x + y = 4, y + z = 6 and x + 2y + z = 10. What is the dimension of the solution set?',1,'Check whether the third row adds a constraint.','The third is the sum of the first two. Three unknowns minus rank two leaves one free parameter.'],
    ['On the mirror plate a chalk line passes through (0, 0) and (1, 2). The old sight is at (3, 1). What is the squared distance from the sight to the chalk line?',5,'Subtract the orthogonal projection.','The projection is (1,2). The residual (2,−1) has squared norm 5.'],
    ['The two-axis calibration lens has a 2 × 2 matrix with Frobenius norm 5. Its determinant has absolute value 12. What is the smaller singular value?',3,'The two singular values have product 12. Their squares sum to 25.','The singular values are 4 and 3.'],
    ['The pointer on the survey plate starts at (1, 2). An inspection notch lies at (4, 6). What is the directional derivative of f(x, y) = x²y in the unit direction towards the notch?',3.2,'Normalise the displacement before taking the dot product.','The gradient (4,1) dotted with (3/5,4/5) gives 16/5.'],
    ['Two survey needles, X and Y, show readings with variances 4 and 9, respectively. Their correlation is −0.5. What is Var(2X + Y)?',13,'Include the cross term.','Covariance is −3. The variance is 16 + 9 − 12.'],
    ['The descent rope needs a new stop. Start at (1, 1) on f(x, y) = x² + 2y². Move by t times the negative gradient at that point. What value of t minimises f after this one step?',5/18,'Minimise (1−2t)²+2(1−4t)².','Set the derivative −20 + 72t equal to zero. This gives t = 20/72 = 5/18.'],
    ['The fleet needs a calibration card. Fit y = bx to the gauge readings (1, 2) and (2, 5). Add a penalty of 3b² to the sum of squared errors. Which value of b minimises this total?',1.5,'Differentiate the penalised sum.','The slope is Σxy / (Σx² + 3) = 12/8.'],
    ['The sky plate’s 2 × 2 covariance matrix has 5 on both diagonal entries and 3 on both off-diagonal entries. What fraction of the variance does the first principal component explain?',.8,'Try the directions (1, 1) and (1, −1). What are their eigenvalues?','The eigenvalues are 8 and 2, giving 8/10.'],
    ['The Winter Sorting House takes polishing grit from two beds. A Gaussian mixture models grain size, with weights 0.2 for bed 1 and 0.8 for bed 2. At the measured size x, the density for bed 1 is six times that for bed 2. Given x, what is the probability this grain came from bed 1?',.6,'Weight before normalising.','The weights become 0.2 × 6 and 0.8 × 1. The share for bed 1 is 1.2 / (1.2 + 0.8) = 0.6. Either bed is still possible.'],
    ['Two lines on the inspector’s bench mark the margins. The inspector uses a support vector machine in canonical form with w = (3, 4) and b = −2. What is the full distance between the two margin planes?',.4,'Both margins lie one functional unit from the centre.','The norm of w is 5, so the width is 2/5 = 0.4.'],
  ],
  modelling: [
    ['The Keeper sets two blank tiles beside the sealed log. All kiln firings have the same success probability p and are independent given p. Start with a Beta(2, 3) prior for p. You see 3 successes in 5 firings. What is the probability that both of the next two firings succeed?',3/11,'Update again after the first predicted success.','The posterior is Beta(5,5). Multiply 5/10 by 6/11.'],
    ['The clerk turns the page. The original Gauge House scale reads z = (x − 10)/2. The forecast mean is 8 − 3z. What is the intercept when you write this as a function of x?',23,'Evaluate at x=0.','At zero, z=−5, giving 8+15.'],
    ['A forest simulation is pencilled on the back of a stamped order. In the simulation, U and V are independent and each has variance 1. Let X = U + V and Y = 3U. X has no causal effect on Y. What is the population slope when you regress Y on X alone?',1.5,'Divide covariance by predictor variance.','The covariance is 3 and the predictor variance is 2.'],
    ['The greenhouse stakes mark two growing conditions, z = −1 and z = 2. The model predicts a mean of 4 + 2x − 3z + 5xz. By how much does the slope with respect to x change as z rises from −1 to 2?',15,'Find the x coefficient at each z.','The slope changes by 5 × 3.'],
    ['Four independent stationary chains from the same distribution have 500 draws each. In each chain, the autocorrelations at all positive lags sum to 1.5. What is the approximate effective sample size for the mean across all four chains?',500,'Divide the total number of draws by (1 + 2 × the sum of the autocorrelations).','2,000 divided by 4 gives 500.'],
    ['The odds dial sits beside a mould for counting cracked pots. The kiln has a 0.2 probability of failure. Each extra unit of heat adds ln(3) to the log odds of failure. If only heat increases by one unit, what is the new probability of failure?',3/7,'Multiply odds, not risk.','Odds move from 1/4 to 3/4, giving risk 3/7.'],
    ['The sample from one village has a mean of 10. The sampling distribution of that mean is normal with variance 4 and centre μ. Your prior for μ is normal with mean 2 and variance 1. What is the posterior mean of μ?',3.6,'Weight by inverse variance.','(10/4 + 2) / (1/4 + 1) = 3.6.'],
    ['In a nursery drill, three lamps are lit at time 0. Their lifetimes are independent with the same constant hazard. Two go out after 2 and 5 hours. The third is still burning when its watch ends at 3 hours, so its lifetime is right-censored. Assuming independent censoring, what is the maximum likelihood estimate of the hazard rate per hour?',.2,'The censored lamp contributes time at risk.','Two failures over 2 + 5 + 3 = 10 lamp-hours give a rate of 0.2 per hour. We never saw the third lamp go out.'],
  ],
  causal: [
    ['The Warning Quays use a practice gate model, X = U and Y = 2X + U. In one simulated watch you observe gate setting X = 3. What would Y have been on that same watch under do(X = 1)?',5,'Keep the inferred disturbance fixed.','U stays at 3. With X set to 1, Y = 2 × 1 + 3 = 5. This is the model’s answer. The night book records only the watch that happened.'],
    ['The dispatch key reads Z = water level, X = bell, M = courier, Y = gate, C = inquiry. The only arrows in the courier diagram are Z → X, Z → Y, X → M, M → Y, X → C and Y → C. How many subsets of {Z, M, C} satisfy the backdoor criterion for the total effect of X on Y?',1,'Exclude descendants of X and block the fork.','Only {Z} blocks the path X ← Z → Y without including a descendant of X.'],
    ['In a practice dispatch, X = 1 means the bell rings and M = 1 means the courier arrives. Assume the front-door conditions hold. Every effect of the bell on the gate goes through the courier. X → M is unconfounded, and adjusting for X blocks all backdoor paths from M to the gate. The probability of M = 1 is 0.8 for X = 1 and 0.2 for X = 0. After standardising over X, the risks of the gate opening are 0.7 for M = 1 and 0.1 for M = 0. What is the total risk difference for X = 1 minus X = 0?',.36,'Multiply the mediator shift by the adjusted risk contrast.','(0.8 − 0.2) × (0.7 − 0.1) = 0.36. In this drill, ringing the bell raises the probability of opening by 36 percentage points.'],
    ['Three district returns reach the physicians. Treatment is 1 for treated and 0 for untreated. What is the unnormalised Horvitz–Thompson estimate of the average treatment effect across the three districts?',4,'Use the probability of the treatment actually received.','(4/0.5 − 3/0.75 + 2/0.25)/3 = 4.',
      { columns: ['District', 'Treatment', 'Outcome', 'Probability of treatment'], rows: [['East', 1, 4, 0.5], ['West', 0, 3, 0.25], ['South', 1, 2, 0.25]] }],
    ['A practice tracing shows four outlet junctions, A—B—C—D. This is the skeleton of a directed acyclic graph with no unshielded colliders. Assume the distribution is faithful to that graph. How many ways can you orient the edges and stay in the same Markov equivalence class?',4,'Which vertex can serve as the single source?','Each of the four possible roots uniquely orients the chain outward.'],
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
