// The topic map. Exercises live in js/bank/.

export const LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1'];

export const TOPICS = [
  // Tenses
  { id: 'present-simple', name: 'Present simple', level: 'A1', group: 'Tenses',
    about: 'Habits, facts and routines: "She works in a bank."' },
  { id: 'present-continuous', name: 'Present continuous', level: 'A1', group: 'Tenses',
    about: 'Things happening now or around now: "I am reading."' },
  { id: 'past-simple', name: 'Past simple', level: 'A2', group: 'Tenses',
    about: 'Finished actions in the past: "We went home yesterday."' },
  { id: 'past-continuous', name: 'Past continuous', level: 'A2', group: 'Tenses',
    about: 'Actions in progress in the past: "I was cooking when you called."' },
  { id: 'future-forms', name: 'Future: will, going to, present continuous', level: 'A2', group: 'Tenses',
    about: 'Decisions, plans, predictions and arrangements.' },
  { id: 'present-perfect', name: 'Present perfect', level: 'B1', group: 'Tenses',
    about: 'Past actions connected to now: "I have lost my keys."' },
  { id: 'used-to', name: 'Used to / be used to', level: 'B1', group: 'Tenses',
    about: 'Past habits ("I used to smoke") and being accustomed ("I\'m used to it").' },
  { id: 'present-perfect-continuous', name: 'Present perfect continuous', level: 'B2', group: 'Tenses',
    about: '"I have been waiting for an hour."' },
  { id: 'past-perfect', name: 'Past perfect', level: 'B2', group: 'Tenses',
    about: 'The earlier past: "The film had started when we arrived."' },
  { id: 'future-continuous-perfect', name: 'Future continuous and future perfect', level: 'B2', group: 'Tenses',
    about: '"This time tomorrow I\'ll be flying." "By six I\'ll have finished."' },
  // Sentences
  { id: 'questions-word-order', name: 'Questions and word order', level: 'A2', group: 'Sentences',
    about: 'do / does / did questions, subject questions and indirect questions.' },
  { id: 'question-tags', name: 'Question tags', level: 'B1', group: 'Sentences',
    about: 'Short questions at the end: "It\'s cold, isn\'t it?"' },
  { id: 'conditionals', name: 'Conditionals', level: 'B1', group: 'Sentences',
    about: 'If sentences: zero, first, second, third and mixed.' },
  { id: 'relative-clauses', name: 'Relative clauses', level: 'B1', group: 'Sentences',
    about: 'who, which, that, whose, where.' },
  { id: 'reported-speech', name: 'Reported speech', level: 'B2', group: 'Sentences',
    about: '"She said she was tired." "He asked where I lived."' },
  { id: 'wishes', name: 'Wishes and regrets', level: 'B2', group: 'Sentences',
    about: '"I wish I had more time." "If only I hadn\'t said that."' },
  // Grammar
  { id: 'pronouns-possessives', name: 'Pronouns and possessives', level: 'A1', group: 'Grammar',
    about: 'I / me / my / mine / myself, and the possessive \'s.' },
  { id: 'articles', name: 'Articles (a, an, the)', level: 'A2', group: 'Grammar',
    about: 'When to use a, an, the or no article.' },
  { id: 'quantifiers', name: 'Quantifiers', level: 'A2', group: 'Grammar',
    about: 'some, any, much, many, a few, a little, few, little.' },
  { id: 'comparatives', name: 'Comparatives and superlatives', level: 'A2', group: 'Grammar',
    about: 'bigger, more expensive, the best, as ... as.' },
  { id: 'modal-verbs', name: 'Modal verbs', level: 'B1', group: 'Grammar',
    about: 'can, could, must, have to, should, might, must have.' },
  { id: 'passive', name: 'The passive', level: 'B1', group: 'Grammar',
    about: '"The house was built in 1990."' },
  { id: 'gerunds-infinitives', name: 'Gerunds and infinitives', level: 'B2', group: 'Grammar',
    about: '"I enjoy swimming" vs "I want to swim".' },
  // Prepositions
  { id: 'prepositions-time-place', name: 'Prepositions of time and place', level: 'A1', group: 'Prepositions',
    about: 'in / on / at / by for time and place.' },
  { id: 'dependent-prepositions', name: 'Dependent prepositions', level: 'B1', group: 'Prepositions',
    about: 'Words with a fixed preposition: "interested in", "depend on".' },
];

export function topicById(id) {
  return TOPICS.find(t => t.id === id);
}

// Difficulty tiers used by the grammar check.
export const TIERS = ['easy', 'medium', 'hard'];
export function tierOf(d) { return d <= 3 ? 0 : d <= 6 ? 1 : 2; }
