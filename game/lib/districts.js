// The casebook is a view of completed commissions. It owns no grades, awards
// or locks. A borrowed record has one completion even if two houses use it.
import { findTrack, findLesson, unitEntries } from '../../content/course.js';
import { commission } from './commissions.js';

const files = {
  foundations: [
    ['The watch that never failed', 'The watch log says all was well. Which signals, warnings and unusual readings deserve a second look?', 'Signal register'],
    ['The silent fleet', 'What can the court learn from the crews that returned? Whose accounts are missing?', 'Sounding table'],
  ],
  maths: [
    ['The switched frame', 'Two crews set the same plates in different orders. Where did the beam actually fall?', 'Beam carriage'],
    ['The line in the frost', 'What distance and angle would bring the mirror back to its old mark?', 'Mirror rail'],
    ['Three axles, one shadow', 'Which movements change the projected shadow? Which leave it unchanged?', 'Projection lantern'],
    ['The dragging tooth', 'Which small movement sends the largest error through the orrery?', 'Differential dial'],
    ['A pair of unreliable heights', 'How much does one survey reading tell us about the next?', 'Survey gauge'],
    ['The pass without a summit', 'Can the carriage reach a stable position before its cables run out?', 'Traverse brake'],
    ['The missing calibration', 'The fleet needs a ruler for a fresh strip of sky. Which calibration will hold beyond the old readings?', 'Meridian scale'],
    ['A current under the chart', 'Which details disappear when the Academy compresses a star chart?', 'Chart press'],
    ['The mixed deliveries', 'The shipping labels have washed off. What can a grain of polishing grit tell you about which shell bed it came from?', 'Sorting drum'],
    ['The last inspection', 'Which boundary gives the inspector room for error when sorting lenses for Frost Observatory?', 'Lens gauge'],
  ],
  modelling: [
    ['A second watch', 'Can the first Golem simulate a night’s watch that looks like the actual log?', 'Forecast kiln'],
    ['Water in the gauge house', 'How much of the pattern can the gauge explain, and where does its fit fail?', 'Rain gauge'],
    ['The bell with no keeper', 'Which relationships change when the Foundry accounts for other variables?', 'Control ledger'],
    ['The Foundry wager', 'Which prediction will hold when the next village sends its figures?', 'Testing bed'],
    ['Footprints in a circle', 'Did the Pilgrim explore the whole valley or keep crossing the same ground?', 'Trace wheel'],
    ['The wrong vessel', 'Which model fits each kind of record, from counts to waiting times to ordered ratings?', 'Mould rack'],
    ['Threads below the roots', 'When can records from nearby villages improve an estimate for a village with little data?', 'Spool loom'],
    ['A receipt at midnight', 'What could the Foundry have missed before the forecasts reached the council?', 'Receipt archive'],
  ],
  causal: [
    ['The warning and the tide', 'Did the alarm change the tide, or did the rising water bring the alarm?', 'Sluice model'],
    ['The minister’s dispatch', 'Which messages changed what happened at the gates? Which only made two events look connected?', 'Dispatch board'],
    ['A witness refused', 'Which assumptions would let the court identify an effect from these records?', 'Petition register'],
    ['Two infirmaries', 'How can the physicians compare outcomes when different patients reached each door?', 'Ward balance'],
    ['The last order', 'Which arrows can the engineers defend, and what would another observation settle?', 'Survey loom'],
  ],
};

export function districtCase(trackId, unitIndex, isDone = () => false) {
  const track = findTrack(trackId);
  const unit = track?.units[unitIndex];
  const entry = files[trackId]?.[unitIndex];
  if (!unit || !entry) return null;
  const [title, question, instrument] = entry;
  const evidence = unitEntries(track, unit).map(({id, linked}) => {
    const {title, outcome} = commission(id);
    return {id, title, outcome, linked: Boolean(linked), done: isDone(id)};
  });
  return {id:trackId+'/'+unitIndex, title, question, instrument, evidence, total: evidence.length, found: evidence.filter(e => e.done).length};
}

export function assignment(id, island, isDone) {
  const meta = findLesson(id);
  if (!meta) return null;
  const track = findTrack(island);
  const here = track?.units.findIndex(u => u.lessons.some(l => (l.id || l.ref) === id));
  return here >= 0 ? districtCase(island, here, isDone)
    : districtCase(meta.track, Number(meta.unitKey.split('/')[1]), isDone);
}
