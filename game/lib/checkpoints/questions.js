// Each record supplies its own facts, method and possible questions. All
// three travel together so a scientist never quotes the keeper's old data.
export function calculate(story, method, ...tasks) {
  return { story, method, tasks };
}

// Both directions must have a unique answer. A guardian can ask for the
// interpretation of an observation or the observation that fits a claim.
export function classify(story, method, ...pairs) {
  return { story, method, pairs };
}

// A decision with competing explanations needs its own distractors. Reversing
// a set of paired labels would sometimes reveal the assumption being tested.
export function decide(story, method, correct, ...others) {
  return { story, method, answers: [correct, ...others] };
}

export function question(record, turn, rng, alternatives = []) {
  const { story, method, tasks, pairs } = record;
  const hints = [method];
  if (record.answers) {
    const options = record.answers.map((text, i) => ({text, correct:i === 0}));
    return { kind:'choice', body:story, options:rng.shuffle(options), keepOrder:true, hints,
      feedback:{right:method, wrong:'Check the assumptions in the record and try again.'} };
  }
  if (tasks) {
    const [ask, value, working] = tasks[turn % tasks.length];
    const rounded = Number(value.toFixed(4));
    const approximate = Math.abs(rounded - value) > 1e-10;
    const feedback = { right: (working || method) + ' The result is **' + rounded + '**.',
      wrong: 'That value doesn’t match the record. Check the figures and try again.' };
    if (alternatives.length >= 2) {
      const options = [rounded, ...alternatives].map((n, i) => ({ text: String(n), correct: i === 0 }));
      return { kind: 'choice', body: story + '\n\n' + ask + (approximate ? ' Choose the nearest value.' : ''),
        options: rng.shuffle(options), keepOrder: true, hints, feedback };
    }
    const precision = approximate ? ' Give a fraction or round to four decimal places.' : '';
    return {
      kind: 'numeric', body: story + '\n\n' + ask + precision,
      answer: { value, tol: precision ? 0.000050001 : 1e-8 }, digits: 4, hints,
      feedback,
    };
  }
  const i = turn % pairs.length;
  const reverse = Math.floor(turn / pairs.length) % 2;
  const prompt = reverse ? 'Which entry fits this finding?' : 'Which finding fits this entry?';
  const options = rng.shuffle(pairs.map((pair, j) => ({ text: pair[1 - reverse], correct: i === j })));
  return {
    kind: 'choice', body: story + '\n\n' + pairs[i][reverse] + '\n\n' + prompt,
    options, keepOrder: true, hints,
    feedback: { right: method, wrong: 'That pairing doesn’t fit the record. Try again.' },
  };
}
