// The player: one step on screen at a time. The learner commits an answer or
// reaches a goal in a figure, gets the reason straight away, and moves on.
// `StepView` renders a single step; `Player` runs a sequence of them, either
// the steps of one lesson or a mixed set drawn from many (review, warm-up,
// checkpoint).
//
// An optional `game` hook adds the game layer without the player knowing its
// rules: a node for the header, a story line above each step, and companions
// who can be asked for a hint. Grading never changes.

import { svmReport } from '../../app/widgets/svm-report.js';
import { h, clear, button } from '../../app/runtime/dom.js';
import { fieldText } from '../lib/records.js';
import { mountInstrument, mountPlates } from '../lib/lesson-instruments.js';
import { renderMd as markdown, renderInline, num } from '../../app/runtime/md.js';
import { RNG } from '../../engine/rng.js';
import { riddleFrame, typeInto, portraitOf } from '../lib/vn.js';
import { val, grade, exploreReading, solve, wrongResponse, widgetSpec, optionsOf, numericTarget, shuffledOrder, solutionPatch, stepKey, GRADED, REVIEWABLE, PHASES, PHASE_LABEL, RATINGS } from '../../app/runtime/steps.js';

const MAX_TRIES_BEFORE_REVEAL = 3;
const CONFIDENCE = [{ value: 'guess', label: 'Guessing' }, { value: 'think', label: 'Fairly sure' }, { value: 'certain', label: 'Certain' }];
// Hints, example lines, live readouts and feedback share the same display vocabulary.
const renderMd = text => markdown(fieldText(text));
const ICON = { right: '✓', wrong: '✕', neutral: '→' };

export class StepView {
  constructor(container, { lesson, ctx, index, onPassed, onChange, onFeedback = null, showPhase = true, frame = '', attempt = null, onAttempt = null, restoreHint = null, instrument = null }) {
    this.lesson = lesson; this.ctx = ctx; this.index = index; this.showPhase = showPhase; this.frame = frame; this.onFeedback = onFeedback;
    this.asked = new Set(); this.assist = null; this.placed = null;
    this.step = lesson.steps[index];
    this.onAttempt = onAttempt;
    this.instrument = instrument;
    this.onPassed = onPassed || (() => {}); this.onChange = onChange || (() => {});
    this.passed = false; this.tries = 0; this.firstTry = true; this.revealed = false;
    this.response = null; this.widget = null; this.wstate = null; this.confidence = null; this.missed = [];
    this.el = h('section', { class: `step step-${this.step.kind}${this.step.widget ? ' has-figure' : ''}` });
    container.append(this.el);
    this.render();
    if (attempt) {
      this.tries = attempt.tries || 0;
      this.missed = [...(attempt.missed || [])];
      this.assist = attempt.assist || null;
      this.asked = new Set(attempt.asked);
      this.confidence = attempt.confidence || null;
      // Older voyages recorded free lesson hints. Keep their scoring effect
      // across saves without displaying any lesson hints on resume.
      this.legacyHints = attempt.hintsShown;
      this.firstTry = !this.tries && !this.legacyHints;
      this.confBtns?.forEach(b => {
        b.disabled = Boolean(this.tries);
        b.setAttribute('aria-pressed', String(b.dataset.confidence === this.confidence));
      });
      if (this.tries || this.assist || this.legacyHints) {
        this.hintEl.append(h('p', {class:'muted small'}, 'Pick up where you left off. Your earlier tries and hints still count.'));
      }
      this.restoreHint = restoreHint;
      this.restoreReplies();
    }
  }

  rememberAttempt() {
    this.onAttempt?.({tries: this.tries, confidence: this.confidence, missed: this.missed.slice(),
      assist: this.assist, asked: [...this.asked], hintsShown: this.legacyHints});
  }

  get graded() { return GRADED.has(this.step.kind); }
  get kind() { return this.step.kind; }
  // Steps answered by picking one option.
  get picks() { const s = this.step; return s.kind === 'choice' || s.kind === 'example' || (s.kind === 'predict' && (s.input || 'choice') === 'choice'); }
  get types() { const s = this.step; return s.kind === 'numeric' || (s.kind === 'predict' && s.input === 'numeric'); }

  render() {
    const { step, ctx } = this;
    this.headEl = h('div', { class: 'step-head' });
    this.figureEl = h('div', { class: 'step-figure' });
    this.answerEl = h('div', { class: 'step-answer' });
    this.bodyEl = h('div', { class: 'step-body prose', html: renderMd(val(step.body, ctx)) });
    this.widgetEl = h('div', { class: 'step-widget' });
    this.liveEl = h('div', { class: 'step-live prose' });
    this.inputEl = h('div', { class: 'step-input' });
    this.hintEl = h('div', { class: 'step-hints' });
    this.fbEl = h('div', { class: 'step-feedback', 'aria-live': 'polite' });
    if (this.frame) this.headEl.append(riddleFrame(this.frame));
    if (this.showPhase && step.phase) this.headEl.append(h('p', { class: 'eyebrow', text: PHASE_LABEL[step.phase] || step.phase }));
    if (step.title) this.headEl.append(h('h2', { class: 'step-title', html: renderInline(val(step.title, ctx)) }));
    this.headEl.append(this.bodyEl);
    if (step.fitReport) this.headEl.append(svmReport(val(step.fitReport, ctx)));
    this.figureEl.append(this.widgetEl, this.liveEl);
    this.answerEl.append(this.inputEl, this.hintEl, this.fbEl);
    this.el.append(this.headEl);
    if (step.widget) this.el.append(this.figureEl);
    this.el.append(this.answerEl);

    if (step.widget) {
      const spec = widgetSpec(step, ctx);
      this.spec = spec;
      this.widget = spec.def.create(this.widgetEl, spec.params, { emit: st => this.onWidget(st) });
      if (this.wstate === null) this.wstate = this.widget.getState();
      this.updateLive();
      this.updateInstrument = mountInstrument(this);
      // Reuse the same SVG and its coordinate transforms. Zoom is purely
      // presentational and must never emit a response or recreate the widget.
      const plot = this.widgetEl.querySelector(':is(.fnplot,.dagw) > .w-plot');
      if (plot) {
        const zoom = button('Enlarge plot', () => {
          const large = plot.classList.toggle('enlarged');
          zoom.textContent = large ? 'Fit plot' : 'Enlarge plot';
          if (large) plot.tabIndex = 0;
          else plot.removeAttribute('tabindex');
        }, 'small ghost plot-zoom');
        plot.before(zoom);
      }
    }
    if (step.plan || (step.phase === 'transfer' && step.kind === 'choice')) {
      this.buildPlan();
    } else if (step.kind === 'example') this.buildExample();
    else if (this.picks) this.buildChoice();
    else if (this.types) this.buildNumeric();
    else if (step.kind === 'order') this.buildOrder();
    else if (step.kind === 'table') { this.buildTable(); mountPlates(this); }
    else if (step.kind === 'recall') this.buildRecall();
    if (!this.planning && this.graded && (this.picks || this.types)) this.buildConfidence();
    if (step.kind === 'explore') {
      if (step.goal) this.inputEl.append(h('div', { class: 'goal' }, h('span', { class: 'goal-tag', text: 'Goal' }), h('span', { class: 'goal-text', html: renderInline(val(step.goal, ctx)) })));
      if (!step.done) this.pass(true);
      else this.checkExplore();
    }
    if (step.reflection) {
      const {question, choices, correct, reason} = step.reflection;
      const feedback = h('p', {role:'status'});
      const options = choices.map((label,i) => button(label, () => {
        options.forEach((b,j) => b.setAttribute('aria-pressed', String(i === j)));
        feedback.textContent = (i === correct ? 'Yes. ' : 'Look again. ') + reason;
      }, 'ghost'));
      this.inputEl.append(h('fieldset', {class:'reading-check'},
        h('legend', {}, 'Optional · Check your reasoning'), h('p', {}, question), options, feedback));
    }
    if (step.kind === 'read' || step.kind === 'recap') this.pass(true);
  }

