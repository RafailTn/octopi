# Walking survey and commission checklist

Rebuild with `node game/tools/coverage.mjs > game/docs/sea/coverage.md`. The control uses the same terrain without residents. Neither side has reviews. Columns show reachable floor tiles, share within six cardinal steps of an object, landmark, resident or stronghold, 90th percentile and longest walk. Count the destination tile as the last step. The final column counts points across the whole island with at least three other points within a five-tile radius, including scenery. It measures local crowding independently of gates.

| Island | Open districts | Residents | Tiles | Within six | P90 | Max | Crowded points |
|---|---|---|---:|---:|---:|---:|---:|---:|---:|
| foundations | 1 | absent | 1562 | 76.1% | 8 | 12 | 0 |
| foundations | 1 | present | 1558 | 83.0% | 7 | 12 | 0 |
| foundations | 2 | absent | 2589 | 77.1% | 8 | 16 | 0 |
| foundations | 2 | present | 2585 | 81.2% | 8 | 16 | 0 |
| maths | 1 | absent | 1191 | 76.5% | 8 | 16 | 1 |
| maths | 1 | present | 1190 | 81.2% | 7 | 11 | 1 |
| maths | 6 | absent | 3791 | 77.8% | 8 | 17 | 1 |
| maths | 6 | present | 3787 | 81.2% | 8 | 17 | 1 |
| maths | 10 | absent | 6108 | 77.0% | 8 | 16 | 1 |
| maths | 10 | present | 6103 | 79.2% | 8 | 16 | 1 |
| modelling | 1 | absent | 1308 | 67.4% | 10 | 17 | 3 |
| modelling | 1 | present | 1307 | 69.5% | 10 | 17 | 3 |
| modelling | 5 | absent | 4607 | 69.6% | 10 | 21 | 3 |
| modelling | 5 | present | 4601 | 72.9% | 9 | 21 | 3 |
| modelling | 8 | absent | 6861 | 71.7% | 9 | 21 | 3 |
| modelling | 8 | present | 6853 | 74.8% | 9 | 21 | 3 |
| causal | 1 | absent | 1595 | 67.6% | 9 | 15 | 0 |
| causal | 1 | present | 1592 | 75.5% | 8 | 13 | 0 |
| causal | 3 | absent | 2854 | 71.0% | 9 | 15 | 0 |
| causal | 3 | present | 2849 | 77.1% | 8 | 13 | 0 |
| causal | 5 | absent | 4109 | 77.3% | 8 | 15 | 0 |
| causal | 5 | present | 4104 | 81.6% | 8 | 13 | 0 |

## Boss territories

Home keepers stand in the region containing the door. Territory keepers include nearby regions. Both counts exclude linked commissions. Lessons and ordinary solves count only local commissions available when the door first becomes reachable, with all eligible guided practice skipped. The browser test uses only home keepers with every lesson completed. It spends the listed misses first. More prompts remain available beyond the tested allowance.

