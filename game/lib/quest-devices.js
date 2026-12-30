// Each desk operates on the original action key. Its draft is disposable.
// Completion still goes through solveAction, so inspecting an object can
// never silently choose an inscription, sign a letter or grant course credit.
import { validEvidence } from './quests.js';

export const devices = {
  'nine/bundle': {
    kind:'slide', max:9, control:'Reports under the lamp', commit:'Tie the reports together',
    prompt:'The Widow holds the first sheet to the flame. Slide the others onto its pins. Watch the black blot below the last line.',
    start:'The corner of each report bears the number of a different desk.',
    stops:['One report pinned. A ragged blot sits just below the last line.'],
    finish:'Nine papers hang from the pins. The same ragged blot shows through all nine. The Widow wants the sender’s slip.'
  },
  'colour/light': {
    commit:'Latch the frame', start:'The fork hums. Two shadows fall on the plate.',
    sequence:['The spring catches. The brass rail is free.', 'The scratches meet on the dial. The thread still holds.', 'The shutter rises. Two shadows meet in a single blue-green band.'],
    miss:'The loose plate strikes the stop. Select the last control again to undo it. Check the scratches before you try again.'
  },
  'brothers/stone': {
    kind:'layers', pieces:['First · blade','Second · impact','Miner · chalk','Third · peel'],
    impressions:['One nick just below the handle. He remembers being alone.','He remembers being alone and hearing the knife strike stone above his head.','Chalk on the floor reappears overhead. Which way was down?', 'He remembers watching the peel catch fire beneath the grate.'],
    start:'Lay each rubbing on the stone. The knife, the sound and the peel all belong to a stair that turns back on itself.',
    finish:'The nick lines up. The ceiling belongs to another floor. The men still disagree about who held the knife.'
  },
  'mountain/traverse': {
    start:'The hermit’s plumb line meets the old survey mark. All three heights use the same shore as zero. Put a stake at each knot as you climb.',
    sequence:['The lowest knot holds above the surf.', 'The rope clears the saddle.', 'The last stake holds at the shrine. The line is taut.'],
    miss:'The line doubles back or skips a knot. Lift the last stake and follow the heights from the same shore.',
    commit:'Tighten Neris’s line'
  },
  'window/pane': {
    start:'The square key opened the chart. Lay two panes against the empty frame. Look for roofs in the square at the centre.',
    impressions:['A roof shows under the pasted corner.', 'The copy has a blank square where the roofs should be.', 'The sculptor’s rubbing shows warm squares on the ridge.'],
    finish:'Three roofs, each with a lit window. The village shows through both layers.',
    commit:'Close the brass catches',miss:'A blank square covers the village. Lift the clean copy out of the frame.'
  },
  'unfinished/fire': {
    kind:'layers', pieces:['Press the hollow','Trace the rim'],
    impressions:['No one else has supplied whorls. Blank fits one soft thumb into the hollow.', 'Blank rolls a cord of wet clay around the edge.'],
    start:'Blank holds your wrist still. “Try each mark here in the dust first. I’ll tell you when.”',
    finish:'“Yes. Those are both mine. You may set either one above the door.” The Mould Maker keeps the knife down.'
  },
  'cathedral/roof': {
    start:'The claw has cleared three ribs. The frog’s tracks mark the flood line below them.',
    sequence:['The broad arch settles just clear of the tracks.', 'The side rib takes the second sack.', 'The crown holds. A little dry dust falls into the empty nave.'],
    miss:'A rib bends towards the water. Take down the last load and look at the dry weights.',
    commit:'Peg the ribs in place'
  },
  'footprints/trail': {
    start:'The broom has left a ring of dust. Circle the two prints outside the repeating trail.',
    impressions:['One crescent at every bend.', 'Five small toes point out of the clearing.', 'A second crescent beside every first one.', 'An unbroken heel lies beyond the broom line.'],
    finish:'The bare heel and toes lead out of the loop. The pilgrim’s broken heel circles back again.',
    miss:'A crescent returns on the next circuit. Chalk the bare marks beyond it.',
    commit:'Ask the tender to leave this path'
  },
  'children/bed': {
    kind:'layers', pieces:['Unroll last summer','Open the fresh log'],
    impressions:['The student’s recitation matches every wet day in the saved summer.', 'The new bed is empty. There is a place to record a day with no shoots.'],
    start:'Little Pearl has a packet tucked under each arm. Lay out the two seasons before planting.',
    finish:'“I’d like to try peas,” she says. “Put the beans beside them or save them for later. Leave me the pencil.”'
  },
  'bell/timeline': {
    start:'Pin the events to the night book, left to right. The wet rope has a knot for the first water mark.',
    sequence:['Four. Drops on the dry watch book.', 'Five. The first mark is wet. The bell still hangs silent.', 'Six. The rope swings over the wet mark.'],
    miss:'The slips don’t match the tender’s times. Remove the last pin and check which mark was wet before the bell.',
    commit:'Hang Maro’s new rope'
  },
  'hands/relay': {
    start:'The sun in the wax faces backwards. Press each hand into the book as the order reaches it.',
    sequence:['A signature in the day book. No one has carried it yet.', 'The reversed sun in the lining fits the wax. Now the courier has a receipt.', 'The operator breaks the seal and takes the handle.'],
    miss:'Someone is missing from the chain. Check who could have handed the order to this person.',
    commit:'Bind the wax imprint into the register'
  },
  'plans/outside': {
    kind:'layers', pieces:['Inside · door ledger','Outside · wet cast'],
    impressions:['The door ledger contains those with wealth, exceptional gifts, or both. The paving ends at the threshold.', 'Someone outside the rule drew an outlet in chalk. The wet cast reaches beyond the official margin.'],
    start:'Spread the wet cast across the threshold. Compare what the clerk could see from either desk.',
    finish:'The admission rule left the fourth space blank. The cast shows a line past the margin. Neither sheet can tell us how many people stayed outside.'
  },
  'blanket/return': {
    start:'Trace the red stitches left to right. Put both passages for the same case on the washing line.',
    impressions:['41 travels out from the village.', '14 is a different case. The stitches are reversed.', '41 returns on the hospital boat.'],
    finish:'One stitched number, two crossings. Keep both slips on the same thread.',
    miss:'The stripes change places. Read the number from the hem, then check the return passage.',
    commit:'Sew the two stubs together'
  },
  'envelope/open': {
    kind:'slide', max:4, control:'Envelope against the pane', commit:'Deliver it and take the receipt',
    prompt:'The Keeper opens her palm. Slide the dry envelope up the fixed glass beside the window until the pressed paper wing meets its impression.',
    start:'A paper wing remains in the frost near the top of the fixed glass.',
    finish:'The wing fits. “It feels warm to me,” the Keeper says. She writes the temperature as she remembers it and signs for the letter.'
  },
  'ember/nurse': {
    kind:'slide', max:3, control:'Open joints in the speaking tube', commit:'Carry the name home',
    prompt:'The nurse whispers a name into a brass tube. Open each joint so the little Golem can hear both syllables.',
    start:'The tube is closed. The nurse traces two beats on your palm.',
    stops:['The first joint trembles. A low vowel reaches the elbow.','“Em…” The last joint is muffled with kiln dust.'],
    finish:'“Em · ber.” Two warm pulses reach the far end. The nurse writes the name on the back of your hand.'
  },
  'thimble/file': {
    kind:'layers', pieces:['Orra · red sail','Neris · two sails','Tender · bare mast','Ferryman · return'],
    impressions:['Orra brings one red sail into harbour.', 'Neris pitches two blue sails on the mountain.', 'A bare mast disappears between the trees.', 'The ferryman’s wake ends at the jetty before the launch.'],
    start:'Pin the four transparent routes at the common departure date. Lift any one to inspect the others.',
    finish:'Four wakes share a date. No shared date can make the witnesses agree.'
  },
  'sounder/key': {
    kind:'layers', pieces:['Trace the curled g','Turn the pane','Lower the wet cuff'],
    impressions:['Your finger repeats the letter before you remember writing it.', 'The Keeper’s two reflections differ by one empty chair.', 'Pearl remembers your sleeve touching the wheel. The key’s teeth fit the salt on your hand.'],
    start:'The key lies on the table between you. Bring each memory into the lantern light.',
    finish:'The three marks fit your hand. The operator waits. None of the memories can answer for you.'
  }
};

