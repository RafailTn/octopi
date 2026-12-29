#!/usr/bin/env node

// Validates every lesson without a browser, then the game's problem bank.
//
//   node tools/validate.mjs            all lessons
//   node tools/validate.mjs r08 f01    only ids containing these strings
//
//
// The game's copy of tools/validate.mjs: checks every lesson the same way (the
// bank checks need them), then the problem bank (game/problems/<track>/<lesson>.js),
// and writes game/problems/index.json. It never writes content/available.json;
// run tools/validate.mjs for that.
//
// Checks: schema, course-map consistency, the lesson template (phases in
// order, a prediction before the figure, a worked example, faded practice, a
// transfer item, free recall), deterministic setup, executable claims, that
// every piece of prose renders (maths included), that every graded step has
// explanations and hints, that the stated solution passes and a wrong response
// fails, and that widgets initialise with their parameters.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { renderMd, mathErrors } from '../../app/runtime/md.js';
import { KINDS, GRADED, REVIEWABLE, PHASES, val, grade, solve, wrongResponse, widgetSpec, optionsOf, numericTarget, fullWidgetState, solutionPatch } from '../../app/runtime/steps.js';
import { configure, loadLesson } from '../../app/runtime/lessons.js';
import { allLessons, BOOKS, tracks, unitEntries } from '../../content/course.js';
import { MISCONCEPTIONS } from '../../content/misconceptions.js';
import { present } from '../lib/records.js';
import { instantiate, seedFor } from '../lib/problems.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const filters = process.argv.slice(2).filter(a => !a.startsWith('--'));
const quiet = process.argv.includes('--quiet');

// Material from the retired research tracks must not come back.
const BANNED = /alpha_transpo|AlphaGenome|retrotranspos|transposable|subfamil|your (own )?screen|\bE\.repo\b|\bTE cop/i;
const VAULTS = path.join(process.env.HOME, 'Downloads', 'obsidian_vaults');

configure({
  fetchJson: async p => JSON.parse(fs.readFileSync(path.join(ROOT, 'content', p), 'utf8')),
  importLesson: (track, id) => import(pathToFileURL(path.join(ROOT, 'content', 'lessons', track, `${id}.js`)).href),
});

const course = allLessons();
const byId = new Map(course.map(l => [l.id, l]));
const results = [];
let appearances = 0;
const shelves = new Map();
for (const track of tracks) for (const unit of track.units) {
  for (const entry of unitEntries(track,unit)) if (entry) {
    if (!shelves.has(entry.id)) shelves.set(entry.id, []);
    shelves.get(entry.id).push(track.id);
  }
}

function stable(x) {
  return JSON.stringify(x, (k, v) => (typeof v === 'function' ? '[fn]' : typeof v === 'number' && !Number.isFinite(v) ? String(v) : v));
}

