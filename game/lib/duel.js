import { portraitOf } from './vn.js';
import { h, button } from '../../app/runtime/dom.js';
import { correct, numericAnswer } from './riddles.js';

const answerFormat = 'Enter a number or a fraction like 1/4. Round decimals to four places if needed.';
const invalidAnswer = 'Use a number or a fraction with a nonzero denominator, such as 1/4.';

function challenge(problem, award, close, afterword, note) {
  const answer = h('input', { type:'text', autocomplete:'off', required:true, 'aria-label':'Answer' });
  const result = h('p', { role:'status' });
  const submit = h('button', { class:'btn primary', type:'submit' }, 'Answer');
  const later = button('Return later', close, 'ghost');
  const form = h('form', {}, h('p', {}, problem[0]),
    h('label', {}, answerFormat, answer), result, submit, later);
  const help = note && h('details', {class:'guardian-method',hidden:true},
    h('summary',{},'Show the method'),
    h('p',{},note.method),
    h('p',{},'Related commission · '+note.title+'. You can return to this riddle without repeating the checkpoint.'));
  if (help) form.insertBefore(help,submit);
  let solved = false;
  form.onsubmit = e => {
    e.preventDefault();
    if (solved) return close();
    if (!correct(problem, answer.value)) {
      const valid = numericAnswer(answer.value) !== null;
      result.textContent = valid ? 'Try again. ' + problem[2] : invalidAnswer;
      if (valid && help) help.hidden = false;
      answer.focus();
      answer.select();
      return;
    }
    solved = true;
    help?.remove();
    award();
    result.textContent = 'Correct. ' + problem[3];
    if(afterword) result.append(h('p',{},afterword));
    answer.disabled = true;
    later.hidden = true;
    submit.textContent = 'Continue';
    submit.focus();
  };
  return { form, answer, solved: () => solved };
}

export function duel(title, problem, finish, leave, award, speaker, afterword, note) {
  const dialog = h('dialog', { class:'last-riddle', 'aria-label':title });
  const { form, answer, solved } = challenge(problem, award, () => dialog.close(),afterword,note);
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

// A field answer spends the prompt immediately, including when the player
// leaves on the feedback screen. Only a fresh prompt can earn more credit.
export function fieldDialog(speaker, next, finish) {
  const dialog=h('dialog',{class:'last-riddle field-riddle','aria-label':'Field riddles'});
  const round=h('div');
  dialog.append(h('div',{class:'duel-heading'},portraitOf(speaker,'duel-portrait'),
    h('div',{},h('small',{},'FIELD RIDDLE'),h('h2',{},speaker.name))),round);
  function render() {
    const {problem, status, answer}=next();
    const input=h('input',{type:'text',required:true,autocomplete:'off','aria-label':'Answer'});
    const feedback=h('p',{role:'status'});
    const submit=h('button',{class:'btn primary',type:'submit'},'Answer');
    const progress=h('p',{},status);
    const instructions=h('label',{},answerFormat+' Each answer uses one turn, even if it’s wrong.',input);
    const form=h('form',{},h('p',{},problem[0]),
      instructions,
      feedback,submit,button('Back to the island',()=>dialog.close(),'ghost'));
    round.replaceChildren(progress,form);
    let result=null;
    form.onsubmit=e=>{
      e.preventDefault();
      if(result) return result.more ? render() : dialog.close();
      if(numericAnswer(input.value)===null) {
        feedback.textContent=invalidAnswer+' No attempt used.';
        input.focus();
        input.select();
        return;
      }
      const right=correct(problem,input.value);
      result=answer(right);
      if(!result) return dialog.close();
      input.disabled=true;
      progress.remove();
      instructions.replaceChildren('Your answer',input);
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
