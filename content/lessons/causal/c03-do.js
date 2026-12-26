import { md, fmt } from '../../../app/runtime/md.js';

// A number for prose that never prints "-0".
const z2 = (x, d = 2) => fmt(Math.abs(x) < 0.5 * 10 ** -d ? 0 : x, d);

export default {
  id: 'c03-do',
  title: 'Interventions: the do-operator',
  track: 'causal',
  minutes: 13,
  question: 'Hospital records show that patients who got a drug did worse. What would happen if you gave the drug to everyone, and why is that a different question from the one the records answer?',
  summary: 'Tell P(Y | X = x) from P(Y | do(X = x)), perform graph surgery for an intervention, and say why randomisation makes the two agree.',
  prereqs: ['c02-scm'],
  sources: [{ book: 'molak', chapter: 2 }, { book: 'molak', chapter: 3 }, { note: '02 - Judea Pearl and the Ladder of Causation' }, { note: '03 - Regression, Observations, and Interventions' }],
  misconceptions: {
    'do-changes-upstream': 'Expecting an intervention to change the causes of the variable that was set',
    'assignment-is-equation': 'Treating a structural assignment as an equation that can be rearranged or run in any order',
    'more-data-fixes-confounding': 'Expecting a larger observational sample to remove confounding',
    'randomisation-is-exact': 'Thinking randomisation balances the groups exactly in every single trial',
  },

  setup({ E }) {
    const S = E.summary;
    // --- A drug given mostly to the sickest patients. True effect on the recovery score: +1. ---
    const effect = 1, sev = -2, n = 5000;
    const drug = E.scm.scm({
      Z: { f: (_, u) => u },
      X: { parents: ['Z'], f: (v, u) => (v.Z + u > 0 ? 1 : 0) },
      Y: { parents: ['X', 'Z'], f: (v, u) => effect * v.X + sev * v.Z + u },
    });
    const obs = drug.simulate(n, 'c03-drug');
    const sel = (d, k, x) => d[k].filter((_, i) => d.X[i] === x);
    const seeing = { y1: S.mean(sel(obs, 'Y', 1)), y0: S.mean(sel(obs, 'Y', 0)), z1: S.mean(sel(obs, 'Z', 1)), z0: S.mean(sel(obs, 'Z', 0)), n1: sel(obs, 'Y', 1).length };
    seeing.diff = seeing.y1 - seeing.y0;
    const do1 = drug.simulate(n, 'c03-drug', { do: { X: 1 } }), do0 = drug.simulate(n, 'c03-drug', { do: { X: 0 } });
    const doing = { y1: S.mean(do1.Y), y0: S.mean(do0.Y), z1: S.mean(do1.Z) };
    doing.diff = doing.y1 - doing.y0;
    // A randomised trial: the coin replaces the doctor. X's own noise decides, Z is ignored.
    const rct = drug.simulate(n, 'c03-drug', { do: { X: (_, u) => (u > 0 ? 1 : 0) } });
    const trial = { diff: E.causal.naiveDifference(rct.X, rct.Y), zDiff: S.mean(sel(rct, 'Z', 1)) - S.mean(sel(rct, 'Z', 0)), n1: sel(rct, 'Y', 1).length };
    trial.se = Math.sqrt(S.variance(sel(rct, 'Y', 1)) / trial.n1 + S.variance(sel(rct, 'Y', 0)) / (n - trial.n1));

    // The figure: the first patients of the same simulation, drawn one at a time, in three worlds.
    const nShow = 80;
    const worlds = ['the records: the doctor decides', 'do(X = 1): everyone gets the drug', 'do(X = 0): nobody gets it'];
    const sets = [obs, do1, do0];
    const meanOf = xs => (xs.length ? S.mean(xs) : null);
    const frame = (world, k) => {
      const d = sets[Math.max(0, worlds.indexOf(world))], idx = Array.from({ length: k }, (_, i) => i);
      const t = idx.filter(i => d.X[i] === 1), u = idx.filter(i => d.X[i] === 0);
      return {
        t, u, d,
        yT: meanOf(t.map(i => d.Y[i])), yU: meanOf(u.map(i => d.Y[i])), zT: meanOf(t.map(i => d.Z[i])), zU: meanOf(u.map(i => d.Z[i])),
        y1All: S.mean(idx.map(i => do1.Y[i])), y0All: S.mean(idx.map(i => do0.Y[i])),
      };
    };
    const fig = (world, k) => {
      const f = frame(world, k), w = worlds.indexOf(world);
      const hl = [];
      if (w === 0) {
        if (f.yT !== null) hl.push({ y: f.yT, label: 'mean, treated', color: 0 });
        if (f.yU !== null) hl.push({ y: f.yU, label: 'mean, untreated', color: 1, dash: true });
      } else {
        hl.push({ y: f.y1All, label: 'mean under do(X = 1)', color: 0, dash: w !== 1 });
        hl.push({ y: f.y0All, label: 'mean under do(X = 0)', color: 1, dash: w !== 2 });
      }
      const readout = w === 0
        ? (f.yT === null || f.yU === null
          ? md`${k} patient${k > 1 ? 's' : ''} so far.`
          : md`**Seeing**, first ${k} patients. Treated (${f.t.length}): mean score **${z2(f.yT)}**, mean severity ${z2(f.zT)}. Untreated (${f.u.length}): mean score **${z2(f.yU)}**, mean severity ${z2(f.zU)}. Treated minus untreated: **${z2(f.yT - f.yU)}**.`)
        : md`**Doing**, the same ${k} patients. Mean score with the drug forced on all: **${z2(f.y1All)}**. With it withheld from all: **${z2(f.y0All)}**. Difference: **${z2(f.y1All - f.y0All)}**.`;
      return {
        x: [-3.2, 3.2], y: [-6, 7], xLabel: 'severity of illness (Z)', yLabel: 'recovery score (Y)',
        points: [
          { xs: f.t.map(i => f.d.Z[i]), ys: f.t.map(i => f.d.Y[i]), color: 0, r: 4, label: 'got the drug' },
          { xs: f.u.map(i => f.d.Z[i]), ys: f.u.map(i => f.d.Y[i]), color: 1, r: 4, opacity: 0.8, label: 'did not' },
        ],
        hlines: hl, readout,
        out: { seeDiff: f.yT !== null && f.yU !== null ? f.yT - f.yU : null },
      };
    };
    const full = frame(worlds[0], nShow);
    const shown = { see: full.yT - full.yU, doDiff: full.y1All - full.y0All, nT: full.t.length, zGap: full.zT - full.zU };

    // --- The two-variable model from the book: A := U_A, B := 5 A + U_B. ---
    const k = 5, aSet = 1.5, bSet = 3, nAB = 20000, win = 0.25;
    const ab = E.scm.linearScm({ B: { A: k } }, { order: ['A', 'B'] });
    const o = ab.simulate(nAB, 'c03-ab');
    const dA = ab.simulate(nAB, 'c03-ab', { do: { A: aSet } }), dB = ab.simulate(nAB, 'c03-ab', { do: { B: bSet } });
    const near = o.A.filter((_, i) => Math.abs(o.B[i] - bSet) <= win);
    const two = {
      rObs: S.cor(o.A, o.B), meanB: S.mean(o.B), sdB: S.sd(o.B),
      meanBdoA: S.mean(dA.B), sdBdoA: S.sd(dA.B), theoryBdoA: k * aSet,
      seeA: S.mean(near), nNear: near.length, theorySeeA: (k * bSet) / (k * k + 1),
      meanAdoB: S.mean(dB.A), meanA: S.mean(o.A),
    };

    // --- Seeing against doing as confounding is dialled up and down. Noise drawn once. ---
    const b = 0.5, g = 1.5, m = 500, r = new E.RNG('c03-dial');
    const U = { Z: [], X: [], Y: [] };
    for (let i = 0; i < m; i++) { U.Z.push(r.normal()); U.X.push(r.normal()); U.Y.push(r.normal()); }
    const base = S.mean(U.Z.map((z, i) => g * z + U.Y[i]));       // average of everything in Y that is not b * X
    const world = cz => {
      const X = U.Z.map((z, i) => cz * z + U.X[i]), Y = X.map((x, i) => b * x + g * U.Z[i] + U.Y[i]);
      return { X, Y, fit: E.fit.simpleRegression(X, Y) };
    };
    const dial = { start: world(1.2).fit.slope, none: world(0).fit.slope };

    return {
      effect, sev, n, seeing, doing, trial, nShow, worlds, fig, shown, k, aSet, bSet, nAB, win, two, b, g, m, base, world, dial,
      graph: 'Z -> X; Z -> Y; X -> Y', pos: { Z: [0.5, 0.05], X: [0.1, 0.9], Y: [0.9, 0.9] }, labels: { Z: 'severity', X: 'drug', Y: 'recovery score' },
    };
  },

  claims: [
    c => c.seeing.diff < -1 && c.seeing.z1 - c.seeing.z0 > 1,             // treated look worse because they were sicker
    c => Math.abs(c.doing.diff - c.effect) < 1e-9,                        // same patients, drug forced on and off
    c => Math.abs(c.doing.z1) < 0.05,                                     // under do(), the treated are everyone
    c => Math.abs(c.trial.diff - c.effect) < 2 * c.trial.se && c.trial.se < 0.08 && Math.abs(c.trial.zDiff) < 0.08,
    c => c.shown.see < -0.5 && Math.abs(c.shown.doDiff - c.effect) < 1e-9 && c.shown.nT > 25 && c.shown.nT < 55 && c.shown.zGap > 0.6,   // the figure shows the same story
    c => c.two.rObs > 0.97,
    c => Math.abs(c.two.meanBdoA - c.two.theoryBdoA) < 0.03 && Math.abs(c.two.theoryBdoA - 7.5) < 1e-12 && c.two.sdBdoA < 1.05 && c.two.sdB > 4.8,
    c => Math.abs(c.two.seeA - c.two.theorySeeA) < 0.04 && c.two.nNear > 300,
    c => c.two.meanAdoB === c.two.meanA && Math.abs(c.two.meanA) < 0.03,
    c => c.dial.start > c.b + 0.5 && Math.abs(c.dial.none - c.b) < 0.15,
  ],

  steps: [
    {
      kind: 'read', phase: 'hook',
      title: 'What the records show',
      body: c => md`
A hospital's records for ${c.n} patients (simulated) hold three things: how severe the illness was ($Z$), whether the patient got a drug ($X$ = 1 or 0), and a recovery score ($Y$, higher is better).

- Patients who **got the drug** have a mean recovery score of **${fmt(c.seeing.y1, 2)}**.
- Patients who **did not** have a mean of **${fmt(c.seeing.y0, 2)}**.

The treated did worse, by ${fmt(-c.seeing.diff, 2)} points.

One more fact from the records: doctors gave the drug mainly to the sicker patients. Mean severity is ${fmt(c.seeing.z1, 2)} among the treated and ${fmt(c.seeing.z0, 2)} among the untreated.`,
    },
    {
      kind: 'predict', phase: 'hook',
      title: 'Give it to everyone',
      body: c => md`
In hospital records of ${c.n} patients, those who got a drug have a mean recovery score of ${fmt(c.seeing.y1, 2)}, those who did not ${fmt(c.seeing.y0, 2)}. Doctors gave the drug mainly to the sicker patients.

Suppose you could take these same patients and **give all of them the drug**, then rewind and **give it to none of them**. How would the two mean recovery scores compare?`,
      options: [
        { text: c => `Lower with the drug, by about ${fmt(-c.seeing.diff, 1)} points, as in the records`, misconception: 'see-is-do', why: md`The records compare sicker patients with healthier ones. Forcing the drug on everyone compares the same patients with themselves.` },
        { text: 'Higher with the drug', correct: true, why: md`Once everyone is treated, the treated are no longer the sickest, and what is left is the drug's own contribution.` },
        { text: 'The same: the drug does nothing', misconception: 'no-correlation-no-causation', why: md`A negative association is not evidence of "no effect" any more than of harm. Severity is mixed into it.` },
      ],
      reveal: md`In a simulation the rewind can actually be done: the same patients, with the same luck, treated by the doctor's choice, then all treated, then none. Watch it next.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'The same patients, three times',
      body: c => md`
Each dot is one patient: severity across, recovery score up. The first ${c.nShow} patients of the records arrive one at a time. The two horizontal lines are the mean scores of the treated and of the untreated so far.

Press **Play** and watch where the treated patients land. Then switch the world: the same ${c.nShow} patients, with the drug forced on all of them, or on none.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          height: 320,
          controls: [
            { id: 'world', label: 'world', options: c.worlds, value: c.worlds[0] },
            { id: 'k', label: 'patients', type: 'stepper', min: 1, max: c.nShow, value: 8, interval: 110 },
          ],
          view: s => c.fig(s.world, s.k),
        },
      }),
      goal: c => `Bring in all ${c.nShow} patients, then switch to a world where the drug is set by do().`,
      done: (c, w) => w.k >= c.nShow && w.world !== c.worlds[0],
      solution: c => ({ k: c.nShow, world: c.worlds[1] }),
      feedback: {
        right: c => md`
In the records the treated sit to the right, where severity is high and scores are low: among these ${c.nShow} patients they score ${z2(-c.shown.see)} lower than the untreated.

Forcing the drug on everyone lifts every patient's score by the same amount, and the gap between "all treated" and "none treated" is **${z2(c.shown.doDiff)}**. For all ${c.n} patients: ${fmt(c.doing.y1, 2)} with the drug, ${fmt(c.doing.y0, 2)} without. The drug **raises** the score by ${fmt(c.doing.diff, 2)}.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'Seeing and doing',
      body: c => md`
The records compare [[a:patients who got the drug]] with [[b:patients who did not]]. That is a difference of **conditional** means (here over all ${c.n} patients, the figure shows the first ${c.nShow}):

$$E[Y \mid \qa{X = 1}] - E[Y \mid \qb{X = 0}] = ${fmt(c.seeing.diff, 2)}$$

The bar "$\mid$" means *among the patients for whom*. It filters. Nobody's treatment is changed.

Forcing a variable to a value, whatever its usual causes say, is an **intervention**, written with the **do-operator**:

$$E[Y \mid do(X = 1)] - E[Y \mid do(X = 0)] = ${fmt(c.doing.diff, 2)}$$

$P(Y \mid X = x)$ describes the patients who happened to have that value of $X$. $P(Y \mid do(X = x))$ describes everyone, after $X$ has been set for all of them.`,
      widget: c => ({ type: 'fnplot', params: { height: 300, view: () => c.fig(c.worlds[0], c.nShow) } }),
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example: do() on a model',
      body: c => md`
The structural causal model that produced the hospital records, with standard normal noise terms:

$$Z := U_Z \qquad X := [\,Z + U_X > 0\,]$$
$$Y := ${c.effect}\cdot X ${c.sev}\,Z + U_Y$$

(The brackets mean 1 if true, 0 if false.) Compute $E[Y \mid do(X = 1)] - E[Y \mid do(X = 0)]$ from the model.`,
      widget: c => ({ type: 'dag', params: { graph: c.graph, pos: c.pos, labels: c.labels, mode: 'view', intervened: ['X'], height: 240 } }),
      lines: [
        md`**Replace one assignment.** $do(X = 1)$ deletes the assignment for $X$ and puts $X := 1$ in its place. The assignments for $Z$ and $Y$ are untouched.`,
        md`**On the graph**, $X$ no longer listens to $Z$: the arrow $Z \rightarrow X$ is cut (dotted in the figure). The arrows $X \rightarrow Y$ and $Z \rightarrow Y$ stay. This is **graph surgery**: $do(X)$ removes every arrow *into* $X$ and nothing else.`,
        md`**Severity is unchanged.** $Z$ is still $U_Z$, with mean 0 over all patients, and now all patients are treated.`,
        c => md`**Take the mean of $Y$.** $E[Y \mid do(X = 1)] = ${c.effect} \times 1 ${c.sev} \times 0 + 0 = ${c.effect}$, and with $X := 0$ it is $0$. The difference is **${c.effect}**, the coefficient of $X$.`,
      ],
      ask: c => md`In the records the treated patients had a mean severity of ${fmt(c.seeing.z1, 2)}. Why is the mean severity of the treated ${z2(c.doing.z1)} under $do(X = 1)$?`,
      options: [
        { text: 'Under do(X = 1) nobody is chosen for treatment: the treated are all patients, and X no longer carries information about Z', correct: true, why: md`With the arrow $Z \rightarrow X$ cut, an intervened variable is independent of its former causes. "The treated" are the whole population, whose mean severity is 0.` },
        { text: c => `It is not: the treated are still the sicker patients, with mean severity about ${fmt(c.seeing.z1, 2)}`, misconception: 'see-is-do', why: md`That was the mean among patients a doctor *chose* to treat. It belongs to $P(Z \mid X = 1)$, not to $P(Z \mid do(X = 1))$.` },
        { text: 'The drug lowers severity', misconception: 'do-changes-upstream', why: md`There is no arrow from $X$ to $Z$. An intervention changes only what lies downstream of it, here $Y$. Each patient's severity is exactly what it was.` },
      ],
    },
    {
      kind: 'interact', phase: 'practice', id: 'graph-surgery', support: true,
      title: 'Surgery on the graph',
      body: md`
A causal graph: severity ($Z$) affects who gets a drug ($X$) and how well patients recover ($Y$). The drug affects recovery.

An intervention $do(X)$ replaces the assignment for $X$, and on the graph it removes every arrow **into** $X$.

**Perform $do(X)$**: click the node you intervene on, and watch which arrow is cut and which paths between $X$ and $Y$ remain.`,
      widget: c => ({
        type: 'dag',
        params: {
          graph: c.graph, pos: c.pos, labels: c.labels, exposure: 'X', outcome: 'Y', mode: 'do', height: 250,
          readout: (st, info) => (st.intervened.length
            ? md`Intervening on ${st.intervened.join(', ')} leaves ${info.graph.edges.length} of ${info.original.edges.length} arrows: ${info.graph.edges.map(e => `$${e[0]} \\rightarrow ${e[1]}$`).join(', ') || 'none'}.`
            : md`No intervention yet. All ${info.original.edges.length} arrows are in place.`),
        },
      }),
      check: (c, w) => (w.intervened.length === 1 && w.intervened[0] === 'X' ? true : { ok: false, msg: w.intervened.includes('Y') ? md`Intervening on $Y$ would fix the outcome itself. The question is what happens to $Y$ when you set $X$.` : w.intervened.includes('Z') ? md`You cannot set a patient's severity, and the question is about the drug. Intervene on $X$ only.` : md`Click the node $X$ to intervene on it.` }),
      solution: () => ({ intervened: ['X'] }),
      wrongExample: () => ({ intervened: ['Y'] }),
      hints: [md`The intervention is on the drug. Click $X$ (click a node again to undo).`],
      feedback: {
        right: md`
$do(X)$ deletes $Z \rightarrow X$ and nothing else. The rest of the mechanism works as before.

Before surgery two paths joined $X$ and $Y$: the effect itself and the route through $Z$. After it only $X \rightarrow Y$ is left, so whatever association remains is the effect.`,
        wrong: md`Exactly one node should be intervened on: the drug, $X$.`,
      },
    },
    {
      kind: 'numeric', phase: 'practice', id: 'do-a-mean-b',
      title: 'Compute an intervention',
      body: c => md`
A structural causal model with two variables and standard normal noise:

$$A := U_A \qquad B := ${c.k}\,A + U_B$$

Left alone, $B$ has mean about 0 and standard deviation ${fmt(c.two.sdB, 1)}. You now perform $do(A = ${c.aSet})$ on every unit. What is the mean of $B$ afterwards?`,
      answer: c => ({ value: c.two.theoryBdoA, tol: 0.06 }),
      digits: 1,
      hints: [c => md`Replace the assignment for $A$ by $A := ${c.aSet}$ and leave the one for $B$ alone.`, md`The noise $U_B$ averages to zero.`],
      feedback: {
        right: c => md`$${c.k} \times ${c.aSet} + 0 = ${fmt(c.two.theoryBdoA, 1)}$. Simulating ${c.nAB} units gives ${fmt(c.two.meanBdoA, 2)}. The spread of $B$ also collapses, from ${fmt(c.two.sdB, 1)} to ${fmt(c.two.sdBdoA, 2)}: with $A$ held fixed, only $U_B$ still varies.`,
        wrong: c => md`Under $do(A = ${c.aSet})$ every unit has $A = ${c.aSet}$, so $B = ${c.k} \times ${c.aSet} + U_B$, and $U_B$ averages to zero.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'do-b-mean-a',
      title: 'Intervene downstream',
      body: c => md`
A structural causal model: $A := U_A$, then $B := ${c.k}\,A + U_B$, with standard normal noise. The arrow runs from $A$ to $B$, and in observed data the two are correlated at $r = ${fmt(c.two.rObs, 2)}$.

**Seeing:** among the ${c.two.nNear} simulated units whose $B$ happens to be close to ${c.bSet}, the mean of $A$ is ${fmt(c.two.seeA, 2)}.

**Doing:** you perform $do(B = ${c.bSet})$ on every unit. What is the mean of $A$ now?`,
      options: [
        { text: c => `About ${fmt(c.two.seeA, 2)}, as among units observed with that B`, misconception: 'see-is-do', why: md`A large observed $B$ is evidence that $A$ was large. A $B$ that you set yourself is evidence of nothing.` },
        { text: 'About 0, where it always was', correct: true, why: c => md`$A$ is computed before $B$ and from its own noise only, so nothing done to $B$ can reach it: the simulated mean of $A$ under $do(B = ${c.bSet})$ is ${z2(c.two.meanAdoB)}, identical to its mean without any intervention. This asymmetry is what an arrow means. $do(A)$ moves $B$, $do(B)$ does not move $A$, while seeing either one tells you about the other.` },
        { text: c => `About ${fmt(c.bSet / c.k, 1)}, from solving B = ${c.k}A for A`, misconception: 'assignment-is-equation', why: md`The assignment $:=$ cannot be turned round. $B$ is made from $A$, not $A$ from $B$.` },
      ],
      hints: [md`Which assignment does $do(B)$ replace? Does the assignment for $A$ mention $B$?`],
    },
    {
      kind: 'interact', phase: 'practice', id: 'see-equals-do',
      title: 'When seeing and doing agree',
      body: c => md`
${c.m} units simulated from $Z := U_Z$, $\;X := c\,Z + U_X$, $\;Y := ${c.b}\,X + ${c.g}\,Z + U_Y$.

- The **solid line** is seeing: the least-squares fit to the observed cloud, an estimate of $E[Y \mid X = x]$.
- The **dashed line** is doing: the average $Y$ of these same units when $X$ is set to $x$, that is $E[Y \mid do(X = x)]$. Its slope is the effect, ${c.b}.

The slider sets how strongly $Z$ drives $X$. **Find the setting where seeing and doing agree.**`,
      widget: c => ({
        type: 'fnplot',
        params: {
          height: 320,
          controls: [{ id: 'cz', label: 'c: effect of Z on X', min: 0, max: 2, step: 0.1, value: 1.2 }],
          view: s => {
            const w = c.world(s.cz), fit = w.fit;
            return {
              x: [-8, 8], y: [-10, 10], xLabel: 'X', yLabel: 'Y',
              points: [{ xs: w.X, ys: w.Y, color: 1, r: 2.8, opacity: 0.6, label: 'observed units' }],
              curves: [
                { fn: x => fit.intercept + fit.slope * x, color: 0, width: 2.5, label: `seeing: slope ${fmt(fit.slope, 2)}` },
                { fn: x => c.base + c.b * x, color: 'var(--foreground)', dash: true, width: 2.5, label: `doing: slope ${fmt(c.b, 2)}` },
              ],
              readout: md`$X := ${fmt(s.cz, 1)}\,Z + U_X$. Seeing: $Y$ rises by **${fmt(fit.slope, 2)}** per unit of $X$. Doing: by **${fmt(c.b, 2)}**. Gap: ${z2(fit.slope - c.b)}.`,
              out: { slope: fit.slope },
            };
          },
        },
      }),
      check: (c, w) => (Math.abs(w.cz) < 1e-9 ? true : { ok: false, msg: md`The observed slope is ${fmt(w.slope, 2)} and the interventional slope is ${fmt(c.b, 2)}. Which arrow would $do(X)$ cut? Make that arrow vanish by itself.` }),
      solution: () => ({ cz: 0 }),
      hints: [md`$do(X)$ cuts the arrow $Z \rightarrow X$. The slider sets the strength of exactly that arrow.`],
      feedback: {
        right: (c, w) => md`
At $c = 0$ nothing causes both $X$ and $Y$. The arrow that $do(X)$ would cut is already absent, so cutting it changes nothing: $P(Y \mid X = x) = P(Y \mid do(X = x))$. The fitted slope is ${fmt(w.slope, 2)}, equal to ${c.b} up to sampling noise.

For any other setting the observed slope overstates the effect, and nothing in the cloud tells you by how much.`,
        wrong: md`Move the slider until the two lines have the same slope.`,
      },
    },
    {
      kind: 'choice', phase: 'transfer', id: 'coin-as-scalpel',
      title: 'A coin as a scalpel',
      body: c => md`
Hospital records of ${c.n} patients, where doctors gave a drug mainly to the sickest, show the treated scoring ${fmt(-c.seeing.diff, 2)} points *lower* on recovery than the untreated. The true effect of the drug is $+${fmt(c.effect, 0)}$.

Outside a simulation you cannot rewind patients. In a simulated trial of the same ${c.n} patients a **coin flip** decides who gets the drug: ${c.trial.n1} get it. The plain difference in mean recovery score, treated minus untreated, is now **${fmt(c.trial.diff, 2)}**, with a standard error of ${fmt(c.trial.se, 2)}.

Why does the simple comparison work in the trial?`,
      options: [
        { text: 'The coin does not depend on severity, so the arrow from severity to treatment is physically cut', correct: true, why: c => md`Randomising is a $do()$ carried out in the real world. Severity still affects recovery, but it no longer affects who is treated: the mean severity of the two arms differs by only ${z2(c.trial.zDiff)}.` },
        { text: 'A trial measures severity and adjusts for it', misconception: 'slip', why: md`No adjustment was made, and none is needed. The coin balances severity, and every other cause of recovery, measured or not, up to chance.` },
        { text: 'Trials have larger samples than records', misconception: 'more-data-fixes-confounding', why: c => md`The sample is the same ${c.n} patients. More records with the same treatment habits would reproduce the same wrong answer more precisely.` },
        { text: 'The coin makes the two arms identical, so the estimate is exact', misconception: 'randomisation-is-exact', why: md`Only on average. Any one trial has chance imbalance, which is why its estimate comes with a standard error.` },
      ],
      hints: [md`What decided treatment in the records, and what decides it in the trial?`],
    },
    {
      kind: 'choice', phase: 'transfer', id: 'which-is-do',
      title: 'In the garden',
      body: md`
A gardener wants to know whether a fertiliser makes tomato plants yield more. Which of these gives her $P(\text{yield} \mid do(\text{fertiliser}))$ and not just $P(\text{yield} \mid \text{fertiliser})$?`,
      options: [
        { text: 'Comparing the yields of neighbours who chose to fertilise with those of neighbours who did not', misconception: 'see-is-do', why: md`This filters gardens by something their owners decided. Keen gardeners may fertilise *and* water, weed and pick better soil.` },
        { text: 'Tossing a coin for each plant in her plot and fertilising the ones that come up heads', correct: true, why: md`She sets the variable herself, by a rule that ignores everything else about the plant. Nothing that affects yield can also affect who gets fertiliser, so the difference in yield is the effect of fertilising (up to chance).` },
        { text: 'Keeping only the plants taller than one metre and comparing fertilised with unfertilised among them', misconception: 'see-is-do', why: md`Selecting a subset is conditioning. No plant's treatment was changed, and height may itself depend on the fertiliser.` },
        { text: 'Collecting fertiliser use and yield from ten thousand gardens, not just a hundred', misconception: 'more-data-fixes-confounding', why: md`More observations of gardeners' own choices estimate the same conditional distribution more precisely. They do not turn seeing into doing.` },
      ],
      hints: [md`In which case is the fertiliser set by her, by a rule unrelated to anything else about the plant?`],
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-do',
      title: 'From memory',
      body: md`Without looking back: what is the difference between $P(Y \mid X = x)$ and $P(Y \mid do(X = x))$, what does $do(X = x)$ change in the model and in the graph, and when do the two agree?`,
      model: md`
$P(Y \mid X = x)$ is seeing: the distribution of $Y$ among the units that happen to have $X = x$. $P(Y \mid do(X = x))$ is doing: the distribution of $Y$ if $X$ were set to $x$ for everyone.

In the model, $do(X = x)$ replaces the assignment for $X$ by $X := x$ and leaves every other assignment alone. On the graph it cuts all arrows into $X$ (graph surgery), so $X$ becomes independent of its former causes and only its descendants respond.

The two agree when nothing causes both $X$ and $Y$, as after randomisation, which is a $do()$ performed in the real world.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: c => md`
- $P(Y \mid X = x)$ is **seeing**: the distribution of $Y$ among units that happen to have $X = x$.
- $P(Y \mid do(X = x))$ is **doing**: the distribution of $Y$ if $X$ were set to $x$ for everyone.
- In the model, $do(X = x)$ replaces the assignment for $X$. On the graph it **cuts the arrows into $X$** and leaves everything else.
- After $do(X)$, $X$ is independent of its former causes, and only its descendants respond.
- Seeing and doing differ when something causes both $X$ and $Y$ (the hospital records gave ${fmt(c.seeing.diff, 2)} for a true effect of $+${fmt(c.effect, 0)}$). They agree when nothing does.
- **Randomisation** is a physical $do()$: the coin replaces whatever used to decide $X$.

A trial tells you what the drug does on average. It cannot tell you what would have happened to one particular patient under the other choice. That is the third rung, next.`,
    },
  ],
};
