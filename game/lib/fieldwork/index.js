// Fieldwork: optional experiments that stand on the islands. Each is tried in
// the same order: say what you expect, run it, look at what happened, read why,
// then answer one question from memory and, once the related lesson is
// finished, one that carries the idea somewhere else. On a later visit it opens
// with a question about last time.
//
// Fieldwork is for intuition. It gives no ink, deals no damage and is never
// counted towards a lesson, mastery or review; the journal only notes that a
// site has been tried. The numbers come from models.js, which is tested.

import { h, clear, button } from '../../../app/runtime/dom.js';
import * as M from './models.js';

const fmt = (v, d = 2) => Number(v).toFixed(d);
const css = name => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

// ---- the panel a site runs in ------------------------------------------------------
// api: say(text, cls), ask(prompt, options) -> index, press(label) -> void,
// canvas(w, h) -> { el, g, w, h }, row(...nodes), col (palette)
export function openSite(host, site, ctx) {
  const body = h('div', { class: 'field-body' });
  const closeBtn = button('Leave', () => { alive = false; ctx.close(); }, 'ghost small');
  closeBtn.dataset.close = '1';
  let alive = true;
  clear(host).append(h('div', { class: 'field', role: 'dialog', 'aria-label': `Fieldwork: ${site.title}` },
    h('div', { class: 'field-head' }, h('div', {}, h('p', { class: 'field-kicker' }, 'Fieldwork'), h('h2', {}, site.title)), closeBtn), body));
  host.hidden = false;
  const add = node => { body.append(node); node.scrollIntoView?.({ block: 'nearest' }); return node; };
  const col = { text: css('--text-strong') || '#ddd', soft: css('--text-soft') || '#999', line: css('--line-strong') || '#777', accent: css('--accent-mark') || '#e66', ok: css('--ok') || '#8c8', note: css('--note') || '#dc8', s2: css('--s2') || '#8ad', s3: css('--s3') || '#c9f', bg: css('--well') || '#222' };
  const api = {
    col,
    say: (text, cls = '') => add(h('p', { class: `field-say ${cls}`.trim() }, text)),
    stage: name => add(h('h3', { class: 'field-stage' }, name)),
    row: (...nodes) => add(h('div', { class: 'field-row' }, nodes)),
    // a question with a few answers; resolves with the index chosen
    ask: (prompt, options) => new Promise(resolve => {
      const opts = options.map((text, i) => button(text, () => {
        for (const b of opts) b.disabled = true;
        opts[i].classList.add('chosen');
        resolve(i);
      }, 'ghost'));
      add(h('div', { class: 'field-ask' }, h('p', { class: 'field-prompt' }, prompt), h('div', { class: 'field-options' }, opts)));
      opts[0].focus({ preventScroll: true });
    }),
    // a button to press before going on
    press: label => new Promise(resolve => { const b = button(label, () => { b.disabled = true; resolve(); }, 'primary'); add(h('div', { class: 'field-row' }, b)); b.focus({ preventScroll: true }); }),
    canvas(w, hgt, label) {
      const dpr = Math.min(2, window.devicePixelRatio || 1), el = h('canvas', { class: 'field-plot', role: 'img', 'aria-label': label });
      el.width = w * dpr; el.height = hgt * dpr; el.style.aspectRatio = `${w} / ${hgt}`;
      const g = el.getContext('2d'); g.scale(dpr, dpr);
      add(el);
      return { el, g, w, h: hgt };
    },
    // was the answer right: one plain line
    verdict: (right, yes, no) => api.say(right ? yes : no, right ? 'field-right' : 'field-wrong'),
  };
  const runs = ctx.state.runs || 0;
  (async () => {
    if (runs > 0 && site.again) {
      api.stage('Before you run it again');
      const a = site.again, i = await api.ask(a.prompt, a.options);
      api.verdict(i === a.answer, `Yes. ${a.why}`, `Not quite: ${a.options[a.answer]}. ${a.why}`);
      await api.press('Run it again');
    }
    const out = await site.run(api, `${site.id}#${runs}`);
    if (!alive) return;
    api.stage('From memory');
    const r = site.recall(out), ri = await api.ask(r.prompt, r.options);
    api.verdict(ri === r.answer, `Yes. ${r.why}`, `Not quite: ${r.options[r.answer]}. ${r.why}`);
    let applied = false;
    if (ctx.lessonDone(site.lesson)) {
      api.stage('Somewhere else');
      const t = site.apply, ti = await api.ask(t.prompt, t.options);
      api.verdict(ti === t.answer, `Yes. ${t.why}`, `Not quite: ${t.options[t.answer]}. ${t.why}`);
      applied = true;
    } else api.say(`This is the idea behind “${ctx.titleOf(site.lesson)}”. Its keeper teaches it properly; come back afterwards and there is one more question here.`, 'field-note');
    ctx.record({ runs: runs + 1, applied: applied || Boolean(ctx.state.applied) });
    api.say('Noted in your field journal. Fieldwork is for getting a feel for an idea; the keeper will teach it in full.', 'field-note');
    const done = button('Back to the island', () => ctx.close(), 'primary');
    done.dataset.close = '1';
    add(h('div', { class: 'field-row' }, done));
    done.focus({ preventScroll: true });
  })().catch(err => { console.error(err); api.say('Something went wrong with this instrument. Nothing was recorded.', 'field-wrong'); });
}

