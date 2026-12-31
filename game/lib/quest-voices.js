// A lesson may change how a resident reads a clue. Never infer a resident's
// decision from a grade, a solved board, a transcript or another person's tale.
export const comments = {
  fen:['f09-power','I keep two lists now. False alarms on one, calls we might have missed on the other. Neither tells me if my brother rang that bell.'],
  orra:['f10-intervals','Give me the narrowest interval you like. Where on those slips is there room for the captains who never came in?'],
  post:['f11-correlation','I tried the botanist’s ruler on our station book. The line runs right off the last reading. I stopped my pen there.'],
  widow:['f12-many-tests','The Librarian put every test back on the docket. Who kept the papers that never made it into my bundle?'],
  astronomer:['mm02-matrices','When I turn the frame first, the spot misses my thumb. I wrote the order on the back of the glass.'],
  apprentice:['mm06-linear-maps','Master called this a second alphabet. Move both marks and you can follow where every point between them goes.'],
  prism:['mm10-rotations','A turned scarf still measures a yard. A second shadow would take more than a turn.'],
  choir:['mm35-complements-function-spaces','You took the hymn out of the hum and there was a note left. Hold that note against the frame and feel the brass tremble.'],
  brother1:['mm09-projections','My knife casts the shape on that rail. His could cast it too.'],
  brother2:['mm14-svd','Turn the lantern just so and there’s hardly any stair left. I still hear the fall.'],
  brother3:['mm15-low-rank','I could close my eyes and tell you about the peel. The little copy has no room for a curl that thin.'],
  miner:['mm05-basis-rank','Four feet of chalk, three readings and two of them say the same thing. Give me a mark in a new direction.'],
  neris:['mm23-gradient-descent','I cut my stride in half. Stopped overshooting the ledge. Still had to check where I’d landed.'],
  pilgrim:['mm17-gradients','The steepest step here takes me straight up a wall. It tells me very little about the next valley.'],
  hermit:['mm20-hessians','I stood still where the ridge lay flat. Snow slid off one way and banked up the other.'],
  pockets:['mm28-pca','Your chart kept the longest swing. Do you ever worry about what fits in the smallest pocket?'],
  cartographer:['mm29-pca-practice','I put a second pin through the short axis. However neatly the coast fits, I want to see what the plate left out.'],
  snow:['mm42-latent-pca','My hands shake in the cold. The two rubbings differ by a hair at every window. I want to know where the sill really was.'],
  window:['mm28-pca','I can fold a whole sky into this window if you let me choose what goes dark.'],
  blank:['m01-golems','The little clay models can do only what we ask them to do. I want to make something nobody asked for.'],
  mould:['m04-grid','I kept every mould that might fit. The marks beside them tell me how much weight to give each one.'],
  counter:['m35-overdispersion','Even when the sacks are the same size, one bed is thick with spores and the next is bare. Keep their labels.'],
  fern:['m08-ppc','I tried growing your paper harvest ten times. Where are all the empty fronds I keep finding here?'],
  frog:['m36-zero-inflation','A silent pond could be empty or full of frogs that saw me coming. I leave a space for both.'],
  shepherd:['m38-partial-pooling','I gave each bed its own tally. For the beds with the fewest counts I look at the others before I order timber.'],
  tired:['m29-diagnostics','A thousand steps. Each print right on the one before. How much country do you think I’ve seen?'],
  tender:['m27-metropolis','I marked a night even when the walker stayed still. Otherwise the register would miss half the wait.'],
  crier:['m28-hmc','The echo comes round the loop. That crack where the ground gives way is another danger altogether.'],
  student:['m20-overfitting','You turned the page and I knew every line except the one you had covered. Can we try again with a fresh page?'],
  garden:['m23-waic','You estimated how well we might do on a fresh page. I left one bed out of yesterday’s book for just such a test.'],
  pearl:['m40-new-clusters','Before the first shoot, I don’t know how a new bed will grow. I leave room for a surprise.'],
  name:['m01-golems','They wrote down exactly what I should say. There’s no line in the firing book for choosing my own name.'],
  nurse:['m42-measurement-missing','There’s a gap in the kiln book. Someone was ill that night. A blank can’t tell you the kiln was cold.'],
  maro:['c01-confounding','Every time I heard the current turn, I pulled that rope. Did the court ask about the current?'],
  rain:['c03-do','Watching a night when the bell rang is one thing. Pulling it yourself on a quiet night is another.'],
  courier:['c11-frontdoor','They followed my route. Did they check for another runner? A letter can travel more than one way.'],
  scribe:['c06-graphs','I drew an arrow from the signature to the box. You can ask me why it belongs there. I had the key.'],
  clerk:['c08-chains-forks-colliders','That old ledger shows the talent and wealth of the people I let in. I never counted everyone who knocked.'],
  engineer:['c14-assumptions','The court heard nobody from my street. Whose case could they compare with mine?'],
  village:['c15-matching','I looked for a patient just as ill who stayed on our shore. I couldn’t always find one.'],
  hospital:['c16-propensity-ipw','Give the rare arrivals more weight if you must. But no weight puts a missing patient into this ward.'],
  operator:['c04-counterfactuals','I can turn the key once. Neither position shows me what the other would have done that night.'],
  ferry:['c28-hidden-confounding','The old pilot could smell the turn of the tide. Nobody asked her to write it down before she sent the boats out.']
};

