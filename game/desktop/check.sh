#!/usr/bin/env bash
# Run a disposable copy of the actual desktop build. No WebDriver or debug IPC.
set -euo pipefail
cd "$(dirname "$0")/../.."
work=$(mktemp -d)
trap 'rm -rf -- "$work"' EXIT
cp -R --reflink=auto dist/Octopi-linux "$work/app"
export XDG_DATA_HOME="$work/data" XDG_STATE_HOME="$work/state" XDG_CACHE_HOME="$work/cache"
game="$work/app/resources/game"
cp game/desktop/check.js "$game/"
sed -i '/<\/body>/i<script type="module" src="/octopi/game/check.js"></script>' "$game/index.html"
report="$XDG_DATA_HOME/game.octopi.desktop/voyages/flags.json"
for phase in saved resumed; do
  timeout 90 "$work/app/Octopi" || {
    if [[ -f "$report" ]]; then cat "$report"; fi
    exit 1
  }
  "$work/app/runtime/node" -e 'const notes=require(process.argv[1]).map(e=>e.note);
    console.log(notes.join(", ")); if (notes.at(-1)!==process.argv[2]) process.exit(1)' "$report" "$phase"
done