// ---- drawing helpers ---------------------------------------------------------------
function axes(p, { x0, x1, y0, y1, xl = '', yl = '', xt = [], yt = [] }, col) {
  const { g, w, h: H } = p, L = 44, R = 12, T = 12, B = 34;
  const X = v => L + ((v - x0) / (x1 - x0)) * (w - L - R), Y = v => H - B - ((v - y0) / (y1 - y0)) * (H - T - B);
  g.clearRect(0, 0, w, H);
  g.strokeStyle = col.line; g.fillStyle = col.soft; g.lineWidth = 1; g.font = '12px system-ui, sans-serif';
  g.beginPath(); g.moveTo(L, T); g.lineTo(L, H - B); g.lineTo(w - R, H - B); g.stroke();
  g.textAlign = 'center'; g.textBaseline = 'top';
  for (const t of xt) { g.beginPath(); g.moveTo(X(t), H - B); g.lineTo(X(t), H - B + 4); g.stroke(); g.fillText(String(t), X(t), H - B + 6); }
  g.textAlign = 'right'; g.textBaseline = 'middle';
  for (const t of yt) { g.beginPath(); g.moveTo(L - 4, Y(t)); g.lineTo(L, Y(t)); g.stroke(); g.fillText(String(t), L - 6, Y(t)); }
  g.textAlign = 'center'; g.textBaseline = 'bottom'; g.fillText(xl, (L + w - R) / 2, H - 2);
  g.save(); g.translate(11, (T + H - B) / 2); g.rotate(-Math.PI / 2); g.textBaseline = 'middle'; g.fillText(yl, 0, 0); g.restore();
  return { X, Y };
}
const dot = (g, x, y, r, fill, stroke) => { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fillStyle = fill; g.fill(); if (stroke) { g.strokeStyle = stroke; g.lineWidth = 1; g.stroke(); } };
const cross = (g, x, y, r, colr) => { g.strokeStyle = colr; g.lineWidth = 2; g.beginPath(); g.moveTo(x - r, y - r); g.lineTo(x + r, y + r); g.moveTo(x + r, y - r); g.lineTo(x - r, y + r); g.stroke(); };

