# 02 · Where we looked

Baseline a8df67c, game branch. The [room, item, character, story and file matrix](evidence/index.md), [walking survey and 151 assignment rows](evidence/routes.md), [ordered academic inventory](evidence/learning.json), [boss enumeration](evidence/boards.txt) and [browser run list](evidence/before.txt) are parts of this report. Each row inherits the method below. S means source or specification analysis, A automated evaluation, B Chromium gameplay with fixtures or accelerated inputs and V visual inspection of captures. Inventory alone means A for existence or structure only. It never means an item received individual aesthetic approval.

## Review assignments

Three parallel read-only specialists covered learning and assessment (11–20), world and art (21–29, 36–47, 54) and input and interface (48–57). Their second assignments covered game direction, puzzle design and narrative (1–10, 30–35), engineering and QA (61–71), and sound and independent education checks (58–60). The integration review covered inventory, state, reference comparisons, progression, repeated browser checks and independent reproductions. Cross-review after implementation covers 72. These numbers identify responsibilities in the brief, not separate people.

| Surface | Method and units | Evidence and limits |
|---|---|---|
| Driftwood Isle | SABV · 2 districts, 6 rooms, 12 home lessons | Harbour, Lantern Point, the Flats and Customs. Keep the lamp distinct from the practice strip, and the forecasts distinct from observations. 65 graded steps. |
| The Lattice | SABV · 10 districts, 12 rooms, 42 home + 6 visits | Basis, transformations, geometry, analysis and optimisation. 273 graded appearances including visits. Tested Cartesian interactions and rank equivalences. |
| Golem Reef | SABV · 8 districts, 10 rooms, 53 home + 3 visits | Priors, generative models, prediction, computation and survival. 308 graded appearances. Gauge and log simulations remain model examples. |
| Arrowhead Keys | SABV · 5 districts, 7 rooms, 33 home + 2 visits | Graphs, adjustment, interventions, selection and counterfactuals. 209 graded appearances. Checked rejection of a cyclic edit separately. |
| All commissions and assessments | SA per source step and appearance, B per home commission and district, V selected interactions | 2,087 steps, 855 graded and 2,481 executable claim evaluations including visits. The 12 widget types, 12 prediction widgets counting visits, 25 trials with 12 seeds, 25 checkpoint districts, 25 finals and six cases have separate validator or test coverage. Actual play used the game's test inputs. See [ledger](../campaign-commission-ledger.md) and [course review](../teaching-review.md). |
| Walking and environment | AB all map objects, V all 35 rooms at contact-sheet scale, SA procedural placements | Four ports, 25 districts, six extra rooms, approaches with and without gates, landmark props, road crowding, residents, travel, skiff, pump, landmarks and six fieldwork sites. See also terrain, scenery, support, grounding, structure and spacing suites. Initial and restored scenes sampled separately, not every possible combined restoration. |
| Optional stories | SAB · 20 stories, 75 keyed actions, 17 workshop devices | Arrangement enumeration, slide endpoints, drafts, outcomes, partial saves, letters and separate thumbprint. 209 story states and 74 terminal paths with prerequisites supplied. These are per-story counts, excluding their Cartesian product. |
| Main story and Journal | SABV selected scenes | 48 residents, 7,092 dialogue selections, four introductions, 24 island orders, six pairs, six hearings × six choices, first morning, late letters. Opening, log, investigations, evidence, comparisons, map, fieldwork, optional jobs, portraits, index, council and dawn. No independent proof of literary quality. |
| Encounters | SABV 16 chambers and boards, B 25 guardian and 12 creature fixtures, A replay gates | Both motion modes, field route with misses, alternate two-commission victory, wrong, hint, reset, change, reload, exit, retry. Zero unintended solutions relative to the fixture and the rank symmetry. See per-board notes below. |
| Art | SA all listed families, B register and live actors, V contact sheets, enlarged priority details | 1,594 distinct drawings within sheets including retired sets and tower, thresholded alpha components at three sizes, edges, contact rows, adjacent changes. Inspected the original six rigs, gold Noise Gremlin and filled Prism Wraith. Identity register also covers 18 companions and two travellers. No claim of hand-checking every exposure at every zoom. |
| Navigation and controls | SBV main paths, A geometry probes | Title, slots, backup, choices, letter, landing, desk, settings, map, Places, journal, review, reference, camp, pool, lesson, table, ordering, graph, chamber, board, save messages. Swept 320×568, 360×800, 390×844, 768×1024, 1024×768, 1366×768, 1920×1080 and 2560×1440, with touch emulation and keyboard, representative DPR 1/2/3 and text at 100/150%. Some secondary panels sampled on fewer layouts. |
| Audio and access | SA media inventory, B visual equivalents | No audio files, runtime mixer, playback, speech API or gamepad binding. Checked visible cues for movement, hits, recruitment, dialogue and saves. No controller, audio-quality or assistive-device parity claim. Symbols and contrast inspected as alternatives to colour. |
| Runtime | SAB · shared engine, data, rendering, storage, server and launch path | Isolated legacy/current saves, two writers, bad JSON, damaged nested data, aborted assets, delayed resume, loopback-only browser requests, post-GC circuits, frame pacing. No power-loss, multi-hour, GPU residency, real-device or cross-browser guarantee. |

## Chamber decisions

