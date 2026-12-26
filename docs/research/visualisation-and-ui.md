Research report: explanatory visualisation and UI for a stats/ML learning app. No files written.

Evidence tags:
- [READ] = I read the source this session (Mayer 2023 chapter PDF, W3C WCAG 2.2 text; Distill article via a fetch summary).
- [SNIP] = confirmed only from search-result abstracts/summaries, not full text.
- [REC] = my recollection, unverified this session.

Not verified at all: product claims (Brilliant, Khan, Duolingo, Execute Program, Math Academy), Hegarty, Kale 2019, Gigerenzer & Hoffrage 1995, and most chart-design and linear-algebra items. Treat those as leads.

## A. Explanatory visualisation

**Mayer's principles** [READ: Mayer 2023, "Research-Based Principles for Designing Multimedia Instruction", summarising Mayer 2021; median d, positive tests/total]

| Principle | d | Tests | Rule for this app | Boundary |
|---|---|---|---|---|
| Coherence | 0.86 | 18/19 | Delete decorative graphics, tangents and "fun facts" from steps | Strongest for low working-memory learners and system-paced lessons |
| Signalling | 0.70 | 26/28 | Headings per step; highlight the one element the text is about | Works for novices and complex material, only if used sparingly |
| Spatial contiguity | 0.82 | 9/9 | Put labels on the plot, next to the mark, not in captions or legends | Strongest for novices and interactive formats |
| Temporal contiguity | 1.31 | 8/8 | Text and the figure state it describes appear together | Measured with narration; weaker when learner-paced |
| Segmenting | 0.67 | 7/7 | Learner-paced steps with a Continue button | Strongest for complex material |
| Pre-training | 0.78 | 10/10 | Name and define symbols and parts before the mechanism step | May not apply to high-prior-knowledge learners |
| Modality | 1.00 | 18/19 | Not a reason to add audio here | Printed words can be better for technical terms and learner-paced lessons, which is this app |
| Redundancy | 0.10 | 8/12 | Irrelevant without narration | Weak effect |
| Personalisation | 1.00 | 13/15 | Conversational "you/your" wording | May not hold for experts or long lessons |
| Generative activity | 0.71 | 37/44 | Prompt self-explanation (0.61) and self-testing (0.57) | Needs scaffolding |

Caveat stated in the chapter: these are mostly short lab studies from Mayer's own group, so real-world effects are probably smaller.

**Interactivity and animation**
- **Guide the exploration.** Unassisted discovery loses to explicit instruction (d = -0.38); discovery with feedback, worked examples or elicited explanations wins (d = 0.30). Alfieri et al. 2011, 164 studies [SNIP]. Every widget should carry a task, such as "set sigma so that...", and feedback; never "play with it". Strong support.
- **Predict before reveal.** Having readers predict before seeing data improves recall (Kim et al. 2017, cited in Hohman et al., Distill 2020) [READ via summary]. Moderate support.
- **Animate only change itself.** Tversky, Morrison & Betrancourt 2002: most reported animation advantages vanish against equivalent static graphics. Their congruence principle says animate only when the concept is a change over time; their apprehension principle says keep it slow and clear [SNIP]. Höffler & Leutner 2007 found an overall d = 0.37 for animation over 26 studies [SNIP]; that it is larger for representational or procedural animation is [REC].
- **Give learner control.** Play/pause/step controls and static key-frame small multiples; Hegarty's finding that static sequences plus mental animation often match animation is [REC].
- **Interactivity must not be required.** Distill 2020 notes only a fraction of readers interact and that evaluation of interactive articles is limited; stepped or slideshow layouts beat long scrolls on comprehension in Zhi et al. [READ via summary]. Give each figure a meaningful default state, and prefer discrete steps to continuous scroll-jacking.
- **Link the representations explicitly.** Learners often fail to connect representations unaided (Ainsworth 2006 DeFT; Rau 2017) [SNIP for existence, REC for that claim]. Use one colour per quantity across formula term, plot mark and data column, and hovering or dragging one highlights the others. Bret Victor, 3Blue1Brown and Setosa do this; the practice is craft consensus [REC].

