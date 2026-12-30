import { islandVoices, correspondence } from './island-voices.js';
// The cast: who speaks on the islands and how. Each character has a few
// adjectives, a want, a way of treating the traveller and one verbal habit,
// and their voice shows in the text itself: how fast it types (pace, ms per
// character) and how long it rests at punctuation (pause).
// Lines are picked deterministically, so the same moment
// always gets the same line.
//
// Tone: personality comes from word choice and rhythm. No exclamation marks,
// no hype, no praise for speed or confidence (see the README). Placeholders:
// {title} lesson title, {district}, {n}, {right}, {of}, {name}.

import { RNG } from '../../engine/rng.js';

const KEEPERS = {
  heron: {
    label: 'Heron Archivist', pace: 26, pause: 220,
    traits: 'precise, dry, impatient with vagueness; wants every claim filed with its evidence; respects a committed guess',
    greetFirst: ['Hm. A traveller. Stand there, where the light is. I keep “{title}”, and I keep it properly.', 'You will want this shelf, “{title}”. Everyone does, eventually. Few read it carefully.'],
    greetAgain: ['Back. Good. “{title}” has not moved, and neither have I.', 'You again. Your page in “{title}” is where you left it. I checked.'],
    greetDone: ['“{title}”. Filed under finished. You may read it again; repetition is not a sin.', 'You have been through this shelf. Re-reading is how the ink sets.'],
    intro: ['Here’s the entry I need you to check.'],
    hook: ['Make your prediction. I’ll keep it on file.', 'What do you expect the record to show?'],
    explore: ['Try the controls. Which readings change?', 'Watch the readings as you adjust the settings.'],
    name: ['What you just saw has a name. File it.', 'Here is the proper term. Use it from now on.'],
    example: ['Follow this example one line at a time.', 'Watch the method. Every line earns the next.'],
    practice: ['Your turn. Check your working.', 'Take a close look at the figures.'],
    transfer: ['Same idea, different shelf. Do you recognise it in a new binding?', 'The cover is new. The idea inside is not.'],
    recap: ['Summarise. Briefly. Accurately.', 'Before you go: what belongs in the margin?'],
    right: ['Correct. Filed.', 'Yes. That is the entry.', 'Right. I will note it.'],
    wrong: ['Check the evidence once more.', 'That doesn’t match the record.', 'Hm. Let’s check your reasoning.'],
    finishLearned: ['{right} of {of} on the first try. That goes in the permanent collection.', 'Learned. The shelf is yours now, and so is the habit.'],
    finishPractised: ['{right} of {of} on the first try. I’ve marked this for more practice.', 'I’ve filed the questions for review.'],
    farewell: ['Go on, then. Mind the damp pages.', 'Leave it as you found it. I will know.'],
    leave: ['Stopping halfway. Your place is marked.', 'Very well. I will keep the page open.'],
  },
  crab: {
    label: 'Hermit Crab', pace: 18, pause: 120,
    traits: 'fussy, anxious, kind; wants the scrolls in order; apologises too much and clicks when nervous',
    greetFirst: ['Oh. Oh, a visitor. Sorry, the scrolls are, um, mostly in order. This one is “{title}”.', 'Oh, hello. You want “{title}”? I shelved it myself. Twice.'],
    greetAgain: ['You came back. Sorry, I mean, good. Your scroll is right here, “{title}”.', 'Oh, it is you. I kept your place in “{title}”. I checked it every hour.'],
    greetDone: ['You finished “{title}” already. I was so worried for nothing. Again, if you like?', 'This one is done, I think. Sorry, I know it is. Read it again anyway?'],
    intro: ['Oh, here’s the part I need help with.', 'I’ve marked the question. Twice, just in case.'],
    hook: ['What do you think will happen? It’s fine to guess.', 'Make a prediction. I’ll keep it between us.'],
    explore: ['Try the controls. Gently, please.', 'Change a setting and see what happens.'],
    name: ['This is what it is called. Sorry, I should have said sooner.', 'It has a proper name. Here.'],
    example: ['Here is one done properly. I copied it very carefully.', 'One worked out, line by line. I checked each line. Twice.'],
    practice: ['Your turn. Take your time. Sorry, take as long as you need.', 'One for you. No rush.'],
    transfer: ['Same idea, different shell. Can you spot it?', 'Try what you learned on this one.'],
    recap: ['Can you say it back? So I know I explained it all right.', 'What will you take with you? Sorry, just checking.'],
    right: ['Yes. Oh good. Yes.', 'That’s it. I can stop worrying.', 'Right. Phew.'],
    wrong: ['Oh, that doesn’t quite work.', 'Let’s check it together.', 'I think we missed something.'],
    finishLearned: ['{right} of {of}. You learned it. I knew you would. I worried anyway.', 'All in order. Sorry, I mean, well done.'],
    finishPractised: ['{right} of {of} on the first try. I’ll keep the scroll handy for practice.', 'There’s more to practise. Would you come back soon?'],
    farewell: ['Bye. Sorry. Bye.', 'Mind the steps. They’re slippery. Sorry.'],
    leave: ['Oh. Okay. I’ll keep your place. Sorry.', 'That’s fine. I’ll mark the scroll. Twice.'],
  },
  turtle: {
    label: 'Old Turtle', pace: 38, pause: 380,
    traits: 'slow, warm, patient; wants the traveller to understand rather than finish; speaks in proverbs and long pauses',
    greetFirst: ['Ah… sit, sit. The desk is old, but it holds. Today, if you like… “{title}”.', 'A new face… Good. The tide brings readers. This one is “{title}”.'],
    greetAgain: ['You came back… The page waited. Pages are good at waiting.', 'Ah, there you are… “{title}” is just as you left it.'],
    greetDone: ['You know this one… Reading it again is like walking a path you know. You see more.', '“{title}”… finished, yes. But a book is not a door you close.'],
    intro: ['Take your time with this one…'],
    hook: ['Guess first… Even a wrong guess gives the answer somewhere to land.', 'What do you expect… before we look? Say it.'],
    explore: ['Try the controls… one change at a time.', 'Watch what changes… The sea takes its time, too.'],
    name: ['Now… the name for what you saw.', 'Every idea deserves a name… Here it is.'],
    example: ['Let us walk one through… together, slowly.', 'Watch the steps… each one rests on the last.'],
    practice: ['Your turn now… No hurry.', 'Try this one… I will wait.'],
    transfer: ['Same tide… different shore. Try the same idea here.', 'See how far the idea travels…'],
    recap: ['Say it back to me… in your own words.', 'What will you keep… from today?'],
    right: ['Yes… good.', 'Ah… that is it.', 'Mm. Just so.'],
    wrong: ['Not this time… Look here.', 'Mm… not quite. Let us see why.', 'A wrong turn shows the right one… Look.'],
    finishLearned: ['{right} of {of}, first time… It is yours now. Hold it gently.', 'Learned… The shelf is a little brighter.'],
    finishPractised: ['{right} of {of} on the first try… Let’s practise again soon.', 'Sleep on it… We can try again when you’re ready.'],
    farewell: ['Go well… and come back.', 'The tide turns… and so must you. Until next time.'],
    leave: ['Of course… The page will wait.', 'Rest, then… We will continue.'],
  },
  cuttlefish: {
    label: 'Cuttlefish Copyist', pace: 16, pause: 90,
    traits: 'chatty, changeable, curious; wants to copy every book twice; changes colour and its mind mid-sentence',
    greetFirst: ['Oh, hello. I was copying “{title}”. Wait, you can have the original.', 'A reader. Wonderful. Or worrying. No, wonderful. This is “{title}”.'],
    greetAgain: ['You’re back. I’ve gone pink again. Here’s your page in “{title}”.', 'Oh good, I kept your page in “{title}”. Or a copy. Possibly both.'],
    greetDone: ['You finished “{title}”. Shall I get you a fresh copy?', 'I’ve made a second copy of “{title}”. Fancy another look?'],
    intro: ['I marked this bit in red. Or was it blue?', 'Here’s the part I wanted to show you.'],
    hook: ['What do you think will happen? I’ve changed my mind twice.', 'Make a prediction before we check.'],
    explore: ['Try the controls. I’ll copy down what changes.', 'Change a setting. I want to see what happens, too.'],
    name: ['And this, this is its name. I like the name.', 'It has a proper word. I wrote it in three colours.'],
    example: ['Watch how each step follows from the last.', 'Follow along. I’ve copied every step.'],
    practice: ['Your go. I’ll be quiet. Mostly.', 'Your turn. I’m turning blue so I can concentrate.'],
    transfer: ['Same idea, new costume. Like me.', 'Try that idea on a different problem.'],
    recap: ['Tell me in your own words. I want to copy your version.', 'What would you put in the short version?'],
    right: ['Yes. Gold. I’m gold now.', 'That’s exactly it.', 'Right. I’ve gone gold again.'],
    wrong: ['I’ve gone grey. Let’s check that again.', 'That doesn’t quite fit. Let’s see why.', 'Wait, I think we missed something.'],
    finishLearned: ['{right} of {of} first time. Learned. I’m going to copy this moment.', 'Done and learned. I’m every colour at once.'],
    finishPractised: ['{right} of {of} on the first try. I’ll make a fresh copy for practice.', 'More practice, I think. I’ll have copies ready.'],
    farewell: ['See you soon. Or sooner.', 'Off you go. I’ll keep copying.'],
    leave: ['Stopping? Fine. Good. I’ll bookmark it. Twice.', 'Later then. Your page is safe. I copied it.'],
  },
  eel: {
    label: 'Lantern Eel', pace: 30, pause: 300,
    traits: 'cryptic, gentle, a little eerie; wants the traveller to see in the dark; speaks in light and shadow',
    greetFirst: ['A light comes down the corridor. It is you. I hold “{title}” where the dark is deepest.', 'Few swim this far. My lamp is on “{title}”.'],
    greetAgain: ['The lamp remembered you. “{title}” is still lit.', 'You return to the light. Good. The page waited in it.'],
    greetDone: ['You have seen this room by lamplight already. Shadows move. Look again?', '“{title}”. Read once. Each reading casts the light from a new angle.'],
    intro: ['Let me shine some light on the problem.', 'I found this by lamplight.'],
    hook: ['Guess, before the light reaches it.', 'Say what you expect to see. Then I raise the lamp.'],
    explore: ['Try the controls. Watch for small changes.', 'Change a setting and see what comes to light.'],
    name: ['What you saw in the dark has a name. Here.', 'A name, held up to the lamp.'],
    example: ['Follow the light, line by line.', 'One worked through. Each step lights the next.'],
    practice: ['Take the lamp. This one’s yours.', 'Your turn to find the answer.'],
    transfer: ['Another room, the same shape in the shadows.', 'The light changes. The thing does not.'],
    recap: ['What will you carry out of the dark?', 'Say it, and it stays lit.'],
    right: ['The lamp brightens.', 'Yes. Light.', 'There. You see it.'],
    wrong: ['There’s more to see here.', 'Look again in the lamplight.', 'Let’s take a closer look.'],
    finishLearned: ['{right} of {of}, first time. This room stays lit.', 'Learned. The corridor is brighter for it.'],
    finishPractised: ['{right} of {of} on the first try. We’ll need a little more practice.', 'Come back and try again. Lamps need tending.'],
    farewell: ['Go towards the light. It is that way.', 'The lamp stays. You go.'],
    leave: ['The light will wait.', 'Go, then. I will keep the lamp on your page.'],
  },
  seahorse: {
    label: 'Seahorse Cartographer', pace: 20, pause: 150,
    traits: 'adventurous, upbeat in a quiet way; wants every reef mapped; talks in routes, bearings and landmarks',
    greetFirst: ['A traveller. Good. I map ideas. This chart is “{title}”, and it has a few unmarked bits.', 'Ahoy, quietly. You’ve found my chart table. “{title}” is on top.'],
    greetAgain: ['Back on course. Your pin is still in “{title}”.', 'You found your way back. That’s half of navigation. “{title}” awaits.'],
    greetDone: ['You’ve sailed this one. Charts look different the second time out.', '“{title}”. Charted. Want to sail it again and spot what you missed?'],
    intro: ['Here’s what we need to work out.', 'Let’s get our bearings.'],
    hook: ['Make a prediction before we set sail.', 'What do you expect to find?'],
    explore: ['Try the controls and see what changes.', 'Change one setting. What stays the same?'],
    name: ['Here’s the term to remember.', 'I’ve put the name on the chart.'],
    example: ['One route plotted in full. Follow the line.', 'Here’s a voyage worked out leg by leg.'],
    practice: ['Your turn at the helm.', 'Navigate this one yourself.'],
    transfer: ['New sea, same stars.', 'Different coast. Do the old bearings still work?'],
    recap: ['What do you remember from our voyage?', 'What goes in the logbook?'],
    right: ['Spot on the mark.', 'True bearing.', 'That’s the route.'],
    wrong: ['A little off course. Check your bearings.', 'That heading takes us off course.', 'Let’s retrace the route.'],
    finishLearned: ['{right} of {of} first time. That coast is charted.', 'Learned. One more reef on the map.'],
    finishPractised: ['{right} of {of} on the first try. A little more practice should clear the fog.', 'Some fog on the chart still. We can try again soon.'],
    farewell: ['Fair winds.', 'Keep your bearings.'],
    leave: ['Dropping anchor here. Your pin stays in.', 'We’ll put in again later. The chart keeps.'],
  },
  barnacle: {
    label: 'Barnacled Librarian', pace: 24, pause: 260,
    traits: 'gruff, terse, secretly proud; wants silence and proper returns; gives praise grudgingly and short',
    greetFirst: ['Quiet. This is a library. You want “{title}”. Fine.', 'Hmph. A new one. “{title}”. Don’t bend the pages.'],
    greetAgain: ['You. “{title}”. Pick up where you left off.', 'Back. Fine. Your page is marked. Don’t lose it again.'],
    greetDone: ['Finished that one. Reading it again won’t hurt. Much.', '“{title}”. Done. Again, if you must.'],
    intro: ['Read this carefully.', 'This is the part that matters.'],
    hook: ['Make a prediction. Then we check.', 'What’s your prediction?'],
    explore: ['Try the controls. Carefully.', 'Try it. Don’t break it.'],
    name: ['Here is what it’s called.', 'Name. Remember it.'],
    example: ['Worked example. Follow it.', 'Read every line. All of them.'],
    practice: ['Your turn.', 'Try this one.'],
    transfer: ['Different book. Same idea.', 'New context. Same rule.'],
    recap: ['Sum it up.', 'Say it back.'],
    right: ['Right.', 'Hmph. Correct.', 'Yes. Not bad.'],
    wrong: ['Check that again.', 'Look at the evidence.', 'Hmph. Read this carefully.'],
    finishLearned: ['{right} of {of} first time. Learned. …Well done.', 'Learned. Don’t let it go to your head.'],
    finishPractised: ['{right} of {of} on the first try. More practice needed.', 'Keep practising. I’ll save your place.'],
    farewell: ['Go. Quietly.', 'Return what you borrow.'],
    leave: ['Fine. Marked.', 'Go. The page stays.'],
  },
  ray: {
    label: 'Index Ray', pace: 18, pause: 140,
    traits: 'cheerful, orderly, a cataloguer; wants everything numbered and findable; numbers its own sentences',
    greetFirst: ['First, welcome. Second, I keep the index. You’ll find “{title}” right here.', 'A new reader. Welcome. Your card is filed under “{title}”.'],
    greetAgain: ['I found your card for “{title}”. Your place is marked.', 'Welcome back. I kept your place.'],
    greetDone: ['You’ve finished this one. Want another look?', 'I’ve stamped your card for “{title}”. Another pass?'],
    intro: ['Here’s what I need for the index.', 'I’ve marked the entry for you.'],
    hook: ['First, make a prediction. Then we’ll check it.', 'Tell me what you expect. I’ll file it.'],
    explore: ['First, adjust a setting. Then watch what changes.', 'Try the controls. I’ll index what you find.'],
    name: ['Here’s the term to look up.', 'This is the name you’ll find in the index.'],
    example: ['Let’s go through the steps in order.', 'Follow the entries one by one.'],
    practice: ['Your turn. I’ve got a fresh card ready.', 'Try this one yourself.'],
    transfer: ['Try the same idea on a new case.', 'Different section, same idea.'],
    recap: ['What would you put on an index card?', 'One last thing. What did you learn?'],
    right: ['Correct. Filed.', 'That earns a stamp.', 'Yes. I’ll add it to the index.'],
    wrong: ['That entry needs another look.', 'Let’s check the record together.', 'Hold the stamp. Let’s see why.'],
    finishLearned: ['{right} of {of} on the first try. Filed under “Learned”.', 'Learned. New card in the permanent index.'],
    finishPractised: ['{right} of {of} on the first try. Filed for more practice.', 'I’ve marked this one for review.'],
    farewell: ['One last item. Goodbye.', 'Filed. Off you go.'],
    leave: ['Bookmark filed.', 'Paused. Your card is kept.'],
  },
};

