// Room keys, in boss order. Adjacent rooms share a search area, but a
// single visit cannot count for two bosses. The harbour has no door.
export const territories = {
  foundations: [['h','x0'], ['0','x1'], ['x2'], ['1']],
  maths: [['h','0','1'], ['2','3'], ['4','5','6'], ['7','8','9','x0']],
  modelling: [['h','0'], ['1','x0','2'], ['3','4','5'], ['6','7']],
  causal: [['h','0','x0'], ['1'], ['2','3'], ['4']],
};

// Driftwood has only two gates for four territories. Reserve three of
// the seven second-district commissions for the Weather Station.
export const outpostLessons = { foundations: { x2: 3 } };

// Extra keepers have their own permanent posts, without a duplicate course
// record. Ordinary local keepers also carry field riddles for their territory.
export const posts = {
  foundations: [['x0','Beacon Watch'], ['x1','Net Survey'], ['0','Catch Ledger']],
  maths: [['x0','Star Charts']],
  modelling: [['x0','Spore Census']],
  causal: [['2','Admissions Roll'], ['x0','Sluice Watch']],
};

// The short introductory course needs guided practice for its four doors.
export const canSkipPractice = (island, step) => island !== 'foundations' && step.support;

export const postId = (island,key) => island+'-post-'+key;
export const fieldKeeper = o => o.kind==='scout' || (o.kind==='keeper' && !o.linked);
export const fieldLimit = 3;
export const fieldBudget = required => Math.ceil(required*13/10);
export const needsChange = (v, id) => v.field.last===id && v.field.run>=fieldLimit;