function checkText(errs, where, text) {
  if (text === undefined || text === null || text === '') return;
  const before = mathErrors.length;
  const html = renderMd(String(text));
  for (const e of mathErrors.slice(before)) errs.push(`${where}: maths does not compile: ${e.src} (${e.message.slice(0, 80)})`);
  const plain = html.replace(/<span class="katex">.*?<\/span><\/span><\/span>/gs, ' ').replace(/<annotation[^>]*>.*?<\/annotation>/gs, ' ').replace(/<[^>]+>/g, ' ');
  if (/\bundefined\b|\bNaN\b|\[object Object\]/.test(plain)) errs.push(`${where}: rendered text contains undefined/NaN/[object Object]`);
  if (/—/.test(String(text))) errs.push(`${where}: contains an em dash; rewrite the sentence`);
  if (/\$\{/.test(String(text))) errs.push(`${where}: contains an unevaluated \${...}`);
  // Maths outside dollar signs: a stray or missing $ leaves LaTeX showing as text.
  const outside = String(text).replace(/`[^`]*`/g, ' ').replace(/\$\$[\s\S]*?\$\$/g, ' ').replace(/\$[^$\n]*\$/g, ' ');
  if (/\$/.test(outside)) errs.push(`${where}: unbalanced $ (maths delimiters do not pair up)`);
  else if (/\\(times|frac|cdot|sqrt|beta|alpha|sigma|mu|lambda|theta|text|le|ge|approx|sum|begin)\b/.test(outside)) errs.push(`${where}: LaTeX command outside $...$`);
  if (/\$\$/.test(String(text).replace(/(^|\n)[ \t]*\$\$[^\n]*?\$\$[ \t]*(?=\n|$)/g, '$1').replace(/(^|\n\s*\n)\s*\$\$[\s\S]*?\$\$\s*(?=\n\s*\n|$)/g, '$1'))) errs.push(`${where}: display maths ($$...$$) must start and end on its own line`);
}

async function validate(meta) {
  const errs = [], warns = [];
  const file = path.join(ROOT, 'content', 'lessons', meta.track, `${meta.id}.js`);
  if (!fs.existsSync(file)) return { id: meta.id, missing: true, errs, warns };
  let lesson, ctx;
  try { ({ lesson, ctx } = await loadLesson(meta.track, meta.id)); }
  catch (err) { errs.push(`failed to load or set up: ${err.stack?.split('\n').slice(0, 3).join(' | ')}`); return { id: meta.id, errs, warns }; }

  if (lesson.id !== meta.id) errs.push(`id "${lesson.id}" does not match file name`);
  if (lesson.title !== meta.title) errs.push(`title "${lesson.title}" differs from course.js "${meta.title}"`);
  if (lesson.track !== meta.track) errs.push(`track "${lesson.track}" should be "${meta.track}"`);
  for (const p of lesson.prereqs || []) if (!byId.has(p)) errs.push(`unknown prerequisite ${p}`);
  if (!lesson.summary) errs.push('missing summary');
  if (!Array.isArray(lesson.sources) || !lesson.sources.length) warns.push('no sources listed');
  for (const s of lesson.sources || []) {
    if (s.repo) errs.push('source kind "repo" is no longer supported');
    if (s.book && !BOOKS[s.book]) errs.push(`unknown book "${s.book}" in sources (use ${Object.keys(BOOKS).join(', ')})`);
    if (s.book && !s.chapter) errs.push('a book source needs a chapter');
    if (s.note && fs.existsSync(VAULTS)) {
      const found = ['Statistical Rethinking', 'Causal Inference and Discovery (Molak)'].some(v => fs.existsSync(path.join(VAULTS, v, s.note.endsWith('.md') ? s.note : `${s.note}.md`)));
      if (!found) errs.push(`source note not found in the vaults: ${s.note}`);
    }
  }

  const tmpl = errs;
  const src = fs.readFileSync(file, 'utf8');
  const banned = src.match(BANNED);
  if (banned) errs.push(`mentions "${banned[0]}": examples from the retired research tracks must be replaced`);
  if (!lesson.question) tmpl.push('missing question (the one question this lesson answers, shown before it starts)');
  else checkText(errs, 'question', lesson.question);
  checkText(errs, 'summary', lesson.summary);

  // deterministic setup
  try {
    const again = (await loadLesson(meta.track, meta.id)).ctx;
    if (stable(again) !== stable(ctx)) errs.push('setup() is not deterministic (two runs differ); seed every RNG');
  } catch (err) { errs.push(`second setup failed: ${err.message}`); }

  (lesson.claims || []).forEach((c, i) => {
    try { if (!c(ctx)) errs.push(`claim ${i + 1} is false: ${c.toString().slice(0, 90)}`); }
    catch (err) { errs.push(`claim ${i + 1} threw: ${err.message}`); }
  });

  const steps = lesson.steps || [];
  if (steps.length < 5) errs.push(`only ${steps.length} steps; a lesson needs at least 5`);
  templateChecks(lesson, steps, tmpl, warns, ctx);
  if (steps.length > 16) warns.push(`${steps.length} steps is long; consider splitting`);
  if (steps.length && steps[steps.length - 1].kind !== 'recap') errs.push('last step must be a recap');
  const nGraded = steps.filter(s => GRADED.has(s.kind)).length;
  const nActive = steps.filter(s => s.kind !== 'read' && s.kind !== 'recap').length;
  if (nGraded < 2) errs.push(`only ${nGraded} graded steps; need at least 2`);
  if (nActive < Math.ceil(steps.length / 2)) warns.push(`only ${nActive} of ${steps.length} steps ask the learner to do something`);
  if (!steps.some(s => s.widget)) warns.push('no interactive widget in this lesson');
  let reads = 0;
  steps.forEach((s, i) => { reads = s.kind === 'read' ? reads + 1 : 0; if (reads === 3) warns.push(`steps ${i - 1}-${i + 1}: three read steps in a row`); });

  steps.forEach((step, i) => checkStep(step, `step ${i + 1} (${step.kind})`, ctx, lesson, errs, warns));
  // Exercise the actual in-game substitutions, including linked records.
  // Reuse the canonical setup so every variant sees the same samples.
  for (const island of shelves.get(meta.id) || []) {
    const local = present(lesson,island);
    const issues = [], notes = [];
    checkText(issues, 'question', local.question);
    templateChecks(local,local.steps,issues,notes,ctx);
    local.steps.forEach((s,i) => {
      checkStep(s, `step ${i+1} (${s.kind})`, ctx, local, issues, notes);
      // A question can require a plot or graph as evidence. Only allow
      // displaying the givens or selecting a dataset before commitment.
      if (s.kind === 'predict' && s.widget) {
        const {type,params} = widgetSpec(s,ctx);
        if (type === 'dag' && params.mode !== 'view') issues.push('interactive graph before prediction');
        for (const control of params.controls || []) {
          if (control.id !== 'set' || meta.id !== 'f11-correlation')
            issues.push('inspect prediction control for answer disclosure: '+control.id);
        }
      }
      if (s.phase!==steps[i].phase || s.support!==steps[i].support)
        issues.push(`step ${i+1} changed sequencing or support`);
    });
    errs.push(...issues.map(e=>island+' · '+e));
    warns.push(...notes.filter(e=>!warns.includes(e)).map(e=>island+' · '+e));
    appearances++;
  }
  return { id: meta.id, errs, warns, steps: steps.length };
}

// Every check on one step. Shared by lessons and the problem bank.
function checkStep(step, at, ctx, lesson, errs, warns) {
    try {
      if (!KINDS.includes(step.kind)) { errs.push(`${at}: unknown kind`); return; }
      const body = val(step.body, ctx);
      if (!body && step.kind !== 'explore') errs.push(`${at}: empty body`);
      checkText(errs, `${at} body`, body);
      checkText(errs, `${at} title`, val(step.title, ctx));
      (step.hints || []).forEach((h, j) => checkText(errs, `${at} hint ${j + 1}`, val(h, ctx)));
      if (String(body || '').split(/\s+/).length > 190) warns.push(`${at}: body is ${String(body).split(/\s+/).length} words; one idea per step`);

      let wdef = null, wstate = null;
      if (step.widget) {
        const spec = widgetSpec(step, ctx);
        wdef = spec.def;
        wstate = fullWidgetState(step, ctx, null);
        if (spec.type === 'code' && spec.params.file && !fs.existsSync(path.join(ROOT, 'content', 'snippets', spec.params.file))) errs.push(`${at}: snippet not found: ${spec.params.file}`);
        if (step.live) checkText(errs, `${at} live`, val(step.live, ctx, wstate));
      }

      if (GRADED.has(step.kind) && !(step.hints || []).length) errs.push(`${at}: graded step needs at least one hint`);

      if (step.kind === 'example') {
        const lines = val(step.lines, ctx);
        if (!Array.isArray(lines) || lines.length < 2) errs.push(`${at}: a worked example needs at least 2 lines`);
        else lines.forEach((l, j) => checkText(errs, `${at} line ${j + 1}`, val(l, ctx)));
        if (!val(step.ask, ctx)) errs.push(`${at}: a worked example needs "ask" (the self-explanation question)`);
        checkText(errs, `${at} ask`, val(step.ask, ctx));
      }
      if (step.kind === 'recall') {
        const model = val(step.model, ctx);
        if (!model) errs.push(`${at}: recall needs a model answer`);
        checkText(errs, `${at} model`, model);
      }
      if (step.kind === 'choice' || step.kind === 'example' || (step.kind === 'predict' && (step.input || 'choice') === 'choice')) {
        const opts = optionsOf(step, ctx);
        for (const o of opts) if (o.misconception && !MISCONCEPTIONS[o.misconception] && !(lesson.misconceptions || {})[o.misconception]) errs.push(`${at}: unknown misconception tag "${o.misconception}" (add it to the lesson's misconceptions field or use one from content/misconceptions.js)`);
        if (opts.some(o => o.correct && o.misconception)) errs.push(`${at}: the correct option carries a misconception tag`);
        if (opts.length < 2 || opts.length > 5) errs.push(`${at}: needs 2 to 5 options, has ${opts.length}`);
        if (opts.filter(o => o.correct).length !== 1) errs.push(`${at}: exactly one option must be correct`);
        opts.forEach((o, j) => {
          checkText(errs, `${at} option ${j + 1}`, val(o.text, ctx));
          if (!val(o.why, ctx)) errs.push(`${at}: option ${j + 1} has no "why"`);
          checkText(errs, `${at} option ${j + 1} why`, val(o.why, ctx));
        });
        const texts = opts.map(o => String(val(o.text, ctx)));
        if (new Set(texts).size !== texts.length) errs.push(`${at}: duplicate option text`);
      }
      if (step.kind === 'numeric' || (step.kind === 'predict' && step.input === 'numeric')) {
        const t = numericTarget(step, ctx);
        if (!Number.isFinite(t.value) && t.min === undefined) errs.push(`${at}: answer is not a finite number`);
        if (t.tol <= 1e-9 && !Number.isInteger(t.value)) errs.push(`${at}: non-integer answer needs a tolerance`);
        if (t.tol > Math.abs(t.value) * 0.5 && t.tol > 0.5 && step.kind === 'numeric') warns.push(`${at}: tolerance ${t.tol} is very loose for answer ${t.value}`);
      }
      if (step.kind === 'predict') {
        const rv = val(step.reveal, ctx, solve(step, ctx));
        if (!rv) errs.push(`${at}: predict step needs a reveal`);
        checkText(errs, `${at} reveal`, rv);
      }
      if (step.kind === 'order') {
        const items = val(step.items, ctx);
        if (!Array.isArray(items) || items.length < 3) errs.push(`${at}: order needs at least 3 items`);
        else items.forEach((it, j) => checkText(errs, `${at} item ${j + 1}`, it));
      }
      if (step.kind === 'table') {
        const cells = val(step.cells, ctx);
        if (!cells.flat().some(c => c && !c.given)) errs.push(`${at}: table has nothing to fill in`);
        for (const c of cells.flat()) if (c && !Number.isFinite(c.value)) errs.push(`${at}: table cell value is not finite`);
      }
      if (step.kind === 'interact') {
        if (!step.widget) errs.push(`${at}: interact needs a widget`);
        if (typeof step.check !== 'function') errs.push(`${at}: interact needs check(ctx, state)`);
        if (!step.solution) errs.push(`${at}: interact needs solution(ctx)`);
      }
      if (step.kind === 'explore') {
        if (!step.widget) errs.push(`${at}: explore needs a widget`);
        if (step.done) {
          if (!step.goal) errs.push(`${at}: explore with done() needs a goal`);
          if (!step.solution) errs.push(`${at}: explore with done() needs solution(ctx)`);
          if (step.done(ctx, wstate)) errs.push(`${at}: goal is already met in the widget's initial state`);
          const solved = fullWidgetState(step, ctx, solutionPatch(step, ctx));
          if (!step.done(ctx, solved)) errs.push(`${at}: solution does not reach the goal`);
          checkText(errs, `${at} goal`, val(step.goal, ctx));
          const fb = val(step.feedback?.right, ctx, solved);
          if (!fb) errs.push(`${at}: explore needs feedback.right explaining what was seen`);
          checkText(errs, `${at} feedback`, fb);
        }
      }

      if (GRADED.has(step.kind)) {
        const sol = solve(step, ctx);
        const g = grade(step, ctx, sol);
        if (!g.ok) errs.push(`${at}: the stated solution is graded wrong`);
        checkText(errs, `${at} feedback.right`, g.feedback);
        checkText(errs, `${at} why`, g.why);
        const wr = wrongResponse(step, ctx);
        if (wr === null || wr === -1) errs.push(`${at}: could not construct a wrong response`);
        else {
          const gw = grade(step, ctx, wr);
          if (gw.ok) errs.push(`${at}: ${step.kind === 'interact' ? 'the initial widget state (or wrongExample) already passes check()' : 'a wrong response is graded right'}`);
          checkText(errs, `${at} feedback.wrong`, gw.feedback);
          if (step.kind !== 'choice' && !gw.feedback && !gw.why) errs.push(`${at}: needs feedback.wrong (or a msg from check)`);
        }
        if (step.kind !== 'choice' && !g.feedback && !g.why) errs.push(`${at}: needs feedback.right`);
      }
    } catch (err) {
      errs.push(`${at}: threw ${err.stack?.split('\n').slice(0, 2).join(' | ')}`);
    }
}

