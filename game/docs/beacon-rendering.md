# Broken Beacon rendering comparison

The encounter runs on Canvas 2D. Both renderers use the same drawing commands, shutter textures, signal patterns, eye reactions, moonlit water, mist and reflections. The button labels, control targets, task and debrief stay in the DOM, so the puzzle still works without an accelerated graphics context. Reduced motion keeps all the shutter states and removes idle motion.

The WebGL prototype is separate from the game. With the local server running, open [/octopi/game/tools/beacon-bench.html](/octopi/game/tools/beacon-bench.html) and choose **Run comparison**. Keep the tab visible. The page uses a pinned copy of the PixiJS 8.24.0 ES module from [the official npm release](https://www.npmjs.com/package/pixi.js/v/8.24.0), distributed with [its MIT licence](../tools/pixi/LICENSE.txt). It never loads an external script or reads player progress. The two renderer entry points use [PixiJS Application](https://pixijs.com/8.x/guides/components/application) and [Sprite](https://pixijs.com/8.x/guides/components/scene-objects/sprite) for the comparison and the game's own canvas draw function for the baseline.

For the two-size run, use this command from the repository root.

```sh
.pixi/envs/default/bin/python game/tools/benchmark-beacon.py
```

The runner starts an isolated game server and measures an animated replay at two render-target resolutions. It reverses renderer order on the smaller target. Each sample follows 30 warm-up frames and covers 180 animation-frame intervals. First draw includes renderer setup and the first frame submission, with the shared image already decoded. The first Pixi run also loads its local module. Submission timing measures main-thread work and excludes GPU completion.

| Render target | Renderer | First draw | Median interval | 95th percentile | Intervals ≥ 34 ms |
| --- | --- | ---: | ---: | ---: | ---: |
| 1152 × 648 | Canvas 2D | 36 ms | 16.7 ms | 16.7 ms | 0 |
| 1152 × 648 | PixiJS WebGL | 136 ms | 16.7 ms | 16.8 ms | 0 |
| 390 × 219 | PixiJS WebGL | 66 ms | 16.7 ms | 16.7 ms | 0 |
| 390 × 219 | Canvas 2D | 8 ms | 16.7 ms | 16.7 ms | 0 |

Recorded in headless Chromium 161.0.8219.4 using the ANGLE SwiftShader software renderer. Both runs were limited by the browser's frame cadence. The result supports keeping the existing canvas path and avoiding an extra startup dependency. It says little about performance on physical phone GPUs. The smaller target measures the same landscape render at reduced resolution. The separate chamber browser check verifies the phone layout, tap controls, keyboard interaction, trial feedback and saved state.