const GUARDIAN = {
  label: 'Guardian', pace: 34, pause: 320,
  traits: 'solemn, formal and fair, looking for proof of understanding',
  greet: ['Halt, traveller. I guard the records of {district}.', 'I am the guardian of {district}. Have you studied our records?'],
  waiting: ['Finish two commissions here before you face me.', 'I’ll wait while you finish two commissions in this district.'],
  ready: ['The keepers taught you their methods. I’ll ask you to use them on fresh records.', 'You know the keepers’ records. Let’s see what you make of mine.'],
  frame: ['Consider the evidence carefully.', 'Choose your method.', 'Show me how you would solve this.'],
  right: ['Well chosen.', 'So be it.', 'The guardian nods.'],
  wrong: ['Not so. Mark the reason.', 'That road is closed. Hear why.', 'The guardian does not move.'],
  passed: ['You’ve earned passage. The way stands open.', 'I yield. Go on, and read well.'],
  failed: ['Study the records you missed. I’ll have new ones when you try again.', 'Review the keepers’ methods. Next time, I’ll change the questions.'],
  leave: ['Return when you’re ready.', 'We’ll meet again.'],
};

// All twenty-five swear the same oath. The first line accompanies the
// portrait. The second can be heard again beside the earned district clue.
const gates = {
  foundations: [
    ['My scales weigh every bundle the Archive sends. Who decides what goes in a bundle?', 'I can weigh both leaves. I can’t weigh a name that never reached the page.'],
    ['They brought me a net full of testimony. I’d like you to inspect the mesh.', 'Take the second catalogue number to the Keep. Even an empty shelf has an address.'],
  ],
  maths: [
    ['I laid my lance along the grid. Two survey crews marked two different tips.', 'I’ll mark both spots on the grid. Take the second sighting up the Stair.'],
    ['I set one point of my compasses against the rail every winter. Feel the little pits?', 'My point still fits the old pit. Look how far the mount has travelled.'],
    ['I came up this pass in pieces. The Academy is still arguing over how I fit together.', 'I’ll chalk each axle separately. Let’s see what the gauges can tell apart.'],
    ['I can feel the wind turn against the flat of this blade. The Orrery ought to feel it too.', 'There. A catch in the brass. Carry those survey heights over the pass.'],
    ['Two crews put their readings in my urn. There was a quarrel over which to keep.', 'I’ll tie the two slips together and mark where the wire runs.'],
    ['Plant your feet. I’ll hold the brake while you check the surveyors’ work.', 'The brake will hold. Take a level sight from here and check it against the fleet’s chart.'],
    ['Half my ledger is full of rulers. The other half is how we checked them.', 'The tilt goes in my ledger. That note in the margin goes to the press.'],
    ['The pressman asked me to point my lance along the length of the sky. A curious request.', 'I’ll carry the full plate. You keep the little arrow where we can see it.'],
    ['Three heads, one grain of grit. We’ve each had a turn at the glass.', 'We’ll leave the grain unlabelled. The buoy keeper sent us a record of a different kind.'],
    ['The lens inspector scratches a line across my shield each time a batch goes through.', 'Read both names on the dome. I’ve seen good pilots set out for the wrong Observatory.'],
  ],
  modelling: [
    ['The ink in my book changes with every firing. I keep an old page under the lantern for comparison.', 'I’ll save this page before the next watch comes in. We can check our forecast against it.'],
    ['The Gauge House borrows my staff every spring. Always the same staff, always a new mark.', 'I’ll keep those fresh readings under seal until the forecast is written.'],
    ['I traced the orchard paths on my shield. Someone has added a path to the bell tower.', 'I’ll draw in the pressure bell. That stamp has a very steady hand.'],
    ['Every bed here has its own vine. I’m still cutting last year’s growth off the labels.', 'Leave that village its own plot. I want to see how our next forecast fares there.'],
    ['I drag this chain behind me so I can tell when I’ve crossed my own trail.', 'The heel print fits. I’ll follow the trail to the vessels with you.'],
    ['Wind the crank gently. My chest still holds the heat of the last firing.', 'I know that forge seal. Mind the thread when you lift the mould.'],
    ['The villages sent me one clay figure apiece. Even the smallest has a place on my armour.', 'I can feel a tug on every tier. The threads go down towards the nursery.'],
    ['I kept the nursery watch before I went to sea. We learned to write down exactly what we saw.', 'Three hours alight. That’s as far as my watch goes. Now read what the Specimen Keeper found.'],
  ],
  causal: [
    ['From this rung I can see the gate. I use a model to ask what might have happened.', 'Put the practice gate away. The night book can tell us which came first.'],
    ['The stitching on my cloak follows the dispatch routes. Run a finger along one.', 'I’ll stitch the courier’s route in red, all the way from the bell to the gates.'],
    ['My key opens the records room. The court made me keep a separate book for practice dispatches.', 'That was the practice book. Now check who could send a messenger to the inquiry.'],
    ['The two infirmaries asked me to judge their aim. First I want to see their registers.', 'I’ll lower the bow. We ought to know who came through each door before we judge the physicians.'],
    ['I’ve mapped the outlets from bank to bank. There’s still space for arrows on my chart.', 'I’ll leave room for both directions. My spyglass can’t bring back the missing readings.'],
  ],
};

