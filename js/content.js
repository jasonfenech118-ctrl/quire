// Built-in content: the topic map, the placement test and a small starter
// bank of exercises that works without Claude.

export const LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1'];

export const TOPICS = [
  { id: 'present-simple', name: 'Present simple', level: 'A1', group: 'Tenses',
    about: 'Habits, facts and routines: "She works in a bank."' },
  { id: 'present-continuous', name: 'Present continuous', level: 'A1', group: 'Tenses',
    about: 'Things happening now or around now: "I am reading."' },
  { id: 'prepositions-time-place', name: 'Prepositions of time and place', level: 'A1', group: 'Prepositions',
    about: 'in / on / at for time and place: "at 6 o\'clock, on Monday, in July".' },
  { id: 'past-simple', name: 'Past simple', level: 'A2', group: 'Tenses',
    about: 'Finished actions in the past: "We went home yesterday."' },
  { id: 'questions-word-order', name: 'Questions and word order', level: 'A2', group: 'Sentences',
    about: 'Making questions with do / does / did and the right word order.' },
  { id: 'articles', name: 'Articles (a, an, the)', level: 'A2', group: 'Grammar',
    about: 'When to use a, an, the or no article.' },
  { id: 'future-forms', name: 'Future forms', level: 'A2', group: 'Tenses',
    about: 'will, going to and the present continuous for the future.' },
  { id: 'comparatives', name: 'Comparatives and superlatives', level: 'A2', group: 'Grammar',
    about: 'bigger, more expensive, the best, as ... as.' },
  { id: 'past-continuous', name: 'Past continuous', level: 'A2', group: 'Tenses',
    about: 'Actions in progress in the past: "I was cooking when you called."' },
  { id: 'present-perfect', name: 'Present perfect', level: 'B1', group: 'Tenses',
    about: 'Past actions connected to now: "I have lost my keys."' },
  { id: 'question-tags', name: 'Question tags', level: 'B1', group: 'Sentences',
    about: 'Short questions at the end: "It\'s cold, isn\'t it?"' },
  { id: 'dependent-prepositions', name: 'Dependent prepositions', level: 'B1', group: 'Prepositions',
    about: 'Words that take a fixed preposition: "interested in", "depend on".' },
  { id: 'modal-verbs', name: 'Modal verbs', level: 'B1', group: 'Grammar',
    about: 'can, could, must, have to, should, might.' },
  { id: 'conditionals', name: 'Conditionals', level: 'B1', group: 'Sentences',
    about: 'If sentences: zero, first, second and third conditional.' },
  { id: 'passive', name: 'The passive', level: 'B1', group: 'Grammar',
    about: '"The house was built in 1990."' },
  { id: 'relative-clauses', name: 'Relative clauses', level: 'B1', group: 'Sentences',
    about: 'who, which, that, whose, where.' },
  { id: 'present-perfect-continuous', name: 'Present perfect continuous', level: 'B2', group: 'Tenses',
    about: '"I have been waiting for an hour."' },
  { id: 'past-perfect', name: 'Past perfect', level: 'B2', group: 'Tenses',
    about: 'The earlier past: "The film had started when we arrived."' },
  { id: 'reported-speech', name: 'Reported speech', level: 'B2', group: 'Sentences',
    about: '"She said she was tired."' },
  { id: 'gerunds-infinitives', name: 'Gerunds and infinitives', level: 'B2', group: 'Grammar',
    about: '"I enjoy swimming" vs "I want to swim".' },
];

export function topicById(id) {
  return TOPICS.find(t => t.id === id);
}

