# Octopi · Professional game audit

**22 confirmed findings corrected. All 436 Node tests and all 40 final browser runs passed.** The most consequential changes keep a learner's first attempt attached to the same checkpoint, recover reviews after an interrupted upgrade and protect the last readable voyage. One mathematical wording question remains with the author. No confirmed defect in the register remains open.

[Visual fieldbook](visual-review/index.html) · [Verification and commands](07-verification.md) · [Issue register](03-findings.md) · [Change log](06-implementation-log.md) · [Human playtest plan](09-future-opportunities.md)

## Direction and evidence

The strongest part of Octopi is the relationship between a place, the question a player asks there and the evidence they can take away. The real signal at Lantern Point has a different role from practice trials. A companion can help a learner reason without making the result independent. Several witnesses can strengthen a case without resolving everything. The changes preserve those distinctions.

The [58 linked research references and evaluation framework](01-research.md) informed three decisions. Retrieval and worked-example evidence favoured retaining the instructional sequence and distinguishing assisted attempts. Designer accounts of exploration and deduction led to testing independent routes, equivalent solutions and recoverable mistakes. Accessibility guidance and simulation research led to checking whether the learner can manipulate and interpret the same diagram using different inputs. Those sources inform the tests. They do not establish that Octopi improves retention or that a route feels enjoyable.

## What was covered

The [coverage matrix](02-coverage.md) assigns methods and limits, with additional indexes for [rooms, identities, objects, devices and asset families](evidence/index.md), [walking distances and each commission](evidence/routes.md) and [ordered step records](evidence/learning.json). Three specialists and an integration reviewer divided the 72 requested responsibilities across investigation, implementation and independent review waves.

| Island | Districts | Rooms including port | Home + linked | Steps including links | Graded including links | Claim evaluations |
|---|---:|---:|---:|---:|---:|---:|
| Driftwood Isle | 2 | 6 | 12 + 0 | 171 | 65 | 184 |
| The Lattice | 10 | 12 | 42 + 6 | 672 | 273 | 695 |
| Golem Reef | 8 | 10 | 53 + 3 | 750 | 308 | 948 |
| Arrowhead Keys | 5 | 7 | 33 + 2 | 494 | 209 | 654 |
| Total | 25 | 35 | 140 + 11 | 2,087 | 855 | 2,481 |

The 140 originals contain **1,932 steps, 792 graded questions and 506 widget-bearing steps**. The campaign has 16 boss encounters, 25 district guardians, 32 keepers, 12 review species, 48 residents, 18 companions and two travellers. The audit also covered 20 side stories with 75 actions, six investigations, six fieldwork sites, five banks containing 25 problems, all 25 checkpoint districts and the final hearing sequence.

### Design findings by island

- **Driftwood Isle.** The competing accounts on the coast give probability a purpose before formal assessment. The passenger's first choice was physically below the phone viewport. The shorter portrait layout now exposes the first reply. The actual lamp, the practice strip, and the original gold, pointy-eared, wingless Gremlin remain distinct. The removed harbour-house blinker stays absent.
- **The Lattice.** The rank board accepts eight mathematically equivalent placements. Keeping all eight protects the idea being tested. The point controls allow the learner to manipulate a support vector precisely. The Prism Wraith's interior stays opaque in all 14 drawings checked.
- **Golem Reef.** The fully open survey with residents has a nine-step 90th percentile and a 21-step maximum to a destination. Those longer approaches are worth observing with people. Reachability, local work and spare prompts passed. The audit found no basis for moving a door or lowering a requirement.
- **Arrowhead Keys.** A learner could receive a correct cycle warning while losing a valid edge. The editor now preserves the edge, draws it around an intervening node and describes the visible graph. Conditioning, intervention and the underlying causal tests retain their separate meanings.

## Findings and disposition

| Category | P0 critical | P1 high | P2 medium | P3 polish | Fixed |
|---|---:|---:|---:|---:|---:|
| Learning records, saving and interruption | 3 | 2 | 3 | 0 | 8 |
| Mathematical interaction and responsive controls | 0 | 3 | 2 | 0 | 5 |
| World, focus, presentation and settings | 0 | 5 | 3 | 1 | 9 |
| Total | 3 | 10 | 8 | 1 | 22 |

Eighteen findings were consolidated before implementation. Comparison and exchanged reviews added O19–22. Further checks on trial histories, magnified points and the retained arrow strengthened existing findings. They are counted only once. The [reviewed plan](04-improvement-plan.md) records the additions. Experimental proposals and the separate wording concern are outside the 22.

