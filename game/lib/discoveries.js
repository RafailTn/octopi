// Things left on the islands to be found: a page, an instrument, an
// inscription. Each is a few true sentences about where an idea of the course
// came from, with its source, set in the district that teaches the idea.
// Finding one writes it into the field journal and does nothing else: no ink,
// no damage, no mastery. Pure data.
//
// Every entry is checked against the work it cites; nothing is quoted, so the
// wording here is ours.

export const FINDS = [
  // ---- Driftwood Isle (Foundations)
  { id: 'bernoulli-1713', island: 'foundations', title: 'A page of the Ars Conjectandi', where: 'Wedged behind a stone at the foot of the light, dry in its oilcloth: a printed page.',
    text: ['Jacob Bernoulli proved the first law of large numbers: repeat a chance trial often enough and the share of successes is very likely to lie close to the true probability.', 'He wrote that he had turned the problem over for twenty years. The book was printed in 1713, eight years after he died.'],
    source: 'Jacob Bernoulli, Ars Conjectandi (1713), part four.' },
  { id: 'kolmogorov-1933', island: 'foundations', title: 'Three lines cut in slate', where: 'A slate leans in the grass. Three short lines are cut into it, and a date.',
    text: ['In 1933 Andrey Kolmogorov set probability on three rules: no probability is negative, the probability that something happens is one, and the probabilities of events that cannot happen together add up.', 'Everything else in the subject, conditional probability and the law of large numbers included, is derived from those.'],
    source: 'A. N. Kolmogorov, Grundbegriffe der Wahrscheinlichkeitsrechnung (1933).' },
  { id: 'laplace-1774', island: 'foundations', title: 'A memoir on causes', where: 'In a tin box above the tide line: a memoir, its margins full of sums.',
    text: ['In 1774 Pierre-Simon Laplace asked the question backwards: given what happened, how probable is each cause that could have produced it?', 'From it comes his rule of succession. If every success rate starts out equally credible, then after s successes in n trials the chance that the next is a success is (s + 1) / (n + 2).'],
    source: 'P.-S. Laplace, Mémoire sur la probabilité des causes par les événements (1774).' },
  { id: 'gosset-1908', island: 'foundations', title: 'A brewer\'s notebook', where: 'A notebook with a cork for a bookmark. The name on the cover is only "Student".',
    text: ['William Sealy Gosset worked for the Guinness brewery in Dublin, where samples were small: a few batches of barley, not hundreds.', 'In 1908 he worked out how far the mean of a small sample can stray when its spread also has to be estimated from the same few values. The brewery did not let its staff publish under their own names, so he signed the paper "Student".'],
    source: 'Student, "The probable error of a mean", Biometrika 6 (1908).' },
  { id: 'fisher-1935', island: 'foundations', title: 'Eight cups', where: 'On the station\'s table, eight cups stand in a row, numbered in chalk on the board beneath.',
    text: ['Ronald Fisher described a test of a claim: that a taster can tell whether the milk or the tea went into the cup first. Eight cups, four made each way, served in random order.', 'There are 70 ways to pick four cups out of eight, so someone who is only guessing names all four correctly once in 70 tries. Random order is what makes that number hold.'],
    source: 'R. A. Fisher, The Design of Experiments (1935), chapter 2.' },
  // ---- The Lattice (Mathematics for machine learning)
  { id: 'cayley-1858', island: 'maths', title: 'A memoir on matrices', where: 'Set into the base of the frame, a brass plate engraved with a square of letters.',
    text: ['In 1858 Arthur Cayley treated a square array of numbers as a single thing that can be added and multiplied, and worked out its algebra.', 'The same memoir states that a square matrix satisfies its own characteristic equation, which he checked for two-by-two and three-by-three matrices. The word "matrix" had been chosen by his friend James Joseph Sylvester in 1850.'],
    source: 'A. Cayley, "A memoir on the theory of matrices", Philosophical Transactions 148 (1858).' },
  { id: 'descartes-1637', island: 'maths', title: 'Two rulers at a right angle', where: 'Two bronze rulers are fixed in the flags at a right angle, with a curve scratched between them.',
    text: ['In an appendix to a book of 1637, René Descartes described curves by equations between two lengths, so that a question about a shape became a question about an equation.', 'Pierre de Fermat had reached the same idea in the same years. Coordinates are what let a later age write a point as a vector.'],
    source: 'R. Descartes, La Géométrie (1637).' },
  { id: 'cauchy-1847', island: 'maths', title: 'A note on going downhill', where: 'A folded note is pushed into a crack at the bottom of a flight of steps.',
    text: ['In 1847 Augustin-Louis Cauchy gave a way to solve a set of equations by turning it into a quantity to be made small.', 'From where you stand, move a short way in the direction in which that quantity falls fastest, the opposite of its gradient, and repeat. It is the method now called gradient descent.'],
    source: 'A.-L. Cauchy, "Méthode générale pour la résolution des systèmes d\'équations simultanées", Comptes rendus 25 (1847).' },
  { id: 'legendre-1805', island: 'maths', title: 'An appendix on comets', where: 'Behind the column, a few pages on the orbits of comets, with one appendix much thumbed.',
    text: ['In 1805 Adrien-Marie Legendre published a rule for fitting a curve to more observations than it has unknowns: choose the values that make the sum of the squared errors smallest.', 'Carl Friedrich Gauss published the same method in 1809, said he had used it since 1795, and tied it to errors that follow the normal curve.'],
    source: 'A.-M. Legendre, Nouvelles méthodes pour la détermination des orbites des comètes (1805), appendix.' },
  { id: 'pearson-1901', island: 'maths', title: 'The line of closest fit', where: 'A sheet pinned under a pebble: a cloud of dots and one line drawn through its length.',
    text: ['In 1901 Karl Pearson asked for the line that lies closest to a cloud of points, measuring each distance at a right angle to the line, not straight up and down.', 'That line points along the direction in which the points vary most. It is the first principal component; Harold Hotelling gave the method that name in 1933.'],
    source: 'K. Pearson, "On lines and planes of closest fit to systems of points in space", Philosophical Magazine 2 (1901).' },
  { id: 'dempster-1977', island: 'maths', title: 'Two steps, repeated', where: 'Two stones stand a pace apart, each with one letter cut in it: E, and M.',
    text: ['In 1977 Arthur Dempster, Nan Laird and Donald Rubin named a method for fitting a model when part of the data is missing or hidden.', 'Guess the hidden part from the current fit, refit as though the guess were data, and repeat. They showed that each round can only raise the likelihood, or leave it where it is.'],
    source: 'A. P. Dempster, N. M. Laird and D. B. Rubin, "Maximum likelihood from incomplete data via the EM algorithm", Journal of the Royal Statistical Society B 39 (1977).' },
  { id: 'cortes-vapnik-1995', island: 'maths', title: 'A margin with slack', where: 'On the observatory wall someone has chalked two rows of dots and a road between them.',
    text: ['A separating line with the widest possible margin had been studied since the 1960s, but real data seldom separate cleanly.', 'In 1995 Corinna Cortes and Vladimir Vapnik let some points fall inside the margin or on the wrong side, at a price, and found the line that balances a wide margin against that price.'],
    source: 'C. Cortes and V. Vapnik, "Support-vector networks", Machine Learning 20 (1995).' },
  // ---- Golem Reef (Statistical modelling)
  { id: 'bayes-1763', island: 'modelling', title: 'An essay, sent by a friend', where: 'In the hut, an essay lies open with a covering letter from another hand.',
    text: ['Thomas Bayes left an essay on a problem: after seeing how often something has happened, how probable is it that its chance lies between two given values?', 'He died in 1761. His friend Richard Price found the essay among his papers and had it read to the Royal Society, which printed it in 1763.'],
    source: 'T. Bayes, "An essay towards solving a problem in the doctrine of chances", Philosophical Transactions 53 (1763).' },
  { id: 'galton-1886', island: 'modelling', title: 'A table of heights', where: 'A table of figures is pasted inside the gauge house door: parents down the side, children across.',
    text: ['Francis Galton compared the heights of adult children with the heights of their parents. Children of very tall parents were tall, but on average less so; children of very short parents were short, but less so.', 'He called it regression towards mediocrity. The word regression has stayed with the method, long after its meaning changed.'],
    source: 'F. Galton, "Regression towards mediocrity in hereditary stature", Journal of the Anthropological Institute 15 (1886).' },
  { id: 'simpson-1951', island: 'modelling', title: 'Two tables that disagree with their sum', where: 'Two small tables are carved side by side on a post, and under them a third.',
    text: ['In 1951 Edward Simpson set out how an association that holds within each of two groups can vanish, or turn the other way, when the groups are added together.', 'Udny Yule had noticed the same thing in 1903. Which table to believe cannot be read from the numbers alone; it depends on how the groups came about.'],
    source: 'E. H. Simpson, "The interpretation of interaction in contingency tables", Journal of the Royal Statistical Society B 13 (1951).' },
  { id: 'akaike-1974', island: 'modelling', title: 'A fit, less a penalty', where: 'A card is tucked under the middle stone: a sum, and one term crossed out and written again.',
    text: ['A model with more parameters always fits the data it was built on at least as well. In 1974 Hirotugu Akaike showed how much of that is flattery.', 'His criterion takes the fit and subtracts a penalty of one unit for every parameter, as an estimate of how well the model will predict data it has not seen.'],
    source: 'H. Akaike, "A new look at the statistical model identification", IEEE Transactions on Automatic Control 19 (1974).' },
  { id: 'metropolis-1953', island: 'modelling', title: 'A walk that keeps accounts', where: 'In the hut, a punched tape hangs from a nail, and a page of instructions beside it.',
    text: ['In 1953 five physicists at Los Alamos, Nicholas Metropolis, Arianna and Marshall Rosenbluth, and Augusta and Edward Teller, described a random walk for a computer.', 'Propose a small move; always accept it if it leads somewhere more probable, and otherwise accept it only some of the time. The places visited then turn up in proportion to their probability. Wilfred Hastings generalised it in 1970.'],
    source: 'N. Metropolis and others, "Equation of state calculations by fast computing machines", Journal of Chemical Physics 21 (1953).' },
  { id: 'nelder-1972', island: 'modelling', title: 'One frame for many models', where: 'Down the well rope, a tin: inside, a paper with three models set in one column.',
    text: ['In 1972 John Nelder and Robert Wedderburn showed that ordinary regression, logistic regression for yes-or-no outcomes and Poisson regression for counts are one kind of model.', 'Each joins a straight-line predictor to the mean of the outcome through a link function, and all of them can be fitted by the same repeated weighted least squares.'],
    source: 'J. A. Nelder and R. W. M. Wedderburn, "Generalized linear models", Journal of the Royal Statistical Society A 135 (1972).' },
  { id: 'stein-1956', island: 'modelling', title: 'Borrowing from the others', where: 'On the hut\'s shelf, three jars of different heights, and a note propped against them.',
    text: ['In 1956 Charles Stein proved something few believed: to estimate three or more unrelated means at once, the separate averages are not the best you can do.', 'Pulling every estimate a little towards a common point gives a smaller total squared error, whatever the true means are. Willard James and Stein gave the estimator in 1961. Partial pooling in multilevel models rests on the same idea.'],
    source: 'C. Stein, "Inadmissibility of the usual estimator for the mean of a multivariate normal distribution", Proceedings of the Third Berkeley Symposium (1956).' },
  { id: 'box-1976', island: 'modelling', title: 'On models and elaboration', where: 'The last stone has a paper weighted on top of it, soft from the rain.',
    text: ['In 1976 George Box wrote that no model is correct, so a scientist cannot reach a correct one by adding more and more detail.', 'The useful question, he argued, is where a model is wrong in ways that matter, and the sensible answer is to worry about those and leave the rest.'],
    source: 'G. E. P. Box, "Science and statistics", Journal of the American Statistical Association 71 (1976).' },
  // ---- Arrowhead Keys (Causal inference)
  { id: 'snow-1854', island: 'causal', title: 'A map with a pump on it', where: 'Rolled in a pipe by the works: a street map, a bar drawn at each house.',
    text: ['During the cholera outbreak of 1854 in Soho, London, John Snow marked each death on a map; they gathered round the water pump in Broad Street, and the parish had its handle taken off.', 'His stronger evidence came from south London, where two companies piped water to houses in the same streets, one drawing it from a far dirtier stretch of the Thames. Which company a house had was close to chance, and the death rates differed many times over.'],
    source: 'J. Snow, On the Mode of Communication of Cholera, second edition (1855).' },
  { id: 'wright-1921', island: 'causal', title: 'Arrows between boxes', where: 'Painted on the sluice gate, fading: boxes joined by arrows, a number on each arrow.',
    text: ['In 1921 the geneticist Sewall Wright drew his assumptions about what causes what as a diagram of arrows, and put a coefficient on each arrow.', 'With the diagram he could work out what correlation each pair of variables should show, and so test a causal account against data. It is the ancestor of the causal graphs used here.'],
    source: 'S. Wright, "Correlation and causation", Journal of Agricultural Research 20 (1921).' },
  { id: 'neyman-1923', island: 'causal', title: 'Yields that were never grown', where: 'In the wheel house, a ledger of field plots. Half the columns are empty.',
    text: ['In 1923 Jerzy Neyman, writing about field trials, gave every plot a yield for each variety it might have been sown with. Only one of them is ever seen: the one for the variety actually sown.', 'An effect is a difference between two of those yields for the same plot. Donald Rubin carried the idea beyond randomised trials in 1974. Neyman\'s paper was in Polish and was translated into English only in 1990.'],
    source: 'J. Splawa-Neyman, "On the application of probability theory to agricultural experiments" (1923); English translation in Statistical Science 5 (1990).' },
  { id: 'rosenbaum-1983', island: 'causal', title: 'One number in place of many', where: 'A slate hangs by the gate: a long list of traits on the left, a single figure on the right.',
    text: ['In 1983 Paul Rosenbaum and Donald Rubin defined the propensity score: the probability that a unit receives the treatment, given everything measured about it beforehand.', 'They showed that among units with the same score, treated and untreated have the same spread of those measured traits. It does nothing for traits that were never measured.'],
    source: 'P. R. Rosenbaum and D. B. Rubin, "The central role of the propensity score in observational studies for causal effects", Biometrika 70 (1983).' },
  { id: 'spirtes-1993', island: 'causal', title: 'Start with every edge', where: 'On the last key, pegs are set in a board with a thread between every pair. Some threads have been cut.',
    text: ['Peter Spirtes and Clark Glymour gave a way to recover a causal graph from data, called PC after their first names.', 'Begin with every pair of variables joined. Remove a join whenever the two are independent given some set of the others, then use the pattern of what was removed to point the arrows that can be pointed. It needs strong assumptions, among them that no common cause is hidden.'],
    source: 'P. Spirtes, C. Glymour and R. Scheines, Causation, Prediction, and Search (1993).' },
];

