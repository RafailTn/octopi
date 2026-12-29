# The harbour register · animation sources

The editable drawings are JavaScript. Pose rows set anatomical landmarks on a native pixel grid. The drawing functions fill contours, shade material, and layer far limbs, body, props and near limbs. Edit a pose there and export the lossless atlas. Keep fixed elements such as the Outlier’s feet, hips, ear and mane registered to the existing painting. The boss exporter uses the original gold Gremlin from the first atlas cell for both chamber and tower poses. The tower is an empty background so no earlier silhouette can show through.

Run from the repository root with Node 22 or later.

```sh
node game/art/pilot/index-ray.mjs
node game/art/pilot/keepers.mjs
node game/art/pilot/gate.mjs
node game/art/pilot/bosses.mjs
```

| Source | Output in [pilot](../../img/pilot) | Layout per sheet |
|---|---|---|
| index-ray, keepers | index-ray, seahorse, heron, turtle, eel | 7 × 2 at 64 px |
| gate | chance, dice-mite | 6 × 3 and 5 × 4 at 64 px |
| bosses | noise-gremlin, outlier | 7 × 4 at 128 px |
| beacon-head | beacon-head | 4 × 2 at 128 px |

[Playback](../../lib/pilot-cels.js) uses zero-based drawing numbers in reading order. Keep the whole cell registered to its original anchor. The map and chamber own their clocks. The Beacon uses [its own eye positions](../../lib/beacon.js) in the shared draw list. Update those when changing the close-up. The original rigs remain available while sheets load and if an image fails.

```sh
node --test --test-isolation=none game/test/pilot-cels.test.mjs
.pixi/envs/default/bin/python game/tools/check-pilot-cels.py
.pixi/envs/default/bin/python game/tools/check-doors.py
OCTOPI_ANIMATED_DOORS=1 .pixi/envs/default/bin/python game/tools/check-doors.py
```

The browser check counts distinct decoded drawings within each sheet and observes the canvases actually drawn to the map. It also checks for detached pixel clusters at 32, 48 and 64 px for the map cast and 128 px for bosses. This catches missing connections but cannot judge whether a limb follows the correct joint. Review the Beacon insert against the tower to check claw placement on the paving beside the door. The door runs exercise the two puzzle views. Inspect hand contacts, silhouettes and cloth edges at native scale and enlarged when changing drawings. Human recognition and comfort checks remain part of the [pilot review](../../docs/animation-production-plan.md).
