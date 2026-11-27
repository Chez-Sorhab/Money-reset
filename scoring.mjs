import { dimensions, profiles, questions } from './data.mjs';

export function scoreDiagnostic(answers) {
  if (answers.length !== questions.length || !questions.every((question, index) =>
    Number.isInteger(answers[index]) && answers[index] >= 0 && answers[index] < question.options.length
  )) return null;

  const groups = Object.fromEntries(Object.keys(dimensions).map(key => [key, []]));
  questions.forEach(({ dimension }, index) => {
    if (dimension) groups[dimension].push(answers[index]);
  });
  const ranked = Object.entries(dimensions).map(([key, details]) => ({
    ...details,
    score: 100 * groups[key].reduce((sum, value) => sum + value, 0) / (2 * groups[key].length)
  })).sort((a, b) => a.score - b.score);
  const score = Math.round(ranked.reduce((sum, item) => sum + item.score, 0) / ranked.length);
  return {
    score,
    profile: profiles.findLast(item => score >= item.min),
    dimensions: ranked,
    strengths: ranked.filter(item => item.score >= 75).reverse().slice(0, 3),
    priorities: ranked.filter(item => item.score < 100).slice(0, 3),
    income: answers[0],
    coverage: answers.at(-1)
  };
}