| Boss | Regions | Home keepers | Territory keepers | Lessons | Ordinary solves | Required | Attempts tested | Misses tested |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| Noise Gremlin | Harbour · Lantern Point | 2 | 3 | 2 | 10 | 10 | 13 | 3 |
| The Outlier | Strand of Lost Ledgers · The Flats | 2 | 5 | 3 | 18 | 15 | 20 | 5 |
| Base Rate Basilisk | The Weather Station | 3 | 3 | 3 | 15 | 15 | 20 | 5 |
| Forking Paths Hydra | Court of a Hundred Witnesses | 4 | 4 | 4 | 22 | 20 | 26 | 6 |
| Commutator Imp | Harbour · Hall of Crossing Beams · Mirror Stair | 3 | 12 | 7 | 32 | 10 | 13 | 3 |
| Singular Shade | Gallery of Frozen Axles · Windward Calculators | 6 | 11 | 11 | 49 | 15 | 20 | 5 |
| Saddle Wyvern | Pass of Falling Stones · Snowblind Traverse · The Brass Meridian | 4 | 11 | 11 | 53 | 20 | 26 | 6 |
| Dimension Leviathan | The Folded Sky · Winter Sorting House · Last Lens Ridge · Frost Observatory | 2 | 9 | 8 | 37 | 25 | 33 | 8 |
| Flat Prior Phantom | Harbour · Wood of First Firing | 3 | 8 | 8 | 33 | 10 | 13 | 3 |
| Overdispersion Ogre | Rain Ledger Hollow · The Gauge House · Orchard of Clay | 2 | 11 | 4 | 18 | 15 | 20 | 5 |
| Divergence Djinn | The Testing Beds · Aisle of Wandering Feet · Vault of Many Moulds | 3 | 20 | 10 | 40 | 20 | 26 | 6 |
| Overfit Kraken | The Rootbound Kilns · Pearlwood Cradle | 7 | 15 | 15 | 71 | 25 | 33 | 8 |
| The Confounder | Harbour · The Warning Quays · The Sluice Works | 3 | 5 | 4 | 18 | 10 | 13 | 3 |
| Mediator Mimic | Arcade of Messengers | 7 | 7 | 7 | 37 | 15 | 20 | 5 |
| Collider Golem | The Unentered Court · House of Two Infirmaries | 11 | 14 | 13 | 66 | 20 | 26 | 6 |
| Simpson's Chimera | The Emergency Outlets | 9 | 9 | 9 | 45 | 25 | 33 | 8 |

## Initial placements by region

Includes linked commissions and dedicated field keepers. Off-road keepers have no road tile directly beside them. Each civilian building starts with one resident except the three self-guided exhibits. On Golem Reef, the Crier, Student and Pilgrim can move into those buildings as their stories unfold. Roaming reviews are excluded. The last column reveals the boss locations.

| Island | Region | Keepers | Off road | Outdoor residents | Enterable buildings | Guardians | Room and boss |
|---|---|---:|---:|---:|---|---:|---|
| Driftwood Isle | Harbour | 1 | 1 | 1 | Bottle Merchant’s Glasshouse | 0 | — |
| Driftwood Isle | Strand of Lost Ledgers | 3 | 2 | 1 | Net Mender’s Shed | 1 | — |
| Driftwood Isle | Court of a Hundred Witnesses | 4 | 3 | 0 | Widow’s Cottage | 1 | Wrecklight Keep · Forking Paths Hydra |
| Driftwood Isle | Lantern Point | 2 | 2 | 1 | Lighthouse | 0 | Broken Beacon · Noise Gremlin |
| Driftwood Isle | The Flats | 2 | 2 | 1 | — | 0 | The Net Loft · The Outlier |
| Driftwood Isle | The Weather Station | 3 | 3 | 0 | Drowned Post Office | 0 | Saltstone Customs · Base Rate Basilisk |
| The Lattice | Harbour | 4 | 4 | 0 | Harbour Star House | 0 | — |
| The Lattice | Hall of Crossing Beams | 3 | 2 | 1 | Clockmaker’s Workshop | 1 | Prism Vault · Commutator Imp |
| The Lattice | Mirror Stair | 5 | 4 | 0 | Prism Polishing Studio | 1 | — |
| The Lattice | Gallery of Frozen Axles | 5 | 4 | 1 | Miner’s Lodge | 1 | — |
| The Lattice | Windward Calculators | 6 | 5 | 2 | — | 1 | The Still Engine · Singular Shade |
| The Lattice | Pass of Falling Stones | 4 | 3 | 0 | Wayfarer’s Rest | 1 | — |
| The Lattice | Snowblind Traverse | 4 | 3 | 0 | Neris’s Cabin | 1 | — |
| The Lattice | The Brass Meridian | 9 | 5 | 1 | — | 1 | Meridian Spire · Saddle Wyvern |
| The Lattice | The Folded Sky | 3 | 2 | 0 | Lost Property Office | 1 | — |
| The Lattice | Winter Sorting House | 2 | 1 | 0 | Cartographer’s Map Room | 1 | — |
| The Lattice | Last Lens Ridge | 2 | 1 | 0 | Snow Sculptor’s Studio | 1 | — |
| The Lattice | Frost Observatory | 2 | 2 | 0 | Frost Lookout | 0 | Frost Observatory · Dimension Leviathan |
| Golem Reef | Harbour | 5 | 5 | 0 | Naming House | 0 | — |
| Golem Reef | Wood of First Firing | 3 | 2 | 1 | Mould Workshop | 1 | The Hollow Kiln · Flat Prior Phantom |
| Golem Reef | Rain Ledger Hollow | 3 | 2 | 0 | Rain Nave | 1 | — |
| Golem Reef | Orchard of Clay | 9 | 5 | 0 | Bell Press (self-guided) | 1 | — |
| Golem Reef | The Testing Beds | 7 | 6 | 1 | Weather Archive (self-guided) | 1 | — |
| Golem Reef | Aisle of Wandering Feet | 3 | 2 | 2 | — | 1 | The Spiral Cistern · Divergence Djinn |
| Golem Reef | Vault of Many Moulds | 10 | 7 | 0 | Casting Library (self-guided) | 1 | — |
| Golem Reef | The Rootbound Kilns | 8 | 7 | 1 | Kiln Nurse’s Cottage | 1 | — |
| Golem Reef | Pearlwood Cradle | 7 | 6 | 1 | Seed Nursery | 1 | The Sunken Forge · Overfit Kraken |
| Golem Reef | The Gauge House | 2 | 2 | 2 | Gauge House | 0 | Spore Cathedral · Overdispersion Ogre |
| Arrowhead Keys | Harbour | 1 | 1 | 1 | Scribe’s Office | 0 | — |
| Arrowhead Keys | The Warning Quays | 3 | 2 | 1 | Reservoir Watch House | 1 | — |
| Arrowhead Keys | Arcade of Messengers | 7 | 6 | 1 | — | 1 | Courier Tower · Mediator Mimic |
| Arrowhead Keys | The Unentered Court | 3 | 2 | 1 | Court of Petitions | 1 | — |
| Arrowhead Keys | House of Two Infirmaries | 11 | 10 | 0 | Village Infirmary | 1 | The Blind Registry · Collider Golem |
| Arrowhead Keys | The Emergency Outlets | 9 | 8 | 0 | Transfer Ward | 1 | The Sunspire · Simpson's Chimera |
| Arrowhead Keys | The Sluice Works | 3 | 3 | 1 | — | 0 | The Bell Sluice · The Confounder |

