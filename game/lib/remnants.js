import { ROSTERS } from './battle.js';

// Sheet order. Room keys are stable across gate states. Territory is a local
// trace of a foe, independent of the current fight.
const rows = [
['fen','Old Fen','x0',0,'My brother used to knock twice, then once with his elbow. Listen to the lamp. He always had his hands full.','If you see a flash, mind the kettle. I’ll be up all night.','I slept right through the quiet. First time in years. The kettle boiled dry.'],
['pip','Pip','x0',0,'A shell with a hole keeps away Tuesdays. Two holes and you owe it a favour.','This one sounds like soup. Want a listen?','Tuesday came after all. Quite nice, actually.'],
['orra','Captain Orra','x1',1,'They put my impossible voyage in the sailing handbook. Nobody seemed particularly interested when I told them I was lucky.','The Thimble expedition? I brought her back with one red sail.','They’ve taken my route out of the handbook. Good. Put in a recipe for hardtack.'],
['net','The Net Mender','x1',1,'Same hole in the same net every night. I know this crab by his first name.','Sidney. Don’t make him a fuss.','The patch held. Sidney has taken up burglary elsewhere.'],
['sella','Sella','0',2,'The inspection light turned my husband to stone. He’d hate to be seen with salt on his boots.','I do the left one first. It’s nearer home.','He stepped down from his plinth in beautifully polished boots. Straight into a puddle. I could have kissed that puddle.'],
['bottle','The Bottle Merchant','x0',2,'I know everyone who passed inspection. An occupied bottle chooses its owner, so keep your hands in your pockets.','That green one’s been following you.','The customs desk is selling lemonade. I supply the empties.'],
['widow','The Widow of Nine Conclusions','1',3,'Nine impeccable reports on one death. I’d give them all for the sound of him clearing his throat.','The ninth man even got the curtains right.','The court let me file a tenth page. Just his name.'],
['post','The Drowned Postman','x2',3,'The houses went under before I finished my round. Could you take this blue envelope to the old Window Keeper on the Lattice?','Mind the stamp. It’s the last dry bit.','The mail boat has a bell again. I can hear where to land.'],
['passenger','The Nameless Passenger','h',0,'We shared a bench on the crossing. You were much quieter on the journey this time.','You left a wet ring where the lantern stood.','I remembered the name of the boat today. Give me another night for mine.'],
['apprentice','The Clockmaker’s Apprentice','0',0,'I wound it and then set it. Master said I’d got them backwards. By then his chair was empty.','I still lay out both sets of tools.','There’s a note in the escapement. “Gone to lunch.” I can wait for lunch.'],
['prism','A Prism Polisher','1',0,'There was a colour between the blue and the green. I had a scarf that colour.','I polish with the sleeve I like least.','There it is on the wall. I’ll need more wool.'],
['choir','A Choir Leader','0',0,'The instruments come to pitch when we sing. You may hum if you have no words.','The altos are still on the ferry.','The frame held a note all by itself. A little flat.'],
['brother1','The First Brother','2',1,'I remember sitting alone on the stair, peeling a pear with a silver knife.','There was a nick in the blade.','My brothers remember the pear. I’m beginning to remember sharing it.'],
['brother2','The Second Brother','3',1,'I remember sitting alone on the stair, peeling a pear with a silver knife.','There was a nick in the blade.','Wait. I was downstairs. I heard the knife drop. That memory’s mine.'],
['brother3','The Third Brother','4',1,'I remember sitting alone on the stair, peeling a pear with a silver knife.','There was a nick in the blade.','My brother told me something I didn’t know. I made him tell it twice.'],
['miner','A Miner','2',1,'I hit that same staircase at three different depths. Someone has been eating fruit down here.','I mark the steps in chalk. Chalk remembers.','The lower stair leads to a pantry. I’m claiming it.'],
['neris','Neris','5',2,'I built this house before the fog lifted. Turns out there’s quite a bit of mountain left.','The Thimble expedition camped here. Two blue sails made a handsome tent.','I’m packed for another climb. The house can come next year.'],
['pilgrim','A Pilgrim','4',2,'My destination moved overnight. Very considerate. I’d nearly run out of pilgrimage.','The view is always better from the next pass.','The shrine stayed put. I went round it twice.'],
['hermit','A Mountain Hermit','6',2,'I came here for solitude.','Yes, still.','The mountain is quiet again. Almost.'],
['pockets','The Woman with Too Many Pockets','7',3,'I have everything I need. Getting any of it back is another matter.','I’ve misplaced my inventory.','Found my door key. Lost the house.'],
['cartographer','The Last Cartographer','8',3,'It takes all winter to unfold this map. Stand on that corner, would you?','There’s a village under my thumb.','A small chart fits in my coat now. I keep the big one for picnics.'],
['astronomer','An Astronomer','h',0,'I refuse to look up. The last time I did, someone moved the floor.','Tell me if the moon blinks.','I looked up. A gull took my lunch.'],
['snow','A Snow Sculptor','9',3,'I trust my statues more than my memories. I take a rubbing before the thaw.','That one is me remembering this one.','I’ve carved tomorrow. Left the face blank.'],
['window','The Former Window Keeper','x0',3,'The old dome had one pane that opened. My sister sent weather reports through it on paper wings.','I keep a latch in my pocket for luck.','The dome turns freely. A draught at last.'],
['blank','Blank','0',0,'I’m unfinished. Why did they give me a human shape before they knew what I was for?','My fingers are still soft.','I made myself a thumbprint.'],
['mould','The Mould Maker','0',0,'I chose the human mould for Blank. It was the only one small enough to sit on my knee.','Don’t tell the kiln inspector.','Blank has signed the bottom of the mould.'],
['shepherd','The Mushroom Shepherd','1',1,'I meant to grow a shed. By Thursday it had a nave and two transepts.','Please wipe your feet before entering the mushroom.','The cathedral has stopped growing. We can put a roof on the choir.'],
['counter','A Spore Counter','x0',1,'One harvest fits in my apron. The next needs a barge. They issue me one identical sack per harvest.','I use the sack as a hat.','The storekeeper sent a nesting set of baskets.'],
['tired','The Exhausted Pilgrim','3',2,'I’ve walked through this clearing for centuries. I know where every leaf will fall.','There goes the yellow one.','Another clearing. Look. I have never seen that tree before.'],
['tender','A Trail Tender','4',2,'I sweep the path beyond the clearing. Just once I’d like to find a footprint there.','The Thimble party went inland carrying a mast. I saw no sails.','Two muddy boots have utterly ruined my work. Wonderful.'],
['student','The Perfect Student','6',3,'I can recite every answer I’ve ever heard. Ask me yesterday’s questions.','I know what you said last time.','Where does a shadow go when its tree is cut down? Oh. I made that one up.'],
['garden','The Gardener of Yesterday','7',3,'I water at exactly the hour I did in my one perfect summer. Even in the rain.','Yesterday’s beans were magnificent.','This year I planted peas. No idea how they’ll do.'],
['pearl','Little Pearl','7',3,'I’m a chip of Mother-of-Pearl. I dream of seventeen tomorrows and wake up hungry in all of them.','In one I had toast.','Mother is dreaming for herself now.'],
['name','The Golem Seeking a Name','h',0,'I want a name that sounds kind in a hurry. Will you ask the Kiln Nurse what she calls us?','Have you met the Kiln Nurse in the Rootbound Kilns?','I can write on my own glaze now. I’m saving a space.'],
['fern','A Tiny Fern Custodian','x0',1,'Please lower your voice. The fronds are uncurling.','I dust each one separately.','A new leaf. My jurisdiction expands.'],
['crier','The Empty Village Crier','4',2,'Hear ye. The square is empty. Again.','I do private announcements too.','Hear ye. Someone came.'],
['nurse','A Retired Kiln Nurse','6',3,'I used to call the little ones Ember. A short warm word carries well across a cold room.','Some still fit in a teacup.','I get letters now. Mostly thumbprints.'],
['frog','The Frog Pond Attendant','x0',1,'The frogs have elected me attendant. The vote was very loud.','I’m negotiating a lunch break.','They’ve elected a second attendant. Also me.'],
['maro','Maro','0',0,'They dismissed me because the water rose whenever I rang the warning bell. I still wake with the rope in my hands.','There’s a groove in my wedding ring.','They asked me back. I asked for a thicker rope.'],
['rain','A Reservoir Tender','0',0,'I remember the rain before the bell. I’d already put my boots on the mantelpiece.','They shrank in the heat.','Maro and I take turns on watch.'],
['courier','The Courier','1',1,'I carried the minister’s instructions inside my shirt. The wax left a little red sun on my ribs.','I ran all the way.','I walk the route now. I never noticed the palms.'],
['scribe','A Retired Council Scribe','h',1,'The minister never personally touched a gate. I have polished every handle in this building.','My pension is paid in sealing wax.','I’ve entered the courier’s name beside the minister’s.'],
['clerk','The Admissions Clerk','2',2,'The academy took extraordinary talent or extraordinary wealth. I remember a girl who paid in pearls.','We never kept the rejected forms.','We’ve opened the side door for testimony.'],
['engineer','A Rejected Engineer','2',2,'The people outside drew their own plans on the pavement. I wish we’d used waterproof chalk.','I still know where the outlets were.','They invited us inside. We brought the pavement.'],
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
export function conversation(person, story, memory, party) {
  const {id,first,again,changed,index} = person, v=memory.voices, count=v[id]?.count || 0;
  if (id==='operator' && memory.council>0) return ['I remember your voice now.','You told me I was doing the right thing. Was I?'];
  const lines = count ? [] : [first];
  if (id==='tired' && person.moved===false && story.count>index) lines.push('The path goes on now. I’m waiting for the gate to open.');
  else if (story.count>index) {
    lines.push(changed);
    if(count && count%2===0) lines.push(returns[id]);
  }
  else if (count) lines.push(count%2 ? again : returns[id]);
  if (id==='window' && v.post) lines.push('My sister’s blue envelope. It says “Leave the window open. I know the way.” Tell the postman it arrived.');
  if (id==='post' && v.window?.lines.some(l=>l.includes('blue envelope'))) lines.push('Delivered. I can finally take that street off my round.');
  if (id==='name' && v.nurse) return [v.name?.lines.some(l=>l.includes('Ember'))?'Ember reporting for breakfast. I like how that sounds.':'Ember. Say it quickly. Yes, that’s me. Ember.'];
  if (id==='pip' && party.length) lines.push('Does your friend need a shell too?');
  if (id==='pearl' && v.fen) lines.push('Tell the signalman I hear the knocking too.');
  if (id==='fen' && memory.sunrise) lines.push('The sun woke me. I’d forgotten it could.');
  if (expedition.includes(id) && count===0) lines.push(again);
  return lines;
}
