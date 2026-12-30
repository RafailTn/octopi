// Each card supplies an idea, a further distinction, a question, a separate
// Living Ink illustration and a transfer question for the legendary scientist.
const sequence = [
  'A wager on a whole sequence has to survive every condition in the wager.',
  'Independence keeps the chance of each new event steady even as fewer whole sequences remain eligible.',
  'Which sequences would win, and how likely is each of them?',
  'A red or green pennant is chosen independently on each of two mornings. The harbour master pays only for two green mornings. Which first-morning outcomes still give you a chance, and what could spoil it tomorrow?',
  'If you describe each possible outcome in full, which ones would satisfy every part of the wager?',
];
const fresh = [
  'An independent trial has its own chances, specified by the mechanism that produces the result.',
  'A long record can settle near its usual proportions without any single outcome being due as compensation.',
  'What does the device itself tell you about the next outcome?',
  'Yesterday a bag yielded only blue counters. Each counter went back before the next draw. Today the clerk brings a second bag with identical contents and no history. Would you pay more to draw from either bag?',
  'If I covered the log of previous results, what information about the next trial would you lose?',
];
const flags = [
  'A positive result can come from either a true detection or a false alarm.',
  'Each starting group supplies its own share of the alarms. Even a very accurate detector can be fooled by the larger group.',
  'Who could have entered the flagged group, and which of them interest you?',
  'A dog barks at most smugglers and some fishmongers. On market day there are many more fishmongers than usual. The dog’s habits are unchanged. Why might a bark mean something different on market day?',
  'How much does each starting group contribute to the flagged pile, given how common it was?',
];
const direction = [
  'Two rates can count the same successes while starting from different groups.',
  'The group you already know someone belongs to determines the population in which the question makes sense.',
  'Which group does the denominator describe before you look for the other property?',
  'Every lighthouse keeper owns a coat, but fishers own coats too. Picture the keepers standing inside a larger circle of coat owners. What does choosing a person from each circle let you learn about the other property?',
  'If I handed you only the cases in the denominator, what could you estimate from that collection?',
];
const cross = [
  'A cell in the table has to satisfy both its row and its column.',
  'A rate describes a share of its own starting group. Two similar percentages may stand for quite different counts.',
  'Which starting group was inspected to obtain each rate?',
  'The cook counts loaves by crust and by size. A large brown loaf appears in both margins, yet it is still one loaf. Where would you put a single tally so it contributes to both totals?',
  'How would you recognise a misplaced tally by comparing the margins with the original groups?',
];
const tail = [
  'A count can meet a minimum in several different ways, each with its own probability.',
  'A bar represents one exact count. The boundary of a tail decides whether the first qualifying count is included.',
  'Which possible counts would you have to accept under this wording?',
  'A prize goes to crews bringing home at least three shells. Baskets are lined up from empty to full. Where should a ribbon start so that every eligible basket, including the smallest winner, receives a prize?',
  'At the very edge of success, which exact count still belongs inside your shaded region?',
];
const pool = [
  'Removing an object changes the collection available for the next draw.',
  'What remains depends on the earlier result. Even the number of favourable objects can change along a winning path.',
  'What could still be drawn if the first draw went as required?',
  'A deck holds two maps and a receipt. A passenger pockets one paper. Compare the remaining deck after a map disappears with the deck after the receipt disappears. Is the next paper equally likely to be a map in both cases?',
  'If I showed you the objects already drawn, how would you revise the chances for the next one?',
];
const countModel = [
  'A counting model depends on the rules of the experiment, including when it stops.',
  'A fixed number of attempts, a fixed chance per attempt and independence are separate conditions. Any can fail.',
  'What decides when this experiment ends, and can previous results affect later chances?',
  'One crew checks a fixed list of buoys. Another keeps going until it spots a broken one. Both use the same inspection method. What does each crew know about its final tally before it leaves?',
  'Could we write down every opportunity in advance and give each the same independent chance of success?',
];
const meanCount = [
  'An expected count is the long-run average number of successes per complete batch.',
  'A single outcome contributes either one or nothing. Its average contribution can lie between those extremes.',
  'Which outcome counts as success, and how many opportunities are there?',
  'Every lantern is sometimes out for repair. Imagine a ledger with a row for each night and a column for each lantern. How does the average down one column contribute to the average number dark on a night?',
  'Imagine a ledger covering many batches. What would one opportunity contribute on average to the count you want?',
];
const poisson = [
  'Under a Poisson model the mean count and the variance have the same numerical value.',
  'Both describe counts over the same exposure. Standard deviation measures spread in the original units rather than squared units.',
  'Which measure of spread belongs to the time window you are considering?',
  'Two watchtowers report the same average number of birds. One sees scattered birds and the other sees whole flocks punctuated by empty skies. Which feature of their counts could distinguish them despite the identical averages?',
  'What spread would the Poisson model predict from the mean count over this particular interval?',
];
const area = [
  'On a continuous distribution, probability belongs to an area under the curve.',
  'The height at a point describes local density. Both the width of a region and its varying height matter.',
  'Which part of the horizontal axis contains the outcomes you want?',
  'Rain falls unevenly along a gutter. A short deep puddle and a long shallow one can hold equal amounts of water. What would you compare on their cross sections to decide whether they do?',
  'If I cut out the part of the curve you need, what fraction of the whole area would it cover?',
];
const bell = [
  'On a normal curve, distance from the centre is measured in standard deviations.',
  'A central band includes both sides of the peak. Symmetry gives matching areas in the two outer tails.',
  'Where are your boundaries on that scale, and which side counts?',
  'Two bell-shaped hills have different widths. Each walker stands one hill-width to the right of their own summit, measured in standard deviations. How would the shares of hillside area behind them compare?',
  'If the centre were marked zero and each step were one standard deviation, where would the region of interest lie?',
];
const waiting = [
  'An exponential wait has a constant chance of ending in the next fixed interval, given survival so far.',
  'The mean balances all waiting times, including very long ones. A percentile instead divides the waiting population into shares.',
  'What share must still be waiting when your boundary is reached?',
  'Half a room leaves during a bell interval. Those remaining face the same chance of leaving during the next interval. Which crowd is exposed to that second bell, and how does that affect the remaining share?',
  'If I marked everyone still waiting at that instant, what fraction of the starting crowd would carry a mark?',
];
const support = [
  'A distribution assigns probability to a particular range of possible values.',
  'Some quantities stop at an upper boundary. Others extend indefinitely or can fall on either side of zero.',
  'Which values would be physically impossible for this variable?',
  'Consider a clock reading how late a boat is and another reading how long it has sailed. Both use minutes. Would a reading below zero make sense on both instruments?',
  'What impossible observation might slip through if we chose a family with the wrong range?',
];
const z = [
  'A standard score measures signed distance from the mean in units of typical spread.',
  'The mean is the new zero. One step on this scale has the size of one standard deviation in the original units.',
  'Which side of the centre are you on, and how large is a step?',
  'Two ladders start at their own waterlines. The rungs on one are twice as far apart. If two climbers stand the same height above water, what happens to their rung numbers?',
  'If I replaced the original ruler with one marked in standard deviations, where would the observation sit?',
];
const logs = [
  'Equal steps on a logarithmic scale mean equal ratios on the original scale.',
  'On a base-two scale one upward step doubles the amount. Reversing the comparison reverses the direction of travel.',
  'Where does the comparison start, and which way does it go?',
  'A colony doubles each spring. A chart marks each spring at equal spacing despite larger and larger increases in the head count. What would a walk backwards along that chart mean?',
  'How many equal steps would carry you from the first value to the second, keeping track of direction?',
];
const spread = [
  'Sample standard deviation describes the size of departures from the sample mean.',
  'Squaring stops opposite deviations cancelling. Estimating the centre from those same readings costs one degree of freedom.',
  'What units should the final measure of spread have?',
  'Two children stand on opposite sides of a post. Their signed positions may average to zero while both are far from home. What would a measure of their spread need to retain about each position?',
  'How could you represent typical distance from the centre without allowing opposite departures to erase each other?',
];
const skew = [
  'The median depends on rank while the mean balances the actual sizes of the observations.',
  'A distant observation carries considerable leverage on the balance point even if it stays in the same position in the ordering.',
  'What could an unusually large value change, and what would remain in place?',
  'Place equal stones along a plank at the recorded positions. Slide the last stone farther out. Compare the stone with the middle rank to the point where a finger can balance the plank. Which moves?',
  'If the largest value moved further away, what would happen to the balance point and the middle rank?',
];
const precision = [
  'Independent fluctuations can partly cancel when readings are averaged.',
  'For independent readings with equal spread, the variance of their mean shrinks in proportion to sample size. Standard error measures spread in the original units.',
  'How should the scatter of averages compare with the scatter of individual readings?',
  'A gust pushes each of several floating markers independently. The centre of the group wanders less than a lone marker. Would copying one marker’s position into several columns have the same steadying effect?',
  'If every dot represented a fresh batch average, how widely would the cloud spread about the true mean?',
];
const size = [
  'Precision improves more slowly than the number of independent observations grows.',
  'Standard error describes the spread of means. Its scale is tied to the square root of the number of independent readings.',
  'What change in the spread of the means would meet the required precision?',
  'Picture independent readings laid out as a square of tiles. The gain in precision tracks the side length, while the work of collecting readings tracks the area. How does enlarging the square affect the two costs?',
  'Which sample size would produce the required gain on the square-root scale of precision?',
];
const units = [
  'Individual observations, averages of fresh samples and copies of old readings vary for different reasons.',
  'New samples reveal how a statistic varies. A copied reading carries the same error as its original.',
  'What does each point in this comparison represent, and what was freshly observed?',
  'A baker records every loaf’s weight, then records one average for each fresh tray. A clerk photocopies the first sheet. Which records could tell the baker how much tomorrow’s tray average might vary?',
  'Imagine tomorrow’s records arriving by post. Which parts of the present record would genuinely be sampled afresh?',
];
const clt = [
  'Averages of large independent samples from the same finite-variance population tend towards a bell shape when standardised.',
  'Strong skew can make the approach slow, especially in the tails. A sample size alone cannot guarantee an accurate approximation.',
  'What is being plotted, and where might a normal curve miss important features?',
  'Most ferry delays are slight, but occasionally a whole day is lost. Contrast a histogram of individual delays with one point for each season’s average. Where would a single lost day be most visible?',
  'If I drew one point for each fresh sample mean, where might the smooth approximation still be unreliable?',
];
const tailTest = [
  'A p-value measures how unusual a result would be under a specified null model.',
  'The comparison includes ties and outcomes more extreme in the direction being tested. A strict inequality draws a different boundary.',
  'Which outcomes belong on the side of the boundary the question asks about?',
  'A harbour race flags times at least as fast as the champion’s under an ordinary-training model. Two sailors tied the champion. Where would those ties fall if the clerk asked instead for strictly slower times?',
  'Where would you file a result tied with the observation, given the exact wording of the question?',
];
const evidence = [
  'A significance test compares an observation with what a proposed null model would produce.',
  'A surprise under a model and the probability that the model is true are different claims. A decision needs a threshold chosen in advance.',
  'What was assumed for the comparison, and what conclusion does the evidence justify?',
  'A bell rings very rarely in still air. Hearing it would be unusual on a calm day. What else would you need to know to say how often the air is calm when you hear it?',
  'If I rewrote this as an “if … then …” statement, what would belong on the assumption side?',
];
const miss = [
  'A test can miss a real difference when the measurements are noisy or scarce.',
  'Power concerns what the test would detect if a particular effect existed. A quiet result can have several explanations.',
  'Which effects would this study have had a fair chance of detecting?',
  'A lookout with a short telescope sees no ships in fog. Imagine placing a real ship at several distances. How often would the lookout have reported an empty sea even with that ship present?',
  'If a modest effect really existed, how often could a study like this still send us an inconclusive report?',
];
const alarm = [
  'An alarm has two stories, what truly happened and what the detector reported.',
  'An error is named for the decision that went wrong. A missed event and an unfounded warning occur under different conditions.',
  'What was the actual state, and what did the decision claim?',
  'The gatekeeper marks each traveller admitted or refused. Another record says whose papers were valid. Which pairs of entries would prompt you to investigate the gatekeeper’s judgement?',
  'Imagine separate ledgers for truth and verdict. What pair of entries would this particular case produce?',
];
const power = [
  'Power measures the chance of detecting a particular effect when it is real.',
  'A stronger signal is easier to distinguish from noise. Averaging more independent observations reduces the noise in the estimate.',
  'Which feature of this study changes the signal relative to its uncertainty?',
  'A faint lamp flickers against background light. Compare watching a brighter lamp with averaging several independent exposures of the faint one. What makes the signal easier to distinguish in each case?',
  'If I repeated the study with the same real effect, what would help more estimates clear the decision boundary?',
];
const coverage = [
  'A confidence interval is built from a sample to estimate something about a population.',
  'Both endpoints come from the sample. Think about which parts of the experiment would be different if the study were repeated.',
  'What is the interval meant to catch, and what changes across repetitions?',
  'A fixed peg stands under a cloth. Each sailor estimates its location by touch and lays a ribbon around the estimate. What would you record over many sailors to judge the reliability of a ribbon length?',
  'Across many fresh studies, which quantity would move and which would you use to judge each interval?',
];
const percentile = [
  'A central percentile interval keeps the middle share of a sorted distribution of estimates.',
  'The two discarded tails have equal weight. A percentile marks a position, while a count depends on how many estimates there are.',
  'Where do the retained estimates begin and end in the ordered collection?',
  'A photograph crops equal strips from both ends of a long parade. Two parades have different numbers of marchers but keep the same middle proportion. Which features of the crop agree, and which counts differ?',
  'Picture the ordered estimates on a ribbon. Which portion disappears from each end when only the middle remains?',
];
const variance = [
  'Explained variation compares squared prediction errors with the original variation around the mean.',
  'With one standardised predictor and response, the fitted slope is the correlation. Variance measures spread on a squared scale.',
  'How does the strength of the correlation relate to the share the question asks for?',
  'Reflect a scatterplot upside down. The fitted line now falls where it rose. The vertical gaps to the line keep their sizes. Should a measure based on squared gaps notice the reflection?',
  'If the cloud were reflected across the horizontal axis, which feature of the fitted line would still explain the same share?',
];
const association = [
  'Correlation summarises how two measurements tend to move together along a straight line.',
  'A scatterplot can reveal a bend, a single influential point or groups that differ together for another reason.',
  'What pattern or outside influence could account for this particular association?',
  'The busiest days at the quay bring more baskets and more arguments. Draw separate plots for quiet and busy days. How could the relation across all days differ from the relation within each kind of day?',
  'If someone offered you only the correlation, what feature of these observations would you ask to see for yourself?',
];
const family = [
  'An error budget can cover a whole family of tests at once.',
  'Bonferroni allows for the risk from every test, even when their false alarms overlap. Each test receives an equal allowance here.',
  'How many opportunities for a false alarm must this one budget cover?',
  'A captain can risk only a small chance of losing any cargo on a voyage. Each extra transfer introduces another chance of loss. What happens to the risk each transfer may carry if the total allowance stays fixed?',
  'If each additional test needs its own allowance, how generous can we be while honouring the original guarantee?',
];
const discoveries = [
  'An error among the reported discoveries and an error anywhere in a study are different events.',
  'Controlling a long-run average leaves room for variation in a particular list. Stricter thresholds can also hide real discoveries.',
  'Which set of results does the promise cover, and what error is being measured?',
  'One inspector records whether any bad crate escaped per voyage. Another records the fraction spoiled among the crates allowed through, using zero for an empty list. How differently might they judge a large shipment with one mistake?',
  'What would you have to record from each repeated study to check that particular error guarantee?',
];
const complement = [
  'An event can occur at least once in many overlapping ways.',
  'A record with no occurrences is incompatible with every winning record. For independent trials each new attempt offers a fresh chance.',
  'What must be true throughout a record that misses every time?',
  'A street is lit if any window shines. Several lit windows still give just one lit street. What single description covers every way the street could stay dark?',
  'If a clerk marked one failure for the entire contest, what would the record of individual attempts have to show?',
];

