// The specimen and its provenance are separate from the mechanism. A defeated
// monster cannot stand in for a witness or reveal a guardian's finding early.
const entries={
  'forking-paths-hydra':{
    turn:'Trace the twenty bells', title:'Wrecklight · alarm manifold',
    source:'nine/carbon',
    find:'Wind the distress strip',
    record:'A waterproof reel drops from the last speaking tube. Its calls run on after the clerk’s last entry.',
    note:'The Postman traced nine reports to one dispatch. Copying it gave the court no extra independent witness. The Hydra had twenty separate chances to raise a false alarm. Its rates cannot be applied to those reports.',
    bare:'The twenty bells ran independent tests. Copying one report twenty times would still leave one source. The Widow in the Court keeps a bundle of papers.',
    guard:[1,'The Court guardian’s second catalogue number fits the strip. Lay the calls beside the surviving log.','The reel plays. Its catalogue number is missing. The Court guardian can read the remaining stamp.']
  },
  'commutator-imp':{
    turn:'Trace the two lens orders',title:'Prism Vault · ray paths',
    source:'colour/marks',
    find:'Fit the pin into the frame',
    record:'A brass pin drops through the hatch. One edge is worn flat. It tells you which plate used to turn first.',
    note:'The Apprentice’s nail marks line up under the pin. Wind the frame before setting its angle. The shutter comes last.',
    bare:'The harbour Astronomer has smoked glass for catching a blink. Ask the Apprentice in the Hall about the scratches.',
    guard:[1,'The pin fits the socket beside the frost line. At the Academy table, level the sight against the old mark.','Take the pin to the Mirror Stair. Its guardian keeps the old bearing.']
  },
  'singular-shade':{
    turn:'Project the matching rays',title:'Still Engine · shadow line',
    source:'brothers/peel',
    find:'Tilt the recovered axes',
    record:'The missing axes turn above the wall. Along one direction the ray changes while both shadow gauges hold still.',
    note:'Three accounts, one nick in the blade. A shared mark cannot tell you which brother held the knife.',
    bare:'The First Brother keeps a knife in the Gallery of Frozen Axles. Ask him what he remembers about the stair.',
    guard:[3,'The survey strip lay under the bent tooth. Take the recovered axes to the pass. Check what each needle actually measures.','Check the gears at Windward Calculators. The guardian has the key to the Great Orrery.']
  },
  'saddle-wyvern':{
    turn:'Sound all four slopes',title:'Meridian · compass relief',
    source:'mountain/plumb',
    find:'Level the depth scale',
    record:'The scale has a notch at sea level. The surveyors carried their frame, and its moving zero, from post to post.',
    note:'The Hermit’s plumb line gives the survey rope a fixed reference. Compare heights above the same shore before reporting a moving ridge.',
    bare:'Neris keeps a survey rope at Snowblind Traverse. A fixed reference would help distinguish a moving lookout from a moving landscape.',
    guard:[6,'The depth scale fits against the original tilt in the calibration log. A second groove runs under the fold in the chart.','The guardian at the Brass Meridian holds the calibration log. Compare its zero with this notch.']
  },
  'dimension-leviathan':{
    turn:'Lift the centring plate',title:'Orrery · sighting slots',
    source:'window/plate',
    find:'Hold the chart leaf to the light',
    record:'The transparent sheet carries an etched border where the copied chart stops. Centring limits rank. A later choice of what to keep can discard even more.',
    note:'The Cartographer found glue over the village. The chart press dropped detail by a different process. Compare the two omissions before blaming the same hand.',
    bare:'The Last Cartographer keeps an earlier plate. Compare what each version let the reader see.',
    guard:[8,'The separate buoy log records a deep surge before one rise. It warrants a check. A single storm cannot establish a cause.','A spare line on a chart cannot tell us whether a storm followed it. Look for an independent observation.']
  },
  'flat-prior-phantom':{
    turn:'Compare the two scales',title:'Hollow Kiln · flash density',
    source:'unfinished/fire',
    find:'Turn the nacre spool',
    record:'The first turn of the spool covers a finger’s width. The next covers twice as much. Equal turns need not cover equal lengths.',
    note:'Blank chose how to leave an impression at the kiln. That choice was theirs. The spool measures uncertainty in a model.',
    bare:'Blank waits by the forecast kiln. Offer a lump of clay before the Mould Maker takes up the knife.',
    guard:[0,'The log at the old light holds three explanations. Try the same night under each before changing its weight.','The Wood of First Firing keeps the first watch log. Look for its guardian.']
  },
  'overdispersion-ogre':{
    turn:'Split the variance chambers',title:'Cathedral · spore counts',
    source:'cathedral/roof',
    find:'Hang the tide weights',
    record:'The weights from the cold glass hook onto separate turns of the spool. Between jars, even the expected counts can differ.',
    note:'The three loads you hung on the ribs had different weights. Leave those building records separate from the model of spore counts.',
    bare:'The Spore Counter labels each sack. Ask for the dry loads at the Gauge House.',
    guard:[1,'The Gauge House holds twelve fresh readings. A better fit to yesterday’s water alone cannot decide which forecast to trust.','The guardian at Rain Ledger Hollow has the gauge clerk’s second order.']
  },
  'divergence-djinn':{
    turn:'Uncoil both lag directions',title:'Cistern · echo ledger',
    source:'footprints/trail',
    find:'Unroll the alternate coastlines',
    record:'The strip curls back across its own tracks. Correlation between draws reduces information here. Divergent transitions are a different warning about how a sampler explores the model.',
    note:'You left the pilgrim’s repeated crescents off the new path. In a chain, preserve the draws and account for their dependence.',
    bare:'The Trail Tender has been sweeping a repeating path. Look for the Exhausted Pilgrim’s split heel in the Testing Beds or the Aisle of Wandering Feet.',
    guard:[4,'The runner’s book counts circuits. Compare the tracks before calling each circuit a separate valley.','The guardian in the Aisle of Wandering Feet keeps the runner’s book.']
  },
  'overfit-kraken':{
    turn:'Open the unseen tide ledger',title:'Sunken Forge · test tides',
    source:'children/bed',
    find:'Turn over the midnight receipt',
    record:'The receipt is signed at midnight. It proves delivery. It does not say who later selected one future to print.',
    note:'Pearl has a fresh planting record. Her next season can test an old prediction only if that prediction was made before the outcome.',
    bare:'Ask the Gardener of Yesterday for the two seed packets at Pearlwood Cradle.',
    guard:[7,'The midnight slip fits the nursery clasp. The alarm shelf omits the quiet forecasts, so it cannot tell us how often the Foundry missed storms.','Find the guardian of Pearlwood Cradle. What records did the Foundry keep beside its loom?']
  },
  confounder:{
    turn:'Compare the two risk mixes',title:'Bell Sluice · target wards',
    source:'bell/rain',
    find:'Read the bell schedule',
    record:'The schedule gives the order of the bells. It does not say what prompted the operators to act. The two practice wards are a separate comparison.',
    note:'The Reservoir Tender’s night book places the water mark before the bell. The rising water could have prompted a response.',
    bare:'Maro keeps the old rope on the Warning Quays. Ask who recorded the water level at the first bell.',
    guard:[0,'The guardian’s log places a rise before the crew opened a channel. Compare the Sluice Works model with that sequence.','The guardian at the Warning Quays keeps the operators’ night book.']
  },
  'mediator-mimic':{
    turn:'Isolate the courier route',title:'Courier Tower · relay gains',
    source:'hands/ledger',
    find:'Press the ministerial seal',
    record:'The wax shows the signature in reverse. A seal identifies an order. It cannot tell us which route delivered its effects.',
    note:'The Scribe recorded all three hands. Follow the signed order to the courier and then to the operator.',
    bare:'Look for the Courier’s coat in the Arcade of Messengers. Who could confirm delivery?',
    guard:[1,'The Arcade’s entry records a summons and a delivery. Neither proves the runner was the only route.','Take the seal to the guardian in the Arcade of Messengers to check the dispatch route.']
  },
  'collider-golem':{
    turn:'Read both sides of the gate',title:'Registry · admission trays',
    source:'plans/rule',
    find:'Unfold the refused testimony',
    record:'The statements have holes for a binding the court never gave them. The ten practice slips show how a rule can change a relationship within a selected group.',
    note:'The Clerk described who could enter the hearing. The refused statements let you ask who disappeared from the admitted ledger.',
    bare:'The Rejected Engineer keeps a chalk plan at the Unentered Court. The Admissions Clerk has the rule for getting inside.',
    guard:[2,'An entire district could lose its messenger. Compare that barrier with the practice seals in the Registry.','Ask the Unentered Court guardian which districts could still send a messenger.']
  },
  'simpsons-chimera':{
    turn:'Compare the ward ledgers',title:'Sunspire · infirmary scales',
    source:'blanket/boat',
    find:'Separate the carbon copy',
    record:'The carbon records the order as issued. Changing the ward weights reversed the practice comparison. It cannot tell us what a different order would have done.',
    note:'The stitched number links two crossings to one patient. Count visits and people separately when reading the physicians’ records.',
    bare:'The Village Physician records the crossings. Ask what is sewn into the hem.',
    guard:[4,'The outlet drawings allow flow in either direction. Continuous levels on both sides are missing.','Look for the outlet drawings before deciding which way the water could flow.']
  }
};

export const chamberRecord=id=>entries[id];
export function readFragment(id,done={},passed=[]) {
  const entry=entries[id];
  if(!entry) return null;
  const {find,record,source,note,bare,guard}=entry;
  const testimony=!!done[source];
  return {find,record,testimony,note:testimony?note:bare,
    finding:guard ? guard[passed[guard[0]]?1:2] : null};
}