const BY_ID = new Map(FINDS.map(f => [f.id, f]));
export const findById = id => BY_ID.get(id) || null;

// What is said when a landmark is looked at.
export const LOOK = {
  lighthouse: 'The lamp turns whether or not anyone is watching. From up there the other islets are easy to make out, and the bridges between them.',
  observatory: 'The dome is open on a slit of sky. Whoever built it wanted to check what they had worked out.',
  hut: 'A research hut. Notebooks are stacked by the window, every page dated.',
  vane: 'The cups spin and the arrow swings. Someone has been writing down the wind at the same hour every day.',
  gauge: 'A staff marked in hand-widths, and a float that rides the water. The readings are chalked on the frame.',
  wheel: 'The wheel turns because the channel runs, and the channel runs because the sluice above it is open.',
  sluice: 'A gate across a channel. Lift it and what is downstream changes; nothing upstream does.',
  orrery: 'Brass worlds on brass arms. Turn the handle and every one of them moves by rule.',
  column: 'A column, broken off. The flutes are cut true, each the same distance from the next.',
  stones: 'Old stones, set upright in a row. The gaps between them are equal to a finger\'s width.',
  well: 'The rope is new. People still come here.',
  stage: 'A stage for drying the catch. The fish are hung in the order they came out of the net.',
};
