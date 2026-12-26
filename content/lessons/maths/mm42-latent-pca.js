import { md, fmt } from '../../../app/runtime/md.js';

export default {
  id: 'mm42-latent-pca',
  title: 'PCA as a model of noisy measurements',
  track: 'maths', minutes: 12,
  question: 'Two scales weigh the same parcels. Why do the readings scatter around a line?',
  summary: 'Separate shared variation from measurement noise and interpret the direction recovered by PCA.',
  prereqs: ['mm29-pca-practice', 'mm21-multivariate-gaussian'],
  sources: [{ book: 'mml', chapter: 10, section: '10.7' }],
  misconceptions: { 'noise-shared': 'Treating independent errors as a shared signal' },

  setup({ E }) {
    const rng = new E.RNG('parcel-scales');
    const draws = Array.from({ length: 180 }, () => [rng.normal(), rng.normal(), rng.normal()]);
    const cloud = sd => draws.map(([z, a, b]) => [z + sd * a, z + sd * b]);
    const spread = sd => cloud(sd).reduce((sum, [x, y]) => sum + (x-y)**2, 0) / draws.length;
    const variance = (loading, sd) => loading**2 + sd**2;
    return { cloud, spread, target: 0.8, worked: variance(2, 1), guided: variance(3, 2),
      solo: variance(-2, 1.5), shared: 2 * -3 };
  },
  claims: [
    c => c.spread(0) === 0 && c.spread(c.target) > c.spread(0.4),
    c => c.worked === 5 && c.guided === 13 && c.solo === 6.25 && c.shared === -6,
  ],

  steps: [
    {
      kind: 'predict', phase: 'hook', title: 'Two scales, one parcel',
      body: md`You weigh each parcel on two scales and subtract the population mean weight from both readings. With perfect scales the readings agree. What happens if each scale adds independent error with standard deviation 0.8 kg?`,
      options: [
        { text: 'Points spread across both sides of the diagonal', correct: true, why: md`One scale can read high while the other reads low.` },
        { text: 'Points stay on the diagonal', misconception: 'noise-shared', why: md`That requires the same error on both scales for every parcel.` },
        { text: 'The readings become independent', why: md`Both scales still share the weight of each parcel.` },
      ],
      reveal: md`Watch how far paired readings move away from equality.`,
    },
    {
      kind: 'explore', phase: 'explore', title: 'Turn up the error',
      body: md`Each dot represents one simulated parcel. The dashed line marks equal readings. Keep the parcels fixed and increase the error on both scales.`,
      widget: c => ({ type: 'fnplot', params: {
        controls: [{ id: 'sd', label: 'error SD (kg)', min: 0, max: 1, step: 0.1, value: 0 }],
        view: ({ sd }) => {
          const pairs = c.cloud(sd);
          return {
            x: [-5, 5], y: [-5, 5], xLabel: 'scale A (centred kg)', yLabel: 'scale B (centred kg)',
            curves: [{ fn: x => x, color: 0, dash: true }],
            points: [{ xs: pairs.map(p => p[0]), ys: pairs.map(p => p[1]), color: 1, r: 3 }],
            readout: md`Mean squared disagreement: $${fmt(c.spread(sd))}$ kg².`,
          };
        },
      } }),
      goal: c => `Set the error SD to ${c.target} kg.`,
      done: (c, w) => Math.abs(w.sd - c.target) < 1e-8,
      solution: c => ({ sd: c.target }),
      feedback: { right: c => md`Mean squared disagreement rose from zero to $${fmt(c.spread(c.target))}$ kg². The weights did not change.` },
    },
    {
      kind: 'read', phase: 'name', title: 'Give the line a cause',
      body: md`A **latent variable** is a quantity you model but cannot observe directly. Let $z$ be standardised true weight, with a standard normal distribution. A **loading** $w$ converts that signal to the units of a reading.

$$\qb{x}=\qa{wz}+\varepsilon$$

The [[a:shared part]] places a parcel on the diagonal when both loadings equal one. Independent zero-mean Gaussian errors move the [[b:readings]] away from it. Each error has variance $\sigma^2$ and is independent of $z$.`,
    },
    {
      kind: 'read', phase: 'name', title: 'Where PCA enters',
      body: md`Stack the loadings into a vector $w$. The model covariance is $ww^\top+\sigma^2 I$, where $I$ is the identity matrix. Equal independent noise adds the same variance in every direction.

The direction along a nonzero $w$ has extra variance from the parcels. Perpendicular directions contain only noise **under this model**. This explains why the leading population principal component follows $w$. Ordinary PCA alone cannot establish those noise assumptions.`,
    },
    {
      kind: 'example', phase: 'example', title: 'One reading, two sources of variation',
      body: md`A sensor reads $x=2z+\varepsilon$ with standard normal signal and independent error of standard deviation 1. Find the variance of the reading.`,
      lines: [
        md`Scaling the signal by 2 multiplies its variance by $2^2$.`,
        md`Square the error standard deviation to get its variance.`,
        c => md`Independence lets us add the variances: $2^2+1^2=${c.worked}$.`,
      ],
      ask: md`Why can we leave out a covariance term?`,
      options: [
        { text: 'The signal and error are independent', correct: true, why: md`Independence gives zero covariance here.` },
        { text: 'Both means are zero', why: md`Two copies of the same centred signal have zero means and positive covariance.` },
      ],
    },
    {
      kind: 'numeric', phase: 'practice', id: 'add-variances', support: true,
      title: 'Combine two variances',
      body: md`A standard normal signal has loading 3. Independent noise has SD 2. Use $w^2+\sigma^2$ to find the reading variance.`,
      answer: c => ({ value: c.guided, tol: 0.001 }),
      hints: [md`Square both the loading and the error SD.`],
      feedback: { right: c => md`$3^2+2^2=${c.guided}$.`, wrong: md`Convert the error SD to variance first.` },
    },
    {
      kind: 'numeric', phase: 'practice', id: 'negative-loading',
      title: 'Reverse the sensor',
      body: md`A sensor reads $-2z+\varepsilon$ for standard normal $z$ and independent error with SD 1.5. What is the variance of the reading?`,
      answer: c => ({ value: c.solo, tol: 0.001 }),
      hints: [md`Reversing the sign changes direction. Does it change spread?`],
      feedback: { right: c => md`$(-2)^2+1.5^2=${c.solo}$.`, wrong: md`Square the entire coefficient, including its sign, and add the error variance.` },
    },
    {
      kind: 'numeric', phase: 'transfer', id: 'shared-covariance',
      title: 'Two gauges facing opposite ways',
      body: md`Two gauges read $2z+a$ and $-3z+b$. The standard normal signal $z$ and the two centred errors are mutually independent. Each error has variance 4. What is the covariance between readings?`,
      answer: c => ({ value: c.shared, tol: 0.001 }),
      hints: [md`Expand the product of the readings and take expectations. Which term contains the same variable twice?`],
      feedback: { right: c => md`Only $2(-3)E[z^2]=${c.shared}$ survives. The gauges move in opposite directions.`, wrong: md`Independent errors increase individual variances. They contribute nothing to covariance across gauges.` },
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-latent-pca', title: 'From memory',
      body: md`How can a single hidden variable generate a cloud around a line? Under what noise assumption does the line give the leading population principal direction?`,
      model: md`Scale the hidden signal by each loading and add independent errors of equal variance, independent of the signal. Noise then increases variance equally in all directions, leaving the loading direction ahead.`,
    },
    {
      kind: 'recap', phase: 'recap', title: 'What the line represents',
      body: md`- A shared signal creates covariance between sensors.
- Independent errors widen the cloud.
- With equal error variance the population covariance is $ww^\top+\sigma^2 I$ for a standardised signal. PCA estimates the line, but its sign is arbitrary.`,
    },
  ],
};