## All local appearances

Each row identifies the game assignment and its source. Linked rows use the same progress key. Step totals include worked examples, recall and summaries. This inventory measures coverage of the presentation layer, not a count of individually rewritten steps.

### foundations

| Course district | Keeper | Assignment | Key | Steps | Linked |
|---|---|---|---|---:|---|
| Strand of Lost Ledgers | Index Ray | The Signalman’s Coin | f01-randomness | 15 |  |
| Strand of Lost Ledgers | Seahorse Cartographer | The Manuscripts Marked for Burning | f02-conditional | 13 |  |
| Strand of Lost Ledgers | Heron Archivist | The Guessing Licence | f03-discrete | 15 |  |
| Strand of Lost Ledgers | Old Turtle | The Unmarked Ruler | f04-continuous | 15 |  |
| Strand of Lost Ledgers | Lantern Eel | One Number for the Ledger | f05-summaries | 15 |  |
| Court of a Hundred Witnesses | Barnacled Librarian | The Two Nets | f06-sampling-variation | 13 |  |
| Court of a Hundred Witnesses | Hermit Crab | The Bell in the Flats | f07-clt | 12 |  |
| Court of a Hundred Witnesses | Cuttlefish Copyist | The Shuffled Testimony | f08-pvalue | 13 |  |
| Court of a Hundred Witnesses | Old Turtle | The Cost of a False Bell | f09-power | 15 |  |
| Court of a Hundred Witnesses | Lantern Eel | A Margin for the Soundings | f10-intervals | 15 |  |
| Court of a Hundred Witnesses | Index Ray | The Paired Register | f11-correlation | 15 |  |
| Court of a Hundred Witnesses | Barnacled Librarian | Nine Reports and a Hundred Seals | f12-many-tests | 15 |  |

### maths

