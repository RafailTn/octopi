# The keeper drawings

The five original keepers still use [the pilot sources](../pilot/README.md).
The remaining 27 sheets contain 378 drawings. Rebuild them from the repository root with Node 22 or later.

```sh
node game/art/production/keepers-driftwood.mjs
node game/art/production/keepers-lattice.mjs
node game/art/production/keepers-reef.mjs
node game/art/production/keepers-keys.mjs
OCTOPI_TEST_SHOTS=/tmp/oct-keepers .pixi/envs/default/bin/python game/tools/check-keeper-cels.py
```

[The ink module](keepers-ink.mjs) looks up each keeper's canonical three-layer drawing in the identity registry. It composites the engraving at 64 px for stationary surfaces and held details. Each island's source specifies which surfaces to keep, which to cover, and how to draw the exposed areas and moving parts. A `ridge` takes triples of x, y and local radius along a contour. A `print` takes a predicate on the source pixels. When editing a mask, check that the old contour is gone at the opposite extreme of the movement.

Each numbered keeper has 14 landmark rows in atlas order. Frames 0–3 establish the rest and preparation. Frames 4–9 perform the task, with frame 9 as the end of the contact. Frames 10–13 turn towards the traveller. The return revisits 12, 11, 10 and 0. [The player](../../lib/pilot-cels.js) holds the exposure times and completes an interrupted stroke before greeting. The map can open dialogue during that sequence.

The browser check uses an isolated save and visits each of the 32 homes. It checks the drawings actually sent to the world canvas during greeting, return and work, then opens a reduced-motion context to check the held poses. It captures the map with the traveller one diagonal tile from the keeper. The screenshots complement the full sheets and silhouettes. They show how the game layers the plaque, scenery and traveller around the keeper.

For the feather arcs, see [Slynyrd's motion cycle studies](https://www.slynyrd.com/blog/2020/1/23/pixelblog-25-motion-cycles). The raven's outer pinions lag behind its wrist, while the oracle closes its wings over successive ranks of feathers. Check the moth's second pair separately at the narrowest fold.