const ask = (card, question, transfer = card[4]) => [card[0], card[1], question, card[3], transfer];
const total = [
  'Independent contributions add their variances when you form a total.',
  'A standard deviation is a length on the original scale. Variances measure squared deviations, so the two scales behave differently.',
  'Are you measuring the spread of a total or an average, and in which units?',
  'Imagine stacking planks whose thicknesses fluctuate independently. Compare the height of the whole stack with the average thickness in the stack. How could one grow more variable while the other becomes steadier?',
  'How would you express the combined variability on the same measuring scale as the original observations?',
];
const rates = [
  'An alarm rate describes how the detector behaves in a particular group of watches.',
  'Performance when danger is present and behaviour when all is well answer different questions. Either group can contain silent watches.',
  'Which watches qualify for this comparison, and which of their outcomes count?',
  'A dog may bark or sleep whether a stranger is present or absent. Picture two lists of nights, one for each actual situation. Which list could tell you how often a stranger goes unnoticed?',
  'If I removed the watches that tell us nothing about the requested rate, which would stay on the page?',
];
const trialsOfChance = {
  'after-streak': ask(fresh, 'What sets the chance of the requested colour on a single watch?'),
  'count-vs-proportion': [
    'A fraction across batches describes a randomly chosen individual from the combined collection.',
    'A large batch supplies more chances to be chosen. Giving each batch an equal vote can distort the overall rate.',
    'Which nets belong to the full collection, and which meet the requested condition?',
    'One basket of apples is nearly empty and another is full. All the damaged apples are in the small basket. Would choosing a basket first give the same chance of damage as choosing an apple from the combined heap?',
    'If every haul had its own entry, how many entries could be chosen and which would satisfy the question?',
  ],
  'real-or-invented': [
    'A first impression can set the reference for a whole run of stamps.',
    'The reference could have been any seal. After you have seen it, the remaining pages still have all their original possibilities.',
    'Which seals are allowed on a later page under the condition you were given?',
    'A flagmaker chooses a stripe colour freely. The buyer then requests stripes unlike the first. Would the chance of meeting that request change if the flagmaker switched the first stripe from green to gold?',
    'Which choices are still free on the first page, and which restrictions apply only to the later pages?',
  ],
};
export const foundations = {
  'f01-randomness': { base: sequence, steps: {
    'after-streak roulette-red': fresh,
    'count-vs-proportion': [
      'The gap in counts and the gap in proportions measure different kinds of closeness.',
      'An extra head changes a short record’s share much more than it changes the share in a long record.',
      'How large is each discrepancy compared with the whole record it belongs to?',
      'One crew returns two fish short of a small quota. Another is five short of a shipload. Would counting empty hooks alone tell you which crew was closer to meeting its target in percentage terms?',
      'What share of the whole record does the excess occupy in each of the two sequences?',
    ],
    'real-or-invented': [
      'People inventing random sequences often have a very strong idea of what randomness looks like.',
      'A fair coin has no rule about how soon to change sides. A plausible clue about the writer still falls short of proof.',
      'What pattern might a person deliberately avoid when trying to look random?',
      'An artist scatters stars but moves any two that land close together. A second artist accepts every splash from a brush. Which picture might look more evenly spaced, and why?',
      'Which run lengths might someone writing by hand be tempted to shorten, and how persuasive is that clue?',
    ],
  }, checkpoint: s => trialsOfChance[s.id] ?? ask(sequence, 'How do the sector counts affect the chance of each colour in the required order?') },
  'f02-conditional': { base: flags, steps: {
    'count-table': cross, 'which-conditional': direction,
    'ppv-from-icons': ask(flags, 'Which colours represent manuscripts the lamp flagged, and which of those are corrupt?'),
    'ppv-from-rates': ask(flags, 'How could a part end up in the rejected pile, even if it worked?'),
    'rare-target': ask(flags, 'How large is the pool of honest payments exposed to a false alarm?'),
  }, checkpoint: s => s.id === 'which-conditional' ? direction : s.id === 'rare-target' ? flags : [
    'Wet and dry crates can both trigger the inspection lamp.',
    'The two flag rates describe groups of different sizes. A rate alone cannot tell you how many flags that group contributes.',
    'How many crates of each kind reached the lamp before it flagged anything?',
    'Two fishing boats throw back very different shares of their catches. The larger boat throws back a smaller share. Could it still return more fish to the sea? What else would you need to know?',
    'If I tipped all the flagged crates onto one quay, what share of that pile would come from each original group?',
  ] },
  'f03-discrete': { base: meanCount, steps: {
    'tail-five': tail, 'both-faulty': pool, 'not-binomial lottery-matches': countModel,
    'poisson-variance': ask(poisson, 'Are the observed fluctuations plausible for a Poisson count with this average?'),
  }, checkpoint: s => ({ 'not-binomial': countModel, 'poisson-variance': poisson, 'lottery-matches': pool })[s.id] ?? meanCount },
  'f04-continuous': { base: area, steps: {
    'within-one-sd upper-tail': bell, 'exp-median': waiting, 'family-for-proportion': support,
    't-within': [
      'Curves with the same centre can distribute their area differently between centre and tails.',
      'Both total areas are one. A boundary familiar from the normal curve need not enclose the same share for another family.',
      'Which curve puts more area beyond the two marked boundaries?',
      'Two bakers spread equal dough around a central mark. One spreads more dough out towards the rim. What must have happened to the amount inside the same central circle?',
      'With the same total area in both curves, how must the tails affect the central band?',
    ],
  }, checkpoint: s => ({ 'family-for-proportion': support, 'exp-median': waiting })[s.id] ?? [
    'Under a uniform distribution every equal length of time has equal probability.',
    'The lookout’s arrival divides the whole possible starting window into two parts. Reversing the order of events switches the part of interest.',
    'Which part of the window gives the order of events you need?',
    'A random mark lands uniformly along a rope. A knot separates a short piece from a long piece. Why would knowing which side is called “before” matter when predicting where the mark will land?',
    'If I marked every possible starting instant along a ruler, what length would represent the requested event?',
  ] },
  'f05-summaries': { base: skew, steps: {
    'find-q3': [
      'A quartile is located by how many observations fall on each side.',
      'Long empty gaps can occupy much of an axis without containing many observations. Watch how the count changes near the boundary.',
      'What share should be above your threshold, and what share below?',
      'A queue stretches down the quay. Friends bunch together and strangers leave gaps. If a marshal wants equal groups of people, why might marks at equal distances along the quay fail?',
      'If every country had one vote, where would the dividing line leave just the required share on the high side?',
    ],
    'sd-by-hand': spread, 'z-score': z, 'log2-fold': logs,
  }, checkpoint: s => ({ 'z-score': z, 'log2-fold': logs })[s.id] ?? (/range of the waits/.test(s.body) ? [
    'The range measures how far a set of observations stretches from end to end.',
    'Changing a middle observation can alter an average while leaving the span of the whole collection untouched.',
    'Which waits determine the ends of the interval you need to measure?',
    'A fleet sails in single file. One boat near the middle gains a little ground. When could this affect the distance from the head of the fleet to its tail?',
    'Which change to a recorded wait could leave the mean different but the range untouched?',
  ] : ask(skew, 'Where would these waits balance, and how does that compare with their middle rank?')) },
  'f06-sampling-variation': { base: precision, steps: {
    'n-for-third': size, 'sd-vs-se': units,
    'n-for-precision': ask(size, 'What would the dots look like at the first setting that meets the precision goal?'),
  }, checkpoint: s => ['sd-vs-se','triplicate-noise'].includes(s.id) ? units : /in total/.test(s.body) ? size : precision },
  'f07-clt': { base: clt, steps: {
    'sum-sd': total, 'rare-count-normal': [
      'A smooth bell is a poor stand-in for a count crowded against a boundary.',
      'Many repetitions show the shape more clearly. The number of draws within each sample determines how rare a success is in a sample.',
      'Which expected count is harder to bring up to the approximation rule?',
      'A printer makes a thousand pictures of a staircase with three steps. The edges are wonderfully clear. What would have to change about the staircase itself to make its outline resemble a ramp?',
      'How often should the less common outcome appear within one batch before the curve is credible?',
    ],
  }, checkpoint: s => ['clt-not-the-data','very-skewed-n30'].includes(s.id) ? clt : precision },
  'f08-pvalue': { base: evidence, steps: {
    'p-from-counts': tailTest, 'nonsig-small-study': miss,
    'alpha-tail': [
      'The significance level reserves a share of the null outcomes for the extreme tail.',
      'Here each dot carries the same probability. A wide gap on the axis may contain no outcomes at all.',
      'How much of the total probability does one dot represent?',
      'A watch officer keeps a row of equally likely storm reports, ranked by severity. Several severe reports are far apart on the chart. Would moving a boundary across an empty gap change the chance of sounding the bell?',
      'Which boundary would leave the requested proportion of equally likely outcomes on its extreme side?',
    ],
    'test-recipe': ask(evidence, 'Which decisions need to be made before you see how surprising the data are?'),
  }, checkpoint: s => ['p-meaning','nonsig-small-study'].includes(s.id) ? evidence : tailTest },
  'f09-power': { base: power, steps: {
    'which-error': alarm, 'tiny-study-nonsig': miss,
    'effect-size-d': [
      'A standardised difference measures how far apart two group centres are relative to ordinary variation within groups.',
      'A difference in raw units can look impressive on its own and modest against the scatter of individual results.',
      'What would one step on a ruler marked in units of within-group spread represent?',
      'Two archers have the same gap between the centres of their arrow clusters. One archer scatters arrows across the whole target. For which archer would the two clusters be easier to tell apart?',
      'If the units of measurement changed, what comparison of separation and scatter would stay the same?',
    ],
    'half-effect-factor': ask(size, 'How must precision change to keep a weaker signal equally detectable?'),
    'winners-curse-n': [
      'Selecting only significant estimates changes the collection whose average you see.',
      'With noisy measurements, a real but modest effect may need an unusually favourable fluctuation to clear the threshold.',
      'How does the average among selected estimates compare with the true effect as precision improves?',
      'Only the largest catches make the harbour paper. In rough weather even ordinary crews sometimes land spectacular hauls. How would a reader’s impression change if the paper also printed the ordinary days?',
      'What happens to the gap between the selected studies and the true effect as the estimates settle down?',
    ],
  }, checkpoint: s => ['which-error','tiny-study-nonsig'].includes(s.id) ? alarm : rates },
  'f10-intervals': { base: coverage, steps: {
    'percentiles-for-90': percentile,
    'ci-99-wider': [
      'A confidence level sets a long-run goal for how often an interval catches its target.',
      'The measurements and their standard error stay fixed here. The interval must meet a different goal using exactly the same evidence.',
      'What could change about the interval when the precision of the data stays the same?',
      coverage[3],
      'Imagine repeated studies with the same precision. Which change to their intervals could bring more missed targets inside?',
    ],
    'quick-interval-upper': [
      'A symmetric interval extends a margin of uncertainty on each side of an estimate.',
      'The quick normal approximation expresses that margin in standard errors. The distance between both endpoints spans two such margins.',
      'Where is the centre, and how far above it does the quick rule reach?',
      'A sailor marks a safe band around a target depth. The chart gives its full width, but a diver starts at the centre. How far can the diver rise before reaching its edge?',
      'If the estimate occupied the centre of a ruler marked in standard errors, where would the upper boundary land?',
    ],
    'bootstrap-three-of-three': [
      'An ordinary bootstrap resamples only observations that actually appeared in the sample.',
      'Drawing with replacement allows repeated entries. A missing type of observation cannot be discovered by resampling the same list.',
      'What different response rates can these particular resamples produce?',
      'A bag contains several tickets, each bearing the same symbol. You return each ticket after reading it. How much variety could you see in the fraction of tickets showing that symbol across many batches?',
      'Could any draw from this particular sample introduce a new outcome into the bootstrap record?',
    ],
  }, checkpoint: s => ['ci-meaning','ci-99-wider'].includes(s.id) ? coverage : percentile },
  'f11-correlation': { base: association, steps: {
    'slope-from-r': [
      'Correlation gives the slope when both variables are expressed in their own standard deviations.',
      'The ordinary slope has units of response per unit of predictor. A wider spread in either variable affects that conversion differently.',
      'What does one standardised step along each axis mean in the original units?',
      'Two copies of the same hill use different map scales. Stretch only the horizontal axis on one copy. What happens to the apparent rise per centimetre even though the path still follows the same hill?',
      'How would you translate a standardised movement along the fitted line back into the units on each axis?',
    ],
    'r-squared-share': variance,
    'flip-correlation': ask(association, 'Where would a distant point pull the trend against the direction of the crowd?'),
    'zero-r-parabola': ask(association, 'Could trends in different parts of the plot cancel in a single straight-line summary?'),
    'shoe-size-reading': ask(association, 'What else might change both of these measurements as a child grows?'),
  }, checkpoint: s => ['shoe-size-reading','zero-r-parabola'].includes(s.id) ? association : variance },
  'f12-many-tests': { base: discoveries, steps: {
    'mixture-false-share': flags, 'any-false-positive': complement, 'bonferroni-threshold': family,
    'bonferroni-power-cost': [
      'Power depends on the decision threshold as well as the size of the real effect.',
      'The correction moves the boundary that a test statistic must cross. The distribution under the real effect stays in the same place.',
      'Where would the stricter boundary lie relative to the centre of the real-effect distribution?',
      'A harbour admits boats only above a minimum depth. Draw the distribution of depths during high tide and mark the old and new minimum depths. Where would a change in the minimum affect the largest number of crossings?',
      'How much of the shifted distribution would still be in the rejection region under the new two-sided cutoff?',
    ],
    'bh-at-q10': [
      'The sloping threshold relates each ordered p-value to its rank among all the tests.',
      'A fixed cutoff treats each position alike. A rank-based rule can respond to how many unusually small values appear together.',
      'Which of the three counts changes with the chosen false discovery rate?',
      'A harbour admits a convoy when enough boats can cross together. A stricter rule admits each boat only if it can cross alone. Why might the convoy rule behave differently on a day when many boats are ready?',
      'What does the position of the ordered dots relative to each line tell you about the three sets of calls?',
    ],
  }, checkpoint: s => ['fdr-promise','bonferroni-power-cost'].includes(s.id) ? discoveries : family },
};

