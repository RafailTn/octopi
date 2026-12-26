#!/usr/bin/env bash
# Turn a generated mascot drawing into a theme-coloured sprite for app/img/mascot/.
#
#   tools/mascot-split.sh drawing.png app/img/mascot/wave.png
#
# The drawing must be flat: pure red body, black lines, white eye whites, on a
# pure green background. The result is three white-on-transparent masks side by
# side (whole silhouette, body, whites) which .mascot in app/style.css stacks
# and fills with the live theme colours.
set -euo pipefail
src=$1 out=$2 size=${3:-480}
tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT

mask() {  # mask <fx expression for alpha> <name>
  magick "$src" -alpha off -fx "$1" -colorspace Gray "$tmp/$2-a.png"
}
mask '1 - 1.6*max(0, g - max(r, b))' sil
mask '1.6*max(0, r - max(g, b)) - 0.08' body
mask '1.25*min(r, min(g, b)) - 0.1' white

# One crop for all three, taken from the silhouette, padded to a square.
box=$(magick "$tmp/sil-a.png" -threshold 50% -format '%@' info:)
for n in sil body white; do
  magick "$tmp/$n-a.png" -crop "$box" +repage -background black -gravity center \
    -extent "$(magick "$tmp/sil-a.png" -crop "$box" +repage -format '%[fx:max(w,h)]x%[fx:max(w,h)]' info:)" \
    -resize "${size}x${size}" "$tmp/$n-c.png"
  magick -size "${size}x${size}" xc:white "$tmp/$n-c.png" -alpha off -compose CopyOpacity -composite "$tmp/$n.png"
done
mkdir -p "$(dirname "$out")"
magick "$tmp/sil.png" "$tmp/body.png" "$tmp/white.png" -background none +append -strip -define png:compression-level=9 "$out"
