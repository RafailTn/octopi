# Octopi for Linux · Tauri prototype

Run these commands from the repository root. Once built, you can start the game directly from the second command or open the executable in a file manager. Keep the executable, `resources`, and `runtime` together.

```sh
game/desktop/build.sh --release
./dist/Octopi-linux/Octopi
```

The game runs offline. It uses the system WebKitGTK engine and a private copy of Node.js. The server listens only on `127.0.0.1:47413` and exits with the window. Keep this port free and close the prototype before rebuilding. The existing browser launcher can stay open.

## Voyages

This edition starts with three empty slots in `$XDG_DATA_HOME/game.octopi.desktop/voyages`, normally `~/.local/share/game.octopi.desktop/voyages`. To try an existing voyage, use **Save Files → Export Voyage** in your current edition and **Save Files → Import Voyage** in this one. Changes to the copy stay separate.

## Building and checking

Use a Linux desktop with Rust stable, Cargo, a C toolchain, pkg-config, GTK 3, WebKitGTK 4.1, Node.js 22.12 or newer, and GStreamer with MP3, H.264 and AAC support. On Arch the media packages are `gst-plugins-base`, `gst-plugins-good` and `gst-libav`. The build checks for the required GStreamer elements.

The build uses the locked Rust dependencies and the web build's asset list. It replaces the browser entry point with the local game entry point so the same disk saves, backups and media streaming code work here. Running the script again picks up new game files. Omit `--release` for a faster development build.

The build defaults to the Node executable on PATH. Set `OCTOPI_NODE` to an absolute path to select another runtime. For local trials, a Rust toolchain under `.tauri-tools/{cargo,rustup}` and an official Node distribution under `.tauri-tools/node` take precedence over PATH. The build can also copy matching, locally unpacked GStreamer plugins from `.tauri-tools/gst/usr/lib/gstreamer-1.0`. These local caches and the assembled game are ignored by Git.

```sh
game/desktop/check.sh
```

The check opens a temporary copy in a graphical session, measures the title audio before input, starts and seeks through each summoning film, starts the opening film and saves a voyage. It then relaunches the copy and verifies that the settings store and voyage survived. The test script is only added to the disposable copy.

This build targets the local Linux environment. It still needs testing against the Steam Linux Runtime and on Steam Deck before distribution.
