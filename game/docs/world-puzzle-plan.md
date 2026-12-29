# World puzzles for The Sea of Unwritten Things

Original puzzle brief · December 2026 · [Playable campaign and verification](campaign-playthrough.md)

## What the player should experience

At the Flats, Orra’s route is printed in a sailing handbook. The Net Mender has hauled up two numbered keels. The player can hold a wet page against the light, recognise a copied account, place each distinct vessel on a chart and watch the “safe” route change. The mender then pilots the first skiff through the wrecks. On the next visit the boat is still there.

The player should be able to explain why the register misled them even with the chart closed. The story cannot establish the probability of surviving another crossing. Keep that distinction when writing the dialogue.

**First release decision.** Build and playtest one connected stretch of Driftwood before scaling up. Keep the existing Canvas renderer, course engine, local launcher and three slots. The [two pilot stories](side-stories.md), five lesson instruments, two coastal experiments and first exhibit are available in the game. The rest of the production map remains a plan. Unfamiliar-player testing and delayed transfer are still open.

## What changes and what stays

| Existing system | Proposed change | Preserve |
| --- | --- | --- |
| 16 local stories, four longer mysteries, 48 residents | Give each investigation physical evidence, a place to use it and a visible result. Replace generic sequencing and selection where a meaningful operation exists. | All 75 existing action IDs and outcomes, optional participation, personal choices, four shortcuts and correspondence |
| Six optional fieldwork experiments | Put instruments at their actual sites. Offer a close-up and a precise accessible control panel driven by the same state. | Predictions, seeded samples, comparisons, explanations and existing visit credit |
| 140 commissions in 25 districts, 11 linked appearances | Connect each district to a working installation. Reuse its controls across lessons with different mathematical tasks. | All 1,932 source steps, 792 graded questions and 506 widget-bearing steps. Linked appearances share one learning record. |
| 25 Journal exhibits | Open the relevant installation from its landmark or the Journal. Let players test the existing two claims against a fresh case and file a finding. | Two-record unlock, retry feedback, no academic credit |
| Field riddles, trials, reviews and 25 guardians | Use the local setting for entry and consequences. Move back to a compact, self-contained question when retrieval matters. | Original eligibility, answer rules, review spacing, 80% guardian threshold and final riddles |
| 16 bosses and six hearings | Carry the district’s mechanism into the chamber with a new constraint. Let players inspect the original records at the council. | Existing puzzle validators, saved configurations, door rules, optional testimony and uncertain counterfactuals |

## Driftwood pilot

The first two boss territories connect the harbour, Lantern Point, the Strand of Lost Ledgers and the Flats. The pilot crosses the district boundary only where existing routes allow it. Keep the second district’s academic prerequisites intact.

1. **A signal with no ship.** After the Passenger’s welcome, an irregular flash hits the harbour wall. A written signal strip records it for players who miss it. The Index Ray offers the first commission. Pip offers a separate lead by the lighthouse. Either can come first. The log distinguishes what someone observed from what they inferred.
2. **The Knocking Below.** Keep the existing sounding line. Let the player compare the shell against a pier piling and the flooded well, find the hatch by depth, then operate the striker using Fen’s remembered pattern. Mirror sound through visible marks and text. Accept discrete presses with no rhythm deadline. Let the player inspect the rubbing and choose which account to take back to Fen. Afterward the listening tube works from shore.
3. **The Broken Beacon.** Project the sixteen four-flip outcomes onto the shutter bank. Preview which beams a proposed setting admits. On testing, the creature reacts to the actual surviving outcomes. Preserve the existing conditioning problem. A separate two-coin demonstration is available regardless of island order. Restoration changes the signal seen from the harbour and Fen’s reaction respects his quest state.
4. **The Impossible Voyage.** Use the chart sequence above. Pin sources to vessels, link copies to originals and inspect why a duplicate cannot add a voyage. Then set two channel markers using the recovered bearings. A wrong arrangement grounds a model skiff, highlights the obstructed segment and leaves all evidence in place. The existing successful quest unlocks the real skiff. Route planning is optional for returning players who already earned it.
5. **The Net Loft.** The player recognises the rigging from the drying stage. The balance shows both total load and number of observations as a weight is removed. Keep the existing numerical target. Let the mender distinguish a faulty reading from an unusual genuine catch. Never teach automatic deletion of extremes.

### The first five commissions

