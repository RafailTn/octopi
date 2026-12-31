import { tracks, unitKey } from '../../content/course.js';
import { ROSTERS } from './battle.js';
import { districtProgress } from './clearance.js';
import { PASS } from './gates.js';

export const letter = 'When you reach the Observatory, they will ask you whether the sea must rise. Whatever you do, do not answer too quickly. And please, this time, remember the people who stayed behind.';
export const oath = 'Before you take an instrument through this gate, show me you know how to use it.';
// The islands can be resolved in any order. The dwindling drawing belongs
// to the Sounder's journey, never to a particular house or optional errand.
const memories=[
  'The octopus draws a little brass key, right down to the nick in its third tooth. Beside it are two clocks. One has counted centuries. The other has yet to finish the night.',
  'You turn the page. The octopus draws the key again, with two teeth. You hold up the first sketch. An arm smooths the paper over the missing tooth.',
  'The octopus starts the key three times. Each time it reaches the teeth, the ink pools in one place. You set the pen down together.',
  'One last key in the margin. A ring, a shaft, a smooth end. The octopus feels along the edge of the page for something it has forgotten.'
];
export const lanternMemory = resolved => memories[resolved-1] || '';
export const wrecklight = [
  'At Wrecklight Keep the court bell answers a signal from below. The records are genuine. Only returning crews could sign them.',
  'The Heron opens a new register. Beside each unanswered call she rules a space for a name. “Bring me the next crew before they sail.”'
];
export const cases = {
  foundations: {
    house:'The Archive', question:'The Heron Archivist suspects a forgery. Why does every ship in the register come home?',
    names:['Strand of Lost Ledgers','Court of a Hundred Witnesses'],
    clues:[
      'The Heron holds two leaves to the light. “Same watermark. Same hand.” Lantern Point logged a call from a boat missing from both leaves.',
      'The Flats kept only nets brought back to dry. The Weather Station copied its log from returning crews. The Heron finds a second catalogue number under the salt.'
    ],
    document:'Black Manifest', pieces:['A salt-black spine','The index of missing keels','A second accession stamp','The last distress calls'],
    resolution:wrecklight.join(' '),
    drawing:['A lighthouse with its beam under water','A tentacle writes in the margins of a ship’s log']
  },
  maths: {
    house:'The Academy', question:'Did the stars move, or did the surveyors move the sky?',
    names:['Hall of Crossing Beams','Mirror Stair','Gallery of Frozen Axles','Windward Calculators','Pass of Falling Stones','Snowblind Traverse','The Brass Meridian','The Folded Sky','Winter Sorting House','Last Lens Ridge'],
    clues:[
      'The Blind Surveyor feels two sets of scratches. “Both crews used the same plates. See where the beam lands when you reverse them? Follow the second spot to the Mirror Stair.”',
      'A plumb line from the old sight meets the rail at the frost mark. The mount has slipped sideways. The rail runs into the Gallery of Frozen Axles.',
      'Three axles cast one shadow. One axle can slip without moving the shadow at all. The Still Engine has two gauges. Do they really give us two readings?',
      'The Hollow Astronomer turns each dial one tick. The second shakes a bent tooth in the Great Orrery. Beneath it lies a strip of survey heights.',
      'The survey crews marked the same peak at different heights. A single wire feeds both needles. The crew at Snowblind Traverse had to find another way to check.',
      'The brake holds just inside the last stop. From the far slope the same stars return when the sight is level. Which setting did the Academy send to the fleet?',
      'The surveyors tested their rulers on fresh strips. The Frost Observatory’s calibration log gives the original tilt. Along the edge someone has written “Fold to fit the press.”',
      'The press kept the largest variations. A faint deep-current arrow has no slot on the compact sky plates. The margin carries the stamp of the Winter Sorting House.',
      'The grit could have come from either bed. The clerk checks the shipping book. Inside is an independent storm buoy log. A deep surge preceded the harbour rise. One storm warrants further checks.',
      'The inspector fits a lens well clear of the sorting line. Through it you can read the words on the ridge dome. “Frost Lookout holds the records. The door to the Leviathan is at Frost Observatory. The Forgotten Observatory was out at sea.”'
    ],
    document:'Discarded Chart', pieces:['A brass alignment pin','The full set of axes','A scale for depth','A translucent chart leaf'],
    resolution:'The Great Orrery turns in time with the stars. A shifting mount explains the dispute. Compression also dropped a low-variance deep current. Its size alone says nothing about storm danger. The separate buoy record gives us reason to investigate.',
    drawing:['A crooked star in a glass gear','Brass rings turn around a submerged library']
  },
  modelling: {
    house:'The Foundry', question:'Who keeps asking the Golems for tomorrow’s weather in villages where nobody lives?',
    names:['Wood of First Firing','Rain Ledger Hollow','Orchard of Clay','The Testing Beds','Aisle of Wandering Feet','Vault of Many Moulds','The Rootbound Kilns','Pearlwood Cradle'],
    clues:[
      'Three explanations hang beside the old light’s log. The Specimen Keeper keeps the next watch sealed. In the margin a drowned village has ordered tomorrow’s weather.',
      'A second order lies beneath the Gauge House readings. Its date is nine years after the village went under. The clerk has saved twelve fresh readings to test the forecast.',
      'The hourly signatures in the watch book are identical, down to a torn loop. The pressure bell stamps a fresh request without a hand on the rope.',
      'The bell’s orders all ask for the same village. At the Testing Beds, the favourite forecast loses its lead when a whole new village is held out.',
      'The runner’s book counts every circuit as a new valley. A split heel passes the same stone each time. The prints end at a rack of clay vessels.',
      'Each vessel holds one village’s reports. The mould for counting cracked pots bears the same Sunken Forge seal as the bell’s stamp. A thread leads out through the base.',
      'The village threads meet beneath the Rootbound Kilns. A report from one tank can change the estimate for another. Something under the nursery is listening.',
      'The Specimen Keeper finds the first forecasting Golem beneath the nursery. Mother-of-Pearl’s alarm shelf has no quiet forecasts. An empty clasp on the loom reads “Receipt”.'
    ],
    document:'Thousand Forecasts', pieces:['A nacre spool','The weights of the tides','A strip of alternate coastlines','A receipt signed at midnight'],
    resolution:'The midnight receipt fits the clasp beneath the nursery. The council received many weighted futures, including high water. Its circular printed one. Mother-of-Pearl wakes. “Did they like my answer? I gave them so many.” She unhooks the drowned village’s order stamp. For the first time in nine years, the morning bell misses a watch. She asks for a day off.',
    drawing:['A ceramic ear listening to a tree','Glass pipes connect living arms to a wheel of possible seas']
  },
  causal: {
    house:'The Directorate', question:'Why does the Sunspire order the gates closed each night? The Last Watchmaker demands to see the world in which he did nothing.',
    names:['The Warning Quays','Arcade of Messengers','The Unentered Court','House of Two Infirmaries','The Emergency Outlets'],
    clues:[
      'A night book records rising water before the operators opened channels to relieve it.',
      'A bell summoned a courier, who carried an order to the gates. The minister stayed dry.',
      'The inquiry heard only from districts that could still send a messenger.',
      'The Watchmaker lays the physicians’ registers side by side. Different patients arrived at the two doors.',
      'Water could flow either way through the emergency outlets, depending on which side was higher. We lack continuous water levels on both sides.'
    ],
    document:'Order of Closure', pieces:['The bell schedule','A ministerial seal','Testimony refused at the door','A carbon copy of the order'],
    resolution:'“The water was rising. The crews opened the channels. Then came the order to close them.” The council had seen worse floods beside open channels. The Watchmaker cuts the wire. “I can stop that order repeating. I cannot show you the harbour we would have had if they’d stayed open.”',
    drawing:['A key with teeth on the wrong side','A hand at the starting lever, its cuff wet with ink']
  }
};

