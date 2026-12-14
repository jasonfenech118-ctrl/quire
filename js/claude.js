// Connection to Claude. Two ways:
//  1. Automatic: with your own API key, straight from the browser to Anthropic.
//  2. Copy & paste: the app copies a request, you paste it into a Claude chat,
//     then paste Claude's reply back. No API key needed.
// Every request is { prompt, schema }, so both ways produce the same JSON.
import { apiKey } from './store.js?v=6';
import { TOPICS } from './content.js';

const MODEL = 'claude-opus-5-5';
const SDK_URL = 'https://esm.sh/@anthropic-ai/sdk@1.20.0';
let sdk = null;

export function isAutomatic() { return Boolean(apiKey()); }

async function client() {
  if (!sdk) {
    try { sdk = (await import(SDK_URL)).default; }
    catch { throw new Error('Could not load the Claude library. Check your internet connection and try again.'); }
  }
  return new sdk({ apiKey: apiKey(), dangerouslyAllowBrowser: true });
}

export const SYSTEM = `You are a patient, encouraging and honest English teacher working with one adult learner who is rebuilding their English grammar step by step.
Write natural, everyday sentences (work, family, travel, food, hobbies). Use British spelling.
Every exercise must have exactly one clearly correct answer, unless you list all accepted alternatives (for example both "doesn't eat" and "does not eat").
Difficulty runs from 1 (very easy, short sentences, common words) to 10 (long sentences, mixed tenses, tricky exceptions). Match the difficulty you are given closely, so progress feels gradual.
Keep explanations short and simple. Be warm and encouraging, but always honest: praise only what is really good, and say clearly what needs work.`;

// Automatic mode. Streams, so long plans don't time out.
export async function ask({ prompt, schema }) {
  const stream = (await client()).beta.messages.stream({
    model: MODEL,
    max_tokens: 32000,
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    output_config: { effort: 'medium', format: { type: 'json_schema', schema } },
    system: SYSTEM,
    messages: [{ role: 'user', content: prompt }],
  });
  const response = await stream.finalMessage();
  if (response.stop_reason === 'refusal') throw new Error('Claude declined this request. Please try again.');
  if (response.stop_reason === 'max_tokens') throw new Error('The answer was cut off. Please try again.');
  const text = response.content.filter(b => b.type === 'text').map(b => b.text).join('');
  return JSON.parse(text);
}

// Copy & paste mode: the full text to paste into a Claude chat.
export function manualPrompt({ prompt, schema }) {
  return `${SYSTEM}

${prompt}

IMPORTANT: reply with ONLY one JSON object, no other text before or after it. It must match this JSON schema exactly:
${JSON.stringify(schema)}`;
}

export function parseReply(text) {
  const s = String(text || '');
  const start = s.indexOf('{');
  const end = s.lastIndexOf('}');
  if (start < 0 || end <= start) throw new Error('I could not find Claude\'s answer in what you pasted. Copy the whole reply and try again.');
  try { return JSON.parse(s.slice(start, end + 1)); }
  catch { throw new Error('The pasted reply is incomplete or changed. Copy Claude\'s whole reply (use the copy button under it) and try again.'); }
}

// ---------- schemas ----------
const TOPIC_IDS = TOPICS.map(t => t.id);

export const EXERCISE = {
  type: 'object',
  additionalProperties: false,
  required: ['type', 'topic', 'difficulty', 'instruction', 'text', 'blanks', 'words', 'extra_words', 'options', 'correct_option', 'hint', 'explanation'],
  properties: {
    type: { type: 'string', enum: ['fill_blank', 'build_sentence', 'multiple_choice'] },
    topic: { type: 'string', enum: TOPIC_IDS },
    difficulty: { type: 'integer', description: '1 to 10' },
    instruction: { type: 'string' },
    text: { type: 'string', description: 'fill_blank: the sentence with ___ for each gap (may include the base verb in brackets). build_sentence: a short description of what the sentence means. multiple_choice: the sentence with ___ or the question; may be empty when the options are whole sentences.' },
    blanks: { type: 'array', items: { type: 'array', items: { type: 'string' } }, description: 'fill_blank only: one list of accepted answers per ___, in order. Empty for other types.' },
    words: { type: 'array', items: { type: 'string' }, description: 'build_sentence only: the correct sentence split into tiles, in the correct order. Punctuation stays attached to its word. The order must be the only correct one. Empty for other types.' },
    extra_words: { type: 'array', items: { type: 'string' }, description: 'build_sentence only: distractor tiles that do not belong (none at difficulty 1-3, 1-3 from difficulty 4). Empty for other types.' },
    options: { type: 'array', items: { type: 'string' }, description: 'multiple_choice only: 3-4 options. Empty for other types.' },
    correct_option: { type: 'integer', description: 'multiple_choice only: index of the correct option. -1 for other types.' },
    hint: { type: 'string' },
    explanation: { type: 'string', description: 'Why the answer is right, in simple English.' },
  },
};

export const SET = {
  type: 'object',
  additionalProperties: false,
  required: ['title', 'intro', 'exercises'],
  properties: {
    title: { type: 'string' },
    intro: { type: 'string', description: 'A short, friendly reminder of the rule(s), 2-5 sentences, with examples.' },
    exercises: { type: 'array', items: EXERCISE },
  },
};

const EXERCISE_RULES = `Exercise rules:
- Mix the three types: about 50% fill_blank, 30% build_sentence (drag and drop), 20% multiple_choice.
- For build_sentence, give 4-14 tiles, punctuation attached to words, and make sure only one order is correct.
- For fill_blank, list every accepted answer (contractions and full forms).
- For multiple_choice, only one option may be correct.`;