| Lesson | Action and world feedback | Preserve the distinction |
| --- | --- | --- |
| F01 | Wind the log drum and compare three runs of the original fair-coin simulation. The beacon repeats the selected run. | A streak does not make the next independent flip due. |
| F02 | Slide manuscript bundles beneath the lamp. The illuminated tray identifies the chosen reference group. | Require the player to choose the denominator. Never highlight the correct group in advance. |
| F03 | Move the pass threshold one notch at a time on the licence counter. Individual probability bars enter or leave the tail. | Keep the original trial count, probability, independence assumptions and inclusive boundary. |
| F04 | Move two aperture blades over the original height distribution. Show the area in the opening. | Keep centimetres and the height data. Density at a point is not interval probability. |
| F05 | Move one ballast weight along its rail. A balance point and middle-rank marker respond separately. | Keep the seven original values and the later GDP exercise in its original units and context. |

### Implementation notes

- The permanent harbour signal follows the saved boss record. The separate practice lamp at Lantern Point plays the chosen F01 watch for this session. Its 16 marks can also be read under Investigations. Changing voyages loads a fresh page and clears that practice strip.
- The inspection bridge is a close-up with a pump ledge and a well ledge. Movement is by discrete crossings. Existing overworld paths and gate checks stay in effect. The skiff model tests the passage before the real boat appears in the channel. Travel from either landmark uses the existing shortcut system.
- The keeper instruments read and write the original widget states. See [the source review](district-review.md) and the [lesson guide](../../docs/AUTHORING.md). Use the same two-record exhibit from the Journal or the Strand’s inspection register. The optional tray counts are independent of the claim the player files.
- Run `check-quests.py` for incorrect input, mid-action saves, replay and the four routes. Run `check-instruments.py` for the devices and optional exhibits, `check-doors.py` for the chambers, and `check-world.py` for navigation and frame timings. See the [launch and test instructions](../README.md).

**Pilot exit test.** A new player can find both leads, explain one discrepancy, recover after an incorrect action, leave mid-puzzle, resume in the same slot and see the world change. A second player can ignore every resident and still reach both bosses. Check both orders of the wreck story and the beacon victory.

## Production map

Each row describes a proposed application for the district’s existing investigation. It does not replace the rest of the syllabus. Use the existing district title and stable track/unit key for the implementation manifest.

| District | Installation and task | Observable result |
| --- | --- | --- |
| Driftwood 1 | Signal log, inspection lamp and weighing bench, as above | Repaired watch and annotated log |
| Driftwood 2 | Lay returned nets beside the departure roll. Restore omitted records without inventing their outcomes. | A second register lists unaccounted vessels |
| Lattice 1 | Reverse two optical plates, trace a beam through both compositions and align a slate figure | Two distinct paths appear on the snow |
| Lattice 2 | Fit the mirror rail to the specified metric. Compare route lengths. | A reflected stair becomes readable |
| Lattice 3 | Project a three-axis reading onto a plate and vary the lost coordinate | Distinct objects cast the same shadow |
| Lattice 4 | Turn one gear by the allowed increment. Compare local change with the prediction. | The orrery advances by the measured amount |
| Lattice 5 | Pair readings on a split dial and inspect nonlinear dependence | The summit chart shows the paired observations |
| Lattice 6 | Stake a rope traverse within the permitted region and compare feasible routes | A survey line spans the pass |
| Lattice 7 | Calibrate a mount on old sightings and test it on untouched observations | A separate validation plate becomes visible |
| Lattice 8 | Retain selected principal axes and reconstruct a compressed chart | A faint omitted current appears on the comparison overlay |
| Lattice 9 | Reassemble a mixed shipment using source proportions and component readings | The sorting drum displays the weighted mixture |
| Lattice 10 | Slide a separating rail and compare perpendicular margins | Contact points remain etched on the glass |
| Reef 1 | Replay the lighthouse log, then generate replica watches and inspect a discrepancy | A second watch records what the model misses |
| Reef 2 | Adjust the tide gauge fit and uncover fresh rain readings | Old and new errors appear on separate scales with units |
| Reef 3 | Route a village warning through a mediator. Compare the total and direct questions. | The bell relay shows which path was blocked |
| Reef 4 | Assign whole groups to training or testing according to the prediction target | The trial garden labels the held-out plots |
| Reef 5 | Compare multiple walkers’ traces across a flooded loop | Separate tracks expose a missed basin |
| Reef 6 | Set the kiln’s finite tray capacity and inspect incompatible predictions | The overflow trough catches impossible casts |
| Reef 7 | Adjust the shared and village-specific parts of the forecast loom | Sparse and plentiful records respond differently |
| Reef 8 | Recover missing negative dispatches and inspect the resulting error table | The receipt archive opens its second ledger |
| Keys 1 | Compare recorded canal levels with a controlled change to one sluice | The second channel traces its own response |
| Keys 2 | Trace the minister’s dispatch through a courier and test path assumptions | The physical relay lights in delivery order |
| Keys 3 | Operate the admissions gate and inspect the selected and full registers | A second desk restores excluded witnesses |
| Keys 4 | Match comparable cases, inspect overlap and apply the specified weights | Unsupported comparisons remain visibly unresolved |
| Keys 5 | Fit competing causal diagrams to the surviving records | Both compatible explanations can remain on the council table |