// Derive permanent discoveries from the same monotone records that open the gates.
// In particular, do not infer a passed final from a pending checkpoint.
export function investigate(track, best, position, seen, finals={}) {
  const id = track.id, story = cases[id];
  const passed = track.units.map((_,i) => best(unitKey(track,i)) >= PASS);
  const next = passed.indexOf(false), count = Math.min(4,position);
  const complete = next < 0 && count === 4;
  const pending = next>=0 && Boolean(finals?.[unitKey(track,next)]);
  const lead = pending ? 'Your checkpoint is on file. Return to the guardian at '+story.names[next]+' for the final riddle.' : complete ? story.resolution : next < 0
    ? 'The district records are in order. Track down ' + ROSTERS[id][count].name + ' for the next fragment.'
    : (count === 4 ? 'The document is safe. To interpret it, ' : 'To follow the evidence, ') +
      'meet the guardian at ' + story.names[next] + '. Score at least '+Math.round(PASS*100)+'% on the checkpoint, then solve the final riddle.';
  return { ...story,id,passed,count,complete,lead,pending,visited:pending || !!seen || count>0 || passed.some(Boolean),
    fragments:story.pieces.slice(0,count), foes:ROSTERS[id].slice(0,count) };
}
export function guardianStatus(game, best, done, island, unit) {
  const key = island+'/'+unit, foe = game.battle.foes[island];
  const progress = districtProgress(island, unit, foe, done);
  const passed = best(key) >= PASS;
  const ready = passed || progress.ready;
  const pending = ready && !!game.finals?.[key];
  const opponents = ROSTERS[island].slice(foe.monster, foe.monster+progress.bosses).map(m=>m.name);
  return {...progress, passed, ready, pending, opponents};
}

