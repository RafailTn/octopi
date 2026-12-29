# 06 · What changed

The [register](03-findings.md) describes the observations and acceptance criteria. The [plan](04-improvement-plan.md) records ownership and ordering. The table below accounts for each result once. A change to a shared widget or grader applies to the study app as well as the game. Neither app's storage location changed.

## Learning records, saving and interruption

| ID | Change and safeguard | Result |
|---|---|---|
| O01 | In game/main.js and game/runtime/progress.js store the checkpoint draw on the existing attempt. Keep the sampler and transfer priority for a new attempt. Preserve all known items in an older, unsampled attempt. Refuse an inconsistent partial draw. | Seven items remained seven after the pool grew. Re-solving the assisted item left 6/7 before the final. A blocked module left the draw and marks intact. |
| O02 | Write the remaining migration IDs into the voyage before the first possible autosave. Requeue unresolved modules on later boots and preserve existing item dates. Reject missing and partial manifests with a retry. | Both directions of the F01/F02 interruption were exercised. All 12 keys returned. The first six schedules were unchanged. |
| O03 | Validate nested journal arrays, runs, assessment records, trial histories, queued IDs, story maps, checkpoint ratios and pending finals at game/storage.mjs before selecting or rotating a snapshot. Keep optional legacy fields and existing writer checks. | A damaged primary gave way to a valid backup. When both copies were bad neither file was replaced. A synthetic recovery with 792 overdue items preserved every item through desk, map and journal. |
| O15 | In app/runtime/steps.js compare the exact response length and each required order position. | Prefixes, holes, duplicates and extra elements fail. All complete reference responses still grade as before. |
| O16 | In game/lib/riddles.js compare a parsed number with the existing inclusive endpoints directly. | The 27 previously rejected displays now pass across 128,000 generated cases. An independent sweep of the next 384,000 passed. Values just beyond the same .00005 margin fail. |
| O17 | In app/runtime/lessons.js evict a rejected data request, continuing to share pending requests and successful results. | Two simultaneous readers saw the same failure. A later successful read stayed cached. |
| O18 | Protect pathname decoding in game/server.mjs and use a stream pipeline for static reads. Preserve the existing loopback, header and origin rules. | A truncated escape returned 400. A deliberately broken read ended that response. The next CSS read on the same server exactly matched disk. |
| O22 | In game/lib/problems.js and game/main.js remove failed bank promises, check the expected bank and offer recovery without starting an assessment. Ignore late responses after leaving the session. | The formerly stranded page and keeper both offer Retry and a way out. A hint survived three interruptions with trial counts and review dates unchanged. |

## Reasoning and interaction

| ID | Change and safeguard | Result |
|---|---|---|
| O04 | Validate a candidate edge set before replacing it in app/widgets/dag.js. Keep focus and selection state. Describe only the actual graph, including cut edges. Use an arc where a straight edge is hidden by a node. | The original short chain and added direct link survive a rejected cycle. Remove, reverse, reset, Enter and Space work. The direct route clears B and has a visible arrowhead in C08. |
| O05 | In app/widgets/fnplot.js retain focusable points across redraws. Add bounded keys, coordinate controls and touch alternatives. Stop capture on cancel or disposal. Follow a focused point inside a magnified plot. | Both graded tasks worked by keyboard. F05 keeps its fixed vertical coordinate. Only the selected point moves. All four viewport edges, cancellation and repeated remounts passed. |
| O08 | Reflow navigation, cards and long action rows in game/game.css. Use local overflow for mathematical tables. In game/runtime/player.js allow narrow diagrams to enlarge without recreating the widget. | Affected pages fit at 320 px with 150% text. Enlarging and fitting preserves graph and point state. Pan, drag and legend alignment passed. |
| O13 | Describe table inputs by their row and column, referencing only supplied headings. Refocus an enabled action on the moved ordering row. | All 270 inputs in 75 questions began blank with distinct positional names within each table. Both ends of the F08 order retain focus. |
| O21 | Give native selects priority over the player's Enter shortcut. | Opening the F04 selector with the goal met stayed at position 6. Explicit Continue advanced to position 7. |

## World presentation, controls and resilience

| ID | Change and safeguard | Result |
|---|---|---|
| O06 | Adjust dialogue and portrait layout in game/lib/vn.js and game/game.css. Focus the readable content when an action is offscreen. Let a passed action scroll into view. | The Passenger's first choice appears within 320 × 568. Keyboard entry, letter and in-scene continuation passed. |
| O07 | In game/lib/world.js make background controls inert during overlays. Handle Tab in both directions for map and dialogue. Keep field scenes responsible for their own controls. | Covered world controls stay out of the tab order. Escape and return work. |
| O09 | Give the world canvas one-finger steering while allowing browser pinch zoom. Clear steering on cancellation. | A 168 px stroke on the jetty now delivers 24 moves and release. Independent traces travelled about 4.7 tiles, up from 0.16. Tap and cancel also passed. |
| O10 | Supply three small hand-pixelled canvases in game/lib/world-fallbacks.js for a missing door, resident or desk. Reuse the existing ground treatment and prefer the normal sheet on every draw. | Blocked and delayed reads leave recognizable silhouettes. Desk feet retain their gap. Two loaded-state pairs were byte-identical to the originals. |
| O11 | In the world camera reserve room on both sides of the phone's middle zoom. | At 320, 360 and 390 widths normal scale now gives 26, 34 and 42 pixels per tile. The same three selections previously all gave 34. |
| O12 | Separate chamber title and exit at large sizes. Sequence the world announcement and the walking hint. Mirror the announcement as live text. | No name/exit intersections across the 16-name sweep. The hint waits until the banner clears. |
| O14 | Derive the canvas and chamber instructions from active preferences. Restore the visible chamber keyboard outline. | WASD, ESDF and ZQSD were announced correctly, including after changing settings. |
| O19 | In game/lib/ui.js and game/game.css draw a small five-pip mark using current colour at both badge locations. | No missing character on the Pascal card. Chance filtering works, the subject is announced once and the text fits. |
| O20 | In game/lib/preferences.js share allowed values with the menu and restore each independently. Preserve early hint history. | Three bad profiles recovered at a normal 66 px tile on a 1024 px display. A healthy custom profile stayed at 73 px. |

## Independent review and decisions to retain

The original three investigations were read-only. Work then crossed ownership boundaries for review. The access reviewer repeated the interrupted checkpoint with F04 instead of F03, reversed which migration module was missing and tried both input widgets. The learning reviewer repeated graph edits and numerical boundary checks and found the malformed trial history. The world reviewer exercised the menus, noticed the lost point at high magnification and found the stranded trial. The integration review caught the invisible direct edge, the enabled-menu shortcut and the missing die glyph. Each affected check was rerun after the correction. The independent graph review included 320, 390 and 1366 px, with the original edge still present visually and in the accessible description.

Retained without production changes were the route geometry, encounter costs, narrative, clue sequence, late letters, authored signal, all published lesson material, sources, editable drawings, six restored boss rigs and silent default. The walking survey and full routes did not establish a placement fault. Story enumeration found no dead end in the tested prerequisites. Neither result supports a numerical change to pacing or rewards. The one curriculum wording question is recorded separately in [05](05-educational-baseline.md).