// The lesson template. Phases must appear in order, each with its minimum content.
function templateChecks(lesson, steps, errs, warns, ctx) {
  const idx = steps.map(s => PHASES.indexOf(s.phase));
  if (idx.some(i => i < 0)) { errs.push(`every step needs a phase (${PHASES.join(', ')}); missing or unknown on step ${idx.findIndex(i => i < 0) + 1}`); return; }
  for (let i = 1; i < idx.length; i++) if (idx[i] < idx[i - 1]) { errs.push(`step ${i + 1}: phase "${steps[i].phase}" comes after "${steps[i - 1].phase}"; phases run ${PHASES.join(' → ')}`); break; }
  const of = ph => steps.filter(s => s.phase === ph);
  if (!of('hook').some(s => s.kind === 'predict')) errs.push('the hook phase needs a predict step: the learner commits to a guess before seeing anything');
  if (steps[0] && steps[0].kind !== 'predict' && steps[0].kind !== 'read') errs.push('the lesson should open with the concrete problem (read) or the prediction itself');
  if (steps[0]?.kind === 'read' && steps[1]?.kind !== 'predict') errs.push('the prediction must come no later than step 2');
  if (!of('explore').some(s => s.widget && (s.kind === 'explore' || s.kind === 'interact'))) errs.push('the explore phase needs an explore or interact step with a figure that tests the prediction');
  if (!of('name').length) errs.push('the name phase is missing: state the idea and map the formula to the figure');
  if (!of('example').some(s => s.kind === 'example')) errs.push('the example phase needs a worked example (kind "example")');
  const practice = of('practice').filter(s => GRADED.has(s.kind));
  if (practice.length < 2) errs.push(`the practice phase needs at least 2 graded steps, has ${practice.length}`);
  if (practice.length && practice.every(s => s.support)) errs.push('at least one practice step must be unsupported (no support: true)');
  if (!of('transfer').some(s => GRADED.has(s.kind))) errs.push('the transfer phase needs a graded step in a new setting');
  const recap = of('recap');
  if (!recap.some(s => s.kind === 'recall')) errs.push('the recap phase needs a recall step before the summary');
  steps.forEach((s, i) => {
    if (s.support && s.phase !== 'practice') errs.push(`step ${i + 1}: support: true belongs to practice steps only`);
    if (s.kind === 'explore' && !s.done) errs.push(`step ${i + 1}: an explore step needs a goal and done(): no free play`);
    if (s.kind === 'read' && s.phase !== 'hook' && s.phase !== 'name' && s.phase !== 'recap' && s.phase !== 'explore') warns.push(`step ${i + 1}: a read step in the ${s.phase} phase; that phase is for doing`);
  });
  const ids = new Set();
  steps.forEach((s, i) => {
    if (!REVIEWABLE.has(s.kind)) return;
    if (!s.id || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(s.id)) errs.push(`step ${i + 1} (${s.kind}): needs a stable id in kebab-case (review items are keyed by it)`);
    else if (ids.has(s.id)) errs.push(`step ${i + 1}: duplicate step id "${s.id}"`);
    ids.add(s.id);
  });
  if (steps.length < 9) errs.push(`${steps.length} steps is too few for the template; expect 10 to 15`);
  const tagged = steps.flatMap(s => { try { const o = typeof s.options === 'function' ? s.options(ctx) : s.options; return Array.isArray(o) ? o : []; } catch { return []; } }).filter(o => o && o.misconception && o.misconception !== 'slip').length;
  if (!tagged) warns.push('no wrong option names a misconception; build distractors from the mistakes people actually make');
  if (!(lesson.sources || []).some(s => s.book || s.text)) errs.push('sources need a book chapter (or text for Foundations)');
}