**Uncertainty**
- **Quantile dotplots for distributions.** Use 20 to 50 dots for posteriors and predictive distributions. Kay et al. 2016 found about 1.15 times lower estimate variance than densities; Fernandes et al. 2018 found decisions at 97% of optimal with 50-dot plots, with CDFs close behind [SNIP]. Moderate to strong.
- **Hypothetical outcome plots for comparisons.** Animated draws beat error bars and violins for judgments about two or three quantities, and are similar for one (Hullman, Resnick & Adar 2015) [SNIP]. Use them for "is A > B?", regression-line draws and posterior predictive checks, with a pause control.
- **Icon arrays and natural frequencies.** Icon arrays raise accuracy at low and high numeracy and reduce denominator neglect (Galesic, Garcia-Retamero & Gigerenzer 2009; Garcia-Retamero et al. 2010) [SNIP]. Use "8 of 1000" framing for Bayes' rule and base rates. Strong, but the Gigerenzer & Hoffrage 1995 basis is [REC].

**Chart basics** [mostly REC: Tufte, Cleveland & McGill 1984, Few, the Okabe-Ito palette]
- Label lines directly rather than using a legend; this also follows from spatial contiguity [READ].
- Use position and length encodings over area and angle.
- Use a colour-blind-safe categorical palette of at most about six hues, plus a second channel (dash, shape or label).
- Write one annotation that states the takeaway on the plot.
- Use small multiples with shared axes for parameter sweeps.
- Graphical marks need at least 3:1 contrast (WCAG 1.4.11) [READ].

