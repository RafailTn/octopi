import { calculate as calc, classify, decide } from './questions.js';

export const modelling = {
  'm01-golems'(a,b,c,id) {
    if (id === 'reject-null-meaning') return decide(
      `A rain Golem says hail is impossible if its cloud map is right and the thermometer works. Witnesses collect hail on ${a} nights. What do the witnesses establish?`,
      'An impossible observation challenges the combined assumptions. The witnesses have yet to test the map and thermometer separately.',
      'At least one part of the prediction or its assumptions has failed.', 'The thermometer alone must have failed.', 'The cloud map alone must be wrong.');
    if (id === 'black-swan-rate') return calc(
      `Each of ${b} independent seed pods has a ${a*10}% chance of opening. The gardener promises that all will open.`,
      'Multiply the opening probabilities to find the chance of an unbroken run. Its complement includes every way the promise can fail.',
      ['What is the chance that at least one stays shut?', 1-(a/10)**b],
      ['What is the chance that the gardener’s promise holds?', (a/10)**b]);
    return decide(
      `Two makers offer different mechanisms for the lighthouse. Both assign exactly the same probability to every possible log of ${a} flashes. The watch has just one such log. What should the Keeper ask for to tell the mechanisms apart?`,
      'Evidence can separate the mechanisms only if they give different predictions for what is measured.',
      'A new measurement for which the makers predict different distributions.', 'More copies of this log.', 'A more precise count of the flashes already in the log.');
  },
  'm02-forking-data'(a,b,c,id) {
    if (id === 'update-fourth-draw') return calc(
      `After the first signals, the odds of the east lamp against the west are ${a} to ${b}. The next signal is red. Given the earlier signals, red has probability ${c}/10 in the east and 1/10 in the west.`,
      'Multiply the earlier odds by the ratio of the two chances of red, east over west.',
      ['What are the new odds of east against west? Give the ratio as a number.', a*c/b]);
    if (id === 'draws-to-half') return calc(
      `Two equally likely presses cut shell tokens. Press A cuts a star with probability 1/${a*b}. Press B also cuts stars. After one star, the odds of B against A are ${b} to one.`,
      'Equal starting odds mean the final odds are the ratio of the two star probabilities.',
      ['What is the probability that press B cuts a star?', 1/a]);
    if (id === 'factory-prior') return decide(
      `A crate comes from one of two workshops. The east workshop sent ${a} times as many crates as the west. A clerk picks a crate uniformly. Each workshop puts the same brass mark on ${b} in ten crates. The chosen crate bears the mark. What are the odds for east against west?`,
      'The stamp is equally likely at either workshop, so it leaves the supply odds unchanged.',
      `${a} to one`, 'One to one', `One to ${a}`);
    if (id === 'teabag-tin') return calc(
      `A sealed jar comes from either of two equally likely gardens. A scoop smells of mint with probability ${a}/10 from the first and 1/10 from the second. Scoops are independent given the garden. The first scoop smells of mint.`,
      'Use the first scoop to update the garden weights. Then average the two mint probabilities with those new weights.',
      ['What is the probability that the next scoop from this jar smells of mint?', (a*a+1)/(10*(a+1))]);
    return calc(`A worker sees two blue tiles from one of two equally likely kilns. Given the kiln, tiles are independent. The first kiln stamps blue with probability ${a}/10 and the second with probability 1/10.`,
      'Multiply the two blue probabilities within each kiln, then normalise across kilns.',
      ['What is the posterior probability of the first kiln?', a*a/(a*a+1)],
      ['What is the posterior probability of the second kiln?', 1/(a*a+1)]);
  },
  'm03-globe'(a,b,c,id) {
    if (id === 'order-invariance') return decide(
      `A globe lands on sea ${a} times and land ${b} times. The apprentice sorts all the sea marks to the front of the log. Which rule guarantees equal likelihood for every ordering of those counts?`,
      'With a fixed chance and independent tosses, the factors can be multiplied in any order.',
      'Each toss is independent given the same sea fraction.', 'The first spin has a 10% sea chance and later independent spins have 80%.', 'The last spin has a 90% sea chance and earlier independent spins have 20%.');
    if (id === 'tosses-for-precision') return decide(
      `The maker compares ${a} sea marks in ${2*a} independent spins with ${10*a} sea marks in ${20*a} spins. Each record starts with the same uniform prior for the sea fraction. Which record gives the narrower central 90% posterior interval?`,
      'The proportions agree. With this prior, more observations at the same half-and-half split concentrate the posterior around its centre.',
      'The longer record.', 'The shorter record.', 'The widths are equal.');
    if (id === 'small-sample-posterior') return calc(
      `The nursery records ${a} sprouts and ${b} unsprouted seeds. Each seed sprouts independently given a common chance with a uniform prior.`,
      'The uniform prior contributes one to each count. The posterior mean gives the predictive chance for one new seed.',
      ['What is the chance that the next seed sprouts?', (a+1)/(a+b+2)]);
    return calc(`A forecasting globe lands on sea ${a} times and land ${b} times. The Golem starts with a uniform prior on the sea fraction and treats spins as independent given that fraction.`,
      'A uniform prior adds one to each count for the beta posterior. Its interior peak uses the original counts.',
      ['Where does the posterior density peak?', a/(a+b)],
      ['What is the posterior mean sea fraction?', (a+1)/(a+b+2)]);
  },
  'm04-grid'(a,b,c,id) {
    if (id === 'step-prior-zero') return decide(
      `A kiln has ${a} settings. The maker gives the coldest one zero prior weight. Every setting gives positive likelihood to the next reading. What happens to the coldest setting when the maker updates?`,
      'The likelihood multiplies the prior weight at each setting before the weights are rescaled.',
      'Its weight stays zero.', 'Its weight becomes positive because the likelihood is positive.', 'The posterior cannot be calculated.');
    if (id === 'prior-pulls-peak') return calc(
      `A gauge can be on low or high. A new reading is ${a} times as likely on high as on low.`,
      'Equal final weights require the prior odds to cancel the likelihood ratio.',
      ['Which prior odds of low against high would leave the settings tied? Give the ratio as a number.', a]);
    if (id === 'data-overrule-prior') return calc(
      `The odds for dry clay against wet start at 1 to ${a}. Each independent test, given the clay type, produces a mark twice as likely on dry clay as on wet. There are ${b} such marks.`,
      'Each mark multiplies the previous odds by the same likelihood ratio.',
      ['What are the new odds of dry against wet? Give the ratio as a number.', 2**b/a]);
    if (id === 'grid-scaling') return calc(
      `The furnace team tests ${a} heat settings, ${b} door openings and ${c} firing times. Every triple is possible.`,
      'The choices multiply. To cost an extra setting, count the combinations of the other two controls.',
      ['How many triples must the team test?', a*b*c],
      ['How many extra triples would one more heat setting add?', b*c]);
    return calc(`Three settings on the forecast kiln have prior weights 1, ${a}, 2. A new reading has likelihoods 0.${b}, 0.1 and 0.${c}, respectively.`,
      'Multiply the corresponding weights and likelihoods, then divide by the sum of all three products.',
      ['What is the updated probability of the middle setting?', a/(b+a+2*c)],
      ['What is the updated probability of the last setting?', 2*c/(b+a+2*c)],
      ['What is the updated probability of the first setting?', b/(b+a+2*c)]);
  },
  'm05-quap'(a,b,c,id) {
    if (id === 'quap-output-reading') return calc(
      `A maker approximates the posterior for a pot’s firing time with a normal curve centred at ${a*10} minutes. Its standard deviation is ${b} minutes.`,
      'Each standard deviation is one step along the time scale, measured from the fitted centre.',
      ['What time lies two standard deviations below the centre?', 10*a-2*b]);
    if (id === 'quap-boundary-fail') return decide(
      `A normal approximation for a probability has centre 0.0${a} and standard deviation 0.2. The maker wants to use its lower tail. What should the apprentice check first?`,
      'A probability lies between zero and one. A normal curve spreads mass beyond both ends, especially when its centre is near an edge.',
      'How much mass lies below zero.', 'Whether the curve has a second peak.', 'Whether the centre exceeds one.');
    if (id === 'quap-when-to-trust') return decide(
      `A workshop fits a normal curve around one peak after ${a*10} observations. For which record is the fit exact?`,
      'A normal density on the real line has a downward quadratic log density. A local fit can miss a boundary or a second peak.',
      `A log density of the form K − ${a}x² on the whole real line, with K constant.`,
      'Two separated peaks of equal mass.', 'A density that rises all the way to its upper boundary.');
    return decide(
      `All ${a} trial bowls survive. The maker uses a uniform prior for the survival probability. A quadratic approximation puts its centre at 1 with almost zero spread. Should the workshop guarantee every bowl?`,
      'With a finite run of successes the exact density still has mass below one. Its peak is at the boundary, where the normal fit is unreliable.',
      'No. The boundary fit understates uncertainty.', 'Yes. The peak itself guarantees survival.', 'Yes. A uniform prior rules out failures after an unbroken run.');
  },
  'm06-intervals'(a,b,c,id) {
    if (id === 'pi-or-hpdi') return decide(
      `A continuous posterior density on [0, 1] rises strictly from left to right. The maker needs the shortest interval containing ${a*10}% of its mass. Where should the ribbon end?`,
      'Move a fixed-width window towards the denser end. More mass fits inside it there.',
      'At 1, the high-density end.', 'At the upper equal-tail percentile, below 1.', 'At the posterior mean.');
    if (id === 'interval-meaning') return decide(
      `The firing log gives a ${a*10}% credible interval from 0.4 to 0.8 for the chance of a crack. What lies in that interval with the reported probability?`,
      'The posterior assigns mass to values of the parameter, conditional on the fitted model and the observations.',
      'The crack probability, given this model and log.', 'The next bowl’s binary crack indicator.', 'The fraction of possible model assumptions that are correct.');
    if (id === 'credible-vs-confidence') return decide(
      `Two makers use the same ${a*100} tiles. Their 95% confidence and credible intervals have identical endpoints. Which claim describes a confidence procedure with exact 95% coverage?`,
      'Imagine repeating the sampling and interval construction under the same conditions, with the true parameter fixed.',
      'In repeated samples the procedure covers the true value 95% of the time.', 'The fitted posterior must be normal.', 'Exactly 95% of individual tiles lie inside the interval.');
    return calc(`The Foundry sorts ${a*100} equally weighted posterior draws of rainfall and removes ${a*b} draws from each end.`,
      'Both tails are removed. Compare their combined count with the original number of draws.',
      ['What fraction of posterior mass remains?', 1-2*b/100],
      ['How many draws are in the retained interval?', a*(100-2*b)]);
  },
  'm07-loss'(a,b,c,id) {
    if (id === 'summaries-agree-when-symmetric') return decide(
      `The maker’s posterior for a rod length is normal with mean ${a*10} cm. One clerk uses the median, another the mode. How will their entries compare with the mean?`,
      'For a normal density, the unique peak and the point dividing the mass in half both lie at the centre of symmetry.',
      'Both agree with the mean.', 'The mode must be higher.', 'The median must be lower.');
    if (id === 'lopsided-loss-wind') return decide(
      `A forecast for peak wind is normal with mean ${a*10} km/h and positive spread. Each km/h of understatement costs ${b} times as much as a km/h of overstatement. Which announcement minimises expected cost?`,
      'A small increase at the median saves more on understatements than it costs on overstatements.',
      'One above the mean.', 'The mean itself.', 'One below the mean.');
    return calc(`Tomorrow’s rain will be 0 mm with probability 0.75 or ${4*a} mm with probability 0.25. A Golem must announce one number.`,
      'The mean minimises expected squared error. To score a particular forecast, average its losses with the stated probabilities.',
      ['What forecast in mm minimises expected squared error?', a],
      [`What is the expected absolute error of a ${b} mm forecast?`, .75*b+.25*(4*a-b)],
      ['What is the expected squared error of a forecast of zero?', 4*a*a]);
  },
  'm08-ppc'(a,b,c,id) {
    if (id === 'retrodicting-the-fitted-count') return decide(
      `The Golem fitted its model to ${a} wet nights out of ten. Its simulated ten-night logs often have exactly ${a} wet nights. What does that tell the watch about runs of wet nights?`,
      'The fitted count is the same in a log full of clusters and one with scattered wet nights. Compare an order-sensitive feature.',
      'It leaves the length of wet spells unchecked.', 'It shows that consecutive nights are independent.', 'It proves wet spells last exactly as long as predicted.');
    if (id === 'count-switches') {
      const pairs = 1 + a % 2;
      const lights = ['on', 'on', ...Array(pairs).fill(['off','on']).flat(), 'on'];
      return calc(`On watch ${a}, the lamp log reads ${lights.join(', ')}.`,
        'Compare each signal with its immediate neighbour. Count a switch in either direction.',
        ['How many times did the lamp change state between consecutive entries?', 2*pairs]);
    }
    if (id === 'check-unused-features') return decide(
      `The nursery fits the number of sprouts among ${a*10} seeds. It treats neighbouring seeds as independent. Which feature of the planting map could expose clustering that the fitted count misses?`,
      'Use the locations of the sprouting seeds. A total alone cannot distinguish scattered sprouts from a patch.',
      'The number of adjacent pairs that both sprouted.', 'The overall proportion that sprouted.', 'The total number of unsprouted seeds.');
    if (id === 'ppc-empty-days') return decide(
      `A model with one constant call rate matches average demand. Only ${a} of 1,000 simulated schedules have as many idle days as the real dock or more. What should the steward investigate before hiring crews?`,
      'Averages can agree while the model understates the number of idle days. Check whether the assumed rate fits the schedule.',
      'Whether some days have a much lower call rate.', 'Why the dock’s mean is necessarily wrong.', 'Why the chance that the model is true must equal the simulated share.');
    return calc(`The Golem simulates ${a*100} night logs from its posterior. Of these, ${a*b} have exactly as many alarm switches as the real log and ${b*10} have more.`,
      'Count simulated logs in the requested tail and divide by the number of simulations.',
      ['What share show at least as many switches as the real log?', (a*b+10*b)/(a*100)],
      ['What share show strictly fewer switches?', 1-(a*b+10*b)/(a*100)]);
  },
  'm09-why-normal': (a,b) => classify(`The Rain Ledger records ${a*10} kiln runs. The clerk needs a model for each measurement.`,
    'Sums of small independent effects tend toward a bell shape. Products become sums on a log scale.',
    ['Many independent small errors of similar size add to a gauge reading.', 'A normal approximation on the original scale.'],
    ['Many independent positive factors multiply a firing time. Their logs have similar finite variances.', 'A normal approximation on the log scale.'],
    [`Each batch contains ${b} independent tiles with the same chance of cracking. The clerk counts cracks, at most one per tile.`, 'A binomial count.']),
  'm10-gaussian-model': (a,b) => calc(`The rain gauge has independent normal errors with known standard deviation ${a} mm. The clerk averages ${b*b} readings of one fixed level, using a flat prior on that level.`,
    'The uncertainty of the level shrinks with sample size. A new observation also includes its own measurement variance.',
    ['What is the posterior standard deviation of the level?', a/b],
    ['What is the predictive variance of one new reading?', a*a*(1+1/(b*b))]),
  'm11-linear-regression': (a,b,c) => calc(`The fitted mean depth at the weir is ${a} + ${b}x cm, where x is hours since dawn. At hour ${c} the gauge reads ${a+b*c+2*b} cm.`,
    'Insert the hour into the fitted line. Subtract the fitted mean from the observation for a residual.',
    ['What is the residual in cm?', 2*b],
    [`What mean does the model predict at hour ${c+1}?`, a+b*(c+1)],
    [`How much does the fitted mean rise over ${a} hours?`, a*b]),
  'm12-splines': (a,b,c) => calc(`The Rain Ledger spline has weights ${a}, ${a+b}, ${c}. At dawn the basis values are 0.75, 0.25, 0. At dusk they are 0, 0.5, 0.5. There is no intercept.`,
    'Multiply each basis value by its weight, then sum the products for the requested time.',
    ['What is the fitted reading at dawn?', a+b/4],
    ['What is the fitted reading at dusk?', (a+b+c)/2],
    [`If the middle weight increases by ${a}, how much does the dawn reading rise?`, a/4]),
  'm13-spurious'(a,b,c,id) {
    if (id === 'joint-slope-meaning') return decide(
      `A clerk fits the mean number of repairs as ${a} + ${b}T + ${c}S, using tide height T and storm duration S. What does the coefficient on T compare?`,
      'Read the change in the fitted mean for one extra unit of T while leaving the other input unchanged.',
      'Two tides one unit apart with the same storm duration.', 'Two storms one hour apart with the same tide.', 'Any two watches whose tides differ by one, regardless of storm duration.');
    if (id === 'coefficient-vs-intervention') return calc(
      `In a harbour model an unseen current U sets the usual flag height X = U. Rope tension Y = ${a}U + ${c}X. A new winch raises the flag by ${b} marks while leaving the current alone.`,
      'On an ordinary watch, U and X move together. When the winch overrides the flag height, only the X term changes.',
      ['How much does tension rise when the winch raises the flag?', b*c],
      ['Under the original rules, how much higher is tension for a flag one mark higher?', a+c]);
    if (id === 'control-common-cause') return decide(
      `The archivist has ${a*10} harvest reports. Weather affects both frost warnings and fruit losses. A warning can prompt growers to cover the trees. Which adjustment blocks the common cause while preserving that response?`,
      'Hold the prior weather fixed. Covers are a possible consequence of the warning.',
      'Adjust for weather alone.', 'Adjust for covers alone.', 'Adjust for both weather and covers.');
    return calc(`In the orchard, rain R and independent noise U both have variance 1. Bell count X = R + U. Harvest Y = ${a}R + ${b}X + ${c}.`,
      'The crude slope is Cov(X,Y)/Var(X). Holding rain fixed leaves only the direct X term.',
      ['What is the regression slope of Y on X alone?', a/2+b],
      ['How much larger is the crude slope than the slope adjusted for R?', a/2],
      ['What is the slope of X in a regression including R?', b]);
  },
  'm14-masked': (a,b) => calc(`For standardised orchard readings X and Z with correlation −0.5, yield satisfies Y = ${a}X + ${b}Z plus independent noise.`,
    'The marginal slope adds the other coefficient times the correlation to the conditional coefficient.',
    ['What is the slope using X alone?', a-b/2],
    ['What is the slope using Z alone?', b-a/2]),
  'm15-categorical': (a,b,c) => calc(`A kiln model uses the east crew as reference. Its mean is ${a} hours. The west effect is +${b} hours and the night effect is +${c} hours. The crews are separate categories.`,
    'Each coefficient measures a difference from the same reference. Subtract coefficients for a contrast between two other crews.',
    ['How many hours is west minus night, with its sign?', b-c],
    ['What is the fitted west mean in hours?', a+b],
    ['What is the fitted night mean in hours?', a+c]),
  'm16-multicollinearity': (a,b) => calc(`Every rain record has Z = ${a}X. The Golem predicts ${b}X + 2Z. A second fit must agree on every recorded pair.`,
    'Substitute Z in terms of X. Only the combined coefficient of X can be identified on these records.',
    ['If the second fit drops Z, what coefficient must X have?', b+2*a],
    ['If the second fit uses coefficient 3 on Z, what coefficient must X have?', b-a]),
  'm17-post-treatment'(a,b,c,id) {
    if (id === 'mediator-as-control') return decide(
      `A trial on ${a*10} plots asks how much shade cloth protects fruit. Cloth cools the branches and cooler branches save fruit. What happens if the gardener holds branch temperature fixed?`,
      'Trace the route from the cloth through cooling to the fruit. Fixing an intermediate variable blocks that route.',
      'The estimate leaves out the protection that travels through cooling.', 'The estimate necessarily includes every benefit of the cloth.', 'Cooling becomes a cause of the earlier assignment.');
    if (id === 'neutral-control') return decide(
      `A new firing schedule is randomly assigned to ${a*10} kilns. Which measurement definitely predates the assignment and therefore cannot be its consequence?`,
      'Check the date of each measurement against the date when the schedules were assigned.',
      'The previous month’s fuel use.', 'Fuel used during the new schedule.', 'The number of pots that survived the trial.');
    if (id === 'fit-versus-question') return decide(
      `The dock fitted a model to ${a*10} rescues. Adding the number of people who climbed into a new boat improves prediction of lives saved. What should the crew check before adjusting for that count to estimate the boat’s total effect?`,
      'A variable can aid prediction while carrying part of the effect of the boat itself.',
      'Whether supplying the boat changed the boarding count.', 'Whether the prediction error fell by more than half.', 'Whether the boarding count has a large enough range.');
    if (id === 'trial-adjusts-for-blood-pressure') return decide(
      `Two infirmaries randomly assign a remedy to ${a*10} patients. The remedy can change a later pressure reading. Unrecorded illness affects both that later reading and recovery. Which comparison preserves the random assignment?`,
      'Selecting on pressure after the remedy can link the assigned treatment to unrecorded illness.',
      'Compare all patients by their original assignment.', 'Within each arm, retain only patients with low pressure afterwards.', 'Pair patients on their pressure after treatment.');
    return calc(`A kiln trial follows the causal equations heat H = ${a}X and output Y = ${b}X + ${c}H. X is the switch setting.`,
      'Holding heat fixed blocks the path through heat. Otherwise multiply along that path and add the direct change.',
      ['How much does Y rise when X increases by one and heat responds?', b+a*c],
      ['How much of that rise travels through heat?', a*c],
      ['What is the change for one extra unit of X with heat held fixed?', b]);
  },
  'm18-counterfactual-plots': (a,b,c) => calc(`The orchard model sets shade S = ${a+4} − 2X and yield Y = ${b}X + ${c}S. The investigator raises X from 0 to 2.`,
    'Compare the two predicted outcomes. For a total effect, update shade at both settings.',
    ['What is the signed change in yield if shade responds?', 2*b-4*c],
    ['What is the change if shade stays at its initial level?', 2*b],
    ['What is the new yield if shade responds?', 2*b+c*a]),
  'm20-overfitting': (a,b) => calc(`A simple Golem has training error ${a} and test error ${a+b}. A larger one scores ${a-2} in training and ${a+2*b} on the same test villages. Smaller is better.`,
    'The generalisation gap is test error minus training error. Judge new-village performance on the test villages.',
    ['What is the larger Golem’s generalisation gap?', 2*b+2],
    ['How much test error does the simple Golem save?', b],
    ['By how much does the gap grow from simple to large?', b+2]),
  'm21-entropy': (a,b) => calc(`A Golem gives the observed tide probability 1/${2**a}. A rival gives it probability 1/${2**(a+b)}. Score surprise in bits.`,
    'Surprise in bits is the negative base-two logarithm of the probability.',
    ['How many bits of surprise does the first forecast incur?', a],
    ['How many extra bits does the rival incur?', b],
    ['What is the rival’s surprise in bits?', a+b]),
  'm22-regularising': (a,b) => calc(`A sensor gives a normal likelihood for a slope with centre ${a} and precision ${b}. The Foundry uses a zero-centred normal prior with precision 2.`,
    'The posterior mean weights centres by their precisions. The posterior precision is their sum.',
    ['What is the posterior mean slope?', a*b/(b+2)],
    ['How far does the prior pull the mean toward zero?', 2*a/(b+2)],
    ['What is the posterior variance?', 1/(b+2)]),
  'm23-waic': (a,b,c) => calc(`Two Golems score ${100+a} and ${100+a+b*c} on WAIC. The standard error of their difference is ${c}.`,
    'Lower WAIC is better. Compare the difference to its own standard error.',
    ['How many standard errors separate the scores?', b],
    ['How many WAIC points does the better model save?', b*c]),
  'm24-prediction-vs-causation': (a,b) => classify(`The Foundry compares forecasts for ${a*10} orchards.`,
    'Ask whether the evidence is about new data, an intervention or dependence on a single record.',
    [`A richer model cuts held-out error by ${b} points.`, 'Better prediction on the test orchards.'],
    ['Watering is randomised with full compliance, complete records and no spillovers. The crews compare mean yields.', 'A design for estimating the effect of watering.'],
    ['Removing one orchard reverses the fitted slope.', 'A result sensitive to an influential observation.']),
  'm25-interactions': (a,b,c) => calc(`The north kiln predicts ${a} + ${b}x tiles. The south kiln predicts ${a+c} + ${b+2}x. Here x is fuel use.`,
    'Subtract the two fitted lines at the same fuel setting. The interaction is the difference of slopes.',
    [`How many more tiles does the south predict at x = ${a}?`, c+2*a],
    [`By how much does the south’s lead grow when x rises by ${b}?`, 2*b]),
  'm26-continuous-interactions': (a,b,c) => calc(`A clay bed yields ${a}x + ${b}z − ${c}xz tiles in the Golem’s model. Here x is water and z is shade.`,
    'Collect terms containing the variable whose slope you need, holding the other variable fixed.',
    [`What is the water slope at shade ${b}?`, a-c*b],
    [`What is the shade slope at water ${a}?`, b-c*a],
    ['At what shade value is the water slope zero?', a/c]),
  'm27-metropolis': (a,b) => calc(`The Pilgrim proposes a move between two kiln settings with a symmetric proposal. The current posterior weight is ${a+b}, the proposed weight is ${b}.`,
    'For a symmetric proposal, cap the proposed-to-current weight ratio at one. Rejection leaves the walker in place.',
    ['What is the acceptance probability?', b/(a+b)], ['What is the rejection probability?', a/(a+b)]),
  'm28-hmc': (a,b) => classify(`The Pilgrim inspects ${a*100} Hamiltonian Monte Carlo draws.`,
    'Hamiltonian paths use gradients and momentum. Integration errors and path length give different warnings.',
    [`There are ${b} divergent transitions near a narrow neck.`, 'Check the geometry and consider reparameterising.'],
    ['Paths keep reaching the maximum tree depth with no divergences.', 'The allowed path length may be limiting exploration.'],
    ['The crew removes momentum and repeatedly climbs the log posterior toward one maximum.', 'The crew has switched to optimisation.']),
  'm29-diagnostics': (a,b,c) => calc(`The Pilgrim runs ${b} independent chains with ${a*100} retained draws each. The only nonzero autocorrelation at a positive lag is ${c}/10 at lag one.`,
    'Divide the total draws by one plus twice the sum of positive-lag autocorrelations to estimate effective sample size.',
    ['What is the approximate effective sample size across chains?', a*b*100/(1+c/5)],
    ['How many effective draws does one chain provide?', a*100/(1+c/5)]),
  'm30-maxent-links': (a,b) => calc(`A Golem models expected arrivals with a log link. At the old setting it expects ${a} arrivals. Each turn adds ln(${b}) to the linear predictor.`,
    'Adding a logarithm on the link scale multiplies the expected count by its argument.',
    ['What is the expected count after one turn?', a*b],
    ['By what factor does the expectation grow after two turns?', b*b],
    ['What is the expected count one turn below the old setting?', a/b]),
  'm31-logistic': (a,b) => calc(`A mould cracks with probability ${a}/10. A new firing method multiplies its odds of cracking by ${b}.`,
    'Convert probability p to odds p/(1 − p). Multiply the odds before converting back using odds/(1 + odds).',
    ['What is the new probability of a crack?', a*b/(10-a+a*b)],
    ['What are the new odds of cracking, expressed as a single number?', a*b/(10-a)],
    ['What is the new probability of an intact mould?', (10-a)/(10-a+a*b)]),
  'm32-aggregated-binomial': (a,b) => calc(`The first mould rack has ${a} cracked pieces out of 10. The second has ${b} out of 20. The Foundry combines the counts.`,
    'Pool successes and trials separately. For equal weight per rack, average the two rates instead.',
    ['What is the crack rate among all individual pieces?', (a+b)/30],
    ['What is the average crack rate if each rack gets equal weight?', (2*a+b)/40]),
  'm33-poisson': (a,b,c) => calc(`A Poisson model predicts ${a} flaws per ${b} metres of cable. Assume constant exposure per metre.`,
    'The expected count scales directly with exposure. A Poisson count has variance equal to its mean.',
    [`How many flaws are expected over ${c*3} metres?`, a*c*3/b],
    [`What is the count variance over ${c*b} metres?`, a*c]),
  'm34-multinomial-survival': (a,b,c) => calc(`The messenger chooses among the kiln, the loom and the quay. Their softmax scores are ln(${a}), ln(${b}) and ln(${c}).`,
    'Exponentiate each score and divide the requested weight by their sum.',
    ['What is the probability of the kiln?', a/(a+b+c)],
    ['What is the probability of either the loom or the quay?', (b+c)/(a+b+c)]),
  'm54-censored-survival': (a,b,c) => calc(`Two moulds fail after ${a} and ${b} hours. A third is still intact when observation ends at ${c} hours. Assume a constant exponential failure rate and independent censoring.`,
    'Count observed failures and divide by total observed time, including the time of the censored mould. The mean is the reciprocal rate.',
    ['What is the maximum likelihood rate per hour?', 2/(a+b+c)],
    ['What is the estimated mean lifetime in hours?', (a+b+c)/2]),
  'm35-overdispersion': (a,b) => calc(`The Foundry’s daily fault count is Poisson given a random kiln rate. Across days the rate has mean ${a} and variance ${b}.`,
    'Total variance is the mean conditional Poisson variance plus the variance of the conditional mean.',
    ['What is the marginal variance of the count?', a+b],
    ['What is the variance-to-mean ratio of the count?', (a+b)/a]),
  'm36-zero-inflation': (a,b) => calc(`On ${a} in 10 days the furnace is shut, so output is zero. When open it produces zero with probability ${b}/10.`,
    'There are two routes to zero output. Only open days can produce a positive reading.',
    ['What is the overall chance of positive output?', (10-a)*(10-b)/100],
    ['Given zero output, what is the probability the furnace was shut?', 10*a/(10*a+(10-a)*b)]),
  'm37-ordered': (a,b) => calc(`The inspector grades lenses as poor, fair or fine. The model gives probability ${b}/20 to poor and ${a+10}/20 to fair or worse.`,
    'Subtract adjacent cumulative probabilities to isolate a grade. Use the complement above the last threshold.',
    ['What is the probability of fair?', (a+10-b)/20],
    ['What is the probability of fine?', (10-a)/20]),
  'm51-ordered-predictors': (a,b,c) => calc(`Three promotions from apprentice to master add ${a+b+c} coins in total. The model splits the rise in the ratio ${a} to ${b} to ${c}, in order.`,
    'Normalise the step weights to fractions of the total. Combine successive steps for a larger contrast.',
    ['What fraction of the full rise comes in the first two promotions?', (a+b)/(a+b+c)],
    ['What fraction comes in the final promotion?', c/(a+b+c)]),
  'm38-partial-pooling': (a,b,c) => calc(`A village kiln reports a mean of ${a+c} with precision ${b}. The regional normal prior has mean ${a} and precision 2. Use a normal likelihood.`,
    'The pooled estimate is a precision-weighted average of the village and regional means.',
    ['What is the pooled estimate?', a+c*b/(b+2)],
    ['How far does the village estimate move toward the region?', 2*c/(b+2)]),
  'm39-funnel': (a,b) => calc(`A village effect is θ = σz with z standard normal. The loom narrows σ from ${a*b} to ${b}.`,
    'The conditional standard deviation scales with σ. Conditional variance scales with its square.',
    ['What is the old conditional variance divided by the new one?', a*a],
    ['By how many units does the conditional standard deviation decrease?', a*b-b]),
  'm40-new-clusters': (a,b) => calc(`In a new village, the Golem predicts success rates 0.${a} for veteran potters and 0.1 for apprentices. Veterans make up ${b}/10 of the village.`,
    'Weight the group predictions by the new village’s composition.',
    ['What is the village-wide predicted rate?', (a*b+10-b)/100],
    ['If veterans instead form half the village, what is the predicted rate?', (a+1)/20]),
  'm41-varying-slopes': (a,b,c) => calc(`Output has population intercept ${a} and slope ${b}. The riverside kiln has intercept adjustment +${c} and slope adjustment −1.`,
    'Add the adjustments to the population coefficients before evaluating the line.',
    [`What is the kiln’s predicted output at x = ${a}?`, a+c+(b-1)*a],
    ['At what x do the kiln and population lines cross?', c],
    [`How much does the kiln’s predicted output increase when x rises by ${b}?`, b*(b-1)]),
  'm47-cross-classified-slopes': (a,b) => calc(`The loom crosses ${a} weavers with ${b} designs. Each weaver and each design gets a separate intercept and slope adjustment. Exclude global coefficients and covariance parameters.`,
    'Count the two adjustments per level in each grouping factor. Crossed groups share those effects across pairings.',
    ['How many adjustment coefficients are there?', 2*(a+b)],
    ['If only weavers retain slope adjustments, how many coefficients remain?', 2*a+b]),
  'm44-social-relations': (a,b,c) => calc(`In the gift ledger, the predicted log rate is sender effect plus receiver effect plus directed pair effect. For Ash sending to Reed these are ${a}/10, −${b}/10 and ${c}/10.`,
    'Keep the sender and receiver in their recorded roles and add the signed contributions on the log scale.',
    ['What is the fitted log rate?', (a-b+c)/10],
    ['What is the fitted log rate if the pair effect is set to zero?', (a-b)/10]),
  'm45-gaussian-processes': (a,b) => calc(`A forecast loom gives villages distance d apart covariance ${a} × exp(−d²/${b*b}). There is no independent noise.`,
    'Insert the distance into the squared exponential. At zero distance the exponential is one.',
    [`What is the covariance at distance ${b}?`, a/Math.E],
    [`What is the variance of the difference between readings ${b} units apart?`, 2*a*(1-1/Math.E)]),
  'm52-phylogenetic-gp': (a,b) => calc(`Two families of Golems share a trait with variance ${a}. Its correlation halves every ${b} units of total branch distance.`,
    'Each full interval halves the previous correlation. Multiply the correlation by the common variance for covariance.',
    [`What is their covariance at distance ${2*b}?`, a/4],
    [`What is their covariance at distance ${3*b}?`, a/8]),
  'm42-measurement-missing': (a,b) => classify(`A clerk finds gaps in ${a*10} village returns. Consider only the causes described.`,
    'Separate random losses from losses explained by observed variables and those depending on the missing value itself.',
    ['A fair die selects the sheets to discard, independently of all readings.', 'Missing completely at random.'],
    ['Only the recorded village district affects the chance of losing a reading.', 'Missing at random given district, but not completely at random.'],
    [`Within each district, crews hide readings above ${b*10}.`, 'Missingness depends on the unreported reading.']),
  'm53-imputing-missing': (a,b,c) => calc(`The loom models a missing thread count Y with conditional mean ${a} + ${b}x and residual standard deviation ${c}. A damaged receipt still shows x = ${c}.`,
    'Use the observed predictor for the conditional mean. A simulated imputation also adds a residual draw.',
    ['What is the conditional mean for the missing count?', a+b*c],
    ['What value is imputed with a residual one standard deviation above zero?', a+b*c+c]),
  'm48-discrete-absences': (a,b) => calc(`A receipt has lost its kiln mark. Prior odds for east versus west are ${a} to 1. Its ash pattern is ${b} times as likely at west as at east.`,
    'Multiply the prior odds by the east-to-west likelihood ratio. Convert odds to probabilities by dividing each weight by the sum.',
    ['What is the posterior probability of east?', a/(a+b)],
    ['What are the posterior odds of west against east as a single number?', b/a]),
  'm46-mechanistic': (a,b) => calc(`The nursery uses a cylindrical tank. A larger tank multiplies the radius by ${a} and the height by ${b}. The same fraction of each tank is filled.`,
    'Cylinder volume scales with radius squared and height. The area of the base ignores height.',
    ['By what factor does the water volume increase?', a*a*b],
    ['By what factor does the base area increase?', a*a]),
  'm49-hidden-minds': (a,b) => calc(`A testing Golem knows the answer on ${a} in 10 trials and answers correctly then. Otherwise it guesses uniformly among ${b} options.`,
    'There are two ways to be correct. Weight the guessing success rate by the probability of guessing.',
    ['What is the overall probability of a correct answer?', (a+(10-a)/b)/10],
    ['Given a correct answer, what is the chance it was a guess?', (10-a)/(a*b+10-a)]),
  'm50-nut-cracking': (a,b) => calc(`A young Golem’s expected shell-opening rate at age t is ${a}t/(t + ${b}) shells per hour. Its long-run rate is ${a}.`,
    'Set the rate to the requested fraction of its limit and solve for t.',
    ['At what age does it reach three quarters of its long-run rate?', 3*b],
    ['At what age does it reach two thirds of its long-run rate?', 2*b]),
  'm43-science-selection': (a,b) => calc(`The Foundry tests ${a*100} real effects with power ${b*10}% and 1,000 null effects with a 5% false positive rate. It files only significant results.`,
    'Multiply each group’s size by its detection rate. Use the combined expected detections as the denominator.',
    ['Using expected counts, what share of filed results are real?', a*b/(a*b+5)],
    ['How many results should be filed in total on average?', a*b*10+50]),
};
