import { md, fmt, pct } from '../../../app/runtime/md.js';

// Normal density with fixed parameters, for the fitted curve in the widget.
function normalPdf(mu, sigma) {
  const k = 1 / (sigma * Math.sqrt(2 * Math.PI));
  return x => k * Math.exp(-0.5 * ((x - mu) / sigma) ** 2);
}

export default {
  id: 'm10-gaussian-model',
  title: 'A Gaussian model and prior predictive simulation',
  track: 'modelling',
  minutes: 13,
  question: 'A model with a mean and a standard deviation needs a prior for each. How do you tell whether a prior is sensible before you have looked at the data?',
  summary: 'Read a model written as a list of distributions, simulate from its priors to judge them before seeing data, and interpret the posterior for a mean and a standard deviation.',
  prereqs: ['m09-why-normal', 'm05-quap'],
  sources: [{ book: 'sr', chapter: 4, section: '4.3' }, { note: '04a - Geocentric Models - Gaussian Foundations' }],
  misconceptions: {
    'mean-uncertainty-is-spread': 'Confusing uncertainty about a mean with the variation between individuals',
    'prior-judged-on-sample': 'Judging or tuning a prior against the very data about to be fitted',
    'parameters-estimated-separately': 'Thinking each parameter is estimated on its own, untouched by the priors of the others',
  },
  data: { d: 'rethinking/Howell1' },

  setup({ data, E }) {
    const S = E.summary, lp = E.fit.lp;
    const adults = data.d.filter(r => r.age >= 18);
    const h = adults.map(r => r.height);
    const WADLOW = 272;                                   // tallest person on record, cm
    // Prior predictive simulation: draw mu and sigma from their priors, then one height from Normal(mu, sigma).
    const priorSim = (muSd, n, seed) => {
      const r = new E.RNG(seed), out = new Array(n);
      for (let i = 0; i < n; i++) { const mu = r.normal(178, muSd), sigma = r.unif(0, 50); out[i] = r.normal(mu, sigma); }
      return out;
    };
    const shares = xs => ({ neg: xs.filter(x => x < 0).length / xs.length, tall: xs.filter(x => x > WADLOW).length / xs.length });
    const sim20 = priorSim(20, 20000, 'm10-pp20');
    const pp20 = shares(sim20), pp100 = shares(priorSim(100, 20000, 'm10-pp100'));
    const pp20pi = S.pi(sim20, 0.95);
    // Log posterior for (mu, sigma); sigma is optimised on the log scale so the optimiser cannot leave its support.
    const logPost = (mu, sigma, muPriorSd = 20) => {
      let v = lp.normal(mu, 178, muPriorSd) + lp.uniform(sigma, 0, 50);
      for (const x of h) v += lp.normal(x, mu, sigma);
      return v;
    };
    const fit = E.fit.quap(([mu, ls]) => logPost(mu, Math.exp(ls)), [170, Math.log(10)], ['mu', 'ls']);
    const mu = fit.coef.mu, sigma = Math.exp(fit.coef.ls);
    const nrm = E.dist.normal(0, 1), z89 = nrm.quantile(0.945), z975 = nrm.quantile(0.975);
    const post = {
      mu, sigma, muSd: fit.se[0], sigmaSd: sigma * fit.se[1],                 // delta method for the SD of sigma
      muLo: mu - z89 * fit.se[0], muHi: mu + z89 * fit.se[0],
      sigmaLo: sigma * Math.exp(-z89 * fit.se[1]), sigmaHi: sigma * Math.exp(z89 * fit.se[1]),
      cor: fit.cov[0][1] / (fit.se[0] * fit.se[1]),
    };
    // The posterior for mu as 20 equally likely values (quantiles of its normal approximation).
    const nDots = 20, CUT = 155;
    const muDots = Array.from({ length: nDots }, (_, i) => mu + fit.se[0] * nrm.quantile((i + 0.5) / nDots));
    const dotsAbove = muDots.filter(v => v > CUT).length;
    // The same model with an absurdly confident prior on mu.
    const tightFit = E.fit.quap(([m, ls]) => logPost(m, Math.exp(ls), 0.1), [178, Math.log(20)], ['mu', 'ls']);
    const tight = { mu: tightFit.coef.mu, sigma: Math.exp(tightFit.coef.ls) };
    const hist = S.histogram(h, { bins: 22, lo: 134, hi: 182 });
    // Supported practice: a prior for a mean weight.
    const wPrior = { mean: 60, sd: 10 };
    // Transfer: priors for body temperature, judged by what they predict.
    const temp = (() => {
      const LO = 30, HI = 43, n = 20000;
      const sim = (muSd, sigMax, seed) => {
        const r = new E.RNG(seed); let out = 0;
        for (let i = 0; i < n; i++) { const m = r.normal(37, muSd), s = r.unif(0, sigMax), t = r.normal(m, s); if (t < LO || t > HI) out++; }
        return out / n;
      };
      return { LO, HI, n, wide: { muSd: 10, sigMax: 5, out: sim(10, 5, 'm10-temp-wide') }, tight: { muSd: 0.5, sigMax: 1, out: sim(0.5, 1, 'm10-temp-tight') } };
    })();
    return {
      n: adults.length, nAll: data.d.length, h, mean: S.mean(h), sd: S.sd(h), WADLOW, priorSim, shares, pp20, pp100, pp20pi,
      logPost, best: logPost(mu, sigma), post, tight, hist,
      prior95: [178 - z975 * 20, 178 + z975 * 20], z975,
      wPrior, wPrior95: [wPrior.mean - z975 * wPrior.sd, wPrior.mean + z975 * wPrior.sd],
      muDots, nDots, CUT, dotsAbove, pAboveDots: dotsAbove / nDots, pAboveExact: 1 - nrm.cdf((CUT - mu) / fit.se[0]),
      dotGap: Math.min(...muDots.map(v => Math.abs(v - CUT))),
      temp,
    };
  },

  claims: [
    c => c.nAll === 544 && c.n === 352,
    c => Math.abs(c.post.mu - 154.61) < 0.02 && Math.abs(c.post.muSd - 0.41) < 0.01,          // matches the notes' table
    c => Math.abs(c.post.sigma - 7.73) < 0.02 && Math.abs(c.post.sigmaSd - 0.29) < 0.01,
    c => Math.abs(c.post.muLo - 153.95) < 0.03 && Math.abs(c.post.muHi - 155.27) < 0.03,
    c => Math.abs(c.post.cor) < 0.05,                                                        // mu and sigma nearly uncorrelated
    c => c.pp100.neg > 0.03 && c.pp100.neg < 0.06 && c.pp100.tall > 0.15 && c.pp100.tall < 0.21,   // note: about 4% and 18%
    c => c.pp20.neg < 0.001 && c.pp20.tall < 0.02,
    c => c.pp20pi[0] < c.prior95[0] - 20 && c.pp20pi[1] > c.prior95[1] + 20,                 // simulated people spread wider than the prior for mu
    c => Math.abs(c.tight.mu - 178) < 0.2 && c.tight.sigma > 24 && c.tight.sigma < 25,       // note: sigma about 24.5
    c => Math.abs(c.prior95[0] - 138.8) < 0.1 && Math.abs(c.prior95[1] - 217.2) < 0.1,
    c => Math.abs(c.wPrior95[0] - 40.4) < 0.01,
    c => c.dotsAbove === 3 && c.dotGap > 0.004 && Math.abs(c.pAboveDots - c.pAboveExact) < 0.03,
    c => c.temp.wide.out > 0.4 && c.temp.tight.out < 0.001,
  ],

  steps: [
    {
      kind: 'read', phase: 'hook',
      title: 'A model is a list of distributions',
      body: c => md`
The Howell data are a partial census of the Dobe area !Kung San: height, weight, age and sex for ${c.nAll} people. Keep the **${c.n} adults** (18 and over). Height is plausibly a sum of many small growth effects, so a normal distribution is a reasonable description. The whole model is three lines:

$$h_i \sim \text{Normal}(\mu, \sigma)$$
$$\mu \sim \text{Normal}(178, 20)$$
$$\sigma \sim \text{Uniform}(0, 50)$$

Read $\sim$ as "is distributed as". Line 1 says each height $h_i$ comes from one normal distribution with mean $\mu$ and standard deviation $\sigma$, in cm. Lines 2 and 3 are **priors**: what you consider plausible for the two unknowns before seeing the data.

Are those priors sensible? You can find out without the data.`,
    },
    {
      kind: 'predict', phase: 'hook',
      title: 'A "safer" prior',
      body: md`
Priors on $\mu$ and $\sigma$ together imply a distribution of *heights*. To see it, draw a $\mu$ and a $\sigma$ from their priors, then draw one height from $\text{Normal}(\mu, \sigma)$, and repeat. Each repeat is one simulated person.

Someone prefers a vaguer prior for the mean, $\mu \sim \text{Normal}(178, 100)$, "to let the data speak", keeping $\sigma \sim \text{Uniform}(0, 50)$. Under it, what share of simulated people have a **negative height**?`,
      options: [
        { text: 'A few percent', correct: true, why: md`A mean drawn from that prior is below zero more often than you might think, and individual variation adds to it.` },
        { text: 'Essentially none: a wider prior only makes the model more cautious', misconception: 'flat-prior-is-neutral', why: md`Zero is only 1.78 prior standard deviations below 178, so negative means are not rare under this prior. Wide on the parameter scale is not harmless on the scale of the data.` },
        { text: 'About half', why: md`The prior is still centred on 178, so most simulated heights are positive.` },
      ],
      reveal: c => md`
In 20,000 simulated people, ${pct(c.pp100.neg, 1)} had a negative height and ${pct(c.pp100.tall, 0)} were taller than ${c.WADLOW} cm, the height of the tallest person on record. Next you choose the prior yourself.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'Judge a prior by what it predicts',
      body: c => md`
The histogram shows 4,000 heights simulated from the priors alone. No data are involved. The dashed lines mark 0 cm and ${c.WADLOW} cm.

The prior for $\sigma$ stays at Uniform(0, 50). The slider sets the standard deviation of the prior for $\mu$, starting at 100.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          controls: [{ id: 'muSd', label: 'SD of the prior for μ (cm)', min: 5, max: 100, step: 5, value: 100 }],
          height: 280,
          view: s => {
            const xs = c.priorSim(s.muSd, 4000, `m10-w-${s.muSd}`), sh = c.shares(xs);
            const lo = -150, hi = 500, bins = 65, w = (hi - lo) / bins, counts = new Array(bins).fill(0);
            for (const x of xs) counts[Math.max(0, Math.min(bins - 1, Math.floor((x - lo) / w)))]++;
            return {
              x: [lo, hi], y: [0, Math.max(...counts) * 1.15], xLabel: 'simulated height (cm)', yLabel: 'simulated people',
              bars: { xs: counts.map((_, i) => lo + (i + 0.5) * w), hs: counts, width: w * 0.92 },
              vlines: [{ x: 0, label: '0 cm', dash: true, anchor: 'end' }, { x: c.WADLOW, label: 'tallest person on record', dash: true }],
              readout: md`Prior $\mu \sim \text{Normal}(178, ${s.muSd})$: **${pct(sh.neg, 1)}** of simulated heights are negative and **${pct(sh.tall, 1)}** exceed ${c.WADLOW} cm.`,
              out: { neg: sh.neg, tall: sh.tall },
            };
          },
        },
      }),
      goal: c => `Find a prior for μ under which no simulated height is negative and fewer than 2% exceed ${c.WADLOW} cm.`,
      done: (c, w) => w.neg === 0 && w.tall < 0.02,
      solution: () => ({ muSd: 20 }),
      feedback: {
        right: (c, w) => md`
With an SD of ${w.muSd} no simulated person has a negative height and only ${pct(w.tall, 1)} are taller than anyone on record. Nothing here used the measured heights: the prior was judged against general knowledge (people are not negative, nobody is 3 metres tall).

Note the shape: it is not itself a normal curve. It is a mixture of many normals, one for each simulated pair of $\mu$ and $\sigma$.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'Likelihood, priors, prior predictive simulation',
      body: md`
$$h_i \sim \text{Normal}(\qa{\mu}, \qb{\sigma}) \qquad \qa{\mu} \sim \text{Normal}(178, 20) \qquad \qb{\sigma} \sim \text{Uniform}(0, 50)$$

The line for the observed variable is the **likelihood**. The lines for the unknowns are **priors**. [[a:$\mu$]] is where the population of heights is centred. [[b:$\sigma$]] is how much individuals vary around that centre.

What you just did is **prior predictive simulation**: run the model forwards with no data. Each simulated person in the histogram came from one draw of [[a:$\mu$]], one draw of [[b:$\sigma$]], and then one height. If the simulated data could not come from the real world, the priors are claiming something you do not believe.

Judge priors this way, against general knowledge, and not against the sample you are about to fit.`,
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example: what a prior line claims',
      body: md`
A model for adult height in centimetres includes the line

$$\mu \sim \text{Normal}(178, 20)$$

Work out what it claims, and about what.`,
      lines: [
        md`Look at the left of $\sim$. It is $\mu$, a parameter: the **average** height of the population. So this line is a prior about an average, not about any one person.`,
        c => md`A normal distribution puts 95% of its probability within ${fmt(c.z975, 2)} standard deviations of its centre: from $178 - ${fmt(c.z975, 2)} \times 20 = ${fmt(c.prior95[0], 1)}$ to $178 + ${fmt(c.z975, 2)} \times 20 = ${fmt(c.prior95[1], 1)}$ cm.`,
        md`So before seeing data, the average adult is thought to be somewhere between about 139 and 217 cm tall: generous, but it rules out populations of giants.`,
        c => md`Individuals are another matter. Simulating people from both priors together, 95% of 20,000 simulated heights fall between ${fmt(c.pp20pi[0], 0)} and ${fmt(c.pp20pi[1], 0)} cm.`,
      ],
      ask: md`Why is the range for simulated individuals so much wider than the range for $\mu$?`,
      options: [
        { text: 'An individual height is a draw around the mean with spread σ, so it carries the uncertainty about μ plus the variation between people', correct: true, why: md`Two layers: where the centre is (the prior for $\mu$), and how far people scatter from it (the prior for $\sigma$, up to 50 cm here).` },
        { text: 'It should not be: the 20 in the prior is the standard deviation of individual heights', misconception: 'mean-uncertainty-is-spread', why: md`The 20 is uncertainty about the *mean*. The spread of individuals is $\sigma$, which has its own line in the model.` },
        { text: 'Simulation is noisy, and with more simulated people the two ranges would agree', misconception: 'slip', why: md`More simulated people only make the histogram smoother. The two ranges describe different things and stay different.` },
      ],
    },
    {
      kind: 'numeric', phase: 'practice', id: 'prior-95-range', support: true,
      title: 'Your turn',
      body: c => md`
A model of adult body weight in kilograms includes the prior

$$\mu \sim \text{Normal}(${c.wPrior.mean}, ${c.wPrior.sd})$$

A normal distribution puts 95% of its probability within ${fmt(c.z975, 2)} standard deviations of its centre. What is the **lower** end of that 95% range for the average weight, in kg?`,
      unit: 'kg',
      answer: c => ({ value: c.wPrior95[0], tol: 0.6 }),
      digits: 1,
      hints: [c => md`Lower end = centre minus ${fmt(c.z975, 2)} standard deviations: $${c.wPrior.mean} - ${fmt(c.z975, 2)} \times ${c.wPrior.sd}$.`],
      feedback: {
        right: c => md`$${c.wPrior.mean} - ${fmt(c.z975, 2)} \times ${c.wPrior.sd} = ${fmt(c.wPrior95[0], 1)}$ kg, and the upper end is ${fmt(c.wPrior95[1], 1)} kg. That is a claim about the *average* adult, not about how much individuals differ.`,
        wrong: c => md`Take the centre and subtract ${fmt(c.z975, 2)} standard deviations: $${c.wPrior.mean} - ${fmt(c.z975, 2)} \times ${c.wPrior.sd} = ${fmt(c.wPrior95[0], 1)}$.`,
      },
    },
    {
      kind: 'interact', phase: 'practice', id: 'find-the-peak',
      title: 'From priors to a posterior',
      body: c => md`
Now the data come in. The model is $h_i \sim \text{Normal}(\mu, \sigma)$ with priors $\mu \sim \text{Normal}(178, 20)$ and $\sigma \sim \text{Uniform}(0, 50)$. Bayesian updating scores every pair $(\mu, \sigma)$ by prior times likelihood, and quadratic approximation starts by finding the best pair.

Bars: the ${c.n} adult heights in the Howell data. Curve: the normal distribution for your current pair. The readout gives the log posterior of your pair relative to the best one (0 is the peak, and more negative is worse).

**Move both sliders until you are within 1 unit of the peak.**`,
      widget: c => ({
        type: 'fnplot',
        params: {
          controls: [
            { id: 'mu', label: 'μ (cm)', min: 140, max: 170, step: 0.2, value: 165 },
            { id: 'sigma', label: 'σ (cm)', min: 3, max: 20, step: 0.1, value: 15 },
          ],
          height: 280,
          view: s => {
            const nd = normalPdf(s.mu, s.sigma), scale = c.n * c.hist.width, gap = c.logPost(s.mu, s.sigma) - c.best;
            return {
              x: [130, 186], y: [0, 48], xLabel: 'height (cm)', yLabel: 'adults',
              bars: { xs: c.hist.counts.map((_, i) => c.hist.lo + (i + 0.5) * c.hist.width), hs: c.hist.counts, width: c.hist.width * 0.92, color: 1, opacity: 0.6, label: `the ${c.n} adults` },
              curves: [{ fn: x => scale * nd(x), color: 0, width: 2.5, label: 'Normal(μ, σ) for your pair' }],
              readout: md`$\mu = ${fmt(s.mu, 1)}$, $\sigma = ${fmt(s.sigma, 1)}$. Log posterior relative to the peak: **${(Math.round(gap * 10) / 10 || 0).toFixed(1)}**`,
              out: { gap },
            };
          },
        },
      }),
      check: (c, w) => (w.gap > -1 ? true : { ok: false, msg: Math.abs(w.mu - c.post.mu) > 1 ? md`The curve is centred in the wrong place (${fmt(w.gap, 1)} from the peak). Move $\mu$ towards the middle of the bars.` : md`The centre is about right, but the curve is too ${w.sigma > c.post.sigma ? 'wide' : 'narrow'} (${fmt(w.gap, 1)} from the peak). Adjust $\sigma$.` }),
      solution: c => ({ mu: Math.round(c.post.mu * 5) / 5, sigma: Math.round(c.post.sigma * 10) / 10 }),
      hints: [md`First slide $\mu$ until the curve sits over the bars, then change $\sigma$ until its width matches them.`, c => md`The peak is near $\mu = ${fmt(c.post.mu, 1)}$ and $\sigma = ${fmt(c.post.sigma, 1)}$.`],
      feedback: {
        right: c => md`
The peak is at $\mu = ${fmt(c.post.mu, 2)}$ and $\sigma = ${fmt(c.post.sigma, 2)}$. You will have noticed how quickly the log posterior falls when $\mu$ moves by even one centimetre: ${c.n} observations pin it down well.

That steepness is the curvature the quadratic approximation measures. It gives a posterior standard deviation of ${fmt(c.post.muSd, 2)} for $\mu$ and ${fmt(c.post.sigmaSd, 2)} for $\sigma$. The posterior is a distribution over pairs: each pair is one candidate normal curve.`,
        wrong: md`Follow the readout: the closer to 0, the nearer the peak.`,
      },
    },
    {
      kind: 'numeric', phase: 'practice', id: 'posterior-probability-from-dots',
      title: 'Read the posterior by counting',
      body: c => md`
A normal model fitted to ${c.n} adult heights gives a posterior for the mean height $\mu$ with mean ${fmt(c.post.mu, 2)} cm and standard deviation ${fmt(c.post.muSd, 2)} cm. The figure shows that posterior as **${c.nDots} equally likely values**, one dot each.

What is the posterior probability that the mean height is **above ${c.CUT} cm**? Count dots.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          height: 220, yTicks: [], grid: false,
          view: () => ({
            x: [153.4, 155.8], y: [0, 1], xLabel: 'mean height μ (cm)',
            dotplots: [{ values: c.muDots, bins: 24, color: 1, mark: v => v > c.CUT }],
            vlines: [{ x: c.CUT, label: `${c.CUT} cm`, dash: true }],
          }),
        },
      }),
      answer: c => ({ value: c.pAboveDots, tol: 0.03 }),
      digits: 2,
      hints: [c => md`Each dot stands for $1/${c.nDots}$ of the posterior probability, that is 5%.`, c => md`${c.dotsAbove} dots lie to the right of the line.`],
      feedback: {
        right: c => md`${c.dotsAbove} of ${c.nDots} dots: about ${pct(c.pAboveDots, 0)}. The exact area under the normal approximation is ${pct(c.pAboveExact, 1)}, and twenty dots get you close. This is a probability statement about $\mu$, given the model and the priors. The 89% interval for $\mu$ runs from ${fmt(c.post.muLo, 2)} to ${fmt(c.post.muHi, 2)} cm.`,
        wrong: c => md`Count the dots to the right of ${c.CUT} cm and divide by ${c.nDots}.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'sd-of-mu-versus-sigma',
      body: c => md`
A normal model fitted to ${c.n} adult heights is summarised as:

- $\mu$: mean ${fmt(c.post.mu, 2)}, standard deviation ${fmt(c.post.muSd, 2)}, 89% interval ${fmt(c.post.muLo, 2)} to ${fmt(c.post.muHi, 2)}
- $\sigma$: mean ${fmt(c.post.sigma, 2)}, standard deviation ${fmt(c.post.sigmaSd, 2)}, 89% interval ${fmt(c.post.sigmaLo, 2)} to ${fmt(c.post.sigmaHi, 2)}

Two numbers describe spread: ${fmt(c.post.muSd, 2)} and ${fmt(c.post.sigma, 2)}. Which statement is right?`,
      options: c => [
        { text: `${fmt(c.post.sigma, 2)} cm is how much individual adults vary around the mean; ${fmt(c.post.muSd, 2)} cm is how uncertain the model is about where the mean is`, correct: true, why: md`$\sigma$ is a parameter describing people. The standard deviation of the posterior for $\mu$ describes your knowledge of one number, the population mean, and it shrinks as data accumulate.` },
        { text: `Most adults are within ${fmt(c.post.muSd, 2)} cm of ${fmt(c.post.mu, 1)} cm`, misconception: 'mean-uncertainty-is-spread', why: md`That confuses uncertainty about the mean with variation between people. Individuals vary with standard deviation $\sigma$, about ${fmt(c.post.sigma, 1)} cm.` },
        { text: `${fmt(c.post.muSd, 2)} cm is the measurement error of each height`, why: md`Nothing in this model separates measurement error from real variation. Both are inside $\sigma$.` },
      ],
      hints: [md`One of the two numbers is a parameter of the model. The other describes the posterior of a parameter.`],
    },
    {
      kind: 'choice', phase: 'practice', id: 'tight-prior-moves-sigma',
      body: c => md`
The model $h_i \sim \text{Normal}(\mu, \sigma)$, fitted to ${c.n} adult heights with mean ${fmt(c.mean, 1)} cm, gives $\sigma \approx ${fmt(c.post.sigma, 2)}$ under the prior $\mu \sim \text{Normal}(178, 20)$.

Suppose you had been absurdly confident and used $\mu \sim \text{Normal}(178, 0.1)$, leaving the prior for $\sigma$ untouched. What happens to the estimate of $\sigma$?`,
      options: c => [
        { text: 'It becomes much larger', correct: true, why: md`The posterior for $\mu$ barely leaves the prior (${fmt(c.tight.mu, 1)}), and $\sigma$ jumps from ${fmt(c.post.sigma, 2)} to **${fmt(c.tight.sigma, 1)}**. With the centre stuck about ${fmt(c.tight.mu - c.mean, 0)} cm away from the data, only a very wide normal can account for the heights. In the well-behaved fit the two parameters were almost unrelated (posterior correlation ${fmt(c.post.cor, 3)}), but that is a property of that model and those data, not a rule.` },
        { text: 'It stays the same, because its prior did not change', misconception: 'parameters-estimated-separately', why: md`Parameters are estimated jointly. Forcing one of them changes what the other has to do to explain the same data.` },
        { text: 'It becomes smaller, because the model is more confident', why: md`Confidence about $\mu$ in the wrong place makes the data look more spread out around that centre, not less.` },
      ],
      hints: [c => md`If the centre of the curve is held near 178 cm while the heights sit around ${fmt(c.mean, 0)} cm, how wide must the curve be to cover them?`],
    },
    {
      kind: 'choice', phase: 'transfer', id: 'prior-predictive-body-temperature',
      title: 'Another quantity, the same check',
      body: c => md`
A model for human body temperature in °C, $T_i \sim \text{Normal}(\mu, \sigma)$, is given "vague" priors: $\mu \sim \text{Normal}(37, ${c.temp.wide.muSd})$ and $\sigma \sim \text{Uniform}(0, ${c.temp.wide.sigMax})$.

Simulating ${c.temp.n.toLocaleString('en-US')} people from these priors alone, **${pct(c.temp.wide.out, 0)}** have a temperature below ${c.temp.LO} °C or above ${c.temp.HI} °C, values no healthy person has. No measurements have been collected yet.

What should you do?`,
      options: c => [
        { text: 'Tighten the priors now, using what is generally known about body temperature, until the simulated people are plausible', correct: true, why: md`The priors are claiming that ${pct(c.temp.wide.out, 0)} of people are outside the range of the living. General knowledge is enough to do better: with $\mu \sim \text{Normal}(37, ${c.temp.tight.muSd})$ and $\sigma \sim \text{Uniform}(0, ${c.temp.tight.sigMax})$ the share of such people in the same simulation is ${pct(c.temp.tight.out, 2)}.` },
        { text: 'Nothing: wide priors are the safe choice, because they let the data speak', misconception: 'flat-prior-is-neutral', why: md`A prior that looks cautious on the parameter scale is making wild claims on the scale of the data. With plenty of data the damage may be small, but that is not guaranteed, and the habit matters when data are scarce.` },
        { text: 'Wait for the measurements and set the priors to match their mean and spread', misconception: 'prior-judged-on-sample', why: md`Tuning a prior on the data you are about to fit uses the data twice, and makes the result look more certain than it is. The check uses knowledge you had before the sample.` },
        { text: `Nothing: the priors are about μ and σ, so they say nothing about individual temperatures`, why: md`Together with the likelihood line they imply a distribution of individual temperatures. That implication is what the simulation shows.` },
      ],
      hints: [md`What did the simulation use: the sample, or only the priors? And what do you know about body temperature without any sample?`],
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-prior-predictive',
      title: 'From memory',
      body: md`Without looking back: what is prior predictive simulation, how do you run one for a model with a mean $\mu$ and a standard deviation $\sigma$, and what do you judge the result against?`,
      model: md`
Prior predictive simulation runs the model forwards before any data are used. Draw a $\mu$ and a $\sigma$ from their priors, draw one observation from $\text{Normal}(\mu, \sigma)$, and repeat many times. The simulated observations show what the priors imply on the scale of the data.

Judge them against general knowledge of the quantity (no negative heights, nobody three metres tall), not against the sample you are about to fit. A prior that looks vague for a parameter can predict impossible data.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: c => md`
- A model is a list of lines. $\sim$ means "is distributed as". The line for the observed variable is the likelihood, and the lines for unknowns are priors.
- **Prior predictive simulation**: simulate data from the priors alone and ask whether they look like the world. Judge priors by this, using general knowledge and not the data you are about to fit.
- The posterior is a distribution over $(\mu, \sigma)$ pairs. Quadratic approximation describes it by its peak and its curvature.
- For the ${c.n} adults: $\mu \approx ${fmt(c.post.mu, 1)}$ cm (posterior SD ${fmt(c.post.muSd, 2)}) and $\sigma \approx ${fmt(c.post.sigma, 1)}$ cm. The first SD is uncertainty about a mean, and $\sigma$ is variation between people.
- Parameters are estimated jointly: a prior on one can move the posterior of another.

Next: let $\mu$ depend on weight, which turns this model into a linear regression.`,
    },
  ],
};