export function recoverDesk(key,step,raw) {
  const d=devices[key];
  if(d.kind==='slide') return Number.isInteger(raw) && raw>=0 && raw<=d.max?raw:0;
  const count=(d.pieces||step.pieces).length;
  return Array.isArray(raw)?[...new Set(raw.filter(i=>Number.isInteger(i)&&i>=0&&i<count))].slice(0,step.order?.length??count):[];
}

export function inspectDesk(key,step,draft) {
  const d=devices[key];
  if(d.kind==='slide') {
    const ready=draft===d.max;
    const text=ready?d.finish:!draft?d.start:d.stops?.[draft-1]||
      (key==='nine/bundle'?draft+' of nine reports pinned. The desk numbers change. The blot stays put. “How many witnesses do you reckon we have?”':'The wing is still below the impression in the frost.');
    return {ready,text};
  }
  const last=draft.at(-1), n=draft.length;
  if(!n) return {ready:false,text:d.start};
  const ready=d.kind==='layers'?n===d.pieces.length:validEvidence(step,draft);
  const mismatch=d.sequence && !draft.every((i,j)=>step.order[j]===i);
  const missed=!!(mismatch || (step.order && !ready && n===step.order.length));
  const text=missed?d.miss:
    ready&&d.finish?[d.impressions?.[last],d.finish].filter(Boolean).join(' '):d.impressions?.[last]||d.sequence[n-1];
  return {ready,text,missed};
}
