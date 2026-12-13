import { F, B, M, topic } from './helpers.js';

export default [
  ...topic('prepositions-time-place', 'Complete with the correct preposition.', [
    F(1, 'My birthday is ___ March.', 'in', 'Months → in.'),
    F(1, 'See you ___ Monday!', 'on', 'Days → on.'),
    B(1, "The class starts at nine o'clock.", 'Clock times → at.', ['in']),
    B(2, 'The keys are on the table.', 'On a surface.', ['in']),
    M(1, 'I live ___ London.', ['in', 'at', 'on', 'to'], 'Cities and countries → in.'),
    F(4, 'I was born ___ 1990, ___ a Tuesday.', 'in;on', 'Years → in; days → on.'),
    F(4, 'We usually go skiing ___ winter.', 'in', 'Seasons → in.'),
    B(4, 'Meet me at the bus stop.', 'A point or meeting place → at.'),
    B(5, 'There is a picture on the wall.', 'On a wall (a surface).', ['in']),
    M(5, "I'll see you ___ the morning.", ['in', 'on', 'at', 'by'], 'Parts of the day → in the morning (but at night).'),
    F(7, "She's ___ the bus now. She'll be here soon.", 'on', 'Public transport → on (on the bus, on the train).'),
    F(8, "Let's meet ___ Christmas Day ___ the evening.", 'on;in', 'A specific day → on; part of the day → in.'),
    B(8, 'He arrived in Paris at midnight.', 'arrive in + city; at + exact time.', ['to']),
    M(8, "I'll finish the report ___ Friday at the latest.", ['by', 'until', 'in', 'at'], 'by = not later than.'),
    M(9, 'Is there anybody ___ home?', ['at', 'in', 'on', 'to'], 'at home, at work, at school.'),
  ]),

  ...topic('dependent-prepositions', 'Complete with the correct preposition.', [
    F(2, "I'm interested ___ art.", 'in', 'interested in.'),
    F(2, 'Listen ___ me!', 'to', 'listen to.'),
    B(2, 'She is afraid of spiders.', 'afraid of.'),
    B(3, 'We are waiting for the bus.', 'wait for.', ['to']),
    M(3, 'It depends ___ the weather.', ['on', 'of', 'from', 'at'], 'depend on.'),
    F(4, "He's very good ___ maths.", 'at', 'good at.'),
    F(5, "I'm tired ___ waiting.", 'of', 'tired of.'),
    B(5, 'She apologised for being late.', 'apologise for + -ing.', ['to']),
    B(5, 'I completely agree with you.', 'agree with + person.'),
    M(5, "She's married ___ a doctor.", ['to', 'with', 'by', 'at'], 'married to.'),
    F(7, 'They accused him ___ stealing the money.', 'of', 'accuse someone of.'),
    F(8, 'I congratulated her ___ passing her exams.', 'on', 'congratulate someone on.'),
    B(8, 'He insisted on paying for dinner.', 'insist on + -ing.'),
    M(8, "Breakfast isn't included. You have to pay ___ it separately.", ['for', 'on', 'at', 'to'], 'pay for something.'),
    M(9, "She's responsible ___ the marketing team.", ['for', 'of', 'to', 'with'], 'responsible for.'),
  ]),
];