const targets = course.filter(l => !filters.length || filters.some(f => l.id.startsWith(f)));
for (const meta of targets) results.push(await validate(meta));

// lesson files that are not in the course map
for (const track of fs.readdirSync(path.join(ROOT, 'content', 'lessons'))) {
  for (const f of fs.readdirSync(path.join(ROOT, 'content', 'lessons', track))) {
    const id = f.replace(/\.js$/, '');
    if (!f.endsWith('.js')) continue;
    if (!byId.has(id)) results.push({ id, errs: ['file is not listed in content/course.js'], warns: [] });
    else if (byId.get(id).track !== track) results.push({ id, errs: [`file is in ${track}/ but course.js puts it in ${byId.get(id).track}/`], warns: [] });
  }
}

for (const t of tracks) for (const u of t.units) unitEntries(t, u).forEach((l, i) => { if (!l) results.push({ id: `${t.id}: ${u.title}`, errs: [`entry ${i + 1} links to a lesson that is not in the course`], warns: [] }); });

// ---- the problem bank ----------------------------------------------------------
// Every problem, for several seeds, goes through the same step checks as a lesson,
// and must also: be graded, give at least two hints, cite a source, and (for a
// template) actually vary from seed to seed.
const BANKS = path.join(ROOT, 'game', 'problems');
const SEEDS = 12;
const bankIndex = {};
const bankResults = [];

