# Wave 0 · Harbour save and Journal regression baseline

Use the repository root and the project's installed Chromium. Each run starts a local server with a temporary save directory. No personal voyage is required.

```sh
.pixi/envs/default/bin/python game/tools/check-campaign.py --pilot-only
OCTOPI_TEST_SHOTS=/tmp/octopi-campaign .pixi/envs/default/bin/python game/tools/check-campaign.py
```

The first command exercises the existing pilot contract without requiring any new comparisons. The second requires the new Journal and optionally captures the desk and comparisons. The test generates synthetic version 2 saves in [check-campaign.py](../tools/check-campaign.py). It does not import a player's data or rely on future story content.

## Course and progression

Run these checks at the repository root before expanding a district.

```sh
node game/tools/audit-campaign.mjs
node game/tools/audit-doors.mjs
node --test --test-isolation=none --test-reporter=spec game/test/*.test.mjs test/engine/*.test.mjs test/content/*.test.mjs
```

Wave 0 started with 256 passing tests. The expanded suite passed 266. It compares all 5,376 pilot states directly with the original register, simulates all 24 island orders with and without optional stories and checks all 75 saved action keys. The door audit counts locally available questions even when players skip practice. The route tests exercise the alternative commission and visit requirement.

The ledger must account for 140 home lessons and 11 linked appearances across 25 districts. Check 1,932 source steps, 792 graded questions and 506 widget steps. The audit compares source references, step IDs, kinds, answers, grading functions and widget presence. Editorial review of future instruments and mathematical analogies remains part of each production wave.

## Fixed points

The pilot fixture has F01–F05 complete, a Strand pass at 80%, two defeated bosses, Fen’s “name” decision and both matching keels. Its existing `game.quests.harbour` contains `{"pin":"index","stance":"question","deskSeen":true}`. Opening the register must still select the index and the question stance. The match reading must still mention both keel stamps.

| Voyage | Expected comparison behavior |
| --- | --- |
| 1 · pilot only | No comparison section or hidden first comparison title. |
| 2 · Driftwood and Lattice resolved | Only “Two kinds of absence”. Open both source slips and expand the one acquired testimony on a 390 × 844 touch screen. |
| 3 · four cases resolved | All six unordered pairs, each with two recorded clues. Open with Enter at 1280 × 900. |
| 1 · replacement fixture after visiting slot 3 | Both boss chains finished, last Lattice guardian at 79%. No comparison, including after reload. |

These are boundary fixtures. They deliberately leave other lessons and resident stories incomplete so comparisons cannot require perfect attendance. Browser contexts use reduced motion. Before and after inspecting records and reloading, the entire normalized save must match except for server revision metadata (`_save`). Other slot files must remain byte-identical. The test separately checks the original checkpoints, testimony and desk decision after first load, before comparing normalized records.

## Observations

Chromium passed the pilot check and the expanded four-fixture run. The two-case mobile screenshot showed the Archive slip and expanded Impossible Voyage note wrapping inside the Journal. These checks cover saved evidence and navigation. They do not measure whether an unfamiliar player understands the comparison.

## Walking baseline

The existing [world check](../tools/check-world.py) passed on this machine in headless Chromium. The initial walk measured **16.7 ms median and 16.8 ms p95** between animation frames, within the 34 ms p95 budget. The test also visited all four maps, checked touch navigation and counted three camera views on the reduced-motion walk. This single local run does not characterize low-end hardware or long-session memory use.

```sh
env -u OCTOPI_GAME_STATE_DIR OCTOPI_TEST_SHOTS=/tmp/octopi-wave-zero-world .pixi/envs/default/bin/python game/tools/check-world.py
```
