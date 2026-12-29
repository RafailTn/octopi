# Saltstone Customs · learning review

The three [Foundations lessons](../../content/lessons/foundations) supply the simulations and assessment. Their original source fields describe introductory statistics exercises. The three books below provide context for the interpretations. None supplies historical observations about the harbour.

## What changes during the commission

The [keeper instruments](../lib/salt-lesson.js) operate the existing simulation widget only during guided exploration. They send sample size and replicate count through its controls. Every displayed estimate comes from the widget. With the register open, a change of parent distribution clears its previous readings. The study application, review sessions and checkpoints do not mount these controls.

| Commission and original steps | Preserved model and controls | Boundary and counterexample |
| --- | --- | --- |
| [F06](../../content/lessons/foundations/f06-sampling-variation.js) · s2, s3 | The Librarian stamps means from independent simulated school scores, normal with mean 100 and SD 20. Compare samples of 10 and 40, using seed 6. The SD of the means estimates the standard error. | Quadrupling sample size halves the theoretical standard error. Larger stage nets still reach only the shallows. They cannot recover the bay share by improving precision alone. |
| [F07](../../content/lessons/foundations/f07-clt.js) · s2 | The Hermit turns between individual draws and means of 30. The original exponential waits have mean one minute. All four parent distributions, the original scale and seed 7 remain available. | The bell concerns the sampling distribution of the mean of independent draws with finite variance. Strongly skewed log-normal draws can still have poorly approximated tails at 30. The separate rare-count exercise uses a sum. |
| [F08](../../content/lessons/foundations/f08-pvalue.js) · s2 | The Copyist’s seal fixes the observed treated minus control mean difference at 1.1375. The needle tracks the last shuffled difference. The original widget uses seed 8 and counts differences greater than or equal to the observed value. Sixteen values remain fixed, eight in each group. | A no-effect null and the exercise’s random assignment permit these label shuffles. Assignment in pairs would require respecting pairs. A small tail probability gives neither the probability of guilt nor the probability that the null is true. |

The help desk and treatment slips are explicitly simulated. Keeper greetings can refer to an earlier quest step or completed field run. They never supply answers to a pending assessment. **The Two Nets** field record stores a run count and application outcome. A run covers five casts with each of four rigs. The Journal reconstructs those casts and does not infer a favourite rig.

Each lesson keeps its prediction, original guided goal, formal explanation, worked example, practice, transfer and free recall. Only after completion does the keeper connect the exercise to the mender, the Widow or the inspection. A later resident visit can supply additional evidence. No encounter grades the appeal. See the [authoring guide](../../docs/AUTHORING.md), [teaching research](../../docs/research/teaching-practice.md) and [district exhibit review](district-review.md).

## Passages checked

Printed page numbers refer to the local copies. The parenthetical numbers count PDF pages including front matter.

- Deisenroth, Faisal and Ong, *Mathematics for Machine Learning*, draft of 11 December 2019, §6.4, pp. 191–193 (197–199). The empirical mean is a statistic computed from a sample. The brass register distinguishes its across-sample SD from the SD of individual scores.
- McElreath, *Statistical Rethinking*, second edition, §4.1.1, pp. 75–76 (91–92), and §3.3, p. 68 (84). Aggregation can yield an approximately Gaussian shape at rates that depend on the parent. The discussion of tail areas motivates checking which distribution and direction a tail refers to. F08 retains the permutation null. The selection example on p. 445 (461) informs the separate harbour comparison.
- Molak, *Causal Inference and Discovery in Python*, 2023, “Waving the assumptions flag”, p. 192 (219). An assignment mechanism can fail even in a nominally randomized study. The inspection story provides no basis for exchanging personal histories as if they were randomly assigned.

## Verification

Run the following at the project root.

```sh
node --test --test-isolation=none game/test/salt-lesson.test.mjs game/test/campaign-ledger.test.mjs game/test/commission-runs.test.mjs
.pixi/envs/default/bin/python game/tools/check-salt-lessons.py
```

The three commissions retain 38 steps, 15 graded questions and nine widget-bearing steps. Chromium exercises the extra controls, setting exchanges and original goals, compares computed state to the original simulation, checks keyboard and touch at 390 and 1280 pixels, and opens each comparison after recall. These checks do not measure transfer or retention in a new player.
