// Optional synthesis shared by the Journal and the inspection register. Each new exhibit carries all the
// facts needed to weigh the two claims, even on a non-linear route.
import { latticeExhibit } from './lattice-exhibits.js';
import { reefExhibit } from './reef-exhibits.js';
import { keysExhibit } from './keys-exhibits.js';
import { h, button } from '../../app/runtime/dom.js';

// Exhibit, supported conclusion, tempting alternative, reason.
export const reports = {
  'foundations/0': [
    'The lamp flagged 20 pages. Four of those were corrupt. Two more corrupt pages passed through.',
    'One in five flagged pages was corrupt.', 'Four in six flagged pages were corrupt.',
    'Use all 20 flagged pages as the denominator. Four out of six is the fraction of corrupt pages the lamp caught.'],
  'foundations/1': [
    'Only returning crews gave evidence. A narrow interval puts their mean delay near two hours.',
    'Check the fate of the missing crews before speaking for the fleet.', 'File two hours for the whole fleet because the interval is narrow.',
    'Even a precise estimate for survivors can miss a systematic difference between returning crews and those lost at sea.'],
  'maths/0': [
    'The beam starts at (1, 0). The first plate doubles horizontal distances. The second turns the beam a quarter turn anticlockwise about the origin.',
    'Mark (0, 2).', 'Mark (0, 1).',
    'The stretch gives (2, 0) before the turn. Reversing the plates would leave the final height at one.'],
  'maths/1': [
    'A mirror slides along the horizontal axis. Where on the rail is the mirror closest to its old mark at (3, 4) in a straight line?',
    'Anchor at (3, 0).', 'Anchor at (0, 0).',
    'The perpendicular from the mark meets the rail at (3, 0). Any sideways displacement adds distance.'],
  'maths/2': [
    'The lantern sends a point (x, y, z) to the shadow (x, y). The shadow stayed still when exactly one coordinate changed. Each axle controls its own coordinate.',
    'Inspect the z axle.', 'Inspect the y axle.',
    'Changes along z vanish in this projection. A movement along y would shift the shadow.'],
  'maths/3': [
    'One tick up on the first dial raises the error by about 3. One tick up on the second lowers it by about 4. A tick down reverses the change. You may move one dial by one tick.',
    'To raise the error most, turn only the second dial down one tick.', 'To raise the error most, turn only the first dial up one tick.',
    'With one dial and one small tick, the second dial turned down adds about four units of error. The first turned up adds three.'],
  'maths/4': [
    'The log shows a symmetric height error X around zero. The second needle records X squared. Its value varies, yet the measured correlation is zero.',
    'The first reading still determines the second.', 'The needles are independent.',
    'Opposite signs cancel in the correlation. Knowing X still tells you the exact value of X squared.'],
  'maths/5': [
    'You can set the brake anywhere from mark zero to mark four, including both ends. The cost at mark x is the square of the distance from six.',
    'Set the brake at four.', 'Set the brake at six.',
    'Six minimises the unrestricted cost. Four is the closest reachable point and gives the lowest feasible cost.'],
  'maths/6': [
    'Both rulers fit the old readings closely. On fresh calibration strips the simpler ruler has lower average squared error.',
    'Prefer the simpler ruler for similar new strips.', 'Prefer the more elaborate ruler because it has more adjustments.',
    'The fresh strips test prediction beyond the records used for fitting. Extra adjustments can follow incidental marks.'],
  'maths/7': [
    'The chart press keeps the direction with most variation. The stars spread widely east to west. Their small northward offsets distinguish the shoals.',
    'Keep a second coordinate to identify shoals.', 'Trust the widest spread to preserve the shoal marks.',
    'A projection can retain most of the variance and still lose the small differences that matter for navigation.'],
  'maths/8': [
    'Two shell beds give the same positive density for this specimen. Three quarters of all deliveries come from the northern bed.',
    'Give the northern bed three quarters of the weight.', 'Give each bed half the weight.',
    'The equal likelihoods cancel in the ratio. The mixing proportions still favour the northern bed three to one.'],
  'maths/9': [
    'Two straight cuts separate every lens correctly. The nearest lens lies one millimetre from cut A and three millimetres from cut B.',
    'Use cut B for the wider margin.', 'Use cut A for the wider margin.',
    'The nearest points set the margin. Cut B leaves three millimetres of clearance on this sample.'],
  'modelling/0': [
    'The Golem predicts the mean number of signals per watch correctly. In a thousand simulated watches it never produces a silence as long as the one in the log.',
    'Investigate how the Golem models long gaps.', 'Certify the whole watch from its average.',
    'The average hides the order of the signals. The longest gap is a check on a feature that these replicas fail to reproduce.'],
  'modelling/1': [
    'The gauge fits a line. Its predictions fall below the readings at both ends and above them in the middle.',
    'Test a curved fit against fresh readings.', 'Increase the noise estimate and keep the same mean line without checking it.',
    'The direction of the errors changes systematically. A wider band alone leaves that pattern in the mean unexplained.'],
  'modelling/2': [
    'The keeper rang the bell before a crew evacuated. The bell affected evacuation, which affected losses. The court asks for the total effect of ringing.',
    'Keep the route through evacuation open.', 'Hold evacuation fixed to capture the total effect.',
    'Evacuation carries part of the effect. Fixing it blocks that route and changes the question.'],
  'modelling/3': [
    'The council needs predictions for unseen villages. Several households share each village’s water supply.',
    'Hold out whole villages for testing.', 'Put households from every village into both sets.',
    'A split by household lets the model see the test village during fitting. Holding out villages matches the intended use.'],
  'modelling/4': [
    'Four long sampling chains began in different valleys. Each looks steady, but two remain near one peak and two near another.',
    'Investigate poor mixing before reporting a mean.', 'Average the four traces and declare convergence.',
    'A chain can look stable while it’s stuck near one peak. If chains disagree, their average may give each peak the wrong weight.'],
  'modelling/5': [
    'Every crate holds exactly twelve vessels. The clerk counts how many crack under the same test. Assume independent cracks with a common chance.',
    'Use a binomial count with twelve trials.', 'Use a Poisson count with no upper bound.',
    'A binomial draw respects both the fixed number tested and the common chance. A Poisson draw could exceed twelve.'],
  'modelling/6': [
    'Two comparable villages report the same unusually high share. One tested four tanks, the other four hundred. The loom estimates each rate from a binomial sample with the same beta prior, centred below the observed share.',
    'Expect more shrinkage in the smaller sample.', 'Expect more shrinkage in the larger sample.',
    'Four tanks give less precise local evidence. The shared estimate has more influence on that village.'],
  'modelling/7': [
    'Clerks shelved only forecasts that sounded an alarm. The council wants to know what fraction of actual storms the Foundry missed.',
    'Recover quiet forecasts and their outcomes.', 'Count false alarms on the surviving shelf.',
    'Divide missed storms by all storms. The surviving shelf has hits but omits both missed storms and quiet nights that stayed calm.'],
  'causal/0': [
    'The tide triggers the alarm and floods the quay. In the proposed model there is no route from the alarm back to the water.',
    'Silencing the alarm alone leaves the tide unchanged in this model.', 'Silencing the alarm lowers the tide because quiet hours are usually dry.',
    'Observing silence gives information about the water. Forcing silence breaks the alarm’s link to its trigger.'],
  'causal/1': [
    'The minister gets a dispatch if and only if there’s a leak, a strike or both. The two events occur independently. Among dispatches with no leak, a strike is certain.',
    'Restricting the ledger to dispatches links the two events.', 'The dispatches prove that leaks prevent strikes.',
    'The dispatch is a common effect. Selecting on it creates an association between its independent causes.'],
  'causal/2': [
    'Every ship with a cracked hull received a tow. The court wants the average effect of towing among ships with cracked hulls.',
    'The register lacks an untreated comparison for that group.', 'A larger copy of the same register supplies the comparison.',
    'Treatment never varies in this group. Duplicating the same rows cannot restore overlap.'],
  'causal/3': [
    'In one ward, one patient in five receives the remedy. In the other, four in five do. Treat these as the treatment probabilities within each ward. The clerk uses unstabilised inverse probability weights for treated patients.',
    'Give a treated patient in the first ward weight five.', 'Give a treated patient in the first ward weight one fifth.',
    'A treated patient there represents five patients under this weighting rule. The weight is the reciprocal of the treatment probability.'],
  'causal/4': [
    'The engineers know only that two measured dials are dependent. Both proposed maps join them by one arrow. The maps disagree about its direction.',
    'Seek timing evidence or an intervention.', 'Orient the arrow from dependence alone.',
    'Either direction can produce dependence. These two maps imply the same observational independence relations.'],
};

