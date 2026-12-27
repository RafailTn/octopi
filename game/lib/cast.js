import { islandVoices } from './island-voices.js';
// The cast: who speaks on the islands and how. Each character has a few
// adjectives, a want, a way of treating the traveller and one verbal habit,
// and their voice shows in the text itself: how fast it types (pace, ms per
// character), how long it rests at punctuation (pause), and how the portrait
// moves (motion). Lines are picked deterministically, so the same moment
// always gets the same line.
//
// Tone: personality comes from word choice and rhythm. No exclamation marks,
// no hype, no praise for speed or confidence (see the README). Placeholders:
// {title} lesson title, {district}, {n}, {right}, {of}, {name}.

import { RNG } from '../../engine/rng.js';

const KEEPERS = {
  heron: {
    label: 'Heron Archivist', pace: 26, pause: 220, motion: 'still',
    traits: 'precise, dry, impatient with vagueness; wants every claim filed with its evidence; respects a committed guess',
    greetFirst: ['Hm. A traveller. Stand there, where the light is. I keep “{title}”, and I keep it properly.', 'You will want this shelf, “{title}”. Everyone does, eventually. Few read it carefully.'],
    greetAgain: ['Back. Good. “{title}” has not moved, and neither have I.', 'You again. Your page in “{title}” is where you left it. I checked.'],
    greetDone: ['“{title}”. Filed under finished. You may read it again; repetition is not a sin.', 'You have been through this shelf. Re-reading is how the ink sets.'],
    intro: ['The question on the cover reads:', 'The first line of the catalogue entry asks:'],
    hook: ['Commit to a guess. A vague one does not count.', 'Before the page opens: your guess, in ink.'],
    explore: ['Handle the instrument. Note what changes and what does not.', 'Touch it. Then tell me what it did, precisely.'],
    name: ['What you just saw has a name. File it.', 'Here is the proper term. Use it from now on.'],
    example: ['One worked entry. Follow each line; skip none.', 'Watch the method. Every line earns the next.'],
    practice: ['Your turn. Show your working, at least in your head.', 'A clean question. Answer it cleanly.'],
    transfer: ['Same idea, different shelf. Do you recognise it in a new binding?', 'The cover is new. The idea inside is not.'],
    recap: ['Summarise. Briefly. Accurately.', 'Before you go: what belongs in the margin?'],
    right: ['Correct. Filed.', 'Yes. That is the entry.', 'Right. I will note it.'],
    wrong: ['No. Look again at what is given.', 'Not filed. Here is why.', 'Hm. Read it once more, slowly.'],
    finishLearned: ['{right} of {of} on the first try. That goes in the permanent collection.', 'Learned. The shelf is yours now, and so is the habit.'],
    finishPractised: ['{right} of {of} first time. Practised, not learned. Come back in a few days.', 'Not yet settled. The questions will find you again tomorrow.'],
    farewell: ['Go on, then. Mind the damp pages.', 'Leave it as you found it. I will know.'],
    leave: ['Stopping halfway. Your place is marked.', 'Very well. I will keep the page open.'],
  },
  crab: {
    label: 'Hermit Crab', pace: 18, pause: 120, motion: 'bob',
    traits: 'fussy, anxious, kind; wants the scrolls in order; apologises too much and clicks when nervous',
    greetFirst: ['Oh. Oh, a visitor. Sorry, the scrolls are, um, mostly in order. This one is “{title}”.', '*click click* Sorry. Hello. You want “{title}”? I shelved it myself. Twice.'],
    greetAgain: ['You came back. Sorry, I mean, good. Your scroll is right here, “{title}”.', 'Oh, it is you. I kept your place in “{title}”. I checked it every hour.'],
    greetDone: ['You finished “{title}” already. I was so worried for nothing. Again, if you like?', 'This one is done, I think. Sorry, I know it is. Read it again anyway?'],
    intro: ['It starts with a question, sorry, a good one:', 'The scroll asks, um:'],
    hook: ['Make a guess? Any guess. Sorry, a real one.', 'Before it unrolls, what do you think? I won’t tell anyone.'],
    explore: ['You can touch it. Gently. It is fine. Probably.', 'Try moving things around. *click* It is meant to move.'],
    name: ['This is what it is called. Sorry, I should have said sooner.', 'It has a proper name. Here.'],
    example: ['Here is one done properly. I copied it very carefully.', 'One worked out, line by line. I checked each line. Twice.'],
    practice: ['Your turn. Take your time. Sorry, take as long as you need.', 'One for you. No rush. *click*'],
    transfer: ['Same thing, but in a different shell. Do you see it?', 'This looks different. It isn’t, really. Sorry, it is a bit.'],
    recap: ['Can you say it back? So I know I explained it all right.', 'What will you take with you? Sorry, just checking.'],
    right: ['Yes. Oh good. Yes.', '*click click* That’s it. Sorry, I’m pleased.', 'Right. Phew.'],
    wrong: ['Oh, not quite. Sorry. Look:', 'Hmm, no. It’s not your fault. Here:', '*click* Almost. Sorry, not quite.'],
    finishLearned: ['{right} of {of}. You learned it. I knew you would. I worried anyway.', 'All in order. Sorry, I mean, well done.'],
    finishPractised: ['{right} of {of} first time. Practised. Sorry, not learned yet. Tomorrow the questions come back.', 'Not quite settled. That’s normal. Sorry. Come back soon?'],
    farewell: ['Bye. Sorry. Bye.', 'Mind the steps. They’re slippery. Sorry.'],
    leave: ['Oh. Okay. I’ll keep your place. Sorry.', 'That’s fine. I’ll mark the scroll. Twice.'],
  },
  turtle: {
    label: 'Old Turtle', pace: 38, pause: 380, motion: 'sway',
    traits: 'slow, warm, patient; wants the traveller to understand rather than finish; speaks in proverbs and long pauses',
    greetFirst: ['Ah… sit, sit. The desk is old, but it holds. Today, if you like… “{title}”.', 'A new face… Good. The tide brings readers. This one is “{title}”.'],
    greetAgain: ['You came back… The page waited. Pages are good at waiting.', 'Ah, there you are… “{title}” is just as you left it.'],
    greetDone: ['You know this one… Reading it again is like walking a path you know. You see more.', '“{title}”… finished, yes. But a book is not a door you close.'],
    intro: ['It begins… with a question:', 'Let the question sit with you a while:'],
    hook: ['Guess first… Even a wrong guess gives the answer somewhere to land.', 'What do you expect… before we look? Say it.'],
    explore: ['Take your time with it… Push, and watch.', 'Play with it… slowly. The sea does not hurry, and it shapes stone.'],
    name: ['Now… the name for what you saw.', 'Every thing seen deserves a name… Here it is.'],
    example: ['Let us walk one through… together, slowly.', 'Watch the steps… each one rests on the last.'],
    practice: ['Your turn now… No hurry.', 'Try this one… I will wait.'],
    transfer: ['Same tide… different shore.', 'The idea travels… does it travel with you?'],
    recap: ['Say it back to me… in your own words.', 'What will you keep… from today?'],
    right: ['Yes… good.', 'Ah… that is it.', 'Mm. Just so.'],
    wrong: ['Not this time… Look here.', 'Mm… not quite. Let us see why.', 'A wrong turn shows the right one… Look.'],
    finishLearned: ['{right} of {of}, first time… It is yours now. Hold it gently.', 'Learned… The shelf is a little brighter.'],
    finishPractised: ['{right} of {of}… Practised, not yet learned. Sleep on it… The questions will return.', 'Not settled yet… and that is all right. Come back in a day or two.'],
    farewell: ['Go well… and come back.', 'The tide turns… and so must you. Until next time.'],
    leave: ['Of course… The page will wait.', 'Rest, then… We will continue.'],
  },
  cuttlefish: {
    label: 'Cuttlefish Copyist', pace: 16, pause: 90, motion: 'bob',
    traits: 'chatty, changeable, curious; wants to copy every book twice; changes colour and its mind mid-sentence',
    greetFirst: ['Oh hello, you’re new, I’m copying “{title}”, well, I was, now I’m showing it to you.', 'A reader. Wonderful. Or worrying. No, wonderful. This is “{title}”.'],
    greetAgain: ['You’re back, I went pink, sorry, it happens. “{title}”, right where you left it.', 'Oh good, I kept your page, or I copied it, one of those. “{title}”.'],
    greetDone: ['You finished this one. I made a copy of your finishing. Again? Why not.', '“{title}”, done. But copies are never quite the same, so, again?'],
    intro: ['Okay so the first thing it asks, and I love this, is:', 'It opens with, wait, yes, this:'],
    hook: ['Guess. Quickly. No, slowly. Just guess.', 'What do you think happens? I think three things. Pick one.'],
    explore: ['Play with it. I always do. Sometimes I break it. You won’t.', 'Move things. Watch. Then tell me, I’m curious, I’m always curious.'],
    name: ['And this, this is its name. I like the name.', 'It has a proper word. I wrote it in three colours.'],
    example: ['Here’s one worked through. I copied it perfectly. Almost.', 'One done out in full, follow along, I’ll go slowly. Slower.'],
    practice: ['Your go. I’ll be quiet. Mostly.', 'One for you. I’m turning blue, that means focus.'],
    transfer: ['Same idea, new costume. Like me.', 'Looks new. Isn’t. Or is? No, isn’t.'],
    recap: ['Tell it back to me, I want to copy your version.', 'What’s the gist? Short version. Then long. Short is fine.'],
    right: ['Yes. Gold. I’m gold now.', 'That’s it, that’s exactly it.', 'Right. I changed colour, that’s a good sign.'],
    wrong: ['Ooh, no, close though, look:', 'Not that one. I picked that once too. Here’s why:', 'Hm, I went grey. That means no. See:'],
    finishLearned: ['{right} of {of} first time. Learned. I’m going to copy this moment.', 'Done and learned. I’m every colour at once.'],
    finishPractised: ['{right} of {of}. Practised. Not learned, yet. Tomorrow the questions come back, they always do.', 'Almost settled. Come back in a couple of days, I’ll have copies ready.'],
    farewell: ['Bye, or see you, or both.', 'Off you go, I’ll keep copying.'],
    leave: ['Stopping? Fine. Good. I’ll bookmark it. Twice.', 'Later then. Your page is safe. I copied it.'],
  },
  eel: {
    label: 'Lantern Eel', pace: 30, pause: 300, motion: 'sway',
    traits: 'cryptic, gentle, a little eerie; wants the traveller to see in the dark; speaks in light and shadow',
    greetFirst: ['A light comes down the corridor. It is you. I hold “{title}” where the dark is deepest.', 'Few swim this far. My lamp is on “{title}”.'],
    greetAgain: ['The lamp remembered you. “{title}” is still lit.', 'You return to the light. Good. The page waited in it.'],
    greetDone: ['You have seen this room by lamplight already. Shadows move. Look again?', '“{title}”. Read once. Each reading casts the light from a new angle.'],
    intro: ['The question glows on the first page:', 'Something stirs in the dark, a question:'],
    hook: ['Guess, before the light reaches it.', 'Say what you expect to see. Then I raise the lamp.'],
    explore: ['Move the light around. Watch which shadows stay.', 'Touch it. Things in the dark are clearer when they move.'],
    name: ['What you saw in the dark has a name. Here.', 'A name, held up to the lamp.'],
    example: ['Follow the light, line by line.', 'One worked through. Each step lights the next.'],
    practice: ['Your lamp now. Find it.', 'A riddle in the dark. Answer it, and one more lamp is lit.'],
    transfer: ['Another room, the same shape in the shadows.', 'The light changes. The thing does not.'],
    recap: ['What will you carry out of the dark?', 'Say it, and it stays lit.'],
    right: ['The lamp brightens.', 'Yes. Light.', 'There. You see it.'],
    wrong: ['A shadow, not the thing. Look:', 'The light was on the wrong wall. Here:', 'Not that. The dark fooled you. See:'],
    finishLearned: ['{right} of {of}, first time. This room stays lit.', 'Learned. The corridor is brighter for it.'],
    finishPractised: ['{right} of {of}. The light flickers: practised, not learned. It returns tomorrow.', 'Not yet steady. Come back. Lamps need tending.'],
    farewell: ['Go towards the light. It is that way.', 'The lamp stays. You go.'],
    leave: ['The light will wait.', 'Go, then. I will keep the lamp on your page.'],
  },
  seahorse: {
    label: 'Seahorse Cartographer', pace: 20, pause: 150, motion: 'bob',
    traits: 'adventurous, upbeat in a quiet way; wants every reef mapped; talks in routes, bearings and landmarks',
    greetFirst: ['A traveller. Good. I map ideas. This chart is “{title}”, and it has a few unmarked bits.', 'Ahoy, quietly. You’ve found my chart table. “{title}” is on top.'],
    greetAgain: ['Back on course. Your pin is still in “{title}”.', 'You found your way back. That’s half of navigation. “{title}” awaits.'],
    greetDone: ['You’ve sailed this one. Charts look different the second time out.', '“{title}”. Charted. Want to sail it again and spot what you missed?'],
    intro: ['Bearing first. The chart asks:', 'The first mark on the chart is a question:'],
    hook: ['Plot your guess before we sail.', 'Where do you think this route leads? Mark it.'],
    explore: ['Take the helm. See where the current pulls.', 'Steer it about. Note where it drifts and where it holds.'],
    name: ['That landmark has a name. Write it on the chart.', 'Every coast needs a name. This one’s called:'],
    example: ['One route plotted in full. Follow the line.', 'Here’s a voyage worked out leg by leg.'],
    practice: ['Your bearing. Plot it.', 'Navigate this one yourself.'],
    transfer: ['New sea, same stars.', 'Different coast. Do the old bearings still work?'],
    recap: ['Mark what you’ve learned on the chart.', 'What goes in the logbook?'],
    right: ['Spot on the mark.', 'True bearing.', 'That’s the route.'],
    wrong: ['Off course. Here’s the drift:', 'Not that heading. Look:', 'A reef there. Steer this way instead:'],
    finishLearned: ['{right} of {of} first time. That coast is charted.', 'Learned. One more reef on the map.'],
    finishPractised: ['{right} of {of}. Practised. Not fully charted yet; the questions sail back tomorrow.', 'Some fog on that chart still. Come back in a couple of days.'],
    farewell: ['Fair winds.', 'Keep your bearings.'],
    leave: ['Dropping anchor here. Your pin stays in.', 'We’ll put in again later. The chart keeps.'],
  },
  barnacle: {
    label: 'Barnacled Librarian', pace: 24, pause: 260, motion: 'still',
    traits: 'gruff, terse, secretly proud; wants silence and proper returns; gives praise grudgingly and short',
    greetFirst: ['Quiet. This is a library. You want “{title}”. Fine.', 'Hmph. A new one. “{title}”. Don’t bend the pages.'],
    greetAgain: ['You. “{title}”. Pick up where you left off.', 'Back. Fine. Your page is marked. Don’t lose it again.'],
    greetDone: ['Finished that one. Reading it again won’t hurt. Much.', '“{title}”. Done. Again, if you must.'],
    intro: ['It asks:', 'First question. Read it.'],
    hook: ['Guess. Then we see.', 'Your guess. Now.'],
    explore: ['Fiddle with it. Carefully.', 'Try it. Don’t break it.'],
    name: ['Here is what it’s called.', 'Name. Remember it.'],
    example: ['Worked example. Follow it.', 'Read every line. All of them.'],
    practice: ['Yours.', 'Answer.'],
    transfer: ['Different book. Same idea.', 'New context. Same rule.'],
    recap: ['Sum it up.', 'Say it back.'],
    right: ['Right.', 'Hmph. Correct.', 'Yes. Not bad.'],
    wrong: ['No.', 'Wrong. Look.', 'Hmph. Again. Read this.'],
    finishLearned: ['{right} of {of} first time. Learned. …Well done.', 'Learned. Don’t let it go to your head.'],
    finishPractised: ['{right} of {of}. Practised. Not learned. Back tomorrow.', 'Not yet. Come back in a day or two.'],
    farewell: ['Go. Quietly.', 'Return what you borrow.'],
    leave: ['Fine. Marked.', 'Go. The page stays.'],
  },
  ray: {
    label: 'Index Ray', pace: 18, pause: 140, motion: 'bob',
    traits: 'cheerful, orderly, a cataloguer; wants everything numbered and findable; numbers its own sentences',
    greetFirst: ['Item one: hello. Item two: this is “{title}”. Item three: I keep the index.', 'A new entry. You. Welcome. Your card is filed under “{title}”.'],
    greetAgain: ['Entry found: you. Last page: marked. Shelf: “{title}”.', 'Welcome back. Item one: your place is kept.'],
    greetDone: ['Status: finished. Cross-reference: you may read it again.', '“{title}”, index card stamped. Another pass?'],
    intro: ['Item one, the question:', 'First entry on the card:'],
    hook: ['Item one: your guess. Item two: we check.', 'Guess first. I will file it.'],
    explore: ['Item one: move it. Item two: watch. Item three: note.', 'Try it out. I will index what you find.'],
    name: ['New index term:', 'Filed under the proper name:'],
    example: ['Worked example, in order: step one, step two, and so on.', 'Follow the entries in sequence.'],
    practice: ['Your entry.', 'Fill in this card.'],
    transfer: ['Cross-reference: same idea, another section.', 'See also: what you just learned.'],
    recap: ['Index card summary, please.', 'Item last: what did you learn?'],
    right: ['Correct. Filed.', 'Item: right. Stamped.', 'Yes. Indexed.'],
    wrong: ['Not that entry. Look:', 'Misfiled. Here is the right card:', 'Item: no. Reason:'],
    finishLearned: ['Tally: {right} of {of} first time. Status: learned.', 'Learned. New card in the permanent index.'],
    finishPractised: ['Tally: {right} of {of}. Status: practised. Next review: tomorrow.', 'Practised, not learned. Filed for another pass soon.'],
    farewell: ['Item last: goodbye.', 'Filed. Off you go.'],
    leave: ['Bookmark filed.', 'Paused. Your card is kept.'],
  },
};

