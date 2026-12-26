# Evidence-based lesson design: research report

Verification tags: **[R]** I read the source page itself; **[S]** confirmed only from search snippets or abstracts; **[M]** from my memory, not checked this session. Most effect sizes are [S]; check any you plan to quote publicly.

## Practices

Each entry gives the finding, the evidence, and the rule for a lesson-step app.

1. **Retrieval practice.** Testing beats restudy for retention. Strong: Rowland 2014 meta-analysis, g = 0.50, and 0.69 at delays over one day [S]; Dunlosky et al. 2013 rate it "high utility" [S]; Roediger & Karpicke 2006 [M]. Free recall beats recognition [M].
   - Rule: at least 40% of steps require an answer. Prefer numeric or short-answer over multiple choice, and never show the answer before an attempt.

2. **Spacing.** Distributed practice beats massed practice. Strong: Dunlosky "high utility" [S]. Cepeda et al. 2008 (n > 1,350) found the optimal gap is about 20–40% of a one-week retention interval, falling to about 5–10% of one year [S].
   - Rule: expanding review intervals of roughly 1, 3, 7, 16, 35 and 90 days. Open each lesson with 2–3 due items.

3. **Interleaving.** Mixing problem types teaches learners to choose the method. Moderate overall: Brunmair & Richter 2019, g = 0.42, smaller for mathematics (about 0.34) and unhelpful for words and expository text [S]. Strong for maths practice specifically: Rohrer et al. 2020, a preregistered cluster RCT with 54 classes, d = 0.83 [S]. One classroom study found no end-of-year effect [S, study not identified].
   - Rule: block practice within a new lesson; make review sets mixed and unlabelled, so the learner must pick the test or model. Interleave confusable pairs (SE vs SD, P(A|B) vs P(B|A), confounder vs collider).

4. **Worked examples, fading, expertise reversal.** Novices learn more from studying examples than from solving, and the advantage reverses with expertise. Strong for novices: Sweller & Cooper 1985 [M]; Kalyuga et al. 2003; Atkinson, Renkl & Merrill 2003 on backward fading plus prompts; Salden et al. 2010 found adaptive fading beat fixed fading [S].
   - Rule: full example, then the same structure with the last step blank, then the last two blank, then an independent problem. Skip the fading when the learner's recent first-attempt accuracy on prerequisites is high.

5. **Predict-then-observe and productive failure.** Attempting a problem before instruction improves conceptual learning. Moderate: Sinha & Kapur 2021, g = 0.36 (CI 0.20–0.51), 0.37–0.58 for high-fidelity designs; the effect reverses for young children and for domain-general skills [S]. Pretesting helps even when the attempt fails: Richland, Kornell & Kao 2009 [S].
   - Rule: before every widget, require a committed prediction (a number or a choice), then reveal and contrast. Keep the struggle to 1–3 minutes and always follow with explicit consolidation.

6. **Concreteness fading.** A concrete, then pictorial, then symbolic sequence is theoretically well motivated, but the evidence is modest. Fyfe et al. 2014 is a review; later work questions how broadly it applies, and Fyfe & Nathan 2019 call it underspecified [S].
   - Rule: one concrete dataset or story, then a plot or simulation, then the formula, with explicit mapping ("this bar = this term"). Do not skip the linking step.

7. **Self-explanation and elaborative interrogation.** Prompted explanation improves learning. Moderate to strong: Bisra et al. 2018, g = 0.55 across 64 reports, mostly undergraduates [S]; Dunlosky "moderate utility" for both [S].
   - Rule: after an example step, ask "why is this step valid?" as a multiple-choice question over candidate justifications, or as free text followed by a model answer to self-compare.

8. **Feedback.** What the feedback says matters more than whether it exists. Strong: Wisniewski, Zierer & Hattie 2020, overall d = 0.48; reinforcement only 0.24, corrective 0.46, high-information 0.99 [R]. Timing is mixed: Kulik & Kulik 1988 found delay helped in laboratory multiple-choice studies, while classroom findings favour immediate feedback [S].
   - Rule: every option, including each wrong one, gets its own explanation naming the misconception. Give feedback immediately after a committed attempt. On numeric items allow one retry with a hint before revealing.

9. **Mastery and prerequisite gating.** Mastery programmes raise exam performance. Moderate: Kulik, Kulik & Bangert-Drowns 1990, 108 evaluations; the commonly quoted d of about 0.5 is not confirmed for this paper, and Slavin 1987 criticised the literature [S]. Bloom's "2 sigma" has not replicated [M].
   - Rule: soft gating. Warn and offer a 3-item prerequisite check rather than hard-locking, since adult self-learners resent locks [M, my judgement].

10. **Desirable difficulties.** Spacing, interleaving, generation and variation lower performance during practice but raise retention (Bjork 1994 [M]). Learners misread the difficulty as failure [M].
    - Rule: say so in the interface ("review is meant to feel harder"). Never use in-session accuracy as the mastery signal; use delayed accuracy.

11. **Segmenting and length.** Learner-paced segments help retention and transfer. Moderate: Rey et al. 2019, 56 studies, small-to-medium effect [S]. The "6 minutes" figure from Guo, Kim & Rubin 2014 is engagement data for MOOC video and is contested [S].
    - Rule: one idea per step and one screen without scrolling; lessons of 8–15 steps taking about 10–15 minutes [M, heuristic].