  updateLive() {
    if (this.step.live) this.liveEl.innerHTML = renderMd(val(this.step.live, this.ctx, this.wstate) || '');
  }

  onWidget(st) {
    this.wstate = st;
    this.updateLive();
    this.updateInstrument?.(st);
    if (this.step.kind === 'explore') this.checkExplore();
    this.onChange();
  }

  checkExplore() {
    if (!this.step.done || !this.wstate) return;
    if (this.passed) {
      // Refresh only the reading, without replaying the reward or moving focus.
      const text = exploreReading(this.step, this.ctx, this.wstate);
      if (text !== this.exploreText) {
        this.exploreText = text;
        const html = renderMd(text);
        this.fbEl.querySelector('.feedback-body').innerHTML = html;
        if (this.spokenFeedback) this.spokenFeedback.innerHTML = html;
      }
      return;
    }
    const g = grade(this.step, this.ctx, this.wstate);
    if (g.ok) {
      this.exploreText = g.feedback || 'Goal reached.';
      this.showFeedback(true, this.exploreText, 'Goal reached');
      this.pass(!this.revealed);
    }
  }

  // ---- inputs ---------------------------------------------------------------
  // Compose before seeing the alternatives. The draft stays in this view.
  buildPlan() {
    this.planning = true;
    this.hintEl.hidden = true;
    const prompt = this.step.plan || 'What’s your answer, and why? You can jot down a thought or go straight to the options.';
    this.draft = h('textarea', { class: 'recall', rows: 3, placeholder: this.step.plan ? 'Write your plan here' : 'Optional notes', 'aria-label': prompt });
    this.draft.addEventListener('input', () => this.onChange());
    this.inputEl.append(h('label', { class: 'plan' }, prompt,
      this.graded ? h('small', { class: 'muted' }, 'Only your answer after this plan is scored.') : null, this.draft));
  }

  commitPlan() {
    this.hintEl.hidden = false;
    this.planning = false;
    this.draft.readOnly = true;
    if (!this.draft.value.trim()) this.draft.parentElement.hidden = true;
    if (this.ctx.caseNotes) this.ctx.caseNotes.plan = this.draft.value;
    if (this.picks) this.buildChoice();
    else this.buildNumeric();
    this.buildConfidence();
    this.restoreReplies();
    this.onChange();
    (this.numEl || this.optDisplay.find(b => !b.disabled)).focus();
  }

  buildChoice() {
    const opts = optionsOf(this.step, this.ctx);
    // Options are shown in a fixed pseudo-random order per step (so the right answer is not always first);
    // indices everywhere else still refer to the order written in the lesson. `keepOrder: true` opts out.
    const perm = this.step.keepOrder ? opts.map((_, i) => i) : new RNG(`${this.lesson.id}#${this.index}#options`).permutation(opts.length);
    const place = new Map(perm.map((optIndex, pos) => [optIndex, pos]));
    this.optEls = opts.map((o, i) => {
      const b = h('button', { class: 'option', type: 'button', 'data-index': i },
        h('span', { class: 'option-key', 'aria-hidden': 'true' }, String(place.get(i) + 1)),
        h('span', { class: 'option-text', html: renderInline(val(o.text, this.ctx)) }),
        h('span', { class: 'option-mark', 'aria-hidden': 'true' }));
      b.addEventListener('click', () => { if (!this.passed && !b.disabled) { this.response = i; this.optEls.forEach(e => { e.classList.toggle('selected', e === b); e.setAttribute('aria-pressed', e === b); }); this.onChange(); } });
      return b;
    });
    this.optDisplay = perm.map(i => this.optEls[i]);
    this.inputEl.append(h('div', { class: 'options', role: 'group', 'aria-label': 'Answer options' }, this.optDisplay));
  }

  // A worked example: the solution appears one line at a time, then the learner
  // says why a step is valid (self-explanation), choosing among justifications.
  buildExample() {
    this.lines = val(this.step.lines, this.ctx) || [];
    this.linesShown = 0;
    this.linesEl = h('ol', { class: 'example-lines' });
    this.headEl.append(this.linesEl);
    this.context = h('details', { class: 'case-plan' }, h('summary', {}, 'Reopen the problem'), this.bodyEl.cloneNode(true));
  }

