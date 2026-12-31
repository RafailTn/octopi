# Following the four documents

See the [campaign playtest](campaign-playtest.md) for the routes checked and the limits of automated play.

This guide reveals how to find evidence through the ending. A returning voyage can use previously completed commissions and passed finals immediately. Open **Journal → Investigations** to find the current lead. A locked boss door always needs two distinct local visits for the first victory. Finish all local commissions and solve one field riddle at every speaking tube in the territory. See [the counts for each door](door-audit.md). Each guardian checks the local commissions and speaking tubes in that district. Defeat the boss before challenging the last guardian in its territory. On Driftwood, defeat both district bosses. Then score at least 80% on the checkpoint and solve the final riddle.

After passing a checkpoint, return directly to the guardian for the outstanding riddle. Follow the lead under a completed comparison to find a witness. Turn both margins of a pair of island records to carry a note to the corresponding council hearing. Letters found after signing appear as later correspondence. See the [continuity review](lore-review.md) for examples.

## On the island

After free recall, open the keeper’s comparison. Experiment with both settings, then return to the same district in the Journal to try them again. A visiting record shares its original lesson result. Talk to the people nearby and compare field notes once the relevant evidence is available. You can meet a witness first or come back with a document. The witness can change the interpretation without changing a grade.

With two records in a district, unfold its exhibit. Move the control and read the observation before deciding which claim survives. A mistaken claim gives feedback. Only a supported finding is filed. A completed file keeps the practice device available. At a boss, turn the [chamber instrument](chamber-optics.md) over to inspect its workings before testing it.

| Place | What to try | What to ask |
| --- | --- | --- |
| Driftwood Isle | Bring the Harbour register through [Saltstone Customs](saltstone-playtest.md). Follow F09–F12 to Wrecklight. Compare the Postman’s copies, the Hydra’s alarm model and the Court guardian’s catalogue number. Align the strip with the roll and reconsider your first note. | How many independent reports could have reached the clerk? |
| The Lattice | Level the sight, restore the discarded leaf and compare the independent buoy reading. | Did the frame move? Could a small component matter to the coast? |
| Golem Reef | Unwind the forecast spool and inspect the receipt. Follow Ember back to the Foundry. | Which possible futures reached the printer? Who could have read them? |
| Arrowhead Keys | Read the night book in time order. Reverse the pressure across the outlets before changing the gate order. | What was already happening when the operator intervened? |

A fourth boss supplies a complete document. Passing all the island’s guardians as well resolves the case. **Across the water** opens for each pair of resolved cases. Read both sources, try the paired instrument and turn both margins to the light. Check the same pair after a [side story](side-stories.md). The common seal can establish custody without establishing intent.

## The Observatory

Resolve all four cases and select **Sail to the Forgotten Observatory** in Investigations. Inspect the records at each of the six hearings. Optional witnesses can give context. A voyage with no interviews can still finish. Reopen the minutes after leaving and returning. At the last wheel, distinguish the surviving order from a simulation that requires a missing water level.

After sunrise, look for **First morning** in the Journal or Observatory. Replies come from residents you have met. Visit an unfamiliar resident, complete an unfinished story and check the correspondence again. The ending stays complete.

## Verification

Run from the repository root with Node and, for the browser checks, Python with Playwright and Chromium installed. Use disposable profiles. The browser scripts start local servers with temporary saves.

```sh
node --test --test-isolation=none game/test/*.test.mjs test/engine/*.test.mjs test/content/*.test.mjs
node game/tools/audit-doors.mjs
node game/tools/audit-campaign.mjs
node game/tools/study-sources.mjs > /tmp/octopi-study-sources.tsv
export OCTOPI_TEST_SHOTS=/tmp/octopi-campaign
mkdir -p "$OCTOPI_TEST_SHOTS"
OCTOPI_ALL_INSTRUMENTS=1 python game/tools/check-instruments.py
for check in campaign-studies exhibits record-tables campaign doors quests concordance voyages memory world
do
  python "game/tools/check-$check.py" || exit 1
done
```

The [independent adaptation review](teaching-review.md) explains the scope of the book checks. The browser exercises use prepared states to cover distant points in the campaign. The 24 island orders are simulated in the automated tests. Frame times from one Chromium installation cannot establish performance on low-end hardware.

For unfamiliar-player sessions, give each player an unmarked save and no route instructions. Record their first independent lead, where they seek help and which person or record they cite. Ask them to identify a face outside its usual setting. After the hearing, ask what they still cannot know. Several days later ask for an unaided explanation using a new example of selection, compression, forecast uncertainty or confounding. Record hints separately. These sessions, physical-device testing and an independent passage-by-passage academic review remain open.
