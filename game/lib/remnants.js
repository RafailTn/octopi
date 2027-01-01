import { keysReply } from './keys-watch.js';
import { reefReply, settledGreeting } from './reef-voices.js';
import { ROSTERS } from './battle.js';
import { positions } from './pilot-evidence.js';
import { afterBoss, witnessReplies } from './quest-voices.js';
import { storyState } from './quests.js';

// Sheet order. Room keys are stable across gate states. Territory is a local
// trace of a foe, independent of the current fight.
const rows = [
['fen','Old Fen','x0',0,'My brother always came home with his hands full. Two taps with his knuckles, then a thump with his elbow. Listen by the lamp. Hear it?','If you see a flash, mind the kettle. I’ll be up all night.','I could see the steam from the kettle in the light last night. First time in years.'],
['pip','Pip','x0',0,'I found a shell with a hole worn through it by a sounding line. Put it to your ear. Someone knocks back.','This one sounds like soup. Want a listen?','Now that the light turns steadily, I can time the knocks. They fall between the flashes.'],
['orra','Captain Orra','x1',1,'They hung my chart in the sailing school. Framed it, too. I told them I was lucky. They left that bit out of the handbook.','The Thimble expedition? I brought her back with one red sail.','The Mender hauled up a brass catalogue tag. I turned my chart over to check the list of ships that tried my route. Clean as a new sail.'],
['net','The Net Mender','0',1,'Same hole in the same net every night. I know this crab by his first name.','Sidney. Don’t make a fuss over him.','The patch held. Sidney has taken up burglary elsewhere.'],
['sella','Sella','0',2,'The inspector held a light to my husband’s boots and wrote one word. He never let me see the page.','I do the left one first. It’s nearer home.','The inspector stepped down from his plinth in beautifully polished boots. Straight into a puddle. I could have kissed that puddle.'],
['bottle','The Bottle Merchant','h',2,'I know everyone who passed inspection. An occupied bottle chooses its owner, so keep your hands in your pockets.','That green one’s been following you.','The customs desk is selling lemonade. I supply the empties.'],
['widow','The Widow of Nine Conclusions','1',3,'Nine impeccable reports on one death. I’d give them all for the sound of him clearing his throat.','Every report mentions the curtains. I took them down the week before he died.','The court let me file a tenth page. Just his name.'],
['post','The Drowned Postman','x2',3,'The houses went under before I finished my round. Could you take this blue envelope to the old Window Keeper on the Lattice?','Mind the stamp. It’s the last dry bit.','The mail boat has a bell again. I can hear where to land.'],
['passenger','The Nameless Passenger','h',0,'We shared a bench on the crossing. You were much quieter on the journey this time.','You left a wet ring where the lantern stood.','I remembered the name of the boat today. Give me another night for mine.'],
['apprentice','The Clockmaker’s Apprentice','0',0,'I set the angle, then wound the frame. Master tapped the scratches and said I’d done those two things in the wrong order. By morning his chair was empty.','I still lay out both sets of tools.','The brass pin fits the socket where Master used to rest his thumb. I’ll leave his tools beside it.'],
['prism','A Prism Polisher','1',0,'There was a colour between the blue and the green. I had a scarf that colour.','I polish with the sleeve I like least.','There it is on the wall. I’ll need more wool.'],
['choir','A Choir Leader','0',0,'The instruments come to pitch when we sing. You may hum if you have no words.','The altos are still on the ferry.','The frame held a note all by itself. A little flat.'],
['brother1','The First Brother','2',1,'I remember sitting alone on the stair, peeling a pear with a silver knife.','There was a nick in the blade.','I can still see the nick in the blade. Was I alone? I’d have sworn to it yesterday.'],
['brother2','The Second Brother','3',1,'I remember sitting alone on the stair, peeling a pear with a silver knife.','There was a nick in the blade.','I remember the sound from downstairs. The knife striking stone. I keep listening for it.'],
['brother3','The Third Brother','3',1,'I remember sitting alone on the stair, peeling a pear with a silver knife.','There was a nick in the blade.','My brother told me something I didn’t know. I made him tell it twice.'],
['miner','A Miner','2',1,'I hit that same staircase at three different depths. Someone has been eating fruit down here.','I mark the steps in chalk. Chalk remembers.','The shadow on the wall never budged. The chalk on my boots says I went down three flights.'],
['neris','Neris','5',2,'I built this house before the fog lifted. Turns out there’s quite a bit of mountain left.','The Thimble expedition camped here. Two blue sails made a handsome tent.','I’m packed for another climb. The house can come next year.'],
['pilgrim','A Pilgrim','4',2,'My destination moved overnight. Very considerate. I’d nearly run out of pilgrimage.','The view is always better from the next pass.','We measure height from the shore now. Our surveyors used to start from zero at every camp.'],
['hermit','A Mountain Hermit','6',2,'I came here for solitude.','Yes, still.','The mountain is quiet again. Almost.'],
['pockets','The Woman with Too Many Pockets','7',3,'I have everything I need. Getting any of it back is another matter.','I’ve misplaced my inventory.','The Academy let me keep a scrap from the edge of the plate. It’s the size of the pocket I sewed shut.'],
['cartographer','The Last Cartographer','8',3,'It takes all winter to unfold this map. Stand on that corner, would you?','There’s a village under my thumb.','The transparent leaf fits inside my coat. I can feel the edge of the old plate through the lining.'],
['astronomer','An Astronomer','h',0,'I used to take my bearings by that nail. Last night I had to stand on a book to make the star sit on it.','Tell me if the moon blinks.','I put the pin against my nail. Same brass. Both are worn on the side that faces the Mirror Stair.'],
['snow','A Snow Sculptor','9',3,'I trust my statues more than my memories. I take a rubbing before the thaw.','That one is me remembering this one.','I’ve carved tomorrow. Left the face blank.'],
['window','The Former Window Keeper','x0',3,'The old dome had one pane that opened. My sister sent weather reports through it on paper wings.','I keep a latch in my pocket for luck.','The dome turns freely. A draught at last.'],
['blank','Blank','0',0,'I’m unfinished. Why did they give me a human shape before they knew what I was for?','My fingers are still soft.','I made myself a thumbprint.'],
['mould','The Mould Maker','0',0,'I chose the human mould for Blank. It was the only one small enough to sit on my knee.','Don’t tell the kiln inspector.','The kiln is cool enough to open. I can feel the mark on the lintel with my eyes shut.'],
['shepherd','The Mushroom Shepherd','1',1,'I meant to grow a shed. By Thursday it had a nave and two transepts.','Please wipe your feet before entering the mushroom.','The cathedral has stopped growing. We can put a roof on the choir.'],
['counter','A Spore Counter','x0',1,'One harvest fits in my apron. The next needs a barge. They issue me one identical sack per harvest.','I use the sack as a hat.','The storekeeper sent a nesting set of baskets.'],
['tired','The Exhausted Pilgrim','3',2,'I’ve walked the same circle for centuries. I know where every leaf will fall.','There goes the yellow one.','Another clearing. Look. I have never seen that tree before.'],
['tender','A Trail Tender','4',2,'I sweep the path beyond the clearing. There are marks there that no boot could make.','The Thimble party went inland carrying a mast. I saw no sails.','Two bare feet have utterly ruined my work. Wonderful.'],
['student','The Perfect Student','6',3,'Ask me anything. Anything that has already happened, please.','I know what you said last time.','Where does a shadow go when its tree is cut down? Oh. I made that one up.'],
['garden','The Gardener of Yesterday','7',3,'I water at exactly the hour I did in my one perfect summer. Even in the rain.','Yesterday’s beans were magnificent.','This year I planted peas. No idea how they’ll do.'],
['pearl','Little Pearl','7',3,'I’m a chip of Mother-of-Pearl. I dream of seventeen tomorrows and wake up hungry in all of them.','In one I had toast.','The great jaws have let go of the paper. I can hear the clock in the roots again.'],
['name','The Golem Seeking a Name','h',0,'I want a name that sounds kind in a hurry. Will you ask the Kiln Nurse what she calls us?','Have you met the Kiln Nurse in the Rootbound Kilns?','I can write on my own glaze now. I’m saving a space.'],
['fern','A Tiny Fern Custodian','x0',1,'Please lower your voice. The fronds are uncurling.','I dust each one separately.','A new leaf. My jurisdiction expands.'],
['crier','The Empty Village Crier','4',2,'Hear ye. The square is empty. Again.','I do private announcements too.','Hear ye. A Sounder in the square. I’ve waited years to say that.'],
['nurse','A Retired Kiln Nurse','6',3,'I used to call the little ones by the same name. Two syllables. A short warm word carries well across a cold room.','Some still fit in a teacup.','I get letters now. Mostly thumbprints.'],
['frog','The Frog Pond Attendant','x0',1,'The frogs have elected me attendant. The vote was very loud.','I’m negotiating a lunch break.','They’ve elected a second attendant. Also me.'],
['maro','Maro','0',0,'They dismissed me because the water rose whenever I rang the warning bell. I took my wedding ring off that day. I still wake with the rope in my hands.','There’s a groove in my wedding ring where the rope ran over it.','They asked me back. I asked for a thicker rope.'],
['rain','A Reservoir Tender','0',0,'I remember the rain before the bell. I’d already put my boots on the mantelpiece.','They shrank in the heat.','Maro and I take turns on watch.'],
['courier','The Courier','1',1,'I carried the minister’s instructions inside my shirt. The wax left a little red sun on my ribs.','I ran all the way.','I walk the route now. I never noticed the palms.'],
['scribe','A Retired Council Scribe','h',1,'I remember three hands on that order. If you open the book, you’ll find two. I was very good at my work.','My pension is paid in sealing wax.','I’ve entered the courier’s name beside the minister’s.'],
['clerk','The Admissions Clerk','2',2,'The court heard applicants of extraordinary talent or extraordinary wealth. I remember a girl who paid in pearls.','We never kept the rejected forms.','We’ve opened the side door for testimony.'],
['engineer','A Rejected Engineer','2',2,'The people outside drew their own plans on the pavement. I wish we’d used waterproof chalk.','I still know where the outlets were.','We can speak at the second desk now. Rain can’t wash a voice away.'],
['village','The Village Physician','3',3,'When a case gets difficult I send the patient across the water. I wish I knew how they fared.','I send a blanket on the boat.','A letter from the hospital. They know every patient by name. I’ve written back.'],
['hospital','The Hospital Physician','4',3,'The boats bring the hardest cases here. Some arrive wrapped in the same striped blanket.','I wish I knew who wove them.','The village doctor and I exchange letters now. The blankets are her father’s work.'],
['operator','The Former Gate Operator','x0',0,'I can still feel the weight of the key. Sometimes I put a stone in my pocket to sleep.','My coat hangs crooked without it.','I put down the key. My hand stayed closed.'],
['ferry','A Displaced Ferryman','h',1,'I took the last families off the quay. A little boy paid me with a button.','The Thimble expedition? I ferried the whole crew home before their launch.','The boy asked for his change. I gave him two small buttons.']
];
const returns = {
  fen: 'If it’s him, he’ll ask why the tea’s so weak.',
  pip: 'That’s a listening shell. Talk into the small end.',
  orra: 'A gull stole the ship’s biscuit. It brought it back.',
  net: 'It’s a wedding knot. I’ve married the net to the pier.',
  sella: 'I still use his good handkerchief for the final shine.',
  bottle: 'Mind that cork. Somebody’s asleep upstairs.',
  widow: 'I miss the way he folded his socks together.',
  post: 'I’ve been saving the postcards for a sunny day.',
  passenger: 'The seat by the rail was warmer. You gave it to me.',
  apprentice: 'I oil the clock at noon. Sometimes twice.',
  prism: 'I can make a rainbow on the back of your hand.',
  choir: 'Take a breath when I lift my hat.',
  brother1: 'We kept the peel for the fire.',
  brother2: 'I can smell the peel burning.',
  brother3: 'I remember the little blue flame.',
  miner: 'The stairs are worn in the middle on every floor.',
  neris: 'I put the view in the spare room.',
  pilgrim: 'At least my pack gets lighter with every lunch.',
  hermit: 'You may borrow the view.',
  pockets: 'I’ve just found a perfectly warm cup of tea.',
  cartographer: 'Hold that edge down with your boot. You’re standing on June.',
  astronomer: 'I can name every stone in this square.',
  snow: 'I gave that one my old coat. It looked cold.',
  window: 'They paid me by the pane. Round ones counted double.',
  blank: 'Would you mind showing me how you wave?',
  mould: 'Porcelain remembers the creases in your apron.',
  shepherd: 'Something in the cellar is learning the organ.',
  counter: 'I count in a whisper. Sneezing costs me an afternoon.',
  tired: 'I’ve worn a hole in the path the shape of my heel.',
  tender: 'The broom has a longer service record than I do.',
  student: 'Please wait. I’m looking up how to say good morning.',
  garden: 'Yesterday’s watering can has sprung tomorrow’s leak.',
  pearl: 'Do you think my dreams can hear each other?',
  name: 'Try calling across the water. It needs to travel that far.',
  fern: 'I’ve counted the fronds. Now I have to do the backs.',
  crier: 'My echo took the day off.',
  nurse: 'Cold feet are the last bit to warm up.',
  frog: 'The minutes of the meeting are mostly vowels.',
  maro: 'When the wind turns I can hear the other bells.',
  rain: 'I can still smell wet leather by the stove.',
  courier: 'I kept the ribbon. It made a fine bootlace.',
  scribe: 'I have a whole drawer of unused full stops.',
  clerk: 'We weighed the applications down with a brick of salt.',
  engineer: 'I draw in chalk now. I get through a lot of chalk.',
  village: 'I put my address in each hem in red thread.',
  hospital: 'We send the blankets back on the morning boat.',
  operator: 'I still turn my wrist when a door sticks.',
  ferry: 'The boat is named after my daughter. She hates boats.',
};
const stations = new Set(['fen','net','sella','widow','prism','miner','neris','cartographer',
  'mould','shepherd','tired','garden','maro','courier','clerk','hospital']);
