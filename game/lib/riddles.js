// District guardian finals. Boss mechanisms live in puzzles.js.
export const guardians = {
  foundations: [
    ['The court’s urn holds three white and two black stones. Draw two uniformly at random without replacement. Given that their colours match, what is the probability both are white?',.75,'Count unordered matching pairs.','Three white pairs compete with one black pair.'],
    ['The Weather Station’s test has 80% power and a 5% false positive rate. One in ten hypotheses tested is genuinely non-null. For a randomly chosen test, given a significant result, what is the probability of a false positive?',.36,'Count expected discoveries in 1,000 tests.','The expected counts are 45 false positives and 80 true positives per 1,000 tests, giving 45/125.'],
  ],
  maths: [
    ['Three frame constraints read x+y=4, y+z=6 and x+2y+z=10. What is the dimension of their solution set?',1,'Check whether the third row adds a constraint.','The third is the sum of the first two. Three unknowns minus rank two leaves one free parameter.'],
    ['On the mirror plate, what is the squared distance from (3,1) to the line spanned by (1,2)?',5,'Subtract the orthogonal projection.','The projection is (1,2). The residual (2,−1) has squared norm 5.'],
    ['The lens’s 2 × 2 matrix has Frobenius norm 5 and absolute determinant 12. What is its smaller singular value?',3,'Their squares sum to 25 and their product is 12.','The singular values are 4 and 3.'],
    ['On the survey plate at (1,2), what is the directional derivative of x²y along the unit direction toward (4,6)?',3.2,'Normalise the displacement before taking the dot product.','The gradient (4,1) dotted with (3/5,4/5) gives 16/5.'],
    ['Sensor X has variance 4, Y variance 9 and their correlation is −.5. What is Var(2X+Y)?',13,'Include the cross term.','Covariance is −3. The variance is 16 + 9 − 12.'],
    ['Guide the descent. Starting at (1,1) on f=x²+2y², what exact step length along the negative gradient minimises f after one step?',5/18,'Minimise (1−2t)²+2(1−4t)².','Its derivative is −20 + 72t.'],
    ['Calibrate the meridian gauge. Fit y=bx with no intercept to (1,2),(2,5). Add 3b² to the sum of squared errors. What b minimises this objective?',1.5,'Differentiate the penalised sum.','The slope is Σxy / (Σx² + 3) = 12/8.'],
    ['The sky plate’s 2 × 2 covariance matrix has diagonal entries 5 and off-diagonal entries 3. What fraction of variance does the first principal component explain?',.8,'Find the eigenvalues along the two diagonals.','The eigenvalues are 8 and 2, giving 8/10.'],
    ['The sorter’s Gaussian mixture has weights .2 and .8. At x, component one has six times the density of component two. What is its posterior responsibility?',.6,'Weight before normalising.','1.2 divided by (1.2 + .8) gives .6.'],
    ['For the lens inspector’s canonical SVM with w=(3,4) and b=−2, what is the full distance between the two margin planes?',.4,'Both margins lie one functional unit from the centre.','The width is 2 divided by the norm of w.'],
  ],
  modelling: [
    ['Each kiln firing succeeds independently given the same chance p. Start with a Beta(2,3) prior for p and observe 3 successes in 5 firings. What is the posterior predictive probability that the next two trials both succeed?',3/11,'Update again after the first predicted success.','The posterior is Beta(5,5). Multiply 5/10 by 6/11.'],
    ['The Gauge House regression uses z=(x−10)/2 and mean 8−3z. What is the intercept on the original x scale?',23,'Evaluate at x=0.','At zero, z=−5, giving 8+15.'],
    ['In the forest simulator U and V are independent with unit variance. X=U+V and Y=3U. X has no causal effect on Y. What population regression slope appears if Y is regressed on X alone?',1.5,'Divide covariance by predictor variance.','The covariance is 3 and the predictor variance is 2.'],
    ['For the greenhouse model with mean 4+2x−3z+5xz, what is the change in the slope of x as z moves from −1 to 2?',15,'Find the x coefficient at each z.','The slope changes by 5 × 3.'],
    ['Four independent stationary chains targeting the same distribution each have 500 draws. In each, autocorrelations at lags 1 and above sum to 1.5. What is the approximate combined effective sample size for the mean?',500,'Use 1+2 times the lag sum as inflation.','2,000 divided by 4 gives 500.'],
    ['Baseline kiln failure risk is .2. Each unit of heat adds ln(3) to the log odds, holding other inputs fixed. What risk follows a one-unit increase?',3/7,'Multiply odds, not risk.','Odds move from 1/4 to 3/4, giving risk 3/7.'],
    ['The village sample mean is 10. Given the village’s true mean, the sample mean is normally distributed around it with known variance 4. The true mean has a normal prior with mean 2 and variance 1. What is its posterior mean?',3.6,'Weight by inverse variance.','(10/4 + 2) / (1/4 + 1) = 3.6.'],
    ['Three independent lifetimes start at time zero with a common constant hazard and independent right censoring. Events occur at times 2 and 5. The third subject is censored at 3. What is the maximum likelihood hazard?',.2,'The censored subject contributes exposure.','Two events over ten time units give .2.'],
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
  if (n === null) return false;
  const target = problem[1];
  // Compare to the inclusive endpoints directly. Subtracting two nearby
  // decimals first can reject the exact four-place answer shown by the duel.
  return n >= target - .00005 && n <= target + .00005;
}