const GUARDIAN = {
  label: 'Guardian', pace: 34, pause: 320, motion: 'still',
  traits: 'archaic, formal, implacable but fair; wants proof of understanding, not luck',
  greet: ['Halt, traveller. None pass into the next district who cannot choose rightly.', 'I am the guardian of {district}. Show me what you carry from its shelves.'],
  waiting: ['Thou hast read but {n} of this district’s shelves. Read two, then return.', 'Not yet. Two shelves of {district} first; I will wait.'],
  ready: ['Mixed riddles from all of {district}. Score {pass} in a hundred and I stand aside.', 'Choose the right approach, again and again. That is the test.'],
  frame: ['Which way would thou go about this?', 'Choose thy method.', 'The guardian waits for thy choice.'],
  right: ['Well chosen.', 'So be it.', 'The guardian nods.'],
  wrong: ['Not so. Mark the reason.', 'That road is closed. Hear why.', 'The guardian does not move.'],
  passed: ['Thou hast passed. The way stands open.', 'I yield. Go on, and read well.'],
  failed: ['Not enough. Read again, and return. I am not going anywhere.', 'The gate holds. It will not hold for ever.'],
  leave: ['Flee, then. The gate remembers.', 'Return when ready.'],
};

const MOB = {
  pace: 16, pause: 80, motion: 'bob',
  traits: 'mischievous, small, cocky; feeds on forgotten ideas',
  spot: ['Oi. You. I’ve got something of yours.', 'Well well. Look who walked into my patch.', 'Stop right there. Riddle time.'],
  carry: ['I’ve been chewing on {n} of your riddles from “{title}”. Want them back?', 'Found {n} riddles from “{title}” lying about. Bet you’ve forgotten them.'],
  frame: ['Remember this one?', 'Go on then. This one.', 'Bet you can’t.'],
  right: ['Ugh. Fine.', 'Lucky.', 'Hmph. Next.'],
  wrong: ['Ha. Got you. Look:', 'Forgot already? Here:', 'Nope. Here’s why:'],
  done: ['Fine, fine. Take them back.', 'You win this round.'],
  leave: ['Running off? I’ll be here.', 'Coward. Kidding. Come back.'],
};