export const residents = rows.map(([id,name,room,index,first,again,changed],cell)=>{
  const island = cell<9?'foundations':cell<24?'maths':cell<38?'modelling':'causal';
  return {kind:'resident',id,name,room,cell,island,index,station:stations.has(id),boss:ROSTERS[island][index].id,first,again,changed};
});
export const expedition = ['orra','neris','tender','ferry'];
// Read the actual case and quest flags on each visit. Neither finding the
// wreck nor learning about the bell tells us the identity of the caller.
function fenReply(done,lit) {
  const answer=done['knocking/answer'];
  if (answer==='name') return lit
    ? 'The light came back. I could read his name across the table. The hatch falls quiet between waves. That bell keeps ringing. Leave the other cup.'
    : 'I’ve set your rubbing by the second cup. When the light comes back, I’ll read his name from my chair.';
  if (answer==='hatch') return lit
    ? 'I set the shell between the cups. Listen when the wave goes out. The hatch stops. There’s the bell, all the way beyond the reef. Leave the other cup.'
    : 'I’ve set the shell between the cups. When I shut my eyes I can still see that hinge turning.';
  if (done['knocking/wreck']) return lit
    ? 'The hatch goes quiet between waves. A bell answers from beyond the reef. Did you bring anything up from the wreck?'
    : 'That’s fresh ink on your fingers. What did you find down there?';
  if (!lit) return null;
  if (done['knocking/crossing']) return 'The beacon’s steady now. Take your line to the lighthouse well. The knocking’s coming from below.';
  if (done['knocking/code']) return 'That bell wasn’t there before. Take the shell to the Passenger at the harbour. Ask about the last crossing.';
  if (done['knocking/shell']) return 'The lamp has stopped stuttering. Let me put an ear to that shell of yours.';
  return 'The lamp has stopped stuttering. I still hear the knocks below it. Ask Pip for a listening shell.';
}