// Placement test: multiple choice, from easy to harder.
export const PLACEMENT = [
  { topic: 'present-simple', level: 'A1', q: 'My sister ___ in London.', options: ['live', 'lives', 'living', 'is live'], answer: 1 },
  { topic: 'present-continuous', level: 'A1', q: 'Be quiet! The baby ___.', options: ['sleeps', 'sleep', 'is sleeping', 'slept'], answer: 2 },
  { topic: 'prepositions-time-place', level: 'A1', q: 'The meeting is ___ Monday.', options: ['in', 'on', 'at', 'to'], answer: 1 },
  { topic: 'prepositions-time-place', level: 'A1', q: 'I usually get up ___ 7 o\'clock.', options: ['at', 'in', 'on', 'by'], answer: 0 },
  { topic: 'present-simple', level: 'A1', q: '___ you like coffee?', options: ['Are', 'Does', 'Do', 'Is'], answer: 2 },
  { topic: 'past-simple', level: 'A2', q: 'We ___ to Italy last summer.', options: ['go', 'went', 'have gone', 'were go'], answer: 1 },
  { topic: 'past-simple', level: 'A2', q: 'I ___ the film. It was boring.', options: ['didn\'t like', 'don\'t liked', 'didn\'t liked', 'not liked'], answer: 0 },
  { topic: 'questions-word-order', level: 'A2', q: 'Where ___ last night?', options: ['you went', 'did you go', 'did you went', 'you did go'], answer: 1 },
  { topic: 'articles', level: 'A2', q: 'She is ___ engineer.', options: ['a', 'an', 'the', '(nothing)'], answer: 1 },
  { topic: 'comparatives', level: 'A2', q: 'This is ___ restaurant in town.', options: ['the better', 'the most good', 'the best', 'best'], answer: 2 },
  { topic: 'future-forms', level: 'A2', q: 'Look at those clouds. It ___ rain.', options: ['is going to', 'will to', 'goes to', 'is raining to'], answer: 0 },
  { topic: 'past-continuous', level: 'A2', q: 'I ___ dinner when the phone rang.', options: ['cooked', 'was cooking', 'am cooking', 'have cooked'], answer: 1 },
  { topic: 'present-perfect', level: 'B1', q: 'I ___ this book three times.', options: ['read', 'have read', 'am reading', 'had read'], answer: 1 },
  { topic: 'present-perfect', level: 'B1', q: 'She has lived here ___ 2015.', options: ['for', 'since', 'from', 'during'], answer: 1 },
  { topic: 'question-tags', level: 'B1', q: 'You\'re coming tonight, ___?', options: ['isn\'t it', 'aren\'t you', 'don\'t you', 'are you'], answer: 1 },
  { topic: 'question-tags', level: 'B1', q: 'He didn\'t call you, ___?', options: ['didn\'t he', 'does he', 'did he', 'was he'], answer: 2 },
  { topic: 'dependent-prepositions', level: 'B1', q: 'I\'m very interested ___ history.', options: ['on', 'at', 'in', 'about'], answer: 2 },
  { topic: 'conditionals', level: 'B1', q: 'If it rains tomorrow, we ___ at home.', options: ['stay', 'will stay', 'would stay', 'stayed'], answer: 1 },
  { topic: 'passive', level: 'B1', q: 'This bridge ___ in 1890.', options: ['built', 'was built', 'is building', 'has built'], answer: 1 },
  { topic: 'modal-verbs', level: 'B1', q: 'You ___ smoke here. It\'s forbidden.', options: ['don\'t have to', 'mustn\'t', 'needn\'t', 'might not'], answer: 1 },
  { topic: 'past-perfect', level: 'B2', q: 'When we arrived, the film ___.', options: ['already started', 'has already started', 'had already started', 'was already start'], answer: 2 },
  { topic: 'present-perfect-continuous', level: 'B2', q: 'I\'m tired. I ___ all day.', options: ['have been working', 'worked', 'had worked', 'am working'], answer: 0 },
  { topic: 'conditionals', level: 'B2', q: 'If I ___ about the traffic, I would have left earlier.', options: ['knew', 'had known', 'would know', 'have known'], answer: 1 },
  { topic: 'reported-speech', level: 'B2', q: 'She said that she ___ tired.', options: ['is', 'was', 'were', 'has been'], answer: 1 },
  { topic: 'gerunds-infinitives', level: 'B2', q: 'I\'m looking forward to ___ you.', options: ['see', 'seeing', 'to see', 'have seen'], answer: 1 },
];

// Starter exercises, so the app is usable before a Claude key is added.
// Same shape as the exercises Claude generates (see claude.js).
const fb = (topic, instruction, text, blanks, hint, explanation) =>
  ({ type: 'fill_blank', topic, instruction, text, blanks, words: [], extra_words: [], options: [], correct_option: -1, hint, explanation });
const bs = (topic, instruction, text, words, extra, hint, explanation) =>
  ({ type: 'build_sentence', topic, instruction, text, blanks: [], words, extra_words: extra, options: [], correct_option: -1, hint, explanation });
const mc = (topic, instruction, text, options, correct, hint, explanation) =>
  ({ type: 'multiple_choice', topic, instruction, text, blanks: [], words: [], extra_words: [], options, correct_option: correct, hint, explanation });

