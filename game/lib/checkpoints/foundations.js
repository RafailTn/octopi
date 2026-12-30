import { calculate as calc, classify } from './questions.js';

export const foundations = {
  'f01-randomness'(a,b,c,id) {
    const red = a * 10 - 5, blue = 100 - red;
    if (id === 'after-streak') return calc(
      `A beacon at Lantern Point flashes red on ${red}% of watches and blue otherwise. Each watch is independent. The last ${b} flashes were red.`,
      'A run of red flashes leaves the next watch’s chances unchanged.',
      ['What is the probability of blue on the next watch?', blue/100],
      ['What is the probability of red on the next watch?', red/100]);
    if (id === 'count-vs-proportion') return calc(
      `The Net Loft logged ${a} torn nets in ${a*b} hauls. After another ${c*10} hauls, ${c} more nets had torn. Each haul used a fresh net.`,
      'Add the two counts for the event and the two counts for all hauls before taking a proportion.',
      ['What fraction of all the nets tore?', (a+c)/(a*b+c*10)],
      ['What fraction of all the nets stayed intact?', 1-(a+c)/(a*b+c*10)]);
    if (id === 'real-or-invented') return calc(
      `A clerk checks a run of ${c} pages and thinks identical seals throughout would prove a forgery. An honest stamp chooses independently between ${a} equally likely seals on each page.`,
      'Fix the first seal. Find the chance of the requested outcome on one more page, then multiply across the remaining pages.',
      [`What is the probability that the first ${c} seals all match?`, 1/a**(c-1)],
      ['What is the probability that the seal on page one never appears again in this run?', ((a-1)/a)**(c-1)]);
    return calc(`The harbour wheel has ${a} copper, ${b} ivory and ${c} black sectors, all equally likely. The pilot spins twice independently.`,
      'Count all sectors in the denominator. Multiply probabilities for independent spins.',
      ['What is the probability of copper twice?', (a/(a+b+c))**2],
      ['What is the probability of ivory followed by black?', b*c/(a+b+c)**2]);
  },
  'f02-conditional'(a,b,c,id) {
    if (id === 'which-conditional') return classify(
      `Customs inspected ${(a+b+c)*10} seals. Of ${a*2} broken seals, ${a} rang the bell. Another ${a+b} intact seals also rang it.`,
      'The denominator tells you which group the clerk started with.',
      [`The clerk records a rate of ${a}/${a*2}.`, 'The alarm rate among broken seals.'],
      [`The clerk records a rate of ${a}/${2*a+b}.`, 'The share of alarms caused by broken seals.'],
      [`The clerk records a rate of ${a}/${(a+b+c)*10}.`, 'The share of all seals that were both broken and flagged.']);
    if (id === 'rare-target') return calc(
      `At the Archive, ${a} of ${a*100} charts are forged. The watermark test catches every forgery. It also flags ${b*10} genuine charts.`,
      'Restrict the count to the two groups in the flagged pile.',
      ['What share of flagged charts are genuine?', b*10/(a+b*10)],
      ['What share of flagged charts are forged?', a/(a+b*10)]);
    const hit = a*(b+3), falseFlags = (10-a)*c;
    return calc(`Saltstone tests 1,000 crates. ${a*10}% contain wet powder. The lamp flags ${(b+3)*10}% of wet crates and ${c*10}% of dry crates.`,
      'Apply each flag rate to its own group. Then use all flagged crates as the denominator.',
      ['Among flagged crates, what fraction are wet?', hit/(hit+falseFlags), `There are ${hit*10} wet and ${falseFlags*10} dry crates among the flags.`],
      ['Among flagged crates, what fraction are dry?', falseFlags/(hit+falseFlags), `The lamp flagged ${falseFlags*10} dry crates and ${hit*10} wet ones.`]);
  },
  'f03-discrete'(a,b,c,id) {
    if (id === 'not-binomial') return classify(`The harbour compares three rules for drawing cargo tags from a box of ${a*b} mixed tags.`,
      'Check whether the number of draws is fixed and whether one draw changes the next draw’s probability.',
      [`Draw ${a} times, replacing the tag and mixing after each draw. Count red tags.`, 'A binomial count with independent draws.'],
      [`Draw ${a} tags without replacement. Count red tags.`, 'A count from dependent draws without replacement.'],
      ['Replace and mix after each draw. Stop at the first red tag and record the number of draws.', 'A waiting time to the first success.']);
    if (id === 'poisson-variance') return calc(`Distress calls at the watchtower follow a Poisson process averaging ${a} calls per hour.`,
      'Scale the mean by the duration. A Poisson count has variance equal to its mean.',
      [`What is the variance of the count over ${b} hours?`, a*b],
      [`What is the standard deviation of the count over ${c} hours?`, Math.sqrt(a*c)]);
    if (id === 'lottery-matches') return calc(`The harbour draws two different berth numbers uniformly from ${a+b} berths. A fleet holds ${a} of them.`,
      'After the first draw one berth is gone. Update both the number of favourable berths and the total.',
      ['What is the probability that both belong to the fleet?', a*(a-1)/((a+b)*(a+b-1))],
      ['What is the probability that neither belongs to the fleet?', b*(b-1)/((a+b)*(a+b-1))]);
    return calc(`Each of ${a*5} boats independently needs a tow with probability ${b}/10. The harbour master counts boats needing a tow.`,
      'For a binomial count use np for the mean and np(1 − p) for the variance.',
      ['How many tows should the harbour expect on average?', a*b/2],
      ['How many boats should reach port unaided on average?', a*(10-b)/2]);
  },
  'f04-continuous'(a,b,c,id) {
    if (id === 'family-for-proportion') return classify(`The tide clerk wants a distribution for a new column in the log of ${a*10} watches.`,
      'Check which values the variable can take. A fraction is bounded, a duration is positive and a signed error can run either way.',
      ['The fraction of a net covered by weed, strictly between zero and one.', 'A beta distribution.'],
      [`Time until the next arrival in a Poisson process with ${b} boats per hour.`, 'An exponential distribution.'],
      ['A symmetric bell-shaped measurement error with no fixed upper or lower bound.', 'A normal distribution.']);
    if (id === 'exp-median') return calc(`At the quay, waiting times are exponential with mean ${a*b} minutes. Use ln(2) ≈ 0.6931.`,
      'The median is the mean times ln(2). The survival probability halves again after every additional median.',
      ['At how many minutes have half the boats arrived? Use the stated approximation.', a*b*.6931],
      ['After how many minutes are only a quarter still waiting? Use the stated approximation.', 2*a*b*.6931]);
    return calc(`The beacon starts at a uniformly random time between 0 and ${a*4} minutes after dusk. The lookout arrives ${b} minutes after dusk.`,
      'For a uniform time, divide the length of the requested interval by the full time span.',
      ['What is the probability the beacon has already started?', b/(4*a)],
      ['What is the probability the lookout arrives before the beacon starts?', 1-b/(4*a)]);
  },
  'f05-summaries'(a,b,c,id) {
    if (id === 'z-score') return calc(`At the Net Loft the mean catch is ${a*10} kg with standard deviation ${b} kg.`,
      'Subtract the mean from the catch and divide by the standard deviation. Keep the sign.',
      [`What is the z-score for a catch of ${10*a-b*c} kg?`, -c],
      [`What catch in kg has z-score ${c}?`, a*10+b*c]);
    if (id === 'log2-fold') return calc(`Saltstone recorded ${a} damaged crates last week and ${a*2**b} this week.`,
      'Take the base-two logarithm of the ratio in the specified direction. Each doubling adds one.',
      ['What is the log₂ fold change from last week to this week?', b],
      ['What is the log₂ fold change from this week back to last week?', -b]);
    return calc(`A tide clerk records five waits in minutes, in order from shortest to longest. They are ${a}, ${a+b}, ${a+2*b}, ${a+3*b} and ${a+15*c}.`,
      'The median uses the middle position. The mean gives every recorded minute equal weight.',
      ['How far above the median is the mean?', (15*c-4*b)/5],
      ['What is the mean wait?', a+(6*b+15*c)/5],
      ['What is the range of the waits?', 15*c]);
  },
  'f06-sampling-variation'(a,b,c,id) {
    if (id === 'sd-vs-se' || id === 'triplicate-noise') return classify(`At the Net Loft, crews bring back ${a} nets each. The Court wants to know how much a new sample could vary.`,
      'Identify what is repeated. Individual nets, fresh samples and copies of the same entries give different information.',
      ['The clerk measures the spread of individual net weights.', 'Standard deviation of individual observations.'],
      [`Across ${b*100} fresh samples of the same size, the clerk measures the spread of the sample means.`, 'An estimate of the standard error of the mean.'],
      [`The clerk copies each entry ${b} times and treats each copy as a new net.`, 'False precision from counting duplicates.']);
    return calc(`Independent net weights have a standard deviation of ${a*3} kg. The court samples ${b*b} nets at random.`,
      'The standard error of a mean is the individual standard deviation divided by the square root of the sample size.',
      ['What is the standard error of the mean in kg?', a*3/b],
      [`How many nets in total would cut that standard error by a factor of ${a}?`, (a*b)**2]);
  },
  'f07-clt'(a,b,c,id) {
    if (id === 'clt-not-the-data' || id === 'very-skewed-n30') return classify(`The court has weights from ${a*100} independent hauls. A few huge catches make the distribution strongly skewed.`,
      'The central limit theorem concerns averages of independent observations with finite variance. Strong skew can slow convergence.',
      ['The clerk plots each individual haul, even after collecting many more.', 'The original skew can persist.'],
      ['The clerk plots averages of increasingly large fresh samples from this finite-variance population.', 'The standardised averages approach a normal distribution.'],
      [`The clerk declares that samples of exactly ${a*10} hauls always suffice for an accurate normal approximation.`, 'A universal sample-size rule is unjustified.']);
    return calc(`The Flats weigh ${a*a} independent catches per boat. Individual catches are skewed, with mean ${b*10} kg and variance ${b*12} kg². The court plots the boat averages.`,
      'An average keeps the original mean. Its variance divides the individual variance by the sample size.',
      ['What is the variance of the boat averages?', b*12/(a*a)],
      ['What is the standard deviation of the boat averages?', Math.sqrt(b*12)/a]);
  },
  'f08-pvalue'(a,b,c,id) {
    if (id === 'p-meaning' || id === 'nonsig-small-study') return classify(`The Weather Station tests whether its warning bell is biased. It set a ${a}% significance threshold in advance.`,
      'Compare the p-value with the preset threshold. It describes outcomes under the null model.',
      [`The p-value is ${a-1}%.`, 'Reject the null at the chosen threshold.'],
      [`The p-value is ${a+b}%.`, 'Fail to reject the null at the chosen threshold.'],
      ['The clerk claims the p-value is the chance that the bell is unbiased.', 'The clerk has reversed the conditioning.']);
    return calc(`The Weather Station compares a storm reading with ${a*100} equally likely outcomes under its null model. Exactly ${b} outcomes tie it and ${a+b} are more extreme in the direction being tested.`,
      'A one-sided tail includes ties and everything more extreme in the specified direction.',
      ['What is the one-sided p-value?', (a+2*b)/(a*100)],
      ['What fraction of outcomes are strictly less extreme?', 1-(a+2*b)/(a*100)]);
  },
  'f09-power'(a,b,c,id) {
    if (id === 'which-error' || id === 'tiny-study-nonsig') return classify(`The Court tests a leak alarm in ${a*10} holds. Its null hypothesis is that the hold is dry.`,
      'Compare the alarm’s decision with the actual state of the hold.',
      ['The bell rings in a dry hold.', 'A false positive.'],
      ['The bell stays silent despite a leak.', 'A false negative.'],
      ['The bell rings in a leaking hold.', 'A true positive.'],
      ['The bell stays silent in a dry hold.', 'A true negative.']);
    return calc(`In ${a*100} watches with a real leak, the bell rings ${a*b*10} times. In ${b*100} dry watches it rings ${a*b} times.`,
      'Power and missed alarms use real leaks as their reference group. False alarms use dry watches.',
      ['What is the observed power?', b/10],
      ['What is the false alarm rate among dry watches?', a/100],
      ['What fraction of real leaks are missed?', 1-b/10]);
  },
  'f10-intervals'(a,b,c,id) {
    if (id === 'ci-meaning' || id === 'ci-99-wider') return classify(`The clerk reports a ${100-a}% frequentist confidence interval for the fleet’s mean catch.`,
      'Coverage describes how a procedure performs across repeated samples. It does not describe the spread of individual catches.',
      [`In the long run, ${100-a}% of intervals from this procedure cover the fixed mean.`, 'The intended coverage of the procedure.'],
      [`The clerk expects ${100-a}% of individual catches inside these limits.`, 'Confusion between a mean and individual observations.'],
      ['The clerk raises the confidence level while keeping the same data and standard error.', 'A wider conventional two-sided interval.']);
    return calc(`The Court keeps the middle ${100-2*a}% of ${b*1000} bootstrap estimates of the fleet’s catch. There are no ties.`,
      'Split the omitted percentage evenly between the two tails.',
      ['Which percentile gives the upper limit, on a scale of 0 to 100?', 100-a],
      ['How many estimates are discarded from each end?', a*b*10],
      ['How many estimates remain in the interval?', (100-2*a)*b*10]);
  },
  'f11-correlation'(a,b,c,id) {
    if (id === 'shoe-size-reading' || id === 'zero-r-parabola') return classify(`The Weather Station compares ${a*12} pairs of readings.`,
      'Look for a shared cause, a curved relationship or a single observation that drives the trend.',
      ['Storms raise both wave height and the number of distress calls.', 'A common cause could explain the association.'],
      ['Delay rises equally for winds far above and below the ideal speed. The recorded speeds are symmetric around that speed.', 'A strong curved relationship can have zero correlation.'],
      ['A steep linear trend disappears when one extraordinary voyage is removed.', 'The correlation is sensitive to an influential observation.']);
    return calc(`For ${b*12} voyages, wind speed and arrival delay have correlation −0.${a}. The clerk fits a straight line with an intercept.`,
      'In a simple regression with an intercept, the explained share is the squared correlation.',
      ['What fraction of variation in delay does the line explain?', a*a/100],
      ['What fraction remains unexplained?', 1-a*a/100]);
  },
  'f12-many-tests'(a,b,c,id) {
    if (id === 'fdr-promise' || id === 'bonferroni-power-cost') return classify(`The Court checks ${a*10} signatures and wants to limit false accusations.`,
      'Identify the quantity being controlled. One false alarm in a whole family differs from the proportion of false alarms among discoveries.',
      [`Limit the probability of at least one false accusation to ${b}%.`, 'Control the family-wise error rate.'],
      [`Limit the expected fraction of false accusations among those flagged to ${b}%, counting an empty list as zero.`, 'Control the false discovery rate.'],
      ['Lower the cutoff for every individual signature with the same data and test statistic.', 'Increase the risk of missing a real forgery.']);
    return calc(`The Court tests ${a*2} pages for forgery. It uses Bonferroni correction with a family error budget of ${b}%.`,
      'Divide the family budget equally across the tests. Convert the percentage to a probability.',
      ['What is the cutoff for a single page?', b/(200*a)],
      ['If the number of pages doubles, what is the new cutoff?', b/(400*a)]);
  },
};
