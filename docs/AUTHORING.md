# Writing a Octopi lesson

A lesson is one JavaScript module in `content/lessons/<track>/<id>.js`. The ids, titles and order are fixed in `content/course.js`; a lesson's `id`, `title` and `track` must match it exactly.

Read the exemplars before writing one: `content/lessons/foundations/f08-pvalue.js` and, for the maths track, `content/lessons/maths/mm12-eigenvectors.js`. It shows every phase, the worked example, faded practice, a quantile dotplot, misconception tags and the recall step.

The course teaches from three books: *Statistical Rethinking* (track `modelling`), Molak's *Causal Inference and Discovery in Python* (track `causal`) and *Mathematics for Machine Learning* (track `maths`), plus a `foundations` track that assumes nothing. The learner is a capable scientist learning this material properly for the first time. Use plain everyday examples, or the book's own datasets. Do not write examples about the learner's own research project; the validator rejects a list of terms from the retired research tracks.

**One lesson per concept.** If an idea is already taught in another lesson (in any track), do not teach it again: list that lesson in `prereqs` and build on it. Spaced review and the unit checkpoints bring the earlier questions back.

## How a lesson teaches: the template

Every lesson runs through the same seven phases, in this order. Each step carries `phase`, and the validator enforces the order and the minimum content. The reasons are in brackets; they come from the learning-science literature the app was redesigned around.

| phase | what happens | required |
|---|---|---|
| `hook` | A concrete problem with real numbers, then the learner **commits to a prediction** before seeing anything. | a `predict` step, no later than step 2 |
| `explore` | A figure with a **goal** that tests the prediction. | an `explore` (with `goal`, `done`, `solution`) or `interact` step with a widget. No free play: unguided exploration teaches less than being told. |
| `name` | Short prose that names the idea and gives the formula, **mapped to the figure** with colour-matched terms. | at least one step |
| `example` | One **worked example**, revealed line by line, then a self-explanation question. | a step of kind `example` |
| `practice` | Graded questions with **support fading out**: the first may restate the formula or give most of the working (`support: true`), the last gives none. | at least 2 graded steps, at least one without `support` |
| `transfer` | The idea in a **new setting**, or set against the idea it is most often confused with. | at least 1 graded step |
| `recap` | **Free recall** from memory, then the summary. | a `recall` step, then the `recap` step last |

Rules that go with it:

- **One idea per step**, one screen. If a step needs more than about 120 words, it is two steps. 10 to 15 steps, about 10 to 15 minutes.
- **Concrete, then picture, then formula.** Start from a specific case with numbers, show it in a figure, give the general rule last, and say which part of the formula is which part of the figure.
- **Feedback explains.** Every wrong option says why it is wrong. Every right answer says why it is right. "Correct!" alone teaches nothing.
- **Distractors come from real mistakes.** Build wrong options from the misconceptions people actually hold and tag them: `misconception: 'p-is-prob-null'`. Tags are listed in `content/misconceptions.js`; a lesson can add its own with a top-level `misconceptions: { 'my-tag': 'Short description of the mistake' }`. Use `'slip'` for a plain arithmetic or reading error. At least one tagged distractor per lesson that is not a slip.
- **Reviewable steps stand alone.** Graded steps and the recall step come back weeks later in mixed review with no lesson around them and no label saying which topic they are from. Restate every number the question needs in its `body`, and give each a stable `id` (kebab-case, unique in the lesson). Changing an `id` later discards the learner's review history for that step.
- **No decoration.** No fun facts, asides or scene-setting that the question does not need. Every sentence either sets up the task or explains the answer.
- **At most two new kinds of figure per lesson**, and when a second representation appears, say how it corresponds to the first.
- Define symbols before the step that uses them in a derivation.

## Statistical correctness (the part that matters most)

Wrong statistics or wrong mathematics stated confidently is the worst failure this app can have.

1. **Never type a computed number into prose.** Compute it in `setup()` with the engine, interpolate it (`${fmt(c.x, 2)}`), and assert it in `claims`. This applies to p-values, means, counts, probabilities, thresholds: everything that is a result.
2. **Never type an answer.** `answer`, `cells`, `solution` and `check` are computed from `ctx`.
3. **State only what you can verify.** If a claim depends on a simulation, run that simulation in `setup()` with a fixed seed and put the claim in `claims`.
4. Check every explanation against this list of classic misstatements. None of them may appear as a correct statement:
   - A p-value is **not** the probability that the null is true, nor that the result is due to chance. It is P(data at least this extreme | null).
   - $1 - p$ is **not** the probability that the effect is real.
   - A 95% confidence interval does **not** have a 95% probability of containing the true value (that is a statement about the procedure: 95% of such intervals do). A Bayesian credible interval does make a probability statement, given the model and prior.
   - A non-significant result does **not** show there is no effect. Do not "accept" the null.
   - Statistical significance says nothing about effect size or importance.
   - FDR (expected share of false calls among calls) is **not** FWER (probability of any false call). A q-value is not the probability that one particular call is false.
   - Correlation is not causation, **and** absence of correlation is not absence of causation (masking, cancelling paths).
   - Predictive accuracy (WAIC, PSIS, cross-validation) does **not** identify causal effects. A better-predicting model can be the causally wrong one.
   - Conditioning on a collider or on a post-treatment variable **creates** bias; "control for everything" is wrong.
   - The standard error is the SD of an estimate across repeated samples, not the SD of the data.
   - The central limit theorem is about the distribution of **means/sums**, not about the data becoming normal.
   - Likelihood is not the probability of the hypothesis. Posterior ∝ likelihood × prior.
   - An HPDI/PI is a summary of a posterior, not a test. The 89% used in Statistical Rethinking is a convention, as is 95%.
   - $AB \ne BA$ in general; a matrix with determinant 0 has no inverse; eigenvectors are defined only up to scale; the gradient points **uphill**; a stationary point need not be a minimum; PCA depends on the units of the variables; EM finds a local, not a global, optimum.
5. When a statement is a simplification, say so in a few words rather than stating it as exact.
6. If you are not sure a statement is right, leave it out or compute it.

