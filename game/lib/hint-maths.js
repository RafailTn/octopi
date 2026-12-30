// Each card supplies the common idea, an additional distinction, a question,
// a separate example for the slate and the legendary transfer question.
// A checkpoint can ask a new question under the original step key.
const meet = [
  'A solution describes one point where every equation holds at once.',
  'Combining two true equations gives another true statement about that point. A pair that fits only one report is still suspect.',
  'What must the other report say about the same coordinates?',
  'Two tide gauges measure the same pool from different ledges. The lower gauge must always read further up its scale. If someone proposes a waterline that matches one gauge, how could the other expose a mistake?',
  'What does the value pinned down by one equation force the other coordinate to be?',
];
const rails = [
  'Two equations can describe the same line even when their numbers look different.',
  'Scaling an equation changes the units on both sides. A mismatch in the constant can move the entire line sideways.',
  'How much freedom remains once both lines have had their say?',
  'On tracing paper, mark a trail at a fixed distance from shore. A second surveyor uses inches where you used feet. What must happen to the recorded distance if the two trails are to coincide everywhere?',
  'Would rescaling the first line put every mark on the second, or leave a gap?',
];
const slope = [
  'A straight line has a starting height and a constant change per unit along it.',
  'A rise measured over a long stretch covers several units. The starting height belongs at input zero, wherever observations begin.',
  'Which part of the readings tells you about the rate of change?',
  'A leaking barrel is weighed at noon and again at dusk. The difference reveals something about the leak even if nobody knows the weight at dawn. What else would you need to reconstruct the dawn reading?',
  'If you moved the starting height alone, which difference between readings would stay unchanged?',
];
const receipts = [
  'Fitting the past and predicting a new case test different abilities.',
  'A price list can absorb rounding errors peculiar to the bills used to set it. Both lists deserve an equally difficult test.',
  'Which bills could expose mistakes that fitting the lists might hide?',
  'Two apprentices draw the same bay perfectly from memory. One has memorised every line of a single chart. What assignment could show whether both apprentices can survey a bay for themselves?',
  'How could you tell a list that predicts well from one that memorised yesterday’s rounding errors?',
];
const product = [
  'Each stage of a transformation acts on the result of the stage before it.',
  'A stretch can alter the quantity a later operation uses. In matrix notation the factor nearest the input acts first.',
  'What has already happened to the coordinates when the second operation sees them?',
  'Stretch a cloth northwards and turn it sideways. On a second cloth, turn first and stretch northwards afterwards. A stitched circle becomes an oval in both cases. Which way does each oval point?',
  'Which coordinate carries the first change into the second operation, and what if their order changes?',
];
const undo = [
  'An inverse has to recover the original input from the output alone.',
  'A true undoing works for every input. An unchanged coordinate can carry useful information about what happened to its partner.',
  'What evidence of the original coordinates survives the transformation?',
  'A clerk records the total weight of a crate and its contents, then the weight of the empty crate. Another clerk keeps only the total. Whose ledger lets you recover the contents’ weight, and why?',
  'Could someone reconstruct each original point from the surviving information without seeing your working?',
];
const rows = [
  'Each row describes one case, and each column has its own signed weight.',
  'A negative weight means that feature counts against the score. Different rows still use the same scoring rule.',
  'Which contributions belong to the same case, and which reduce its score?',
  'A ferry earns money on fares and loses money on fuel. Two captains report identical passenger counts but different fuel use. Which part of the calculation changes when you move to the second captain’s log?',
  'If one count went up, how would its weight affect the score of that row?',
];
const directions = [
  'A span contains every destination reachable by combining scaled copies of the given arrows.',
  'Each arrow gets one coefficient for all its coordinates. Travelling backwards is allowed, so opposing contributions can cancel.',
  'What relationship between coordinates must your combination respect?',
  'A boat may sail forward or backward along two marked bearings. If both bearings follow the same channel, even a long detour ends somewhere on that channel. What would let the boat reach a point off it?',
  'Which moves can change one coordinate without spoiling a match you already made in another?',
];
const independence = [
  'Independent arrows each contribute a direction the others cannot supply in combination.',
  'A round trip back to zero using some nonzero amounts reveals that at least one arrow can be replaced.',
  'Can the other arrows exactly cancel a nonzero trip along one of them?',
  'A pilot can travel north, west or northwest. A diagonal journey might be replaced by two straight legs. If the pilot reverses just the diagonal leg, what does the resulting closed journey reveal about the three bearings?',
  'If one arrow were unavailable, could a combination of the others replace its exact journey?',
];
const rank = [
  'Rank measures how many independent directions the columns can produce together.',
  'A column assembled from others can change distances along existing directions while contributing no new direction of its own.',
  'Which columns extend the reach of the ones you already have?',
  'A puppeteer adds a third string to a puppet. It pulls exactly as the first two strings pulled together. Can the puppet reach a new pose? What would count as a genuinely new freedom?',
  'Which controls could you disconnect without losing any destinations the columns can reach together?',
];
const kernel = [
  'A change in the kernel leaves every output of a linear map unchanged.',
  'Different inputs can cancel one another’s effects. A change invisible to one output might still register in another.',
  'Which input changes would escape detection by all the outputs together?',
  'A seesaw has two sliding weights. Moving one can hide the movement of the other from a tilt gauge. A second gauge measures the gap between the weights. Which motions could escape both gauges?',
  'How could one change hide another in every reading at the same time?',
];
const nullity = [
  'Rank counts independent output directions. The kernel measures freedoms invisible at the output.',
  'Each input direction needed to produce the output basis uses up one independent freedom available to vary the input unseen.',
  'How does the number of input freedoms compare with the visible ones?',
  'Each of several shutters affects a single brightness dial. You can brighten one pane while dimming another without moving the needle. If another dial separately measures blue light, what could happen to the number of hidden adjustments?',
  'Once the visible directions are accounted for, how much independent movement can still escape the instrument?',
];