// ---- the sites -----------------------------------------------------------------------
export const SITES = [
  {
    id: 'long-run', title: 'Shells at the tide pool', lesson: 'f01-randomness',
    async run(api, seed) {
      const { col } = api, r = M.longRun(seed);
      api.say('Every wave that reaches this pool leaves a shell behind. Some land hollow side up, some do not, and nobody can say which way the next will fall.');
      api.stage('Say what you expect');
      const guess = await api.ask('You will watch 10 waves, then 100, then 1,000, and each time note the share of shells that landed hollow side up. What will that share do?', [
        'Jump about as much after 1,000 waves as after 10', 'Settle towards one value, with smaller and smaller jumps', 'Reach one value exactly and stay on it']);
      api.stage('Watch');
      const p = api.canvas(560, 240, 'The share of shells hollow side up, against the number of waves watched');
      const draw = (n, reveal) => {
        const ticks = [1, 10, 100, 1000], { X, Y } = axes(p, { x0: 0, x1: 3, y0: 0, y1: 1, xl: 'waves watched', yl: 'share hollow side up', xt: [], yt: [0, 0.5, 1] }, col);
        p.g.fillStyle = col.soft; p.g.textAlign = 'center'; p.g.textBaseline = 'top';
        for (const t of ticks) p.g.fillText(String(t), X(Math.log10(t)), p.h - 28);
        if (reveal) { p.g.setLineDash([5, 4]); p.g.strokeStyle = col.note; p.g.beginPath(); p.g.moveTo(X(0), Y(r.p)); p.g.lineTo(X(3), Y(r.p)); p.g.stroke(); p.g.setLineDash([]); }
        p.g.strokeStyle = col.accent; p.g.lineWidth = 2; p.g.beginPath();
        for (let i = 0; i < n; i++) { const x = X(Math.log10(i + 1)), y = Y(r.running[i]); i ? p.g.lineTo(x, y) : p.g.moveTo(x, y); }
        p.g.stroke();
        dot(p.g, X(Math.log10(n)), Y(r.running[n - 1]), 4, col.accent, col.text);
      };
      const seen = {};
      for (const n of [10, 100, 1000]) {
        await api.press(`Watch ${n === 10 ? 'ten' : n === 100 ? 'a hundred' : 'a thousand'} waves`);
        draw(n, false);
        seen[n] = r.running[n - 1];
        api.say(`After ${n.toLocaleString('en')} waves: ${Math.round(seen[n] * n).toLocaleString('en')} hollow side up, a share of ${fmt(seen[n], 3)}.`);
      }
      draw(1000, true);
      api.stage('What happened');
      api.verdict(guess === 1, 'As you expected, the share settled.', guess === 0 ? 'The share did not keep jumping: it settled.' : 'The share settled, but not onto one value exactly.');
      api.say(`The dashed line is this pool's long-run share, ${fmt(r.p)}. No single shell could be predicted, and still the share closed in on it: ${fmt(seen[10], 3)}, then ${fmt(seen[100], 3)}, then ${fmt(seen[1000], 3)}.`);
      api.say(`The typical gap between the share and ${fmt(r.p)} is √(0.3 × 0.7 ÷ n): about ${fmt(M.shareSd(r.p, 10), 3)} after 10 waves, ${fmt(M.shareSd(r.p, 100), 3)} after 100 and ${fmt(M.shareSd(r.p, 1000), 3)} after 1,000. A hundred times the waves, a tenth of the gap. It never has to land on ${fmt(r.p)} exactly.`);
      return {};
    },
    recall: () => ({ prompt: 'To halve the typical gap between the share and its long-run value, how many times as many waves do you need?', options: ['Twice as many', 'Four times as many', 'Ten times as many'], answer: 1, why: 'The gap shrinks with the square root of the number of trials, and √4 = 2.' }),
    apply: { prompt: 'A fair coin has come up heads six times running. What does the long-run share of one half say about the seventh flip?', options: ['Tails is due, to even things up', 'Nothing new: heads is still one half', 'Heads is on a run, so it is more likely'], answer: 1, why: 'The share settles because later flips swamp the early ones, not because the coin makes up for them.' },
    again: { prompt: 'Last time the share of shells settled as you watched more waves. Did it have to reach its long-run value exactly?', options: ['Yes, after enough waves', 'No: it only gets close, and closer on average'], answer: 1, why: 'The typical gap shrinks like one over the square root of n; it need never be zero.' },
  },
  {
    id: 'two-nets', title: 'Two ways to net the bay', lesson: 'f06-sampling-variation',
    async run(api, seed) {
      const { col } = api;
      api.say('The question is what share of the fish in this bay are striped. The bay has two waters: the shallows by the stage, thick with striped fish, and the deep water beyond, four fifths of the bay, where they are few.');
      api.say('You can net from the stage, which is easy and reaches only the shallows. Or you can row out and net at spots drawn by lot over the whole bay.');
      api.stage('Say what you expect');
      const guess = await api.ask('Suppose 20 fish netted from the stage give a shaky answer. What will 200 fish from the stage give?', [
        'An answer nearer the bay\'s true share', 'A steadier answer, as far from the truth as before', 'An answer further from the truth']);
      api.stage('Cast the nets');
      const p = api.canvas(560, 230, 'Share of striped fish in each cast, for four ways of netting');
      const rows = [['stage', 20, 'Stage, 20 fish'], ['stage', 200, 'Stage, 200 fish'], ['lot', 20, 'By lot, 20 fish'], ['lot', 200, 'By lot, 200 fish']];
      const casts = rows.map(() => []);
      const draw = reveal => {
        const { g, w } = p, L = 128, R = 16;
        const X = v => L + v * (w - L - R);
        g.clearRect(0, 0, p.w, p.h);
        g.font = '12px system-ui, sans-serif'; g.textBaseline = 'middle';
        rows.forEach(([how, , name], i) => {
          const y = 28 + i * 44;
          g.fillStyle = col.soft; g.textAlign = 'right'; g.fillText(name, L - 10, y);
          g.strokeStyle = col.line; g.lineWidth = 1; g.beginPath(); g.moveTo(X(0), y); g.lineTo(X(1), y); g.stroke();
          for (const s of casts[i]) dot(g, X(s), y, 5, how === 'stage' ? col.s3 : col.s2, col.text);
        });
        g.fillStyle = col.soft; g.textAlign = 'center'; g.textBaseline = 'top';
        for (const t of [0, 0.25, 0.5, 0.75, 1]) g.fillText(String(t), X(t), 28 + 4 * 44 - 18);
        g.fillText('share striped in the cast', X(0.5), p.h - 16);
        if (reveal) { g.setLineDash([5, 4]); g.strokeStyle = col.note; g.lineWidth = 2; g.beginPath(); g.moveTo(X(M.bayShare()), 8); g.lineTo(X(M.bayShare()), 28 + 3 * 44 + 14); g.stroke(); g.setLineDash([]); }
      };
      draw(false);
      const cast = round => rows.forEach(([how, n], i) => casts[i].push(M.castNet(`${seed}#${i}#${round}`, how, n).share));
      await api.press('Cast each net once');
      cast(0); draw(false);
      await api.press('Cast each four more times');
      for (let round = 1; round < 5; round++) cast(round);
      draw(false);
      const avg = i => casts[i].reduce((s, v) => s + v, 0) / casts[i].length;
      api.say(`Five casts each. From the stage the casts averaged ${fmt(avg(0))} with 20 fish and ${fmt(avg(1))} with 200. By lot they averaged ${fmt(avg(2))} and ${fmt(avg(3))}.`);
      await api.press('Count the whole bay');
      draw(true);
      api.stage('What happened');
      api.verdict(guess === 1, 'As you expected: steadier, and no nearer.', 'More fish from the stage made the answer steadier, not truer.');
      api.say(`The dashed line is the true share, ${fmt(M.bayShare())}. Casts from the stage gather round ${fmt(M.netLaw('stage', 20).mean)}, the share in the shallows, however many fish are in the net: 200 fish only pack them tighter round the wrong value.`);
      api.say(`Casts by lot gather round the truth. With 20 fish they scatter by about ${fmt(M.netLaw('lot', 20).sd)} either way, with 200 by about ${fmt(M.netLaw('lot', 200).sd, 3)}. A bigger sample cures scatter. It does nothing for a sample taken from the wrong place.`);
      return {};
    },
    recall: () => ({ prompt: 'Which of these does a larger sample shrink?', options: ['The scatter from one sample to the next', 'The error from sampling only part of the population', 'Both'], answer: 0, why: 'Scatter falls with the square root of the sample size. An error built into where the sample comes from stays the same size.' }),
    apply: { prompt: 'One poll has 50,000 answers from people who chose to fill in a form online. Another asked 800 people picked at random. Which tells you more about the whole public?', options: ['The 50,000: far more people', 'The 800: nobody chose themselves into it', 'They are worth about the same'], answer: 1, why: 'The 50,000 are the stage net: a great many fish from one kind of water. The 800 scatter by a few points and centre on the truth.' },
    again: { prompt: 'Last time, what did netting ten times as many fish from the stage do to the answer?', options: ['Moved it to the true share', 'Made it steadier round the same wrong value'], answer: 1, why: 'The stage reaches only the shallows, whatever the size of the net.' },
  },
  {
    id: 'lighthouse-log', title: 'The log of the old light', lesson: 'm02-forking-data',
    async run(api, seed) {
      const { col } = api, nights = M.logbook(seed), post = M.posteriors(nights);
      api.say('An old light stood here once, and on some nights its lamp was found out. The log gives each night\'s weather and how the lamp was found. Three explanations are pinned to the wall, each with how often it would leave the lamp out:');
      api.row(h('ul', { class: 'field-list' }, M.HYPOTHESES.map(q => h('li', {}, h('b', {}, q.name), `: out on ${Math.round(q.out.fog * 100)} in 100 foggy nights and ${Math.round(q.out.clear * 100)} in 100 clear ones.`))));
      api.stage('Say what you expect');
      const guess = await api.ask('Before opening the log: suppose a night reads "clear, lamp still lit". Which explanation does that count against most?', M.HYPOTHESES.map(q => q.name));
      api.stage('Read the log');
      api.say('All three start equally plausible, one third each.');
      const p = api.canvas(560, 200, 'How plausible each explanation is after the nights read so far');
      const list = api.row(h('ol', { class: 'field-log' }));
      const ol = list.querySelector('ol');
      const draw = k => {
        const { g, w } = p, L = 200, R = 50;
        g.clearRect(0, 0, p.w, p.h); g.font = '12px system-ui, sans-serif'; g.textBaseline = 'middle';
        M.HYPOTHESES.forEach((q, i) => {
          const y = 36 + i * 56, v = post[k][i];
          g.fillStyle = col.soft; g.textAlign = 'right'; g.fillText(q.name, L - 10, y);
          g.fillStyle = col.bg; g.fillRect(L, y - 14, w - L - R, 28);
          g.fillStyle = [col.s3, col.accent, col.s2][i]; g.fillRect(L, y - 14, (w - L - R) * v, 28);
          g.strokeStyle = col.line; g.strokeRect(L, y - 14, w - L - R, 28);
          g.fillStyle = col.text; g.textAlign = 'left'; g.fillText(fmt(v), w - R + 6, y);
        });
      };
      draw(0);
      const read = k => {
        const n = nights[k - 1];
        ol.append(h('li', {}, `${n.weather === 'fog' ? 'Fog' : 'Clear'}, lamp ${n.lamp === 'out' ? 'out' : 'lit'}. Each explanation is multiplied by ${M.HYPOTHESES.map(q => fmt(M.likelihood(q, n))).join(', ')}.`));
        draw(k);
      };
      for (let k = 1; k <= 3; k++) { await api.press(k === 1 ? 'Read the first night' : 'Read the next night'); read(k); }
      await api.press(`Read the other ${nights.length - 3} nights`);
      for (let k = 4; k <= nights.length; k++) read(k);
      api.stage('What happened');
      api.verdict(guess === 2, 'As you expected: the draught.', `It counts most against the draught. A clear night leaves the lamp lit with probability ${M.HYPOTHESES.map(q => fmt(1 - q.out.clear)).join(', ')} under the three explanations, and the draught's is the smallest.`);
      const last = post.at(-1), lead = last.indexOf(Math.max(...last));
      api.say(`After ${nights.length} nights the three stand at ${last.map(v => fmt(v)).join(', ')}: "${M.HYPOTHESES[lead].name}" leads.${lead === 1 ? '' : ' Twelve nights are few, and this log happens to favour it; a longer one would usually settle on the damp.'}`);
      api.say('Each night multiplied every explanation by how probable that night was under it, and then the three were scaled to add to 1 again. Nothing was ever struck out, and a night that all three make about equally probable hardly moved the bars.');
      return {};
    },
    recall: () => ({ prompt: 'A night that every explanation makes equally probable does what to the three bars?', options: ['Leaves them as they were', 'Pulls them back towards equal', 'Favours whichever leads'], answer: 0, why: 'All three are multiplied by the same number, and rescaling to add to 1 undoes it.' }),
    apply: { prompt: 'Two explanations stand at one half each. Then something is seen that is three times as probable under the first as under the second. Where does the first stand now?', options: ['0.60', '0.75', '0.90'], answer: 1, why: 'Three parts to one part: 3 ÷ (3 + 1) = 0.75.' },
    again: { prompt: 'Last time, how did one night in the log change the plausibility of an explanation?', options: ['It was multiplied by how probable that night was under it, then all were rescaled', 'It gained a point if the night agreed with it'], answer: 0, why: 'Multiply by the probability of what was seen, then rescale so the three add to 1.' },
  },
  {
    id: 'tide-gauge', title: 'The gauge house readings', lesson: 'm11-linear-regression',
    async run(api, seed) {
      const { col } = api, { old, fresh } = M.gauge(seed), best = M.leastSquares(old);
      api.say('The gauge house keeps two columns: how much rain fell upstream yesterday, and how high the water stood here today. Twelve readings are on the board.');
      const p = api.canvas(560, 300, 'Water level against rain upstream, with your line and the curve through every reading');
      const mine = { level: 3, rise: 0.3 };
      let showNew = false;
      const draw = () => {
        const { X, Y } = axes(p, { x0: 0, x1: 10, y0: 0, y1: 10, xl: 'rain upstream yesterday', yl: 'water level today', xt: [0, 2, 4, 6, 8, 10], yt: [0, 2, 4, 6, 8, 10] }, col), g = p.g;
        g.strokeStyle = col.s3; g.lineWidth = 1.5; g.beginPath();
        for (let x = 0; x <= 10.001; x += 0.05) { const y = Y(M.dotsAt(old, x)); x ? g.lineTo(X(x), y) : g.moveTo(X(x), y); }
        g.stroke();
        g.strokeStyle = col.accent; g.lineWidth = 2.5; g.beginPath(); g.moveTo(X(0), Y(M.lineAt(mine, 0))); g.lineTo(X(10), Y(M.lineAt(mine, 10))); g.stroke();
        for (const q of old) dot(g, X(q.x), Y(q.y), 4.5, col.text, col.bg);
        if (showNew) for (const q of fresh) cross(g, X(q.x), Y(q.y), 4.5, col.note);
      };
      const readout = h('p', { class: 'field-say' });
      const say = () => { readout.textContent = `Your line: level ${fmt(mine.level, 1)} with no rain, rising ${fmt(mine.rise)} for each unit of rain. It misses the twelve readings by ${fmt(M.miss(x => M.lineAt(mine, x), old))} on average; the thin curve through every reading misses them by 0.`; };
      const slider = (label, key, min, max, stepv) => {
        const input = h('input', { type: 'range', min, max, step: stepv, value: mine[key], 'aria-label': label });
        input.addEventListener('input', () => { mine[key] = Number(input.value); draw(); say(); });
        return h('label', { class: 'field-slider' }, h('span', {}, label), input);
      };
      api.stage('Draw your line');
      api.row(slider('Level with no rain', 'level', 0, 6, 0.1), slider('Rise per unit of rain', 'rise', 0, 1.5, 0.02));
      api.row(readout);
      draw(); say();
      await api.press('That is my line');
      api.stage('Say what you expect');
      const guess = await api.ask('Twelve new readings come in tomorrow. Which will miss them by less: your straight line, or the curve that passes through every one of the old readings?', ['My straight line', 'The curve through every old reading', 'About the same']);
      api.stage('The new readings');
      showNew = true; draw();
      const mMine = M.miss(x => M.lineAt(mine, x), fresh), mDots = M.miss(x => M.dotsAt(old, x), fresh), mBest = M.miss(x => M.lineAt(best, x), fresh);
      api.say(`The crosses are the new readings. Your line misses them by ${fmt(mMine)}. The curve through every old reading misses them by ${fmt(mDots)}. The straight line that fits the old readings best (level ${fmt(best.level, 1)}, rise ${fmt(best.rise)}) misses them by ${fmt(mBest)}.`);
      api.stage('What happened');
      const lineWon = mBest < mDots;
      api.verdict(guess === 0 && mMine < mDots, 'As you expected, the line did better on readings it had not seen.', mMine < mDots ? 'The line did better on the new readings, though it fitted the old ones worse.' : lineWon ? 'Your line was set a little off, so the curve beat it this time; the best-fitting straight line still beat the curve.' : 'This time the curve happened to do better. On most days it does not.');
      api.say(`The curve followed every wobble in the old readings, and the wobbles do not come back the same way. The line kept only the trend. The water here really does rise by ${fmt(M.GAUGE.rise)} for each unit of rain from a level of ${fmt(M.GAUGE.level, 1)}, with day-to-day noise of about ${fmt(M.GAUGE.noise, 1)}; no method can miss new readings by much less than that noise.`);
      return {};
    },
    recall: () => ({ prompt: 'What had the curve through every old reading learned that the straight line had not?', options: ['The noise in those twelve readings', 'The true trend', 'Nothing'], answer: 0, why: 'Fitting the old readings exactly means fitting their noise, which new readings do not share.' }),
    apply: { prompt: 'One model has 3 parameters, another 30, and the second fits the data in hand far better. What do you need to know before preferring it?', options: ['How each does on data that was not used to fit it', 'Which has the smaller error on the data in hand', 'Nothing more: the better fit wins'], answer: 0, why: 'More parameters always fit the data in hand better. The test is data the model has not seen.' },
    again: { prompt: 'Last time, which did better on the new readings on most days: a straight line, or the curve through every old reading?', options: ['The curve, since it fitted the old ones exactly', 'The line, since it kept only the trend'], answer: 1, why: 'The curve had fitted the noise as well as the trend.' },
  },
  {
    id: 'sluices', title: 'Two channels below the works', lesson: 'c01-confounding',
    async run(api, seed) {
      const { col } = api, seen = M.channels(`${seed}#seen`, 40);
      api.say('Two channels, A and B, run side by side below the works. The log has forty days of readings of both, taken with no one touching the sluices.');
      const p = api.canvas(560, 300, 'The level of channel B against the level of channel A');
      let set = [];
      const draw = () => {
        const { X, Y } = axes(p, { x0: 0, x1: 10, y0: 0, y1: 9, xl: 'level of channel A', yl: 'level of channel B', xt: [0, 2, 4, 6, 8, 10], yt: [0, 3, 6, 9] }, col);
        for (const r of seen) dot(p.g, X(r.a), Y(r.b), 4, col.s2, col.bg);
        for (const r of set) cross(p.g, X(r.a + r.jit), Y(r.b), 4, col.accent);
      };
      draw();
      api.say(`Each dot is a day. When A ran high, B ran high too: the correlation over the forty days is ${fmt(M.corr(seen))}.`);
      api.stage('Say what you expect');
      const guess = await api.ask('Now you wind sluice A by hand and hold channel A high, whatever the weather. What will channel B do?', ['Rise with A, as in the log', 'Go on as the weather sends it, ignoring A', 'Fall']);
      api.stage('Wind the sluice');
      const hold = async (level, name) => {
        await api.press(`Hold A ${name} for twenty days`);
        const rows = M.channels(`${seed}#${name}`, 20, level).map((r, i) => ({ ...r, jit: ((i % 5) - 2) * 0.07 }));
        set = [...set, ...rows]; draw();
        return M.meanB(rows);
      };
      const lowB = await hold(3, 'low'), highB = await hold(7, 'high');
      api.say(`The crosses are the days you set A by hand. With A held low, B averaged ${fmt(lowB)}. With A held high, B averaged ${fmt(highB)}.`);
      const hi = seen.filter(r => r.a > M.WORKS.a.base), lo = seen.filter(r => r.a <= M.WORKS.a.base);
      api.stage('What happened');
      api.verdict(guess === 1, 'As you expected, B took no notice of A.', 'B took no notice of A.');
      api.say('Above both channels is a reservoir that neither column of the log mentions. Rain fills it, and it feeds A and B alike.');
      api.say('This model has a common cause. It cannot settle what closing the historical tidal gates did on the night of the storm.');
      api.say(`In the log, on days when A was seen above its usual level B averaged ${fmt(M.meanB(hi))}, against ${fmt(M.meanB(lo))} on the other days: seeing A high told you it had rained, and rain raises B. Setting A high by hand tells you nothing about the rain, so B did not move. The pattern in the log was real. It was not A's doing.`);
      return {};
    },
    recall: () => ({ prompt: 'Which question could the forty days in the log answer?', options: ['What B is likely to be on a day A is seen to be high', 'What B will do if someone sets A high', 'Both'], answer: 0, why: 'The log records what happens when the weather sets both. It cannot say what happens when a hand sets one.' }),
    apply: { prompt: 'Fires attended by more fire engines do more damage. What would sending fewer engines do?', options: ['Reduce the damage', 'Not reduce it: the size of the fire drives both', 'Nothing can be said'], answer: 1, why: 'The size of the fire is the reservoir here: it sends for more engines and does more damage.' },
    again: { prompt: 'Last time, A and B rose and fell together in the log. Why did B not move when you set A by hand?', options: ['A common cause moved both, and your hand left it alone', 'You did not hold A for long enough'], answer: 0, why: 'The reservoir fed both channels. Setting A leaves the reservoir, and so B, as it was.' },
  },
  {
    id: 'beam-frame', title: 'The beam frame', lesson: 'mm06-linear-maps',
    async run(api, seed) {
      const { col } = api, target = M.targetFor(seed);
      api.say('A frame of brass rods carries a figure cut from slate. Two cranks set where the frame sends the two unit arrows: e₁, one step to the right, and e₂, one step up. The figure goes wherever they take it. The dashed outline on the wall is the shape to match.');
      api.stage('Say what you expect');
      const guess = await api.ask('How much must you know about a linear map of the plane to know where it sends every point?', ['Where it sends e₁ and e₂', 'Where it sends every corner of the figure', 'Where it sends any one point']);
      api.stage('Turn the cranks');
      const Mx = [[1, 0], [0, 1]];
      const p = api.canvas(420, 420, 'The figure as the frame now sends it, and the outline to match');
      const readout = h('p', { class: 'field-say' });
      const draw = () => {
        const g = p.g, c = p.w / 2, u = p.w / 7;
        const X = v => c + v * u, Y = v => c - v * u;
        g.clearRect(0, 0, p.w, p.h);
        g.strokeStyle = col.line; g.lineWidth = 0.6; g.globalAlpha = 0.6;
        for (let k = -3; k <= 3; k++) { g.beginPath(); g.moveTo(X(k), Y(-3.4)); g.lineTo(X(k), Y(3.4)); g.moveTo(X(-3.4), Y(k)); g.lineTo(X(3.4), Y(k)); g.stroke(); }
        g.globalAlpha = 1; g.lineWidth = 1.2; g.beginPath(); g.moveTo(X(0), Y(-3.4)); g.lineTo(X(0), Y(3.4)); g.moveTo(X(-3.4), Y(0)); g.lineTo(X(3.4), Y(0)); g.stroke();
        const shape = (Mm, stroke, fill, dash) => {
          g.beginPath(); M.FIGURE.forEach((q, i) => { const [x, y] = M.apply(Mm, q); i ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y)); }); g.closePath();
          if (fill) { g.fillStyle = fill; g.globalAlpha = 0.45; g.fill(); g.globalAlpha = 1; }
          g.setLineDash(dash || []); g.strokeStyle = stroke; g.lineWidth = 2; g.stroke(); g.setLineDash([]);
        };
        shape(target.M, col.note, null, [6, 5]);
        shape(Mx, col.text, col.s2);
        const arrow = (v, colr, name) => {
          g.strokeStyle = colr; g.fillStyle = colr; g.lineWidth = 2.5; g.beginPath(); g.moveTo(X(0), Y(0)); g.lineTo(X(v[0]), Y(v[1])); g.stroke();
          g.beginPath(); g.arc(X(v[0]), Y(v[1]), 4.5, 0, Math.PI * 2); g.fill();
          g.font = '600 13px system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'bottom'; g.fillText(name, X(v[0]) + 6, Y(v[1]) - 4);
        };
        arrow([Mx[0][0], Mx[1][0]], col.accent, 'e₁');
        arrow([Mx[0][1], Mx[1][1]], col.ok, 'e₂');
        readout.textContent = `e₁ goes to (${Mx[0][0]}, ${Mx[1][0]}) and e₂ to (${Mx[0][1]}, ${Mx[1][1]}). As a matrix, those are its columns: first row ${Mx[0][0]}, ${Mx[0][1]}; second row ${Mx[1][0]}, ${Mx[1][1]}. Areas are multiplied by ${M.det(Mx)}.${M.sameMap(Mx, target.M) ? ' The figure sits on the outline.' : ''}`;
      };
      let matched = null;
      const done = new Promise(resolve => { matched = resolve; });
      const crank = (label, i, j) => {
        const val = h('span', { class: 'field-crank-value' }, String(Mx[i][j]));
        const turn = d => () => { Mx[i][j] = Math.max(-2, Math.min(2, Mx[i][j] + d)); val.textContent = String(Mx[i][j]); draw(); if (M.sameMap(Mx, target.M)) matched(true); };
        const minus = button('−', turn(-1), 'ghost small'), plus = button('+', turn(1), 'ghost small');
        minus.setAttribute('aria-label', `${label}: one less`); plus.setAttribute('aria-label', `${label}: one more`);
        return h('span', { class: 'field-crank' }, h('span', {}, label), minus, val, plus);
      };
      api.row(crank('e₁ across', 0, 0), crank('e₁ up', 1, 0), crank('e₂ across', 0, 1), crank('e₂ up', 1, 1));
      api.row(readout);
      const show = button('Show me the setting', () => { for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) Mx[i][j] = target.M[i][j]; draw(); matched(false); }, 'link small');
      api.row(show);
      draw();
      const unaided = await done;
      show.disabled = true;
      api.stage('What happened');
      api.verdict(guess === 0, 'As you expected: two arrows were enough.', 'Two arrows were enough: where e₁ and e₂ go.');
      api.say(`${unaided ? 'You matched the outline' : 'The outline is matched'} with e₁ sent to (${target.M[0][0]}, ${target.M[1][0]}) and e₂ to (${target.M[0][1]}, ${target.M[1][1]}): ${target.name}. Every other point is so many steps of e₁ and so many of e₂, and the map keeps that recipe, so (x, y) goes to x times the first column plus y times the second.`);
      const d = M.det(target.M);
      api.say(`The determinant, here ${d}, is the factor by which areas grow${d < 0 ? '; the minus sign says the figure was turned over, as in a mirror' : ''}.`);
      return {};
    },
    recall: () => ({ prompt: 'A map sends e₁ to (2, 0) and e₂ to (1, 1). Where does it send the point (1, 2)?', options: ['(4, 2)', '(3, 1)', '(2, 2)'], answer: 0, why: 'One step of the first column plus two of the second: (2, 0) + 2 × (1, 1) = (4, 2).' }),
    apply: { prompt: 'A matrix has determinant 0. What has it done to the figure?', options: ['Flattened it onto a line or a point', 'Left it as it was', 'Turned it upside down'], answer: 0, why: 'Areas are multiplied by 0, so nothing with area is left: the two columns lie along one line.' },
    again: { prompt: 'Last time, what did the two columns of the matrix turn out to be?', options: ['Where the map sends e₁ and e₂', 'The lengths of the figure\'s sides'], answer: 0, why: 'The first column is the image of e₁, the second the image of e₂.' },
  },
];

export const siteById = id => SITES.find(s => s.id === id) || null;