export function districtReport(file, P) {
  const report = reports[file.id];
  if (!report) return null;
  if (file.found < 2) return h('p', {class:'muted'}, 'Collect two records to examine the final exhibit. Each commission you finish in this district gives you one record.');
  const [exhibit, supported, alternative, explanation] = report;
  const panel = h('section', {class:'district-report'}, h('h4',{},'Final exhibit · optional'), h('p',{},exhibit));
  const result = h('div', {role:'status',tabindex:'-1'});
  const question = h('p',{},'Which conclusion does the evidence support?');
  const choices = h('div', {class:'report-choices'});
  const showFinding = () => {
    question.remove();
    choices.replaceChildren();
    result.replaceChildren(h('strong',{},'Filed · '+supported), h('p',{},explanation));
  };
  if(file.id==='foundations/0') {
    // The overlap is identical. The player supplies the reference group.
    const group=h('select',{'aria-label':'Pages under the lens'},
      h('option',{value:''},'Choose a tray'),
      h('option',{value:'flags'},'All flagged pages'),
      h('option',{value:'corrupt'},'All corrupt pages'));
    const reading=h('output');
    const rack=h('div',{class:'page-rack','aria-hidden':'true'});
    group.onchange=()=>{
      const n=group.value==='flags'?20:group.value==='corrupt'?6:0;
      reading.textContent=n?'Of the '+n+' pages in this tray, 4 are both flagged and corrupt.':'';
      rack.replaceChildren(...Array.from({length:n},(_,i)=>h('span',{},i<4?'✦':'·')));
    };
    panel.append(h('label',{},'Inspection lamp ',group),rack,reading);
  } else {
    // Defer diagrams until selected, even in an all-records postgame Journal.
    const desk=h('details',{class:'exhibit-device'},h('summary',{},'Examine the '+file.instrument.toLowerCase()));
    desk.addEventListener('toggle',()=>{
      if(!desk.open || desk.childElementCount>1)return;
      const make=file.id.startsWith('maths/')?latticeExhibit:file.id.startsWith('modelling/')?reefExhibit:keysExhibit;
      const device=make(file.id);
      if(device)desk.append(device);
    });
    panel.append(desk);
  }
  panel.append(question,choices,result);
  if (P.quests().findings?.[file.id]) showFinding();
  else {
    const claims = [supported,alternative];
    if (file.title.length % 2) claims.reverse();
    choices.append(...claims.map(claim=>button(claim,()=>{
      if (claim === supported) {
        (P.quests().findings ||= {})[file.id] = true;
        P.saveQuests();
        showFinding();
        result.focus({preventScroll:true});
      } else {
        result.textContent = 'Check the record again. '+explanation;
      }
    },'ghost')));
  }
  return panel;
}
