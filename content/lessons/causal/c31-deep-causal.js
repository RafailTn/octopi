import { md, fmt } from '../../../app/runtime/md.js';

const ARCH = 'X -> Rep; Rep -> H1; Rep -> H0; H1 -> Tau; H0 -> Tau';
const ARCH_POS = { X: [0.06, 0.5], Rep: [0.36, 0.5], H1: [0.66, 0.12], H0: [0.66, 0.88], Tau: [0.94, 0.5] };
const ARCH_LABELS = { X: 'covariates X', Rep: 'shared layers', H1: 'treated head', H0: 'control head', Tau: 'difference' };

export default {
  id: 'c31-deep-causal',
  title: 'Deep learning for effects: TARNet, SNet, CausalBert',
  track: 'causal',
  minutes: 13,
  question: 'One model for everyone can smooth the effect away, and one model per arm starves the smaller arm of data. Can a network be wired to get the best of both, and what can no wiring do?',
  summary: 'Say what each part of a neural effect estimator is for (shared representation, outcome heads, propensity head, text encoder) and why none of them replaces the identification assumptions.',
  prereqs: ['c17-meta-learners', 'c19-doubly-robust', 'c10-backdoor', 'c08-chains-forks-colliders'],
  sources: [{ book: 'molak', chapter: 11 }, { note: '11 - Deep Learning, NLP, and Beyond' }, { note: '09 - From Matching to Meta-Learners' }],
  misconceptions: {
    'architecture-removes-confounding': 'Thinking a network architecture or a flexible estimator removes the need for the identification assumptions',
    'shared-forces-constant-effect': 'Thinking shared layers force the same effect on every unit',
    'head-detects-unmeasured': 'Expecting a part of a network to detect or recover a variable that was never recorded',
    'more-flexible-always-better': 'Assuming a more flexible architecture always gives lower error',
    'effect-from-observed-outcome': 'Computing a unit-level effect from the observed outcome and one prediction, when it is the difference of the two predictions',
  },

  setup({ E }) {
    const mean = E.summary.mean, L = E.causal.learners.quadratic;
    // Tiny randomised simulation: curved baseline, effect that rises gently with x. 200 controls, few treated.
    const tau = x => 1 + 0.3 * x, base = x => 1 + x + 0.8 * x * x, N0 = 200;
    const grid = E.summary.linspace(-2, 2, 41);
    const sim = (seed, n1) => {
      const r = new E.RNG(seed), x = [], t = [], y = [];
      for (let i = 0; i < N0 + n1; i++) { const xi = r.unif(-2, 2), ti = i < n1 ? 1 : 0; x.push(xi); t.push(ti); y.push(base(xi) + ti * tau(xi) + r.normal(0, 1)); }
      return { x, t, y };
    };
    // Stand-in for a shared trunk with two heads: the curvature in x is fitted once, from every unit,
    // and each arm keeps its own intercept and slope.
    const shared = d => {
      const b = E.fit.olsCols([d.x, d.x.map(v => v * v), d.t, d.t.map((ti, i) => ti * d.x[i])], d.y).beta;
      const y0 = x => b[0] + b[1] * x + b[2] * x * x;
      return { y0, y1: x => y0(x) + b[3] + b[4] * x, effect: x => b[3] + b[4] * x };
    };
    const fitAt = (n1, seed) => {
      const d = sim(seed, n1);
      const sep = E.causal.tLearner(d.t, d.y, [d.x], L), pool = E.causal.sLearner(d.t, d.y, [d.x], L, false), sh = shared(d);
      const rmse = ys => Math.sqrt(mean(ys.map((v, i) => (v - tau(grid[i])) ** 2)));
      const sepY = grid.map(g => sep.predict([g])), poolY = grid.map(g => pool.predict([g])), shY = grid.map(sh.effect);
      return { sepY, poolY, shY, sepErr: rmse(sepY), poolErr: rmse(poolY), shErr: rmse(shY) };
    };
    const sizes = [8, 16, 32, 64, 128], nSeeds = 30;
    const table = sizes.map(n1 => {
      const rs = [];
      for (let s = 0; s < nSeeds; s++) rs.push(fitAt(n1, `c31-${n1}-${s}`));
      return { n1, sep: mean(rs.map(r => r.sepErr)), pool: mean(rs.map(r => r.poolErr)), sh: mean(rs.map(r => r.shErr)), sepWins: rs.filter(r => r.sepErr < r.poolErr).length };
    });
    const widgetFit = (n1, again) => fitAt(n1, `c31-w-${n1}-${again}`);
    // Two units followed through the stand-in's two heads (one data set, 16 treated).
    const dEx = sim('c31-example', 16), shEx = shared(dEx);
    const nearest = (arm, x0) => { let k = -1; dEx.t.forEach((ti, i) => { if (ti === arm && (k < 0 || Math.abs(dEx.x[i] - x0) < Math.abs(dEx.x[k] - x0))) k = i; }); return k; };
    const unitOf = i => { const x = dEx.x[i]; return { x, y: dEx.y[i], y1: shEx.y1(x), y0: shEx.y0(x), effect: shEx.y1(x) - shEx.y0(x), truth: tau(x) }; };
    const exUnit = unitOf(nearest(0, 1)), prUnit = unitOf(nearest(1, -1));
    // Text as a confounder, and text as a collider.
    const gText = 'Gender -> Avatar; Gender -> Text; Avatar -> Upvote; Text -> Upvote';
    const gEdit = 'Avatar -> Upvote; Avatar -> Text; Upvote -> Text';
    const p1 = E.dag.parse(gText), p2 = E.dag.parse(gEdit);
    return {
      tau, grid, sizes, nSeeds, N0, table, widgetFit, small: table[0], large: table[table.length - 1],
      w0: widgetFit(8, 0), wSol: widgetFit(128, 0), exUnit, prUnit, nEx: 16,
      gText, gEdit,
      textOpen: !E.dag.isBackdoorSet(p1, 'Avatar', 'Upvote', []), textCloses: E.dag.isBackdoorSet(p1, 'Avatar', 'Upvote', ['Text']),
      editFine: E.dag.isBackdoorSet(p2, 'Avatar', 'Upvote', []), editBreaks: !E.dag.isBackdoorSet(p2, 'Avatar', 'Upvote', ['Text']),
    };
  },

  claims: [
    c => c.small.n1 === 8 && c.large.n1 === 128 && c.N0 === 200 && c.nSeeds === 30,
    c => c.small.sep > 1.5 * c.small.pool,                 // tiny treated arm: separate fits are much worse on average
    c => c.large.sep < 0.6 * c.large.pool,                 // large treated arm: separate fits are much better
    c => c.small.sepWins < 15 && c.large.sepWins === 30,
    c => c.large.pool > 0.3,                               // pooling never learns the slope of the effect
    c => c.table.every((r, i) => i === 0 || r.sep < c.table[i - 1].sep),   // separate fits improve steadily with more treated units
    c => c.table.every(r => r.sh < r.sep && r.sh <= r.pool),               // the shared-trunk stand-in is at least as good as both, at every size
    c => c.small.sh < 0.6 * c.small.sep && c.large.sh < 0.5 * c.large.pool,
    c => c.w0.sepErr > c.w0.poolErr,                       // widget start fails the goal
    c => c.wSol.sepErr < c.wSol.poolErr,                   // widget solution reaches it
    c => Math.max(...c.wSol.poolY) - Math.min(...c.wSol.poolY) < 1e-6,     // the pooled stand-in predicts one effect for everyone
    c => Math.abs(c.exUnit.x - 1) < 0.1 && Math.abs(c.prUnit.x + 1) < 0.6,
    c => Math.abs(c.exUnit.effect - c.exUnit.truth) < 0.8 && Math.abs(c.prUnit.effect - c.prUnit.truth) < 0.8,
    c => Math.abs((c.prUnit.y - c.prUnit.y0) - c.prUnit.effect) > 0.15,    // the tempting wrong answer differs from the right one
    c => c.textOpen && c.textCloses,
    c => c.editFine && c.editBreaks,
  ],

  steps: [
    {
      kind: 'predict', phase: 'hook',
      title: 'Two ways to waste data',
      body: c => md`
An **S-learner** fits one model to everyone, with treatment as one more input. A **T-learner** fits a separate model to each arm.

A randomised simulation has ${c.N0} control units but only ${c.small.n1} treated ones. The outcome curves with a covariate $x$, and the effect rises gently with $x$. Both learners use quadratic regressions, and the S-learner has no treatment-by-$x$ term.

Which estimate of the unit-level effects will be further from the truth, on average?`,
      options: [
        { text: c => `The separate fits: the treated model must learn a whole curve from ${c.small.n1} points`, correct: true, why: c => md`Nothing the ${c.N0} controls taught about the shape of the curve reaches the treated model.` },
        { text: 'The pooled fit: it cannot tell the arms apart', why: md`It can: treatment is one of its inputs. Its weakness is different. It may smooth away how the effect varies.` },
        { text: 'They will be about equally good', why: md`They fail in different ways, and with so few treated units one failure is much larger.` },
      ],
      reveal: c => md`
Averaged over ${c.nSeeds} simulated data sets, the root mean squared error of the estimated effect curve is **${fmt(c.small.sep, 2)}** for separate fits and **${fmt(c.small.pool, 2)}** for the pooled fit.

The pooled model reports one effect for everyone. That is wrong (the effect varies), but with ${c.small.n1} treated units it is less wrong than a curve fitted to noise. Next: a third fit that sits between the two.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'Share everything, share nothing, share part',
      body: c => md`
The dashed line is the true effect at each $x$. The other three are estimates from the same simulated data (${c.N0} controls, a treated arm you choose):

- **separate fits**: one quadratic per arm, sharing nothing;
- **pooled fit**: one quadratic for everyone, with one effect for all;
- **shared trunk, two heads**: the curvature in $x$ is fitted once from every unit, and each arm keeps its own intercept and slope.

These are regressions from the engine, **stand-ins** for network designs, not neural networks.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          controls: [{ id: 'n1', label: 'treated units', options: c.sizes, value: 8 }, { id: 'again', label: 'New sample', type: 'button' }],
          height: 300, directLabels: false,
          view: s => {
            const f = c.widgetFit(Number(s.n1), s.again), clip = v => Math.max(-2.9, Math.min(4.9, v));
            return {
              x: [-2, 2], y: [-3, 5], xLabel: 'covariate x', yLabel: 'treatment effect',
              curves: [
                { x: c.grid, y: c.grid.map(c.tau), color: 'var(--muted)', dash: true, label: 'true effect' },
                { x: c.grid, y: f.sepY.map(clip), color: 0, label: 'separate fits' },
                { x: c.grid, y: f.poolY.map(clip), color: 1, dash: '2 3', label: 'pooled fit' },
                { x: c.grid, y: f.shY.map(clip), color: 2, width: 2.5, label: 'shared trunk, two heads' },
              ],
              readout: md`${s.n1} treated, ${c.N0} control. Error of the effect curve: separate **${fmt(f.sepErr, 2)}**, pooled **${fmt(f.poolErr, 2)}**, shared trunk **${fmt(f.shErr, 2)}**.`,
              out: { sepErr: f.sepErr, poolErr: f.poolErr, shErr: f.shErr },
            };
          },
        },
      }),
      goal: 'Find a treated-arm size at which the separate fits beat the pooled fit, and note where the shared-trunk fit stands at both ends.',
      done: (c, w) => w.sepErr < w.poolErr,
      solution: () => ({ n1: 128 }),
      feedback: {
        right: c => md`
Average errors over ${c.nSeeds} data sets:

- ${c.small.n1} treated: separate ${fmt(c.small.sep, 2)}, pooled ${fmt(c.small.pool, 2)}, shared trunk ${fmt(c.small.sh, 2)};
- ${c.large.n1} treated: separate ${fmt(c.large.sep, 2)}, pooled ${fmt(c.large.pool, 2)}, shared trunk ${fmt(c.large.sh, 2)}.

The pooled line stays flat however much data arrives. Separate fits can express a varying effect but need enough data in *each* arm. The shared-trunk fit does well at both ends, because here the curvature really is common to both arms and it shares exactly that. A network has to learn what to share, so this is the best case, not a promise.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'TARNet: one trunk, two heads',
      body: md`
**TARNet** (Shalit and colleagues, 2017) is a neural network built on the third idea.

- Its first layers, the **shared representation**, are trained on every unit. This is what the shared-trunk fit imitated, and what the separate fits lack.
- They feed two separate stacks of layers, the **outcome heads**, one per treatment arm. A unit's outcome trains only the head of the arm it was in. This keeps the freedom the pooled fit lacked: the two heads are different functions, so their difference can vary from unit to unit.
- At prediction time **both** heads answer for every unit, and the estimated effect is the difference.

In that sense TARNet is a T-learner whose two models share their early layers. Whatever is common to both outcome surfaces is learned once, from all units, so the smaller arm borrows statistical strength from the larger.`,
      widget: () => ({ type: 'dag', params: { graph: ARCH, pos: ARCH_POS, labels: ARCH_LABELS, mode: 'view', showPaths: false, showVerdict: false, height: 260 } }),
    },
    {
      kind: 'read', phase: 'name',
      title: 'In code, and what the wiring cannot do',
      body: md`
This is how the chapter fits TARNet with the CATENets library. Note \`n_units_r\`, the width of the shared layers.

The network estimates $E[Y \mid T = 1, X] - E[Y \mid T = 0, X]$ flexibly. Whether that difference is a causal effect is decided before any training: it needs **no unmeasured confounding** given $X$, **overlap** (both arms present for every kind of unit) and **consistency**, and nothing in $X$ may be a collider or a consequence of the outcome.

A network estimates the adjustment formula. It does not tell you whether the formula is the right one.`,
      widget: () => ({ type: 'code', params: { file: 'c31-deep-causal-tarnet.py', highlight: [7, 14], caption: 'TARNet with CATENets, as in the chapter (not run in this app)' } }),
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example: one unit through two heads',
      body: c => md`
A simulated randomised data set with ${c.N0} controls and ${c.nEx} treated units, fitted with the shared-trunk stand-in. Follow one **control** unit with $x = ${fmt(c.exUnit.x, 2)}$ and observed outcome $y = ${fmt(c.exUnit.y, 2)}$ from its covariate to its estimated effect.`,
      lines: [
        c => md`**Shared part.** Its covariate goes through the part fitted on all ${c.N0 + c.nEx} units (in TARNet, the shared representation layers).`,
        c => md`**Both heads predict.** Control head: $\hat y_0 = ${fmt(c.exUnit.y0, 2)}$. Treated head: $\hat y_1 = ${fmt(c.exUnit.y1, 2)}$, for an arm this unit was never in.`,
        c => md`**Subtract.** Estimated effect $= \hat y_1 - \hat y_0 = ${fmt(c.exUnit.y1, 2)} - ${fmt(c.exUnit.y0, 2)} = ${fmt(c.exUnit.effect, 2)}$. The simulation's true effect at this $x$ is ${fmt(c.exUnit.truth, 2)}.`,
        c => md`**What trained what.** The unit's own outcome, ${fmt(c.exUnit.y, 2)}, was used to fit the control head and the shared part. The treated head learned from the ${c.nEx} treated units only. The observed outcome is not part of the effect estimate.`,
      ],
      ask: c => md`The treated head saw only ${c.nEx} units. Compared with a separate model for the treated arm, what does the shared representation buy it?`,
      options: [
        { text: 'Whatever is common to both outcome surfaces is learned once, from all units, so the head only has to learn what differs in its arm', correct: true, why: md`How the covariates should be combined and transformed is largely the same question in both arms. Only what differs between arms is left to the heads, which is a smaller thing to learn from each arm's own data.` },
        { text: 'It removes confounding, because treated and control units pass through the same layers', misconception: 'architecture-removes-confounding', why: md`Sharing layers is about statistical efficiency. Whether adjusting for $X$ removes confounding depends on what $X$ contains, not on how the network is wired.` },
        { text: 'It forces the effect to be the same for every unit', misconception: 'shared-forces-constant-effect', why: md`The two heads are separate functions of the representation, so their difference can vary from unit to unit. The model with one effect for everyone was the pooled fit.` },
      ],
    },
    {
      kind: 'numeric', phase: 'practice', id: 'two-head-effect', support: true,
      title: 'Your turn: read the two heads',
      body: c => md`
A two-headed effect model (shared layers, one outcome head per arm) estimates a unit's effect as

$$\hat\tau = \hat y_1 - \hat y_0$$

the treated head's prediction minus the control head's prediction, whichever arm the unit was in.

A **treated** unit has an observed outcome of ${fmt(c.prUnit.y, 2)}. For this unit the treated head predicts $\hat y_1 = ${fmt(c.prUnit.y1, 2)}$ and the control head predicts $\hat y_0 = ${fmt(c.prUnit.y0, 2)}$.

What is its estimated effect?`,
      answer: c => ({ value: c.prUnit.effect, tol: 0.02 }),
      digits: 2,
      hints: [md`Use the two predictions. The observed outcome is not in the formula.`, c => md`$${fmt(c.prUnit.y1, 2)} - ${fmt(c.prUnit.y0, 2)}$.`],
      feedback: {
        right: c => md`$${fmt(c.prUnit.y1, 2)} - ${fmt(c.prUnit.y0, 2)} = ${fmt(c.prUnit.effect, 2)}$ (the simulation's true effect for this unit is ${fmt(c.prUnit.truth, 2)}). The observed outcome, ${fmt(c.prUnit.y, 2)}, includes this unit's noise. Subtracting $\hat y_0$ from it would give ${fmt(c.prUnit.y - c.prUnit.y0, 2)}, which mixes the effect with that noise.`,
        wrong: c => md`The effect estimate is the difference of the two predictions: $${fmt(c.prUnit.y1, 2)} - ${fmt(c.prUnit.y0, 2)} = ${fmt(c.prUnit.effect, 2)}$. The observed outcome trained the model, but it is not subtracted here.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'propensity-head-purpose',
      title: 'The third head',
      body: md`
Several neural effect estimators add a **propensity head** to the two outcome heads: a third output, fed by the same shared representation, that predicts which treatment a unit received. Related designs add a **balancing term** to the loss that penalises differences between the treated and control units' representations.

In observational data, what is the propensity head for?`,
      options: [
        { text: 'It pushes the shared representation to keep the information that predicts treatment, which is where confounders live', correct: true, why: md`A representation trained only to predict the outcome may discard a variable that matters a lot for who gets treated. A confounder predicts both, so asking the representation to predict treatment as well protects it. The predicted propensity can also feed a doubly robust estimate afterwards.` },
        { text: 'It makes the outcome predictions more accurate on held-out data', misconception: 'prediction-is-causation', why: md`Its target is the treatment, not the outcome. Better outcome prediction is not the purpose, and better prediction would not by itself mean a better effect estimate.` },
        { text: 'It detects unmeasured confounders', misconception: 'head-detects-unmeasured', why: md`It only sees the measured covariates. Nothing in a network can recover a variable that was never recorded.` },
      ],
      hints: [md`Recall what a propensity score summarises, and what makes a variable a confounder.`],
    },
    {
      kind: 'choice', phase: 'practice', id: 'snet-why-split',
      title: 'SNet: split the representation',
      body: md`
TARNet sends every covariate through one shared trunk before its two outcome heads. **SNet** (Curth and van der Schaar, 2021) learns **several representations in parallel**: some shared between heads, some feeding only one arm's outcome head or only the propensity head. A regularisation term pushes the representations to specialise instead of becoming copies of each other.

What is the reason to split?`,
      options: [
        { text: 'Covariates play different roles: some drive both outcomes, some only one arm\'s outcome, some only treatment assignment, and one trunk has to mix them all', correct: true, why: md`Splitting lets each head draw on what is relevant to it. The cost is more parts to fit: in the book's single benchmark SNet had the highest variance of the models compared, and one run on one synthetic data set is not a ranking.` },
        { text: 'More representations always give lower error', misconception: 'more-flexible-always-better', why: md`More flexibility needs more data to pin down. The book's own comparison had SNet behind TARNet on that data set.` },
        { text: 'It removes the need for the overlap (positivity) assumption', misconception: 'architecture-removes-confounding', why: md`No architecture creates treated units where there are none. Where one arm is absent, any head is extrapolating.` },
      ],
      hints: [md`Would a variable that affects only who gets treated be useful to the outcome heads?`],
    },
    {
      kind: 'interact', phase: 'practice', id: 'text-as-confounder',
      title: 'Text as a confounder',
      body: md`
Does a **female avatar** change how many **upvotes** a post gets? The poster's actual gender is unobserved. It influences both the choice of avatar and how the **text** is written, and the text affects upvotes.

Click a node to adjust for it. Close the backdoor path from Avatar to Upvote.`,
      widget: c => ({
        type: 'dag',
        params: {
          graph: c.gText, exposure: 'Avatar', outcome: 'Upvote', unobserved: ['Gender'], mode: 'condition',
          pos: { Gender: [0.5, 0.0], Avatar: [0.1, 0.55], Text: [0.9, 0.3], Upvote: [0.6, 1.0] },
        },
      }),
      check: (c, w) => (w.validBackdoor ? true : { ok: false, msg: w.conditioned.includes('Gender') ? md`Gender is unobserved, so it cannot be adjusted for. Which measured node sits on the same path?` : md`The backdoor path Avatar ← Gender → Text → Upvote is still open. Look for a measured node on it.` }),
      solution: () => ({ conditioned: ['Text'] }),
      hints: [md`You cannot adjust for the unobserved node. Which measured node sits on the same path?`],
      feedback: {
        right: md`The path Avatar ← Gender → Text → Upvote runs through the text, so adjusting for the text blocks it. But "adjust for the text" is not a column in a table. **CausalBert** (Veitch, Sridhar and Blei, 2020) passes the text through a pretrained language model and attaches the same three heads as before: two outcome heads and a propensity head. Training them jointly shapes the text representation to keep what predicts treatment and outcome, which is the part needed for adjustment.`,
        wrong: md`The backdoor path is still open. Look for a measured node on it.`,
      },
    },
    {
      kind: 'choice', phase: 'transfer', id: 'text-as-collider',
      title: 'When the text comes afterwards',
      body: md`
A forum study asks whether a poster's avatar changes how many upvotes a post gets. Posters who get no upvotes in the first minutes **edit their post** to attract some, and the edited text is what was collected. The avatar also influences how the text is written.

An analyst feeds this text to CausalBert, a neural estimator that adjusts for a text representation, "so that the network controls for everything in the post". What happens to the estimated effect of the avatar?`,
      widget: c => ({
        type: 'dag',
        params: {
          graph: c.gEdit, exposure: 'Avatar', outcome: 'Upvote', mode: 'condition', showVerdict: false,
          pos: { Avatar: [0.1, 0.1], Upvote: [0.9, 0.1], Text: [0.5, 0.95] },
        },
      }),
      options: [
        { text: 'It becomes biased: the text is now a collider, and adjusting for it opens a non-causal path', correct: true, why: md`The text is caused by both the treatment and the outcome. Leaving it alone was correct. Adjusting for it, with a regression or with a transformer, creates an association that is not the effect. Try it on the diagram.` },
        { text: 'Nothing changes: a good enough text representation adjusts correctly either way', misconception: 'architecture-removes-confounding', why: md`The quality of the representation is not the issue. The better it captures the edited text, the more completely it conditions on a collider. Which variables may be adjusted for is settled by the graph, not by the network.` },
        { text: 'It improves, because the edited text carries more information about the outcome', misconception: 'collider-as-confounder', why: md`Information about the outcome is exactly the problem: a variable caused by the outcome must not be adjusted for.` },
        { text: 'It improves, because adjusting for more of the post can only remove more confounding', misconception: 'control-for-everything', why: md`Adjusting helps only for variables that open no new path. A common effect of treatment and outcome opens one.` },
      ],
      hints: [md`Which way do the arrows at Text point in this version?`],
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-deep-causal',
      title: 'From memory',
      body: md`Without looking back: what are the shared representation, the two outcome heads and the propensity head of a neural effect estimator each for, what does CausalBert add, and what does no architecture provide?`,
      model: md`
The **shared representation** is trained on all units, so the smaller arm borrows strength from the larger. The **two outcome heads** (TARNet) keep a T-learner's freedom to let the effect vary: both predict for every unit and the effect is their difference. A **propensity head** makes the representation keep what predicts treatment, which is where confounders live. SNet splits the representation so each head uses what is relevant to it.

**CausalBert** puts a pretrained language model in front of the same heads, so that text can be adjusted for when it is a confounder.

No architecture provides identification: no unmeasured confounding, overlap, consistency, and not adjusting for a collider all have to hold first.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: c => md`
- **Shared representation:** learned from all units, so the smaller arm borrows strength. In the stand-in simulation with ${c.small.n1} treated units, fully separate fits had error ${fmt(c.small.sep, 2)} and the shared-trunk fit ${fmt(c.small.sh, 2)}.
- **Two outcome heads (TARNet):** keep a T-learner's freedom to let the effect vary. The effect estimate is the difference of the two heads' predictions.
- **Propensity head, balancing terms:** keep treatment-relevant information in the representation.
- **Split representations (SNet):** each head uses what is relevant to it, at the price of more to fit.
- **Text encoder (CausalBert):** makes text adjustable when it is a confounder, and harmful when the text is a collider.
- **Identification comes first, architecture second.** A network estimates the adjustment formula flexibly. It does not tell you whether the formula is right.

Next: synthetic control, for one treated unit observed over time.`,
    },
  ],
};
