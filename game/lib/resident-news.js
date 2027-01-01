import { locationOf } from './destination.js';
import { residentLines, residents } from './remnants.js';
import { residentName, residentTurn } from './resident-view.js';

// Use the very same turn for the conversation and for its markers. Reading
// the saved transcript here never counts as a visit or writes to the Journal.
export function conversationFor(person,story,state,lead) {
  const {memories,gacha,quests}=state.game;
  const ledger=quests?.stories ?? {done:{}};
  const speech=residentLines(person,story,memories,gacha?.party || [],ledger,
    id=>!!state.lessons?.[id]?.done,quests?.harbour);
  return residentTurn(person.id,speech,memories,ledger,lead);
}

export function unreadConversations(story,state) {
  const result=new Map();
  for(const person of residents) {
    if(person.island!==story.id || !state.game.memories?.voices?.[person.id]?.count)continue;
    const {building,moved,gate}=locationOf(person,state);
    if(gate>=0)continue;
    const {unheard}=conversationFor({...person,indoors:!!building,moved},story,state);
    if(unheard.size)result.set(person.id,unheard);
  }
  return result;
}

// A boss may add a new answer to a conversation that was already marked.
// Compare the actual lines, so old news alone never triggers a victory notice.
export function victoryNotice(before,story,state) {
  const after=unreadConversations(story,state);
  const changed=residents.filter(p=>after.has(p.id) &&
    [...after.get(p.id)].some(text=>!before.get(p.id)?.has(text)));
  if(!changed.length)return '';
  const focus=changed.find(p=>p.station && p.index===story.count-1) || changed[0];
  const {building,district}=locationOf(focus,state);
  const name=residentName(focus,state.game.quests?.stories?.done);
  const rest=changed.length-1;
  return 'New conversation · '+name+' · '+(building?.name || district)+
    (rest?' (+'+rest+' more in Places)':'');
}
