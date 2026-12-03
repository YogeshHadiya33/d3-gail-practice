import type { PracticeQuestion } from '../types';

/**
 * Fisher-Yates shuffle returning a new array without mutating the input.
 */
export function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Shuffles a question's answer options while keeping `correctIndex` and `whyOthersWrong` aligned.
 */
export function shuffleQuestionOptions(q: PracticeQuestion): PracticeQuestion {
  let wrongCounter = 0;
  const tagged = q.options.map((opt, idx) => {
    const isCorrect = idx === q.correctIndex;
    const wrongText = !isCorrect && q.whyOthersWrong ? q.whyOthersWrong[wrongCounter++] : undefined;
    return { opt, isCorrect, wrongText };
  });

  const shuffled = shuffleArray(tagged);
  const newCorrectIndex = shuffled.findIndex((item) => item.isCorrect);
  const newWhyOthersWrong = shuffled
    .filter((item) => !item.isCorrect && item.wrongText !== undefined)
    .map((item) => item.wrongText as string);

  return {
    ...q,
    options: shuffled.map((item) => item.opt),
    correctIndex: newCorrectIndex,
    whyOthersWrong: q.whyOthersWrong ? newWhyOthersWrong : q.whyOthersWrong,
  };
}
