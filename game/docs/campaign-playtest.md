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
| Reverse order and checkpoint retry | 12 | 42 | 53 | 33 | Keys → Reef → Lattice → Driftwood |

Both routes complete all 140 home commissions and answer a field riddle at each of seven speaking tubes. They check that each guardian withholds the challenge on arrival, play all 16 boss mechanisms, try a wrong answer and a correction at each of the 25 guardian finals, finish six hearings and reload after dawn. The reverse route also fails the first Keys checkpoint, checks that the next district stays locked and retries.

## Difficulty and remaining questions

Earlier playtests allowed a shorter route with 54 commissions. Some players reached a final before studying the related commission. Current guardians require all home commissions in their own district. Players can still request a method after trying a final. The 80% checkpoint, numerical answers and grading rules are unchanged.

These runs establish reachability and recovery. They cannot establish how long a new learner will struggle, whether the hints are enough, or what a player remembers a week later. In a human session, observe whether players find the dock unaided, return to a deferred final, explain a correction and apply the method to a different problem later.

## Repeat the checks

From the repository root with the project environment and Playwright Chromium installed, run the following.

```sh
.pixi/envs/default/bin/python game/tools/check-full-voyage.py
.pixi/envs/default/bin/python game/tools/check-full-voyage.py --reverse
.pixi/envs/default/bin/python game/tools/check-guidance.py
.pixi/envs/default/bin/python game/tools/check-scene.py
.pixi/envs/default/bin/python game/tools/check-concordance.py
```
