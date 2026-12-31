# Driftwood pilot · The blank line in the harbour register

Implemented for F01–F05, the Strand guardian, the Broken Beacon and the Net Loft. The [original pilot map](https://raw.githubusercontent.com/RafailTn/octopi/art-review-ca4d5fa/game/docs/sea/pilot-map.png) shows the starting point for this design. Unfamiliar-player observation and delayed transfer testing are still outstanding.

## Where to play

**Journal → Investigations → Harbour register** opens the same folio as the Passenger’s rubbing and the Strand’s customs stones. Select a recovered source to put it on the page. Open **Compare the evidence** to see how discoveries fit together. Each completed pilot lesson also has a reversible demonstration after recall and under **Revisit the keepers’ instruments**. The first watch’s selected simulation is session-only. An old save without that reel retains its historical watch.

**At the Heron’s desk** becomes available when the first two Driftwood bosses and the Strand guardian are complete, in either order. The optional pencil note can be revised. Older voyages reconstruct the page silently from the existing record. The saved source selection, opened desk and pencil note live under `game.quests.harbour`. The two-commission inspection exhibit remains separate.

Use `game/test/pilot-evidence.test.mjs` to exercise 5,376 combinations of lesson, boss, guardian and local story states. `game/test/pilot-witnesses.test.mjs` covers the residents. The browser checks `check-pilot-debrief.py`, `check-scene.py`, `check-quests.py`, `check-doors.py` and `check-finals.py` exercise the results, story paths, late testimony and both orders of the guardian and the Loft.

## The question the player carries

**If everyone came home, why does Fen still set a second cup?**

Give the player one page to follow. On arrival, the Passenger unfolds a rubbing of the harbour register. Someone has written “All home” beneath a column headed “Returns”. The adjoining column is water-damaged. A hooked brass staple has left two holes in the paper. The Passenger asks who was allowed to write in that book.

The page, annotation and staple link the two investigations. The Archive, missing vessels, two leaves, distress call and Black Manifest already exist. Keep the annotation unsigned. Let forgery, a lost record and faithful copying of an incomplete source remain plausible explanations. By the pilot’s end the player can challenge “All home” without knowing who wrote it, who rang the bell or what ultimately happened to Fen’s brother. Reserve the fate of the missing archive for Wrecklight Keep.

## One page, several ways in

Use the existing Journal investigation and the Strand inspection register as two views of the same page. Pin a small copy beside the relevant instruments. No new inventory or mandatory trip back to the harbour.

- **Seen** holds physical observations with their location and source. **Heard** holds attributed testimony, including contradictions. **Still open** holds a question and one reachable lead. Label simulated data **Practice**. Never file a simulation as a historical observation.
- At most one short reaction follows an activity. Show it after the existing results and recall flow. Keep the rest on the page or in the next conversation. Let the player dismiss, reread and travel using existing controls.
- A discovery may change an earlier entry. Retain the original wording beneath the correction. Hide undiscovered titles, silhouettes and counts that would reveal a twist. No compulsory collection checklist.
- Give every connection a visible action. A keeper marks a margin, Fen moves a cup, or the mender hooks a tag onto a line. Each action needs a text equivalent and a still frame.

## Five lessons that change the case

The lesson order below is a suggested route. Preserve the course’s own prerequisites. The new scenes apply a method after the original lesson. They add no graded questions.

| Existing commission | Proposed action and consequence | Who carries it forward |
|---|---|---|
| F01 · Index Ray · The Signalman’s Coin | After the prediction and original fair-coin work, compare a selected practice strip with the harbour watch. Put them on separate reels. The Ray strikes “a long dark run means a flash is due” from the watch instructions. | The Passenger revises “empty sea” to “no hull visible”. At the Beacon the practice reel is available by request. A simulated streak cannot identify a vessel or prove the beacon was faulty. |
| F02 · Seahorse Cartographer · The Manuscripts Marked for Burning | Keep the flagged-page exercise. After recap, swing the same lamp over the harbour rubbing. The surviving heading reads “Returns”. Leave the damaged heading illegible. The Cartographer sets the condemned manuscripts aside for inspection. | The Heron asks whether the clerk counted departures or papers brought home. The Beacon reuses the act of restricting a set. No shutter is preselected. |
| F03 · Heron Archivist · The Guessing Licence | Keep the ten-question exam and its inclusive pass threshold. After recap the Heron sets a successful pilot’s certificate beside the handbook’s endorsement of Orra’s route. Let the player annotate what the pass actually establishes. | If Orra has spoken, quote her account of luck. Otherwise the Heron suggests asking her. Neither the exam model nor one crossing gives the route’s survival probability. Never imply Orra guessed her exam. |
| F04 · Old Turtle · The Unmarked Ruler | Preserve the height distribution in centimetres. After recap use the blades as a reading frame over a salt-blurred tide mark. The Turtle brackets a range where the copyist had pencilled a single height. | At the drying stage, the mender can compare a keel’s dated stamp with the broad tide record. The stamp establishes the date. A compatible range cannot identify a boat. The damaged mark illustrates recording limits, distinct from probability under a continuous density. |
| F05 · Lantern Eel · One Number for the Ledger | Keep the original seven values and GDP transfer. After recall, let the Eel unfold the ledger margin beside the summary. A clerk has preserved an exceptional entry with a small drawing of a hooked fastener. | The Net Loft uses the same rail and separate total and count. When the tag appears, the Eel’s drawing gives a reason to compare it with the spine. An extreme reading may be genuine. |

For a player who finds a related object first, the lesson adds a retrospective note to the existing observation. For example, after a Beacon victory F02 asks which shutters the clue left eligible. It never reruns the fight or awards a second fragment.

## How the stories meet the bosses

### Lantern Point · The Knocking Below and the Broken Beacon

1. Preserve Pip → Fen → Passenger → well → Fen. Pip’s shell makes the rhythm personal. The Passenger’s memory of the same shell on an earlier crossing starts a separate question about the traveller. Do not unlock the later handwriting scene early.
2. Keep the pier comparison, pump, bridge, sounding line and untimed striker. Inspect the rubbing beside the register. A plate reads “Fenner, deckhand”. The hatch moves with the waves. Neither tells us who sent the distress call.
3. Preserve the decision to give Fen the name or demonstrate the hatch. Show the rubbing by his second place setting for the first choice, the shell resting on the table for the second. His letter records the choice. Neither is scored.
4. Keep the sixteen outcomes, original clue, adjustable shutters, preview and validator. After victory, separate the steady beam from the answering offshore bell on the written strip. The salt-black spine carries the same hooked staple as the opening page. This connects the records physically without identifying the caller.
5. If the boss fell first, Fen directs the player to Pip, or to the next unfinished action if they already have the shell. If the wreck came first, he compares the hatch with the new bell. If the rubbing was delivered, let him read the name by the restored light. Update on whichever event happens second.

**Example exchange after both discoveries**

> Fen turns the shell against his palm. “That’s the hatch. Listen when the wave goes out.”
>
> The knocking stops. A bell sounds beyond the reef.
>
> “Leave the other cup.”

Use the written cue even with audio off. The scene leaves room for hope without declaring a rescue.

### The Strand and the Flats · The Impossible Voyage and the Net Loft

1. Meet Orra on the Flats and follow her chart to the Net Mender’s Shed on the Strand. The handbook prints one account twice. Hold the page to the lamp, link the matching seal, pin Orra’s original and keels 17 and 23, then steer the model. The successful crossing opens the two-way skiff route between the drying stage and the lighthouse.
2. Put the pins on the Journal page as three documented vessels. Avoid claiming these are every vessel that sailed. The Net Mender knows which timbers came up in the net. Orra knows what she saw on her own deck.
3. Keep the Loft’s original five readings and replacement rule. Make the harbour master’s test-load order visible beside the rig. After victory, turn over the recovered catalogue tag to reveal the index of missing keels. Align the fastener with the Beacon spine. The two fragments belong to the same volume.
4. If the chart is complete, let the player line up the numbered keels with entries in the index. If the Loft came first, leave the entries unidentified until the mender supplies the stamps. Either order produces one Journal comparison. The index establishes omissions. It cannot give survival odds.
5. Let the mender distinguish a broken hook from a genuine heavy catch after the battle. Orra can amend the handbook’s recommendation after her own quest. Preserve her independent Thimble testimony.

### The guardian and the pilot’s closing scene

The guardian remains independent of the boss sequence. After two district commissions, retain the 80% checkpoint and the final matching-colours urn riddle. Only a recorded pass releases the Heron’s comparison of the two leaves. Keep the optional two-record inspection exhibit separate from this gate.

| Evidence available | What the Heron can show |
|---|---|
| Guardian first | Two leaves share a watermark and hand. A historical distress log lists a craft absent from both. The newly restored bell remains undiscovered. |
| Both bosses first | The spine and index fit. The player can inspect them but has no guardian finding about the handwriting. |
| Guardian and both bosses, in either order | Offer a brief, skippable desk scene in the Journal and at the Strand. Place the distress log beside the two leaves and the index. Ask “Which vessels could this book have missed?” |
| Optional testimony arrives later | Add Fen’s account or Orra’s chart to the desk without repeating the scene. The next visit can reveal the new comparison. |

The desk is ungraded. Let the player endorse, question or defer the “All home” annotation and revise it later. The Heron adds **“Returns received. Departures still to be checked.”** The next lead points to Saltstone Customs if still pending, otherwise use the current campaign lead. The Manifest remains at two of four pieces after the pilot bosses. Never reset later progress or present the full island resolution early.

## Teaching and progression safeguards

- Follow the [authoring guide](../../docs/AUTHORING.md), [teaching research](../../docs/research/teaching-practice.md) and [district source checks](district-review.md). Retain prediction before revelation, guided exploration, formal mapping, worked example and self-explanation, faded practice, transfer, then free recall before summary. Preserve feedback and spaced review.
- Keep F01–F05 as introductory Foundations material. Review each new claim against the original lesson and its sources. Preserve all datasets, units, seeds, assumptions, calculations, widget states and grading. Keep the standalone study application unchanged.
- During prediction, graded practice, transfer, recall, checkpoints and reviews, suppress answer-bearing annotations, automatic selections and companion commentary. Keep existing assistance rules. A corrected response may advance the story without becoming an independent first attempt.
- Keep the two-coin demonstration and small worked mean example available to players arriving by field riddles. Preserve first-victory rules. Each boss needs two distinct local visits plus either two completed local commissions or its solve quota, 10 for the Beacon and 15 for the Loft. The Loft follows the Beacon. No optional evidence is required.
- Fieldwork remains ungraded. Tide-pool tallies support F01. Compare the stage and by-lot nets as an optional preview of F06. Neither can stand in for testimony about a particular wreck.

## Implementation order

| Wave | Work and ownership | Exit check |
|---|---|---|
| 0 · Evidence rules | Lead defines a pure Driftwood evidence function over existing lesson completion, saved quest actions, guardian pass, boss position and heard dialogue. Narrative specifies what each witness can know. Learning reviewer checks each inference. | Snapshot all combinations of five lesson flags, three boss positions, guardian pass, both quest paths and both Fen choices. Reject spoilers and impossible claims. |
| 1 · Harbour to Beacon | Gameplay builds the shared register view and practice reel. Narrative writes the Passenger, Pip and Fen variants. Art adds the rubbing, cup states and staple. Learning reviewer verifies F01–F02. | Play the shell story before and after the fight, and skip it entirely. Reload at the well and after victory. |
| 2 · Strand to Loft | Reuse the register for F03–F05, chart, tag and guardian comparison. Add the reversible closing scene. | Reach the Loft without residents. Check both chart orders, guardian first and last, and a late F05 completion. |
| 3 · Independent review | QA checks saves, keyboard, touch, reduced motion and performance. Learning reviewer compares original and adapted results. Test with unfamiliar players before expanding. | No grading, review, reward or unlock differences. Verify walking p95 below 34 ms and collect the learning evidence below. |

### Implementation boundaries

Derive facts from existing records in `game/runtime/progress.js`, `game/lib/quests.js` and `game/lib/concordance.js`. Add a small game-only module for the connections. Reuse `sea-book.js`, `quest-scenes.js`, `remnants.js`, `district-report.js` and the existing victory view. Keep the current sources of truth for door access and grading.

Store only the new annotations, seen scene IDs and revisable desk choice per voyage. Use stable IDs rather than searching prose. Compute missed connections on load for older saves. Offer them silently in the Journal and avoid replaying a chain of pop-ups. Repeated boss laps, reading a page, replaying a puzzle and reloading a save must never pay rewards again.

### How to judge the result

Compare the existing and revised pilots with unfamiliar players. Observe the first place each player hesitates, which lead they follow, and whether they can find the other path without assistance. Ask them to reconstruct the mystery from memory and distinguish what Fen heard, what the plate proves and what the register leaves unknown. Ask who supplied each claim.

Several days later, use fresh examples without maritime cues. Ask players to choose a conditional denominator, interpret a lucky pass, distinguish interval area from density, and explain how an unusual value changes a summary. Compare unaided explanations and hints used. If a player remembers the mechanism but cannot transfer the reasoning, revisit the explanation before adding more story.
