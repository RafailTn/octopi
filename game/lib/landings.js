// Port scenes have their own memory. Hearing a welcome never advances a
// resident's optional story, grants a boss visit or counts as testimony.
import { residents } from './remnants.js';
import { GACHA } from './gacha.js';
import { keeperFor } from './keepers.js';

// The same lead is spoken on the crossing and ringed on the first map.
export const firstDesk = { foundations:'f01-randomness', maths:'mm02-matrices', modelling:'m02-forking-data', causal:'c01-confounding' };
const firstKeeper = keeperFor(firstDesk.foundations,'foundations').name;
export const landings = {
  foundations: {
    id:'passenger', title:'The last ferry to Driftwood',
    lines:[
      'Mind the gap, Sounder. This is Driftwood Isle. Last winter we tied up at the foot of the sea wall. Now we tie up at the top.',
      'Look at this rubbing of the harbour register. A hooked brass staple left those two holes. Salt blurred the headings, but “All home” is still clear. Who was allowed to write in that book?',
      {id:'fenCups',text:'If everyone came home, why does Old Fen still set two cups out every night? His brother’s boat was due the evening the beacon went dark.'},
      'The four islands once kept watch together. We called it the Concordance. The night it broke, the Observatory sent one last order. Nobody here agrees on what it said.',
      'My first commission began on a slate. Predict, experiment, follow the keeper’s example. Then try a fresh case yourself. Only pages marked “Scored” go in the watch book.',
      'You earn a mark for a correct first try without help. When “Ask a companion” glows, a scientist in your party can reply. A hint counts as help. A joke doesn’t. Both use a daily turn.',
      'Your lantern reveals the old ink. For your first commission, find the '+firstKeeper+' and check the signal log. Or visit Pip at Lantern Point to investigate the knocking under the boards.'
    ],
    topics:[
      ['What is a Sounder?',[
        'We used to lower a lead weight to find the depth. You do much the same with a story. Find out what it rests on.',
        'Bring what you learn from all four islands to the Forgotten Observatory. If anyone asks you to swear to something you haven’t seen, remember that second cup.'
      ]],
      ['Which answers go in the watch book?',[
        'I once predicted six tails in a row. The keeper handed me a coin and told me to try it. “Unscored,” she said. “That’s what the chalk’s for.”',
        'Then she asked me to work out the odds. Look for “Scored” by the page number, even when the answer means moving a dial. You can keep trying after a miss.',
        'If a keeper asks for a plan, choose “Show options” or “Use this plan” before asking a scientist. At the end, put the slate away and see what you can recall. That part’s yours to judge.'
      ]],
      ['Why is my lantern moving?',[
        'There’s a little octopus in there. Hold the glass against your letter. See how the ink reaches back?',
        'Keepers pay Living Ink for work like checking that log. At the Tide Pool, spend '+GACHA.cost+' ink to summon a scientist. When a question has you stumped, choose Ask a companion.'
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
      'Before I do, ask the '+keeperFor(firstDesk.maths,'maths').name+' here in the harbour to try the lenses in both orders. In the Hall of Crossing Beams you can turn the cranks on the beam frame yourself.']
  },
  modelling: {
    id:'name', title:'The morning bell',
    lines:['Golem Reef. Please mind my sleeve. The glaze is still soft.',
      'Every morning the Foundry fires a new forecast into our backs. I’m meant to warn a village of heavy rain. That village has been under water for nine years.',
      'Could you look at the firing records in the Wood of First Firing? I’d like to know who still asks for me.'],
    topics:[
      ['Where do I start?',[
        'Ask the '+keeperFor(firstDesk.modelling,'modelling').name+' here in the harbour about the three flashes. Then look for the old light’s log in the Wood of First Firing.',
        'Our eight keepers work here and in the Wood. Farther inland, the writing desks carry your questions back to them. You can hear the nib scratching at both ends.'
      ]],
      ['Who else is going into the kiln?',[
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
        'Ask the '+keeperFor(firstDesk.causal,'causal').name+' at the Warning Quays about the physicians’ letters. Two tallies can rise together for all sorts of reasons.',
        'At the Sluice Works you can raise a channel by hand. That model shows what could happen. We still need the night book to find out what actually happened here.'
      ]]
    ]
  }
};

export function welcome(island, {vn, button, leave, heard}) {
  const port = landings[island], resident = residents.find(r=>r.id===port.id);
  const remaining = new Set(port.topics);
  function turn(lines) {
    return {
      title:port.title,
      lines:lines.map(line=>line.id ? {...line,onRead:()=>heard(line.id)} : line), closeLabel:'Step ashore',
      actions:[...remaining].map(topic=>button(topic[0],()=>{
        remaining.delete(topic);
        vn.reply(turn(topic[1]));
      },'ghost small'))
    };
  }
  vn.show({speaker:{name:resident.name,residentId:resident.id}, onClose:leave, ...turn(port.lines)});
}
