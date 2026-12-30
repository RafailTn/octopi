// An exercise and its guardian variant can share a key while asking different
// questions. Keep the two sets of overrides independent. Partial records inherit the
// shared idea, explanation or slate. The final question invites the legendary
// scientist to connect the thought experiment to the live problem.
function lesson(base, prompts = {}, variants = {}) {
  function reading(change) {
    if (!change) return base;
    if (Array.isArray(change)) return change;
    return [change.idea ?? base[0], change.insight ?? base[1], change.question ?? base[2], change.slate ?? base[3], change.lens ?? base[4]];
  }
  const steps = Object.fromEntries(Object.entries(prompts).map(([id, value]) => [id, reading(value)]));
  const checkpoint = step => {
    const variant = variants[step.id] ?? variants.default;
    // true reuses this exercise’s exact exchange in a matching variant.
    if (variant === true) return steps[step.id];
    return reading(typeof variant === 'function' ? variant(step.body) : variant);
  };
  return { base, steps, checkpoint };
}

const odds = [
  'Evidence favours one source over another when the observation is more likely there.',
  'The strength of that preference is a ratio. It acts on whatever advantage each source enjoyed before the observation.',
  'How strongly would the new evidence have to favour one source over the other?',
  'Two fleets deliver the same number of ships. A pennant flies on most ships from one fleet and a few from the other. Among ships with pennants, which fleet gains ground? What if it sent fewer ships to begin with?',
  'Imagine equal starting weights. How would the observation tilt them, and what changes if one side started ahead?',
];

const boundaries = [
  'A bell curve spreads equally far in both directions from its centre.',
  'A real parameter can have a hard limit. Near it, one side of the fitted bell may describe impossible values.',
  'How much room does the peak have on either side, measured in typical deviations?',
  'A chalk circle marks possible landing places for a boat. Near the middle of a lake the whole circle fits. At the shore half the circle covers land. Where would a symmetric picture misrepresent the uncertainty?',
  'If the fitted bell were drawn to scale, what would its far side say about possible values?',
];

const intervalMeaning = [
  'Ask which quantity is uncertain and what experiment, if any, is being repeated.',
  'A distribution for a parameter and a collection of intervals from fresh samples describe different kinds of uncertainty.',
  'What would you have to count to check the percentage in this claim?',
  'One chart shades likely locations for a wreck given today’s soundings. Another reports how often a search method surrounded a known wreck in past drills. Which percentage could you check by repeating the drill with fresh soundings?',
  'What does each percentage describe if you draw many possible values, then imagine many fresh samples?',
];

const switches = [
  'A switch describes a pair of neighbouring entries in their original order.',
  'A long stretch in one state has many entries but only a few boundaries with other stretches.',
  'Where does the mark differ from the one immediately before it?',
  'A weaver joins a strip of blue cloth to a strip of gold and then another of blue. Each strip can be any length. Would making the gold strip longer change the number of seams?',
  'If you compressed each uninterrupted stretch to one symbol, where would the boundaries fall?',
];

const fitCheck = [
  'A model can match one feature of a record and still miss another.',
  'The features used to fit it get a head start. Other patterns can put its assumptions to a stronger test.',
  'What could change in the record while leaving the fitted total untouched?',
  'Two crews each log six catches. One catches a fish every morning, the other catches all six on Monday. A model fitted to weekly totals sees a tie. What feature of the daily logs might distinguish their fishing grounds?',
  'Can you picture a second record with the same total that would tell a different story?',
];

const posteriorMass = [
  'Each equally weighted posterior draw stands for one possible value of the unknown quantity.',
  'The share inside a region estimates its probability. The width of that region alone tells you little about its mass.',
  'Which draws belong inside the stated boundary, and what collection do they come from?',
  'A hundred pins mark possible positions of a lost buoy. Most cluster near the reef. A narrow band around the reef can contain more pins than half the open sea. What would tell you the chance of finding the buoy in the band?',
  'If each draw were a mark on a ruler, what share of the marks would your region collect?',
];

