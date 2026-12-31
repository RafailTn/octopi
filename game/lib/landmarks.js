// Existing landmark coordinates and interaction IDs also anchor the local
// investigation. Each district selects one sprite and its size in tiles.
// Unspecified sprites use the room's normal landmark.
const sites={
  foundations:[
    ['The customs stones','Wet footprints stop at the edge of a dry page. Someone has ruled the next column in red.',['relics',4],3.3],
    ['The well of nine verdicts','You can hear a quill scratching when the bucket reaches the bottom.',undefined,2.1]
  ],
  maths:[
    ['The shuttered meridian','A sliver of light breaks in two at the scratched dials. A strand of wool hangs from a tooth.',['relics',1],3.55],
    ['The cracked mirror rail','The reflection of your lantern goes out a fraction before you turn away.',['relics',5],2.45],
    ['The stair column','Three knife cuts run together. One has been made from inside the stone.',undefined,2.65],
    ['The Great Orrery',resolved=>resolved
      ? 'The brass stars keep pace with the sky. The cracks beneath the wheel are rimmed with fresh frost.'
      : 'Each time the bent tooth catches, a new hairline fracture appears in the ice.'],
    ['The double summit','Two brass pins mark the same peak. One is warm.',['places',12],3.18],
    ['The traverse cairn','A length of rotten rope hangs from three empty iron eyes. The salt ends at the height of the last knot.',undefined,2.25],
    ['The plumb shaft','Salt crystals have grown around the weight. The cord hangs still while the brass sight turns towards the sea.',undefined,2.8],
    ['The folding sky','A pressed star chart fits into a single tooth of the great wheel.',['traces',7],2.45],
    ['The winter scales','Two shell beds supply the polishers. Sand from both has worked into the clasp of a sealed logbook.',undefined,2.65],
    ['The last lens','A line down the glass separates the lenses that passed from those sent back to be melted.',['traces',4],2.45]
  ],
  modelling:[
    ['The forecast kiln','A face waits in the mould. It has been listening to the men argue over its eyes.',['structures',2],3.65],
    ['The rain nave','Each cap catches a different note of the rain. A bucket stands beneath a silent one.',['relics',2],3.2],
    ['The unattended bell','The bell rings when the pressure falls. Someone has signed the watch book every hour.',['places',6],3.55],
    ['The trial garden','A wax seal covers the date of the next harvest. Roots have grown through it.',['traces',9],2.3],
    ['The turning shed','Boot soles hang in pairs. Each left heel carries the same little stone.'],
    ['The hollow casting','The mouth is open. The words of the previous firing are still in it.',['relics',6],3.65],
    ['The village loom','Every shuttle is tied to a different door along the valley.'],
    ['The seed nursery','Each seedling has a numbered iron collar. The smallest has two.',['places',5],3.4]
  ],
  causal:[
    ['The warning wheel','A green stain ends at the height of the bellman’s mouth.'],
    ['The dispatch sluice','A letter waits in the gate teeth. It bears an unbroken ministerial seal.',['structures',2],3.6],
    ['The court of petitions','Rejected plans have been nailed under the boards to keep the benches level.',['places',7],3.7],
    ['The intake lock','Rainwater lifts the intake gate far enough for a paper boat to pass.',['relics',3],3.6],
    ['The transfer ward','Two sets of bed numbers are stitched into the linen. Only one set has been crossed out.',['relics',7],3.9]
  ]
};
export function districtLandmark(island,key,resolved=false){
  const entry=sites[island]?.[key];
  if(!entry)return null;
  const [name,look,sprite,size]=entry;
  return {name,look:typeof look==='function'?look(resolved):look,sprite,size,design:island+'/'+key};
}

// Reserve a side bay for freestanding repairs, even before the story ends.
// Plaques, ropes and other fitted details stay on their original masonry.
const displays=new Set([
  'foundations/0','foundations/1','modelling/7',
  'causal/0','causal/1','causal/2','causal/4','causal/x0',
]);
export function repairDisplay(island,key,facade){
  if(key!=='h' && !displays.has(island+'/'+key))return null;
  const size=1.5;
  return {x:facade.x+(facade.size+size)/2+.05,y:facade.y,size};
}
