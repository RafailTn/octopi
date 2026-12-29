// An optional pause between explanations. Never part of a mixed assessment.
const checks = {
  'mm18-jacobians': {
    title: 'The chain rule',
    question: 'A lens maps two coordinates to three readings. A second lens maps the three to one. What shape is the combined Jacobian?',
    choices: ['2 rows, 1 column', '1 row, 2 columns'],
    correct: 1,
    reason: 'Outputs count rows and inputs count columns. The product (1 × 3)(3 × 2) has shape 1 × 2.',
  },
  'c07-assumptions-graph': {
    title: 'The causal Markov condition',
    question: 'The graph separates two signals given smoke. What licenses the corresponding conditional independence claim?',
    choices: ['The graph and the Markov assumption', 'A near-zero correlation in a small sample'],
    correct: 0,
    reason: 'Under the Markov assumption, separation in the graph implies independence in the distribution. A sample correlation alone cannot establish that.',
  },
  'c14-assumptions': {
    title: 'Three more conditions',
    question: 'Both treatments occur in every recorded group. Does that rule out hidden confounding?',
    choices: ['Yes, both treatments are represented', 'No, treatment may still depend on hidden risk'],
    correct: 1,
    reason: 'Overlap lets us compare groups. An unrecorded cause of treatment and outcome can still bias that comparison.',
  },
  'c16-propensity-ipw': {
    title: 'What the score can and cannot do, and why not match on it',
    question: 'Two patients have the same estimated treatment probability. Must their measured characteristics match?',
    choices: ['No, different profiles can yield one score', 'Yes, the score identifies a unique profile'],
    correct: 0,
    reason: 'A single number compresses several measurements. Population balance under the true propensity does not imply identical individuals.',
  },
};
export function readingCheck(id, step) {
  const check = checks[id];
  if (check && step.kind === 'read' && step.title === check.title) return check;
}
