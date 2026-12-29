// Port scenes have their own memory. Hearing a welcome never advances a
// resident's optional story, grants a boss visit or counts as testimony.
import { residents } from './remnants.js';
import { RARITIES } from './companions.js';
import { keeperFor } from './keepers.js';

const firstKeeper = keeperFor('f01-randomness','foundations').name;
export const landings = {
  foundations: {
    id:'passenger', title:'The last ferry to Driftwood',
    lines:[
      'Mind the gap, Sounder. This is Driftwood Isle. Last winter we tied up at the foot of the sea wall. Now we tie up at the top.',
      'Here, unfold this rubbing of the harbour register. See those two holes? A hooked brass staple held the page. The salt took half the writing. Who was allowed to write “All home”?',
      {id:'fenCups',text:'If everyone came home, why does Old Fen still set two cups out every night? His brother’s boat was due the evening the beacon went dark.'},
      'Four islands once kept watch together. We called it the Concordance. The night it broke, the Observatory sent one last order. Nobody here agrees what it said.',
      'Your lantern can read the old ink. Help the '+firstKeeper+' check the signal log. Or find Pip at Lantern Point. There’s something knocking under the boards.'
    ],
    topics:[
      ['What is a Sounder?',[
        'We used to lower a lead weight to find the depth. You do much the same with a story. Find out what it rests on.',
        'Bring what you learn from all four islands to the Forgotten Observatory. If anyone asks you to swear to something you haven’t seen, remember that second cup.'
      ]],
      ['Why is my lantern moving?',[
        'There’s a little octopus in there. Hold the glass against your letter. See how the ink reaches back?',
        'Keepers pay Living Ink for work like checking that log. Spend '+RARITIES.common.cost+' at the Tide Pool and a scholar’s echo can walk with you.'
      ]],
      ['Have we met?',[
        'On the crossing you fell asleep with your hand over the flame. I had to prise your fingers loose.',
        'Last time, you did the same for me.'
      ]]
    ]
  },
  maths: {
    id:'astronomer', title:'A nail in the sky',
    lines:['Welcome to the Lattice. Put your eye to that brass ring. The nail in the wall ought to cover the north star.',
      'I set it there myself. Now the star is a thumb’s width out. The Academy wants me to amend every chart we sent the fleet.',
      'Before I do, will you check the order of the lenses in the Hall of Crossing Beams?']
  },
  modelling: {
    id:'name', title:'The morning bell',
    lines:['Golem Reef. Please mind my sleeve. The glaze is still soft.',
      'Every morning the Foundry fires a new forecast into our backs. I’m meant to warn a village of heavy rain. That village has been under water for nine years.',
      'Could you look at the firing records in the Wood of First Firing? I’d like to know who still asks for me.'],
    topics:[
      ['Where do I start?',[
        'Look for the old light’s log in the Wood of First Firing. The '+keeperFor('m02-forking-data','modelling').name+' can show you how one observation changes the weight of an explanation.',
        'There are eight keepers in the Wood. Farther inland, the writing desks carry your questions back here. You can hear the nib scratching at both ends.'
      ]],
      ['Who else is being fired?',[
        'Blank is still soft enough to make a mark. The Mould Maker has a knife to cut the whorls. I wish someone would ask Blank first.'
      ]]
    ]
  },
  causal: {
    id:'ferry', title:'High water at the Keys',
    lines:['Tie up on the court steps. That iron ring used to be for the judge’s horse.',
      'The Directorate says the gate crews flooded Arrowhead Keys. The crews say the water was already at their throats when they pulled the levers.',
      'Find Maro at the Warning Quays. He kept the rope. The Reservoir Tender kept the night book. I was rowing in the dark. I can tell you who got out, but I can’t give you the time.'],
    topics:[
      ['Who ordered the watch?',[
        'The minister’s desk stood high and dry. You could still hear boots running from there to the gates.',
        'Try the Arcade of Messengers when the road opens. The Retired Council Scribe lives here at the harbour if a page looks wrong.'
      ]],
      ['How do I test the court’s claim?',[
        'Ask the '+keeperFor('c01-confounding','causal').name+' at the Warning Quays about the physicians’ letters. Two tallies can rise together for all sorts of reasons.',
        'At the Sluice Works you can raise a channel by hand. Keep the model and the night book on separate pages. We still have to live with what happened here.'
      ]]
    ]
  }
};

export function welcome(island, {vn, button, leave, heard}) {
  const port = landings[island], resident = residents.find(r=>r.id===port.id);
  const remaining = new Set(port.topics);
  function speak(lines) {
    vn.show({title:port.title, speaker:{name:resident.name,residentId:resident.id},
      lines:lines.map(line=>line.id ? {...line,onRead:()=>heard(line.id)} : line), onClose:leave, closeLabel:'Step ashore',
      actions:[...remaining].map(topic=>button(topic[0],()=>{
        remaining.delete(topic);
        speak(topic[1]);
      },'ghost small'))});
  }
  speak(port.lines);
}
