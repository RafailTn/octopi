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
  let plot, reading = false;
  const add = node => {
    body.append(node);
    if (!reading) node.scrollIntoView?.({ block: 'nearest' });
    return node;
  };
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
    press: label => new Promise(resolve => {
      const b = button(label, () => { b.disabled = true; resolve(); }, 'primary');
      add(h('div', { class: 'field-row' }, b));
      (reading ? plot : b).focus({ preventScroll: true });
    }),
    // Keep the last reading alongside its explanation. Both leave the panel
    // together for recall and stay together in the reopened transcript.
    results() {
      reading = true;
      body.append(plot);
      body.classList.add('field-results');
    },
    canvas(w, hgt, label) {
      plot = h('canvas', { class: 'field-plot', role: 'img', 'aria-label': label, tabindex: -1,
        style: w === hgt ? { aspectRatio: '1', maxWidth: 'clamp(240px, 45vh, 420px)' } : { height: hgt + 'px' } });
      add(plot);
      // Draw in CSS pixels. Resizing replays only the most recent painting,
      // never a simulation, a control action or a later reveal.
      const g = plot.getContext('2d');
      let repaint;
      const p = { el: plot, g, paint(fn) { repaint = fn; fn(); } };
      const resize = () => {
        const width = plot.clientWidth, height = plot.clientHeight;
        if (!width || !height || (p.w === width && p.h === height)) return;
        p.w = width; p.h = height;
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        plot.width = Math.round(width * dpr);
        plot.height = Math.round(height * dpr);
        g.setTransform(plot.width / width, 0, 0, plot.height / height, 0, 0);
        body.style.setProperty('--plot-height', plot.offsetHeight + 'px');
        repaint?.();
      };
      resize();
      new ResizeObserver(resize).observe(plot);
      return p;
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
    // Give the player time to read the explanation, then remove the worked
    // comparison until they commit an answer. Keep the experiment available.
    const closeNotes = api.press('Close the notes and try from memory');
    body.scrollTop += plot.getBoundingClientRect().top - body.getBoundingClientRect().top - 10;
    await closeNotes;
    if (!alive) return;
    reading = false;
    body.classList.remove('field-results');
    body.style.removeProperty('--plot-height');
    const notes = h('details', {class:'field-notes'}, h('summary', {}, 'Reopen the field notes'), h('div', {class:'field-transcript'}, ...body.childNodes));
    body.replaceChildren();
    api.stage('From memory');
    const r = site.recall(out), ri = await api.ask(r.prompt, r.options);
    api.verdict(ri === r.answer, `Yes. ${r.why}`, `Not quite: ${r.options[r.answer]}. ${r.why}`);
    body.append(notes);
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
function ticks(values, end, step) {
  const lo = Math.floor(Math.min(0, ...values) / step);
  const hi = Math.ceil(Math.max(end, ...values) / step);
  return Array.from({ length: hi - lo + 1 }, (_, i) => (lo + i) * step);
}
function axes(p, { xt, yt, xl, yl, formatX = String }, col) {
  const { g, w, h: H } = p, L = 47, R = 22, T = 14, B = 42;
  const x0 = xt[0], x1 = xt.at(-1), y0 = yt[0], y1 = yt.at(-1);
  const X = v => L + ((v - x0) / (x1 - x0)) * (w - L - R), Y = v => H - B - ((v - y0) / (y1 - y0)) * (H - T - B);
  g.clearRect(0, 0, w, H);
  g.strokeStyle = col.line; g.fillStyle = col.text; g.lineWidth = 1; g.font = '13px system-ui, sans-serif';
  g.save();
  g.globalAlpha = .28;
  for (const t of yt.slice(1)) { g.beginPath(); g.moveTo(L, Y(t)); g.lineTo(w - R, Y(t)); g.stroke(); }
  g.restore();
  g.beginPath(); g.moveTo(L, T); g.lineTo(L, H - B); g.lineTo(w - R, H - B); g.stroke();
  g.textAlign = 'center'; g.textBaseline = 'top';
  for (const t of xt) { g.beginPath(); g.moveTo(X(t), H - B); g.lineTo(X(t), H - B + 4); g.stroke(); g.fillText(formatX(t), X(t), H - B + 6); }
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
      api.say('Every wave that reaches this pool leaves a shell behind. Some land hollow side up, some do not, and nobody can say which way the next will fall. In this model the waves are independent and every shell has the same chance of landing hollow side up.');
      api.stage('Say what you expect');
      const guess = await api.ask('After 10, 100 and 1,000 waves, you’ll check the fraction of shells that landed hollow side up. How do you expect that fraction to change?', [
        'Jump about as much after 1,000 waves as after 10', 'Settle towards one value, with smaller and smaller jumps', 'Reach one value exactly and stay on it']);
      api.stage('Turn the wave drum');
      api.say('The keeper left three empty windows on the drum. Each turn continues the same count. Compare the lengths of the brass strips.');
      const stops = [10,100,1000];
      const register = h('div',{class:'wave-register','aria-live':'polite'});
      const strips = stops.map(n => {
        const bar = h('meter',{min:0,max:1,value:0,'aria-label':'Hollow share at '+n+' waves'});
        const value = h('span',{},'—');
        register.append(h('div',{},n.toLocaleString('en'),bar,value));
        return {bar,value};
      });
      const shells = h('div',{class:'wave-shells'});
      register.append(shells);
      api.row(register);
      const p = api.canvas(560, 240, 'The share of shells hollow side up, against the number of waves watched');
      const draw = (n, reveal) => p.paint(() => {
        const { X, Y } = axes(p, { xl: 'waves watched', yl: 'share hollow side up', xt: [0, 1, 2, 3], formatX: t => String(10 ** t), yt: [0, 0.5, 1] }, col);
        if (!n) return;
        if (reveal) { p.g.setLineDash([5, 4]); p.g.strokeStyle = col.note; p.g.beginPath(); p.g.moveTo(X(0), Y(r.p)); p.g.lineTo(X(3), Y(r.p)); p.g.stroke(); p.g.setLineDash([]); }
        p.g.strokeStyle = col.accent; p.g.lineWidth = 2; p.g.beginPath();
        for (let i = 0; i < n; i++) { const x = X(Math.log10(i + 1)), y = Y(r.running[i]); i ? p.g.lineTo(x, y) : p.g.moveTo(x, y); }
        p.g.stroke();
        dot(p.g, X(Math.log10(n)), Y(r.running[n - 1]), 4, col.accent, col.text);
      });
      draw(0, false);
      const seen = {};
      for (const [i,n] of stops.entries()) {
        await api.press(`Watch ${n === 10 ? 'ten' : n === 100 ? 'a hundred' : 'a thousand'} waves`);
        draw(n, false);
        seen[n] = r.running[n - 1];
        strips[i].bar.value = seen[n];
        strips[i].value.textContent = fmt(seen[n],3);
        shells.replaceChildren(...r.draws.slice(n-10,n).map(bit=>
          h('i',{'data-hollow':bit===1, 'aria-hidden':'true'})));
        shells.setAttribute('role','img');
        shells.setAttribute('aria-label','Last ten shells, '+r.draws.slice(n-10,n).map(bit=>bit?'hollow':'back').join(', '));
        api.say(`After ${n.toLocaleString('en')} waves: ${Math.round(seen[n] * n).toLocaleString('en')} hollow side up, a share of ${fmt(seen[n], 3)}.`);
      }
      draw(1000, true);
      api.results();
      api.stage('What happened');
      api.verdict(guess === 1, 'Yes. As the count grows, each new shell has less influence.', 'Each new shell changes the share by at most 1 divided by the new count.');
      api.say(`The dashed line is the long-run share, ${fmt(r.p)}. This run gave ${fmt(seen[10], 3)}, ${fmt(seen[100], 3)} and ${fmt(seen[1000], 3)}. The share can hit the line and move away again. It need not get closer at every stop.`);
      api.say(`The standard deviation of the share around ${fmt(r.p)} is √(0.3 × 0.7 ÷ n): about ${fmt(M.shareSd(r.p, 10), 3)} after 10 waves, ${fmt(M.shareSd(r.p, 100), 3)} after 100 and ${fmt(M.shareSd(r.p, 1000), 3)} after 1,000. A hundred times the waves gives a tenth of the standard deviation. It never has to land on ${fmt(r.p)} exactly.`);
      return {};
    },
    recall: () => ({ prompt: 'You want to halve the typical gap between the observed fraction and its long-run value. How many waves will you need compared with your first count?', options: ['Twice as many', 'Four times as many', 'Ten times as many'], answer: 1, why: 'The gap shrinks with the square root of the number of trials, and √4 = 2.' }),
    apply: { prompt: 'You flip a fair coin independently six times and get six heads. What can you say about the seventh flip?', options: ['Tails is due, to even things up', 'The chance of heads is still one half', 'Heads is on a run, so it is more likely'], answer: 1, why: 'The share settles because later flips swamp the early ones, not because the coin makes up for them.' },
    again: { prompt: 'Last time the share of shells settled as you watched more waves. Did it have to reach its long-run value exactly?', options: ['Yes, after enough waves', 'No: it only gets close, and closer on average'], answer: 1, why: 'The typical gap shrinks like one over the square root of n; it need never be zero.' },
  },
  {
    id: 'two-nets', title: 'Two ways to net the bay', lesson: 'f06-sampling-variation',
    async run(api, seed) {
      const { col } = api;
      api.say('What fraction of the fish in the bay are striped? Striped fish are common in the shallows by the landing stage. They’re rare in the deep water beyond, which covers four fifths of the bay.');
      api.say('You can net from the stage, which is easy and reaches only the shallows. Or you can row out and net at spots drawn by lot over the whole bay.');
      api.stage('Say what you expect');
      const guess = await api.ask('You keep fishing from the landing stage. What changes if you catch 200 fish per sample instead of 20?', [
        'An answer nearer the bay\'s true share', 'Less variation around the same biased average', 'An answer further from the truth']);
      api.stage('Cast the nets');
      const p = api.canvas(560, 310, 'Share of striped fish in each cast, for four ways of netting');
      const rows = [['stage', 20, 'Stage, 20 fish'], ['stage', 200, 'Stage, 200 fish'], ['lot', 20, 'By lot, 20 fish'], ['lot', 200, 'By lot, 200 fish']];
      const casts = rows.map(() => []);
      const draw = reveal => p.paint(() => {
        const { g, w } = p, narrow = w < 405, L = narrow ? 16 : 124, R = 16;
        const X = v => L + v * (w - L - R);
        g.clearRect(0, 0, p.w, p.h);
        g.font = '13px system-ui, sans-serif'; g.textBaseline = 'middle';
        rows.forEach(([how, , name], i) => {
          const y = (narrow ? 44 : 36) + i * 65;
          g.fillStyle = col.text; g.textAlign = narrow ? 'left' : 'right';
          g.fillText(name, narrow ? L : L - 10, narrow ? y - 32 : y);
          g.strokeStyle = col.line; g.lineWidth = 1; g.beginPath(); g.moveTo(X(0), y); g.lineTo(X(1), y); g.stroke();
          if (reveal) {
            g.setLineDash([5, 4]); g.strokeStyle = col.note; g.lineWidth = 2; g.beginPath();
            g.moveTo(X(M.bayShare()), y - 24); g.lineTo(X(M.bayShare()), y + 24); g.stroke(); g.setLineDash([]);
          }
          // A repeated share is still a separate cast. Stack crowded dots
          // across the rail, keeping every horizontal coordinate exact.
          const marks = [];
          for (const x of casts[i].map(X)) {
            const lane = [0,-1,1,-2,2].find(k => marks.every(m => m.lane !== k || Math.abs(m.x - x) >= 10));
            marks.push({ x, lane });
            dot(g, x, y + 10 * lane, 4, how === 'stage' ? col.s3 : col.s2, col.text);
          }
        });
        g.fillStyle = col.text; g.textAlign = 'center'; g.textBaseline = 'top';
        for (const t of [0, 0.25, 0.5, 0.75, 1]) g.fillText(String(t), X(t), p.h - 39);
        g.fillText('share striped in the cast', X(0.5), p.h - 19);
      });
      draw(false);
      const cast = round => rows.forEach(([how, n], i) => casts[i].push(M.castNet(`${seed}#${i}#${round}`, how, n).share));
      api.say('The mender has hung four nets on the rail. Pick the order of the first casts. Each dot records one cast.');
      // Seed by rig, not by click order. A revisit is a fresh experiment.
      await new Promise(resolve => {
        const nets = rows.map(([how,n,name],i) => {
          const net = button(name,()=>{
            const sample = M.castNet(`${seed}#${i}#0`,how,n);
            casts[i].push(sample.share);
            draw(false);
            net.textContent = name+' · '+sample.striped+' striped ('+fmt(sample.share,3)+')';
            net.disabled = true;
            const next = nets.find(b=>!b.disabled);
            if (next) next.focus({preventScroll:true});
            else resolve();
          },'primary');
          return net;
        });
        api.row(h('div',{class:'net-rack'},nets));
        nets[0].focus({preventScroll:true});
      });
      await api.press('Cast each four more times');
      for (let round = 1; round < 5; round++) cast(round);
      draw(false);
      const avg = i => casts[i].reduce((s, v) => s + v, 0) / casts[i].length;
      api.say(`Five casts each. From the stage the casts averaged ${fmt(avg(0))} with 20 fish and ${fmt(avg(1))} with 200. By lot they averaged ${fmt(avg(2))} and ${fmt(avg(3))}.`);
      await api.press('Count the whole bay');
      draw(true);
      api.results();
      api.stage('What happened');
      api.verdict(guess === 1, 'Yes. More fish reduce scatter while the sampling bias stays fixed.', 'Look at the sampling rule. The stage still reaches only the shallows.');
      api.say(`Over repeated casts the stage share has standard deviation ${fmt(M.netLaw('stage',20).sd,3)} with 20 fish and ${fmt(M.netLaw('stage',200).sd,3)} with 200. Five casts may look different by chance.`);
      api.say(`The dashed line is the true share, ${fmt(M.bayShare())}. Casts from the stage gather round ${fmt(M.netLaw('stage', 20).mean)}, the share in the shallows, however many fish are in the net: 200 fish only pack them tighter round the wrong value.`);
      api.say(`Casts by lot gather round the truth. With 20 fish they scatter by about ${fmt(M.netLaw('lot', 20).sd)} either way, with 200 by about ${fmt(M.netLaw('lot', 200).sd, 3)}. A bigger independent sample reduces scatter. It does nothing for a sample taken from the wrong place.`);
      return {};
    },
    recall: () => ({ prompt: 'If you still fish only in the shallows, what does a larger sample reduce?', options: ['The scatter from one sample to the next', 'The bias from sampling only the shallows', 'Both'], answer: 0, why: 'Scatter falls with the square root of the sample size. An error built into where the sample comes from stays the same size.' }),
    apply: { prompt: 'Two polls ask residents whether to expand the harbour. One polls 50,000 online volunteers. The other draws 800 people at random from a register of all residents. Everyone selected answers truthfully. Which poll gives an unbiased estimate of the share of residents in favour?', options: ['The volunteers because there are more', 'The random draw because everyone has the same chance of selection', 'Both designs guarantee it'], answer: 1, why: 'Under these assumptions the random sample share is correct on average. Volunteers may differ systematically from other people. Either individual estimate could be closer by chance.' },
    again: { prompt: 'What happened when you caught ten times as many fish from the landing stage?', options: ['The estimates centred on the true share', 'The estimates clustered more tightly around the same biased average'], answer: 1, why: 'The stage reaches only the shallows, whatever the size of the net.' },
  },
  {
    id: 'lighthouse-log', title: 'The log of the old light', lesson: 'm02-forking-data',
    async run(api, seed) {
      const { col } = api, nights = M.logbook(seed), post = M.posteriors(nights);
      api.say('Some nights the lighthouse lamp went out. The keeper recorded the weather and whether the lamp was still lit. Three explanations are pinned to the wall. Each predicts how often the lamp goes out.');
      api.row(h('ul', { class: 'field-list' }, M.HYPOTHESES.map(q => h('li', {}, h('b', {}, q.name), `: out on ${Math.round(q.out.fog * 100)} in 100 foggy nights and ${Math.round(q.out.clear * 100)} in 100 clear ones.`))));
      api.stage('Say what you expect');
      const guess = await api.ask('The lamp stayed lit on a clear night. Under which explanation is that result least likely?', M.HYPOTHESES.map(q => q.name));
      api.stage('Read the log');
      api.say('Each explanation starts with probability ⅓. The weather follows the same law under all three. Given the weather and the explanation, lamp outcomes are independent across nights.');
      const p = api.canvas(560, 200, 'How plausible each explanation is after the nights read so far');
      const list = api.row(h('ol', { class: 'field-log' }));
      const ol = list.querySelector('ol');
      const draw = k => p.paint(() => {
        const { g, w } = p, L = 15, R = 15;
        g.clearRect(0, 0, p.w, p.h); g.font = '13px system-ui, sans-serif'; g.textBaseline = 'middle';
        M.HYPOTHESES.forEach((q, i) => {
          const y = 41 + i * 62, v = post[k][i];
          g.fillStyle = col.text; g.textAlign = 'left'; g.fillText(q.name, L, y - 22);
          g.textAlign = 'right'; g.fillText(fmt(v), w - R, y - 22);
          g.fillStyle = [col.s3, col.accent, col.s2][i]; g.fillRect(L, y - 9, (w - L - R) * v, 18);
          g.strokeStyle = col.line; g.strokeRect(L, y - 9, w - L - R, 18);
        });
      });
      draw(0);
      const read = k => {
        const n = nights[k - 1];
        ol.append(h('li', {}, `${n.weather === 'fog' ? 'Fog' : 'Clear'}, lamp ${n.lamp === 'out' ? 'out' : 'lit'}. Each explanation is multiplied by ${M.HYPOTHESES.map(q => fmt(M.likelihood(q, n))).join(', ')}.`));
        draw(k);
      };
      for (let k = 1; k <= 3; k++) { await api.press(k === 1 ? 'Read the first night' : 'Read the next night'); read(k); }
      await api.press(`Read the other ${nights.length - 3} nights`);
      for (let k = 4; k <= nights.length; k++) read(k);
      api.results();
      api.stage('What happened');
      api.verdict(guess === 2, 'As you expected: the draught.', `It counts most against the draught. A clear night leaves the lamp lit with probability ${M.HYPOTHESES.map(q => fmt(1 - q.out.clear)).join(', ')} under the three explanations, and the draught's is the smallest.`);
      const last = post.at(-1), lead = last.indexOf(Math.max(...last));
      api.say(`After ${nights.length} nights the three stand at ${last.map(v => fmt(v)).join(', ')}: "${M.HYPOTHESES[lead].name}" leads.${lead === 1 ? '' : ' Twelve nights are few, and this log happens to favour it; a longer one would usually settle on the damp.'}`);
      api.say('Damp generated this simulated log. For each explanation we multiplied its previous weight by the probability of the lamp outcome given that night’s weather, then rescaled the weights to sum to 1. Nothing was ever struck out, and a night that all three make about equally probable hardly moved the bars.');
      return {};
    },
    recall: () => ({ prompt: 'Suppose all three explanations give the observed result the same nonzero probability. What happens to the bars?', options: ['They stay the same', 'They move closer to equal heights', 'The tallest bar gains ground'], answer: 0, why: 'All three are multiplied by the same number, and rescaling to add to 1 undoes it.' }),
    apply: { prompt: 'Two explanations start out equally likely. A new observation is three times as likely under the first as under the second. What is the updated probability of the first explanation?', options: ['0.60', '0.75', '0.90'], answer: 1, why: 'Three parts to one part: 3 ÷ (3 + 1) = 0.75.' },
    again: { prompt: 'Last time, how did one night in the log change the plausibility of an explanation?', options: ['It was multiplied by how probable that night was under it, then all were rescaled', 'It gained a point if the night agreed with it'], answer: 0, why: 'Multiply by the probability of what was seen, then rescale so the three add to 1.' },
  },
  {
    id: 'tide-gauge', title: 'The gauge house readings', lesson: 'm11-linear-regression',
    async run(api, seed) {
      const { col } = api, { old, fresh } = M.gauge(seed), best = M.leastSquares(old);
      api.say('The gauge house keeps two columns: how much rain fell upstream yesterday, and how high the water stood here today. Twelve readings are on the board.');
      const p = api.canvas(560, 300, 'Water level against rain upstream, with your line and the curve through every reading');
      const mine = { level: 3, rise: 0.3 }, fittings = [];
      api.say('Compare lines by root mean squared error (RMSE). Square each miss, average the squares, then take the square root. A smaller value means a closer fit.');
      let showNew = false;
      const draw = () => p.paint(() => {
        const heights = (showNew ? old.concat(fresh) : old).map(q => q.y);
        heights.push(M.lineAt(mine, 10));
        const { X, Y } = axes(p, { xl: 'rain upstream yesterday', yl: 'water level today', xt: [0, 2, 4, 6, 8, 10], yt: ticks(heights, 10, 2) }, col), g = p.g;
        g.strokeStyle = col.s3; g.lineWidth = 1.75; g.setLineDash([6, 3]); g.beginPath();
        for (let x = 0; x <= 10.001; x += 0.05) { const y = Y(M.dotsAt(old, x)); x ? g.lineTo(X(x), y) : g.moveTo(X(x), y); }
        g.stroke(); g.setLineDash([]);
        g.strokeStyle = col.accent; g.lineWidth = 2.5; g.beginPath(); g.moveTo(X(0), Y(M.lineAt(mine, 0))); g.lineTo(X(10), Y(M.lineAt(mine, 10))); g.stroke();
        for (const q of old) dot(g, X(q.x), Y(q.y), 4.5, col.text, col.bg);
        if (showNew) for (const q of fresh) cross(g, X(q.x), Y(q.y), 4.5, col.note);
      });
      const readout = h('p', { class: 'field-say' });
      const say = () => { readout.textContent = `Your line: level ${fmt(mine.level, 1)} with no rain, rising ${fmt(mine.rise)} for each unit of rain. Training RMSE ${fmt(M.miss(x => M.lineAt(mine, x), old))}. The curve passes through every reading for an RMSE of 0.`; };
      const slider = (label, key, min, max, stepv) => {
        const input = h('input', { type: 'range', min, max, step: stepv, value: mine[key], 'aria-label': label });
        fittings.push(input);
        input.addEventListener('input', () => { mine[key] = Number(input.value); draw(); say(); });
        return h('label', { class: 'field-slider' }, h('span', {}, label), input);
      };
      api.stage('Draw your line');
      api.row(slider('Level with no rain', 'level', 0, 6, 0.1), slider('Rise per unit of rain', 'rise', 0, 1.5, 0.02));
      api.row(readout);
      draw(); say();
      await api.press('That is my line');
      for (const control of fittings) control.disabled = true;
      api.stage('Say what you expect');
      const guess = await api.ask(`Which fit will have lower RMSE on twelve new readings? Count differences of at most ${M.gaugeTolerance} units as a tie.`, ['My straight line', 'The curve through every old reading', 'About the same']);
      api.stage('The new readings');
      api.results();
      showNew = true; draw();
      const mMine = M.miss(x => M.lineAt(mine, x), fresh), mDots = M.miss(x => M.dotsAt(old, x), fresh), mBest = M.miss(x => M.lineAt(best, x), fresh);
      api.say(`Test RMSE on the new readings (crosses) · your line ${fmt(mMine,4)}, curve ${fmt(mDots,4)}. The least-squares line fitted to the old readings (level ${fmt(best.level,1)}, rise ${fmt(best.rise)}) scored ${fmt(mBest,4)}.`);
      api.stage('What happened');
      const winner = M.gaugeResult(mMine, mDots);
      const outcome = ['Your line had lower test error.', 'The curve had lower test error.', 'The errors were within the stated tolerance.'][winner];
      api.verdict(guess === winner, 'Your prediction matched this run. '+outcome, 'Check the two test errors. '+outcome);
      api.say(`The curve fits noise as well as the trend. Here the mean level starts at ${fmt(M.GAUGE.level,1)} and rises by ${fmt(M.GAUGE.rise)} per unit of rain. Even the true line has population RMSE ${fmt(M.GAUGE.noise,1)} from fresh noise. Twelve readings can give a smaller or larger error by chance.`);
      return {};
    },
    recall: () => ({ prompt: 'The curve passed through every old reading. What did it fit more closely than the straight line did?', options: ['The noise in those twelve readings', 'The true trend', 'Nothing'], answer: 0, why: 'Fitting the old readings exactly means fitting their noise, which new readings do not share.' }),
    apply: { prompt: 'A model with 30 parameters fits the training data far better than one with 3. What else do you need to know before choosing it for prediction?', options: ['How each does on data that was not used to fit it', 'Which has the smaller error on the data in hand', 'Nothing more: the better fit wins'], answer: 0, why: 'A more flexible model can fit training noise. For prediction, compare errors on fresh data from the intended setting using the same loss.' },
    again: { prompt: 'Across many runs of this linear simulation, which fit usually predicts fresh readings better?', options: ['The curve, since it fitted the old ones exactly', 'The least-squares line, since the true mean is linear'], answer: 1, why: 'The curve had fitted the noise as well as the trend.' },
  },
  {
    id: 'sluices', title: 'Two channels below the works', lesson: 'c01-confounding',
    async run(api, seed) {
      const { col } = api, seen = M.channels(`${seed}#seen`, 40);
      api.say('Two channels, A and B, run side by side below the works. The log has forty days of readings of both, taken with no one touching the sluices.');
      const p = api.canvas(560, 300, 'The level of channel B against the level of channel A');
      let set = [];
      const draw = () => p.paint(() => {
        // The simulated levels are unbounded. Only already-visible days
        // contribute to the axes, including the display offsets on crosses.
        const days = seen.concat(set);
        const xt = ticks(days.map(r => r.a + (r.jit || 0)), 10, 2);
        const yt = ticks(days.map(r => r.b), 9, 3);
        const { X, Y } = axes(p, { xl: 'level of channel A', yl: 'level of channel B', xt, yt }, col);
        for (const r of seen) dot(p.g, X(r.a), Y(r.b), 4, col.s2, col.bg);
        for (const r of set) cross(p.g, X(r.a + r.jit), Y(r.b), 4, col.accent);
      });
      draw();
      api.say(`Each dot is a day. When A ran high, B ran high too: the correlation over the forty days is ${fmt(M.corr(seen))}.`);
      api.stage('Say what you expect');
      const guess = await api.ask('Now you wind sluice A by hand and hold channel A high, whatever the weather. What will channel B do?', ['Rise with A, as in the log', 'Keep responding to the weather as before', 'Fall']);
      api.stage('Wind the sluice');
      const hold = async (level, name) => {
        await api.press(`Hold A ${name} for twenty days`);
        const rows = M.channels(`${seed}#${name}`, 20, level).map((r, i) => ({ ...r, jit: ((i % 5) - 2) * 0.07 }));
        set = [...set, ...rows]; draw();
        return M.meanB(rows);
      };
      const lowB = await hold(3, 'low'), highB = await hold(7, 'high');
      api.results();
      api.say(`The crosses are the days you set A by hand. With A held low, B averaged ${fmt(lowB)}. With A held high, B averaged ${fmt(highB)}.`);
      const hi = seen.filter(r => r.a > M.WORKS.a.base), lo = seen.filter(r => r.a <= M.WORKS.a.base);
      api.stage('What happened');
      api.verdict(guess === 1, 'As you expected, setting A leaves B’s distribution unchanged in this model.', 'Setting A leaves B’s distribution unchanged in this model.');
      api.say('Above both channels is a reservoir that neither column of the log mentions. Rain fills it, and it feeds A and B alike.');
      api.say('This model has a common cause. It cannot settle what closing the historical tidal gates did on the night of the storm.');
      api.say(`In the log, on days when A was seen above its usual level B averaged ${fmt(M.meanB(hi))}, against ${fmt(M.meanB(lo))} on the other days: seeing A high suggests heavier rain. Setting A does not change the weather or feed B. The two sets of twenty days have different weather and noise, so their averages can differ by chance.`);
      return {};
    },
    recall: () => ({ prompt: 'Which question could the forty days in the log answer?', options: ['How high B usually is on days when you observe a high level in A', 'How B responds when someone raises A by hand', 'Both'], answer: 0, why: 'The log records what happens when the weather sets both. It cannot say what happens when a hand sets one.' }),
    apply: { prompt: 'Fires attended by more engines show more damage on average. From that association alone, what would sending fewer engines do?', options: ['Reduce damage', 'Leave damage unchanged', 'The effect cannot be determined'], answer: 2, why: 'Larger fires may draw more engines and cause more damage. Engines might also limit damage. The association alone cannot separate those paths.' },
    again: { prompt: 'Last time, A and B rose and fell together in the log. Why did setting A leave the distribution of B unchanged?', options: ['Both depended on the reservoir, which you left unchanged', 'You did not hold A for long enough'], answer: 0, why: 'The reservoir fed both channels. Setting A leaves the reservoir, and so B, as it was.' },
  },
  {
    id: 'beam-frame', title: 'The beam frame', lesson: 'mm06-linear-maps',
    async run(api, seed) {
      const { col } = api, target = M.targetFor(seed);
      api.say('A frame of brass rods carries a figure cut from slate. Two cranks set where the frame sends the two unit arrows: e₁, one step to the right, and e₂, one step up. The figure goes wherever they take it. The dashed outline on the wall is the shape to match.');
      api.stage('Say what you expect');
      const guess = await api.ask('Which is the smallest set of points whose images completely determine a linear map of the plane?', ['Where it sends e₁ and e₂', 'Where it sends every corner of the figure', 'Where it sends any one point']);
      api.stage('Turn the cranks');
      const Mx = [[1, 0], [0, 1]], cranks = [];
      const p = api.canvas(420, 420, 'The figure as the frame now sends it, and the outline to match');
      const readout = h('p', { class: 'field-say' });
      const draw = () => p.paint(() => {
        const g = p.g, c = p.w / 2, u = p.w / 7;
        const X = v => c + v * u, Y = v => c - v * u;
        g.clearRect(0, 0, p.w, p.h);
        g.strokeStyle = col.line; g.globalAlpha = 0.8;
        for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++)
          dot(g, X(i), Y(j), 1.4, col.line);
        g.globalAlpha = 1; g.lineWidth = 1.5; g.beginPath(); g.moveTo(X(0), Y(-3)); g.lineTo(X(0), Y(3)); g.moveTo(X(-3), Y(0)); g.lineTo(X(3), Y(0)); g.stroke();
        g.font = '12px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = col.text;
        for (let k = -3; k <= 3; k++) {
          g.fillText(String(k), X(k), Y(-3.25));
          g.fillText(String(k), X(-3.25), Y(k));
        }
        const shape = (Mm, stroke, fill, dash) => {
          g.beginPath(); M.FIGURE.forEach((q, i) => { const [x, y] = M.apply(Mm, q); i ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y)); }); g.closePath();
          if (fill) { g.fillStyle = fill; g.globalAlpha = 0.45; g.fill(); g.globalAlpha = 1; }
          g.setLineDash(dash || []); g.strokeStyle = stroke; g.lineWidth = 2; g.stroke(); g.setLineDash([]);
        };
        shape(target.M, col.note, null, [6, 5]);
        shape(Mx, col.text, col.s2);
        const tips = [0,1].map(i => [X(Mx[0][i]), Y(Mx[1][i])]);
        const together = tips[0][0] === tips[1][0] && tips[0][1] === tips[1][1];
        const colors = [col.accent, col.ok];
        tips.forEach(([x, y], i) => {
          g.strokeStyle = colors[i]; g.lineWidth = 2.5;
          g.setLineDash(i ? [6, 4] : []); g.beginPath(); g.moveTo(c,c); g.lineTo(x,y); g.stroke();
        });
        g.setLineDash([]);
        // Shared locations retain both labels and a two-colour bullseye.
        tips.forEach(([x,y], i) => {
          const left = together && i === 0;
          dot(g, x, y, left ? 7 : 4, colors[i], col.bg);
          g.font = 'bold 14px system-ui, sans-serif'; g.textAlign = left ? 'right' : 'left'; g.textBaseline = 'bottom';
          const name = i ? 'e₂' : 'e₁', labelX = x + (left ? -8 : 8);
          g.lineWidth = 4; g.strokeStyle = col.bg; g.strokeText(name, labelX, y - 4);
          g.fillStyle = col.text; g.fillText(name, labelX, y - 4);
        });
        readout.textContent = `e₁ goes to (${Mx[0][0]}, ${Mx[1][0]}) and e₂ to (${Mx[0][1]}, ${Mx[1][1]}). As a matrix, those are its columns: first row ${Mx[0][0]}, ${Mx[0][1]}; second row ${Mx[1][0]}, ${Mx[1][1]}. ${M.areaReading(Mx)}${M.sameMap(Mx, target.M) ? ' The figure sits on the outline.' : ''}`;
      });
      let matched = null;
      const done = new Promise(resolve => { matched = resolve; });
      const crank = (label, i, j) => {
        const val = h('span', { class: 'field-crank-value' }, String(Mx[i][j]));
        cranks.push({i,j,val});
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
      for (const {i,j,val} of cranks) {
        val.textContent = String(Mx[i][j]);
        for (const b of val.parentElement.querySelectorAll('button')) b.disabled = true;
      }
      show.disabled = true;
      api.results();
      api.stage('What happened');
      api.verdict(guess === 0, 'As you expected: two arrows were enough.', 'Two arrows were enough: where e₁ and e₂ go.');
      api.say(`${unaided ? 'You matched the outline' : 'The outline is matched'} with e₁ sent to (${target.M[0][0]}, ${target.M[1][0]}) and e₂ to (${target.M[0][1]}, ${target.M[1][1]}): ${target.name}. Every other point is so many steps of e₁ and so many of e₂, and the map keeps that recipe, so (x, y) goes to x times the first column plus y times the second.`);
      api.say(M.areaReading(target.M));

      return {};
    },
    recall: () => ({ prompt: 'A linear map sends e₁ to (2, 0) and e₂ to (1, 1). Where does it send the point (1, 2)?', options: ['(4, 2)', '(3, 1)', '(2, 2)'], answer: 0, why: 'One step of the first column plus two of the second: (2, 0) + 2 × (1, 1) = (4, 2).' }),
    apply: { prompt: 'A 2 × 2 matrix has determinant 0. What has it done to the figure?', options: ['Flattened it onto a line or a point', 'Left it as it was', 'Turned it upside down'], answer: 0, why: 'Areas are multiplied by 0, so nothing with area is left: the two columns lie along one line.' },
    again: { prompt: 'What do the two columns of the matrix tell you?', options: ['Where the map sends e₁ and e₂', 'The lengths of the figure\'s sides'], answer: 0, why: 'The first column is the image of e₁, the second the image of e₂.' },
  },
];

export const siteById = id => SITES.find(s => s.id === id) || null;
