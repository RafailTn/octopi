# Octopi — The Sea of Unwritten Things

Octopi runs as a static browser game or as a local desktop game. Both use the same campaign, lessons, engine, widgets and grading. The original study app has its own saves.

## Play online

[Open Octopi](https://octopi.resoluteberry256.chatgpt.site) in a modern browser with site storage enabled and choose **New Voyage**. Each browser profile gets three slots and automatic backups in IndexedDB. Anyone using the same profile on the same device can open those slots. No account is needed. Clearing site data or closing a private browsing session can erase them.

To move a voyage, choose **Save & Return to Title**, then **Save Files** and **Export Voyage**. Choose the slot to download its JSON file. On the other device or in the desktop game, choose **Save Files** and **Import Voyage**, select that file, choose a slot and confirm. Use an empty slot to keep existing progress. Transfers include the traveller’s discoveries and study record. Settings and lesson notes stay local. The web edition also lets you export your current voyage from the desk, even if a save fails.

## Play locally

The optional [Tauri prototype for Linux](desktop/README.md) runs in a native window and keeps its trial voyages separate. The usual desktop launcher remains available.

```
game/bin/octopi-game                   # open the game in its own window
node game/server.mjs                   # or just start the server (http://127.0.0.1:47412/octopi-game)
```

The app (`bin/octopi-launch`) and the game can run side by side. Game
progress is kept in `~/.local/state/octopi-game/progress.json` (or
`$XDG_STATE_HOME/octopi-game`, or `$OCTOPI_GAME_STATE_DIR`), separate from the
app's `~/.local/state/octopi`. It starts empty. To carry the app's lessons
and reviews across once, with both servers stopped:

```
mkdir -p ~/.local/state/octopi-game
cp ~/.local/state/octopi/progress.json ~/.local/state/octopi-game/
```

See the [four-island continuity review](docs/lore-review.md) for the connections between commissions, witnesses, chambers and the council. Contains spoilers.

The [dialogue and puzzle writing guide](docs/dialogue-and-puzzle-writing.md) compares how other games present choices and gives examples, checks and a short playtest for Octopi.

## How it plays

### Playing the campaign

After the Passenger’s welcome, follow the Index Ray to the first commission or visit Pip at Lantern Point. The two leads are independent. Open **Journal → Investigations → Harbour register** to compare the rubbing with your discoveries. The [register guide](docs/pilot-mystery-plan.md) covers the lesson comparisons, testimony and the Heron’s desk. Look for Captain Orra on the Flats for a second investigation. [Pilot walkthrough and returning saves](docs/side-stories.md) · [Puzzle design and scope](docs/world-puzzle-plan.md)

**Saltstone Customs** continues the mystery after the Net Loft. Meet Sella on the Strand anytime. To reach the next three keepers, pass the Strand guardian and follow the road into the Court of a Hundred Witnesses. At the customs stones, open the inspection register to see how each new record changes your reading of the harbour page. You can also use **Journal → Investigations → Harbour register → Saltstone Customs**. [Learning review](docs/saltstone-learning.md) · [Playtest routes](docs/saltstone-playtest.md)

**Wrecklight Keep** follows Saltstone. Compare the Postman’s slips with the Weather Station strip, then return to the Court’s register. Recover the Hydra’s fragment before challenging the Court guardian for the catalogue entry. The other three islands each have their own record desk. Open a district in **Journal → Investigations** after collecting two records to try its exhibit. [Campaign playthrough](docs/campaign-playthrough.md) · [Lesson comparisons](docs/campaign-learning.md) · [Chamber controls](docs/chamber-optics.md)

After resolving any two islands, open **Journal → Investigations → Across the water**. Unfold a pair of documents to read the original guardian entries side by side. If you have investigated a related local story, expand its title for your latest note. These comparisons are optional and award no grades or ink. See the [campaign plan](docs/campaign-mystery-plan.md) and [regression checks](docs/wave-zero-baseline.md).

Select **New Voyage** to choose a slot and traveller, then read the opening letter. **Begin voyage** saves the new traveller and plays *The Last Ferry*. Watch the 12-second crossing or use **Skip** in the upper right to go straight to the jetty. Clicking or tapping elsewhere leaves the film playing.

**Load Voyage** shows all three slots. **Continue** returns to the most recently saved voyage. Loading or importing a voyage bypasses the opening film. On desktop, the first slot uses the original file. The others use `progress-2.json` and `progress-3.json`. Each has a separate `.bak`. Explicit replacement keeps a `.previous` copy of the old campaign. Keep both windows open if a save fails, then resolve any conflict using the latest disk copy. Settings are local to the browser. Onboarding hints belong to each voyage.

The Nameless Passenger meets you at the Driftwood jetty. Ask about your lantern and the Concordance, then choose **Step ashore**. Each new port has its own welcome. On an existing voyage, use **Recall the crossing** with the harbour resident or read the port account in the Journal under **Investigations**. A welcome grants no testimony, academic credit or visit progress.

**Sound** starts automatically at the title when you open **Octopi Game** from the Omarchy launcher, unless you muted it. The launcher uses a dedicated browser profile, so it starts with default settings the first time and remembers your choices after that. Your saved voyages stay in the same place.

In a regular browser tab, choose **Enable sound** or use a game control if the browser blocks autoplay. The title and Sounder’s Desk each have a mute button. Open **Settings** to adjust music, ambience, sound effects and cinematics. All voyages in the same browser profile share those preferences.

**Study audio** defaults to **Quiet ambience**. This softens the environment and leaves the answer cues audible. **Soft study music** adds a quiet instrumental track. **Silence** also mutes answer and reward sounds while studying. The written feedback and puzzle clues remain available in every mode.

**Escape** opens the Sounder’s Desk during exploration. The map, Journal and settings return to the desk when opened there. On desktop, **Save & Quit** waits for disk confirmation and shows a safe exit screen if the browser blocks closing the tab.

Choose either traveller and visit the four institutions in any order. Read
the letter in the Field Journal with **J**. Each district has keepers and a
guardian. Commissions use game-specific incidents, predictions and outcomes
with the study app’s original setups, widgets, sources and grading.

- **Voices of the Concordance.** Three dots mark an ordinary resident.
  A diamond marks a [side story](docs/side-stories.md). Talking is optional and gives no points, reviews or door credit. Leave with
  Escape or the Leave button. Conversations are kept in the Journal.
- **The Last Forecast.** A first victory over each of the four bosses on
  an island recovers its document. Pass all guardians on that island to
  interpret it. The Journal
  opens the Forgotten Observatory when all four cases are resolved. After
  the council, continue playing and switch between dawn and moonlight there.

See the [extension guide and island comparisons](docs/sea/README.md)
and [campaign checklist](docs/sea/coverage.md).

- **Gate guardians.** Finish every local keeper’s commission and solve one
  field riddle at each speaking tube in the district. When a boss covers
  several districts, the earlier guardians let you reach the remaining keepers.
  Defeat the boss before challenging the last guardian in its territory.
  Each of Driftwood’s two guardians requires both bosses in that district.
  Each district after the first is barred until you score
  80% or more on the checkpoint of the district before it, within the same
  track, and solve its final riddle. Guardians use new examples and figures
  drawn from the subjects you’ve studied. Leaving and resuming keeps your
  questions and first attempts. A fresh attempt after a failed checkpoint
  changes the questions. Choose **Flag** to save a note with the exact
  question and choices from that attempt. You can leave the final riddle and return to it
  without repeating the checkpoint. Previously opened gates stay open.
  Lessons behind an unpassed guardian cannot be opened, even ones
  finished before. However, their questions still come back in
  review. Tracks do not lock each other.
- **Boss rooms.** Each island has four permanent chambers outside the
  harbour. Use **Boss clue** to learn which region to search. Walking within
  three tiles charts a door early. When it opens, a named star and a link
  appear on the map and in **Places on this island**, even if you have yet
  to visit the building. **Mark entrance** pins the door. A closed district
  gate still requires its guardian. Cleared rooms stay charted. Only the current
  boss can be challenged. For a first victory, complete
  every local commission across the territory and answer one riddle correctly
  at each of its speaking tubes. The objectives panel lists missing work.
  Practice at another desk cannot replace a missing commission or tube.
  Each boss also requires visits to two different places in its territory.
  **Boss clue** lists those regions. The map outlines the ones you have visited.
  Talk to keepers or guardians, inspect finds, or visit fieldwork or
  investigation sites. Only visits while that boss is active count. Returning
  to the same place counts once per boss. You can revisit two earlier desks
  after a victory. The objective panel lists commissions that count toward
  the boss door and the next guardian. Borrowed commissions give their district
  a record. They are optional for the local guardian and count toward their
  home island’s boss and guardian.
  For optional rematches, graded lesson riddles, reviews, checkpoints and trials count when solved
  unaided on the first attempt. Self-rated recall schedules review without adding a solve. An unaided investigation also counts. Extra solves
  carry forward. Approach the glowing doorway or use **Enter boss room**
  to return to a charted entrance. Walk up the aisle with the arrow keys or WASD, then press Enter
  or Space to challenge the boss. You can also tap the boss to walk over.
  Choose **Start puzzle** in the dialogue. Each of the 16 bosses has a
  different mechanism. Tap the fittings on the artwork or use the controls
  beside it, then choose **Test mechanism**. A miss gives a hint.
  **Return later** or Escape leaves the settings saved. Talk to that boss
  to resume. Each island has one active puzzle at a time, so you can work
  on a different island while a puzzle is unfinished.
  Walk down the centre aisle to leave,
  or use **Leave room**. You return to your original spot on the island.
  Your first victory over each of the 16 bosses earns 5 ink. Rematches pay
  no ink. Puzzle attempts leave review unchanged.
- **Field riddles.** Ask a local commission keeper for **Field riddles** or
  visit a speaking tube marked **!**. Each keeper has a single home and answers remote requests at correspondence desks. Linked commissions belong to another island.
  A correct answer clears that speaking tube and adds one solve to the riddle counter. Mistakes
  show the solution and leave your total intact. More questions are available
  even after completing all the lessons. After three attempts at one desk or speaking tube,
  answer a field riddle at another in the same territory before returning. Your place in the sequence
  survives a reload. Your first correct answer at each of the seven speaking
  tubes earns 1 ink. Further answers and ordinary desk riddles pay no ink.
  Field riddles leave lesson grades and review dates alone.
- **Study days.** A day away costs nothing. Corrections can earn ink while the learning record keeps independent first attempts separate from help and retries.
- **Summoning.** Press **Esc** and choose **Summoning · Tide Pool**. Each summon costs 10 ink. Your first completed commission tops up a smaller balance to 10. Your first summon brings Jacob Bernoulli, a Rare scientist who can help with Chance. After that, the usual odds are 70% Common, 25% Rare and 5% Legendary. The Tide Pool counts down to a guaranteed Legendary within 30 summons. Each Legendary resets the count.
- **Duplicates.** After a duplicate, the next scientist of that rarity is
  guaranteed to be new if any are missing. Other rarities keep their own
  guarantees. A scientist’s first two duplicates each add one daily hint.
  The fourth copy and later copies refund 3 ink for Common, 5 for Rare or
  7 for Legendary. Check **Scientist upgrades** at the Tide Pool or view
  individual cards at Camp. Summoning stops when all 18 scientists have
  both upgrades. Changing your party and replaying animations stay available.
- **Summon animations.** Choose **Mute** to silence the film or **Skip** (Esc) to go straight to the result. Reduced motion skips automatic playback. In **Camp**, choose **Replay animation** on any scientist you own to watch again for free.
- **The watch book.** Check the label beside the page number. On **Scored** questions, a correct first try without help earns a mark. Predictions, worked examples, planning and recall are **Unscored**. You can try again after a miss.
- **Companion hints.** Open **Camp** to bring up to three scientists with you. On a scored question, finish any planning step. **Ask a companion** glows and shows a star when someone can reply. Choose it or press **A** to open the list for free. Asking spends one of that scientist’s daily hints, even if they only tell a joke. A useful hint marks the answer as assisted. Common scientists highlight the key idea. Rare scientists explain a likely misconception. Legendary scientists also offer **Show me on the slate**, a separate Living Ink example you can reopen for free. Your choices and working stay yours. If you return to an unfinished question, earlier replies reappear after any planning step without using another hint.
- **Trials.** Finished lessons with a problem bank offer extra problems, with
  fresh numbers each time, outside spaced review. A lesson's trial is passed
  when each problem has been right first time on two different days.

The game never changes lesson progress, mastery or the review schedule.
The traveller walks continuously in eight directions at a steady pace. The
camera looks a little ahead and eases into turns. Enter talks to whatever you
face, a click walks there, and every place is also listed under the map.

- **Mobs watch the path.** A mob carrying due riddles stands beside the path
  looking across it. Walk into its line of sight (four tiles, until something
  blocks it) and a "!" goes up; it walks over and asks you to answer its
  riddles. "Not now" lets you go, and that mob does not stop you again until
  the page is reloaded.
- **Reeds.** While riddles are due, stepping into reeds now and then stirs up a
  nameless creature that offers the review session; after one, the reeds stay
  quiet for forty steps. With nothing due they only rustle.

Neither changes the review schedule: they only offer the same review session
the Review button opens.

**Riddles stay on the island.** Talking to a keeper opens their greeting, and
the lesson then plays in a scene over the island: the question on a card, the
keeper below it speaking in their own voice. Explanations are spoken in the
speech box, and right and wrong answers get the keeper's reaction with the
feedback. Mobs run review, guardians run checkpoints, and trials and
investigations work the same way. At the end the keeper says how it went.
Visit a ready guardian or boss, or mark another commission on the map.
Leaving keeps your place. Search
completed lesson summaries in the Journal. Click or tap the dialogue box,
or press Enter or Space, to advance to the next line. Choices appear after
the last line. Clicking the portrait or background keeps your place.
Choose **Leave** to return to the island. Riddles in lessons and checkpoints are set the same
way, by the keeper or the gate guardian, in a small speech box.

## Walking the islands

- **Movement** is continuous, not tile by tile: arrows or W A S D,
  eight directions, sliding along walls and round corners (`lib/motion.js`,
  constants in `MOVE`). A click or tap walks there along a dotted route; hold to
  steer. Enter or a tap talks to whatever is in reach.
- **Camera** leads a little in the direction of travel and eases
  (`lib/camera.js`); − and + change the zoom. With reduced motion the view cuts
  instead of scrolling, and ambient motion is off.
- **Lit doorways** lead to 29 buildings across the islands. You start with 26
  residents indoors and 22 outside. Two optional stories on Golem Reef can
  bring three more residents indoors. You can still use the exhibits at the
  Bell Press, Weather Archive and Casting Library after their hosts move in.
  Try them again after solving the Foundry case. A house marks an entrance and a diamond
  marks an available story action. Tap the house, select the building on the
  map or in **Places on this island**, or walk up and press Enter or Space.
  At the seven shared landmarks, choose **Enter** to go inside or inspect
  the landmark for its outdoor activities, records and shortcuts.
- **New conversations.** A gold speech bubble marks a resident you’ve met
  who has more to say. Look above them or their door, on the map, or for
  **New conversation** in Places. A gold dot marks an unread question.
  The bubble stays until you’ve heard all the available news. After a boss
  victory, a message points you to someone with a new response.
- **Inside**, walk up to the resident or a marked furnishing and press Enter
  or Space. You can also tap the person, the furnishing or the buttons below
  the room. Walk out through the bottom doorway, press Escape or choose
  **Leave building**. Reloading puts you back outside with your story progress.
- **The islands** are two-dimensional: a harbour, one room per district and a
  few side places, laid out by hand on a coarse grid (`lib/islands.js`) and
  filled in from the lesson list (`lib/worldgen.js`), so a new lesson gets a
  keeper without editing a map. Roads loop; shortcuts into a district are
  barred by the same guardian as its main gate.
- **Climates.** Shore pines and sea thrift grow along Driftwood Isle’s windy
  beaches. Snow gathers on the rowans and junipers of The Lattice. Golem
  Reef’s showers feed tree ferns and luminous fungi. Agaves and prickly
  pears grow among the palms of Arrowhead Keys. Each island has its own
  night palette and harbour building. Weather respects reduced motion.
- **The traveller** can be male or female. Choose on first arrival or change at camp. Your traveller carries a lantern. The octopus lives inside it. The first scientist in your party floats beside you as a spirit on the islands, inside buildings and in boss chambers. Stop for a moment to see each scientist's own expressions and gestures. Reduced motion keeps the spirit in a still pose as it follows you. Each completed lesson lights a pane at
  the harbour lodge. Completed fieldwork gives the telescope a blue glow.
  The game derives these changes from the same save as the lessons.
- **Map and journal.** M opens a map that fills in as you walk and travels to
  charted places and marked destinations. J opens the field journal: sourced historical notes
  found off the roads, fieldwork, case leads, drawings, voices, a bestiary and the Scholar’s Index.
- **Fieldwork** (`lib/fieldwork/`): six optional experiments standing on the
  islands, each in the order predict, run, observe, explain, then one question
  from memory and, once the related lesson is done, one that applies the idea
  elsewhere. Visiting a fieldwork site counts for exploration.
  The experiment itself gives no ink or points.
- **Quiet exploration** in Settings lets you walk past mobs and reeds. **Guidance** toggles the
  pointer to your suggested destination. Your own pin stays until you arrive,
  choose a different one or select **Unpin**. Everything can still be reached without walking,
  from the list of places under the island.
- The journal is saved in `game.journal`. Dialogue and council progress live in `game.memories`. Boss visits are saved separately for each island in `game.battle.foes`.

The research behind this is in `docs/exploration-research.md`.

## Production references
- [Animated chamber bosses](img/bosses/) · Each of the 16 rooms loads its own 36-frame sheet. The original [dialogue portraits](img/night/bosses.png) also appear on encounter badges.
- [Offline animation gallery (ZIP)](https://github.com/RafailTn/octopi/releases/download/art-review-ca4d5fa/Octopi-Animation-Gallery.zip), [editable drawing sources](art/production/README.md) and [campaign checks](docs/animation-release.md)
- [Campaign playtest findings and coverage](docs/campaign-playtest.md)
- [Four-island visual review](docs/visual-review.md), [harbour conversations](https://raw.githubusercontent.com/RafailTn/octopi/art-review-ca4d5fa/game/docs/sea/harbour-views.jpg) and [walking views](https://raw.githubusercontent.com/RafailTn/octopi/art-review-ca4d5fa/game/docs/sea/landscapes.jpg)
- [World puzzle implementation plan](docs/world-puzzle-plan.md)
- [Title screen](https://raw.githubusercontent.com/RafailTn/octopi/art-review-ca4d5fa/game/docs/sea/title.png), [first arrival](https://raw.githubusercontent.com/RafailTn/octopi/art-review-ca4d5fa/game/docs/sea/arrival.png), [harbour](https://raw.githubusercontent.com/RafailTn/octopi/art-review-ca4d5fa/game/docs/sea/harbour.png), [Lantern Point wreck](https://raw.githubusercontent.com/RafailTn/octopi/art-review-ca4d5fa/game/docs/sea/lantern-point.png) and [Broken Beacon](https://raw.githubusercontent.com/RafailTn/octopi/art-review-ca4d5fa/game/docs/sea/beacon.jpg)

- [Character bible](docs/character-bible.md), [comparison sheet](https://raw.githubusercontent.com/RafailTn/octopi/art-review-ca4d5fa/game/docs/sea/cast-review.jpg) and [head details](https://raw.githubusercontent.com/RafailTn/octopi/art-review-ca4d5fa/game/docs/sea/heads-review.jpg)
- [Canvas and PixiJS comparison](docs/beacon-rendering.md). Open the game with `?slot=1&perf#/world` for the walking frame meter.
- [Teaching review of all 151 lesson appearances and puzzle checks](docs/teaching-review.md)
- [District exhibits and source checks](docs/district-review.md)
- [Local riddle supply for all 16 boss rooms](docs/door-audit.md)

## What is here

| Path | What |
|---|---|
| `index.html`, `main.js`, `game.css` | the page and its shell (the game's copy of `app/main.js`) |
| `runtime/progress.js`, `runtime/player.js` | the game's copies of the app's progress store and lesson player, with the game hooks |
| `lib/` | the game rules (pure modules: battle, gacha, companions, hints, gates, problems, story, types) and the world (`worldgen.js`, `world.js`, `ui.js`) |
| `lib/audio-manifest.js`, `media/audio/` | MP3 components, island scores, creature cues and the ten room loops shared across 29 interiors. The Outlier uses only the common chamber sounds. |
| `lib/audio.js`, `lib/audio-mixer.js` | Game events, scheduled voices, environment changes, playback and cinematic handoff. The audition mixes and original masters stay outside the game. |
| `lib/night.js`, `img/night/` | Night palettes, 32-pixel terrain tiles, local sprite sheets, moonlit horizon and lantern light. Most sheets have four columns. The plant sheet has six columns and one row per island. Keep artwork aligned to the bottom of each cell and leave transparent gutters. |
| `lib/engrave.js` | Water glints and fallback scenery while pixel art loads |
| `lib/flora.js`, `lib/scenery-layout.js`, `img/night/flora.png` | Six plants per island join the original trees and giant fungus. Each species has a fixed size. Mature trees get the clearest plots first, leaving room for shrubs and flowers. Shore and inland habitats favour different species. Branches fade where they cover the traveller. |
| `lib/motion.js`, `lib/camera.js` | movement and camera, pure and tested |
| `lib/islands.js`, `lib/props.js`, `lib/ambient.js`, `lib/mapview.js` | island layouts and themes, code-drawn landmarks, leaves and gulls, the map overlay |
| `lib/buildings.js`, `lib/interior.js`, `lib/interior-art.js`, `lib/indoor-quests.js` | entrances, residents, walkable rooms, furniture, story actions and their saved outcomes |
| `lib/discoveries.js`, `lib/fieldwork/` | the finds with their sources, and the fieldwork models and views |
| `lib/profile.js`, `lib/walker.js` | Side walk cycle, plus a fallback traveller while the sprite sheet loads |
| `lib/follower.js`, `lib/spirit*.js`, `img/night/spirits.png`, `img/night/spirit-turns.webp` | The lead scientist follows the traveller's heading while moving and turns toward them at rest. Three-quarter poses use three 418 px cells per row in `AVATARS` order. The second sheet pairs three left profiles with three rear views per row in 288 px cells. Profiles and three-quarter poses mirror together with their props. Tail pivots, head outlines and gestures use 418 px coordinates. |
| `lib/keepers.js`, `img/keepers/` | Local keeper assignments and engravings shared between dialogue and the map. The original eight are in `img/scenery/`. |
| `lib/cast.js` | the cast: each keeper, guardian, mob, creature and monster with a personality, a verbal habit, a typing pace and pauses, and their lines |
| `lib/speakers.js` | who is speaking (name, picture, voice), shared by the world and the lesson flows |
| `lib/vn.js` | visual-novel dialogs on the island and the speech box for the riddle line above a step |
| `lib/scenery.js` | engraved sprites for the island: the eight keepers, the landmarks, trees, crags and reeds; each falls back to its code shape until its picture loads |
| `lib/bestiary.js` | gate guardians (one per district) and wandering mobs (three per island) |
| `img/` | pictures in an engraving style: portraits, monsters, guardians, mobs, scenery and the mascot's poses (the app keeps its own mascot). Three masks each (silhouette, body, highlights), tinted with the theme, 384 px, alpha in eight levels to keep them small. Made with `codex exec` and `tools/mascot-split.sh`; `PAINTED` in `lib/bestiary.js` and `lib/scenery.js` lists which pictures exist; anything not listed is drawn as a shape |
| `problems/` | the problem bank for trials, and its generated `index.json` |
| `runtime/saves.js`, `runtime/browser-storage.js` | desktop requests and browser-local storage |
| `lib/snapshots.js`, `lib/transfer.js` | shared save validation, revision checks and file transfers |
| `server.mjs`, `bin/octopi-game` | server and launcher, adapted from the app's |
| `test/`, `tools/` | unit tests, the bank validator and the browser checks |

## Build and check the web edition

Push to `game` to update the [live game](https://octopi.resoluteberry256.chatgpt.site/). The [Publish Octopi workflow](https://github.com/RafailTn/octopi/actions/workflows/game-web.yml) tests the pushed commit and publishes the browser build to GitHub Pages. The existing Sites address serves those files on its own origin so browser saves stay available. Keep playing at the same address. Opening GitHub Pages directly uses separate browser storage.

Only the `game` branch can deploy to the `github-pages` environment. A failed test or build leaves the last published version in place. Check [the live commit](https://octopi.resoluteberry256.chatgpt.site/octopi/version.txt) after a release. To undo a release, revert the change on `game` and push the revert.

From the repository root, run the following commands to create and preview the static site.

```sh
node game/tools/build-web.mjs
python3 -m http.server 8080 --bind 127.0.0.1 --directory dist
```

Open [the preview](http://127.0.0.1:8080/). For separate hosting, copy only `dist/index.html` and `dist/octopi/` to the root of an HTTPS origin. Keep `/octopi/` intact and serve `.js` and `.mjs` as JavaScript, `.mp4` as video and `.mp3` as `audio/mpeg`. The local Node server is for one player's desktop. Exposing it would share save files among visitors.

With Playwright and Chromium installed, run the following after building. These checks start temporary servers and use disposable browser profiles.

```sh
.pixi/envs/default/bin/python game/tools/check-web.py
.pixi/envs/default/bin/python game/tools/check-audio.py
.pixi/envs/default/bin/python game/tools/check-full-voyage.py --web
```

## Checks

The [professional audit](docs/professional-audit/08-final-report.md) includes a
[self-contained visual fieldbook](docs/professional-audit/visual-review/README.md)
and a [reproducible verification procedure](docs/professional-audit/07-verification.md).
Use the isolated procedure for a full run. The register check regenerates
review pictures and the validator writes the bank index. The professional audit's
learning manifest fingerprints lesson wording, feedback and guardian text as
well as grading. Keep that historical reference intact. The revised dialogue
and exercises will differ in an exact comparison. Run the learning audit
without a reference to check current answers, claims and review transitions.
To reproduce the strict comparison with the historical build, run
`node game/tools/audit-learning.mjs game/docs/professional-audit/evidence/learning.json`.

```
node game/tools/audit-learning.mjs > /tmp/octopi-learning-candidate.json
node game/tools/audit-campaign.mjs
node game/tools/audit-hints.mjs   # all scientists, including live variants. Add --sample for player-facing exchanges.
node game/tools/audit-stories.mjs
node game/tools/audit-puzzles.mjs
node --test --test-isolation=none game/test/*.test.mjs test/engine/*.test.mjs test/content/*.test.mjs
.pixi/envs/default/bin/python game/tools/check-voyages.py
.pixi/envs/default/bin/python game/tools/check-onboarding.py
.pixi/envs/default/bin/python game/tools/check-memory.py
.pixi/envs/default/bin/python game/tools/check-register.py
.pixi/envs/default/bin/python game/tools/check-quests.py
.pixi/envs/default/bin/python game/tools/check-interiors.py     # 29 rooms, three zoom levels, phone and desktop controls
.pixi/envs/default/bin/python game/tools/check-concordance.py   # six hearings and dawn without side quests
.pixi/envs/default/bin/python game/tools/check-lesson-evidence.py # visible inputs, first attempts and keyboard use
OCTOPI_ALL_INSTRUMENTS=1 .pixi/envs/default/bin/python game/tools/check-instruments.py
node game/tools/coverage.mjs > game/docs/sea/coverage.md
node game/tools/validate.mjs                           # every lesson, then the problem bank; writes game/problems/index.json
.pixi/envs/default/bin/python game/tools/check-game.py           # end to end: review, guardians, lesson, checkpoint, world
.pixi/envs/default/bin/python game/tools/check-summons.py       # all 18 films on desktop and web, after the web build
.pixi/envs/default/bin/python game/tools/check-companion-hints.py  # saved replies, limits and party changes
.pixi/envs/default/bin/python game/tools/check-companion-walk.py   # floating, Camp swaps, buildings, boss chambers and reduced motion
.pixi/envs/default/bin/python game/tools/check-assessment-recovery.py  # interrupted checkpoints and trials
.pixi/envs/default/bin/python game/tools/check-investigations.py # the investigations in the game
.pixi/envs/default/bin/python game/tools/check-doors.py          # solve locally with misses, then enter all 16 rooms
.pixi/envs/default/bin/python game/tools/check-idles.py          # sprite motion, loops and foot placement
.pixi/envs/default/bin/python game/tools/check-finals.py         # travellers, deferred riddles, overflow
.pixi/envs/default/bin/python game/tools/check-scene.py         # in-world sessions
.pixi/envs/default/bin/python game/tools/check-guidance.py      # map, dock and guardian directions
.pixi/envs/default/bin/python game/tools/check-objectives.py    # both routes to all 16 doors at phone width
.pixi/envs/default/bin/python game/tools/check-full-voyage.py   # fresh slot, all 140 commissions, dawn and reload
.pixi/envs/default/bin/python game/tools/check-full-voyage.py --short  # reverse route and failed checkpoint
.pixi/envs/default/bin/python game/tools/check-concordance.py   # all voices, council, dawn, four commissions
.pixi/envs/default/bin/python game/tools/check-world.py          # walking: speeds, camera, every island, gates, fieldwork, journal, sizes
```

On the desktop server, with `?test` in the URL, progress is not saved and the guardians are off
(add `&locks` to keep them), so the tools can play any lesson.

## Problem banks (trials)

A finished lesson can offer a **trial**: extra problems in the style of its
book, practised outside spaced review. They live in
`game/problems/<track>/<lesson id>.js`, never in the lesson file, and add
practice only: no new concepts. Follow every rule in
[docs/AUTHORING.md](../docs/AUTHORING.md) (correctness, style, sources,
original wording and numbers). The pilot banks for `f01-randomness` to
`f05-summaries` are the exemplars.

```js
import { md, fmt, pct } from '../../../app/runtime/md.js';
import { binomial } from '../../../engine/dist.js';

export default {
  lesson: 'f03-discrete',                       // the lesson id, matching the file name
  sources: [{ text: '...' }],                   // or { book, chapter, section }; per problem or for the bank
  misconceptions: { 'my-tag': '...' },          // optional, added to the lesson's own tags
  problems: [
    { id: 'which-count', step: { kind: 'choice', ... } },      // fixed: a conceptual problem
    { id: 'guess-exactly', make: (rng, E) => {                  // template: fresh numbers each attempt
        const n = 8 + rng.int(5), p = binomial(n, 0.25).pdf(2);
        return { kind: 'numeric', body: md`...${n}...`, answer: { value: p, tol: 0.003 }, hints: [...], feedback: { ... } };
    } },
  ],
};
```

- A problem is an ordinary graded step (`choice`, `numeric`, `order`, `table`,
  `interact`) with no lesson context: compute every value inside `make` (or at
  module load for a fixed problem). `answer`, `cells` and the rest are plain
  values here, not functions of `ctx`.
- Use the `rng` you are given (`rng.int(n)`, `rng.uniform()`); never
  `Math.random()`. The same seed must give the same problem, and different
  seeds must give different numbers, or use a fixed `step`.
- Every problem needs **at least two hints**: companions hand them out, so
  they are what makes a hint worth having. Every wrong option needs its `why`;
  numeric feedback should name the likely wrong method when it can
  (`wrong: (_, x) => ...`).
- Do not copy a question from the lesson word for word. Four to six problems a
  lesson; mix templates for calculations with fixed problems for choosing a
  method or spotting a flaw.
- `node game/tools/validate.mjs` checks each problem with twelve seeds (the
  right answer passes, a wrong one fails, the step is deterministic) and
  writes `game/problems/index.json`, which tells the game which lessons have a
  bank. Run it after adding or removing a bank.

## Learning record

See the [teaching research](../docs/research/teaching-practice.md) and [authoring guide](../docs/AUTHORING.md). The Journal’s district exhibits are ungraded applications. They cannot change mastery, review timing or access to a district. The same applies to residents’ requests and testimony. A district still requires an 80% checkpoint and the final guardian riddle to open the next one.
