# Letters and unfinished business

Every island has four local stories, one for each boss territory. Four longer threads connect the campaign. All 48 residents appear in the 75 actions. Nobody has to take a side job to finish a commission, earn a door visit, pass a guardian or reach the council.

The optional delivery of Ember’s second thumbprint to the Village Physician is tracked separately from those 75 actions. See [what travels between islands](lore-review.md#what-travels) for all four connections.

## Playing a story

A diamond above a person or landmark marks an action. Three dots mark someone who has time to talk. After the opening exchange, choose an action, ask about a memory or leave. Only the replies you read enter **Voices of the Concordance**. Press **J** and open **Letters and unfinished business** for the next person, district and island. The list under **Places on this island** also contains the landmarks.

Try **The Knocking Below** on Driftwood. Start with Pip at Lantern Point. Take the shell to Fen and the Nameless Passenger, then visit the lighthouse. Listen at the piling, drain the flooded gallery and extend the inspection bridge. Cross to the well. Lower the line with the arrow keys or a touch and follow the sound. Reproduce the knocks at the hatch. Take the rubbing back to Fen. His response after the beacon fight depends on what you discovered. Leaving the well keeps the water level, bridge, ledge, line depth and any partial sequence. You can revise your choice until you select **Tell Fen**. Visit the lighthouse afterward to try the listening tube from shore.

For **The Impossible Voyage**, borrow Captain Orra’s chart, then ask the Net Mender to show you the discarded catch. Visit the drying stage on the Flats. Inspect the records, compare their seals under the lamp and pin one trace per vessel. Use the numbered keels to plot a route. You can change either bearing after grounding the model. The real skiff appears in the channel and you can board from either landmark. Returning players with a completed story can choose **Plot the channel again** without affecting their route.

For **Salt on His Boots**, speak to Sella on the Strand, even before passing the guardian. If you have amended the register with the Heron, she remembers the correction. Take her cloth to the Bottle Merchant at Lantern Point. Turn the loose paper label, then return to the customs stones. Rinse the boots, lift the salt with the cloth and oil the leather. Lay the two impressions together and keep the rubbings for Sella. Your place at the bench survives a return to the title. **Start over** never damages the leather. After the appeal, visit the awning at the stones to examine the boots again. Once you recover the second accession stamp, compare it in the Harbour register with the institutional sample or Sella’s testimony.

The Passenger and the lighthouse both have a written copy of the signal. You can also read it in **Journal → Investigations**. Read the [harbour register](pilot-mystery-plan.md) there, at the Passenger or at the customs stones. Select a source to inspect it. The optional inspection exhibit opens after two district records. The Heron offers a separate comparison once you have both pilot fragments and the first guardian’s finding. Neither a filed finding nor an optional story earns a lesson grade.

Finished stories leave letters in the Journal. Local stories also change a landmark. Four of them open two-way travel from the landmarks at either end.

| Story | Route |
| --- | --- |
| The Impossible Voyage | The Flats and Lantern Point |
| The Moving Mountain | Pass of Falling Stones and Snowblind Traverse |
| A Road Without Footprints | The Testing Beds and Aisle of Wandering Feet |
| The Striped Blanket | House of Two Infirmaries and The Emergency Outlets |

## Beyond Saltstone

Use **Tab** to move between controls, **Enter** or **Space** to operate them and the arrow keys to move a slider. Each slider also has a button to advance by one notch. Reading the live caption gives the same clues as watching the moving parts. Select a piece again to lift it. Leaving a desk saves a partial arrangement, including the moment before the final choice. **Start over** clears that arrangement. Once the account is filed, **Revisit** works on a copy and keeps the original letter.

| Story | At the desk | What changes |
| --- | --- | --- |
| Nine Conclusions | Slide the Widow’s reports over the lamp, then carry the Postman’s dispatch to the well. | Bind the single source or sign the missing name. Look for the slip or pen on the shelf. |
| The Missing Colour | Wind the scratched mount, set its angle and release the shutter. | A ribbon of light crosses the snow. |
| Three Brothers One Memory | Lay the blade, sound, chalk and peel on the same stair. | The three signatures share a notch or stand in separate columns. |
| The Moving Mountain | Drive the three stakes from the same shore reference. | Neris ties the handline across the gap. |
| The Last Window | Fit the uncut chart and the winter rubbing into the dome. | The pane turns above the restored village. |
| The Unfinished | Let Blank offer both marks before firing one. | The hard thumbprint and the soft centre within a fired ring leave different lintels. |
| The Growing Cathedral | Brace the arch with the dry loads, keeping the wide rib clear of the frog tracks. | The hanging sacks and three ribs stay over the nave. |
| A Road Without Footprints | Trace the bare prints beyond the pair of crescents. | Clay tracks lead out of the loop. |
| Tomorrow’s Children | Unroll the perfect summer alongside a page for new observations. | Pearl keeps two beds or reserves a sealed packet. |
| The Bellman’s Trial | Pin the rain, wet mark and bell to the watch rope. | The bell hangs beside the new knotted line. |
| The Minister’s Hands | Carry the mirrored impression through the delivery chain. | A signed receipt stays in the wax box. |
| The Rejected Plans | Compare the admission rule and wet pavement cast across the threshold. | Both desks display the outlet or the outside roll. |
| The Striped Blanket | Match the outward and return stitches for the same case. | A washing line links the two wards and the doctors run a boat. |

Gather the **Thimble** accounts in any order. Pin all four routes to the same date at Driftwood harbour. Lift any one to inspect contradictions. A single layered file or four separate books stay on the rear shelf.

For the **Blue Envelope**, slide the paper wing against the Keeper’s pane and bring the signed receipt back to the Postman. The envelope can arrive before the restored window. The impression remains after either repair order, and neither delivery consumes the Widow’s court slip.

For **A Name That Carries**, open each joint in the nurse’s speaking tube. The written syllables and ripples carry the name even in silence. Call across the harbour and wait for the Golem to answer. Once the Golem accepts, the story and the present-day nameplate both read **Ember**. The map, Journal and first-morning post follow the same choice. The original ferry account keeps the name you knew then.

**The Sounder’s Previous Lives** surfaces after one, two and three resolved island cases, in any island order. A later witness can point back to the earlier one. At the Sluice Works lay three memories against the operator’s key. Two chairs or a key remain beside the works.

At the Observatory, select an exhibit and recommend an action in each of six hearings. Optional witnesses bring their own letters. The council can always reach a decision from the four recovered documents. Either the exhibit or the advice can be revised. No reconstruction proves what would have happened on the missing night.

## Authoring and compatibility

- Add an immutable story ID and named steps in `game/lib/quests.js`. An action's location is a resident ID or the island and room key of a landmark, such as `foundations/x0`. Use a reversible arrangement, evidence selection, or a personal decision with an explicit consequence. Preserve the IDs and option meanings in released saves.
- Add a writer and a letter in `game/lib/quest-scenes.js`, a permanent landmark detail in `game/lib/quest-traces.js`, and the appropriate hearing in `game/lib/council-evidence.js`. Keep essential evidence available to a player who has never spoken to a resident. Each route uses the existing travel and reachability checks.
- Physical instruments in `game/lib/quest-devices.js` use the original action ID. Diagrams in `game/lib/quest-plates.js` consume the recovered draft. Ordered actions keep the existing array format. Layers store the indices currently overlaid, and sliders store the notch. The original validator alone commits an order or branch. No completed action needs to be replayed.
- Story records live in `game.quests.stories`. Completed actions are keyed by story and step. The final choice stores a branch ID. Working arrangements, sounding depth and discovered leads are separate. The first load reads old voice transcripts once for the envelope, name and Thimble accounts. Later changes use event IDs. Dialogue is recorded as each line becomes fully visible.
- `game.quests.council` stores the selected exhibit per hearing. Keep the six existing `game.memories.council` positions and dawn switch compatible. Story activity never calls a grading, battle or reward function.

## Checking changes

Run from the repository root with the project's browser environment available.

```sh
node --test --test-isolation=none game/test/quests.test.mjs game/test/quest-devices.test.mjs game/test/concordance.test.mjs game/test/salt-workbench.test.mjs game/test/resident-exchanges.test.mjs game/test/narrative-revision.test.mjs
.pixi/envs/default/bin/python game/tools/check-quests.py
.pixi/envs/default/bin/python game/tools/check-concordance.py
```

The browser checks use disposable saves. The first exercises each action and route, interruption, a retry and a partly solved mechanism across reload. It checks all 20 letters at the six hearings and Ember’s name in the first-morning post. It repeats Sella’s appeal on a fresh voyage and after the Heron’s amendment, checking the transcript and preserving all lesson records and boss progress. The second runs the hearings without any completed side story and checks rejected evidence, revised advice, a reload, dawn and commissions after the ending. The unit tests cover both personal choices and old transcript migration. These checks do not measure whether players discover the leads without guidance.
