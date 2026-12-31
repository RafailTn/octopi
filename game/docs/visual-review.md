# Four-island visual review

[Individual animation review and rendering checks](animation-review.md)

The approved image sets the scale of a person beside masonry, the direction of moonlight, and the contrast between a warm lamp and a dark sea. The world still uses the walking camera and 32-pixel terrain grid. The larger compositions belong to conversations and chambers.

[Four harbour conversations](https://raw.githubusercontent.com/RafailTn/octopi/art-review-ca4d5fa/game/docs/sea/harbour-views.jpg) · [Four walking views](https://raw.githubusercontent.com/RafailTn/octopi/art-review-ca4d5fa/game/docs/sea/landscapes.jpg) · [Six redesigned keepers](https://raw.githubusercontent.com/RafailTn/octopi/art-review-ca4d5fa/game/docs/sea/keeper-plates.jpg) · [Cast and silhouettes](https://raw.githubusercontent.com/RafailTn/octopi/art-review-ca4d5fa/game/docs/sea/cast-review.jpg) · [Head studies](https://raw.githubusercontent.com/RafailTn/octopi/art-review-ca4d5fa/game/docs/sea/heads-review.jpg)

## Environment

| Island | At sea | On foot |
| --- | --- | --- |
| Driftwood | The original Observatory on a pine ridge | Worn planks, iron pins, bent sea oats, wet stone and a frayed sand edge |
| The Lattice | A brass instrument above ice cliffs | Broken patches of snow beside the paving, pale frost on seed heads and cold haze |
| Golem Reef | Towers below a luminous canopy | Teal mist, moss in the joints and small groups of bell caps of varying brightness |
| Arrowhead Keys | A chained lock and a distant infirmary | Rust-coloured silt, bleached stalks and a warm haze |

The three new distant landscapes were generated with the existing Observatory as a style reference and packed as separate 660 × 220 indexed images. Each island loads its own view. The Keys jetty faces south. Its approach is seen from the ferry, while the walking camera faces inland. Sea glints stop below the skyline.

## Structure placement

[All 35 island landmarks](https://raw.githubusercontent.com/RafailTn/octopi/art-review-ca4d5fa/game/docs/sea/island-landmarks.jpg) · [12 restored sites with separate displays](https://raw.githubusercontent.com/RafailTn/octopi/art-review-ca4d5fa/game/docs/sea/restored-landmarks.jpg) · [16 boss entrances](https://raw.githubusercontent.com/RafailTn/octopi/art-review-ca4d5fa/game/docs/sea/boss-entrances.jpg)

The [GDC level design roundtable](https://www.gamedeveloper.com/design/gdc-2018-level-design-workshop-an-expert-roundtable-q-a) discusses how players use distinctive landmarks to recognise places and navigate between districts. [The Level Design Book](https://book.leveldesignbook.com/process/blockout/massing/composition) describes how contrast and spacing establish a focal point. [Epic’s procedural generation reference](https://dev.epicgames.com/documentation/en-us/unreal-engine/procedural-content-generation-framework-node-reference-in-unreal-engine) describes checking bounds and removing intersecting placements in priority order.

On these islands, each plaza has one principal silhouette. The Forecast Kiln shows its grate and both brick piers. The stone face belongs to the Hollow Casting. A landmark can carry a fitted detail such as the shaft’s plumb line. Desks, shelves and other freestanding rewards have a separate space beside the structure, reserved even before the quest ends. Selecting a display takes the player to its landmark.

At every zoom, check that the painted base touches its shadow. The [structure renderer](../lib/grounding.js) measures the solid pixels of each finished sprite once and anchors its lowest support to the ground. Tripod legs can leave separate marks. Mounted lights, open doorways and plaques follow the artwork. Shelves and other freestanding displays keep their own feet on the paving. The [rendering tests](../test/grounding.test.mjs) check these offsets, and the [terrain tests](../test/terrain-support.test.mjs) check dry ground and the ends of each gate.

Compare the [camp and observatory close-ups](https://raw.githubusercontent.com/RafailTn/octopi/art-review-ca4d5fa/game/docs/sea/camp-observatory.jpg). The shadow follows the tent hem and the snow under both wings, including where the ground recedes behind the front step. Check that the pegs sit in the soil and that the bottom tread meets the snow. The harbour lodges use the same narrow shading along their painted edges.

The [before and after comparison](https://raw.githubusercontent.com/RafailTn/octopi/art-review-ca4d5fa/game/docs/sea/structure-shadows.jpg) shows the kiln, scales, loom and a boss entrance. Look for a narrow line beneath the masonry and clear paving between the loom’s feet. Gateposts, mooring posts and restored displays also cast separate marks at each support. Character shadows remain oval.

The [placement checks](../test/structure-placement.test.mjs) cover both the artwork drawn inside a single canvas and the space each object occupies on screen. Check the full height of roofs, lamps and foreground vegetation at their largest size. Keep ponds off foundations and leave enough room for both wings of a boss entrance. At ridge crossings, lower the rocks beside a gate while keeping their tiles impassable. The [world tests](../test/world.test.mjs) check that open approaches still work and closed gates still separate districts.

## Trees, rocks and shorelines

The [before and after views](https://raw.githubusercontent.com/RafailTn/octopi/art-review-ca4d5fa/game/docs/sea/scenery-review.jpg) show the same locations on Driftwood, Lattice, Golem Reef and Arrowhead. Look for sand between the coastal boulders, snow beneath the spruce, space between the mushroom tree and the ridge, and clean silhouettes around the palms.

The [shadow close-ups](https://raw.githubusercontent.com/RafailTn/octopi/art-review-ca4d5fa/game/docs/sea/scenery-shadows.png) show the spruce and one clump of encounter grass from each island. Check that the snow stays clear under the low branches and that the dark line stops at the stem ends. In a slow load, the engraved trees and crags should stand at the same ground positions as the finished sprites. The [scenery tests](../test/scenery-ground.test.mjs) cover the stem shapes and the terrain layer.

The [scenery layout](../lib/scenery-layout.js) fits neighbouring sprites once per island visit. The painted base, shadow and drawing order share the same position. The [layout checks](../test/scenery-layout.test.mjs) compare every pair of scenery footprints, check walking lanes and resident workstations, and sample the painted shoreline under the roots. The [mooring checks](../test/shore-scenery.test.mjs) cover the four ferries and the restored skiff.

## People and movement

Use the [character bible](character-bible.md) and [animation review](animation-review.md) together. The chamber and its dialogue share the same boss artwork except for the Beacon's skull close-up. The register pairs each head with the exploration image and silhouette. A matching file or a different pixel hash cannot establish that a player will recognise a person. Keep unfamiliar-player recognition testing open.

## Reproducing the review

Run these checks at the repository root with the project's Chromium environment available. The scripts use temporary saves. The landscape check records 35 room centres, four jetties and four welcome conversations at two sizes. Its room captures hide temporary hints and banners. For a live movement check, the world script also walks the routes, changes zoom, checks touch and reduced motion and times the camera.

```sh
export OCTOPI_TEST_SHOTS=/tmp/octopi-art-check
.pixi/envs/default/bin/python game/tools/check-landscapes.py
.pixi/envs/default/bin/python game/tools/check-world.py
.pixi/envs/default/bin/python game/tools/check-idles.py
.pixi/envs/default/bin/python game/tools/check-doors.py
OCTOPI_ANIMATED_DOORS=1 .pixi/envs/default/bin/python game/tools/check-doors.py
```

When changing the shoreline, compare the tips of the jetties against the waterline. When changing a lamp, walk both sides of the post and check its lit state. When adjusting a road material, inspect the ends of the road as well as straight segments. A bright rim along the full perimeter makes the path look raised.