export const modelling = {
  'm01-golems': lesson([
    'A hypothesis can lead to several predictions through different assumptions about how things work.',
    'Evidence distinguishes two explanations only where their predictions differ. A single observed pattern may have several possible origins.',
    'Which explanations could have produced the particular pattern in this record?',
    'Two lighthouse keepers each claim responsibility for a flash at noon. One lights a lamp every hour, the other only when the tide turns. If the tide turned at noon, when else could you look to tell their stories apart?',
    'If the rival accounts both fit this evidence, what further observation could make them disagree?',
  ], {
    'trace-m-one': {
      question: 'Which starting points in the diagram have a route to the observed pattern?',
      lens: 'If you erase every route inconsistent with the observed pattern, which hypotheses still have a route?',
    },
    'reject-null-meaning': {
      idea: 'A prediction depends on the claim being tested and the assumptions that accompany it.',
      insight: 'A surprising result gives you reason to question that combination. Blaming a particular part takes further evidence.',
      question: 'Which assumptions had to work together to make the prediction?',
      lens: 'If one assumption failed while the others held, could the same evidence still appear?',
      slate: 'A bell should ring if the tide rises and its rope holds. At high tide you hear silence. Could you tell from the silence alone whether the tide gauge or the rope needs attention?',
    },
    'black-swan-rate': [
      'A rate allows exceptions. Even one exception breaks an otherwise perfect run.',
      'An uninterrupted run has to survive every independent observation. The alternative includes all possible ways it can break.',
      'Which outcomes lie outside the event “at least one exception”?',
      'A lamp must stay lit through a whole voyage. A log with one dark hour and a log with several both count as a broken run. Which kind of log has no choice at all about the state in each hour?',
      'In a ledger of complete runs, which entries would have to be perfect from beginning to end?',
    ],
  }, {
    'reject-null-meaning': true, 'black-swan-rate': true,
  }),

  'm02-forking-data': lesson([
    'Each proposed source allows some paths through the observations and rules out others.',
    'A source earns a share of the surviving paths. Its starting weight matters as well as how easily it produces the observations.',
    'Among all the paths matching the evidence, which ones belong to the source in question?',
    'Three ferries arrive. Two carry mostly weavers and one carries mostly cooks. A passenger chosen at random is a cook. Would you weigh the ferries equally after learning that? Imagine the surviving passengers standing beside their ferries.',
    'Picture one row for every way the evidence could arise. What fraction of the rows would have this source?',
  ], {
    'count-all-conjectures': {
      question: 'For each proposed bag, how many new branches can a surviving path grow at each draw?',
      lens: 'If each path branched into all possible draws, which branches could continue at the next observation?',
    },
    'update-fourth-draw': {
      question: 'How many ways can each surviving history produce the new colour from its bag?',
      lens: 'Picture a branch for each matching marble. How many extensions would each earlier path have?',
    },
    'draws-to-half': {
      question: 'What evidence would a balanced bag produce more readily than either of its closest rivals?',
      lens: 'Which colour would help the balanced bag gain on the current leader without handing victory to its other rival?',
    },
    'factory-prior': {
      question: 'How many bags of each kind were competing before the first draw?',
      lens: 'If every actual bag had its own row, which kind would have the most surviving paths altogether?',
    },
  }, {
    'update-fourth-draw': odds, 'draws-to-half': odds, 'factory-prior': odds,
    'teabag-tin': [
      'Repeated draws from one unknown source give you evidence about that source.',
      'Each possible source gives its own forecast. How much you trust each forecast depends on the evidence already collected.',
      'How should the first scent change the influence of each garden on your forecast?',
      'A covered lamp is either usually red or usually white. The first flash is red. Both lamps remain possible, but you would lean toward one. How should that leaning affect your forecast of the next flash?',
      'If you could see which garden supplied the jar, how would that change your forecast of the next scent?',
    ],
  }),

  'm03-globe': lesson([
    'A posterior peak marks a favourite value, while its mean balances all plausible values.',
    'With a uniform prior, the observed proportions shape the peak. Even values well away from it can pull on the average.',
    'Are you looking for the best fitting fraction or a balance across possible fractions?',
    'Lay little weights on a plank at the possible depths of a channel. Stack more weights at plausible depths. A tall stack at one end and a long trail of smaller stacks extend toward the other. Would the plank balance under the tallest stack?',
    'Picture the posterior as weights on a plank. Does the requested value mark the tallest stack or the balance point?',
  ], {
    'likelihood-sequence': [
      'An exact record specifies an outcome at every position, including the less common outcome.',
      'For independent tosses, each required result keeps only a fraction of the histories that reached that point.',
      'Which outcomes must occur, and would a different ordering still count?',
      'A harbour accepts a signal only if a green flash follows a red one. Two green flashes fail. Green followed by red also fails. Which branches of the possible signal histories survive each requirement?',
      'If each branch records the next toss, how many different routes give the exact ordered record you need?',
    ],
    'posterior-peak': {
      question: 'Which water fraction would make the observed balance of land and water most typical?',
      lens: 'Which candidate water fraction would need the least help from chance to explain this particular split?',
    },
    'order-invariance': [
      'The likelihood of an ordered record reflects the chance of each result in its position.',
      'Swapping two results tests whether the chance attached to each one depends on when it appeared or what came before.',
      'Would a rearrangement change the evidence partway through, or once the whole record is in?',
      'A spinner shows sun or cloud. Imagine exchanging the first and last entries in its log. If someone moved the dividing line halfway through the day, could that exchange matter? What if the spinner stayed unchanged and each spin was independent?',
      'What would have to change about the chance of a mark for its position in the record to matter?',
    ],
    'tosses-for-precision': [
      'The spread of a posterior measures how much uncertainty remains about the underlying fraction.',
      'Two records can agree on the observed proportion and offer very different evidence against nearby alternatives.',
      'How can two records with the same proportions differ in precision?',
      'One crew saw an equal split of red and green lanterns in a handful of sightings. Another saw the same split over a whole season. Which crew would be more surprised to learn that green is very rare?',
      'Which sample would make a fraction far from the observed one harder to defend, and why?',
    ],
    'small-sample-posterior': {
      idea: 'Sample size affects how much information reaches the posterior through the likelihood.',
      insight: 'A broad range of plausible values can itself be an honest account of limited evidence under a specified model.',
      question: 'What does a small sample change about the strength of the evidence?',
      lens: 'If you had very little evidence, how would you expect the width of the plausible range to reflect that?',
    },
  }, {
    default: {
      insight: 'The uniform prior gives equal starting support to both outcomes. It affects the balance point differently from the most likely value.',
    },
    'order-invariance': true, 'tosses-for-precision': true,
    'small-sample-posterior': {
      idea: 'Every possible success rate makes its own prediction for the next trial.',
      insight: 'The uniform prior gives balanced support to success and failure. Its influence is easiest to see in a short record.',
      question: 'Which summary gives each possible rate its share of influence on the forecast?',
      lens: 'If every plausible success rate cast a weighted vote about the next seed, where would the votes balance?',
    },
  }),

  'm04-grid': lesson([
    'A grid gives each candidate setting a starting weight and a chance of producing the evidence.',
    'A large likelihood can compete with a large prior weight. The posterior distributes one whole unit of probability across the candidates.',
    'What share of the combined support belongs to the setting you are considering?',
    'A fleet has many fishing boats and a few ferries. Most ferries fly pennants, while few fishing boats do. Among boats flying pennants, could the fishing boats still outnumber the ferries? What would you need to know about both fleets?',
    'Imagine all candidate settings competing for one unit of probability. How much support does this one have relative to its rivals?',
  ], {
    'step-prior-zero': {
      question: 'Can new evidence strengthen a setting that had no starting weight at all?',
      lens: 'If each setting began with a pile of counters, what could survive from a pile that began empty?',
    },
    'prior-pulls-peak': {
      question: 'Which prior gives extra support to settings on the desired side of the likelihood peak?',
      lens: 'How must the starting weights differ on either side of the data’s favourite setting to move the peak?',
    },
    'data-overrule-prior': {
      question: 'As independent observations accumulate, what happens to the contest between prior and likelihood?',
      lens: 'Which candidate gains ground with each new batch, and what starting advantage is it trying to overcome?',
    },
    'grid-scaling': [
      'A point on a joint grid specifies one setting for every parameter together.',
      'Each extra setting on one axis comes with a full range of possibilities on every other axis.',
      'What choices can vary independently while one particular setting stays fixed?',
      'A cupboard has shelves, rows on each shelf and jars in each row. A label needs all three coordinates. Would adding a shelf give you just one new place for a jar? What fits on that shelf?',
      'If you froze one setting, what complete grid of possibilities would still fit behind it?',
    ],
  }, {
    'step-prior-zero': true, 'prior-pulls-peak': odds, 'data-overrule-prior': odds, 'grid-scaling': true,
  }),

  'm05-quap': lesson(boundaries, {
    'quap-sd-36': [
      'The width of a fitted bell reflects the precision of the estimated fraction.',
      'At a fixed observed proportion, more independent trials sharpen the peak. Variance and standard deviation measure that change on different scales.',
      'Which part of the uncertainty changes when the proportion stays the same?',
      'Two crews estimate the same current by averaging noisy measurements. The second takes many more readings. Imagine repeating each survey. Which collection of average currents should cluster more closely, and in what units would you describe the spread?',
      'What stays the same about the centre when the sample grows, and what happens to the bell’s width?',
    ],
    'quap-output-reading': {
      idea: 'The fitted bell describes uncertainty about the underlying parameter given the observations and model.',
      insight: 'Its centre and spread refer to possible parameter values. A future count has another source of variation from individual trials.',
      question: 'Which quantity could plausibly lie anywhere in the reported interval?',
      lens: 'What would the dots represent if you drew a whole page of samples from this fitted bell?',
    },
    'quap-when-to-trust': {
      question: 'Where does a symmetric bell have room to follow both sides of the posterior?',
      lens: 'Where would almost all of the fitted bell lie comfortably inside the range the parameter can take?',
    },
    'quap-all-successes': {
      idea: 'A quadratic approximation needs a rounded peak with a well-defined width on both sides.',
      insight: 'A curve can keep rising right up to a boundary. A reported width then deserves scrutiny even when the data agree.',
      question: 'Where could the approximation see the other side of a peak at the very edge?',
      lens: 'If the density keeps rising into a boundary, what evidence have you seen for a rounded top?',
    },
  }, {
    'quap-output-reading': [
      'A standard deviation is a distance in the same units as the measured quantity.',
      'The centre is the starting position. A distance expressed in standard deviations changes size when the fitted spread changes.',
      'Which way from the centre is earlier, and how long is a typical step?',
      'A clock face marks the expected ferry arrival with a flag. Each tick spans one usual amount of variation. If the timetable becomes less reliable, the ticks move farther apart. Where would an unusually early arrival sit?',
      'If the centre marked the expected finish on a clock, how far apart would the uncertainty marks be?',
    ],
    'quap-when-to-trust': {
      idea: 'A quadratic approximation fits a parabola to the log density near its highest point.',
      insight: 'What happens away from that point matters too. A skewed tail or a sharp cutoff can escape a local fit.',
      question: 'How much of this log density has the shape the approximation assumes?',
      lens: 'What would make the local parabola fit the log density even far from the peak?',
    },
  }),

  'm06-intervals': lesson(posteriorMass, {
    'boundary-to-mass': {
      question: 'Where would a boundary leave the requested share of draws on its lower side?',
      lens: 'If the samples stood in order, where would you draw a line to leave the requested proportion behind it?',
    },
    'pi-or-hpdi': [
      'Intervals with the same probability can place their endpoints in different ways.',
      'Equal tails balance what is left outside. A shortest interval cares about how much probability fits in a given width.',
      'When the distribution leans to one side, can both aims still agree?',
      'A school of fish gathers tightly beside a pier and thins toward the bay. A short net can enclose many fish near the pier. Would a net leaving equal numbers of fish on either side need the same position?',
      'If you slide an interval of fixed width toward a denser region, what happens to the probability inside it?',
    ],
    'interval-meaning': intervalMeaning, 'credible-vs-confidence': intervalMeaning,
  }, {
    default: {
      question: 'How many of the original draws still lie between the two trimmed ends?',
      lens: 'Imagine the draws laid out in order. Which ones disappeared at each edge, and which stayed in the middle?',
    },
    'pi-or-hpdi': true, 'interval-meaning': true, 'credible-vs-confidence': true,
  }),

  'm07-loss': lesson([
    'Expected loss measures how costly a guess would be across the possible outcomes.',
    'Rare outcomes still matter if mistakes there are expensive. Squaring a miss gives large errors more influence than absolute distance does.',
    'Which misses would your loss rule charge most heavily, and how often would they happen?',
    'A ferryman usually needs a small boat. On market day the crowd is enormous. One fare lost per stranded passenger and a penalty that grows faster with every passenger give different incentives. How should the size of the occasional crowd affect his choice?',
    'If these outcomes recurred at their stated frequencies, which mistakes would account for most of the cost?',
  ], {
    'squared-loss-minimum': {
      question: 'Where would moving the guess a little either way cease to improve the average penalty?',
      lens: 'Where would a small shift of your guess cost as much on one side as it saves on the other?',
    },
    'summaries-agree-when-symmetric': {
      idea: 'The mean balances weight, the median divides it equally and the mode marks the peak.',
      insight: 'A thin tail can pull the balance point without moving the tallest part of a distribution very far.',
      question: 'What shape would bring all three landmarks close together?',
      lens: 'Imagine balancing the distribution on a point. Where would the halfway mark and highest point fall relative to it?',
      slate: 'A mound of sand sits on a plank. Mark the summit, the point dividing the sand in half, and the place where the plank balances. What happens to these marks if a little sand spills far down one side?',
    },
    'lopsided-loss-wind': {
      question: 'Moving the forecast upward protects against one kind of error. Which cost grows in exchange?',
      lens: 'At the centre of a symmetric forecast, would a small rise save as much on underestimates as it costs on overestimates?',
    },
  }, {
    'summaries-agree-when-symmetric': true, 'lopsided-loss-wind': true,
    default: body => /minimises/.test(body) ? {
      question: 'Where would a small change in the forecast stop improving the average squared penalty?',
      lens: 'Imagine each possible outcome pulling harder as its distance from the forecast grows. Where would the weighted pulls balance?',
    } : null,
  }),

  'm08-ppc': lesson([
    'A predictive check compares a feature of the real record with that feature in simulated records.',
    'An unusual result points to a mismatch worth investigating. The share of simulations in a tail describes outcomes under the fitted model.',
    'Which simulated records belong on the side of the observation that the question asks about?',
    'A weather model generates imaginary weeks. Rain totals look ordinary, yet the real week has an unusually long dry spell. Mark every imaginary week at least that dry. What would very few marks suggest about the model’s timing?',
    'If you sorted the simulations by their number of switches, where would a tie with the real log belong?',
  ], {
    'predictive-two-point': [
      'Every possible underlying rate has its own forecast for an entire future sequence.',
      'The same rate governs all the new tosses in one forecast. Uncertainty about that shared rate matters across the sequence.',
      'How much weight should each possible rate’s forecast receive from the evidence?',
      'A jar holds either mostly amber beads or mostly blue ones. Two beads are drawn with replacement from that same jar. Would choosing a fresh jar before each draw change the chance of seeing a matching pair?',
      'If the same hidden rate governs both tosses, how would the chance of a dry pair vary across plausible rates?',
    ],
    'retrodicting-the-fitted-count': fitCheck, 'count-switches': switches, 'check-unused-features': fitCheck,
    'reading-the-switch-check': {
      question: 'What does the simulated frequency say about the pattern under the fitted assumptions?',
      lens: 'If the fitted model generated many new sequences, how unusual would it be to see this much switching again?',
    },
    'ppc-empty-days': {
      question: 'Could matching average demand still leave a surprising number of idle days?',
      lens: 'How often do the simulations leave as many days empty as the real schedule, even with the right average?',
    },
  }, {
    'retrodicting-the-fitted-count': fitCheck, 'count-switches': switches, 'check-unused-features': fitCheck, 'ppc-empty-days': true,
  }),

  'm09-why-normal': lesson([
    'The way small effects combine determines which scale might show a bell shape.',
    'Equal additions change a reading by the same amount. Equal percentage changes depend on the starting size. Counts can have fixed limits.',
    'Is each contribution an increment, a multiplier or a success in a fixed set of trials?',
    'One craftsman lengthens a rope by a handspan each day. Another stretches a rope by the same percentage each day. On a ruler marked by equal ratios, which rope would advance in regular steps? How would you record the number of days it frays?',
    'Imagine one more contribution to the measurement. Would it add an amount, scale what is there or use up a trial?',
  ], {
    'cross-term': {
      question: 'When the second increase acts on the enlarged amount, what part does the shortcut miss?',
      lens: 'If you marked off the first gain separately, which part of the second increase would fall on that gain?',
    },
    'log-brings-bell-back': {
      question: 'Which scale turns equal percentage changes into equal distances along the axis?',
      lens: 'On which axis would two steps by the same growth factor look like two equal strides?',
    },
    'which-scale': {
      question: 'Which measurement would naturally grow by a proportion of its present size?',
      lens: 'Which of these quantities would advance evenly on a ruler whose marks are equally spaced ratios?',
    },
    'least-assuming-choice': [
      'Maximum entropy asks which distribution adds the least information beyond the stated constraints.',
      'A flat density needs endpoints on the real line. The choice of those endpoints can carry a strong claim about extreme values.',
      'What restrictions on possible measurements are you entitled to impose here?',
      'A clerk knows the average delay and its spread. Drawing a flat bar from one time to another also declares every delay beyond its ends impossible. Did either entry in the ledger give the clerk those limits?',
      'If a flat density ends abruptly, what evidence established that an observation beyond its end is impossible?',
    ],
    'log-normal-task-times': {
      question: 'What would the histogram establish about shape, and what would require evidence about the process?',
      lens: 'Could several different mechanisms produce that shape on the transformed scale, and what has the plot actually shown?',
    },
  }),

  'm10-gaussian-model': lesson([
    'Uncertainty about an average and variation among individual readings describe two different spreads.',
    'Repeated measurements can pin down the average closely even while the next reading remains noisy. Independent sources of variation contribute variance.',
    'Which sources of uncertainty belong to the quantity the question asks about?',
    'A scale wobbles each time you weigh a stone. After a long series you know its average reading very well. Imagine weighing it once more. Which uncertainty has the long series reduced, and which wobble is still there?',
    'Imagine taking a fresh set of readings. Which source of scatter affects their average and which affects an individual measurement?',
  ], {
    'prior-95-range': {
      idea: 'The prior describes plausible values for a parameter before the measurements arrive.',
      insight: 'Each standard deviation spans a fixed distance on that scale. A central interval extends equally far to both sides of the mean.',
      question: 'Which direction from the centre leads to the lighter end of the range?',
      lens: 'On a scale marked in standard deviations, which mark would form the lower edge of your central range?',
    },
    'find-the-peak': {
      idea: 'A normal model has to explain both the centre and the spread of the readings.',
      insight: 'A very narrow bell gives little support to distant observations. A very wide one spreads support thinly even near the middle.',
      question: 'Which centre and spread together make the observed readings most plausible?',
      lens: 'Where could you centre a bell so that its width fits the cloud without wasting most of its mass?',
    },
    'posterior-probability-from-dots': posteriorMass,
    'tight-prior-moves-sigma': {
      question: 'If the fitted centre must sit far from the data, how can the bell accommodate them?',
      lens: 'If the bell cannot centre itself near the observations, what would a very narrow width imply for their likelihood?',
    },
    'prior-predictive-body-temperature': {
      idea: 'Prior predictions show what a model expects to see before any data arrive.',
      insight: 'Even plausible averages can accompany implausible individual predictions if the prior permits too much variation.',
      question: 'Do the simulated individuals fall in a range the measurement could reasonably occupy?',
      lens: 'What would you reconsider if a whole ward drawn from these priors included many physically impossible readings?',
    },
  }, {
    default: body => /predictive variance/.test(body) ? {
      question: 'What extra scatter would you see in one fresh reading of the same level?',
      lens: 'If the true water level were suddenly revealed, which part of the new reading’s uncertainty would still remain?',
    } : {
      question: 'How precisely does the average of these independent readings locate the water level?',
      lens: 'Imagine repeating the whole survey many times. How should the spread of the averages compare with that of individual readings?',
    },
  }),

  'm11-linear-regression': lesson([
    'A fitted line gives a mean at each input. Its slope measures change per unit.',
    'The intercept belongs at the model’s reference point. A residual measures the signed distance from the fitted mean to an observation.',
    'Are you after a position on the line, a rise along it or a departure from it?',
    'A ramp begins on a raised platform and climbs at a steady grade. A seabird flies above the ramp. Three heights matter here. How high is the ramp, how far has it climbed and how far above it is the bird?',
    'If you sketched the fitted line and marked the observation, what distance or height would the question measure?',
  ], {
    'expected-height-at-50kg': {
      question: 'At which weight does this centred line predict exactly the intercept?',
      lens: 'How far from the reference weight is this person, and which way should that move the fitted height?',
    },
    'reading-the-slope': {
      question: 'Which two fitted means, in which units, does a one-unit increase compare?',
      lens: 'For two adults a unit apart in weight, which difference does the line describe and what can still vary?',
    },
    'points-inside-mean-interval two-intervals rent-one-flat': [
      'A band around a fitted mean describes uncertainty about where the line belongs.',
      'An individual can vary around that line even if you know the line exactly. A forecast may need to allow for both.',
      'Would the quantity you want still vary if you knew the line perfectly?',
      'You have recorded hundreds of ferry journeys at the same tide. Their average duration is now known to within seconds. A passenger asks when to expect today’s boat. What can still delay this particular trip?',
      'If the fitted line were known without error, how wide would an interval for another individual still need to be?',
    ],
  }, {
    default: body => {
      if (/residual/.test(body)) return {
        question: 'How far and in which direction does the reading depart from the line at that hour?',
        lens: 'If the reading were a dot above or below the fitted line, which signed distance would describe the miss?',
      };
      if (/rise over/.test(body)) return {
        question: 'What part of the line sets the gain for each hour that passes?',
        lens: 'If you lifted the entire line without changing its steepness, what would happen to the rise over this interval?',
      };
      return {
        question: 'Where does the fitted line begin, and how much time has passed since then?',
        lens: 'If you covered the actual gauge reading, what height would the line alone predict at the requested hour?',
      };
    },
  }),

  'm12-splines': lesson([
    'A spline gives each local curve a weight. Its influence varies from place to place.',
    'A large weight can have little influence where its basis function is low. Overlapping basis functions can contribute together.',
    'Which basis functions reach the location in question, and how strongly?',
    'Three lanterns shine through separate shutters onto a wall. A lantern’s power matters only where its beam reaches. In a patch lit by two beams, how much brighter would the wall become if you turned up just one lantern?',
    'Picture each basis function as a beam of light. Which ones can brighten this spot, and by how much?',
  ], {
    'why-still-linear': {
      idea: 'Linearity can describe how the coefficients enter a model or how the plotted curve looks.',
      insight: 'Imagine keeping the input fixed and varying one coefficient. The basis functions then have fixed values, even for curved shapes.',
      question: 'What happens to each term when you double just its coefficient?',
      lens: 'If you left the curved basis functions in place and changed their weights, what would happen to their contributions?',
    },
    'knots-and-sigma': {
      idea: 'Knot placement limits where a spline can bend to follow local changes.',
      insight: 'The spread of individual observations around the fitted curve and uncertainty about the curve itself measure different things.',
      question: 'Which fit leaves the smallest typical deviations of individual measurements from its curve?',
      lens: 'Imagine drawing a short vertical line from each observation to the curve. Which fit leaves the smallest typical gaps?',
    },
    'polynomial-extrapolation': {
      idea: 'Observed points constrain a curve most strongly within the range of their inputs.',
      insight: 'Curves that fit almost equally well in that range can bend apart beyond the last observation.',
      question: 'How much evidence do the residuals give about that distant prediction?',
      lens: 'If both curves passed through every measured point, what could still let them diverge beyond the last point?',
      slate: 'Two paths follow the same stretch of coastline. Beyond the last survey stake one map bends inland and another carries straight on. Can close agreement at every surveyed stake settle the route beyond the headland?',
    },
    'local-correction': {
      question: 'Which basis functions also reach far beyond the observations being corrected?',
      lens: 'Once you move away from the corrected region, which fitted terms could still carry the change?',
    },
  }),

  'm13-spurious': lesson([
    'A slope from one predictor alone can pick up changes associated with another predictor.',
    'The shared part depends on how much the other predictor typically changes per unit of the first. Adjustment changes the comparison.',
    'How much of the second predictor’s contribution travels with the first in this comparison?',
    'Tall masts tend to carry large sails. Comparing boats by mast height alone also compares sail area. Imagine boats with identical sails on different masts. Which source of variation has disappeared from the comparison?',
    'If you followed one predictor up by a unit, how far would the other typically travel alongside it?',
  ], {
    'predict-from-joint': {
      idea: 'A centred regression describes how deviations from average inputs shift the fitted outcome.',
      insight: 'An input below average points the opposite way from a positive deviation. Its slope determines what that means for the outcome.',
      question: 'Do the two deviations push this prediction in the same direction?',
      lens: 'Starting from an average case, which deviations push the fitted outcome up and which pull it down?',
    },
    'joint-slope-meaning': {
      question: 'Which other input must match for this coefficient to describe the comparison?',
      lens: 'Imagine a pair of otherwise comparable records. What must match for the slope to describe their fitted difference?',
    },
    'coefficient-vs-intervention': {
      idea: 'Setting an input by hand can break its usual relationship with a common cause.',
      insight: 'An observed slope can reflect several things changing together. An intervention changes only what the stated causal rules allow to respond.',
      question: 'Which quantities would move under the stated rules in each situation?',
      lens: 'If you changed the input by hand, which changes that usually accompany it would still follow?',
    },
    'control-common-cause': {
      question: 'Which part of the observed relationship could remain if the common cause stayed fixed?',
      lens: 'If two cases had identical values of the common cause, which source of association would that remove?',
    },
  }, {
    'joint-slope-meaning': true, 'coefficient-vs-intervention': true,
    'control-common-cause': {
      idea: 'A common cause affects both variables, while a response can carry an effect onward.',
      insight: 'Holding the wrong variable fixed can remove part of the very change the investigators want to measure.',
      question: 'Which event comes before both, and what should still be free to respond?',
      lens: 'If the warning really helped, which response would still need to vary for that benefit to appear?',
    },
  }),

  'm14-masked': lesson([
    'A predictor’s contribution can be hidden when another predictor tends to move alongside it.',
    'For standardised inputs the correlation describes the typical linear change in one per unit of the other. The signs matter.',
    'Does the other predictor’s contribution reinforce or offset the one you are measuring?',
    'A cart gains a stronger sail on days when it also carries more cargo. Sail area helps speed and cargo slows it. If speeds hardly change from day to day, what could a comparison at the same load reveal?',
    'If the first input rises, what change in the second would push the outcome back toward its starting point?',
  ], {
    'build-a-mask': {
      question: 'How would the two inputs need to move together for their contributions to cancel?',
      lens: 'On a plot of the two inputs, which tilt would hide the effect of one behind the other?',
    },
    'joint-slope-describes': {
      question: 'Which predictor stays fixed in the comparison behind the joint coefficient?',
      lens: 'If you compared cases matched on the other predictor, what change would this line attribute to the remaining difference?',
    },
    'no-association-exercise': {
      question: 'What else changes with exercise, and which way might that move weight?',
      lens: 'Could a change in eating habits offset a change in activity in the comparisons the newspaper used?',
    },
  }),

  'm15-categorical': lesson([
    'A contrast measures a difference between two groups. Each group estimate carries its own uncertainty.',
    'Independent errors contribute variance to the difference. Comparing each group with a common baseline answers a separate question.',
    'Which two estimates belong in the comparison, and how precise is their difference?',
    'Two crews measure the same channel from opposite ends. One reports a depth clearly above the old chart, while the other has a wide margin of error. Could both crews still be describing nearly the same depth?',
    'If both estimates were compatible with the same effect, what would the interval for their difference have to allow?',
  ], {
    'se-of-difference': {
      question: 'What distinguishes the units of the combined variance from those of a standard error?',
      lens: 'If both estimates fluctuated independently, how would both sources of scatter appear in repeated differences?',
    },
    'difference-needs-precision': {
      question: 'What keeps the interval touching zero even when the estimated difference stays positive?',
      lens: 'If the centres stayed put while the uncertainty narrowed, when would equal effects cease to look plausible?',
    },
    'clade-contrasts': {
      question: 'Could two groups both lie above average yet differ very little from each other?',
      lens: 'If you lined up possible differences for two groups, which pair would still allow a tie?',
    },
  }, {
    default: [
      'A reference category sets the common starting level for the other categories’ effects.',
      'A fitted group mean includes that starting level. A contrast compares two group means and has a direction.',
      'Which groups are being compared, and would moving the common baseline affect that comparison?',
      'The lighthouse balcony serves as height zero on a sketch. One flag hangs a little above it, another higher still. If you redraw the sketch using sea level as zero, what changes about the flags’ heights and their separation?',
      'If you drew each group mean above the same reference mark, what height or separation would you need?',
    ],
  }),

  'm16-multicollinearity': lesson([
    'When inputs move together, many pairs of slopes can make nearly identical predictions.',
    'A change in one slope can be offset by the other on the observed combinations. Away from those combinations, agreement may disappear.',
    'What combination of contributions do the observed pairs actually constrain?',
    'A market always sells a cup and saucer together. Receipts reveal what the set costs, yet many separate prices would work. If the cup were dearer, what would have to happen to the saucer to keep each receipt unchanged?',
    'If one slope moved, how could its partner compensate while preserving the predictions on the recorded pairs?',
  ], {
    'sd-of-sum': {
      idea: 'The spread of a sum depends on whether the two estimates tend to move together.',
      insight: 'A negative correlation means that an unusually large value of one tends to accompany a smaller value of the other.',
      question: 'How should this correlation change the spread compared with independent slopes?',
      lens: 'When one slope takes an unusually large value, how much would you expect the sum to move with it?',
    },
    'prediction-unaffected': {
      question: 'Do the new inputs follow the familiar pairing or break away from it?',
      lens: 'If two models agree for nearly equal legs, where would you have to look to see them disagree?',
    },
    'drop-one-rule': {
      question: 'What would discarding an input do to the scientific comparison you wanted?',
      lens: 'If you removed one predictor, what comparison or prediction could you no longer make on its own?',
    },
  }),

  'm17-post-treatment': lesson([
    'A change can reach the outcome directly and through an intermediate response.',
    'The indirect contribution depends both on how strongly the intermediate responds and on how much the outcome responds to it.',
    'Which routes can still carry a change under the comparison being proposed?',
    'Opening a sluice turns a wheel directly and sends water to a second wheel downstream. Both drive the mill. If someone locks the second wheel in place, which part of the mill’s usual response can still be measured?',
    'If the intermediate response were clamped in place, which part of the outcome change would disappear?',
  ], {
    'neutral-control': {
      idea: 'A predictor can explain variation in the outcome while being unrelated to treatment assignment.',
      insight: 'Timing helps distinguish earlier information from a treatment response. Precision and the size of the estimated effect can change differently.',
      question: 'Could treatment have changed this measurement, and how is it related to assignment?',
      lens: 'If groups were already balanced on this variable, what could it still help explain about their outcomes?',
    },
    'fit-versus-question': {
      question: 'Could a useful predictor carry part of the change you want to measure?',
      lens: 'What part of the treatment’s benefit might you erase by comparing only cases with the same later response?',
    },
    'four-models-one-truth': {
      question: 'Which comparison targets the stated effect, and is that effect plausible under its interval?',
      lens: 'Which interval contains the change your intervention actually makes, even if another model fits the observations better?',
    },
    'trial-adjusts-for-blood-pressure': {
      idea: 'Randomisation balances causes of the outcome on average across the original treatment groups.',
      insight: 'Selecting by a later response can bring together people who reached the same reading for different reasons.',
      question: 'What might you learn about earlier illness from treatment assignment among people with matching readings?',
      lens: 'Among people with the same later reading, could knowing the assigned treatment now tell you something about underlying illness?',
      slate: 'A lottery grants some boats an extra sail. Strong crews and extra sails both help boats finish early. Among early finishers alone, what might a missing extra sail suggest about the crew? Would the original lottery guarantee balance in that subset?',
    },
  }, {
    'neutral-control': {
      idea: 'The direction of time can rule out a proposed consequence of an intervention.',
      insight: 'When an event was recorded and when it actually happened can differ. The relevant time is when treatment could first matter.',
      question: 'What was already settled before the experimenters decided who received the treatment?',
      lens: 'If you arranged the events on a timeline, which measurement was settled before the assignment could act?',
      slate: 'A diary copied after a storm contains both last winter’s tide marks and the height of today’s waves. If the storm changed the water level, which measurements could it possibly have affected?',
    },
    'fit-versus-question': true, 'trial-adjusts-for-blood-pressure': true,
  }),

  'm18-counterfactual-plots': lesson([
    'A counterfactual prediction follows the rules of the model under a proposed change.',
    'An intermediate variable may respond or be held fixed. Those choices can change even the direction of the predicted effect.',
    'Which values can respond here, and do you need a final level or a change?',
    'A windmill turns faster in a stronger wind, but its governor then tightens the brake. Compare a working governor with one clamped in place. Would both tests tell you the same thing about the speed on a windy day?',
    'Picture two versions of the same case. What follows the new setting in one and stays fixed in the other?',
  ], {
    'why-a-line-steep': {
      question: 'Which earlier causes move along with the observed input but stay put when you set it?',
      lens: 'How would selecting cases with a high input differ from making that input high in the same cases?',
    },
    'ppc-worst-state': {
      idea: 'A point on the diagonal has the same observed and predicted values.',
      insight: 'Large values on both axes can still agree beautifully. A large mismatch separates the two coordinates of a single point.',
      question: 'Whose prediction misses the observation by the greatest distance in either direction?',
      lens: 'If you folded the plot along the diagonal, which point would lie farthest from the crease?',
      slate: 'Two clocks give the hour on opposite axes of a chart. At midnight and at noon they agree, so both points lie on the same line. What would the mark for a clock running very late look like?',
    },
    'fit-is-not-causal': {
      question: 'Which parts of the proposed intervention were actually tested by checking ordinary predictions?',
      lens: 'Could another causal story predict the same observations and still disagree about what happens under intervention?',
    },
  }),

  'm20-overfitting': lesson([
    'Training error measures performance on familiar cases. Test error measures performance on unseen cases.',
    'A flexible model can absorb quirks of the training set. The generalisation gap measures how much performance changes on fresh cases.',
    'Are you comparing two models on the same cases or one model across different cases?',
    'An apprentice practises with yesterday’s cargo manifest until every crate is familiar. Another learns to recognise cargo by its markings. How would their scores on yesterday’s list and a fresh shipment distinguish the two kinds of learning?',
    'Picture two columns of errors, familiar cases and fresh ones. Which entries belong at the ends of the gap you need?',
  ], {
    'degree-for-exact-fit': [
      'Each distinct point imposes a condition on the coefficients of a polynomial.',
      'Even a constant has an adjustable coefficient. Every additional power gives the curve another independent way to change shape.',
      'How many independent choices must the curve have to accommodate arbitrary heights?',
      'A level plank can slide up and down to meet one peg. Allow it to tilt and it can meet a second peg at a different position. What extra freedom might you need if the next peg sits off that line?',
      'Could your curve still meet the next arbitrary point without losing any of the earlier ones?',
    ],
    'noise-columns': {
      idea: 'An expanded regression can reproduce its old fit by ignoring the added predictors.',
      insight: 'Least squares can also exploit accidental patterns. A predictor with no real signal may still align with errors in this sample.',
      question: 'What does the best available training fit tell you about performance on fresh observations?',
      lens: 'If the added columns happened to mimic old mistakes, which set of observations would reward that coincidence?',
    },
    'best-left-out-degree': {
      question: 'Which error curve tests the situation of predicting a species absent from the fit?',
      lens: 'If you covered up one species before fitting the model, which curve would tell you how close its prediction came?',
    },
    'diagnose-underfit': {
      question: 'Does the model struggle only with new cases or even with the ones it saw?',
      lens: 'If the error stays large even on the training set, what pattern has the fit failed to capture?',
    },
    'two-models-r2': {
      question: 'Which data did the reported scores use, and what remains untested?',
      lens: 'If every added predictor were pure noise, what could still happen to the score on familiar cases?',
    },
  }, {
    default: body => /test error does/.test(body) ? {
      question: 'Which scores describe the same unfamiliar villages for both models?',
      lens: 'Imagine the training records were put away. How large an advantage would you see on the villages left for testing?',
    } : {
      question: 'How much performance does each model lose when faced with new cases?',
      lens: 'Imagine plotting test error against training error. How far above the line of equal scores is each model?',
    },
  }),

  'm21-entropy': lesson([
    'Surprise grows when the outcome that actually happens had a smaller predicted probability.',
    'Each halving of probability adds one bit of surprise. A difference in surprise therefore measures a ratio of probabilities.',
    'Starting at certainty, how many halvings lead to the stated forecast?',
    'A harbour map divides into equally likely sectors. Each yes-or-no signal narrows the search to half the remaining area. Starting with the entire map, how many signals would locate one particular sector? Think of surprise as the information gained on finding it.',
    'Imagine every bit dividing the map of possible outcomes in half. How many divisions would isolate this forecast’s share?',
  ], {
    'entropy-rain': {
      idea: 'Entropy describes the average surprise when the outcomes follow their stated probabilities.',
      insight: 'A rare event is surprising when it occurs but contributes to the average only as often as it happens.',
      question: 'Which surprises occur most often, and which are largest when they occur?',
      lens: 'Imagine many days with the given weather frequencies. How often would each logarithmic penalty enter your average?',
    },
    'kl-by-hand kl-direction': [
      'Divergence measures the extra surprise from forecasting with one distribution when another generates events.',
      'The generating distribution determines how often each error counts. Reversing the roles can change the cost of a bad forecast.',
      'Whose frequencies decide how much each prediction error matters?',
      'A northern pilot expects fog and a southern one expects clear skies. Send each to the other port for a year. Would they pay the same price for a mistaken forecast if one port almost never sees fog?',
      'If you lived under the distribution taken as true, how often would each forecast error cost you extra surprise?',
    ],
    'lppd-one-observation': {
      slate: 'Three pilots submit forecasts for the same tide. The harbour issues a single forecast that gives each pilot equal influence. If the harbour pays a logarithmic penalty for its published forecast, what exactly does the judge need to score?',
      idea: 'The posterior predictive density mixes forecasts from all the possible parameter values.',
      insight: 'A log score evaluates the forecast you actually offered. Scoring each possible model separately would judge a different collection of forecasts.',
      question: 'What single forecast did the collection of posterior draws offer for this observation?',
      lens: 'Imagine each posterior draw making its own forecast. Which combined forecast would you actually score for this observation?',
    },
    'late-train-apps': {
      slate: 'Two pilots forecast fog. One gives cautious probabilities each day. The other is almost always certain and gets a single day badly wrong. If you measured surprise on each day, which day might dominate the month’s total?',
      idea: 'A log score charges a particularly high price for confident predictions that fail.',
      insight: 'A high average probability can hide a day when a forecaster gave almost no chance to what actually occurred.',
      question: 'Which forecast would suffer most from an occasional very confident mistake?',
      lens: 'If one app nearly ruled out an event that happened, how much could its good days make up for that?',
    },
  }, {
    default: body => /extra bits/i.test(body) ? {
      slate: 'Two keepers search the same harbour map. The second knows the correct bay already. Each signal halves the remaining search area. Which signals has the second keeper effectively received before the search starts?',
      question: 'How many halvings separate the two probabilities assigned to the same event?',
      lens: 'Imagine the first forecast already marked on a map. How many further equal splits would narrow it to the rival’s share?',
    } : null,
  }),

  'm22-regularising': lesson([
    'A normal prior and a normal likelihood pull the slope toward their respective centres.',
    'Precision measures the strength of each pull and is the reciprocal of variance. Independent information adds precision.',
    'Where do the pulls balance, and how strong is their combined grip?',
    'Two springs tug a marker toward different posts. A stiffer spring pulls the resting point closer to its post. Tightening both springs equally can leave that point unchanged. What happens to the marker’s freedom to wobble?',
    'Picture the prior and the data as opposing springs. What fixes the resting position and its freedom to move?',
  ], {
    'useless-predictor-cost': {
      question: 'How much room does shrinkage leave a useless slope to chase accidental patterns?',
      lens: 'If a chance pattern suggested a large slope, how far could it pull the model away from zero?',
    },
    'too-tight-prior': {
      question: 'Would the prior also resist slopes large enough to capture a genuine signal?',
      lens: 'Which genuine changes would become hard for the model to represent if it strongly resisted even modest slopes?',
    },
    'ridge-lambda': {
      idea: 'A ridge penalty charges for large coefficients as well as for errors on the data.',
      insight: 'The least-squares fit already had freedom to chase the training data. A stronger penalty changes which compromise the model prefers.',
      question: 'How would making large slopes costlier change their freedom to improve the training fit?',
      lens: 'If you doubled the cost of each large slope, could a reduction in that cost come at the expense of the fit?',
    },
  }),

  'm23-waic': lesson([
    'WAIC compares predictive performance. Its difference can be measured in points or in standard errors.',
    'Both models face the same cases. The uncertainty of the paired difference tells you how large the gap is relative to noise.',
    'Which units should describe this gap, and which uncertainty belongs to the comparison?',
    'Two boats race on the same windy days. Both times vary greatly with the weather, yet one may consistently finish a little earlier. Would you learn more about their difference from separate lists of times or the margins on each day?',
    'If both scores moved together across cases, how much uncertainty would remain in the difference you are judging?',
  ], {
    'waic-from-parts': {
      slate: 'Two pilots use old charts to predict sailing times. One has fitted a separate correction to every past voyage. Should a good score on those same voyages earn that pilot full credit for predicting tomorrow’s trip?',
      idea: 'WAIC puts a predictive log score and a penalty for optimism on a deviance scale.',
      insight: 'The log score rewards better fit. The penalty offsets some of that reward, and the deviance scale makes smaller scores preferable.',
      question: 'Should a larger penalty improve or worsen the score for the same fit?',
      lens: 'If two models matched the data equally well, how should greater optimism in one affect its WAIC?',
    },
    'flag-influential': {
      slate: 'One buoy is consistently farther offshore than the chart predicts. Another shifts from side to side whenever the chart is redrawn. Which uncertainty would a mark for instability need to capture, and which mark belongs to the original error?',
      idea: 'A pointwise penalty measures how much the fitted log likelihood varies for that observation.',
      insight: 'A large prediction error and a large penalty can occur together, but they describe different aspects of the observation.',
      question: 'Which coordinate measures the penalty, and where does the threshold separate the highest ones?',
      lens: 'Picture a horizontal line sweeping up the penalty axis. Which points would remain above it longest?',
    },
    'kfold-choose-setting': {
      idea: 'A test of future prediction needs observations the model has never had a chance to learn.',
      insight: 'If one candidate sees easier cases or has already seen their outcomes, its apparent advantage can be misleading.',
      question: 'What did each candidate know about the cases when it made its predictions?',
      slate: 'Two apprentices learn to identify ships from sketches. One sees its examination sketches during practice. The other gets unfamiliar ships from a different coast. How could a harbour master test them fairly on the ships they will meet tomorrow?',
      lens: 'Imagine tomorrow’s data arrived in a sealed envelope. Which comparison would give every candidate an equally fresh test?',
    },
  }, {
    default: body => /standard errors separate/.test(body) ? {
      question: 'How large is the score gap on the scale of its own uncertainty?',
      lens: 'If you marked a ruler in units of uncertainty about the difference, how far apart would the scores fall?',
    } : {
      question: 'Which score represents less predictive loss, and by how many points?',
      lens: 'If each extra WAIC point meant a larger bill, what saving would appear on the cheaper model’s invoice?',
    },
  }),

  'm24-prediction-vs-causation': lesson([
    'A good forecast, an effect of an intervention and sensitivity to individual observations require different evidence.',
    'An outcome can be predictable from a consequence of treatment. Holding that consequence fixed changes what the treatment comparison means.',
    'What comparison was actually made, and which claim could it support?',
    'Umbrellas at the dock predict wet coats. A clerk checks the forecast on another day, then wonders whether handing out umbrellas would prevent soaking. How would you investigate that second question? What if one storm accounts for nearly all the association?',
    'Imagine changing the input deliberately. Would this comparison tell you the result, the quality of a forecast or its dependence on one case?',
  ], {
    'true-total-effect': {
      idea: 'An average effect includes everyone treated, even those whose outcome would have stayed the same.',
      insight: 'The benefit among those helped can be large while the average benefit across the whole population is modest.',
      question: 'Who benefits under these rules, and how common are those cases?',
      lens: 'If you divided the total gain across everyone treated, how would people whose outcomes stayed the same affect the average?',
      slate: 'A new footbridge shortens the walk for families across the river. Everyone living beside the school still walks the same distance. What would determine the average saving across the whole village, including those whose journeys stayed the same?',
    },
    'robust-slope-direction': {
      idea: 'A heavy-tailed likelihood lets a large residual exert less pull on the fitted line.',
      insight: 'An unusual point can tilt the line in a particular direction. Its position along both axes determines that pull.',
      question: 'Which way has the unusual observation been pulling the line?',
      lens: 'If you loosened the unusual point’s hold on the line, which way would the nearby end move?',
      slate: 'Stretch an elastic thread through a row of pegs. One peg low down at the left pulls the line away from its neighbours. Imagine loosening just that tie. Which end of the line would move, and which way?',
    },
    'influential-points-what-next': {
      question: 'How could you learn what depends on these records without assuming they are mistakes?',
      lens: 'What comparison would reveal how far the conclusion moves when those observations have less influence?',
    },
    'tutoring-homework': {
      question: 'Could improved homework be one way the programme changes exam scores?',
      lens: 'If two pupils completed equally much homework, which possible benefit of the programme would that comparison set aside?',
    },
  }),

  'm25-interactions': lesson([
    'Two fitted lines can start at different heights and change at different rates.',
    'The starting gap belongs to the reference input. Different slopes mean the gap itself changes as you move along the axis.',
    'Do you need the gap at a particular input or how fast that gap changes?',
    'Two boats set out along the same channel. One begins farther ahead and the other sails faster. The lead at noon depends on the head start and the speeds. What would determine whether the boats ever draw level?',
    'If you drew both lines at the same input, how would the vertical gap change one step farther along?',
  ], {
    'predict-from-centred-line': {
      question: 'How far is flat ground from the point where this line takes its intercept?',
      lens: 'Where on the centred axis does flat ground fall, and what direction does that move the fitted line?',
    },
    'why-not-split-data': {
      idea: 'An interaction lets one model represent group differences while sharing other assumptions across groups.',
      insight: 'Separate fits can give the same lines under some assumptions. Consider what information about variability might be useful to both groups.',
      question: 'Which quantities could the two groups reasonably help estimate together?',
      lens: 'If the two groups each supplied a line, which remaining uncertainty might they estimate better together?',
      slate: 'Two ships follow different routes but use the same kind of compass. Separate charts could show both routes accurately. If both crews also need to estimate ordinary compass error, what could they gain by comparing their logs?',
    },
    'what-interaction-supports': {
      question: 'What comparison do the slope estimates make, and what would require evidence about causes?',
      lens: 'If you compared changes over equal stretches of terrain, what would the gap between slopes let you claim?',
    },
    'coffee-gap-closes': {
      question: 'How much of the initial gap closes with each cup?',
      lens: 'If the two fitted lines cross, how much of the original advantage must their different slopes have erased?',
    },
  }),

  'm26-continuous-interactions': lesson([
    'An interaction means that the slope for one input depends on the other input.',
    'The product term changes whenever either input moves. Its sign tells you how a slope changes as the other input rises.',
    'Which input is moving, and at what level is the other being held?',
    'A sailmaker tests a wider sail in light and strong winds. Extra cloth adds little speed in a breeze and much more in a gale. Would the benefit of one more yard of cloth have a single value without specifying the wind?',
    'Picture a separate line at each level of the other input. How much does your chosen line rise per unit?',
  ], {
    'uncentred-water-coefficient': {
      question: 'Where does zero on the original scale fall on the centred scale?',
      lens: 'Which line would you be reading if you held the other input at its original zero?',
    },
    'negative-interaction-reading': {
      question: 'Could a slope decrease and still be positive at the stated level?',
      lens: 'If you sketched a gentler upward line beside a steeper one, what would the interaction sign tell you about each?',
    },
    'study-sleep-slope': {
      question: 'On the centred scale, where does this student sit relative to average sleep?',
      lens: 'Imagine drawing a study line for this student’s sleep level. How should its steepness differ from the average line?',
    },
  }, {
    default: body => /slope zero/.test(body) ? {
      question: 'At what level of shade would a change in water make no difference?',
      lens: 'Picture a line for each shade level. When would the interaction flatten the original water slope completely?',
    } : null,
  }),

  'm27-metropolis': lesson([
    'With symmetric proposals, the relative weights of two locations govern the chance of moving.',
    'The sampler should visit low-weight places sometimes. Accepting and staying put account for all possibilities when a move is proposed.',
    'How often should the less favoured destination win a visit relative to the current one?',
    'A ferry proposes crossings equally often from either bank, but should spend more time on the busy bank. It always accepts a trip toward the busy side. How often should it agree to return if the long-run traffic must balance?',
    'If proposals are equally easy in both directions, what balance of accepted trips would maintain the two weights?',
  ], {
    'tune-step-size high-acceptance-claim': [
      'A good chain covers the distribution and brings back genuinely different draws.',
      'Tiny proposals can be easy to accept yet leave neighbouring draws alike. Enormous proposals can keep the chain stuck through rejections.',
      'How far does the chain actually travel between useful observations?',
      'One surveyor takes a hundred steps around a single tree. Another attempts leaps across a gorge and repeatedly turns back. Both have logged a hundred attempts. What would the paths look like for someone who explored the whole island?',
      'What would a map of the accepted locations reveal that the fraction of accepted proposals leaves out?',
    ],
    'uphill-only-rule': {
      question: 'Once the chain reaches a high point, how could it revisit a less probable region?',
      lens: 'Imagine a section below the peak that deserves regular visits. How could a chain that only climbs get back there?',
    },
  }),

  'm28-hmc': lesson([
    'Hamiltonian sampling uses slopes and momentum to travel through a distribution along curved paths.',
    'A path can stop because it ran out of allowed length or because the numerical steps failed to follow a tight bend.',
    'Is the concern how the path travels, how far it goes or where it tries to finish?',
    'A marble rolls through a twisting trough. A sketch made at long intervals can miss a tight bend. A short film may end while the marble is still rolling. Which problem would a finer sketch solve, and which needs a longer film?',
    'What would distinguish a path cut short from one that cannot follow a bend or one aimed only at the peak?',
  ], {
    'hmc-accept-from-energy': [
      'A perfectly followed Hamiltonian path would preserve total energy from start to finish.',
      'A numerical path can gain energy. A larger artificial gain makes its endpoint less credible, while acceptance can never exceed certainty.',
      'Did the path gain or lose energy, and how should that affect acceptance?',
      'Imagine coasting down one hill and up another without friction. Reaching the starting height makes sense. A drawing that shows the cart soaring above it suggests a calculation error. Which drawing would need the strongest correction?',
      'If the simulated path had conserved energy perfectly, how would its acceptance compare with the proposal you have?',
    ],
    'hmc-beats-metropolis': {
      question: 'Which path makes progress through the narrow region without revisiting nearly the same point?',
      lens: 'If you laid the paths over the same curved region, which one would collect more genuinely different locations?',
    },
    'tune-hmc': {
      question: 'Can the path follow tight bends while still travelling far enough to explore?',
      lens: 'Where is the tightest bend the simulation must follow, and what does a shorter step cost elsewhere?',
    },
    'nuts-divergences': {
      question: 'What could repeated failures to follow a path mean for the regions represented in your sample?',
      lens: 'If failures cluster in a narrow region, how representative could the surviving draws be of that region?',
    },
    'hmc-vs-gradient-descent': {
      idea: 'Using a gradient tells you how to steer. The goal determines what counts as success.',
      insight: 'Momentum can carry a sampler past a peak. A collection of draws needs to represent both common and less common regions.',
      question: 'Would a path that settles at the best point represent the whole distribution?',
      lens: 'If both methods found the highest point, which would still have reason to leave it and visit the tails?',
    },
  }),

  'm29-diagnostics': lesson([
    'Effective sample size measures how much independent information survives dependence between successive draws.',
    'With positive autocorrelation, each interior draw shares information with neighbours on both sides. Independent chains contribute separate information.',
    'Which chains count here, and how much information is repeated within each chain?',
    'Several crews copy a tide log. The next entry from each crew partly repeats its own previous entry, but crews work independently. Which entries can be redundant with a given one? Would twice as many written lines always mean twice as much evidence?',
    'If you marked a draw and its correlated neighbours, how much information would that stretch repeat in each independent chain?',
  ], {
    'mcse-from-ess': {
      idea: 'Monte Carlo error measures the uncertainty from using a finite sample to estimate a posterior mean.',
      insight: 'Averaging independent information reduces variance. Standard error is measured in the original units, so it shrinks more slowly than variance.',
      question: 'How many independent draws would give this estimate the same precision?',
      lens: 'If you repeated the run, how widely should the estimated means vary compared with the individual draws?',
    },
    'healthy-trace-set rhat-agreement-not-proof tame-wild-chain': [
      'Chains aimed at the same distribution should explore similar ranges without a lasting trend.',
      'Agreement is reassuring, though several chains might all miss the same region. Persistent differences point to a problem worth investigating.',
      'Do the chains mix through the same range, or can you tell them apart?',
      'Several surveyors chart a marsh from separate starting points. If each keeps finding different depths, compare their routes. If their maps agree, could all of them still have missed a pool beyond the reeds?',
      'Could you guess which chain supplied a draw from its location alone, and what would that tell you?',
    ],
    'ridge-prior slow-model-first-move': [
      'A long narrow ridge can let parameters trade places while the predictions barely change.',
      'Weakly constrained parameters can take a chain a long time to explore. More draws alone may repeat the same local behaviour.',
      'Which plausible limits on individual parameters would still allow the data to speak?',
      'Two people pull a rope with a bell attached to its middle. You can measure the position of the bell much better than either pull. What would knowing a realistic range for each person’s strength add to the picture?',
      'If two parameters could move oppositely without changing a prediction, what would keep the sampler from wandering indefinitely?',
    ],
  }),

  'm30-maxent-links': lesson([
    'A log link describes equal shifts in terms of proportional changes in the expected count.',
    'A step in the opposite direction must undo the previous change. Repeated equal steps have the same relative effect from each new level.',
    'Does the question ask for a new level or the factor relating two levels?',
    'The marks on a harbour gauge read one, two, four and eight fathoms, spaced evenly. Moving one mark has a different effect in fathoms depending on where you start. What stays constant across steps, and what would a backward step undo?',
    'If every step spans the same ratio, what happens to the starting level over the requested number and direction of steps?',
  ], {
    'pebble-ways': [
      'Several ordered placements of distinct pebbles can give exactly the same bucket totals.',
      'Swapping pebbles inside one bucket leaves its membership unchanged. Swapping between buckets usually changes which pebbles belong where.',
      'Which rearrangements are invisible once you record only the members of each bucket?',
      'A crew lines up before boarding two boats. Some changes in the queue merely change seating order within a boat. Others send a passenger to a different boat. Which changes matter if all you keep is a manifest for each boat?',
      'If the pebbles lined up before going into buckets, how many different lines would leave exactly the same memberships?',
    ],
    'maxent-fixed-variance maxent-binomial-candidates maxent-slope-prior': [
      'Maximum entropy leaves as much uncertainty as possible while respecting the information specified.',
      'A distribution can look very spread out and still waste most of its probability on a narrow cluster or violate a constraint.',
      'Which candidates meet the stated constraints, and how evenly do they spread the remaining uncertainty?',
      'A clerk must draw a cargo manifest knowing only an average load and a measure of spread. Ruling out heavy crates altogether adds information. What else would the clerk be assuming by making one particular load overwhelmingly common?',
      'If you only knew the stated constraints, which extra preferences among possible outcomes would each candidate silently impose?',
    ],
    'line-breaks-bounds link-step logit-coef-probability': [
      'A probability has two limits. A straight predictor can keep going past either one.',
      'A logit curve bends toward those limits. Equal steps along the input axis can cover very different distances on the probability scale.',
      'How does the steepness of the curve depend on where you begin?',
      'A tide gauge uses a small float that barely moves near the top and bottom stops. In the middle it responds freely. If the water rises the same amount at three starting levels, where will the float show the greatest change?',
      'Picture the same horizontal step at several points on the curve. Where would it move the probability most?',
    ],
  }),

  'm31-logistic': lesson([
    'Odds compare events with non-events. A probability gives events their share of the whole.',
    'A fixed change in log-odds scales the odds by a factor. Its effect on probability depends on the starting balance.',
    'Which two groups are compared in the ratio you need?',
    'A tray holds amber and blue beads. Imagine adding amber beads until the amber-to-blue ratio doubles, leaving the blue pile alone. The total number of beads also changes. Would the amber share of the whole tray necessarily double?',
    'If you drew separate piles for cracked and intact pieces, which pile or total belongs underneath the requested fraction?',
  ], {
    'prior-flat-on-probability': {
      idea: 'The logit curve squeezes wide stretches of the predictor into small regions near the probability limits.',
      insight: 'A prior spread widely over log-odds can crowd both extremes. A narrow prior can pile too much weight in the middle.',
      question: 'Where are the draws crowded, and which part of the curve sent them there?',
      lens: 'If equal intervals on the predictor axis shrink near the ends of the probability scale, where could the draws pile up?',
    },
    'odds-ratio-from-coefs': {
      question: 'Which condition goes in the numerator, and how do differences on a log scale behave?',
      lens: 'If the partner effect increased the odds, on which side of an even ratio should your comparison land?',
    },
    'partner-contrast-reading': {
      question: 'What would equal odds look like on this contrast scale, and how precise are the estimates?',
      lens: 'If the partner made no difference, what value would your contrast take, and how plausible is that value?',
    },
    'absolute-effect-by-actor fivefold-odds-icons headline-fivefold': {
      question: 'How much room does the starting probability leave for a noticeable change in actual cases?',
      lens: 'Imagine two groups starting at very different risks. Could the same odds multiplier produce similar numbers of extra cases in both?',
    },
  }),

  'm32-aggregated-binomial': lesson([
    'An overall rate depends on the group rates and how much each group counts.',
    'Choosing a group uniformly and choosing a person or item uniformly can give different chances of landing in a large group.',
    'What gets equal weight here, and which groups contribute the most observations?',
    'One ferry carries a crowd, another carries a handful of passengers. Imagine asking the same question of one random passenger from each ferry, then of everyone on the quay. Whose answers would carry more influence in the second survey?',
    'Picture drawing a group first, then an individual. Would each group get the same chance as in a draw from everyone?',
  ], {
    'apply-like-men': {
      question: 'How could the overall rate move if every departmental rate stayed fixed?',
      lens: 'If the same numbers applied to each department in both groups, what source of the overall gap would remain?',
    },
    'admit-odds-ratio': {
      idea: 'A difference in log-odds describes a ratio on the original odds scale.',
      insight: 'Turning the comparison around reverses the sign on the log scale and inverts the ratio on the odds scale.',
      question: 'Which group is being compared against which, and on what scale?',
      lens: 'If you reversed the comparison, what would happen to the sign of the log difference and to the odds ratio?',
      slate: 'A chart marks equal ratios as equal distances. Moving right by one mark scales the odds up, while the same move left undoes that change. If two marks are close together, how different could the underlying odds be?',
    },
    'within-dept-reading promotion-grades': {
      question: 'Which differences between groups could disappear from view when you compare within each category?',
      lens: 'If two groups were distributed differently across categories, what could still change about the overall rates?',
    },
    'aggregated-vs-long': {
      idea: 'Within a group sharing one probability, each outcome contributes evidence about that same probability.',
      insight: 'A count forgets the order of the records. Ask whether any predictor or probability in the model depended on that order.',
      question: 'Which information used by this model would disappear when the rows are combined?',
      lens: 'If two records traded places inside the same group, which part of this model could tell the difference?',
    },
    'dept-collider-u': [
      'A shared consequence can create an association between its causes when you condition on it.',
      'If either cause helps explain the same selection, knowing one can change what you infer about the other among selected people.',
      'Which paths through department change when you compare applicants within a department?',
      'A crew accepts sailors with excellent navigation or exceptional strength. Among accepted sailors, learning that someone struggles with maps might tell you something about their strength. Did you need that relationship to hold among all applicants?',
      'If different strengths could lead applicants to the same department, what might you infer about one strength from the other?',
    ],
  }),

  'm33-poisson': lesson([
    'A rate describes events per unit of exposure. A count covers the whole exposure.',
    'At a fixed rate, a longer exposure creates more opportunities. In a Poisson model the same parameter controls the mean and variance.',
    'How much exposure belongs to the requested count, and what stays constant per unit?',
    'Two lighthouse keepers count passing boats on watches of different lengths. Suppose the traffic rate stays constant. A longer watch gives more chances for boats and more opportunities for random variation. Would you compare the raw totals to judge traffic intensity?',
    'Imagine splitting the exposure into equal stretches. What does each contribute to the expected total and its variation?',
  ], {
    'prior-lines': {
      idea: 'A prior on the intercept and slope implies a whole family of predicted counts.',
      insight: 'With a log link, a modest slope can yield extreme counts far from the reference input. Plausibility matters across the range.',
      question: 'Are the curves already implausible at the centre, or do they spread out near the ends?',
      lens: 'Which curves have implausible starting values, and which only become implausible after several changes in population?',
    },
    'tool-factor-high tools-next-step': [
      'A log link converts equal changes in the predictor into equal ratios of expected counts.',
      'The same ratio can produce a large numerical change from a high baseline and a small change from a low one.',
      'Do you need the multiplier itself or the new count after that change?',
      'Two gardens expand by the same percentage. The larger garden needs many more new fence posts, yet both have grown by the same factor. How would a mark for the starting size help you distinguish the factor from the new total?',
      'If each step brought the same relative gain, what would that mean for the increase from this particular starting level?',
    ],
    'offset-coefficient': {
      question: 'What should doubling the exposure do to the expected count if the rate is unchanged?',
      lens: 'If you joined two identical observation periods, how would their expected counts compare with one period’s count?',
    },
    'junction-exposure': {
      question: 'How could a model distinguish a busier junction from one simply watched for longer?',
      lens: 'If two junctions had the same underlying risk, what difference could watching one longer produce in their records?',
    },
  }, {
    default: body => /count variance/.test(body) ? {
      insight: 'Poisson variation grows with the expected total. Joining independent lengths brings together the fluctuations from each piece.',
      question: 'What expected count sets the scale of Poisson variation over this length?',
      lens: 'If you divided the cable into equal pieces, which source of uncertainty would be repeated along its full length?',
    } : null,
  }),

  'm34-multinomial-survival': lesson([
    'Softmax scores describe competing options on a log scale. Every option contributes to the total weight.',
    'A zero score can still represent a possible outcome. Only relative weights matter when dividing one whole probability among destinations.',
    'Which weights belong to the requested event, and which options compete for the whole?',
    'Three boats sell tickets for one raffle. Your family holds all the tickets from two boats. Doubling every boat’s ticket supply leaves the shares unchanged. Which tickets count toward your chance, and which belong in the full draw?',
    'Imagine giving each option tickets according to its score. Which tickets win for your event, and who else has tickets?',
  ], {
    'pivot-flips-slope repivot-slopes': [
      'A pivot gives every option a common reference for comparing its score and slope.',
      'The same score can be increasing relative to one rival and falling relative to another. The underlying choices have stayed the same.',
      'How quickly does each score move compared with the score chosen as reference?',
      'Three boats sail downriver at steady speeds. From the slowest boat the middle one pulls ahead. From the fastest it falls behind. What speed would a sailor report for the boat they are standing on?',
      'If you stood on the new reference line, which other lines would gain ground and which would fall behind?',
    ],
  }),

  'm35-overdispersion': lesson([
    'Counts can vary within a group and because the underlying rate varies between groups.',
    'The average variance at a fixed rate captures one source. Variation in the conditional means supplies another source of spread.',
    'How much variation would remain if you knew each group’s rate exactly?',
    'One kiln runs hot and another runs cool. Even at a fixed temperature each batch varies a little. Mix their ledgers without kiln labels. Where would you see the extra spread from the different typical batches?',
    'If you drew a new group before each count, what spread would that introduce beyond the ordinary within-group scatter?',
  ], {
    'betabinomial-variance': {
      question: 'How strongly does the dispersion term change the spread expected under one shared probability?',
      lens: 'If the probability were identical across all groups, what part of the stated variance would have no role?',
    },
    'gammapoisson-variance': {
      idea: 'A gamma-Poisson count varies because of ordinary Poisson noise and differences in the underlying rate.',
      insight: 'In this parameterisation the extra variance grows with the square of the mean and fades as the dispersion parameter increases.',
      question: 'Which part of the spread would still be there if every rate were identical?',
      lens: 'If the dispersion parameter grew very large, which source of variance would you expect to fade?',
    },
    'ppc-admission-rows': {
      question: 'Which predictions allow enough row-to-row variation to accommodate the observed rates?',
      lens: 'If the model generated another set of rows, would its ranges allow the scatter you actually see?',
    },
    'kline-gamma-poisson': {
      question: 'What can change about prediction intervals even when the expected count stays fixed?',
      lens: 'If the centres of two forecasts coincided, how could the extra variation still show up in their ranges?',
    },
    'schools-dispersion': {
      question: 'What would ignoring differences among schools do to the reported precision?',
      lens: 'If pupils in one school share a pass rate, how much independent evidence does an extra pupil supply about other schools?',
    },
  }),

  'm36-zero-inflation': lesson([
    'A zero can arise because activity was impossible or because an active process produced nothing.',
    'Positive observations can come only from the active process. For a question conditional on zero, the relevant population changes.',
    'Which paths reach the observation, and which days belong in your comparison?',
    'Some evenings the pier closes. On others it opens but nobody comes. Mark these with two colours on a calendar of visitor counts. If you see an empty pier, how would both colours affect your belief that the pier was closed?',
    'Picture a calendar marked by whether work was possible and whether anything was produced. Which marks belong in your event?',
  ], {
    'zip-prob-positive': {
      question: 'What must be true before the ordinary count process can produce this positive count?',
      lens: 'On a calendar of all days, which ones would even qualify for a positive count from the ordinary process?',
    },
    'plain-poisson-rate': {
      question: 'Whose days enter the overall average, and which days contribute any output?',
      lens: 'If every blank day stayed in the ledger, how would the average compare with an average over working days alone?',
    },
    'drinking-given-zero': {
      question: 'Among just the days with empty pages, which could have been working days?',
      lens: 'If you turned only to blank pages, which two kinds of days could you be looking at?',
    },
    'slow-monastery-lane': {
      question: 'When an ordinary working day often yields nothing, how informative is a blank page about drinking?',
      lens: 'If blank pages often appeared during ordinary work, how tightly could the log pin down the share of drinking days?',
    },
    'fishing-survey-zeros': {
      question: 'What information about effort disappears when all empty catches are recorded alike?',
      lens: 'If two groups both returned empty-handed, what would distinguish a poor fishing trip from an afternoon spent ashore?',
    },
  }, {
    default: body => /Given zero/.test(body) ? {
      question: 'Of the days with no output, which came from each operating state?',
      lens: 'Imagine crossing out every productive day. Which remaining days would be included in the fraction that were shutdowns?',
    } : {
      question: 'Which days can produce a positive count, and how often do they succeed?',
      lens: 'Imagine marking open days on a calendar. What fraction of the full calendar would show both an open furnace and some output?',
    },
  }),

  'm37-ordered': lesson([
    'A cumulative probability includes every ordered category up to and including a chosen threshold.',
    'Adjacent thresholds enclose a single category. A category above the last threshold occupies whatever share remains beyond it.',
    'Where does the requested category sit relative to the two boundaries?',
    'A staircase rises from the shore. Tally everyone on or below each step. A person standing halfway up appears in every higher tally too. Which people enter the tally for the first time at the step you care about?',
    'If the observations stood in order, where would the group you need begin and end in the line?',
  ], {
    'phi-for-half': {
      idea: 'A cumulative probability of one half puts equal weight on either side of the threshold.',
      insight: 'The logit scale measures the balance between those sides. An advantage in either direction moves the log-odds away from zero.',
      question: 'Where does the predictor exactly balance the cutpoint for this category?',
      lens: 'If half the ratings stood on each side of the cutpoint, where would that place their cumulative log-odds?',
    },
    'coefficient-on-cumulative-log-odds': {
      idea: 'An ordered logit compares the chance of being at or below a threshold with being above it.',
      insight: 'Equal chances give neutral log-odds. The sign with which a predictor enters the threshold equation determines which side gains probability.',
      question: 'As the predictor rises, which side of the threshold gains weight?',
      lens: 'Picture the threshold staying fixed as the predictor changes. Which way do the odds of landing below it move?',
    },
    'worst-story': {
      question: 'Which distribution puts the greatest weight toward the low end of the rating scale?',
      lens: 'If you sorted each group’s responses from low to high, which would keep you among low ratings longest?',
    },
    'star-reviews-straight-line': {
      question: 'How can a model respect the boundaries and the order of the available ratings?',
      lens: 'What would happen to a forecast at the extreme ends if the model placed probability only on available ratings?',
    },
    'ordered-predictor-total': {
      idea: 'An ordered predictor can distribute an overall change across unequal steps.',
      insight: 'Each step gets a share of the same quantity. The combined shares describe the journey across the entire scale.',
      question: 'How much of the overall change has accumulated at the top level?',
      lens: 'If the entire staircase accounts for one overall change, how much of that change belongs to any single step?',
    },
  }),

  'm38-partial-pooling': lesson([
    'Partial pooling lets local evidence and a shared group pattern influence the same estimate.',
    'Their relative precision determines the balance. A precise local estimate has more influence than a noisy one at the same distance.',
    'How far apart are the estimates, and which one has the stronger evidence behind it?',
    'A chart marks the usual depth in a bay. One inlet has a single sounding and another has a long reliable survey. Both report unexpectedly shallow water. Which local reading would you let pull your estimate farther from the bay average?',
    'Imagine a tug between the local estimate and the group centre. What sets the strength of each pull?',
  ], {
    'weight-on-own-data': {
      question: 'How much of the available precision comes from this tank’s own observations?',
      lens: 'If the local and shared information were balanced, where would the estimate sit, and what would upset that balance?',
    },
    'extreme-shrinks-more': {
      question: 'Which raw rate is far from the group centre, and how precisely is it known?',
      lens: 'If two tanks had equally precise estimates, which one would travel farther under the same fraction of shrinkage?',
    },
    'sigma-to-complete-pooling': {
      question: 'How much variation between groups would leave almost no room for distinct estimates?',
      lens: 'If the population allowed almost no differences across tanks, how much could any single tank’s estimate move away?',
    },
    'ponds-where-pooling-helps': {
      question: 'When are local estimates noisy enough for shared information to make the biggest difference?',
      lens: 'If you repeated the survey, which raw estimates would wander most from one survey to the next?',
    },
    'two-clinics': {
      question: 'How much evidence lies behind each apparent success rate?',
      lens: 'Would you trust a perfect record just as much if it came from only a handful of operations?',
    },
  }),

  'm39-funnel': lesson([
    'A standardised draw describes a position in units of the local standard deviation.',
    'Changing the scale stretches distances and standard deviations together. Variance measures spread in squared units, so its ratio behaves differently.',
    'Which scale applies here, and is the requested quantity a distance or a squared spread?',
    'A mapmaker prints the same chart at several sizes. A point sits one grid square from the centre on every copy. If the squares grow wider, what happens to the measured distance? What happens to the area of a square?',
    'If you stretched the scale while keeping the standardised position fixed, how would distances and squared distances respond?',
  ], {
    'smaller-steps-funnel noncentred-run quiet-but-slow which-cluster-to-noncentre': [
      'A funnel forms when a small group spread squeezes many effects into a narrow region.',
      'Small steps can help a sampler navigate a tight neck but slow its travel elsewhere. Standardised coordinates can change that geometry.',
      'Where could the path get squeezed, and how much independent exploration survives?',
      'Imagine a river chart drawn with the channel narrowing to a thread. Another map records distance along the river and the fraction across it. The same boat positions now occupy a rectangle. Which map makes a fixed step easier to manage?',
      'If the same step had to work in a narrow neck and a wide basin, where would it struggle?',
    ],
  }),

  'm40-new-clusters': lesson([
    'A population forecast depends on the predictions within groups and the composition of that population.',
    'A group can be common in a survey and rare in the population of interest. That changes its influence on the average.',
    'Whose population are you describing, and what share of it belongs to each group?',
    'A harbour survey interviews equal numbers of sailors and shopkeepers. In the village most people keep shops. When estimating how often the whole village sails, whose habits should have more influence? Would the same balance make sense aboard a ship?',
    'If a random member of the target population walked in, which group would they be most likely to represent?',
  ], {
    'known-actor-prob new-actor-one-draw new-tank': [
      'Each individual has a baseline. A group average leaves room for variation around it.',
      'A familiar individual has evidence about their baseline. For a new one, plausible deviations from the group centre still matter.',
      'What information sets this individual’s starting point before you interpret the probability?',
      'One ferry has a long record of delays. A newly launched ferry shares its route but has no record yet. Even if you knew the fleet’s average delay perfectly, how would your predictions for the two boats differ?',
      'If you picked a new individual instead of one already measured, what would still be uncertain about their baseline?',
    ],
    'ceiling-effect': {
      idea: 'An equal increase in log-odds can mean different increases in probability at different baselines.',
      insight: 'The probability curve flattens near its extremes. Near certainty very little probability remains available to shift.',
      question: 'Where on the probability curve does each actor begin?',
      lens: 'Imagine moving both actors the same distance along the curve. How much vertical room does each have left?',
      slate: 'Two bowls can each hold the same amount. One is nearly full and the other is half empty. Tip identical ladles into them. What limits the rise in water level, and which bowl has room for the larger change?',
    },
    'poststrat-fails': {
      question: 'Could correct population weights repair an estimate already biased within its own group?',
      lens: 'If every group estimate missed the same kind of household, what could correcting the group sizes actually repair?',
    },
  }),

  'm41-varying-slopes': lesson([
    'A local line can differ from the population line in its starting point and slope.',
    'The intercept adjustment describes a gap at zero. The slope adjustment changes the gap for every unit of the input.',
    'Which local differences matter for the level, the rate of change or the crossing?',
    'A fishing boat leaves before the fleet but moves more slowly. Draw distance against time for the boat and the fleet. What sets the early lead, what erodes it and what would be true where the lines meet?',
    'If you traced the local and average lines side by side, what would happen to their initial separation as the input rises?',
  ], {
    'build-a-town conditional-slope': [
      'Correlation describes how a group’s starting point tends to accompany its rate of change.',
      'An unusual start is measured against the spread of intercepts. The spread of slopes determines what a comparable change means for slopes.',
      'For a below-average starting point, which way should the expected slope shift?',
      'Mark the size of each morning queue across the page and its later change up the page. A falling cloud of dots means larger starts tend to accompany smaller changes. Would you expect a new small queue to follow that pattern exactly?',
      'If the starting value were unusually small, what would the tilt of the population cloud suggest about the change?',
    ],
    'rho-sample-size': {
      idea: 'A correlation across groups describes how their starting points and slopes vary together.',
      insight: 'Another visit helps measure a particular group’s behaviour more precisely. A new group contributes a fresh pair of measurements.',
      question: 'How many independent pairs of starting points and slopes inform this correlation?',
      lens: 'If you doubled visits without adding any cafés, how many new intercept-and-slope pairs would the population gain?',
      slate: 'A clerk measures every mast and sail in the harbour repeatedly. Those readings sharpen estimates of each boat’s dimensions. If the clerk wants to study how mast and sail sizes go together across boats, what counts as a fresh example?',
    },
    'why-moved-most does-pooling-pay': {
      idea: 'Partial pooling weighs local evidence against the pattern of intercepts and slopes across groups.',
      insight: 'An unusual slope estimated from few observations can shift substantially, particularly if its pairing with the intercept is unexpected.',
      question: 'What does the group pattern contribute where the local evidence is weakest?',
      lens: 'If a local slope is poorly measured, what information could a well-measured starting point add about it?',
    },
    'two-correlations': {
      idea: 'A starting level can be related differently to a later level and to the change between them.',
      insight: 'A large initial difference can persist even when the two groups move closer together over time.',
      question: 'Is the second quantity the change itself or the starting value plus that change?',
      lens: 'Could a café with a large drop still have a longer afternoon wait than one that started nearly empty?',
    },
  }),

  'm42-measurement-missing': lesson([
    'The reason a record disappears determines what you can learn from the surviving records.',
    'Information you still have may explain the gaps. A link to the missing value can remain even within otherwise identical groups.',
    'Among records matched on all observed facts, what could still affect which values disappear?',
    'A clerk loses envelopes in a storm. Another loses only those from a particular street. A third hides letters that contain bad news. If every envelope still bore an address, which losses could that address help explain?',
    'If every surviving detail matched between two records, could the hidden value still make one record more likely to vanish?',
  ], {
    'measurement-weight flatten-slope': [
      'A noisy measurement mixes real differences with variation from the measuring process.',
      'The relative sizes of those variances determine how much of the observed spread carries information about the underlying quantity.',
      'How much of the variation could the measurement error explain on its own?',
      'A ruler with a loose end gives different lengths even for the same rope. Compare readings from one rope with readings from a whole shipment. If their spreads are nearly equal, how well can the ruler distinguish the ropes?',
      'If you repeatedly measured the very same object, how much of the total spread could you reproduce?',
    ],
    'missing-as-parameter': {
      idea: 'A missing value is uncertain, while other measurements from that same case can still be informative.',
      insight: 'A joint model can express which values remain plausible and how uncertainty about them affects the rest of the analysis.',
      question: 'Which observed measurements could still tell you something about each unknown value?',
      lens: 'Suppose a row loses just one measurement. Which relationships could still narrow the plausible range for that missing value?',
    },
    'why-missing': {
      question: 'Which earlier variable could explain both the value and the chance of losing it?',
      lens: 'Which recorded fact would let you compare like cases without learning the hidden value itself?',
    },
  }),

  'm43-science-selection': lesson([
    'A collection of significant findings can contain genuine discoveries and false alarms.',
    'Power describes which real effects survive the filter. The false alarm rate acts on a separate pool that may be much larger.',
    'How many findings could each pool send through the filter, and which pool matters afterward?',
    'A net catches most large fish and a few small ones. Small fish are plentiful. Even an excellent net could land many of them. What would you need to know about the sea before predicting the contents of the catch?',
    'If you labelled all the discoveries by where they came from, which labels could still appear among the significant results?',
  ], {
    'needed-newsworthiness admitted-students': [
      'Selecting on a combined score can create a relationship between the parts of that score.',
      'A weak showing on one measure can require a stronger showing on another just to enter the selected group.',
      'What combinations could clear the threshold, and which combinations would you never see afterward?',
      'A boat wins a berth for the combined weight of cargo and ballast. Among boats just heavy enough to qualify, a lightly loaded one must carry something else. Would that tell you how cargo and ballast relate across the entire fleet?',
      'If a candidate qualified despite a low score in one area, what must the other score have contributed?',
    ],
    'smallest-significant filter-at-power': [
      'A significance filter judges the size of an estimate relative to its standard error.',
      'When genuine effects are hard to detect, estimates helped by unusually large sampling errors can be overrepresented among published results.',
      'How large must the estimate look on this scale to pass the filter?',
      'A judge can hear a song only above the background noise. On stormy days only unusually loud performances reach the judge. Would those performances represent the singer’s usual volume? What would change in a quieter hall?',
      'If the standard error changed but the true effect stayed fixed, which estimates would now be allowed through?',
    ],
  }),

  'm44-social-relations': lesson([
    'An exchange can reflect the sender, the receiver and something particular to their relationship.',
    'A person who participates heavily in both roles can make opposite directions look related across many pairs without any special exchange.',
    'Which part follows a person everywhere, and which belongs to just this direction of this pair?',
    'A harbour master sends notices to every boat and receives many reports. Each boat therefore appears to exchange many letters with the master. What pattern would remain if you allowed for the master’s usual volume of outgoing and incoming mail?',
    'Could two people seem to return each other’s favours simply because of how they treat everyone else?',
  ], {
    'direction-correlation': {
      question: 'How much of the shared variation could come from the people at both ends?',
      lens: 'If neither pair responded specially to the other, how much correlation could each person’s two usual roles still create?',
    },
    'fake-reciprocity': {
      question: 'What if the busiest senders are also the busiest receivers across all their relationships?',
      lens: 'If you paired a generally active person with anyone else, what would tend to happen to both totals?',
    },
    'column-stripes': {
      question: 'Which role stays the same as you move down one column?',
      lens: 'Imagine holding the recipient fixed and changing the sender. Would the same stripe still stand out?',
    },
    'sigma-d-reading': {
      question: 'Does the size of a spread tell you how closely opposite directions move together?',
      lens: 'If each pair had an unusual exchange in one direction, what would you still need to learn about the reverse direction?',
    },
  }, {
    default: {
      insight: 'The terms are signed changes on the log scale. Setting one to zero removes only the influence associated with that term.',
      question: 'Which terms belong to this particular direction and remain active in the proposed comparison?',
      lens: 'If you drew an arrow from sender to receiver, which signed effects belong at each end and which to the arrow itself?',
    },
  }),

  'm45-gaussian-processes': lesson([
    'A covariance function describes how strongly two readings vary together at a given distance.',
    'At zero separation it gives the variance of one reading. Shared variation tends to cancel when comparing the difference between readings.',
    'How much variation is common to the two locations at this separation?',
    'Two floats rise and fall together with the tide. Nearby floats also share passing waves. Their individual heights may vary considerably while the gap between them hardly changes. What happens to that gap when each float meets different waves?',
    'Imagine the two readings rising together. How much of that movement would disappear when you compared their difference?',
  ], {
    'kernel-playground': {
      question: 'Which part of the curve sets its height at zero, and which determines how quickly it falls?',
      lens: 'If you pinned the curve at its starting height, which feature could still change its reach at a distance?',
    },
    'band-widest narrow-the-gap': {
      idea: 'An observation tells you most about locations with which it shares substantial covariance.',
      insight: 'A longer reach can narrow a prediction band across a gap. That expresses stronger assumptions about smoothness, which may be wrong.',
      question: 'Where can nearby measurements still constrain the curve under this choice of kernel?',
      lens: 'If the nearest reading were moved farther away, what would the kernel let it tell you about this location?',
    },
    'rho-limit far-forecast': {
      idea: 'A distant observation has little influence when the covariance has decayed almost to zero.',
      insight: 'The model still has a prior mean and spread. A recent local trend can influence a forecast only through the specified model.',
      question: 'How much connection remains between distinct locations at the distance in question?',
      lens: 'At the stated separation, how much could changing one observation still influence a forecast at the other location?',
    },
  }, {
    default: body => /variance of the difference/.test(body) ? {
      question: 'How much of the variation in each reading cancels out in a difference?',
      lens: 'Imagine moving the villages together until both readings coincide. What would their shared variation do to the variance of the gap?',
    } : {
      question: 'What fraction of the covariance at zero distance survives at the stated separation?',
      lens: 'Imagine plotting covariance against distance. How far down from the starting height does the kernel put this pair of villages?',
    },
  }),

  'm46-mechanistic': lesson([
    'A geometric model connects size to the lengths that determine a shape.',
    'An area spans two directions. A volume also extends through a depth or height, which can change by a different factor.',
    'Which dimensions change with the stated scale, and which ones enter the quantity you need?',
    'A builder enlarges a square tile and then stacks copies of it. Doubling a side affects how many small squares fit across and down. Would adding more layers change the footprint? What would it do to the space occupied?',
    'If you rebuilt the shape from small cubes, which directions would now fit more cubes than before?',
  ], {
    'lynx-steady-state': [
      'A population can hold steady while individuals are continually born and lost.',
      'The birth rate per predator depends on available prey. At equilibrium the gains and losses must balance over the same period.',
      'What prey abundance would make one predator’s expected contribution balance its risk of loss?',
      'Water runs into a cistern from a hillside spring and out through a tap. The waterline stays still even as water passes through. If the inflow depends on rainfall, what condition would identify the rainfall needed for a steady waterline?',
      'If the predator population were unchanged after a year, how would births supported by prey have to compare with deaths?',
    ],
    'lynx-lost-share': [
      'Exponential decay describes the fraction still present as time passes at a constant loss rate.',
      'Losses act on a shrinking population. A rate per year and the fraction gone by year’s end carry different meanings.',
      'Which part of the original population does the exponential describe, and which part is missing?',
      'A leaking barrel loses a fixed share of its remaining contents each hour. A mark on the barrel shows what is left. Does that mark itself record the amount that leaked, or is another part of the original fill relevant?',
      'If you drew the survivors as a shaded part of the original population, which part would show the loss?',
    ],
    'trapping-share autoregressive-shortcut': [
      'A count of observed animals depends on the population and the process that makes animals visible.',
      'The underlying population drives future encounters. A change in the fraction observed can change how large a population the same records imply.',
      'Which parts of the model depend on actual animal numbers rather than recorded pelts?',
      'A watchtower sees only some boats in a fog. A busier channel under thicker fog can give the same tally as a quiet channel in clear weather. Which number would matter for predicting encounters between boats?',
      'If the same pelt record represented a much larger population, which encounters in the model would occur more frequently?',
    ],
  }),

  'm47-cross-classified-slopes': lesson([
    'Crossed groups give an observation several memberships, each with its own shared adjustments.',
    'An adjustment attached to one group travels with it across different partners. The same coefficient can therefore appear in many observations.',
    'Which quantities belong to each group separately, and which are shared across the whole model?',
    'A troupe performs several plays in several theatres. A theatre’s acoustics follow it across plays. The length of a script follows it across theatres. How many different descriptions of acoustics and scripts would you need to describe all the performances?',
    'If a member of one group met a different partner, which adjustments would travel along unchanged?',
  ], {
    'count-parameters count-parameters-new-design': {
      question: 'Which parameters repeat per member, per cluster type or just once for the whole model?',
      lens: 'If you added just one new member to an existing group type, which quantities would actually need another copy?',
    },
    'sd-actors-blocks separate-matrices': {
      insight: 'Each type of group can have its own pattern of variation and its own relationships between treatment effects.',
      question: 'Would the same amount and pattern of variation make sense for both types of group?',
      lens: 'If one type of group varied greatly and another barely varied, how would a shared description represent that difference?',
    },
    'slopes-vs-intercepts-waic': {
      idea: 'WAIC estimates predictive performance and accounts for the flexibility a model actually uses.',
      insight: 'A score gap is easier to interpret in light of its own uncertainty. More nominal coefficients need not buy better predictions.',
      question: 'How large is the difference relative to its standard error?',
      lens: 'If both models faced a new set of cases, how surprising would a change in their ranking be?',
      slate: 'Two actors perform for the same audiences on several evenings. The applause differs a little each night. How much does a small average advantage mean if the nightly advantage keeps changing direction?',
    },
    'near-zero-block-correlation': {
      question: 'How precisely can a relationship be measured when both effects barely vary?',
      lens: 'If both effects were tiny, could a wide range of relationships produce almost indistinguishable predictions?',
    },
  }),

  'm48-discrete-absences': lesson([
    'An unobserved label leaves several possible explanations for the same observed record.',
    'Each explanation has a starting weight and a chance of producing the observation. Their combined support describes the observation itself.',
    'Are you weighing all ways the record could arise or asking which explanation produced it?',
    'The stamp on a parcel washes away. Two workshops use that wrapping paper, but one sends far more parcels. Among parcels with this paper, what matters besides the frequency with which each workshop uses it?',
    'If you listed each possible source beside its chance of producing this record, which contributions belong in your comparison?',
  ], {
    'summing-out-gain': {
      question: 'What information remains in the observed counts even for records without a label?',
      lens: 'If an unlabelled meadow still recorded a striking number of visits, which possible explanations might that support?',
    },
    'logsumexp-term': {
      question: 'Does the log score describe one possible label or the whole observed record?',
      lens: 'If the label stayed hidden, what single probability would your model have offered for the observation before scoring it?',
    },
    'read-posterior-probability': {
      question: 'What is uncertain about this particular meadow after its visits have been counted?',
      lens: 'If several meadows had this same record, would the model have to assign every one the same actual state?',
    },
    'per-row-weights': {
      question: 'Which prior weights apply to this row before you see its visit count?',
      lens: 'Suppose two meadows had the same count but different starting chances. How should their predicted count probabilities differ?',
    },
    'hard-imputation': {
      question: 'What uncertainty disappears when a likely label is treated as an observed fact?',
      lens: 'If a barely favoured label and a nearly certain one were both recorded as facts, what distinction would vanish?',
    },
  }, {
    default: {
      idea: 'The initial odds and the new evidence can favour opposite explanations for one record.',
      insight: 'Odds compare one source with the other. A probability compares one source with the combined support for both.',
      question: 'Which way does each piece of evidence lean, and what comparison does the question request?',
      lens: 'Picture two piles of receipts. Which pile starts larger, which retains a bigger fraction, and what comparison remains?',
    },
  }),

  'm49-hidden-minds': lesson([
    'Several hidden strategies can produce the same observed choice, sometimes just by chance.',
    'A common strategy contributes often, but only when it leads to that choice. Conditioning on the result changes which cases count.',
    'Which strategies could produce this result, and how often would each do so?',
    'Some sailors always follow the first flag they see. Others choose a pier at random. Both can arrive at the flagged pier. Among arrivals there, what would tell you how many followed the flag deliberately?',
    'If you sorted all the cases by strategy and then by observed choice, which piles would contribute to this result?',
  ], {
    'p-minority-first': {
      question: 'Which strategies now agree because of the order in which the colours appeared?',
      lens: 'If a child followed only the first colour, when would that look exactly like following the minority?',
    },
    'read-posterior': {
      question: 'How does the fraction making a choice differ from the fraction following a strategy?',
      lens: 'If you saw the choice alone, which other strategies could you mistake for following the majority?',
    },
    'why-random-wide': {
      question: 'Which other strategies could mimic the same pattern if random choices became less common?',
      lens: 'If more children guessed, which other strategy shares could fall without visibly changing the choices?',
    },
    'quiz-guess-mixture': {
      question: 'What part of the observed success could come from students who guessed?',
      lens: 'If nobody knew the answer, how many successes could still appear, and what would knowledge add?',
    },
    'design-order': {
      question: 'Which strategies become impossible to tell apart if the same colour always comes first?',
      lens: 'If you changed just the order, which strategies would change their prediction and which would keep it?',
    },
  }, {
    default: body => /Given a correct/.test(body) ? {
      question: 'Among correct replies alone, which came from knowledge and which from chance?',
      lens: 'If every wrong answer vanished from the log, what share of the remaining entries would still represent lucky guesses?',
    } : null,
  }),

  'm50-nut-cracking': lesson([
    'A growth curve relates age to the share of a mature ability already reached.',
    'The plateau sets the full scale. A fraction of the plateau depends on the shape of the curve and the age units.',
    'What fraction of the mature rate does the curve predict at a given age?',
    'A tree grows quickly when young and slows as it nears its mature height. On a drawing mark the mature height, then a smaller fraction of it. Where does the growth curve meet the second mark, and what does the horizontal axis measure?',
    'If the mature rate marked the top of a chart, where would the curve meet the requested fraction of that height?',
  ], {
    'expected-nuts': {
      question: 'How does age shape the work rate, and how long does the bout last?',
      lens: 'If two chimpanzees worked for equal times, how would their positions on the growth curve affect the expected totals?',
    },
    'age-at-share': {
      question: 'How does a position on the relative-age axis translate into years for this population?',
      lens: 'If the oldest age marked the end of a ruler, where would the target fraction of strength place you in years?',
    },
    'band-reading': {
      idea: 'The estimated mean rate at an age and an individual bout have different uncertainties.',
      insight: 'Knowing the average very precisely still leaves variation in actual bouts. A prediction band would have to allow for that scatter.',
      question: 'Which source of variation does the shaded band actually represent?',
      lens: 'If you knew the mean rate at every age perfectly, how much variation could still appear from bout to bout?',
      slate: 'A teacher knows the class average reading speed to within a word per minute. A pupil reading a fresh page can easily fall outside that narrow range. What extra variation would a forecast for the pupil have to include?',
    },
    'extrapolate': {
      question: 'How much does success at observed ages tell you about the long-run shape beyond them?',
      lens: 'If two curves agreed at every observed age, what assumptions could still make them part company later?',
    },
    'which-vary': {
      idea: 'Parameters in a mechanistic model can describe either the worker or the tool being used.',
      insight: 'Different workers can learn at different speeds even when the same physical law connects effort to the movement of a lever.',
      question: 'Which parameters describe the individual, and which reflect shared assumptions about the mechanics?',
      lens: 'If you swapped workers but kept the same hammer and lever, which relationship would you expect to carry over?',
      slate: 'Two workers use the same pulley to lift stones. Their strength and experience differ, but each rope passes through the same arrangement of wheels. Which features would you expect to change if a third worker took over?',
    },
  }),

  'm51-ordered-predictors': lesson([
    'An ordered scale can divide a total change into steps of different sizes.',
    'Each step accounts for a share of the full journey. Some comparisons span several steps while others cross just one boundary.',
    'Which steps lie between the starting and ending levels of this comparison?',
    'A staircase climbs from the quay to a tower. Some steps rise much farther than others. Two landings share all the steps below the first landing. Which steps determine their height difference, and what would tell you its share of the climb?',
    'Imagine marking just the steps crossed on this journey. What share of the whole staircase do they cover?',
  ], {
    'dirichlet-mean frailty-prior': [
      'A Dirichlet prior assigns shares of a common total using positive concentration weights.',
      'Their relative sizes set the average allocation. Their combined strength affects how closely a draw tends to follow those average shares.',
      'Which weights set the expected shares, and how strongly should the prior favour that balance?',
      'A clerk allocates a shipment among bins by drawing coloured counters from a jar. Imagine a small jar and a huge jar with the same mix. If each draw adds a matching counter, where could an early run of one colour change the balance most?',
      'If the total were shared evenly on average, how much could individual allocations still vary under each prior?',
    ],
    'flat-step': {
      question: 'Which interval suggests the smallest share of the rise between neighbouring levels?',
      lens: 'Which step would leave you closest to the height of the landing you just left?',
    },
    'monotonic-vs-linear': {
      question: 'Does preserving the direction of change also require equal distances between neighbouring levels?',
      lens: 'Could two staircases reach the same height in the same number of steps while having different rises along the way?',
    },
    'education-backdoor': {
      idea: 'An ordered association can reflect earlier causes of both the predictor and the outcome.',
      insight: 'A precise estimate of the pattern does little to separate a causal effect from differences in who reaches each level.',
      question: 'What earlier influences might differ across levels even without an effect of education?',
      lens: 'If two people reached different levels partly because of age, what other difference might accompany their education?',
    },
  }),

  'm52-phylogenetic-gp': lesson([
    'Shared ancestry can leave relatives with correlated traits long after their branches separate.',
    'A decay model starts from the variance at zero distance. Each further interval retains a fraction of the previous resemblance.',
    'What distance separates the relatives, and how much shared variation survives over that distance?',
    'A map is copied down two family lines. Each generation keeps some inherited details and introduces independent changes. How similar should two maps be after a long separation? What would the starting resemblance be if you compared the same map with itself?',
    'If the families had split more recently, how much of their original resemblance would the model still preserve?',
  ], {
    'brownian-correlation': {
      idea: 'Under Brownian evolution, changes along the shared part of a tree reach both descendants.',
      insight: 'After a split each branch accumulates independent changes. Total time from the root includes shared time and time apart.',
      question: 'What fraction of each root-to-tip journey did these two lineages share?',
      lens: 'On a path from the root to each tip, where do common changes end and independent ones begin?',
    },
    'fit-ou-kernel': {
      question: 'How do the size and reach of shared variation affect the fit together?',
      lens: 'If far relatives were forced to resemble each other more strongly, would the observed data become easier or harder to explain?',
    },
    'rho-meaning': {
      question: 'Under which decay pattern would substantial resemblance survive even a long separation?',
      lens: 'If two families diverged long ago, which curve still gives their shared history much influence today?',
    },
    'languages-tree': {
      question: 'Which observations might share inherited features that the regression currently treats as independent?',
      lens: 'If you copied one ancestral feature into several descendants, how many independent origins would that actually represent?',
    },
    'phylo-causal-claim': {
      question: 'Which dependence does the tree describe, and what other causal explanations could still remain?',
      lens: 'Even after allowing relatives to resemble each other, what evidence would tell you the result of changing group size?',
    },
  }),

  'm53-imputing-missing': lesson([
    'A related measurement can narrow the range of plausible values for a missing one.',
    'The conditional mean locates the centre of that range. An individual value may still differ from the centre by a residual.',
    'Does the question ask for the centre, the remaining spread or one possible individual value?',
    'The width of a boat gives a clue to its length. Sketch boats of the same width as a vertical strip on a chart. The middle of the strip shows a typical length. Would every real boat in that strip have that exact length?',
    'If you marked all cases with the same observed input, where would a typical and an unusual missing value fall?',
  ], {
    'imputation-follows-mass': {
      question: 'Which model lets an observed measurement shift the likely values of its missing partner?',
      lens: 'If you moved from a small species to a large one, how should the cloud of plausible imputations move?',
    },
    'conditional-sd-imputation': {
      question: 'How much variation should remain if the observed predictor is strongly informative?',
      lens: 'If the known measurement nearly determined the missing one, how wide would the remaining cloud of possibilities be?',
    },
    'conditional-mean-imputation': {
      question: 'Given the direction of the correlation, where should this species sit relative to the overall mean?',
      lens: 'If this species lies above or below the average on the known measurement, where would the fitted relationship place its partner?',
    },
    'imputation-line-roles': {
      question: 'How can observed cases inform the distribution that supplies plausible values for unobserved cases?',
      lens: 'If you covered one known value, how could the remaining records tell you what might sensibly go there?',
    },
    'mean-fill-milk': {
      question: 'What happens to the apparent precision if every estimated value is treated as known?',
      lens: 'If all the unknown measurements suddenly became identical, how much of the original uncertainty could your analysis still see?',
    },
    'no-statistical-rescue': {
      idea: 'Learning a relationship from observed cases requires evidence in the part of the population you care about.',
      insight: 'Many different relationships could agree throughout the observed range and disagree completely in a range with no surviving outcomes.',
      question: 'Where do you have evidence about the missing relationship, and where would you be extrapolating?',
      lens: 'If two stories agreed everywhere you have records, what could make one more credible in the unobserved region?',
      slate: 'A chart records depth only along the shore. Two surveyors agree at every marked point but sketch very different channels in the middle of the bay. What could the existing soundings alone settle about the open water?',
    },
  }),

  'm54-censored-survival': lesson([
    'A censored record tells you how long an individual remained at risk while you watched.',
    'A constant event rate describes events per unit of observed time. A mean waiting time expresses the relationship in the opposite units.',
    'What time did each record contribute, and which events were actually witnessed?',
    'A watchkeeper lights several candles and leaves while some still burn. The ones still lit have already survived part of the watch. What would be lost by dropping them, and what would be invented by treating departure as their moment of failure?',
    'If you drew a line for each wait, which ones end in a witnessed event and which simply run off the chart?',
  ], {
    'count-events': {
      question: 'For how many cases did the event occur before observation ended?',
      lens: 'If every case had a timeline, which lines would end in the event rather than at the study boundary?',
    },
    'relapse-censoring': {
      question: 'Whose information is missing from an average limited to completed waits?',
      lens: 'What would happen to the long waits in your estimate if you kept only cases that ended during observation?',
    },
    'informative-exit': {
      idea: 'Censoring can carry information about the unseen waiting time if the reason for leaving is related.',
      insight: 'A fixed closing time and a deliberate choice about whom to stop watching can leave very different groups under observation.',
      question: 'What do you already suspect about future waits from knowing who was transferred?',
      lens: 'If you lined up those who left early, would their likely remaining waits resemble those of everyone still being followed?',
      slate: 'A race official stops recording at sunset. Another removes runners expected to finish last before the race ends. Would learning that a runner disappeared from the second record tell you anything extra about their likely finish time?',
    },
  }),
};
