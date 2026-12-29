import { rosters } from './keepers.js';

// Each keeper has a private greeting, a way of asking for a prediction,
// and a response to a correct answer. The other lines belong to the island.
const scripts = {
  maths: [
    ['The telescope found you before you reached the stairs.', 'What do you expect to see? I’ll uncover the lens in a moment.', 'There. Exactly where you marked it.'],
    ['One eye sees a different sky. I still can’t tell which one.', 'My eyes disagree. What do you predict?', 'For once, every eye agrees.'],
    ['I froze the last calculation halfway through. You can still see the chalk.', 'Make your guess before the frost covers the board.', 'The ice is clear again.'],
    ['I measure by the sound the points make when they touch.', 'Before we measure, what do you expect?', 'Two points. One clean note.'],
    ['At the last eclipse, the congregation left its shadows here.', 'Make a prediction while we still have light.', 'The crescent holds.'],
    ['A crack appeared in my mask the last time someone guessed in silence.', 'Say what you expect, even if your voice shakes.', 'No new cracks.'],
    ['Look through me. That second figure is also you.', 'What do you expect to find on the other side?', 'The images coincide.'],
    ['Six faces. On one of them the snow falls upward.', 'Choose before I turn the cube.', 'The last face confirms it.'],
  ],
  modelling: [
    ['Count the rings in my antlers. One for each winter the forest forgot.', 'What do you think the evidence will show?', 'I shall cut a notch for that.'],
    ['I shook my veil over an empty dish. By morning it had a history.', 'What result do you expect?', 'Just as you predicted.'],
    ['This jar was sealed before I was born. Something inside is still taking notes.', 'Tell me what you expect before I lift the glass.', 'The specimen agrees.'],
    ['Press your ear to the hollow. You can hear the rain of a hundred years.', 'Tell me your prediction. The hollow will keep it safe.', 'The roots carry the same answer.'],
    ['The eyes on my wings stay open when I sleep.', 'What pattern would you expect to see?', 'The wings match.'],
    ['My last visitor left a field notebook. The cover was indigestible.', 'What would you write on the next page?', 'That entry is worth keeping.'],
    ['I have labelled every living thing here. Something keeps changing the labels.', 'Predict the observation before you read the tag.', 'Leave that label in place.'],
    ['There were three lights in the marsh. Now there are four. Do not follow the fourth.', 'What do you predict? I’ll keep the lantern steady.', 'The lantern burns steady.'],
  ],
  causal: [
    ['This engine ran for a year after I removed its heart.', 'Make a prediction before we test it.', 'The teeth engage.'],
    ['I arrived yesterday. My hands are still on their way.', 'What do you predict? Take all the time you need.', 'On the stroke.'],
    ['I bring messages from bridges that have yet to be built.', 'Tell me your prediction before I fly back.', 'I will set that in brass.'],
    ['The blade swings even when the tower stands still.', 'Name the outcome before the blade falls.', 'A clean cut.'],
    ['My strings were cut long ago. Why does my hand still rise?', 'What do you think will happen?', 'That thread is free.'],
    ['I forge keys for doors that open only from the other side.', 'What’s your prediction? Let’s see if it fits.', 'The lock turns.'],
    ['My orders came through a broken wire. I guard both ends.', 'What result do you expect? I’ll wait for your signal.', 'The signal comes through.'],
    ['I can turn the glass over. I cannot make the same grain fall twice.', 'Tell me what you expect before I turn the glass.', 'The sands bear you out.'],
  ],
};

const local = {
  maths: ['observatory', 'Check the construction from another angle.', 'The stars have shifted. Does the rule still hold?', 'Look again at the first assumption.'],
  modelling: ['field station', 'Try the controls and watch the results.', 'A fresh specimen. Does the same explanation fit?', 'Check the observations against your prediction.'],
  causal: ['workshop', 'Try the controls and trace what changes.', 'The machinery is unfamiliar. Trace the connections.', 'Follow the links again, one at a time.'],
};

export const islandVoices = {};
for (const [island, lines] of Object.entries(scripts)) {
  const [place, explore, transfer, wrong] = local[island];
  lines.forEach(([greeting, hook, right], cell) => {
    const label = rosters[island][cell];
    islandVoices[label] = {
      label, pace: 21 + cell, pause: 130 + cell*13,
      greetFirst: [greeting + ' You came for “{title}”.'],
      greetAgain: ['Welcome back to the ' + place + '. I kept your place in “{title}”.'],
      greetDone: ['“{title}” again. What do you remember without looking?'],
      intro: ['Here’s what I need your help with.'], hook: [hook], explore: [explore],
      name: ['Here’s the idea behind that result.'], example: ['Follow the steps with me.'],
      practice: ['Try it alone this time.'], transfer: [transfer], recap: ['What do you remember without looking back?'],
      right: [right], wrong: [wrong],
      finishLearned: ['{right} of {of} on the first try. You have learned it.'],
      finishPractised: ['{right} of {of} on the first try. Come back for more practice.'],
      farewell: ['Mind the path out of the ' + place + '.'], leave: ['The page will wait for you.'],
    };
  });
}