// ---------- request builders ----------
export function exercisesRequest({ level, topics, mistakes, count = 10, mode = 'practice' }) {
  const topicLines = topics.map(t => `- ${t.id} (${t.name}): difficulty ${t.difficulty}/10`).join('\n');
  const mistakeLines = mistakes.length
    ? mistakes.slice(0, 12).map(m => `- [${m.topic}] "${m.text}" — I answered "${m.given}", correct was "${m.expected}"`).join('\n')
    : '(none yet)';
  return {
    schema: SET,
    prompt: `My level: ${level || 'unknown, assume A1-A2'}.

Make a ${mode === 'test' ? 'TEST' : 'practice set'} of ${count} exercises on these topics:
${topicLines}

My recent mistakes (target these weak points, but do not copy the same sentences):
${mistakeLines}

${EXERCISE_RULES}
- ${mode === 'test'
    ? 'This is a test: spread the questions evenly across the topics, start a little easier and end a little harder.'
    : 'Start at the given difficulty and make the last 2-3 exercises one step harder.'}
- Title: short and specific. Intro: ${mode === 'test' ? 'one encouraging sentence.' : 'a short rule reminder with 2 examples.'}`,
  };
}

const WRITING_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['overall_comment', 'strengths', 'mistakes', 'corrected_text', 'next_step', 'score', 'score_reason', 'next_focus'],
  properties: {
    overall_comment: { type: 'string', description: 'Two or three honest, warm sentences: what this text shows about the writer now.' },
    strengths: {
      type: 'array',
      description: '2-4 specific things done well, each quoting the writer. Only real strengths, never invented praise.',
      items: {
        type: 'object', additionalProperties: false, required: ['quote', 'why'],
        properties: { quote: { type: 'string' }, why: { type: 'string' } },
      },
    },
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
          topic: { type: 'string', enum: [...TOPIC_IDS, 'vocabulary', 'spelling', 'punctuation', 'style', 'other'] },
        },
      },
    },
    corrected_text: { type: 'string' },
    next_step: { type: 'string', description: 'The one most useful thing to focus on next time, phrased as a friendly, concrete tip.' },
    score: { type: 'integer', description: "1 to 10, honest, judged against the writer's level." },
    score_reason: { type: 'string', description: 'One sentence explaining the score.' },
    next_focus: { type: 'array', items: { type: 'string', enum: TOPIC_IDS }, description: '0-3 grammar topics to practise next.' },
  },
};

export function writingRequest({ level, task, text }) {
  return {
    schema: WRITING_SCHEMA,
    prompt: `My level: ${level || 'unknown'}.
Writing task: ${task || '(free writing)'}

My text:
"""
${text}
"""

Please give me feedback the way a good, honest teacher would. I want to stay motivated, but I also want the truth.
- Start with what I did well: real, specific strengths, quoting my words (good vocabulary, a correct difficult structure, clear ideas, good linking words, and so on). Do not invent praise; if there is little to praise, say less, but say something true.
- Then the mistakes: fix grammar, prepositions, tenses, word order and spelling. Keep my meaning and my style. If there are many small mistakes, list the 12 most useful, each with a short, kind explanation.
- Give one clear next step, not a long list.
- The score must be honest for my level, not inflated, and explained in one sentence.
- Never use discouraging words like "poor" or "bad". Describe what to change and how.`,
  };
}

export function writingTaskRequest({ level, topics }) {
  return {
    schema: { type: 'object', additionalProperties: false, required: ['task'], properties: { task: { type: 'string' } } },
    prompt: `Give me one short writing task (2-3 sentences) for my level ${level || 'A2'}. It should make me use: ${topics.map(t => t.name).join(', ')}. Ask for about ${['B1', 'B2', 'C1'].includes(level) ? '120' : '60'} words.`,
  };
}

// ---------- checking what comes back ----------
function strings(a) { return Array.isArray(a) ? a.map(x => String(x)) : []; }

export function sanitizeExercise(e) {
  if (!e || typeof e !== 'object') return null;
  const ex = {
    type: e.type,
    topic: TOPIC_IDS.includes(e.topic) ? e.topic : 'other',
    d: Number.isInteger(e.difficulty) ? e.difficulty : 5,
    instruction: String(e.instruction || ''),
    text: String(e.text || ''),
    blanks: Array.isArray(e.blanks) ? e.blanks.map(b => (Array.isArray(b) ? strings(b) : [String(b)])) : [],
    words: strings(e.words),
    extra_words: strings(e.extra_words),
    options: strings(e.options),
    correct_option: Number.isInteger(e.correct_option) ? e.correct_option : -1,
    hint: String(e.hint || ''),
    explanation: String(e.explanation || ''),
  };
  if (ex.type === 'fill_blank') {
    const gaps = (ex.text.match(/_{3,}/g) || []).length;
    return gaps > 0 && gaps === ex.blanks.length && ex.blanks.every(b => b.length) ? ex : null;
  }
  if (ex.type === 'build_sentence') return ex.words.length >= 2 ? ex : null;
  if (ex.type === 'multiple_choice') {
    return ex.options.length >= 2 && ex.correct_option >= 0 && ex.correct_option < ex.options.length ? ex : null;
  }
  return null;
}

export function sanitizeSet(set) {
  if (!set || typeof set !== 'object') throw new Error('Claude\'s reply did not contain an exercise set.');
  const exercises = (Array.isArray(set.exercises) ? set.exercises : []).map(sanitizeExercise).filter(Boolean);
  if (!exercises.length) throw new Error('Claude\'s reply had no usable exercises. Please try again.');
  const stamp = Date.now().toString(36);
  exercises.forEach((e, i) => { e.id = `claude-${stamp}-${Math.random().toString(36).slice(2, 6)}-${i}`; });
  return { title: String(set.title || 'Exercises from Claude'), intro: String(set.intro || ''), exercises };
}
