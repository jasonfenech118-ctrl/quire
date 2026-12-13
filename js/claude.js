// Talks to Claude straight from the browser with your own API key.
// The key stays in this browser's localStorage and is sent only to Anthropic.
import { apiKey } from './store.js';
import { TOPICS } from './content.js';

const MODEL = 'claude-opus-5-5';

const SDK_URL = 'https://esm.sh/@anthropic-ai/sdk@1.20.0';
let sdk = null;

// The SDK is loaded only when Claude is first needed.
async function client() {
  const key = apiKey();
  if (!key) throw new Error('Add your Claude API key in Settings first.');
  if (!sdk) {
    try { sdk = (await import(SDK_URL)).default; }
    catch { throw new Error('Could not load the Claude library. Check your internet connection and try again.'); }
  }
  return new sdk({ apiKey: key, dangerouslyAllowBrowser: true });
}

const EXERCISE_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['title', 'intro', 'exercises'],
  properties: {
    title: { type: 'string' },
    intro: { type: 'string', description: 'A short, friendly reminder of the rule(s), 2-5 sentences, with examples.' },
    exercises: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['type', 'topic', 'instruction', 'text', 'blanks', 'words', 'extra_words', 'options', 'correct_option', 'hint', 'explanation'],
        properties: {
          type: { type: 'string', enum: ['fill_blank', 'build_sentence', 'multiple_choice'] },
          topic: { type: 'string', enum: TOPICS.map(t => t.id) },
          instruction: { type: 'string' },
          text: { type: 'string', description: 'fill_blank: the sentence with ___ for each gap (may include the base verb in brackets). build_sentence: a short description of what the sentence means. multiple_choice: the sentence with ___ or the question; may be empty when the options are whole sentences.' },
          blanks: { type: 'array', items: { type: 'array', items: { type: 'string' } }, description: 'fill_blank only: one list of accepted answers per ___, in order. Empty for other types.' },
          words: { type: 'array', items: { type: 'string' }, description: 'build_sentence only: the correct sentence split into tiles, in the correct order. Punctuation stays attached to its word. Empty for other types.' },
          extra_words: { type: 'array', items: { type: 'string' }, description: 'build_sentence only: distractor tiles that do not belong (0 at easy levels, 1-3 at harder levels). Empty for other types.' },
          options: { type: 'array', items: { type: 'string' }, description: 'multiple_choice only: 3-4 options. Empty for other types.' },
          correct_option: { type: 'integer', description: 'multiple_choice only: index of the correct option. -1 for other types.' },
          hint: { type: 'string' },
          explanation: { type: 'string', description: 'Why the answer is right, in simple English.' },
        },
      },
    },
  },
};

const WRITING_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['corrected_text', 'overall_comment', 'score', 'mistakes', 'next_focus'],
  properties: {
    corrected_text: { type: 'string' },
    overall_comment: { type: 'string' },
    score: { type: 'integer', description: '1 to 10' },
    mistakes: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['original', 'correction', 'explanation', 'topic'],
        properties: {
          original: { type: 'string' },
          correction: { type: 'string' },
          explanation: { type: 'string' },
          topic: { type: 'string', enum: [...TOPICS.map(t => t.id), 'vocabulary', 'spelling', 'punctuation', 'other'] },
        },
      },
    },
    next_focus: { type: 'array', items: { type: 'string', enum: TOPICS.map(t => t.id) }, description: '1-3 grammar topics to practise next.' },
  },
};

const SYSTEM = `You are a patient, encouraging English teacher creating practice for one adult learner who is rebuilding their English grammar from the basics.
Write natural, everyday sentences (work, family, travel, food, hobbies). Use British or American spelling consistently (British by default).
Every exercise must have exactly one clearly correct answer, unless you list all accepted alternatives (for example both "doesn't eat" and "does not eat").
Difficulty runs from 1 (very easy, short sentences, common words) to 10 (long sentences, mixed tenses, tricky exceptions). Match the difficulty you are given closely, so progress feels gradual.
Keep explanations short and simple, the way a good teacher would say them.`;

async function ask(prompt, schema, maxTokens = 16000) {
  const response = await (await client()).beta.messages.create({
    model: MODEL,
    max_tokens: maxTokens,
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    output_config: { effort: 'medium', format: { type: 'json_schema', schema } },
    system: SYSTEM,
    messages: [{ role: 'user', content: prompt }],
  });
  if (response.stop_reason === 'refusal') throw new Error('Claude declined this request. Try again with different settings.');
  if (response.stop_reason === 'max_tokens') throw new Error('The answer was cut off. Try fewer exercises.');
  const text = response.content.filter(b => b.type === 'text').map(b => b.text).join('');
  return JSON.parse(text);
}

// mode: 'practice' (with hints, one or two topics) or 'test' (mixed, no hints)
export async function generateExercises({ level, topics, mistakes, count = 10, mode = 'practice' }) {
  const topicLines = topics.map(t => `- ${t.id} (${t.name}): difficulty ${t.difficulty}/10`).join('\n');
  const mistakeLines = mistakes.length
    ? mistakes.slice(0, 12).map(m => `- [${m.topic}] "${m.text}" — I answered "${m.given}", correct was "${m.expected}"`).join('\n')
    : '(none yet)';
  const prompt = `My estimated level: ${level || 'unknown, assume A1-A2'}.

Make a ${mode === 'test' ? 'TEST' : 'practice set'} of ${count} exercises on these topics:
${topicLines}

My recent mistakes (use them to target weak points, but do not copy the same sentences):
${mistakeLines}

Rules:
- Mix the three types: about 50% fill_blank, 30% build_sentence (drag and drop), 20% multiple_choice.
- ${mode === 'test'
    ? 'This is a test: spread the questions evenly across the topics, start a little easier and end a little harder. Hints should still be written but will be hidden.'
    : 'Start at the given difficulty and make the last 2-3 exercises one step harder.'}
- For build_sentence, give 4-14 tiles; add extra_words only from difficulty 4 upwards.
- Title: short and specific. Intro: ${mode === 'test' ? 'one encouraging sentence, no rule explanation.' : 'a short rule reminder with 2 examples.'}`;
  return ask(prompt, EXERCISE_SCHEMA);
}

export async function reviewWriting({ level, task, text }) {
  const prompt = `My level: ${level || 'unknown'}.
Writing task: ${task || '(free writing)'}

My text:
"""
${text}
"""

Correct my text. Keep my meaning and my style; fix grammar, prepositions, tenses, word order and spelling. List each mistake with a short explanation and the grammar topic it belongs to. If there are many small mistakes, include the 12 most useful. Give an encouraging overall comment and a score from 1 to 10.`;
  return ask(prompt, WRITING_SCHEMA, 8000);
}

export async function writingPrompt({ level, topics }) {
  const schema = {
    type: 'object', additionalProperties: false, required: ['task'],
    properties: { task: { type: 'string' } },
  };
  const prompt = `Give me one short writing task (2-3 sentences) for my level ${level || 'A2'}. It should make me use: ${topics.map(t => t.name).join(', ')}. Ask for about ${level && level >= 'B1' ? '120' : '60'} words.`;
  return (await ask(prompt, schema, 2000)).task;
}