Every row below had local supply, active-door, reset, persisted board, wrong and success paths checked. The [door table](../door-audit.md) supplies the geographic names. The [enumeration](evidence/boards.txt) gives the individual state counts.

| Mechanism | What constitutes a fair resolution |
|---|---|
| Noise Gremlin | Keep elimination distinct from marking lit sequences. Test every ternary tile combination. |
| Outlier | Lift the specified load before comparing a replacement with the retained readings. |
| Base Rate Basilisk | Route true and false flags from different populations. Preserve the two denominators. |
| Forking Paths Hydra | Match the multiplicity before displaying alarm mass. Distinguish one alarm from the requested tail. |
| Commutator Imp | Respect travel order as well as beam alignment. Coincident beams alone are insufficient. |
| Singular Shade | Compare lengths among matching rays. A matched shadow alone cannot win. |
| Saddle Wyvern | Rebuild the symmetric curvature and check the downhill direction together. |
| Dimension Leviathan | Any of eight equivalent placements can carry the centring constraint. Verify all eight. |
| Flat Prior Phantom | Check the two specified factors separately. Equal products alone could conceal a reversed assignment. |
| Overdispersion Ogre | Decompose variation before choosing a divisor. The practice jars cannot mutate the board. |
| Divergence Djinn | Check the decaying sequence and both tail channels. A matching sum alone is insufficient. |
| Overfit Kraken | Exclude old outcomes, check the combining rule, then the comparison. |
| Confounder | Both populations need the requested composition before choosing a stream. |
| Mediator Mimic | Check signed gains and route isolation independently. |
| Collider Golem | Count double admissions once and leave rejected records outside the denominator. |
| Simpson’s Chimera | Restore and balance both arms. Distinguish a changed mix from proof of causation. |

## Player scenarios

New and returning voyages, desk from a partly completed case, failed checkpoint, repeated misses, hints, delayed retrieval and review backlogs, pre-gate exploration, wrong-order discoveries, no-witness council and completed reload are covered by the browser routes and deterministic progress fixtures. Skill-level personas are proxies only. Unfamiliarity, engagement, fatigue, colour discrimination and long-term transfer require humans. No human sessions occurred.

## What the evidence can resolve

| Question | Examination and judgement |
|---|---|
| Can players orient themselves without turning the sea into a checklist? | Walks with and without residents use the same terrain. At full access, 81.5%, 82.7%, 76.1% and 85.2% of reachable tiles respectively lie within six cardinal steps of a destination. Lattice and Reef have one and two local clusters under the survey definition. These are proximity counts. Geometry and route tests passed. Density alone is insufficient reason to move an actor. |
| Do props look attached to the terrain? | Reviewed the 35 room sheets, four jetties, eight port variants and previous comparisons for 12 restored sites. Structure tests inspect both wings of all 16 entrances, dry footing, four ferries, the skiff and bounding commands for 25 tableaux. Ground tests use visible alpha at the bottom of supports, including gaps. Scenery checks cover banks, vegetation, building clearances and walking lanes. New missing-art checks render the actual fallback canvases and sample their ground contacts. |
| Do graphics signal a real change? | The lamp uses the recorded, repaired or simulated strip at Lantern Point. The harbour house does not receive that signal. A label in the notes identifies the practice lamp. Timing, rest poses and restoration checks accompany the art review. Examined cast and rig comparisons and enlarged all prism and gold Gremlin poses. Earlier static comparison sheets can predate restorations, so current runtime selection takes precedence. |
| Are the islands different in educational purpose? | Driftwood joins observation to prediction. The Lattice tests transform order and equivalence. Reef repeatedly separates model behaviour from observed evidence. The Keys distinguish a graph edit, a statistical adjustment and an intervention. The corresponding validator runs cover 16, 54, 64 and 43 prediction steps and 12, 48, 56 and 36 worked examples including links. Initial-state checks, seeded numerical references and full-course instrument traversal complement the authored claims. |
| Can a story choice erase evidence? | The Knocking Below follows an item through named witnesses. Salt on His Boots permits a later appeal. Both pre-pass and post-amendment branches were exercised. All story choices and valid arrangements in the enumerated paths terminate with prerequisites supplied. The council checks cover ordinary witnesses, missing witnesses, alternative orders and the morning after. Dialogue selection passed. Human readers must judge repetition and emotional payoff. |
| Is the game usable in silence? | Searched tracked media and runtime playback paths. There is no authored soundtrack, ambience, speech, mixer or required auditory cue. The scene, evidence and reward messages carry the information. An audio layer has no existing asset or player evidence to justify production work. |
| How far do the engineering checks go? | Source review followed server startup, loopback and same-origin rules, data loading, writer sequence, backup rotation, rendering caches, timers, event cleanup and visibility transitions. The game and study app share widgets, engine and lesson loading, with distinct save paths. Targeted fixes kept these boundaries. No new dependency, telemetry or network service was required. No claim of a penetration test or exhaustive hostile input coverage. |

The full matrix is a combination of generated inventories, source review, accelerated whole-game runs and targeted visual probes. The per-step manifest is the source inventory. The linked route survey lists each placement. Actor names, story actions and file families appear in the evidence index. Secondary tooltips, all possible restoration combinations, every display theme and all input/browser combinations were not individually inspected. Mobile tests used emulation.
