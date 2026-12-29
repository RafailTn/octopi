# Teaching and puzzle review

Four independent AI reviewers compared each island’s adaptations with relevant passages in the three source books, the [authoring guide](../../docs/AUTHORING.md) and the [research notes](../../docs/research/teaching-practice.md). A fifth reviewer checked the teaching flow and independently calculated the answers to 72 investigation variants from the evidence shown to the player. The integration pass checked shared lessons, fieldwork, hints, scoring and progression across islands.

The island reports give the lesson IDs, source pages, assumptions and limits. Use each report’s page convention. The Lattice report uses printed pages for its mathematics book. The other citations use PDF pages including front matter.

| Island report | Home | Visiting | Districts | Principal source |
| --- | ---: | ---: | ---: | --- |
| [Driftwood Isle](review-foundations.md) | 12 | 0 | 2 | All three books plus the course’s introductory statistics material |
| [The Lattice](review-maths.md) | 42 | 6 | 10 | Deisenroth, Faisal and Ong, *Mathematics for Machine Learning* |
| [Golem Reef](review-modelling.md) | 53 | 3 | 8 | McElreath, *Statistical Rethinking*, second edition |
| [Arrowhead Keys](review-causal.md) | 33 | 2 | 5 | Molak, *Causal Inference and Discovery in Python* |
| Total | 140 | 11 | 25 | 1,932 source steps, 792 graded questions and 506 steps with widgets |

A visiting record has its own setting and shares its home assessment. The [coverage test](../test/teaching-review.test.mjs) compares the actual IDs on each island with its review table. The [source listing](../tools/study-sources.mjs) covers the 143 later comparisons. The [pilot](review-foundations.md) and [Saltstone](saltstone-learning.md) account for the other eight.

## What changed for learners

- **Predict first.** Players can inspect each scatterplot before choosing. Fitted lines and correlations unlock in exploration. The front-door graph shows the given causal structure without an interactive verdict. The waiting-time comparison withholds the conclusion about averages.
- **Act on the evidence.** The player changes an input that matters to the reasoning. Examples include varying a hidden common cause while preserving the identifying paths and comparing switches in an ordered sequence with the tally alone. This applies the design principle examined by [Cutting and Iacovides](https://eprints.whiterose.ac.uk/189921/1/LearningByDoingCuttingAndIacovides090822.pdf).
- **Give guidance and feedback.** Predictions lead into directed comparisons, named concepts, worked examples and fading support. Four consecutive-reading sequences now include an optional question with explanatory feedback in the game. The original validator still reports those sequences in MM18, C07, C14 and C16 because the underlying steps remain in place. The prompts are absent from mixed assessments. See [Alfieri and colleagues on assisted discovery](https://openresearch.surrey.ac.uk/esploro/outputs/journalArticle/Does-Discovery-Based-Instruction-Enhance-Learning/99515521902346).
- **Retrieve and transfer.** Field notes close before the memory question. A player can revisit the lesson comparison after recall. The case plan stays private. A calculation answered before its due date cannot become delayed transfer by postponing the final click.
- **Keep the learning record interpretable.** Interrupted trials, cases, reviews and checkpoints retain attempt metadata per voyage. Self-ratings schedule review separately from verified solves. Guardian access requires two completed local commissions even by direct link. A pending final riddle can still resume. An unreadable checkpoint item cannot lower the denominator.

Shared factual corrections also apply to the study app. Examples include the sign of a descent step, first-order change along a tangent, the hinge at exactly one, the distinction between likelihood and a fit with priors, and what balance of covariate means can establish. Island dialogue, replay controls, optional questions and campaign credit stay in the game.

## Fieldwork checks

These page numbers count PDF pages. The sites use game simulations to illustrate the cited ideas.

| Site | Check | Related reading |
| --- | --- | --- |
| Tide pool | With independent draws at a fixed probability the typical error shrinks as the inverse square root of the count. One run can move farther away. | Mathematics 197–201 |
| Two nets | Compare precision with coverage of the target population. More shallow casts cannot supply the missing deep water. | Mathematics 197–201, Rethinking 461 |
| Old light | The three explanations share a weather process. Given weather and hypothesis, multiply lamp likelihoods across independent nights. A short log can favour a different explanation from its generator. | Rethinking 42–43 |
| Gauge house | Freeze the chosen line. Compare actual held-out root mean squared errors with a stated tie tolerance of 0.1. A flexible curve can win one test sample. | Rethinking 221, 231–233 |
| Sluices | Observing a raised channel and setting its level answer different questions. Fire severity could explain the association between crews and damage. | Molak 44, 50–51 |
| Beam frame | Columns give the images of the basis vectors. Area uses the absolute determinant and the sign records orientation. | Mathematics 54–60, 107 |

The island reports also cover 16 boss mechanisms, 25 district exhibits and 25 guardian finals. Regression tests check the first cycle of 64 field prompts and the validator exercises 25 generated trial problems. The [case checks](../test/cross-island-teaching.test.mjs) use 12 scenarios for each of six investigations.

## Reproduce the checks

Run from the repository root.

```sh
node game/tools/validate.mjs
node game/tools/audit-campaign.mjs
node game/tools/audit-doors.mjs
node --test --test-isolation=none game/test/*.test.mjs test/engine/*.test.mjs test/content/*.test.mjs
export OCTOPI_TEST_SHOTS="$(mktemp -d)"
export OCTOPI_ALL_INSTRUMENTS=1
for check in instruments investigations game exhibits salt-lessons salt-desk wrecklight-lessons campaign-studies doors finals world
do
  .pixi/envs/default/bin/python "game/tools/check-$check.py" || exit 1
done
```

The review checks the adaptations against selected passages and the course’s existing calculations. It does not independently derive every unchanged question, exhaust all random seeds or establish learning outcomes. The [unfamiliar-player protocol](campaign-playthrough.md) covers comprehension and delayed transfer.
