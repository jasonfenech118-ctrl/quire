// The built-in exercise bank: 15 exercises per topic, 5 easy, 5 medium, 5 hard.
import tenses from './tenses.js';
import sentences from './sentences.js';
import grammar from './grammar.js';
import prepositions from './prepositions.js';

export const BANK = [...tenses, ...sentences, ...grammar, ...prepositions];

export function bankFor(topicId) {
  return BANK.filter(e => e.topic === topicId);
}

export function bankById(id) {
  return BANK.find(e => e.id === id);
}
