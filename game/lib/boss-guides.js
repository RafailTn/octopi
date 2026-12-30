import { commission } from './commissions.js';

// Show the same direction on the island and in the chamber.
export function practiceSignpost(id) {
  if (id !== 'singular-shade') return '';
  return 'Projection practice · '+commission(guides[id].lesson).title+' at the Bishop’s desk on the Mirror Stair.';
}

// Access depends on territory progress. These are preparation and a worked
// example, never an extra gate. This matters when an island is visited early.
export const guides = {
  'noise-gremlin': {
    lesson:'f02-conditional', concept:'Conditioning on a clue',
    example:'Two independent fair coins give TT, TH, HT, HH. If at least one is a head, strike out TT. Two of the three remaining records have exactly one head.',
    warn:'A second bell answers from below the reef.',
    release:'The false bell stops. A distress bell answers offshore. The sea wall takes a clean flash every four beats.'
  },
  outlier:{
    lesson:'f05-summaries', concept:'Mean after a removal',
    example:'Three soundings of 3, 5 and 13 total 21. Lift 13 and two soundings remain. Their mean is (21 − 13) / 2 = 4.',
    warn:'The rope strains. One knot is still carrying the wrong load.',
    release:'The net drains. A catalogue tag catches in the mesh. The replacement was a test load. An unusually heavy catch alone is no reason to discard a reading.'
  },
  'base-rate-basilisk':{
    lesson:'f02-conditional', concept:'Conditioning on a positive test',
    example:'Try 100 seals. Ten are cracked, so 90 are sound. If the lamp flags 80% of the cracked seals and 10% of the sound ones, the two trays catch 8 and 9. Tip both into one dish. Among flags the cracked share is 8 / (8 + 9).',
    warn:'A sound vessel scrapes against the quarantine boom.',
    release:'The eye closes. Two different columns appear beneath the same red stamp.'
  },
  'forking-paths-hydra':{
    lesson:'f12-many-tests', concept:'Independent tests and complements',
    example:'Each of three bells rings independently with chance p. Exactly one rings with chance 3p(1 − p)². For the chance of two or more rings, subtract the probabilities of zero and one ring from 1.',
    warn:'The heads start counting over one another.',
    release:'The test bells fall silent. A reel clicks on in the last speaking tube. A vanished ship is still calling.'
  },
  'commutator-imp':{
    lesson:'mm02-matrices', concept:'Order of composition',
    example:'C swaps the coordinates. D triples the first coordinate. From (2, 1), CD gives C(6, 1) = (1, 6), while DC gives D(1, 2) = (3, 2). The rightmost matrix acts first on a column vector.',
    warn:'The two images of the same star drift apart.',
    release:'The double star resolves to one point. A service hatch opens under the upper lens.'
  },
  'singular-shade':{
    lesson:'mm09-projections', concept:'The nearest point on a line',
    example:'Every point with x + y = 4 casts the same shadow on the normal (1, 1). The shortest ray follows that normal to (2, 2). Compare squared lengths to avoid square roots.',
    warn:'Another ray reaches the wall. The shadow waits.',
    release:'The shadow folds into a thin line. A second axis is etched on its underside.'
  },
  'saddle-wyvern':{
    lesson:'mm20-hessians', concept:'Second derivatives and directions',
    example:'For 3x² + 2xy − y², the first x derivative is 6x + 2y. Differentiate again to get xx = 6 and xy = 2. At (0, 1) the original surface drops by one.',
    warn:'Loose scree hisses down one face of the ridge.',
    release:'A drop runs northwest and slips under a brass edge. The relief lifts. A depth mark runs beneath the surveyor’s zero.'
  },
  'dimension-leviathan':{
    lesson:'mm28-pca', concept:'Centring and the rank bound',
    example:'Subtract the column means. The observation rows now add to the zero vector. Five observations of twelve variables can support at most four independent directions, and hence at most four nonzero covariance eigenvalues.',
    warn:'The press rattles. Check the constraint on the sighting rows.',
    release:'The centring plate lifts. On the chart beneath it, someone later chose which directions to print. Even a faint direction with nonzero variance could be cut.'
  },
  'flat-prior-phantom':{
    lesson:'m04-grid', concept:'Density on a changed scale',
    example:'On a fixed bounded positive interval, a uniform density in u = √θ gives more weight to equal θ steps near the lower end. Its density on θ is proportional to |du/dθ| = 1/(2√θ). Multiply the transformed prior by the likelihood and normalise the product.',
    warn:'The scales are level only in their reflection.',
    release:'The clasp opens. One turn pays out a finger’s width of pearl thread. The next pays out twice as much. “Equal turns,” whispers the Phantom. “On which scale?”'
  },
  'overdispersion-ogre':{
    lesson:'m35-overdispersion', concept:'Two sources of variation',
    example:'A Poisson count has variance equal to its rate. Average that variance over the sites and add the variance of their rates. Try the four jars below. With mean rate 6 and variance 3, total variance is 6 + 3 = 9. The variance-to-mean ratio is 9 / 6.',
    warn:'One jar clouds over. The next is perfectly clear.',
    release:'The jars swing apart. Each bears a different bed label. A slip of tide weights comes free of the rack. “Keep the labels,” says the Ogre.'
  },
  'divergence-djinn':{
    lesson:'m29-diagnostics', concept:'Effective sample size',
    example:'For a stationary chain, add up the correlations at positive lags. Divide the number of draws by (1 + 2 × that sum). If the sum is 1/4, 600 draws carry about 400 independent draws’ worth of information about the mean.',
    warn:'One footfall returns from both sides of the cistern.',
    release:'The water traces another coast around the rim. Keep every draw. Here the echoes are autocorrelation. Divergent transitions are a separate warning about how a sampler explores the model.'
  },
  'overfit-kraken':{
    lesson:'m21-entropy', concept:'Score predictions on unseen outcomes',
    example:'For two independent unseen outcomes assigned probabilities 1/2 and 1/4, the joint probability is 1/8. Its base-two log score is −3. A larger score is better.',
    warn:'An old tide stains the scoring desk.',
    release:'The forecast that scored higher on these three tides survives. A sealed receipt washes against the forge.'
  },
  confounder:{
    lesson:'c01-confounding', concept:'Standardisation',
    example:'A ward sees risks of 8% and 28% in two groups. With a target mix of 75% and 25%, the weighted risk is 0.75 × 8% + 0.25 × 28% = 13%. Use the same mix for both wards.',
    warn:'The brass floats still compare different currents.',
    release:'A bell schedule surfaces. Its water-level column is worn away. “The ward slips tell us how sick people were before treatment. How high was the water before Maro rang?”'
  },
  'mediator-mimic':{
    lesson:'c07-assumptions-graph', concept:'Path effects in a linear model',
    example:'In an additive model X raises M by 2 per unit and M raises Y by 3. That route contributes 2 × 3 = 6 to Y per unit of X. A direct route contributes separately.',
    warn:'The same order arrives in two hands.',
    release:'The relay falls silent. Wax from the minister’s seal remains in its teeth.'
  },
  'collider-golem':{
    lesson:'c08-chains-forks-colliders', concept:'Selection on a common effect',
    example:'Two fair coins are independent. If we keep only tosses with at least one head, seeing a tail on the first now guarantees a head on the second.',
    warn:'Someone knocks from the other side of the register.',
    release:'The clerk slides back the bolt. The rejected statements are still on the steps.'
  },
  'simpsons-chimera':{
    lesson:'c01-confounding', concept:'Changing the group weights',
    example:'Two wards have success rates of 80% and 20%. If a quarter of patients went to the first, the pooled rate is 35%. Giving each ward half the weight yields 50%. The causal comparison depends on the assumptions.',
    warn:'Two voices give their totals. A third gives a different verdict.',
    release:'The beam settles. A carbon copy falls from the hollow counterweight. “These scales reversed a comparison. That paper tells you which order the council signed. Can it tell you what another order would have done?”'
  }
};