## Writing style

- Plain, direct sentences. Address the learner as "you". No filler, no hype, no exclamation marks.
- Define a term when it first appears, in **bold**, then use that same term from then on.
- Do not use em dashes; the validator rejects them. Use a full stop, comma, colon or parentheses.
- British spelling to match the rest of the course (standardise, colour, modelling).
- Maths: `$...$` inline, `$$...$$` for a displayed line. Keep formulas few and explain each symbol.
- The lesson must stand alone: do not refer to "the previous step's plot" unless it is on screen.

## File format

```js
import { md, fmt, pct } from '../../../app/runtime/md.js';

export default {
  id: 'f08-pvalue',                 // must match the file name and course.js
  title: '...',                     // must match course.js exactly
  track: 'foundations',             // foundations | maths | modelling | causal
  minutes: 12,
  question: 'The one question this lesson answers, which the learner cannot yet answer.',   // shown on the intro screen
  summary: 'Build a ..., read ..., and say ...',   // starts with a verb; shown after "After this you can"
  prereqs: ['f06-sampling-variation'],   // lesson ids from course.js, any track
  sources: [                        // shown on the completion screen
    { book: 'sr', chapter: 4, section: '4.4' },    // 'sr' | 'molak' | 'mml'; chapter required
    { note: '13 - Models With Memory' },           // note file name in the Obsidian vaults, without .md (sr and molak only)
    { text: 'free text (Foundations lessons)' },
  ],
  misconceptions: { 'my-tag': '...' },             // optional: tags not in content/misconceptions.js
  data: { d: 'rethinking/Howell1' },               // optional: key -> file under content/data (no .json)

  setup({ data, E }) { ... return ctx; },   // pure and deterministic; everything the steps need
  claims: [c => c.m === 206, ...],          // executable assertions about ctx; all must be true
  steps: [ ... ],
};
```

`md` is a tagged template that keeps LaTeX backslashes intact, so write `$\alpha$` and `$\frac{k}{m}$` normally. Inside `md`, a literal backtick is written `` \` `` and interpolation is the usual `${...}`. The small Markdown subset: paragraphs (blank line between), `**bold**`, `*italic*`, `` `code` ``, `- ` bullet lists, `1. ` numbered lists, `### ` headings, `$maths$`, `$$display maths$$`. Display maths must be a paragraph of its own (blank line before and after); inside a sentence, a list item or an `example` line use `$...$`. A display formula between numbered list items restarts the numbering. The text column is about 540px wide beside a figure: keep display formulas short or split them. For a system of equations use one display block with `\begin{gathered} ... \\ ... \end{gathered}`, not two blocks. An `explore` `goal` and a table's `rows` / `cols` may be functions of `ctx`.

**One colour per quantity.** `[[a:the slope]]` in prose and `$\qa{\beta}$` in maths take the colour of plot series 0; letters `a` to `f` are series 0 to 5 (`\qa` .. `\qf`). Use them in the `name` phase so that a term in the formula, the words about it and its mark in the figure share a colour. Colour two or three quantities, not everything. Never refer to a colour by name in the text ("the red line"): the palette follows the desktop theme. Say "the dashed line" or use the label.

`num(x, digits)` (also exported by `md.js`) gives plain text with no LaTeX: use it in widget readouts, labels and anywhere outside `$...$`. `fmt(x, digits)` formats a number for prose (integers stay integers, very small numbers become $a\times10^{b}$, so use it inside `$...$` when the value may be tiny). `pct(x, digits)` gives `"12%"`.

**`setup` rules.** It runs in the browser and in Node, twice, and both runs must give identical results, so every random draw uses a seeded generator: `new E.RNG('some-fixed-string')`. Never use `Math.random()` or dates. `ctx` may hold functions (for widgets).

### Step kinds

Every step has `kind`, `phase` and `body` (a string, or `ctx => string`). Optional on any step: `title` (a short headline; give one to most steps), `widget`, `hints: [..]` (strings or `ctx => string`), `live: (ctx, w) => md` (text under the widget that updates as it changes). Graded steps and `recall` need `id`.

| kind | Learner does | Required fields |
|---|---|---|
| `read` | reads, presses Continue | `body` |
| `predict` | commits a guess, never marked wrong | `options` with one `correct` (or `input: 'numeric'` with `answer`), and `reveal` (the explanation) |
| `explore` | reaches a goal in a widget | `widget`, `goal` (text), `done: (ctx, w) => boolean`, `solution`, `feedback.right`. The widget's initial state must not meet the goal. |
| `example` | reveals a worked solution line by line, then explains a step | `body` (the problem), `lines: [md, ...]` (2 to 6; each a string or `ctx => string`), `ask` (the why-question), `options: [{ text, correct?, why, misconception? }]` (2 to 4 candidate justifications) |
| `choice` | picks one option | `options: [{ text, correct?, why, misconception? }]` (2 to 5, exactly one correct, every one with `why`), `hints` |
| `numeric` | types a number | `answer: ctx => ({ value, tol })` (or `rel` for relative tolerance), `feedback: { right, wrong }`, `hints`; optional `unit`, `prefix`, `digits` |
| `order` | sorts items | `items` (written **in the correct order**; shown shuffled), `feedback`, `hints` |
| `table` | fills cells | `rows`, `cols`, `cells: ctx => [[{ value, tol } \| { value, given: true } \| null]]`, `feedback`, `hints` |
| `interact` | sets a widget to a state, presses Check | `widget`, `check: (ctx, w) => boolean \| { ok, msg }`, `solution: ctx => statePatch`, `feedback`, `hints`. The widget's initial state must fail `check` (or give `wrongExample`). |
| `recall` | writes from memory, compares with a model answer, rates themselves | `body` (the prompt), `model` (the model answer, 2 to 5 sentences) |
| `recap` | reads the summary | `body` (three to five points and one line pointing to what comes next); must be the last step |

`options`, `items`, `cells`, `answer`, `widget`, `solution`, `lines`, `model` may each be a value or a function of `ctx`. `feedback.right` / `feedback.wrong` are strings or `(ctx, response) => string`; for widget steps the response is the widget state `w`.

