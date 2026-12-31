// The same people keep their old field notes and memories after moving.
// Only their greeting changes with the room and the state of the Foundry.
export function settledGreeting(id,story,done) {
  switch(id) {
    case 'crier':
      return story.complete
        ? 'Hear ye, hear ye! The morning bell has nothing to announce. I’ve waited years to say that.'
        : 'I brought my stool over from the square. Now when the bell rings, I read out the name on the slip. It’s always the same village.';
    case 'student':
      return done['children/bed']==='split'
        ? 'Pearl sent me a page with peas on the left and beans on the right. I’ve added a column to the forecast book. “What I thought would happen.”'
        : 'Pearl sealed the beans. I sealed my forecast. It’s raining here, but what about her garden? I’m waiting for a letter with a wet corner.';
    case 'tired':
      return story.complete
        ? 'I took a walk this morning. When I came back, my tea was still warm. I’d forgotten a walk could be that short.'
        : 'I took my boots off by the door. For a while I could still hear footsteps. Put your ear to the clay and tell me what you hear.';
  }
}

// The order stamp, the nursery and the name are separate discoveries.
// A defeated monster alone never completes a repair or wakes the Foundry.
export function reefReply(id,story,done) {
  const passed=story.passed || [];
  switch(id) {
    case 'name':
      if(story.complete) return 'I waited by the water all morning. No order came. I went on waiting until I realised I could leave.';
      if(passed[2]) return 'They found the bell that signs for my village. I can feel the stamp go down through the glaze on my back.';
      if(passed[0]) return 'That order in the margin has my village on it. Carry it to the Gauge House. The clerk keeps the dates.';
      break;
    case 'mould':
      if(passed[0]) return 'Three slips beside the old light. Leave them all there, even the one the last watch made hard to believe.';
      break;
    case 'shepherd':
      if(passed[1] && !story.complete) return 'I kept twelve readings under a dry cap at the Gauge House. I like a forecast in ink before I lift that cap.';
      break;
    case 'counter':
      if(passed[2]) return 'The same torn loop on every request. I used to count each one as a new hand. That would make a whole village of one bell.';
      break;
    case 'student':
      if(done['children/forecast'] && !done['children/bed']) return 'I gave you last summer again, didn’t I? Little Pearl has a clean page at the nursery in Pearlwood Cradle. I haven’t dared look.';
      if(passed[3]) return 'In the Testing Beds I could name every house. Then they covered a whole village and my tongue went cold.';
      break;
    case 'tender':
      if(passed[4]) return 'That split heel in the runner’s book belongs to the Pilgrim. I’d know it anywhere.';
      break;
    case 'tired':
      if(passed[5] && !passed[6]) return 'At the rack I put a finger in the mouth of a pot. Something tugged a thread under my nail. Follow it to the Rootbound Kilns.';
      break;
    case 'nurse':
      if(passed[6]) return 'The threads all lead to Pearlwood Cradle. I used to hum down one and feel the others trembling against my cheek.';
      break;
    case 'pearl':
      if(story.complete) return 'Mother asked me what I’d like for breakfast. I said I’d tell her when I got there. She laughed.';
      if(story.count>=4 && !passed[7]) return 'At midnight the roots tremble under my bed. Ask the guardian of Pearlwood Cradle what belongs down there.';
      if(passed[7]) return 'There’s a clasp beneath my bed with nothing in it. A clerk at the Sunken Forge used to bring Mother a slip each night.';
      break;
  }
}
