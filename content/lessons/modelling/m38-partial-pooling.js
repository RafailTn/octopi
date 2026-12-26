import { md, fmt, pct } from '../../../app/runtime/md.js';

const avg = xs => { let s = 0; for (const x of xs) s += x; return xs.length ? s / xs.length : NaN; };

// The tank figure: raw proportions, estimates, a line joining each pair, the three size blocks.
const tankView = (c, est, { line, lineLabel, estLabel, mark } = {}) => {
  const xs = c.raw.map((_, j) => j + 1);
  return {
    x: [0, 49], y: [0, 1.14], xLabel: 'tank', yLabel: 'proportion surviving',
    segments: [...xs.map((x, j) => ({ x1: x, y1: c.raw[j], x2: x, y2: est[j], width: 1.2 })), ...(mark === undefined ? [] : [{ x1: mark + 1, y1: 0.36, x2: mark + 1, y2: Math.min(c.raw[mark], est[mark]) - 0.04, width: 1, dash: '3 3' }])],
    points: [
      { xs, ys: c.raw, color: 1, r: 3.5, label: 'raw proportion', tip: i => `tank ${i + 1}: ${c.S[i]} of ${c.N[i]}` },
      { xs, ys: est, color: 0, r: 3.5, ring: false, label: estLabel || 'estimate', tip: i => `tank ${i + 1}: ${(100 * est[i]).toFixed(0)}%` },
    ],
    hlines: line === undefined ? [] : [{ y: line, label: lineLabel, dash: true }],
    vlines: [{ x: 16.5, color: 'var(--muted)', width: 1 }, { x: 32.5, color: 'var(--muted)', width: 1 }],
    texts: [
      { x: 8.5, y: 1.085, text: '10 tadpoles', anchor: 'middle' }, { x: 24.5, y: 1.085, text: '25 tadpoles', anchor: 'middle' }, { x: 40.5, y: 1.085, text: '35 tadpoles', anchor: 'middle' },
      ...(mark === undefined ? [] : [{ x: mark + 1, y: 0.3, text: `tank ${mark + 1}`, anchor: 'middle' }]),
    ],
  };
};