Graded kinds are `choice`, `numeric`, `order`, `table`, `interact`. Add `support: true` to an early practice step that gives extra scaffolding; learners who were strong on the prerequisites skip those steps, so the lesson must still make sense without them.

Numeric answers accept `0.25`, `25%`, `1/4` and `2.5e-3`. Choose `tol` so that sensible rounding passes (for an answer shown to three decimals, `tol` of about 0.005 to 0.015) but a wrong method does not. Prefer `numeric`, `table` and `interact` to `choice` where the answer is a number or a state: producing an answer teaches more than recognising one.

The learner can mark how sure they are before checking; you do not need to do anything for that.

## Widgets

A step's widget is `{ type, params }` or `ctx => ({ type, params })`. The widget's state `w` (its controls plus derived values) is what `done`, `check`, `live` and feedback functions receive, and `solution` returns a patch of control values.

Every control list uses the same specs:

```js
{ id: 'n', label: 'sample size', min: 2, max: 200, step: 1, value: 20 }       // slider
{ id: 'fam', label: 'prior', options: ['flat', 'step'], value: 'flat' }        // select
{ id: 'show', label: 'show the fit', type: 'toggle', value: false }            // checkbox
{ id: 'again', label: 'New sample', type: 'button' }                           // counter: w.again increments per click
{ id: 'draw', label: 'draw', type: 'stepper', min: 0, max: 20, value: 0, interval: 450 }   // frame number with previous / next / play / pause; interval = ms per frame when playing (use about 100 for 100 frames)
```

### Showing uncertainty

Bare density curves and error bars are read badly. Prefer displays that are read by counting:

- **Quantile dotplot.** `dist` with `dots: 20` (or up to 50) draws a continuous distribution as that many equally likely values; with `shade` it reports `w.dotsIn`. In `fnplot`, pass `dotplots: [{ values }]` with quantiles of posterior draws: `Array.from({ length: 20 }, (_, i) => E.summary.quantile(draws, (i + 0.5) / 20))`.
- **Icon array** (`icons` widget) for base rates and conditional probability: "of 1,000 people, 10 have the condition, 9 of those test positive".
- **Outcome draws.** To compare two or three uncertain quantities, or to show uncertainty in a fitted line, show one plausible outcome at a time: a `stepper` control whose value picks the draw in `view`. Motion starts only on Play, and can be paused.

`fnplot` `dotplots` stack upward from the bottom edge of the plot by default. To show two or more stacks, give each `base` (the y value it stands on) and `height` (the room it may fill, in y units), for example `{ values: a, base: 0, height: 0.9 }` and `{ values: b, base: 1, height: 0.9 }` with `y: [0, 2]` and `yCats` naming the lanes. They report no count: count marked dots yourself in `out`. An `explore` step's `goal` may be a function of `ctx`. Dots sit at bin centres, so a boundary line can cut through a column. Keep lines in a `code` widget under about 70 characters; longer ones are clipped.

Animate only what is itself a change over time or a transformation (a chain moving, a descent path, a grid being transformed). Everything else is a still figure.

### `fnplot`: the general chart

Use it for curves, scatter plots, bars, intervals, anything that is a function of some controls.

```js
{ type: 'fnplot', params: {
    controls: [...],
    handles: [{ id: 'cut', axis: 'x', value: 1.5, label: 'cutoff' }],   // draggable rule; axis 'x' | 'y' | 'xy' (value [x, y])
    points: [{ x, y }, ...],            // optional draggable data points, available as state.points
    xLog: false, yLog: false, height: 300,
    view: s => ({                       // s = control values + handle values (+ points); called on every change
      x: [0, 10], y: [0, 1], xLabel: '...', yLabel: '...',
      curves: [{ fn: x => ..., label, color: 0, dash: true, area: true }, { x: [...], y: [...], band: { lo: [...], hi: [...] } }],
      points: [{ xs: [...], ys: [...], color: 1, label, r: 4 }, { x, y, text: 'label' }],
      bars: { xs: [...], hs: [...], width: 1, color: 0 },           // or an array of such
      intervals: [{ y: 0, lo, hi, mid, lo2, hi2, color, label }],   // horizontal; use with yCats for forest plots
      vlines: [{ x, label, dash: true }], hlines: [{ y, label }], bands: [{ x1, x2 }],
      segments: [{ x1, y1, x2, y2 }], texts: [{ x, y, text }],
      dotplots: [{ values: [...], bins: 30, color: 1, mark: v => v > cut }],   // stacked dots, one per value (see "Showing uncertainty")
      xCats: ['A', 'B'], yCats: ['row 1', 'row 2'],                 // category labels at integer positions
      readout: md`text under the plot with **live numbers**`,
      out: { slope: 1.2 },                                          // extra values merged into w
    }),
} }
```

Colours are indices into a fixed series order: `0` accent, `1` blue, `2` yellow, `3` magenta, `4` green, `5` cyan. Use at most three or four series in one plot and give each a `label`: labelled curves are named **on the plot**, next to the line, where there is room (a legend appears otherwise; `directLabels: false` in `params` forces the legend, and `legend: [{ label, color, kind: 'line' | 'dot' | 'box', dash }]` in the `view` result replaces it with your own). A single labelled curve with nothing else labelled gets neither a label nor a legend: name it with `texts` or `view.legend` if the axis label does not already say what it is. Other options: `xTickFormat: v => String(v)` in `params` (use it for years, which otherwise print as "1,000"), and `anchor: 'start' | 'end'` on a `vlines` entry to put its label on the other side. A handle's `label` is for screen readers and is not drawn. `segments` accept `color`, `width` and `dash`; `points` accept `ring` and `opacity` (ring and filled points look alike when small, so tell series apart by label too). `dotplots` drop values outside the x range. A `predict` step may also be used after the hook, and a graded step may sit in the `name` phase: both are the clean way to break up three read steps in a row or to introduce a lesson's second idea. Write thousands separators outside `$...$` (inside maths a comma is followed by a space). A shaded area (a curve with `noLine`) is labelled as if it were a line, which can land outside the area: leave its `label` off and place the name with `texts`. Use `dash: true` on the second line so identity never depends on colour alone.