// These lines depend on an actual repair. If a board is solved first, avoid
// claiming a repaired crossing, delivered letter or appeal that never happened.
const before = {
  sella:['boots/appeal','They took the inspection lamp away. I keep both boots here in case the court asks to see them.'],
  mould:['unfinished/fire','I can open the mould now. The knife stays here until Blank decides.'],
  blank:['unfinished/clay','I can hear my own fingers scraping the clay. I don’t know what I want to make yet.'],
  shepherd:['cathedral/roof','The cathedral has stopped growing. I’m still waiting for a roof.'],
  tired:['footprints/trail','The cistern is still. I can make out another set of tracks beyond the turn.'],
  garden:['children/bed','I keep looking at that patch of bare earth. What would Pearl plant there?'],
  nurse:['ember/offer','The Forge released its papers. I’ve kept the speaking tube open in case someone calls.'],
  widow:['nine/page','The bells have stopped. The ninth clerk has put his pen down. Perhaps he’ll listen now.'],
  prism:['colour/light','The pin settles the order. The gap between green and blue still shows in my scarf.'],
  window:['window/pane','The brass dome moves again. There’s an empty frame above the sill. The Last Cartographer used to have a plate that fitted it.'],
  tender:['footprints/trail','I heard the cistern empty and the echo went with it. I’m keeping my broom here.'],
  maro:['bell/timeline','The sluice has stopped its grinding. The court still has the order of the watch wrong.'],
  rain:['bell/timeline','I took the book out of the sluice before the water got it. Maro should see the times.'],
  scribe:['hands/relay','The tower has released a seal. I’ve kept that line in the register bare.'],
  clerk:['plans/outside','The inner lock has come free. I’m still waiting for the first name from the pavement.'],
  engineer:['plans/outside','The lock clicked. The chalk is still outside.'],
  village:['blanket/return','The scales have stopped tipping. I’m still waiting to hear who came back.'],
  hospital:['blanket/return','The wards are quiet enough to check my receiving book now.']
};
export function afterBoss(id,changed,done) {
  if(id==='widow' && done['nine/page']) return 'The court has opened a place for families beside the well.';
  if(id==='shepherd' && done['cathedral/roof']) return 'The rafters are holding through the storm.';
  if(id==='tender' && done['footprints/trail']) return 'I tied the broom up with string. It keeps wanting to run off.';
  if(id==='scribe' && done['hands/relay']) return null;
  if(id==='student' && done['children/bed']) return null;
  if(id==='window' && !done['window/pane'] && done['window/rubbing']) return 'You have the old chart and a rubbing now. Try them here in the empty frame beside the fixed glass.';
  if(id==='window' && !done['window/pane'] && done['window/plate']) return 'The dome turns again. The frame by the fixed glass is still empty. Try the Snow Sculptor’s Studio on Last Lens Ridge. There was time for a rubbing before the thaw.';
  const cue=before[id];
  return cue && !done[cue[0]]?cue[1]:changed;
}