// One sequence per fight, shared across every keeper. A wrong answer spends
// the prompt. After the 130% reserve, continue with new numbers so a save
// with all commissions finished can never run out of local practice.
export function fieldProblem(island, position, attempt) {
  const boss=position%4, round=Math.floor(position/4);
  const n=Math.floor(attempt/4), i=(attempt+n+round)%4;
  const a=2+n+round, b=3+boss+n+Math.floor(n/3)+round, c=a+b;
  const p=10+(n+round)%37, q=50+(n*3+boss+round)%43;
  const puzzles = {
    foundations: () => [
      [
        [`The beacon flashed during ${a} of ${c} watches. What fraction of the watches passed without a flash?`, b/c, `${b} dark watches out of ${c}.`],
        [`A bag holds ${a} blue lenses and ${b} red ones. Draw a lens at random, put it back and mix the bag. Draw again. What is the probability that both draws are blue?`,(a/c)**2,`Multiply ${a}/${c} by itself.`],
        [`There are ${c*2+a} boats. Of these, ${a} have a light but no bell and ${b} have a bell but no light. The rest have both. What fraction have both?`,(c+a)/(2*c+a),`Subtract both groups from the fleet, then divide by the fleet size.`],
        [`The odds in favour of the lamp lighting are ${a} to ${b}. What is the probability that it lights?`,a/c,`Divide ${a} by the total of ${c} parts.`],
      ],[
        [`Five nets caught ${a}, ${c+20}, ${c}, ${a+1} and ${c+1} fish. What is the median catch?`,c,'The middle value is third in sorted order.'],
        [`One torn net caught ${a} fish. Each of three intact nets caught ${c}. What is the mean number of fish per net?`,(a+3*c)/4,'Divide the combined catch by four nets.'],
        [`One of five boats corrects its catch from ${a} fish to ${c+5}. How much does the mean catch per boat increase?`,(b+5)/5,'Divide the change in one catch by five.'],
        [`The lower quartile of the net weights is ${a} kg and the upper quartile is ${c} kg. What is the interquartile range in kilograms?`,b,'Subtract the lower quartile from the upper.'],
      ],[
        [`In a Customs training exercise, the lamp flagged ${a} ships that later sank and ${b} that returned safely. What fraction of the flagged ships sank?`,a/c,'Use only flagged ships as the denominator.'],
        [`Each of ${c*10} ships has a ${p}% chance of a fault. How many ships do you expect to have a fault?`,c*p/10,'Multiply fleet size by the rate.'],
        [`Of ${c} cracked seals, ${a} passed inspection. What fraction failed?`,b/c,'Subtract the pass count from the total before dividing.'],
        [`The prior odds in favour of a claim are 1 to ${a}. New evidence multiplies those odds by ${b}. What is the probability of the claim after this update?`,b/c,`Convert odds ${b} to ${a} into a proportion.`],
      ],[
        [`All ${c} null hypotheses are true. Each test has a 5% chance of rejecting its null hypothesis. How many false alarms do you expect?`,c*.05,'Sum the false alarm probabilities.'],
        [`Use the Bonferroni rule to keep the chance of any false alarm at or below 0.05 across ${a} tests. What common threshold should you use for each test?`,.05/a,'Divide the total budget by the number of tests.'],
        [`Each of ${a} bells independently stays silent with probability 0.9. What is the probability that at least one rings?`,1-.9**a,'Subtract the chance that all stay silent from one.'],
        [`Of ${c} reported discoveries, ${b} are false. What fraction of the reported discoveries are false?`,b/c,'Divide false discoveries by all discoveries.'],
      ],
    ],
    maths: () => [
      [
        [`A rotating mount sends (x, y) to (y, −x). If the point starts at (${a}, ${b}), what is its new y-coordinate?`,-a,'Negate the first coordinate.'],
        [`The first row of a lens matrix is (2, −1). For input (${a}, ${b}), what is the first output coordinate?`,2*a-b,'Take the row’s dot product with the input.'],
        [`Start at (x, y) = (${a}, ${c}). Double x, then add y to the new x. What is the final value of x?`,2*a+c,'Apply the transformations in order.'],
        [`A beam travels ${a} units east and ${b} units north. What is the squared distance between its start and end points?`,a*a+b*b,'Add the squared components.'],
      ],[
        [`A square matrix has ${c} columns and rank ${a}. What is the dimension of its null space?`,b,'Rank plus the dimension of the null space equals the number of columns.'],
        [`What is the determinant of the diagonal matrix with entries ${a} and ${b}?`,a*b,'Multiply the diagonal entries.'],
        [`By time x, a wheel has travelled x² + ${b}x units. What is its speed at x = ${a}?`,2*a+b,'The derivative is 2x plus the linear coefficient.'],
        [`Project (${a}, ${b}) onto the horizontal axis at a right angle. What is the squared distance from the point to its projection?`,b*b,'Only the vertical component is lost.'],
      ],[
        [`The ridge is z = x² − ${b}y². At x = ${a}, what is the partial derivative with respect to x?`,2*a,'Hold y fixed and differentiate x².'],
        [`What is the slope of the line through (0, ${a}) and (2, ${c})?`,b/2,'Divide the rise by the run.'],
        [`A survey error has variance ${a}. What is the variance of twice the error?`,4*a,'Variance scales with the square of the multiplier.'],
        [`Independent readings have variances ${a} and ${b}. What is the variance of their difference?`,c,'For independent readings, add the variances even when you subtract the readings.'],
      ],[
        [`The observatory records ${a} stars as rows and ${c} features as columns. Subtract the mean of each column from every entry in that column. What is the largest possible rank of the resulting matrix?`,a-1,'The centred rows sum to zero. At most all but one can be independent.'],
        [`The first axis explains ${a} of ${c} units of variance. What fraction of the variance remains unexplained?`,b/c,'Divide the remaining variance by the total.'],
        [`A diagonal covariance matrix has diagonal entries ${a} and ${c}. What is its largest eigenvalue?`,c,'Read the larger diagonal entry.'],
        [`You reduce a star chart from ${c} dimensions to ${b}. How many dimensions do you discard?`,a,'Subtract retained axes from the original dimension.'],
      ],
    ],
    modelling: () => [
      [
        [`The prior probability of a successful firing is ${a}/${c}. What are the odds in favour of success? Enter success probability divided by failure probability.`,a/b,'Divide the probability of success by the probability of failure.'],
        [`The success probability p has a Beta(1, 1) prior. Trials are independent given p. You observe ${a} successes and ${b} failures. What is the posterior mean of p?`,(a+1)/(c+2),'Add one to each count before taking the success fraction.'],
        [`Two moulds are equally likely at first. The likelihood ratio for the observed evidence is ${a} to ${b}, comparing the first mould with the second. What is the posterior probability of the first mould?`,a/c,'Normalise the likelihood weights.'],
        [`The prior odds in favour of a model are ${a} to 1. A Bayes factor of ${b} favours that model. What are the new odds? Enter the number of units in favour for each unit against.`,a*b,'Multiply the odds by the Bayes factor.'],
      ],[
        [`The spore count has mean ${a} and variance ${a*b}. What is the variance-to-mean ratio?`,b,'Divide variance by mean.'],
        [`A Poisson count has mean ${c}. What variance does that model predict?`,c,'The Poisson mean and variance coincide.'],
        [`The spore count is Poisson given a rate that varies between jars. The rate has mean ${a} and variance ${b}. What is the variance of the count across jars?`,c,'Add the mean rate (variation within jars) and the variance of the rates (variation between jars).'],
        [`Each of ${a} trays independently produces an average of ${b} spores. What total count do you expect?`,a*b,'Add the tray means.'],
      ],[
        [`A stationary chain contains ${a*100} draws. For the quantity you’re measuring, the integrated autocorrelation time is ${b}. What is the estimated effective sample size?`,a*100/b,'Divide draws by autocorrelation time.'],
        [`The walker accepts ${a} of ${c} proposed steps. What fraction of proposals does it accept?`,a/c,'Divide accepted steps by proposals.'],
        [`Each of ${a} chains contains ${c} draws. Discard ${b} warm-up draws from each chain. How many draws remain in total?`,a*a,'Multiply the retained length by the chain count.'],
        [`A Metropolis sampler uses a symmetric proposal. The target density at the proposed point divided by the density at the current point is ${a}/${c}. What is the acceptance probability?`,a/c,'Use the smaller of one and the density ratio.'],
      ],[
        [`Training error is ${a} and test error is ${c}. What is test error minus training error?`,b,'Subtract the training error.'],
        [`Split ${a*b} records into ${a} equal groups. Set one group aside for testing. How many records remain for training?`,(a-1)*b,'Use all but one fold.'],
        [`A model predicts ${c}. The observed value is ${a}. What is the squared prediction error?`,b*b,'Square the residual.'],
        [`The model gets every case right in a batch of ${a} and every case wrong in a batch of ${b}. What fraction of the combined cases does it classify correctly?`,a/c,'Divide correct predictions by all cases.'],
      ],
    ],
    causal: () => [
      [
        [`Two fleets are the same size. The risk of losing a boat is ${p}% in one fleet and ${q}% in the other. What is the combined risk as a decimal?`,(p+q)/200,'Average the two risks and convert to a decimal.'],
        [`Boats are randomly assigned to sail with or without alarms. Of ${c} boats with alarms, ${a} are lost. No boats without alarms are lost. What is the risk of loss with an alarm minus the risk without one, as a decimal?`,a/c,'Subtract the two observed proportions.'],
        [`The risk of losing a boat rises from ${p}% to ${q}%. How many percentage points has it increased?`,q-p,'Subtract the percentages.'],
        [`After standardisation, risk is ${q}% with a bell and ${p}% without. What is the risk ratio for a bell versus no bell?`,q/p,'Divide the risk with a bell by the risk without one.'],
      ],[
        [`A signal adds ${a} couriers. Each extra courier makes ${b} more deliveries. Assuming linear effects and no interaction, how many extra deliveries does the signal cause through the couriers?`,a*b,'Multiply the two path coefficients.'],
        [`In an additive model, the total effect is ${c} and the direct effect is ${a}. What is the indirect effect?`,b,'Subtract the direct effect.'],
        [`A gate command has direct effect −${a} and indirect effect ${c}. What is their sum?`,b,'Add the signed effects.'],
        [`The total effect of an order is ${c} units. The courier carries ${a} units of that effect. What fraction of the total passes through the courier?`,a/c,'Divide the indirect effect by the total.'],
      ],[
        [`Of the ${c} applicants admitted, ${a} have both skills and ${b} have just one. What fraction of admitted applicants have both skills?`,a/c,'Divide the number with both skills by the total number admitted.'],
        [`Two independent switches turn on with probabilities ${p}% and ${q}%. What is the probability that both turn on, as a decimal?`,p*q/10000,'Multiply the independent probabilities.'],
        [`Of ${c*2} records, ${a} are selected. What fraction of the full register is excluded?`,1-a/(2*c),'Subtract the selection fraction from one.'],
        [`A register lists ${a} wealthy applicants and ${b} other applicants. Each of the others has weight 1. What weight should each wealthy applicant have so that the groups have equal total weight?`,b/a,'Set the two groups’ total weights equal.'],
      ],[
        [`Treatment increases the mean wait by ${a} minutes in one ward and ${c} minutes in another. Giving each ward equal weight, what is the mean increase in minutes?`,(a+c)/2,'Add the two increases and divide by two.'],
        [`One ward cures ${a} of ${c} patients. Another cures ${b} of ${c+4}. What fraction of all patients are cured?`,c/(2*c+4),'Divide the total cured in both wards by the total treated in both wards.'],
        [`The unadjusted difference is ${p} percentage points. The adjusted difference is ${q} percentage points. By how many percentage points did adjustment raise the estimate?`,q-p,'Use the same units for both differences.'],
        [`A ward with risk ${p}% receives one quarter of the weight and another with risk ${q}% receives the rest. What is the weighted risk as a decimal?`,(p+3*q)/400,'Weight the two risks by 0.25 and 0.75.'],
      ],
    ],
  };
  return puzzles[island]()[boss][i];
}
