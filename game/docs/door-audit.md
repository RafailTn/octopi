# Riddles available before each boss

Run `node game/tools/audit-doors.mjs` from the repository root to reproduce this table. It follows the four islands in campaign order, with a fresh counter for each door. Regions include the rooms in the current boss’s territory through the district containing its chamber. Later gates remain shut. Linked copies, reviews, trials, carryover and other territories contribute nothing to these counts.

Each row passed three separate first-victory checks with two distinct local visits. The checks use only graded riddles with all skippable practice omitted, only completed local commissions, or only field riddles. Graded counts assume a correct first attempt without assistance. The field posts column counts reachable keepers and speaking tubes, not additional questions.

| Door | Commissions | Graded | Without skippable practice | Required | Field posts |
| --- | ---: | ---: | ---: | ---: | ---: |
| Broken Beacon | 2 | 10 | 10 | 10 | 3 |
| The Net Loft | 3 | 18 | 18 | 15 | 5 |
| Saltstone Customs | 3 | 15 | 15 | 15 | 3 |
| Wrecklight Keep | 4 | 22 | 22 | 20 | 4 |
| Prism Vault | 7 | 39 | 32 | 10 | 7 |
| The Still Engine | 11 | 61 | 49 | 15 | 11 |
| Meridian Spire | 11 | 64 | 53 | 20 | 11 |
| Frost Observatory | 8 | 45 | 37 | 25 | 9 |
| The Hollow Kiln | 8 | 41 | 33 | 10 | 8 |
| Spore Cathedral | 4 | 22 | 18 | 15 | 5 |
| The Spiral Cistern | 10 | 50 | 40 | 20 | 10 |
| The Sunken Forge | 15 | 86 | 71 | 25 | 15 |
| The Bell Sluice | 4 | 22 | 18 | 10 | 5 |
| Courier Tower | 7 | 43 | 37 | 15 | 7 |
| The Blind Registry | 13 | 79 | 66 | 20 | 14 |
| The Sunspire | 9 | 54 | 45 | 25 | 9 |

Broken Beacon and Saltstone Customs have exactly the required number of graded questions. Missing an answer does not block the first victory. Finish two different local commissions, or ask for **Field riddles** and switch keepers after three attempts. Field questions continue with new numbers after a mistake. Subsequent laps raise the solve target and require the riddle route.
