import { md, fmt } from '../../../app/runtime/md.js';

const tidy = x => Math.round(x * 1e9) / 1e9 + 0;
const sgn = (k, name) => `${k < 0 ? '-' : '+'} ${Math.abs(k) === 1 ? '' : Math.abs(k)}${name}`;
// "ax + by = c" as LaTeX, for small integer coefficients
const eq = ([a, b], c, x = 'x', y = 'y') => `${a === 1 ? '' : a === -1 ? '-' : a}${x} ${sgn(b, y)} = ${c}`;

export default {
  id: 'mm01-systems',
  title: 'Systems of linear equations as geometry',
  track: 'maths',
  minutes: 12,
  question: 'Two facts about two unknown numbers: do they always pin the numbers down, and how can you tell without solving anything?',
  summary: 'Read a system of linear equations as lines that cross, and say from the picture whether it has one solution, none or infinitely many.',
  prereqs: [],
  sources: [{ book: 'mml', chapter: 1, section: '1.2' }, { book: 'mml', chapter: 2, section: '2.1' }],
  misconceptions: {
    'square-system-unique': 'Assuming that as many equations as unknowns always gives exactly one solution',
    'solutions-finite-count': 'Thinking a linear system can have exactly two (or some other finite number above one) solutions',
  },

  setup({ E }) {
    const L = E.linalg;
    // The café: x coffees and y teas.
    const cafe = { drinks: 5, total: 12, coffee: 3, tea: 2 };
    const A = [[1, 1], [cafe.coffee, cafe.tea]], b = [cafe.drinks, cafe.total];
    const sol = L.solve(A, b).map(tidy);
    // Line 1 of the figure is x + y = drinks: slope -1, intercept drinks. Line 2 is y = m x + k.
    const line1 = { m: -A[0][0] / A[0][1], k: b[0] / A[0][1] };
    const start = { m: -A[1][0] / A[1][1], k: b[1] / A[1][1] };
    const meet = s => {
      const parallel = Math.abs(s.m - line1.m) < 1e-9, same = parallel && Math.abs(s.k - line1.k) < 1e-9;
      if (parallel) return { kind: same ? 'all' : 'none', x: null, y: null };
      const x = (line1.k - s.k) / (s.m - line1.m);
      return { kind: 'one', x: tidy(x), y: tidy(line1.m * x + line1.k) };
    };
    const noSol = { m: line1.m, k: 3 }, allSol = { m: line1.m, k: line1.k };

    // Worked example.
    const exA = [[2, 1], [1, -1]], exB = [7, 2];
    const ex = L.solve(exA, exB).map(tidy);
    const exSum = { a: exA[0][0] + exA[1][0], b: exA[0][1] + exA[1][1], c: exB[0] + exB[1] };

    // Supported practice.
    const p1A = [[1, 2], [1, -1]], p1B = [8, 2];
    const p1 = L.solve(p1A, p1B).map(tidy);
    const p1Diff = { b: p1A[0][1] - p1A[1][1], c: p1B[0] - p1B[1] };

    // Classify without solving: left sides proportional, right sides not.
    const p2A = [[2, -4], [-1, 2]], p2B = [6, 1];
    const p2 = { rankA: L.rank(p2A), rankAb: L.rank(p2A.map((r, i) => [...r, p2B[i]])), factor: p2A[0][0] / p2A[1][0] };

    // For which right-hand side is the system solvable?
    const p3A = [[1, 2], [2, 4]], p3b1 = 4;
    const p3 = { factor: p3A[1][0] / p3A[0][0], c: (p3A[1][0] / p3A[0][0]) * p3b1, rankA: L.rank(p3A) };
    p3.rankAb = L.rank([[...p3A[0], p3b1], [...p3A[1], p3.c]]);

    // Transfer: a straight line through two data points.
    const pts = [[1, 3], [3, 7]];
    const fitA = pts.map(p => [1, p[0]]), fitB = pts.map(p => p[1]);
    const fit = L.solve(fitA, fitB).map(tidy);
    const third = { t: 2, y: 6 };
    const onLine = Math.abs(fit[0] + fit[1] * third.t - third.y) < 1e-9;

    return {
      cafe, A, b, sol, line1, start, meet, noSol, allSol, startMeet: meet(start),
      exA, exB, ex, exSum, p1A, p1B, p1, p1Diff, p2A, p2B, p2, p3A, p3b1, p3,
      pts, fit, third, onLine, linePredicted: fit[0] + fit[1] * third.t,
    };
  },

  claims: [
    c => c.sol[0] === 2 && c.sol[1] === 3,
    c => c.line1.m === -1 && c.line1.k === 5 && c.start.m === -1.5 && c.start.k === 6,
    c => c.startMeet.kind === 'one' && c.startMeet.x === c.sol[0] && c.startMeet.y === c.sol[1],
    c => c.meet(c.noSol).kind === 'none' && c.meet(c.allSol).kind === 'all',
    c => c.ex[0] === 3 && c.ex[1] === 1 && c.exSum.a === 3 && c.exSum.b === 0 && c.exSum.c === 9,
    c => c.p1[0] === 4 && c.p1[1] === 2 && c.p1Diff.b === 3 && c.p1Diff.c === 6,
    c => c.p2.rankA === 1 && c.p2.rankAb === 2 && c.p2.factor === -2 && c.p2.factor * c.p2B[1] !== c.p2B[0],
    c => c.p3.c === 8 && c.p3.rankA === 1 && c.p3.rankAb === 1,
    c => c.fit[0] === 1 && c.fit[1] === 2 && !c.onLine && c.linePredicted === 5,
  ],

  steps: [
    {
      kind: 'read', phase: 'hook',
      title: 'Two facts, two unknowns',
      body: c => md`
A café till shows that **${c.cafe.drinks} drinks** were sold for **€${c.cafe.total}** in total. A coffee costs €${c.cafe.coffee} and a tea costs €${c.cafe.tea}.

Write $x$ for the number of coffees and $y$ for the number of teas. The till gives two facts:

$$\begin{gathered} x + y = ${c.cafe.drinks} \\ ${c.cafe.coffee}x + ${c.cafe.tea}y = ${c.cafe.total} \end{gathered}$$

Each equation alone leaves many possibilities. Together they leave one: $x = ${c.sol[0]}$, $y = ${c.sol[1]}$.`,
    },
    {
      kind: 'predict', phase: 'hook',
      title: 'Is it always like that?',
      body: md`
The café was lucky: two facts gave exactly one answer.

Take **any** two equations of this kind in two unknowns (each a sum of multiples of $x$ and $y$ set equal to a number). How many solutions can the pair have?`,
      options: [
        { text: 'One, none, or infinitely many, depending on the equations', correct: true, why: md`These are the only three possibilities, and a picture of two lines shows why.` },
        { text: 'Always exactly one: two equations fix two unknowns', why: md`That is the usual case, but not the only one. The two facts can contradict each other, or the second can repeat the first.` },
        { text: 'Any number: one, two, three, ...', why: md`A pair of such equations never has exactly two or exactly three solutions. The figure will show what rules that out.` },
      ],
      reveal: md`Next you will draw each equation as a line and move one of them.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'Each equation is a line',
      body: c => md`
All points $(x, y)$ with $x + y = ${c.cafe.drinks}$ form a straight line. So do the points with $${c.cafe.coffee}x + ${c.cafe.tea}y = ${c.cafe.total}$. A **solution** of both equations is a point on both lines.

The sliders change the second equation, written as $y = m\,x + k$: $m$ tilts line 2 and $k$ slides it up and down.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          height: 320,
          controls: [
            { id: 'm', label: 'slope m of line 2', min: -3, max: 1, step: 0.5, value: c.start.m },
            { id: 'k', label: 'height k of line 2', min: 0, max: 8, step: 0.5, value: c.start.k },
          ],
          view: s => {
            const r = c.meet(s);
            return {
              x: [-1, 7], y: [-1, 7], xLabel: 'x (coffees)', yLabel: 'y (teas)',
              curves: [
                { fn: x => c.line1.m * x + c.line1.k, label: 'line 1', color: 0, width: r.kind === 'all' ? 5 : 2, opacity: r.kind === 'all' ? 0.5 : 1 },
                { fn: x => s.m * x + s.k, label: 'line 2', color: 1, dash: true },
              ],
              points: r.kind === 'one' && r.x >= -1 && r.x <= 7 && r.y >= -1 && r.y <= 7 ? [{ x: r.x, y: r.y, color: 2, r: 6 }] : [],
              readout: r.kind === 'one' ? `The lines cross once, at (${fmt(r.x, 2)}, ${fmt(r.y, 2)}): **one solution**.`
                : r.kind === 'none' ? 'The lines are parallel and never meet: **no solution**.'
                  : 'The two lines are the same line: **every point on it is a solution**.',
              out: { kind: r.kind, px: r.x, py: r.y },
            };
          },
        },
      }),
      goal: 'Move line 2 so that the two equations have no common solution.',
      done: (c, w) => w.kind === 'none',
      solution: c => ({ ...c.noSol }),
      feedback: {
        right: (c, w) => md`
Line 2 now has the same tilt as line 1 but sits at a different height, so the lines are parallel. Your second equation says $x + y = ${fmt(w.k, 1)}$ while the first says $x + y = ${c.cafe.drinks}$: the two facts contradict each other.

Slide line 2 to height ${c.line1.k} with the same tilt and it lands on top of line 1: then the second fact repeats the first and every point of the line is a solution.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'System, solution, solution set',
      body: c => md`
A **linear equation** in $x$ and $y$ has the form $a\,x + b\,y = c$ with fixed numbers $a$, $b$, $c$: no squares, no products of unknowns. Its points form a line. Several such equations that must hold together are a **system of linear equations**.

$$\qa{x + y = ${c.cafe.drinks}} \qquad \qb{${c.cafe.coffee}x + ${c.cafe.tea}y = ${c.cafe.total}}$$

In the figure, [[a:line 1]] is the first equation and [[b:line 2]] is the second. The **solution set** is everything the lines share:

- lines that cross: **one** solution
- parallel lines: **no** solution
- the same line twice: **infinitely many** solutions

Two different straight lines cannot meet in exactly two points, so no other count is possible.`,
    },
    {
      kind: 'read', phase: 'name',
      title: 'More unknowns, same three cases',
      body: md`
With three unknowns $x_1, x_2, x_3$, an equation

$$a_1 x_1 + a_2 x_2 + a_3 x_3 = b$$

describes a flat **plane** in space, and a solution of a system is a point on all the planes at once. The planes can meet in a single point, in a whole line or plane of points, or not at all.

The same holds for any number of unknowns: a linear system has **one solution, none, or infinitely many**. The reason is the one you saw with two lines. If two different points solve every equation, then every point on the straight line through them solves every equation too.`,
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example',
      body: c => md`
Solve the system

$$\begin{gathered} ${eq(c.exA[0], c.exB[0])} \\ ${eq(c.exA[1], c.exB[1])} \end{gathered}$$`,
      lines: [
        c => md`The first equation has $+y$ and the second has $-y$. Add the two equations, left side to left side and right side to right side: $${c.exSum.a}x = ${c.exSum.c}$.`,
        c => md`So $x = ${c.ex[0]}$.`,
        c => md`Put $x = ${c.ex[0]}$ into the second equation: $${c.ex[0]} - y = ${c.exB[1]}$, so $y = ${c.ex[1]}$.`,
        c => md`Check in the first equation: $${c.exA[0][0]} \cdot ${c.ex[0]} + ${c.ex[1]} = ${c.exA[0][0] * c.ex[0] + c.ex[1]}$. The lines cross at $(${c.ex[0]}, ${c.ex[1]})$: one solution.`,
      ],
      ask: md`Line 1 replaced the pair of equations by their sum. Why can that not lose or invent a solution?`,
      options: [
        { text: 'A point that satisfies both equations also satisfies their sum, and from the sum and one original equation you can get the other one back by subtracting', correct: true, why: md`The new pair (the sum together with one original equation) is satisfied by exactly the same points as the old pair. Only the way the solution set is described has changed.` },
        { text: 'Adding equations is always allowed because both sides are numbers', misconception: 'slip', why: md`It is allowed, but that alone does not show the solutions are unchanged. You must also keep one of the original equations: the sum on its own is a single line with infinitely many points.` },
        { text: 'Because the system has as many equations as unknowns', misconception: 'square-system-unique', why: md`The count of equations does not guarantee anything: two equations in two unknowns can also have no solution or infinitely many.` },
      ],
    },
    {
      kind: 'table', phase: 'practice', id: 'solve-by-subtracting', support: true,
      title: 'Your turn, first move given',
      body: c => md`
Solve

$$\begin{gathered} ${eq(c.p1A[0], c.p1B[0])} \\ ${eq(c.p1A[1], c.p1B[1])} \end{gathered}$$

Both equations start with $x$. Subtract the second from the first to remove $x$: that leaves $${c.p1Diff.b}y = ${c.p1Diff.c}$. Finish from there.`,
      rows: ['solution'],
      cols: ['$x$', '$y$'],
      cells: c => [[{ value: c.p1[0] }, { value: c.p1[1] }]],
      hints: [c => md`$${c.p1Diff.b}y = ${c.p1Diff.c}$ gives $y$. Then use $x - y = ${c.p1B[1]}$.`],
      feedback: {
        right: c => md`$y = ${c.p1[1]}$, and then $x = ${c.p1B[1]} + ${c.p1[1]} = ${c.p1[0]}$. Check in the first equation: $${c.p1[0]} + 2 \cdot ${c.p1[1]} = ${c.p1[0] + 2 * c.p1[1]}$.`,
        wrong: c => md`From $${c.p1Diff.b}y = ${c.p1Diff.c}$ you get $y = ${c.p1[1]}$. Put that into $x - y = ${c.p1B[1]}$ to find $x$, then check both original equations.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'classify-parallel',
      body: c => md`
Without solving, decide how many solutions this system has:

$$\begin{gathered} ${eq(c.p2A[0], c.p2B[0])} \\ ${eq(c.p2A[1], c.p2B[1])} \end{gathered}$$`,
      options: c => [
        { text: 'None', correct: true, why: md`Multiply the second equation by $${c.p2.factor}$: it becomes $${eq(c.p2A[0], c.p2.factor * c.p2B[1])}$. Same left side as the first equation, different right side (${c.p2.factor * c.p2B[1]} against ${c.p2B[0]}). The lines are parallel.` },
        { text: 'Exactly one', misconception: 'square-system-unique', why: md`Two equations in two unknowns give one solution only when the lines cross. Here the left sides are multiples of each other, so the lines have the same tilt.` },
        { text: 'Exactly two', misconception: 'solutions-finite-count', why: md`Two straight lines never share exactly two points. If they share two, they are the same line and share all of them.` },
        { text: 'Infinitely many', why: md`That would need the whole second equation, right side included, to be a multiple of the first. The left sides match after multiplying by $${c.p2.factor}$, but the right sides do not.` },
      ],
      hints: [md`Compare the left sides: is one a multiple of the other? Then compare the right sides with the same multiple.`],
    },
    {
      kind: 'numeric', phase: 'practice', id: 'rhs-for-consistency',
      body: c => md`
The system

$$\begin{gathered} ${eq(c.p3A[0], c.p3b1)} \\ ${eq(c.p3A[1], 'c')} \end{gathered}$$

has a solution for only one value of the number $c$. Which value?`,
      answer: c => ({ value: c.p3.c, tol: 1e-6 }),
      hints: [md`The left side of the second equation is a multiple of the left side of the first. What must the right side be for the two equations to agree?`],
      feedback: {
        right: c => md`The second left side is ${c.p3.factor} times the first, so the equations agree only if $c = ${c.p3.factor} \cdot ${c.p3b1} = ${c.p3.c}$. Then both describe the same line and there are infinitely many solutions. For any other $c$ the lines are parallel and there is none. This system never has exactly one solution.`,
        wrong: c => md`$2x + 4y$ is ${c.p3.factor} times $x + 2y$. If $x + 2y = ${c.p3b1}$, then $2x + 4y$ is forced to be ${c.p3.factor} times ${c.p3b1}.`,
      },
    },
    {
      kind: 'interact', phase: 'practice', id: 'make-infinitely-many',
      title: 'A fact that adds nothing',
      body: c => md`
Line 1 is $x + y = ${c.cafe.drinks}$. Line 2 is $y = m\,x + k$.

Set $m$ and $k$ so that the system has **infinitely many** solutions.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          height: 320,
          controls: [
            { id: 'm', label: 'slope m of line 2', min: -3, max: 1, step: 0.5, value: 0.5 },
            { id: 'k', label: 'height k of line 2', min: 0, max: 8, step: 0.5, value: 2 },
          ],
          view: s => {
            const r = c.meet(s);
            return {
              x: [-1, 7], y: [-1, 7], xLabel: 'x', yLabel: 'y',
              curves: [
                { fn: x => c.line1.m * x + c.line1.k, label: 'line 1', color: 0, width: r.kind === 'all' ? 5 : 2, opacity: r.kind === 'all' ? 0.5 : 1 },
                { fn: x => s.m * x + s.k, label: 'line 2', color: 1, dash: true },
              ],
              points: r.kind === 'one' && r.x >= -1 && r.x <= 7 && r.y >= -1 && r.y <= 7 ? [{ x: r.x, y: r.y, color: 2, r: 6 }] : [],
              readout: r.kind === 'one' ? `One crossing, at (${fmt(r.x, 2)}, ${fmt(r.y, 2)}).` : r.kind === 'none' ? 'Parallel lines: no common point.' : 'The same line twice.',
              out: { kind: r.kind },
            };
          },
        },
      }),
      check: (c, w) => (w.kind === 'all' ? true : { ok: false, msg: w.kind === 'none' ? 'These lines are parallel but apart: they share no point at all.' : 'These lines cross once, so there is exactly one solution.' }),
      solution: c => ({ ...c.allSol }),
      hints: [md`Infinitely many shared points means line 2 lies exactly on line 1.`, c => md`Rewrite $x + y = ${c.cafe.drinks}$ as $y = \dots$ and read off its slope and height.`],
      feedback: {
        right: c => md`$x + y = ${c.cafe.drinks}$ is $y = ${c.line1.k} - x$, so $m = ${c.line1.m}$ and $k = ${c.line1.k}$ put line 2 on top of line 1. The second equation then carries no new information, and one equation cannot fix two unknowns.`,
        wrong: md`Make line 2 coincide with line 1.`,
      },
    },
    {
      kind: 'table', phase: 'transfer', id: 'line-through-two-points',
      title: 'The unknowns can be a model',
      body: c => md`
You want the straight line $y = a + b\,t$ that passes exactly through two measurements: $y = ${c.pts[0][1]}$ at $t = ${c.pts[0][0]}$, and $y = ${c.pts[1][1]}$ at $t = ${c.pts[1][0]}$.

Here $t$ and $y$ are known. The unknowns are the intercept $a$ and the slope $b$. Each measurement gives one linear equation in $a$ and $b$. Solve the system.`,
      rows: ['value'],
      cols: ['intercept $a$', 'slope $b$'],
      cells: c => [[{ value: c.fit[0] }, { value: c.fit[1] }]],
      hints: [
        c => md`The equations are $a + ${c.pts[0][0]}b = ${c.pts[0][1]}$ and $a + ${c.pts[1][0]}b = ${c.pts[1][1]}$.`,
        md`Subtract the first from the second to remove $a$.`,
      ],
      feedback: {
        right: c => md`
Subtracting gives $${c.pts[1][0] - c.pts[0][0]}b = ${c.pts[1][1] - c.pts[0][1]}$, so $b = ${c.fit[1]}$ and $a = ${c.fit[0]}$.

Fitting a model to data is often a linear system in the model's parameters. A third measurement, say $y = ${c.third.y}$ at $t = ${c.third.t}$, adds a third equation. This line gives ${c.linePredicted} there, so the three equations have no common solution: more equations than unknowns usually means no exact fit, which is where least squares comes in later.`,
        wrong: c => md`Put each measurement into $y = a + b\,t$: $a + ${c.pts[0][0]}b = ${c.pts[0][1]}$ and $a + ${c.pts[1][0]}b = ${c.pts[1][1]}$. Solve these two equations for $a$ and $b$.`,
      },
    },
    {
      kind: 'choice', phase: 'transfer', id: 'check-new-receipts',
      title: 'Two routes from the till to prediction',
      body: md`Suppose a café has many receipts and rounded totals. One pair of prices may no longer fit every receipt. How would you predict the next bill?

- **Build the tools first.** Learn to write receipts as matrix rows, measure errors with distances and minimise those errors with calculus.
- **Start with the model.** Preview the least-squares projection lesson, then return to systems, projections and gradients as you need them.

Which check best tests prediction on new receipts?`,
      options: [
        { text: 'Set aside some receipts before fitting and score the predictions on those', correct: true, why: md`These totals played no part in choosing the prices, so they test prediction on unseen purchases from the same setting.` },
        { text: 'Choose prices using all receipts and report the smallest training error', why: md`The prices were chosen to do well on those very totals. That can give an optimistic score.` },
        { text: 'Check only whether there are more receipts than prices', why: md`Counting equations cannot tell you how large the errors are.` },
      ],
      hints: [md`Which totals were unavailable when the prices were chosen?`],
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-systems',
      title: 'From memory',
      body: md`Without looking back: what is a solution of a system of linear equations in geometric terms, how many solutions can a system have, and what does each case look like for two equations in two unknowns?`,
      model: md`
Each linear equation in two unknowns is a line (a plane in three unknowns). A solution is a point lying on all of them at once.

A linear system has exactly one solution, none, or infinitely many. For two lines: they cross (one), they are parallel and apart (none), or they are the same line (infinitely many). Any other count is impossible, because two points shared by straight lines force the whole line through them to be shared.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: md`
- A **linear equation** $a\,x + b\,y = c$ is a line; with three unknowns it is a plane.
- A **solution** of a system is a point on every line (or plane) at once.
- A linear system has **one solution, none, or infinitely many**. Never exactly two.
- Left sides that are multiples of each other mean parallel or identical lines: the right sides decide which.
- Having as many equations as unknowns does **not** guarantee a single solution.

Next: writing the coefficients of a system as one object, a matrix, and multiplying matrices.`,
    },
  ],
};
