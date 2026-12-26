import { md, fmt, pct } from '../../../app/runtime/md.js';

const CODE = `g = pm.Normal("g", 0, 1, shape=4)
cA, RhoA, sigA = pm.LKJCholeskyCov("chol_actor", n=4, eta=2.0,
    sd_dist=pm.Exponential.dist(1.0, shape=4), compute_corr=True)
cB, RhoB, sigB = pm.LKJCholeskyCov("chol_block", n=4, eta=2.0,
    sd_dist=pm.Exponential.dist(1.0, shape=4), compute_corr=True)
zA = pm.Normal("z_actor", 0, 1, shape=(7, 4))
zB = pm.Normal("z_block", 0, 1, shape=(6, 4))
alpha = pm.Deterministic("alpha", pm.math.dot(zA, cA.T))
beta = pm.Deterministic("beta", pm.math.dot(zB, cB.T))
p = pm.math.invlogit(g[tid] + alpha[actor, tid] + beta[block, tid])
pm.Bernoulli("L", p, observed=y)`;

export default {
  id: 'm47-cross-classified-slopes',
  title: 'Cross-classified varying slopes',
  track: 'modelling',
  minutes: 14,
  question: 'Chimpanzees are tested in several sessions, and each chimpanzee responds to four conditions. How do you let both the animals and the sessions have their own responses to every condition?',
  summary: 'Build a model with two cluster types that each carry correlated varying slopes, read the two estimated correlation matrices, and judge whether the extra structure earns its keep against a varying-intercepts model.',
  prereqs: ['m41-varying-slopes', 'm38-partial-pooling', 'm39-funnel', 'm31-logistic'],
  sources: [
    { book: 'sr', chapter: 14, section: '14.2' },
    { note: '14a - Adventures in Covariance - Varying Slopes' },
  ],
  misconceptions: {
    'small-sd-is-zero': 'Reading a small estimated spread between clusters as proof that the clusters are identical',
    'zero-corr-independent': 'Reading an estimated correlation near zero as evidence that two effects are independent',
    'one-matrix-fits-all': 'Giving two different cluster types one shared covariance matrix of effects',
    'weaker-wins-means-useless': 'Concluding that a more elaborate model is useless because a simpler one has a slightly lower WAIC',
  },
  data: { d: 'rethinking/chimpanzees', post: 'precomputed/m47-cross-classified-slopes' },

  setup({ data, E }) {
    const S = E.summary, lg = E.special.logistic, P = data.post, D = P.draws, rows = data.d;
    const nA = 7, nB = 6, K = 4, nD = D.g.length;
    const tl = ['T1', 'T2', 'T3', 'T4'];

    // Raw proportion of left-lever pulls for each actor and treatment (treatment = prosoc_left + 2 * condition).
    const cnt = Array.from({ length: nA }, () => new Array(K).fill(0)), pul = Array.from({ length: nA }, () => new Array(K).fill(0));
    rows.forEach(r => { const a = r.actor - 1, t = r.prosoc_left + 2 * r.condition; cnt[a][t]++; pul[a][t] += r.pulled_left; });
    const prop = pul.map((row, a) => row.map((v, t) => v / cnt[a][t]));
    const col = t => prop.map(r => r[t]);
    const pairs = [];
    for (let i = 0; i < K; i++) for (let j = i + 1; j < K; j++) pairs.push({ i, j, r: S.cor(col(i), col(j)) });
    const weak = pairs[S.argmin(pairs.map(p => p.r))], strong = pairs[S.argmax(pairs.map(p => p.r))];
    const corOf = (x, y) => (x === y ? 1 : pairs.find(p => (p.i === x && p.j === y) || (p.i === y && p.j === x)).r);
    const allLeft = prop[1].every(v => v === 1);

    // Posterior summaries.
    const sm = P.summary, ex = P.extra;
    const RA = sm.Rho_actor.mean, RB = sm.Rho_block.mean;
    const offMax = R => Math.max(...R.flatMap((row, i) => row.map((v, j) => (i === j ? 0 : Math.abs(v)))));
    const offMin = R => Math.min(...R.flatMap((row, i) => row.map((v, j) => (i === j ? 9 : v))));
    const sdPI = (name, t) => S.pi(D[name].map(r => r[t]), 0.89);
    const sdA = [0, 1, 2, 3].map(t => ({ mean: sm.sigma_actor.mean[t], pi: sdPI('sigma_actor', t) }));
    const sdB = [0, 1, 2, 3].map(t => ({ mean: sm.sigma_block.mean[t], pi: sdPI('sigma_block', t) }));
    const avgOff = R => { let t = 0; for (let i = 0; i < K; i++) for (let j = i + 1; j < K; j++) t += R[i][j]; return t / 6; };
    const rhoActorPI = S.pi(D.Rho_actor.map(avgOff), 0.89), rhoBlockPI = S.pi(D.Rho_block.map(avgOff), 0.89);

    // Worked example: actor 7, treatment T2, block 3, plugging in posterior means (a simplification).
    const exa = { a: 6, t: 1, b: 2 };
    const eg = sm.g.mean[exa.t], ealpha = sm.alpha.mean[exa.a][exa.t], ebeta = sm.beta.mean[exa.b][exa.t];
    const eLogit = eg + ealpha + ebeta, eP = lg(eLogit), ePnoBlock = lg(eg + ealpha);

    const nominal = (a, b, k) => k + (a + b) * k + 2 * k + 2 * (k * (k - 1)) / 2;
    const nom = nominal(nA, nB, K), nomTr = nominal(9, 12, 3);

    // Model comparison from the PyMC fits: WAIC, effective parameters and the standard error of the difference.
    const wS = ex.waic.slopes, wI = ex.waic.icpt, dW = wS - wI, dSE = ex.dwaic_se;

    return {
      tl, prop, cnt, pairs, weak, strong, corOf, allLeft, RA, RB, offMax, offMin, sdA, sdB, rhoActorPI, rhoBlockPI,
      exa, eg, ealpha, ebeta, eLogit, eP, ePnoBlock, nom, nomTr, nominal, wS, wI, dW, dSE, pS: ex.pwaic.slopes, pI: ex.pwaic.icpt,
      div: ex.divergences.slopes, rhat: P.rhat_max, nTrials: rows.length, nA, nB, K,
    };
  },

  claims: [
    c => c.nTrials === 504 && c.cnt.every(r => r.every(n => n === 18)),                 // 18 trials per actor and treatment
    c => c.allLeft,                                                                    // actor 2 pulled left on every trial
    c => c.pairs.every(p => p.r > 0.5),                                                // raw proportions correlate positively for every pair
    c => !(c.weak.i === 2 && c.weak.j === 3),                                          // the explore widget's start state (T3, T4) is not the goal
    c => c.RA.every((row, i) => row.every((v, j) => i === j || v > 0.3)),             // actor effects positively correlated
    c => c.offMax(c.RB) < 0.15,                                                        // block effects: no visible correlation
    c => c.sdA.every((s, t) => s.mean > 2 * c.sdB[t].mean),                           // actors vary much more than blocks
    c => c.rhoActorPI[0] > 0 && c.rhoBlockPI[0] < 0 && c.rhoBlockPI[1] > 0,           // actor interval excludes 0; block interval straddles it
    c => c.nom === 76 && c.nomTr === 78,
    c => c.wS > c.wI && c.dW / c.dSE > 0.5 && c.dW / c.dSE < 3,                       // simpler model slightly ahead, not decisively
    c => Math.abs(c.pS - 27) < 2,                                                      // the notes report roughly 27 effective parameters
    c => c.pS < c.nom / 2 && c.pS > c.pI,
    c => Math.abs(c.ebeta) < 0.3 && c.eP > 0 && c.eP < 1 && Math.abs(c.eP - c.ePnoBlock) < 0.05,
    c => c.div === 0 && c.rhat < 1.02,
  ],

  steps: [
    {
      kind: 'read', phase: 'hook',
      title: 'Seven chimpanzees, six sessions, four conditions',
      body: c => md`
In the chimpanzee experiment, an animal sits at a table with two levers. Pulling one gives food to the animal only, pulling the other also gives food to a partner's side. On each of ${c.nTrials} trials you record whether the **left** lever was pulled.

Each trial is one of four **treatments**: the prosocial option is on the right or the left, and a partner is absent or present.

- **T1:** prosocial on the right, no partner. **T2:** prosocial on the left, no partner.
- **T3:** prosocial on the right, partner. **T4:** prosocial on the left, partner.

Every trial belongs to one of ${c.nA} **actors** (animals) and one of ${c.nB} **blocks** (testing sessions). The design is **cross-classified**: every actor appears in every block, so neither cluster type sits inside the other. Each actor-by-treatment cell has ${c.cnt[0][0]} trials.

An earlier lesson gave actors their own intercepts. Now each actor, and each block, gets its own response to **each** of the four treatments.`,
    },
    {
      kind: 'predict', phase: 'hook',
      title: 'Do an actor\'s treatments move together?',
      body: md`
For each actor you can compute the share of trials on which the left lever was pulled, separately in each treatment. Across the seven actors, you now have four columns of shares.

If you compare two of these columns across actors, what do you expect?`,
      options: [
        { text: 'Positively related: an animal that pulls left often in one treatment tends to do so in the others', correct: true, why: md`A lever preference belongs to the animal, not to the treatment. It lifts all four of its shares together.` },
        { text: 'Unrelated: each treatment is a separate experiment', why: md`The same animals take part in every treatment. Anything stable about an animal, such as a side preference, appears in all four columns.` },
        { text: 'Negatively related: pulling left more in one treatment forces fewer left pulls in the others', why: md`Nothing forces a trade-off between treatments, and the trials are separate. A shared animal-level tendency pushes the other way.` },
      ],
      reveal: md`Next you can check this in the raw shares, and then see how a model captures it.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'Compare two treatments across actors',
      body: c => md`
Each point is one actor. Its position is the share of left-lever pulls in the treatment on the horizontal axis and in the treatment on the vertical axis. The dashed line marks equal shares. Actor 2 is the point at the top right: that animal pulled the left lever on **every** trial.

The **correlation** of the seven points is read out under the plot. Compare the pairs of treatments.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          controls: [
            { id: 'x', label: 'horizontal treatment', options: c.tl, value: 'T3' },
            { id: 'y', label: 'vertical treatment', options: c.tl, value: 'T4' },
          ],
          xLabel: 'share of left pulls, horizontal treatment', yLabel: 'share of left pulls, vertical treatment',
          view: s => {
            const x = c.tl.indexOf(s.x), y = c.tl.indexOf(s.y), xs = c.prop.map(r => r[x]), ys = c.prop.map(r => r[y]);
            return {
              x: [0, 1.05], y: [0, 1.05],
              curves: [{ fn: v => v, dash: true, color: 'var(--muted)' }],
              points: [{ xs, ys, color: 0, r: 5, label: 'one actor' }],
              texts: xs.map((v, i) => ({ x: v, y: ys[i], text: `${i + 1}`, dx: 8, dy: -8 })),
              readout: md`Correlation across the seven actors, ${s.x} against ${s.y}: **${fmt(c.corOf(x, y), 2)}**.`,
              out: { x, y },
            };
          },
        },
      }),
      goal: 'Find the pair of different treatments whose shares are the least correlated across actors.',
      done: (c, w) => (w.x === c.weak.i && w.y === c.weak.j) || (w.x === c.weak.j && w.y === c.weak.i),
      solution: c => ({ x: c.tl[c.weak.i], y: c.tl[c.weak.j] }),
      feedback: {
        right: c => md`${c.tl[c.weak.i]} against ${c.tl[c.weak.j]} has the lowest correlation, **${fmt(c.weak.r, 2)}**, and the highest is **${fmt(c.strong.r, 2)}**. Every pair is positive, as predicted: a lot of what separates the actors is shared by all four treatments.

This is a statement about raw shares with 18 trials per cell. A model has to separate the animal's general tendency from its response to each treatment, and learn how the two are tied together.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'Two populations of four effects',
      body: c => md`
The **cross-classified varying-slopes model** gives each treatment a population average and lets actors and blocks deviate from it:

$$\text{logit}(p_i) = \qa{\gamma_{t[i]}} + \qb{\alpha_{\text{actor}[i],\,t[i]}} + \qc{\beta_{\text{block}[i],\,t[i]}}$$

- [[a:$\gamma_t$]]: the average log-odds of a left pull in treatment $t$ (4 numbers).
- [[b:$\alpha_{j,t}$]]: how actor $j$ departs from that average in treatment $t$ (${c.nA} actors × 4).
- [[c:$\beta_{k,t}$]]: how block $k$ departs from it in treatment $t$ (${c.nB} blocks × 4).

Each cluster type has its **own** four-dimensional population, with no mean (the averages are already in $\gamma$):

$$\alpha_{j} \sim \text{MVNormal}(0, S_{\text{actor}}), \qquad \beta_{k} \sim \text{MVNormal}(0, S_{\text{block}})$$

Each $S$ is made of four standard deviations (prior Exponential(1)) and a $4 \times 4$ correlation matrix (prior LKJ with $\eta = 2$, as in the varying-slopes lesson; the book's centred code uses $\eta = 4$, a slightly stronger pull towards no correlation), only larger. Because the two cluster types are different populations, they get **separate** matrices.`,
    },
    {
      kind: 'read', phase: 'name',
      title: 'Written non-centred',
      body: c => md`
A model with this many varying effects can give the sampler the funnel from earlier lessons, once per cluster type, so each varying effect is written in **non-centred** form. Sample standard-normal scores $z$, then rebuild the effects with the Cholesky factor $L$ of the covariance matrix, which carries both the standard deviations and the correlations:

$$\alpha_j = L_{\text{actor}}\, z_j, \qquad S_{\text{actor}} = L_{\text{actor}} L_{\text{actor}}^{\top}$$

The prior on the effects is unchanged. Only the coordinates the sampler moves in differ. The PyMC code shown with this text is the model that was fitted: ${c.nTrials} trials, four chains, **${c.div} divergences**, worst R-hat ${fmt(c.rhat, 3)}.`,
      widget: { type: 'code', params: { text: CODE, highlight: [6, 7, 8, 9], caption: 'cross-classified varying slopes, non-centred (PyMC)' } },
    },
    {
      kind: 'explore', phase: 'name',
      title: 'Reading the two correlation matrices',
      body: md`
The heatmap shows the posterior mean **correlation matrix** for the treatment effects of one cluster type. Cell $(T_i, T_j)$ is the correlation, across clusters, between the effect of treatment $i$ and the effect of treatment $j$. The diagonal is 1 by definition.

Switch between actors and blocks.`,
      widget: c => ({
        type: 'heat',
        params: {
          rows: c.tl, cols: c.tl, diverging: true, clip: [-1, 1], cellText: true, digits: 2,
          controls: [{ id: 'who', label: 'cluster type', options: ['actors', 'blocks'], value: 'actors' }],
          values: s => (s.who === 'actors' ? c.RA : c.RB),
          out: s => ({ maxOff: c.offMax(s.who === 'actors' ? c.RA : c.RB) }),
        },
      }),
      goal: 'Show the cluster type whose estimated correlations are all within 0.15 of zero.',
      done: (c, w) => w.maxOff < 0.15,
      solution: { who: 'blocks' },
      feedback: {
        right: c => md`For blocks the largest correlation is ${fmt(c.offMax(c.RB), 2)} in size, while every actor correlation is above ${fmt(c.offMin(c.RA), 2)}. Averaging the six correlations draw by draw, the 89% interval runs from ${fmt(c.rhoActorPI[0], 2)} to ${fmt(c.rhoActorPI[1], 2)} for actors and from ${fmt(c.rhoBlockPI[0], 2)} to ${fmt(c.rhoBlockPI[1], 2)} for blocks.

Positive actor correlations are the animal-level tendency you saw in the raw shares. For blocks the data say very little about how effects co-vary, so the estimate stays close to what the prior says, which is zero.`,
      },
    },
    {
      kind: 'choice', phase: 'name', id: 'sd-actors-blocks',
      title: 'Where is the variation?',
      body: c => md`
In the fitted chimpanzee model the standard deviation of the actor effects across the four treatments has posterior means ${c.sdA.map(s => fmt(s.mean, 2)).join(', ')}. For the block effects the posterior means are ${c.sdB.map(s => fmt(s.mean, 2)).join(', ')}.

What do these say about how blocks enter the predictions?`,
      widget: c => ({
        type: 'fnplot',
        params: {
          height: 300, yTicks: [], grid: false,
          view: () => ({
            x: [0, 3], y: [-0.6, 7.6], xLabel: 'standard deviation of the effects across clusters (89% interval)',
            yCats: ['block T4', 'block T3', 'block T2', 'block T1', 'actor T4', 'actor T3', 'actor T2', 'actor T1'],
            intervals: [
              ...c.sdA.map((s, t) => ({ y: 7 - t, lo: s.pi[0], hi: s.pi[1], mid: s.mean, color: 0 })),
              ...c.sdB.map((s, t) => ({ y: 3 - t, lo: s.pi[0], hi: s.pi[1], mid: s.mean, color: 1 })),
            ],
          }),
        },
      }),
      options: [
        { text: 'Blocks differ much less than actors, so block effects are pulled hard towards zero; with six blocks the size of that spread is still quite uncertain', correct: true, why: md`A small spread between clusters means the model has little reason to move any one block away from the average. The wide block intervals reflect how little six blocks can say about their own spread.` },
        { text: 'The blocks are identical, so they could be dropped without any change', misconception: 'small-sd-is-zero', why: md`A small estimated spread is not a zero spread. The posterior still allows modest differences between sessions, and dropping them is a different model.` },
        { text: 'The sampler failed on the blocks, because their spreads should match the actors\'', why: md`There is no reason for the two spreads to match: they measure how different the sessions are and how different the animals are, which are different things.` },
      ],
      hints: [md`A standard deviation of the effects across clusters says how much the clusters differ from one another.`],
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example: one prediction',
      body: c => md`
Use the posterior means of the fitted model. What is the chance that **actor ${c.exa.a + 1}** pulls the left lever in treatment **${c.tl[c.exa.t]}** (prosocial on the left, no partner) in **block ${c.exa.b + 1}**? The raw share for this actor and treatment is ${fmt(c.prop[c.exa.a][c.exa.t], 2)}.`,
      lines: [
        c => md`The treatment average is $\gamma = ${fmt(c.eg, 2)}$.`,
        c => md`Actor ${c.exa.a + 1}'s departure in this treatment is $\alpha = ${fmt(c.ealpha, 2)}$.`,
        c => md`Block ${c.exa.b + 1}'s departure is $\beta = ${fmt(c.ebeta, 2)}$.`,
        c => md`On the log-odds scale they add: $${fmt(c.eg, 2)} + ${fmt(c.ealpha, 2)} + (${fmt(c.ebeta, 2)}) = ${fmt(c.eLogit, 2)}$.`,
        c => md`The inverse logit gives $p = ${fmt(c.eP, 2)}$. This plugs in posterior means, which is a simplification: the full posterior of $p$ comes from applying the formula to every draw.`,
      ],
      ask: c => md`Leaving the block out ($\beta = 0$) would change the probability from ${fmt(c.eP, 2)} to ${fmt(c.ePnoBlock, 2)}. Why is the change so small?`,
      options: [
        { text: 'Block departures are small compared with actor departures, so the block term hardly moves the log-odds', correct: true, why: md`The model estimated a small spread across blocks, so each block is pulled close to zero. The actor term carries most of the difference between animals.` },
        { text: 'Blocks have no effect on pulling the lever, by design of the experiment', misconception: 'small-sd-is-zero', why: md`The model does not assume this. It estimated a small block spread from the data, which is a finding and not an assumption.` },
        { text: 'The log-odds scale hides block effects, so they are always tiny there', misconception: 'slip', why: md`Effects can be large on the log-odds scale, as the actor terms show. The block terms are small because the estimated spread is small.` },
      ],
    },
    {
      kind: 'numeric', phase: 'practice', id: 'count-parameters', support: true,
      title: 'How many parameters?',
      body: c => md`
A cross-classified varying-slopes model has $K$ treatments, $n_A$ actors and $n_B$ blocks. Count every nominal parameter:

- $K$ treatment averages;
- $K$ effects for each actor and for each block;
- $K$ standard deviations and $K(K-1)/2$ correlations for **each** of the two cluster types.

For the chimpanzees $K = ${c.K}$, $n_A = ${c.nA}$ and $n_B = ${c.nB}$. How many parameters is that?`,
      answer: c => ({ value: c.nom, tol: 0.5 }),
      hints: [c => md`Actor effects: ${c.nA} × ${c.K}. Block effects: ${c.nB} × ${c.K}. The correlation count is the same ${c.K * (c.K - 1) / 2} for each cluster type.`],
      feedback: {
        right: c => md`$${c.K} + ${c.nA} \times ${c.K} + ${c.nB} \times ${c.K} + 2 \times ${c.K} + 2 \times ${c.K * (c.K - 1) / 2} = ${c.nom}$. The model's WAIC penalty, though, is about ${fmt(c.pS, 0)} effective parameters, because pooling holds most of the effects close to their averages.`,
        wrong: c => md`Add the pieces: ${c.K} averages, ${c.nA * c.K} actor effects, ${c.nB * c.K} block effects, ${2 * c.K} standard deviations and ${2 * c.K * (c.K - 1) / 2} correlations, ${c.nom} in all.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'slopes-vs-intercepts-waic',
      title: 'Does the extra structure earn its keep?',
      body: c => md`
Two models are fitted to the ${c.nTrials} chimpanzee trials. Both have a separate average for each treatment. One adds only a varying intercept per actor and per block. The other is the cross-classified varying-slopes model.

This WAIC comparison is the lesson's own (the book does not compare these two models). WAIC (lower is better) is ${fmt(c.wI, 1)} for the varying-intercepts model, with ${fmt(c.pI, 1)} effective parameters, and ${fmt(c.wS, 1)} for the varying-slopes model, with ${fmt(c.pS, 1)}. The standard error of the difference is ${fmt(c.dSE, 1)}.

How do you read this?`,
      options: c => [
        { text: `The varying-intercepts model has the lower WAIC by ${fmt(c.dW, 1)}, about ${fmt(c.dW / c.dSE, 1)} standard errors, so it is slightly ahead but the data do not separate the two clearly`, correct: true, why: md`WAIC estimates out-of-sample predictive accuracy and charges for flexibility. The extra slopes cost more than they add here, but a gap of this size against its standard error is not decisive.` },
        { text: 'The varying-slopes model fits the sample better because it has more parameters, so it is better', misconception: 'better-fit-is-better-model', why: md`In-sample fit always improves with parameters. WAIC is an estimate of prediction for new data, and it ranks the simpler model first.` },
        { text: 'The varying-slopes model is useless, since a simpler model has the lower WAIC', misconception: 'weaker-wins-means-useless', why: md`WAIC says which predicts slightly better, not which describes the structure. The slope model is the one that shows how actors differ in their response to each treatment, and the gap is small relative to its standard error.` },
      ],
      hints: [md`Compare the size of the WAIC difference with its standard error before deciding how much it matters.`],
    },
    {
      kind: 'choice', phase: 'practice', id: 'near-zero-block-correlation',
      body: c => md`
In the cross-classified chimpanzee model, the estimated correlations between block effects of different treatments are all within ${fmt(c.offMax(c.RB), 2)} of zero, while the block standard deviations are small relative to the actors'. A colleague writes: "Block effects of different treatments are independent."

What is the best reply?`,
      options: [
        { text: 'The correlations are weakly informed: with six blocks and little block variation the data say little, so the estimate stays close to the prior\'s centre at zero', correct: true, why: md`A correlation between effects is learned from the clusters, and there are only six blocks with small effects. Near zero is what a prior centred on zero returns when the data do not push it away. That is not evidence of independence.` },
        { text: 'Correct: a posterior mean near zero shows the effects are uncorrelated', misconception: 'zero-corr-independent', why: md`A posterior mean near zero can mean no correlation, or it can mean the data could not tell. The interval, which here spans zero, shows which.` },
        { text: 'Incorrect: effects in the same session must be positively correlated', why: md`Nothing in the design forces that. For the actors a positive correlation is estimated because the data support it, and that is the method working as intended.` },
      ],
      hints: [md`How many clusters does a correlation between block effects rely on?`],
    },
    {
      kind: 'numeric', phase: 'transfer', id: 'count-parameters-new-design',
      title: 'A different experiment',
      body: c => md`
A trial compares $K = 3$ teaching methods. Pupils come from 9 schools and are taught by 12 teachers, each combination appearing in the data, so schools and teachers are cross-classified. Every school and every teacher gets its own effect for each method, with a separate correlated population for each cluster type.

How many nominal parameters does the model have? Count $K$ method averages, $K$ effects per school and per teacher, and $K$ standard deviations and $K(K-1)/2$ correlations for each cluster type.`,
      answer: c => ({ value: c.nomTr, tol: 0.5 }),
      hints: [md`Schools: 9 × 3 = 27. Teachers: 12 × 3 = 36.`],
      feedback: {
        right: c => md`$3 + 9 \times 3 + 12 \times 3 + 2 \times 3 + 2 \times 3 = ${c.nomTr}$. Most of these are cluster effects that pooling will hold in check, so the effective number is far smaller.`,
        wrong: c => md`Count: 3 averages, 27 school effects, 36 teacher effects, 6 standard deviations and 6 correlations (3 per cluster type), ${c.nomTr} in all.`,
      },
    },
    {
      kind: 'choice', phase: 'transfer', id: 'separate-matrices',
      body: md`
In the teaching trial each school and each teacher has an effect for each of three methods. A colleague suggests using **one** shared $3 \times 3$ covariance matrix for both the school effects and the teacher effects, to save parameters.

What is the problem with that?`,
      options: [
        { text: 'Schools and teachers are different populations. How much they vary and how their effects co-vary need not match, so each needs its own matrix', correct: true, why: md`Pooling happens within a population. Schools are exchangeable with schools, and teachers with teachers. Forcing one matrix would pull school and teacher effects towards a common spread that neither follows.` },
        { text: 'No problem: both are just clusters, so one matrix is always the more efficient choice', misconception: 'one-matrix-fits-all', why: md`Efficiency does not repair a wrong assumption. In the chimpanzee fit the actor and block spreads differ by a large factor, and a single matrix could not describe both.` },
        { text: 'A shared matrix cannot be built, because schools and teachers are cross-classified', why: md`It can be coded. Cross-classification only says each observation has a school and a teacher at once. The problem is statistical: the two populations differ.` },
      ],
      hints: [md`Think about how different the actor and block spreads were in the chimpanzee model.`],
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-cross-classified-slopes',
      body: md`
From memory, in your own words: what does a cross-classified varying-slopes model add to a varying-intercepts model, how does it treat two cluster types, and how do you decide whether the extra structure is worth having?`,
      model: md`Each cluster type gets, for every treatment, its own effect, so actors and blocks each carry a vector of slopes with a four-dimensional normal population and its own correlation matrix. The effects add on the log-odds scale to a treatment average, and pooling holds weakly informed effects near their averages. The correlations are learned from the clusters, so they are informative for actors and weakly informed for blocks. To decide whether the structure pays, compare predictive accuracy with a simpler varying-intercepts model, keeping its standard error in view.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: md`
- Two cluster types are cross-classified when every observation has both and neither sits inside the other. Each type gets its **own** population of varying slopes and its **own** correlation matrix.
- The linear model adds a treatment average, an actor departure and a block departure on the log-odds scale. Effects are written non-centred, built from standard-normal scores and a Cholesky factor, so the sampler avoids the funnel.
- Read each correlation matrix with its cluster count in mind: actors show shared tendencies across treatments, while a near-zero block correlation is weakly informed, not proof of independence.
- Nominal parameters far exceed effective ones. Compare with the simpler model by WAIC and its standard error, remembering that predictive accuracy is not the only reason to keep a structure.

Next: discrete unknowns that cannot be sampled directly, handled by summing them out.`,
    },
  ],
};