**Geometry** [REC: 3Blue1Brown, Immersive Linear Algebra, Distill's "Why Momentum Really Works"]
- Matrices: show the deformed grid over a ghost of the original, with draggable basis vectors.
- Eigenvectors: the lines that stay on their span.
- Projection and PCA: draggable direction with residual segments and a live variance readout.
- Optimisation: contour plot with the descent path, a step-size slider, the gradient arrow perpendicular to the contour, and a linked loss-versus-iteration plot.

## B. App UI

**Typography**
- **Measure.** WCAG 1.4.8 (AAA) caps lines at 80 characters, with no justified text [READ]. Dyson & Kipping 1998 found about 55 characters per line rated easiest, though longer lines were read faster [SNIP]. Target 60 to 75ch.
- **Spacing.** Line height of at least 1.5 and paragraph spacing of about 1.5 times the line spacing (1.4.8); the layout must survive the user spacing overrides in 1.4.12 [READ].
- **Size.** 17 to 20px body text, with maths matched to the text x-height and display equations on their own lines [REC, convention].

**Layout**
- Put text beside a sticky figure on wide screens and stack them on narrow ones, so the figure stays visible while its text is read. This is spatial contiguity applied [READ for the principle; sticky layout itself is REC].
- One step per screen, following segmenting and coherence [READ].

**Accessibility** [READ: WCAG 2.2]
- Text contrast 4.5:1, or 3:1 for large text (1.4.3); UI components and graphics 3:1 (1.4.11).
- Check both themes separately; in dark mode avoid pure black and saturated colours [REC].
- Never rely on colour alone (1.4.1): answer states need an icon, a text label ("Correct" / "Not quite") and an explanation, with errors described in text (3.3.1).
- Everything keyboard-operable (2.1.1), with a visible focus ring (2.4.7) at least 2px thick and 3:1 (2.4.13, AAA).
- Every drag needs a non-drag alternative such as arrow keys or click-to-place (2.5.7).
- Targets at least 24 by 24 CSS px (2.5.8).
- Auto-running motion over 5 seconds needs pause/stop (2.2.2), which covers samplers and MCMC animations.
- Honour `prefers-reduced-motion` (2.3.3, AAA) by jumping to the end state.

**Feedback and progress**
- Give immediate explanatory feedback, not just right or wrong [REC: Hattie & Timperley 2007; Shute 2008].
- Practice testing and distributed practice are the two "high utility" techniques in Dunlosky et al. 2013; interleaving and self-explanation are moderate; rereading and highlighting are low [SNIP]. Build in retrieval questions and a spaced review queue.
- Gamification shows small effects: g = .49 cognitive, .36 motivational (Sailer & Homner 2020), and the motivational and behavioural effects are unstable in high-rigor studies [SNIP]. Keep a step progress bar and mastery state; skip points, leaderboards and confetti.

**Navigation**
- A prerequisite map is justified only if it reflects real dependencies, which mastery learning supports [REC: Bloom; Kulik et al. 1990]. Otherwise use a list grouped by track that shows mastery and due reviews. There is no direct evidence that skill-tree visuals themselves help.

**Products** [all REC, unverified]
- Evidence-aligned: Math Academy and Execute Program (mastery gating, spaced review, interleaving), Brilliant (problem-first with interactive figures), Khan Academy (mastery levels, hints, worked examples).
- Mostly retention mechanics rather than learning: Duolingo streaks, XP and leagues.

## Top 15 changes, by priority

1. Give every widget a concrete goal and feedback; no free-play sandboxes.
2. Add a predict-then-reveal question before key demonstrations.
3. Fix one colour per quantity across formula, plot and data, with hover and drag cross-highlighting.
4. Label directly on plots and remove legends.
5. One idea per step, learner-paced, with a signalling headline.
6. Strip decoration and tangents from steps.
7. Sticky figure beside 60 to 75ch text; stack on narrow screens.
8. Answer feedback as icon plus word plus a one-line explanation, never colour alone.
9. Retrieval questions in each lesson, plus a spaced, interleaved review queue.
10. Keyboard alternatives for every drag or slider, visible focus ring, 24px targets.
11. Quantile dotplots, icon arrays and pausable outcome-draw animations for uncertainty, instead of bare densities and error bars.
12. Animate only genuine change (transformations, chains, descent), with play/pause/step and reduced-motion fallbacks.
13. Token-based light and dark palettes checked for 4.5:1 and 3:1, colour-blind-safe, with a redundant shape or dash channel.
14. Pre-training: a "meet the symbols" step before each derivation; conversational wording.
15. Progress as steps and mastery, with a prerequisite-based map; drop points and streak pressure.

## Sources opened or surfaced
- Mayer 2023 chapter: https://www.unh.edu/teaching-learning-resource-hub/sites/default/files/media/2023-06/itow-research-based-principles-for-designing-multimedia-instruction-mayer.pdf
- WCAG 2.2: https://www.w3.org/TR/WCAG22/
- Hohman et al., Distill 2020: https://distill.pub/2020/communicating-with-interactive-articles/
- Tversky et al. 2002: https://hci.stanford.edu/courses/cs448b/papers/Tversky_AnimationFacilitate_IJHCS02.pdf
- Höffler & Leutner 2007: doi 10.1016/j.learninstruc.2007.09.013
- Alfieri et al. 2011: https://www.fisme.science.uu.nl/publicaties/literatuur/2011_alfieri_discovery_learning.pdf
- Kay et al. 2016: https://idl.uw.edu/papers/when-ish-is-my-bus
- Fernandes et al. 2018: https://idl.uw.edu/papers/uncertainty-bus
- Hullman et al. 2015: https://pmc.ncbi.nlm.nih.gov/articles/PMC4646698
- Galesic et al. 2009: https://pmc.ncbi.nlm.nih.gov/articles/PMC2775772
- Sailer & Homner 2020: https://link.springer.com/article/10.1007/s10648-019-09498-w
- Dyson 2004 review: https://gwern.net/doc/design/typography/2004-dyson.pdf
- Rau 2017: https://link.springer.com/doi/10.1007/s10648-016-9365-3