const MOB = {
  pace: 16, pause: 80,
  traits: 'mischievous, small, cocky; feeds on forgotten ideas',
  spot: ['Oi. You. I’ve got something of yours.', 'Well well. Look who walked into my patch.', 'Stop right there. Riddle time.'],
  carry: ['I found {questions} from “{title}”. Fancy a rematch?', 'I’ve got {questions} from “{title}”. How much do you remember?'],
  frame: ['Remember this one?', 'Go on then. This one.', 'Bet you can’t.'],
  right: ['Ugh. Fine.', 'You remembered. There goes my supper.', 'Hmph. Next.'],
  wrong: ['Ha. Take another look.', 'Caught you. Let’s see why.', 'That one nearly got me, too.'],
  done: ['Fine, fine. Take them back.', 'You win this round.'],
  leave: ['Heading off? I’ll be here.', 'Come back for another round.'],
};

const CREATURE = {
  pace: 22, pause: 160,
  traits: 'nameless, foggy, half-formed',
  rise: ['The reeds rustle. Something made of fog rises with a riddle.', 'The Noise thickens into a shape. It holds a riddle out to you.'],
  frame: ['A question rises from the fog.', 'A riddle drifts out of the Noise.'],
  right: ['The fog thins.', 'A wisp of Noise dissolves.'],
  wrong: ['The fog closes in. Look again.', 'The Noise lingers. Check your reasoning.'],
  done: ['The fog lifts, for now.', 'The Noise drifts back into the reeds.'],
};

