import { portraitOf } from './vn.js';
import { h, button } from '../../app/runtime/dom.js';
import { correct, bosses } from './riddles.js';
import * as P from '../runtime/progress.js';

function challenge(problem, award, close) {
  const answer = h('input', { type:'text', autocomplete:'off', required:true, 'aria-label':'Answer' });
  const result = h('p', { role:'status' });
  const submit = h('button', { class:'btn primary', type:'submit' }, 'Answer');
  const later = button('Return later', close, 'ghost');
  const form = h('form', {}, h('p', {}, problem[0]),
    h('label', {}, 'Enter a fraction or decimal to four places.', answer), result, submit, later);
  let solved = false;
  form.onsubmit = e => {
    e.preventDefault();
    if (solved) return close();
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
  return { form, answer, solved: () => solved };
}

export function duel(title, problem, finish, leave, award, speaker) {
  const dialog = h('dialog', { class:'last-riddle', 'aria-label':title });
  const { form, answer, solved } = challenge(problem, award, () => dialog.close());
  dialog.append(h('div', { class:'duel-heading' }, portraitOf(speaker, 'duel-portrait'),
    h('div', {}, h('small', {}, 'THE FINAL RIDDLE'), h('h2', {}, title))), form);
  const cancel = () => dialog.remove();
  dialog.onclose = () => {
    window.removeEventListener('hashchange', cancel);
    dialog.remove();
    if (solved()) finish(); else leave();
  };
  window.addEventListener('hashchange', cancel, {once:true});
  document.body.append(dialog);
  dialog.showModal();
  answer.focus();
}

// Boss riddles occupy the foot of the live room, like the island dialogue.
export function bossDuel(room, host, done) {
  const { form, answer, solved } = challenge(bosses[room.monsterId],
    () => P.finishBoss(room.island,room.position), close);
  const panel = h('section', { class:'last-riddle chamber-challenge', 'aria-label':room.monster },
    h('small', {}, room.monster), form);
  function close() {
    panel.remove();
    done(solved());
    if (solved()) {
      const message = h('p',{class:'victory',role:'status'},room.monster + ' defeated');
      document.body.append(message);
      setTimeout(() => message.remove(), 3500);
    }
  }
  host.append(panel);
  answer.focus({preventScroll:true});
  return { close };
}
