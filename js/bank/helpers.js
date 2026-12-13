// Short-hand for writing exercises.
// F(difficulty, text with ___, answers, explanation, instruction?)
//   answers: blanks separated by ";", accepted alternatives by "|"
// B(difficulty, correct sentence, explanation, extraWords?, meaning?, instruction?)
// M(difficulty, question, [correct, ...wrong], explanation, instruction?)
//   the correct option is written first; options are shuffled on screen.
// Difficulty: 1-3 easy, 4-6 medium, 7-10 hard.

export const NONE = '-|–|—|no article|nothing|none|x|0|ø';

export const F = (d, text, ans, explanation, instruction) => ({ kind: 'F', d, text, ans, explanation, instruction });
export const B = (d, sentence, explanation, extras = [], meaning = '', instruction) => ({ kind: 'B', d, sentence, explanation, extras, meaning, instruction });
export const M = (d, text, options, explanation, instruction) => ({ kind: 'M', d, text, options, explanation, instruction });

export function topic(id, fillInstruction, items) {
  return items.map((x, i) => {
    const base = {
      id: `${id}-${i + 1}`, topic: id, d: x.d, hint: '', explanation: x.explanation,
      blanks: [], words: [], extra_words: [], options: [], correct_option: -1,
    };
    if (x.kind === 'F') {
      return { ...base, type: 'fill_blank', instruction: x.instruction || fillInstruction, text: x.text,
        blanks: x.ans.split(';').map(b => b.split('|').map(s => s.trim())) };
    }
    if (x.kind === 'B') {
      return { ...base, type: 'build_sentence', instruction: x.instruction || 'Put the words in the correct order.',
        text: x.meaning, words: x.sentence.split(' '), extra_words: x.extras };
    }
    return { ...base, type: 'multiple_choice', instruction: x.instruction || 'Choose the correct answer.',
      text: x.text, options: x.options, correct_option: 0 };
  });
}