### All six fieldwork sites

Keep each existing model in `lib/fieldwork/models.js` authoritative. Preserve the current sequence of prediction, manipulation, interpretation and debrief in `lib/fieldwork/index.js`.

- **Lantern Point** → Turn the wave drum through the existing 10, 100 and 1,000 observations. Compare proportions rather than raw totals.
- **The Flats** → Set nets at the stage or draw locations by lot. Compare 20 and 200 fish under both strategies. Keep this optional F06 application separate from pilot F01–F05 grading.
- **Hall of Crossing Beams** → Move both unit arrows with brass cranks until the slate matches the target outline. Show how each arrow forms a matrix column.
- **Wood of First Firing** → Open the lighthouse log night by night and watch the support for three explanations change from equal priors.
- **Gauge House** → Adjust level and slope on twelve old observations. Commit before opening the fresh readings.
- **Sluice Works** → First examine forty observed days. Then hold A high by intervention and contrast B’s response. Distinguish the model’s intervention from a claim about the historical flood.

## Residents, spatial puzzles and lasting consequences

Resident puzzles remain ungraded. Some actions express a personal commitment and have no unique correct answer. A player may always review collected evidence without repeating dialogue.

| Island | Local story reworks beyond the two pilot stories |
| --- | --- |
| Driftwood | **Salt on His Boots** uses rain, cloth and oil on a seal. A magnifier reveals the maker’s stamp. **Nine Conclusions** overlays conflicting pages at the well. Let the widow decide with the player what the tenth page preserves. |
| Lattice | **The Missing Colour** uses a vibrating thread to diagnose a loose plate before the shutter opens. **Three Brothers One Memory** aligns rubbings from separate rooms and lets the player preserve conflicting recollections. **The Moving Mountain** connects survey stakes to a usable rope route. **The Last Window** matches frost and dates across panes to distinguish the original view from a later copy. |
| Reef | **The Unfinished** lets Blank choose a mark with the traveller and leaves it in the fired lintel. **The Growing Cathedral** shows ribs bending as loads are hung. **A Road Without Footprints** uses chalk marks across rooms to break a repeating path. **Tomorrow’s Children** creates persistent planting beds and records failures alongside successes. |
| Keys | **The Bellman’s Trial** synchronises rain marks, water stains and the bell clock. **The Minister’s Hands** routes a physical dispatch through the courier’s station. **The Rejected Plans** opens the second hearing desk and lets the player choose whom to hear first. **The Striped Blanket** matches hospital transfers and restores the infirmary boat. |

**Long investigations.** Let players trace the Blue Envelope’s return seal between islands, test how Ember’s chosen name carries through a speaking tube, layer the four Thimble charts in any collection order and compare prior-life impressions against the Sounder’s key. Retain all original delivery destinations, memory unlocks and choices. Optional testimony can affect an epilogue without becoming the only evidence for a hearing.

**Spatial rules.** Build the first flooded passage under the beacon with a hand pump, two visible water marks and a retractable inspection bridge. The pump changes depth, the bridge controls access, and a dry ledge offers a manual reset from either side. Use the same state for water graphics, collision, routing and text descriptions. Keep the main course route dry and accessible. Checkpoint barriers take priority over shortcuts. Restore a safe nearby position if a saved tile becomes submerged.

## Teaching and verification contract

Use the [authoring guide](../../docs/AUTHORING.md), [teaching research](../../docs/research/teaching-practice.md), [lesson audit](../../docs/lesson-audit.md) and [district source checks](district-review.md) as release references.