12. **Objectives and advance organisers.** Small positive effects, older and weaker evidence (Ausubel; Hattie puts it around d = 0.4) [M, unverified].
    - Rule: one line stating what the learner will be able to do, phrased as a question the learner cannot yet answer. This doubles as a pretest.

13. **Misconception-targeted items.** Statistical misconceptions are well catalogued and persistent: Greenland et al. 2016 list 25 [R]; Castro Sotos et al. 2007 review inference misconceptions [S]; the CAOS test (delMas et al. 2007) [M]. GAISE recommends statistical thinking, real data, concepts over procedures, active learning, technology and assessment for learning [R, via Wikipedia].
    - Rule: build each distractor from a named misconception and tag it, for example `p_is_prob_null_true`, `ci_95_chance_this_interval`, `nonsig_means_no_effect`, `overlapping_ci_means_nonsig`, `sig_means_important` [R, from Greenland]. Log the tags per learner and schedule remediation by tag.

14. **Metacognition and confidence.** High-confidence errors are corrected more readily after feedback (Butterfield & Metcalfe 2001); the effect is modest and such errors can return after a week [S].
    - Rule: an optional three-level confidence tap on key items. Flag "sure and wrong" for early re-review, and show a calibration summary per track.

15. **Motivation.** Gamification helps learning moderately (Sailer & Homner 2020), with weaker and less stable effects on motivation; a 2023 meta-analysis puts intrinsic motivation at g ≈ 0.26 [S]. Competition can reduce motivation (Hanus & Fox 2015 [S]). Broken streaks trigger disengagement, and the ability to repair a streak softens that (INSEAD summary [S]). Expected tangible rewards undermine intrinsic motivation (Deci, Koestner & Ryan 1999 [M]).
    - Rule: show progress in mastery terms (concepts retained, a skill map). No leaderboards. If you want streaks, count a weekly goal such as 4 of 7 days, with automatic forgiveness. No points for speed.

16. **Maths-specific.** Multiple representations help only when learners are taught to connect them (Ainsworth 2006; Rau 2017 [S]). Conceptual and procedural knowledge develop iteratively (Rittle-Johnson et al. 2001 [M]). Active learning in STEM: Freeman et al. 2014, 225 studies, about 0.47 SD, failure rate 33.8% vs 21.8% [S].
    - Rule: geometric or simulation view before the formula; every formula linked to a manipulable picture; "translate" items (plot to equation, DAG to adjustment set, matrix to transformation). At most two new representations per lesson.

## Canonical lesson template (about 12 steps)

1. **Spaced retrieval warm-up, 15%.** Two or three due items from earlier lessons, mixed and unlabelled.
2. **Hook and prediction, 10%.** A concrete problem with a committed guess; this replaces a list of objectives.
3. **Explore, 15%.** Widget that reveals the answer against the prediction, plus one "what did you notice?" question.
4. **Consolidate, 15%.** Short prose naming the concept, then the formula mapped to the picture.
5. **Worked example with one self-explanation prompt, 10%.**
6. **Faded practice, 20%.** Two or three items with decreasing support and misconception-based distractors with explanatory feedback.
7. **Transfer or discrimination item, 10%.** New context, or a contrast with a confusable concept.
8. **Close, 5%.** One free-recall summary question; the lesson's items are queued for review.

The percentages are my synthesis, not taken from a source.

## Course-level structure

**Scheduler (Leitner-style, plain JS with localStorage).** Per item, store `{box, due, lastResult, misconceptionTags, confidence}`.
- Intervals by box: `[1, 3, 7, 16, 35, 90]` days.
- Correct on first attempt: box + 1.
- Wrong: box = max(0, box − 2), due tomorrow.
- Sure and wrong: box = 0.
- `due = today + interval × (0.9–1.1 jitter)`.
- Daily queue: due items sorted by how overdue they are, capped at about 10, sampled across at least three tracks to force interleaving.
- Schedule at concept level with several item variants per concept (randomised numbers), so learners are not memorising answers.

Leitner or SM-2 is adequate here; FSRS is more accurate but is overkill [M].

**Mastery criteria.**
- "Learned": at least 80% first-attempt accuracy on the lesson's practice and transfer items.
- "Mastered": correct on three separate days at increasing gaps (box 3 or higher). This follows the successive-relearning logic of Rawson & Dunlosky 2011 [M].
- Decay the status visibly when an item becomes overdue.

**Gating.** Prerequisite graph with soft locks and a 3-item test-out check, which also handles expertise reversal.

**Interleaving.** A cumulative mixed checkpoint every 4–5 lessons, plus the capstones. Review items never show a topic label.

## Gaps

- I could not open the PubMed pages for Cepeda 2008 or Brunmair & Richter 2019 (cookie wall); both rest on snippets.
- Adesope et al. 2017's effect size is reported inconsistently across secondary sources (0.61 vs 0.70), so I did not use it.
- I found no direct experimental evidence on streak freezes, and none on optimal lesson length for interactive, non-video lessons.
- Nothing was written to disk.
