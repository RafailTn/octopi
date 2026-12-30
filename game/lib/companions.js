// The companions: echoes of historical scientists, uncorked from ink bottles at
// the Tide Pool. Each has a riddle type and a rarity. On a riddle of its own
// type a companion helps (how much depends on rarity); on any other type it
// offers a joke instead. Only historical figures. The lines are written for the
// game; some play on things the person is known for, but none is presented as a
// real quotation.

export const RARITIES = {
  common: { label: 'Common', mark: '◇', charges: 3 },
  rare: { label: 'Rare', mark: '◆', charges: 2 },
  legendary: { label: 'Legendary', mark: '✦', charges: 1 },
};

export const COMPANIONS = [
  // chance
  { id: 'laplace', name: 'Pierre-Simon Laplace', short: 'Laplace', years: '1749–1827', type: 'chance', rarity: 'legendary',
    epithet: 'Studied how an observation changes the odds of its possible causes.',
    greet: 'Give me the possible cases. Now, what weight shall we give each one?',
    jokes: ['I once explained the whole solar system without needing a certain hypothesis. I am not sure I can explain this one at all.', 'Ask me the chance that the sun rises tomorrow. Do not ask me about this.', 'I have counted every case and none of them is this riddle.', 'My great work on the heavens runs to five volumes. Not a page of it is about this.', 'I liked to write "it is easy to see". I do not see it.'] },
  { id: 'bernoulli', name: 'Jacob Bernoulli', short: 'Bernoulli', years: '1655–1705', type: 'chance', rarity: 'rare',
    epithet: 'Spent twenty years on the law of large numbers.',
    greet: 'The share of heads still wanders. Watch how much less a single toss can move it as the tally grows.',
    jokes: ['My brother would say he knows this. He would be wrong, but he would say it.', 'I had a spiral carved on my gravestone and they carved the wrong spiral. That is roughly how I feel about this riddle.', 'Flip a coin a thousand times. It will not help here, but it is calming.', 'I called my law the golden theorem. This riddle gets no medal from me.', 'Twenty years on one theorem. Give me twenty more for this.'] },
  { id: 'pascal', name: 'Blaise Pascal', short: 'Pascal', years: '1623–1662', type: 'chance', rarity: 'common',
    epithet: 'Settled a gambler\'s quarrel by letters and founded a subject.',
    greet: 'A wager, then. I will bet on you.',
    jokes: ['I would have written a shorter hint, but I did not have the time.', 'My triangle has an answer for everything except this.', 'The heart has its reasons, which this riddle does not know.', 'I built a calculating machine to help with my father\'s tax sums. It cannot calculate this either.', 'I proved that a vacuum exists. This hint may be one.'] },
  // inference
  { id: 'bayes', name: 'Thomas Bayes', short: 'Bayes', years: '1701–1761', type: 'inference', rarity: 'legendary',
    epithet: 'Never published his famous essay. A friend found it in his papers.',
    greet: 'What did you believe before you opened the letter? And what news did it bring?',
    jokes: ['My prior on this one is flat, and the data have not arrived.', 'I am a minister. I was told there would be no algebra.', 'Someone else published my best idea after I died. Perhaps they will solve this one too.', 'I once defended Newton\'s calculus against a bishop. I cannot defend this hint.', 'Update me when you know more. I certainly cannot update you.'] },
  { id: 'gosset', name: 'William Sealy Gosset', short: 'Gosset', years: '1876–1937', type: 'inference', rarity: 'rare',
    epithet: 'Brewer at Guinness who published as "Student".',
    greet: 'Only a handful of barley? We can make an estimate, but leave room for plenty of uncertainty.',
    jokes: ['My employer made me sign this hint with a false name.', 'With a sample of one riddle, I cannot tell you anything.', 'I usually think best over a pint. Several, for this.', 'I grew barley in test plots for years. None of them grew an answer to this.', 'Call it a t-test: t for try another companion.'] },
  { id: 'wald', name: 'Abraham Wald', short: 'Wald', years: '1902–1950', type: 'inference', rarity: 'common',
    epithet: 'Told the air force to armour where the returning planes had no holes.',
    greet: 'First ask which cases never reached you.',
    jokes: ['Look at where the riddles that got away were hit. I see no holes in this one.', 'I would stop sampling here. The evidence is that I am lost.', 'Survivorship bias: only the confident hints come back to tell you about it. Not this one.', 'I would test this one sequentially and stop at the first sign it is not my field. That sign is now.', 'Missing data tells a story. Here the missing part is my hint.'] },
  // algebra
  { id: 'noether', name: 'Emmy Noether', short: 'Noether', years: '1882–1935', type: 'algebra', rarity: 'legendary',
    epithet: 'Showed how continuous symmetries can give rise to conservation laws.',
    greet: 'Look for what stays the same. The rest follows.',
    jokes: ['I lectured for years under a colleague\'s name. I could lecture on this under any name and still not help.', 'This riddle has no symmetry I can find, and I am very good at finding them.', 'Everything is a ring if you squint. This is not something I would squint at.', 'My students were known as Noether\'s boys. None of them is here to help either.', 'Einstein praised my work in a letter to a newspaper. He did not mention riddles like this one.'] },
  { id: 'cayley', name: 'Arthur Cayley', short: 'Cayley', years: '1821–1895', type: 'algebra', rarity: 'rare',
    epithet: 'Wrote nearly a thousand papers and gave matrices their algebra.',
    greet: 'Arrange it in rows and columns, and it will behave.',
    jokes: ['I practised law for fourteen years. I could draw up a contract for this riddle, but not solve it.', 'Nine hundred and sixty-six papers, and not one on this.', 'Have you tried writing it as a matrix? I write everything as a matrix. It did not help.', 'I counted trees for the chemists. No tree I counted has this riddle in it.', 'Invariants are my speciality. The one invariant here is my confusion.'] },
  { id: 'grassmann', name: 'Hermann Grassmann', short: 'Grassmann', years: '1809–1877', type: 'algebra', rarity: 'common',
    epithet: 'Invented vector spaces decades early, then turned to Sanskrit.',
    greet: 'Put the vectors tip to tail. Where does the sum take us?',
    jokes: ['Nobody read my book on extension for thirty years. Nobody will read this hint either.', 'I can give you a Sanskrit dictionary, if that helps.', 'This points somewhere outside every space I know.', 'I also worked out laws for mixing colours. This riddle is a colour I cannot mix.', 'Sanskrit has a word for everything. I am still looking for the word for this.'] },
  // calculus
  { id: 'euler', name: 'Leonhard Euler', short: 'Euler', years: '1707–1783', type: 'calculus', rarity: 'legendary',
    epithet: 'Kept producing mathematics after losing his sight.',
    greet: 'Read me the problem. I will do it in my head.',
    jokes: ['I solved the bridges of Königsberg. There is no bridge to this one.', 'Half the theorems are named after me and none of them covers this.', 'I would work it out, but I am busy finding another formula with e in it.', 'I wrote some eight hundred papers. You would think one of them was on this.', 'Even with my eyes closed I can see this is not my riddle.'] },
  { id: 'lagrange', name: 'Joseph-Louis Lagrange', short: 'Lagrange', years: '1736–1813', type: 'calculus', rarity: 'rare',
    epithet: 'Turned mechanics into analysis without a single diagram.',
    greet: 'What must stay fixed? I can show you where to look for an optimum.',
    jokes: ['My book on mechanics has no pictures. Neither does this hint.', 'I could add a multiplier, but that only works when something is constrained, and I am not.', 'I am too busy being remembered for points in space.', 'I helped to design the metric system. I cannot measure how lost I am.', 'My gradient is zero. If this is a saddle, where did I leave the horse?'] },
  { id: 'agnesi', name: 'Maria Gaetana Agnesi', short: 'Agnesi', years: '1718–1799', type: 'calculus', rarity: 'common',
    epithet: 'Wrote the first textbook to teach both differential and integral calculus.',
    greet: 'Slowly, one small change at a time.',
    jokes: ['A curve was named after me by a mistranslation. It is called the witch. I can offer you that.', 'I wrote two volumes on calculus. Neither has this in it.', 'I gave up mathematics to care for the sick. I may have to give up this riddle too.', 'As a girl I argued in Latin at my father\'s gatherings. I can argue, but not about this.', 'Small changes, one at a time. I have made several and I am no closer.'] },
  // models
  { id: 'gauss', name: 'Carl Friedrich Gauss', short: 'Gauss', years: '1777–1855', type: 'models', rarity: 'legendary',
    epithet: 'Predicted where astronomers could find Ceres again.',
    greet: 'Few, but ripe. Show me the observations.',
    jokes: ['I could sum this from 1 to 100 in my head. This is not a sum.', 'I found Ceres from three observations. I cannot find a way into this.', 'I would publish a hint, but only once it is perfect, so not today.', 'At nineteen I showed how to draw a seventeen-sided polygon with ruler and compass. I cannot draw this.', 'Mathematics may be the queen of the sciences. This riddle belongs to another court.'] },
  { id: 'legendre', name: 'Adrien-Marie Legendre', short: 'Legendre', years: '1752–1833', type: 'models', rarity: 'rare',
    epithet: 'Published the method of least squares in an appendix on comets.',
    greet: 'Square each error, then add them up. How small can we make that sum?',
    jokes: ['For two hundred years the only portrait of me was of somebody else. This hint is also somebody else\'s.', 'Gauss claims he knew this first. He may have this one.', 'I fitted a line to it and the line looked away.', 'I spent decades on elliptic integrals, then two young men finished the job in a few years. Perhaps another companion will finish this.', 'Minimise the squared error, I always say. Mine is very large here.'] },
  { id: 'nightingale', name: 'Florence Nightingale', short: 'Nightingale', years: '1820–1910', type: 'models', rarity: 'common',
    epithet: 'Charted soldiers’ deaths by cause during the Crimean War.',
    greet: 'Bring the ward books to the lamp. Who did we count, and what can a chart show us?',
    jokes: ['I could draw you a rose diagram of this, but it would be all one petal: confusion.', 'I would wash my hands of this, and I recommend washing hands for everything.', 'The lamp does not shine this far.', 'The Royal Statistical Society made me its first woman member. It did not make me good at this kind of riddle.', 'I worked through the night by lamplight. This needs a different lamp.'] },
  // causes
  { id: 'wright', name: 'Sewall Wright', short: 'Wright', years: '1889–1988', type: 'causes', rarity: 'legendary',
    epithet: 'Used path diagrams to show assumptions about causes.',
    greet: 'Draw the arrows you think belong there. Then see what the numbers make of them.',
    jokes: ['I have a path diagram for guinea pig coats. Not for this.', 'I drew a path to the answer. It leads straight back to my desk.', 'Every arrow I draw here points away from the answer.', 'I lived to ninety-eight and never saw this one coming.', 'Inbreeding coefficients I can do. This riddle is not related to anything I know.'] },
  { id: 'snow', name: 'John Snow', short: 'Snow', years: '1813–1858', type: 'causes', rarity: 'rare',
    epithet: 'Traced a cholera outbreak to one pump on Broad Street.',
    greet: 'The map gave me a lead. Now compare neighbours on the same street who got their water from different companies.',
    jokes: ['I would remove the handle from this riddle if I could find one.', 'I have marked my progress on the map. You may need a magnifying glass.', 'Also, I gave Queen Victoria chloroform. That is not relevant, but neither is this hint.', 'I have asked at every door. Even the knocker looks puzzled.', 'The pump is not here. Neither is the answer.'] },
  { id: 'alhaytham', name: 'Ibn al-Haytham', short: 'Ibn al-Haytham', years: 'c. 965–1040', type: 'causes', rarity: 'common',
    epithet: 'Tested his claims about light with experiments, a thousand years ago.',
    greet: 'Doubt what you are told, and test it.',
    jokes: ['I polished the lens twice. The blur appears to be in my understanding.', 'I explained how light enters the eye. Nothing is entering mine here.', 'Set up an experiment. When you find out, tell me.', 'My Book of Optics took ten years. This would take longer.', 'I worked in a darkened room with a pinhole. Even with the light let in, this stays dark.'] },
];