### `sim`: sampling distribution by repeated simulation

```js
{ type: 'sim', params: {
    controls: [...],                               // changing one restarts the run
    draw: (rng, s) => number | { stat, sample },   // one replicate; use the rng you are given
    seed: 1, x: [lo, hi], bins: 40, discrete: false,
    statLabel: 'sample mean', sampleLabel: 'last sample',        // sampleLabel shows the most recent `sample`
    reference: s => (x => density),                // optional theory curve (pmf for discrete)
    marks: s => [{ x, label }],
    tail: s => ({ from, dir: 'ge' | 'le' | 'abs', center, label }),   // shaded region and its share
    batches: [1, 100, 1000], max: 20000,
    n0: 3000,                                      // optional: start with this many draws already recorded (for a still figure)
} }
// w: { n, mean, sd, last, tailCount, tailFrac, ...controls }.   solution: { n: 2000 }
```

### `dist`: a probability distribution

```js
{ type: 'dist', params: {
    family: 'binomial',                            // normal, studentT, uniform, exponential, gamma, beta, binomial, poisson, hypergeometric, betaBinomial, negBinomial
    controls: [{ id: 'n', ... }, { id: 'p', ... }],// passed to the family in order, or give args: s => [...]
    x: [0, 20],                                    // or s => [lo, hi]
    shade: 'upper' | 'lower' | 'between' | 'two-sided' | 'none', handles: [3],   // draggable boundaries, state a (and b)
    compare: s => [{ family: 'normal', args: [mu, sd], label: 'normal approximation' }],   // drawn in series 2, 3, ... with a legend
    label: 'Poisson',                              // legend name of the main distribution, which is drawn in series 1 (colour letter b)
    marks: s => [{ x, label }],
} }
// w: { a, b, prob, mean, sd, ...controls }.   solution: { a: 1.645 }
```

Argument orders: `normal(mu, sd)`, `studentT(df, mu, scale)`, `uniform(a, b)`, `exponential(rate)`, `gamma(shape, rate)`, `beta(a, b)`, `binomial(n, p)`, `poisson(lam)`, `hypergeometric(N, K, n)` (N items, K successes, n drawn), `betaBinomial(n, a, b)`, `negBinomial(mu, phi)`.

### `strip`: groups of observations with a draggable threshold

```js
{ type: 'strip', params: {
    groups: [{ label: 'control', values: [...], tips: [...] }, { label: 'treated', values: [...] }],   // or s => groups
    threshold: 2, thresholdLabel: 'z threshold', x: [lo, hi], xLabel: 'empirical z', xLog: false, box: true,
    marks: s => [{ x, label }], out: (s, groups) => ({ ... }),
} }
// w: { threshold, n: [..], above: [..], frac: [..] } (one entry per group).   solution: { threshold: 2 }
```

Omit `threshold` for a plain view. Values outside `x` are drawn at the edge.

### `table2x2`: Fisher's exact test

```js
{ type: 'table2x2', params: { a: 3, b: 0, c: 24, d: 383, rows: ['exposed', 'not exposed'], cols: ['case', 'not a case'],
    alternative: 'greater', editable: true, lockMargins: false, showDist: true } }
// w: { a, b, c, d, p, oddsRatio, hitRate, baseRate, enrichment, minP, expected, N }.   solution: { a: 2, b: 1, c: 25, d: 382 }
```

`lockMargins: true` lets the learner change only cell `a` while the margins stay fixed. `minP` is the smallest p-value any table with these margins could give.

### `ptable`: ranked p-values and the BH line

```js
{ type: 'ptable', params: { p: [...], labels: [...], q0: 0.1, qMax: 1, zoom: 25, showBonferroni: true } }
// w: { q, rejections, threshold, bonferroni, raw, minQ, m }.   solution: { q: 0.32 }
```

### `heat`: heatmap

```js
{ type: 'heat', params: { rows: [...], cols: [...], values: [[...]], diverging: true, clip: [-2, 15], cellText: false, controls: [...], out: (s, values) => ({...}) } }
```

`values`, `rows`, `cols` may be functions of the state.

### `code`: read-only code excerpt

```js
{ type: 'code', params: { file: 'c16-propensity-ipw-dowhy.py', start: 1, highlight: [4], caption: 'dowhy: estimate_effect' } }
```

Put the excerpt in `content/snippets/<lesson id>-<name>.py`, copied from the source file with its true line numbers (`start`). You may also pass `text` directly. Show library code from the learner's notes when it makes an idea concrete (for example the DoWhy or EconML call that runs an estimator).

### `dag`: a causal diagram to condition on, intervene on or edit

```js
{ type: 'dag', params: {
  graph: 'Z -> X -> Y; Z -> Y',            // or { nodes, edges: [[from, to]] }
  pos: { Z: [0.5, 0], X: [0.1, 1], Y: [0.9, 1] },   // optional, unit square, y downwards; auto layout otherwise
  exposure: 'X', outcome: 'Y',             // turns on the path list and the backdoor verdict
  unobserved: ['U'], labels: { X: 'cCRE overlap' },
  mode: 'condition' | 'do' | 'edit' | 'view',   // click to adjust / intervene / add-reverse-remove arrows
  conditioned: [], intervened: [], showPaths: true, showVerdict: true,
  readout: (state, info) => md, out: (state, info) => ({ ... }),   // info.graph, info.original, info.paths
} }
```

State: `conditioned`, `intervened`, `edges`. Derived: `nOpen`, `nOpenBackdoor`, `nOpenCausal`, `dSeparated`, `validBackdoor`, `acyclic`, `nEdges`, `paths: [{ text, open, kind: 'causal'|'backdoor'|'other', blockedBy }]`. A solution patch is e.g. `{ conditioned: ['Z'] }` or `{ edges: [['A','B'], ['C','B']] }`. In `edit` mode use `out` with `E.dag` (import from `../../../engine/index.js`) to compare the learner's graph with a target, e.g. `markovEquivalent`. Exemplar: `content/lessons/causal/c10-backdoor.js`.