async function validateBank(track, id, file) {
  const errs = [], warns = [];
  const meta = byId.get(id);
  if (!meta) return { id, errs: ['bank for a lesson that is not in content/course.js'], warns, n: 0 };
  if (meta.track !== track) errs.push(`bank is in ${track}/ but the lesson is in ${meta.track}/`);
  let bank, lesson;
  try { bank = (await import(pathToFileURL(file).href)).default; } catch (err) { return { id, errs: [`failed to load: ${err.message}`], warns, n: 0 }; }
  try { ({ lesson } = await loadLesson(meta.track, id)); } catch { lesson = { steps: [] }; }
  if (bank.lesson !== id) errs.push(`"lesson" is "${bank.lesson}", should be "${id}"`);
  const banned = fs.readFileSync(file, 'utf8').match(BANNED);
  if (banned) errs.push(`mentions "${banned[0]}"`);
  const problems = Array.isArray(bank.problems) ? bank.problems : [];
  if (!problems.length) errs.push('no problems');
  else if (problems.length < 4) warns.push(`only ${problems.length} problems; aim for 4 to 6`);
  const context = { misconceptions: { ...(lesson.misconceptions || {}), ...(bank.misconceptions || {}) } };
  const lessonBodies = new Set(lesson.steps.map(st => { try { return String(val(st.body, {})); } catch { return ''; } }));
  const ids = new Set();
  for (const p of problems) {
    const at = `problem ${p.id || '?'}`;
    if (!p.id || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(p.id)) errs.push(`${at}: needs an id in kebab-case`);
    else if (ids.has(p.id)) errs.push(`${at}: duplicate id`);
    ids.add(p.id);
    if (Boolean(p.step) === Boolean(p.make)) { errs.push(`${at}: give exactly one of step (fixed) or make (template)`); continue; }
    const sources = p.sources || bank.sources || [];
    if (!sources.length) errs.push(`${at}: no sources (on the problem or the bank)`);
    for (const src of sources) if (src.book && !BOOKS[src.book]) errs.push(`${at}: unknown book "${src.book}"`);
    const seeds = p.make ? Array.from({ length: SEEDS }, (_, k) => seedFor(id, p.id, k)) : ['fixed'];
    const seen = new Set();
    for (const seed of seeds) {
      const where = p.make ? `${at} (seed ${seed.split('#').pop()})` : at;
      let step;
      try { step = instantiate(p, seed); } catch (err) { errs.push(`${where}: threw ${err.message}`); continue; }
      if (stable(step) !== stable(instantiate(p, seed))) errs.push(`${where}: not deterministic for one seed`);
      if (!GRADED.has(step.kind)) { errs.push(`${where}: kind "${step.kind}" is not graded`); continue; }
      if ((step.hints || []).length < 2) errs.push(`${where}: a bank problem needs at least two hints`);
      if (lessonBodies.has(String(val(step.body, {})))) errs.push(`${where}: repeats a question from the lesson word for word`);
      const before = errs.length;
      checkStep(step, where, {}, context, errs, warns);
      seen.add(stable({ b: val(step.body, {}), a: step.answer, o: step.options, c: step.cells }));
      if (errs.length > before + 3) break;   // one seed's errors are enough
    }
    if (p.make && seen.size < 2) errs.push(`${at}: a template gives the same problem for every seed; use step for a fixed problem`);
  }
  return { id, errs, warns: [...new Set(warns)], n: problems.length, track };
}