| Course district | Keeper | Assignment | Key | Steps | Linked |
|---|---|---|---|---:|---|
| Hall of Crossing Beams | Glacier Sentinel | The Missing Order Slips | mm01-systems | 14 |  |
| Hall of Crossing Beams | Keeper of the Last Cube | The Switched Instruments | mm02-matrices | 14 |  |
| Hall of Crossing Beams | Blind Surveyor | The Frozen Control Board | mm03-elimination | 13 |  |
| Hall of Crossing Beams | Bishop of the Crescent | The Spare Lever | mm04-span-independence | 14 |  |
| Hall of Crossing Beams | Many-Eyed Sphere | The Smallest Tool Kit | mm05-basis-rank | 13 |  |
| Hall of Crossing Beams | Porcelain Oracle | The Surveyor’s Second Alphabet | mm06-linear-maps | 14 |  |
| Hall of Crossing Beams | Prism Wraith | The Offset Rail | mm34-affine-spaces | 15 |  |
| Mirror Stair | Hollow Astronomer | The Long Way Round | mm07-norms-inner-products | 14 |  |
| Mirror Stair | Keeper of the Last Cube | The Right Angle Oath | mm08-angles-orthogonality | 14 |  |
| Mirror Stair | Bishop of the Crescent | The Nearest Reflection | mm09-projections | 15 |  |
| Mirror Stair | Prism Wraith | The Unheard Note | mm35-complements-function-spaces | 14 |  |
| Mirror Stair | Porcelain Oracle | The Turning Gallery | mm10-rotations | 14 |  |
| Gallery of Frozen Axles | Hollow Astronomer | A Seal Stretched in Wax | mm11-determinant-trace | 14 |  |
| Gallery of Frozen Axles | Many-Eyed Sphere | Arrows That Hold Their Course | mm12-eigenvectors | 14 |  |
| Gallery of Frozen Axles | Glacier Sentinel | The Split Axle | mm13-cholesky-diagonalisation | 15 |  |
| Gallery of Frozen Axles | Blind Surveyor | The Distorting Lens | mm14-svd | 14 |  |
| Gallery of Frozen Axles | Hollow Astronomer | The Courier’s Narrow Tube | mm15-low-rank | 13 |  |
| Windward Calculators | Many-Eyed Sphere | One Point of Clear Sky | mm16-derivatives-taylor | 14 |  |
| Windward Calculators | Glacier Sentinel | The Steepest Footpath | mm17-gradients | 13 |  |
| Windward Calculators | Blind Surveyor | A Linked Set of Dials | mm18-jacobians | 15 |  |
| Windward Calculators | Bishop of the Crescent | The Plate of Adjustment Screws | mm36-matrix-gradients | 13 |  |
| Windward Calculators | Porcelain Oracle | A Fault at the Last Wheel | mm19-backpropagation | 13 |  |
| Windward Calculators | Prism Wraith | The False Summit | mm20-hessians | 13 |  |
| Pass of Falling Stones | Keeper of the Last Cube | The Manuscripts Marked for Burning | f02-conditional | 13 | yes |
| Pass of Falling Stones | Hollow Astronomer | The Café’s Second Ledger | mm40-expectation-independence | 16 |  |
| Pass of Falling Stones | Many-Eyed Sphere | Two Generations | mm21-multivariate-gaussian | 14 |  |
| Pass of Falling Stones | Prism Wraith | The Winter Nursery | mm22-conjugacy-change-of-variables | 14 |  |
| Snowblind Traverse | Blind Surveyor | The Descent Rope | mm23-gradient-descent | 13 |  |
| Snowblind Traverse | Porcelain Oracle | A Pen at the Refuge | mm24-lagrange | 13 |  |
| Snowblind Traverse | Bishop of the Crescent | A Valley Below the Valley | mm25-convexity | 15 |  |
| Snowblind Traverse | Keeper of the Last Cube | The Roped Enclosure | mm41-inequality-duality | 15 |  |
| The Brass Meridian | Glacier Sentinel | Yesterday’s Champion | m20-overfitting | 14 | yes |
| The Brass Meridian | Prism Wraith | The Restrained Golem | m22-regularising | 14 | yes |
| The Brass Meridian | Many-Eyed Sphere | The Calibration Wager | mm26-mle-map | 15 |  |
| The Brass Meridian | Bishop of the Crescent | The Directorate’s Wiring | c06-graphs | 14 | yes |
| The Brass Meridian | Hollow Astronomer | The Wiring Diagram | mm37-graphical-models | 15 |  |
| The Brass Meridian | Glacier Sentinel | The Last Unopened Envelope | m23-waic | 14 | yes |
| The Brass Meridian | Blind Surveyor | The Crooked Meridian | mm27-least-squares-projection | 14 |  |
| The Brass Meridian | Porcelain Oracle | The Weighing Bench | m11-linear-regression | 14 | yes |
| The Brass Meridian | Keeper of the Last Cube | The Uncertain Ruler | mm38-bayesian-linear-regression | 14 |  |
| The Folded Sky | Bishop of the Crescent | One Arrow for the Sky | mm28-pca | 13 |  |
| The Folded Sky | Prism Wraith | A Chart in Fewer Colours | mm29-pca-practice | 16 |  |
| The Folded Sky | Porcelain Oracle | Two Parcel Scales | mm42-latent-pca | 10 |  |
| Winter Sorting House | Keeper of the Last Cube | Two Voices in the Receiver | mm30-mixtures | 14 |  |
| Winter Sorting House | Hollow Astronomer | The Unlabelled Plates | mm31-em | 15 |  |
| Last Lens Ridge | Blind Surveyor | The Widest Safe Passage | mm32-svm-margin | 15 |  |
| Last Lens Ridge | Many-Eyed Sphere | The Curved Frontier | mm33-svm-kernels | 15 |  |
| Last Lens Ridge | Glacier Sentinel | The Last Alignment | mm39-svm-numerical | 14 |  |

