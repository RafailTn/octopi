// Causal reasoning. A guardian can use a source key for a different problem.
// These comparisons use independent examples, never the learner’s fitted values.
const mechanisms = [
  'A structural rule describes what produces one quantity, including circumstances outside the diagram.',
  'The same background condition can enter several rules. Those appearances describe one shared circumstance on a given occasion.',
  'Which inputs could account for the reading in this particular record?',
  'A beam takes longer to arrive in fog. Its arrival time includes both the delay before lighting and the delay in transit. Two harbour clocks share the same fog. What could one clock tell you about the other?',
  'If the same background input changed in both rules, how would its influence reach the final reading?'
];
const intervention = [
  'Setting a variable by hand changes the rule that normally decides its value.',
  'Observing an unusual reading can tell you about its causes. Forcing that reading may carry very different information.',
  'Which parts of this system still follow their original rules?',
  'A gull lands on a scale. A child pushes the empty scale down to the same mark. Both photographs show the same reading. Which photograph gives evidence about the weight of a gull?',
  'What would the reading tell you about its usual causes if an outsider had chosen it?'
];
const assignment = [
  'A fair comparison depends on what determined who received each treatment.',
  'Two groups can have different prospects even before treatment. Chance assignment balances those prospects on average across repetitions.',
  'What could the assignment itself tell you about someone’s starting circumstances?',
  'A keeper gives spare blankets to the coldest watch first. A second keeper draws names from a hat. In which harbour would receiving a blanket tell you more about how cold the watch already was?',
  'If you hid the treatment labels, what differences would you expect to find between these groups before treatment?'
];
const pairing = [
  'An individual effect compares two possible outcomes for the very same individual.',
  'Group totals can be accurate even when the record leaves the pairing of outcomes for each individual uncertain.',
  'Which outcomes for the same individual could this design actually show you?',
  'Two crews finish early under each of two timetables. Perhaps the same crews always finish early. Perhaps an entirely different pair benefits each time. What would the two totals alone tell you about a particular crew?',
  'If two sets of patients had the same success rates, could different individuals be the ones helped?'
];
const personal = [
  'A counterfactual about one particular case has to respect what actually happened in that case.',
  'A disturbance represents background circumstances in the model. The observed outcome can tell us something about those circumstances.',
  'Which circumstances belong to this case even if the decision changes?',
  'A late ferry spent some time waiting for a pilot and some time battling a current. Imagine the pilot had arrived earlier on that same voyage. How would using a typical day’s current change the question?',
  'If you borrowed the average disturbance from another case, whose alternative history would you be describing?'
];
const cycle = [
  'A directed cycle leads back to the very event where the journey began.',
  'A later occurrence of an event can have the same name as an earlier one while occupying a different place in time.',
  'Could following the arrows bring you back to the same event at the same time?',
  'A bell rouses a guard who rings the bell again. Draw both rings as a single event and the guard appears to wake himself. What changes if the log records a time beside each ring?',
  'Would giving every event its own date still let you follow the arrows back to that exact event?'
];
const graphAssumptions = [
  'A graph can require some independences while leaving other relationships open.',
  'An independence missing from the data and an extra independence present in the data challenge different claims about the graph.',
  'Which relationship did the drawing require, and what did the observations establish?',
  'A chart guarantees a breakwater between two pools. A calm surface could also be due to still weather. Is finding calm water as informative about the chart as seeing a wave cross the supposed barrier?',
  'What population finding could contradict this graph, and which extra findings would its assumptions allow?'
];
const middle = [
  'A middle event can pass on an influence, set two events in motion or receive both influences.',
  'A coincidence at a common result can tell you about its causes when you learn that result.',
  'What would the middle event tell you about either end of this path?',
  'A bell may relay a signal from a lookout to a boat. It might instead summon them both. Or either of them might ring it. Which arrows would you draw in each story?',
  'If the middle event were prevented, which of the other events could still happen for their original reasons?'
];
const openPaths = [
  'Learning a fact along a path can interrupt an association or create one.',
  'Learning a shared result can link its causes. Learning an intermediate cause can interrupt the connection passing through it.',
  'Where do the arrowheads meet on each route, and what information is already known there?',
  'Rain fills a tank, which waters a garden. If the tank level is known, the rainfall tells you little more about watering. Suppose instead rain and a pump both fill the tank. Why might knowing the level now link the rain and the pump?',
  'How would your explanation of one endpoint change if you learned the other, given the information already held?'
];
const backdoor = [
  'A route entering the treatment can link it to the outcome before treatment has any effect.',
  'A good adjustment blocks unwanted routes without opening others or cutting off a consequence of the treatment.',
  'Which routes could still produce an association under this choice of controls?',
  'Large boats get more tugboats and take longer to dock. Extra tugs also change the approach angle. Suppose you compare boats of one size, then boats approaching at one angle. What part of the tugboats’ influence survives each comparison?',
  'If treatment had no effect, could these paths still make the treated and untreated look different?'
];
const collider = [
  'When two influences meet at a shared result, selecting by that result can link them.',
  'Knowing a consequence of the shared result can also reveal something about the result itself.',
  'What would learning one cause tell you about the other after selection?',
  'A baker offers a refund for stale bread or slow delivery. In the pile of refund slips, finding that a parcel arrived early makes staleness more plausible. What produced that connection, and would you expect it in the entire delivery book?',
  'Suppose you know the shared result occurred. How might evidence for one cause affect your belief in another?'
];
const equivalence = [
  'Several arrow patterns can predict exactly the same set of conditional independences.',
  'An inward meeting of arrows between otherwise unconnected neighbours leaves a distinctive pattern when the middle node is observed.',
  'Which relationships between neighbours would change if that arrow turned around?',
  'One wire joins a lamp to a relay and another joins the relay to a bell. Perhaps the relay drives both devices, or the lamp triggers the relay. Would holding the relay fixed help distinguish those stories? What if both devices triggered the relay instead?',
  'Would both drawings still predict the same independences if you learned the value of the middle event?'
];
const instrumentEffect = [
  'An offer may change what only some of the people receiving it actually do.',
  'Under exclusion, any effect of the offer travels through uptake. Without defiers, uptake changes all point the same way.',
  'Whose change in behaviour could explain the observed difference between assigned groups?',
  'A lottery grants free passage. Some winners would have sailed anyway, others stay home regardless. Suppose nobody sails less because of a free ticket. Whose journeys account for the difference between the two groups, and how widely is that difference averaged?',
  'If everyone who would act either way kept doing so, who could account for the difference between groups?'
];
const prediction = [
  'An accurate forecast can use clues that would make a causal comparison misleading.',
  'An observed association can remain stable in fresh data even when it comes entirely from who received treatment.',
  'What justifies interpreting this comparison as the effect of a change?',
  'The number of buckets beside a house forecasts fire damage well, even in a different town. Should the council order smaller bucket racks? What would you ask about the dispatch of the fire brigade first?',
  'Would the clue still predict the outcome if an outsider chose treatment independently of the usual reasons?'
];
const hiddenConfounding = [
  'A comparison can only account directly for differences represented in the available evidence.',
  'A hidden influence on both treatment and outcome can survive much better fitting of the relationships you did measure.',
  'What information about the missing influence does this method actually acquire?',
  'Two fleets have identical boats and maps. The harbour never records experience, though veteran captains choose harder crossings and avoid more wrecks. If you collected many more logs with the same columns, which difference would you still be unable to check?',
  'If you collected far more data with these same columns, which alternative explanation would still fit?'
];
const overlap = [
  'A comparison needs evidence about both alternatives for people with similar starting circumstances.',
  'Where one option is absent, a smooth curve can look convincing even though it extends beyond the available comparisons.',
  'For which profiles would the missing outcome have to be guessed from farther away?',
  'Only shallow boats tried a new lock. You need to advise both a skiff owner and a captain with a deep keel. How much does seeing plenty of old-lock crossings for deep boats help with the second request?',
  'Whose predicted alternative could you check against a real person who received it, and whose would require extrapolation?'
];
const comparisonGroup = [
  'The group whose effect you want determines which people need credible comparisons.',
  'A gain among volunteers can differ from a gain among people who declined, even if each comparison is fair.',
  'Whose experience should have a place in the average the question asks for?',
  'Early risers volunteer for a dawn ferry. The council proposes moving the remaining passengers to dawn too. Whose sleep would the new decision change? Would the volunteers’ satisfaction alone settle the matter?',
  'Suppose the people who declined benefited most. Which decision would depend on knowing their effect?'
];
const blend = [
  'The influence of each estimate on a blend depends on the weight it receives.',
  'A negative effect represents a change in the opposite direction. Two estimates with equal magnitude can pull with unequal strength.',
  'Under the weighting in this question, how much influence does each signed estimate have?',
  'A captain drifts east for part of a watch and west for the rest. Someone reports the average of the two speeds without asking how long each wind blew. Which details would you need to predict the final displacement?',
  'If you marked both estimates on a signed number line, where would the stated weights put the balance point?'
];
const response = [
  'A conditional effect compares the two expected outcomes for people with the same profile.',
  'A feature can improve both predictions equally or change the distance between them. Those possibilities have different implications for treatment.',
  'What changes between these predictions when the person’s starting characteristics stay fixed?',
  'Two tide charts predict depth under different sluice settings. The curves both rise through the morning but one rises faster. What does the vertical gap at one hour tell you, and what would a widening gap mean?',
  'If a feature increased both predictions by exactly the same amount, how would the estimated effect change?'
];
const balance = [
  'Balance checks describe the features you compared at the level of detail you measured.',
  'Similar means can hide different spreads or extremes. Any of those differences could matter if they also predict outcomes.',
  'Which features of the two groups could still differ after this check?',
  'One ship carries crates of almost identical weight. Another carries feathers and anchors, with exactly the same mean crate weight. Would you expect the same number of broken handles on both ships? What else would you measure?',
  'Could the two groups pass this check and still differ on something that influences the outcome?'
];
const weighting = [
  'Inverse weighting gives more influence to observations that are rare for their starting profile.',
  'The relevant chance concerns the treatment actually received. A single record can stand in for several similar people.',
  'What share of people with this profile would be observed in this group?',
  'One island inspects every cargo and another inspects only the cargo on lottery winners’ boats. A tally treats both sets of reports equally. Whose cargo will be least visible, and how much should one inspection represent?',
  'Suppose everyone with this profile had the same chance of receiving this assignment. How many would each observation represent?'
];
const effectiveSize = [
  'Effective sample size reflects how widely the influence of a weighted sample is shared.',
  'Scaling every weight equally changes the total weight while leaving each observation’s share of influence unchanged.',
  'How concentrated is the influence compared with a sample of equally weighted observations?',
  'A captain hears several reports. One sailor’s report is copied into every ledger, while the others appear once. Does printing another copy of every ledger give the captain any more independent evidence?',
  'If one record carried nearly all the weight, how much independent evidence would the others add?'
];
const residualFit = [
  'A residual is the part of a measurement that its prediction failed to explain.',
  'A slope through the origin measures how outcome surprises line up with treatment surprises, relative to the variation in treatment left over.',
  'What does each part of the slope measure about the paired surprises?',
  'A pilot predicts both wind and speed from the season. On unexpectedly windy days the boats are often unexpectedly fast. What does a plot of those two forecasting errors reveal that a calendar alone would hide?',
  'On a plot of the paired surprises, what would make a line through the origin tilt more steeply?'
];
const synthetic = [
  'A synthetic control blends untreated outcomes to represent what might have happened without intervention.',
  'The comparison level and the departure from that level answer different questions. A donor’s influence depends on its weight.',
  'Which figure describes the alternative history, and what would count as a change?',
  'An island rebuilds its quay. Two unaltered ports usually track its traffic in a steady mix. On opening day traffic rises everywhere. What could the other ports tell you about how much of the rise belongs to the new quay?',
  'If the treated site had followed its usual mix of neighbours, what difference would remain to explain?'
];
const arrowEvidence = [
  'A direction claim says which event could change another and which came first.',
  'Timing, an unexpected response to a deliberate change and a pattern of association each constrain the possible arrows differently.',
  'Which directions would be incompatible with this particular piece of evidence?',
  'A lamp and a chime seem to start together. A precise log shows the chime slightly later. A mechanic disconnects the lamp to see whether the chime still sounds. What could that experiment reveal beyond the times in the log?',
  'What would each proposed direction predict if the earlier event were deliberately changed?'
];
const discovery = [
  'A discovery method relies on particular features of the process that produced its observations.',
  'An absent cause, a hidden relationship between variables and a change of setting can undermine different parts of its reasoning.',
  'Which feature of the world does this method need you to trust?',
  'A map maker infers currents from drifting bottles. An unseen tug moves several bottles together, two currents offset one another and the next bay has different tides. Which problems arise during the survey, and which arise when using the chart elsewhere?',
  'Could the same pattern arise in a different way if one of the model’s assumptions failed?'
];
const separated = [
  'A separating set records which information made the endpoints independent in the tests.',
  'Observing the middle of a path can interrupt a connection or reveal one, depending on how the arrows meet.',
  'Which proposed directions agree with the recorded separation and any timing information?',
  'In one school, skill or experience can win admission. Among successful applicants, one qualification may compensate for the other. In another school, experience builds skill, which determines admission. In which story does learning the middle fact explain an existing link?',
  'If the arrows met head to head, what would learning the middle fact do to the observed separation?'
];
const noiseDirection = [
  'A proposed cause and its independent disturbance have different jobs in an additive model.',
  'If a model fits in both directions, the pattern of leftover variation may distinguish them, provided the noise has suitable properties.',
  'What evidence could distinguish these directions beyond how closely the line fits?',
  'An instrument plays a melody over a separate hiss. After removing the tune, the hiss swells at every high note. What does that tell you about the claim that the hiss and the music came from independent sources?',
  'Could the proposed input help you predict anything about the errors left over in either direction?'
];
const gaussian = [
  'A method can distinguish directions only if the two explanations predict different observable patterns.',
  'In a linear Gaussian pair both directions can have independent residuals. Apparent differences between their scores can be sampling noise.',
  'Would a larger sample sharpen a real contrast or just measure the same ambiguity more precisely?',
  'Two clocks are linked under the floor. Either could be driving the other and both show identical times every day. Would another year of readings resolve the question? What would briefly stopping one of the clocks reveal?',
  'If you had perfectly measured both error distributions, what information would still distinguish the directions?'
];
const targeting = [
  'Targeting changes predictions in a direction chosen to address errors that matter for this effect.',
  'The weighted residual measures the correction still needed. The effect estimated from the updated predictions has its own separate scale.',
  'How does the remaining correction change as the predictions move?',
  'An inspector adjusts a scale until the weighted errors on a set of test loads balance. The scale still displays the weight of each load. Which reading tells you the calibration is complete, and which reading tells you the cargo weight?',
  'If the weighted errors already balanced, what would the correction have left to change?'
];
const headRoles = [
  'A network can learn separate features for predicting assignment and for predicting outcomes.',
  'Some information helps with both jobs. A detail recorded after treatment may also reflect the very outcome you hope to predict.',
  'What is available at decision time, and which prediction could it help?',
  'One harbour clerk uses the morning manifest to forecast who receives a tug. Another estimates arrival times under each towing plan. A late damage report mentions both tug use and delays. Which records could they safely share before sailing?',
  'Which details could plausibly affect both the original decision and its outcome, and when were they recorded?'
];
const scaling = [
  'Changing measurement units can change how strongly prediction errors influence a least-squares score.',
  'A numerical error grows when expressed in smaller units. Squaring the error magnifies that change in the objective.',
  'Which variable gets more influence over the fit after this change of scale?',
  'A judge adds squared misses for two archers. One archer’s misses are suddenly recorded in finger widths while the other’s stay in paces. The arrows have not moved. What feature of the judging rule could now change the ranking?',
  'If both measurements changed units together, how would that compare with rescaling just one?'
];
const interval = [
  'An interval describes uncertainty about a particular contrast under the assumptions used to construct it.',
  'A range that includes a possible benefit can also allow a loss. Its width matters when judging what remains plausible.',
  'Which directions of change are compatible with this interval for this comparison?',
  'A navigator’s chart places a reef within a band around a proposed route. A narrow band to one side and a wider band crossing the route call for different decisions. Would either locate the exact centre of the reef?',
  'If two proposed effects have opposite signs, could both still be consistent with the reported uncertainty?'
];
export const causal = {
  'c01-confounding': {
    base: [
      'A group average depends on who joined the group as well as what happened within it.',
      'A policy used most often under difficult conditions can look worse overall even if the comparisons within conditions favour it.',
      'Which difference in the starting mix might influence the overall comparison?',
      'One pilot takes mostly shallow passages, another mostly deep water. Each has a separate record for each depth. Suppose they exchanged routes for a season while keeping their skill. Which parts of the record might change?',
      'If both groups started with the same mix of people, which part of the observed difference could remain?'
    ],
    steps: {
      'two-correlations': [
        'A correlation describes how closely two measurements move together across observations.',
        'Two measurements can track each other through a shared influence. The size of a correlation alone does not name that influence.',
        'What different stories about cause and effect could fit these figures?',
        'Both the number of open parasols and the amount of lemonade sold rise on sunny days. Imagine handing out free parasols on a cold day. What would you need to know to predict the lemonade sales?',
        'If you deliberately changed one measurement, what would these correlations alone tell you about the other?'
      ],
      'same-table-other-story': [
        'The meaning of a comparison depends on when the grouping variable arose.',
        'A pre-existing difference can distort a comparison. A change brought about by the treatment can carry some of its benefit or harm.',
        'What might you exclude from the effect by insisting that the groups match?',
        'A sailmaker fits wider sails, which let boats take a shorter route. Compare that with a sailmaker who only works on boats already assigned the short route. Would matching on route answer the same question in both stories?',
        'Would selecting people with the same later condition remove an initial difference or part of what treatment did?'
      ]
    },
    checkpoint: step => step.body.includes('alarm count') ? causal['c01-confounding'].steps['two-correlations']
      : step.body.includes('extra hands') ? causal['c01-confounding'].steps['same-table-other-story'] : causal['c01-confounding'].base
  },
  'c02-scm': {
    base: mechanisms,
    steps: {
      'share-from-recipe': [
        'For a uniform draw, intervals of equal length have equal probability.',
        'A threshold divides the possible draws into two regions. The threshold itself is a location on the scale.',
        'Which region corresponds to the event the question counts?',
        'A raindrop is equally likely to land anywhere along a narrow rail. A seam divides two collection trays. If the seam moves towards one end, which tray collects more drops, and what feature of the rail explains that?',
        'If you shaded the successful draws along the whole scale, what would determine the share of ink used?'
      ],
      'graph-to-model': [
        'A direct arrow records an input to the receiving variable’s own rule.',
        'An earlier cause can influence the result indirectly through an intermediate quantity without appearing again as a separate input.',
        'Which influences reach their destination only through an intermediate step?',
        'A lever turns a gear and the gear winds a spring. A second design adds a cord straight from the lever to the spring. If the gear jams, how could you tell which design you had?',
        'If the intermediate quantity were held fixed, which proposed rules would still let the earlier cause through?'
      ],
      'slope-without-effect two-worlds': [
        'Different mechanisms can leave almost identical patterns in the observations.',
        'A shared cause can make two quantities rise together even when changing one directly would leave the other alone.',
        'Which relationship would survive if someone overrode the usual assignment?',
        'A tide float raises a flag. Another harbour raises the same flag by clockwork timed to the tides. Their records agree for a week. What could an unexpectedly early tide reveal about the machinery?',
        'What change could separate the predictions of the two mechanisms even if their observed patterns matched perfectly?'
      ],
      'ladder-order': [
        'A causal question can require information beyond the events written in a register.',
        'A plan for an entire population and an alternative history for one particular individual place different demands on the evidence.',
        'Which facts would you need to answer each request?',
        'A clerk has a season’s sailing times. A captain proposes a new timetable. A passenger wonders whether she would have caught yesterday’s boat under it. Whose question needs details of a particular journey?',
        'Would a record of what usually happens settle each question, or would you need a new policy or a particular past case?'
      ]
    },
    checkpoint: step => {
      const topics = causal['c02-scm'].steps;
      if (step.body.includes('fog →')) return topics['graph-to-model'];
      if (step.body.includes('pump logs')) return topics['ladder-order'];
      return step.body.includes('input slip') ? mechanisms : topics['slope-without-effect two-worlds'];
    }
  },
  'c03-do': {
    base: intervention,
    steps: {
      'coin-as-scalpel see-equals-do': assignment,
      'do-a-mean-b': [
        'An imposed value can fix one input while the rest of the system keeps varying.',
        'An individual outcome still includes its own disturbance. The average over many units depends on where those disturbances are centred.',
        'Which part of this response is common to everyone after the intervention?',
        'A clockmaker sets every clock to the same hour. Some gain time and others lose it, with no tendency in either direction. What separates your prediction for the average clock from a prediction for the one in your pocket?',
        'If you repeated the intervention across many units, what would average away and what would remain?'
      ]
    },
    checkpoint: step => /sandbags|coin assigns/.test(step.body) ? assignment : intervention
  },
  'c04-counterfactuals': {
    base: personal,
    steps: {
      'abduct-um': [
        'The disturbance records how this person’s measurement differed from the part explained by the known input.',
        'The observation contains evidence about this person’s circumstances. A typical disturbance might fit the population and miss this reading.',
        'How much of the observed middle measurement is still unexplained by the input?',
        'A ferry log gives the departure time and the moment it reached the pier. The crossing took longer than the timetable predicted. Which part of the recorded journey would tell you how much delay to attribute to the current in this model?',
        'If you put your proposed disturbance back into the original rule, would it reproduce this person’s measurement?'
      ],
      'two-models-one-experiment fundamental-problem': pairing,
      'individual-vs-average': [
        'An average effect summarises a population whose members may experience very different changes.',
        'Large improvements for some people can coexist with losses for others. A single average conceals how widely those changes vary.',
        'What could change the share harmed while leaving the average much the same?',
        'Two repairs save a fleet the same total time. The first saves every boat a minute. The second saves one boat an hour but slows several others. Which log would you want before volunteering your own boat?',
        'How could two treatments with identical average benefits carry different risks for a particular patient?'
      ]
    },
    checkpoint: step => /fuel|one sail/.test(step.body) ? pairing : step.body.includes('saves') ? [
      'The average effect per boat gives each boat a voice, including those that lost time.',
      'A gain reported for an entire group has different units from a gain reported for one member of it.',
      'Whose changes in travel time are represented in this average?',
      'Most messengers save a little distance on a shortcut, but one now travels much farther. A captain averages the two route descriptions. How could the number of messengers on each route change the fleet’s experience?',
      'Suppose the group losing time doubled in size. How would the average change for the fleet as a whole?'
    ] : personal
  },
  'c06-graphs': {
    base: [
      'A directed edge records a direct relationship. A route may pass through several such edges.',
      'Several routes can reach the same destination. A count of places, a count of connections and a count of routes can disagree.',
      'Which kind of object does the question ask you to count or represent?',
      'A notice travels from a printer to two runners. Both deliver it to the same school. There are two ways to reach the school, yet the school needs only one pin on a chart. What would each line on that chart count?',
      'If a second route reached an existing destination, which counts would change and which would stay put?'
    ],
    steps: {
      'fill-adjacency read-matrix-root': [
        'An adjacency matrix assigns different jobs to a row label and a column label.',
        'An outgoing connection for one node is an incoming connection for another. Reversing the convention reverses the story.',
        'Where would a message sent to this node appear in the ledger?',
        'Imagine a table of letters with senders down the side and recipients across the top. A clerk receives plenty of letters but sends none. Where would you expect to see an empty strip?',
        'If you exchanged sender and recipient on every link, what pattern would move across the diagonal?'
      ],
      'keep-it-acyclic feedback-loop unrolled-in-time': cycle,
      'missing-arrow-claims': [
        'Every omission in a causal diagram limits the mechanisms the drawing can describe.',
        'A proposed link raises the possibility of a direct influence. A particular observation may still show no visible change.',
        'Which possible mechanisms would each drawing prevent you from representing?',
        'A plan leaves room for a second cable beside the first. Another plan seals the conduit. Both pass inspection while only one cable is in use. What discovery would force one plan to be redrawn?',
        'What experiment might show that an arrow you chose to leave out was actually needed?'
      ]
    }
  },
  'c07-assumptions-graph': {
    base: graphAssumptions,
    steps: {
      'make-effect-disappear which-rule-breaks': [
        'Several active routes can carry changes in opposite directions between the same two variables.',
        'The overall association reflects their combined influence. A small net change can conceal large effects travelling along individual paths.',
        'What would happen if the two influences balanced each other?',
        'A new winch hauls a load faster but requires more time to start. Two crews report identical total times with and without the winch. What would a separate timing of the two stages reveal?',
        'If you could silence just one of these routes, what relationship might suddenly become visible?'
      ],
      'weak-effect-finite-sample': [
        'A test can miss a genuine relationship when its signal is small relative to sampling variation.',
        'A property of the whole population and the evidence in a finite sample are different claims.',
        'What size of effect could this test have difficulty detecting?',
        'Two shorelines drift apart by a finger’s width each year. Survey ropes stretch by more than that in wet weather. How much could one season of apparently unchanged measurements establish?',
        'If the same small effect appeared in a larger sample, which conclusion might change and why?'
      ],
      'hidden-common-cause': [
        'A diagram of recorded events can leave out a cause that acts on more than one of them.',
        'When that happens, accounting for an intermediate event may still leave an unexplained relationship between the endpoints.',
        'Which influence could reach both endpoints outside the recorded route?',
        'Someone rings two bells with a single hidden rope. The observer sketches a wire between the bells. What would lifting the curtain change about the list of things the observer should record?',
        'If you fixed the intermediate event, could an unseen influence still make the endpoints vary together?'
      ]
    },
    checkpoint: [
      'Graph assumptions concern both the causes that were recorded and the relationships the drawing predicts.',
      'A missing shared influence concerns the list of variables. Otherwise the direction of disagreement between drawing and population matters.',
      'What was missing here, an influence, an expected independence or an expected association?',
      'A map marks two streams as separate. Their levels may move together because a spring is missing from the chart. Or currents in two known channels might offset one another exactly. What would each discovery make you reconsider about the map?',
      'Does the evidence challenge which causes the diagram includes or which independences its arrows imply?'
    ]
  },
  'c08-chains-forks-colliders': {
    base: middle,
    steps: {
      'sum-slice-correlation': [
        'Correlation describes both the direction and the tightness of a straight-line relationship.',
        'Two rolls that vary freely in the full sample can face a strict constraint in a selected group.',
        'How much freedom does one die have once the other is known here?',
        'A baker divides a fixed length of dough between two loaves. On a chart of their lengths, could two points above the same first length have different second lengths? What does moving the cut do to both coordinates?',
        'If you plotted only these pairs, how would the fixed sum shape the slope and scatter?'
      ],
      'fingerprint-table': openPaths,
      'redraw-chain-equivalent orientable-arrow': equivalence,
      'age-happiness-marriage': [
        'The people still in a group after many years may be a very particular selection.',
        'Here both age and happiness can influence who has married. Comparing within marital status means comparing survivors of that selection.',
        'Who is most likely to remain unmarried after many opportunities to marry?',
        'Fast swimmers leave the beginners’ class sooner. Among pupils still there, compare the newcomers with those who have attended for years. Could time in class appear related to ability even if nobody’s speed ever changed?',
        'If older and younger adults were equally happy to begin with, who might leave each comparison group first?'
      ]
    }
  },
  'c09-d-separation': {
    base: openPaths,
    steps: {
      'round-4-selected-on-d': [
        'Even a later consequence can reveal information about a meeting of two arrows.',
        'The original selection is already part of your evidence. A route opened by that evidence may still be interrupted elsewhere.',
        'Where else on the affected path could information change the connection?',
        'A school admits sailors for seamanship or experience and sends every admitted sailor a cap. A list of cap owners is already a selected group. How might that list link the two qualifications even if you never see the admission register?',
        'If the later event were no longer recorded, how would that change your reason for blocking another route?'
      ],
      'separation-versus-dependence': [
        'An open route permits an association. Its direction and strength depend on the underlying mechanisms.',
        'The graph alone leaves room for competing influences. Knowing the coefficients gives you information that arrowheads alone cannot supply.',
        'How might the direct influence and the one through the middle variable interact?',
        'A lighter cart accelerates faster but slips more on a climb. Two routes lead from its weight to travel time. Could a sketch of those routes tell you whether it will arrive earlier? What would a timed run add?',
        'If the coefficients changed but the arrows stayed, which conclusions about the relationship would still hold?'
      ]
    }
  },
  'c10-backdoor': {
    base: backdoor,
    steps: {
      'two-roads': [
        'The same decision to adjust can have different consequences along different paths.',
        'Learning a shared result can link its causes. A route that was safely closed can then compete with the original route.',
        'Which paths could your adjustment open as well as close?',
        'Rain affects both sailing and delays. Fog affects sailing, while a broken crane affects delays. Either fog or a broken crane triggers an inquiry. Comparing rainy days handles one source of association. What new tie between fog and crane trouble could appear if you also selected only inquiries?',
        'If you removed one control from your proposed set, which route would reopen and which might close?'
      ],
      'adjustment-formula-control': [
        'A policy for everyone must account for the mix of people in the whole population.',
        'The people who happened to receive a particular treatment may have a very different age distribution from everyone eligible.',
        'Whose recovery experience and whose age distribution does this question need?',
        'Most apprentices use a new net, while veterans rarely try it. To forecast the catch if the entire fleet used old nets, whose catches could represent each skill level? How common is each skill level in the fleet?',
        'Suppose treatment were once reserved for older patients. Should that history determine the ages in a policy for everyone?'
      ],
      'pre-treatment-collider': collider
    }
  },
  'c11-frontdoor': {
    base: [
      'A mediator can reveal how a change travels from the treatment to the outcome.',
      'Each link needs its own fair comparison. A route bypassing the mediator can also carry part of the total effect.',
      'Which influence does each measured relationship capture, and what might it miss?',
      'A town extends its market hours. More visitors stay for supper and the inn earns more. If the town also pays the inn to stay open, what part of the increase could you explain by counting extra suppers alone?',
      'If the mediator stopped responding to treatment, which influences on the outcome could still be active?'
    ],
    steps: {
      'second-half-backdoor': backdoor,
      'frontdoor-product': [
        'Each slope describes a change per unit of a particular input.',
        'A one-unit change at the beginning of a chain may produce much less than one unit of change halfway along.',
        'How much of the mediator’s response is passed on to the outcome?',
        'A wheel drives a belt, which pumps water. The wheel maker speaks of belt travel per turn, the engineer of litres per length travelled. How would a belt moving only half as far change the water delivered by one turn?',
        'If the first response were only half as large, what would become of the change passed along the chain?'
      ],
      'frontdoor-leak': [
        'A shared cause of treatment and mediator can distort the first link of a front-door comparison.',
        'An influence on the mediator can also reach the outcome by another route, changing how the second comparison behaves.',
        'Which observed slopes could pick up some of the hidden influence here?',
        'A strong wind brings more boats into port, stirs up sand and slows unloading. Boats also stir up sand, which delays work. Could measuring the sand alone tell you how much delay an extra boat causes?',
        'If the hidden cause varied while treatment stayed fixed, which variables could still move together?'
      ]
    },
    checkpoint: [
      'A bell setting changes how often each kind of journey to the gate occurs.',
      'The opening risks describe separate circumstances. The chance of meeting each circumstance can differ between the two bell settings.',
      'What mix of arrivals and absences would each bell setting produce?',
      'A festival brings more people to town by ferry. Ferry passengers and walkers have different chances of stopping at a stall. Even if those two chances stay fixed, why might the overall share stopping at the stall change?',
      'If every rider had the same influence as before, how could a change in dispatch frequency alter the opening risk?'
    ]
  },
  'c12-do-calculus-iv': {
    base: instrumentEffect,
    steps: {
      'rule-2-backdoor': backdoor,
      'valid-instrument': [
        'An instrument supplies an outside reason why people receive different amounts of treatment.',
        'A strong connection with treatment is only part of the case. Other routes to the outcome can undermine the comparison.',
        'Could this candidate tell you anything about the outcome apart from treatment?',
        'A lottery offers free coaching. Winners also get better equipment. If they win more races, which benefit deserves the credit? Imagine the same lottery without the equipment and ask what else could still explain a difference.',
        'If no one changed treatment in response to the instrument, could the outcome still be affected?'
      ],
      'weak-instrument weak-and-invalid': [
        'A weak instrument moves treatment very little, leaving a small signal to interpret.',
        'Sampling noise or a direct influence on the outcome can loom large beside a very small treatment response.',
        'How much of the apparent effect could come from that competing influence?',
        'Two captains measure drift using a ruler with a chipped end. One tests a long voyage and the other a distance of a few inches. Which estimate of drift per mile is more vulnerable to the same measuring error?',
        'How would a fixed amount of noise or bias compare with the effect transmitted by a weakening instrument?'
      ]
    }
  },
  'c13-four-steps': {
    base: [
      'A causal inquiry has to connect a proposed change to evidence that could answer the question.',
      'A mathematical justification can exist before a single row is collected. A stress test needs a claim it can challenge.',
      'What information does this stage need, and what does it produce?',
      'A navigator wants to know how much time a shorter route would save. She checks the chart, times the crossing and worries about unusually good weather. Which part could she defend at her desk, and which requires a voyage?',
      'What could you establish from the design alone, and what would require an estimate to examine?'
    ],
    steps: {
      'identify-by-hand': backdoor,
      'which-estimand': [
        'Identification asks whether the proposed effect can be expressed using quantities you can observe.',
        'A hidden variable limits direct adjustment. The diagram may still offer another route through an intermediate event or an outside influence.',
        'Which comparison does this particular graph justify using the available columns?',
        'You cannot see inside a locked mill. A clerk records grain entering and flour leaving, and a gauge tracks wheel speed. Which links in your explanation could you check directly, and which would need an assumption about the machinery?',
        'If you removed every unmeasured variable from the ledger, which causal comparison could the remaining records still support?'
      ],
      'better-estimator-wrong-estimand holdout-is-not-refutation': prediction,
      'fragile-subset passed-refuters-conclusion': [
        'A stress test probes how much a result depends on one feature of the analysis.',
        'A stable estimate may still depend on assumptions that every version of the test takes for granted.',
        'Which possible explanation could this test expose, and which might it miss?',
        'A surveyor measures a roof from several points on the same road. One distant point lets her see the ridge. What could she learn by leaving it out? Could repeated measurements expose a fault shared by every ruler?',
        'If every repeat shared the same mistaken assumption, which of these checks could uncover it?'
      ]
    }
  },
  'c14-assumptions': {
    base: [
      'A treatment comparison needs a clear account of what each person could receive.',
      'Missing alternatives, different versions of one offer and effects from a neighbour’s choice make different parts of that account uncertain.',
      'What would you need to specify to describe this person’s alternatives faithfully?',
      'Think of a ticket for a heated cabin. Some boats have no cabins. Some tickets buy only a warm seat. A stove also heats nearby seats. Which detail concerns availability, which concerns the promise, and which concerns the passengers around you?',
      'If two people received the same label, what else would you need to predict what each experienced?'
    ],
    steps: {
      'positivity-strata': [
        'A propensity describes the chance of treatment among people with the same starting profile.',
        'A large subgroup can supply many treated people and still have a smaller treated share than another subgroup.',
        'Who belongs to the comparison pool for this particular profile?',
        'A large port sends more sailors to sea than a tiny one. You want the chance that a sailor from a particular port sails today. What could the rosters tell you that the counts of departures alone cannot?',
        'If two strata contained the same number of treated people, could their chances of treatment still differ?'
      ],
      'extrapolation-bias': overlap,
      'sutva-rollout': [
        'A change in everyone’s treatment can reach a person through more than one route.',
        'In a randomised comparison, neighbours may receive the same mix of offers in both groups. A universal policy changes that mix.',
        'Whose treatment changes for each household member under the two policies?',
        'A family installs lamps outside each door. A lamp lights its own step and part of the neighbouring path. Would testing a single lamp among scattered lights show how bright the path becomes when the entire street lights up?',
        'Would changing one person’s treatment in isolation reproduce everything that happens to them in a universal rollout?'
      ],
      'missing-planes': [
        'Records collected only from survivors describe a group selected by the outcome itself.',
        'Damage that makes return unlikely has fewer chances to appear in an inspection carried out back at base.',
        'Which kinds of damage might leave the weakest trace in these records?',
        'A shop repairs cracked jars. Jars that shatter are swept away at home. If the repair shelf is full of broken handles, what would you ask about the missing jars before redesigning the pottery?',
        'Suppose a particular kind of damage were always fatal. How often would it appear in a returning crew’s report?'
      ],
      'which-is-checkable': [
        'Some assumptions concern the records themselves. Others concern alternatives you never got to see.',
        'A register can show gaps in the comparisons available to you while revealing little about unrecorded reasons people made their choices.',
        'What observation in these columns could count against each proposed claim?',
        'A crew ledger records names, shifts and pay. A clerk wants to know whether anyone worked nights and whether private promises shaped the rota. Which question could an inspection of the ledger settle on its own?',
        'Could two worlds agree on every recorded entry but disagree on the claim you want to check?'
      ]
    }
  },
  'c15-matching': {
    base: comparisonGroup,
    steps: {
      'ate-from-parts': [
        'A population effect gives each person equal importance, even when group sizes differ.',
        'Equal weight for two group averages would give a single member of the smaller group more influence.',
        'How common is each group in the population whose effect you want?',
        'A small crew gains an hour of rest and a much larger crew gains a minute. Would the midpoint of those gains describe a randomly chosen sailor well? What information is lost when the two rosters disappear?',
        'If one group became almost the entire population, whose typical effect would the population average approach?'
      ],
      'atc-by-hand': [
        'Matching borrows an outcome from a similar person to represent an alternative you cannot see.',
        'The target group determines who needs a partner. The effect still asks about the same direction of change for everyone.',
        'Whose earnings are observed here, and whose alternative earnings need a stand-in?',
        'A baker wants to know how much longer the unsold loaves would have stayed fresh in cloth. Similar loaves wrapped in cloth can lend evidence. Which loaves need an entry in the baker’s final average?',
        'If several people share the same nearest neighbour, whose outcomes determine how often that comparison counts?'
      ],
      'overlap-which-estimand': overlap,
      'what-matching-justifies': hiddenConfounding,
      'profiles-count': [
        'A profile records a whole pattern of answers, including which characteristic each answer belongs to.',
        'Two people can say yes equally often and still disagree on several characteristics. Matching needs the particular pattern.',
        'How many versions of an existing profile can a new yes-or-no trait create?',
        'A flag has a stripe that may be red or white and a border that may be gold or black. Would the number of bright colours identify the flag? How does an optional star change the possible designs?',
        'Could another characteristic double the number of profiles without changing how many people you observed?'
      ]
    },
    checkpoint: [
      'A matched partner represents the alternative outcome for one particular treated patient.',
      'The longer stay can belong to either member of a pair. The direction of each difference matters to the overall average.',
      'How much influence should one changed stay have on the average across pairs?',
      'Two crews each compare a new rope with an old one on their own boat. One saves time while the other loses time. What would adding the absolute size of those changes hide about the experience of an average crew?',
      'If one partner’s stay were longer, whose pairwise comparison would change and who would still count in the mean?'
    ]
  },
  'c16-propensity-ipw': {
    base: weighting,
    steps: {
      'ipw-balance-check': [
        'A balance check compares the starting profiles represented on each side after weighting.',
        'A small difference for one feature can coexist with a large difference for another. Both directions of imbalance matter.',
        'How close are both groups on each feature once the records have their new influence?',
        'An archivist gives extra space to ships rarely seen at inspection. The fleets now have similar average ages, but one still carries much heavier loads. What would a separate comparison of cargo weight reveal that an age check misses?',
        'What would the two standardised differences look like if weighting balanced only one of the two features?'
      ],
      'balance-what-it-shows wrong-propensity-model': balance,
      'effective-sample-size': effectiveSize,
      'find-a-clip': [
        'Capping large weights changes both the stability of an estimate and the population it represents.',
        'Very influential records can make estimates fluctuate. Restricting them too much can introduce a persistent offset from the truth.',
        'Where does a gain in stability start costing too much in bias?',
        'A lighthouse keeper averages reports from distant reefs. Trusting one rare report too much makes the estimate jump about. Ignoring the reef consistently misses rough water. What would you compare over many watches to judge the compromise?',
        'If the largest weights stopped dominating, what could improve and which people might become underrepresented?'
      ]
    },
    checkpoint: step => step.body.includes('effective sample size') ? effectiveSize : weighting
  },
  'c17-meta-learners': {
    base: response,
    steps: {
      'depth-needed s-or-t': [
        'A model that predicts outcomes well may devote little attention to a small treatment effect.',
        'A single tree must share its splits between treatment and other predictors. Separate trees distribute the available data differently.',
        'What room does this model have to represent a difference between the two treatments?',
        'A chart maker has room for only a few contour lines. A mountain dominates the island, but a small ridge decides whether a canal floods. How might a separate map for each bank help, and what extra observations would it require?',
        'If treatment rarely wins a split, how could a tree still predict outcomes well while missing the effect?'
      ],
      'false-heterogeneity email-spread': [
        'Variation in estimated effects can come from the fitting process as well as real differences.',
        'A model fitted to a small group may follow chance fluctuations that look like meaningful variation between people.',
        'Which pattern would you expect to return in another sample if the differences were genuine?',
        'Two surveyors map the same flat shore. One has many soundings and the other only a handful. Their charts show a jagged difference. How could a second survey help you decide whether to warn the fleet?',
        'If you drew another sample from the same population, which features of the apparent variation would you expect to return?'
      ]
    }
  },
  'c18-x-learner': {
    base: [
      'An X-learner builds models of treatment effects from comparisons involving a predicted alternative.',
      'A complicated baseline can coexist with a simple treatment effect. The available examples for learning each pattern can differ sharply.',
      'Which part of this comparison is hardest to learn from the available examples?',
      'Harbour depths vary wildly along the coast. A dredger may deepen every point by nearly the same amount. Would a chart of the original depths need as much detail as a chart of the changes? What if the dredger worked unevenly?',
      'Which learner can borrow the most evidence for the complicated part without overfitting the simpler part?'
    ],
    steps: {
      'impute-treated': [
        'An imputed effect combines a real outcome with a prediction for the missing alternative.',
        'People in opposite treatment groups reveal different halves of this comparison. Both estimates describe a switch from untreated to treated.',
        'Which half of this person’s comparison did you actually observe?',
        'A ferry used a new engine yesterday. A mechanic predicts the fuel the old engine would have burned on that voyage. If you describe the change from old to new, what does each figure contribute, and where might the estimate go wrong?',
        'If you had actually seen the other outcome instead, which part of your comparison would need a prediction?'
      ],
      'which-tau': [
        'Each effect model borrows predictions from an outcome model fitted to the other group.',
        'Many imputed examples might all inherit the errors of the same poorly estimated alternative. The two sample sizes matter differently.',
        'How much evidence supports the missing outcome used in each set of comparisons?',
        'A hundred sailors compare their clocks with one borrowed watch. A handful compare theirs with a carefully maintained observatory clock. How would a fault in either reference affect confidence in the comparisons built from it?',
        'Would you prefer many comparisons built on an uncertain reference or fewer comparisons with a reliable reference, and why?'
      ],
      'blend-cate': blend,
      'econml-which-arg': [
        'Predicting the outcome in each arm and predicting how the effect varies are different jobs.',
        'Their training targets reveal which patterns each learner must represent. The chance of receiving treatment is a separate prediction again.',
        'What sort of quantity is each learner being trained to predict?',
        'One chart shows depth at low water, another shows depth at high water and a third shows the tidal range. If the range is nearly constant along the coast, which chart could you draw with a simpler pen stroke?',
        'If the baseline became more complicated while the effect stayed simple, which prediction would need greater flexibility?'
      ],
      'x-hidden-confounder': hiddenConfounding
    },
    checkpoint: step => /with equal weights/.test(step.body) ? [
      'The question proposes a new balance between two signed estimates.',
      'The infirmary’s original split describes its usual practice. In the hypothetical comparison the estimates have equal influence, even if they point in opposite directions.',
      'What replaces the infirmary’s original split in the comparison you were asked to imagine?',
      'Mark east and west positions on a plank with the harbour at zero. Put an identical brass weight on each mark. Where could you put a finger so neither end tips, even if the marks are different distances from the harbour?',
      'Imagine equal masses at the two signed estimates on a number line. Where would this new arrangement balance?'
    ] : blend
  },
  'c19-doubly-robust': {
    base: [
      'A doubly robust estimate combines outcome predictions with a correction for errors in those predictions.',
      'The two models offer different protections. A correction can average away when errors have no systematic pattern within profiles.',
      'What pattern would the prediction errors have under the assumptions in this question?',
      'A clerk forecasts cargo weights and checks a sample on the scales. If forecasts regularly miss heavy loads, the inspection pattern matters. If forecasts are centred correctly for each kind of load, what would repeated checks tend to find?',
      'If either model were reliable, what would keep the weighted errors from pushing the estimate in the wrong direction?'
    ],
    steps: {
      'aipw-term dr-add-correction': [
        'The residual records how far the observation landed above or below the prediction.',
        'The weight controls how much that discrepancy matters. A correction alone and a prediction with its correction measure different things.',
        'Which quantity is being corrected here, and which way should it move?',
        'A cargo manifest already includes a forecast for the missing crates. An inspection finds the crates lighter than forecast. Would reporting the discrepancy alone tell you the revised cargo weight? How much does the inspection represent?',
        'If the observation had matched its prediction exactly, which part of this estimate would still be present?'
      ],
      'dr-variance': [
        'An estimate can centre on the truth while varying widely from sample to sample.',
        'The residual correction inherits variation from the prediction errors. Large weights can magnify even errors that cancel out on average.',
        'What might change the size of the errors that the weights amplify?',
        'Two pilots correct their charts using the same buoy readings. One chart needs tiny corrections and the other needs sweeping ones. If the buoy sample changes each day, whose resulting chart might vary more from one day to the next?',
        'Could the correction be right on average and still make individual estimates less precise?'
      ],
      'drlearner-args': [
        'The auxiliary models describe who receives treatment and what outcomes similar people usually experience.',
        'One type of prediction concerns assignment. Another gives a reference against which an observed outcome can be surprising.',
        'What would the training label be for each of these predictions?',
        'A ticket office records who got a discount and what each passenger spent. One clerk forecasts discount eligibility and another forecasts spending. Whose forecast could be compared with the coins left in the till?',
        'If you hid the outcome column, which auxiliary model could still learn its assigned task?'
      ],
      'dr-unmeasured': hiddenConfounding
    },
    checkpoint: () => causal['c19-doubly-robust'].steps['aipw-term dr-add-correction']
  },
  'c20-double-ml': {
    base: [
      'Cross-fitting asks a model to predict outcomes for people it did not learn from.',
      'When a record helps predict itself, its apparent surprise can shrink. That surprise is the evidence used in the final comparison.',
      'Which observations helped form the prediction for the person now being assessed?',
      'A student estimates each sailor’s height from nearby names on a roster. If the sailor’s own height enters that guess, the error looks smaller. Would the same trick work on a sealed roster, and what would comparing the errors reveal?',
      'What would happen to the remaining signal if the learner memorised every person it later had to predict?'
    ],
    steps: {
      'theta-from-residual-sums': residualFit,
      'model-y-target': [
        'A nuisance model predicts what the recorded background features already tell you about a measurement.',
        'The later comparison relies on the surprises left in both measurements. An input that already explained one surprise could absorb it.',
        'Which quantity should still be able to explain unexpected variation after this prediction?',
        'A pilot forecasts both wind speed and sailing time from the season. She wants to study how unexpected winds affect unexpected delays. What would she risk removing if she used the actual wind reading in the original delay forecast?',
        'What information must survive the initial forecast for the final slope to have a treatment effect to measure?'
      ],
      'overfit-share-swallowed': [
        'A prediction that partly copies an observation absorbs some of that observation’s individual variation.',
        'When only the outcome model borrows from the person themselves, the two residuals lose different amounts of variation.',
        'How much of this person’s outcome has already found its way into the prediction?',
        'A singer hears a monitor mix containing her own voice and several others at equal volume. She wants to measure how much louder she is than her neighbours. How does including her voice in the reference change the apparent difference?',
        'If the person’s own record counted twice as much in the prediction, how would their apparent surprise change?'
      ],
      'hidden-confounder-more-data': hiddenConfounding
    },
    checkpoint: residualFit
  },
  'c21-trees-uplift': {
    base: [
      'Uplift measures the change an action is expected to bring about for a particular group.',
      'A group may have a high outcome even without the action. Its average change and its total gain also have different units.',
      'What would happen in this same group if nobody received the offer?',
      'One inn is always full. Another often has empty rooms but fills them when the town crier advertises. Where might an announcement add more bookings? How would you distinguish extra bookings per room from extra bookings across the inn?',
      'If most people in this group would act anyway, how much room is left for the offer to make a difference?'
    ],
    steps: {
      'uplift-curve-peak': [
        'A cumulative gain curve includes everyone reached so far under a particular ranking.',
        'Adding another group can change the total in either direction. A high level and a steep increase describe different things.',
        'How does the next group affect the benefit already gained?',
        'A progressively longer delivery route brings in more orders but uses more fuel. At some ports new orders barely cover the detour. Would the place with the most profitable single stop also mark the best place to turn back?',
        'If the next group contributes a small loss, what happens to the gain from all the groups reached so far?'
      ]
    }
  },
  'c22-synthetic-control': {
    base: synthetic,
    steps: {
      'choose-donor-pool poor-pre-fit': [
        'The period before intervention lets you compare the synthetic prediction with an outcome you actually saw.',
        'A gap that was already typical before the change makes a similar gap afterwards harder to attribute to the intervention.',
        'How closely could this set of donors reproduce the old pattern?',
        'A keeper uses neighbouring towers to predict the brightness of a lamp before fitting a new lens. The prediction is often too dim even under the old lens. How would that affect the interpretation of a brighter reading tomorrow?',
        'If today’s gap were common before treatment, how differently would you interpret it?'
      ],
      'why-constraints': [
        'A weighted mixture of actual donors has a different interpretation from an unrestricted fitted line.',
        'Allowing negative shares lets one donor offset another in ways that no actual mixture of the donors could achieve.',
        'What would these restrictions guarantee about the kind of comparison you can build?',
        'A dyer mixes two shades of blue using ordinary ladles. A formula suggests taking extra dark dye and subtracting pale dye. Which shades could the dyer actually pour, and what would an impossible recipe say about the comparison?',
        'Could a mixture of real donors predict something beyond all of their readings on the same day?'
      ],
      'placebo-rank-p': [
        'A rank records where one result stands among all the results being compared.',
        'Under exchangeability, the identity of the treated case carries no special information about where it will rank.',
        'How many positions could the treated case occupy under this assumption?',
        'Identical sealed envelopes are shuffled into a row. One bears a hidden wax mark. Before opening any, how would you judge the chance that the marked envelope occupies a particular position? Does the distance between envelopes matter?',
        'If the treated label were shuffled among the candidates, which ranks could it occupy and why?'
      ],
      'touched-donor': [
        'An intervention that reaches a donor can also move the comparison used to judge it.',
        'The donor’s weight determines how much its movement shifts the synthetic baseline, even when the target itself stays put.',
        'How does a moving baseline affect the size and direction of the reported gap?',
        'A harbour clock is checked against several neighbouring clocks. An engineer advances one of those clocks while adjusting the harbour clock. If both advance, how much of the harbour clock’s movement will still be visible against the blended reference?',
        'How much of a real effect would remain visible if the comparison moved in the same direction?'
      ],
      'congestion-charge': [
        'A good comparison captures changes shared with the donors over the study period.',
        'A striking gap could still reflect an event unique to the treated place that happened at the same time.',
        'Which alternative explanation would these donor histories have difficulty detecting?',
        'After one town builds a concert hall its evening trade rises above every nearby town’s. A new night ferry also starts calling that week. What could the comparison towns reveal about the ferry’s share in the change?',
        'Which change unique to the treated site could leave every placebo comparison looking reassuring?'
      ]
    }
  },
  'c23-where-graphs-come-from': {
    base: arrowEvidence,
    steps: {
      'survivors-after-do-a choose-experiment orient-from-evidence': [
        'In these candidate diagrams a deliberate change can travel only along arrows pointing away from it.',
        'Diagrams that agree about observations may disagree about which other events can respond once a particular variable is set externally.',
        'Where do the candidates predict different responses to the same experiment?',
        'Two lighthouses always flash together. One theory says the east tower signals the west. Another says the west signals the east. Suppose a keeper forces a flash between scheduled signals. What would each theory predict at the other tower?',
        'If you forced one event to happen, what could each candidate graph tell you to expect downstream?'
      ],
      'tutoring-trial': [
        'A randomised comparison can reveal an effect travelling along several intermediate links.',
        'Whether a change reaches an outcome and whether it reaches it directly are distinct claims about the arrows.',
        'How precisely can this comparison locate the route the effect took?',
        'A lottery grants free library visits and the winners later read more. They might have borrowed more books, joined a reading circle or both. Which claim about the route from the lottery to reading would require additional evidence?',
        'Could both a direct influence and a longer chain explain the same response to random assignment?'
      ]
    }
  },
  'c24-discovery-assumptions': {
    base: discovery,
    steps: {
      'score-second-graph cautious-precision': [
        'A graph can contain mistaken arrows and can also leave genuine arrows out.',
        'Judging the claims a map makes and judging its coverage of real links require different reference sets.',
        'Which arrows count towards the standard of success used here?',
        'A cautious cartographer draws only roads she walked herself. A bolder one includes every rumoured track. If every road on the cautious map exists, what could still go wrong for a traveller who needs to find every village?',
        'If you removed an uncertain arrow, which measure of success might improve and which might suffer?'
      ],
      'hidden-cause-edge': [
        'A discovery algorithm tries to explain relationships using only the mechanisms its assumptions permit.',
        'If a common influence is hidden, the same observed relationship might also fit a diagram linking the recorded variables directly.',
        'Which explanations can this algorithm represent with the columns it received?',
        'Two harbour lamps flash in time with a hidden clock. An apprentice is told that only the lamps can send signals. What might the apprentice draw to explain the timing, and what would happen if someone unplugged just one lamp?',
        'Could adding a previously hidden column change the apparent need for a direct arrow between the original two?'
      ],
      'family-linear-gaussian': noiseDirection
    }
  },
  'c25-pc': {
    base: separated,
    steps: {
      'pc-other-member': equivalence,
      'pc-sample-size pc-alpha-large-n': [
        'PC uses statistical tests whose mistakes can change both connections and arrow directions.',
        'Sample size affects the ability to detect weak relationships. The threshold also affects false alarms when independence holds.',
        'Which kind of testing error could still matter at this sample size?',
        'A foghorn detector listens for faint signals. Listening longer can reveal a distant ship, while a more permissive threshold can mistake waves for ships. How would those two errors affect a chart of active routes?',
        'If you collected far more data, which kinds of mistakes might still depend on the chosen threshold?'
      ],
      'pc-survey-reading': [
        'A missing edge and an edge without an arrowhead record different kinds of evidence.',
        'A test can support separation under some conditions. Two linked variables might also admit more than one direction.',
        'Which claims about direction or connection go beyond the marks in this graph?',
        'One chart omits a ferry line after a timetable check. A second includes the line but leaves its sailing direction blank. What could you conclude from each chart about a possible journey with a change of boats?',
        'Could a different direction or an indirect route still agree with the markings you see?'
      ]
    }
  },
  'c26-ges': {
    base: [
      'A penalised graph score trades an improvement in fit against the extra complexity it costs.',
      'A lower cost and a higher reward can both indicate progress. The scoring convention determines which sign represents an improvement.',
      'How much fit is this proposed change buying for the extra complexity?',
      'A cartographer earns a fee for every journey shortened and pays for each new line on the map. A bookkeeper instead records expenses after earnings. How would both recognise a worthwhile addition, and where would they break even?',
      'What improvement would just pay for the added complexity under the scoring rule in this problem?'
    ],
    steps: {
      'ges-two-runs ges-local-optimum': [
        'Greedy search judges the moves available from its current graph.',
        'An attractive first move can change which later moves are possible. A better graph may require a temporary setback.',
        'Which alternatives can the search reach without accepting a worse score along the way?',
        'A walker always takes a downhill path. Two paths start at the same height and descend into different valleys. How could the walker get stuck above the deepest valley despite having chosen a downhill path at every junction?',
        'If the search started from a different graph, could the same local rule bring it to a different stopping place?'
      ],
      'ges-equivalence-states ges-reading-output': [
        'Some differently oriented diagrams support the same conditional independences and receive the same score.',
        'The scoring rule compares fit and complexity. A preference between two explanations requires some feature that the rule can distinguish.',
        'Which differences between candidate diagrams can this score actually resolve?',
        'Two sets of sailing directions describe the same possible journeys and cost the same to print. A clerk ranks guides by journeys and price. What could the clerk report about these books, and which details would still need evidence from a sailor?',
        'Would changing one arrow give the score any new evidence for distinguishing two otherwise equivalent diagrams?'
      ]
    }
  },
  'c27-lingam': {
    base: noiseDirection,
    steps: {
      'uncorrelated-not-independent': [
        'Independence concerns the entire distribution of errors, including the size of their fluctuations.',
        'Large positive and negative errors can balance in the mean while becoming much more common for particular predictor values.',
        'What could knowing the predictor tell you about the spread of these errors?',
        'A helmsman misses the centre line equally often to port and starboard. In rough weather the misses are much wider. Could a zero average miss tell you whether weather helps predict the size of the next miss?',
        'If knowing the predictor changed only the risk of a very large error, would independence still be plausible?'
      ],
      'gaussian-coin-flip more-data-or-different-data lingam-on-gaussian-table': gaussian
    }
  },
  'c28-hidden-confounding': {
    base: [
      'With possible hidden causes, each end of a link records a separate claim about ancestry.',
      'A mark that rules out one direction can still leave uncertainty about a shared cause or the opposite direction.',
      'What is ruled out at each end, and what remains unresolved?',
      'A witness knows the lamp keeper could not have signalled the guard. Perhaps the guard signalled the keeper, or a third person signalled both. Which uncertainty survives the witness’s statement, and what evidence could narrow it?',
      'Which rival causal stories could you draw without contradicting even one of the recorded endpoint marks?'
    ],
    steps: {
      'effect-under-hidden-cause intervention-resolves-circle': [
        'An intervention replaces the rule assigning the chosen variable in the actual system.',
        'A diagram learned from incomplete records might join variables whose association came from a common influence outside those records.',
        'Which connections survive that intervention in the world that produced the data?',
        'Two lamps brighten when the hidden generator speeds up. A visitor draws a wire from one lamp to the other. What would adjusting just one lamp reveal about that sketch, and which influence would the generator still exert?',
        'If an outsider chose the setting instead, what would become of the association explained by the hidden influence?'
      ],
      'which-method-hidden-cause': discovery,
      'active-intervention': [
        'An informative experiment makes rival explanations predict distinguishable observations.',
        'A striking response can teach you little about the choice between graphs if both predict the same striking response.',
        'Where would seeing the result change your confidence in one explanation over the other?',
        'A lantern could run on oil or on a hidden battery. Both theories predict darkness if you cover the glass. How much more would you learn by interrupting just the supply of oil and watching the light?',
        'What outcome of the experiment would be surprising under one graph but quite ordinary under the other?'
      ]
    },
    checkpoint: step => step.body.includes('increasing X') ? [
      'An imposed change in the sluice setting need not come from a change in the tide.',
      'The observed setting usually carries information about the water outside. An operator can shift it under exactly the same conditions.',
      'Which influences on the output change when only the setting is moved?',
      'A driver opens a sail wider on a windy day. Usually the wind itself determines how much sail is shown, and it also pushes the hull. If the driver adjusts the sail in a steady wind, which contributions to speed can change?',
      'Imagine two runs in the same tide, with the operator shifting the setting between runs. Which terms could explain the difference?'
    ] : [
      'The observed slope includes variation shared with the hidden tide as well as direct influence.',
      'Independent sources contribute separate amounts of variance to a sum. Forcing a setting changes which sources move together.',
      'How much of the observed variation in the setting carries information about the tide?',
      'A basket’s weight varies with both fruit and packing. Only fruit changes its value. Two equally variable, independent sources make the scales an imperfect guide to value. How does seeing a heavier basket differ from adding a known weight of fruit?',
      'If more of the setting’s variation came from equipment noise, what would happen to its association with the tide?'
    ]
  },
  'c29-project': {
    base: [
      'A causal project connects a specific decision to evidence and assumptions about the people it affects.',
      'The question determines which comparisons matter. Their credibility depends on how choices were made and where the result will be used.',
      'Which claim needs to be established before the next part of this inquiry makes sense?',
      'A school tests free breakfasts among volunteers. Another school wants to offer them to everyone. What would you ask about the volunteers’ circumstances, the reasons they enrolled and the children at the new school before advising the head teacher?',
      'Would a change in the intended decision alter which comparisons you need and how you would check them?'
    ],
    steps: {
      'draw-expert-graph': [
        'An arrow represents a direct influence named in the account of how events unfolded.',
        'A later decision can depend on several earlier events. Sharing that consequence does not establish a direct link between them.',
        'Which earlier events were actually used to determine each later one?',
        'A guild offers apprenticeships using interviews and exam marks. Preparation influences the marks. If only the two scores are sent to the guild, which influences on the final decision travel through another event?',
        'Which influence would still reach the decision if you froze every intermediate step in the story?'
      ],
      'choose-adjustment-set trial-extension-project': backdoor,
      'total-effect-from-model': [
        'A total effect includes every route by which the imposed change reaches the outcome.',
        'On an indirect route, the next response depends on the change arriving from upstream. Separate routes may reinforce or offset one another.',
        'What change reaches the outcome directly, and what arrives through an intermediate step?',
        'Opening a sluice sends water directly to a garden and also powers a wheel that lifts water from a well. Would the flow in the first channel alone tell you how much extra water reaches the beds?',
        'If you interrupted the indirect route, which part of the change in exam scores could still reach the pupils?'
      ],
      'name-the-estimand': comparisonGroup,
      'two-estimators-agree': [
        'Agreement between different estimators checks some parts of an analysis more directly than others.',
        'Both estimates may rely on the same diagram and adjustment set. A mistaken shared assumption can affect both.',
        'Which choices varied between these analyses, and which were held fixed?',
        'One navigator measures distance with string and another with dividers. Both work from the same chart. What does agreement tell you about the measurements, and what if an island is misplaced on the chart?',
        'If the diagram omitted an important influence, would comparing two methods based on that diagram necessarily reveal it?'
      ],
      'sensitivity-tipping-point': [
        'A sensitivity analysis asks how strong a missing influence would need to be to matter.',
        'A simulated world with no treatment effect can still show an association. Its size depends on the assumed hidden influence.',
        'When does that alternative explanation first account for the observed size of the estimate?',
        'A buoy appears to drift towards a reef. A keeper tests how much current could imitate that drift even with the anchor sound. What would the weakest sufficient current tell you, and would it prove that current was present?',
        'How strong would the missing influence have to be before you could explain these observations without a treatment effect?'
      ],
      'transport-or-imitate': [
        'An effect can depend on characteristics whose distribution differs between the two cities.',
        'A record of past decisions can tell you who received tutoring without establishing how much different pupils benefited.',
        'Whose mix of pupils matters, and where does the evidence of benefit come from?',
        'A city tests bus passes for pupils living near and far from school. A second city has far more distant pupils. If benefits within each distance group carry over, why might the first city’s overall gain still be misleading?',
        'If pupils benefited equally within each profile in both cities, what could still change the average benefit?'
      ]
    },
    checkpoint: step => {
      if (/omitted current|unmeasured confounding/i.test(step.body)) return [
        'A report can be challenged by asking what the records may have left out.',
        'An alternative explanation need not be proven to be worth testing. Its required strength tells you how fragile a conclusion is.',
        'What would it take to overturn the estimate without changing the recorded observations?',
        'Crews with newer boats arrive sooner. Suppose the log never mentions the experience of their captains. A clerk asks how unevenly experienced captains would need to be assigned to explain the entire advantage. Which part of the report is the clerk testing?',
        'Would imagining a stronger missing influence change whose effect is being studied, or how convincing the evidence is?'
      ];
      if (/inland|new population/i.test(step.body)) return [
        'The circumstances that shape an effect can occur in different proportions in different places.',
        'Evidence collected in one setting may carry over well for similar cases while the overall average changes.',
        'What would have to remain comparable for the original evidence to help here?',
        'A new hull saves time mainly in rough seas. The shipyard tested it on sheltered routes and now advises the ocean fleet. How could the original measurements be accurate and still leave a captain wanting more information?',
        'If the effect within each type of tide stayed the same, what could still change when the council moved the policy?'
      ];
      return comparisonGroup;
    }
  },
  'c30-tmle': {
    base: [
      'The clever covariate reflects how unusual the observed assignment was for this profile.',
      'Its size reflects representation. Its sign reflects the role of that treatment arm in the effect being estimated.',
      'What was the chance of this actual assignment, and which side of the contrast is it on?',
      'A clerk compares two shores using reports from boats chosen by lottery. One shore sends only a small fraction of its boats. How much should a rare report represent, and how should it enter a comparison of east against west?',
      'If this assignment were much less common, how should its influence change without reversing the comparison?'
    ],
    steps: {
      'aipw-on-updated': targeting,
      'targeting-by-hand': [
        'The value of ε controls how far the predictions move in the targeting step.',
        'The estimated effect and the remaining weighted error are different readings. Only one measures whether the adjustment has done its job.',
        'When ε changes a little, which reading tells you whether a correction is still needed?',
        targeting[3],
        'If you nudged ε in the opposite direction, what would tell you whether the adjustment got closer to its goal?'
      ],
      'tmle-unmeasured-smoking': hiddenConfounding
    }
  },
  'c31-deep-causal': {
    base: headRoles,
    steps: {
      'two-head-effect': response,
      'snet-why-split': [
        'Different features may predict treatment choice, outcomes under both options or outcomes under just one.',
        'A shared representation can pool evidence across tasks. Specialised representations let the network preserve details that matter to only one task.',
        'What kinds of information would each prediction benefit from keeping separate?',
        'A shipyard plans two routes. The tide affects both, shallow water matters only on the river route and the captain’s home port influences which route is chosen. Would each forecaster need an identical copy of every chart?',
        'If a feature mattered only to treatment choice, which predictions would need that information and which could ignore it?'
      ],
      'text-as-confounder': backdoor,
      'text-as-collider': collider
    }
  },
  'c32-notears': {
    base: cycle,
    steps: {
      'h-two-cycle': [
        'A loop’s strength depends on the links needed to complete the return journey.',
        'The leading contribution measures a complete trip. Squared weights keep opposite signs from hiding a loop.',
        'What role does each link play in the first return to the starting point?',
        'Light travels from a lamp to a mirror and back through two different filters. If one filter passes hardly any light, what happens to the returning beam? Would adding the two separate transmission rates describe the journey?',
        'If one link became very weak, how would that affect a trip that had to cross both links?'
      ],
      'optimiser-peak': [
        'The acyclicity measure tracks how strongly the current weighted graph contains closed directed walks.',
        'An optimiser can visit graphs that violate a constraint while seeking a final solution. Fit and constraint violation can peak separately.',
        'Which point in the search represents the strongest departure from an acyclic diagram?',
        'A boat follows a winding course towards a harbour while a gauge measures distance from the marked channel. The boat may approach the harbour even as it strays farther from the channel. What would the highest gauge reading mean?',
        'Could prediction error improve at the same moment the graph moves farther from satisfying its constraint?'
      ],
      'both-arrows-fit-best': [
        'Each variable contributes a prediction error to the joint least-squares score.',
        'An extra parent gives one prediction more freedom. Prediction quality alone need not favour an explanation with a consistent direction.',
        'Which variables can now borrow information that was unavailable under either single arrow?',
        'Two sailors each guess the other’s position from a shared signal. Allowing them to read one another’s reports improves their guesses. Would better guesses alone establish who sent the original signal, and what would an ordering constraint change?',
        'If you allowed each variable to predict the other, what could a smaller error still fail to establish?'
      ],
      'units-flip-arrow standardised-rerun': scaling
    },
    checkpoint: step => /scal|units/i.test(step.body) ? scaling : cycle
  },
  'c33-deci': {
    base: [
      'A distribution over graphs represents uncertainty about which causal relationships belong in the diagram.',
      'Confidence in a link depends on both the evidence and the restrictions you place on the candidate diagrams.',
      'Which feature of the fitted graphs is this quantity meant to describe?',
      'Three pilots submit different charts of a reef. One depicts a channel that neither of the others has seen. What would trusting that pilot more do to the chance of an open channel, and what could it tell you about the rest of the reef?',
      'If two plausible graphs disagreed on a single arrow, how might that uncertainty affect a proposed intervention?'
    ],
    steps: {
      'sparsity-score': [
        'The squared matrix norm measures the collective strength of entries, including uncertain ones.',
        'It treats a few large entries differently from many small ones even if their ordinary sums agree.',
        'How does this score distinguish a confident link from a faint possibility?',
        'A lamp maker rates an array by the total squared brightness of its lamps. One strong lamp and several dim lamps might give the same total light. Why would counting lit lamps alone miss what this rating measures?',
        'If you spread one strong entry over several weaker ones with the same total, how would the score respond?'
      ],
      'minimality-without-penalty': [
        'A likelihood score rewards how well a proposed model explains the observed rows.',
        'An extra arrow can improve the fit to a finite sample by capturing chance variation, even when the underlying mechanism is simpler.',
        'What reason would this particular scoring rule have to reject a more complicated fit?',
        'A map maker bends a coastline to pass through every noisy sounding. A second map smooths the tiny bends away. Which would score best on agreement with those soundings, and which would you trust to predict a new one?',
        'Would an extra arrow that explains only an accident of this sample face any cost under the stated rule?'
      ],
      'deci-training-cycles': [
        'A probability of cycles describes whole graphs sampled from the current distribution.',
        'Several uncertain arrows can combine into a cycle. The penalty can change how often that happens over the course of training.',
        'Which part of this trajectory shows the risk receding after its strongest rise?',
        'A lighthouse tracks the chance that a storm closes an entire route. One exposed stretch is only part of that risk. How would a falling risk after the storm crest differ from the same reading before the storm arrived?',
        'Could an individual arrow remain likely while the probability of completing a whole loop falls sharply?'
      ],
      'expert-confidence-scale expert-penalty-by-hand': [
        'Expert advice can express separate beliefs about the presence and absence of directed links.',
        'Confidence measures commitment to a particular belief. A common scale sets how strongly those beliefs compete with the data.',
        'Which relevant beliefs conflict with this drawing, and how firmly are they held?',
        'A pilot expects a channel to be open eastward and closed westward. The harbour authority marks both directions separately. Would reversing the signs challenge one expectation or several, and how would the pilot’s confidence affect the dispute?',
        'How would the same disagreement affect the graph if the expert were less confident or given less influence?'
      ],
      'effect-averaged-over-graphs': [
        'An effect predicted by one graph carries only that graph’s share of the evidence.',
        'A graph predicting no change still carries probability. Ignoring those possibilities would answer a different question about the effect.',
        'What share of the evidence supports each possible size of change?',
        'A pilot forecasts a faster crossing if the wind turns. Several other forecasts predict no change at all. Would the expected time saved be the same as the saving on a favourable day? What gives each forecast its influence?',
        'If the models predicting no change gained more support, what would happen to the overall expected effect?'
      ],
      'deci-hidden-confounder': hiddenConfounding
    },
    checkpoint: step => step.body.includes('far apart') ? [
      'Two possible effects have both a location on a signed scale and a distance between them.',
      'Posterior weights express confidence in each location. The separation of the locations describes how strongly the models disagree.',
      'How much ground lies between the two predictions on the same scale?',
      'One pilot predicts a landing east of the quay, another predicts a landing west of it. If the harbour master starts trusting the first pilot more, what happens to the distance between the two predicted landing sites?',
      'If you moved one estimate towards zero but left the weights alone, how would their distance change?'
    ] : blend
  },
  'c34-policy-value': {
    base: [
      'A policy’s value describes the expected outcome across everyone who would follow that rule.',
      'A trial participant whose assignment agrees with the rule can represent others who had the same chance of that assignment.',
      'How much of the target population does each observed agreement represent?',
      'A ferry trial assigns boats to two routes by lottery. A captain proposes using the sheltered route only in storms. Which logs show a journey the rule would have chosen, and how common was each such assignment in the trial?',
      'If the trial assigned one option less often, how many people would each matching record for that option represent?'
    ],
    steps: {
      'train-vs-test-value': [
        'Choosing a policy and judging its value on the same records can reward lucky patterns.',
        'A flexible policy has more opportunities to adapt to chance. Fresh observations show how far its gains travel.',
        'Which comparison best represents the decision the policy will face next time?',
        'A navigator devises an elaborate route using last winter’s wind logs. It beats a simple route on those very days. If you have another winter’s logs still sealed, what would comparing both routes on them teach you?',
        'If both rules were fixed before any new outcomes arrived, which records would give a fair trial of their value?'
      ],
      'unit-interval-covers-zero paired-bootstrap-difference': interval
    },
    checkpoint: [
      'An average gain describes a change across everyone in the population covered by the decision.',
      'The change for a group depends on which policy it actually follows. Its influence also depends on how common that group is.',
      'What changes for each group under this particular version of the policy?',
      'A new ferry saves islanders time but delays mainland passengers. Suppose only islanders switch to it while mainland passengers keep their old crossing. Whose journeys change, and who still belongs in a summary for the whole region?',
      'If one group stayed with the old policy, what would its members contribute to a population-wide change?'
    ]
  }
};
