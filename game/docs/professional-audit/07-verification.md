# 07 · Verification and reproduction

## Results

The baseline is Git a8df67c5e2a5b1f99d62cde5f277029d16addf70. The final browser copy contained the same gameplay files as the working tree. Node v26.13.1, the repository's Pixi Python 3.12.16 and Playwright Chromium 161.0.8219.4 ran on the same Linux host. Servers listened on loopback with temporary profiles and state. No personal save, server runtime file or live reference capture was used as a fixture.

| Check | Baseline | Final |
|---|---|---|
| Required Node test glob | 425 passes | 436 passes, zero failures, cancellations, skips or todos |
| Browser | 33 scripts and two mode/route variants | 38 scripts and two variants, 40 successful exits |
| Campaign, door and course audits | Pass | All three outputs match byte for byte. Regenerated bank index and walking survey also identical. |
| Content comparison | Reviewed [reference](evidence/learning.json) | 217 file or data fingerprints, 140 ordered lessons, 151 presentations and four record histories matched |
| Additional numerical and disclosure checks | 2,481 claim evaluations | Same claims and 1,710 presented/mixed grading checks. Correct and deliberately wrong responses, unique correct choice, initially unsolved interactions and display round trips tested where applicable. |
| Field precision | 27 rejected stated answers in 128,000 | Zero in the same range and zero in a separate 384,000. Negative tests outside tolerance passed. |
| Boss states | 43,579,395 | Exact match. 15 boards with one accepted arrangement and the rank board with eight. All expected arrangements found. |
| Stories | 209 visits, 74 terminal paths | Identical counts, 7,092 dialogue selections, 36 hearing combinations, 24 island orders, 25,600 generated field prompts |
| Artwork | 1,594 distinct drawings within sheets | Same inspection output. Also checked all 14 prism interiors and 28 gold Gremlin poses. 133 idle cycles checked at 56 pixels. |

The browser lists record the script suffix, exit code and elapsed time where captured. See [before](evidence/before.txt), [after](evidence/after.txt), [selected output including the full validator](evidence/verification.txt), [all board counts](evidence/boards.txt) and [raw performance samples](evidence/performance.txt). Parallel scheduling makes run durations unsuitable as a speed comparison. Two long combined runner processes ended before all children reported. The remaining scripts and the validator were run in smaller batches. Only completed checks are counted. The register script writes reference images and the validator writes the bank index, so both ran in disposable copies. Existing acceptance thresholds stayed in place.

## Observed paths

- **From landing to dawn.** A new voyage filed all 140 home commissions, cleared the island checks, reached dawn and reloaded. The short reverse route filed 54, included a failed checkpoint and recovery and reached the same ending. These are accelerated runs with authored test responses. They establish sequence and reachability. They cannot establish learning or enjoyment.
- **Exploration.** The walking script checks the jetty, rapid input changes, approach tiles with gates open and closed, doors, discoveries, fieldwork, log, reload, review creatures, refusal and quiet traversal. The spatial tests cover zero, sparse and heavy reviews, route obstruction, contacts, crowns and scenery. The room survey covers all 35 rooms. Device-scale tests exercised 8 sizes × 3 display scales × 3 zooms × 2 DPR/motion profiles. Normal and reduced door runs separately traverse and solve the 16 rooms.
- **Learning and state.** Selected actual interruption cases include missing or partial manifests, upgrading two legacy lessons with one module unavailable, checkpoint re-entry after an extra commission, failure before a final, outages in a routed and in-world trial, bad preferences, backup recovery, a complete 792-item backlog, active hints, mistakes, next-day returns, replacement and conflicting writers. The full instrument run reported 140 lessons, 294 boards, 293 swaps and four reflections. Optional experiments retain separate evidence.
- **Interaction and disclosure.** The course validator examines pre-prediction widgets, feedback, claims, references and 12 seeds per bank problem. Source and mixed checks were supplemented by live interaction, widget remounts and attempted invalid input. The table check renders every source table using the actual builder, checks 270 blank controls and forbids hidden answers in input text, titles, placeholders or positional names. Real F02 and MM18 screens check header references and focus. C08 was inspected with simulated deuteranopia and achromatopsia. This is a limited check of shape and text alternatives.
- **Offline and failure.** The recovery run used the default content security policy, rejected non-loopback page requests, saw 234 distinct local paths and no external page requests. The same process recovered after a deliberately interrupted CSS stream. Other diagnostic scripts use Playwright's CSP bypass for test instrumentation. The delayed-art run held four requests, checked three live fallback silhouettes, feet and contacts, then released the originals. This tests local service operation, not cache-only play after shutting down Node.

