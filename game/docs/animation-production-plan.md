# Hand-authored animation production plan

**Status — campaign implemented, player review outstanding.** The nine [pilot characters](../art/pilot/README.md) and 76 [subsequent characters](../art/production/README.md) have 1,594 drawings. See the [verification record](animation-release.md), [gallery ZIP](https://github.com/RafailTn/octopi/releases/download/art-review-ca4d5fa/Octopi-Animation-Gallery.zip) and [roster](animation-production-list.md). The following is the original production brief and allocation.

## What counts as a finished drawing

Draw the silhouette, anatomy, folds, occluded surfaces and prop contacts for each pose. A turn must expose a newly drawn side of the head. A lifted hand must uncover the painted chest beneath it. The weight of an object should be apparent before any highlight appears. Reuse unchanged scenery and held cels. Count a drawing once even if it is exposed for several ticks or used in several clips. Palette swaps, mirrors, transforms and exported samples of the old rigs count as zero new drawings.

Keep the existing illustrations and portraits as model references. Preserve the violet outlines, high-left moonlight and restrained amber reflections. Keep lamps, mist, spray and incidental glints separate from anatomy. Review a flat silhouette pass with all effects switched off. Rework any action that becomes unreadable.

## 1 · Pilot production order

1. **Build one complete example.** Start with F01's Index Ray. Draw a rest, raised wing, page contact, page crossing over the fin, and settled page. Paint the underside exposed by the lift. Pack the roughs, trigger them at the actual desk, and compare the loop at map size before cleaning the remaining drawings. Confirm a remote desk never plays the Ray.
2. **Prove the other three roles.** Take the Dice Mite, Strand guardian and Outlier from rough key poses to a playable movement, challenge and instrument response respectively. The Outlier is the early stress test for a hand crossing a torso and a loaded prop changing hands. Test interrupted playback before painting more.
3. **Finish the harbour cast.** Complete all five keepers, the Mite, the guardian and the two bosses. Integrate both Noise Gremlin views. Draw in-betweens after the major poses read clearly. Check every clip in its playable context.
4. **Hold a pilot review.** Compare old and new captures at identical camera scale and speed. Review every frame forward, backward and in motion. Fix the source drawings, re-export and replay. No production on other islands until the pilot gate below is met.

### Pilot shot list

| Character | Authored performance | Trigger and specific review |
|---|---|---|
| F01 · Index Ray | Flatten against the ledger, curl a fin beneath a leaf, lift it across the body and let the paper fall a beat later. | At work, then turn towards the traveller. Check fin underside, page order, spine and desk. |
| F02 · Seahorse Cartographer | Uncoil the neck, brace the chart with the tail, trace a coast, hesitate and look up. | Approach interrupts tracing at the next safe pose. Keep the chart corners planted. |
| F03 · Heron Archivist | Draw the neck into an S, dip the beak, lift the folio and glance sideways before closing it. | On return to the desk, acknowledge the recovered record if already unlocked. Never reveal the missing entry early. |
| F04 · Old Turtle | Sink behind the shell rim, catch a slipping quill, blink awake and set it back down. | The nib stays in the fingers. Paint the newly exposed face and the desk behind the wrist. |
| F05 · Lantern Eel | Coil around the manuscript, raise the jaw into profile, let the lure swing past and settle. | The lure must hang from the head throughout. Keep the document legible. |
| Dice Mite | Test the ground with two forelegs, raise the die, scuttle in alternating contacts and tuck the legs on arrival. | Drive steps from actual distance. Stop cleanly for a review, dismissal or reroute. Do not animate a lesson answer on the die. |
| Strand guardian · Chance | Shift weight before lifting the balance, let one pan overshoot, steady it and turn aside on passage. | Distinguish waiting, ready, checkpoint passed with final pending, and cleared. The final alone authorises the passage pose. |
| Broken Beacon · Noise Gremlin | Cup one pointed ear, tap back an uneven rhythm, bare the teeth on a warning and cover both ears on release. | Chamber sprite plus a separate illustrated insert for the open Beacon. Test every shutter, rapid changes, warning and release. Preserve shutter hit areas and current board state. |
| Net Loft · The Outlier | Brace the feet, transfer weight across the torso, close the hand around the hook, then release the tension into the shoulder. | Distinguish lifting a weight from moving the replacement dial. Test reversals mid-pull. Keep rope, hand and hook together. |

The pilot's existing first five lessons all select the Dice Mite. Beacon Watch, Net Survey and Catch Ledger are speaking tubes. Keep them as equipment. Coin Sprite and Tally Rat enter the next production wave.

### Drawing budget

These are initial estimates of unique finished drawings, not a deadline or a requirement to pad a clip. Re-estimate from the four representative characters after recording drawing, cleanup, integration and correction time separately.

| Role | Proposed allocation per character | Each | Pilot | Full cast |
|---|---|---:|---:|---:|
| Keeper | 4 breathing or listening, 6 occupational action, 4 greeting or acknowledgement | 14 | 70 | 448 |
| Guardian | 4 waiting, 6 challenge, 4 reconsideration, 4 passage | 18 | 18 | 450 |
| Review creature | 4 idle, 8 locomotion, 4 alert, 4 settle or retreat | 20 | 20 | 240 |
| Boss | 6 idle, 4 anticipation, 8 mechanism response, 4 warning, 6 resolution | 28 | 56 | 448 |
| Beacon close-up | 2 watch, 2 tracking, 2 warning, 2 release inserts | 8 | 8 | 8 |
| **Total** | | | **172** | **1,594** |

Allow extra drawings for asymmetric changes of direction, multiple heads or controls that cannot share a reaction convincingly. Eight locomotion drawings are one cycle, not eight directions. First prove the Mite's movement along both axes. Reuse a mirrored view only where anatomy, markings and light permit it. Charge any new directional views separately.

## 2 · Production pipeline and runtime

- **Source and export.** Store editable layer files and a timing sheet per identity. Export lossless transparent PNG atlases with a manifest. Start with 64 px engraved character cells and 128 px boss cells, matching today's working surfaces. Provide extra transparent margins for extended poses, a stable foot pivot and an unchanging world scale. Keep the Beacon insert at illustration resolution. Pack only the changed area of the close-up. Never crop an extended hand to fit a nominal cell.
- **Manifest.** Use the exact key in `lib/identities.js`. Record clip, source rectangle, pivot, duration in milliseconds, contact frame, attachment points, interrupt points, exit pose and reduced-motion still. Give every drawing an ID. Validate against the roster, dimensions, positive durations, clip references and required control mappings. Generate a contact sheet with frame IDs, foot guides, tool anchors and silhouettes.
- **Playback.** Add a small Canvas 2D clip player. Start around 8–12 drawings per second during ordinary movement with longer holds between actions. Use brief faster exposures only where needed. Advance from elapsed game time, freeze while the owning scene is paused and never advance the simulation from animation events. Never crossfade two opaque poses into a double limb.
- **World.** Resolve the identity once from the home keeper, guardian or review creature in `lib/world.js`. Replace the moving creature's current static fallback when `o.from` is set. Use movement distance to place contact frames. Preserve collision, positions, paths, prompts, guardian state colours and map markers. Synchronise greeting or return poses with visible transitions. Keep existing static dialogue portraits. No wait for animation before a player can act.
- **Bosses.** Route the current control index, direction and reaction signals from `lib/puzzle-board.js` and `lib/chamber.js` to authored clips. Give each control a deliberate response, sharing clips only when the anatomy and intent match. Repeated drag updates should move towards the latest target without restarting anticipation. Prioritise release over warning, then manipulation, then idle. Re-enter the actual state on reopening. The Beacon hides the chamber sprite during its puzzle, so integrate the replacement creature layer into `lib/beacon.js` and provide a clean background beneath its former outline. Preserve the shared draw list for both renderers.
- **Learning and saves.** Before submission, respond to the physical action alone. Never indicate correctness, an answer, a preferred choice or an unearned outcome. Read existing graded results and quest flags. Preserve review anonymity where used. No new saved animation state, grading changes, required visits or companion effects.
- **Loading.** Load the current island's world atlases and the active boss only. Release unused textures on transitions. Keep the reviewed existing animation fallback for unfinished identities and failed asset loads. Never draw both versions at once. Reduced motion uses a single readable still per state with existing labels and prompts. Retire the old per-character rig only after its replacement passes the pilot checks.

## 3 · Acceptance and rollout

**Pilot gate**

- An art reviewer compares the neutral pose and extremes against the portrait, silhouette and canonical colours. Inspect each frame on contrasting backgrounds, then at normal zoom. Check elbows, grips, feet, occlusion order, one-pixel remnants, equipment, shadows, loop seams and unintentional flicker.
- Add a browser check that verifies the authored clip path actually renders. Force a missing atlas to check fallback. Exercise mid-action interrupts, rapid alternation, pause, reload, replay, keyboard, touch and reduced motion. Check the sixteen Beacon shutters and both Net Loft controls, including reset, warning and release. Replay both orders of the guardian and Net Loft.
- Keep the existing rig checks while the fallback exists. Add per-clip tests for pivots, foot contacts, timestamps, safe interruptions and bounded assets. Do not apply a continuous-deformation threshold blindly to hand-drawn impact poses. Inspect exceptional frame changes against the approved timing sheet.
- Run the full automated suite and the live scene, door, final, pilot debrief and world checks. Compare the same walking route with the fallback and new art. Maintain walking p95 below 34 ms, target 60 FPS desktop and at least 30 FPS on constrained settings. Verify repeated island and chamber changes do not accumulate decoded textures.
- Give unfamiliar players the pilot without explaining the actions. Ask what the Ray handled, when the Mite noticed them, whether the guardian has actually granted passage and what changed when the Outlier took the load. Record confusing actions, visual hints about correct answers and discomfort. Repeat after revisions. Keep this human check distinct from automated coverage.

**Rollout after acceptance**

| Wave | Keepers | Guardians | Bosses | Creatures | Characters | Drawings | Main challenge |
|---|---:|---:|---:|---:|---:|---:|---|
| 1 · Pilot | 5 | 1 | 2 | 1 | 9 | 172 | Hands, contact, movement and the separate Beacon view |
| 2 · Remaining Driftwood | 3 | 1 | 2 | 2 | 8 | 156 | Copyist tentacles, Basilisk strike and three independent Hydra necks |
| 3 · The Lattice | 8 | 10 | 4 | 3 | 25 | 464 | Rigid geometry, metal pivots, translucent bodies and wing folds |
| 4 · Golem Reef | 8 | 8 | 4 | 3 | 23 | 428 | Flexible bodies, recoil, coils, delayed fronds and particles |
| 5 · Arrowhead Keys | 8 | 5 | 4 | 3 | 20 | 374 | Mechanical stops, chains, interlocking jaws and marionette strings |
| **Total** | **32** | **25** | **16** | **12** | **85** | **1,594** | |

**Driftwood routing resolved.** The shared map and dialogue lookup now selects Dice Mite for F01–F05, Coin Sprite for F06–F08 and Tally Rat for F09–F12. The review entry is still keyed by the original lesson and question.

**Team and handoff.** The lead owns the manifest, renderer, performance and integration. Run three parallel art assignments for keeper actions, guardian and creature movement, and boss choreography. Start from the same model sheets and review the first key poses together. Rotate a reviewer who did not author each clip into independent QA before accepting a wave. Keep a per-identity record of rough approval, final art, integration, comparison capture and reviewer sign-off. After wave 5, replay the full campaign and shorter route, all control reactions and postgame revisits, then publish the final comparison gallery and asset inventory.
