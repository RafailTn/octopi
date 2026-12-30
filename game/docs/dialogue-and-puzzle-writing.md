# Writing dialogue and puzzles for Octopi

The most useful question for an editor is **“Could a player explain what to do before they know how to solve it?”** The keeper can sound like an archivist, a sailor or a nervous crab. The player still needs to know which group to count, which control to move or which claim to judge.

## What other games do

| Reference | What the player sees | How to use it here |
| --- | --- | --- |
| [Professor Layton and the Curious Village, Nintendo manual, pp. 16–19](https://csassets.nintendo.com/noaext/image/private/t_KA_PDF_MIN/DS_Layton_Village?_a=DATAg1AAZAA0#page=9) | A conversation leads to a puzzle. The puzzle has its own instructions, an input method and optional hints. | Let dialogue introduce the stakes. Put the facts and the question together so the puzzle also makes sense in review. Name controls exactly as they appear. |
| [The Evolution of Trust, Nicky Case’s game script](https://ncase.me/trust/words.html) | The opening explains what the coin machine does, defines both actions, fixes the other player’s move and asks what you would do. The result follows the choice. | Give the rule in everyday language. Change one condition, ask for a prediction and let players see the consequence. Keep the explanation out of the prediction. |
| [inkle’s ink tutorial, the writing system used for 80 Days](https://www.inklestudios.com/ink/web-tutorial/) | The author can choose which words appear on a button and which appear in the story after selection. The tutorial also shows how to retire a topic after it has been asked. | Use a short verb for an action and a question for a conversation topic. Let the witness respond in character. Check what the player has actually heard before referring to it again. |

These are observations about how the games present choices. Whether a first-time Octopi player understands a particular question still needs a playtest.

## Examples from the game

**The Signalman’s Coin.** The old brief asked, “What does ‘the probability of heads is 0.5’ promise the watch during a streak?” The new brief sets the scene and asks about one event.

> At Lantern Point the signalman tosses a fair coin to choose between two signals. After several heads in a row, does the chance of getting tails on the next toss change?

The important distinction is between the next toss and the proportion over many tosses. The next step can ask about that proportion separately.

**The inspection lamp.** “Set the marked pool to 2% of arrivals” left the player to infer whether to enter a percentage or a head count. The revised task starts with “All three dials count people.” It gives the number of travellers and labels the groups used to calculate True flags and False flags. The arithmetic is still the player’s job.

**The gate.** Finishing two commissions unlocks the checkpoint. Only answers correct on the first attempt without help count towards the target. Reaching the target unlocks a final riddle. When that riddle is pending, tell the player their score is saved and how to resume.

**The district exhibit.** A locked exhibit used to ask the player to collect records without saying where they came from. It now explains that each commission finished in the district gives one record. After the player files a conclusion, the choice prompt disappears.

## Editing checklist

- Read the complete exchange aloud, including the keeper’s cue and button labels. A reading and a prediction can share a phase. Use the actual step kind to decide whether to ask for a response.
- In questions about a fraction, identify the reference group. “Among flagged manuscripts” and “among corrupt manuscripts” lead to different answers.
- Preserve conditions that change the mathematics, such as independence, sampling without replacement, a fixed comparison group or a **squared** distance.
- Check the units against the input. Say whether a player should enter a count, fraction, percentage, percentage-point difference or dial setting. If order matters, say so before the player selects a piece.
- Explain the idea behind the next decision. Save the answer and worked solution for feedback. A shared hint must be accurate for every question where it can appear.
- Read a generated example with the numbers filled in. Try the same question from a review or checkpoint without the conversation that introduced it.

## Scientist replies

Write the whole exchange in the scientist’s voice. Give the player one clear idea and a question that requires them to use it. A rare scientist can also explain a tempting mistake. A legendary scientist asks a different question and offers a separate example through **Show me on the slate**. A player should understand the hint even with the slate closed.

Keep the five parts of each teaching card together in the subject’s `game/lib/hint-*.js` file. They are the idea, the additional explanation, the first question, the parallel example and the legendary question. Use a separate scene in `game/lib/hint-voices.js` when a character has something particular to say about one exercise. Keep the historical field note separate.

Try the question with a wrong idea in mind. Does the exchange explain what to reconsider? Can you still solve it by copying the hint without understanding it? If so, rewrite the hint. Never use the answer key or manipulate an assessed control. A checkpoint can reuse a step key while changing the mathematics, so read the generated prompt in both directions. A review has to work without earlier dialogue.

## Verification

Run these checks from the repository root.

```sh
node game/tools/validate.mjs
node game/tools/audit-campaign.mjs
node game/tools/audit-hints.mjs
node game/tools/audit-stories.mjs
node --test --test-isolation=none game/test/*.test.mjs test/engine/*.test.mjs test/content/*.test.mjs
```

The validator covers lesson appearances and trial banks. The campaign audit checks the ledger and graded steps. The story audit exercises dialogue states, quest choices and generated field riddles, including checks for empty lines and unresolved substitutions.

For a first-time playtest, show the coin brief, the inspection dials and a locked gate. Before each attempt, ask the player what they think they need to do, what they would enter or select, and what they expect to happen next. Record the first phrase they need to reread. If they can state the task but get the answer wrong, check their reasoning before changing the wording.