### `chain`: a Markov chain on a two-parameter posterior

```js
{ type: 'chain', params: {
  target: 'gaussian' | 'banana' | 'funnel' | 'bimodal' | 'ridge', targetArg: 0.9,   // see engine/mcmc.js `targets`
  sampler: 'metropolis' | 'hmc', chains: 1, seed: 1, n: 0, maxN: 2000,
  scale: 0.5, eps: 0.1, L: 15,              // defaults; controls with ids `scale`, `eps`, `L`, `sampler`, `target`, `rho` override
  controls: [{ id: 'scale', label: 'step size', min: 0.05, max: 10, step: 0.05, value: 0.05 }],
  showTrace: true, xLabel, yLabel, out: (state, result) => ({ ... }),
} }
```

Built-in buttons +1, +50, +500, Reset change `n`. Derived: `n`, `acceptRate`, `divergences`, `rhat` (needs `chains` ≥ 2 to be meaningful), `ess`, `meanX`, `meanY`, `sdX`, `sdY`. The chain is recomputed from its seed, so a solution patch such as `{ scale: 1, n: 2000 }` is deterministic. Exemplar: `content/lessons/modelling/m27-metropolis.js`.


### `linmap`: the plane under a 2×2 matrix, vectors, projection

```js
{ type: 'linmap', params: {
    mode: 'transform',                  // 'transform' | 'vectors' | 'project'
    range: 4,                           // y runs over [-range, range]; both axes share one scale
    controls: [...], readout: (s, info) => md`...`, out: (s, info) => ({ ... }),
    // mode 'transform'
    matrix: [[a, b], [c, d]],           // columns are the images of the two basis vectors
    matrixName: 'A',                    // the letter used in labels and the readout (default 'M'): match the lesson text
    columnLabels: ['u', 'v'],           // names drawn on the two column arrows (default 'î', 'ĵ')
                                        // colours: first column is series 0 (\qa, [[a:..]]), second column series 4 (\qe), grid series 1 (\qb)
    editable: true, snap: 0.25,         // drag the two column tips
    showGhost: true,                    // faint original grid behind the transformed one
    showDet: true,                      // shaded image of the unit square, labelled with its signed area
    showEigen: false,                   // real eigen-lines labelled with λ; nothing if complex or a multiple of I
    showUnitCircle: false, showSvd: false,   // image ellipse; with showSvd its semi-axes labelled σ₁, σ₂
    vectors: [{ id: 'w', value: [1, -0.5], label: 'w', color: 2, draggable: true }],   // input drawn dotted, image solid as "Mw"
    t: 1, animate: true,                // t slider, Play/Pause and Step from the identity to the matrix; animate: false hides them
    // mode 'vectors' (default vectors u = (2, 1), v = (1, 2), both draggable)
    showSum: false, showDiff: false, showAngle: false, showDot: false,
    showScaled: false, k: 2,            // draws k·u; a control with id 'k' overrides params.k
    // mode 'project' (default vectors b = (2, 3), a = (3, 1), both draggable)
    line: [1, 1],                       // fixes the direction a (not draggable)
} }
// state:   { matrix, t, <vector id>: [x, y], ...controls }
// derived: { det, trace, rank, eigen: { real, values, vectors }, singular: [s1, s2], columns: [[a, c], [b, d]],
//            images: { id: [x, y] },                                  // transform mode: M·vector
//            sum, diff, dot, angleDeg, normU, normV, scaled,          // vectors mode (null otherwise)
//            projection: { p, coef, residual, residualNorm, pNorm, bNorm } }   // project mode: p = coef·a
// solution: { matrix: [[0, -1], [1, 0]] }   or   { u: [1, 0], v: [0, 1] }   or   { b: [2, 1] }
```

Real eigenvalues come largest first with unit vectors (sign fixed so x > 0); a complex pair comes back as `[[re, im], [re, -im]]` with `vectors: []`; a defective matrix gives one vector. In vectors mode the pair has ids `u` and `v`; in project mode `b` and `a`. `readout` and `out` receive the derived values plus `matrix`. With many overlays switched on, labels can collide: turn on only what the step is about.

### `contour`: level curves with a gradient-descent path

```js
{ type: 'contour', params: {
    f: (x, y) => x * x + 4 * y * y,
    grad: (x, y) => [2 * x, 8 * y],     // optional; central differences otherwise
    x: [-3, 3], y: [-3, 3], xLabel: 'x', yLabel: 'y',
    aspect: 'equal',                    // 'equal' (default) or 'fill' (for domains with very different scales; arrows then stop looking perpendicular)
    levels: 12,                         // a count or an explicit array
    start: [-2.5, 2],                   // draggable start point
    lr: 0.1, momentum: 0, steps: 0, maxSteps: 200,   // controls with ids lr, momentum, steps override these
    controls: [...],
    optimizer: true,                    // false hides path, start point, buttons and loss plot
    probe: true,                        // a draggable point with its gradient arrow and nothing else: no buttons, no loss plot, no "start" label
                                        //   (use with lr: 0; pointLabel: 'you' names the point; snap: 0.25 snaps it). For gradients and Hessians.
    showGradient: true,                 // dashed uphill arrow and the solid step against it at the current point
    showLoss: true,                     // linked plot of f by iteration under the contours
    constraint: { g: (x, y) => x * x + y * y - 1, label: 'x² + y² = 1', start: [1, 0] },   // draws g = 0
    showLagrange: false,                // draggable point sliding on g = 0, with both gradients
    marks: [{ x: 0, y: 0, label: 'minimum' }],
    readout: (s, d) => md`...`, out: (s, d) => ({ ... }),
} }
// state:   { start: [x, y], lr, momentum, steps, c: [x, y] (constraint point, only with showLagrange), ...controls }
// derived: { path: [[x, y], ...], x, y, value, gradNorm, diverged, converged (gradNorm < 1e-3), outside, stepsTaken,
//            lagrange: { x, y, value, gradF, gradG, lambda, angleDeg, parallel } }
// solution: { lr: 0.3, steps: 50 }   or   { c: [0.707, 0.707] }
```

