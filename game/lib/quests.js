// Side stories are independent of score, study progress and the battle roster.
// Stable keys identify an action. The order of the rows and their copy can change.
// A place is a resident ID or the landmark in an island/room.
const act = (id, at, verb, result) => ({id, at, verb, result});
const sort = (id, at, verb, prompt, pieces, order, hint, result) =>
  ({...act(id, at, verb, result), prompt, pieces, order, hint});
const keep = (id, at, verb, prompt, pieces, order, hint, result) =>
  ({...sort(id, at, verb, prompt, pieces, order, hint, result), set:true});
const decide = (id, at, verb, prompt, choices) => ({id, at, verb, prompt, choices});
const local = (id, island, index, title, landmark, change, steps, shortcut) =>
  ({id, island, index, title, landmark:island+'/'+landmark, change, steps, shortcut});
const across = (id, title, steps) => ({id, title, steps});

export const tales = [
  local('knocking','foundations',0,'The Knocking Below','x0','A brass listening tube reaches from the lighthouse down to the wreck.',[
    act('shell','pip','Take the pierced shell','Pip threads a shell onto your lantern. Beneath the hiss there are two sharp knocks, then something heavier.'),
    act('code','fen','Hold the shell to Fen’s ear','“Two knuckles. An elbow. My brother came home carrying fish that way.” Fen turns the shell over. Scratched inside, almost worn away, is your own name.'),
    act('crossing','passenger','Show the passenger the shell','“You had it on the last crossing. You tied a sounding line to it and lowered it from the lighthouse. You made me promise to stop you going down.”'),
    sort('wreck','foundations/x0','Sound the submerged wreck','Reach the lighthouse well and lower the shell until you hear the knocks. Tap out the rhythm Fen remembers.',
      ['Elbow','First knuckle','Second knuckle'],[1,2,0],'Two light taps, first knuckle then second. The weight of an elbow comes last.',
      'The line goes taut. A loose hatch taps the hull with each wave. The shell catches on a plate under the weed. Living Ink climbs the wet line and leaves a rubbing on your palm. “Fenner, deckhand.” The hatch swings free.'),
    decide('answer','fen','Bring Fen the rubbing','“I can still hear him. What did you find down there?”',[
      ['name','Give him the nameplate rubbing','Fen sets the rubbing where he used to lay a second plate. “Leave the tube open. Someone else may be listening.”'],
      ['hatch','Show him how the hatch moves','Fen touches the shell to the table and makes the sea’s reply himself. “A hinge can remember a man, too.”']])
  ]),
  local('voyage','foundations',1,'The Impossible Voyage','x1','The Net Mender runs a skiff between the Flats and Lantern Point.',[
    act('chart','orra','Borrow Orra’s lucky chart','Orra pricks a red pin through the route in the handbook. “Ask the Mender on the Strand what came up in her nets that morning. I should have done it myself.”'),
    act('wreckage','net','Open the discarded catch','“Here’s what came up.” The Net Mender lifts a tarpaulin. Two splintered keels, both stamped with the date of Orra’s crossing. “The board only takes a chart if somebody brings it home.”'),
    keep('pins','foundations/x1','Mark the wreckage on the chart','Check the records under the lamp. Pin one record for each vessel, even if the same voyage appears twice.',
      ['Orra’s log','Sailing handbook page','Keel 17','Keel 23'],[0,2,3],'Keep the original log and both numbered keels.',
      'You can account for three vessels so far. One log reached the board. The mender marks a sheltered channel through the wreckage. A skiff now runs from the drying stage to the lighthouse and back.')
  ],['x1','x0','Take the mender’s skiff']),
  local('boots','foundations',2,'Salt on His Boots','0','A pair of oiled boots rests under a new awning at the stones.',[
    act('cloth','sella','Take the salt-stained cloth','“They barred my husband from the docks over a mark on his boots. He tied the laces left over right. The inspector only looked at the seal.” Sella gives you her cloth. “Ask the Bottle Merchant at the harbour for clean rain.”'),
    act('glass','bottle','Ask for a bottle of rain','The merchant uncorks a bottle of unsalted rain. A paper label floats free. The same inspector’s seal is on both sides. “One inspection, however often you turn it.”'),
    sort('clean','foundations/0','Clean the seal at the stones','The label says “Fresh water first. Rub the salt loose. Oil the leather last.”',
      ['Rub with the cloth','Oil the leather','Rinse with rain'],[2,0,1],'Dry salt will scratch the leather. Soften it first.',
      'The same split point and two holes lie under the salt on both boots. Only the outer rim matches the inspector’s seal. Ask Sella whose mark this is.'),
    act('appeal','sella','Witness Sella’s appeal','“That’s my husband’s awl. See the two stitch holes? He made the inspector’s boots, too.” Sella files both rubbings with her appeal. She stitches a canvas shelter over the place where she keeps vigil.')
  ]),
  local('nine','foundations',3,'Nine Conclusions','1','A narrow shelf at the well holds the names the court left out.',[
    act('bundle','widow','Untie the nine reports','The widow turns over each report. All nine carry the same blot. “They call him the deceased. His name was Iven. Who sent these?”'),
    act('carbon','post','Trace the sender','The Postman finds nine envelopes and a single dispatch slip. One voice passed through nine desks.'),
    decide('page','foundations/1','Bind a tenth page','The court’s book lies open beside the well. The Widow has left you her pen. What will you write?',[
      ['name','Write his name in her hand','“Iven.” Four letters occupy a whole page. At the next bell the widow brings a second pen for the next family.'],
      ['source','Bind in the dispatch slip','One source, nine copies. The widow writes “Iven” beside the blot, then opens a shelf for other families.']])
  ]),
  local('colour','maths',0,'The Missing Colour','0','A ribbon of green-blue light crosses the repaired beam frame.',[
    act('eclipse','astronomer','Catch the blink on smoked glass','The astronomer turns a blackened slide to the light. “Watch that gap each time the moon goes behind the frame. The same strip of colour goes out.”'),
    act('thread','prism','Take a thread of the lost scarf','The polisher stretches a frayed thread across the gap between blue and green. It casts two shadows.'),
    act('fork','choir','Hold the fork to the beam','The choir leader touches a tuning fork to the frame. The second shadow shakes while the first stays still. A loose plate answers the vibration.'),
    act('marks','apprentice','Read the scratched mount','“Wind the frame before you set its angle. Only then open the shutter.” A nail mark cuts each brass dial.'),
    sort('light','maths/0','Align the beam frame','Work the controls in the order the apprentice showed you. Open the shutter too soon and the thread will burn.',
      ['Set angle','Open shutter','Wind frame'],[2,0,1],'Wind, set, then let the light through.',
      'The thread casts one shadow. A green-blue line runs across the snow to the Mirror Stair. The polisher has enough colour to finish a sleeve.')
  ]),
  local('brothers','maths',1,'Three Brothers One Memory','2','Three sets of initials have been cut into the same column.',[
    act('blade','brother1','Take a rubbing of the knife','The first brother draws a nick below the handle. He remembers peeling the pear alone.'),
    act('sound','brother2','Ask where the knife fell','“I remember a crack in the stair. I heard the knife strike stone above my head.” The second brother traces the same nick on the back of your hand.'),
    act('chalk','miner','Mark the repeated stair','You borrow a stick of chalk. Your mark appears an instant later on the ceiling of the shaft. “People on the other stair call this the floor.”'),
    act('peel','brother3','Bring the rubbings together','The third brother lays his rubbing of the nick over yours. “I burned the peel under the grate. I was alone.” A blue flame shines through both sheets.'),
    decide('stone','maths/2','Carve the stair column','All three brothers remember one knife. No clock survived to settle the order. How will you record their accounts?',[
      ['shared','Carve the detail they share','A knife with a nick catches the lantern light. Each brother signs beside it.'],
      ['separate','Cut three separate accounts','The brothers read one another’s memories without agreeing on a floor. They leave the stone between them bare.']])
  ]),
  local('mountain','maths',2,'The Moving Mountain','5','A survey rope connects the pass to the far slope.',[
    act('cord','neris','Take Neris’s survey rope','“The fog makes every ridge look like the highest one. I marked the overlooks from the bottom up.”'),
    act('knots','pilgrim','Read the pilgrim’s knots','From the lower cairn to the shrine, the knots mark 40, 65 and 110 fathoms above the same shore.'),
    act('plumb','hermit','Check the fixed point','The hermit lowers a plumb line to a brass mark under the snow. “The surveyors measured this mark from the same shore as those knots. Thirty winters and the point still meets it.”'),
    sort('traverse','maths/5','Stake the traverse','Place the stakes in order of height above sea level. Start with the lowest mark.',
      ['Shrine · 110','Cairn · 40','Saddle · 65'],[1,2,0],'The cairn is lowest. The saddle lies below the shrine.',
      'The three knots line up with the old shore marks. Neris rigs a handline across the gap from the pass to the traverse.')
  ],['4','5','Follow Neris’s handline']),
  local('window','maths',3,'The Last Window','x0','A warm pane turns slowly above the restored dome.',[
    act('key','pockets','Search the lining of the winter coat','The woman lets you open a pocket sewn shut from the inside. A square key fits the paper locks on the cartographer’s chart.'),
    act('plate','cartographer','Unfold the uncut chart','The cartographer lifts a pasted square from the smallest village. “Someone cut this by hand. The chart press leaves no glue.”'),
    act('rubbing','snow','Borrow the village rubbing','The sculptor took a rubbing before the last thaw. A single square is lit in every house.'),
    keep('pane','maths/x0','Restore the observatory window','Choose the two panes that still show the village before the thaw. The village is missing from the clean copy.',
      ['Original chart','Clean copy','Winter rubbing'],[0,2],'Look beneath the pasted corner and through the sculptor’s paper.',
      'Light strikes a line of houses missing from the copy. A latch turns. The Window Keeper leaves the pane ajar.')
  ]),
  local('unfinished','modelling',0,'The Unfinished','0','The kiln door stands open. Blank’s own mark sits above it.',[
    act('clay','blank','Offer Blank a lump of clay','“They keep making me copies of their hands.” Blank presses a thumb into the clay. The print has no whorls. “Please ask the Mould Maker to wait before cutting any.”'),
    act('permission','mould','Ask the Mould Maker to wait','The maker puts down the knife. “Leave the hollow where the thumb was. Blank will show you at the forecast kiln.”'),
    decide('fire','modelling/0','Set Blank’s mark in the kiln','Blank offers a thumbprint and a clay ring. Which mark will you fire for the doorway?',[
      ['print','Fire the print','A smooth thumbprint seals the lintel. Blank runs a finger over it every time the door opens.'],
      ['ring','Fire the ring around the print','The print stays soft inside a fired circle. Every morning Blank presses it into a new shape.']])
  ]),
  local('cathedral','modelling',1,'The Growing Cathedral','1','A ribbed roof arches over the mushroom choir.',[
    act('sacks','counter','Collect the harvest labels','The counter hands you three sacks. “These are the dry loads. Put the heaviest on the crown and the nave will sag. The Fern Custodian has the pruning claw.”'),
    act('cut','fern','Guide the pruning claw','An amber slit narrows in the brass housing. The claw shears three rotten ribs away. On the sound wood below, a green stain runs down to the frog pond.'),
    act('marsh','frog','Mark the waterline in the nave','The attendant sets a frog on the lowest rib. It leaps at once to dry ground. A line of green prints marks how far the flood reached.'),
    act('rafters','shepherd','Walk the ribs of the nave','“The wide rib takes the greatest load, the side rib the next, the crown the least.” The choir has moved outside.'),
    sort('roof','modelling/1','Brace the cathedral roof','Start at the wide rib and work towards the crown. Hang the loads from heaviest to lightest.',
      ['Reeds · 4','Bark · 9','Spores · 1'],[1,0,2],'Bark goes on the wide rib. Spores hang from the crown.',
      'Three ribs take the weight. The choir comes back inside. When they stop singing, something beneath the floor holds the last note.')
  ]),
  local('footprints','modelling',2,'A Road Without Footprints','4','Bare footprints in clay lead beyond the circle of boot marks.',[
    act('boot','tired','Trace the pilgrim’s worn heel','A split heel makes two crescents at each step. The same double mark covers a hundred yards of clay. From the Aisle of Wandering Feet a voice calls the hour twice.'),
    act('echo','crier','Call into the clearing','The crier calls your name. The same voice comes back from behind you three times. Beyond the third echo something takes a single step. A broom scrapes over it.'),
    act('broom','tender','Turn the broom upside down','“I swept after every circuit. Twice I found a bare foot beyond the turn.” The tender lets the mud settle.'),
    keep('trail','modelling/4','Cut the loop in the trail','Mark the two prints outside the pilgrim’s repeating pair. Leave the crescents untouched.',
      ['Left crescent','Bare toes','Right crescent','Bare heel'],[1,3],'Trace a bare foot from heel to toe.',
      'The bare prints lead to a small clearing. The tender leaves a path unswept between the Testing Beds and the Aisle of Wandering Feet.')
  ],['3','4','Follow the unswept path']),
  local('children','modelling',3,'Tomorrow’s Children','7','Pearl keeps a fresh planting log on the nursery sill.',[
    act('seeds','garden','Pick up two seed packets','The gardener hands over peas and a packet of beans from one perfect summer. “I might save the beans for rain. Ask the Perfect Student at the Rootbound Kilns when the next shower is due.”'),
    act('forecast','student','Ask for tomorrow’s rainfall','The student recites the rain for every day of that perfect summer. Little Pearl has left a fresh log at the nursery in Pearlwood Cradle. The first page is dry.'),
    decide('bed','pearl','Plant a bed for Little Pearl','“In seventeen tomorrows, I think I like peas. Can we keep a record even when nothing sprouts?”',[
      ['split','Plant peas and beans side by side','Pearl opens the log flat. Peas on the left page, beans on the right. “Even if nothing grows, I’ll write that down.”'],
      ['next','Plant peas and save the beans for rain','Pearl sows the peas and stitches the date onto the sealed bean packet. “What do I put in the book if the rain never comes?”']])
  ]),
  local('bell','causal',0,'The Bellman’s Trial','0','A new warning rope hangs beside the old water marks.',[
    act('rope','maro','Uncoil Maro’s bell rope','“The court put the ringing first.” The salt reaches halfway up the rope. A slip tied to the end records a bell at six.'),
    act('rain','rain','Read the tender’s night book','The first rain fell at four. Water reached the first mark at five. The bell rang at six.'),
    sort('timeline','causal/0','Reconstruct the first watch','Lay the watch slips in time order. The rain began at four, the first mark was wet at five and the bell rang at six.',
      ['Bell','Rain','Water mark'],[1,2,0],'The water had already risen when Maro reached for the rope.',
      'The court withdraws the charge that ringing caused the first rise. Maro rehangs the rope. A warning may still change what happens next.')
  ]),
  local('hands','causal',1,'The Minister’s Hands','1','A wax dispatch box records the courier’s part in every order.',[
    act('wax','courier','Trace the red wax','The courier opens a coat stiff with wax. A seal has left its mirror image above the heart.'),
    act('ledger','scribe','Lift the page from the ledger','“The minister signed, the courier carried, the operator turned.” The Scribe runs a finger over the bare patch. “I polished the middle name away.”'),
    sort('relay','causal/1','Reseal the order','Who handled the dispatch? Select each person in order, from the one who signed it to the one who received it at the gate.',
      ['Gate operator','Courier','Minister'],[2,1,0],'The courier carries the minister’s seal to the operator.',
      'The scribe binds the courier’s receipt into the ledger. A clean pair of hands can still begin an order.')
  ]),
  local('plans','causal',2,'The Rejected Plans','2','The admissions office opens a second desk for outside testimony.',[
    act('chalk','engineer','Cast the pavement in wet paper','The engineer kneels beside a chalk diagram. “This is the outlet they forgot to put on the plan inside.”'),
    act('rule','clerk','Inspect the admissions rule','The clerk shows you the door ledger. Only the wealthy or the exceptionally gifted were heard. There was no register outside.'),
    decide('outside','causal/2','Reopen the hearing','The clerk unlocks a second desk. Whose record should be taken first?',[
      ['pavement','Copy the pavement plans','The engineer lays the wet cast across two desks. The missing outlet appears in the margin of every new plan.'],
      ['refused','Make a roll of those refused','The first witness signs with an ink-black thumb. The clerk leaves the page open for anyone still outside.']])
  ]),
  local('blanket','causal',3,'The Striped Blanket','4','A striped washing line links the two infirmaries.',[
    act('hem','village','Unpick the striped hem','The village doctor sews a case number into each blanket before the crossing. The sickest travel first.'),
    act('boat','hospital','Open the receiving ledger','The hospital book records one arrival and one departure under the same stitched number. The village book has no entry for the return.'),
    keep('return','causal/4','Match the return passage','Find both crossing slips for the patient whose blanket is numbered 41. Keep the outward and return slips together.',
      ['41 · first crossing','14 · first crossing','41 · return'],[0,2],'Read the stitches left to right. The return has the same number.',
      'The doctors exchange a letter with each blanket. Their boat can now carry you between the infirmaries, and both ledgers keep the difficult cases.')
  ],['3','4','Board the infirmary boat']),

  across('envelope','The Blue Envelope',[
    act('take','post','Accept the blue envelope','A blue envelope, dry inside a drowned satchel. “Take it to the old dome at Frost Lookout, at the far end of the Lattice.”'),
    act('open','window','Deliver the blue envelope','The Keeper holds the letter to the light. “My sister’s blue envelope. It says ‘Leave the window open. I know the way.’ Tell the postman it arrived.” She leaves her copy by the fixed glass and hands you the signed receipt.'),
    act('reply','post','Return the signed receipt','Delivered. The Postman crosses the drowned street off his round. The stamp is still dry.')
  ]),
  across('ember','Ember',[
    act('ask','name','Offer to find a name','“One I’ll hear even through a closed kiln.” The little Golem has left a space in the glaze.'),
    act('nurse','nurse','Ask for a name that carries','“Ember.” The nurse cups her hands round the word. “It stays warm all the way down to the harbour.”'),
    act('offer','name','Call across the harbour','“Ember.” The little Golem waits. “Say it again. From over there.” You walk to the other end of the harbour. “Ember!” Before the echo has reached the kiln, the Golem is already running towards you. “Yes?” A warm letter goes back to the nurse, signed with a thumbprint.')
  ]),
  {...across('thimble','The Thimble Expedition',[
    act('red','orra','Copy the captain’s testimony','Orra brought the Thimble home under one red sail.'),
    act('blue','neris','Copy the mountain testimony','Neris remembers two blue sails stretched over a camp.'),
    act('mast','tender','Copy the forest testimony','The Trail Tender saw a mast without sails pass into the woods.'),
    act('home','ferry','Copy the ferryman’s testimony','The Ferryman brought the crew home before they sailed.'),
    decide('file','foundations/h','File the four incompatible voyages','Four witnesses agree on the departure date. Each remembers a different ending. How will you keep their accounts?',[
      ['layers','Lay the four voyages over one another','Four wakes cross on a single page. One ends at the jetty before it starts. The ink in your lantern recoils.'],
      ['leaves','Bind four separate logbooks','The archive accepts four volumes under a single number. In the silence between them, you hear a fifth hull creak.']])
  ]), unordered:4},
  across('sounder','The Sounder’s Previous Lives',[
    {...act('ink','passenger','Compare the old handwriting','“You wrote ‘again’ beside your name. You always curl the g that way.” Your hand repeats the stroke before you can stop it.'), resolved:1},
    {...act('chair','window','Hold the lantern to the pane','Two reflections of the same council table. One chair fewer in the second. A hand on the glass wears your ring.'), resolved:2},
    {...act('cuff','pearl','Ask Pearl about the wet cuff','“I watched you start the wheel. Your sleeve was wet when you reached for it. Shall I tell you which time?”'), resolved:3},
    decide('key','operator','Lay your hand beside the key','The key fits the salt mark in your palm. “Do you remember what you promised me?”',[
      ['admit','Admit you remember signing','“Then let the record show both our hands.” The operator lays the key beside the register and draws up two chairs.'],
      ['listen','Ask to hear the promise again','“You said no one would have to live this night twice.” You repeat the words. Together you hang the key above the tide mark.']])
  ])
];

