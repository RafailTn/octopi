# Campaign playtest

Four AI testers independently approached the campaign as new players. They covered exploration, learning and mistakes, phone controls, and a shorter route through the islands. The biggest problem occurred at the very end. A new traveller could reach the Observatory and see only a heading.

## What changed

| Where | What players encountered | Fix |
| --- | --- | --- |
| First landing | Map and journal shortcuts could interrupt the welcome. A resized map could send the traveller to the wrong place. | Block background navigation during dialogue, translate clicks to map coordinates and include the dock in Places. |
| Commission results | Optional activities could push the next commission off a phone screen. The review date could disagree with the queue. | Put the map action first, open the report at the top and use the scheduled review date. |
| Field riddles | Counters could disagree and invalid input could cost an attempt. | Keep one current tally and distinguish a format error from a mathematical mistake. |
| Guardians | A player following the shortest visible lead could skip the method needed in the final. | Explain the checkpoint and final separately. After a genuine miss, offer an optional method and name the relevant commission for each of the 25 finals. |
| Last boss on an island | Rematches could obscure a deferred final, the dock or the Observatory. | Point to unfinished guardians first and then onward travel. Keep rematches optional. |
| Council | A save with arrival memories but no hearing number failed on entering the first hearing. | Initialise missing council and dawn fields individually, preserving testimony and hearings already completed. |
| Phone | Dialogue, map controls and lesson content could extend beyond the available space. | Adjust narrow layouts, scrolling and large-text positioning. |

## How far the testers played

The exploration tester followed the opening guidance to Index Ray. The learning tester tried Beacon Watch and the first guardian. The touch tester began a new voyage, navigated the harbour and menus, saved and checked recovery with a damaged disposable save. These first impressions preceded accelerated coverage. The fourth tester concentrated on the reverse route and recovery from failure.

For long runs, the testers accelerated travel, dialogue and answer entry. The repeatable runs start at New Voyage in temporary storage and earn progress through the game. They use answer keys for lesson steps, mechanisms and finals. Separate targeted tests use prepared saves for specific edge cases.

| Route | Driftwood | Lattice | Reef | Keys | Order |
| --- | ---: | ---: | ---: | ---: | --- |
| All home commissions | 12 | 42 | 53 | 33 | Driftwood → Lattice → Reef → Keys |
| Shorter selection | 8 | 20 | 16 | 10 | Keys → Reef → Lattice → Driftwood |

Both routes test all 16 boss mechanisms, a wrong answer and correction at each of 25 guardian finals, six hearings and a reload after dawn. The shorter route also deliberately fails the first Keys checkpoint, checks that the next district stays locked and retries. The 54 commissions represent one viable selection. The minimum may be lower. The phone run used a 375 × 750 touch viewport in Chromium.

## Difficulty and remaining questions

The shorter route exposes gaps in preparation. For example, the first Reef guardian can ask for a posterior prediction before a player has worked through the related commission. On the Lattice, the same problem occurs with singular values. A player can now request a method after trying the problem. The 80% checkpoint, numerical answers and grading rules are unchanged.

These runs establish reachability and recovery. They cannot establish how long a new learner will struggle, whether the hints are enough, or what a player remembers a week later. In a human session, observe whether players find the dock unaided, return to a deferred final, explain a correction and apply the method to a different problem later.

## Repeat the checks

From the repository root with the project environment and Playwright Chromium installed, run the following.

```sh
.pixi/envs/default/bin/python game/tools/check-full-voyage.py
.pixi/envs/default/bin/python game/tools/check-full-voyage.py --short
.pixi/envs/default/bin/python game/tools/check-guidance.py
.pixi/envs/default/bin/python game/tools/check-scene.py
.pixi/envs/default/bin/python game/tools/check-concordance.py
```
