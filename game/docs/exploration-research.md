# Exploration research: what the islands' redesign rests on

This note records the research behind the movement, camera, world and fieldwork
changes of 2026-12-27, what each finding changed, and an assessment of the
game's punishment mechanics (recommendations only: no rule was changed). The
brief itself follows, unedited, with each claim tagged by how far it was
checked.

## What the findings changed

| Finding | Change in the game |
|---|---|
| Documented walks sit at 3 to 4 tiles/s and runs at 5.5 to 7.5; free-movement games look speed up rather than simulate it (A1) | Continuous movement at 4.4 tiles/s, full speed in about 70 ms, a stop in about 50 ms, no turn delay, no bump lock (`lib/motion.js`). Faster than the references because the maps are larger and nothing here is a reflex test |
| Corner nudging and wall sliding are the usual forgiveness (A1) | Axis-separated sliding and a nudge round corners when under 0.42 of a tile overlaps |
| Look-ahead, a dead window and eased follow; sudden camera motion and constant small motion cause discomfort (A2) | `lib/camera.js`: 1.4 tiles of look-ahead, a 0.35-tile dead window, eased follow, clamped at the map edge. Under reduced motion the view does not scroll: it cuts when the traveller nears the edge |
| Loops, shortcuts back to known ground and landmarks seen from afar make a place learnable (A3, B5) | Islands are rooms on a 2-D grid with loop roads, gated shortcuts and one landmark per room; rooms are named on first entry and fill in on the map |
| Intrinsic integration: learning content in the core mechanic beats content bolted on as a toll (B1) | Fieldwork sites are experiments whose mechanic is the idea itself (a running share, two sampling schemes, Bayes updates, held-out error, seeing against setting, images of basis vectors) |
| Seductive details cost learning, g about -0.33 (B2) | Finds are short, sourced, tied to the room's subject, and never shown during a lesson. Ambient motion is sparse and absent from lesson screens |
| Unassisted discovery harms, d about -0.38; guided discovery helps, d about 0.30 (B3) | Every site states the question, asks for a prediction, shows the outcome and then explains it. Nothing is left to be inferred from play alone |
| Predict, observe, explain; a prediction made first improves what is taken from the outcome (B4) | That order is fixed in `lib/fieldwork/index.js` |
| Retrieval beats rereading (61% against 40% a week later) (B6) | One question from memory ends each site; a later visit opens with one about last time. The review schedule itself is untouched |
| Expected rewards undermine intrinsic motivation, d -0.28 to -0.40 (B7) | Fieldwork and finds pay nothing: no ink, no damage, no mastery, no counter and no percentage in the journal |
| Transfer needs the idea met in a second setting (B9) | Once the related lesson is done, a site adds one question that carries the idea elsewhere |

## Punishment mechanics: assessment, recommendations only

The game has hearts, shields, a curse (redo one of three weak lessons), a
combo and gates at 80%. No peer-reviewed study of hearts or lives in learning
software was found, so what follows reasons from adjacent evidence and is
marked as such.

- **Gates at 80%** are a mastery criterion on a checkpoint, the best supported
  of these: they tie progression to demonstrated learning. Keep.
- **The curse** assigns practice on weak material, which is retrieval practice
  under another name. Its risk is framing practice as a penalty. Recommendation:
  keep the rule, and consider wording it as the monster exposing a weak spot
  rather than a punishment.
- **Hearts and the daily combo** create loss pressure tied to the calendar. The
  self-determination literature (B7) predicts that controlling contingencies
  reduce intrinsic motivation; shields already soften this. Recommendation:
  consider letting a review session, however short, protect the combo, and
  never letting hearts block access to a lesson. Both would be rule changes and
  are not made here.
- **Ink for first-try answers** rewards guessing right over learning from an
  error. Recommendation: consider paying the same on a corrected second try
  after reading the explanation. Not made here.

## Limits

No user study was run: the measurements are of the software (speeds, frame
times, reachability), and the judgement of feel is the author's own from
automated play and screenshots. Effect sizes are from the cited meta-analyses
and do not transfer mechanically to this game.

---

# Research brief: movement, camera, world layout and optional exploration in a top-down educational adventure

Compiled 2026-12-27 from web sources opened during this session.

