# Animation review across the four islands

For the current atlas pass, see the [campaign review record](animation-release.md). The notes below describe the earlier rigs that still serve as fallbacks.

Three independent reviewers covered the keepers, bosses and review creatures. The lead reviewed the guardians and integrated the shared rendering changes. We compared individual poses before and after the changes, including held poses and reversals. The tables record what to look for on the next visual pass. They include both bug fixes and artistic adjustments.

## What went wrong

The engraved sprite renderer received joint rotations but dropped the authored movement distances. A wing could rotate while its tip stayed pinned to the frame. Fixed screen coordinates also let lights, eyes and tool marks drift away from their owners. The renderer now receives both movements, samples transparent space beyond the image and maps attachment points through the same deformation as the underlying drawing.

Bosses used moving cutouts on a source image with no hidden artwork behind the limbs. This could leave pieces of a fist, wing or jaw behind. The revised renderer blends joint influences across one continuous drawing and passes puzzle reactions through the same joints. It retains the existing illustrations and cannot reveal fully painted reverse views or previously hidden surfaces.

## References and checks

We used [Animation Mentor’s staging and overlap tutorial](https://www.animationmentor.com/blog/tutorial-12-principles-of-animation/) to plan anticipation, staggered movements and settling poses. [Spine’s guide to weighting](https://en.esotericsoftware.com/spine-weights) informed the way neighbouring joints share parts of the drawing. The renderer remains Canvas 2D. Studies of [rat whisking](https://pubmed.ncbi.nlm.nih.gov/22231841/) and [hawkmoth flight](https://pubmed.ncbi.nlm.nih.gov/22116752/) provided movement references for the Tally Rat and Prior Moth.

Run the following from the repository root with the project environment and Chromium installed.

```sh
node --test --test-isolation=none game/test/idle.test.mjs
.pixi/envs/default/bin/python game/tools/check-idles.py
.pixi/envs/default/bin/python game/tools/check-doors.py
```

The browser test compares posed engravings with a zero-travel control, checks loop boundaries and fixed scenery, samples boss deformation at opposing joint extremes and checks both directions of each non-Beacon control. The door test exercises the actual chambers. On a visual pass, pause during a reversal and follow an outline from the moving tip back to the shoulder. Check the same motion at map size before accepting it. These tests cannot judge whether a gesture reads clearly to a player.

## Commission keepers

| Island | Character | Action | Detail reviewed or corrected |
|---|---|---|---|
| Driftwood | Heron Archivist | Dip the beak into the folio | Pair the beak dip with a later wing shift. |
| Driftwood | Hermit Crab | Pinch and drag a scrap | Move the shell after the claw grips. |
| Driftwood | Old Turtle | Wake over the inkpot | Keep the desk fixed as the quill answers the head. |
| Driftwood | Cuttlefish Copyist | Write three strokes | Line up three ink strokes with the quill. |
| Driftwood | Lantern Eel | Lure a passing light | Carry the light on the lure. |
| Driftwood | Seahorse Cartographer | Trace a coastline | Keep the chart legible during the tracing gesture. |
| Driftwood | Barnacled Librarian | Reel in a loose tentacle | Reel in the tentacle without lifting the book. |
| Driftwood | Index Ray | Fan the pages | Separate fin timing from the fixed volume. |
| Lattice | Hollow Astronomer | Sight a rising star | Follow the lens with the glint and plant the tripod. |
| Lattice | Many-Eyed Sphere | Roll the watching eyes | Track pupils across the moving globe. |
| Lattice | Glacier Sentinel | Lock the ice plates | Lock the two arms in sequence. |
| Lattice | Blind Surveyor | Listen for the echo | Keep the blindfold with the head as the robe follows. |
| Lattice | Bishop of the Crescent | Bend in benediction | Bow independently of the staff. |
| Lattice | Porcelain Oracle | Fold the porcelain wings | Stagger the closing feathers. |
| Lattice | Prism Wraith | Refract and drift | Keep the orbiting shards with the refracting body. |
| Lattice | Keeper of the Last Cube | Offer the last cube | Raise the cube with the supporting hand. |
| Reef | Antlered Witness | Beckon from the antlers | Delay the antler response to the beckoning arm. |
| Reef | Spore Widow | Shake spores loose | Release spores in staggered paths. |
| Reef | Specimen Keeper | Inspect a specimen | Hold the specimen light on the jar. |
| Reef | Hollow Elder | Bend against the current | Let the branches trail the trunk. |
| Reef | Eyed Moth | Flash the eyespots | Keep the eyespots attached through the wing fold. |
| Reef | Pitcher Bloom | Snap the pitcher shut | Separate the jaw motion and soften the snap. |
| Reef | Masked Naturalist | Sample the air | Align the sampling tool with the hand. |
| Reef | Fen Lantern | Swing the fen light | Keep the lamp on its swinging support. |
| Keys | Brass Engineer | Tighten a seized nut | Move the gleam with the wrench. |
| Keys | Walking Clock | Wind the escapement | Connect the moving pendulum to the spindle. |
| Keys | Iron Raven | Ruffle the iron pinions | Ease the fast wing reversal. |
| Keys | Pendulum Headsman | Test the axe weight | Keep the axe edge with the lifted shaft. |
| Keys | Stringless Puppet | Reach for a severed string | Follow the reach with the severed thread. |
| Keys | Cinder Smith | Heft a smouldering hammer | Emit sparks from the moving hammer. |
| Keys | Broken Lancer | Buckle against the lance | Plant the lance during the slump. |
| Keys | Last Watchmaker | Set the minute wheel | Keep the dial with the turning wrist. |

## District guardians

| Island | District | Action | Detail reviewed or corrected |
|---|---|---|---|
| Driftwood | Chance | Weigh the two pans | Rock the pans opposite the cloak and place the highlights on the pans. |
| Driftwood | Sampling and testing | Sift by lantern light | Lift the lantern while the other arm shakes the sieve. Release grains from its rim. |
| Lattice | Linear algebra | Sight down the lance | Lean the visor and counterturn the shoulder around a planted lance. |
| Lattice | Analytic geometry | Check the angle against the compass | Keep the compass legs planted and track the moving triangle tip. |
| Lattice | Matrix decompositions | Separate the blocks | Offset the two halves and illuminate the seam in sequence. |
| Lattice | Vector calculus | Bank into a spiral | Keep the wing tips in frame and spiral air across the bank. |
| Lattice | Probability | Draw from the urn | Release individual beads from the extended hand. |
| Lattice | Continuous optimisation | Brace for a slip | Bend the knee behind the upper body and kick ice off the boot. |
| Lattice | Models meet data | Read the shield ledger | Align the lamp and ledger marks with their separate joints. |
| Lattice | Principal component analysis | Track the prism beam | Sweep the light from the visor while the cloak trails. |
| Lattice | Gaussian mixtures | Consult the outer heads | Turn the outer heads at different times and attach the eye glints. |
| Lattice | Support vector machines | Push the clusters apart | Link each flash to the moving cluster. |
| Reef | Bayesian updating | Compare lamp and book | Read the page by the raised lamp. |
| Reef | Linear models | Follow the slope | Hold the diagonal rod still while the head and shoulder follow it. |
| Reef | Many variables and DAGs | Plant the branching shield | Brace the shield and trace the branching pattern. |
| Reef | Overfitting and interactions | Prune the overgrown vine | Keep the pruning blade distinct from the forked stem as it turns. |
| Reef | Markov chain Monte Carlo | Pull a trailing link | Pull the chain in two stages and light successive links. |
| Reef | Generalised linear models | Crank the brass cylinder | Keep the spark on the end of the crank. |
| Reef | Multilevel models | Settle the armour tiers | Settle the armour in tiers around the planted pole. |
| Reef | Beyond the standard model | Unfurl a torn chart | Move the chart separately from the sextant. |
| Keys | The ladder of causation | Lower a lamp down the rungs | Lower the lamp in three steps and hold the ladder in place. |
| Keys | Graphs | Turn the engraved disc | Counterturn the head as the disc rolls. |
| Keys | From graph to estimate | Try the gate key | Turn the key in front of the fixed gate. |
| Keys | Estimators | Aim and recoil | Separate aim, shot and recoil, then soften the bow reversal. |
| Keys | Causal discovery | Sweep the horizon | Keep the flash at the telescope lens as the free arm trails. |

## Bosses

| Island | Character | Action | Detail reviewed or corrected |
|---|---|---|---|
| Driftwood | Noise Gremlin | Prick one ear and echo three knocks | Check the raised palm against the rim of the ear and each tapping claw against the floor. |
| Driftwood | The Outlier | Count the stones and sigh | Move the gripping hand and head without cutting across the shoulder. |
| Driftwood | Base Rate Basilisk | Rear and strike | Preserve the neck contour and put the forked tongue at the mouth. |
| Driftwood | Forking Paths Hydra | Argue in three voices | Blend all three moving necks into the body. |
| Lattice | Commutator Imp | Balance the floating cubes | Keep the cubes with the hand movements. |
| Lattice | Singular Shade | Claw at a vanishing line | Keep the trailing ribbon continuous. |
| Lattice | Saddle Wyvern | Beat against the saddle | Keep the moving wing clear of the tail. |
| Lattice | Dimension Leviathan | Sound the depths | Blend the jaw into the coil. |
| Reef | Flat Prior Phantom | Gather the shroud | Keep the veil and wrists continuous. |
| Reef | Overdispersion Ogre | Throw alternating punches | Blend both fists into the arms and remove a five-pixel line from the neighbouring atlas cell. |
| Reef | Divergence Djinn | Summon a split flame | Keep claws, sash and smoke aligned. |
| Reef | Overfit Kraken | Snare and release | Keep the tentacles attached through the pull. |
| Keys | The Confounder | Walk the marionettes | Carry the strings and puppets with their respective hands. |
| Keys | Mediator Mimic | Bite twice and yawn | Remove the rectangular patch across the mouth and preserve the teeth. |
| Keys | Collider Golem | Flinch at converging arrows | Blend the head into the chest and bring both fists into the recoil. |
| Keys | Simpson's Chimera | Quarrel over the prey | Give the goat, serpent and lion separate responses. |

## Review creatures

| Island | Character | Action | Detail reviewed or corrected |
|---|---|---|---|
| Driftwood | Dice Mite | Rock the die and probe the sand | Carry the pip flash with the shell. |
| Driftwood | Coin Sprite | Flick a coin between wingbeats | Give the tossed coin a spinning rim and keep the wings inside the cell. |
| Driftwood | Tally Rat | Whisk twice and flick the tail | Hold the tally still and attach whiskers to the snout. |
| Lattice | Vector Wasp | Buzz and curl the sting | Release the pinned wing tip and track the sting. |
| Lattice | Gradient Slug | Send a ripple along the foot | Move the travelling ripple along the foot. |
| Lattice | Matrix Crab | Wave one pincer and answer with the other | Move the glints with the two pincers. |
| Reef | Prior Moth | Fold the wings and shed scales | Fold the wing tips inward before releasing scales. |
| Reef | Markov Toad | Brace for the landing | Protect the two stones, compress before launch and let the hind legs settle late. |
| Reef | Residual Eel | Tighten the coils and exhale | Keep the snout inside the cell while the coil trails. |
| Keys | Arrow Lizard | Point the tail and taste the air | Free the arrow-shaped tail tip and attach the tongue to the mouth. |
| Keys | Knot Ferret | Nose the ground and wind the knot | Wind the tail and settle dust near the nose. |
| Keys | Twin Newt | Look both ways in turn | Keep the two turning heads in frame and track the eyes. |