## Performance

| Measurement | Before | After |
|---|---:|---:|
| Walk median / p95, ms | 16.7 / 16.7 | 16.7 / 16.8 |
| Walk / Shift, tiles per second | 4.38 / 4.37 | 4.43 / 4.35 |
| First 120 ms, tiles | 0.39 | 0.39 |
| Stop, tiles / reverse, ms | 0.07 / 83 | 0.15 / 78 |
| Largest single camera step, tiles | 0.084 | 0.084 |
| Reduced-motion views over the same walk | 3 | 3 |
| Desk circuit nodes / listeners, first → last | 419 → 420 / 97 → 97 | 416 → 415 / 99 → 99 |
| Desk circuit JS heap after GC, MiB | 6.63 → 7.34 | 6.47 → 7.50 |
| Island circuit final nodes / listeners / JS MiB | 2,086 / 44 / 7.42 | 2,087 / 44 / 7.45 |
| Live atlas references after leaving | 0 | 0 |

The original speed, stop, camera and p95 gates passed. The stop result varied by about one frame of travel. Three additional runs of the opening walking segment per build measured 0.07, 0.07, 0.07 before and 0.07, 0.07, 0.15 after. Both medians were 0.07, below the existing 0.35 limit. These runs cannot establish a systematic speed change. The two extra world listeners stayed constant through 16 desk/journal cycles. The island check made three four-island circuits. Repeated point remounts in one document held 115 listeners, with 346, 381 and 381 nodes after collection. Short runs cannot bound long-term GPU memory or exclude slow growth.

## Reproduce from the repository root

Use an isolated copy of the current sources. The following Bash procedure keeps generated files and diagnostics out of the working tree. It assumes the existing Pixi environment, Chromium, rsync and Node. The temporary directory is printed for later inspection. No download is part of verification.

```bash
set -euo pipefail
source_root="$PWD"
py="$source_root/.pixi/envs/default/bin/python"
work=$(mktemp -d)
echo "$work"
mkdir -p "$work/src" "$work/state" "$work/runtime" "$work/shots"
rsync -a app assets bin content docs engine game server test tools vendor README.md "$work/src/"
cd "$work/src"
unset OCTOPI_GAME_STATE_DIR OCTOPI_HEAP
export XDG_STATE_HOME="$work/state" XDG_RUNTIME_DIR="$work/runtime"
node --test --test-isolation=none game/test/*.test.mjs test/engine/*.test.mjs test/content/*.test.mjs
node game/tools/audit-campaign.mjs
node game/tools/audit-doors.mjs
node game/tools/validate.mjs
cmp game/problems/index.json "$source_root/game/problems/index.json"
node game/tools/audit-learning.mjs game/docs/professional-audit/evidence/learning.json
node game/tools/audit-puzzles.mjs
node game/tools/audit-stories.mjs
node game/tools/coverage.mjs > "$work/routes.md"
cmp "$work/routes.md" game/docs/professional-audit/evidence/routes.md
"$py" game/tools/inspect-cels.py

run_browser() {
  local name=$1 script=$2
  shift 2
  mkdir -p "$work/shots/$name" "$work/state/$name" "$work/runtime/$name"
  XDG_STATE_HOME="$work/state/$name" XDG_RUNTIME_DIR="$work/runtime/$name" \
    OCTOPI_TEST_SHOTS="$work/shots/$name" OCTOPI_ALL_INSTRUMENTS=1 \
    "$py" "$script" "$@"
}
export OCTOPI_ANIMATED_DOORS=0
for script in game/tools/check-*.py; do
  name=$(basename "$script" .py)
  run_browser "${name#check-}" "$script"
done
OCTOPI_ANIMATED_DOORS=1 run_browser animated game/tools/check-doors.py
run_browser reverse game/tools/check-full-voyage.py --short
```

Follow the [fieldbook instructions](visual-review/README.md) to download and open the offline viewer. Offline checks at 320 × 568 and 1280 × 920 covered every image, all filters, the enlarged view, Escape and all four playback controls including stepping. Rebuild a baseline only in a separate copy of the named revision with the audit tools supplied, comparing against the retained manifest. Running the learning tool without an argument prints a candidate to stdout. Never replace the reviewed reference simply to make a mismatch pass.
