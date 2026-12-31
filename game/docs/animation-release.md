# The moving register · verification record

[Download the offline gallery (ZIP)](https://github.com/RafailTn/octopi/releases/download/art-review-ca4d5fa/Octopi-Animation-Gallery.zip) · [Browse all 85 identities](https://github.com/RafailTn/octopi/blob/art-review-ca4d5fa/game/docs/animation-gallery/README.md) · [Browse game captures](https://github.com/RafailTn/octopi/tree/art-review-ca4d5fa/game/docs/animation-gallery/scenes) · [Rebuild the artwork and previews](../art/production/README.md) · [Inspect the original briefs](animation-production-list.md)

Extract the archive and open `game/docs/animation-gallery/index.html` in a browser. To rebuild the viewer and character previews from this checkout, run `.pixi/envs/default/bin/python game/tools/export-register.py`. The archive also includes historical captures from the game.

## Current chamber animations

The game plays [16 individual boss sheets](../img/bosses/) at 10 frames per second. Each loop lasts 3.6 seconds. Dialogue and badges retain the [original portraits](../img/night/bosses.png). The Broken Beacon uses eight drawings from the new Gremlin sheet for its shutter reactions.

## Earlier restoration

The previous release used the original sprites and animation rigs. The [first six restorations](https://raw.githubusercontent.com/RafailTn/octopi/art-review-ca4d5fa/game/docs/animation-gallery/scenes/restored-bosses.jpg) were followed by Noise Gremlin, The Outlier, Base Rate Basilisk, Forking Paths Hydra, Commutator Imp, Saddle Wyvern, Divergence Djinn, Overfit Kraken, Mediator Mimic and Collider Golem.

The gallery shows the retired cels on the left and the original idle on the right. All 576 sampled chamber frames matched the archived recordings pixel for pixel. The Beacon used eight poses from the original Noise Gremlin cycle, with the existing shutter, warning and release timing. All eight matched their source frames.

All 16 chamber and puzzle checks passed in both animated and reduced-motion modes. The offline gallery check covered 363 action selections and 19,185 frame positions.

## Original production pass

The production archive covers 32 keepers, 25 guardians, 12 review species and 16 bosses. The 76 additions contributed 1,422 drawings. Including the 172 pilot drawings gives 1,594, of which eight belong to the separate Beacon view. The totals below include the six retired sets.

| Wave | Identities | Drawings | Example from the game |
|---|---:|---:|---|
| Harbour pilot | 9 | 172 | [Beacon](https://raw.githubusercontent.com/RafailTn/octopi/art-review-ca4d5fa/game/docs/animation-gallery/scenes/noise-gremlin-start.jpg) |
| Driftwood | 8 | 156 | [Hydra](https://raw.githubusercontent.com/RafailTn/octopi/art-review-ca4d5fa/game/docs/animation-gallery/scenes/foundations-chamber-3.jpg) |
| Lattice | 25 | 464 | [Astronomer](https://raw.githubusercontent.com/RafailTn/octopi/art-review-ca4d5fa/game/docs/animation-gallery/scenes/maths-keeper-0.webp) |
| Golem Reef | 23 | 428 | [Kraken](https://raw.githubusercontent.com/RafailTn/octopi/art-review-ca4d5fa/game/docs/animation-gallery/scenes/modelling-chamber-3.jpg) |
| Arrowhead Keys | 20 | 374 | [Last gate](https://raw.githubusercontent.com/RafailTn/octopi/art-review-ca4d5fa/game/docs/animation-gallery/scenes/guardian-causal-4-passed.png) |

## What changed during inspection

- **Driftwood.** A district-only lookup never selected the third species. F01–F05 retain the Dice Mite, F06–F08 use the Coin Sprite and F09–F12 now use the Tally Rat. The shared map and speaker lookup changes which illustration and name accompany a due lesson. The scheduler, saved review key and grading are unchanged. The Coin Sprite gained a clearer palm and wrist, stronger coin relief and a curled tail. The Copyist’s ink stays on the page during the greeting.
- **Lattice.** The compass, plated boot, helmet highlights, spiral, prism and shield clusters were revised. Keeper corrections included fingers on the ice plates and the Oracle’s wing roots. The map’s original number plaques and gate badges obscured some eyes and tools. New captures confirmed clearance after the marks moved above the resting box.
- **Reef.** The Toad’s toes gained darker contours. Its stones frame the stationary leap and are omitted during travel. The Eel’s body now crosses over a painted return bend. The Phantom’s collar, Ogre’s elbow, automaton’s cylinder and nested armour received a second pass.
- **Keys.** Removed a short line above the Headsman, restored clearance above the Lancer’s crest, strengthened the Ferret’s cords and corrected the Golem’s forearms and shins. Previous victory messages no longer cover the next sentry. CSS rotations only apply to fallback artwork.
- **Playback.** A reset clears the loaded instrument pose. A quiet control change holds a still until the next event. World and chamber teardown explicitly release their image references. The game loads visible map actors and the current chamber independently of the offline archive.

## Checks performed

| Check | Observed result |
|---|---|
| Node game, engine and content tests | 392 passed before changes and 399 after the new tests |
| Course audit | 140 home lessons, 11 linked appearances, 1,932 source steps, 792 graded questions and 506 widget-bearing steps. Sources, step keys, answers and checks matched. |
| Sheet inspection | All 1,594 drawings distinct within their own sheets. No disconnected alpha groups above the test threshold at 32, 48 and 64 px for world actors or 80, 128 and 192 px for bosses. Ground rows were stable for all guardians and all keepers except the intentionally coiling pilot Eel. |
| Live keeper visits | All 32 homes greeted the traveller and returned to work. Reduced-motion visits held stills. The marked Ray was also checked at three zooms. |
| Live guardians | 25 × four progression states × two modes. Desktop animation and narrow touch reduced motion passed. The test supplies progress fixtures and uses the game’s checkpoint functions. |
| Live review creatures | All 12 showed idle, four alert, eight travel and four settle poses during real approaches. The browser sampled two or three idle poses per species. Touch dismissal left the due records unchanged. |
| Boss chambers | All 16 entrances and puzzles passed in normal and reduced motion. Controls, repeated changes, reset, re-entry, wrong submission, success, mobile and desktop layouts were exercised. Changed drafts also survived a full save and browser reload in all 16 encounters in both modes. |
| Offline viewer | Chromium rendered 508 action selections, including control aliases and atlas sweeps. The deterministic viewer clock traversed 20,960 exposure positions across forward, half, quarter, reverse and reverse-quarter runs. Scrubbing, stepping, playback, filtering and mobile width passed. |
| Other browser regressions | Pilot fallback, scene lessons, checkpoint finals, reversible debrief and world navigation passed. The world test measured 16.7 ms median and p95 walking on this host. |
| Memory | Sixteen desk and journal cycles passed. Across three four-island circuits with room entry and exit, the journal stabilized at 2,073 DOM nodes and 44 listeners. After garbage collection no observed image retained a pilot or production atlas URL. JS heap rose from 7.08 to 7.27 MiB over the last circuit. This measures JavaScript references, not GPU memory. |

## Review limits

Separate agents reviewed the drawings of other artists and reported corrections. Review used contact sheets, silhouettes, canonical engravings and live game captures. The timing sweep was automated. No independent person watched every transition at every speed or performed a blind recognition or comfort test. The browser runs used headless Chromium and disposable saves. They do not establish device-wide performance, a fresh uninterrupted campaign playthrough or human art approval.

The previous column is the archived idle rig with standardized mask colours. It illustrates the previous movement vocabulary, not a simultaneous recording of puzzle input. The original nine already used authored cels before this expansion. The canonical dialogue art remains at its original detail level. No new faces were substituted for speaking tubes.

## Reproduce the checks

Run from the repository root with the project’s Pixi environment. The capture collector expects the output locations shown here.

```sh
node --test --test-isolation=none game/test/*.test.mjs test/engine/*.test.mjs test/content/*.test.mjs
node game/tools/audit-campaign.mjs
PY=.pixi/envs/default/bin/python
"$PY" game/tools/inspect-cels.py
"$PY" game/tools/check-pilot-cels.py
OCTOPI_TEST_SHOTS=/tmp/oct-keepers "$PY" game/tools/check-keeper-cels.py
OCTOPI_TEST_SHOTS=/tmp/oct-guards "$PY" game/tools/check-guardian-cels.py
OCTOPI_TEST_SHOTS=/tmp/oct-mobs "$PY" game/tools/check-creature-cels.py
OCTOPI_TEST_SHOTS=/tmp/oct-quiet "$PY" game/tools/check-doors.py
OCTOPI_ANIMATED_DOORS=1 OCTOPI_TEST_SHOTS=/tmp/oct-animated "$PY" game/tools/check-doors.py
OCTOPI_TEST_SHOTS=/tmp/oct-register "$PY" game/tools/check-register-gallery.py
"$PY" game/tools/collect-animation-shots.py
"$PY" game/tools/check-memory.py
"$PY" game/tools/check-cel-memory.py
for check in scene finals pilot-debrief world
do
  OCTOPI_TEST_SHOTS="/tmp/oct-$check" "$PY" "game/tools/check-$check.py"
done
```