### modelling

| Course district | Keeper | Assignment | Key | Steps | Linked |
|---|---|---|---|---:|---|
| Wood of First Firing | Fen Lantern | The First Clay Witness | m01-golems | 12 |  |
| Wood of First Firing | Antlered Witness | Three Flashes in the Log | m02-forking-data | 14 |  |
| Wood of First Firing | Spore Widow | The Painted Globe | m03-globe | 12 |  |
| Wood of First Firing | Specimen Keeper | The Tiled Kiln | m04-grid | 13 |  |
| Wood of First Firing | Hollow Elder | A Two-Number Bottle | m05-quap | 12 |  |
| Wood of First Firing | Eyed Moth | The Ribbon of Possibilities | m06-intervals | 13 |  |
| Wood of First Firing | Pitcher Bloom | One Figure for the Bell | m07-loss | 11 |  |
| Wood of First Firing | Masked Naturalist | Tomorrow’s Replica | m08-ppc | 14 |  |
| Rain Ledger Hollow | Hollow Elder | The Growing Mould | m09-why-normal | 13 |  |
| Rain Ledger Hollow | Eyed Moth | The Measure of a Maker | m10-gaussian-model | 13 |  |
| Rain Ledger Hollow | Spore Widow | The Weighing Bench | m11-linear-regression | 14 |  |
| Rain Ledger Hollow | Fen Lantern | A Bent Measuring Rod | m12-splines | 14 |  |
| Orchard of Clay | Specimen Keeper | The Marriage Register | m13-spurious | 13 |  |
| Orchard of Clay | Pitcher Bloom | A Later Wedding | m18-counterfactual-plots | 13 |  |
| Orchard of Clay | Masked Naturalist | Two Faint Impressions | m14-masked | 12 |  |
| Orchard of Clay | Antlered Witness | The Label Drawer | m15-categorical | 12 |  |
| Orchard of Clay | Eyed Moth | Two Legs for One Height | m16-multicollinearity | 12 |  |
| Orchard of Clay | Specimen Keeper | The Record Made Afterwards | m17-post-treatment | 14 |  |
| Orchard of Clay | Fen Lantern | The Admissions Trap | c08-chains-forks-colliders | 15 | yes |
| Orchard of Clay | Antlered Witness | A Sealed Corridor | c09-d-separation | 15 | yes |
| Orchard of Clay | Pitcher Bloom | Four Conflicting Reports | c10-backdoor | 15 | yes |
| The Testing Beds | Hollow Elder | Yesterday’s Champion | m20-overfitting | 14 |  |
| The Testing Beds | Masked Naturalist | The Rain Wager | m21-entropy | 14 |  |
| The Testing Beds | Spore Widow | The Restrained Golem | m22-regularising | 14 |  |
| The Testing Beds | Specimen Keeper | The Last Unopened Envelope | m23-waic | 14 |  |
| The Testing Beds | Hollow Elder | The Gardener’s Objection | m24-prediction-vs-causation | 15 |  |
| The Testing Beds | Pitcher Bloom | The Reversing Slope | m25-interactions | 14 |  |
| The Testing Beds | Antlered Witness | Sunlight in the Watering Can | m26-continuous-interactions | 14 |  |
| Aisle of Wandering Feet | Masked Naturalist | The Wandering Token | m27-metropolis | 12 |  |
| Aisle of Wandering Feet | Eyed Moth | The Glass Valley | m28-hmc | 13 |  |
| Aisle of Wandering Feet | Fen Lantern | Footprints in a Circle | m29-diagnostics | 14 |  |
| Vault of Many Moulds | Spore Widow | The Vessel for Each Reading | m30-maxent-links | 16 |  |
| Vault of Many Moulds | Pitcher Bloom | The Brass Odds Dial | m31-logistic | 14 |  |
| Vault of Many Moulds | Masked Naturalist | The Admissions Bundles | m32-aggregated-binomial | 13 |  |
| Vault of Many Moulds | Specimen Keeper | The Unbounded Tally | m33-poisson | 15 |  |
| Vault of Many Moulds | Fen Lantern | A New Reference Mark | m34-multinomial-survival | 11 |  |
| Vault of Many Moulds | Hollow Elder | The Cat Still Waiting | m54-censored-survival | 10 |  |
| Vault of Many Moulds | Antlered Witness | The Overconfident Clerk | m35-overdispersion | 13 |  |
| Vault of Many Moulds | Spore Widow | Two Kinds of Empty | m36-zero-inflation | 13 |  |
| Vault of Many Moulds | Eyed Moth | Seven Impressions | m37-ordered | 14 |  |
| Vault of Many Moulds | Masked Naturalist | The Uneven Stair | m51-ordered-predictors | 15 |  |
| The Rootbound Kilns | Specimen Keeper | The Tank of Ten | m38-partial-pooling | 13 |  |
| The Rootbound Kilns | Fen Lantern | The Narrow Throat | m39-funnel | 14 |  |
| The Rootbound Kilns | Pitcher Bloom | The New Arrival | m40-new-clusters | 14 |  |
| The Rootbound Kilns | Antlered Witness | An Afternoon Appointment | m41-varying-slopes | 14 |  |
| The Rootbound Kilns | Spore Widow | The Session Ledger | m47-cross-classified-slopes | 15 |  |
| The Rootbound Kilns | Hollow Elder | A Basket Returned | m44-social-relations | 12 |  |
| The Rootbound Kilns | Eyed Moth | The Neighbouring Kilns | m45-gaussian-processes | 14 |  |
| The Rootbound Kilns | Specimen Keeper | The Branching Record | m52-phylogenetic-gp | 14 |  |
| Pearlwood Cradle | Fen Lantern | The Smudged Measurements | m42-measurement-missing | 13 |  |
| Pearlwood Cradle | Pitcher Bloom | Twelve Blank Cells | m53-imputing-missing | 13 |  |
| Pearlwood Cradle | Hollow Elder | An Uncertain Tick | m48-discrete-absences | 14 |  |
| Pearlwood Cradle | Antlered Witness | The Ten-Year Chase | m46-mechanistic | 13 |  |
| Pearlwood Cradle | Masked Naturalist | The Children’s Colours | m49-hidden-minds | 14 |  |
| Pearlwood Cradle | Eyed Moth | The Nut and the Stone | m50-nut-cracking | 13 |  |
| Pearlwood Cradle | Spore Widow | The Newsworthy Shelf | m43-science-selection | 12 |  |