export const STARTER_SETS = {
  'present-simple': {
    title: 'Present simple — warm-up',
    intro: 'Use the present simple for habits, routines and facts. With he / she / it, add -s or -es to the verb: "she works", "he watches". For negatives and questions use do / does + the base verb.',
    exercises: [
      fb('present-simple', 'Put the verb in the correct form.', 'My brother ___ (play) football every Saturday.', [['plays']], 'He / she / it → add -s.', '"My brother" = he, so the verb takes -s: plays.'),
      fb('present-simple', 'Complete with do or does.', '___ your parents live near you?', [['Do', 'do']], 'Parents = they.', 'With I / you / we / they we use "do" in questions.'),
      fb('present-simple', 'Complete the negative sentence.', 'She ___ (not / eat) meat.', [['doesn\'t eat', 'does not eat']], 'Negative with she: does not + base verb.', 'He / she / it: doesn\'t + base verb (no -s on the verb).'),
      bs('present-simple', 'Put the words in order to make a question.', 'Asking about someone\'s work', ['Where', 'does', 'your', 'sister', 'work?'], [], 'Question word + does + subject + verb.', 'Where does your sister work? — "does" carries the -s, so the verb stays "work".'),
      bs('present-simple', 'Put the words in order.', 'A daily habit', ['I', 'usually', 'drink', 'tea', 'in', 'the', 'morning.'], ['drinks'], 'Adverbs like "usually" go before the main verb.', 'Frequency adverbs (always, usually, often) go between the subject and the verb.'),
      mc('present-simple', 'Choose the correct sentence.', '', ['He go to work by bus.', 'He goes to work by bus.', 'He going to work by bus.', 'He is go to work by bus.'], 1, 'He → -s.', '"He goes" — go becomes goes (add -es after -o).'),
    ],
  },
  'prepositions-time-place': {
    title: 'In, on, at — warm-up',
    intro: 'Time: AT for exact times (at 5 pm), ON for days and dates (on Friday, on 3 May), IN for months, years, seasons and parts of the day (in June, in the morning). Place: AT a point (at the bus stop), ON a surface (on the table), IN an enclosed space (in the box, in London).',
    exercises: [
      fb('prepositions-time-place', 'Complete with in, on or at.', 'My birthday is ___ March.', [['in']], 'Months take…', 'Months, years and seasons take "in".'),
      fb('prepositions-time-place', 'Complete with in, on or at.', 'See you ___ Friday!', [['on']], 'Days take…', 'Days and dates take "on".'),
      fb('prepositions-time-place', 'Complete with in, on or at.', 'The keys are ___ the table and the dog is ___ the garden.', [['on'], ['in']], 'Surface vs enclosed space.', '"On" a surface (table); "in" an area or enclosed space (garden).'),
      bs('prepositions-time-place', 'Put the words in order.', 'A meeting time', ['The', 'meeting', 'starts', 'at', 'nine', 'o\'clock.'], ['in'], 'Exact time → at.', 'Exact clock times take "at".'),
      mc('prepositions-time-place', 'Choose the right preposition.', 'I\'ll meet you ___ the bus stop.', ['in', 'on', 'at', 'to'], 2, 'A point / meeting place.', '"At" is used for a specific point or place where you meet: at the bus stop, at the door.'),
    ],
  },
  'question-tags': {
    title: 'Question tags — warm-up',
    intro: 'A question tag repeats the auxiliary verb and the subject pronoun. Positive sentence → negative tag ("You\'re ready, aren\'t you?"). Negative sentence → positive tag ("She isn\'t here, is she?"). If there is no auxiliary, use do / does / did ("He likes tea, doesn\'t he?").',
    exercises: [
      fb('question-tags', 'Add the question tag.', 'It\'s a lovely day, ___?', [['isn\'t it', 'isn\'t it?']], 'Positive → negative tag with "is".', 'It is → isn\'t it.'),
      fb('question-tags', 'Add the question tag.', 'You don\'t eat fish, ___?', [['do you', 'do you?']], 'Negative → positive tag.', 'You don\'t → do you.'),
      fb('question-tags', 'Add the question tag.', 'She lives in Malta, ___?', [['doesn\'t she', 'doesn\'t she?']], 'No auxiliary → use does.', 'Present simple with she → doesn\'t she.'),
      bs('question-tags', 'Put the words in order.', 'Checking something you think is true', ['They', 'went', 'home', 'early,', 'didn\'t', 'they?'], ['did'], 'Past simple → did / didn\'t.', 'Positive past simple sentence → "didn\'t they?"'),
      mc('question-tags', 'Choose the correct tag.', 'I\'m late, ___?', ['amn\'t I', 'aren\'t I', 'isn\'t I', 'don\'t I'], 1, 'A special exception!', 'The tag for "I am" is "aren\'t I?" — a well-known exception.'),
    ],
  },
  'past-simple': {
    title: 'Past simple — warm-up',
    intro: 'Use the past simple for finished actions at a finished time (yesterday, last week, in 2010). Regular verbs add -ed (worked); irregular verbs have their own form (go → went). Negatives and questions use did + base verb.',
    exercises: [
      fb('past-simple', 'Put the verb in the past simple.', 'Yesterday I ___ (buy) a new phone.', [['bought']], 'Irregular verb.', 'buy → bought.'),
      fb('past-simple', 'Complete the question.', '___ you see the match last night?', [['Did', 'did']], 'Past question auxiliary.', 'Past simple questions use "did" + base verb.'),
      fb('past-simple', 'Make it negative.', 'We ___ (not / go) out on Saturday.', [['didn\'t go', 'did not go']], 'did not + base verb.', 'After didn\'t, use the base form: go, not went.'),
      bs('past-simple', 'Put the words in order.', 'Talking about last weekend', ['What', 'did', 'you', 'do', 'last', 'weekend?'], ['done'], 'Question word + did + subject + verb.', 'What did you do…? — "did" shows the past, so "do" stays in the base form.'),
      mc('past-simple', 'Choose the correct sentence.', '', ['She didn\'t went to school.', 'She didn\'t go to school.', 'She not went to school.', 'She doesn\'t went to school.'], 1, 'One past marker only.', 'Only "did" is in the past; the main verb stays "go".'),
    ],
  },
};