**Tags.** [read] = I opened the full text (web pages were read through a fetch tool that returns extracts, so quoted phrases are as relayed by that tool; PDFs were converted to text and searched locally). [abstract] = abstract, publisher page, or a search-result snippet or secondary summary only. [recalled] = from memory, not opened; treat as unverified. All DOIs listed were resolved against Crossref.

---

## Part A. Game design references

### A1. Movement feel

**Grid-step (monster-catching RPGs).** A code-level analysis of the Pokémon Emerald decompilation gives: 16 px tiles at about 59.73 Hz; walk 1 px/frame = 16 frames/tile = **3.73 tiles/s** (268 ms/tile); run 2 px/frame = **7.47 tiles/s**; Acro Bike about 9.95 tiles/s; Mach Bike up to 14.93 tiles/s, accelerating by step (16, 8, then 4 frames). A step, once begun, finishes; input is read when the step completes, so a held direction chains steps with no gap. Turning on the spot from standing takes 8 frames (about 134 ms). Bumping a wall plays a 32-frame walk-in-place with a sound [read, secondary analysis of the source code; I did not check the repository].

**Free movement (2D Zelda).** A Link to the Past stores speed as a byte, sixteenths of a pixel per frame: walk 1.5 px/frame cardinal, 1.0 px/frame per axis on diagonals (about 1.41 px/frame along the diagonal, so diagonals are slightly *slower*, not faster), dash 4.0, tall grass/shallow water 1.25, stairs about 0.69 [read, blog citing the zelda3 decompilation]. At 60 fps that is 90 px/s, about 5.6 sixteen-pixel units per second (my arithmetic). There is no acceleration curve in that table: speed is looked up, not simulated [read, same source]. Link's Awakening (2019): "Link walks one tile every 20 frames" [read, speedrun wiki]; at 60 fps that would be 3 tiles/s (my conversion; frame rate not stated on the page).

**Stardew Valley.** The wiki lists base speed 2 walking, 5 running, 6.6 on horse, in internal units [abstract]. I found no source converting these to tiles per second.

**Design range.** Documented walks cluster around 3 to 4 tiles/s and runs around 5.5 to 7.5 tiles/s. Run is roughly 2x walk in Pokémon and 2.5x in Stardew's internal units.

**Response time.** Swink defines game feel as "the tactile sensation of manipulating a digital agent" and describes Mario as speeding up "gradually from rest to his maximum speed" [read, his Gamasutra article, which gives no numbers]. The figures usually attributed to the book (about 100 ms for a response to feel instantaneous; a roughly 240 ms perceive-think-act correction cycle) I could not confirm in Swink's own text [recalled; one secondary page repeats them].

**Corner forgiveness and wall sliding.** I found no primary or disassembly-based source documenting corner nudging in any 2D Zelda. Developer forums describe the behaviour ("If Link gets close enough to the corner of a wall ... he is nudged a bit in the right direction") and the usual implementation: probe ahead on both sides of the body; if only one side is blocked, nudge the character sideways toward the free side; or give corners diagonal (octagonal) colliders [read, Unity forum thread]. No nudge distances are documented. NES Zelda keeping Link on a half-tile (8 px) grid is forum-level only [abstract].

**Not found.** Acceleration/deceleration times, input-buffer windows, or movement numbers for A Short Hike, Eastward, Tunic or Animal Well.

### A2. Camera

Keren's "Scroll Back" taxonomy [read]. Terms most relevant to a top-down tile game:

- **position-locking**: camera locked to the player (Rally-X, Terraria). Pokémon Emerald does exactly this: no lag, no lead; a bike look-ahead exists in the code but is disabled [read, decompilation analysis].
- **camera-window**: camera moves only when the player pushes the window edge.
- **position-snapping**: slow re-centring to counter window drift.
- **lerp-smoothing / physics-smoothing**: camera closes on its target by interpolation or as a physical body.
- **dual-forward-focus / static-forward-focus / projected-focus**: more view in the facing or travel direction.
- **edge-snapping**: a hard level edge fixes the camera.
- **region-based-anchors / region-focus**: regions set their own anchor or blend it with the player's position.
- **cue-focus / cinematic-paths**: points of interest pull focus; the camera briefly leaves normal behaviour to show off-screen context.
- **speedup-pull-zone / speedup-push-zone**: camera accelerates to catch up rather than jumping to full speed.

