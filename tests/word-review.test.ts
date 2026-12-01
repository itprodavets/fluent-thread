import assert from 'node:assert/strict';
import { test } from 'node:test';
import { wordReviewFor, nextWordReview, rateWordReview } from '../src/domain/word-review.ts';
import { lessonReviewQueue } from '../src/domain/lesson-review.ts';
import type { Study, Word } from '../src/domain/model.ts';
import { packStudy, unpackStudy } from '../src/domain/profile-sync.ts';
import { libraryWordReviewContent } from '../src/domain/vocabulary.ts';
import { splitWordInContext } from '../src/domain/word-in-context.ts';

const day = 86_400_000;
const retry = 600_000;
const now = Date.parse('2026-12-01T10:00:00Z');
const word: Word = { id: 'word-1', language: 'en', title: 'analysis', meaning: 'анализ', example: 'The analysis revealed a trend.' };
const initial: Study = { language: 'en', languages: { en: {} }, words: [word], resources: [], results: {},
  topics: [{ id: 'awl-1', language: 'en', title: 'Academic Word List · Sublist 1', links: [word.id], prompt: '' }] };

test('rating decides the next review and stronger recall lengthens the interval', () => {
  assert.deepEqual(nextWordReview(undefined, 'again', now), { due: now + retry, intervalDays: 0 });
  assert.deepEqual(nextWordReview(undefined, 'hard', now), { due: now + day, intervalDays: 1 });
  assert.deepEqual(nextWordReview(undefined, 'good', now), { due: now + 2 * day, intervalDays: 2 });
  assert.deepEqual(nextWordReview(undefined, 'easy', now), { due: now + 4 * day, intervalDays: 4 });
  assert.deepEqual(nextWordReview({ due: now, intervalDays: 7 }, 'good', now), { due: now + 14 * day, intervalDays: 14 });
});

test('a rating survives profile serialization, fulfils a due review and rejects another rating before its due time', () => {
  const rated = rateWordReview(initial, word.id, 'again', now);
  const stored = unpackStudy(packStudy(rated));
  assert.deepEqual(stored.words[0].contextReview, { intervalDays: 0, due: now + retry });
  assert.deepEqual(stored.results, initial.results);
  assert.equal(lessonReviewQueue(stored, now).nextAt, now + retry);
  assert.deepEqual(lessonReviewQueue(stored, now).due, []);
  assert.equal(lessonReviewQueue(stored, now + retry).due[0].context, true);
  assert.equal(rateWordReview(stored, word.id, 'easy', now + retry - 1), stored);
  const good = rateWordReview(stored, word.id, 'good', now + retry);
  assert.equal(lessonReviewQueue(good, now + retry).due.length, 0);
  assert.equal(lessonReviewQueue(good, now + retry).nextAt, now + retry + 2 * day);
});

test('legacy AWL reviews keep their date and recognition grades leave spoken results intact', () => {
  const legacy: Study = { ...initial, results: { [word.id]: {
    level: 2, result: 'independent', due: now, attempts: 2, updated: now - 3 * day, mode: 'spoken'
  } } };
  assert.deepEqual(wordReviewFor(word, legacy.results[word.id]), { due: now, intervalDays: 3 });
  assert.equal(lessonReviewQueue(legacy, now).due[0].context, true);
  const shared = { ...legacy, topics: [...legacy.topics,
    { id: 'lesson', language: 'en', title: 'A lesson', links: [word.id], prompt: '' }] };
  const rated = rateWordReview(shared, word.id, 'good', now);
  assert.equal(rated.results, legacy.results);
  assert.deepEqual(rated.words[0].contextReview, { due: now + 6 * day, intervalDays: 6 });
  const queue = lessonReviewQueue(rated, now);
  assert.equal(queue.due.length, 1);
  assert.equal(queue.due[0].context, undefined);
  assert.equal(queue.due[0].topics[0].id, 'lesson');
  assert.equal(queue.nextAt, now + 6 * day);
});

test('standalone words in another language get a context schedule without requiring an AWL topic or example', () => {
  const spanish: Word = { id: 'es-1', language: 'es', title: 'tomar', meaning: 'брать', example: '', ankiGuid: 'card-1' };
  const profile: Study = { ...initial, language: 'es', words: [word, spanish], topics: [], results: {
    [spanish.id]: { due: now + 30 * day, level: 5, updated: now, attempts: 3, result: 'independent', mode: 'spoken' }
  } };
  assert.equal(rateWordReview(profile, word.id, 'good', now), profile);
  const rated = rateWordReview(profile, spanish.id, 'good', now);
  assert.equal(rated.words[1].contextReview?.due, now + 2 * day);
  assert.equal(rated.words[1].ankiGuid, spanish.ankiGuid);
  assert.equal(rated.results, profile.results);
  assert.deepEqual(lessonReviewQueue(rated, now + 2 * day).due.map(item => [item.word.id, item.context]), [[spanish.id, true]]);
  assert.deepEqual(lessonReviewQueue({ ...rated, language: 'en' }, now + 2 * day).due, []);
});

test('a prior AWL schedule is available from the dictionary and carries forward when rated', () => {
  const stored = { ...word, academicReview: { due: now, intervalDays: 4 } };
  const profile = { ...initial, words: [stored], topics: [] };
  assert.equal(wordReviewFor(stored), stored.academicReview);
  assert.equal(lessonReviewQueue(profile, now).due[0].at, now);
  const rated = rateWordReview(profile, word.id, 'easy', now);
  assert.deepEqual(wordReviewFor(rated.words[0]), { due: now + 12 * day, intervalDays: 12 });
});

test('the dictionary uses its own context and can add a meaning before scheduling a bare word', () => {
  const bare = { ...word, meaning: ' ', example: '', ownExamples: ['The analysis was fast.'] };
  const profile = { ...initial, words: [bare], topics: [] };
  assert.deepEqual(libraryWordReviewContent(bare), { title: 'analysis', language: 'en', meaning: ' ',
    example: 'The analysis was fast.', analysis: undefined });
  assert.equal(rateWordReview(profile, bare.id, 'good', now), profile);
  const withMeaning = { ...profile, words: [{ ...bare, meaning: 'анализ' }] };
  assert.equal(rateWordReview(withMeaning, bare.id, 'good', now).words[0].id, bare.id);
  assert.deepEqual(splitWordInContext('我开始学习中文。', '学习', 'zh'), ['我开始', '学习', '中文。']);
});
