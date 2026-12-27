import { monsterSpeaker } from './speakers.js';
import { portraitOf } from './vn.js';
import { h, button } from '../../app/runtime/dom.js';
import { correct, bosses } from './riddles.js';
import * as P from '../runtime/progress.js';

export function duel(title, problem, finish, leave, award, speaker) {
  const answer = h('input', { type:'text', autocomplete:'off', required:true, 'aria-label':'Answer' });
  const result = h('p', { role:'status' });
  const submit = h('button', { class:'btn primary', type:'submit' }, 'Answer');
  const later = button('Return later', () => dialog.close(), 'ghost');
  const form = h('form', {}, h('p', {}, problem[0]),
    h('label', {}, 'Enter a fraction or decimal to four places.', answer), result, submit, later);
  const dialog = h('dialog', { class:'last-riddle', 'aria-label':title },
    h('div', { class:'duel-heading' }, portraitOf(speaker, 'duel-portrait'),
      h('div', {}, h('small', {}, 'THE FINAL RIDDLE'), h('h2', {}, title))), form);
  let solved = false;
  form.onsubmit = e => {
    e.preventDefault();
    if (solved) return dialog.close();
    if (!correct(problem, answer.value)) {
      result.textContent = 'Try again. ' + problem[2];
      answer.select();
      return;
    }
    solved = true;
    award();
    result.textContent = 'Correct. ' + problem[3];
    answer.disabled = true;
    later.hidden = true;
    submit.textContent = 'Continue';
    submit.focus();
  };
  const cancel = () => dialog.remove();
  dialog.onclose = () => {
    window.removeEventListener('hashchange', cancel);
    dialog.remove();
    if (solved) finish(); else leave();
  };
  window.addEventListener('hashchange', cancel, {once:true});
  document.body.append(dialog);
  dialog.showModal();
  answer.focus();
}

export function bossDuel(island, refresh) {
  const v = P.gameView(island);
  if (!v.pending) return;
  duel(v.monster, bosses[v.monsterId], () => {
    refresh();
    const message = h('p',{class:'victory',role:'status'},v.monster + ' defeated');
    document.body.append(message);
    setTimeout(() => message.remove(), 3500);
  }, refresh, () => P.finishBoss(island,v.position), monsterSpeaker(v.monsterId, v.monster));
}