  showLine() {
    if (this.linesShown >= this.lines.length) return;
    const li = h('li', { class: 'example-line prose', html: renderMd(val(this.lines[this.linesShown], this.ctx)) });
    this.linesEl.append(li);
    this.linesShown++;
    if (this.linesShown === this.lines.length) {
      this.inputEl.append(this.context, h('div', { class: 'example-ask prose', html: renderMd(val(this.step.ask, this.ctx) || 'Why is this valid?') }));
      this.buildChoice();
    }
    requestAnimationFrame(() => (this.linesShown === this.lines.length ? this.inputEl : li).scrollIntoView({ block: 'nearest', behavior: 'smooth' }));
  }

  buildNumeric() {
    const step = this.step;
    this.numEl = h('input', { class: 'numeric', type: 'text', inputmode: 'decimal', autocomplete: 'off', placeholder: step.placeholder || 'Number or fraction', 'aria-label': 'answer' });
    this.numEl.addEventListener('input', () => { this.response = this.numEl.value; this.onChange(); });
    this.inputEl.append(h('div', { class: 'numeric-row' }, step.prefix ? h('span', { class: 'unit', html: renderInline(step.prefix) }) : null, this.numEl, step.unit ? h('span', { class: 'unit', html: renderInline(step.unit) }) : null));
  }

  buildOrder() {
    const items = val(this.step.items, this.ctx);
    this.order = shuffledOrder(this.step, this.ctx, this.lesson.id, this.index);
    this.orderEl = h('ol', { class: 'order' });
    this.inputEl.append(this.orderEl);
    const draw = () => {
      clear(this.orderEl);
      this.order.forEach((itemIdx, pos) => {
        const move = d => {
          if (this.passed) return;
          const j = pos + d;
          if (j < 0 || j >= this.order.length) return;
          [this.order[pos], this.order[j]] = [this.order[j], this.order[pos]];
          draw();
          const row = this.orderEl.children[j];
          const same = row.querySelector(d < 0 ? '.up' : '.down');
          (same.disabled ? row.querySelector('button:enabled') : same).focus();
          this.onChange();
        };
        this.orderEl.append(h('li', { class: `order-item${itemIdx === this.placed ? ' placed' : ''}` },
          h('span', { class: 'order-text', html: renderInline(items[itemIdx]) }),
          h('span', { class: 'order-btns' },
            h('button', { class: 'btn small ghost up', type: 'button', 'aria-label': 'move up', disabled: pos === 0, onClick: () => move(-1) }, '↑'),
            h('button', { class: 'btn small ghost down', type: 'button', 'aria-label': 'move down', disabled: pos === this.order.length - 1, onClick: () => move(1) }, '↓'))));
      });
      this.response = this.order.slice();
    };
    this.drawOrder = draw;
    draw();
  }

  buildTable() {
    const step = this.step, cells = val(step.cells, this.ctx);
    const rows = val(step.rows, this.ctx) || [], cols = val(step.cols, this.ctx) || [];
    // The active question owns one table. Associate only the given headings
    // with an input, never a neighbouring answer or the grading target.
    const rowId = i => 'answer-row-' + i, colId = j => 'answer-col-' + j;
    this.cellEls = cells.map((row, i) => row.map((c, j) => {
      if (!c) return null;
      if (c.given) return h('span', { class: 'given', text: c.text ?? num(c.value, c.digits ?? 3) });
      const headings = [rows[i] && rowId(i), cols[j] && colId(j)].filter(Boolean);
      const inp = h('input', { class: 'numeric cell', type: 'text', inputmode: 'decimal', autocomplete: 'off',
        'aria-label': `Row ${i + 1}, column ${j + 1}`, 'aria-describedby': headings.join(' ') || null });
      inp.addEventListener('input', () => { this.response = this.readTable(); this.onChange(); });
      return inp;
    }));
    this.inputEl.append(h('table', { class: 'grid2 fill' },
      cols.length ? h('thead', {}, h('tr', {}, rows.length ? h('th', {}) : null, cols.map((c, j) => h('th', { id: colId(j), scope: 'col', html: renderInline(c) })))) : null,
      h('tbody', {}, cells.map((row, i) => h('tr', {}, rows.length ? h('th', { id: rowId(i), scope: 'row', html: renderInline(rows[i] ?? '') }) : null, row.map((c, j) => h('td', {}, this.cellEls[i][j])))))));
  }

  readTable() { return this.cellEls.map(row => row.map(e => (e && e.tagName === 'INPUT' ? e.value : null))); }

  // Free recall: write from memory, then compare with a model answer and rate yourself.
  buildRecall() {
    if (this.ctx.caseNotes?.plan) this.inputEl.append(h('details', { class: 'case-plan' },
      h('summary', {}, 'Revisit your original plan'), h('p', {}, this.ctx.caseNotes.plan)));
    this.compared = false;
    this.textEl = h('textarea', { class: 'recall', rows: 4, placeholder: 'Write what you remember. You’ll compare it with a model answer and rate it yourself.', 'aria-label': 'your answer from memory' });
    this.textEl.addEventListener('input', () => { this.response = this.textEl.value; this.onChange(); });
    this.inputEl.append(this.textEl);
  }

  compare() {
    this.compared = true;
    this.textEl.readOnly = true;
    this.showFeedback('neutral', val(this.step.model, this.ctx) || '', 'Model answer');
    this.optEls = RATINGS.map((r, i) => {
      const b = h('button', { class: 'btn rating', type: 'button', 'data-rating': r.value }, h('span', { class: 'option-key', 'aria-hidden': 'true' }, String(i + 1)), r.label);
      b.addEventListener('click', () => { if (!this.passed) this.rate(r.value); });
      return b;
    });
    this.optDisplay = this.optEls;
    this.fbEl.append(h('div', { class: 'ratings', role: 'group', 'aria-label': 'How did your answer compare?' }, h('span', { class: 'confidence-label', text: 'How did your answer compare?' }), this.optEls));
  }

  rate(value) {
    this.rating = value;
    this.optEls.forEach(b => b.classList.toggle('selected', b.dataset.rating === value));
    this.pass(value === 'got');
  }