// Build one exchange for both the short visit and the full transcript used by
// the story checks. A topic is only an offer. Hearing it is the UI's job.
function exchange(person, story, memory, party, ledger, isDone=()=>false, harbour) {
  const {id,first,again,changed,index} = person, v=memory.voices, count=v[id]?.count || 0;
  const {done}=ledger || storyState({},v);
  const lines=[];
  const add=(label,text,kind='topic')=>{ if(text)lines.push({label,text,kind}); };
  const current=(label,text)=>add(label,text,'current');
  const field=text=>add('What did you make of my field notes?',text);
  const visit=text=>add('What are you up to?',text,'visit');
  const news=text=>add('What changed here?',text,'news');
  // A restored save may have a filed choice without the old transcript.
  const pastOffer=(id==='post' && done['envelope/take']) || (id==='scribe' && done['hands/relay']);
  const settled=person.indoors && settledGreeting(id,story,done);
  if(settled) add('How do you like it here?',settled,'first');
  else if(!count && !pastOffer) add('Have we met?',first,'first');
  if(settled) visit(returns[id]);
  else if (id==='tired' && person.moved===false && story.count>index) news('The path goes on now. I’m waiting for the gate to open.');
  else if (story.count>index) {
    news(ledger && !(id==='tired' && person.moved) ? afterBoss(id,changed,done) : changed);
    if(count && count%2===0) visit(returns[id]);
  } else if (count) {
    const retired=(id==='post' && (done['envelope/open'] || done['envelope/reply'])) ||
      ((id==='choir'||id==='astronomer') && done['colour/light']);
    visit(!retired && count%2 && !expedition.includes(id) ? again : returns[id]);
  }
  if (id==='window' && done['envelope/take']) current('How is your sister’s letter?',done['envelope/open']?'I have put the blue envelope on the sill.':'My sister’s blue envelope. I know that seal.');
  if (id==='post') {
    if(done['envelope/reply'] || (!ledger && done['envelope/open'])) current('Did the letter arrive?', 'Delivered. I can finally take that street off my round.');
    else if(done['envelope/open']) current('What about the blue envelope?', 'Is that her signature? Let me have the receipt. I’ve kept a space in the book.');
    else if(done['envelope/take']) current('Where does the blue envelope go?', 'Look for the Former Window Keeper inside Frost Lookout, at the far end of the Lattice. Bring back her signature, if you can.');
  }
  if (id==='name' && ledger && (done['ember/offer'] || done['ember/nurse'])) lines.length=0;
  if (person.island==='modelling' && ledger) {
    current('What news from the Foundry?',reefReply(id,story,done));
  }
  if (id==='name' && done['ember/offer']) {
    current('How does your name sound?', 'Ember reporting for breakfast. I like how that sounds.');
  } else if (id==='name' && ledger && done['ember/nurse']) {
    current('What did you hear?', 'Two beats came through the tube. Will you try them here, across the water?');
  }
  if (id==='name' && !ledger && done['ember/nurse']) return [{kind:'current',text:'Ember. Say it quickly. Yes, that’s me. Ember.'}];
  if (id==='fen') {
    const reply=fenReply(done,story.count>0);
    if(reply) current('What can you hear now?',reply);
    else if (memory.portClues?.fenCups) {
      const cups='The second cup? Leave it there, please. If I put it away I’ll spend all night listening for the cupboard door.';
      if(!v.fen?.lines?.includes(cups)) current('Why the second cup?',cups);
    }
    const keepers='Why do Keepers take such strange shapes?';
    add(keepers,'Watch the Heron Archivist over a ledger. Still as a piling. Then down comes the beak, right on the word you hoped she’d miss.');
    add(keepers,'Living Ink remembers how a Keeper thinks. I reckon she could spear a mistake like that long before she had feathers.');
    add(keepers,'Me? My brother could draw me in three strokes. Two eyebrows and the mouth I made when he put a wet spoon in the sugar. Gave the ink something to go on.');
    if(story.count>0) {
      const gremlin='Was the Noise Gremlin a Keeper?';
      add(gremlin,'No. I once woke the whole watch over a signal that turned out to be rain on a bucket. I was so sure I heard a rhythm.');
      add(gremlin,'When enough of us keep making the same mistake, the Noise gives it a body. Ours grew ears. I know what it’s like to listen that hard.');
    }
  }
  if (id==='pip' && done['knocking/shell']) {
    current('What about the shell?',done['knocking/answer']?'Fen fitted a brass tube at the lighthouse. Now I can take a watch while he sleeps.':
      done['knocking/wreck']?'That line’s still dripping. Go on, Fen’s got his chair turned to the door.':
      done['knocking/crossing']?'Tie a knot above the shell. I’ll hold the line while you sound the lighthouse well.':
      done['knocking/code']?'The Passenger at the harbour kept asking where I found it. Show them the scratches.':
      'Fen knows the knocks. Take the shell inside the lighthouse before the tide turns.');
  }
  if (id==='passenger') {
    if(done['knocking/crossing']) current('What happened on the crossing?',done['knocking/wreck']
      ? 'I kept my promise this time. The line went down. You stayed above the water.'
      : 'We can lower the shell from the lighthouse. Last time I let you climb over the rail.');
    else if(done['knocking/code']) current('Do you recognise the shell?', 'That scratch inside the shell. You used to carve your name into everything you were afraid of losing.');
    if(isDone('f01-randomness')) field('I crossed out “empty sea” on my copy of the watch. I wrote “no hull visible”. There was fog right up to the wall.');
    if(story.complete) current('Who signed the register?', 'The Heron opened the new register. This time I signed before the boat left. Will you sign beside me?');
    else if(isDone('f02-conditional')) field('“Returns”. You got that much out of the salt. What did they write over the other column?');
  }
  if (id==='orra') {
    if (isDone('f03-discrete')) field('A pilot’s licence says somebody passed an examination. Where on the seal does it say tomorrow’s sea will let us through?');
    if(story.count>=2 && !done['voyage/pins']) current('Does this tag belong on your chart?',done['voyage/wreckage']?
      'Those numbers on the back of the tag. Try them against the keels the Mender showed you. I’ll hold the chart flat.':
      'A hook for the index, and two numbers. The Mender keeps the rest of that catch under a tarpaulin. My chart has room for both.');
    if (done['voyage/pins']) current('What will you tell the sailing school?', 'I struck “safe passage” from my copy of the handbook. You found two keels. We still don’t know how many tried that channel, or what tomorrow’s tide will do.');
  }
  if (id==='sella') {
    const amendment=story.count>=2 && story.passed?.[0] && Object.hasOwn(positions,harbour?.stance);
    if (!done['boots/appeal']) {
      if(amendment) current('Did the Heron’s correction help?', 'The Heron changed a line in the harbour book. Can a correction in a book change a sentence?');
      else if(!done['boots/cloth']) current('How can I help?', 'Will you stand witness for me? There’s a mark under all that salt. I’m frightened I’ll rub it away.');
      if(done['boots/clean']) current('Do you recognise the mark?', 'Those two little holes. I used to hold the leather while he struck them. Let me put the two rubbings before the court.');
      else if(done['boots/glass']) current('Where are the boots?', 'I’ve left his boots on the customs stones by the harbour page. Use the rain before you touch the cloth to them.');
      else if(done['boots/cloth']) current('Where can I find fresh water?', 'The Bottle Merchant catches rain on the roof of the glasshouse by the harbour. There’s salt even in the well here.');
    } else current('Did they hear the appeal?', 'They took the rubbings. I made the awning wide enough for the next family.');
    if (isDone('f08-pvalue') && !done['boots/appeal'])
      field('The Copyist made them write down what they assumed. I want that in our file, too. Unusual isn’t a verdict.');
  }
  if (id==='bottle' && done['boots/cloth']) {
    current('What about Sella’s bottle?',done['boots/glass']?'A single inspection, whichever way you turn the label. Don’t let them count it twice.':'For Sella? Take the clear one. I caught that rain before the wind turned.');
  }
  if (id==='post' && done['nine/bundle'] && !done['nine/carbon'])
    current('Do you recognise this blot?', 'That blot on the Widow’s papers looks like a tear in my copying pad. Give me a moment with the dispatch book.');
  if (id==='widow' && !done['nine/page']) {
    if(done['nine/carbon']) current('What belongs in the book?', 'One dispatch for all nine. I left my pen at the well here in the Court. Will you put something of his into their book?');
    else if(done['nine/bundle']) current('Who kept the slips?', 'Take the bundle to the Drowned Postman at the Weather Station. He kept a slip for every sender in that little post office.');
  }
  if (id==='widow' && isDone('f07-clt'))
    field('The Crab drew a bell with each dot standing for an average. Does that mean the voyages themselves were alike? Show me the page where one dot is one voyage.');
  if (id==='net') {
    if (isDone('f06-sampling-variation'))
      field('Seen the rope at the drying stage on the Flats? I could haul two hundred fish from there and never touch the deep water. Draw lots across the bay and I’ll row you out.');
    if (done['voyage/wreckage'] && isDone('f04-continuous')) field('Your Turtle’s band fits the tide mark, but plenty of keels could have floated here. The stamp on the wood gives us the date.');
    if(done['voyage/pins']) current('Where does the skiff run?', 'Look for the red pennant at the drying stage on the Flats. The skiff runs both ways between the Flats and Lantern Point.');
    else if(done['voyage/chart'] && !done['voyage/wreckage']) current('What came up in your nets?', 'Orra’s asking at last? Help me lift this tarpaulin. Mind the splinters.');
    if (story.count>1) {
      add('How long was the tag under water?', 'I can tell you when I hauled it up. How long it lay down there, I couldn’t say.');
      add('Can you trust a big catch?', 'A split hook can give a false reading. A great catch can give a true one. Check the hook before you throw away the fish.');
      if (done['voyage/pins']) add('What does the index say?', 'Seventeen and twenty-three. The same numbers on the keels and in the index. Put a finger on each one, there on your page.');
      else if (isDone('f05-summaries')) field('See the hook on that catalogue tag? I’ve seen its twin in the margin of the Eel’s ledger.');
    }
  }
  if (person.island==='causal' && ledger) {
    current('What news from the Keys?',keysReply(id,story,done));
  }
  if (id==='pearl' && done['children/bed']) current('How is the garden?',done['children/bed']==='split'?'Look, I gave the peas and the beans a page each.':'The peas are in the earth. The beans rattle in their packet. I’m listening for rain.');
  if (id==='pip' && party.length) add('Did you see who came with me?', 'Does your friend need a shell too?');
  if (id==='pearl' && v.fen) add('Do you know Old Fen?', 'Tell the signalman I hear the knocking too.');
  if (id==='fen' && memory.sunrise) add('How did you sleep?', 'The sun woke me. I’d forgotten it could.');
  if (expedition.includes(id)) add('What do you remember of the Thimble?',again);
  const {repair,lesson}=witnessReplies(id,done,isDone);
  current('How did things turn out?',repair);
  if(id==='tired' && !person.indoors && done['footprints/trail'])
    current('Where will you go now?', 'The trail leads somewhere at last. When the Vault of Many Moulds opens, I’m taking these boots off in the Casting Library.');
  field(lesson);
  if(id==='widow' && done['nine/carbon'] && story.count>=4)
    add('What about the court bells?', 'Twenty separate chances for a bell to ring. I have nine copies of one voice, and a dispatch slip. Leave that bell out of my husband’s case.');
  if(id==='cartographer' && story.passed?.[8])
    add('What did the buoy tell you?', 'The buoy’s surge gives me a reason to check the faint arrow. One storm alone can’t settle it.');
  if(id==='operator' && (memory.sunrise || memory.council>=6))
    current('What do you remember of the hearing?',done['sounder/key']==='admit'?'The register bears two marks now. I can recognise yours without holding it to the lamp.':
      done['sounder/key']==='listen'?'I heard you say the promise back to me. That was the last time I wound the clock.':
      'The testimony is in. I still feel the turn of the key when I close my hand.');
  else if(id==='operator' && memory.council>0) {
    add('Do you remember me?', 'I remember your voice now.');
    current('What do you need from me?',done['sounder/key']==='admit'?'I kept your chair. Will you stand beside me?':'You told me I was doing the right thing. Was I?');
  }
  return lines;
}

// Keep the full dialogue in its original order for the Journal checks and
// older clients. Only the greeting and one live thread open a visit in play.
export function conversation(...args) {
  return exchange(...args).map(line=>line.text);
}

export function residentLines(...args) {
  const lines=exchange(...args);
  const first=lines.find(line=>line.kind==='first');
  const lead=lines.findLast(line=>line.kind==='current') || lines.find(line=>line.kind==='news');
  const visit=lines.find(line=>line.kind==='visit');
  const story=[first,lead].filter(Boolean);
  if(!story.length) story.push(visit || lines[0]);
  const topics=new Map();
  for(const entry of lines) {
    if(story.includes(entry)) continue;
    if(!topics.has(entry.label)) topics.set(entry.label,[]);
    topics.get(entry.label).push(entry.text);
  }
  return {story:story.map(line=>line.text),topics:Array.from(topics,([label,lines])=>({label,lines})),smallTalk:visit?.text};
}
