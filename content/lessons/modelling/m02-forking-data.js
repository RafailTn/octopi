import { md, fmt } from '../../../app/runtime/md.js';

export default {
  id: 'm02-forking-data',
  title: 'The garden of forking data',
  track: 'modelling',
  minutes: 13,
  question: 'You draw blue, white, blue from a bag of four marbles. How plausible is each possible bag, using nothing but counting?',
  summary: 'Count the ways each conjecture could have produced the data, turn the counts into plausibilities, and update them by multiplying when new information arrives.',
  prereqs: ['m01-golems', 'f02-conditional'],
  sources: [
    { book: 'sr', chapter: 2, section: '2.1' },
    { note: '02 - Small Worlds and Large Worlds' },
  ],
  misconceptions: {
    'ways-add': 'Adding the ways for successive observations where they multiply',
    'new-data-replace-old': 'Discarding earlier observations when new ones arrive',
    'few-data-no-information': 'Thinking a handful of observations cannot change any plausibility',
  },

  setup({ E }) {
    const size = 4, blues = [0, 1, 2, 3, 4];
    const data = ['blue', 'white', 'blue'];
    const waysFor = (k, colour) => (colour === 'blue' ? k : size - k);
    const rings = blues.map(k => data.map(d => waysFor(k, d)));
    const ways = rings.map(r => r.reduce((a, b) => a * b, 1));
    const total = E.summary.sum(ways);
    const plaus = ways.map(w => w / total);

    // Brute force: walk every one of the 4^3 paths and keep those that match the data.
    const brute = blues.map(k => {
      let n = 0;
      for (let i = 0; i < size; i++) for (let j = 0; j < size; j++) for (let l = 0; l < size; l++) {
        const col = m => (m < k ? 'blue' : 'white');
        if (col(i) === data[0] && col(j) === data[1] && col(l) === data[2]) n++;
      }
      return n;
    });

    // A fourth draw: blue. Update by multiplying, and check against a fresh count of 4^4 paths.
    const newWays = blues.map(k => waysFor(k, 'blue'));
    const ways4 = ways.map((w, i) => w * newWays[i]);
    const brute4 = blues.map(k => k ** 3 * (size - k));
    const total4 = E.summary.sum(ways4);
    const plaus4 = ways4.map(w => w / total4);

    // Information from elsewhere: how common each kind of bag is at the factory.
    const factory = [0, 3, 2, 1, 0];
    const waysF = ways4.map((w, i) => w * factory[i]);
    const totalF = E.summary.sum(waysF);
    const bestF = blues[E.summary.argmax(waysF)];

    // General counts for the bar widget: nb blue draws and nw white draws.
    const count = (k, nb, nw) => k ** nb * (size - k) ** nw;
    const plausFor = (nb, nw) => { const w = blues.map(k => count(k, nb, nw)); const t = E.summary.sum(w); return { w, p: w.map(v => v / t) }; };
    const balanced = plausFor(2, 2);

    // Transfer: a tin of five teabags, two draws with replacement, both mint.
    const tin = 5, mintDraws = 2;
    const tinWays = Array.from({ length: tin + 1 }, (_, k) => k ** mintDraws);
    const tinTotal = E.summary.sum(tinWays);
    const tinAll = tinWays[tin] / tinTotal;

    return {
      size, blues, data, rings, ways, total, plaus, brute, newWays, ways4, brute4, total4, plaus4, factory, waysF, totalF, bestF, plausFor, balanced,
      paths: size ** data.length, paths10: size ** 10, best: blues[E.summary.argmax(ways)],
      tin, mintDraws, tinWays, tinTotal, tinAll,
    };
  },

  claims: [
    c => JSON.stringify(c.ways) === '[0,3,8,9,0]',
    c => JSON.stringify(c.ways) === JSON.stringify(c.brute),            // multiplying ring counts equals enumerating paths
    c => c.total === 20 && Math.abs(c.plaus[3] - 0.45) < 1e-12 && Math.abs(c.plaus[2] - 0.4) < 1e-12 && Math.abs(c.plaus[1] - 0.15) < 1e-12,   // the note: 0, 0.15, 0.40, 0.45, 0
    c => c.best === 3,
    c => JSON.stringify(c.ways4) === '[0,3,16,27,0]',
    c => JSON.stringify(c.ways4) === JSON.stringify(c.brute4),          // updating equals recounting from scratch
    c => c.total4 === 46,
    c => JSON.stringify(c.waysF) === '[0,9,32,27,0]' && c.bestF === 2,
    c => c.balanced.w[2] > c.balanced.w[1] && c.balanced.w[2] > c.balanced.w[3],
    c => c.paths === 64 && c.paths10 === 1048576,
    c => JSON.stringify(c.tinWays) === '[0,1,4,9,16,25]' && c.tinTotal === 55 && Math.abs(c.tinAll - 25 / 55) < 1e-12,
  ],

  steps: [
    {
      kind: 'read', phase: 'hook',
      title: 'A bag of four marbles',
      body: c => md`
A bag holds ${c.size} marbles. Each is blue or white, and you do not know how many of each. So there are five possibilities, called **conjectures**: 0, 1, 2, 3 or 4 blue marbles (the rest white).

You draw a marble, note its colour, put it back and shake the bag. You do this three times and see:

**${c.data.join(', ')}**

That sequence is the **data**. After seeing it, how plausible is each conjecture? You will answer with no probability theory, only counting.`,
    },
    {
      kind: 'predict', phase: 'hook',
      title: 'Which bag?',
      body: c => md`
A bag of ${c.size} marbles, each blue or white. Three draws with replacement gave **${c.data.join(', ')}**.

Before any counting, which bag do you think is the most plausible?`,
      options: [
        { text: '3 blue, 1 white', correct: true, why: md`It is, but only narrowly ahead of the half-and-half bag. The counting will say by how much.` },
        { text: '2 blue, 2 white', why: md`A close second. Two blue draws out of three point a little past half.` },
        { text: '4 blue', why: md`A bag with no white marble could never have produced the white draw. It is ruled out.` },
        { text: 'They are all equally plausible: three draws are too few to say anything', misconception: 'few-data-no-information', why: md`Three draws are few, but not nothing. Two conjectures are already impossible.` },
      ],
      reveal: md`
The idea that gives the answer: **a conjecture is more plausible if there are more ways for it to produce what you saw.**

To count ways, imagine every sequence of draws that *could* have happened under a conjecture, then keep only those that match the data.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'The garden',
      body: c => md`
Take one conjecture. The first draw could pick any of the ${c.size} marbles, so the path forks ${c.size} ways. Each of those forks ${c.size} ways again at the second draw, and again at the third: ${c.paths} possible paths.

The marbles are distinct objects even when they share a colour, so a bag with three white marbles offers three separate ways to draw "white".

Highlighted paths read **${c.data.join(', ')}** from top to bottom. Change the number of blue marbles and watch which paths survive.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          controls: [{ id: 'blue', label: 'blue marbles in the bag', min: 0, max: 4, step: 1, value: 1 }],
          yTicks: [], xTicks: [], grid: false, height: 300,
          view: s => {
            const k = s.blue, isBlue = m => m < k;
            const segs = [], bx = [], by = [], wx = [], wy = [], dx = [], dy = [];
            const put = (x, y, blue, alive) => { if (!alive) { dx.push(x); dy.push(y); } else if (blue) { bx.push(x); by.push(y); } else { wx.push(x); wy.push(y); } };
            for (let i = 0; i < 4; i++) {
              const x1 = 8 + 16 * i, a1 = isBlue(i);
              segs.push({ x1: 32, y1: 3, x2: x1, y2: 2, color: a1 ? 0 : 'var(--muted)', width: a1 ? 2 : 1, opacity: a1 ? 1 : 0.35 });
              put(x1, 2, isBlue(i), a1);
              for (let j = 0; j < 4; j++) {
                const x2 = 2 + 4 * (4 * i + j), a2 = a1 && !isBlue(j);
                segs.push({ x1, y1: 2, x2, y2: 1, color: a2 ? 0 : 'var(--muted)', width: a2 ? 2 : 1, opacity: a2 ? 1 : 0.35 });
                put(x2, 1, isBlue(j), a2);
                for (let l = 0; l < 4; l++) {
                  const x3 = 0.5 + 16 * i + 4 * j + l, a3 = a2 && isBlue(l);
                  segs.push({ x1: x2, y1: 1, x2: x3, y2: 0, color: a3 ? 0 : 'var(--muted)', width: a3 ? 2 : 1, opacity: a3 ? 1 : 0.35 });
                  put(x3, 0, isBlue(l), a3);
                }
              }
            }
            const r = c.rings[k], n = c.ways[k];
            return {
              x: [-9, 65], y: [-0.35, 3.3],
              segments: segs,
              points: [
                { xs: bx, ys: by, color: 1, r: 4, label: 'blue marble on a surviving path' },
                { xs: wx, ys: wy, color: 'var(--foreground)', r: 4, label: 'white marble on a surviving path' },
                { xs: dx, ys: dy, color: 'var(--muted)', r: 2, opacity: 0.5, label: 'path does not match the data' },
              ],
              texts: [{ x: -9, y: 2, text: '1st: blue', dy: 4 }, { x: -9, y: 1, text: '2nd: white', dy: 4 }, { x: -9, y: 0, text: '3rd: blue', dy: 4 }],
              readout: md`Bag with **${k} blue, ${c.size - k} white**: $${r[0]} \times ${r[1]} \times ${r[2]} = ${n}$ of the ${c.paths} paths produce ${c.data.join(', ')}.`,
              out: { ways: n },
            };
          },
        },
      }),
      goal: 'Find the bag with the largest number of surviving paths.',
      done: (c, w) => w.ways === Math.max(...c.ways),
      solution: c => ({ blue: c.best }),
      feedback: {
        right: c => md`With ${c.best} blue marbles, ${c.ways[c.best]} paths survive, the most of any bag. Notice the shortcut in the readout: you do not have to trace paths. Count the ways at each draw, then multiply.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'Count the ways, then standardise',
      body: c => md`
The [[a:surviving paths]] in the garden are the **ways** a conjecture can produce the data. For the bag with ${c.best} blue marbles:

$$\qa{\text{ways}} = \underbrace{${c.rings[c.best][0]}}_{\text{blue}} \times \underbrace{${c.rings[c.best][1]}}_{\text{white}} \times \underbrace{${c.rings[c.best][2]}}_{\text{blue}} = \qa{${c.ways[c.best]}}$$

Only the relative sizes of the counts matter (3, 8, 9 say the same as 30, 80, 90). So divide each count by the sum over all conjectures:

$$\text{plausibility of a conjecture} = \frac{\qa{\text{ways it can produce the data}}}{\text{sum of the ways of all conjectures}}$$

A **plausibility** lies between 0 and 1, and the five of them add up to 1.`,
    },
    {
      kind: 'read', phase: 'name',
      title: 'The names used from here on',
      body: md`
Write $p$ for the share of blue marbles in the bag ($p = 0.25$ for 1 blue, and so on).

- $p$ is a **parameter**: an unknown that indexes the possible explanations.
- The **likelihood** is the relative number of ways each value of $p$ can produce the data.
- The **prior** is the plausibility of each value of $p$ before the data.
- The **posterior** is the plausibility of each value of $p$ after the data.

Here the five bags started out equally plausible, so the posterior followed the ways alone. When they do not start equal, each count is multiplied by its prior:

$$\text{posterior} \propto \text{prior} \times \text{likelihood}$$

This is the counting table for a rare condition from the Foundations track, with conjectures in place of "has the condition".`,
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example: the bag with one blue marble',
      body: c => md`
A bag of ${c.size} marbles holds 1 blue and 3 white. Three draws with replacement gave **${c.data.join(', ')}**. Find the plausibility of this bag, if all five bags (0 to 4 blue) started out equally plausible.`,
      lines: [
        c => md`First draw, blue: only the one blue marble gives that. **${c.rings[1][0]} way.**`,
        c => md`Second draw, white: any of the three white marbles. **${c.rings[1][1]} ways.** Third draw, blue again: **${c.rings[1][2]} way.**`,
        c => md`Every way at one draw can be followed by every way at the next, so multiply: $${c.rings[1][0]} \times ${c.rings[1][1]} \times ${c.rings[1][2]} = ${c.ways[1]}$ of the ${c.paths} paths.`,
        c => md`The same count for the bags with 0, 1, 2, 3, 4 blue gives ${c.ways.join(', ')}. The sum is ${c.total}.`,
        c => md`Plausibility of the 1-blue bag: $${c.ways[1]} / ${c.total} = ${fmt(c.plaus[1], 2)}$.`,
      ],
      ask: md`Why are the counts for the three draws multiplied and not added?`,
      options: [
        { text: 'Each path that survives one draw forks again at the next draw, so every way combines with every later way', correct: true, why: md`That is what the garden shows: a surviving branch splits into as many surviving branches as the next draw allows. Combining "this and then that" multiplies.` },
        { text: 'Adding would give the same ranking, multiplying is only a convention', misconception: 'ways-add', why: md`Adding gives $1 + 3 + 1 = 5$ ways for this bag and $4 + 0 + 4 = 8$ for the all-blue bag, which cannot produce a white draw at all. Sums count alternatives, and the three draws all happened.` },
        { text: 'Because the marble is not put back, so each draw changes the bag', misconception: 'slip', why: md`The marble *is* put back. That is why the count for a colour is the same at every draw.` },
      ],
    },
    {
      kind: 'table', phase: 'practice', id: 'count-all-conjectures', support: true,
      title: 'Count for every conjecture',
      body: c => md`
A bag of ${c.size} marbles, drawn with replacement, gave **${c.data.join(', ')}**.

For each conjecture, the ways to get a blue draw equal the number of blue marbles, and the ways to get a white draw equal the number of white marbles. Fill in the missing row, then multiply across to get the total ways for each conjecture.`,
      rows: c => c.blues.map(k => `${k} blue, ${c.size - k} white`),
      cols: ['ways: 1st draw blue', 'ways: 2nd draw white', 'ways: 3rd draw blue', 'ways in total'],
      cells: c => c.blues.map(k => [
        ...c.rings[k].map(v => (k === 2 ? { value: v, tol: 0 } : { value: v, given: true })),
        { value: c.ways[k], tol: 0 },
      ]),
      hints: [
        md`A bag with 2 blue and 2 white marbles has 2 ways to give a blue draw and 2 ways to give a white draw.`,
        md`Total ways = first × second × third. Any zero in a row makes the total zero.`,
      ],
      feedback: {
        right: c => md`The totals are ${c.ways.join(', ')}. Two conjectures have zero ways and are eliminated. Among the rest, 3 blue has the most ways (${c.ways[3]}), 2 blue is close behind (${c.ways[2]}), and 1 blue is possible but less plausible (${c.ways[1]}).`,
        wrong: md`Multiply the three counts in each row. For the 2 blue row, the counts are the numbers of blue, white and blue marbles in that bag.`,
      },
    },
    {
      kind: 'numeric', phase: 'practice', id: 'plausibility-three-blue',
      body: c => md`
A bag holds ${c.size} marbles, each blue or white. For the bags with 0, 1, 2, 3 and 4 blue marbles, the ways to produce the draws **${c.data.join(', ')}** are ${c.ways.join(', ')}. All five bags started out equally plausible.

What is the plausibility of the bag with 3 blue marbles?`,
      answer: c => ({ value: c.plaus[3], tol: 0.006 }),
      digits: 2,
      hints: [md`Divide the count for that bag by the sum of all five counts.`, c => md`The counts add up to ${c.total}.`],
      feedback: {
        right: c => md`$${c.ways[3]} / ${c.total} = ${fmt(c.plaus[3], 2)}$. The full set is ${c.plaus.map(p => fmt(p, 2)).join(', ')}. Standardising also keeps the numbers manageable: raw counts explode, since ten draws from this bag already make ${c.paths10.toLocaleString('en-US')} possible paths.`,
        wrong: c => md`Divide the count for 3 blue (${c.ways[3]}) by the sum of all five counts (${c.total}).`,
      },
    },
    {
      kind: 'table', phase: 'practice', id: 'update-fourth-draw',
      title: 'A fourth draw',
      body: c => md`
A bag of ${c.size} marbles gave ${c.data.join(', ')}. The first column holds the ways each bag can produce those three draws. A fourth draw now comes up **blue**.

Every surviving path forks once more, and only the forks that end in blue survive. Fill in the ways for all four draws.`,
      rows: c => c.blues.map(k => `${k} blue, ${c.size - k} white`),
      cols: ['ways for blue, white, blue', 'ways to draw blue', 'ways for all four draws'],
      cells: c => c.blues.map(k => [{ value: c.ways[k], given: true }, { value: c.newWays[k], given: true }, { value: c.ways4[k], tol: 0 }]),
      hints: [md`Old count × ways to produce the new observation, row by row.`],
      feedback: {
        right: c => md`
The new counts are ${c.ways4.join(', ')}, which add up to ${c.total4}. The bag with 3 blue now has plausibility $${c.ways4[3]}/${c.total4} \approx ${fmt(c.plaus4[3], 2)}$, up from ${fmt(c.plaus[3], 2)}.

This is **updating**. The old counts act as the prior, the new draw contributes its likelihood, and the product is the same as recounting the garden with four layers. Earlier draws are never thrown away.`,
        wrong: md`Each row: the first number times the second number. The new draw adds to the old data, it does not replace them.`,
      },
    },
    {
      kind: 'interact', phase: 'practice', id: 'draws-to-half',
      title: 'Keep drawing',
      body: c => md`
The bars show the plausibility of each bag of ${c.size} marbles after the draws ${c.data.join(', ')}. Each button adds one more draw and multiplies the counts.

**Add draws until the half-and-half bag (2 blue) is the single most plausible conjecture.**`,
      widget: c => ({
        type: 'fnplot',
        params: {
          controls: [{ id: 'b', label: 'Draw a blue', type: 'button' }, { id: 'w', label: 'Draw a white', type: 'button' }],
          xLabel: 'blue marbles in the bag', yLabel: 'plausibility', height: 260,
          view: s => {
            const nb = 2 + s.b, nw = 1 + s.w, r = c.plausFor(nb, nw);
            const top = Math.max(...r.p), winners = c.blues.filter(k => r.p[k] === top);
            return {
              x: [-0.6, 4.6], y: [0, 1],
              bars: { xs: c.blues, hs: r.p, width: 0.7 },
              texts: c.blues.map(k => ({ x: k, y: r.p[k], text: fmt(r.p[k], 2), anchor: 'middle', dy: -6 })),
              readout: md`**${nb} blue** and **${nw} white** draws so far. Ways for each bag: ${r.w.join(', ')}.`,
              out: { best: winners.length === 1 ? winners[0] : -1, nb, nw },
            };
          },
        },
      }),
      check: (c, w) => (w.best === 2 ? true : { ok: false, msg: w.best === -1 ? md`Two bags are tied for the lead. One more draw will separate them.` : md`With ${w.nb} blue and ${w.nw} white draws the bag with ${w.best} blue leads. Which colour of draw favours bags with fewer blue marbles?` }),
      solution: { w: 1 },
      hints: [md`A blue draw multiplies each count by the number of blue marbles, a white draw by the number of white ones.`, md`Bring the numbers of blue and white draws level.`],
      feedback: {
        right: (c, w) => md`With ${w.nb} blue and ${w.nw} white draws the half-and-half bag leads. Plausibility follows the evidence in both directions, and the order of the draws never entered the count: only how many of each colour.`,
        wrong: md`Not yet: the half-and-half bag is not alone in the lead.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'factory-prior',
      title: 'Information from elsewhere',
      body: c => md`
A bag of ${c.size} marbles gave four draws: blue, white, blue, blue. The ways each bag (0 to 4 blue) can produce them are ${c.ways4.join(', ')}.

The factory now tells you that for every 1 bag it makes with 3 blue marbles, it makes 2 bags with 2 blue and 3 bags with 1 blue, and never 0 or 4 blue. As counts: ${c.factory.join(', ')}.

Which bag is the most plausible once both kinds of information are used?`,
      options: c => [
        { text: `2 blue, with ${c.waysF[2]} ways`, correct: true, why: md`Multiply position by position: $${c.ways4[2]} \times ${c.factory[2]} = ${c.waysF[2]}$, against $${c.ways4[3]} \times ${c.factory[3]} = ${c.waysF[3]}$ for 3 blue and $${c.ways4[1]} \times ${c.factory[1]} = ${c.waysF[1]}$ for 1 blue. The factory counts are a prior, and a prior can change the ranking.` },
        { text: `3 blue, with ${c.waysF[3]} ways`, misconception: 'base-rate-neglect', why: md`3 blue led on the draws alone, but such bags are the rarest at the factory: $${c.ways4[3]} \times ${c.factory[3]} = ${c.waysF[3]}$, less than the ${c.waysF[2]} for 2 blue.` },
        { text: `1 blue, with ${c.waysF[1]} ways`, why: md`1 blue is the most common bag at the factory, but it explains the draws poorly: $${c.ways4[1]} \times ${c.factory[1]} = ${c.waysF[1]}$.` },
        { text: '3 blue: how common a bag is at the factory says nothing about this bag', misconception: 'base-rate-neglect', why: md`This bag came from that factory, so how often each kind is made is information about it. It enters the same way as a draw: as a count to multiply by.` },
      ],
      hints: [md`Multiply the two lists position by position and compare the three non-zero products.`],
    },
    {
      kind: 'numeric', phase: 'transfer', id: 'teabag-tin',
      title: 'A different container',
      body: c => md`
A tin holds ${c.tin} teabags. Each is mint or black tea, and all ${c.tin + 1} possible compositions (0 to ${c.tin} mint) start out equally plausible.

You take out a teabag without looking, note what it is and put it back. You do this ${c.mintDraws} times and get **mint, mint**.

What is the plausibility that all ${c.tin} teabags are mint?`,
      answer: c => ({ value: c.tinAll, tol: 0.006 }),
      digits: 2,
      hints: [
        md`For each composition, count the ways to draw mint twice: (number of mint bags) × (number of mint bags).`,
        c => md`The ways are ${c.tinWays.join(', ')}. Divide the last by their sum.`,
      ],
      feedback: {
        right: c => md`The ways are ${c.tinWays.join(', ')}, which add up to ${c.tinTotal}, so the plausibility is $${c.tinWays[c.tin]} / ${c.tinTotal} \approx ${fmt(c.tinAll, 2)}$. Two mint draws make the all-mint tin the leading conjecture, but more than half of the plausibility still lies elsewhere.`,
        wrong: c => md`Count the ways for each composition (0 to ${c.tin} mint bags): a tin with $k$ mint bags has $k \times k$ ways to give mint twice. Then divide the count for ${c.tin} mint by the sum of all the counts.`,
      },
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-counting-ways',
      title: 'From memory',
      body: md`Without looking back: how do you get the plausibility of each conjecture from data by counting, and what do you do when a new observation or outside information arrives?`,
      model: md`
For each conjecture, count the ways it could have produced the data: the ways at each observation, multiplied together. Divide each count by the sum over all conjectures to get plausibilities that add up to 1.

A new observation multiplies each old count by the ways the conjecture can produce it, which equals recounting from scratch. Outside information enters the same way, as a count to multiply by. In symbols: posterior $\propto$ prior $\times$ likelihood.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: c => md`
- List the **conjectures**. For each, count the ways it could have produced the data.
- More ways means more plausible. Divide by the sum to get **plausibilities** that add up to 1: here ${c.plaus.map(p => fmt(p, 2)).join(', ')}.
- New data update the old counts by **multiplication**, and the result equals recounting from scratch.
- Prior information of any kind enters the same way, as a count to multiply by.
- In symbols: posterior $\propto$ prior $\times$ likelihood.

Next: the same counting when the unknown is a share that can take any value between 0 and 1.`,
    },
  ],
};
