// One reply for each person met. Use the actual final choice or action, never
// a neighbouring character's progress, an island score or a line of prose.
const replies={
  fen:['knocking/answer','I slept through the first bell. Now I keep waking to put the kettle on.',{
    name:'I let the rubbing dry under his cup. The name is safe. I wish I could say the same of him.',
    hatch:'I put the shell by his cup. If I tap the table with my elbow, I still hear that hinge.'}],
  pip:['knocking/answer','Look how far the tide went out while we were asleep.','I’m lending shells out in pairs now. Somebody ought to stay and listen from this end.'],
  orra:['voyage/pins','My logbook curled up in the sun. We had to hold it flat with a knife.','There’s a boat on the short channel already. I wrote down the time it left, before it could come back.'],
  net:['voyage/pins','Sun on the net shows every hole I missed last night.','The first skiff through the wreckage brought me two new oars. I cut seventeen and twenty-three into the handles.'],
  sella:['boots/appeal','He used to wake up just before the light. I still reach for him when I wake.','The clerk came under our awning. He took his boots off before he asked me for the name of the maker.'],
  bottle:['boots/appeal','All the bottles on the windowsill are throwing little suns on the wall.','They sent the bottle back. I’m keeping the label. One charge, whichever side faces up.'],
  widow:['nine/page','I left the curtains open. It took me a long time to remember what for.',{
    name:'The ink on his name is dry. I’ve lent my pen to the woman behind me.',
    source:'I stitched the slip in again. By sunrise somebody had written a new account on the back.'}],
  post:['envelope/reply','My first dry round. I keep ducking under eaves out of habit.','She signed for it. I’ve put the receipt where a little sun can get at it.'],
  passenger:['sounder/key','This time I bought a ticket for the return crossing. Just in case.',{
    admit:'I can bear hearing what you signed. I couldn’t bear another crossing where we pretended we’d never met.',
    listen:'You stayed to hear the promise through. For once I could leave the boat before the words began again.'}],
  apprentice:['colour/light','I’ve stopped winding the clock at midnight. It’s still going.','The green-blue thread crosses the hour mark at breakfast. I’ve left that tooth alone.'],
  prism:['colour/light','If I turn the glass just so, the ice looks warm.','I took a skein of that colour down to the dyer. She remembered its name.'],
  choir:['colour/light','We lost the first note. Everyone was looking out of the window.','The altos came in sharp. The frame sang them back into tune.'],
  brother1:['brothers/stone','I sharpened my knife. I left the nick in.',{shared:'I traced the nick on the stair. My hand knew where to stop.',separate:'My line on the stair gets the first light. I read the other two before I go down.'}],
  brother2:['brothers/stone','The stairs creak differently with the shutters open.',{shared:'The three names make a little rhythm. I tapped them out on the rail.',separate:'I had them read all three accounts aloud. That way I could tell whose voice was whose.'}],
  brother3:['brothers/stone','I woke with pear skin round my finger. No idea how it got there.',{shared:'We left a pear under the carving. One pear. This time I saw them take their shares.',separate:'Three stories. I put a curl of peel across the bottom of mine.'}],
  miner:['brothers/stone','The chalk has turned pink in the sun. I checked the seam twice.','I washed my temporary numbers off the steps. The brothers’ cuts stayed.'],
  neris:['mountain/traverse','I found the shadow of my roof on a slope I’d never seen.','The first one across the rope was the baker. There’s flour on every knot.'],
  pilgrim:['mountain/traverse','My destination stayed put while I slept. It feels almost rude.','I counted the knots on the way back. This time I came out at my own door.'],
  hermit:['mountain/traverse','Somebody’s chimney is level with my breakfast table.','The line hangs true. The number of visitors has become intolerable. I’ve boiled more water.'],
  pockets:['window/pane','I’ve found a scrap of daylight in my winter coat.','The chart key is safe on my cuff. I’ve put a little birdseed in the empty pocket.'],
  cartographer:['window/pane','The light came through the pinholes in my map before it reached the floor.','The restored pane puts a little square on my desk. I have drawn the village there.'],
  astronomer:['colour/light','I looked up this morning. It took both hands to lift my chin.','I caught the returning colour on a card. My hands shook so much the whole sky came out green.'],
  snow:['window/pane','My oldest statue is weeping down its collar.','The windows are in the dome now. I can let the snow go.'],
  window:['envelope/reply','The fixed glass is warm where I rested my forehead.','The Postman has my signature. I kept the blue fibre that came away on the glass.'],
  blank:['unfinished/fire','I put a wet finger on the sill to see how quickly it would dry.',{print:'My thumb has grown since the firing. I like having the old one up there.',ring:'The ring held. I pressed a new whorl into the middle before breakfast.'}],
  mould:['unfinished/fire','I turned the moulds mouth down. The light kept finding faces in them.',{print:'I left the print where Blank could reach it. Nobody has asked for a cast.',ring:'I left a damp rag over the centre. Blank can decide again tomorrow.'}],
  shepherd:['cathedral/roof','Something small and very determined is grazing on the west wall.','The braces held through the first spore fall. We can sleep under the roof again.'],
  counter:['cathedral/roof','The spores have begun to cast shadows. I keep counting those twice.','I hung a separate sack from each brace. No more guessing which side was heavy.'],
  tired:['footprints/trail','I sat down to watch my own shadow get shorter.','I followed my prints home. I did the last stretch backwards, just to see.'],
  tender:['footprints/trail','The broom is still leaning where I left it last night.','There are two sets of tracks beyond the loop. I swept around them.'],
  student:['children/bed','They asked what happens tomorrow. I had to leave a line empty.','Pearl made me keep a page for things the garden did that I hadn’t recited.'],
  garden:['children/bed','The seedlings leaned east all at once. I nearly fetched the inspector.',{split:'The two beds took the rain differently. I wrote the difference down before I watered.',next:'The sealed packet rattles when Pearl turns it. We’re waiting for the rain together.'}],
  pearl:['children/bed','I didn’t know leaves could be warm on just one side.',{split:'One little green hook in the left bed. Nothing on the right. I drew both.',next:'I counted the peas that came up. I’ll open the beans when it rains.'}],
  name:['ember/offer','The breakfast bell rang and I thought I heard someone call me.','Ember. The nurse called once and I came running.'],
  fern:['cathedral/roof','I put a thimble over the smallest frond. The sun comes on rather strong.','The claw is clean. The first new frond has curled around a brace.'],
  crier:['footprints/trail','Today the square sent my voice back a little late.','Someone came down the clay path while I was calling the hour. I forgot what hour it was.'],
  nurse:['ember/offer','I opened the kiln shutters and heard a whole row of little yawns.','I called Ember for breakfast. By the time the echo came back the bowl was empty.'],
  frog:['cathedral/roof','All the frogs voted to move the pond a little to the left.','The pond stayed under the chalk mark. The frogs have taken possession of the lowest brace.'],
  maro:['bell/timeline','I held the old rope until the light reached my wrist.','Someone else rang the first bell. I wrote down the water level before I looked up.'],
  rain:['bell/timeline','There is a line of salt inside the night book.','They left room for my water mark above the bell time. I signed the space between.'],
  courier:['hands/relay','The wax on my cuff came loose in one piece.','The new box has a slot for the time of delivery. The ink was wet when the gate crew came.'],
  scribe:['hands/relay','I had forgotten there were two colours in the minister’s ink.','I put my initials beside the time of copying. The courier left a different hand below.'],
  clerk:['plans/outside','We moved my desk an inch to keep the sun out of my eyes.',{pavement:'The wet cast dries across both desks. Applicants are tracing the little channel with their fingers.',refused:'The first page of the outside roll is full. I had to ask a witness to turn it for me.'}],
  engineer:['plans/outside','My shadow finished the drawing before I could.',{pavement:'The outlet survived the casting. A little rain ran right along it this morning.',refused:'My neighbour signed first. Halfway down the page I met a stranger who’d drawn the same drain as mine.'}],
  village:['blanket/return','We carried the wash into the courtyard before the patients woke.','Forty-one came back for a blanket. I recognised the stitches before I recognised the face.'],
  hospital:['blanket/return','Every bed by the window asked to have the curtains opened.','One arrival. One departure. I wrote the same name on both slips. One breakfast.'],
  operator:['sounder/key','The lever is still. I can take my hand away now.',{admit:'I set the two chairs in the sun. Sit beside me when you’re ready.',listen:'You heard the promise through. I’ve hung the key out of reach of the tide.'}],
  ferry:['thimble/file','My daughter says the boat looks quite ordinary in daylight.',{layers:'I held the four wakes up to the sun. Mine still arrives before the others leave.',leaves:'Four books on the passenger bench. I charged them a single fare.'}]
};

export function morningLine(id,memory,done={}) {
  if(!memory?.sunrise || !(memory.voices?.[id]?.count>0)) return null;
  if(!Object.hasOwn(replies,id)) return null;
  const [key,open,closed]=replies[id];
  const choice=done[key];
  if(!choice) return open;
  if(typeof closed==='string') return closed;
  return Object.hasOwn(closed,choice) ? closed[choice] : open;
}
