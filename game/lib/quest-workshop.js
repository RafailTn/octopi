import { h,button } from '../../app/runtime/dom.js';
import { devices, recoverDesk, inspectDesk } from './quest-devices.js';
import { questPlate,routeSample } from './quest-plates.js';

// Leave each control mounted as the drawing changes. Only the player can
// choose to finish. Closing on a solved arrangement still preserves a draft.
export function mountDevice({scene,q,step,key,save,confirm,replay}) {
  const d=devices[key], slider=d.kind==='slide', pieces=d.pieces||step.pieces;
  let draft=recoverDesk(key,step,q.drafts[key]);
  const root=h('div',{class:'quest-device'});
  const image=h('div',{class:'quest-plate'});
  const feedback=h('p',{class:'quest-reading',role:'status'});
  const intro=h('p',{class:'quest-note'},d.start);
  const tray=h('div',{class:'quest-tray',role:'group','aria-label':d.control||'Examine the pieces'});
  const row=h('div',{class:'quest-fasten'});
  const reset=button('Start over',()=>{draft=slider?0:[];draw(true);(input||controls[0]).focus();},'ghost quest-reset');
  const controls=[];
  let input,count,next,stack;
  if(slider) {
    input=h('input',{type:'range',min:0,max:d.max,step:1,onInput:()=>{draft=Number(input.value);draw(true);}});
    count=h('output',{});
    next=button(key==='nine/bundle'?'Slide next report':key==='ember/nurse'?'Open next joint':'Raise the envelope',()=>{
      draft=Math.min(d.max,draft+1);
      draw(true);
      if(draft===d.max) row.querySelector('button').focus();
    },'ghost quest-slide');
    tray.append(h('label',{},d.control,' · ',count,input),next);
    if(key==='nine/bundle') {
      stack=button('Copies of one dispatch, I think. Stack the rest.',()=>{
        draft=d.max;
        draw(true);
        row.querySelector('button').focus();
      },'ghost quest-stack');
      tray.append(stack);
    }
  } else {
    for(const [i,piece] of pieces.entries()) {
      const control=button(piece,()=>{
        draft=draft.includes(i)?draft.filter(v=>v!==i):[...draft,i];
        draw(true);
      },'ghost quest-piece');
      control.dataset.piece=i;
      controls.push(control);
      tray.append(control);
    }
  }
  if(step.choices) {
    for(const [id,label] of step.choices) {
      if(!replay || q.done[key]===id) row.append(button(label,()=>confirm(id),'ghost quest-answer'));
    }
  } else row.append(button(d.commit,()=>confirm(step.order?draft:undefined),'primary'));
  function draw(write) {
    if(write) {
      if(slider?draft:draft.length) q.drafts[key]=draft;
      else delete q.drafts[key];
      save();
    }
    const reading=inspectDesk(key,step,draft);
    const {ready,text}=reading;
    image.replaceChildren(questPlate(key,draft,reading));
    if(slider) {
      input.value=draft;
      count.textContent=draft+' / '+d.max;
      next.disabled=draft===d.max;
      if(stack) {
        stack.hidden=draft<2 || draft===d.max;
        next.textContent=stack.hidden?'Slide next report':'Perhaps different witnesses. Compare one more.';
      }
    } else controls.forEach((b,i)=>{
      const idx=draft.indexOf(i);
      b.setAttribute('aria-pressed',String(idx!==-1));
      b.textContent=(idx===-1?'':step.order&&!step.set?idx+1+' · ':'✓ ')+pieces[i];
      if(key==='thimble/file') b.prepend(routeSample(i));
      b.disabled=idx===-1 && !!step.order && draft.length===step.order.length;
    });
    for(const b of row.children) b.disabled=!ready;
    reset.disabled=slider?!draft:!draft.length;
    intro.hidden=!draft.length;
    feedback.textContent=text;
    root.dataset.ready=String(ready);
  }
  if(d.prompt) root.append(h('p',{},d.prompt));
  if(!slider && (step.choices||d.impressions)) root.append(intro);
  root.append(image,tray,feedback);
  if(!slider) {
    const instruction=d.kind==='layers' ? 'Select all the pieces to compare them before you decide.'
      : step.set ? 'Select '+step.order.length+' pieces in any order.'
      : 'Select the pieces in order.';
    root.append(h('small',{},instruction+' Select a piece again to remove it.'));
  }
  root.append(row,reset);
  scene.append(root);
  draw(false);
}