Built-in buttons: +1, +10, Run (pausable), Reset. The path is recomputed from `start`, `lr`, `momentum` and `steps`, so a solution patch is deterministic. `f` and the constraint are fixed when the widget is created: they cannot depend on controls.

### `icons`: icon array for natural frequencies

```js
{ type: 'icons', params: {
    total: 1000, cols: 40, block: 10,   // one icon per unit, row by row
    groups: s => [{ label: 'condition, test positive', count: 9, color: 0, shape: 'square' }, ...],   // shape 'dot' | 'ring' | 'square' | 'cross'
    rest: 'no condition, test negative',   // neutral group that takes whatever the counts leave over
    controls: [...],
    highlight: s => [0, 2],             // group indices to emphasise (others dimmed)
    readout: (s, d) => md`...`, out: (s, d) => ({ ... }),
} }
// state: { ...controls }.   derived: { counts: [...] (one per group, rest last), labels, total, sum, complete }
```

Give each group its own `shape` as well as its colour. For totals above about 400 keep to three or four groups.

### Things authors tripped over

- In `fnplot` the axis domains go **inside `view`**: `view: s => ({ x: [lo, hi], y: [lo, hi], ... })`. To hide the y axis use `yTicks: [], grid: false` in `params`.
- `fnplot` covers most modelling figures: scatter + fitted line + interval band (`curves[].band = { lo, hi }`), forest plots (`intervals`), prior/posterior curves, model-comparison plots, histograms (`bars`).
- A `check` that returns `{ ok: false, msg }` shows only `msg`; `feedback.wrong` is used when there is no `msg`.
- `predict` with `input: 'numeric'` prints "The answer is X" by itself (set `digits`), so do not repeat the number at the start of `reveal`. Predict options still need a `why` each.
- `strip` has `rowHeight`; `sim` reserves the state key `n` (name your sample-size control `size`); `heat` `clip` is fixed, so clip inside `values(state)` if it must vary.
- The validator does not run `curves[].fn`, so only the browser walk catches errors there. Always run the walk.

## Engine (`E`)

`setup({ data, E })` receives the engine. Lessons may also import from `../../../engine/index.js`.

- `new E.RNG(seed)` (seed is a number or string): `uniform()`, `unif(a, b)`, `int(n)`, `normal(mu, sd)`, `exponential(rate)`, `gamma(shape, rate)`, `beta(a, b)`, `binomial(n, p)`, `poisson(lam)`, `negBinomial(mu, phi)`, `betaBinomial(n, a, b)`, `hypergeometric(N, K, n)`, `studentT(df)`, `bernoulli(p)`, `categorical(probs)`, `shuffle(arr)`, `permutation(n)`, `sample(arr, n, replace)`, `mvnormal(mu, L)`.
- `E.dist.<family>(...)` returns `{ pdf, logpdf, cdf, quantile, mean, variance, range(), discrete?, support()? }`.
- `E.summary`: `mean, sd, variance, se, median, quantile(xs, p), pi(xs, prob), hpdi(xs, prob), min, max, argmin, argmax, sum, cor, spearman, covariance, standardize, histogram, kde, linspace, range, groupBy(rows, key), tabulate, sorted, round, ranks`.
- `E.tests`: `fisherExact([[a, b], [c, d]], alternative)` → `{ p, oddsRatio, dist, support }`; `bh(p)`, `bonferroni(p)`, `holm(p)`, `bhRejections(p, q)`; `permutationTest(x, y, { stat, reps, seed, alternative })`; `bootstrap(x, { stat, reps, seed, prob })`; `tTest(x, y)`; `meanCI(x, prob)`; `powerTwoSample(d, n, alpha)`; `zToP(z, alternative)`.
- `E.special`: `lgamma, lchoose, lbeta, logSumExp, logistic, logit, pnorm, qnorm, ibeta, igamma, erf`.