export const taleById = Object.fromEntries(tales.map(t=>[t.id,t]));
export const beatKey = (t,s) => t.id+'/'+s.id;
export const finished = (q,t) => !!q.done[beatKey(t,t.steps.at(-1))];
export const progressOf = (q,t) => t.steps.filter(s=>q.done[beatKey(t,s)]).length;
export function description(q,t,s) {
  return s.choices?.find(([key])=>key===q.done[beatKey(t,s)])?.[2] || s.result;
}
export function readySteps(q,t,resolved=4) {
  const remaining=t.steps.filter(s=>!q.done[beatKey(t,s)]);
  const group=t.unordered && remaining.filter(s=>t.steps.indexOf(s)<t.unordered);
  return (group?.length?group:remaining.slice(0,1)).filter(s=>(s.resolved||0)<=resolved);
}
export function offers(q,at,resolved) {
  return tales.flatMap(t=>readySteps(q,t,resolved).filter(s=>s.at===at).map(s=>({t,s})));
}
export function solveAction(q,t,s,answer,resolved) {
  if(!readySteps(q,t,resolved).includes(s)) return false;
  if(!validEvidence(s,answer)) return false;
  const key=beatKey(t,s);
  q.done[key]=s.choices?answer:true;
  delete q.drafts[key];
  q.known[t.id]=true;
  return true;
}
export function validEvidence(s,answer) {
  if(s.choices && !s.choices.some(([key])=>key===answer)) return false;
  if(s.order && (!Array.isArray(answer) || s.order.length!==answer.length ||
    !s.order.every((v,i)=>s.set?answer.includes(v):answer[i]===v))) return false;
  return true;
}

// Take a single snapshot of the old transcript before switching to stable event keys.
// New prose can change freely. A completed delivery never has to be replayed.
export function storyState(quests,voices={}) {
  if(!quests.stories) {
    const done={};
    const has=(id,re)=>voices[id]?.lines?.some(l=>re.test(l));
    if(voices.post) done['envelope/take']=true;
    if(has('window',/blue envelope/)) done['envelope/take']=done['envelope/open']=true;
    if(has('post',/^Delivered\./)) done['envelope/take']=done['envelope/open']=done['envelope/reply']=true;
    if(voices.name) done['ember/ask']=true;
    if(voices.nurse && voices.name) done['ember/nurse']=true;
    if(has('name',/Ember/)) done['ember/ask']=done['ember/nurse']=done['ember/offer']=true;
    for(const s of taleById.thimble.steps.slice(0,4))
      if(has(s.at,/Thimble/)) done['thimble/'+s.id]=true;
    quests.stories={done,known:{},drafts:{}};
  }
  const q=quests.stories;
  q.done||={}; q.known||={}; q.drafts||={};
  return q;
}
