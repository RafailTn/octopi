import { calculate as calc, classify, decide } from './questions.js';

export const maths = {
  'mm01-systems'(a,b,c,id) {
    if (id === 'classify-parallel') return decide(
      `Two crews put chalk marks on the same frame. The first requires x + y = ${a}. The second requires ${b}x + ${b}y = ${a*b+1}. Where can the beam meet both marks?`,
      'Scale both sides of the first equation by the same factor. The second crew has moved the line by one mark.',
      'Nowhere.', 'At exactly one point.', 'Anywhere along the first line.');
    if (id === 'make-infinitely-many') return calc(
      `The carpenter fixes two rails at u + ${a}v = ${b} and ${c}u + ${a*c}v = ${b*c}. You may move the sliders continuously.`,
      'The two rails lie on the same line. Choose one coordinate freely and use the first equation to recover the other.',
      ['How many independent settings can you choose while satisfying both rails?', 1]);
    if (id === 'line-through-two-points') return calc(
      `The sight height h follows h = p + qt. At time 1 it reads ${a+b} and at time 3 it reads ${a+3*b}.`,
      'The change in height over two time units gives twice the slope. Use the first reading to recover the intercept.',
      ['What was the height at time zero?', a],
      ['How many units of height are gained per time unit?', b]);
    if (id === 'check-new-receipts') return decide(
      `The café estimates prices from ${a*10} rounded receipts. Two lists fit them equally well. Which check compares how well they predict a new bill?`,
      'Use receipts that played no part in estimating either list and score both lists on the same bills.',
      'Compare their errors on a fresh stack of receipts.', 'Compare their errors on the original receipts again.', 'Choose the list with the most decimal places.');
    return calc(`Two beam crews report x + y = ${a+b} and x − y = ${a-b}.`,
      'Adding the equations cancels y. Subtracting the second from the first cancels x.',
      ['What horizontal offset x satisfies both reports?', a],
      ['What vertical offset y satisfies both reports?', b],
      [`A third crew reports ${c}x + y = k. What k makes all three reports consistent?`, c*a+b]);
  },
  'mm02-matrices'(a,b,c,id) {
    if (id === 'check-inverse') return calc(
      `A lens sends (x, y) to (x + ${a}y, y). The beam emerges at (${a*b+c}, ${b}).`,
      'The second coordinate passes straight through. Undo the shift of the first coordinate using that unchanged value.',
      ['What was the incoming x coordinate?', c]);
    if (id === 'no-inverse') return decide(
      `A linear plate sends both (0, 0) and (${a}, 1) to the origin. Could a second plate always restore the original point?`,
      'A single output already has two possible inputs. An inverse would have to recover each one uniquely.',
      'No. The output has lost information about the input.', 'Yes. Every square matrix can be undone.', 'Yes. Sending the origin to itself guarantees an inverse.');
    if (id === 'score-all-rows') return calc(
      `Each row of a survey log counts clear and blurred images. A clear image earns ${b} points and a blurred one costs ${c}. The last two rows read (${a}, 1) and (2, ${b}).`,
      'Multiply the two counts in each row by the same signed weights and add within the row.',
      ['What is the score for the first of these two rows?', a*b-c],
      ['What is the total score for these two rows?', (a+2)*b-(b+1)*c]);
    if (id === 'product-gf') return calc(
      `The frame first stretches x by a factor of ${a}, leaving y fixed. A mirror then swaps the two coordinates. A ray starts at (${b}, ${c}).`,
      'Write down the two coordinates after the stretch and then exchange their places.',
      ['Where does the ray finish on the y scale?', a*b]);
    return calc(`Plate A maps (x, y) to (x + ${a}y, y). Plate B maps (x, y) to (x, ${b}y). A ray starts at (1, ${c}).`,
      'Use the output of the first plate as the input to the second.',
      ['What is the final x coordinate after A then B?', 1+a*c],
      ['What is the final x coordinate after B then A?', 1+a*b*c],
      ['How much larger is x for B then A than for A then B?', a*c*(b-1)]);
  },
  'mm03-elimination': (a,b,c) => calc(`A surveyor reduces three sight lines to x + y + z = ${a+b+c}, y + 2z = ${b+2*c} and 3z = ${3*c}.`,
    'Start with the last row and substitute upward.',
    ['Find x.', a], ['Find y.', b], ['Find x + z.', a+c]),
  'mm04-span-independence': (a,b,c) => calc(`The beam carriage can move along u = (1, ${b}) and v = (${a}, ${a*b}).`,
    'Write v as a multiple of u. Every reachable point lies on that same line.',
    [`If (${a+c}, y) lies in their span, what is y?`, (a+c)*b],
    [`What k makes ku + ${c}v the zero vector?`, -c*a]),
  'mm05-basis-rank': (a,b) => calc(`A plate has ${a+b} control columns. Exactly ${a} of them form a basis for its output space. Every other column is a combination of those basis columns.`,
    'Rank counts basis columns. The dimension of the kernel is the number of inputs minus the rank.',
    ['How many independent directions in the input leave the beam fixed?', b],
    [`If ${b} new independent output directions are added, what is the new rank?`, a+b]),
  'mm06-linear-maps': (a,b,c) => calc(`The Academy lens maps (x, y) to (x − ${a}y, ${b}x − ${a*b}y).`,
    'Both output coordinates vanish when x equals the coefficient of y in the first subtraction times y.',
    [`What x sends (x, ${c}) to the origin?`, a*c],
    [`What y sends (${a*(b+c)}, y) to the origin?`, b+c],
    [`What is the second output coordinate for (${a+c}, 1)?`, b*c]),
  'mm34-affine-spaces': (a,b,c) => calc(`A mirror scale stretches a position by ${a} and then adds ${b} marks. A second scale only adds ${c} marks.`,
    'Apply each shift in sequence. A shift made before a stretch gets stretched too.',
    ['Starting at 2, where do you end after the first scale then the second?', 2*a+b+c],
    ['Starting at 2, where do you end after the second scale then the first?', a*(2+c)+b],
    ['How much higher is the second-then-first reading than the first-then-second reading?', c*(a-1)]),
  'mm07-norms-inner-products'(a,b,c,id) {
    if (id === 'length-under-inner-product') return calc(
      `The glazier’s ruler gives the inner product of u and v as ${a}u₁v₁ + u₂v₂. The mount shifts by (${b}, ${c}).`,
      'For squared length, pair the displacement with itself using the glazier’s weights.',
      ['What is the squared length of that shift on this ruler?', a*b*b+c*c]);
    if (id === 'which-matrix-inner-product') return decide(
      `The depot is choosing a ruler for a plate ${a} units wide. Each candidate has squared length L² for (x, y). Which is positive for every nonzero displacement?`,
      'Try a movement along each coordinate axis. A valid squared length must be strictly positive on each, and these rules have no cross terms.',
      `${a}x² + y²`, `${a}x² − y²`, `${a}x²`);
    if (id === 'nearest-neighbour-two-norms') return decide(
      `From the origin you can walk along the grid or send a beam straight through. The north mirror is at (0, ${3*a}). The diagonal mirror is at (${2*a}, ${2*a}). Which is closer by each route?`,
      'Compare the sums of coordinate lengths for walking and the sums of squared coordinates for the beam.',
      'Walk to the north mirror. Send the beam to the diagonal one.', 'Use the north mirror for both.', 'Use the diagonal mirror for both.');
    return calc(`The mirror rail runs from (${c}, 1) to (${c+a}, ${b+1}) on a square grid.`,
      'Use the coordinate differences. Euclidean distance squares them before summing. City-block distance sums absolute differences.',
      ['What is the Euclidean distance between the ends?', Math.hypot(a,b)],
      ['How long is the shortest route along grid lines?', a+b],
      ['What is the squared Euclidean distance?', a*a+b*b]);
  },
  'mm08-angles-orthogonality'(a,b,c,id) {
    if (id === 'cauchy-schwarz-equality') return calc(
      `An arrow of length ${a} can turn freely. A fixed vane has length ${b}.`,
      'The dot product reaches its lower bound when the arrow points directly against the vane.',
      ['What is the smallest possible dot product of the arrow and the vane?', -a*b]);
    if (id === 'independent-versus-orthogonal') return decide(
      `The mirror stand moves along (1, 0) and (${a}, 1). Which description fits these directions in the usual plane?`,
      'Check whether either direction is a multiple of the other, then compute the dot product.',
      'Independent, with a nonzero dot product.', 'Independent and perpendicular.', 'Both on the same line through the origin.');
    if (id === 'orthogonal-under-other-inner-product') return calc(
      `The new sight uses the inner product ${a}u₁v₁ + u₂v₂. An arm points along (1, 1).`,
      'Set the weighted inner product of the arm and the second direction to zero.',
      [`What y makes (${b}, y) perpendicular to the arm on this sight?`, -a*b]);
    if (id === 'cosine-similarity-documents') return calc(
      `A chart index counts the words “snow” and “ice”. One description gives counts (${a}, 0) and a second gives (3, 4).`,
      'Divide the dot product by both vector lengths. Repeating every word in one description leaves its direction unchanged.',
      ['What is their cosine similarity?', 3/5]);
    return calc(`A survey vane points along (${a}, 1). The crew needs a perpendicular direction in the ordinary Euclidean plane.`,
      'Make the dot product of the two directions zero.',
      [`What y makes (${b}, y) perpendicular to the vane?`, -a*b],
      [`What x makes (x, −${a*c}) perpendicular to the vane?`, c]);
  },
  'mm09-projections': (a,b,c) => calc(`A reflection lands at (${a}, ${b+c}). The mirror rail is the line spanned by (1, 1).`,
    'The projection coefficient is the dot product with the direction divided by its squared length.',
    ['What multiple of (1, 1) is closest to the reflection?', (a+b+c)/2],
    ['What is the x coordinate of the reflection minus the x coordinate of its projection?', (a-b-c)/2]),
  'mm35-complements-function-spaces': (a,b,c) => calc(`A mirror lies in the plane x + y = ${a}. A beacon stands at (${a+b}, ${c}, 1).`,
    'Divide the absolute error in the plane equation by the length of its normal (1, 1, 0).',
    ['What is the perpendicular distance to the mirror?', (b+c)/Math.SQRT2],
    ['What is the square of that distance?', (b+c)**2/2]),
  'mm10-rotations': (a,b,c) => calc(`The Academy turns a chart a quarter turn anticlockwise about the origin. A star was at (${a}, ${b}).`,
    'A quarter turn anticlockwise sends (x, y) to (−y, x) and preserves dot products.',
    ['What is the star’s new x coordinate?', -b],
    [`Another star was at (1, ${c}). What is the dot product of their two position vectors after the turn?`, a+b*c],
    ['What is the sum of the new coordinates?', a-b]),
  'mm11-determinant-trace'(a,b,c,id) {
    if (id === 'build-negative-determinant') return calc(
      `A wax seal must reverse orientation and multiply area by ${a*b}. The first diagonal entry of its diagonal matrix is ${a}.`,
      'Multiply the diagonal entries to get the signed determinant. A reversal requires a negative sign.',
      ['What must the second entry be?', -b]);
    if (id === 'determinant-rules') return calc(
      `Two stamps have determinants ${a} and −${b}. The clerk makes a single plate that applies both stamps in sequence.`,
      'The determinant of a product is the product of the determinants. Keep the signs.',
      ['What is the determinant of the new plate?', -a*b]);
    if (id === 'large-entries-zero-determinant') return decide(
      `A brass stamp has columns (${a}, ${b}) and (${2*a}, ${2*b}). What happens to a square of wax?`,
      'Compare the two columns. Two sides that land on the same line enclose zero area.',
      'It flattens to a segment.', 'It keeps its original area.', 'It doubles its area.');
    return calc(`The axle map has rows (${a}, ${c}) and (0, −${b}).`,
      'For a triangular matrix the determinant multiplies the diagonal entries. The trace adds them.',
      ['What is the signed determinant?', -a*b], ['What is the trace?', a-b],
      [`What area does a patch of area ${c} cover after the map?`, c*a*b]);
  },
  'mm12-eigenvectors'(a,b,c,id) {
    if (id === 'which-is-eigenvector') return decide(
      `A plate has two distinct eigenvalues. The line for eigenvalue ${a} runs through (1, −2). Which other vector has that same eigenvalue?`,
      'A nonzero multiple of the original vector lies on the same eigenline. The zero vector cannot be an eigenvector.',
      `(−${a}, ${2*a})`, '(0, 0)', `(${a}, ${2*a})`);
    if (id === 'no-real-direction') return decide(
      `A lens turns every arrow by a quarter turn and multiplies its length by ${a}. Which real line through the origin stays on itself?`,
      'A quarter turn takes every nonzero vector to a perpendicular direction, even after scaling.',
      'No real line.', 'Only the horizontal axis.', 'Both diagonals, each on itself.');
    if (id === 'repeated-multiplication') return calc(
      `The axle multiplies a particular arrow by ${a} every turn. It starts at length ${b}.`,
      'Each turn applies another copy of the same eigenvalue to this arrow.',
      [`What is the length after ${c} turns?`, b*a**c]);
    return calc(`An axle map has rows (${a+b}, ${b}) and (${b}, ${a+b}).`,
      'Try the directions (1, 1) and (1, −1). Each output is a multiple of its input.',
      ['What is its larger eigenvalue?', a+2*b], ['What is its smaller eigenvalue?', a],
      ['By what factor do two applications scale the vector (1, 1)?', (a+2*b)**2]);
  },
  'mm13-cholesky-diagonalisation': (a,b,c) => calc(`The Still Engine has a Cholesky factor L with rows (${a}, 0) and (${b}, ${c}). Its covariance is L times its transpose.`,
    'Each covariance entry is the dot product of two rows of L.',
    ['What is the covariance between the two gauges?', a*b],
    ['What is the variance of the second gauge?', b*b+c*c],
    ['What is the determinant of the covariance matrix?', (a*c)**2]),
  'mm14-svd': (a,b) => calc(`A projection lantern has diagonal entries −${a+b} and ${b} and zeros off the diagonal.`,
    'For a diagonal map, singular values are the absolute diagonal entries, sorted from largest to smallest.',
    ['What is the maximum stretch of a unit vector?', a+b],
    ['What is the ratio of largest to smallest singular value?', (a+b)/b],
    ['What is the sum of squared singular values?', (a+b)**2+b*b]),
  'mm15-low-rank': (a,b,c) => calc(`The lantern compresses a chart with singular values ${a+b+c}, ${b+c}, ${c} and no others. It keeps the largest values first.`,
    'The squared Frobenius error sums the squares of all discarded singular values.',
    ['What is the squared Frobenius error at rank one?', (b+c)**2+c*c],
    ['What is the squared Frobenius error at rank two?', c*c],
    ['How much squared error does keeping a second component remove?', (b+c)**2]),
  'mm16-derivatives-taylor': (a,b) => calc(`The orrery’s timing curve is f(x) = ${a}x² + ${b}x. Approximate it near x = 1.`,
    'The tangent uses the value at 1 plus the derivative there times the displacement.',
    ['What is the tangent slope at 1?', 2*a+b],
    ['What value does the tangent predict at x = 1.5?', 2*a+1.5*b],
    ['How far above the tangent is the true curve at x = 1.5?', a/4]),
  'mm17-gradients': (a,b,c) => calc(`A clock has loss L(x, y) = ${a}x² + ${b}y². Its current setting is (${c}, 1).`,
    'Differentiate each squared term with respect to its own coordinate. A directional derivative uses a unit direction.',
    ['What is the x component of the gradient?', 2*a*c],
    ['What is the directional derivative toward (3/5, 4/5)?', (6*a*c+8*b)/5],
    ['What is the y component of the steepest descent vector −∇L?', -2*b]),
  'mm18-jacobians': (a,b,c) => calc(`A dial maps (x, y) to (${a}x + y, ${b}y²). Evaluate it at (1, ${c}).`,
    'Put each output’s partial derivatives in a row. The absolute determinant gives the local area multiplier.',
    ['What is the local area multiplier?', 2*a*b*c],
    ['What is the derivative of the second output with respect to y?', 2*b*c]),
  'mm36-matrix-gradients': (a,b,c) => calc(`A chart has ${a} rows and ${b} columns of adjustable weights. The loss is the sum of their squares. Every weight currently equals ${c}.`,
    'Each entry has derivative twice that weight. A scalar loss has one derivative per adjustable entry.',
    ['How many entries in the gradient are nonzero?', a*b],
    ['What is the sum of the gradient entries?', 2*c*a*b]),
  'mm19-backpropagation': (a,b,c) => calc(`An orrery sends x through two arms, u = ${a}x and v = ${b}x. Its error is ${c}u + v.`,
    'Multiply local derivatives along each path, then add contributions where the paths meet.',
    ['What is the derivative of the error with respect to x?', a*c+b],
    ['How much of that derivative comes through u alone?', a*c]),
  'mm20-hessians': (a,b,c) => calc(`The dial’s loss is ${a+b}x² − ${b}y². Both first derivatives vanish at the origin.`,
    'The Hessian is diagonal here. Differentiate twice along each axis and keep the sign.',
    ['What is the smaller Hessian eigenvalue?', -2*b],
    ['What is the trace of the Hessian?', 2*a],
    [`What is the change in loss for a move from the origin to (0, ${c})?`, -b*c*c]),
  'mm40-expectation-independence': (a,b,c) => calc(`Independent survey errors X and Y have variances ${a} and ${b}. The Academy combines them as ${c}X + Y.`,
    'Square each coefficient before weighting its variance. Independence removes the covariance term.',
    ['What is the combined variance?', c*c*a+b],
    ['What is the covariance of the combined error with X?', c*a]),
  'mm21-multivariate-gaussian': (a,b,c) => calc(`Two Gaussian height errors have standard deviations ${a} and ${b} and correlation 0.${c}.`,
    'Covariance is correlation times both standard deviations. The variance of a sum includes twice the covariance. A difference subtracts it.',
    ['What is their covariance?', a*b*c/10],
    ['What is the variance of their sum?', a*a+b*b+2*a*b*c/10],
    ['What is the variance of their difference?', a*a+b*b-2*a*b*c/10]),
  'mm22-conjugacy-change-of-variables': (a,b,c) => calc(`The surveyors use a Beta(${a}, ${b}) prior for the chance of a clear sighting. They record ${c} clear and ${c+1} obscured sightings, independent given that chance.`,
    'Add clear sightings to the first shape and obscured ones to the second. Divide the updated first shape by the sum for the posterior mean.',
    ['What is the posterior mean chance of a clear sighting?', (a+c)/(a+b+2*c+1)],
    ['What is the posterior mean chance of an obscured sighting?', (b+c+1)/(a+b+2*c+1)]),
  'mm23-gradient-descent': (a,b) => calc(`The traverse brake has loss ${a}x² and starts at x = ${b}. The crew uses ordinary gradient descent.`,
    'Subtract the step size times the derivative from the current position. Here the derivative is twice the quadratic coefficient times x.',
    ['Where is the brake after one step of size 0.1?', b*(1-a/5)],
    ['Where is the brake after two steps of size 0.1 each?', b*(1-a/5)**2],
    ['What is the smallest positive step size that would reverse the sign of x in one step without reducing its magnitude?', 1/a]),
  'mm24-lagrange': (a,b) => calc(`The carriage must satisfy x + y = ${a+b}. Minimise cable strain x² + y² along that line.`,
    'At the minimum, moving one unit from one cable to the other gives zero first-order change. The two tensions must match.',
    ['What is the optimal x?', (a+b)/2],
    ['What is the minimum strain?', (a+b)**2/2],
    ['At the optimum, how fast does minimum strain increase per extra unit of required total length?', a+b]),
  'mm25-convexity': (a,b) => classify(`The brake crew compare three possible loss curves for position x.`,
    'Look at the sign of the second derivative and whether a whole interval can be flat.',
    [`L(x) = ${a}x² + ${b}x.`, 'Strictly convex with a unique minimum.'],
    [`L(x) = ${a} − ${b}x².`, 'Strictly concave with a unique maximum.'],
    [`L(x) = max(0, x − ${a}).`, 'Convex with many minimisers.']),
  'mm41-inequality-duality': (a,b) => calc(`The traverse needs x ≥ ${a}. Its cost is ${b}x². Use the Lagrangian ${b}x² + λ(${a} − x), with λ ≥ 0.`,
    'The lowest feasible x is optimal here. Set the derivative of the Lagrangian to zero there.',
    ['What is the optimal multiplier λ?', 2*a*b],
    ['What is the tightest dual lower bound on cost?', b*a*a]),
  'mm26-mle-map': (a,b,c) => calc(`A sighting succeeds ${a} times and fails ${b} times in independent trials with a common probability p. The Meridian uses a Beta(${c}, 2) prior.`,
    'The likelihood peak is the observed fraction. The posterior mode adds each prior shape minus one to its corresponding count.',
    ['What is the maximum likelihood estimate of p?', a/(a+b)],
    ['What is the maximum a posteriori estimate of p?', (a+c-1)/(a+b+c)]),
  'mm37-graphical-models': (a,b,c) => calc(`In the sky chart model, dust causes a halo. Dust occurs on ${a} in 10 nights. A halo appears on ${b} in 10 dusty nights and ${c-1} in 10 clear nights.`,
    'Multiply along each branch for a joint probability. Add the disjoint branches for a marginal probability.',
    ['What is the joint probability of dust and a halo?', a*b/100],
    ['What is the overall probability of a halo?', (a*b+(10-a)*(c-1))/100],
    ['Given a halo, what is the probability of dust?', a*b/(a*b+(10-a)*(c-1))]),
  'mm27-least-squares-projection': (a,b) => calc(`The meridian crew fit y = kx through the origin to (1, ${a}) and (2, ${b}).`,
    'Divide the sum of xy by the sum of x². A residual is the reading minus its fitted value.',
    ['What least-squares slope k do they obtain?', (a+2*b)/5],
    ['What is the residual of the first observation?', (4*a-2*b)/5],
    ['What value does the fitted line predict at x = 3?', 3*(a+2*b)/5]),
  'mm38-bayesian-linear-regression': (a,b,c) => calc(`A star has brightness y = wx + noise. The posterior for w has mean ${a} and variance ${b}. Fresh independent noise has mean zero and variance ${c}.`,
    'For a fixed x, the variance of wx is x² times the variance of w. New observations also include fresh noise.',
    ['What is the predictive variance of y at x = 2?', 4*b+c],
    ['What is the posterior variance of the noiseless mean at x = 3?', 9*b],
    ['What is the predictive mean at x = 2?', 2*a]),
  'mm28-pca': (a,b) => calc(`Two chart coordinates have the same variance ${a+b} and covariance ${b}. The Academy keeps the first principal component.`,
    'The eigenvalues are the common variance plus and minus the covariance. Divide the larger by their sum for the retained share.',
    ['What variance does the retained component have?', a+2*b],
    ['What share of the total variance is retained?', (a+2*b)/(2*(a+b))],
    ['How much variance is discarded?', a]),
  'mm29-pca-practice': (a,b) => calc(`A centred chart of ${a+1} stars has two nonzero singular values, ${a+b} and ${b}. Use sample variances with denominator n − 1.`,
    'Square singular values to obtain the relative contributions. Divide each square by n − 1 for a sample variance.',
    ['What is the first component’s sample variance?', (a+b)**2/a],
    ['What fraction of variance is lost if only the first component is kept?', b*b/((a+b)**2+b*b)]),
  'mm42-latent-pca': (a,b,c) => calc(`Two ink marks have coordinates X = ${a}Z + U and Y = −${b}Z + V. The latent Z has variance 1. Independent errors U and V each have variance ${c} and are independent of Z.`,
    'Only the shared factor contributes to covariance. Its loading is squared for a variance.',
    ['What is Cov(X, Y)?', -a*b], ['What is Var(X)?', a*a+c], ['What is Var(Y)?', b*b+c]),
  'mm30-mixtures': (a,b,c) => calc(`The sorting drum mixes grit from two beds in proportions ${a}/10 and ${10-a}/10. A grain’s likelihoods under those beds are ${b}/10 and ${c}/10, respectively.`,
    'Multiply each bed’s prior weight by its likelihood, then normalise the two products.',
    ['What is the posterior probability of the first bed?', a*b/(a*b+(10-a)*c)],
    ['What is the posterior probability of the second bed?', (10-a)*c/(a*b+(10-a)*c)]),
  'mm31-em': (a,b,c) => calc(`Two grains of sizes ${a} and ${a+c} have responsibilities ${b}/10 and 1/10 for bed A. The rest of each responsibility belongs to bed B.`,
    'An EM mean update weights each size by its responsibility and divides by the soft count. A mixture weight divides the soft count by the number of grains.',
    ['What is the updated mean size for A?', a+c/(b+1)],
    ['What is the updated mixture weight for A?', (b+1)/20],
    ['What is the updated mean size for B?', a+9*c/(19-b)]),
  'mm32-svm-margin': (a,b) => calc(`The lens sorter uses a canonical linear SVM with normal vector (${3*a}, ${4*a}) and intercept −${b}.`,
    'A unit change in score corresponds to distance one divided by the length of the normal.',
    ['How far apart are the score +1 and −1 planes?', 2/(5*a)],
    ['How far is the origin from the decision boundary?', b/(5*a)],
    ['What is the score of the lens at (1, 1)?', 7*a-b]),
  'mm33-svm-kernels': (a,b,c) => calc(`Two lens profiles are u = (${a}, 1) and v = (1, ${b}). The inspector uses K(u, v) = (u·v + ${c})².`,
    'Take the ordinary dot product first. Add the offset before squaring.',
    ['What is K(u, v)?', (a+b+c)**2], ['What is K(u, u)?', (a*a+1+c)**2],
    ['What is K(v, v)?', (b*b+1+c)**2]),
  'mm39-svm-numerical': (a,b) => calc(`A rejected lens has label −1 and score ${a}/10. The sorter charges ${b} times its hinge loss.`,
    'The hinge loss is max(0, 1 − label × score). Multiply by the penalty weight only for the charge.',
    ['What is the unweighted hinge loss?', 1+a/10],
    ['What is the weighted charge?', b*(1+a/10)],
    ['If the label were +1, what would the weighted charge be?', b*(1-a/10)]),
};
