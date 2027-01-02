#!/usr/bin/env bash
# Assemble a locally runnable Linux build next to the web build.
set -euo pipefail
cd "$(dirname "$0")/../.."
tools="$PWD/.tauri-tools"
if [[ -x "$tools/cargo/bin/cargo" ]]; then
  export CARGO_HOME="$tools/cargo" RUSTUP_HOME="$tools/rustup"
  export PATH="$CARGO_HOME/bin:$PATH"
fi

profile=debug
args=()
case ${1:-} in
  --release) profile=release; args+=(--release) ;;
  "") ;;
  *) echo "Usage: $0 [--release]" >&2; exit 2 ;;
esac
node_bin=${OCTOPI_NODE:-"$tools/node/bin/node"}
if [[ ! -x "$node_bin" && -z ${OCTOPI_NODE:-} ]]; then node_bin=$(command -v node); fi
"$node_bin" -e 'const [major, minor] = process.versions.node.split(".").map(Number);
  if (major < 22 || (major === 22 && minor < 12)) throw Error("Use Node 22.12 or newer")'
target="$PWD/game/desktop/target"
cargo build --locked --manifest-path game/desktop/Cargo.toml --target-dir "$target" "${args[@]}"

# Reuse the web asset allowlist, but keep the disk-backed entry point.
"$node_bin" game/tools/build-web.mjs
out="$PWD/dist/Octopi-linux"
if [[ -e "$out" && ! -f "$out/.octopi-build" ]] || [[ -L "$out" ]]; then
  echo "Refusing to overwrite an unrelated directory: $out" >&2
  exit 1
fi
work=$(mktemp -d "$PWD/dist/.octopi-build.XXXXXXXX")
stage="$work/new"
mkdir "$stage"
trap 'rm -rf -- "$work"' EXIT
cp -R dist/octopi "$stage/resources"
cp game/{index.html,server.mjs,storage.mjs} "$stage/resources/game/"
install -Dm755 "$node_bin" "$stage/runtime/node"
for license in "$(dirname "$node_bin")/../LICENSE" /usr/share/licenses/nodejs/LICENSE; do
  if [[ -f "$license" ]]; then cp "$license" "$stage/runtime/LICENSE-node"; break; fi
done

# Local testing on installations without the optional system GStreamer plugins.
gst="$tools/gst/usr/lib/gstreamer-1.0"
if [[ -d "$gst" ]]; then
  mkdir "$stage/runtime/gstreamer-1.0"
  cp "$gst"/libgst{alsa,audiofx,audioparsers,autodetect,id3demux,interleave,isomp4,libav,mpg123,pulseaudio,soup,videocrop,wavparse}.so "$stage/runtime/gstreamer-1.0/"
  export GST_PLUGIN_PATH_1_0="$stage/runtime/gstreamer-1.0"
fi
export GST_REGISTRY="$work/registry.bin"
for element in deinterleave scaletempo qtdemux mpegaudioparse avdec_mp3 avdec_aac avdec_h264 autoaudiosink; do
  gst-inspect-1.0 --exists "$element" || {
    echo "Missing GStreamer element $element. See game/desktop/README.md for media dependencies." >&2
    exit 1
  }
done
install -m755 "$target/$profile/octopi-desktop" "$stage/Octopi"
touch "$stage/.octopi-build"
if [[ -d "$out" ]]; then mv "$out" "$work/previous"; fi
if ! mv "$stage" "$out"; then
  if [[ -d "$work/previous" ]]; then mv "$work/previous" "$out"; fi
  exit 1
fi
echo "Launch $out/Octopi"