1. Ask for the existing prediction before displaying the outcome. Set a clear exploration goal and provide reversible controls. After a short attempt, offer a clue about what to inspect.
2. Link the concrete mechanism to the original plot, then explicitly name the concept and map each symbol to the display. Keep the line-by-line worked example and self-explanation. Fade support according to existing rules.
3. Retain independent practice, transfer to a different context, free recall before the summary, misconception feedback and spaced mixed review. Hide answer-bearing clues during assessment. Let the original player decide what counts as assisted. Movement, retries of ungraded scenes and story decisions confer no academic credit.
4. For each adaptation record the original lesson and step IDs, book section and edition, assumptions, units, data, seed, widget inputs, expected outputs, misconceptions and limits of the analogy. Use Deisenroth, Faisal and Ong for mathematics, McElreath for modelling and Molak for causal inference. Ground foundations in the existing course sources. A learning reviewer checks changed claims against the actual source before release. Leave the original widget in place if the analogy distorts it.
5. Compare the adapted and original states on correct, incorrect, boundary and interrupted attempts. Verify equal grades, feedback, review scheduling and first-attempt credit. Persist attempts before showing feedback. Never reveal a practice answer through a solved world state. Keep the standalone study application unchanged.

## Implementation sequence and ownership

The lead integrates three parallel workstreams per wave. The gameplay worker owns scenes, controls and navigation. The world worker owns art, animation, writing and quest consequences. The learning worker owns mappings, source checks and parity tests. Rotate in an independent QA worker at each review, with the author of the item under review stepping out.

| Wave | Deliverable | Required before moving on |
| --- | --- | --- |
| 0 | Inventory all existing actions and step mappings. Capture baseline saves, screenshots, timings and test results. Build one reversible device and one evidence board. | Reload, undo, keyboard, touch and text modes produce the same state. No grade or reward side effects. |
| 1 | Driftwood pilot above, including the flooded inspection bridge and two fieldwork sites | Pilot exit test, independent learning review and unfamiliar-player evaluation |
| 2 | Remaining Driftwood stories, F06–F12, both remaining bosses and the court register | All four doors pass independently with no carryover |
| 3 | Lattice, 42 lessons in ten districts, optical mechanisms, four stories and bosses | Verify composition order, projections, units and scale |
| 4 | Reef, 53 lessons in eight districts, forecast devices, four stories and bosses | Verify original simulations, held-out samples and uncertainty |
| 5 | Keys, 33 lessons in five districts, water controls, four stories and bosses | Verify causal assumptions, overlap and legitimate unresolved outcomes |
| 6 | Join cross-island threads, hearings, individual epilogues and postgame | All 24 island orders, with and without optional stories, plus delayed transfer tests |

### Engineering boundaries

- Extend `world.js`, `quest-scenes.js`, `sounding.js`, `lesson-instruments.js`, `district-report.js` and `boss-instruments.js` through small scene adapters. Each adapter declares its inputs, permitted moves, validation, feedback, reset and completion event. Preserve the existing story and academic validators.
- Keep world interactions in Canvas with semantic controls in the DOM. Provide keyboard and touch equivalents to every drag, a textual reading for every signal, reduced motion and a precise numeric option. No task depends on colour, audio, reaction speed or pixel-perfect movement.
- Store versioned partial device state per voyage and stable action ID. Migrate existing picks, sounding depth, decisions and completed repairs. Commit effects once, derive visible changes from saved events and retain an undo boundary before permanent choices. Returning players keep unlocked routes and can replay mechanisms without new rewards.
- Reserve physical and projected space for every installation, including its moving parts. Test overlap, pathfinding and interaction reach in each configuration. Preserve the player’s position and camera on close. Dispose of device assets and listeners on exit.

### Release evidence

- Run the full Node suite and `node game/tools/audit-doors.mjs`. Protect the [door counts](door-audit.md), especially Broken Beacon and Saltstone Customs. Check optional missions never create a compulsory route.
- Extend the existing browser checks for world, instruments, quests, doors, guardians, voyages, memory and council. Exercise a failed save, reload mid-action, concurrent writes, all three slots and replay after completion. Benchmark walking at p95 below 34 ms, including after repeated scene changes.
- In the pilot compare unfamiliar players using the original and revised versions. Ask them to find the wreck, explain the conflicting accounts, operate the shutters and return by skiff. Record assistance, navigation errors, frustration, time and unaided explanations. After several days present fresh problems with a different denominator and missing observations. If players can operate the device but cannot explain the reasoning, revise the mapping and repeat the pilot before expanding.