export function guardianDirections(g) {
  if (g.passed) return 'This guardian has already granted passage.';
  const steps = [];
  if (g.missing.length) steps.push(`Finish every local commission (${g.total-g.missing.length}/${g.total} filed).`);
  if (g.posts.length) steps.push('Solve one field riddle at each remaining speaking tube — '+g.posts.map(p=>p.title).join(', ')+'.');
  if (g.opponents.length) steps.push('Defeat '+g.opponents.join(' and then ')+'.');
  if (g.pending) steps.push('Your checkpoint score is saved. Resume the final riddle with this guardian.');
  else if (g.ready) steps.push(`Score at least ${Math.round(PASS*100)}% on the checkpoint. Only answers you get right on your first try without help count. Then solve the final riddle.`);
  return steps.join(' ');
}

export function campaign(game, best, done) {
  return tracks.map(t=>{
    const c = investigate(t,best,game.battle.foes[t.id].monster,game.journal?.seen?.[t.id]?.length,game.finals);
    const unit = c.passed.indexOf(false);
    if (done && unit >= 0) {
      const g = guardianStatus(game,best,done,t.id,unit);
      if (!g.ready) {
        c.pending = false;
        c.lead = 'Before facing the guardian at '+c.names[unit]+', complete these steps. '+guardianDirections(g);
      }
    }
    return c;
  });
}
export function localTrack(t) {
  return {...t, units:t.units.map((u,i)=>({...u,title:cases[t.id].names[i]}))};
}

// Testimony is unlocked by progress, never by optional conversations.
const testimony = {
  foundations:[
    'The Heron moves an inkpot over a signature. “A forgery, surely. Nobody brings every ship home.”',
    '“The paper is right,” the Heron concedes. “I should have counted the empty berths.”'
  ],
  maths:[
    '“The stars are late,” says the Hollow Astronomer. The Blind Surveyor taps the frame. “Or we are early.”',
    'The Blind Surveyor has tied a hair across a screw. “There. It moved while we were speaking.”',
    'The Hollow Astronomer brings a damp roll of paper. “What if we measured the right thing and then threw it away?”'
  ],
  modelling:[
    'The Specimen Keeper holds a receiver to your ear. A village with no roofs is ordering weather for tomorrow.',
    '“Same voice, every hour,” says the Specimen Keeper. “The request is coming from the bell itself.”',
    'A Golem asks to be carried to the forest. “If I listen with my feet I can hear my mother.”'
  ],
  causal:[
    'The Last Watchmaker stops the minute hand. “Show me the world in which I did nothing.”',
    'The Last Watchmaker unfolds a work order. “I remember signing for the key. I do not remember who asked for it.”',
    '“It was already rising,” the Watchmaker says. “There’s a tide mark halfway up the first order.”'
  ]
};
export function witness(story) {
  if(story.complete) return story.resolution;
  const lines=testimony[story.id];
  const n=story.passed.filter(Boolean).length;
  return lines[Math.min(lines.length-1,Math.floor(n*lines.length/story.passed.length))];
}
export const questions={
  foundations:'Whose account of the storm never reached the court?',
  maths:'What was omitted when the sky plates were compressed?',
  modelling:'How many futures reached the council table?',
  causal:'What made the operators reach for their keys?'
};