const repairs = {
  widow:['nine/page',{name:'His name is alone on that leaf. I’m putting the second pen beside it.',source:'I bound the envelope from the court round the dispatch. One slip keeps all nine pages together.'}],
  post:['nine/carbon','I’ve written the dispatch number on all nine envelopes. They can’t make nine senders of him now.'],
  apprentice:['colour/light','I copied the order from Master’s scratches. The green-blue thread crosses them both.'],
  prism:['colour/light','The sleeve is finished. When I move my wrist the light on the snow moves with it.'],
  choir:['colour/light','No second shadow when the altos come in. I’ve asked them to sing it once more.'],
  astronomer:['colour/light','I timed the eclipse again. That narrow band stayed bright all the way through.'],
  brother1:['brothers/stone',{shared:'I ran a nail through the nick on the stone. All three of us signed there. This time I cut the pear in three.',separate:'My initials are on the left. I read the other two accounts before I cut today’s pear in three.'}],
  brother2:['brothers/stone',{shared:'The notch belongs to all three of us. The sound is still mine.',separate:'My account starts with a sound. He let me keep it that way.'}],
  brother3:['brothers/stone','We each touched the stone. I still smell burnt fruit on my fingers.'],
  miner:['brothers/stone','Three sets of initials. I can find the column from either floor.'],
  neris:['mountain/traverse','I crossed it with my eyes shut. The line knows where the saddle is, even in fog.'],
  pilgrim:['mountain/traverse','I tied a ribbon at the sixty-five fathom knot. It was waiting for me when I came back.'],
  hermit:['mountain/traverse','The plumb line hasn’t moved. I let the visitors use the other end.'],
  cartographer:['window/pane','I’ve unfolded the village corner for good. A crease runs straight through my own roof.'],
  snow:['window/pane','At night I count the squares of light. My rubbing still fits them all.'],
  pockets:['window/pane','I stitched the chart key to my cuff. I want to see that window turn again.'],
  window:['window/pane','I can see the village from the turned pane. I’m leaving the latch open.'],
  blank:['unfinished/fire',{ring:'Look, I changed the middle again. The rim still fits.',print:'I trace my thumb every time I go in. It hasn’t moved.'}],
  mould:['unfinished/fire','I put the knife away. Blank made both marks and let you choose which one to fire.'],
  shepherd:['cathedral/roof','The choir came back. Listen for the note that hangs on after they leave.'],
  counter:['cathedral/roof','I kept the bark label. Nine on the wide rib, and every frog still dry.'],
  frog:['cathedral/roof','I sent a frog up there at high tide. Dry feet all the way to the crown.'],
  fern:['cathedral/roof','The claw left every frond intact. One has curled round the new peg.'],
  tired:['footprints/trail','The bare tracks go beyond the turn. My heel doesn’t fit them.'],
  crier:['footprints/trail','I called along the clay path. Something out there answered a moment too late to be me.'],
  tender:['footprints/trail','I left the clay alone. Every morning the bare prints go a little farther.'],
  garden:['children/bed','Pearl asked me to save an empty line for the days when nothing comes up.'],
  student:['children/bed','Pearl asked me what tomorrow smells like. I’ve been sitting here for an hour. I think I like the question.'],
  nurse:['ember/offer','The thumbprint on the letter is still warm. I fold it over my knuckles at night.'],
  rain:['bell/timeline','We tied three knots into the new rope, in the order the book remembers.'],
  courier:['hands/relay','The wax on my coat matches the receipt. The ledger finally has a line for my hands.'],
  scribe:['hands/relay','There. Between the minister and the operator. I shall have to learn to live with a little untidiness.'],
  engineer:['plans/outside',{pavement:'I can read the outlet on the plan without kneeling now.',refused:'The first name on the new roll belongs to someone I used to draw beside.'}],
  village:['blanket/return','I unpicked the return letter. Forty-one came home. I’ve only entered the name once.'],
  hospital:['blanket/return','The same blanket went across twice. Now we send the letter back with it.'],
  ferry:['thimble/file',{layers:'The little line running backwards is mine. You left it where I drew it.',leaves:'I keep a finger between the pages. My crew are still home before they put out.'}],
  passenger:['sounder/key','The salt’s come off your palm. I remember a time you couldn’t open your hand.']
};

export function witnessReplies(id,done,isDone) {
  const repair=repairs[id];
  const choice=repair && done[repair[0]];
  const link=comments[id];
  return {
    repair:choice && (typeof repair[1]==='string'?repair[1]:Object.hasOwn(repair[1],choice) && repair[1][choice]),
    lesson:link && isDone(link[0]) && link[1]
  };
}

export function witnessNotes(id,done,isDone) {
  const {repair,lesson}=witnessReplies(id,done,isDone);
  return [repair,lesson].filter(Boolean);
}
