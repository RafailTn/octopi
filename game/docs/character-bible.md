# The Sounder's register

Use the canonical roster in game/lib/identities.js. A person keeps one key for the life of a save. Character art changes must leave the order of the resident sheet and the underlying course IDs intact. Consult the complete comparison sheet before drawing.

## Writing a return visit

Give each resident a reason to be here. A job, a friendship, a private joke or an unanswered question can carry a scene. Let the Net Mender worry about Sidney and the Hermit put the kettle on. Save a lesson discussion for a player who asks for it.

Open with a personal consequence and offer a live lead when one exists. Put memories, field notes and comparisons behind questions the player can choose. A topic offered on screen has yet to be heard. Add the reply to the Journal only when the player reads it. Retire instructions when the work is done, even if the player visited the boss and the witness in an unexpected order.

Keep the speaker’s knowledge local. A model can show what would happen under its assumptions. An institutional record can establish what was entered. A resident may remember something else. Preserve those distinctions in the hearing and on the first morning.

## Engraving and movement

Use a near-black violet contour, desaturated local midtone, cool moonlight high on the left and a small amber reflection from below. Keep brass hard edged, wet stone broken into horizontal planes, cloth matte and wood grain directional. Reserve the hottest value for a hand, eye or tool that matters. Ink shadows anchor feet. Residents fit 96 px cells. Keep the centre of mass between the ankles and the working hand clear of the face. Inspect at walking size and in conversation. Use unfiltered integer pixel edges for distant sprites.

On Driftwood use tar, indigo linen, eroded stone and amber glass. On the Lattice expose the white edge of ice against brass and slate. Reef bodies may be fired or grown, with light beneath the glaze. Arrowhead has salt-bleached linen, iron bloom and black court wool.

## Identity review

Compare the naked facial anatomy and black silhouettes separately. Hide the hat, coat, palette and tool. Reject two identical eye sockets, jaws and mouth lines even with different costumes. Match the brow, profile, resting gaze, shoulder angle and hand use across both scales. Give each fictional performance an anticipation, working gesture and rest. Historical portraits stay still. The register links the source art and existing rig. Directional traveller frames use the stride sheet. A desk is a remote commission, never a second person.

- Fen's weighted lower lids and long white beard incline towards the lamp. Pip's upturned nose and small pointed jaw tilt towards the shell. Orra has a long angular cheek and rigid shoulder. The Net Mender's upper lip lifts beneath a low brow as her hands stitch. The Passenger has a wide brow and a dense dark beard.
- The brothers inherit a high nasal bridge. The first carries a square bearded jaw and knotted brow, the second a blade-like chin and lowered lids, the third a rounded cheek and upturned moustache. Compare them together when changing any one.
- Pearl is spherical porcelain with paired round lenses and shell-like ears. Fern must read as an ancient garden engine, a flattened wedge of verdigris with one deep-set horizontal amber optical slit, a divided root jaw and heavy asymmetrical shoulders. Fern's fronds must never be its only distinction.
- A field post speaks by acoustic tube. Its brass mouthpiece, seal and local name identify the station. No borrowed keeper face should appear there.

A different filename or a different image hash alone cannot establish recognition. Require a blind matching session with unfamiliar players before art sign-off.

Open the [portrait and silhouette sheet](https://raw.githubusercontent.com/RafailTn/octopi/art-review-ca4d5fa/game/docs/sea/cast-review.jpg) alongside the [head studies](https://raw.githubusercontent.com/RafailTn/octopi/art-review-ca4d5fa/game/docs/sea/heads-review.jpg) or visit `/octopi/game/tools/register.html` on the game server. The head crops retain parts of some hats. Mask those cues during a recognition test.

## Keeper recognition after the island review

| Keeper | Face and silhouette | What moves |
| --- | --- | --- |
| Barnacled Librarian | One stern lid beneath a spiralling, barnacle-covered shell. The Hermit Crab alone carries the stack of scrolls on jointed legs. | A short bow over the bound volume, one arm curled around a key. |
| Many-Eyed Sphere | Uneven slit pupils in an orbital shell. The Prism Wraith keeps its single central eye. | The entire brass mechanism turns. |
| Bishop of the Crescent | Hollow cheek, projecting nose and dark craters on a crescent profile. | The head inclines within its ring. |
| Keeper of the Last Cube | Angular glacier jaw, slab nose and a broken crown of crystals. The Hollow Astronomer retains the empty hood. | The upturned hand lifts the last cube. |
| Masked Naturalist | A trilobite plate, three bright apertures and curled mandibles distinguish the Naturalist from the long-beaked Specimen Keeper. | The fungus stalk tilts above the ledger. |
| Fen Lantern | A fan of spines behind a deep-sea eye, a long lower jaw and a lantern suspended from the lure. | The lantern swings beside the jaw. |

The [six replacement plates](https://raw.githubusercontent.com/RafailTn/octopi/art-review-ca4d5fa/game/docs/sea/keeper-plates.jpg) use the same three engraved layers in the dialogue and the field. The encounter badges and challenge panels use the same frame as the corresponding chamber. The Noise Gremlin uses the original gold, pointed-ear portrait in cell zero. It cups one ear and taps the stone with its free claw.

Run `game/tools/check-register.py` with the project's Python environment to regenerate the two sheets. The check compares the rendered portrait, head crop, sprite and silhouette for every entry, including cells packed into the same file. Each portrait has an optical centre and crop diameter in the 128-pixel coordinate system. Inspect the grayscale eye and jaw details first, then compare the bodies and silhouettes. The pixel check only detects blank or identical images. A player recognition test remains necessary.