  // Optional: how sure the learner is before checking. Certain-and-wrong answers return soonest in review.
  buildConfidence() {
    this.confBtns = CONFIDENCE.map(c => {
      const b = h('button', { class: 'chip', type: 'button', 'aria-pressed': 'false', 'data-confidence': c.value }, c.label);
      b.disabled = Boolean(this.tries);
      b.setAttribute('aria-pressed', String(c.value === this.confidence));
      b.addEventListener('click', () => {
        if (this.tries || this.passed) return;
        this.confidence = this.confidence === c.value ? null : c.value;
        this.confBtns.forEach(e => e.setAttribute('aria-pressed', String(e.dataset.confidence === this.confidence)));
      });
      return b;
    });
    this.confEl = h('div', { class: 'confidence', role: 'group', 'aria-label': 'How sure are you? Optional.' }, h('span', { class: 'confidence-label', text: 'How sure are you? (optional)' }), this.confBtns);
    this.inputEl.append(this.confEl);
  }

  // ---- actions --------------------------------------------------------------
  get canCheck() {
    const k = this.step.kind;
    if (this.passed) return false;
    if (this.planning) return !this.step.plan || Boolean(this.draft.value.trim());
    if (k === 'example' && this.linesShown < this.lines.length) return true;
    if (k === 'recall') return !this.compared && Boolean(this.textEl.value.trim());
    if (this.picks) return this.response !== null;
    if (this.types) return Boolean(this.numEl?.value.trim());
    if (k === 'table') return this.cellEls.flat().every(e => !e || e.tagName !== 'INPUT' || e.value.trim());
    return k === 'order' || k === 'interact';
  }

  get primaryLabel() {
    if (this.passed) return 'Continue';
    if (this.planning) return this.picks ? 'Show options' : 'Use this plan';
    const k = this.step.kind;
    if (k === 'example' && this.linesShown < this.lines.length) return this.linesShown ? 'Next line' : 'Show the first line';
    return { predict: 'Check prediction', explore: 'Continue', recall: 'Compare answers' }[k] || 'Check';
  }

  check() {
    if (this.passed) return null;
    const step = this.step;
    if (step.kind === 'explore') return null;
    if (!this.canCheck) return null;
    if (this.planning) { this.commitPlan(); return null; }
    if (step.kind === 'example' && this.linesShown < this.lines.length) { this.showLine(); this.onChange(); return null; }
    if (step.kind === 'recall') { this.compare(); this.onChange(); return { ok: true }; }
    const response = step.kind === 'interact' ? this.widget.getState() : step.kind === 'table' ? this.readTable() : step.kind === 'order' ? this.order.slice() : this.types ? this.numEl.value : this.response;
    const g = grade(step, this.ctx, response);
    if (g.invalid) { this.showFeedback(false, 'Enter a number, for example `0.25`, `25%` or `1/4`.', 'Not a number'); return g; }
    this.tries++;
    this.confBtns?.forEach(b => { b.disabled = true; });
    if (step.kind === 'predict') {
      const truth = step.input === 'numeric' ? `The answer is **${num(g.target.value, step.digits ?? 3)}**. ` : '';
      this.markChoice(response, true);
      this.showFeedback(g.close ? true : 'neutral', `${truth}${g.why ? `${g.why} ` : ''}${g.feedback}`, g.close ? 'Good call' : 'What happens');
      this.pass(true);
      return g;
    }
    if (g.ok) {
      this.markChoice(response, true);
      this.showFeedback(true, [g.why, g.feedback].filter(Boolean).join(' ') || 'Correct.');
      this.pass(this.tries === 1 && !this.revealed);
    } else {
      this.firstTry = false;
      this.assist = null;
      if (g.misconception) this.missed.push(g.misconception);
      this.rememberAttempt();
      this.markChoice(response, false);
      if (step.kind === 'table') this.cellEls.forEach((row, i) => row.forEach((e, j) => e?.classList?.toggle('wrong', g.wrong.some(([a, b]) => a === i && b === j))));
      this.showFeedback(false, [g.why, g.feedback].filter(Boolean).join(' ') || 'Not yet. Try again.');
      if (this.tries >= MAX_TRIES_BEFORE_REVEAL && !this.picks) this.offerReveal();
    }
    return g;
  }

  markChoice(i, ok) {
    if (!this.optEls || typeof i !== 'number') return;
    const b = this.optEls[i];
    if (!b) return;
    b.classList.remove('selected');
    b.classList.add(ok ? 'right' : 'wrong');
    b.querySelector('.option-mark').textContent = ok ? ICON.right : ICON.wrong;
    if (!ok) { b.disabled = true; this.response = null; }
    if (this.step.kind === 'predict') {
      const opts = optionsOf(this.step, this.ctx);
      opts.forEach((o, j) => { if (o.correct) { this.optEls[j].classList.add('right'); this.optEls[j].querySelector('.option-mark').textContent = ICON.right; } });
      if (!opts[i]?.correct) { b.classList.remove('right'); b.classList.add('picked'); b.querySelector('.option-mark').textContent = 'your pick'; }
    }
  }

  offerReveal() {
    if (this.revealBtn) return;
    this.revealBtn = button('Show the answer', () => this.reveal(), 'small ghost');
    this.fbEl.append(this.revealBtn);
  }

  reveal() {
    this.revealed = true; this.firstTry = false; this.assist = null;
    const step = this.step, ctx = this.ctx;
    if (step.kind === 'numeric') { const t = numericTarget(step, ctx); this.numEl.value = num(t.min !== undefined ? (t.min + t.max) / 2 : t.value, step.digits ?? 4); }
    else if (step.kind === 'order') { this.order = this.order.map((_, i) => i); this.drawOrder(); }
    else if (step.kind === 'table') {
      const cells = val(step.cells, ctx);
      this.cellEls.forEach((row, i) => row.forEach((e, j) => {
        if (e?.tagName !== 'INPUT') return;
        const cell = cells[i][j];
        e.value = num(cell.value, cell.digits ?? 4);
        e.classList.remove('wrong');
      }));
    }
    else if (step.widget) { const patch = solutionPatch(step, ctx); if (patch) this.widget.setState(patch); }
    const g = grade(step, ctx, solve(step, ctx));
    this.showFeedback('neutral', g?.feedback || val(step.feedback?.right, ctx) || '', 'The answer');
    this.pass(false);
  }

