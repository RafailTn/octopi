import { md, fmt, pct } from '../../../app/runtime/md.js';

export default {
  id: 'm01-golems',
  title: 'Golems: hypotheses are not models',
  track: 'modelling',
  minutes: 11,
  question: 'A test rejects its null model. What has it told you about the scientific hypothesis behind that model?',
  summary: 'Separate a hypothesis from its process models and their statistical models, and explain why rejecting a statistical null says little about the hypothesis.',
  prereqs: ['f08-pvalue', 'f12-many-tests'],
  sources: [
    { book: 'sr', chapter: 1, section: '1.2' },
    { note: '01 - The Golem of Prague' },
  ],
  misconceptions: {
    'counterexample-refutes-rate': 'Expecting a single counterexample to refute a claim about a rate',
    'statistics-says-nothing': 'Concluding that a statistical result carries no information at all about a hypothesis',
  },

  setup({ E }) {
    // The map from hypotheses to process models to statistical models (the book's neutral-evolution example).
    const graph = 'H0 -> P0A; H0 -> P0B; H1 -> P1A; H1 -> P1B; P0A -> MII; P0B -> MI; P1A -> MIII; P1B -> MII';
    const g = E.dag.parse(graph);
    const hyps = ['H0', 'H1'], stats = ['MI', 'MII', 'MIII'];
    const hypsOf = m => hyps.filter(h => E.dag.ancestors(g, m).includes(h));
    const reach = Object.fromEntries(stats.map(m => [m, hypsOf(m)]));
    const procsOf = m => E.dag.parents(g, m);
    const pos = { H0: [0.25, 0], H1: [0.75, 0], P0A: [0.08, 0.5], P0B: [0.36, 0.5], P1A: [0.64, 0.5], P1B: [0.92, 0.5], MI: [0.2, 1], MII: [0.5, 1], MIII: [0.8, 1] };

    // Two different mechanisms, one statistical model. Ten seeds per pot (simulated).
    const nSeeds = 10, pA = 0.5, pViable = 0.8, pMoist = 0.625, pB = pViable * pMoist;
    const draw = (rng, s) => {
      let k = 0;
      for (let i = 0; i < nSeeds; i++) {
        if (s.process === 'one switch') { if (rng.uniform() < pA) k++; }
        else if (rng.uniform() < pViable && rng.uniform() < pMoist) k++;
      }
      return k;
    };
    const bin = E.dist.binomial(nSeeds, pA);
    const reps = 20000;
    const simShare = name => {
      const r = new E.RNG(`m01-${name}`), counts = new Array(nSeeds + 1).fill(0);
      for (let i = 0; i < reps; i++) counts[draw(r, { process: name })]++;
      return counts.map(v => v / reps);
    };
    const shareA = simShare('one switch'), shareB = simShare('two locks');
    const gap = sh => Math.max(...sh.map((v, k) => Math.abs(v - bin.pdf(k))));

    // A hypothesis of degree: "80% of swans are white". Seeing a black swan refutes nothing.
    const pWhite = 0.8, nSwans = 10, pAnyBlack = 1 - pWhite ** nSwans;

    return {
      graph, pos, reach, procsII: procsOf('MII'), procsI: procsOf('MI'), nSeeds, pA, pViable, pMoist, pB, draw, pmf: k => bin.pdf(k), reps,
      gapA: gap(shareA), gapB: gap(shareB), pWhite, nSwans, pAllWhite: pWhite ** nSwans, pAnyBlack,
    };
  },

  claims: [
    c => c.reach.MII.length === 2,                         // the shared statistical model is reachable from both hypotheses
    c => c.reach.MI.length === 1 && c.reach.MI[0] === 'H0',
    c => c.reach.MIII.length === 1 && c.reach.MIII[0] === 'H1',
    c => JSON.stringify([...c.procsII].sort()) === '["P0A","P1B"]' && JSON.stringify(c.procsI) === '["P0B"]',
    c => Math.abs(c.pB - c.pA) < 1e-12,                    // the two mechanisms imply the same binomial
    c => c.gapA < 0.01 && c.gapB < 0.01,
    c => Math.abs(c.pAnyBlack - 0.8926) < 0.0001,
  ],

  steps: [
    {
      kind: 'read', phase: 'hook',
      title: 'A servant made of clay',
      body: c => md`
In the legend, the golem of Prague was a clay figure brought to life: strong, obedient, and without judgement. A **statistical model** is a golem. It carries out one exact calculation every time, whether or not that calculation suits your question.

Here is a question to put to one. Two labs explain differently why about half of a batch of seeds sprouts.

- **One switch:** each seed sprouts with probability ${fmt(c.pA, 2)}.
- **Two locks:** a seed sprouts only if it is viable (probability ${fmt(c.pViable, 2)}) *and* lands in a moist spot (probability ${fmt(c.pMoist, 3)}), independently.

You plant ${c.nSeeds} seeds per pot, in thousands of pots, and count the sprouted seeds in each pot.`,
    },
    {
      kind: 'predict', phase: 'hook',
      title: 'Can the counts decide?',
      body: c => md`
Each pot has ${c.nSeeds} seeds. Under **one switch** a seed sprouts with probability ${fmt(c.pA, 2)}. Under **two locks** it must be viable (probability ${fmt(c.pViable, 2)}) and land in a moist spot (probability ${fmt(c.pMoist, 3)}).

You draw a histogram of sprouted seeds per pot over thousands of pots. Can it tell you which lab is right?`,
      options: c => [
        { text: 'No: both mechanisms give the same histogram', correct: true, why: md`Under two locks a seed sprouts with probability $${fmt(c.pViable, 2)} \times ${fmt(c.pMoist, 3)} = ${fmt(c.pB, 2)}$, independently of the others. That is the one-switch description again.` },
        { text: 'Yes: two sources of chance make the counts under two locks more spread out', why: md`Each seed still ends as one yes or no with the same probability, independently of the others. Two steps inside one seed add no spread to the pot's count.` },
        { text: 'Yes: with two conditions to meet, fewer seeds sprout under two locks', why: md`The two probabilities multiply to $${fmt(c.pViable, 2)} \times ${fmt(c.pMoist, 3)} = ${fmt(c.pB, 2)}$, the same rate as one switch.` },
      ],
      reveal: md`Next you will simulate pots under both mechanisms and compare the histograms yourself.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'Two mechanisms, one pattern',
      body: c => md`
Each press simulates pots of ${c.nSeeds} seeds under the chosen mechanism and adds their sprout counts to the histogram (the data are simulated).

The dots are one fixed set of values: the binomial distribution with ${c.nSeeds} trials and probability ${fmt(c.pA, 2)}. Compare the bars with the dots under each mechanism.`,
      widget: c => ({
        type: 'sim',
        params: {
          controls: [{ id: 'process', label: 'mechanism', options: ['one switch', 'two locks'], value: 'one switch' }],
          seed: 3, draw: c.draw, x: [0, c.nSeeds], discrete: true, statLabel: `sprouted seeds among ${c.nSeeds}`,
          reference: () => c.pmf, batches: [1, 100, 1000],
        },
      }),
      goal: 'Switch to the two-locks mechanism and simulate at least 2,000 pots.',
      done: (c, w) => w.process === 'two locks' && w.n >= 2000,
      solution: { process: 'two locks', n: 3000 },
      feedback: {
        right: c => md`
The bars match the same dots under both mechanisms. In ${c.reps.toLocaleString('en-US')} simulated pots per mechanism, no bar differed from the binomial by more than ${fmt(100 * Math.max(c.gapA, c.gapB), 1)} percentage points.

Sprout counts alone cannot separate the two stories. Telling them apart needs different data (a viability assay, soil moisture), not a different test.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'Three levels, not one',
      body: c => md`
Three different things were in play.

- A **hypothesis** is a claim in words: "sprouting is a single chance event".
- A **process model** makes a hypothesis precise enough to simulate: one switch, or two locks. Each produced a [[b:histogram of counts]].
- A **statistical model** is what a process model predicts for the data. Here both predict the dots:

$$\text{sprouted} \sim \text{Binomial}(${c.nSeeds},\ ${fmt(c.pA, 2)}) \qquad \text{because} \qquad ${fmt(c.pViable, 2)} \times ${fmt(c.pMoist, 3)} = ${fmt(c.pB, 2)}$$

A test only ever touches the statistical model. When two process models share one, as the [[b:bars]] under both mechanisms did, no test on these data can choose between them.`,
    },
    {
      kind: 'read', phase: 'name',
      title: 'Many to many',
      body: md`
The diagram follows a real debate in population genetics. At the top, two hypotheses: $H_0$ "evolution is neutral" and $H_1$ "selection matters". Each becomes more than one process model ($P$), and each process model predicts a statistical model ($M$), a pattern in allele frequencies.

- $P_{0A}$: neutral, population at equilibrium. $P_{0B}$: neutral, not at equilibrium.
- $P_{1A}$: constant selection. $P_{1B}$: selection that fluctuates over time.

Read the arrows as "can be made precise as" and then "predicts". One hypothesis leads to several process models, and two process models can lead to the same statistical model. So one statistical model can belong to several hypotheses. The exact arrows here are this lesson's simplified version of the book's figure, which makes the same general point: relations are many-to-many in both directions.`,
      widget: c => ({ type: 'dag', params: { graph: c.graph, pos: c.pos, mode: 'view', showPaths: false, showVerdict: false } }),
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example: trace the arrows',
      body: md`
In the diagram, $H_0$ is "evolution is neutral" and $H_1$ is "selection matters". A team's data match the pattern $M_{II}$ well. Which hypothesis does that support?`,
      widget: c => ({ type: 'dag', params: { graph: c.graph, pos: c.pos, mode: 'view', showPaths: false, showVerdict: false } }),
      lines: [
        c => md`Start at $M_{II}$ and follow every arrow backwards. Two process models predict it: $P_{0A}$ (neutral, at equilibrium) and $P_{1B}$ (fluctuating selection). That is ${c.procsII.length} process models.`,
        c => md`Follow those upwards. $P_{0A}$ comes from $H_0$ and $P_{1B}$ from $H_1$, so $M_{II}$ can be reached from ${c.reach.MII.length} hypotheses.`,
        md`So data that match $M_{II}$ support neither hypothesis over the other: a neutral process and a selection process both predict them.`,
        md`Now suppose instead a test had *rejected* $M_{II}$. $H_0$ would still stand, because its other process model $P_{0B}$ predicts a different pattern, $M_I$.`,
      ],
      ask: md`Why does rejecting the statistical model $M_{II}$ not refute the hypothesis $H_0$?`,
      options: [
        { text: 'H0 corresponds to more than one process model, and another of them predicts a different pattern that may fit the data', correct: true, why: md`The rejection removes one statistical model. $H_0$ also covers $P_{0B}$, whose prediction $M_I$ was not tested.` },
        { text: 'It does refute H0: M II sits under a neutral process model, so rejecting it rejects neutrality', misconception: 'model-is-hypothesis', why: md`That treats $M_{II}$ as if it *were* $H_0$. It is the prediction of one neutral process model among several.` },
        { text: 'Because a rejection at the 5% level is wrong 5% of the time', misconception: 'p-is-prob-null', why: md`Even a rejection that is certainly correct leaves $H_0$ standing, for the reason in the last line. And 5% is the false-alarm rate when the null is true, not the chance that this rejection is wrong.` },
      ],
    },
    {
      kind: 'choice', phase: 'practice', id: 'trace-m-one', support: true,
      title: 'Your turn: another pattern',
      body: md`
Same diagram: $H_0$ "evolution is neutral", $H_1$ "selection matters". This time the data match $M_I$ well and clearly do not match $M_{II}$ or $M_{III}$.

Trace the arrows backwards from $M_I$ as in the worked example. Which reading is right?`,
      widget: c => ({ type: 'dag', params: { graph: c.graph, pos: c.pos, mode: 'view', showPaths: false, showVerdict: false } }),
      options: c => [
        { text: 'Within this map only a neutral process predicts M I, so the data favour H0, as long as no process model missing from the map predicts M I too', correct: true, why: md`Only $${c.procsI[0].replace(/^P(.*)$/, 'P_{$1}')}$ points into $M_I$, and it comes from $H_0$. The conclusion is only as good as the list of process models: a selection model nobody wrote down could predict $M_I$ as well.` },
        { text: 'The data refute H0, because they do not match the equilibrium neutral model', misconception: 'model-is-hypothesis', why: md`The equilibrium model $P_{0A}$ is one version of $H_0$. The non-equilibrium version $P_{0B}$ predicts exactly the pattern that was seen.` },
        { text: 'Nothing: a statistical model can never bear on a hypothesis', misconception: 'statistics-says-nothing', why: md`That goes too far. Here the pattern is predicted by process models of one hypothesis only, so within this map it does discriminate. The slack is a matter of degree and depends on the map.` },
      ],
      hints: [md`Find every arrow that points into $M_I$, then follow it up to the top row.`],
    },
    {
      kind: 'choice', phase: 'practice', id: 'reject-null-meaning',
      body: md`
A scientist believes "selection shapes this gene family". She runs a test whose null is "the allele frequencies follow the pattern predicted by a neutral model with a population at equilibrium", and gets a small p-value.

What has she shown?`,
      options: [
        { text: 'That one neutral statistical model fits poorly. Other neutral models, and her own hypothesis, have not been tested', correct: true, why: md`The test touched one statistical model. A neutral process with other assumptions (a changing population size, say) may fit well. Note also what was attacked: the null, not the model she believes. Knocking down a model nobody holds is weak support for the one you do hold.` },
        { text: 'That evolution of this gene family is not neutral, so selection is supported', misconception: 'model-is-hypothesis', why: md`Only one neutral *model* was rejected. The hypothesis "evolution is neutral" covers many models, and her selection model was never put at risk.` },
        { text: 'Nothing at all: a p-value carries no information', misconception: 'statistics-says-nothing', why: md`The p-value does say the data would be unusual under that one null model. The weak link is the step from that model to the hypothesis.` },
        { text: 'That the neutral model has a small probability of being true', misconception: 'p-is-prob-null', why: md`A p-value is the probability of data at least this extreme *if* the null model holds. It is not the probability of the null model.` },
      ],
      hints: [md`Ask which of the three levels the test touched: hypothesis, process model or statistical model.`],
    },
    {
      kind: 'numeric', phase: 'practice', id: 'black-swan-rate',
      title: 'Claims of degree',
      body: c => md`
The textbook picture of refutation is "all swans are white": one black swan settles it. Most scientific claims are claims of degree, such as "**${pct(c.pWhite)} of swans are white**".

Suppose that claim is exactly true and you look at ${c.nSwans} swans picked at random. What is the probability that you see at least one black swan?`,
      answer: c => ({ value: c.pAnyBlack, tol: 0.01 }),
      digits: 2,
      hints: [c => md`First find the probability that all ${c.nSwans} are white, then take the complement.`, c => md`All white: $${c.pWhite}^{${c.nSwans}} \approx ${fmt(c.pAllWhite, 3)}$.`],
      feedback: {
        right: c => md`$1 - ${c.pWhite}^{${c.nSwans}} \approx ${fmt(c.pAnyBlack, 2)}$. A black swan is the *expected* sight under this claim, so it refutes nothing. A claim about a rate cannot be settled by a counterexample. The job becomes **estimation**: how large is the rate, and how sure are you?`,
        wrong: c => md`The chance that all ${c.nSwans} are white is $${c.pWhite}^{${c.nSwans}} \approx ${fmt(c.pAllWhite, 3)}$. Subtract that from 1.`,
      },
    },
    {
      kind: 'choice', phase: 'transfer', id: 'neanderthal-models',
      title: 'A different field',
      body: md`
Genome comparisons show that living non-African people share more DNA with the Neanderthal genome than living African people do.

One process model explains this by interbreeding between Neanderthals and the ancestors of non-Africans. Another explains it by ancient population structure within Africa, with no interbreeding. Both predict the same excess of shared DNA.

A headline reads: "DNA sharing proves humans interbred with Neanderthals". What is the sound reading?`,
      options: [
        { text: 'The sharing pattern alone does not separate the two explanations. The models have to be compared on other predictions where they differ', correct: true, why: md`Two process models with one shared statistical prediction: the seeds again, in another field. Progress comes from finding data on which the models disagree and comparing them there, not from testing the shared pattern harder.` },
        { text: 'The headline is right: the pattern was predicted by the interbreeding model and it was observed', misconception: 'model-is-hypothesis', why: md`A confirmed prediction supports a model only against rivals that predict something else. Here the rival predicts the same pattern.` },
        { text: 'The headline is wrong: since two models fit, the data say nothing about human history', misconception: 'statistics-says-nothing', why: md`The pattern rules out every model that predicts no excess sharing. It narrows the field to these two, which is information.` },
        { text: 'A larger sample of genomes will settle it', misconception: 'slip', why: md`More genomes measure the shared pattern more precisely, and both models predict that pattern. Precision on a shared prediction cannot separate them.` },
      ],
      hints: [md`Which of the three levels is "excess shared DNA", and how many process models point to it?`],
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-hypothesis-model',
      title: 'From memory',
      body: md`Without looking back: name the three levels that lie between a scientific idea and a pattern in data, and explain why rejecting a statistical null does not refute a hypothesis.`,
      model: md`
A **hypothesis** is a claim in words. A **process model** makes it precise enough to simulate, and a **statistical model** is the pattern in data that a process model predicts.

One hypothesis corresponds to several process models, and different process models (even of rival hypotheses) can predict the same statistical model. So rejecting one statistical model leaves the hypothesis standing through its other models, and failing to reject it does not support the hypothesis either, because a rival may predict the same pattern.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: c => md`
- A statistical model is a **golem**: it runs its procedure faithfully and has no idea whether the procedure fits your question.
- **Hypotheses are not models.** One hypothesis maps to several process models, and different process models can predict the same statistical model. The two seed mechanisms both gave Binomial(${c.nSeeds}, ${fmt(c.pA, 2)}).
- So rejecting a null does not refute a hypothesis, and failing to reject does not support one.
- Most claims are about rates and sizes. They call for **estimation**, not refutation by a counterexample.

The rest of this track builds models instead of picking tests, with four tools: Bayesian data analysis, model comparison, multilevel models and causal diagrams. Next: Bayesian inference from scratch, as nothing more than counting.`,
    },
  ],
};
