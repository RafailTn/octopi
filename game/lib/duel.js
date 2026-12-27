import { cases } from './concordance.js';
import { portraitOf } from './vn.js';
import { h, button } from '../../app/runtime/dom.js';
import { correct, numericAnswer, bosses } from './riddles.js';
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
    h('small', {}, room.monster + (room.lap ? ' · We meet again. The record you saved is safe.' : '')), form);
  function close() {
    panel.remove();
    done(solved());
    if (solved()) {
      const message = h('p',{class:'victory',role:'status'},room.monster + ' defeated' + (room.position<4 ? ' · '+cases[room.island].pieces[room.index]+(room.index===3?' · '+cases[room.island].document+' assembled. See Journal.':'') : ''));
      document.body.append(message);
      setTimeout(() => message.remove(), 3500);
    }
  }
  host.append(panel);
  answer.focus({preventScroll:true});
  return { close };
}

// A field answer spends the prompt immediately, including when the player
// leaves on the feedback screen. Only a fresh prompt can earn more credit.
export function fieldDialog(speaker, next, finish) {
  const dialog=h('dialog',{class:'last-riddle field-riddle','aria-label':'Field riddles'});
  function render() {
    const {problem, status, answer}=next();
    const input=h('input',{type:'text',required:true,autocomplete:'off','aria-label':'Answer'});
    const feedback=h('p',{role:'status'});
    const submit=h('button',{class:'btn primary',type:'submit'},'Answer');
    const form=h('form',{},h('p',{},problem[0]),
      h('label',{},'Enter a number or fraction. Round to four decimal places if needed.',input),
      feedback,submit,button('Back to the island',()=>dialog.close(),'ghost'));
    dialog.replaceChildren(h('div',{class:'duel-heading'},portraitOf(speaker,'duel-portrait'),
      h('div',{},h('small',{},'FIELD RIDDLE'),h('h2',{},speaker.name))),h('p',{},status),form);
    let result=null;
    form.onsubmit=e=>{
      e.preventDefault();
      if(result) return result.more ? render() : dialog.close();
      if(!input.value.trim()) return;
      if(numericAnswer(input.value)===null) {
        feedback.textContent='Use a number or a fraction with a nonzero denominator. No attempt used.';
        return;
      }
      const right=correct(problem,input.value);
      result=answer(right);
      if(!result) return dialog.close();
      input.disabled=true;
      const solution=Number(problem[1].toFixed(4));
      feedback.textContent=(right?'Correct. ':'The answer is '+solution+'. ')+problem[2]+' '+result.message;
      submit.textContent=result.more?'Next field riddle':'Continue';
      submit.focus();
    };
    input.focus();
  }
  const cancel=()=>dialog.close();
  dialog.onclose=()=>{
    window.removeEventListener('hashchange',cancel);
    dialog.remove();
    finish();
  };
  window.addEventListener('hashchange',cancel,{once:true});
  document.body.append(dialog);
  dialog.showModal();
  render();
}