- `E.fit`: `ols(X, y)`, `olsCols([cols], y)` (adds the intercept; returns `beta, se, cov, sigma, r2, fitted, residuals`), `simpleRegression(x, y)` → `{ intercept, slope, seSlope, sigma, r2, residuals }`, `glm(X, y, { family: 'binomial' | 'poisson', trials, offset, prior: { mean, sd } })`, `logisticRegression(cols, y)`, `poissonRegression(cols, y, { offset })`, `minimize(f, x0)`, `gradient`, `hessian`, and **`quap(logPost, start, names)`** → `{ mode, se, cov, coef, sample(n, seed) → [{name: value}], interval(prob) }`: the quadratic approximation used through chapters 4 to 8 of Statistical Rethinking. Write the log posterior with `E.fit.lp`: `normal(x, mu, sd)`, `exponential(x, rate)`, `uniform`, `halfNormal`, `lognormal`, `beta`, `binomial(k, n, p)`, `binomialLogit(k, n, eta)`, `poisson(k, lam)`, `poissonLog(k, eta)`, `studentT(x, df, mu, s)`, `gammaPoisson(k, mu, phi)`, `betaBinomial(k, n, a, b)`. Put scale parameters on the log scale (`Math.exp(ls)`) so the optimiser cannot leave the support.
- `E.bayes`: `grid({ lo, hi, n, prior: p => .., likelihood: p => .. })` → `{ x, prior, likelihood, posterior }`, `sampleGrid(g, n, seed)`, `gridMean`, `gridMode`, `grid2`, conjugate updates `betaBinomialUpdate(a, b, successes, failures)`, `normalNormalUpdate`, `gammaPoissonUpdate`; from a log-likelihood matrix `ll[draw][observation]`: `lppd(ll)`, `waic(ll)` → `{ waic, pWaic, se, pointwise, penalty }`, `isLoo(ll)` (importance-sampling LOO; agrees with ArviZ PSIS on the test case to 0.2%), `compare([{ name, ic }])`; `entropy(p)`, `klDivergence(p, q)`, `logScore`; `precis(draws, prob)`, `column(draws, name)`.
- `E.mcmc`: `metropolis(logp, start, { steps, scale, seed, record })`, `hmc(logp, start, { steps, eps, L, seed, grad, record })` → `{ chain, acceptRate, divergences, trajectories }`, `leapfrog`, `rhat([chain1, chain2, ...])`, `ess(chains)`, `autocorrelation(xs, maxLag)`, `targets.{gaussian(rho), banana(b), funnel(), bimodal(sep), ridge(priorSd)}`.
- `E.dag`: `parse('A -> B <- C')`, `parents, children, ancestors, descendants`, `allPaths(g, x, y)`, `pathRoles`, `pathStatus(g, path, Z)`, `pathString`, `dSeparated(g, x, y, Z)`, `backdoorPaths`, `causalPaths`, `doGraph(g, nodes)`, `isBackdoorSet(g, x, y, Z)`, `adjustmentSets(g, x, y, { observed, minimal })`, `isFrontdoorSet(g, x, y, M)`, `isInstrument(g, z, x, y)`, `impliedIndependencies(g)`, `skeleton`, `vStructures`, `markovEquivalent(g1, g2)`, `cpdag(g)` → `{ directed, undirected }`, `equivalenceClass(g)`, `pc(nodes, indepTest)` → `{ skeleton, sepsets, colliders, directed, undirected, log }`, `oracle(g)`, `shd(a, b)`, `notearsH(W)`.
- `E.scm`: `scm({ X: { parents, f: (values, noise) => .., noise: rng => .. } })` (nodes in causal order) with `.simulate(n, seed, { do: { X: 1 } })` → `{ X: [...], ... }`, `.ate(x, y, x1, x0)`, `.counterfactual(observed, do, invert)`; `linearScm({ Y: { X: 0.5, Z: 1.2 } }, { order, sd })` adds `.totalEffect(x, y)`; `toRows(data)`.
- `E.causal` (columns in, `X` is an array of covariate columns): `naiveDifference(t, y)`, `regressionAdjust(t, y, X)` → `{ effect, se }`, `propensity(t, X)` → `{ e }`, `matching(t, y, X, { estimand: 'ATT' | 'ATC' | 'ATE', k })`, `ipw(t, y, e, { clip })` → `{ effect, weights, effectiveN }`, `smd(x, t, weights)`, `sLearner`, `tLearner`, `xLearner` (each → `{ cate, ate }`; base learners in `learners.{linear, quadratic, knn(k), logistic}`), `aipw(t, y, mu1, mu0, e)`, `doublyRobust(t, y, X, { wrongOutcome, wrongPropensity })`, `dml(t, y, X, { crossFit, folds })`, `iv(z, x, y)` → `{ effect, firstStage, reducedForm, fStat }`, `frontdoorLinear(x, m, y)`, `syntheticControl(treated, donors, pre)`, `partialCorrelation`, `fisherZ(x, y, Z)` → `{ r, p }`, `ciTest(data, alpha)` (for `E.dag.pc`), `anmDirection(x, y)`, `lingamDirection(x, y)`, `excessKurtosis`, `bicDag(g, data)`, `upliftCurve(score, t, y)`, `causalTree(t, y, X, { depth, names })`.
- `E.linalg`, `E.optim`, `E.ml`: see "Engine for the maths track" below.

The fitting, Bayesian and causal modules are tested against statsmodels, ArviZ, networkx and known-truth simulations (`test/engine/models.test.mjs`).

All of these are tested against scipy and statsmodels (`test/engine/`). Read the source in `engine/` for exact signatures.


### Engine for the maths track

Conventions: vectors are arrays, matrices are arrays of rows. A "list of vectors" (bases, eigenvectors, PCA components) is an array of vectors, so `vectors[k]` is one vector. `U` and `V` from `svd` and `Q` from `qr` are matrices whose **columns** are the vectors. All of this is tested against numpy, scipy and scikit-learn (`test/engine/mml.test.mjs`).

`E.linalg` (besides `zeros, eye, transpose, dot, matvec, add, sub, scale, norm, matmul, cholesky, solve, inverse, logdet, expm, trace, diag, design(cols)`):

```
det(A) -> number
rank(A, tol?) -> int
rref(A, tol?) -> { R, pivots }        // pivots = pivot column indices
nullSpace(A) -> [v, ...]              // one basis vector per free column (free entry = 1); [] if trivial
columnSpace(A) -> [v, ...]            // the pivot columns of A
gramSchmidt(vectors) -> [q, ...]      // orthonormal; drops zero and dependent vectors
qr(A) -> { Q, R }                     // thin; diag(R) >= 0
eigSym(A) -> { values, vectors }      // symmetric A; values descending; vectors[k] unit, largest-|component| positive
eig2(A) -> { values: [{re, im}, {re, im}], vectors: [[x,y]|null, [x,y]|null], real }
        // real: values descending; defective (a shear) -> [v, null]; complex pair -> vectors [null, null]
svd(A) -> { U, S, V }                 // thin; S descending; A = U diag(S) V'
lowRank(A, k) -> matrix               // best rank-k approximation
pinv(A) -> matrix
project(b, basisVectors) -> { p, coords, residual }   // p = sum coords[i] * basis[i]
projectionMatrix(basisVectors) -> matrix
rotation2(theta) -> [[c, -s], [s, c]]
angle(a, b) -> radians in [0, pi]
outer(a, b) -> matrix;  frobenius(A), spectralNorm(A) -> number
isPosDef(A) -> boolean
changeOfBasis(A, B) -> inverse(B) A B
pnorm(v, p = 2) -> number             // p = 1, 2, Infinity
```

`project`, `solve` and `inverse` return floats (2.0000000001 for integer inputs): round or format before interpolating. `add`, `sub` and `scale` work on vectors only (on matrices they give NaN rows): map over rows for matrices. When two components of a singular vector tie in size, its sign is arbitrary: assert only sign-invariant products. `det` of a numerically singular matrix can come out near 1e-16 instead of exactly 0: compare with a tolerance. Rank decisions use a relative threshold of 1e-10.