const grid = [
  'Distance measures the displacement between two points using a particular rule for length.',
  'A grid route pays for travel along each axis. A straight route treats those same displacements as perpendicular sides.',
  'How would each ruler measure the same journey between these endpoints?',
  'A beetle crawls along the edges of floor tiles while a moth flies straight across them. Both arrive at the same crumb. When could their shortest routes have equal length, and when would the beetle travel farther?',
  'Where would a straight shortcut save distance over a route confined to the grid?',
];
const ruler = [
  'An inner product pairs a displacement with itself to measure its squared length.',
  'The weights say how much each direction matters. Even a move along a single axis must register a positive squared length.',
  'What does this ruler register for the displacement you are testing?',
  'Imagine a survey tape that counts vertical travel more heavily than horizontal travel. Now imagine one that ignores vertical travel altogether. How would a diver directly below the boat discover the difference?',
  'If all movement were along one axis, what squared length would this ruler assign it?',
];
const perpendicular = [
  'The chosen inner product measures overlap between directions. Perpendicular directions have zero overlap.',
  'One coordinate can offset the contribution of another. A new weighting can change the balance even when neither arrow moves.',
  'Which contributions reinforce each other, and which work against each other?',
  'Draw the diagonals of a square on elastic cloth. They meet at a right angle. Stretch the cloth sideways until the square becomes a long rectangle. What happens to the angle between the same two marked directions?',
  'Which parts of the inner product have to balance for these directions to meet at a right angle?',
];
const cosine = [
  'Cosine compares directions after removing the effect of the lengths of both vectors.',
  'A dot product grows when one arrow gets longer, even when its direction and its angle to the other stay fixed.',
  'Which part of the comparison should survive doubling either vector’s length?',
  'A singer performs a tune softly and then loudly. Every note grows by the same factor. A second singer changes one note. Which change affects the proportions of the sound pattern, and which changes only its size?',
  'What would the comparison say about these directions if both arrows had unit length?',
];
const opposite = [
  'For fixed lengths, the angle controls how positive or negative a dot product can become.',
  'The cosine measures signed alignment. A perpendicular arrow has no alignment at all, leaving room for a stronger negative effect.',
  'Which angle makes the projection against the fixed direction as large as possible?',
  'A steady wind catches a sail. A crosswind contributes nothing along the keel. As the boat turns, the wind begins to slow it. When is the resisting part of the wind strongest?',
  'How much of one arrow can oppose the other before you run out of length?',
];
const rightAngle = [
  'Independence asks whether one arrow can replace another. Orthogonality asks about their angle.',
  'Two nonzero arrows on the same line differ only by a scale factor. A right angle places an additional requirement on their overlap.',
  'What do the available directions and the dot product each tell you?',
  'A town has two streets that cross at a slant. You can reach the whole district by walking parallel to these streets. Would making their intersection square change which destinations you can reach?',
  'If you could reach the whole plane along two tracks, what extra evidence would establish a right angle?',
];
const detTrace = [
  'The determinant measures signed area scaling in the plane. Trace adds the diagonal contributions.',
  'In two dimensions the determinant measures the difference between the two diagonal products. Its sign records orientation, while physical area stays nonnegative.',
  'Does the requested quantity measure a diagonal sum, a signed factor or an area?',
  'A mapmaker reflects a harbour chart and enlarges it. The compass letters now run backwards, yet the harbour still occupies positive space. Which information would be lost if the mapmaker recorded only the final area?',
  'Which part of the signed area factor describes size, and which part records orientation?',
];
const collapse = [
  'The columns are the two transformed edges of a unit square.',
  'A square can become a very long, very thin shape. Invertibility depends on whether any width survives across those edges.',
  'Do the two edges span a patch or lie along one direction?',
  'A lantern casts the shadow of a sail onto a wall. Even an enormous sail can look like a thread when viewed edge on. What would you need to know about its two edges to predict that collapse?',
  'How much width remains across one transformed edge when you follow the other?',
];
const orientation = [
  'The magnitude of a determinant measures area scaling. Its sign records which way round the image lies.',
  'Stretching along either axis changes area. Reversing an axis also changes the order in which you encounter the corners.',
  'How must the two edges change to meet both requirements?',
  'Trace a left mitten on rubber, stretch the rubber and hold it up to a mirror. The outline now fits a right hand. Which change affected the handedness and which affected the amount of rubber inside?',
  'Could the image get the right size while leaving the corners in the wrong order?',
];
const volume = [
  'Each stage scales the measure of the region that actually enters it.',
  'A stretch along every axis contributes once per dimension. For a triangular map the off-diagonal shears leave the volume alone.',
  'Which factors affect the size, and which also reverse orientation?',
  'Stretch a parcel first along its length and then along its height. The second stretch acts on a parcel already enlarged. If you also slant the top sideways without changing its height, what happens to the space inside?',
  'If you tracked a single patch through the map, where would each change of scale enter?',
];
const eigenline = [
  'An eigenvector is a nonzero arrow whose image is a scalar multiple of itself.',
  'Scaling may reverse an arrow or shrink it to zero. A turn away from the original line is a different matter.',
  'Can one scale factor account for every coordinate of the image?',
  'Paint a stripe through the centre of a wheel. Turning it halfway swaps the ends while leaving the stripe on the same line. What other motions would keep both ends on that line?',
  'Could an arrow reverse ends and still mark the very same line after this transformation?',
];
const roots = [
  'Eigenvalues are the roots of the characteristic polynomial, which records when a shifted map loses rank.',
  'For a two-dimensional map the roots add to the trace and multiply to the determinant. Both signs matter.',
  'How would the trace and determinant limit the possible pair of roots?',
  'A rectangular garden has a known perimeter and area. A pair of proposed side lengths can fit the area perfectly and still need too much fencing. How does knowing both quantities narrow the possible lengths?',
  'Which pair of numbers fits the total and the product encoded in this matrix?',
];
const powers = [
  'Along an eigenline each application scales the current arrow by its own eigenvalue.',
  'The next change acts on the result already reached. Components on different eigenlines may therefore grow at very different rates.',
  'Which part of your starting vector experiences each repeated scale factor?',
  'A pair of echoes fade at different rates. Each reflection returns a fixed share of what reached the wall that time. After many reflections, why might the initially quieter echo become the louder one?',
  'What quantity enters the next round of stretching once the first round has already acted?',
];
const cholesky = [
  'In a Cholesky product each matrix entry measures the overlap of two factor rows.',
  'A diagonal entry measures a row’s squared length. An off-diagonal entry records the contribution shared between two different rows.',
  'What part of each row’s length is already accounted for by shared contributions?',
  'Two tide gauges respond to the same swell, but only the second also shakes with passing carts. The carts add to the second gauge’s variation. How much could they explain of the movement the gauges have in common?',
  'Which entries measure a shared effect, and which measure the full strength of one row?',
];
const squaredError = [
  'Each discarded singular direction leaves an independent contribution to the squared reconstruction error.',
  'Frobenius error measures the combined size of all the missing parts. A worst-direction error would consider only the strongest omission.',
  'Which parts of the original chart are missing at the rank in question?',
  'A lost journey includes some eastward travel and some northward travel. To measure squared distance from home both perpendicular parts count. If you recover the eastward travel, what contribution to the squared distance disappears?',
  'If one more component came back, which part of the squared error would disappear?',
];
const chain = [
  'A change in the input reaches the final output through each intermediate quantity.',
  'Each stage has its own rate of response, evaluated at the value that reaches that stage. Successive rates scale one another.',
  'What value reaches the outer stage, and how sensitive is it there?',
  'Pulling a cord raises a shutter. Raising the shutter admits light. Near sunset the same shutter movement admits much less light. Why would knowing just the movement per pull be insufficient to predict the brightness change?',
  'How much would the outer function respond to the change actually reaching it from inside?',
];
const partial = [
  'Each gradient entry measures the response to varying just one coordinate at the current point.',
  'Another coordinate can stay fixed and still affect the slope. A term containing both coordinates deserves a careful look.',
  'Which terms can change when only the coordinate of interest moves?',
  'A rectangular sail grows wider while its height stays fixed. A taller sail would gain more area from the same extra width. How does an unchanged height enter the rate of change?',
  'Which fixed coordinates still help determine how steeply the function changes here?',
];
const slopeDirection = [
  'The gradient points up the steepest slope. Its projection onto a unit direction measures slope that way.',
  'Travelling across a hillside can cancel a rise in one coordinate with a fall in the other, even on steep ground.',
  'How much of the proposed movement goes with or against the gradient?',
  'A raindrop runs downhill across a roof. An ant walks across its path along a level seam. Which way would the ant turn to lose height fastest, and how does that compare with staying level?',
  'What would the gradient’s shadow along your chosen direction tell you about the next small move?',
];
const area = [
  'Near a point the Jacobian acts like a linear map on tiny displacements.',
  'The determinant measures signed area scaling of this local map. A reversal changes orientation while the patch still has positive area.',
  'Are you measuring a scale factor or the area after scaling?',
  'A tiny square of light passes through a curved lens and becomes nearly a parallelogram. The edges show what happened to two independent directions. How would a larger initial square affect the distinction between area and magnification?',
  'How would the two edges of a tiny square change, and what area would they enclose?',
];
const jacobian = [
  'A Jacobian records how each output responds to a small change in each input.',
  'One column follows the effects of changing a single input. A row gathers the sensitivities of one output across all inputs.',
  'Which quantity changes, and which response are you tracking?',
  'A sound desk has sliders and speakers. Nudge one slider and mark how loudly each speaker responds. Now listen to just one speaker as different sliders move. Which view gives a whole column of the response chart?',
  'If one input moved and all the others stayed fixed, where would its effects appear in the Jacobian?',
];
const fan = [
  'A single input can influence the final reading along several different paths.',
  'Rates compound along one route. Contributions from separate routes can reinforce or cancel when they reach the same output.',
  'Which routes carry a change in this input to the requested reading?',
  'One handle opens an inlet and also widens a drain. Both effects reach the water level, but one works against the other. How would the observed response differ if you disconnected one linkage?',
  'If you disconnected one route, which part of the total rate would disappear?',
];
const curvature = [
  'A Hessian records changes in slope. Its eigenvalues measure curvature along special perpendicular directions.',
  'At a stationary point the first derivatives fall silent. Opposing signs of curvature can reveal a hidden way downhill.',
  'How does the surface bend along each of its principal directions?',
  'At the centre of a mountain pass the path is level for an instant. A walk towards the valley descends, while a walk towards either peak climbs. What would one walk alone miss?',
  'Could a move in a different direction reveal a bend that the first direction missed?',
];
const quadratic = [
  'A second-order estimate includes the starting slope and the bending along the actual displacement.',
  'The curvature contribution depends on the step twice, so reversing the whole step preserves that part while reversing the linear change.',
  'Does the question ask for the change alone or the final height?',
  'A ball rests at the bottom of a smooth bowl. The tangent at the bottom is level, yet a small sideways move raises the ball. What extra information about the bowl could predict that rise?',
  'How much of the predicted change would remain if the initial slope vanished?',
];
const covariance = [
  'Covariance measures shared variation in the original units. Correlation measures it after standardising both variables.',
  'Shared fluctuations can reinforce in a sum and cancel in a difference. Squaring a combined deviation produces a cross term twice.',
  'How does the shared movement enter the quantity you are measuring?',
  'Two boats ride the same swell. Their combined height varies strongly as a wave passes, while the gap between their decks barely changes. Which part of the movement survives in that gap?',
  'What part of a fluctuation in one reading would you expect to see reflected in the other?',
];
const stability = [
  'A downhill step can cross the valley floor and land on the opposite slope.',
  'On a quadratic, convergence depends on shrinking the distance from the minimum with every update. The steepest direction is usually most restrictive.',
  'After a step, how far from the bottom would the new position be?',
  'A pilot steers back towards a buoy by a distance proportional to the current error. Crossing the buoy is harmless if each crossing ends closer. What would equal overshoots on both sides look like in the log?',
  'Where does an overshoot turn from a shorter return journey into an equally long or longer one?',
];
const descent = [
  'The gradient describes local uphill change. A learning rate sets the size of the downhill response.',
  'The response depends on the slope at the current position. A later step may meet quite a different slope.',
  'Which slope applies at the point where this step begins?',
  'A cart travels farther with each push on steep ground than on gentle ground. As it rolls into a shallow hollow the same rule gives shorter journeys. Would copying the first journey each time model the cart accurately?',
  'If the slope changed as you moved, which reading would govern the next step?',
];
const price = [
  'A constraint’s shadow price describes how the best attainable value changes when the requirement shifts.',
  'Its sign depends on how the requirement is written. A local rate predicts a small change from the current optimum.',
  'Which quantity is being varied, and what cost changes in response?',
  'A baker must supply a certain weight of bread. An extra loaf raises the cheapest possible bill by a small amount. Why might pricing a whole second festival at that same marginal rate be risky?',
  'If you changed the requirement slightly, how would that affect the best cost you could attain?',
];
const bound = [
  'A lower bound promises that every feasible choice costs at least that much.',
  'The tightest promise comes closest to the minimum from below. Each proposed multiplier must still satisfy the dual restrictions.',
  'Which admissible multiplier makes the strongest promise about the cost?',
  'Several merchants swear a crossing will cost at least a certain sum. Each protects against underestimating a different expense. If a captain offers passage at the highest certified minimum, how much cheaper could another crossing be?',
  'How close can a valid guarantee come to a cost someone could actually achieve?',
];
const peak = [
  'Likelihood compares possible settings by how well each explains the observed data.',
  'A posterior mode also reflects the prior’s shape. The height of the combined curve and its centre of mass are different ideas.',
  'Which sources of information should influence the particular peak being sought?',
  'Two printers could have made a blurred seal. One often produces this blur but rarely works in town. The other prints almost every local seal. Which question about the seal requires knowing their shares of the work?',
  'Which part of the balance between successes and failures changes when the prior has a say?',
];
const axis = [
  'A principal direction captures spread along a unit arrow through the centred cloud.',
  'The covariance matrix measures variance along each eigenvector by its eigenvalue. The trace accounts for the spread across all perpendicular directions.',
  'How much variation runs along the chosen direction compared with the whole cloud?',
  'A flock forms a long narrow oval. On a wall you see only its shadow along one line. Which angle would make that shadow widest, and what spread would still be hidden?',
  'How much spread would you see if you viewed the cloud along the direction in question?',
];
const scale = [
  'A singular value describes length in centred data. Sample variance is measured in squared units.',
  'The sample divisor affects the variance itself. When two contributions are compared as shares, both have the same divisor.',
  'Do you need a quantity in squared units or a fraction of the total?',
  'A sailmaker quotes cloth by the area of square panels. The largest panel has twice the side length of another. If the total bill is split by area, why would shares based on side lengths be misleading?',
  'How would changing the sample divisor affect an individual variance compared with its share?',
];
const responsibility = [
  'Responsibility is a component’s share of the model’s evidence for this particular observation.',
  'A convincing match to a rare source competes with more frequent sources. Each source’s prevalence and its fit both matter.',
  'Among all the ways this observation could arise, how much belongs to this source?',
  'A silver feather could come from either of two flocks. Almost every bird in the small flock is silver. A few birds in the enormous flock are too. Which counts matter once you have found a silver feather?',
  'Which source accounts for more of the matching cases once its original frequency is considered?',
];
const soft = [
  'A responsibility lets one observation contribute a fraction of a case to each component.',
  'A component’s mean describes its own share of the observations. Its mixture weight describes how large that share is overall.',
  'Which observations contribute to this component, and how much influence should each have?',
  'Fishing crews share catches when they haul a net together. A crew’s share of the season and the typical size of fish in its share answer different questions. Where does a half-owned catch count in each?',
  'How much of this group’s effective sample would disappear if you left one observation out?',
];
const hinge = [
  'Hinge loss measures how far a labelled example falls short of its required signed margin.',
  'A score has to be read from the side of the true label. The penalty weight changes the charge for a shortfall.',
  'Where does this score sit relative to the margin for its own label?',
  'Two crews aim for opposite ends of a canal. The same current can help one meet its deadline and delay the other. Does raising the fine for delay change how many minutes late either crew arrived?',
  'If the label changed sides while the score stayed fixed, which margin would matter then?',
];
const slack = [
  'The penalty controls how expensive a margin violation is compared with making the separator steeper.',
  'A wider margin can put more cases inside the buffer. A costly violation gives those cases more influence on the fit.',
  'Which compromise between width and violations does this setting encourage?',
  'A road builder pays for both narrowing the road and disturbing trees at its edges. A change in the charge per tree alters the best compromise. Which road widths become harder to justify?',
  'Which error would the model work harder to avoid if each violation became more expensive?',
];
const similarity = [
  'A kernel compares two observations through a dot product in a chosen feature space.',
  'Each observation supplies its own features. Comparing a profile with itself measures a squared length there, including any features added by the kernel.',
  'Which two profiles supply the matching features in this comparison?',
  'A librarian compares books by counts of shared subjects. A subject mentioned many times in both books contributes strongly. What changes if the librarian also counts pairs of subjects as new features?',
  'Which features of the first observation also register in the second, and how strongly?',
];
const constrained = [
  'At a smooth constrained optimum, small allowed moves offer no first-order improvement.',
  'The full gradient may point off the feasible path. Several points can pass the alignment test while giving different objective values.',
  'Which candidates obey the constraint, and how does the objective compare along it?',
  'A path skirts a lake on a hillside. At its lowest point the hillside can still slope sharply towards the water. Why would searching for perfectly level ground overlook the best place on the path?',
  'Which moves might lower the objective on open ground yet leave the permitted path?',
];
const translation = [
  'An affine map combines a linear change with a fixed shift of every point.',
  'A shift that happens early becomes part of the input to later transformations. An offset at the end escapes those changes.',
  'Where does each shift enter, and what further changes can act on it?',
  'Place a bead a little beyond a mark on elastic thread. Stretch the thread, then add a second bead the original distance beyond the mark. Why might the beads now sit in different places?',
  'If the original point were held fixed, which changes would still affect the final offset?',
];
const normalDistance = [
  'The shortest route to a plane follows its normal, perpendicular to every direction within it.',
  'The plane equation measures an offset in units set by its coefficients. Rescaling the equation should leave physical distance unchanged.',
  'How far does a unit step along the normal change the equation’s reading?',
  'A path climbs directly up a hillside towards a contour. A steep slope crosses more height marks per pace than a gentle one. If the height gap is known, what converts that gap to a number of paces?',
  'If the same plane were written with doubled coefficients, what distance should stay unchanged?',
];
const joint = [
  'A joint probability describes a whole combination of outcomes under the model.',
  'Each conditional factor applies only among cases matching its parent values. An overall event may include several distinct combinations.',
  'Which branches of the model are consistent with all the requested observations?',
  'Some boats leave in fog and others in clear weather. Captains record delays separately for each group. To estimate how often a delayed vessel sets out, which parts of the harbour log would contribute?',
  'Which paths through the possible outcomes would leave a record matching all the stated facts?',
];
const conditional = [
  'A conditional probability measures a share within the cases that match the evidence.',
  'The evidence may have several explanations. The frequency of each explanation matters alongside how well it predicts what you saw.',
  'Which cases belong in the comparison group once the observation is known?',
  'A lookout records every ship and marks those flying a blue flag. You see a blue flag in the distance. To judge whether it belongs to a trawler, which part of the log should represent all possibilities?',
  'If you kept only records bearing the evidence, what would make a record count in your favour?',
];
const prediction = [
  'A prediction can include uncertainty about a fitted weight and fresh variation in a new observation.',
  'A fixed input scales the weight’s mean in ordinary units and its variance in squared units. Independent noise brings its own spread.',
  'Are you predicting a central value, the fitted signal’s spread or a fresh reading’s spread?',
  'A telescope’s calibration is uncertain, and each reading also wobbles in the wind. Better calibration helps every future reading. On a windy night, what would still vary if the calibration became perfect?',
  'Which variation would survive a perfectly known weight, and which depends on the input’s size?',
];
const shared = [
  'A shared source can link two readings even when their individual errors are independent.',
  'A source’s effect enters twice when measuring variance. In covariance its effects on two different readings can carry opposing signs.',
  'Which sources enter both quantities, and how does each quantity respond to them?',
  'A seesaw lifts one child as the other descends. Each child also bounces independently. Which movement contributes to the spread of one child’s height, and which explains a link between both heights?',
  'Which variation comes from a source common to both readings, and does it move them the same way?',
];
const dual = [
  'A nonnegative penalty on a constraint can produce a lower bound for a minimisation problem.',
  'The dual function asks how low the adjusted cost can go over all inputs. Its strongest guarantee can meet a feasible cost.',
  'Which penalty would make the unconstrained low point respect the active boundary?',
  'A bakery promises at least a certain number of loaves. An accountant offers a credit for surplus loaves and charges for a shortage. How could a suitable rate make the cheapest adjusted production land exactly on the promise?',
  'At what penalty would the cheapest adjusted choice land on the required boundary?',
];
const dot = [
  'A dot product measures how two lists line up by pairing entries in corresponding positions.',
  'Matching signs make a positive contribution. A large pair of entries can outweigh several smaller pairs pulling the other way.',
  'Which pairs work together, and which reduce the total overlap?',
  'A sailor earns or spends tokens in several ports. Each port uses a different exchange rate. How could a small debt in one currency outweigh a larger number of coins earned elsewhere?',
  'What would a change of sign in one matching pair do to the total?',
];
const matrixVector = [
  'A matrix turns one input into several readings. Each row describes one output coordinate.',
  'Each entry in the row measures the influence of a matching input. Opposing signs can cause those influences to cancel.',
  'Which inputs contribute to the output you are looking at, and in which direction?',
  'A pair of lamps feeds several light meters. Each meter sees a different fraction of each lamp. The lamps stay fixed while you compare the meters. Which figures belong together when describing a single reading?',
  'What reading would this row give if only one input at a time were present?',
];
const tangentSlope = [
  'The slope at a point measures the immediate rate of change of the curve.',
  'On a quadratic, the rate from the squared term depends on where you stand. The linear term contributes a constant rate.',
  'Which part of the slope would change if the point of contact moved?',
  'A clock loses time steadily while its spring also weakens with age. The steady loss is the same each day. Which contribution would make the clock’s current rate differ from last week’s?',
  'How much of the instantaneous rate comes from the squared term, and how much from the steady trend?',
];
const bernoulliEstimate = [
  'A common success probability has to explain both the successes and the failures.',
  'Increasing that probability makes each success easier to explain and each failure harder. Their relative counts determine the balance.',
  'Where would a further increase stop helping the whole record?',
  'A harbour keeper ranks forecasts for clear skies. A bold forecast earns more credit on fair days and loses more on cloudy days. How would a run of mixed weather affect the best confidence to put in the forecast?',
  'How would the two kinds of observation compete if you nudged the success probability upwards?',
];
const fit = [
  'In a line through the origin, the slope fixes every fitted reading at once.',
  'A residual is the gap from the prediction up to the observation. Inputs farther from zero make predictions more sensitive to slope.',
  'Where would the fitted line put this reading, and what gap remains?',
  'A beam pivots at a hinge. A small turn lifts its distant tip more than a mark near the pivot. If two marks miss their targets by equal amounts, which miss changes faster as the beam turns?',
  'How would tilting the line affect the gap between the fitted and observed values here?',
];
const signalVariance = [
  'A loading scales the signal’s deviations. Variance measures those deviations in squared units.',
  'Independent noise contributes its own variation. A standard deviation is still measured in ordinary units, even after a reversal.',
  'Which quantities describe signed movements, and which already describe squared spread?',
  'Two mirrors show the same swinging lamp. One reverses the image and magnifies its movement. Would reversing alone change how widely the reflection swings? What extra spread might a shaking mirror introduce?',
  'What would reversing the signal change about its contribution to total squared spread?',
];
const tangent = [
  'A tangent predicts nearby values from a known height and the slope at that point.',
  'The slope applies to displacement from the point of contact. Curvature can carry the true value away from that straight prediction.',
  'How much height should that slope gain or lose over this particular displacement?',
  'A straight plank touches a curved ramp at one spot and follows its slope there. Close by, the plank nearly meets the ramp. Farther along, a gap opens. Which measurement predicts the plank’s height, and which explains the gap?',
  'What would a straight continuation from the contact point predict, and where might curvature matter?',
];
const projection = [
  'Least squares chooses the reachable prediction closest to the observations in squared distance.',
  'Any residual component along a design column represents an opportunity to improve the fit by varying the associated coefficient.',
  'What relationship between the leftover errors and the available columns would rule out improvement?',
  'A boat can move only along a straight cable. At the nearest point to a buoy, travelling either way along the cable makes the gap larger. What does the direction of the gap tell you about the best position?',
  'Could a further movement along any fitted direction still shorten the gap to the observations?',
];