export const trials = {
  'all-same': [
    'A run of identical results allows a choice that a wager on heads alone would forbid.',
    'Each winning history is a complete sequence. Histories that disagree on even one toss cannot happen together.',
    'Which different histories win this wager, and could two of them happen at once?',
    'Two signal flags are chosen independently from red, blue and white. Red then red satisfies a demand for matching flags. What other displays would satisfy it, and how would demanding red in advance change the wager?',
    'If I let the first toss decide which face must repeat, what freedom remains on the later tosses?',
  ],
  'diluted-excess': [
    'An observed excess belongs to the record even when future tosses are independent.',
    'A forecast for the whole record contains both a known contribution and an uncertain one. Future tosses have no duty to settle past debts.',
    'Which part of the final tally is already fixed, and which part still needs a forecast?',
    'A ferry has already sailed one unusually busy crossing. The others are expected to be ordinary. What would happen to that busy crossing’s influence on the day’s average as more crossings were added?',
    'If the remaining tosses behaved typically, how much of the original surplus would still be visible in the final share?',
  ],
  'forecast-meaning': [
    'A probability forecast can be checked against the frequency of events in comparable situations.',
    'One day gives a single outcome. The length of a rain shower is a separate measurement from whether rain occurs.',
    'Which days belong in the comparison, and what counts as an event on each?',
    'A pilot forecasts fog for many crossings with the same stated chance. The log records both fog minutes and a yes-or-no mark for fog. Which record would help you check the forecast?',
    'If I kept only days given this forecast, what pattern in the log would persuade you to trust it?',
  ],
  'at-least-one-six': complement,
  'two-hospitals': ask(precision, 'Where would ordinary daily fluctuations more often carry the proportion far from its centre?'),
  'share-of-positives': flags, 'inspection-table': cross, 'which-way-round': direction,
  'second-positive': [
    'A repeat test supplies fresh evidence within each group defined by the true condition.',
    'The first positive changes the mix of people facing the second test. Independence within a group need not hold across the mixed population.',
    'Who could receive two positives, and how does the first result change the starting group?',
    'Two guards inspect every parcel separately. Each tends to flag fragile parcels more often. Among parcels the first guard flagged, would the second see the usual mix of fragile and sturdy items?',
    'How does the mix of people sent for a second test differ from the mix before the first?',
  ],
  'half-positives-real': ask(flags, 'What balance between true and false alarms would produce the stated mix of positives?', 'How large would the two starting groups have to be for the detector to draw equally many positives from each?'),
  'guess-exactly': [
    'An exact score can come from several different arrangements of successes and misses.',
    'With independent identical guesses, arrangements giving the same score have equal chances. A particular arrangement also specifies where the misses fall.',
    'How many different patterns would you recognise as the requested score?',
    'Two lamps in a long row must be lit for a signal. A pattern with the first two lit is one possible message. How many different messages could be sent without changing the number lit?',
    'If the examiner marked which guesses succeeded, how many different marked papers could earn that same score?',
  ],
  'seeds-nearly-all': tail,
  'marbles-without-replacement': ask(pool, 'What must a complete handful contain besides the required number of red marbles?'),
  'help-desk-quiet': [
    'A Poisson count refers to events over a specific length of time.',
    'The rate refers to one unit of exposure. A longer observation changes the expected count even when the rate stays steady.',
    'Which counts would qualify as quiet over the entire period?',
    'A lighthouse log records passing ships by hour. A keeper asks about a quiet night. How does a promise about each separate hour differ from a limit on the whole night’s traffic?',
    'What does your quietest qualifying interval look like, and what is the busiest one allowed?',
  ],
  'which-count': ask(countModel, 'Does the clock limit the number of opportunities, or the time in which events can occur?'),
  'normal-between': bell, 'outside-both-tails': ask(bell, 'Where could a rejected bolt lie relative to the acceptable band?'),
  'waiting-longer': ask(waiting, 'Which side of the time boundary represents people who are still waiting?'),
  'tall-density': area, 'choose-family': support, 'typo-mean': ask(skew, 'How is the extra amount in the total shared across the reported observations?'),
  'sd-five': spread, 'relative-score': z,
  'log-midpoint': [
    'Equal distances on a logarithmic axis represent equal growth factors.',
    'An ordinary midpoint equalises the amounts added on each side. Equal factors demand a different test of symmetry.',
    'Which intermediate income would make both parts of the journey grow by the same factor?',
    'A sapling grows by the same factor in each of two seasons. Its second gain in centimetres is larger. Where would the first season end on a plot that marked equal ratios with equal distances?',
    'Which candidate would make the journey from one income to the other consist of two identical proportional changes?',
  ],
  'mean-median-skew': skew,
};

