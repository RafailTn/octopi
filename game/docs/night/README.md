# The Forgotten Observatory

The comparison images show the previous build on the left and the night build on the right. Both use a temporary browser profile at 1280 × 900.

- [First landing](01-landing.jpg)
- [Harbour square](02-harbour.jpg)
- [Keeper dialogue](06-talk.jpg)
- [All four islands](islands.jpg)

## Drawing conventions

The camera follows the existing tile coordinates. Draw standing sprites from a slightly elevated viewpoint with their feet on the bottom centre of the cell. Keep a dark outline around lit details, reserve gold for warm light and cyan for active instruments, and check silhouettes against both snow and foliage.

Each terrain quadrant spans six tiles on each axis. Sample in world coordinates so that textures align at chunk boundaries. The harbour horizon sits behind transparent sea tiles at north-facing docks. The southern dock looks out to open water.

To verify a change, set `OCTOPI_TEST_SHOTS` to a temporary directory and run the browser checks in the game README. Check the first landing, a dense grove, a keeper conversation, the phone layout, and reduced motion. The world check walks every island to its last guardian.

## Island keepers

[All 32 keepers](keeper-engraving.jpg) appear in four rows in island order. Driftwood Isle uses the original engravings from `img/scenery/`. The Lattice, Golem Reef and Arrowhead Keys use `img/keepers/<island>-<cell>.png`, indexed in roster order in `lib/keepers.js`.

A shelf uses the cast of the island where you visit it. Opening a lesson from the Atlas uses its home cast. A linked lesson still shares its progress, review schedule and battle rewards with the original. Assignment favours less frequent keepers and avoids repeating the last three in course order. Changing the order of lessons can change the assignment.

## Portraits and movement

[Each island’s dialogue](keeper-dialogues.jpg) uses the same three-layer engraving as the map, following the [Flat Prior Phantom](phantom-dialogue.jpg). Keepers, guardians, roaming monsters and bosses use the same 64-pixel map rendering. The full-size dialogue masks keep the hatching visible.

The [side walk preview](walk.gif) and [pose sheet](side-steps.png) document the earlier animation. Both travellers now walk at 4.4 tiles per second in every direction. The [gatehouse](gate.jpg) spans the existing barrier, and the [snowy harbour](maths-harbour.jpg) shows the clearance around the lodge.
