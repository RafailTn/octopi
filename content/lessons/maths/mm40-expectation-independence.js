import { md, fmt, num } from '../../../app/runtime/md.js';

// Summaries of a joint probability table T[i][j] = p(X = xs[i], Y = ys[j]).
function stats(T, xs = [0, 1, 2], ys = [0, 1, 2]) {
  const px = T.map(row => row.reduce((a, b) => a + b, 0));
  const py = ys.map((_, j) => T.reduce((a, row) => a + row[j], 0));
  const E = (g) => T.reduce((a, row, i) => a + row.reduce((b, p, j) => b + g(xs[i], ys[j]) * p, 0), 0);
  const EX = E(x => x), EY = E((x, y) => y), EX2 = E(x => x * x), EY2 = E((x, y) => y * y), EXY = E((x, y) => x * y);
  const VX = EX2 - EX * EX, VY = EY2 - EY * EY, cov = EXY - EX * EY;
  return { px, py, EX, EY, EX2, EY2, EXY, VX, VY, cov, ESum: E((x, y) => x + y), VSum: E((x, y) => (x + y) ** 2) - E((x, y) => x + y) ** 2 };
}

export default {
  id: 'mm40-expectation-independence',
  title: 'Expectation, variance and independence',
  track: 'maths',
  minutes: 14,
  question: 'You know the average of each of two quantities. When is that enough to know the average and the spread of their sum, and what does "independent" have to mean for it to be enough?',
  summary: 'State the sum and product rules, compute expectations, variances and covariances from a joint distribution, and tell independence apart from zero covariance and from conditional independence.',
  prereqs: ['f02-conditional', 'f05-summaries'],
  sources: [
    { book: 'mml', chapter: 6, section: '6.1' },
    { book: 'mml', chapter: 6, section: '6.3' },
    { book: 'mml', chapter: 6, section: '6.4.1' },
    { book: 'mml', chapter: 6, section: '6.4.3' },
    { book: 'mml', chapter: 6, section: '6.4.4' },
    { book: 'mml', chapter: 6, section: '6.4.5' },
  ],
  misconceptions: {
    'linearity-needs-independence': 'Thinking the expectation of a sum equals the sum of expectations only for independent variables',
    'expectation-multiplies': 'Assuming E[XY] = E[X] E[Y] without independence',
    'zero-cov-independent': 'Taking zero covariance for independence',
    'cond-indep-is-indep': 'Thinking variables that are independent given a third one are independent overall',
  },

  setup() {
    const vals = [0, 1, 2];
    // Coffee and cake: X = coffees, Y = cakes bought by one customer (invented shares per 100 customers).
    const H = [[22, 7, 1], [23, 22, 5], [5, 11, 4]].map(r => r.map(v => v / 100));
    const h = stats(H);
    // The table with the same row and column totals and no association: p(x) p(y).
    const P = h.px.map(a => h.py.map(b => a * b));
    const mix = s => P.map((row, i) => row.map((p, j) => p + s * (H[i][j] - p)));
    const at = s => stats(mix(s));
    const minCell = [-1, 1].map(s => Math.min(...mix(s).flat()));
    const condCake = H[2][1] / h.px[2];

    // Worked example: rain in the morning (X) and in the afternoon (Y), 1 = rain.
    const R = [[0.4, 0.1], [0.2, 0.3]];
    const r = stats(R, [0, 1], [0, 1]);

    // Supported practice: a fair die.
    const dieEX = 3.5, dieEX2 = [1, 2, 3, 4, 5, 6].reduce((a, x) => a + x * x / 6, 0);
    const dieVar = dieEX2 - dieEX * dieEX;

    // Unsupported practice: the bill, 3 per coffee and 2 per cake.
    const a = 3, b = 2;
    const bill = { mean: a * h.EX + b * h.EY, var: a * a * h.VX + b * b * h.VY + 2 * a * b * h.cov };
    bill.noCov = a * a * h.VX + b * b * h.VY;

    // Conditional independence: two smoke alarms that each react to a fire.
    const al = { pf: 0.1, hit: 0.9, falseRate: 0.05 };
    al.both = al.pf * al.hit ** 2 + (1 - al.pf) * al.falseRate ** 2;
    al.one = al.pf * al.hit + (1 - al.pf) * al.falseRate;
    al.prod = al.one ** 2;
    al.bothGivenFire = al.hit ** 2;

    // Transfer: a token that stays in the centre of a 3 x 3 board or moves one square (no diagonals).
    const D = [[0, 0.2, 0], [0.2, 0.2, 0.2], [0, 0.2, 0]];
    const d = stats(D);

    return { vals, H, h, P, mix, at, minCell, condCake, R, r, dieEX, dieEX2, dieVar, a, b, bill, al, D, d };
  },

  claims: [
    c => Math.abs(c.h.px[0] - 0.3) < 1e-12 && Math.abs(c.h.px[1] - 0.5) < 1e-12 && Math.abs(c.h.px[2] - 0.2) < 1e-12,
    c => Math.abs(c.h.py[0] - 0.5) < 1e-12 && Math.abs(c.h.py[1] - 0.4) < 1e-12 && Math.abs(c.h.py[2] - 0.1) < 1e-12,
    c => Math.abs(c.h.EX - 0.9) < 1e-12 && Math.abs(c.h.EY - 0.6) < 1e-12 && Math.abs(c.h.EX2 - 1.3) < 1e-12,
    c => Math.abs(c.h.EXY - 0.7) < 1e-12 && Math.abs(c.h.cov - 0.16) < 1e-12 && Math.abs(c.h.VX - 0.49) < 1e-12 && Math.abs(c.h.VY - 0.44) < 1e-12,
    c => Math.abs(c.h.VSum - (c.h.VX + c.h.VY + 2 * c.h.cov)) < 1e-12,
    // every table on the slider is a valid distribution with the same margins, and the same mean of the total
    c => c.minCell.every(m => m >= 0) && [-1, -0.5, 0, 0.5, 1].every(s => Math.abs(c.at(s).ESum - c.h.ESum) < 1e-12 && Math.abs(c.at(s).VX - c.h.VX) < 1e-12),
    // covariance is zero only at s = 0, where the table factorises; it starts non-zero
    c => Math.abs(c.at(0).cov) < 1e-12 && Math.abs(c.at(1).cov - 0.16) < 1e-12 && Math.abs(c.at(-1).cov + 0.16) < 1e-12,
    c => Math.abs(c.condCake - 0.55) < 1e-12,
    c => Math.abs(c.r.EX - 0.5) < 1e-12 && Math.abs(c.r.EY - 0.4) < 1e-12 && Math.abs(c.r.EXY - 0.3) < 1e-12 && Math.abs(c.r.cov - 0.1) < 1e-12,
    c => Math.abs(c.r.VX - 0.25) < 1e-12 && Math.abs(c.r.VY - 0.24) < 1e-12 && Math.abs(c.r.VSum - 0.69) < 1e-12,
    c => Math.abs(c.dieEX2 - 91 / 6) < 1e-12 && Math.abs(c.dieVar - 35 / 12) < 1e-12,
    c => Math.abs(c.bill.var - 8.09) < 1e-9 && Math.abs(c.bill.noCov - 6.17) < 1e-9 && Math.abs(c.bill.mean - 3.9) < 1e-12,
    c => Math.abs(c.al.both - 0.08325) < 1e-12 && Math.abs(c.al.one - 0.135) < 1e-12 && Math.abs(c.al.prod - 0.018225) < 1e-12,
    // the token: zero covariance, yet the table does not factorise
    c => Math.abs(c.d.cov) < 1e-12 && Math.abs(c.d.px[1] * c.d.py[1] - 0.36) < 1e-12 && c.D[0][0] === 0 && Math.abs(c.d.px[0] * c.d.py[0] - 0.04) < 1e-12,
  ],

  steps: [
    {
      kind: 'read', phase: 'hook',
      title: 'Coffee and cake',
      body: c => md`
A café records what each customer buys. Write $X$ for the number of coffees (0, 1 or 2) and $Y$ for the number of cakes (0, 1 or 2). The table gives the **joint distribution** $p(x, y)$: the probability that a random customer buys exactly $x$ coffees and $y$ cakes. The shares are invented.

Each cell is one combination, and all nine add up to 1. For example $p(1, 1) = ${fmt(c.H[1][1], 2)}$: ${fmt(100 * c.H[1][1], 0)} customers in 100 buy one of each.

Customers who buy more coffee tend to buy more cake: the large shares run from the top left to the bottom right.`,
      widget: c => ({
        type: 'heat',
        params: {
          rows: c.vals.map(x => `${x} coffee${x === 1 ? '' : 's'}`), cols: c.vals.map(y => `${y} cake${y === 1 ? '' : 's'}`),
          values: c.H, cellText: true, digits: 2, clip: [0, 0.3], cellHeight: 34,
        },
      }),
    },
    {
      kind: 'predict', phase: 'hook',
      title: 'Items per customer',
      body: c => md`
From the table, a customer buys on average ${fmt(c.h.EX, 1)} coffees and ${fmt(c.h.EY, 1)} cakes.

The total number of items a customer buys is $X + Y$. What is its average?`,
      options: c => [
        { text: `${fmt(c.h.ESum, 1)}, however coffee and cake are paired`, correct: true, why: md`Averages add, whatever the pairing. The figure next lets you change the pairing and watch.` },
        { text: `${fmt(c.h.ESum, 1)} only if coffee and cake were bought independently; here it will be different`, misconception: 'linearity-needs-independence', why: md`A common belief. Adding averages needs no assumption about how the two go together.` },
        { text: 'It cannot be found without multiplying the cells of the table together', misconception: 'expectation-multiplies', why: md`Products of the two variables matter for the spread of the total, not for its average.` },
      ],
      reveal: md`Next you will change how coffee and cake go together, keeping each one's own shares fixed, and watch both the average and the spread of the total.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'Change the pairing',
      body: c => md`
The slider changes how coffee and cake are paired while keeping every row total and every column total fixed (shown in the labels). At 1 the table is the café's; at −1 coffee drinkers tend to skip cake.

The readout gives the average of the total, its **variance** (the average squared distance from its own average, the probability version of the variance you know from data), and the sum of the two separate variances.`,
      widget: c => ({
        type: 'heat',
        params: {
          rows: c.vals.map(x => `${x} coffee${x === 1 ? '' : 's'} (${num(c.h.px[x], 2)})`),
          cols: c.vals.map(y => `${y} cake${y === 1 ? '' : 's'} (${num(c.h.py[y], 2)})`),
          controls: [{ id: 's', label: 'how strongly coffee and cake go together', min: -1, max: 1, step: 0.25, value: 1 }],
          values: s => c.mix(s.s), cellText: true, digits: 3, clip: [0, 0.3], cellHeight: 34,
          readout: s => {
            const t = c.at(s.s);
            return md`average of $X + Y$: **${num(t.ESum, 2)}** · variance of $X + Y$: **${num(t.VSum, 3)}** · variance of $X$ + variance of $Y$: **${num(t.VX + t.VY, 3)}**`;
          },
          out: s => { const t = c.at(s.s); return { cov: t.cov, vsum: t.VSum, esum: t.ESum }; },
        },
      }),
      goal: 'Find the pairing at which the variance of the total equals the sum of the two separate variances.',
      done: (c, w) => Math.abs(w.cov) < 1e-9,
      solution: () => ({ s: 0 }),
      hints: [md`Watch the two variance numbers in the readout as you move the slider. Which one changes?`],
      feedback: {
        right: c => md`
At 0 the two match. The average of the total never moved from ${fmt(c.h.ESum, 1)}: that settles the prediction. The variance did move: from ${fmt(c.at(-1).VSum, 2)} at −1 to ${fmt(c.at(1).VSum, 2)} at 1.

Check one cell at this setting: $p(0, 0) = ${fmt(c.P[0][0], 2)} = ${fmt(c.h.px[0], 1)} \times ${fmt(c.h.py[0], 1)}$, the row total times the column total. Every cell is such a product. That is what **independence** will mean.`,
      },
    },
    {
      kind: 'choice', phase: 'name', id: 'event-family',
      title: 'Which questions can the till answer?',
      body: md`A **probability space** $(\Omega,\mathcal F,P)$ specifies outcomes, events and their probabilities. In the café table $\Omega$ contains all coffee and cake count pairs. The **event family** $\mathcal F$ contains the whole space and is closed under complements and countable unions. The **probability measure** $P$ is nonnegative, gives the whole space mass one and adds over countably many disjoint events.

Suppose the till saves only whether anyone bought cake per transaction. Which event belongs to the family generated by that yes/no record?`,
      options: [
        { text: 'The customer bought no cake', correct: true, why: md`This is the complement of buying cake. Add the probabilities in the zero-cake column.` },
        { text: 'The customer bought exactly one cake', why: md`One and two cakes produce the same yes record. This event splits that group.` },
        { text: 'The customer bought two coffees', why: md`Coffee counts can differ within either group. The record cannot distinguish them.` },
      ],
      hints: [md`An event you can recognise must include or exclude each entire group.`],
    },
    {
      kind: 'read', phase: 'name',
      title: 'The two rules of probability',
      body: c => md`
Everything here rests on two rules, for any two random variables.

The **sum rule** (marginalisation) gets the distribution of one variable by summing the joint over the other, or integrating it when the other is continuous:

$$\qa{p(x)} = \sum_y p(x, y) \qquad \text{or} \qquad \qa{p(x)} = \int p(x, y)\,dy$$

In the table, [[a:the row total]] is a sum rule: $p(X = 2) = ${c.H[2].map(v => fmt(v, 2)).join(' + ')} = ${fmt(c.h.px[2], 2)}$.

The **product rule** splits a joint into a marginal and a conditional, in either order:

$$p(x, y) = p(y \mid x)\,p(x) = p(x \mid y)\,p(y)$$

So $p(Y = 1 \mid X = 2) = ${fmt(c.H[2][1], 2)} / ${fmt(c.h.px[2], 2)} = ${fmt(c.condCake, 2)}$. For discrete variables the $p$'s are probabilities; for continuous ones they are densities. Bayes' rule is the product rule written both ways and divided.`,
    },
    {
      kind: 'read', phase: 'name',
      title: 'Expectation: a probability-weighted average',
      body: c => md`
The **expectation** of a function $g$ of $X$ weights each value by its probability:

$$\mathbb{E}[g(X)] = \sum_x g(x)\,\qb{p(x)} \qquad \text{or} \qquad \int g(x)\,\qb{p(x)}\,dx$$

With $g(x) = x$ it is the **mean**: $\mathbb{E}[X] = 0 \times ${fmt(c.h.px[0], 1)} + 1 \times ${fmt(c.h.px[1], 1)} + 2 \times ${fmt(c.h.px[2], 1)} = ${fmt(c.h.EX, 1)}$. For a function of both variables, sum over every cell: $\mathbb{E}[g(X, Y)] = \sum_x \sum_y g(x, y)\,p(x, y)$.

**Linearity.** Take $g = x + y$. Split the double sum and apply the sum rule to each half:

$$\mathbb{E}[X + Y] = \sum_x x \sum_y p(x, y) + \sum_y y \sum_x p(x, y) = \mathbb{E}[X] + \mathbb{E}[Y]$$

Nothing about how $X$ and $Y$ are paired was used. In general $\mathbb{E}[aX + bY + c] = a\,\mathbb{E}[X] + b\,\mathbb{E}[Y] + c$.`,
    },
    {
      kind: 'numeric', phase: 'name', id: 'expect-square',
      title: 'The expectation of a square',
      body: c => md`
A customer buys $X$ coffees with $p(X = 0) = ${fmt(c.h.px[0], 1)}$, $p(X = 1) = ${fmt(c.h.px[1], 1)}$ and $p(X = 2) = ${fmt(c.h.px[2], 1)}$, so $\mathbb{E}[X] = ${fmt(c.h.EX, 1)}$.

Using $\mathbb{E}[g(X)] = \sum_x g(x)\,p(x)$ with $g(x) = x^2$, find $\mathbb{E}[X^2]$.`,
      answer: c => ({ value: c.h.EX2, tol: 0.005 }),
      hints: [md`Square each value first, then weight by its probability: $0^2 \times \dots + 1^2 \times \dots + 2^2 \times \dots$`],
      feedback: {
        right: c => md`$0 \times ${fmt(c.h.px[0], 1)} + 1 \times ${fmt(c.h.px[1], 1)} + 4 \times ${fmt(c.h.px[2], 1)} = ${fmt(c.h.EX2, 1)}$. This is not $(\mathbb{E}[X])^2 = ${fmt(c.h.EX ** 2, 2)}$: the expectation of a square is not the square of the expectation. The gap between the two is the variance, next.`,
        wrong: c => md`Square the values, not the mean: $\mathbb{E}[X^2] = 0^2 \times ${fmt(c.h.px[0], 1)} + 1^2 \times ${fmt(c.h.px[1], 1)} + 2^2 \times ${fmt(c.h.px[2], 1)}$. Squaring ${fmt(c.h.EX, 1)} gives a different number.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'Variance and covariance are expectations',
      body: c => md`
With $\mu_X = \mathbb{E}[X]$, the **variance** and the **covariance** are expectations of squared and multiplied deviations:

$$\operatorname{Var}[X] = \mathbb{E}[(X - \mu_X)^2] = \qa{\mathbb{E}[X^2] - \mu_X^2}$$

$$\operatorname{Cov}[X, Y] = \mathbb{E}[(X - \mu_X)(Y - \mu_Y)] = \qb{\mathbb{E}[XY] - \mu_X \mu_Y}$$

The second forms follow by expanding and using linearity. For the café: $\operatorname{Var}[X] = \qa{${fmt(c.h.EX2, 1)} - ${fmt(c.h.EX, 1)}^2 = ${fmt(c.h.VX, 2)}}$ and $\operatorname{Cov}[X, Y] = \qb{${fmt(c.h.EXY, 1)} - ${fmt(c.h.EX, 1)} \times ${fmt(c.h.EY, 1)} = ${fmt(c.h.cov, 2)}}$.

Two consequences:

$$\operatorname{Var}[aX + b] = a^2 \operatorname{Var}[X]$$

$$\operatorname{Var}[X + Y] = \operatorname{Var}[X] + \operatorname{Var}[Y] + 2\operatorname{Cov}[X, Y]$$

The covariance term is what moved in the figure. The sample variance of data is the same idea with each data point given weight $1/n$ (or $1/(n-1)$).`,
    },
    {
      kind: 'read', phase: 'name',
      title: 'Independence and conditional independence',
      body: md`
$X$ and $Y$ are **independent** when the joint factorises in every cell:

$$p(x, y) = p(x)\,p(y) \quad \text{for all } x, y$$

By the product rule this is the same as $p(y \mid x) = p(y)$: learning $x$ tells you nothing about $y$. Then $\mathbb{E}[XY] = \mathbb{E}[X]\,\mathbb{E}[Y]$, so the covariance is 0 and variances add. **The converse fails**: covariance only detects a straight-line trend.

$X$ and $Y$ are **conditionally independent given** $Z$, written $X \perp\!\!\!\perp Y \mid Z$, when the joint factorises once $z$ is fixed, for every value $z$:

$$p(x, y \mid z) = p(x \mid z)\,p(y \mid z)$$

Equivalently $p(x \mid y, z) = p(x \mid z)$: once you know $z$, $y$ adds nothing about $x$. Neither kind of independence implies the other.`,
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example: rain, twice a day',
      body: c => md`
On a random day, $X = 1$ if it rains in the morning and $Y = 1$ if it rains in the afternoon (0 otherwise). The joint distribution is $p(0, 0) = ${c.R[0][0]}$, $p(0, 1) = ${c.R[0][1]}$, $p(1, 0) = ${c.R[1][0]}$, $p(1, 1) = ${c.R[1][1]}$.

Find the variance of $X + Y$, the number of rainy half-days.`,
      lines: [
        c => md`Sum rule: $p(X = 1) = ${c.R[1][0]} + ${c.R[1][1]} = ${fmt(c.r.px[1], 1)}$ and $p(Y = 1) = ${c.R[0][1]} + ${c.R[1][1]} = ${fmt(c.r.py[1], 1)}$.`,
        c => md`Means: for a 0/1 variable, $\mathbb{E}[X] = 0 \times p(X = 0) + 1 \times p(X = 1)$, so $\mathbb{E}[X] = ${fmt(c.r.EX, 1)}$ and $\mathbb{E}[Y] = ${fmt(c.r.EY, 1)}$.`,
        c => md`Variances: $X^2 = X$ for a 0/1 variable, so $\operatorname{Var}[X] = ${fmt(c.r.EX, 1)} - ${fmt(c.r.EX, 1)}^2 = ${fmt(c.r.VX, 2)}$ and $\operatorname{Var}[Y] = ${fmt(c.r.EY, 1)} - ${fmt(c.r.EY, 1)}^2 = ${fmt(c.r.VY, 2)}$.`,
        c => md`$XY$ is 1 only in the cell $(1, 1)$, so $\mathbb{E}[XY] = ${fmt(c.r.EXY, 1)}$ and $\operatorname{Cov}[X, Y] = ${fmt(c.r.EXY, 1)} - ${fmt(c.r.EX, 1)} \times ${fmt(c.r.EY, 1)} = ${fmt(c.r.cov, 2)}$.`,
        c => md`$\operatorname{Var}[X + Y] = ${fmt(c.r.VX, 2)} + ${fmt(c.r.VY, 2)} + 2 \times ${fmt(c.r.cov, 2)} = ${fmt(c.r.VSum, 2)}$. Not independent: $p(1, 1) = ${c.R[1][1]}$ but $p(X = 1)\,p(Y = 1) = ${fmt(c.r.px[1] * c.r.py[1], 2)}$.`,
      ],
      ask: md`Lines 1 to 3 used only the row and column totals, but line 4 needed a cell of the joint table. Why?`,
      options: c => [
        { text: 'A mean or variance of one variable is an expectation over its marginal. The product XY depends on both values at once, so its expectation is a sum over the joint cells, which the totals do not fix', correct: true, why: md`Many tables share these totals; the figure with the slider showed a whole family of them. They agree on $\mathbb{E}[X]$, $\operatorname{Var}[X]$ and $\mathbb{E}[X + Y]$, but not on $\mathbb{E}[XY]$.` },
        { text: 'It did not need to: the mean of XY always equals the product of the two means, and the cell only confirms it', misconception: 'expectation-multiplies', why: md`Here $\mathbb{E}[X]\,\mathbb{E}[Y] = ${fmt(c.r.EX * c.r.EY, 2)}$ but $\mathbb{E}[XY] = ${fmt(c.r.EXY, 1)}$. The product of the means equals the mean of the product only for uncorrelated variables, which these are not.` },
        { text: 'Lines 1 to 3 assumed morning and afternoon rain were independent, and line 4 drops that assumption', misconception: 'linearity-needs-independence', why: md`No line assumed independence. Marginals, means and variances of one variable come from the sum rule alone, whatever the pairing.` },
      ],
    },
    {
      kind: 'numeric', phase: 'practice', id: 'die-variance', support: true,
      title: 'Variance by the shortcut',
      body: c => md`
A fair six-sided die shows $X \in \{1, 2, 3, 4, 5, 6\}$, each with probability $1/6$. Its mean is $\mathbb{E}[X] = ${c.dieEX}$.

Use $\operatorname{Var}[X] = \mathbb{E}[X^2] - (\mathbb{E}[X])^2$, with $\mathbb{E}[X^2] = \sum_x x^2\,p(x)$, to find the variance.`,
      answer: c => ({ value: c.dieVar, tol: 0.01 }),
      digits: 3,
      hints: [md`$\mathbb{E}[X^2] = (1 + 4 + 9 + 16 + 25 + 36)/6$.`, c => md`That is $${fmt(c.dieEX2, 3)}$. Subtract $${c.dieEX}^2$.`],
      feedback: {
        right: c => md`$\mathbb{E}[X^2] = 91/6 = ${fmt(c.dieEX2, 3)}$, so $\operatorname{Var}[X] = ${fmt(c.dieEX2, 3)} - ${fmt(c.dieEX ** 2, 2)} = ${fmt(c.dieVar, 3)}$, an SD of ${fmt(Math.sqrt(c.dieVar), 2)}.`,
        wrong: c => md`First the average of the squares, $91/6 = ${fmt(c.dieEX2, 3)}$; then subtract the square of the average, $${c.dieEX}^2 = ${fmt(c.dieEX ** 2, 2)}$.`,
      },
    },
    {
      kind: 'numeric', phase: 'practice', id: 'bill-variance',
      title: 'The spread of the bill',
      body: c => md`
At a café a coffee costs ${c.a} and a cake costs ${c.b} (in pounds), so a customer's bill is $${c.a}X + ${c.b}Y$ for $X$ coffees and $Y$ cakes.

You know $\operatorname{Var}[X] = ${fmt(c.h.VX, 2)}$, $\operatorname{Var}[Y] = ${fmt(c.h.VY, 2)}$ and $\operatorname{Cov}[X, Y] = ${fmt(c.h.cov, 2)}$. What is the variance of the bill?`,
      answer: c => ({ value: c.bill.var, tol: 0.02 }),
      unit: 'pounds²',
      hints: [md`Treat $3X$ and $2Y$ as the two variables being added. Scaling multiplies a variance by the square of the factor.`, md`$\operatorname{Cov}[aX, bY] = ab\,\operatorname{Cov}[X, Y]$, so the cross term is $2 \times 3 \times 2 \times \operatorname{Cov}[X, Y]$.`],
      feedback: {
        right: c => md`$${c.a}^2 \times ${fmt(c.h.VX, 2)} + ${c.b}^2 \times ${fmt(c.h.VY, 2)} + 2 \times ${c.a} \times ${c.b} \times ${fmt(c.h.cov, 2)} = ${fmt(c.bill.var, 2)}$. Leaving out the covariance would give ${fmt(c.bill.noCov, 2)}, too small, because customers who buy more coffee also tend to buy more cake. The mean bill, by linearity, is ${fmt(c.bill.mean, 2)} whatever the covariance.`,
        wrong: c => md`$\operatorname{Var}[aX + bY] = a^2\operatorname{Var}[X] + b^2\operatorname{Var}[Y] + 2ab\operatorname{Cov}[X, Y]$. The factors are squared on the variances, and the covariance term is not optional here: it is ${fmt(c.h.cov, 2)}, not 0.`,
      },
    },
    {
      kind: 'numeric', phase: 'practice', id: 'alarms-both',
      title: 'Two alarms and a fire',
      body: c => md`
A house has two smoke alarms. On a given night there is a fire with probability ${fmt(c.al.pf, 1)}. In a fire each alarm sounds with probability ${fmt(c.al.hit, 2)}; with no fire each sounds by mistake with probability ${fmt(c.al.falseRate, 2)}. **Given** fire or no fire, the two alarms work independently.

What is the probability that **both** alarms sound?`,
      answer: c => ({ value: c.al.both, tol: 0.001 }),
      digits: 4,
      hints: [md`Conditional independence gives $p(\text{both} \mid z) = p(A \mid z)\,p(B \mid z)$ for each $z$.`, c => md`Then the sum rule over $z$: $${fmt(c.al.pf, 1)} \times ${fmt(c.al.hit, 2)}^2 + ${fmt(1 - c.al.pf, 1)} \times ${fmt(c.al.falseRate, 2)}^2$.`],
      feedback: {
        right: c => md`
$${fmt(c.al.pf, 1)} \times ${fmt(c.al.hit, 2)}^2 + ${fmt(1 - c.al.pf, 1)} \times ${fmt(c.al.falseRate, 2)}^2 = ${fmt(c.al.both, 4)}$.

Each alarm alone sounds with probability ${fmt(c.al.one, 3)}, and ${fmt(c.al.one, 3)}² is only ${fmt(c.al.prod, 4)}. So the alarms are **not** independent overall: one alarm sounding makes a fire, and so the other alarm, more likely. Independent given $Z$ does not mean independent.`,
        wrong: c => md`Work within each case and then add the cases. With fire: ${fmt(c.al.hit, 2)}² = ${fmt(c.al.bothGivenFire, 2)}, weighted by ${fmt(c.al.pf, 1)}. Without: ${fmt(c.al.falseRate, 2)}², weighted by ${fmt(1 - c.al.pf, 1)}. Squaring the overall rate ${fmt(c.al.one, 3)} would treat the alarms as independent, which they are not.`,
      },
    },
    {
      kind: 'choice', phase: 'transfer', id: 'uncorrelated-not-independent',
      title: 'A token on a board',
      body: c => md`
A token starts in the centre square of a 3×3 board and then either stays or moves one square up, down, left or right, each of the five with probability ${fmt(c.D[1][1], 1)}. $X$ is its column and $Y$ its row (0, 1 or 2). The table is $p(x, y)$.

By symmetry $\operatorname{Cov}[X, Y] = ${fmt(Math.abs(c.d.cov), 0)}$. Are $X$ and $Y$ independent?`,
      widget: c => ({
        type: 'heat',
        params: { rows: ['row 0', 'row 1', 'row 2'], cols: ['column 0', 'column 1', 'column 2'], values: c.D, cellText: true, digits: 1, clip: [0, 0.3], cellHeight: 34 },
      }),
      options: c => [
        { text: 'No: the table does not factorise', correct: true, why: md`$p(X = 1) = p(Y = 1) = ${fmt(c.d.px[1], 1)}$, so independence would need $p(1, 1) = ${fmt(c.d.px[1] * c.d.py[1], 2)}$, but it is ${fmt(c.D[1][1], 1)}. A corner has probability 0 instead of $${fmt(c.d.px[0], 1)} \times ${fmt(c.d.py[0], 1)} = ${fmt(c.d.px[0] * c.d.py[0], 2)}$. Learning $X = 0$ forces $Y = 1$. There is a dependence, but no straight-line trend, so the covariance is 0.` },
        { text: 'Yes: the covariance is zero, so they are independent', misconception: 'zero-cov-independent', why: md`Independence gives zero covariance, not the other way round. Check the factorisation cell by cell: the centre cell is ${fmt(c.D[1][1], 1)}, not ${fmt(c.d.px[1] * c.d.py[1], 2)}.` },
        { text: 'No, because the covariance is not zero', misconception: 'slip', why: md`The covariance is zero here: the table is symmetric about the centre, so positive and negative deviation products cancel. The dependence lies elsewhere.` },
      ],
      hints: [md`Compare one cell with the product of its row total and its column total.`],
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-expectation',
      title: 'From memory',
      body: md`Without looking back: state the sum rule and the product rule, define expectation, variance and covariance, and say what independence requires and why zero covariance is not enough.`,
      model: md`
Sum rule: $p(x) = \sum_y p(x, y)$ (an integral for continuous $y$). Product rule: $p(x, y) = p(y \mid x)\,p(x)$.

$\mathbb{E}[g(X)] = \sum_x g(x)\,p(x)$, a probability-weighted average; it is linear whatever the dependence. $\operatorname{Var}[X] = \mathbb{E}[(X - \mu)^2] = \mathbb{E}[X^2] - \mu^2$ and $\operatorname{Cov}[X, Y] = \mathbb{E}[XY] - \mathbb{E}[X]\,\mathbb{E}[Y]$; $\operatorname{Var}[X + Y]$ adds $2\operatorname{Cov}$ to the two variances.

Independence means $p(x, y) = p(x)\,p(y)$ in every cell. It forces zero covariance, but zero covariance only rules out a linear trend, so a dependent pair can still have it. Conditional independence given $Z$ is the same factorisation for each fixed $z$, and does not imply independence.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: c => md`
- **Sum rule** $p(x) = \sum_y p(x, y)$ and **product rule** $p(x, y) = p(y \mid x)\,p(x)$; integrals and densities for continuous variables.
- **Expectation** $\mathbb{E}[g(X)] = \sum_x g(x)\,p(x)$ is linear: the average of the café total was ${fmt(c.h.ESum, 1)} for every pairing.
- $\operatorname{Var}[X] = \mathbb{E}[X^2] - \mathbb{E}[X]^2$, $\operatorname{Cov}[X, Y] = \mathbb{E}[XY] - \mathbb{E}[X]\,\mathbb{E}[Y]$, and $\operatorname{Var}[X + Y] = \operatorname{Var}[X] + \operatorname{Var}[Y] + 2\operatorname{Cov}[X, Y]$.
- **Independence** is $p(x, y) = p(x)\,p(y)$. It implies zero covariance, not the reverse. **Conditional independence** given $Z$ does not imply independence.

Next: many variables at once, with the covariance matrix and the multivariate Gaussian.`,
    },
  ],
};