const mix = [
  'A population effect compares two policies applied to the same mix of people or cases.',
  'A gain in one group and a loss in another can have unequal influence even when they are equally large in percentage points.',
  'How much of the target population experiences each change, and in which direction?',
  'A route change saves a morning crew time but costs an evening crew the same amount per sailor. The captain counts heads before predicting the total saving. Why would the sizes of the two crews matter?',
  'If every member of the target population had a line in the ledger, how often would each group’s change appear?',
];
export const investigations = {
  'f08-pvalue': [tailTest[0],
    'For a two-sided comparison, equally large departures in opposite directions both count. Some reports already group them together.',
    'Which reassignments does the reported count include, and what is the full reference set?',
    'A clock is suspect if it gains or loses too much time. A clerk reports all clocks off by at least a minute in either direction. Would a separate list of slow clocks add any new cases?',
    'Would a reversed difference of the same size need a new entry, or is it already in the clerk’s count?'],
  'mm12-eigenvectors': [
    'A simultaneous update uses a single snapshot of the system at the start of a season.',
    'A common growth factor can describe both counts only if the update preserves the direction of the pair.',
    'Which season supplies each input, and what happens to the ratio between the two counts?',
    'Two keepers trade birds at sunrise according to yesterday’s rosters. One keeper files today’s roster early. What would go wrong if the other used that new roster alongside yesterday’s own count?',
    'If both counts describe one point, where is the point from which each season’s movement starts?',
  ],
  'm08-ppc': [
    'Matching an average leaves open how often a shift is completely idle.',
    'The observations describe what actually happened. Simulated schedules can later tell you whether the fitted model usually reproduces that feature.',
    'What makes a shift idle, and which shifts belong to the observed record?',
    'A ferry carries the same total passengers on two days. The first day has several empty crossings, the second has passengers on every crossing. Which detail would matter to someone paying for unused trips?',
    'What aspect of the observed schedule could distinguish two models that agree perfectly on the average?',
  ],
  'c08-chains-forks-colliders': [
    'Each ordered pair records one score from each judge, even when two pairs have the same total.',
    'Selection imposes a boundary on the pair. A strong score from one judge changes what would suffice from the other.',
    'Which positions in a grid of the two scores would qualify, including the boundary?',
    'A signal needs enough light from two different lamps combined. Label one axis with each brightness. Swapping the settings can preserve total light. Would that always give the same position in the grid?',
    'Where is the boundary between admitted and rejected pairs, and which side owns a point on the line?',
  ],
  'c10-backdoor': mix, tutoring: mix,
  'tutoring-transfer': [
    'An average effect can change between schools even if each group’s effect travels intact.',
    'The second school supplies a new mix of pupils. The first school’s overall result already reflects its own particular enrolment.',
    'Which information carries over from the original study, and which belongs to the new school?',
    'An earlier ferry saves time for islanders but costs mainlanders the same number of minutes. Picture one ferry full of islanders and another mostly carrying mainlanders. Would the average saving be the same?',
    'If both schools had the same total enrolment, which pupil counts would still change the influence of each effect?'],
};