const rowMove = [
  'Rewriting one equation has to preserve its balance across every term, including the total.',
  'A scaled copy of another equation contributes to both sides. A cancellation in one column may leave changes in several others.',
  'Which quantities should disappear from the new row, and which remain?',
  'Two lists describe baskets with some fruit in common. A full basket costs the same as the fruit inside. If you remove a smaller basket’s contents from the larger, how must the receipt change?',
  'If both sides of the balance lose the same contribution, which terms and totals should remain?',
];
const normalScore = [
  'The normal vector says how each coordinate contributes to the score. The intercept shifts the baseline.',
  'A signed score reports where you sit relative to the decision boundary. Distance needs a ruler, but a raw score already includes the offset.',
  'What contribution is already present before either coordinate starts to change?',
  'A taxi charges a boarding fare plus different rates for hills and flat roads. The boarding fare counts even on an empty journey. If two routes have the same length, must they have the same price?',
  'How far does each coordinate shift the score away from its starting value at the origin?',
];
const trace = [
  'The Hessian’s trace measures the combined curvature along perpendicular coordinate axes.',
  'Each diagonal entry describes how one slope changes along its own axis. Bending downward contributes with the opposite sign from bending upward.',
  'Which curvatures reinforce one another, and which offset each other?',
  'Imagine two roads crossing on a mountain pass. One curves up from the crossing while the other curves down. If a builder reports only the combined bend, what important difference might that single figure hide?',
  'What would the combined curvature reveal if one axis bends up and the other down?',
];
const weighted = [
  'The spread of a weighted total depends on individual fluctuations and any movement they share.',
  'A weight acts on a deviation before it is squared. Two terms in the same total can reinforce one another.',
  'Which fluctuations enter the total more strongly, and which can move together?',
  'A market sells bundles of candles and oil. Candle prices vary, and buying twice as many doubles the bill’s response to a price change. How does that change its squared response? What if oil prices rise alongside candles?',
  'How would doubling one source’s contribution change the size of its squared fluctuations?',
];
const margin = [
  'The normal vector sets the rate at which a score changes per unit of perpendicular travel.',
  'A score gap is measured in model units. Its geometric distance depends on that rate and on which two levels you compare.',
  'Which score or gap between scores corresponds to the requested measurement?',
  'Contour lines on a hill are marked at equal height intervals. On steep ground they sit closer together. How does knowing the rate of climb turn a height difference into a distance on the map?',
  'How much perpendicular travel would bridge the gap between the score levels you need?',
];
// Reuse the explanation and illustration when the task changes focus.
function focus([idea, insight, , example], question, transfer) {
  return [idea, insight, question, example, transfer];
}