if (fs.existsSync(BANKS)) for (const track of fs.readdirSync(BANKS)) {
  const dir = path.join(BANKS, track);
  if (!fs.statSync(dir).isDirectory()) continue;
  for (const f of fs.readdirSync(dir).sort()) {
    if (!f.endsWith('.js')) continue;
    const id = f.replace(/\.js$/, '');
    if (filters.length && !filters.some(x => id.startsWith(x))) continue;
    bankResults.push(await validateBank(track, id, path.join(dir, f)));
  }
}

let bad = 0, ok = 0, missing = 0, steps = 0;
for (const r of results) {
  if (r.missing) { missing++; continue; }
  if (r.errs.length) {
    bad++;
    console.log(`\n✗ ${r.id}`);
    for (const e of r.errs) console.log(`    error: ${e}`);
  } else { ok++; steps += r.steps || 0; if (!quiet) console.log(`✓ ${r.id} (${r.steps} steps)`); }
  if (!quiet || r.errs.length) for (const w of r.warns) console.log(`    warning: ${w}`);
}

console.log(`\n${ok} valid (${steps} steps), ${bad} with errors, ${missing} not written yet, of ${course.length} in the course.`);

console.log(`${appearances} game appearances checked, including linked records.`);
let bankBad = 0, bankProblems = 0;
for (const r of bankResults) {
  if (r.errs.length) {
    bankBad++;
    console.log(`\n✗ bank ${r.id}`);
    for (const e of r.errs) console.log(`    error: ${e}`);
  } else {
    bankProblems += r.n;
    bankIndex[r.id] = { track: r.track, count: r.n };
    if (!quiet) console.log(`✓ bank ${r.id} (${r.n} problems)`);
  }
  if (!quiet || r.errs.length) for (const w of r.warns) console.log(`    warning: ${w}`);
}
if (!filters.length && fs.existsSync(BANKS)) fs.writeFileSync(path.join(BANKS, 'index.json'), JSON.stringify({ lessons: bankIndex }, null, 1) + '\n');
if (bankResults.length) console.log(`${bankResults.length - bankBad} problem banks valid (${bankProblems} problems), ${bankBad} with errors.`);
process.exit(bad || bankBad ? 1 : 0);