  // ---- companions ---------------------------------------------------------------
  // A companion can be asked about a graded question that is still open.
  get canAsk() {
    return this.graded && !this.passed && !this.planning;
  }

  canAskCompanion(c) {
    return this.canAsk && c.left > 0 && !this.asked.has(c.id);
  }

  // Restore effects only when the answer controls exist. Leave the saved
  // scoring decision alone, including after an incorrect answer cleared it.
  restoreReplies() {
    if (!this.canAsk || !this.restoreHint) return;
    for (const id of this.asked) {
      const reply = this.restoreHint(id);
      if (reply) this.showReply(reply);
    }
  }

  showReply({ companion: c, hint }) {
    const remaining = c.left;
    const tag = hint.tier === 'joke' ? `${c.short} · Joke` : `${c.short} · Hint`;
    const reply = h('div', { class: `hint companion-hint tier-${hint.tier}`, tabindex: -1, role: 'group', 'aria-label': tag },
      h('span', { class: 'hint-tag companion-tag' }, c.portrait || null, h('span', { text: tag })),
      h('div', { class: 'prose', html: renderMd(hint.text) }),
      h('small', { class: 'muted' }, `${remaining} ${remaining === 1 ? 'hint' : 'hints'} left today`));
    this.hintEl.append(reply);
    const e = hint.effect || {};
    if (e.eliminate && this.optEls) for (const i of e.eliminate) {
      const b = this.optEls[i];
      if (!b) continue;
      b.disabled = true;
      b.classList.remove('selected');
      b.classList.add('struck');
      b.querySelector('.option-mark').textContent = 'crossed out';
      if (this.response === i) this.response = null;
    }
    if (e.bracket && this.numEl) this.numEl.placeholder = `${e.bracket[0]} to ${e.bracket[1]}`;
    if (e.first !== undefined && this.order) {
      this.placed = e.first;
      this.order = [e.first, ...this.order.filter(x => x !== e.first)];
      this.drawOrder();
    }
    if (e.fill && this.cellEls) {
      const [i, j, v] = e.fill, inp = this.cellEls[i]?.[j];
      if (inp && inp.tagName === 'INPUT') { inp.value = num(v, 4); inp.readOnly = true; inp.classList.add('filled'); this.response = this.readTable(); }
    }
    return reply;
  }

  companionHint(answer) {
    const { companion, hint } = answer;
    const reply = this.showReply(answer);
    this.asked.add(companion.id);
    if (hint.useful) this.assist = { companion: companion.id, tier: hint.tier };
    this.rememberAttempt();
    this.onChange();
    // The question card may scroll independently of the action buttons.
    reply.focus({ preventScroll: true });
    reply.scrollIntoView({ block: 'nearest' });
  }

  // State is carried by an icon and a word as well as colour.
  showFeedback(kind, mdText, label) {
    const cls = kind === true ? 'right' : kind === false ? 'wrong' : 'neutral';
    const word = label || (kind === true ? 'Correct' : kind === false ? 'Not quite' : 'Explanation');
    this.fbEl.replaceChildren(h('div', { class: `feedback ${cls}` },
      h('div', { class: 'feedback-tag' }, h('span', { class: 'feedback-icon', 'aria-hidden': 'true', text: ICON[cls] }), word),
      h('div', { class: 'feedback-body prose', html: renderMd(mdText) })));
    this.revealBtn = null;
    // in a scene the setter says it in the speech box instead
    if (this.onFeedback) { this.spokenFeedback = this.onFeedback(kind, mdText, word); return; }
    requestAnimationFrame(() => this.fbEl.scrollIntoView({ block: 'nearest', behavior: 'smooth' }));
  }

  pass(firstTry) {
    if (this.passed) return;
    this.passed = true;
    this.el.classList.add('passed');
    if (this.optEls) this.optEls.forEach(b => { b.disabled = true; });
    if (this.numEl) this.numEl.disabled = true;
    this.onPassed({
      index: this.index, id: stepKey(this.step, this.index), kind: this.step.kind, graded: this.graded, reviewable: REVIEWABLE.has(this.step.kind),
      firstTry: Boolean(firstTry) && this.firstTry, confidence: this.confidence, misconceptions: this.missed.slice(), rating: this.rating || null,
      assist: Boolean(firstTry) && this.firstTry ? this.assist : null, revealed: this.revealed,
    });
    this.onChange();
  }

  // ---- automation hooks (walk-through tests) --------------------------------
  autoWrong() {
    const step = this.step;
    if (!GRADED.has(step.kind) || this.passed) return null;
    const r = wrongResponse(step, this.ctx);
    if (r === null || r === -1) return null;
    this.apply(r, step.wrongExample ? val(step.wrongExample, this.ctx) : null);
    const g = this.check();
    return g ? { ok: g.ok, feedback: this.fbEl.textContent } : null;
  }

  autoSolve() {
    const step = this.step;
    if (this.passed) return { ok: true };
    if (step.kind === 'explore') {
      const patch = solutionPatch(step, this.ctx);
      if (patch) this.widget.setState(patch);
      return { ok: this.passed };
    }
    if (step.kind === 'recall') {
      this.textEl.value = 'From memory.'; this.response = this.textEl.value;
      this.check();
      this.rate('got');
      return { ok: this.passed, feedback: this.fbEl.textContent };
    }
    if (step.kind === 'example') while (this.linesShown < this.lines.length) this.showLine();
    this.apply(solve(step, this.ctx), solutionPatch(step, this.ctx));
    const g = this.check();
    return { ok: Boolean(g && g.ok) && this.passed, feedback: this.fbEl.textContent };
  }