const CREATURE = {
  pace: 22, pause: 160, motion: 'sway',
  traits: 'nameless, foggy, half-formed',
  rise: ['The reeds rustle. Something made of fog rises with a riddle.', 'The Noise thickens into a shape. It holds a riddle out to you.'],
  frame: ['Something in the fog asks:', 'A riddle drifts out of the Noise:'],
  right: ['The fog thins.', 'A wisp of Noise dissolves.'],
  wrong: ['The fog curls around the answer. Look:', 'The Noise clings. Here is why:'],
  done: ['The fog lifts, for now.', 'The Noise drifts back into the reeds.'],
};

const MONSTER = {
  pace: 30, pause: 260, motion: 'sway',
  taunt: ['Every riddle you forget makes me stronger.', 'Read all you like. You will forget most of it. I am counting on that.'],
  hurt: ['That… stung.', 'You remembered. How irritating.'],
  low: ['Not… yet.', 'I am not finished.'],
};

const KEEPER_KEY = { 'Heron Archivist': 'heron', 'Hermit Crab': 'crab', 'Old Turtle': 'turtle', 'Cuttlefish Copyist': 'cuttlefish', 'Lantern Eel': 'eel', 'Seahorse Cartographer': 'seahorse', 'Barnacled Librarian': 'barnacle', 'Index Ray': 'ray' };

export const keeperVoice = name => islandVoices[name] || KEEPERS[KEEPER_KEY[name]] || KEEPERS.heron;
export const guardianVoice = () => GUARDIAN;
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