const MONSTER = {
  pace: 30, pause: 260,
  taunt: ['Every riddle you forget makes me stronger.', 'Read all you like. You will forget most of it. I am counting on that.'],
  hurt: ['That… stung.', 'You remembered. How irritating.'],
  low: ['Not… yet.', 'I am not finished.'],
};

const KEEPER_KEY = { 'Heron Archivist': 'heron', 'Hermit Crab': 'crab', 'Old Turtle': 'turtle', 'Cuttlefish Copyist': 'cuttlefish', 'Lantern Eel': 'eel', 'Seahorse Cartographer': 'seahorse', 'Barnacled Librarian': 'barnacle', 'Index Ray': 'ray' };

export function keeperVoice(name, remote = false) {
  const voice = islandVoices[name] || KEEPERS[KEEPER_KEY[name]] || KEEPERS.heron;
  return remote ? correspondence(voice) : voice;
}
export function guardianVoice(island, unit) {
  const pair = gates[island]?.[unit];
  return pair ? { ...GUARDIAN, greet: [pair[0]], passed: [pair[1]] } : GUARDIAN;
}
export const mobVoice = () => MOB;
export const creatureVoice = () => CREATURE;
export const monsterVoice = () => MONSTER;
export const ALL_VOICES = { ...KEEPERS, ...islandVoices, guardian: GUARDIAN, mob: MOB, creature: CREATURE, monster: MONSTER };

const fill = (t, vars) => t.replace(/\{(\w+)\}/g, (_, k) => (vars[k] ?? ''));
// One line from a voice's pool, the same for the same seed.
export function line(voice, pool, seed = '', vars = {}) {
  const list = voice?.[pool];
  if (!list?.length) return '';
  return fill(list[new RNG(`${pool}#${seed}`).int(list.length)], vars);
}

// A phase can contain several different tasks. In particular, the first
// reading and the prediction share a phase, as do recall and the recap.
export function keeperCue(voice, step, seed) {
  switch (step.kind) {
    case 'read': return step.phase === 'name' ? line(voice, 'name', seed) : '';
    case 'predict': return line(voice, 'hook', seed);
    case 'explore': return line(voice, 'explore', seed);
    case 'example': return line(voice, 'example', seed);
    case 'recall': return line(voice, 'recap', seed);
    case 'recap': return 'Here are the main points to take with you.';
    case 'table': return 'Fill in each empty cell, then check your answers.';
    case 'order': return 'Use the arrows to put the steps in order.';
    default: return line(voice, step.phase === 'transfer' ? 'transfer' : 'practice', seed);
  }
}
