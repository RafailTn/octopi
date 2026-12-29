# The moving register

[Open the offline gallery](../../docs/animation-gallery/index.html) as a local file. It embeds the actual PNGs, the canonical portrait references and the archived rigs. The game never requests the gallery. Use the role and island menus to narrow the list, choose an action or a named puzzle fitting, then step or scrub the exposures. Selecting a drawing on the contact sheet switches to atlas order. The gallery repeats terminal poses for inspection. Live encounters hold or return according to the scene state.

## Rebuild

Run from the repository root with Node 22 or later. These drawing programs do not load the old deformation rigs to produce any new pose. The [keeper notes](keepers.md) explain how the stationary engraving is retained. The boss exporters read the dialogue plate for fixed detail. The other sources paint the full silhouettes on the native grid. A shared ink module writes lossless PNGs.

```sh
mkdir -p game/img/production
for island in driftwood lattice reef keys
do
  node "game/art/production/keepers-$island.mjs"
  node "game/art/production/bosses-$island.mjs"
done
node game/art/production/guardians.mjs
node game/art/production/creatures.mjs
node game/art/production/travelling-party.mjs
.pixi/envs/default/bin/python game/tools/inspect-cels.py
.pixi/envs/default/bin/python game/tools/export-register.py
.pixi/envs/default/bin/python game/tools/check-register-gallery.py
```

The [night plate check](travelling-party.mjs) verifies the two travellers, six companion details, the postman’s trailing threads and Fern’s visor. Run it with `--write` to reapply those pixels after replacing the source plates. The [resident motion](../../lib/resident-motion.js) keeps the original colours through a turn. Calibrate each moving hand and its hidden clothing on the [96-pixel grid](../../lib/idle-parts.js). The [idle check](../../tools/check-idles.py) inspects the body without glints, mist or falling drops, then checks the normal composite at map size.

The [Operator drawing source](operator.mjs) uses a browser canvas. Pass the decoded original `dialogue/operator.webp` and `night/remnants.png` images to `operatorPlates`. Save the returned field canvas as `night/operator-empty.png` and encode the portrait canvas as lossless `dialogue/operator-empty.webp`. The [story check](../../tools/check-operator.py) covers both choices, the first victory and a reload.

[The pilot](../pilot/README.md) has its own exporters. The shared [manifest and player](../../lib/pilot-cels.js) keep the original nine entries available as `pilotCels`. Map and chamber lookups use `campaignCels`. The identity key with slashes changed to hyphens names each new PNG. The world fits the original engraving’s resting box at the foot anchor. Never refit a moving frame. The chamber keeps the entire 128 px cell on its dais.

| Role | Sheet | Zero-based drawings |
|---|---|---|
| Keeper | 7 × 2 | 0–3 rest, 4–9 work, 10–13 greeting. Resume goes back through the turn. |
| Guardian | 6 × 3 | 0–3 waiting, 4–9 ready, 10–13 final pending, 14–17 passage |
| Creature | 5 × 4 | 0–3 idle, 4–11 distance cycle, 12–15 alert, 16–19 settle |
| Boss | 7 × 4 | 0–5 idle, 6–9 notice, 10–13 and 14–17 instrument responses, 18–21 warning, 22–27 release |

The signed [detents](../../lib/chamber-motion.js) select a response and its direction. A third mechanism uses the anticipation group on the Hydra and Golem. The Outlier retains its original hook and dial mapping. The Beacon has a separate eight-drawing insert. No answer or score enters the clip player. Reduced motion selects a single drawing for each state.

## Comparisons

For bosses marked `originalRig` in the [manifest](../../lib/pilot-cels.js), the chamber uses the [original sprite sheet](../../img/night/bosses.png) and the [interactive rig](../../lib/boss-motion.js). The later atlases remain available for the left panel of the gallery. The right panel replays the original 36-tick idle. Run [check-idles.py](../../tools/check-idles.py) to compare those ticks with the game canvas.

The [archived baseline](../originals) contains 36 exposures per legacy idle, captured before the new atlases were connected. [capture-originals.py](../../tools/capture-originals.py) overwrites that baseline, so use it only when deliberately recording a new reference. It runs the legacy renderer in Chromium with a standard violet tint for three-mask art. For the nine pilot identities this is the earlier rig, not a reconstruction of the pre-expansion pilot build. Dialogue art in the gallery uses the registry source with a neutral tint for masks. The game retains its contextual colours.

The [exporter](../../tools/export-register.py) accepts `--island maths --out /tmp/lattice` for a single island. Each GIF compares the old idle with an atlas-order sweep in one cycle. Use the HTML viewer for authored timing. Each corresponding PNG shows numbered drawings over dark ground and silhouettes over light ground. Rebuild the viewer after changing art, controls or timings.

## Motion references

[Slynyrd’s motion cycles](https://www.slynyrd.com/blog/2020/1/23/pixelblog-25-motion-cycles) informed wing extremes and folded profiles. Animation Mentor’s [quadruped tutorial](https://www.animationmentor.com/blog/tutorial-how-to-animate-a-quadruped-walk-cycle/) informed opposing contacts and the ankle break. Its [overlap demonstration](https://www.animationmentor.com/blog/tutorial-animate-overlap-and-follow-through/) informed the timing of trailing tails, cloth, mechanisms and secondary limbs.
