# Saltstone Customs · Wave 2A

## What the desk remembers

The register at the Strand stones and the field Journal share one view. The page carries one new margin note per completed Saltstone lesson. A pinned keel index stays pinned until the player selects **Rubbing**. The Heron’s earlier pencil decision survives. The workbench accepts the earlier ordering puzzle’s safe partial sequences. The four saved actions remain `boots/cloth`, `boots/glass`, `boots/clean` and `boots/appeal`.

The Basilisk’s third fragment unlocks **The second stamp** even on an earlier voyage. The player can try either catalogue slot and lift the punch. Only a deliberate change writes `game.quests.harbour.accession`. The available specimen changes when Sella appeals. Previously earned evidence remains visible in either order. The punch establishes a second slot. Neither its contents nor the identity of a wearer follows from that fit.

The three teaching plates use temporary controls. Reopening them restores the underlying records. The nets reproduce the last completed Flats experiment or a labelled practice set. The bell plate uses one and thirty independent draws per replicate. The Copyist’s tracing uses the lesson’s first 2,000 shuffles. See the [source review](saltstone-learning.md).

## Reproducible checks

Run from the repository root with the installed Chromium. Each script uses temporary game data.

```sh
node game/tools/audit-campaign.mjs
node game/tools/audit-doors.mjs
node --test --test-isolation=none --test-reporter=spec game/test/*.test.mjs test/engine/*.test.mjs test/content/*.test.mjs
export OCTOPI_TEST_SHOTS=/tmp/octopi-salt-qa
for check in salt-desk salt-lessons quests customs-lamp doors campaign pilot-debrief voyages scene finals world
do
  .pixi/envs/default/bin/python "game/tools/check-$check.py" || break
done
```

- **Returning pilot** — visit the actual stones, complete the Librarian’s commission and return with and without the cloth. Check one new interpretation, no duplicated rewards and the original pencil decision.
- **Sella first** — visit before the guardian. Try the cloth dry, reset, interrupt after rinsing and again after aligning the impressions. Return the rubbings, then play the lamp on a narrow touch screen.
- **Field riddles first** — enter without F02 or Sella. Resume an invalid dial arrangement, repair the pools, compare the Archive specimen, then return after the appeal. Check that the selected slot is unchanged.
- **Earlier victories** — reload all four completed islands. Verify the campaign comparison notes, council and prior Harbour choices across isolated voyages.

## Unfamiliar-player gate before Wrecklight

Give separate players a fresh voyage or a copy of the pilot save. Keep the route descriptions above out of view. Ask them to investigate the inspector’s record and stop after the Basilisk. Observe the first lead followed, any mistaken destination, requests for help, use of each source and where they think they are finished.

After play, ask what changed their reading of the register, whose account they trusted, why the stamp deserves another look, and what it cannot establish. Ask them to distinguish the three tools by their marks. Ask whether multiplying the stage catch reaches the deep water, what one mark on each plate represents, and which assumption permits a shuffle. Record unaided answers separately from prompted ones.

Several days later, use new problems involving a volunteer survey, a distribution of factory batch averages and an experiment assigned within pairs. Ask for the reasoning before offering hints. Compare against the earlier route and revise navigation or interpretation failures before Wave 2B. Automated checks establish reachability and calculation parity. Unfamiliar-player and delayed-transfer results are pending.