export default {
  id: 'm38-partial-pooling',
  title: 'Partial pooling and shrinkage',
  track: 'modelling',
  minutes: 14,
  question: 'All ten tadpoles in one tank survived. Is that tank\'s survival probability 100%, and what do 47 other tanks have to say about it?',
  summary: 'Explain how a multilevel model learns a prior from the clusters themselves, predict which clusters shrink most, and say why that gives estimates closer to the truth on average.',
  prereqs: ['m32-aggregated-binomial', 'm22-regularising'],
  sources: [
    { book: 'sr', chapter: 13, section: '13.1' },
    { book: 'sr', chapter: 13, section: '13.2' },
    { note: '13 - Models With Memory' },
  ],
  misconceptions: {
    'raw-rate-at-face-value': 'Taking a proportion from a handful of observations as the cluster\'s true rate',
    'shrinkage-size-rule': 'Thinking shrinkage is a hand-made penalty on small clusters, not a consequence of the model',
  },
  data: { frogs: 'rethinking/reedfrogs', post: 'precomputed/m38-partial-pooling' },

  setup({ data, E }) {
    const { mean } = E.summary, lg = E.special.logistic, logit = E.special.logit;
    const S = data.frogs.map(r => r.surv), N = data.frogs.map(r => r.density), J = S.length;
    const raw = S.map((s, j) => s / N[j]);
    const draws = data.post.draws;
    // Partial pooling: posterior mean survival probability per tank, from the PyMC fit (tools/precompute/m38-partial-pooling.py).
    const part = S.map((_, j) => mean(draws.a.map(a => lg(a[j]))));
    const aBar = data.post.summary.a_bar.mean, sigma = data.post.summary.sigma.mean;
    const pBar = mean(draws.a_bar.map(lg));
    const complete = E.summary.sum(S) / E.summary.sum(N);
    const sizes = [10, 25, 35];
    const move = part.map((p, j) => Math.abs(p - raw[j]));
    const moveBy = sizes.map(n => mean(move.filter((_, j) => N[j] === n)));
    const notCloser = part.map((_, j) => j).filter(j => Math.abs(part[j] - pBar) >= Math.abs(raw[j] - pBar));
    const nCloser = J - notCloser.length, odd = notCloser[0];
    const full = S.findIndex((s, j) => N[j] === 10 && s === 10);
    // Two small tanks: one near the average, one far from it.
    const near = S.findIndex((s, j) => N[j] === 10 && s === 9), far = S.findIndex((s, j) => N[j] === 10 && s === 4);
    const small = S.map((_, j) => j).filter(j => N[j] === 10);
    const corExtreme = E.summary.cor(small.map(j => Math.abs(raw[j] - pBar)), small.map(j => move[j]));

    // Three tanks with the same raw proportion (40%) and different sizes, for the worked example.
    const same = sizes.map(n => S.findIndex((s, j) => N[j] === n && Math.abs(s / n - 0.4) < 1e-9));
    const aR = E.summary.round(aBar, 2), sR = E.summary.round(sigma, 2);     // the rounded values quoted in the text
    const priorPrec = 1 / (sR * sR), rawLogit = logit(0.4);
    const approx = same.map(j => {
      const prec = N[j] * raw[j] * (1 - raw[j]), w = prec / (prec + priorPrec), est = w * rawLogit + (1 - w) * aR;
      return { j, prec, w, est, p: lg(est), model: part[j] };
    });

    // The multilevel binomial model without MCMC. Each tank's log-odds is integrated out on a grid of
    // z = (a - a_bar) / sigma. Priors as in the notes: a_bar ~ Normal(0, 1.5), sigma ~ Exponential(1).
    const nodes = step => { const zs = []; for (let z = -5; z <= 5 + 1e-9; z += step) zs.push(z); return zs; };
    // Posterior mean of p and the marginal likelihood for one cluster, with the population (ab, sg) fixed.
    const cluster = (s, n, ab, sg, zs) => {
      let num = 0, den = 0;
      for (const z of zs) {
        const a = ab + sg * z, e = Math.exp(-a), lp = -Math.log1p(e);
        const L = Math.exp(-0.5 * z * z + s * lp + (n - s) * (lp - a));
        den += L; num += L / (1 + e);
      }
      return { p: num / den, ml: den };
    };
    const zFine = nodes(0.125), zCoarse = nodes(0.4);
    const condP = (s, n, ab, sg) => cluster(s, n, ab, sg, zFine).p;
    // sigma set by hand, a_bar re-estimated for that sigma (posterior mean on a grid).
    const sigCache = new Map();
    const fitAt = sg => {
      const key = sg.toFixed(3);
      if (sigCache.has(key)) return sigCache.get(key);
      const abs = [], lw = [];
      for (let ab = -1; ab <= 3.5 + 1e-9; ab += 0.05) {
        let l = -0.5 * (ab / 1.5) ** 2;
        for (let j = 0; j < J; j++) l += Math.log(cluster(S[j], N[j], ab, sg, zFine).ml);
        abs.push(ab); lw.push(l);
      }
      const mx = Math.max(...lw), w = lw.map(v => Math.exp(v - mx)), tot = E.summary.sum(w);
      const ab = E.summary.sum(abs.map((a, i) => a * w[i])) / tot;
      const p = S.map((s, j) => condP(s, N[j], ab, sg));
      const out = { aBar: ab, pAvg: lg(ab), p, spread: Math.max(...p) - Math.min(...p), moveBy: sizes.map(n => mean(p.map((v, j) => Math.abs(v - raw[j])).filter((_, j) => N[j] === n))) };
      sigCache.set(key, out);
      return out;
    };
    const atModel = fitAt(sR), atZero = fitAt(0.05), atWide = fitAt(4);
    const plugErr = Math.max(...part.map((p, j) => Math.abs(p - atModel.p[j])));
    const spreadMax = 0.1;                                    // "every tank gets nearly the same estimate"
    const sigmaGrid = [0.05, 0.1, 0.15, 0.2, 0.3, 0.5];
    const sigmaPass = sigmaGrid.filter(s => fitAt(s).spread < spreadMax);

    // Both hyperparameters on a grid: the full model, used for the simulated ponds.
    const fitML = (Sj, Nj) => {
      const n = Sj.length, lw = [], cells = [];
      for (let i = 0; i < 17; i++) for (let m = 0; m < 17; m++) {
        const ab = 0.1875 * i, sg = 0.5 + 0.175 * m, pj = new Array(n);
        let l = -0.5 * (ab / 1.5) ** 2 - sg;
        for (let j = 0; j < n; j++) { const r = cluster(Sj[j], Nj[j], ab, sg, zCoarse); l += Math.log(r.ml); pj[j] = r.p; }
        lw.push(l); cells.push({ ab, sg, pj });
      }
      const mx = Math.max(...lw), w = lw.map(v => Math.exp(v - mx)), tot = E.summary.sum(w);
      let ab = 0, sg = 0;
      const p = new Array(n).fill(0);
      w.forEach((wi, i) => { const q = wi / tot; ab += q * cells[i].ab; sg += q * cells[i].sg; for (let j = 0; j < n; j++) p[j] += q * cells[i].pj[j]; });
      return { aBar: ab, sigma: sg, p };
    };
    const gridFrogs = fitML(S, N);
    const gridErr = Math.max(...part.map((p, j) => Math.abs(p - gridFrogs.p[j])));

    // The book's pond simulation: 60 ponds, known truth, no pooling against partial pooling.
    const truth = { aBar: 1.5, sigma: 1.5 }, pondSizes = [5, 10, 25, 35];
    const Ni = pondSizes.flatMap(n => new Array(15).fill(n));
    const cache = new Map();
    const ponds = k => {
      if (cache.has(k)) return cache.get(k);
      const r = new E.RNG(`m38-ponds-${k}`);
      const pTrue = Ni.map(() => lg(r.normal(truth.aBar, truth.sigma))), Si = Ni.map((n, j) => r.binomial(n, pTrue[j]));
      const fit = fitML(Si, Ni);
      const eNo = Si.map((s, j) => Math.abs(s / Ni[j] - pTrue[j])), ePart = fit.p.map((p, j) => Math.abs(p - pTrue[j]));
      const by = e => pondSizes.map(n => mean(e.filter((_, j) => Ni[j] === n)));
      const out = { eNo, ePart, mNo: mean(eNo), mPart: mean(ePart), byNo: by(eNo), byPart: by(ePart), wins: ePart.filter((e, j) => e < eNo[j]).length };
      cache.set(k, out);
      return out;
    };
    const ref = ponds(0), nRep = 10;
    const reps = Array.from({ length: nRep }, (_, k) => ponds(k));
    const repWins = reps.filter(r => r.mPart < r.mNo).length;
    const repNo = mean(reps.map(r => r.mNo)), repPart = mean(reps.map(r => r.mPart));
    const repByNo = pondSizes.map((_, g) => mean(reps.map(r => r.byNo[g]))), repByPart = pondSizes.map((_, g) => mean(reps.map(r => r.byPart[g])));
    const repGain = repByNo.map((v, g) => v - repByPart[g]);
    const repPondShare = mean(reps.map(r => r.wins)) / Ni.length;

    // Transfer: two clinics judged against a population of clinics that has already been estimated.
    const clinic = { typical: 0.6, sigma: 1, n: 200, a: { s: 3, n: 3 }, b: { s: 48, n: 60 } };
    clinic.aEst = condP(clinic.a.s, clinic.a.n, logit(clinic.typical), clinic.sigma);
    clinic.bEst = condP(clinic.b.s, clinic.b.n, logit(clinic.typical), clinic.sigma);
    const p10of10 = E.dist.binomial(10, 0.9).pdf(10), p3of3 = E.dist.binomial(3, clinic.typical).pdf(3);

    return {
      S, N, J, raw, part, aBar, sigma, aR, sR, pBar, complete, sizes, move, moveBy, nCloser, notCloser, odd, full, near, far, corExtreme,
      same, approx, priorPrec, rawLogit,
      fitAt, atModel, atZero, atWide, plugErr, spreadMax, sigmaPass,
      gridFrogs, gridErr, truth, pondSizes, Ni, ponds, ref, nRep, repWins, repNo, repPart, repByNo, repByPart, repGain, repPondShare,
      clinic, p10of10, p3of3, rhat: data.post.rhat_max,
      nBySize: sizes.map(n => N.filter(v => v === n).length),
    };
  },

  claims: [
    c => c.J === 48 && c.nBySize.every(n => n === 16),
    c => c.rhat < 1.02,
    c => Math.abs(c.aBar - 1.35) < 0.1 && Math.abs(c.sigma - 1.62) < 0.1,       // the usual m13.2 posterior means
    c => c.gridErr < 0.01 && Math.abs(c.gridFrogs.aBar - c.aBar) < 0.03 && Math.abs(c.gridFrogs.sigma - c.sigma) < 0.03,   // grid integration agrees with PyMC
    c => c.nCloser === 47 && c.notCloser.length === 1 && Math.abs(c.raw[c.odd] - c.pBar) < 0.02,   // all but one move towards the average tank; the exception started on it
    c => c.moveBy[0] > c.moveBy[1] && c.moveBy[1] > c.moveBy[2] && c.moveBy[0] > 2 * c.moveBy[2],   // small tanks shrink most
    c => c.full >= 0 && c.near >= 0 && c.far >= 0,
    c => c.part[c.full] < 0.97 && c.part[c.full] > 0.85 && c.part[c.full] > c.complete,
    c => c.move[c.far] > 1.5 * c.move[c.near] && c.corExtreme > 0.5,             // extreme small tanks shrink more
    c => c.complete > 0.6 && c.complete < c.pBar,
    // worked example: three tanks at 40%, sizes 10, 25, 35
    c => c.same.every(j => j >= 0) && c.same[0] === c.far,
    c => c.approx[0].w < c.approx[1].w && c.approx[1].w < c.approx[2].w,
    c => Math.abs(c.approx[0].w - 0.86) < 0.005 && Math.abs(c.approx[2].w - 0.96) < 0.005,
    c => c.approx.every(a => Math.abs(a.p - a.model) < 0.03),                    // the precision-weighted approximation is close to the fitted model
    c => c.approx[0].model > c.approx[1].model && c.approx[1].model > c.approx[2].model && c.approx[2].model > 0.4,
    // sigma set by hand
    c => c.plugErr < 0.02,                                                       // at the estimated sigma: the fitted model, nearly
    c => c.atZero.spread < 0.02 && Math.abs(c.atZero.pAvg - c.complete) < 0.02,  // sigma near 0: complete pooling
    c => c.atWide.moveBy.every((m, g) => m < 0.5 * c.atModel.moveBy[g]),         // large sigma: towards no pooling
    c => c.atModel.spread > 0.5 && c.sigmaPass.length >= 2 && Math.max(...c.sigmaPass) < 0.5 && c.sigmaPass.includes(0.05),
    // ponds
    c => c.ref.mPart < c.ref.mNo && c.ref.byPart[0] < c.ref.byNo[0],
    c => c.ref.wins < 60 && c.ref.wins > 20,
    c => c.repWins >= 8 && c.repPart < c.repNo && c.repByPart[0] < 0.9 * c.repByNo[0],
    c => Math.abs(c.repByPart[3] - c.repByNo[3]) < 0.01,                         // for large ponds it hardly matters
    c => c.repGain[0] === Math.max(...c.repGain) && c.repGain[0] > 3 * Math.max(c.repGain[2], c.repGain[3]),
    c => c.repPondShare > 0.4 && c.repPondShare < 0.8,
    // clinics
    c => c.clinic.bEst > c.clinic.aEst + 0.03 && c.clinic.aEst > c.clinic.typical + 0.05 && c.clinic.aEst < 0.85,
    c => Math.abs(c.clinic.bEst - 0.8) < 0.02,
    c => Math.abs(c.p10of10 - 0.349) < 0.001 && Math.abs(c.p3of3 - 0.216) < 0.001,
  ],

  steps: [
    {
      kind: 'read', phase: 'hook',
      title: 'Forty-eight tanks',
      body: c => md`
An experiment on reed frog tadpoles used **${c.J} tanks**. Each tank started with 10, 25 or 35 tadpoles (${c.nBySize[0]} tanks of each size), and the outcome is how many survived.

Each tank is a **cluster**: a group of observations that share something unmeasured (water, position, the particular predators in it). Tanks are similar, but not identical.

You want each tank's survival probability. The obvious estimate is the tank's own proportion: survivors divided by starting tadpoles. In the first tank that is ${c.S[0]} of ${c.N[0]}, so ${pct(c.raw[0], 0)}.

Should what you learned from 47 other tanks change your estimate for this one?`,
    },
    {
      kind: 'predict', phase: 'hook',
      title: 'Ten out of ten',
      body: c => md`
In tank ${c.full + 1}, all **${c.N[c.full]} of ${c.N[c.full]}** tadpoles survived. Across all ${c.J} tanks, ${pct(c.complete, 0)} of tadpoles survived.

What is the most sensible estimate of the survival probability in tank ${c.full + 1}: the chance that one more tadpole put in that tank would survive?`,
      options: c => [
        { text: 'Below 100%, but above the overall rate', correct: true, why: md`Ten survivors out of ten is what a tank with a 90% survival probability produces ${pct(c.p10of10, 0)} of the time. The other tanks tell you that such probabilities are common and that 100% is not.` },
        { text: 'Exactly 100%, because that is what was observed', why: md`Ten tadpoles cannot distinguish a probability of 1 from one of 0.9. Taking the raw proportion at face value treats a small sample as if it were the truth.` },
        { text: `${pct(c.complete, 0)}, the overall rate`, why: md`That throws away what tank ${c.full + 1} itself showed. Tanks differ for real, and this one did well.` },
      ],
      reveal: md`Next you will see what a model that lets the tanks inform each other does with this tank, and with the other 47.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'From raw proportions to pooled estimates',
      body: c => md`
The figure shows each tank's raw proportion, in three blocks by tank size. The dots marked "estimate" start on top of the raw proportions. Each step moves every estimate one tenth of the way to the value given by a model in which the tanks inform each other. The dashed line is that model's average tank.

Tank ${c.full + 1} (10 of 10) is labelled. Watch **which tanks travel far and which hardly move**.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          controls: [{ id: 't', label: 'from raw to pooled', type: 'stepper', min: 0, max: 10, value: 0, interval: 350 }],
          height: 330, directLabels: false,
          view: s => {
            const f = s.t / 10, est = c.raw.map((p, j) => p + f * (c.part[j] - p));
            const mv = c.sizes.map(n => avg(est.map((p, j) => Math.abs(p - c.raw[j])).filter((_, j) => c.N[j] === n)));
            return {
              ...tankView(c, est, { line: c.pBar, lineLabel: 'average tank', estLabel: 'estimate', mark: c.full }),
              readout: s.t === 0 ? md`Step 0 of 10: every estimate is the tank's own proportion.`
                : md`Step ${s.t} of 10. Tank ${c.full + 1}: **${pct(est[c.full], 0)}**. Average distance moved: **${fmt(mv[0], 3)}** in tanks of 10, **${fmt(mv[1], 3)}** in tanks of 25, **${fmt(mv[2], 3)}** in tanks of 35.`,
              out: { step: s.t },
            };
          },
        },
      }),
      goal: 'Step or play to the end (step 10), where every tank sits at the model\'s estimate.',
      done: (c, w) => w.step === 10,
      solution: () => ({ t: 10 }),
      feedback: {
        right: c => md`
Tank ${c.full + 1} ends at **${pct(c.part[c.full], 0)}**: below 100%, above the overall ${pct(c.complete, 0)}.

${c.nCloser} of the ${c.J} estimates end closer to the dashed line than their raw proportions (the exception, tank ${c.odd + 1}, started within ${fmt(Math.abs(c.raw[c.odd] - c.pBar), 2)} of it). The moves are largest in the tanks of 10 and smallest in the tanks of 35, and within a block the tanks far from the line move most. This pull towards the average is called **shrinkage**.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'Three ways to treat clusters',
      body: md`
- **Complete pooling:** one survival probability for every tank. All the data inform it, but it cannot describe a tank that differs from the rest. It underfits.
- **No pooling:** every tank gets its own estimate, learned from that tank alone. Nothing learned in one tank helps with any other, and with 10 tadpoles the estimate is noisy. It overfits.
- **Partial pooling:** every tank gets its own estimate, and the tanks are treated as members of one population whose centre and spread are learned from all of them. Each tank is believed in proportion to how much evidence it has.

Switch between the three in the figure. Complete pooling erases the tanks, no pooling believes every one of them, and partial pooling is what you just watched.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          controls: [{ id: 'regime', label: 'estimate each tank by', options: ['partial pooling', 'complete pooling', 'no pooling'], value: 'partial pooling' }],
          height: 330, directLabels: false,
          view: s => {
            const est = s.regime === 'no pooling' ? c.raw : s.regime === 'complete pooling' ? c.raw.map(() => c.complete) : c.part;
            const mv = c.sizes.map(n => avg(est.map((p, j) => Math.abs(p - c.raw[j])).filter((_, j) => c.N[j] === n)));
            return {
              ...tankView(c, est, { estLabel: 'estimate' }),
              readout: s.regime === 'no pooling' ? md`**No pooling.** Each estimate is the tank's own proportion, so nothing moves.`
                : md`**${s.regime === 'complete pooling' ? 'Complete pooling' : 'Partial pooling'}.** Average distance between raw proportion and estimate: **${fmt(mv[0], 3)}** in tanks of 10, **${fmt(mv[1], 3)}** in tanks of 25, **${fmt(mv[2], 3)}** in tanks of 35.`,
            };
          },
        },
      }),
    },
    {
      kind: 'read', phase: 'name',
      title: 'A prior learned from the clusters',
      body: c => md`
The partial-pooling model, for tank $j$ with $N_j$ tadpoles and $S_j$ survivors:

$$S_j \sim \text{Binomial}(N_j,\ p_j) \qquad \text{logit}(p_j) = \qa{\alpha_j}$$

$$\qa{\alpha_j} \sim \text{Normal}(\bar\alpha,\ \sigma)$$

- $\qb{S_j / N_j}$ is the [[b:raw proportion]] of tank $j$.
- $\qa{\alpha_j}$ is the tank's own log-odds of survival. The [[a:estimates]] in the figure are its posterior mean, converted to a probability.
- $\bar\alpha$ is the log-odds of the average tank (the dashed line) and $\sigma$ is how much tanks differ.

The second line looks like a prior for $\alpha_j$, and it is one, but $\bar\alpha$ and $\sigma$ are parameters with priors of their own, **estimated from the tanks**. That is an **adaptive prior**, and a model with one is a **multilevel model**. A regularising prior with a fixed width also shrinks estimates. Here the data choose the width.

Fitted by MCMC: $\bar\alpha \approx ${fmt(c.aBar, 2)}$ (a survival probability of about ${pct(c.pBar, 0)}) and $\sigma \approx ${fmt(c.sigma, 2)}$.`,
      widget: c => ({
        type: 'fnplot',
        params: { height: 330, directLabels: false, view: () => tankView(c, c.part, { line: c.pBar, lineLabel: 'average tank', estLabel: 'estimate (partial pooling)' }) },
      }),
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example: same proportion, different size',
      body: c => md`
Tank ${c.same[0] + 1} had ${c.S[c.same[0]]} of ${c.N[c.same[0]]} survive and tank ${c.same[2] + 1} had ${c.S[c.same[2]]} of ${c.N[c.same[2]]}: both 40%. The population of tanks was estimated as $\bar\alpha = ${fmt(c.aR, 2)}$, $\sigma = ${fmt(c.sR, 2)}$ in log-odds. Roughly where should each tank's estimate land?`,
      lines: [
        c => md`On the log-odds scale both tanks' own data say $\log(0.4 / 0.6) = ${fmt(c.rawLogit, 2)}$. The population says $${fmt(c.aR, 2)}$. The estimate is a compromise between the two.`,
        md`An approximation that treats both sources as normal on the log-odds scale: a weighted average, where each source is weighted by its **precision**, 1 divided by its variance.`,
        c => md`Precision of the population: $1/\sigma^2 = 1/${fmt(c.sR, 2)}^2 = ${fmt(c.priorPrec, 2)}$. Precision of a tank's own log-odds: about $n\,p\,(1-p)$, with $n$ tadpoles and raw proportion $p$. That is $10 \times 0.4 \times 0.6 = ${fmt(c.approx[0].prec, 1)}$ for the tank of 10 and $35 \times 0.4 \times 0.6 = ${fmt(c.approx[2].prec, 1)}$ for the tank of 35.`,
        c => md`Weight on the tank's own data: $\frac{${fmt(c.approx[0].prec, 1)}}{${fmt(c.approx[0].prec, 1)} + ${fmt(c.priorPrec, 2)}} = ${fmt(c.approx[0].w, 2)}$ for the tank of 10, and $\frac{${fmt(c.approx[2].prec, 1)}}{${fmt(c.approx[2].prec, 1)} + ${fmt(c.priorPrec, 2)}} = ${fmt(c.approx[2].w, 2)}$ for the tank of 35.`,
        c => md`Tank of 10: $${fmt(c.approx[0].w, 2)} \times (${fmt(c.rawLogit, 2)}) + ${fmt(1 - c.approx[0].w, 2)} \times ${fmt(c.aR, 2)} = ${fmt(c.approx[0].est, 2)}$ in log-odds, a probability of ${pct(c.approx[0].p, 0)}. Tank of 35: $${fmt(c.approx[2].est, 2)}$, a probability of ${pct(c.approx[2].p, 0)}.`,
        c => md`The fitted model gives ${pct(c.approx[0].model, 0)} and ${pct(c.approx[2].model, 0)}. The same raw 40% moves by about ${fmt(100 * (c.approx[0].model - 0.4), 0)} percentage points in the small tank and about ${fmt(100 * (c.approx[2].model - 0.4), 0)} in the large one.`,
      ],
      ask: md`Both tanks showed 40%. Why does the tank of 35 keep more of its own value?`,
      options: [
        { text: 'Thirty-five tadpoles pin down the tank\'s own rate more tightly, so the population has relatively less say', correct: true, why: md`The estimate combines the tank's own data with the adaptive prior learned from all tanks. With few tadpoles the likelihood is wide and the prior counts for more. With 35 the tank's own data dominate.` },
        { text: 'The model has a rule that penalises small tanks', misconception: 'shrinkage-size-rule', why: md`There is no size rule anywhere in the model. Size enters only through the binomial likelihood: fewer trials make a flatter likelihood. The different amounts of shrinkage follow from Bayes' theorem.` },
        { text: 'Larger tanks have survival closer to the average tank', misconception: 'slip', why: md`These two tanks have the same raw proportion, so they start equally far from the average. What differs is the amount of evidence behind that proportion.` },
      ],
    },
    {
      kind: 'numeric', phase: 'practice', id: 'weight-on-own-data', support: true,
      title: 'Your turn: a tank of 25',
      body: c => md`
A tank had ${c.S[c.same[1]]} of ${c.N[c.same[1]]} tadpoles survive, a raw proportion of $p = 0.4$. The population of tanks has standard deviation $\sigma = ${fmt(c.sR, 2)}$ on the log-odds scale, so its precision is $1/\sigma^2 = ${fmt(c.priorPrec, 2)}$.

In the normal approximation on the log-odds scale:

$$\text{weight on own data} = \frac{n\,p\,(1-p)}{n\,p\,(1-p) + 1/\sigma^2}$$

What weight does this tank's own data get?`,
      answer: c => ({ value: c.approx[1].w, tol: 0.008 }),
      digits: 2,
      hints: [c => md`$n\,p\,(1-p) = ${c.N[c.same[1]]} \times 0.4 \times 0.6 = ${fmt(c.approx[1].prec, 1)}$.`, c => md`Divide ${fmt(c.approx[1].prec, 1)} by ${fmt(c.approx[1].prec, 1)} + ${fmt(c.priorPrec, 2)}.`],
      feedback: {
        right: c => md`$${fmt(c.approx[1].prec, 1)} / (${fmt(c.approx[1].prec, 1)} + ${fmt(c.priorPrec, 2)}) = ${fmt(c.approx[1].w, 2)}$, between the ${fmt(c.approx[0].w, 2)} of a tank of 10 and the ${fmt(c.approx[2].w, 2)} of a tank of 35 with the same proportion. The fitted model puts this tank at ${pct(c.approx[1].model, 0)}.`,
        wrong: c => md`The tank's own precision is $n\,p\,(1-p) = ${c.N[c.same[1]]} \times 0.4 \times 0.6 = ${fmt(c.approx[1].prec, 1)}$. Divide it by itself plus the population's precision, ${fmt(c.priorPrec, 2)}.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'extreme-shrinks-more',
      body: c => md`
Two tanks of tadpoles both started with 10. In one, ${c.S[c.near]} survived. In the other, ${c.S[c.far]} survived. A partial-pooling model fitted to these and 46 other tanks puts the average tank at a survival probability of about ${pct(c.pBar, 0)}.

Same sample size. Which raw proportion does partial pooling move further?`,
      options: c => [
        { text: `The tank with ${c.S[c.far]} of 10`, correct: true, why: md`Its estimate moves from ${pct(c.raw[c.far], 0)} to ${pct(c.part[c.far], 0)}, a shift of ${fmt(c.move[c.far], 3)}. The other moves from ${pct(c.raw[c.near], 0)} to ${pct(c.part[c.near], 0)}, a shift of ${fmt(c.move[c.near], 3)}. The pull is towards the average tank, so a tank far from it has further to go, and under the adaptive prior a value far from where most tanks sit is less plausible.` },
        { text: `The tank with ${c.S[c.near]} of 10`, why: md`That tank is close to the average tank already, so the population and the tank's own data nearly agree. There is little to pull.` },
        { text: 'Both move by the same amount', misconception: 'shrinkage-size-rule', why: md`They would if shrinkage were a fixed discount by sample size. It is a pull towards the population mean, so it also depends on how far the raw value is from that mean.` },
      ],
      hints: [md`Shrinkage pulls towards the average tank. Which of the two is further away from it to begin with?`],
    },
    {
      kind: 'interact', phase: 'practice', id: 'sigma-to-complete-pooling',
      title: 'What σ does',
      body: c => md`
In a multilevel model of tadpole survival in ${c.J} tanks, $\sigma$ is the standard deviation of the tanks' log-odds around the average tank. The model estimated $\sigma \approx ${fmt(c.sR, 2)}$. In this figure you set $\sigma$ by hand (the average tank is re-estimated for each value).

**Set $\sigma$ so that the model behaves like complete pooling**: every tank gets nearly the same estimate (highest and lowest less than ${fmt(100 * c.spreadMax, 0)} percentage points apart).`,
      widget: c => ({
        type: 'fnplot',
        params: {
          controls: [{ id: 'sigma', label: 'σ, how much tanks differ (log-odds)', min: 0.05, max: 4, step: 0.05, value: 1.6 }],
          height: 330, directLabels: false,
          view: s => {
            const f = c.fitAt(s.sigma);
            return {
              ...tankView(c, f.p, { line: f.pAvg, lineLabel: 'average tank', estLabel: 'estimate at this σ' }),
              readout: md`$\sigma = ${fmt(s.sigma, 2)}$. Estimates run from **${pct(Math.min(...f.p), 0)}** to **${pct(Math.max(...f.p), 0)}**. Average distance from the raw proportion: ${fmt(f.moveBy[0], 3)} in tanks of 10, ${fmt(f.moveBy[2], 3)} in tanks of 35.`,
              out: { spread: f.spread },
            };
          },
        },
      }),
      check: (c, w) => (w.spread < c.spreadMax ? true : { ok: false, msg: md`The estimates still span ${fmt(100 * w.spread, 0)} percentage points. ${w.sigma > 1.6 ? 'A larger $\\sigma$ lets tanks differ more, so each one is believed more: that is the direction of no pooling.' : 'Keep going in this direction.'}` }),
      solution: () => ({ sigma: 0.05 }),
      hints: [md`Complete pooling assumes tanks do not differ at all. What value of a standard deviation says that?`, md`Move $\sigma$ towards 0.`],
      feedback: {
        right: c => md`
With $\sigma$ near 0 the model says tanks do not differ, so every estimate collapses to one value, about ${pct(c.atZero.pAvg, 0)}: complete pooling. With $\sigma$ very large any tank value is plausible, the population has no say and each tank keeps its raw proportion: no pooling.

Complete pooling and no pooling are the two ends of one dial. The multilevel model does not pick an end. It **estimates** $\sigma$ from how much the tanks actually differ, here ${fmt(c.sR, 2)}, and that sets how hard every tank is pulled.`,
        wrong: md`Make the tanks more alike in the model's eyes.`,
      },
    },
    {
      kind: 'interact', phase: 'practice', id: 'ponds-where-pooling-helps',
      title: 'Does shrinking help or hurt?',
      body: c => md`
With real tanks you never see the true survival probabilities. With **simulated** ponds you do. Each run simulates ${c.Ni.length} ponds, 15 each with ${c.pondSizes.join(', ')} tadpoles, with true log-odds drawn from Normal(${c.truth.aBar}, ${c.truth.sigma}). Every pond is estimated twice: by its raw proportion (no pooling) and by partial pooling.

Each dot is one pond's absolute error, the distance from the estimate to the truth. The horizontal bars are the averages per pond size. Press **New ponds** a few times, then **select the pond size where partial pooling reduces the average error most**.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          controls: [
            { id: 'again', label: 'New ponds', type: 'button' },
            { id: 'pick', label: 'partial pooling helps most in ponds of', options: ['35', '25', '10', '5'], value: '35' },
          ],
          height: 320, directLabels: false,
          view: s => {
            const r = c.ponds(s.again || 0), xs = c.Ni.map((_, j) => j + 1), top = 0.46;
            const seg = (by, col, dash) => c.pondSizes.map((_, g) => ({ x1: 15 * g + 1.5, x2: 15 * g + 14.5, y1: by[g], y2: by[g], color: col, width: 2.5, dash }));
            const g = c.pondSizes.indexOf(Number(s.pick));
            return {
              x: [0, 61], y: [0, top], xLabel: 'pond', yLabel: 'absolute error',
              bands: [{ x1: 15 * g + 0.5, x2: 15 * g + 15.5, color: 'var(--muted)', opacity: 0.1 }],
              points: [
                { xs, ys: r.eNo.map(e => Math.min(e, top - 0.01)), color: 1, r: 3.2, label: 'no pooling' },
                { xs, ys: r.ePart.map(e => Math.min(e, top - 0.01)), color: 0, r: 3.2, ring: false, label: 'partial pooling' },
              ],
              segments: [...seg(r.byNo, 1, '5 4'), ...seg(r.byPart, 0, '')],
              vlines: [15.5, 30.5, 45.5].map(x => ({ x, color: 'var(--muted)', width: 1 })),
              texts: c.pondSizes.map((n, k) => ({ x: 15 * k + 8, y: top - 0.035, text: `${n} tadpoles`, anchor: 'middle' })),
              readout: md`Run ${(s.again || 0) + 1}. Average error: no pooling (dashed bars) **${fmt(r.mNo, 3)}**, partial pooling (solid bars) **${fmt(r.mPart, 3)}**. In ponds of ${s.pick}: ${fmt(r.byNo[g], 3)} against ${fmt(r.byPart[g], 3)}. Partial pooling is closer in ${r.wins} of ${c.Ni.length} ponds.`,
              out: { size: Number(s.pick) },
            };
          },
        },
      }),
      check: (c, w) => (w.size === 5 ? true : { ok: false, msg: md`Averaged over ${c.nRep} runs, partial pooling lowers the error in ponds of ${w.size} by ${fmt(c.repGain[c.pondSizes.indexOf(w.size)], 3)}. Another size gains more: compare the gap between the dashed and solid bars in each block.` }),
      solution: () => ({ pick: '5' }),
      hints: [md`Where is a raw proportion noisiest?`, md`Look at the block where the dashed bar sits furthest above the solid bar.`],
      feedback: {
        right: c => md`
Over ${c.nRep} runs the average error in ponds of 5 was ${fmt(c.repByNo[0], 3)} with no pooling and **${fmt(c.repByPart[0], 3)}** with partial pooling. In ponds of 35 it was ${fmt(c.repByNo[3], 3)} against ${fmt(c.repByPart[3], 3)}: almost no difference. Shrinkage is strongest exactly where a raw proportion is least reliable. Partial pooling had the lower overall error in ${c.repWins} of the ${c.nRep} runs.

It does **not** win on every pond: it was closer in about ${pct(c.repPondShare, 0)} of them. A pond that really is unusual gets pulled towards the others and ends up further from its truth. The claim is about the average over many clusters, which is the right standard for a method you apply to all of them.

(These fits integrate the model numerically on a grid instead of running MCMC. On the reed frog tanks the two methods agree to within ${fmt(c.gridErr, 3)} on every tank.)`,
        wrong: md`Compare the gap between the two bars in each block.`,
      },
    },
    {
      kind: 'choice', phase: 'transfer', id: 'two-clinics',
      title: 'A different setting: two clinics',
      body: c => md`
A health agency records the success rate of one operation at ${c.clinic.n} clinics and fits a multilevel model with one log-odds per clinic. The model's population of clinics is centred on a success probability of ${pct(c.clinic.typical, 0)}, with a standard deviation of ${c.clinic.sigma} on the log-odds scale.

- **Clinic A** did the operation ${c.clinic.a.n} times: ${c.clinic.a.s} successes (100%).
- **Clinic B** did it ${c.clinic.b.n} times: ${c.clinic.b.s} successes (${pct(c.clinic.b.s / c.clinic.b.n, 0)}).

What does the multilevel model say about the two clinics?`,
      options: c => [
        { text: 'B is estimated higher than A: A is pulled a long way towards the typical clinic, B hardly at all', correct: true, why: md`With this population the model puts A at about ${pct(c.clinic.aEst, 0)} and B at about ${pct(c.clinic.bEst, 0)}. Three operations are a very small cluster, and 100% is as extreme as a rate can be: both are reasons for strong shrinkage. Sixty operations hold their own. A is still estimated above the typical ${pct(c.clinic.typical, 0)}, so its three successes count, but only for what three operations are worth.` },
        { text: 'A is estimated higher: every operation there succeeded', misconception: 'raw-rate-at-face-value', why: md`That is the no-pooling answer. Three operations cannot tell a success probability of 100% from the typical ${pct(c.clinic.typical, 0)}, which gives 3 of 3 in ${pct(c.p3of3, 0)} of such clinics.` },
        { text: `Both are estimated at ${pct(c.clinic.typical, 0)}, the rate of the typical clinic`, misconception: 'pooling-all-or-none', why: md`That is complete pooling, which assumes clinics do not differ. This model estimated that they do (a standard deviation of ${c.clinic.sigma} in log-odds) and shrinks each clinic by an amount that depends on its evidence.` },
        { text: 'The pooled estimates are distorted towards the average, so the raw rates are the better numbers to rank by', misconception: 'shrinkage-is-bias-only', why: md`Each shrunken estimate is pulled towards the average, and in exchange it is far less noisy. Ranking by raw rates would fill the top of the table with whichever clinics did the fewest operations and got lucky.` },
      ],
      hints: [md`Apply the two patterns from clusters of different sizes: small clusters shrink more, and extreme values shrink more.`],
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-partial-pooling',
      title: 'From memory',
      body: md`Without looking back: what is an adaptive prior, and how does partial pooling differ from complete pooling and from no pooling? Which clusters shrink most, and in what sense are the shrunken estimates better?`,
      model: md`
In a multilevel model each cluster has its own parameter, and those parameters are treated as draws from a population, Normal($\bar\alpha$, $\sigma$), whose mean and spread are themselves estimated from the clusters: an adaptive prior.

Complete pooling gives every cluster the same estimate ($\sigma$ at 0), no pooling estimates each cluster from its own data alone ($\sigma$ unbounded), and partial pooling sits between them, with $\sigma$ learned from the data.

Estimates shrink towards the population mean, most for small clusters and for clusters with extreme raw values. They are closer to the truth on average over clusters, with the gain concentrated in small clusters. They are not closer for every single cluster.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: c => md`
- A **multilevel model** gives each cluster its own parameter and treats those parameters as draws from a population whose mean and spread are estimated: an **adaptive prior**.
- The result is **shrinkage**: cluster estimates move towards the population mean. In the reed frog tanks ${c.nCloser} of ${c.J} did, and the other one started on it.
- Shrinkage is stronger for **small clusters** (little evidence of their own) and for **extreme values** (further from where most clusters sit).
- Complete pooling underfits and no pooling overfits. They are the two ends of one dial, $\sigma$, and partial pooling lets the data set it.
- Partial pooling is closer to the truth **on average**, mostly thanks to small clusters. It is not closer for every single cluster.

Next: these models need MCMC, and their geometry gives samplers trouble. Divergences, the funnel and how to remove it.`,
    },
  ],
};