| Before | Verified result |
|---|---|
| Completing another record changed seven checkpoint items to eight and could remove an assisted answer. | The original seven survived. A later unaided replay still yielded 6/7 before the final. |
| A transient outage could leave six of twelve reviews, or none, after migration. | All twelve returned. Successful schedules survived and missing material could be retried. |
| A malformed journal could displace a usable backup. | Nested validation ran before rotation. Both generations retained the recovered academic record in a 792-item backlog test. |
| A touch drag stopped at 0.16 tile and all three phone zooms gave the same view. | A complete stroke travelled about 4.7 tiles. Normal-scale phone zooms give 26, 34 and 42 pixels per tile. |
| Some answers displayed to four places were refused. | All 128,000 generated displays and a separate 384,000 passed with the original inclusive tolerance. |
| A blocked atlas could leave an invisible door. A failed trial could leave an empty loading page. | Fitted fallback drawings disappear when the original arrives. Trial retry works from the page and the keeper without erasing the first attempt. |

The [26-entry fieldbook](visual-review/index.html) contains twelve annotated comparisons, all four room surveys, four playable source animations and six restored boss examples. Flat Prior Phantom, Dimension Leviathan, Overdispersion Ogre, The Confounder, Singular Shade and Simpson’s Chimera retained their original sprites and rigs. No authored art or editable source was replaced. The new missing-sheet drawings use the established palette and existing contact rendering. The game remains silent.

## Educational and technical assurance

The [pre-change baseline](05-educational-baseline.md) matches on 217 fingerprints, every ordered lesson and game appearance, and four deterministic learning histories. Checks covered identifiers, links, presentation, solved and wrong responses, initial interaction states, claims, feedback, mastery and review dates. All 270 editable table inputs began blank with positional names. The old order grader could accept an empty or sparse response. It now requires every position. No authored question, solution, source, assessment threshold, new-run sampling rule or reward was changed.

All 43,579,395 discrete boss settings were enumerated against the expected outcomes. There were 23 accepted arrangements across 16 boards, including the eight equivalent rank placements. The browser reached dawn and reloaded after both a 140-commission voyage and a reverse 54-commission voyage with a failed checkpoint. Separate checks exercised every island order, 74 terminal story paths with prerequisites supplied, 7,092 dialogue selections and 36 evidence/advice combinations.

The Node suite grew from 425 to 436 passing tests. The browser matrix grew from 35 to 40 successful runs including animated and reduced-motion doors. Both builds had a 16.7 ms median walking frame. The 95th percentile changed from 16.7 to 16.8 ms. Listener counts were stable within the desk circuit at 97 before and 99 after. Final collected desk heap changed from 7.34 to 7.50 MiB. No atlas references survived the island circuit. One extra frame of stopping travel appeared intermittently, with a median of 0.07 tile in each set of three follow-up runs. See [measurements and execution logs](07-verification.md#performance) for the test limits.

## Independent review and remaining limits

The assessment failures were independently reproduced before repair using different interrupted modules and additional commissions. Exchanged reviews caught a malformed trial history, a trapped trial loader, a distribution menu that advanced a lesson, and a point that left the enlarged viewport. Visual comparison caught a missing subject glyph and a retained edge that was still invisible. Each received a targeted retest. The [implementation log](06-implementation-log.md) connects each correction with the resulting observation.

One **author decision** remains. A Lattice field prompt calls the map (x, y) → (y, −x) a mirror. Under the usual convention this is a clockwise quarter-turn. The second coordinate is keyed correctly. [Evidence and rationale](05-educational-baseline.md#subject-matter-review-requested) are separate from implementation changes.

Four pre-existing warnings concern three consecutive reading steps in MM18, C07, C14 and C16. These are pacing signals. No teaching text was shortened. Older partially completed checkpoints without a stored draw cannot disclose the original untouched questions. Recovery preserves known items and fills the remaining positions deterministically. Already lost historical records cannot be inferred. Structural validation cannot reconstruct a voyage when both generations are unreadable.

These were automated Chromium runs and visual inspections. They did not include human learners, hardware touch or controller tests, live screen readers, other browser engines, multi-hour device runs, or observation of long-term retention. The single-engine colour simulations are limited. Every original commission ran, but every branch, pixel, screen combination and possible learner history did not receive individual visual inspection.

## Next decisions and reproduction

Prioritise observing first landfall, the return after an interruption, graph manipulation and evidence interpretation at the council. [Future decisions and study notes](09-future-opportunities.md) explain why compulsory guidance, sound, gamepad support and difficulty changes need further evidence. For an exact rerun, follow [the isolated commands](07-verification.md#reproduce-from-the-repository-root). The gallery opens locally without a service. All changes remain in the working tree.
