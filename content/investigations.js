// Each case has a private plan, an objectively checked result and a self-audited report.
// Keep the question independent of the source lesson and its worked examples.
import { RNG } from '../engine/rng.js';

export const cases = {
  'f08-pvalue': 'A faster checkout?',
  'mm12-eigenvectors': 'Two habitats',
  'm08-ppc': 'Quiet shifts',
  'c08-chains-forks-colliders': 'The shortlist',
  'c10-backdoor': 'A new repair process',
  tutoring: 'Tutoring and exam results',
};

function scenario(id, run, rng) {
  if (id === 'f08-pvalue') {
    const n = 20 + 2 * rng.int(16), k = run % 2 ? 80 + rng.int(120) : 5 + rng.int(32);
    return {
      data: `A shop randomly assigns ${n} customers equally to two layouts. Before collecting data it asks whether mean checkout times differ in **either direction**. The new layout is 8 seconds faster in this sample. Of 1,000 random reassignments, ${k} give an absolute difference of at least 8 seconds.`,
      task: 'Estimate the two-sided tail proportion among those reassignments.',
      value: k / 1000, hint: 'Which reassignments count as at least as extreme? The count already includes both directions.',
      solution: `${k} of 1,000 gives ${k / 1000}. The comparison uses the magnitude of the difference.`,
      report: 'What claim would you make at a prespecified 5% threshold? What should the shop still measure?',
      model: `Under a sharp null of no effect, random assignment makes the labels exchangeable. The observed difference is ${k < 50 ? 'unusual enough to reject that null' : 'insufficient to reject that null, which leaves meaningful effects possible'} at 5%. Report the estimated saving and an uncertainty interval before deciding whether a switch pays off. The tail fraction is conditional on the null, not its probability.`,
    };
  }
  if (id === 'mm12-eigenvectors') {
    const a = 1 + rng.int(4), b = 1 + rng.int(3), years = 2 + rng.int(3);
    const aligned = run % 2 === 0, y = aligned ? b : b + 1;
    let x1 = 1, y1 = y;
    for (let i = 0; i < years; i++) [x1, y1] = [a*x1 + y1, b*b*x1 + a*y1];
    return {
      data: `A simplified model updates two habitat counts simultaneously each season. The new counts are $x' = ${a}x + y$ and $y' = ${b*b}x + ${a}y$. Start at $(1,${y})$.`,
      task: `How many individuals are in the first habitat after ${years} seasons?`,
      value: x1, hint: 'Calculate both new counts from the old pair. Compare the component growth factors before taking any shortcut.',
      solution: `The first update gives $(${a+y},${b*b+a*y})$. After ${years} updates the pair is $(${x1},${y1})$.`,
      report: 'Can you forecast both counts by raising one common growth factor to a power? Justify your answer and name a limitation.',
      model: aligned ? `Both counts scale by ${a+b} in the first update. Linearity preserves that ratio on every update, so the shortcut works while the matrix stays fixed. Resource limits could change those rates.` : 'The first update changes the ratio, so the starting pair is not an eigenvector. Use repeated matrix multiplication. Fixed rates ignore crowding.',
    };
  }
  if (id === 'm08-ppc') {
    const counts = rng.shuffle(run % 2 ? [1,2,2,1,2,2,1,2,2,1,2,2] : [0,0,0,0,0,0,1,2,3,4,5,6]);
    const total = counts.reduce((a,b) => a+b);
    const zeros = xs => xs.filter(x => x === 0).length;
    // Gamma(1,1) prior, shape/rate parameterisation.
    const reps = Array.from({length: 500}, () => {
      const rate = rng.gamma(1 + total, 13);
      return zeros(counts.map(() => rng.poisson(rate)));
    });
    const extreme = reps.filter(z => run % 2 ? z <= zeros(counts) : z >= zeros(counts)).length;
    return {
      data: `Calls on 12 equal shifts: **${counts.join(', ')}**. A constant-rate Poisson model fits the average. The manager cares about paying for idle shifts. Decide what to compare with simulated schedules before calculating.`,
      task: 'What fraction of observed shifts had no calls? Give at least three decimal places or a fraction.',
      value: zeros(counts)/12, hint: 'Count the shifts with no calls and divide by the number of shifts.',
      solution: `${zeros(counts)} of 12 shifts were idle. We drew 500 schedules of 12 shifts from the posterior predictive distribution using a Gamma(1, 1) prior on the rate. **${extreme}** schedules had ${zeros(counts)} ${run % 2 ? 'or fewer' : 'or more'} idle shifts.`,
      evidence: `Observed idle shifts: ${zeros(counts)}. Of 500 replicated schedules, ${extreme} had ${zeros(counts)} ${run % 2 ? 'or fewer' : 'or more'}.`,
      report: 'Which feature of the schedule does the model struggle with? Propose a follow-up check.',
      model: `The observed schedule has unusually ${run % 2 ? 'few' : 'many'} idle shifts relative to these replications. Check staffing risk beyond the average, though comparable schedules can occur under the model. Compare variability and weekday patterns in new shifts before attributing the discrepancy to a particular cause. This is a model check, not a probability that the model is true.`,
    };
  }
  if (id === 'c08-chains-forks-colliders') {
    const n = 3 + rng.int(5), cutoff = n + rng.int(n-1);
    const pairs = [];
    for (let a = 1; a <= n; a++) for (let b = 1; b <= n; b++) if (a+b >= cutoff) pairs.push([a,b]);
    return {
      data: `Two judges independently assign uniformly random integer scores from 1 to ${n}. A proposal makes the shortlist if its scores sum to at least ${cutoff}. Only finalists appear in the published file.`,
      task: 'How many equally likely ordered score pairs qualify?',
      value: pairs.length, hint: 'For each possible first score, count the second scores that reach the cutoff.',
      solution: `The counts by first score are ${Array.from({length:n}, (_,i) => pairs.filter(([a]) => a===i+1).length).join(' + ')} = ${pairs.length}.`,
      report: 'A reader says the judges compensate for one another. Predict the association in the file and explain how to test the claim.',
      model: 'Among finalists, a low first score requires a high second score. Both scores cause selection, so conditioning on selection creates a negative association. Compare all proposals before inferring coordination. Here independence is guaranteed by design.',
    };
  }
  const school = id === 'tutoring', w = 3 + rng.int(5), d = 3 + rng.int(9);
  const a = 65 + rng.int(10), b = 25 + rng.int(10);
  const group = school ? 'prior score' : 'job difficulty';
  const action = school ? 'tutoring' : 'the new process';
  const data = `In this observational study, ${group} influences both use of ${action} and ${school ? 'passing' : 'successful repair'}. Assume it is the only common cause. Both options occur in both groups.\n\n- Group A (${10*w}% of the target population) succeeds ${a+d}% with and ${a}% without.\n- Group B (${100-10*w}%) succeeds ${b-d}% with and ${b}% without.`;
  return {
    data, task: 'Estimate the change in overall success if everyone switched from no intervention to intervention. Enter signed percentage points, e.g. −2 as -2.',
    value: (2*w-10)*d/10, hint: 'Compute the change within each group. Whose group proportions should weight those changes?',
    solution: `Group A gains ${d} points and B loses ${d}. The target average is ${w/10} × ${d} − ${(10-w)/10} × ${d} = ${(2*w-10)*d/10} points.`,
    report: 'Would you recommend universal adoption? State your assumptions, who could lose, and what further evidence you need.',
    model: `Group B loses ${d} points even if the average improves. The calculation assumes comparable treated and untreated cases within each group, overlap, a well-defined intervention and no interference. Seek sample sizes and uncertainty intervals. A randomised comparison within groups could address residual confounding.`,
    extra: school ? {
      body: 'A second school has 20% in A and 80% in B. Assume the effects within groups carry over. Estimate its average change in percentage points.',
      value: -0.6*d, hint: 'Use the second school’s population shares.',
      solution: `0.2 × ${d} − 0.8 × ${d} = ${-6*d/10} points. Check whether teaching conditions and access are comparable before transporting this result.`,
    } : null,
  };
}

export function investigation(id, run = 0) {
  if (!Object.hasOwn(cases, id)) throw new Error('Unknown case');
  const q = scenario(id, run, new RNG(id + '/' + run));
  const calculate = (title, body, {value, hint, solution}) => ({
    kind: 'numeric', title, body, answer: { value, tol: 0.00051 }, hints: [hint],
    feedback: { right: solution, wrong: hint },
  });
  const steps = [
    { ...calculate(cases[id], q.data + '\n\n' + q.task, q), plan: 'Before calculating, write your method and one assumption it needs.' },
  ];
  if (q.extra) steps.push(calculate('Does the conclusion travel?', q.data + '\n\n' + q.extra.body, q.extra));
  steps.push({ kind: 'recall', title: 'Write a recommendation', body: [q.data, q.evidence, q.report].filter(Boolean).join('\n\n'),
    model: q.model + '\n\n**Check your report.** Did you cite evidence, explain the mechanism and state a limit or next check?' });
  return { id: 'case-' + id + '-' + run, title: cases[id], steps };
}
