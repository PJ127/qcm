// `answers` maps a question id to the index of the chosen answer. The score and
// the colors of the question bar are derived from it, so they cannot disagree.
export function isCorrect(question, answers) {
  return question.choices[answers[question.id]]?.correct === true;
}

export function getScore(questions, answers) {
  return questions.filter((question) => isCorrect(question, answers)).length;
}

export function isComplete(questions, answers) {
  return questions.every((question) => question.id in answers);
}

// The next question without an answer, looking after `index` first.
export function nextUnanswered(questions, answers, index) {
  const count = questions.length;
  for (let step = 1; step <= count; step += 1) {
    const candidate = (index + step) % count;
    if (!(questions[candidate].id in answers)) return candidate;
  }
  return -1;
}