export const maths = {
  'mm01-systems': {
    base: meet,
    steps: {
      'classify-parallel': rails,
      'rhs-for-consistency': focus(rails,
        'What would the second total have to be for the lines to agree?',
        'If both equations were written in the same units, which totals would describe the same line?'),
      'make-infinitely-many': focus(rails,
        'How could the lines share every point along their entire length?',
        'If both lines pass through one common mark, what could still make them drift apart farther along?'),
      'line-through-two-points': slope,
      'check-new-receipts': receipts,
    },
    checkpoint: ({body}) => /chalk marks|rails/.test(body) ? rails
      : /sight height/.test(body) ? slope : /receipts/.test(body) ? receipts : meet,
  },
  'mm02-matrices': {
    base: product,
    steps: {
      'matrix-times-vector': matrixVector,
      'score-all-rows': rows,
      'check-inverse': focus(undo,
        'Where should each original basis arrow land after both maps have acted?',
        'What would the product’s columns have to show if every arrow completed an exact round trip?'),
      'no-inverse': undo,
    },
    checkpoint: ({body}) => /restore|incoming/.test(body) ? undo : /survey log/.test(body) ? rows : product,
  },
  'mm03-elimination': {
    base: [
      'Elimination rewrites the same restrictions so fewer unknowns appear together in each equation.',
      'An equation that fixes one quantity also limits all the earlier equations containing it. The right side belongs to the equation too.',
      'Which unknowns still have to be disentangled from one another?',
      'One invoice covers flour, sugar and salt. Another lists precisely the same flour and sugar, with no salt. Why can comparing the totals tell you something useful even while both individual prices remain a mystery?',
      'Which equation can reveal an unknown without your having to guess the others?',
    ],
    steps: {
      'one-elimination-step': rowMove,
      'free-variable-solutions weights-not-determined zero-row-nonzero-rhs': [
        'A pivot pins down one variable in terms of any remaining free ones.',
        'A row with no variables left still makes a claim about its right side. Check that claim before counting freedoms.',
        'Which restrictions can be satisfied together, and what remains adjustable?',
        'A quartermaster knows only the combined weight of two sacks. One can grow heavier if the other grows lighter. Now a second note gives the combined weight again. When would that note make the whole ledger impossible?',
        'If two records repeat the same restriction, do their totals agree and what remains free?',
      ],
    },
  },
  'mm04-span-independence': {
    base: directions,
    steps: {
      'which-set-independent combination-giving-zero': independence,
      'coefficients-of-combination': focus(directions,
        'Which weights could produce both target coordinates at the same time?',
        'How would changing the weight of the first arrow affect what the second must contribute?'),
      'target-in-column-span': focus(directions,
        'What does matching the first two observations require of the third?',
        'How much freedom remains to adjust the last prediction after you have matched the earlier ones?'),
    },
  },
  'mm05-basis-rank': {
    base: rank,
    steps: {
      'coordinates-in-basis': focus(directions,
        'What amounts of the new basis arrows would rebuild the original vector?',
        'Which mixture of the two basis moves reaches the right height and also the right horizontal position?'),
      'rank-one-matrix': focus(rank,
        'How could both columns contribute without letting the output leave the required line?',
        'If an input selected either column alone, where would each of those two outputs have to lie?'),
      'which-is-basis': [
        'A basis lets you reach every vector in the space in exactly one way.',
        'Too few directions leave gaps. An extra direction that duplicates a combination of others allows more than one description.',
        'Which set can reach everywhere without offering a redundant route?',
        'A diver gives her position by movements along a pier, away from it and down into the water. Another diver reports three bearings all along the surface. What position would be hard for the second diver to describe?',
        'Could the same destination have two different descriptions using these arrows?',
      ],
    },
    checkpoint: ({body}) => /new rank/.test(body) ? rank : nullity,
  },
  'mm06-linear-maps': {
    base: kernel,
    steps: {
      'kernel-dimension': nullity,
      'invisible-direction': focus(kernel,
        'What would offset the change in the last input for both outputs simultaneously?',
        'If one output stopped changing, how could you tell whether the other still detected the movement?'),
      'image-from-basis-images shift-not-linear': [
        'A linear map respects both the scaling and the addition of arrows.',
        'The same weights that build an input from basis arrows must also build its output from their images, even at zero.',
        'Would applying the map before combining the arrows give the same result?',
        'Two lamps cast coloured patches on a wall. A model predicts their combined light from their separate contributions. If a glowing wall adds light even with both switches off, what goes wrong when you combine the separate readings?',
        'If you combined the separate images, would each contribution appear the right number of times?',
      ],
      'change-of-basis-matrix': [
        'A change of basis renames coordinates while the underlying arrows stay put.',
        'A matrix expects its inputs in a particular frame and reports its outputs in a frame too. Both conventions matter.',
        'In which frame should the finished map read and report coordinates?',
        'A navigator speaks in bearings from north. Her crew gives orders relative to the bow. To use her chart for a manoeuvre, which descriptions need translation on the way in and on the way back?',
        'Which coordinates would an observer in the new frame use to describe each transformed basis arrow?',
      ],
    },
    checkpoint: ({body}) => /second output/.test(body) ? matrixVector : kernel,
  },
  'mm07-norms-inner-products': {
    base: grid,
    steps: {
      'dot-product-compute': dot,
      'euclidean-distance-3d': [
        'Euclidean distance is the straight length of the displacement between two points.',
        'The origin can move without changing the gap. A vertical difference contributes to that gap along with both horizontal changes.',
        'What arrow would take you from the first point to the second?',
        'A diver swims beneath a boat anchored away from shore. A map gives the horizontal distance to a buoy, yet the buoy floats on the surface. What else affects the length of a taut rope reaching it?',
        'Which changes in position affect the straight-line gap even though they disappear on a flat map?',
      ],
      'length-under-inner-product': ruler,
      'which-matrix-inner-product': focus(ruler,
        'Could a real movement register a zero or negative squared length on this ruler?',
        'Would every direction still register a positive length if the movement followed just one axis?'),
    },
    checkpoint: ({body}) => /inner product|positive for every/.test(body) ? ruler : grid,
  },
  'mm08-angles-orthogonality': {
    base: perpendicular,
    steps: {
      'cosine-step-by-step': cosine,
      'cosine-similarity-documents': focus(cosine,
        'Which pair has the most similar proportions, regardless of document length?',
        'If you repeated every word in just one document, which parts of the comparison would change?'),
      'cauchy-schwarz-equality': opposite,
      'independent-versus-orthogonal': rightAngle,
    },
    checkpoint: ({body}) => /smallest possible/.test(body) ? opposite : /stand moves/.test(body) ? rightAngle
      : /chart index/.test(body) ? cosine : perpendicular,
  },
  'mm09-projections': {
    base: [
      'The closest point on a line leaves a gap perpendicular to the line.',
      'Any leftover movement along the line could bring the two points closer. The coefficient measures multiples of the chosen direction.',
      'Which point on the line leaves no further useful movement along it?',
      'A swimmer wants the shortest route to a long straight pier. If the route slants along the pier, the swimmer could land a little earlier. What angle would make that improvement impossible?',
      'Would a small shift along the line bring the point closer, or have you reached the shortest gap?',
    ],
    steps: {
      'gram-schmidt-second-vector projection-nonorthogonal-basis': [
        'A perpendicular remainder contains none of the motion already explained by the chosen span.',
        'When basis arrows overlap in direction, changing the amount of one can alter the apparent contribution along the other.',
        'Which directions must have zero overlap with the remainder?',
        'A sound engineer separates a duet. Each microphone picks up a little of the other singer. Why might treating either recording as a pure solo leave a trace of that voice in the remaining sound?',
        'Could part of your remainder still be explained by another direction in the chosen span?',
      ],
    },
  },
  'mm10-rotations': {
    base: [
      'A rigid turn carries each coordinate axis with it and preserves angles and lengths.',
      'The columns show where the original unit axes land. Their lengths and mutual angle reveal any stretching or skewing.',
      'Where could the axes point while keeping their original relationship?',
      'Mark two rays on a glass disc and turn the whole disc over a fixed grid. Their horizontal shadows change. Which measurements could you still make correctly using the marks on the glass alone?',
      'What would happen to two perpendicular unit arrows attached to the original grid?',
    ],
    steps: {
      'coordinates-by-dot-products': [
        'An orthonormal frame measures signed distance along each of its perpendicular unit axes.',
        'The dot product with a unit arrow measures the shadow along it. A negative shadow falls behind the origin.',
        'How much of the original arrow points along each new axis?',
        'Paint a cross on a rotating dock. A crate stays fixed on shore. As the dock turns, one arm of the cross points away from the crate. What sign should its reading carry?',
        'Which way would the arrow’s shadow fall on each of the new axes?',
      ],
      'dot-product-after-orthogonal distances-after-re-expressing-data': [
        'The dot product reflects two lengths and the angle between the arrows.',
        'An orthogonal change keeps a rigid grid intact. Changing the unit on one axis can stretch distances in that direction.',
        'Which ingredients of your measurement could this change of coordinates affect?',
        'Turn a square fishing net on the beach. Then stretch it lengthwise. In which experiment could a crab still judge the distance between two knots from a drawing of the original net?',
        'If the original grid were painted on glass, could this transformation move the marks without stretching the glass?',
      ],
    },
  },
  'mm11-determinant-trace': {
    base: detTrace,
    steps: {
      'singular-parameter large-entries-zero-determinant': collapse,
      'build-negative-determinant': orientation,
      'determinant-rules volume-under-triangular-map': volume,
    },
    checkpoint: ({body}) => /seal/.test(body) ? orientation : /two stamps/i.test(body) ? volume
      : /square of wax/.test(body) ? collapse : detTrace,
  },
  'mm12-eigenvectors': {
    base: eigenline,
    steps: {
      'complete-polynomial': focus(roots,
        'Which feature of the matrix determines the product of those roots?',
        'If you factored the characteristic polynomial, which combination of the two roots would produce the constant term?'),
      'larger-eigenvalue': roots,
      'repeated-multiplication': powers,
    },
    checkpoint: ({body}) => /two applications|every turn/.test(body) ? powers
      : /larger eigenvalue|smaller eigenvalue/.test(body) ? roots : eigenline,
  },
  'mm13-cholesky-diagonalisation': {
    base: cholesky,
    steps: {
      'power-through-eigenvectors': powers,
      'which-not-diagonalisable perpendicular-eigen-lines': [
        'An eigenbasis describes the whole map as separate stretches along independent directions.',
        'Repeated eigenvalues can hide a shortage of eigenvectors. For a real symmetric matrix, distinct eigenvalues have perpendicular eigenlines.',
        'What independent directions can this map stretch without turning them aside?',
        'A weaver stretches cloth along two perpendicular threads. Viewed from a slanted desk the stretches can mix horizontal and vertical coordinates. Which directions would still be recognisable if you followed the threads themselves?',
        'Which lines would retain their direction, and could they describe every point in the plane?',
      ],
      'solve-with-cholesky': [
        'A triangular factor splits the system into two linked sets of simpler equations.',
        'Each set has an end where only one unknown appears. Transposing the factor changes which end that is.',
        'Which intermediate vector would connect the two factors to the known result?',
        'A letter passes through two translators. The text between them belongs to neither the original nor the final language. If you have only the finished letter, whose dictionary would help recover that intermediate text?',
        'Which intermediate reading would the second triangular map have to receive to produce the known result?',
      ],
      'which-has-cholesky': [
        'A real triangular factor with positive diagonal produces a symmetric, positive definite Cholesky product.',
        'Its quadratic form measures a squared length after an invertible change. A nonzero direction with no length would contradict that picture.',
        'Which candidate treats every nonzero displacement as having positive squared length?',
        'A pair of independent rulers records motion along a tilted frame. Some motion could disappear from either ruler alone. What would it imply if both rulers registered nothing during the same nonzero move?',
        'Could any nonzero input give a zero or negative squared length under the proposed matrix?',
      ],
    },
    checkpoint: ({body}) => /determinant/.test(body) ? volume : cholesky,
  },
  'mm14-svd': {
    base: [
      'Singular values measure stretches of length along perpendicular input directions, so they cannot be negative.',
      'The transpose product measures squared stretches. A reflection can reverse a direction while leaving its length exactly as before.',
      'Which quantities describe actual lengths and which describe squared lengths or signed factors?',
      'Pass a circular hoop through a lens. It comes out as an ellipse with a reversed inscription. Measuring the long and short radii reveals the extreme stretches. What information about the reversal would these measurements miss?',
      'What lengths would you see if this map stretched a unit circle, even if it flipped the image?',
    ],
    steps: {
      'shear-stretches': [
        'A singular value can measure the stretch of an arrow that also turns.',
        'Eigenvalues track only directions that stay on their lines. Sliding one axis sideways can greatly lengthen other arrows.',
        'What happens to the length of an arrow across the shear?',
        'Slide the top of a deck of cards sideways, keeping the base fixed. The upright edge slants and grows longer even though horizontal lines keep their lengths. Which measurements would reveal the new slant?',
        'Could a direction that turns become much longer while the eigenlines keep their original scale?',
      ],
      'singular-vector-signs': [
        'A singular vector pair connects an input direction to its corresponding output direction.',
        'The rank-one piece uses both vectors together. A sign change on one side has to be judged alongside the other side.',
        'Do the reported pairs describe the same action on an input arrow?',
        'Two observers choose opposite ends of a road as their positive direction. Both also reverse their destination scales. If one traveller follows their complete instructions, will the change of convention alter the destination?',
        'What would happen to the reconstructed piece if both reference arrows pointed the other way?',
      ],
    },
  },
  'mm15-low-rank': {
    base: [
      'A rank-one piece describes a whole table with one row pattern and one column pattern.',
      'Every row is a scaled copy of a shared pattern. In a singular component the strength of the piece is stored separately.',
      'Which information can a whole piece share across rows and columns?',
      'A market posts one price per fruit and one quantity per basket size. Every basket holds a single kind of fruit. How could a clerk reconstruct the entire cost table from the two short lists?',
      'Which row and column information could rebuild a single entry without storing the whole table?',
    ],
    steps: {
      'error-from-singular-values best-rank-one-not-cropping denoise-sales-table': [
        'Singular components are ordered by strength. Spectral error measures the largest stretch left unexplained.',
        'Keeping a component can preserve a pattern across the entire table. A weak component may represent noise or a real small effect.',
        'Which pattern survives the approximation, and what is the strongest one lost?',
        'A harbour recording contains a deep bell, a whistle and faint crackling. Removing a sound throughout the recording differs from cutting off the last minute. What would you listen for to judge the strongest remaining error?',
        'What would still be visible across the entire table if you kept only the strongest patterns?',
      ],
      'decomposition-family': [
        'Right singular vectors describe directions among the input coordinates of a rectangular map.',
        'A transpose product acts in one of two spaces. The order determines whether its vectors have one entry per row or per column.',
        'Which product accepts and returns vectors of the required length?',
        'A catalogue gives each ship a list of cargo types. You can compare ships by their cargo or cargo types by the ships carrying them. Which comparison has one position for every cargo type?',
        'Are you comparing the observations to one another or looking for directions among their features?',
      ],
    },
    checkpoint: squaredError,
  },
  'mm16-derivatives-taylor': {
    base: tangent,
    steps: {
      'chain-rule-cube': chain,
      'taylor-reciprocal taylor-far-away': [
        'A quadratic Taylor model matches the value, slope and curvature at its centre.',
        'Those agreements are local. A bend contributes through squared displacement, while changes in curvature farther away can escape the model.',
        'Which features are known at the centre, and how far are you extending them?',
        'A carpenter copies the bend of a rail at one joint using a short curved strip. It fits at the joint. What could happen farther along if the original rail gradually changes how sharply it bends?',
        'Which bends does the approximation know about, and which might it miss farther from its centre?',
      ],
    },
    checkpoint: ({body}) => /tangent slope/.test(body) ? tangentSlope : tangent,
  },
  'mm17-gradients': {
    base: slopeDirection,
    steps: {
      'partial-x gradient-at-point': partial,
      'flat-direction': focus(slopeDirection,
        'Which movement could balance a rise in one coordinate with a fall in the other?',
        'Where could you walk across the slope while keeping the same height for an instant?'),
      'loss-fastest-decrease': focus(slopeDirection,
        'Which movement of the same length would produce the strongest immediate decrease?',
        'If you could turn a single short step in any direction, where would the predicted loss be lowest?'),
    },
    checkpoint: ({body}) => /x component/.test(body) ? partial : slopeDirection,
  },
  'mm18-jacobians': {
    base: jacobian,
    steps: {
      'jacobian-shape-3-to-2': [
        'The Jacobian turns a small input displacement into a predicted output displacement.',
        'Think of both displacements as column vectors. A matrix product has to accept the first one and produce the second.',
        'Which proposed shape can carry that change all the way through?',
        'A ledger converts quantities of cargo into charges in several currencies. The incoming list has one entry per cargo type. The outgoing list has one entry per currency. What dictates the dimensions of the conversion table?',
        'How many entries must the matrix accept in one movement, and how many must it report?',
      ],
      'chain-product': product,
      'jacobian-area-factor': area,
      'quadratic-form-gradient': [
        'A quadratic form uses the parameter vector twice, once on either side of the matrix.',
        'Changing one weight affects both appearances. A symmetric matrix makes the two contributions match, including interactions between different weights.',
        'Where does each weight influence the expression as that weight changes?',
        'Imagine a square mosaic whose tile areas depend on both row heights and column widths. The same list sets both sizes. If one entry changes, which strip of tiles changes besides the obvious row?',
        'If you traced the change in one weight through just one side of the expression, what would you overlook?',
      ],
    },
    checkpoint: ({body}) => /area multiplier/.test(body) ? area : partial,
  },
  'mm19-backpropagation': {
    base: [
      'A forward value tells what happened. A reverse derivative tells how strongly the loss responds.',
      'A local slope can depend on values computed elsewhere. A sensitivity depends on how that local effect reaches the final loss.',
      'Which information must already be known for the quantity you need?',
      'A miller logs the speed of every wheel. Later she asks how a small change in one wheel would affect the flour output. What does the speed log supply, and what remains to be traced through the gears?',
      'Which quantities describe the original run, and which tell you how changing it would affect the loss?',
    ],
    steps: {
      'fan-out-sum': fan,
      'forward-vs-reverse-passes': [
        'A differentiation pass follows one chosen input direction or one chosen output sensitivity.',
        'Following one input reaches every output it affects. Following a single output backwards reaches every input that contributes to it.',
        'Which dimension of the derivative table does one pass cover?',
        'A harbour clerk can trace one vessel to all its ports or one port to all visiting vessels. If the fleet grows while the port list stays fixed, which way of compiling a full register becomes more expensive?',
        'If you traced one output back to every input, which part of the full table would that cover?',
      ],
    },
    checkpoint: fan,
  },
  'mm20-hessians': {
    base: curvature,
    steps: {
      'hessian-entries': [
        'Each Hessian entry measures how one first derivative changes as a coordinate varies.',
        'Mixed entries track interactions between coordinates. For the smooth function here, reversing the differentiation order gives a useful consistency check.',
        'Which slope are you watching, and which variable can change that slope?',
        'Imagine a hill whose eastward incline gets steeper as you walk north. Two eastward slope readings taken on different paths reveal that interaction. How could a pair of northward readings reveal it too?',
        'How would two slope readings taken a short distance apart reveal the curvature you need?',
      ],
      'quadratic-approximation-value stopped-at-saddle': quadratic,
    },
    checkpoint: ({body}) => /change in loss/.test(body) ? quadratic : /trace/.test(body) ? trace : curvature,
  },
  'mm21-multivariate-gaussian': {
    base: [
      'Conditioning a Gaussian pair shifts the forecast and removes uncertainty explained by the observed value.',
      'The shift follows the observed departure from its usual level. The remaining variance depends on the strength of the link.',
      'What part of the second reading is predictable from the first?',
      'Two weather vanes share the harbour wind but feel different gusts from nearby alleys. A reading on one vane helps predict the other. What would still make a perfect prediction impossible?',
      'What variation remains in the second reading once the shared influence has been partly revealed?',
    ],
    steps: {
      'sum-and-difference': covariance,
      'ellipse-axis-ratio': [
        'The principal axes of a Gaussian ellipse follow the eigenvectors of its covariance matrix.',
        'An eigenvalue measures variance along its axis. A drawn length is measured in the original units of the observations.',
        'What converts the spread in squared units into a visible axis length?',
        'A cartographer draws a band one standard deviation wide around a route. A second chart reports the variance of deviations instead. Why would comparing the two numbers directly mix different units?',
        'If you drew a typical deviation in each principal direction, how would their lengths compare?',
      ],
      'zero-covariance-independence': [
        'Covariance tracks linear co-movement. Other kinds of dependence can escape that measurement.',
        'Joint Gaussianity imposes extra structure on the whole cloud. A curved pattern needs separate scrutiny even when its linear trend vanishes.',
        'What assumptions about the pair are justified in each case?',
        'Record a pendulum’s signed displacement and its height. Left and right swings can balance in a linear trend. If you knew it was far to either side, what would that still tell you about height?',
        'Could knowing one reading still restrict the other even with no straight-line trend?',
      ],
    },
    checkpoint: covariance,
  },
  'mm22-conjugacy-change-of-variables': {
    base: [
      'A Beta model keeps separate weights for successes and failures as evidence accumulates.',
      'Earlier evidence remains in the current shapes. A mean chance describes one kind of outcome relative to the combined weight.',
      'Which outcome are you forecasting, and what evidence counts on each side?',
      'A harbour tally begins with marks from earlier watches. Every new vessel is marked as arriving on time or late. If a second watch takes over, what must stay on the board for the tally to reflect the whole season?',
      'Which marks would belong on each side of a tally that included both the prior and the observations?',
    ],
    steps: {
      'density-change-of-units density-above-one flat-prior-log-scale': [
        'A density measures probability per unit of the scale used to describe an observation.',
        'Stretching an interval spreads its probability over more units. On a curved scale the amount of stretching depends on the location.',
        'What happens to the width of the same small interval on the other scale?',
        'Ink covers a narrow strip of rubber. Stretch one end more than the other. The amount of ink between any two original marks remains the same. Where would you now see the deepest colour per finger width?',
        'If the interval stretched while its probability stayed fixed, what would happen to the density inside it?',
      ],
    },
  },
  'mm23-gradient-descent': {
    base: descent,
    steps: {
      'stability-limit loss-going-up': stability,
      'momentum-under-30': [
        'Momentum carries part of the previous movement into the next downhill step.',
        'Steady progress in one direction can build speed. Too much carry can keep the search swinging past the bottom.',
        'Is the limiting problem slow travel along the valley or swinging across it?',
        'A rower keeps gliding after each stroke. On a straight channel the glide helps. Near a narrow berth it can carry the boat straight past the landing. Which part of the journey would benefit from less carry?',
        'Where would carrying speed from earlier steps help, and where might it spoil the next turn?',
      ],
      'sgd-mean': [
        'A stochastic step responds to the selected observation’s loss at the current estimate.',
        'Two observations can pull in opposite directions. A single pull may look quite unlike the average over the full sample.',
        'Which way would this observation alone pull the estimate, and how strongly?',
        'A crowd pulls a marker towards a meeting place. Each person tugs towards home. The whole crowd could hold the marker still even while each individual tug would move it. Which motion does one sampled tug represent?',
        'If only the selected case had a vote, how far would it pull the estimate from here?',
      ],
    },
    checkpoint: ({body}) => /reverse the sign/.test(body) ? stability : descent,
  },
  'mm24-lagrange': {
    base: constrained,
    steps: {
      'price-estimate': price,
      'gradient-not-zero': focus(constrained,
        'What must a proposed point satisfy before its objective value matters?',
        'How would you check whether the best point in open space is even available on this path?'),
      'quadratic-on-unit-circle': [
        'Fixing the vector’s length makes the quadratic form a comparison between directions.',
        'At a stationary direction the symmetric map stretches the vector along its own line. Different such lines can yield different values.',
        'Which available eigenvalue describes the greatest value on the unit circle?',
        'A circular hoop passes through a stretching frame. Every radius began equally long. If the frame has two perpendicular stretch directions, which radii should you compare to understand the greatest possible change?',
        'How would the quadratic value compare along the different eigenlines if all your arrows had unit length?',
      ],
    },
    checkpoint: ({body}) => /how fast/.test(body) ? price : constrained,
  },
  'mm25-convexity': {
    base: [
      'For a convex curve, a straight chord stays at or above the curve between its endpoints.',
      'Increasing slopes make an upward bend. A flat stretch can satisfy the chord test while allowing several positions at the same height.',
      'What happens between the endpoints, especially where the slope changes?',
      'Tie a taut string between two points on a ramp. It bridges a hollow but cuts through a hump. What would you see over a straight stretch, and how does that affect a strict comparison?',
      'Where could a taut string between two points touch the curve, bridge it or pass underneath it?',
    ],
    steps: {
      'convex-set-or-function': [
        'Convexity of a region concerns journeys between points that already belong to it.',
        'A tiny missing patch matters whenever a straight route between two allowed points would cross it. Curved boundaries alone tell little.',
        'Could a straight journey between two permitted points leave this region?',
        'A boat may sail anywhere in a round lake. Now mark a small forbidden island in the middle. Do all straight routes between allowed moorings remain possible? What changed about the boundary?',
        'Could you find two allowed endpoints with a forbidden point somewhere along the direct route?',
      ],
      'two-minima-start least-squares-vs-network': [
        'Descent follows local slopes, so separate valleys can attract runs from different starting points.',
        'Convexity changes what a local minimum guarantees. A flat floor can still give several positions with the same best value.',
        'Could the landscape trap different starts at different final heights?',
        'Drop rain on opposite sides of a ridge. The drops find different pools without ever climbing. What feature of a single smooth bowl would prevent one drop from settling above the other?',
        'If both runs stopped rolling downhill, what would guarantee that neither missed a deeper valley?',
      ],
      'convex-step-size': stability,
      'lp-lower-bound': bound,
    },
  },
  'mm26-mle-map': {
    base: peak,
    steps: {
      'bernoulli-mle': bernoulliEstimate,
      'likelihood-not-distribution': [
        'A probability density has a specified quantity that varies while other information stays fixed.',
        'Likelihood compares explanations of a fixed record. Turning a comparison into probabilities for those explanations requires thinking about the starting assumptions.',
        'Which quantity was random in the model that produced this curve?',
        'Several captains predict whether fog will reach shore. Once it arrives you can compare how likely each captain thought it was. Do those forecasts alone tell you the probability that a particular captain is the most reliable?',
        'Which quantity would you need a distribution over to justify interpreting that area as a probability?',
      ],
      'gaussian-mle-steps ml-variance training-risk': [
        'Mean squared error describes the average squared distance of observations from a chosen prediction.',
        'For a fitted Gaussian the centre itself comes from the data. A specified prediction may sit elsewhere. The reference point matters.',
        'Which centre is being assessed, and how much does each observation miss by?',
        'An archer measures spread around the middle of a cluster. A judge measures misses from the target. Both square distances. How could a tight group still receive a poor score from the judge?',
        'If the prediction moved away from the observations’ centre, which squared misses would grow most?',
      ],
      'map-mean': [
        'A Gaussian prior acts like an extra pull towards its own centre.',
        'A precise observation pulls harder than a noisy one. Repeated observations can collectively outweigh a prior of similar individual strength.',
        'At what estimate would the pull from the data balance the prior?',
        'Stretch cords from a floating buoy to several posts. Stiffer cords pull harder at the same displacement. Where would the buoy settle if many cords pulled from one side and a single cord from the other?',
        'How would the balance point move if the observations became more precise while the prior stayed fixed?',
      ],
    },
    checkpoint: ({body}) => /maximum likelihood/.test(body) ? bernoulliEstimate : peak,
  },
  'mm27-least-squares-projection': {
    base: projection,
    steps: {
      'form-normal-equations solve-normal-equations': [
        'Normal equations compare each design column’s overlap with the predictions and with the observations.',
        'A fitted column can affect more than one comparison. Cross-products measure how much two columns overlap across the same observations.',
        'Which columns and readings are being compared in this particular equation?',
        'Two lamps illuminate a row of desks. Each leaves a different pattern of light. If the patterns overlap, adjusting one lamp affects how much light the other must supply. What would reveal that overlap?',
        'How would changing one coefficient affect the comparison along a different design column?',
      ],
      'polynomial-still-linear': [
        'The design columns hold known features. The unknown weights determine how those columns combine.',
        'A curved feature can be calculated before fitting. A curve whose shape depends on an unknown parameter deserves closer inspection.',
        'Where do the unknowns appear when you write the proposed prediction?',
        'A painter mixes two ready-made pigments to match a colour. Either pigment might have been difficult to make. Does that complexity affect how the final colour depends on the amounts poured?',
        'Could you prepare every feature column before knowing any of the coefficients you need to fit?',
      ],
    },
    checkpoint: ({body}) => /residual|predict at/.test(body) ? fit : projection,
  },
  'mm28-pca': {
    base: axis,
    steps: {
      'largest-variance': focus(axis,
        'How does the direction of greatest spread appear in the covariance matrix?',
        'If you rotated a unit arrow through the cloud, which eigenvalue limits its widest projected spread?'),
      'score-and-reconstruction component-sign': [
        'A component score is a signed distance along a chosen unit direction.',
        'A reconstruction uses both the score and its reference arrow. Either one alone can be misleading about the point’s location.',
        'Where does the signed distance actually place the point along the line?',
        'Two surveyors mark a post on a straight road. One measures east from the bridge and the other measures west from it. What must happen to the recorded distance if they agree on the very same post?',
        'If you marked the same position from the opposite direction, what would happen to its score?',
      ],
      'pc1-versus-regression': [
        'Regression predicts a designated output. Principal components describe variation across all the coordinates.',
        'The same cloud admits several plausible lines. An error measured vertically can differ considerably from the shortest distance to the line.',
        'Which direction of error does each proposed line try to reduce?',
        'One artist fits a straight fence along a row of trees. Another predicts each tree’s height from its position east. Why might the artists measure their misses in different directions?',
        'Which line would you prefer if the two instruments traded roles and neither was privileged?',
      ],
    },
  },
  'mm29-pca-practice': {
    base: axis,
    steps: {
      'variance-from-singular-value': scale,
      'units-decision variance-is-not-importance': [
        'PCA rewards numerical spread. The value of that spread depends on the question being asked.',
        'A change of units can make one feature dominate. A small variation can still carry information about an important distinction.',
        'What relevant differences could disappear if you kept only the widest direction?',
        'A chart records the distance ships travel and a small difference in their flag colours. Distance varies enormously. Which measurement might tell you more about the fleet a ship belongs to, and would measuring travel in inches help?',
        'Would changing the measurement units change the distinction you care about, or just its apparent size?',
      ],
      'wide-gram': [
        'A Gram eigenvector gives a direction among observations. A feature direction lives in a different space.',
        'The data matrix links those spaces. Moving between them can change the length of a vector that began with unit length.',
        'Which candidate has both the right number of coordinates and unit length?',
        'A choir score lists notes for every singer. A blend of singers can produce a pattern over notes. Why might the blend have a convenient length on the singer list yet need rescaling on the note list?',
        'How would a blend of observations become a direction with one coordinate for each feature?',
      ],
    },
    checkpoint: scale,
  },
  'mm30-mixtures': {
    base: responsibility,
    steps: {
      'soft-count': soft,
      'wide-component-claims-tails': [
        'A broad component spreads its probability farther from its centre than a narrow one.',
        'Distance to the nearest centre can mislead. The width determines how quickly density falls as a point moves into a tail.',
        'Where does a reading become unusual for one source yet remain plausible for the other?',
        'A careful archer clusters arrows tightly. Another scatters them across the target. A distant arrow lies slightly nearer the careful archer’s aim. What else would you need to judge who probably fired it?',
        'Which source would find this observation less surprising when distance is judged in units of its own spread?',
      ],
    },
  },
  'mm31-em': {
    base: soft,
    steps: {
      'e-step-by-hand': responsibility,
      'log-likelihood-fell': [
        'Exact EM optimises a lower bound that begins at the current log-likelihood.',
        'Keeping the old parameters is always an option. The new choice must do at least as well on that bound.',
        'Where could the next log-likelihood lie relative to that bound?',
        'A lifting platform rests against the underside of a crate. The platform rises or stays put, and the crate cannot pass through it. Even without measuring the crate’s top, what can you infer about its height?',
        'How could the next log-likelihood compare with the old one if the bound stayed level or rose?',
      ],
      'collapsing-component': [
        'A very narrow Gaussian can place enormous density around a single observation.',
        'Shrinking a component around a point changes its peak. A higher numerical score alone cannot certify a useful fit.',
        'What do the likelihood trend and the fitted component widths actually establish?',
        'A tailor receives points for tight fits. A coat fitted perfectly to one mannequin can earn a splendid score and suit almost nobody else. What would you inspect alongside the score to judge the whole collection?',
        'Could one observation account for the rise in likelihood while the fit elsewhere barely changes?',
      ],
      'symmetric-start': [
        'EM uses each component’s present parameters to judge its share of every observation.',
        'The update treats components by the same rules. Any difference arising in a later round needs a source of asymmetry.',
        'What evidence could distinguish the components during the first round?',
        'Two clerks have identical ledgers and follow the same rule for splitting every parcel. Each uses the resulting weights to revise tomorrow’s ledger. What could make their records diverge if no outside event intervened?',
        'If the two components split every observation equally, what could make their next estimates differ?',
      ],
      'kmeans-step': [
        'K-means gives each point a single owner according to the current centres.',
        'The updated centre balances its assigned points. A point close to a boundary can influence only the centre it joined this round.',
        'Which points belong together under the old locations, and where would they balance?',
        'Two carts collect crates along a road. Each crate goes to the nearer cart. The carts then move to balance the locations of their own loads. Why do the original parking places still matter after the move?',
        'Which observations would still pull on this centre if the other centre took its full share?',
      ],
    },
  },
  'mm32-svm-margin': {
    base: margin,
    steps: {
      'only-support-vectors-matter one-feature-svm': [
        'The widest separating corridor depends on the examples that restrict its edges.',
        'A distant point may leave room unchanged. A close point can make the old corridor impossible or force its centre to shift.',
        'Which examples limit the space available on either side of the boundary?',
        'Two rows of rocks bound a narrow shipping lane. Move a rock far up the beach and the lane may stay put. Where could a newly discovered rock force the pilot to redraw the channel?',
        'Where would the nearest examples leave the greatest room on both sides of the boundary?',
      ],
      'c-is-price-of-slack': slack,
      'hinge-loss': hinge,
    },
    checkpoint: ({body}) => /What is the score/.test(body) ? normalScore : margin,
  },
  'mm33-svm-kernels': {
    base: similarity,
    steps: {
      'what-a-kernel-is': [
        'A classifier can use a comparison between two observations to judge a new point.',
        'A similarity score is one number for a pair. A list of coordinates for a single point is a different object.',
        'What information goes into the kernel here, and what comes back?',
        'A librarian seals all the book catalogues but agrees to report how closely any two books match. Could you rank titles by resemblance to a favourite without ever seeing the individual descriptions?',
        'When the classifier asks how closely two examples match, what form must the reply take?',
      ],
      'w-from-multipliers kernel-decision': [
        'Each training case influences the decision according to its multiplier and the side its label supports.',
        'Similarity measures how strongly a case speaks here. Cases with different labels can pull the final score in opposite directions.',
        'Which contributions reinforce each other, and which reduce the total?',
        'A council weights votes by expertise. Some members favour a proposal and others oppose it. Even a unanimous group of observers with no voting weight cannot move the result. Which voices would you hear in the final tally?',
        'Which cases have a strong enough voice to affect the decision, and whose side do they support?',
      ],
      'rbf-value rbf-width': [
        'An RBF kernel judges distance relative to a width that sets the range of influence.',
        'A very local fit may follow isolated examples closely. A broad fit can blur useful distinctions between nearby groups.',
        'How large is a meaningful separation compared with the width being used?',
        'Each lighthouse illuminates a patch of sea. Narrow beams leave dark gaps between known markers. Very broad beams overlap so much that channels look alike. Where should a pilot test the chart to judge a useful beam width?',
        'At the distance between these observations, how much influence would one still have on the other?',
      ],
    },
  },
  'mm34-affine-spaces': {
    base: translation,
    steps: {
      'affine-translate-target': focus(translation,
        'What displacement remains between the transformed point and the target before the shift?',
        'Which offset would move the image onto its mark while keeping all the transformed points equally spaced?'),
      'affine-dim-support affine-dim-rank affine-empty': [
        'An affine solution set starts at one valid point and follows every direction that preserves the equations.',
        'Dependent rows may repeat a condition or contradict it. Only consistent equations leave a space whose freedoms can be counted.',
        'Which restrictions are genuinely independent, and can all their demands hold together?',
        'A harbour map marks all positions equally far from two piers. Another rule fixes the distance north. If a third rule repeats a bearing but changes its offset, how might that affect the allowed moorings?',
        'Could you find one common starting point, and if so which movements would preserve every requirement?',
      ],
      'affine-quarter-point': [
        'An affine map preserves fractions along a segment even when it moves both endpoints.',
        'A common translation changes the starting position. The displacement between the images still follows the linear part alone.',
        'Which image marks the start, and how much of the new displacement belongs to you?',
        'A knot sits partway from one end of a rope. Shift the rope across the deck and stretch it uniformly. Which changes, the knot’s distance from the wall or its fraction of the rope?',
        'What fraction of the journey between the two images should the transformed point have completed?',
      ],
    },
  },
  'mm35-complements-function-spaces': {
    base: [
      'The orthogonal complement contains every direction perpendicular to the entire original space.',
      'Each independent basis vector imposes one perpendicularity condition. A direction perpendicular to the basis is perpendicular to every combination it spans.',
      'Which independent restrictions must a direction satisfy to lie in the complement?',
      'A plank lies flat on the floor. An arrow perpendicular to its long edge might still run across its surface. What further check would show the arrow points directly away from the floor?',
      'How much independent freedom remains after requiring perpendicularity to every direction in the given span?',
    ],
    steps: {
      'distance-to-plane': normalDistance,
      'sin-cos-orthogonal sin-orthogonal-family': [
        'The inner product of two functions measures the signed area under their product.',
        'Positive and negative contributions can balance across a whole interval even when neither curve stays near zero.',
        'How do the contributions from different parts of this interval compare?',
        'A harbour log records tide and wind with signs for direction. When both reverse, their product keeps its sign. When only one reverses, the sign changes. Which pattern could balance an earlier contribution?',
        'Which stretches of the product curve could balance the signed area from an earlier stretch?',
      ],
      'coefficient-x-sin2x fourier-terms': [
        'Each perpendicular wave accounts for a separate part of the original function.',
        'A projection coefficient measures copies of the wave after allowing for its squared length. The remaining error measures what still lies outside.',
        'How much overlap belongs to the chosen waves, and how much remains unexplained?',
        'A tuning fork picks out one tone in a chord. Doubling the strength of the reference fork changes the number of copies needed to match a tone. Does it change which other notes remain unheard?',
        'How much of the original function could the selected waves reproduce without borrowing from other frequencies?',
      ],
    },
    checkpoint: normalDistance,
  },
  'mm36-matrix-gradients': {
    base: [
      'Each adjustable matrix entry has its own effect on the loss through the output it influences.',
      'An entry in one row changes that row’s output in proportion to its input feature. Different observations can contribute different amounts.',
      'Which input feature and output error can this particular weight connect?',
      'A mixing board has a separate knob for each instrument feeding each speaker. Turn one knob. Which speaker changes, and why does the loudness of that particular instrument affect how much difference the turn makes?',
      'If this weight were the only one moving, which input would determine the effect on its output?',
    ],
    steps: {
      'count-nonzero': [
        'A matrix entry can affect only outputs whose calculation actually uses that entry.',
        'The full derivative array allows a place for every possible pairing of output and weight, even for pairs with no connection.',
        'Which output readings could change if one particular matrix entry moved?',
        'A sound desk sends several instruments to several rooms. Each knob controls one instrument in one room. If you tested the effect of every knob on every room, which tests would produce silence?',
        'Which pairings of weight and output describe a working connection, and which are just empty places in the array?',
      ],
      'gradient-shape batch-gradient': [
        'A scalar loss assigns one sensitivity to each adjustable weight, even for a whole batch.',
        'Examples supply contributions to the same set of weights. The batch dimension describes repeated evidence for each adjustment.',
        'Which dimensions identify weights, and which identify repeated observations?',
        'A piano tuner listens to the same keyboard in several songs. Each performance gives evidence about individual strings. Does adding another song create another row of strings that needs tuning?',
        'If you added another observation, would you need another weight or another contribution to an existing weight?',
      ],
      'finite-difference-step': [
        'A finite difference estimates a local slope by comparing nearby function values.',
        'Wide spacing includes more curvature. Extremely close values can lose their small difference when the machine rounds them.',
        'Which source of error is most likely to dominate at either extreme?',
        'Measure the pitch of a winding path with a ruler marked only in centimetres. A long ruler spans several bends. A tiny ruler barely registers any rise. Where would you expect a useful compromise?',
        'At which spacing can the machine still distinguish the readings while the slope stays nearly local?',
      ],
    },
    checkpoint: [
      'Every squared weight contributes to the loss through its own local slope.',
      'Equal entries give equal slopes here, yet each entry remains independently adjustable. The number of positions still matters.',
      'How does the response of one weight relate to the whole gradient?',
      'Each spring in a screen stores energy according to its own stretch. All are stretched equally. If every spring lengthens a little, why does the size of the screen affect the total change?',
      'If every position had the same local slope, how would the size of the array affect your answer?',
    ],
  },
  'mm37-graphical-models': {
    base: joint,
    steps: {
      'invert-posterior simulate-posterior': conditional,
      'ancestral-order read-independence': [
        'A node’s conditional table uses its immediate parents to describe its distribution.',
        'Earlier events can still matter through those parents. Seeing a downstream result can also change what you infer about its causes.',
        'Which information does this node require once its parents are known?',
        'A pilot chooses a berth from the tide and the wind. A clerk assigns a porter by berth alone. If you already knew the berth, what more would the clerk need from the weather report?',
        'What does the graph require the model to know before it can generate this observation?',
      ],
      'plate-correlation': focus(shared,
        'Which source of spread do the two readings share before the centre is known?',
        'How much of one reading’s total variation could another reading from the same hidden centre share?'),
    },
    checkpoint: ({body}) => /given a halo/i.test(body) ? conditional : joint,
  },
  'mm38-bayesian-linear-regression': {
    base: prediction,
    steps: {
      'posterior-variance ridge-lambda flat-prior-limit': [
        'Precision measures how tightly a belief is concentrated. A larger precision means less uncertainty.',
        'Prior precision weights the pull towards the prior centre. Observation precision weights the fit to the data. Their relative strength matters.',
        'How much influence does the prior retain compared with the observations?',
        'A navigator weighs an old chart against several fresh soundings. If the chart’s marks grew increasingly blurry, whose information would determine the estimated depth? Would the soundings themselves become more precise?',
        'If the prior became less precise, how would the pull towards its centre compare with the data’s pull?',
      ],
      'choose-alpha': [
        'Evidence measures how well predictions across the prior account for the observed data.',
        'A wide prior allows many possible fits yet may give little weight to useful ones. A narrow prior can exclude plausible weights.',
        'Where does the prior concentrate enough support on weights that explain these observations?',
        'An archer predicts landing places by shading a patch of sand. Covering the whole beach includes every arrow but spreads the prediction thin. What patch would give the observed cluster the strongest support?',
        'Which prior gives the observed data strong support across its plausible weights, beyond a single lucky fit?',
      ],
    },
  },
  'mm39-svm-numerical': {
    base: [
      'A training gradient can include both a pull on the weights and a response to one example.',
      'The signed margin determines whether the hinge pushes. The regularisation term depends on the weight itself, even for a comfortable prediction.',
      'Which contributions are active for this point, and which way do they pull?',
      'A spring pulls a gate gently shut. A guard also pushes whenever the opening falls short of a marked width. When the gate clears the mark, which forces still need to be considered?',
      'If the point stopped pushing on the separator, what else could still move that weight?',
    ],
    steps: {
      'sgd-step-size': [
        'Stochastic steps follow individual examples, so progress towards the best total loss can be uneven.',
        'Small steps may run out of time. Large steps can reach the right neighbourhood quickly yet keep bouncing across it.',
        'Is the loss still approaching the target or fluctuating around it?',
        'A boatman rows towards a marker in shifting winds. Short strokes make slow progress, while long strokes may overshoot the berth. Which pattern in successive positions would lead you to shorten the stroke?',
        'Does a sequence of losses suggest the steps need more time or more control near the optimum?',
      ],
      'why-agree': [
        'The shape of a loss surface and the way you travel across it are separate questions.',
        'A corner can interrupt a smooth slope without forming another valley. Noisy steps can persist even near the floor.',
        'Which properties of the objective could explain agreement across the two searches?',
        'One walker measures the whole valley before moving. Another feels the slope through a few uneven stones. If both get close to the floor, what feature of the landscape makes similar final heights plausible?',
        'What kind of landscape could bring both methods close together despite their different paths?',
      ],
      'effect-of-c': [
        'Each fitted normal sets its own margin width, and each fit has its own supporting cases.',
        'A longer normal changes the score faster per unit of distance. The same observation may restrict several different fits.',
        'Which normal and which supporting observations belong to the fit being measured?',
        'A shoemaker tests three patterns against the same collection of feet. A foot can constrain more than one pattern. Why would counting it once across the whole collection obscure the fit of each shoe?',
        'How does the fitted width change alongside the set of points holding that particular line in place?',
      ],
      'hinge-vs-squared': [
        'A shortfall from a requirement and a distance from an exact target measure different mistakes.',
        'Both measures can penalise falling short. Going beyond the target tests whether the requirement is one-sided or two-sided.',
        'How does each loss treat a score that exceeds its target?',
        'A shipwright specifies a minimum rope length. A frame maker specifies an exact rod length. Both deliveries come in long. Which customer still has a reason to measure the excess?',
        'Would overshooting the target be treated like an equally large shortfall under each rule?',
      ],
    },
    checkpoint: hinge,
  },
  'mm40-expectation-independence': {
    base: [
      'An expectation averages possible outcomes according to how often each occurs.',
      'Squaring first keeps the size of deviations that might cancel in an ordinary average. The mean level itself can also contribute.',
      'Which quantity is being averaged, and which part reflects variation around the mean?',
      'A boat drifts equally often east and west. Its average signed drift vanishes. Would a harbour master measuring how much open water it needs be satisfied with that single average?',
      'What variation would disappear if you averaged the outcomes before measuring their squared size?',
    ],
    steps: {
      'event-family': [
        'A recorded event can distinguish only between outcomes the record itself separates.',
        'If two different purchases leave exactly the same mark, a question that separates those purchases needs more detail.',
        'Could identical marks ever require different answers to this question?',
        'A lighthouse log records whether any ship passed each night. A fleet and a lone boat both earn one tick. Which questions about that night can still be settled from the tick alone?',
        'Which purchases could you swap without changing the record, and would the event still hold?',
      ],
      'bill-variance': weighted,
      'alarms-both': [
        'Two alarms can behave independently within each situation while sharing a common reason to ring.',
        'The chance of hearing both depends on which situation holds. The situations themselves can have very different frequencies.',
        'Within which groups is it safe to treat the two responses as independent?',
        'Two boats choose sailing times independently after reading the same forecast. Both favour calm days. Would seeing the first boat leave tell you more about the second if you had missed the forecast?',
        'How often would both alarms sound in each situation, and how common is each situation?',
      ],
      'uncorrelated-not-independent': [
        'Zero covariance describes a balance of products of deviations. Independence concerns every conditional probability.',
        'One coordinate can restrict the other’s possible values even if positive and negative contributions balance in the covariance.',
        'Does learning one coordinate change the possible outcomes or chances for the other?',
        'A token lands on the rim of a circle. Its horizontal position can tell you about the size of its vertical position while leaving the sign uncertain. What would a measure of signed co-movement overlook?',
        'Does fixing the first coordinate change any of the chances you originally assigned to the second?',
      ],
    },
    checkpoint: ({body}) => /combined variance/.test(body) ? weighted : shared,
  },
  'mm41-inequality-duality': {
    base: dual,
    steps: {
      'why-lambda-nonnegative inactive-constraint-multiplier': [
        'A dual bound relies on the adjusted cost staying below or equal to feasible cost.',
        'A constraint with room to spare has a strictly signed gap. A multiplier can turn that gap into a strict difference.',
        'What happens to the bound if the adjustment changes sign or remains strictly below cost?',
        'A shop offers a rebate for every unused length of cable on an order. The discounted bill can certify a lower cost. Could the certificate match the actual bill while an unused length still earns a rebate?',
        'When could the adjusted cost meet the original cost on a feasible point with room to spare?',
      ],
      'lp-standard-form': [
        'Each standard-form row describes a weighted combination of decisions and its upper limit.',
        'A lower limit can describe the same allowed side after a sign change. Every term has to keep its relationship to the others.',
        'Would a known feasible point still satisfy your rewritten row?',
        'A harbour rule requires a reserve of fuel. A clerk instead records a cap on fuel used from a fixed stock. What should happen to a boat sitting exactly on the original boundary?',
        'Which side of the boundary must stay available when you rewrite the restriction in the new form?',
      ],
      'lp-dual-certificate': bound,
      'lp-vs-qp-dual': [
        'The dual function requires a finite lower bound on the adjusted objective over unrestricted inputs.',
        'A linear tilt and an upward quadratic bend behave differently far from the origin. A remaining tilt can matter even when tiny.',
        'What prevents each adjusted objective from falling forever along some direction?',
        'A tilted board extends without end. A second surface bends upwards like a bowl, with the same tilt near its centre. On which surface could a marble keep finding lower ground indefinitely?',
        'If you followed the tilt downhill indefinitely, what could make the adjusted cost turn upwards again?',
      ],
    },
    checkpoint: ({body}) => /lower bound/.test(body) ? bound : dual,
  },
  'mm42-latent-pca': {
    base: shared,
    steps: {
      'add-variances negative-loading': signalVariance,
    },
    checkpoint: ({body}) => /Var\(/.test(body) ? signalVariance : shared,
  },
};
