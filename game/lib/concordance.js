import { tracks, unitKey } from '../../content/course.js';
import { ROSTERS } from './battle.js';
import { PASS } from './gates.js';

export const letter = 'When you reach the Observatory, they will ask you whether the sea must rise. Whatever you do, do not answer too quickly. And please, this time, remember the people who stayed behind.';
export const oath = 'Let no one carry an instrument beyond their understanding of its use.';
export const cases = {
  foundations: {
    house:'The Archive', question:'The Heron Archivist suspects a forgery. Why does every ship in the register come home?',
    names:['Strand of Lost Ledgers','Court of a Hundred Witnesses'],
    clues:[
      'The Heron holds two leaves to the light. “Same watermark. Same hand.” Lantern Point logged a call from a boat missing from both leaves.',
      'The Flats kept only nets brought back to dry. The Weather Station copied its log from returning crews. The Heron finds a second catalogue number under the salt.'
    ],
    document:'Black Manifest', pieces:['A salt-black spine','The index of missing keels','A second accession stamp','The last distress calls'],
    resolution:'At Wrecklight Keep the court bell answers a signal from below. The records are genuine. The sea took the archive of ships that never returned. The Heron opens a new register and enters the missing crews by name.',
    drawing:['A lighthouse with its beam under water','A tentacle writes in the margins of a ship’s log']
  },
  maths: {
    house:'The Academy', question:'Did the stars move, or did the surveyors move the sky?',
    names:['Hall of Crossing Beams','Mirror Stair','Gallery of Frozen Axles','Windward Calculators','Pass of Falling Stones','Snowblind Traverse','The Brass Meridian','The Folded Sky','Winter Sorting House','Last Lens Ridge'],
    clues:[
      'The Blind Surveyor finds two different assembly orders scratched into the beam frame.',
      'A mirror bears a frost line at the old angle. The mounting has slipped.',
      'Three axles cast one shadow. The shadow alone cannot tell us their positions.',
      'The Hollow Astronomer winds the Great Orrery backwards. One wheel catches on a bent tooth.',
      'Marks on the pass put the survey crews at different heights.',
      'On the far slope the same stars return when the sight is level.',
      'The northern calibration log from the Frost Observatory gives the original tilt.',
      'The compact sky plates keep the largest variations. A faint deep-current arrow has no slot.',
      'An independent storm buoy records a deep surge before the harbour rises. One storm warrants further checks.',
      'At the ridge Observatory the astronomer fits a new bearing. “This is our lookout. The Forgotten Observatory was out at sea.”'
    ],
    document:'Discarded Chart', pieces:['A brass alignment pin','The full set of axes','A scale for depth','A translucent chart leaf'],
    resolution:'The Great Orrery turns in time with the stars. A shifting mount explains the dispute. Compression also dropped a low-variance deep current. Its size alone says nothing about storm danger. The separate buoy record gives us reason to investigate.',
    drawing:['A crooked star in a glass gear','Brass rings turn around a submerged library']
  },
  modelling: {
    house:'The Foundry', question:'Who keeps asking the Golems for tomorrow’s weather in villages where nobody lives?',
    names:['Wood of First Firing','Rain Ledger Hollow','Orchard of Clay','The Testing Beds','Aisle of Wandering Feet','Vault of Many Moulds','The Rootbound Kilns','Pearlwood Cradle'],
    clues:[
      'The lighthouse log gives two accounts of one light. The Specimen Keeper saves the next watch to test them.',
      'The Gauge House roof leaks into one gauge. Two explanations can fit yesterday’s readings.',
      'The village bell takes a forecast even when nobody pulls the rope.',
      'A score on new observations changes the order of the Foundry’s favourites.',
      'Footprints run in circles between the moulds. A long journey can cover very little ground.',
      'Every village ordered its own vessel. All bear the Sunken Forge seal.',
      'A pearl filament runs from each sleeping Golem to a root under the forest.',
      'The Specimen Keeper finds the original forecasting Golem under the roots. Mother-of-Pearl still has the council’s receipt.'
    ],
    document:'Thousand Forecasts', pieces:['A nacre spool','The weights of the tides','A strip of alternate coastlines','A receipt signed at midnight'],
    resolution:'Mother-of-Pearl wakes. “Did they like my answer? I gave them so many.” The council received many possible futures with different weights, then demanded one certain answer. The village bells fall silent. She asks for a day off.',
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
      'Engineering drawings show emergency outlets could drain water under a favourable head and admit it under a reverse head. We lack continuous levels on both sides.'
    ],
    document:'Order of Closure', pieces:['The bell schedule','A ministerial seal','Testimony refused at the door','A carbon copy of the order'],
    resolution:'The council saw worse floods beside open channels and ordered closure. Danger itself prompted opening. The Sluice Works illustrates a common cause, but cannot tell us what closure did that night. The Watchmaker disconnects the nightly order.',
    drawing:['A key with teeth on the wrong side','A hand at the starting lever, its cuff wet with ink']
  }
};

// Derive permanent discoveries from the same monotone records that open the gates.
// In particular, do not infer a passed final from a pending checkpoint.
export function investigate(track, best, position, seen) {
  const id = track.id, story = cases[id];
  const passed = track.units.map((_,i) => best(unitKey(track,i)) >= PASS);
  const next = passed.indexOf(false), count = Math.min(4,position);
  const complete = next < 0 && count === 4;
  const lead = complete ? story.resolution : next < 0
    ? 'The district records are in order. Track down ' + ROSTERS[id][count].name + ' for the next fragment.'
    : (count === 4 ? 'The document is safe. To interpret it, ' : 'To follow the evidence, ') +
      'meet the guardian at ' + story.names[next] + '. Finish two commissions there, score 80% on the checkpoint and solve the final riddle.';
  return { ...story,id,passed,count,complete,lead,visited:!!seen || count>0 || passed.some(Boolean),
    fragments:story.pieces.slice(0,count), foes:ROSTERS[id].slice(0,count) };
}
export function campaign(game, best) {
  return tracks.map(t=>investigate(t,best,game.battle.foes[t.id].monster,game.journal?.seen?.[t.id]?.length));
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
