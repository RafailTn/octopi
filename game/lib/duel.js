import { audio } from './audio.js';
import { portraitOf } from './vn.js';
import { h, button } from '../../app/runtime/dom.js';
import { correct, numericAnswer } from './riddles.js';
import { guardianExhibit, guardianReading } from './guardian-exhibits.js';

const answerFormat = 'Enter a number or a fraction like 1/4. Round decimals to four places if needed.';
const invalidAnswer = 'Use a number or a fraction with a nonzero denominator, such as 1/4.';

function preparation(note, answer) {
  const [name, prompt, worked] = note.practice || [];
  const example = name && h('details', {},
    h('summary', {}, 'Try another example · ' + name),
    h('p', {}, prompt),
    h('details', {}, h('summary', {}, 'Check the example'), h('p', {}, worked)),
    button('Back to the riddle', () => { example.open = false; answer.focus(); }, 'small'));
  return h('aside', {class:'guardian-prep', 'aria-label':'Optional preparation'},
    h('strong', {}, 'Optional preparation'),
    note.commissions.map(({id,title}) => h('a', {href:'#/lesson/'+id+'&guardian='+note.district}, title)),
    h('div', {}, 'Score saved. You can return from the commission.'),
    example);
}

function districtReturns({columns, rows}) {
  return h('table', {class:'guardian-returns'},
    h('caption', {}, 'District returns to the physicians'),
    h('thead', {}, h('tr', {}, columns.map(label => h('th', {scope:'col'}, label)))),
    h('tbody', {}, rows.map(([district,...values]) => h('tr', {},
      h('th', {scope:'row'}, district), values.map(value => h('td', {}, String(value)))))));
}

function challenge(problem, award, close, afterword, note) {
  const answer = h('input', { type:'text', autocomplete:'off', required:true, 'aria-label':'Answer' });
  const result = h('div', { role:'status' });
  const submit = h('button', { class:'btn primary', type:'submit' }, 'Answer');
  const later = button('Return later', close, 'ghost');
  const prep = note && preparation(note, answer);
  const exhibit = h('div', {}, note && guardianExhibit(note.district, false));
  const form = h('form', {}, prep, h('p', {}, problem[0]),
    problem[4] && districtReturns(problem[4]), exhibit,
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
      if (valid) audio.answer(false);
      result.textContent = valid ? 'Try again. ' + problem[2] : invalidAnswer;
      if (valid && help) help.hidden = false;
      answer.focus();
      answer.select();
      (valid && help ? help : result).scrollIntoView({block:'nearest'});
      return;
    }
    solved = true;
    audio.answer(true);
    help?.remove();
    prep?.remove();
    exhibit.remove();
    award();
    result.textContent = 'Correct. ' + problem[3];
    if (note) {
      const {text, action} = guardianReading(note);
      result.append(h('p', {}, text));
      const finding = guardianExhibit(note.district, true);
      if (finding) result.append(finding);
      submit.textContent = action;
    } else submit.textContent = 'Continue';
    if(afterword) result.append(h('p',{},afterword));
    answer.disabled = true;
    later.hidden = true;
    submit.focus();
    submit.scrollIntoView({block:'nearest'});
  };
  return { form, answer, solved: () => solved };
}

export function duel(title, problem, finish, leave, award, speaker, afterword, note) {
  const dialog = h('dialog', { class:'last-riddle', 'aria-label':title });
  audio.study(true);
  const { form, answer, solved } = challenge(problem, award, () => dialog.close(),afterword,note);
  dialog.append(h('div', { class:'duel-heading' }, portraitOf(speaker, 'duel-portrait'),
    h('div', {}, h('small', {}, 'THE FINAL RIDDLE'), h('h2', {}, title))), form);
  const cancel = () => dialog.remove();
  dialog.onclose = () => {
    window.removeEventListener('hashchange', cancel);
    dialog.remove();
    audio.study(false);
    if (solved()) finish(); else leave();
  };
  window.addEventListener('hashchange', cancel, {once:true});
  document.body.append(dialog);
  dialog.showModal();
  // Keep the lead and the question in view on a short screen. Focusing the
  // input directly there scrolls beyond the only link to preparation.
  if (dialog.scrollHeight > dialog.clientHeight) {
    const jump = button('Jump to answer box ↓', () => {
      answer.focus();
      form.querySelector('[type=submit]').scrollIntoView({block:'nearest'});
    }, 'small');
    form.querySelector('.guardian-prep')?.append(jump);
    jump.focus({preventScroll:true});
    dialog.scrollTop = 0;
  } else answer.focus();
}

// A field answer spends the prompt immediately, including when the player
// leaves on the feedback screen. Only a fresh prompt can earn more credit.
export function fieldDialog(speaker, next, finish) {
  const dialog=h('dialog',{class:'last-riddle field-riddle','aria-label':'Field riddles'});
  audio.study(true);
  const round=h('div');
  dialog.append(h('div',{class:'duel-heading'},portraitOf(speaker,'duel-portrait'),
    h('div',{},h('small',{},'FIELD RIDDLE'),h('h2',{},speaker.name))),round);
  function render() {
    const {problem, status, answer, island, first}=next();
    const input=h('input',{type:'text',required:true,autocomplete:'off','aria-label':'Answer'});
    const feedback=h('p',{role:'status'});
    const submit=h('button',{class:'btn primary',type:'submit'},'Answer');
    const progress=h('p',{},status);
    const instructions=h('label',{},answerFormat+' Each answer uses one turn, even if it’s wrong.',input);
    const form=h('form',{},h('p',{},problem[0]),
      instructions,
      feedback,submit,button('Back to the island',()=>dialog.close(),'ghost'));
    round.replaceChildren(progress,form);
    if(first) round.prepend(h('p',{class:'field-purpose'},{
      foundations:'“Help me check the watch slips. Each sound answer restores a line the sea took from our register.”',
      maths:'“The Academy sent these readings down for a second opinion. Check them before we reset the instruments.”',
      modelling:'“The Foundry wants a forecast by morning. Try these trials before we trust the next firing.”',
      causal:'“The council wants grounds for an order. Help me check the evidence before anyone turns a key.”'
    }[island]));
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
      audio.answer(right);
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
    audio.study(false);
    finish();
  };
  window.addEventListener('hashchange',cancel,{once:true});
  document.body.append(dialog);
  dialog.showModal();
  render();
}
