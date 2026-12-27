import { rosters } from './keepers.js';

// Each keeper has a private greeting, a way of asking for a prediction,
// and a response to a correct answer. The other lines belong to the island.
const scripts = {
  maths: [
    ['The telescope found you before you reached the stairs.', 'Mark where you expect the next light to appear.', 'There. Exactly where you marked it.'],
    ['One of my eyes sees a different sky. I have yet to find which.', 'Choose what all my eyes should see.', 'For once, every eye agrees.'],
    ['I froze the last calculation halfway through. You can still see the chalk.', 'Make your guess before the frost covers the board.', 'The ice is clear again.'],
    ['I measure by the sound the points make when they touch.', 'Set the dividers where you think they belong.', 'Two points. One clean note.'],
    ['At the last eclipse, the congregation left its shadows here.', 'Which part will stay in the light?', 'The crescent holds.'],
    ['A crack appeared in my mask the last time someone guessed in silence.', 'Say what you expect, even if your voice shakes.', 'No new cracks.'],
    ['Look through me. That second figure is also you.', 'Which image will survive the turn?', 'The images coincide.'],
    ['Six faces. On one of them the snow falls upward.', 'Choose before I turn the cube.', 'The last face confirms it.'],
  ],
  modelling: [
    ['Count the rings in my antlers. One for each winter the forest forgot.', 'What will the next ring tell us?', 'I shall cut a notch for that.'],
    ['I shook my veil over an empty dish. By morning it had a history.', 'What do you expect to grow?', 'Just as you predicted.'],
    ['This jar was sealed before I was born. Something inside is still taking notes.', 'Tell me what you expect before I lift the glass.', 'The specimen agrees.'],
    ['Press your ear to the hollow. You can hear the rain of a hundred years.', 'Predict the next sound.', 'The roots carry the same answer.'],
    ['The eyes on my wings stay open when I sleep.', 'What pattern would you expect to see?', 'The wings match.'],
    ['My last visitor left a field notebook. The cover was indigestible.', 'What would you write on the next page?', 'That entry is worth keeping.'],
    ['I have labelled every living thing here. Something keeps changing the labels.', 'Predict the observation before you read the tag.', 'Leave that label in place.'],
    ['There were three lights in the marsh. Now there are four. Do not follow the fourth.', 'Where should the light appear next?', 'The lantern burns steady.'],
  ],
  causal: [
    ['This engine ran for a year after I removed its heart.', 'Which part will move first?', 'The teeth engage.'],
    ['I arrived yesterday. My hands are still on their way.', 'What will happen on the next stroke?', 'On the stroke.'],
    ['I bring messages from bridges that have yet to be built.', 'What news should I carry back?', 'I will set that in brass.'],
    ['The blade swings even when the tower stands still.', 'Name the outcome before the blade falls.', 'A clean cut.'],
    ['My strings were cut long ago. Why does my hand still rise?', 'What would change if I pulled here?', 'That thread is free.'],
    ['I forge keys for doors that open only from the other side.', 'Which shape will fit?', 'The lock turns.'],
    ['My orders came through a broken wire. I guard both ends.', 'Trace the order before you act.', 'The signal comes through.'],
    ['I can turn the glass over. I cannot make the same grain fall twice.', 'What would happen on a second turn?', 'The sands bear you out.'],
  ],
};

const local = {
  maths: ['observatory', 'Check the construction from another angle.', 'The stars have shifted. Does the rule still hold?', 'Look again at the first assumption.'],
  modelling: ['field station', 'Change one setting and watch the observations.', 'A fresh specimen. Does the same explanation fit?', 'Check the observations against your prediction.'],
  causal: ['workshop', 'Change the mechanism and trace the result.', 'The machinery is unfamiliar. Trace the connections.', 'Follow the links again, one at a time.'],
};

export const islandVoices = {};
for (const [island, lines] of Object.entries(scripts)) {
  const [place, explore, transfer, wrong] = local[island];
  lines.forEach(([greeting, hook, right], cell) => {
    const label = rosters[island][cell];
    islandVoices[label] = {
      label, pace: 21 + cell, pause: 130 + cell*13, motion: ['still','sway','bob'][cell%3],
      greetFirst: [greeting + ' You came for “{title}”.'],
      greetAgain: ['Welcome back to the ' + place + '. I kept your place in “{title}”.'],
      greetDone: ['“{title}” again. What do you remember without looking?'],
      intro: ['Here is the question I keep.'], hook: [hook], explore: [explore],
      name: ['Remember the name of what you just saw.'], example: ['Follow the steps with me.'],
      practice: ['Try it alone this time.'], transfer: [transfer], recap: ['What will you remember when the fog returns?'],
      right: [right], wrong: [wrong],
      finishLearned: ['{right} of {of} on the first try. You have learned it.'],
      finishPractised: ['{right} of {of} on the first try. Come back for more practice.'],
      farewell: ['Mind the path out of the ' + place + '.'], leave: ['The page will wait for you.'],
    };
  });
}