The article does not discuss Zelda by name; its top-down examples are Rally-X, Gauntlet and Geometry Wars.

**Motion sickness** [read, Keren]. "Conflicting sensory signals (Visual vs. Vestibular) may lead to discomfort and nausea," and "it is still very much in effect in 2D games." Specific culprits he names: camera going from zero to full speed in one frame; hitting a window edge at high speed ("a bit jarring"); a narrow look-ahead margin in the travel direction; choppy scrolling. Mitigation: tie peripheral motion to the player's own controls. Implication: prefer position-lock or a small window with eased catch-up, never an instantaneous velocity change, and clamp at map edges.

### A3. World design for exploration

**Weenies** (Scott Rogers, GDC 2009, from Cory Doctorow's notes) [read]. Weenies are "landmarks that draw guests towards certain locations"; at the hub "more weenies open up, prompting the player/guest to choose where to go." Rules: "Always a place to sit/frequent checkpoints"; "Not every ride has to be an E-Ticket"; "Narrow areas have danger, wide areas are for exploration"; side paths are "fingers of distraction" that reward the curious; the squint test (main path is the brightest thing on screen).

**Breath of the Wild** (CEDEC 2017 via Matt Walker's translation; GMTK) [read both]. The first plan, towers joined by events, made testers feel "they were being guided"; GMTK reports heat maps with about 80% on the main route and about 20% wandering. The fix was "gravity": structures ranked by visibility and importance pull players in different directions. The triangle rule: triangles give a choice of over or around and block the view so designers can "make them wonder what they'll find on the other side." Three scales: largest are landmarks, medium obstruct the view, smallest "serve the tempo." Density: only a few attractive places are visible at once; terrain hides the rest, and each landmark reached reveals new ones (a breadcrumb chain).

**Secrets that carry meaning.** Tunic's designer frames a secret as moving through ignorance, knowledge and understanding, and considers the middle phase (you know something is there but not what it means) the most exciting; the talk covers "hiding secrets in plain sight" [read, Game Developer summary of the GDC talk; details of his techniques not verified]. Animal Well: "There's three layers to the game, and I'm always designing the game for three different people at any given point" [abstract, interview snippet]. A Short Hike's designer distinguishes exploring from merely travelling and cites Breath of the Wild as the main inspiration [abstract]; I could not open the GDC postmortem itself.

**Loops and shortcuts.** Hollow Knight/Dark Souls-style one-way shortcuts that reconnect to a rest point, benches as rest beats, and seeing a ledge long before reaching it are standard in the Boss Keys analyses [recalled; transcript returned 403].

---

## Part B. Education research

Each entry: finding, then **Implication** for an optional exploration layer.

### B1. Intrinsic integration

- Habgood & Ainsworth (2011): n = 58 children, 2 h of Zombie Division; children "learned more from the intrinsic version" and, given free choice (n = 16), "spent 7 times longer playing it." The abstract gives no effect size [abstract].
- Cutting & Iacovides (2022): pre-registered, n = 210; learning higher in the intrinsically integrated version "with no significant effects of motivation or cognitive load"; the authors attribute it to attention, since players attend only to what the game task needs [abstract].
- Habgood, Ainsworth & Benford (2005): integration should run through core mechanics, flow and representations, not through fantasy as such [abstract]. The "chocolate-covered broccoli" phrase is usually credited to Bruckman (1999, conference talk) [recalled; no DOI found].
- **Implication:** optional content teaches only if performing the activity *is* using the concept; a walk to a quiz is extrinsic.

### B2. Cognitive load and seductive details

- Harp & Mayer (1998): across 4 experiments, interesting-but-irrelevant additions reduced recall and transfer; signalling the main ideas did not help; placing the details at the end reduced the harm [abstract].
- Sundararajan & Adesope (2020): meta-analysis, 58 studies, overall g = -0.33 [abstract, secondary summary; not confirmed in the paper]. Rey (2012): meta-analysis also negative; I could not retrieve its numbers.
- Clark et al. (2016): schematic games g = 0.48, cartoon 0.32, realistic -0.01; games with no or thin story outperformed medium story depth (attenuated after controls) [read].
- **Implication:** keep decoration and lore out of the screen while a concept is being taught; put flavour between lessons.

### B3. Guided versus unguided discovery

- Alfieri et al. (2011): unassisted discovery versus explicit instruction d = -0.38 (95% CI -0.44/-0.31); enhanced discovery versus other instruction d = 0.30 (0.23/0.36); within enhanced discovery, guided discovery d = 0.50 and elicited explanation d = 0.36; worked examples beat unassisted discovery by d = 0.63 [read].
- Kirschner, Sweller & Clark (2006): minimal guidance is "less effective and less efficient"; the advantage of guidance recedes only with high prior knowledge [abstract]. Mayer (2004): guided beat pure discovery in three literatures [abstract].
- **Implication:** an exploration puzzle needs feedback and a prompt to explain; never leave the concept to be found unaided.

### B4. Predict-observe-explain, productive failure, inventing

- Crouch et al. (2004): students who passively watch a demonstration understand "no better than students who do not see the demonstration at all"; predicting first helps significantly [abstract].
- Sinha & Kapur (2021): 53 studies, 166 comparisons; problem-solving-first g = 0.36 (0.20, 0.51), 0.37 to 0.58 with high fidelity to productive failure; reversed for grades 2 to 5 and for domain-general skills [abstract]. Kapur (2008) is the existence proof [abstract].
- Schwartz & Martin (2004): inventing in descriptive statistics (9th grade) paid off only when a learning resource followed [abstract].
- **Implication:** a side area can pose a problem *before* the lesson that resolves it, as long as the lesson explicitly follows; ask for a prediction before every reveal.

### B5. Spatial memory, loci, context

- Twomey & Kroneisen (2021): 13 RCTs, method of loci g = 0.65 (0.45, 0.85), with high risk of bias flagged [abstract].
- Legge et al. (2012): a briefly studied virtual environment worked as well as a familiar real one [abstract].
- Smith & Vela (2001): environmental context-dependent memory is reliable but modest, d = 0.28 [abstract, via a later paper citing it]; Godden & Baddeley (1975) is the classic demonstration [abstract].
- **Implication:** one concept per distinct, fixed place gives a usable recall cue; but loci evidence is for ordered lists, not conceptual understanding, and a modest context effect means recall should also be practised away from the place.

### B6. Retrieval practice and spacing

- Roediger & Karpicke (2006): Exp. 1 at 5 min restudy 81% vs test 75%; at 1 week test 56% vs restudy 42% (d = 0.83). Exp. 2 at 1 week STTT 61% vs SSSS 40% [read].
- Cepeda et al. (2006): 839 assessments, 317 experiments; the optimal gap grows with the retention interval [abstract]. Cepeda et al. (2008): more than 1,350 people; optimal gap about 20 to 40% of a 1-week delay, falling to 5 to 10% of a 1-year delay [read].
- Rowland (2014): testing effect g = 0.50 [abstract, via a citing review].
- **Implication:** revisits should ask the player to recall, not re-read, and return visits to old places should be scheduled at widening gaps.

### B7. Motivation, rewards, streaks

- Ryan, Rigby & Przybylski (2006): four studies. In Study 1 (n = 89) intuitive controls predicted enjoyment (beta = .64) and preference for future play (.57), dropping to .18 and .13 once autonomy and competence were entered; only competence predicted choosing to keep playing [read].
- Deci, Koestner & Ryan (1999): 128 studies; engagement-, completion- and performance-contingent rewards undermined free-choice motivation (d = -0.40, -0.36, -0.28); positive feedback raised it (d = 0.33) [abstract].
- Hanus & Fox (2015): a course with badges and a leaderboard showed lower intrinsic motivation and lower final exam scores than the same course without [abstract]. Sailer & Homner (2020): gamification overall small positive (cognitive g = 0.49), motivational effects unstable in rigorous studies [abstract].
- Streaks: Silverman & Barasch (2023), seven studies: an intact logged streak raises later engagement relative to a broken one; the damage is larger when the break is self-attributed and smaller when the streak can be repaired [read, abstract and study text]. Aulagnon et al. (2026 working paper, not peer reviewed): 60,000 Peruvian pupils; streak messages raised platform use and, among 1,500 tested, maths achievement versus control [abstract].
- I found no peer-reviewed study of hearts/lives or other punishment mechanics in learning apps.
- **Implication:** movement must feel controllable (it feeds competence); rewards should be informational or unexpected, not pay for showing up; if a streak exists it must be repairable; avoid loss mechanics.

### B8. Curiosity

- Loewenstein (1994): curiosity is "a form of cognitively induced deprivation that arises from the perception of a gap in knowledge" [abstract].
- Gruber, Gelman & Ranganath (2014): high- vs low-curiosity answers recalled 70.6% vs 54.1% immediately and 45.9% vs 28.1% a day later; unrelated faces shown during the curious wait were also remembered slightly better [read]. Kang et al. (2009): curiosity predicted recall of surprising answers 1 to 2 weeks later [abstract].
- **Implication:** show a visible, unanswered question (a locked view, an unreadable sign) before the lesson that answers it; this matches Tunic's "knowledge" phase.

### B9. Transfer

- Barnett & Ceci (2002): transfer varies along 9 dimensions; a single far-transfer effect size is "misguided" [abstract].
- Kaminski, Sloutsky & Heckler (2008): undergraduates transferred better from one abstract representation than from multiple concrete examples [abstract; contested in three published comments].
- Fyfe et al. (2014): systematic review recommending a concrete-to-abstract fade [recalled; abstract not retrieved].
- **Implication:** an island metaphor must be faded into the notation, and the same idea should reappear in a differently dressed place, or it stays bound to the scenery.

### B10. Game-based learning overall

- Wouters et al. (2013): learning d = 0.29, retention d = 0.36, motivation d = 0.26 (not significant); better with supplementary instruction, multiple sessions and group play [abstract].
- Clark, Tanner-Smith & Killingsworth (2016): games vs non-game g = 0.33 (0.19, 0.48); augmented vs standard designs g = 0.34 (0.17, 0.51); multiple sessions 0.44 vs single session 0.08; enhanced scaffolding 0.41 in value-added comparisons [read].
- **Implication:** expect a modest gain that depends on design; scaffolding and return visits matter more than the game wrapper.

---

## References

**Design sources**

- Keren, I. (2015). Scroll Back: The Theory and Practice of Cameras in Side-Scrollers. Game Developer. https://www.gamedeveloper.com/design/scroll-back-the-theory-and-practice-of-cameras-in-side-scrollers
- Swink, S. (2007). Game Feel: The Secret Ingredient. Game Developer. https://www.gamedeveloper.com/design/game-feel-the-secret-ingredient
- Crosley, B. Pixel-Art Motion (analysis of the pokeemerald decompilation). https://blakecrosley.com/blog/pixel-art-motion-on-iphone
- A Link to the Past movement speed guide (cites snesrev/zelda3). https://gamertagmythras.com/blog/zelda-a-link-to-the-past/alttp-movement-speed-guide
- ZeldaSpeedRuns, Link's Awakening (2019) movement. https://www.zeldaspeedruns.com/las/general/movement
- Stardew Valley Wiki, Speed. https://stardewvalleywiki.com/Speed
- Unity Discussions, corner movement thread. https://discussions.unity.com/t/moving-freely-around-corners-in-top-down-game-while-using-a-tilemap/589005
- Rogers, S. (2009). Everything I Learned About Level Design I Learned from Disneyland (GDC; notes by C. Doctorow). https://craphound.com/disneylandleveldesign.txt
- Nintendo CEDEC 2017 talks, translation by M. Walker. https://gist.github.com/idbrii/e39fe96279aa1670319bfa521d907399
- Brown, M. How Nintendo Solved Zelda's Open World Problem. https://gmtk.substack.com/p/how-nintendo-solved-zeldas-open-world
- Game Developer. Video: How Tunic was built on mystery. https://www.gamedeveloper.com/design/video-how-the-tunic-developers-built-a-mysterious-world
- Thinky Games interview with B. Basso (snippet only). https://thinkygames.com/features/interview-how-animal-well-is-using-secrets-and-mysteries-to-be-a-different-kind-of-metroidvania/
- Robinson-Yu, A. (2020). Crafting a Tiny Open World (GDC; not opened). https://gdcvault.com/play/1026613/

**Papers**

- Alfieri, L., Brooks, P. J., Aldrich, N. J., & Tenenbaum, H. R. (2011). Does discovery-based instruction enhance learning? *Journal of Educational Psychology, 103*(1), 1-18. doi:10.1037/a0021017
- Aulagnon, R., Cristia, J., Cueto, S., & Malamud, O. (2026). Streaks to Success? IPR Working Paper WP-26-05 (draft, not peer reviewed).
- Barnett, S. M., & Ceci, S. J. (2002). When and where do we apply what we learn? *Psychological Bulletin, 128*(4), 612-637. doi:10.1037/0033-2909.128.4.612
- Cepeda, N. J., Pashler, H., Vul, E., Wixted, J. T., & Rohrer, D. (2006). Distributed practice in verbal recall tasks. *Psychological Bulletin, 132*(3), 354-380. doi:10.1037/0033-2909.132.3.354
- Cepeda, N. J., Vul, E., Rohrer, D., Wixted, J. T., & Pashler, H. (2008). Spacing effects in learning. *Psychological Science, 19*(11), 1095-1102. doi:10.1111/j.1467-9280.2008.02209.x
- Clark, D. B., Tanner-Smith, E. E., & Killingsworth, S. S. (2016). Digital games, design, and learning. *Review of Educational Research, 86*(1), 79-122. doi:10.3102/0034654315582065
- Crouch, C. H., Fagen, A. P., Callan, J. P., & Mazur, E. (2004). Classroom demonstrations: Learning tools or entertainment? *American Journal of Physics, 72*(6), 835-838. doi:10.1119/1.1707018
- Cutting, J., & Iacovides, I. (2022). Learning by doing: Intrinsic integration directs attention to increase learning in games. *Proc. ACM Hum.-Comput. Interact., 6*(CHI PLAY). doi:10.1145/3549503
- Deci, E. L., Koestner, R., & Ryan, R. M. (1999). A meta-analytic review of experiments examining the effects of extrinsic rewards on intrinsic motivation. *Psychological Bulletin, 125*(6), 627-668. doi:10.1037/0033-2909.125.6.627
- Fyfe, E. R., McNeil, N. M., Son, J. Y., & Goldstone, R. L. (2014). Concreteness fading in mathematics and science instruction. *Educational Psychology Review, 26*(1), 9-25. doi:10.1007/s10648-014-9249-3
- Godden, D. R., & Baddeley, A. D. (1975). Context-dependent memory in two natural environments. *British Journal of Psychology, 66*(3), 325-331. doi:10.1111/j.2044-8295.1975.tb01468.x
- Gruber, M. J., Gelman, B. D., & Ranganath, C. (2014). States of curiosity modulate hippocampus-dependent learning via the dopaminergic circuit. *Neuron, 84*(2), 486-496. doi:10.1016/j.neuron.2014.08.060
- Habgood, M. P. J., & Ainsworth, S. E. (2011). Motivating children to learn effectively. *Journal of the Learning Sciences, 20*(2), 169-206. doi:10.1080/10508406.2010.508029
- Habgood, M. P. J., Ainsworth, S. E., & Benford, S. (2005). Endogenous fantasy and learning in digital games. *Simulation & Gaming, 36*(4), 483-498. doi:10.1177/1046878105282276
- Hanus, M. D., & Fox, J. (2015). Assessing the effects of gamification in the classroom. *Computers & Education, 80*, 152-161. doi:10.1016/j.compedu.2014.08.019
- Harp, S. F., & Mayer, R. E. (1998). How seductive details do their damage. *Journal of Educational Psychology, 90*(3), 414-434. doi:10.1037/0022-0663.90.3.414
- Kaminski, J. A., Sloutsky, V. M., & Heckler, A. F. (2008). The advantage of abstract examples in learning math. *Science, 320*(5875), 454-455. doi:10.1126/science.1154659
- Kang, M. J., et al. (2009). The wick in the candle of learning. *Psychological Science, 20*(8), 963-973. doi:10.1111/j.1467-9280.2009.02402.x
- Kapur, M. (2008). Productive failure. *Cognition and Instruction, 26*(3), 379-424. doi:10.1080/07370000802212669
- Kirschner, P. A., Sweller, J., & Clark, R. E. (2006). Why minimal guidance during instruction does not work. *Educational Psychologist, 41*(2), 75-86. doi:10.1207/s15326985ep4102_1
- Legge, E. L. G., Madan, C. R., Ng, E. T., & Caplan, J. B. (2012). Building a memory palace in minutes. *Acta Psychologica, 141*(3), 380-390. doi:10.1016/j.actpsy.2012.09.002
- Loewenstein, G. (1994). The psychology of curiosity. *Psychological Bulletin, 116*(1), 75-98. doi:10.1037/0033-2909.116.1.75
- Mayer, R. E. (2004). Should there be a three-strikes rule against pure discovery learning? *American Psychologist, 59*(1), 14-19. doi:10.1037/0003-066X.59.1.14
- Rey, G. D. (2012). A review of research and a meta-analysis of the seductive detail effect. *Educational Research Review, 7*(3), 216-237. doi:10.1016/j.edurev.2012.05.003
- Roediger, H. L., & Karpicke, J. D. (2006). Test-enhanced learning. *Psychological Science, 17*(3), 249-255. doi:10.1111/j.1467-9280.2006.01693.x
- Rowland, C. A. (2014). The effect of testing versus restudy on retention. *Psychological Bulletin, 140*(6), 1432-1463. doi:10.1037/a0037559
- Ryan, R. M., Rigby, C. S., & Przybylski, A. (2006). The motivational pull of video games. *Motivation and Emotion, 30*(4), 344-360. doi:10.1007/s11031-006-9051-8
- Sailer, M., & Homner, L. (2020). The gamification of learning: A meta-analysis. *Educational Psychology Review, 32*(1), 77-112. doi:10.1007/s10648-019-09498-w
- Schwartz, D. L., & Martin, T. (2004). Inventing to prepare for future learning. *Cognition and Instruction, 22*(2), 129-184. doi:10.1207/s1532690xci2202_1
- Silverman, J., & Barasch, A. (2023). On or off track: How (broken) streaks affect consumer decisions. *Journal of Consumer Research, 49*(6), 1095-1117. doi:10.1093/jcr/ucac029
- Sinha, T., & Kapur, M. (2021). When problem solving followed by instruction works. *Review of Educational Research, 91*(5), 761-798. doi:10.3102/00346543211019105
- Smith, S. M., & Vela, E. (2001). Environmental context-dependent memory: A review and meta-analysis. *Psychonomic Bulletin & Review, 8*(2), 203-220. doi:10.3758/BF03196157
- Sundararajan, N., & Adesope, O. (2020). Keep it coherent: A meta-analysis of the seductive details effect. *Educational Psychology Review, 32*(3), 707-734. doi:10.1007/s10648-020-09522-4
- Twomey, C., & Kroneisen, M. (2021). The effectiveness of the loci method as a mnemonic device: Meta-analysis. *Quarterly Journal of Experimental Psychology, 74*(8), 1317-1326. doi:10.1177/1747021821993457
- Wouters, P., van Nimwegen, C., van Oostendorp, H., & van der Spek, E. D. (2013). A meta-analysis of the cognitive and motivational effects of serious games. *Journal of Educational Psychology, 105*(2), 249-265. doi:10.1037/a0031311

## Vegetation and encounter spacing

[Deussen et al., Realistic Modeling and Rendering of Plant Ecosystems](https://graphics.stanford.edu/papers/ecosys/) describe self-thinning and competition between neighbouring plants. [Bridson, Fast Poisson Disk Sampling](https://www.cs.ubc.ca/~rbridson/docs/bridson-siggraph07-poissondisk.pdf) describes generating samples with a minimum separation. Octopi uses a discrete adaptation of those ideas. The distances below are choices for these sprites.

Keep the climate and grove density fields. Visit candidate trunks in a stable, scrambled order, rejecting any with a retained tree in the eight adjacent cells. This gives roughly two-tile crowns room to breathe. Exclude the area immediately in front of interactive objects. Thin reeds near roots, vary their size and offset, and mirror individual plants without moving collision cells. The pass removes obstacles and leaves reserved paths intact.

Keep characters three tile centres apart. Pick encounter locations with a clear surrounding ring so the player can always walk around them. Review creatures need a view across a road and stop approaching before entering another character's space.
