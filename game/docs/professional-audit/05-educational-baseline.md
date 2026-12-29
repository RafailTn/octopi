# 05 · Educational baseline

Captured from an isolated Git archive of a8df67c5e2a5b1f99d62cde5f277029d16addf70 before production edits. The validator rewrites the bank index, so it ran in the archive. The current counts supersede older historical figures in the lesson audit.

| Baseline | Observed |
|---|---|
| Course | 4 islands, 25 districts, 140 originals plus 11 visits, 1,932 original steps, 792 graded and 506 with widgets |
| Identities | 16 bosses, 25 guardians, 32 keepers, 12 review species, 48 residents, 18 companions, 2 travellers |
| Node | 425 passed, zero failed or skipped. Campaign and door audits passed. The validator accepted 151 appearances and 25 bank problems. Four pre-existing consecutive-reading warnings remain in MM18, C07, C14 and C16. |
| Chromium | 33 check scripts plus animated doors and the short reverse voyage passed. Full route filed 140, reverse filed 54. Both reached dawn and reloaded. |

Use `node game/tools/audit-learning.mjs game/docs/professional-audit/evidence/learning.json`. Omitting the argument emits a new candidate manifest to stdout. Never refresh the reference as part of testing. The manifest stores 217 fingerprints of content, engine and bank files, rule sources and guardian question data, plus a separate ordered index. Each step records key, kind, phase, support, widget and, where graded, a digest of actual solved and wrong responses with grading output. Each island appearance includes its district, linked status and presented lesson digest. This protects sources, answer-bearing functions and feedback without publishing new answer text.

Four fixed-date F01 records compare initial and later review boxes, due dates, attempts, mastery status, confidence, misconceptions, prior checkpoint and post-final score across independent, missed, assisted and revealed answers. They exercise deterministic transitions, not every possible learner history. The campaign audit separately compares live and original keys, sources, answers, checks and widget presence. Browser runs supplement this by playing the lesson flow. No real learner state is read.

The current [reference](evidence/learning.json) includes the wording revisions in `27d8039`. Eight file or data fingerprints and 79 presentation digests changed. All 140 lesson records, the 151 island assignments and the four grading histories matched the original audit. To retrieve the original reference for a historical comparison, run `git show 10b53f2:game/docs/professional-audit/evidence/learning.json`.

The old implementation sometimes lost marks and reviews. Correct those defects in dedicated transition tests. Preserve the reference for valid complete inputs. Reject malformed order arrays and honour the exact existing inclusive decimal boundary in field practice. Do not change numeric targets, authored options, tolerances, phase order, checkpoint threshold or sampling of a new checkpoint.

## Subject-matter review requested

The first Lattice field family describes the map (x, y) → (y, −x) as a mirror. Its matrix has rows (0, 1) and (−1, 0), determinant +1, and sends the first basis vector south. That is a clockwise quarter-turn under the usual Cartesian convention. A planar mirror reflection has determinant −1. The keyed second coordinate is correct. The metaphor is flagged for author review. The item, answer and lesson files are untouched.