### causal

| Course district | Keeper | Assignment | Key | Steps | Linked |
|---|---|---|---|---:|---|
| The Warning Quays | Stringless Puppet | The Physicians’ Letters | c01-confounding | 12 |  |
| The Warning Quays | Brass Engineer | The Bookseller’s Proposal | c02-scm | 14 |  |
| The Warning Quays | Walking Clock | The Hospital Order | c03-do | 13 |  |
| The Warning Quays | Cinder Smith | The Untouched Cup | c04-counterfactuals | 14 |  |
| The Warning Quays | Iron Raven | The Marriage Register | m13-spurious | 13 | yes |
| The Warning Quays | Pendulum Headsman | The Record Made Afterwards | m17-post-treatment | 14 | yes |
| Arcade of Messengers | Broken Lancer | The Directorate’s Wiring | c06-graphs | 14 |  |
| Arcade of Messengers | Last Watchmaker | The Promise of an Arrow | c07-assumptions-graph | 15 |  |
| Arcade of Messengers | Brass Engineer | The Admissions Trap | c08-chains-forks-colliders | 15 |  |
| Arcade of Messengers | Walking Clock | A Sealed Corridor | c09-d-separation | 15 |  |
| Arcade of Messengers | Cinder Smith | Four Conflicting Reports | c10-backdoor | 15 |  |
| Arcade of Messengers | Broken Lancer | The Messenger’s Route | c11-frontdoor | 13 |  |
| Arcade of Messengers | Iron Raven | A Lever Outside the Works | c12-do-calculus-iv | 16 |  |
| The Unentered Court | Pendulum Headsman | The Inspector’s Four Seals | c13-four-steps | 15 |  |
| The Unentered Court | Stringless Puppet | The Missing Comparison | c14-assumptions | 15 |  |
| House of Two Infirmaries | Last Watchmaker | Who Took the Offer | c15-matching | 15 |  |
| House of Two Infirmaries | Brass Engineer | Weights for the Register | c16-propensity-ipw | 15 |  |
| House of Two Infirmaries | Walking Clock | The Uneven Benefit | c17-meta-learners | 14 |  |
| House of Two Infirmaries | Cinder Smith | One Place in Twelve | c18-x-learner | 15 |  |
| House of Two Infirmaries | Stringless Puppet | Two Fallible Clerks | c19-doubly-robust | 15 |  |
| House of Two Infirmaries | Broken Lancer | The Hidden Curve | c20-double-ml | 15 |  |
| House of Two Infirmaries | Last Watchmaker | The Last Correction | c30-tmle | 13 |  |
| House of Two Infirmaries | Pendulum Headsman | The Reluctant Customers | c21-trees-uplift | 15 |  |
| House of Two Infirmaries | Iron Raven | Three Offers | c34-policy-value | 12 |  |
| House of Two Infirmaries | Brass Engineer | The Shared Workshop | c31-deep-causal | 12 |  |
| House of Two Infirmaries | Stringless Puppet | A Twin Across the Water | c22-synthetic-control | 15 |  |
| The Emergency Outlets | Broken Lancer | Who Drew the Arrows | c23-where-graphs-come-from | 14 |  |
| The Emergency Outlets | Last Watchmaker | The Limits of the Map | c24-discovery-assumptions | 13 |  |
| The Emergency Outlets | Cinder Smith | The Vanishing Links | c25-pc | 14 |  |
| The Emergency Outlets | Walking Clock | A Contest of Maps | c26-ges | 15 |  |
| The Emergency Outlets | Iron Raven | A Residual Whisper | c27-lingam | 13 |  |
| The Emergency Outlets | Pendulum Headsman | The Cycle Alarm | c32-notears | 13 |  |
| The Emergency Outlets | Last Watchmaker | More Than One Map | c33-deci | 14 |  |
| The Emergency Outlets | Brass Engineer | The Unseen Operator | c28-hidden-confounding | 13 |  |
| The Emergency Outlets | Stringless Puppet | The Final Petition | c29-project | 16 |  |