export const byId = id => COMPANIONS.find(c => c.id === id) || null;

// Companions with a painted portrait in game/img/portraits/<id>.png (three
// masks side by side, made with tools/mascot-split.sh). Every companion has one;
// a companion added later shows initials until its file exists and it is listed.
export const PAINTED = new Set(COMPANIONS.map(c => c.id));

// General strategies stay useful across a whole subject. Where a step has
// a distinctive task or control, its own nudge can be more concrete.
export const STRATEGY = {
  chance: {
    choice: 'Which outcomes count? Check whether they all have the same chance.',
    numeric: 'Check what the answer measures. A probability must lie between 0 and 1. A count can be larger.',
    order: 'Start with the information you have. Which step can you take first?',
    table: 'Read the row and column labels together. Is the entry a count, a chance or a measurement?',
    interact: 'Change one setting at a time. What happens to the result?',
    steps: {
      'count-table': 'Fill the cells you can count directly, then use the row totals for the rest.',
    },
  },
  inference: {
    choice: 'If you repeated the study, what might change just by chance?',
    numeric: 'Check whether the question asks about individual observations or an estimate from a sample.',
    order: 'Evidence comes after the question, and the conclusion comes last.',
    table: 'Read both labels before filling a cell. Check the units against the rest of the row.',
    interact: 'Try two settings. Which part of the evidence or the estimate changes?',
  },
  algebra: {
    choice: 'Which property must hold? Try each option on a small example you can check by hand.',
    numeric: 'Work it through one row or one coordinate at a time.',
    order: 'Each step should produce exactly what the next one takes in.',
    table: 'Fill one entry by hand, then look for the pattern across the row.',
    interact: 'Watch what stays fixed as you move things. That is usually the point.',
  },
  calculus: {
    choice: 'Which conditions does the question give you? Test each claim against them.',
    numeric: 'Which quantity does the question ask you to measure? Write down its definition first.',
    order: 'What values would you need to have saved before you could work backwards?',
    table: 'Check which variable changes along each row and each column.',
    interact: 'Watch how the output changes when you make a small change to one input.',
    steps: {
      'chain-rule-cube': 'Name the inner and outer functions. How fast does each one change?',
      'partial-x': 'Differentiate one term at a time. Which variable are you holding fixed?',
    },
  },
  models: {
    choice: 'What does the model assume about the data? Check each option against those assumptions.',
    numeric: 'Write down the model’s rule. Which values can you fill in from the question?',
    order: 'Check what each draw depends on. Which values must you already have?',
    table: 'Read the row and column labels together. Which model quantity goes in this cell?',
    interact: 'Change one setting at a time. Which part of the model’s behaviour changes?',
  },
  causes: {
    choice: 'Separate what you observed from what you assumed. Which claims can you support?',
    numeric: 'Write down what you know. Where does each value enter the calculation?',
    order: 'What information does each step need? Look for the step that supplies it.',
    table: 'Read the row and column labels. Which group or condition does this cell describe?',
    interact: 'Change one thing at a time. What else moves, and what stays fixed?',
    steps: {
      'same-mix': 'Which groups are you comparing? Check who is included in each one.',
      'ladder-order': 'What information would you need to answer each question? Which asks the least of you?',
      'abduct-um': 'Which measurements belong to this person? Find them in the first equation.',
      'counterfactual-y': 'Which part of this person’s circumstances must stay fixed?',
      'round-1-separate': 'Adjust for one node at a time. Watch which paths open and which close.',
      'two-roads': 'After each change, trace both paths again. What happened to the other route?',
      'targeting-by-hand': 'Move ε a little. Watch which part of the equation changes.',
    },
  },
};
