# The Sea of Unwritten Things

Launch with `game/bin/octopi-game`. Press **J** for the letter, discoveries and current leads. Select the institution below the world to hear its current witness. Look for three dots to meet a resident. Each boss has a permanent door beyond the harbour. **Boss clue** names the region to explore. [All 16 chambers in roster order](boss-rooms.jpg).

See the [current visual review](../visual-review.md) for updated harbours, roads, planting, landmarks, character sheets and movement checks.

## Island comparisons

These historical comparisons show the story update before the keeper and boss relocation. The traveller is at the same coordinate, at normal zoom, in a 1280 × 900 browser with reduced motion and a disposable unlocked save. The map pairs show the island as a whole. [Walking distances and the full commission checklist](coverage.md) include the first landing, intermediate gate states and open islands.

| Island | Comparable views | What changed and where to find quiet |
|---|---|---|
| Driftwood | [Lantern Point](foundations.jpg) · [Map](foundations-map.jpg) | Fen watches the flashes beyond the trees. The inland inspection desk and the fishing grounds give different reasons to leave the road. The long shore beyond the court stays open. |
| Lattice | [Mirror Stair](maths.jpg) · [Map](maths-map.jpg) | The polisher works at a snowy edge. The brothers occupy separate districts. Snowfields between the ridge instruments still give an uninterrupted view across the gaps. |
| Golem Reef | [Rain Ledger Hollow](modelling.jpg) · [Map](modelling-map.jpg) | A mushroom canopy marks the Shepherd’s clearing. The Pilgrim changes clearings when the route is safe. The woodland margins between workplaces are deliberately sparse. |
| Arrowhead | [Warning Quays](causal.jpg) · [Map](causal-map.jpg) | Maro has the bell by the water. The physicians work on opposite sides of a crossing. Long stretches of sand and palms away from the quays remain empty. |

With all gates open and no reviews, the share of reachable tiles within six walking steps of a destination changed from 66.3% to 81.4% on Driftwood, 73.1% to 83.1% on the Lattice, 68.8% to 75.8% on the Reef and 71.8% to 85.5% on the Keys. Destinations include scenery and the new doors. The number of destinations with three neighbours within five tiles fell from 51 to three across all four islands.

Each district keeps a roadside introduction. The other keepers compete for clearings on the same side of each checkpoint, including outlying areas. The landing and the first district are open together. Each territory gets a consecutive run of local lessons. Driftwood splits its two districts after F02 and F08. Saltstone Customs stands at the Weather Station and the Blind Registry in the House of Two Infirmaries. The coverage table counts first-try solves with later gates closed and optional practice skipped.

[All 48 portrait and sprite pairs](resident-pairs.jpg) · [All 48 portraits](residents.jpg) · [Resident conversation](conversation.jpg) · [Narrow conversation](conversation-narrow.jpg) · [Manuscript register at 390 pixels](register.jpg) · [Lantern drawings](drawings.jpg) · [Council](council.jpg) · [Ending spoiler](morning.jpg)

## Extending the campaign

1. **People.** In `lib/remnants.js`, keep IDs permanent. A row supplies a name, room key, zero-based boss index and first, return and changed lines. Add the second return in `returns`. Room keys are `h`, numbered districts and `x0` etc. for outlying rooms. Rows map to cells of the eight-by-six sheet in `img/night/remnants.png`. Extend the sheet, island ranges and renderer together if adding more people. Save a separate transparent waist-up portrait as `img/dialogue/<id>.webp`. Put a workstation in the matching island row and boss column of `traces.png`. Give the place a name in `lib/sea-book.js`. A resident must stay outside the progression and reward paths.
2. **Places.** `lib/worldgen.js` chooses a clear site in the authored room, then updates occupancy. Use the same solver for relocations and check the destination gate. Save exceptions for occupied legacy tiles in `game.memories.exclusions`. Check the footprint, talk indicator, nearest approach and escape route at all zoom levels. Run the walking survey before increasing density.
3. **Evidence.** Keep district names and clues in course order and document pieces in roster order in `lib/concordance.js`. Case state derives from checkpoint bests and the permanent boss counter. A banked checkpoint awaiting the final riddle does not count. A document can be complete before the interpretation is available. Additional laps cannot subtract fragments. Put optional exchanges in `conversation`, record only heard lines, and keep essential testimony independent of them. The journal and six council decisions are in `lib/sea-book.js`. Preserve the meaning of saved council indices.
4. **Commissions.** Key title, decision and outcome by full content ID in `lib/commissions.js`. Change the incident and prediction in `lib/incidents.js`. Use `lib/records.js` for step-specific bodies, options, feedback and figure labels. Use `stepKey` and the supplied context. Never recalculate a target from the prose. Adapt linked speakers using the current island, keeping one completion key. Check both the full encounter and the isolated review. Keep real data, human populations and source details intact. Use the Scholar’s Index for academic titles.
5. **Verification.** Run the commands in [the game README](../../README.md). Browser fixtures use temporary game state. Set `OCTOPI_TEST_SHOTS` to an empty scratch directory. The Concordance browser check starts from a pre-story save with earned checkpoints and victories, talks to all 48 people, checks for unwanted credit, reloads during the council, tries rejected and accepted advice, returns after dawn and plays four complete commissions by the original solver.

## Scope of verification

The checklist covers 140 original records, 11 linked appearances, 1,932 source steps and 25 districts. There are 16 first victories, 25 guardian finals, six investigations, six fieldwork sites and five trial banks with 25 problems. The game has its own opening situations, prediction prompts and consequences for all 140 records. The degree of adaptation varies. The manuscript register has custom figure labels, hints and feedback. Many explanations, worked examples, practice questions, transfer cases and review prompts still use their source wording, especially for outside studies. The comparisons test correct and incorrect grading and identity. They do not establish that every sentence has been manually reviewed.

The browser checks sample real play and use fixtures for progression. The walking survey and route tests exercise more states than the screenshots. There was no manual playthrough of every possible save, combination of due reviews or permutation of the whole curriculum. Most personal consequences are told through dialogue. The Pilgrim also moves, and the inspection desk disappears. The council uses selectable advice with explanations and retries. It does not simulate the historical effect of opening the gates.

## Verification record

- **Game and engine** — 182 tests passed, including all 24 island orders, independent gate and roster progress, 48 residents, legacy positions, early relocation, replay, saving during navigation, review placement, mixed grading parity and 12 versions of each investigation.
- **Validator** — 140 records and 1,932 steps passed. All five trial banks passed, including varying seeds for generated problems.
- **Chromium** — ran the game, finals, investigation, scene, world and Concordance checks against isolated local builds. The door check starts with every lesson finished, misses the full test allowance and opens each room using only field riddles in its home region. It also checks a sealed neighbour and the matching interior. The scene check exercises the original first keeper, due reviews and a checkpoint. The Concordance check covers touch, Escape, reduced motion, altered zoom, a mid-council reload and a 390 × 820 post-ending run. Screenshots use the actual game canvas and interface.
