# Octopi — The Sea of Unwritten Things

Octopi is a single-player island adventure about a forecast, four missing records and the people who have to live with the answer. Explore on foot, recruit scientists to travel with you and solve riddles drawn from probability, mathematics, statistical modelling and causal inference.

![Old Fen and the traveller talking by lantern light on Driftwood Isle](game/docs/sea/conversation.jpg)

## The story

A letter warns you that the council at the Forgotten Observatory will ask whether the sea must rise. It also asks you to remember the people who stayed behind.

On Driftwood Isle, every ship in the archive came home. So who sent the distress calls? On the Lattice, the stars seem to have moved. Across four islands, you'll compare what residents remember with what the official records say. Recover each island's document and work out what it means before you take the Last Forecast to the council.

## Play online

[Open Octopi in your browser](https://octopi.resoluteberry256.chatgpt.site) and choose **New Voyage**. You can play the full campaign without installing anything or creating an account.

The three online slots autosave in this browser profile. Clearing site data or ending a private browsing session can erase them. To keep a backup or switch devices, choose **Save Files** on the title screen, then **Export Voyage**. On the other device or in the desktop game, use **Import Voyage** and select a slot. The two editions do not sync automatically.

See the [web build guide](game/README.md#build-and-check-the-web-edition) for self-hosting and testing.

## Install and play locally

You'll need Git, Node.js 18 or newer and a modern browser. The game runs locally. There's no package installation or build step.

Clone the **game** branch and start the server from the repository root.

```sh
git clone --branch game --single-branch https://github.com/RafailTn/octopi.git
cd octopi
node game/server.mjs --no-idle-exit --ready-file -
```

Open [http://127.0.0.1:47412/octopi-game](http://127.0.0.1:47412/octopi-game) in your browser. If that port is busy, open the address in the terminal's `url` field instead. Keep the terminal open while you play. After saving, press **Ctrl+C** in the terminal to stop the server.

Already have the `game` branch checked out? Just run the `node` command from the repository root. Keep the full checkout together because the game loads lessons, artwork and other files from several folders.

### Optional Linux desktop launcher

The launcher starts the server in the background and opens the game in your browser or an Omarchy window. It uses Bash, `jq`, `setsid` and GNU coreutils. The desktop menu installer also needs ImageMagick's `magick` command.

On Arch Linux or Omarchy, install the prerequisites with

```sh
sudo pacman -S --needed git nodejs jq util-linux coreutils xdg-utils imagemagick
```

From the repository root, choose either command.

```sh
game/bin/octopi-game    # Play now
game/bin/install        # Add Octopi Game to your application menu
```

Use `game/bin/octopi-game --url` to print the address without opening a window. The menu entry points to this checkout, so rerun the installer if you move it.

## Your first voyage

Choose **New Voyage**, pick one of three slots, then choose a traveller. Read the opening letter or open the **Field Journal** with **J** to read the letter. You can visit the islands in any order. If you're new to statistics, start on Driftwood Isle and follow the guide arrow to your first keeper.

| Island | What you'll investigate |
| --- | --- |
| Driftwood Isle | Chance, sampling and the ships missing from the record |
| The Lattice | Geometry, transformations and unreliable star charts |
| Golem Reef | Statistical models and competing forecasts |
| Arrowhead Keys | Cause and effect, and what might have happened if the gates had stayed shut |

The four islands contain **140 interactive lessons** and **16 boss rooms**. Keepers offer lessons called commissions. Before challenging a boss, finish every local commission in its territory, solve one riddle at each speaking tube there and visit two distinct places. Each guardian requires the local commissions and speaking tubes in its district. The last guardian in a boss’s territory also requires that boss’s defeat. Defeat the island's four bosses to recover its document, then use what you learn from the district guardians to interpret it.

| Action | Controls |
| --- | --- |
| Walk | Arrow keys or **WASD**, or click or tap a destination |
| Talk or inspect | **Enter** or **Space** nearby, or click or tap the target |
| Open the map | **M** |
| Open the Field Journal | **J** |
| Open the Sounder’s Desk or close the current window | **Esc** |

## Save and resume locally

The game autosaves. Press **Esc** while exploring to save, return to the title, recruit companions, review or adjust settings. **Continue** resumes the most recent voyage. **Load Voyage** lets you choose any occupied slot. Each slot has a separate backup. A failed manual save keeps the game open.

Slots two and three use `progress-2.json` and `progress-3.json` alongside the original. On Linux, the first save file is `~/.local/state/octopi-game/progress.json`. If you set `XDG_STATE_HOME`, look under `$XDG_STATE_HOME/octopi-game/`. Set `OCTOPI_GAME_STATE_DIR` before starting the server to choose another save directory. The game and the original Octopi study app keep separate saves.

For more on companions, checkpoints, reviews and boss fights, see the [game guide](game/README.md). Contributors can also read the [campaign guide](game/docs/sea/README.md) and [lesson authoring guide](docs/AUTHORING.md).