  apply(response, patch) {
    if (this.planning) { this.draft.value = 'Test plan'; this.commitPlan(); }
    const step = this.step;
    if (this.picks) { this.optEls.forEach((e, i) => e.classList.toggle('selected', i === response)); this.response = response; }
    else if (this.types) { this.numEl.value = String(response); this.response = this.numEl.value; }
    else if (step.kind === 'order') { this.order = response.slice(); this.drawOrder(); }
    else if (step.kind === 'table') this.cellEls.forEach((row, i) => row.forEach((e, j) => { if (e && e.tagName === 'INPUT') e.value = String(response[i][j]); }));
    else if (step.kind === 'interact' && this.widget && patch) this.widget.setState(patch);
  }

  destroy() { try { this.widget?.destroy?.(); } catch {} this.el.remove(); }
}

// Runs a sequence of steps. `items` is a list of `{ lesson, ctx, index }`, or of
// `{ load: async () => ({ lesson, ctx, index }) }` for steps drawn from several
// lessons. In a mixed session the source lesson is named only after the answer,
// so the learner has to recognise which idea applies.
export class Player {
  // layout: 'page' (a standalone page) or 'scene' (inside the
  // world: the question on a card, the setter speaking below it; see scene()).
  constructor(container, { title, items, lesson = null, startAt = 0, mixed = false, finishLabel = 'Finish', onExit, onComplete, onStep, onFlag, onAnswer, game = null, layout = 'page', run = null, onAttempt = null, returnToGuardian = false }) {
    Object.assign(this, { container, title, items, lesson, mixed, finishLabel, onExit, onComplete, onStep, onFlag, onAnswer, game, layout, run, onAttempt });
    this.isScene = layout === 'scene';
    this.results = new Map();
    if (run) for (const it of items) {
      const key = it.key || stepKey(it.lesson.steps[it.index], it.index);
      if (run.results[key]) this.results.set(it, run.results[key]);
    }
    this.pos = Math.min(Math.max(0, startAt), items.length - 1);
    this.bar = h('div', { class: 'progress-bar', role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': items.length, 'aria-label': 'Progress through this commission' });
    this.stage = h('main', { class: 'lesson-stage' });
    const lead = game?.party?.()[0];
    this.askBtn = h('button', { type: 'button', class: 'btn ask', hidden: !lead,
      'aria-haspopup': 'dialog', 'aria-expanded': 'false', 'aria-keyshortcuts': 'A',
      onClick: () => this.toggleAsk() },
      lead && game.portrait?.(lead), 'Ask a companion', h('kbd', { 'aria-hidden': 'true' }, 'A'),
      h('span', { class: 'reply-spark', 'aria-hidden': 'true' }, '✦'));
    this.mainBtn = button('Check', () => this.primary(), 'primary');
    this.backBtn = button('Back', () => this.go(this.pos - 1), 'ghost');
    this.pageNumber = h('span');
    this.scoreLabel = h('span', { class: 'step-score' });
    this.counter = h('span', { class: 'step-counter' }, this.pageNumber, this.scoreLabel);
    this.nameEl = h('span', { class: 'lesson-name', text: title });
    const flag = h('button', { class: 'btn ghost small', type: 'button', title: 'Something on this step looks wrong? Leave a note.', onClick: () => this.flag() }, 'Flag');
    if (this.isScene) this.buildScene(flag);
    else this.root = h('div', { class: `lesson${mixed ? ' mixed' : ''}` },
      h('header', { class: 'lesson-head' },
        h('button', { class: 'btn ghost small', type: 'button', 'aria-label': returnToGuardian ? 'Return to the riddle' : 'Back to the island', onClick: () => this.onExit?.() }, returnToGuardian ? '← Riddle' : '← Island'),
        h('div', { class: 'lesson-title' }, this.nameEl, this.bar),
        this.counter, game?.aside || null, flag),
      this.stage,
      h('footer', { class: 'lesson-foot' }, this.backBtn, h('span', { class: 'spacer' }), this.askBtn, this.mainBtn));
    clear(container).append(this.root);
    this.keys = e => this.onKey(e);
    document.addEventListener('keydown', this.keys);
    this.buildBar();
    this.ready = this.show();
  }

  // ---- the scene layout -------------------------------------------------------
  // The top strip (progress, the foe, Leave), the riddle card (the step), and
  // the speech row: the setter's portrait, name plate and speech box, and the
  // choices. game.speaker(it) gives { name, art, voice }; game.react(it, kind)
  // gives the setter's reaction to a right or wrong answer.
  buildScene(flag) {
    this.portraitEl = h('div', { class: 'scene-portrait' });
    this.speakerEl = h('div', { class: 'vn-name' });
    this.speechEl = h('div', { class: 'scene-speech', 'aria-live': 'polite', tabindex: -1 });
    this.cardEl = h('div', { class: 'scene-card', tabindex: -1 }, this.stage);
    this.root = h('div', { class: `scene-lesson${this.mixed ? ' mixed' : ''}` },
      h('header', { class: 'scene-top' },
        h('div', { class: 'lesson-title' }, this.nameEl, this.bar),
        this.counter, this.game?.aside || null, flag,
        button('Leave', () => this.onExit?.(), 'ghost small')),
      this.cardEl,
      h('div', { class: 'scene-talk' }, this.portraitEl,
        h('div', { class: 'vn-box scene-box' }, this.speakerEl, this.speechEl),
        h('div', { class: 'scene-choices' }, this.backBtn, this.askBtn, this.mainBtn)));
  }

  focusScene() {
    const reading = this.root.classList.contains('talking') ? this.speechEl : this.cardEl;
    const button = this.mainBtn.getBoundingClientRect();
    const inView = button.top >= 0 && button.bottom <= Math.min(innerHeight, this.root.getBoundingClientRect().bottom);
    if (!this.mainBtn.disabled && inView) this.mainBtn.focus({ preventScroll: true });
    else reading.focus();
  }

  // The setter of this item steps in (only when it changes).
  setSpeaker(it) {
    const sp = this.game?.speaker?.(it) || null;
    this.speaker = sp;
    const key = sp ? `${sp.name}|${sp.art?.src || ''}|${sp.art?.fill || ''}` : '';
    if (key === this.speakerKey) return;
    this.speakerKey = key;
    clear(this.portraitEl);
    const pic = portraitOf(sp, 'scene-figure');
    if (pic) this.portraitEl.append(pic);
    this.root.classList.toggle('has-speaker', Boolean(pic));
    this.speakerEl.textContent = sp?.name || '';
    this.speakerEl.hidden = !sp?.name;
  }

  // Say something in the speech box: a line typed in the setter's voice, then
  // any rendered markdown (explanations, feedback) fading in below it.
  say({ lead = '', html = '', narr = false }) {
    this.typing?.finish();
    const leadEl = lead ? h('p', { class: `scene-lead${narr ? ' narr' : ''}`, 'aria-hidden': 'true' }) : null;
    const body = html ? h('div', { class: 'scene-said prose', html }) : null;
    if (body && lead) body.hidden = true;
    this.speechEl.replaceChildren(...[leadEl, body, h('p', { class: 'sr-only' }, lead)].filter(Boolean));
    if (lead) this.typing = typeInto(leadEl, lead, () => { if (body) { body.hidden = false; body.classList.add('fade-in'); } }, narr ? {} : this.speaker?.voice || {});
    this.speechEl.scrollTop = 0;
    return body;
  }

  // One segment per step. In a lesson the segments are grouped under their phase.
  buildBar() {
    clear(this.bar);
    this.segs = [];
    this.groups = [];
    const phases = this.lesson && !this.mixed && this.items.every(it => it.lesson?.steps[it.index]?.phase);
    if (!phases) {
      const row = h('span', { class: 'segs' });
      this.items.forEach(() => { const sg = h('span', { class: 'seg' }); this.segs.push(sg); row.append(sg); });
      this.bar.append(h('span', { class: 'phase' }, row));
      return;
    }
    let cur = null;
    this.items.forEach((it, i) => {
      const ph = it.lesson.steps[it.index].phase;
      if (!cur || cur.phase !== ph) {
        cur = { phase: ph, from: i, to: i, row: h('span', { class: 'segs' }) };
        cur.el = h('span', { class: 'phase', style: { flexGrow: 0 } }, h('span', { class: 'phase-label', text: PHASE_LABEL[ph] || ph }), cur.row);
        this.groups.push(cur);
        this.bar.append(cur.el);
      }
      cur.to = i;
      const sg = h('span', { class: 'seg' });
      this.segs.push(sg);
      cur.row.append(sg);
    });
    for (const g of this.groups) g.el.style.flexGrow = String(g.to - g.from + 1);
  }

  async show() {
    this.closeAsk();
    this.view?.destroy();
    this.view = null;
    clear(this.stage);
    let it = this.items[this.pos];
    if (it.load && !it.lesson) {
      try { Object.assign(it, await it.load()); } catch { it.failed = true; }
    }
    if (it.failed || !it.lesson?.steps[it.index]) { this.items.splice(this.pos, 1); this.buildBar(); if (this.pos < this.items.length) return this.show(); return this.finish(); }
    let frame = '';
    try { frame = this.game?.frame?.(it) || ''; } catch {}
    if (this.isScene) this.setSpeaker(it);
    const key = it.key || stepKey(it.lesson.steps[it.index], it.index);
    this.view = new StepView(this.stage, {
      attempt: this.run?.attempts[key], onAttempt: trace => { if (!this.results.has(it)) this.onAttempt?.(key, trace); },
      restoreHint: id => this.game?.restoreHint?.(id, it),
      instrument: this.game?.instrument,
      lesson: it.lesson, ctx: it.ctx, index: it.index, showPhase: !this.mixed, frame: this.isScene ? '' : frame,
      onFeedback: this.isScene ? (kind, md) => this.say({
        lead: this.game?.react?.(it, kind) || '', html: renderMd(md),
      }) : null,
      onPassed: r => {
        if (this.results.has(it)) return;
        const res = { ...r, lessonId: it.lesson.id, key: it.key };
        this.results.set(it, res);
        this.onAnswer?.(res, it);
      },
      onChange: () => this.sync(),
    });
    if (this.mixed && this.run?.results[key]) {
      this.view.hintEl.append(h('p',{class:'muted small'},'Your first result is saved. Answer again to continue.'));
    }
    this.stage.scrollTop = 0;
    if (this.isScene) this.sceneStep(frame);
    else window.scrollTo(0, 0);
    this.sync();
    if (this.isScene && this.root.isConnected) this.focusScene();
    this.onStep?.(it.index, this.pos);
  }

  // In a scene, explanations are spoken: a read or recap step with nothing to
  // do on the card moves its title and body into the speech box. Anything
  // else keeps the question on the card and the setter frames it.
  sceneStep(frame) {
    const v = this.view, step = v.step;
    this.cardEl.scrollTop = 0;
    const talkOnly = (step.kind === 'read' || step.kind === 'recap') && !step.widget && !v.inputEl.childNodes.length;
    this.root.classList.toggle('talking', talkOnly);
    const text = typeof frame === 'string' ? frame : frame?.text || '';
    if (talkOnly) {
      const title = step.title ? `<h3>${renderInline(val(step.title, v.ctx))}</h3>` : '';
      this.say({ lead: text, html: title + renderMd(val(step.body, v.ctx)) });
    } else this.say({ lead: text });
  }

  get index() { return this.items[this.pos]?.index; }

  sync() {
    const v = this.view, n = this.items.length;
    if (!v) return;
    this.segs.forEach((sg, i) => { sg.className = `seg${i < this.pos || (i === this.pos && v.passed) ? ' done' : ''}${i === this.pos ? ' current' : ''}`; });
    this.groups.forEach(g => g.el.classList.toggle('current', this.pos >= g.from && this.pos <= g.to));
    this.bar.setAttribute('aria-valuenow', this.pos + 1);
    this.pageNumber.textContent = `${this.pos + 1} / ${n}`;
    const scored = v.graded && !v.planning;
    this.scoreLabel.textContent = scored ? 'Scored' : 'Unscored';
    this.scoreLabel.classList.toggle('scored', scored);
    // Signal that someone can reply, even if every available reply is a joke.
    // Never use the subject here. In mixed sessions it must stay hidden.
    if (!this.askBtn.hidden) {
      const ready = v.canAsk && this.game.party().some(c => v.canAskCompanion(c));
      this.askBtn.classList.toggle('reply-ready', ready);
      if (ready) this.askBtn.setAttribute('aria-description', 'A scientist can reply with a hint or a joke.');
      else this.askBtn.removeAttribute('aria-description');
    }
    if (this.mixed) this.nameEl.textContent = v.passed ? `${this.title} · from “${v.lesson.title}”` : this.title;
    const last = this.pos === n - 1;
    this.mainBtn.textContent = v.passed ? (last ? this.finishLabel : 'Continue') : v.primaryLabel;
    this.mainBtn.disabled = v.passed ? false : v.step.kind === 'explore' ? true : !v.canCheck;
    this.backBtn.hidden = this.mixed || this.pos === 0;
  }

  // Keep the party in reach on reading and planning steps too. Opening the
  // roster never spends a hint. Only an eligible request does.
  toggleAsk() {
    if (this.picker) { this.closeAsk(); return; }
    const v = this.view, it = this.items[this.pos];
    if (!v || this.askBtn.hidden) return;
    const party = this.game.party();
    // In a mixed review or checkpoint the player has to identify the subject.
    const mixed = this.game.mode === 'review' || this.game.mode === 'checkpoint';
    const subject = !mixed && v.canAsk && this.game.subject?.(it);
    const help = v.planning ? `Finish planning and choose “${v.primaryLabel}” to ask for a hint.`
      : !v.graded ? 'Your party can help when you reach a scored question.'
      : v.passed ? 'You’ve answered this question. Ask again on the next scored question.'
      : 'Each reply uses one daily hint, including jokes. If you get a useful hint, your answer counts as assisted.';
    const pick = c => {
      if (!v.canAskCompanion(c)) return;
      const reply = this.game.ask(c.id, it);
      this.closeAsk();
      if (reply) v.companionHint(reply);
    };
    const picker = h('dialog', { class: 'companion-picker', 'aria-label': 'Ask a companion',
      onClose: () => { if (this.picker === picker) this.closeAsk(); } },
      h('header', {}, h('h2', {}, 'Ask a companion'), button('Close', () => this.closeAsk(), 'small ghost')),
      h('p', {}, help),
      mixed && v.canAsk ? h('p', {}, 'Choose the subject that fits. Other companions will tell a joke.') : null,
      party.map(c => {
        const used = v.asked.has(c.id);
        const action = used ? 'Already asked' : !c.left ? 'Back tomorrow' : !v.canAsk ? ''
          : !subject ? 'Ask' : c.type === subject ? 'Get hint' : 'Get joke';
        return h('button', { class: 'btn companion-pick', type: 'button', disabled: !v.canAskCompanion(c),
          onClick: () => pick(c) },
          this.game.portrait?.(c) || null,
          h('span', { class: 'companion-pick-name' }, c.short, ' · ', c.typeLabel,
            h('span', { class: 'companion-pick-meta' }, `${c.left} of ${c.max} left today`)),
          action ? h('span', { class: 'companion-pick-action' }, action) : null);
      }));
    this.picker = picker;
    this.root.append(picker);
    this.askBtn.setAttribute('aria-expanded', 'true');
    picker.showModal();
  }

  closeAsk() {
    if (!this.picker) return;
    this.picker.close();
    this.picker.remove();
    this.picker = null;
    this.askBtn.setAttribute('aria-expanded', 'false');
  }

  // Show something under the current step's feedback (a companion's attack).
  attach(node) {
    if (this.view && node) this.view.fbEl.append(node);
  }

  primary() {
    const v = this.view;
    if (!v) return;
    if (this.typing && !this.typing.done()) this.typing.finish();
    if (!v.passed) { v.check(); this.sync(); if (v.passed) this.mainBtn.focus(); return; }
    if (this.pos < this.items.length - 1) this.go(this.pos + 1);
    else this.finish();
  }

  go(i) {
    if (i < 0 || i >= this.items.length) return;
    this.pos = i;
    this.ready = this.show();
  }

  finish() {
    document.removeEventListener('keydown', this.keys);
    this.view?.destroy();
    this.view = null;
    this.onComplete?.(this.items.map(it => this.results.get(it)).filter(Boolean));
  }

  flag() {
    const it = this.items[this.pos];
    const note = window.prompt('What looks wrong or unclear on this step? Your note is saved locally for the next revision.');
    if (note && note.trim()) this.onFlag?.(it.lesson.id, it.index, note.trim(), it.checkpoint);
  }

  onKey(e) {
    if (e.defaultPrevented || e.metaKey || e.altKey || !this.view) return;
    if (this.picker) {
      if (e.key === 'Escape' || (!e.ctrlKey && e.key.toLowerCase() === 'a')) {
        e.preventDefault();
        e.stopPropagation();
        if (!e.repeat) this.closeAsk();
      }
      return;
    }
    const tag = e.target.tagName, typing = tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA';
    if (e.key === 'Enter') {
      if (tag === 'SELECT') return; // A menu owns Enter even when Continue is enabled.
      if (tag === 'TEXTAREA' && !e.ctrlKey) return;   // Enter is a new line there; Ctrl+Enter submits
      if ((tag === 'BUTTON' && e.target !== this.mainBtn) || tag === 'SUMMARY' || tag === 'A') return;
      if (!this.mainBtn.disabled) { e.preventDefault(); this.primary(); }
      return;
    }
    if (e.ctrlKey) return;
    if ((e.key === 'a' || e.key === 'A') && !this.askBtn.hidden &&
        (!typing || e.target.matches('input.numeric, input[type="range"]'))) {
      e.preventDefault();
      if (!e.repeat) this.toggleAsk();
      return;
    }
    if (typing && !(tag === 'INPUT' && e.target.type === 'range')) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation(); // The same key must not also dismiss the farewell or open the map menu.
      if (!e.repeat) this.onExit?.();
    }
    else if (/^[1-9]$/.test(e.key) && this.view.optEls) { const b = (this.view.optDisplay || this.view.optEls)[Number(e.key) - 1]; if (b && !b.disabled) b.click(); }
  }

  destroy() { this.closeAsk(); document.removeEventListener('keydown', this.keys); this.view?.destroy(); }
}
