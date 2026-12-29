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
  foundations: [['x0','Beacon Watch'], ['x1','Net Survey'], ['0','Customs Ledger']],
  maths: [['x0','Star Charts']],
  modelling: [['x0','Spore Census']],
  causal: [['2','Admissions Roll'], ['x0','Sluice Watch']],
};

// The short introductory course needs guided practice for its four doors.
export const canSkipPractice = (island, step) => island !== 'foundations' && step.support;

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
        [`The beacon flashed on ${a} of ${c} watches. What fraction were dark?`, b/c, `${b} dark watches out of ${c}.`],
        [`A bag holds ${a} blue and ${b} red lenses. Draw twice independently and uniformly with replacement. Chance of two blue?`,(a/c)**2,`Multiply ${a}/${c} by itself.`],
        [`Of ${c*2+a} boats, ${a} lack only bells and ${b} lack only lights. The rest have both. What fraction have both?`,(c+a)/(2*c+a),`The two groups are disjoint. Subtract both from the fleet.`],
        [`A light has odds ${a} to ${b} in favour of shining. What is its probability of shining?`,a/c,`Divide ${a} by the total of ${c} parts.`],
      ],[
        [`Sort the catches ${a}, ${c+20}, ${c}, ${a+1}, ${c+1}. What is the median?`,c,'The middle value is third in sorted order.'],
        [`One torn net caught ${a} fish. Each of three intact nets caught ${c}. What is the mean catch?`,(a+3*c)/4,'Divide the combined catch by four nets.'],
        [`A catch of ${a} grows to ${c+5}. How much does that raise the average across five boats?`,(b+5)/5,'Divide the change in one catch by five.'],
        [`The middle half of the net weights lies between quartiles ${a} and ${c}. What is the interquartile range?`,b,'Subtract the lower quartile from the upper.'],
      ],[
        [`Of ${a} wrecks and ${b} safe ships flagged by customs, what fraction of flagged ships were wrecks?`,a/c,'Use only flagged ships as the denominator.'],
        [`Each of ${c*10} ships has a ${p}% chance of being defective. How many defective ships do you expect?`,c*p/10,'Multiply fleet size by the rate.'],
        [`Of ${c} cracked seals, ${a} passed inspection. What fraction failed?`,b/c,'Subtract the pass count from the total before dividing.'],
        [`Prior odds are 1 to ${a}. Evidence multiplies those odds by ${b}. What is the new probability?`,b/c,`Convert odds ${b} to ${a} into a proportion.`],
      ],[
        [`Across ${c} true nulls each with a 5% chance of rejection, how many false alarms are expected?`,c*.05,'Sum the false alarm probabilities.'],
        [`Split a 0.05 error budget equally across ${a} tests. What is the limit per test?`,.05/a,'Divide the total budget by the number of tests.'],
        [`Each of ${a} independent bells stays silent with probability 0.9. Chance of at least one ring?`,1-.9**a,'Subtract the chance that all stay silent from one.'],
        [`Of ${c} discoveries, ${b} are false. What is the observed false discovery proportion?`,b/c,'Divide false discoveries by all discoveries.'],
      ],
    ],
    maths: () => [
      [
        [`A mirror sends (x,y) to (y,−x). What is the second coordinate of the image of (${a},${b})?`,-a,'Negate the first coordinate.'],
        [`The first row of a lens matrix is (2,−1). Find the first output for (${a},${b}).`,2*a-b,'Take the row’s dot product with the input.'],
        [`Double x, then add y to x. Start with (${a},${c}). What is the final x?`,2*a+c,'Apply the transformations in order.'],
        [`A beam moves ${a} east and ${b} north. What is its squared length?`,a*a+b*b,'Add the squared components.'],
      ],[
        [`A square gear matrix has ${c} columns and rank ${a}. What is its nullity?`,b,'Rank plus nullity equals the column count.'],
        [`What is the determinant of the diagonal matrix with entries ${a} and ${b}?`,a*b,'Multiply the diagonal entries.'],
        [`A wheel travels x² + ${b}x units at time x. What is its speed at x = ${a}?`,2*a+b,'The derivative is 2x plus the linear coefficient.'],
        [`An axle projects (${a},${b}) onto the horizontal axis. What is the squared projection error?`,b*b,'Only the vertical component is lost.'],
      ],[
        [`The ridge is z = x² − ${b}y². At x = ${a}, what is the partial derivative with respect to x?`,2*a,'Hold y fixed and differentiate x².'],
        [`Find the slope between points (0,${a}) and (2,${c}).`,b/2,'Divide the rise by the run.'],
        [`A survey error has variance ${a}. What is the variance of twice the error?`,4*a,'Variance scales with the square of the multiplier.'],
        [`Independent readings have variances ${a} and ${b}. What is the variance of their difference?`,c,'Independent variances add even for a difference.'],
      ],[
        [`The observatory records ${a} stars in rows and ${c} features in columns. Subtract each column’s mean from its entries. What is the largest possible matrix rank?`,a-1,'The centred rows sum to zero. At most all but one can be independent.'],
        [`The first axis explains ${a} units of variance out of ${c}. What share is left?`,b/c,'Divide the remaining variance by the total.'],
        [`A diagonal covariance matrix has entries ${a} and ${c}. What is its largest eigenvalue?`,c,'Read the larger diagonal entry.'],
        [`Compress ${c} star coordinates to ${b} axes. How many dimensions are discarded?`,a,'Subtract retained axes from the original dimension.'],
      ],
    ],
    modelling: () => [
      [
        [`A kiln has prior success probability ${a}/${c}. What are the prior odds of success as a ratio?`,a/b,'Divide the probability of success by the probability of failure.'],
        [`A shared success chance has a Beta(1,1) prior. Conditionally independent trials give ${a} successes and ${b} failures. What is the posterior mean?`,(a+1)/(c+2),'Add one to each count before taking the success fraction.'],
        [`Two moulds have equal priors. Their likelihoods are proportional to ${a} and ${b}. What is the posterior probability of the first?`,a/c,'Normalise the likelihood weights.'],
        [`The prior odds are ${a} to 1. A Bayes factor of ${b} favours that same model. What are the posterior odds as a ratio?`,a*b,'Multiply the odds by the Bayes factor.'],
      ],[
        [`Mean spore count is ${a}, variance is ${a*b}. What is the variance-to-mean ratio?`,b,'Divide variance by mean.'],
        [`A Poisson count has mean ${c}. What variance does that model predict?`,c,'The Poisson mean and variance coincide.'],
        [`A random Poisson rate has mean ${a} and variance ${b}. What is the marginal count variance?`,c,'Add mean conditional variance and variance of the conditional mean.'],
        [`Each of ${a} trays independently produces an average of ${b} spores. What total count do you expect?`,a*b,'Add the tray means.'],
      ],[
        [`For one quantity a stationary chain has ${a*100} draws and integrated autocorrelation time ${b}. Estimate its effective sample size.`,a*100/b,'Divide draws by autocorrelation time.'],
        [`The walker accepts ${a} of ${c} proposed steps. What is the acceptance rate?`,a/c,'Divide accepted steps by proposals.'],
        [`Discard ${b} warm-up draws from each of ${a} chains of length ${c}. How many draws remain in total?`,a*a,'Multiply the retained length by the chain count.'],
        [`A symmetric proposal has target density ratio ${a}/${c} (new over old). What is the Metropolis acceptance probability?`,a/c,'Use the smaller of one and the density ratio.'],
      ],[
        [`Training error is ${a} and test error is ${c}. What is test error minus training error?`,b,'Subtract the training error.'],
        [`Hold out one of ${a} equal folds from ${a*b} records. How many records train the model?`,(a-1)*b,'Use all but one fold.'],
        [`A model predicts ${c} for an observation of ${a}. What is its squared error?`,b*b,'Square the residual.'],
        [`Two test batches contain ${a} and ${b} cases. Only the first batch is classified correctly. What is overall accuracy?`,a/c,'Divide correct predictions by all cases.'],
      ],
    ],
    causal: () => [
      [
        [`Equal numbers of low- and high-risk boats have risks ${p}% and ${q}%, respectively. What is their pooled risk as a decimal?`,(p+q)/200,'Average the two risks and convert to a decimal.'],
        [`Under random assignment, the alarm group has ${a} losses in ${c} boats and the silent group has none. Estimate alarm minus silent risk as a decimal.`,a/c,'Subtract the two observed proportions.'],
        [`A common cause raises losses from ${p}% to ${q}%. By how many percentage points?`,q-p,'Subtract the percentages.'],
        [`After standardisation, risk is ${q}% with a bell and ${p}% without. What is the risk ratio for a bell versus no bell?`,q/p,'Divide the risk with a bell by the risk without one.'],
      ],[
        [`A signal adds ${a} couriers. Each courier adds ${b} deliveries. With linear effects and no interaction, what is the indirect effect?`,a*b,'Multiply the two path coefficients.'],
        [`Total effect is ${c}, direct effect is ${a}. In an additive model what is the mediated effect?`,b,'Subtract the direct effect.'],
        [`A gate command has direct effect −${a} and indirect effect ${c}. What is their sum?`,b,'Add the signed effects.'],
        [`Of a total effect of ${c}, ${a} passes through the courier. What proportion is mediated?`,a/c,'Divide the indirect effect by the total.'],
      ],[
        [`Among all ${c} admitted applicants, ${a} have both skills and ${b} have just one. Among those admitted, what fraction have both?`,a/c,'Condition on admission.'],
        [`Independent switches activate with probabilities ${p}% and ${q}%. What is the probability both activate, as a decimal?`,p*q/10000,'Multiply the independent probabilities.'],
        [`Of ${c*2} records, ${a} are selected. What fraction of the full register is excluded?`,1-a/(2*c),'Subtract the selection fraction from one.'],
        [`A register includes ${a} wealthy and ${b} other applicants. What weight per wealthy applicant makes the two groups equally weighted if the others each weigh one?`,b/a,'Set the two groups’ total weights equal.'],
      ],[
        [`Treatment adds ${a} minutes to the mean waiting time in one ward and ${c} in another. With equal weights what is the standardised increase in minutes?`,(a+c)/2,'Average the stratum differences.'],
        [`One ward cures ${a} of ${c} patients and the other cures ${b} of ${c+4}. What is the pooled cure rate?`,c/(2*c+4),'Add both numerators and both denominators.'],
        [`The crude difference is ${p} percentage points. The adjusted difference is ${q} points. What is adjusted minus crude?`,q-p,'Use the same units for both differences.'],
        [`A ward with risk ${p}% receives one quarter of the weight and another with risk ${q}% receives the rest. What is the weighted risk as a decimal?`,(p+3*q)/400,'Weight the two risks by 0.25 and 0.75.'],
      ],
    ],
  };
  return puzzles[island]()[boss][i];
}
