import { md, fmt, pct } from '../../../app/runtime/md.js';

export default {
  id: 'c04-counterfactuals',
  title: 'Counterfactuals: abduction, action, prediction',
  track: 'causal',
  minutes: 13,
  question: 'You had coffee and now you feel bad. Would you feel fine had you skipped it? How can a question about a morning that never happened have an answer at all?',
  summary: 'Compute what one unit\'s outcome would have been under a different treatment, in three steps, and say why this needs the structural equations and cannot be checked against data.',
  prereqs: ['c03-do'],
  sources: [{ book: 'molak', chapter: 2 }, { note: '02 - Judea Pearl and the Ladder of Causation' }],
  misconceptions: {
    'cf-keeps-descendants': 'Holding the observed values of downstream variables fixed when computing a counterfactual',
    'cf-is-intervention': 'Taking the population answer under do() for the counterfactual of one unit',
    'experiment-reveals-counterfactuals': 'Expecting a large enough experiment to pin down what would have happened to individuals',
    'others-stand-in': 'Taking other units\' outcomes for the outcome this unit would have had',
  },

  setup({ E }) {
    // 1. The coffee model (the book's): T = had coffee, U = coffee-sensitive, Y = feels bad.
    const coffeeY = (t, u) => t * u + (t - 1) * (u - 1);
    const coffeeU = (t, y) => (t + y - 1) / (2 * t - 1);                 // the equation solved for U
    const coffee = { t: 1, y: 1 };
    coffee.u = coffeeU(coffee.t, coffee.y);
    coffee.cf = coffeeY(0, coffee.u);
    coffee.cases = [[0, 0], [0, 1], [1, 0], [1, 1]].map(([t, u]) => ({ t, u, y: coffeeY(t, u) }));

    // 2. A linear chain: cups of coffee -> caffeine level -> time to fall asleep.
    const b = { xm: 2, my: 3 };
    const lin = E.scm.scm({
      X: { f: (_, u) => u },
      M: { parents: ['X'], f: (v, u) => b.xm * v.X + u },
      Y: { parents: ['M'], f: (v, u) => b.my * v.M + u },
    });
    const invert = { X: o => o.X, M: o => o.M - b.xm * o.X, Y: o => o.Y - b.my * o.M };
    const obs = { X: 1, M: 2.5, Y: 9 };
    const cf = lin.counterfactual(obs, { X: 0 }, invert);
    const zeroNoise = lin.runUnit({ X: 0, M: 0, Y: 0 }, { X: 0 }).Y;      // the shortcut: all noise set to its mean
    const doMean = E.summary.mean(lin.simulate(20000, 'c04-do0', { do: { X: 0 } }).Y);
    // This person's outcome at any number of cups, and the population mean under do(X = x).
    const personY = x => lin.runUnit(cf.noise, { X: x }).Y;
    const meanY = x => lin.runUnit({ X: 0, M: 0, Y: 0 }, { X: x }).Y;
    // A few other people, for the figure: each is a line with its own noise.
    const rr = new E.RNG('c04-people');
    const others = Array.from({ length: 12 }, () => { const u = { X: 0, M: rr.normal(0, 0.8), Y: rr.normal(0, 1.5) }; return x => lin.runUnit(u, { X: x }).Y; });
    const cupsFig = x => ({
      x: [0, 3], y: [-6, 26], xLabel: 'cups of coffee in the evening (X)', yLabel: 'time relative to baseline (Y)',
      curves: [
        ...others.map(f => ({ fn: f, color: 'var(--muted)', width: 1, opacity: 0.55 })),
        { fn: meanY, color: 1, dash: true, width: 2.5, label: 'average person' },
        { fn: personY, color: 0, width: 3, label: 'this person' },
      ],
      points: [
        { x: x, y: meanY(x), color: 1, r: 5 },
        { x: x, y: personY(x), color: 0, r: 6 },
        { x: obs.X, y: obs.Y, color: 'var(--foreground)', r: 4, text: 'what happened' },
      ],
      vlines: [{ x, dash: true, label: `${fmt(x, 1)} cup${x === 1 ? '' : 's'}` }],
      readout: md`With **${fmt(x, 1)}** cup${x === 1 ? '' : 's'}: time relative to the no-coffee population mean is **${fmt(personY(x), 1)}** for this person and **${fmt(meanY(x), 1)}** on average. Negative means faster than baseline.`,
      out: { personY: personY(x), meanY: meanY(x) },
    });
    // A second person, for practice.
    const obs2 = { X: 2, M: 5, Y: 14 }, x2 = 1;
    const cf2 = lin.counterfactual(obs2, { X: x2 }, invert);
    const keepM2 = b.my * obs2.M + cf2.noise.Y;                           // the mistake of holding the observed M fixed

    // 3. Two models that no experiment can tell apart (Pearl's example).
    const half = rng => rng.bernoulli(0.5);
    const mA = E.scm.scm({ U: { f: (_, u) => u, noise: half }, T: { f: (_, u) => u, noise: half }, Y: { parents: ['U'], f: v => v.U, noise: () => 0 } });
    const mB = E.scm.scm({ U: { f: (_, u) => u, noise: half }, T: { f: (_, u) => u, noise: half }, Y: { parents: ['T', 'U'], f: v => coffeeY(v.T, v.U), noise: () => 0 } });
    const nTwo = 4000;
    const two = [mA, mB].map(m => {
      const y1 = m.simulate(nTwo, 'c04-two', { do: { T: 1 } }).Y, y0 = m.simulate(nTwo, 'c04-two', { do: { T: 0 } }).Y;   // same seed: same units
      return { p1: E.summary.mean(y1), p0: E.summary.mean(y0), ate: E.summary.mean(y1) - E.summary.mean(y0), changed: E.summary.mean(y1.map((v, i) => (v !== y0[i] ? 1 : 0))) };
    });

    // 4. Individual effects with a fixed average. Unit i has effect avg + spread * z_i.
    const r = new E.RNG('c04-units'), n = 1000, avg = 1;
    const z = E.summary.standardize(Array.from({ length: n }, () => r.normal()));
    const zc = E.summary.mean(z);
    const zs = z.map(v => v - zc);                                        // mean exactly zero
    const y0 = Array.from({ length: n }, () => r.normal(5, 1));
    const treat = r.permutation(n).map(k => (k < n / 2 ? 1 : 0));         // randomised: exactly half treated
    const world = spread => {
      const eff = zs.map(v => avg + spread * v);
      const yT = [], yC = [];
      eff.forEach((e, i) => (treat[i] ? yT.push(y0[i] + e) : yC.push(y0[i])));
      return { eff, mean: E.summary.mean(eff), fracNeg: E.summary.mean(eff.map(e => (e < 0 ? 1 : 0))), rct: E.summary.mean(yT) - E.summary.mean(yC) };
    };
    const target = 0.25;
    const grid = Array.from({ length: 31 }, (_, i) => i / 10);
    const spreadSol = grid.find(s => world(s).fracNeg >= target);
    const atSol = world(spreadSol);

    // 5. Four units, one observed outcome each.
    const units = [{ t: 1, y: 7 }, { t: 0, y: 4 }, { t: 1, y: 9 }, { t: 0, y: 6 }];
    const meanT = E.summary.mean(units.filter(u => u.t).map(u => u.y)), meanC = E.summary.mean(units.filter(u => !u.t).map(u => u.y));

    return {
      coffee, b, obs, uM: cf.noise.M, uY: cf.noise.Y, cfM: cf.world.M, cfY: cf.world.Y, unitEffect: obs.Y - cf.world.Y, pathEffect: b.xm * b.my, zeroNoise, doMean,
      cupsFig, personAt0: personY(0), personAt1: personY(1), meanAt0: meanY(0),
      obs2, x2, uM2: cf2.noise.M, uY2: cf2.noise.Y, cfM2: cf2.world.M, cfY2: cf2.world.Y, keepM2,
      two, nTwo, n, avg, world, target, spreadSol, atSol, units, meanT, meanC, groupDiff: meanT - meanC, vsControls: units[0].y - meanC,
    };
  },

  claims: [
    c => c.coffee.u === 1 && c.coffee.cf === 0,
    c => c.coffee.cases.map(k => k.y).join('') === '1001',
    c => c.uM === 0.5 && c.uY === 1.5,
    c => c.cfM === 0.5 && c.cfY === 3,
    c => c.unitEffect === 6 && c.pathEffect === 6,                        // in this linear model every unit has the same effect
    c => c.zeroNoise === 0 && Math.abs(c.doMean) < 0.1,                   // zero noise gives the interventional mean, not this unit's value
    c => c.personAt1 === c.obs.Y && c.personAt0 === c.cfY && c.meanAt0 === 0,   // the figure's line passes through the fact and gives the counterfactual
    c => c.uM2 === 1 && c.uY2 === -1 && c.cfM2 === 3 && c.cfY2 === 8 && c.keepM2 === c.obs2.Y,
    c => c.two.every(m => Math.abs(m.ate) < 0.05 && Math.abs(m.p1 - 0.5) < 0.03 && Math.abs(m.p0 - 0.5) < 0.03),
    c => c.two[0].changed === 0 && c.two[1].changed === 1,
    c => Math.abs(c.world(0).mean - c.avg) < 1e-9 && Math.abs(c.atSol.mean - c.avg) < 1e-9 && c.world(0).fracNeg === 0,
    c => c.spreadSol > 1 && c.spreadSol < 2 && c.atSol.fracNeg >= c.target,
    c => Math.abs(c.atSol.rct - c.avg) < 0.25 && Math.abs(c.world(0).rct - c.avg) < 0.25,
    c => c.groupDiff === 3 && c.vsControls === 2,
  ],

  steps: [
    {
      kind: 'read', phase: 'hook',
      title: 'A question about one morning',
      body: md`
You had coffee this morning and now you feel bad. Would you feel fine if you had skipped it?

This is not a question for the do-operator. $P(Y \mid do(\text{coffee}))$ describes what happens to people in general when coffee is given. An experiment can estimate it without knowing anything about you.

Your question is about **one unit** (you, this morning) whose actual outcome is **already known**, and it asks about a world that did not happen. That is a **counterfactual**: the third rung of the ladder. The morning cannot be rerun, so it looks unanswerable.`,
    },
    {
      kind: 'predict', phase: 'hook',
      title: 'The coffee model',
      body: c => md`
A small structural model. $T$ is 1 if you had coffee. $U$ is 1 if you are coffee-sensitive: it is the noise term, the part of you the model does not observe. $Y$ is 1 if you feel bad.

$$Y := T\,U + (T-1)(U-1)$$

The four possible cases:

${c.coffee.cases.map(k => `- $T=${k.t},\\ U=${k.u}$ gives $Y=${k.y}$`).join('\n')}

**The facts:** you had coffee ($T=1$) and you feel bad ($Y=1$). Nobody told you your $U$.

Had you skipped the coffee, would you feel bad?`,
      options: [
        { text: 'No: Y would have been 0', correct: true, why: md`The facts pin down $U$, and that $U$ with $T=0$ gives the answer.` },
        { text: 'Yes: Y would still have been 1', why: md`That would need $T=0$ and $U=0$. But $U=0$ contradicts the facts: with coffee, an insensitive person feels fine.` },
        { text: 'It cannot be worked out, because U was not observed', why: md`$U$ was not observed, but it can be inferred: only one value of $U$ is compatible with what happened.` },
      ],
      reveal: c => md`
With $T=1$, the only case that gives $Y=1$ has $U=${c.coffee.u}$: you are coffee-sensitive. A coffee-sensitive person without coffee ($T=0$, $U=${c.coffee.u}$) has $Y=${c.coffee.cf}$. You would have felt fine.

The facts did the work: they told you which person you are. The same logic with numbers comes next.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'Which line are you on?',
      body: c => md`
A model with numbers: $X$ cups of coffee in the evening, $M$ the caffeine level, $Y$ the time to fall asleep (in arbitrary units, counted from the average person's time with no coffee).

$$M := ${c.b.xm}X + U_M \qquad Y := ${c.b.my}M + U_Y$$

Each thin line is one possible person: their own noise ($U_M$, $U_Y$) fixes how long they would take at any number of cups. The dashed line is the average person.

Last night one person had ${c.obs.X} cup and took ${c.obs.Y} (the labelled dot). Only one line passes through that dot. Slide along it: how long would **this** person have taken with no coffee?`,
      widget: c => ({
        type: 'fnplot',
        params: {
          height: 330,
          controls: [{ id: 'x', label: 'cups', min: 0, max: 3, step: 0.5, value: c.obs.X }],
          view: s => c.cupsFig(s.x),
        },
      }),
      goal: 'Set the cups to 0 and read this person\'s time to fall asleep.',
      done: (c, w) => w.x === 0,
      solution: () => ({ x: 0 }),
      feedback: {
        right: c => md`
With no coffee this person would have taken **${c.personAt0}**, not the ${c.obs.Y} that happened. The average person would take ${c.meanAt0}.

The two answers differ because this person is not average, and the one observation (${c.obs.X} cup, ${c.obs.Y}) is what told you so: it picked their line out of all the possible ones.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'Abduction, action, prediction',
      body: c => md`
A counterfactual for one unit is computed in three steps.

- **Abduction.** Use the facts to recover the unit's noise terms. In the figure: the observed dot picks out [[a:this person's line]].
- **Action.** Set the treatment to the value you are asking about, exactly as $do()$ would: move to 0 cups.
- **Prediction.** Run the model with the **recovered** noise: read [[a:this person's line]] there.

$$Y_{X=0} = ${c.b.my}\,(${c.b.xm} \cdot 0 + \qa{U_M}) + \qa{U_Y} = ${c.cfY}$$

Action and prediction alone are an ordinary intervention, and with the noise at its average they give the [[b:average person]]: $\qb{E[Y \mid do(X = 0)]} = ${c.zeroNoise}$. Abduction is what makes the answer about *this* unit.`,
      widget: c => ({ type: 'fnplot', params: { height: 320, view: () => c.cupsFig(0) } }),
    },
    {
      kind: 'read', phase: 'name',
      title: 'Potential outcomes: Y(0), Y(1) and the individual effect',
      body: c => md`
The same idea has a shorter notation. For unit $i$ and a treatment that is 0 or 1, the **potential outcomes** are

- $Y_i(1)$ (also written $Y_{i}^{X=1}$ or $Y_{X=1}$): the outcome unit $i$ would have if treated,
- $Y_i(0)$: the outcome unit $i$ would have if not treated.

Each is what the three steps compute: the subscript or bracket names the action, the unit's recovered noise stays. Here, $Y_i(${c.obs.X}) = ${c.obs.Y}$ is the fact and $Y_i(0) = ${c.cfY}$ is the counterfactual.

The **individual effect** is $\tau_i = Y_i(1) - Y_i(0)$. Only one of the two outcomes is ever observed, so $\tau_i$ is never observed directly. Averaging over units gives the **average treatment effect**, $E[Y(1) - Y(0)]$, which is the quantity $do()$ describes. Later lessons use $Y(0)$ and $Y(1)$ freely.`,
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example: the three steps with numbers',
      body: c => md`
The model, with $X$ cups of coffee, $M$ caffeine level and $Y$ time to fall asleep relative to the no-coffee population mean:

$$M := ${c.b.xm}X + U_M \qquad Y := ${c.b.my}M + U_Y$$

One person was observed with $X = ${c.obs.X}$, $M = ${c.obs.M}$, $Y = ${c.obs.Y}$. What would this person’s time relative to baseline have been with no coffee?`,
      widget: () => ({ type: 'dag', params: { graph: 'X -> M -> Y', pos: { X: [0.1, 0.5], M: [0.5, 0.5], Y: [0.9, 0.5] }, mode: 'view', height: 120, labels: { X: 'cups of coffee', M: 'caffeine level', Y: 'time to fall asleep' } } }),
      lines: [
        c => md`**Abduction, first equation.** Solve it for the noise: $U_M = M - ${c.b.xm}X = ${c.obs.M} - ${c.b.xm} \times ${c.obs.X} = ${c.uM}$. This person ends up with a bit more caffeine per cup than average.`,
        c => md`**Abduction, second equation.** $U_Y = Y - ${c.b.my}M = ${c.obs.Y} - ${c.b.my} \times ${c.obs.M} = ${c.uY}$. Every noise term of this person is now known.`,
        md`**Action.** Replace the value of $X$ by the one asked about: $X := 0$.`,
        c => md`**Prediction.** Run the equations in order with this person's noise: $M = ${c.b.xm} \times 0 + ${c.uM} = ${c.cfM}$, then $Y = ${c.b.my} \times ${c.cfM} + ${c.uY} = ${c.cfY}$.`,
        c => md`With no coffee: **${c.cfY}** instead of ${c.obs.Y}. The cup cost this person ${c.unitEffect}, which equals $${c.b.xm} \times ${c.b.my}$. It would be the same for everyone here, because the noise is simply added on. That is a property of this model, not of counterfactuals in general.`,
      ],
      ask: c => md`In the prediction step, why is $M$ recomputed as ${c.cfM} and not kept at the observed ${c.obs.M}?`,
      options: [
        { text: 'M listens to X, so in the world with X = 0 it takes a new value. Only the noise terms are carried over from the facts', correct: true, why: md`The facts are used once, to recover the noise. Everything downstream of the changed variable is then computed afresh.` },
        { text: c => `It should be kept: M = ${c.obs.M} was observed, and facts cannot be changed`, misconception: 'cf-keeps-descendants', why: c => md`Keeping $M = ${c.obs.M}$ gives back $Y = ${c.obs.Y}$: the coffee would then have no effect at all. The caffeine level is a consequence of the cups, so it belongs to the world that happened, not to the one being imagined.` },
        { text: 'Because M is a noise term', misconception: 'slip', why: md`$M$ is a variable of the model with its own assignment. The noise terms are $U_M$ and $U_Y$.` },
      ],
    },
    {
      kind: 'numeric', phase: 'practice', id: 'abduct-um', support: true,
      title: 'Abduction for another person',
      body: c => md`
A structural model for cups of coffee $X$, caffeine level $M$ and time to fall asleep $Y$ relative to the no-coffee population mean:

$$M := ${c.b.xm}X + U_M \qquad Y := ${c.b.my}M + U_Y$$

Another person was observed with $X = ${c.obs2.X}$, $M = ${c.obs2.M}$, $Y = ${c.obs2.Y}$.

Abduction means solving each equation for its noise term: $U_M = M - ${c.b.xm}X$. What is this person's $U_M$?`,
      answer: c => ({ value: c.uM2, tol: 0.01 }),
      hints: [c => md`$U_M = ${c.obs2.M} - ${c.b.xm} \times ${c.obs2.X}$.`],
      feedback: {
        right: c => md`$U_M = ${c.obs2.M} - ${c.b.xm} \times ${c.obs2.X} = ${c.uM2}$. Abduction used the number ${c.b.xm}. The diagram $X \rightarrow M \rightarrow Y$ alone says which variables enter each equation, not what the equations are, so it could not have given you $U_M$.`,
        wrong: c => md`The equation says $M = ${c.b.xm}X + U_M$. Put in $M = ${c.obs2.M}$ and $X = ${c.obs2.X}$ and solve for $U_M$.`,
      },
    },
    {
      kind: 'numeric', phase: 'practice', id: 'counterfactual-y',
      title: 'The whole computation',
      body: c => md`
A structural model for cups of coffee $X$, caffeine level $M$ and time to fall asleep $Y$ relative to the no-coffee population mean:

$$M := ${c.b.xm}X + U_M \qquad Y := ${c.b.my}M + U_Y$$

One person was observed with $X = ${c.obs2.X}$, $M = ${c.obs2.M}$, $Y = ${c.obs2.Y}$.

What would this person’s time relative to baseline have been with ${c.x2} cup instead of ${c.obs2.X}?`,
      answer: c => ({ value: c.cfY2, tol: 0.01 }),
      hints: [
        c => md`Abduction: $U_M = ${c.obs2.M} - ${c.b.xm} \times ${c.obs2.X}$ and $U_Y = ${c.obs2.Y} - ${c.b.my} \times ${c.obs2.M}$.`,
        c => md`Action: $X := ${c.x2}$. Prediction: first the new $M = ${c.b.xm} \times ${c.x2} + U_M$, then $Y = ${c.b.my}M + U_Y$.`,
      ],
      feedback: {
        right: c => md`Abduction: $U_M = ${c.uM2}$, $U_Y = ${c.uY2}$. Action: $X := ${c.x2}$. Prediction: $M = ${c.b.xm} \times ${c.x2} + ${c.uM2} = ${c.cfM2}$, then $Y = ${c.b.my} \times ${c.cfM2} + (${c.uY2}) = ${c.cfY2}$, instead of the ${c.obs2.Y} that happened.`,
        wrong: c => md`Recover the noise first ($U_M = ${c.uM2}$, $U_Y = ${c.uY2}$). Then set $X = ${c.x2}$ and work downstream: the old $M = ${c.obs2.M}$ no longer applies, because $M$ listens to $X$.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'skip-abduction',
      title: 'A shortcut',
      body: c => md`
$$M := ${c.b.xm}X + U_M \qquad Y := ${c.b.my}M + U_Y$$

Both noise terms average zero across people. One person was observed with $X = ${c.obs.X}$, $M = ${c.obs.M}$, $Y = ${c.obs.Y}$, and their counterfactual outcome under $X = 0$ is ${c.cfY}.

A colleague skips abduction: "Set $X = 0$ and the noise to its average, zero. Then $M = 0$ and $Y = ${c.zeroNoise}$." What did the colleague compute?`,
      options: [
        { text: 'The average outcome if everyone were set to X = 0', correct: true, why: c => md`That is $E[Y \mid do(X=0)] = ${c.zeroNoise}$, a rung-two quantity about the population (a simulation of 20,000 people under $do(X=0)$ gives a mean of ${fmt(Math.abs(c.doMean) < 0.005 ? 0 : c.doMean, 2)}). It ignores what is known about this person, whose noise terms are ${c.uM} and ${c.uY}, not zero.` },
        { text: 'The same counterfactual, by a shorter route', misconception: 'cf-is-intervention', why: c => md`The numbers differ: ${c.zeroNoise} against ${c.cfY}. The shortcut throws away this person's noise, which is exactly what the facts were used to recover.` },
        { text: 'What is expected for people who are observed not to drink coffee', misconception: 'see-is-do', why: md`That would be conditioning, $E[Y \mid X=0]$, rung one. The colleague changed the equation for $X$, which is an intervention. (In this particular model the two happen to coincide, since nothing confounds $X$ and $Y$.)` },
      ],
      hints: [md`Whose noise is zero? Compare with the noise recovered for this person.`],
    },
    {
      kind: 'choice', phase: 'practice', id: 'two-models-one-experiment',
      title: 'Two models, one experiment',
      body: md`
Two structural models for a drug $T$ and recovery $Y$. In both, $U$ is 0 or 1 with equal chances and is never observed.

- **Model A:** $Y := U$. The drug does nothing to anyone.
- **Model B:** $Y := T\,U + (T-1)(U-1)$. The drug flips the outcome of every single patient: it cures half and harms the other half.

Assign each patient at random to treatment or control **once** and measure recovery **once**. You observe only $T$ and $Y$. The hidden variable $U$ is unavailable. With as many patients as you like, can this experiment distinguish the two models?`,
      options: [
        { text: 'No. Both models predict the same recovery distribution in each arm.', correct: true, why: c => md`
Simulating ${c.nTwo} patients from each model under $do(T=1)$ and $do(T=0)$: recovery rates ${fmt(c.two[0].p1, 2)} and ${fmt(c.two[0].p0, 2)} in model A, ${fmt(c.two[1].p1, 2)} and ${fmt(c.two[1].p0, 2)} in model B. Yet the share of patients whose outcome depends on the drug is ${pct(c.two[0].changed)} in A and ${pct(c.two[1].changed)} in B.

The interventional distributions are the same and the counterfactuals are opposite: a treated patient who recovered would have recovered anyway under A, and would not have under B. Rung three needs the structural equations themselves, and those are assumptions.` },
        { text: 'Yes: the average effect of the drug differs between the models', misconception: 'ate-is-individual', why: md`In model B the cures and the harms cancel exactly, so the average effect is zero, as in model A. An average of zero does not mean zero for each patient.` },
        { text: 'Yes: with enough patients any difference between models shows up', misconception: 'experiment-reveals-counterfactuals', why: md`Sample size removes noise. It cannot reveal a difference that the distribution of the measured variables does not contain.` },
      ],
      hints: [md`Under each model, what share of patients recover when treated? And when untreated?`],
    },
    {
      kind: 'interact', phase: 'practice', id: 'individual-vs-average',
      title: 'Individual and average effects',
      body: c => md`
${c.n} simulated units. Each has its own **individual effect**: its outcome if treated minus its outcome if untreated. In a simulation both are known, so the histogram can show every individual effect.

The **average effect** is fixed at ${c.avg}. The slider changes only how much the individual effects differ between units.

**Make at least ${pct(c.target)} of the units worse off under treatment (individual effect below zero)**, and watch what a randomised experiment reports.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          height: 260,
          controls: [{ id: 'spread', label: 'spread of individual effects', min: 0, max: 3, step: 0.1, value: 0 }],
          view: s => {
            const w = c.world(s.spread);
            const lo = -6, hi = 8, bins = 56, width = (hi - lo) / bins;
            const counts = new Array(bins).fill(0);
            for (const e of w.eff) counts[Math.max(0, Math.min(bins - 1, Math.floor((e - lo + 1e-9) / width)))]++;
            const xs = counts.map((_, i) => lo + (i + 0.5) * width);
            return {
              x: [lo, hi], y: [0, Math.max(...counts) * 1.12], xLabel: 'individual effect (treated minus untreated outcome of the same unit)', yLabel: 'units',
              bars: { xs, hs: counts, width, color: xs.map(x => (x < 0 ? 3 : 1)) },
              vlines: [{ x: c.avg, label: 'average effect', dash: true }, { x: 0, label: '0', labelY: 1 }],
              readout: md`Average of the ${c.n} individual effects: **${fmt(w.mean, 2)}**. Difference in group means from a randomised experiment on these units: **${fmt(w.rct, 2)}**. Units with a negative effect: **${pct(w.fracNeg)}**.`,
              out: { fracNeg: w.fracNeg, rct: w.rct, meanEff: w.mean },
            };
          },
        },
      }),
      check: (c, w) => w.fracNeg >= c.target,
      solution: c => ({ spread: c.spreadSol }),
      hints: [md`Move the slider to the right. The bars left of zero are the units the treatment harms.`, c => md`A spread of about ${fmt(c.spreadSol, 1)} is enough.`],
      feedback: {
        right: (c, w) => md`
${pct(w.fracNeg)} of the units are harmed, and the experiment still reports about ${fmt(w.rct, 2)}, close to the average of ${c.avg}, as it did with no spread at all (${fmt(c.world(0).rct, 2)}).

With one treatment assignment and one outcome per unit, this experiment estimates an **average** effect. The two arm means alone cannot tell us how widely individual effects vary.`,
        wrong: (c, w) => md`Only ${pct(w.fracNeg)} of the units have a negative effect. Increase the spread.`,
      },
    },
    {
      kind: 'choice', phase: 'transfer', id: 'fundamental-problem',
      title: 'Without a model',
      body: c => md`
Data from four plots of a field trial. Each plot either got a fertiliser ($T=1$) or not ($T=0$), by coin flip, and its yield $Y$ was measured once. Nobody has a structural model of the plots.

${c.units.map((u, i) => `- Plot ${i + 1}: $T=${u.t}$, $Y=${u.y}$`).join('\n')}

What is the individual effect of the fertiliser on plot 1?`,
      options: [
        { text: 'It cannot be computed from these data', correct: true, why: c => md`It is plot 1's yield if treated (${c.units[0].y}, observed) minus plot 1's yield if untreated (never observed). No unit can be both treated and untreated at the same time under the same circumstances. This is the **fundamental problem of causal inference**. Abduction got round it only because the structural equations were given.` },
        { text: c => `${c.vsControls}: its yield minus the mean of the untreated plots`, misconception: 'others-stand-in', why: md`That replaces plot 1's missing untreated yield by other plots' yields. It is a guess that plot 1 would have behaved like the average untreated plot, which is an assumption about plot 1, not an observation.` },
        { text: c => `${c.groupDiff}: the mean of the treated minus the mean of the untreated`, misconception: 'ate-is-individual', why: md`With random assignment this estimates the **average** effect (very roughly, with two plots per group). It is not the effect on plot 1, which may be larger, smaller or of the opposite sign.` },
      ],
      hints: [md`Write the individual effect as a difference of two outcomes of the same plot. Which of the two is in the table?`],
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-counterfactual',
      title: 'From memory',
      body: md`Without looking back: what are the three steps for computing a counterfactual, what does skipping the first one give you, and why can an experiment not check a counterfactual?`,
      model: md`
Abduction: use the unit's observed values to solve the structural equations for its noise terms. Action: set the treatment to the value asked about, as $do()$ would. Prediction: run the modified model with the recovered noise, recomputing everything downstream.

Skipping abduction (noise at its average or drawn afresh) gives the interventional answer for the population, not the answer for this unit.

Only one of a unit's potential outcomes is ever observed (the fundamental problem of causal inference). Experiments recover averages of individual effects, and two models can agree on both arms of a single-assignment trial while disagreeing about individual responses, so counterfactuals rest on the assumed equations.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: md`
- A **counterfactual** asks what the outcome of one particular unit would have been under a different treatment, given what actually happened to it.
- It is computed in three steps. **Abduction:** recover the unit's noise from the facts. **Action:** set the treatment, as in $do()$. **Prediction:** run the model with the recovered noise.
- Skipping abduction gives the interventional answer for the population, not the answer for the unit.
- Counterfactuals need the **structural equations**. A diagram is not enough, and a trial with one treatment assignment and one outcome per person can leave two models indistinguishable even when their individual predictions differ.
- The **fundamental problem of causal inference**: only one of a unit's potential outcomes is ever observed. Experiments recover averages of individual effects, not the individual effects.

Next in this unit: "Spurious association" and "Post-treatment bias" show what a regression can and cannot do about confounding. After that, graphs become objects to compute with.`,
    },
  ],
};
