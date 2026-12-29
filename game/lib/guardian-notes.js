// A short route may leave the relevant commission unread. Offer a method
// after a genuine miss, independently of the checkpoint and its stored mark.
import { commission } from './commissions.js';

const notes = {
  foundations: [
    ['f02-conditional','Count same-colour pairs only. A group of n stones gives n(n−1)/2 distinct pairs. Divide the number of white pairs by the total number of matching pairs.'],
    ['f09-power','Draw two columns for true nulls and real effects. Multiply the first count by the false alarm rate and the second by the power. Among all alarms, what fraction came from the first column?']
  ],
  maths: [
    ['mm05-basis-rank','Add the first two equations and compare both sides with the third. The number of free coordinates is the number of unknowns minus the number of independent constraints.'],
    ['mm09-projections','For point p and line direction v, find the closest point by multiplying v by (p·v)/(v·v). Subtract it from p, then sum the squares of the residual coordinates.'],
    ['mm14-svd','Call the singular values a and b. The sum of their squares a²+b² is the squared Frobenius norm. Their product ab is the absolute determinant. Use (a±b)² = a²+b²±2ab to recover the sum and difference.'],
    ['mm17-gradients','Differentiate with respect to x and y separately, then evaluate at the starting point. Divide the displacement vector by its length before taking its dot product with the gradient.'],
    ['mm21-multivariate-gaussian','Convert correlation to covariance by multiplying by both standard deviations. For aX+bY use a²Var(X)+b²Var(Y)+2ab Cov(X,Y).'],
    ['mm23-gradient-descent','Write the new point as the starting point minus t times its gradient. Substitute that point into the objective. Set the derivative of this one-variable quadratic to zero.'],
    ['mm27-least-squares-projection','Differentiate each squared residual with respect to b. The penalty λb² adds 2λb to that derivative. Collect the terms in b, then set the total derivative to zero.'],
    ['mm28-pca','Try the directions (1,1) and (1,−1). Multiply each by the covariance matrix to find its scale factor. Divide the larger factor by the sum of both.'],
    ['mm30-mixtures','Use one unit of density for the second component. Scale the first density by the given ratio. Multiply each by its mixture weight and divide the first weighted value by their sum.'],
    ['mm32-svm-margin','Find the Euclidean length of the normal w. In canonical scaling the planes sit one score unit above and below the boundary. Divide their score separation by that length.']
  ],
  modelling: [
    ['m08-ppc','For a Beta(a,b) prior add successes to a and failures to b. The next success has probability a/(a+b) using the updated values. For two successes multiply by the next probability after adding one more success to a.'],
    ['m11-linear-regression','The original intercept is the mean when x is zero. Find the corresponding standardised z first, then evaluate the mean at that z.'],
    ['m13-spurious','The regression slope is Cov(X,Y)/Var(X). Expand both terms using U and V. Independence makes the cross-covariance zero.'],
    ['m26-continuous-interactions','Group the terms containing x. Their combined coefficient is the slope at fixed z. Evaluate it at the end and subtract its value at the start.'],
    ['m29-diagnostics','Multiply the number of chains by draws per chain. Divide that total by one plus twice the sum of positive-lag autocorrelations.'],
    ['m31-logistic','Turn the baseline probability p into odds p/(1−p). Multiply by the exponential of the change in log odds. Turn the resulting odds o back into probability with o/(1+o).'],
    ['m38-partial-pooling','For each mean, use the reciprocal of its variance as its precision. Sum the products of means and precisions, then divide by the sum of the precisions.'],
    ['m54-censored-survival','Count observed events in the numerator. In the denominator add all observed time at risk, including time up to censoring.']
  ],
  causal: [
    ['c04-counterfactuals','Infer U from the observed X equation first. Replace just the X equation by the intervention. Evaluate the original Y equation with this new X and the same U.'],
    ['c10-backdoor','Cross out descendants of X. From the remaining variables list the subsets, including the empty set. Keep a subset only if it blocks every path starting with an arrow into X.'],
    ['c11-frontdoor','For each exposure, average the two standardised risks using its mediator probabilities p and 1−p. Subtract the average under exposure zero from the average under exposure one.'],
    ['c16-propensity-ipw','For treated units add outcome divided by propensity. For controls subtract outcome divided by one minus propensity. Divide the total by the number of surveyed units.'],
    ['c25-pc','Write an arrow above each gap. Reject any sequence with two arrows pointing into the same middle node. Count the remaining sequences, including those pointing entirely one way.']
  ]
};

export function guardianNote(island,unit) {
  const [id,method]=notes[island][unit];
  return {id,title:commission(id).title,method};
}