`E.optim`:

```
gradientDescent(f, x0, { grad, lr = 0.1, steps = 100, momentum = 0, tol = 1e-8 })
  -> { x, path: [x0, x1, ...], values: [f(x0), ...], converged, diverged }     // f and grad take one array; never throws; tol: 0 takes every step
sgd(gradI, n, x0, { lr = 0.01, epochs = 10, batch = 1, seed = 1 }) -> { x, path }   // gradI(x, i) = gradient of term i
lineSearch(f, x, d, { grad }) -> { t, x, value, ok }                            // Armijo backtracking
newton(f, x0, { grad, hess, steps = 50, damped = false }) -> { x, path, values, converged }
lagrange2(f, g, [x, y], opts) -> { x: [x, y], lambda, value, converged }        // L = f + lambda g; accurate to about 1e-6; finds the stationary point nearest the start
isConvexOnSegment(f, a, b, n = 50) -> { convex, chord, maxGap, t }              // a finite-grid check: can refute convexity, not prove it
quadratic(A, b, c = 0) -> { f, grad, hess, min, minValue }                      // f(x) = x'Ax/2 - b'x + c
```

`E.ml`:

```
covariance(X) -> matrix                                  // rows are observations; n - 1 denominator
standardise(X) -> { Z, mean, sd }
pca(X, k = d) -> { mean, components, variances, explained, totalVariance, scores, reconstruct(q = k) }
mvnLogPdf(x, mu, Sigma), mvnPdf(x, mu, Sigma) -> number
gaussianMarginal(mu, Sigma, idx) -> { mu, Sigma }
gaussianConditional(mu, Sigma, idxGiven, valuesGiven) -> { mu, Sigma, idx }
gmmEStep(X, { weights, means, covs }) -> { resp, logLik }       // resp[i][k]
gmmMStep(X, resp) -> { weights, means, covs }
gmmEM(X, K, { init, steps = 50, seed = 1 }) -> { weights, means, covs, resp, logLik, history }
  // X: rows, or an array of numbers (then means are numbers and covs are variances). history[t] = parameters after t M-steps; logLik[t] likewise
kernels = { linear, poly(d = 2, c = 1), rbf(gamma = 1) }         // each (a, b) => number
svmLinear(X, y, { C = 1 }) -> { w, b, margin, support, alphas, decision(x) }   // y in {-1, +1}; margin = 1 / |w|; C: Infinity = hard margin
svmKernel(X, y, { C = 1, kernel }) -> { alphas, b, support, decision(x) }
polyFeatures(x, degree) -> [1, x, ..., x^degree]  (a matrix of such rows for an array)
mle.gaussian(xs) -> { mu, sigma };  mle.linear(Phi, y) -> { theta, sigma2 }
mapLinear(Phi, y, lambda) -> theta                               // ridge
bayesLinReg(Phi, y, { alpha = 1, beta = 1 }) -> { mean, cov, logEvidence, predict(phi) -> { mean, variance, epistemic } }
ad.value(x, name?), ad.add/sub/mul/div(a, b), ad.pow(a, p), ad.neg/exp/log/sin/cos/tanh/sigmoid(a) -> node { op, value, grad, inputs }
ad.backward(out);  ad.trace(out) -> [{ id, op, value, grad, inputs: [ids], name? }, ...] (inputs first, output last);  ad.grad(fn, x) -> gradient array
```

SVMs and EM are meant for a few hundred points at most. EM finds a local optimum from its start: fix `init` or `seed`.

## Data

### Statistical Rethinking datasets

`content/data/rethinking/` holds the book's public datasets in the same `{ columns, rows }` format (`toRows` them as usual): `Howell1`, `WaffleDivorce`, `milk`, `foxes`, `rugged` (5 columns), `tulips`, `chimpanzees`, `UCBadmit`, `Kline`, `Kline2`, `reedfrogs`, `Trolley` (9 columns, 9,930 rows), `cherry_blossoms`, `Lynx_Hare`, `bangladesh`, `Panda_nuts`. Load with `data: { d: 'rethinking/Howell1' }`. Missing values are `null`. Datasets not in this list are not available: simulate a labelled stand-in with a seeded generator instead, and say in the lesson that it is simulated.

Fit models in `setup()` with `E.fit.quap`, `E.fit.glm` or `E.bayes.grid` and compare with the numbers printed in the learner's notes; say so in your report when they differ.

### Posteriors that need real MCMC

Multilevel and other models that the quadratic approximation cannot handle are fitted with PyMC at build time, never in the lesson. Add `tools/precompute/<lesson-id>.py` (copy `tools/precompute/m38-partial-pooling.py`; helpers in `tools/precompute/lib.py`), run it with `pixi run python tools/precompute/<lesson-id>.py`, and load the result with `data: { post: 'precomputed/<lesson-id>' }`. The file holds `draws[name]` (500 thinned draws, trailing dimensions kept), `summary[name] = { mean, sd, rhat_max }` and `extra`. `save()` refuses a fit whose worst R-hat is 1.02 or more. Use fixed `random_seed`s. Keep files small (a few hundred KB).

## Check your lesson

```sh
cd ~/Work/octopi
/usr/bin/node tools/validate.mjs <id-fragment>          # schema, claims, maths, solutions; must print ✓ with no errors
pixi run python tools/walk.py --shots <id-fragment>     # plays every step in a headless browser; screenshots in shots/
pixi run python tools/walk.py --shots --narrow <id-fragment>   # the same at 720px, where the figure stacks under the text
```

Fix every error. Treat warnings as prompts to reconsider. Then **look at the screenshots** (`shots/<id>-NN.png`, `-wrong.png`, `-done.png`) for every widget step: check that labels do not collide, the axes make sense, the text fits, and the picture actually shows the idea.

Do not edit anything outside your own lesson files, their snippets and their precompute scripts. If a widget or engine function is missing something you need, first try to do it inside the lesson (`fnplot`'s `view` can draw almost anything); otherwise report what is missing.
