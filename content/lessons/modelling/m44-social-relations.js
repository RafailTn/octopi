import { md, fmt } from '../../../app/runtime/md.js';

export default {
  id: 'm44-social-relations',
  title: 'The social relations model',
  track: 'modelling',
  minutes: 12,
  question: 'Household A gives a lot to B, and B gives a lot to A. Is that reciprocity between the two, or just two generous households?',
  summary: 'Split a matrix of exchanges between pairs into general giving, general receiving and pair-specific effects, and say what each variance and correlation means.',
  prereqs: ['m41-varying-slopes'],
  sources: [
    { book: 'sr', chapter: 14, section: '14.4' },
    { note: '14b - Adventures in Covariance - Instruments, Social Networks, and Gaussian Processes' },
  ],
  misconceptions: {
    'raw-corr-is-reciprocity': 'Reading the raw correlation between the two directions of a pair as reciprocity within pairs',
    'sd-is-correlation': 'Reading the size of a standard deviation of varying effects as a statement about their correlation',
  },

  setup({ E }) {
    const S = E.summary;
    const N = 10, alpha = Math.log(5);
    const names = Array.from({ length: N }, (_, i) => `H${i + 1}`);
    // Fixed standardised scores, so the sliders rescale and rotate the same underlying draws.
    const r0 = new E.RNG('m44-households');
    const zg = S.standardize(Array.from({ length: N }, () => r0.normal(0, 1)));
    const raw = Array.from({ length: N }, () => r0.normal(0, 1));
    const fit = E.fit.simpleRegression(zg, raw);
    const zr = S.standardize(fit.residuals);            // uncorrelated with zg in this sample
    const pairs = [];
    for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) pairs.push({ i, j, z1: r0.normal(0, 1), z2: r0.normal(0, 1), u1: r0.uniform(), u2: r0.uniform() });

    // Correlation between the two directions of log gift rate implied by the model:
    // cov(g_A + r_B + d_AB, g_B + r_A + d_BA) = 2 rho_gr sg sr + rho_d sd^2.
    const theory = p => (2 * p.rho_gr * p.sg * p.sr + p.rho_d * p.sd * p.sd) / (p.sg * p.sg + p.sr * p.sr + p.sd * p.sd || 1);
    const shares = p => { const t = p.sg * p.sg + p.sr * p.sr + p.sd * p.sd || 1; return { g: p.sg * p.sg / t, r: p.sr * p.sr / t, d: p.sd * p.sd / t }; };

    const sim = p => {
      const g = zg.map(z => p.sg * z);
      const r = zg.map((z, k) => p.sr * (p.rho_gr * z + Math.sqrt(1 - p.rho_gr ** 2) * zr[k]));
      const Y = Array.from({ length: N }, () => new Array(N).fill(NaN));
      const ab = [], ba = [];
      for (const q of pairs) {
        const d1 = p.sd * q.z1, d2 = p.sd * (p.rho_d * q.z1 + Math.sqrt(1 - p.rho_d ** 2) * q.z2);
        const l1 = Math.exp(alpha + g[q.i] + r[q.j] + d1), l2 = Math.exp(alpha + g[q.j] + r[q.i] + d2);
        const y1 = E.dist.poisson(l1).quantile(q.u1), y2 = E.dist.poisson(l2).quantile(q.u2);
        Y[q.i][q.j] = y1; Y[q.j][q.i] = y2;
        ab.push(Math.log1p(y1), Math.log1p(y2)); ba.push(Math.log1p(y2), Math.log1p(y1));                // both labellings, so the A/B labels cannot matter
      }
      const rowMean = Y.map(row => S.mean(row.filter(Number.isFinite)));
      const colMean = Y[0].map((_, j) => S.mean(Y.map(row => row[j]).filter(Number.isFinite)));
      const cor = S.sd(ab) > 0 ? S.cor(ab, ba) : 0;
      return { Y, cor, rowMean, colMean, rowSd: S.sd(rowMean), colSd: S.sd(colMean), theory: theory(p), shares: shares(p) };
    };

    const zero = { sg: 0, sr: 0, rho_gr: 0, sd: 0, rho_d: 0 };
    const onlyGive = sim({ ...zero, sg: 1 });
    const onlyRecv = sim({ ...zero, sr: 1 });
    const onlyDyad = sim({ ...zero, sd: 1, rho_d: 0.9 });
    const start = { sg: 0.5, sr: 0.5, rho_gr: 0, sd: 0.5, rho_d: 0 };
    const fakeSol = { sg: 1, sr: 1, rho_gr: 0.9, sd: 0.1, rho_d: 0 };
    const fake = sim(fakeSol);
    const dyadSol = { sg: 0, sr: 0, rho_gr: 0, sd: 1.2, rho_d: 0.9 };

    // Illustrative values pointing the way the book's fit points: giving and receiving negatively
    // correlated, strong reciprocity inside dyads, most variation at the dyad level.
    const book = { sg: 0.8, sr: 0.4, rho_gr: -0.4, sd: 1.1, rho_d: 0.88 };
    const bookTheory = theory(book), bookShares = shares(book);
    const parts = p => ({ hh: 2 * p.rho_gr * p.sg * p.sr, dy: p.rho_d * p.sd * p.sd, den: p.sg * p.sg + p.sr * p.sr + p.sd * p.sd });
    const bookParts = parts(book);
    // Practice: active households (giving and receiving go together), no reciprocity inside dyads.
    const act = { sg: 1, sr: 0.5, rho_gr: 0.8, sd: 0.5, rho_d: 0 }, actParts = parts(act), actTheory = theory(act);
    // Check the formula by brute force: many households, log rates only.
    const rb = new E.RNG('m44-check'), M = 150, gg = [], rr = [];
    for (let k = 0; k < M; k++) { const a = rb.normal(0, 1), b = rb.normal(0, 1); gg.push(book.sg * a); rr.push(book.sr * (book.rho_gr * a + Math.sqrt(1 - book.rho_gr ** 2) * b)); }
    const la = [], lb = [];
    for (let i = 0; i < M; i++) for (let j = i + 1; j < M; j++) {
      const a = rb.normal(0, 1), b = rb.normal(0, 1);
      const x = gg[i] + rr[j] + book.sd * a, y = gg[j] + rr[i] + book.sd * (book.rho_d * a + Math.sqrt(1 - book.rho_d ** 2) * b);
      la.push(x, y); lb.push(y, x);
    }
    const bookSim = S.cor(la, lb);

    return { N, names, nDyads: pairs.length, alpha, base: Math.exp(alpha), sim, theory, zero, start, onlyGive, onlyRecv, onlyDyad, fakeSol, fake, dyadSol, dyadSim: sim(dyadSol), startSim: sim(start), book, bookTheory, bookShares, bookSim, nCheck: la.length / 2, bookParts, act, actParts, actTheory };
  },

  claims: [
    c => c.nDyads === 45,
    c => Math.abs(c.base - 5) < 1e-9,
    c => c.onlyGive.rowSd > 3 * c.onlyGive.colSd,             // giving effects show up as row stripes
    c => c.onlyRecv.colSd > 3 * c.onlyRecv.rowSd,             // receiving effects as column stripes
    c => c.onlyDyad.cor > 0.6 && c.onlyDyad.theory === 0.9,
    c => c.fake.cor > 0.5 && c.fakeSol.rho_d === 0 && c.fake.theory > 0.5,   // correlation between directions without any reciprocity
    c => !(c.startSim.cor > 0.5),                             // the interact step starts unsolved
    c => c.dyadSim.cor > 0.6 && c.dyadSim.shares.d === 1,
    c => !(c.startSim.shares.d >= 0.8),
    c => Math.abs(c.bookTheory - 0.402) < 0.001,
    c => Math.abs(c.bookParts.hh - -0.256) < 1e-9 && Math.abs(c.bookParts.dy - 1.0648) < 1e-9 && Math.abs(c.bookParts.den - 2.01) < 1e-9,
    c => Math.abs(c.actParts.hh - 0.8) < 1e-9 && c.actParts.dy === 0 && Math.abs(c.actParts.den - 1.5) < 1e-9 && Math.abs(c.actTheory - 0.8 / 1.5) < 1e-9,
    c => Math.abs(c.bookSim - c.bookTheory) < 0.06,           // brute-force check of the formula
    c => c.bookTheory < c.book.rho_d / 2,
    c => c.bookShares.d > 0.5 && c.bookShares.d > c.bookShares.g && c.bookShares.g > c.bookShares.r,
  ],

  steps: [
    {
      kind: 'read', phase: 'hook',
      title: 'Who gives to whom',
      body: c => md`
In a village, every pair of households can exchange gifts in both directions. A pair is called a **dyad**. For each dyad you have two counts: gifts from A to B, and gifts from B to A.

The question is about **reciprocity**: when A gives a lot to B, does B give a lot back?

The obvious check is to correlate the two directions across dyads. That number mixes two different things:

- some households give (or receive) a lot **with everyone**;
- some **specific pairs** exchange unusually much with each other.

The book fits a model that separates them to gift records from households in a Nicaraguan community. That table is not shipped with the course, so everything on screen here is **simulated**: ${c.N} households, ${c.nDyads} dyads.`,
    },
    {
      kind: 'predict', phase: 'hook',
      title: 'What generosity looks like',
      body: md`
The gift counts go in a matrix: **row = the household that gives, column = the household that receives**.

Suppose the only thing going on is that some households are generous to everyone and others are not. There are no differences in receiving and nothing special about any pair.

What will the matrix look like?`,
      options: [
        { text: 'Horizontal stripes: some rows are high all the way across', correct: true, why: md`A generous household gives a lot to every partner, and its gifts all sit in its row.` },
        { text: 'Vertical stripes: some columns are high all the way down', why: md`A column collects what one household *receives*. That is the pattern of a household everyone gives to.` },
        { text: 'A mirror image across the diagonal', why: md`Symmetry means the count from A to B resembles the count from B to A. Generosity alone does not do that: a generous A gives much to B, but B need not give much back.` },
      ],
      reveal: c => md`
In the simulated village with only giving differences switched on, the average number of gifts given per partner ranges from ${fmt(Math.min(...c.onlyGive.rowMean), 1)} to ${fmt(Math.max(...c.onlyGive.rowMean), 1)} across households, while the average received per partner stays between ${fmt(Math.min(...c.onlyGive.colMean), 1)} and ${fmt(Math.max(...c.onlyGive.colMean), 1)}. Next you will build such villages yourself.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'Build a village',
      body: c => md`
A simulated village. Each cell is a gift count, giver in the row, receiver in the column. With every slider at zero, every cell is a Poisson count around ${fmt(c.base, 0)}.

Three kinds of difference can be switched on: households that **give** more or less in general, households that **receive** more or less in general, and **dyad** effects that belong to one direction of one pair. Two correlations say whether big givers are also big receivers, and whether the two directions of a pair go together.

Try each slider on its own first, then reach the goal.`,
      widget: c => ({
        type: 'heat',
        params: {
          rows: c.names, cols: c.names, clip: [0, 25], cellText: true, digits: 0,
          controls: [
            { id: 'sg', label: 'σ_g: spread of giving', min: 0, max: 1.5, step: 0.1, value: c.start.sg },
            { id: 'sr', label: 'σ_r: spread of receiving', min: 0, max: 1.5, step: 0.1, value: c.start.sr },
            { id: 'rho_gr', label: 'ρ_gr: giving with receiving', min: -0.9, max: 0.9, step: 0.1, value: c.start.rho_gr },
            { id: 'sd', label: 'σ_d: spread of dyad effects', min: 0, max: 1.5, step: 0.1, value: c.start.sd },
            { id: 'rho_d', label: 'ρ_d: the two directions of a pair', min: -0.9, max: 0.9, step: 0.1, value: c.start.rho_d },
          ],
          values: s => c.sim(s).Y,
          out: s => { const r = c.sim(s); return { cor: r.cor, theory: r.theory, shareD: r.shares.d, shareG: r.shares.g, shareR: r.shares.r }; },
        },
      }),
      live: (c, w) => md`
Share of the variance in log gift rate: giving **${fmt(100 * w.shareG, 0)}%**, receiving **${fmt(100 * w.shareR, 0)}%**, dyad **${fmt(100 * w.shareD, 0)}%**.

Correlation between the two directions in this matrix, computed on log(1 + count): **${fmt(w.cor, 2)}**. Colours stop at 25 gifts.`,
      goal: 'Make a village with no stripes whose matrix is close to a mirror image across the diagonal: at least 80% of the variance at the dyad level and a correlation between directions above 0.6.',
      done: (c, w) => w.shareD >= 0.8 && w.cor > 0.6,
      solution: c => c.dyadSol,
      feedback: { right: md`With only dyad effects and a high correlation between the two directions of a pair, a large count from A to B comes with a large count from B to A, so the matrix is nearly symmetric. Rows and columns have no pattern of their own: nobody is generous or popular in general, only particular relationships are strong.` },
    },
    {
      kind: 'read', phase: 'name',
      title: 'The social relations model',
      body: c => md`
The **social relations model** for the expected number of gifts from A to B, on the log scale:

$$\log \lambda_{AB} = \alpha + \qa{g_A} + \qb{r_B} + \qc{d_{AB}}$$

- $\qa{g_A}$: the [[a:generalised giving]] effect of household A, the same towards every partner. Row stripes.
- $\qb{r_B}$: the [[b:generalised receiving]] effect of household B, the same from every partner. Column stripes.
- $\qc{d_{AB}}$: the [[c:dyad effect]], what is special about A giving to B beyond those two.

Gifts from B to A get the mirror image, $\alpha + g_B + r_A + d_{BA}$. Each household's pair $(g, r)$ is pooled with a two-dimensional normal prior, as intercepts and slopes were: standard deviations $\sigma_g$, $\sigma_r$ and a correlation $\rho_{gr}$. Each dyad's pair $(d_{AB}, d_{BA})$ has one standard deviation $\sigma_d$ and a correlation $\rho_d$. **$\rho_d$ is the reciprocity.**

The bars show how the variance of the log gift rate, $\sigma_g^2 + \sigma_r^2 + \sigma_d^2$, splits for illustrative values pointing the way the book's fit points: most variation sits in dyads.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          height: 250,
          view: () => ({
            x: [-0.6, 2.6], y: [0, 1], yLabel: 'share of variance in log gift rate', xCats: ['giving', 'receiving', 'dyad'],
            bars: [
              { xs: [0], hs: [c.bookShares.g], width: 0.6, color: 0 },
              { xs: [1], hs: [c.bookShares.r], width: 0.6, color: 1 },
              { xs: [2], hs: [c.bookShares.d], width: 0.6, color: 2 },
            ],
            texts: [c.bookShares.g, c.bookShares.r, c.bookShares.d].map((v, i) => ({ x: i, y: v, text: `${Math.round(100 * v)}%`, dy: -8, anchor: 'middle' })),
          }),
        },
      }),
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example: what the raw correlation is made of',
      body: c => md`
Take illustrative values in the direction of the book's fit: $\sigma_g = ${c.book.sg}$, $\sigma_r = ${c.book.sr}$, $\rho_{gr} = ${c.book.rho_gr}$ (big givers tend to receive less), $\sigma_d = ${c.book.sd}$, $\rho_d = ${c.book.rho_d}$ (strong reciprocity). What is the correlation between the two directions of log gift rate, $\alpha + g_A + r_B + d_{AB}$ and $\alpha + g_B + r_A + d_{BA}$?`,
      lines: [
        c => md`The two directions share nothing except through correlations. Household A contributes $g_A$ to one direction and $r_A$ to the other, with covariance $\rho_{gr}\sigma_g\sigma_r$. Household B does the same. Together: $2\rho_{gr}\sigma_g\sigma_r = 2(${c.book.rho_gr})(${c.book.sg})(${c.book.sr}) = ${fmt(c.bookParts.hh, 3)}$.`,
        c => md`The dyad contributes $d_{AB}$ to one direction and $d_{BA}$ to the other, with covariance $\rho_d\sigma_d^2 = ${c.book.rho_d} \times ${c.book.sd}^2 = ${fmt(c.bookParts.dy, 3)}$.`,
        c => md`Each direction has variance $\sigma_g^2 + \sigma_r^2 + \sigma_d^2 = ${fmt(c.bookParts.den, 2)}$.`,
        c => md`Correlation $= \dfrac{2\rho_{gr}\sigma_g\sigma_r + \rho_d\sigma_d^2}{\sigma_g^2 + \sigma_r^2 + \sigma_d^2} = \dfrac{${fmt(c.bookParts.hh, 3)} + ${fmt(c.bookParts.dy, 3)}}{${fmt(c.bookParts.den, 2)}} \approx ${fmt(c.bookTheory, 2)}$.`,
      ],
      ask: c => md`Reciprocity is $\rho_d = ${c.book.rho_d}$, yet the raw correlation is about ${fmt(c.bookTheory, 2)}. Why is it so much lower?`,
      options: [
        { text: 'The household term is negative here, and household variance adds to the denominator without adding reciprocity', correct: true, why: md`The raw correlation mixes a household part and a dyad part. Big givers who receive little pull the two directions apart, and $\sigma_g^2 + \sigma_r^2$ dilutes the dyad term. Only with no household effects at all would the raw correlation equal $\rho_d$.` },
        { text: 'Gift counts are noisy, so any correlation computed from them is too low', misconception: 'slip', why: md`Poisson noise would lower a correlation between counts further, but this calculation is for the log rates themselves, before any counting noise.` },
        { text: 'The raw correlation is the better measure, so the pairs must reciprocate less than ρ_d says', misconception: 'raw-corr-is-reciprocity', why: md`$\rho_d$ is defined on what is specific to the pair. The raw correlation also contains what the two households do with everyone, which is not reciprocity.` },
      ],
    },
    {
      kind: 'numeric', phase: 'practice', id: 'direction-correlation', support: true,
      body: c => md`
In a social relations model, the correlation between the two directions of log gift rate in a dyad is

$$\frac{2\rho_{gr}\sigma_g\sigma_r + \rho_d\sigma_d^2}{\sigma_g^2 + \sigma_r^2 + \sigma_d^2}$$

A village has $\sigma_g = ${c.act.sg}$, $\sigma_r = ${c.act.sr}$, $\rho_{gr} = ${c.act.rho_gr}$ (big givers are also big receivers), $\sigma_d = ${c.act.sd}$ and **no reciprocity inside dyads**, $\rho_d = ${c.act.rho_d}$.

What is the correlation between the two directions?`,
      answer: c => ({ value: c.actTheory, tol: 0.012 }),
      digits: 2,
      hints: [c => md`Numerator: $2 \times ${c.act.rho_gr} \times ${c.act.sg} \times ${c.act.sr} + 0$.`, c => md`Denominator: $${c.act.sg}^2 + ${c.act.sr}^2 + ${c.act.sd}^2 = ${fmt(c.actParts.den, 2)}$.`],
      feedback: {
        right: c => md`$${fmt(c.actParts.hh, 2)} / ${fmt(c.actParts.den, 2)} \approx ${fmt(c.actTheory, 2)}$. The two directions correlate clearly although no pair reciprocates beyond what its households do in general.`,
        wrong: c => md`Numerator $2(${c.act.rho_gr})(${c.act.sg})(${c.act.sr}) + 0 = ${fmt(c.actParts.hh, 2)}$, denominator ${fmt(c.actParts.den, 2)}, ratio ${fmt(c.actTheory, 2)}.`,
      },
    },
    {
      kind: 'interact', phase: 'practice', id: 'fake-reciprocity',
      title: 'Reciprocity that is not there',
      body: md`
A simulated village of gift counts. Row = giver, column = receiver, and the model is $\log \lambda_{AB} = \alpha + g_A + r_B + d_{AB}$, with $\rho_{gr}$ the correlation between a household's giving and receiving effects and $\rho_d$ the correlation between the two dyad effects of a pair.

Keep **$\rho_d$ at exactly 0**, so that no pair reciprocates beyond what the households do in general. Now make the two directions correlate **above 0.5** anyway.`,
      widget: c => ({
        type: 'heat',
        params: {
          rows: c.names, cols: c.names, clip: [0, 25], cellText: true, digits: 0,
          controls: [
            { id: 'sg', label: 'σ_g: spread of giving', min: 0, max: 1.5, step: 0.1, value: c.start.sg },
            { id: 'sr', label: 'σ_r: spread of receiving', min: 0, max: 1.5, step: 0.1, value: c.start.sr },
            { id: 'rho_gr', label: 'ρ_gr: giving with receiving', min: -0.9, max: 0.9, step: 0.1, value: c.start.rho_gr },
            { id: 'sd', label: 'σ_d: spread of dyad effects', min: 0, max: 1.5, step: 0.1, value: c.start.sd },
            { id: 'rho_d', label: 'ρ_d: reciprocity within dyads', min: -0.9, max: 0.9, step: 0.1, value: c.start.rho_d },
          ],
          values: s => c.sim(s).Y,
          out: s => { const r = c.sim(s); return { cor: r.cor, theory: r.theory }; },
        },
      }),
      live: (c, w) => md`Correlation between the two directions in this matrix, computed on log(1 + count): **${fmt(w.cor, 2)}**. Implied by the sliders for log rates: ${fmt(w.theory, 2)}.`,
      check: (c, w) => (Math.abs(w.rho_d) > 1e-9 ? { ok: false, msg: md`Leave $\rho_d$ at 0. The point is to get the correlation without it.` } : w.cor > 0.5 ? true : { ok: false, msg: md`The correlation between directions is ${fmt(w.cor, 2)}. Think about a household that both gives a lot and receives a lot: what does it do to both counts in every one of its dyads?` }),
      solution: c => c.fakeSol,
      hints: [md`If households that give a lot also receive a lot, then in a dyad containing such a household both counts are high.`, md`Raise $\rho_{gr}$, raise $\sigma_g$ and $\sigma_r$, and shrink $\sigma_d$ so that dyad noise does not drown the pattern.`],
      feedback: {
        right: (c, w) => md`
The directions correlate at ${fmt(w.cor, 2)} with zero dyad-level reciprocity. Households that are active in general, giving and receiving, lift both counts in all their dyads.

One term of the correlation belongs to households, one to dyads. The raw correlation cannot tell them apart. The model can, because each household appears in many dyads.`,
        wrong: md`Not yet.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'column-stripes',
      body: c => md`
A simulated matrix of gift counts between ${c.N} households, giver in the row and receiver in the column. The average count per partner ranges from ${fmt(Math.min(...c.onlyRecv.colMean), 1)} to ${fmt(Math.max(...c.onlyRecv.colMean), 1)} across **columns**, but only from ${fmt(Math.min(...c.onlyRecv.rowMean), 1)} to ${fmt(Math.max(...c.onlyRecv.rowMean), 1)} across **rows**.

In the model $\log \lambda_{AB} = \alpha + g_A + r_B + d_{AB}$, which standard deviation is large?`,
      options: [
        { text: 'σ_r: households differ in how much they receive from everyone', correct: true, why: md`A column holds everything one household receives. Columns that differ a lot while rows do not are the mark of generalised receiving effects.` },
        { text: 'σ_g: households differ in how much they give to everyone', misconception: 'slip', why: md`Giving effects sit in rows: a generous household's gifts fill its row. Here the rows barely differ.` },
        { text: 'σ_d: particular pairs exchange a lot', why: md`Dyad effects belong to single cells. They would scatter high and low cells over the matrix without lining them up in columns.` },
      ],
      hints: [md`Which household does a column describe: the one that gives or the one that receives?`],
    },
    {
      kind: 'choice', phase: 'practice', id: 'sigma-d-reading',
      body: md`
A social relations model, $\log \lambda_{AB} = \alpha + g_A + r_B + d_{AB}$, is fitted to gift counts and reports a posterior for $\sigma_d$ (the standard deviation of dyad effects) that sits clearly above those for $\sigma_g$ and $\sigma_r$ (giving and receiving effects).

Which reading is right?`,
      options: [
        { text: 'More of the variation in gift rates lies in particular relationships than in how generous or popular households are in general', correct: true, why: md`Each $\sigma$ is the spread of one kind of effect on the log rate. A large $\sigma_d$ means that knowing the two households tells you less about their exchange than knowing the pair.` },
        { text: 'Reciprocity is strong', misconception: 'sd-is-correlation', why: md`Reciprocity is $\rho_d$, the correlation between the two dyad effects of a pair. $\sigma_d$ is how large dyad effects are, whatever their correlation.` },
        { text: 'Households give more than they receive', misconception: 'slip', why: md`Every gift given is a gift received, so the totals are equal. The $\sigma$ values describe spread across households or dyads, not totals.` },
      ],
      hints: [md`A standard deviation of varying effects measures how much units of that kind differ from each other.`],
    },
    {
      kind: 'choice', phase: 'transfer', id: 'office-messages',
      title: 'Messages in an office',
      body: md`
An office logs how many messages each person sends to each colleague in a month. Across all pairs, the number A sends to B and the number B sends to A have a correlation of 0.7.

The manager concludes: "people here answer in kind: write to someone a lot and they write back a lot". What is the sound reading?`,
      options: [
        { text: 'Not yet shown: a few people who both send and receive a lot with everyone would produce the same correlation', correct: true, why: md`Team leads, for instance, write to everyone and hear from everyone. Every pair containing one has two high counts. To see whether particular pairs answer each other beyond that, the general sending and receiving of each person has to be modelled and removed first, which is what the social relations model does.` },
        { text: 'Correct: 0.7 is the strength of reciprocity between pairs', misconception: 'raw-corr-is-reciprocity', why: md`The raw correlation contains a person-level part (active people are active in both directions) and a pair-level part. Only the second is reciprocity.` },
        { text: 'Wrong: counts in two directions cannot be compared, because sender and receiver are different roles', why: md`They can be compared. The problem is what the comparison mixes together, not that it is made.` },
        { text: 'Correct, provided the correlation is statistically significant', misconception: 'sig-means-important', why: md`A significance test would say the correlation is unlikely to be zero. It would not say where the correlation comes from.` },
      ],
      hints: [md`Think of one person who is in every conversation. What do the two counts look like in each of their pairs?`],
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-social-relations',
      title: 'From memory',
      body: md`Without looking back: write the social relations model for the log rate from A to B, say what each term is, and explain why the raw correlation between the two directions is not a measure of reciprocity.`,
      model: md`
$\log \lambda_{AB} = \alpha + g_A + r_B + d_{AB}$: an average, the giver's general tendency to give, the receiver's general tendency to receive, and a dyad effect specific to this direction of this pair. Households' $(g, r)$ pairs and dyads' $(d_{AB}, d_{BA})$ pairs each get a joint prior with a correlation.

Reciprocity is $\rho_d$, the correlation between the two dyad effects of a pair. The raw correlation between directions also contains a household part: if big givers are also big receivers (or the opposite), both directions move together (or apart) in every dyad they belong to. It can be high with no reciprocity or modest with strong reciprocity.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: md`
- Data on pairs have structure at two levels: the **units** (households) and the **dyads** (pairs of households).
- $g$ and $r$ are a household's general tendency to give and to receive. They show as row and column stripes in the matrix. $\sigma_g$, $\sigma_r$ say how much households differ, and $\rho_{gr}$ whether big givers are also big receivers.
- $d$ is what is special about one direction of one pair. $\sigma_d$ says how much relationships differ, and $\rho_d$ is reciprocity: the mirror symmetry of the matrix after the stripes are removed.
- The raw correlation between the two directions mixes $\rho_{gr}$ and $\rho_d$. It can be high with no reciprocity, or modest with strong reciprocity.
- The model has limits: it ignores transitivity (friends of friends), and this lesson only simulated from it. Fitting it needs MCMC.

Next: units that are not unordered categories, but have distances between them.`,
    },
  ],
};
