# Octopi

A local lesson app for statistics, causal inference and the mathematics under
them: 140 short interactive lessons in four tracks, with spaced review.

| Track | Lessons | Follows |
|---|---|---|
| Foundations | 12 | probability, sampling and testing; nothing assumed |
| Mathematics for machine learning | 42 | Deisenroth, Faisal and Ong, chapters 1–12 |
| Statistical modelling | 53 | McElreath, *Statistical Rethinking* |
| Causal inference and discovery | 33 | Molak, *Causal Inference and Discovery in Python* |

The lessons are written in their own words with their own examples and cite
the book chapter they follow. They do not reproduce the books.

Everything runs on your machine. Nothing is sent anywhere.

## Run it

You need Node.js (18 or newer), `jq` and a browser. On Arch:

```
sudo pacman -S nodejs jq
```

Then, from the repository:

```
bin/octopi-launch
```

This starts a small server on `127.0.0.1` and opens the app. On Omarchy it
opens in its own window; on any other desktop it opens in your default browser
through `xdg-open`. Running it again reuses the server that is already up.

`bin/octopi-launch --url` starts the server and prints the address without
opening anything.

To add Octopi to your application menu:

```
bin/install
```

On Omarchy this installs a web app and needs ImageMagick (`magick`); elsewhere
it writes `~/.local/share/applications/octopi.desktop`.

## Colours

On Omarchy the app follows the desktop theme and changes with it. Without
Omarchy it uses a built-in dark palette.

## Your progress

Progress and review schedule are kept in `~/.local/state/octopi/progress.json`
(or under `$XDG_STATE_HOME`). Delete that file to start again. Set
`OCTOPI_STATE_DIR` to keep it somewhere else.

## Working on it

The app needs nothing beyond Node. The tools for checking and writing lessons
use Python through [pixi](https://pixi.sh):

```
node --test test/engine/               # engine tests
node tools/validate.mjs                # check every lesson against the template
pixi run python tools/walk.py          # play every lesson in a headless browser
pixi run python tools/check-review.py  # progress, review and checkpoint flow
```

The browser tools need Playwright's Chromium once: `pixi run playwright install chromium`.

How lessons are structured and written is in [docs/AUTHORING.md](docs/AUTHORING.md).

Layout: `app/` (interface), `engine/` (numerics), `content/` (lessons and
data), `server/` (local server), `tools/` and `test/`.

The [optional R and Python labs](content/labs/README.md) include setup instructions and prediction tasks.

## Books

- McElreath, R. (2020). *Statistical Rethinking: A Bayesian Course with Examples in R and Stan* (2nd ed.). CRC Press.
- Molak, A. (2023). *Causal Inference and Discovery in Python*. Packt Publishing.
- Deisenroth, M. P., Faisal, A. A., & Ong, C. S. (2020). *Mathematics for Machine Learning*. Cambridge University Press. https://mml-book.com
