// A name belongs to the present encounter. The original ferry accounts and
// stored transcripts stay in the words in which they were heard.
import { morningLine } from './first-morning.js';
import { crossingLine } from './crossings.js';

export function residentName(person,done) {
  return person.id==='name' && done?.['ember/offer'] ? 'Ember' : person.name;
}

export function markConversation(button,unread) {
  button.classList.toggle('new-conversation',unread);
  if(unread)button.setAttribute('aria-description','New conversation');
  else button.removeAttribute('aria-description');
}

export function storyTitle(tale,done) {
  if(tale.id==='ember' && !done?.['ember/offer']) return 'A Name That Carries';
  if(tale.id==='sounder' && !done?.['sounder/key']) return 'Familiar handwriting';
  return tale.title;
}

// Keep every earned exchange available without reading it into the Journal.
// Only the VN's onRead callback records a line, even on a return visit.
export function residentTurn(id,dialogue,memory,ledger,lead) {
  const [greeting,...rest]=dialogue.story;
  const morning=morningLine(id,memory,ledger.done);
  const crossing=crossingLine(id,ledger);
  const lines=[morning || greeting];
  const topics=[...dialogue.topics];
  if(morning && greeting && morning!==greeting) topics.unshift({label:'How have you been?',lines:[greeting]});
  if(rest.length) lines.push(rest.shift());
  if(rest.length) topics.push({label:'Tell me more',lines:rest});
  if(crossing) topics.push({label:'Compare the two accounts',lines:[crossing]});
  if(lead) {
    if(lines.length===1) lines.push({text:lead,narr:true});
    else topics.push({label:'Where should I go?',lines:[{text:lead,narr:true}]});
  }
  // A return visit can change the greeting without unlocking any news.
  // Directions are narration, never testimony. Unfinished topics stay marked
  // until the last of their currently available lines has been heard.
  const voice=memory.voices[id], unheard=new Set();
  if(voice?.count) {
    for(const text of [...lines,...topics.flatMap(t=>t.lines)]) {
      if(typeof text==='string' && text!==dialogue.smallTalk && !voice.lines?.includes(text)) unheard.add(text);
    }
  }
  return {lines,topics,unheard};
}
