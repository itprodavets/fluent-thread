import assert from 'node:assert/strict';
import { test } from 'node:test';
import { academicReviewFor, nextAcademicReview, rateAcademicWord } from '../src/domain/academic-review.ts';
import { lessonReviewQueue } from '../src/domain/lesson-review.ts';
import type { Study, Word } from '../src/domain/model.ts';
import { packStudy, unpackStudy } from '../src/domain/profile-sync.ts';

const day = 86_400_000;
const retry = 600_000;
const now = Date.parse('2026-12-01T10:00:00Z');
const word: Word = { id: 'word-1', language: 'en', title: 'analysis', meaning: 'анализ', example: 'The analysis revealed a trend.' };
const initial: Study = { language: 'en', languages: { en: {} }, words: [word], resources: [], results: {},
  topics: [{ id: 'awl-1', language: 'en', title: 'Academic Word List · Sublist 1', links: [word.id], prompt: '' }] };

test('rating decides the next review and stronger recall lengthens the interval', () => {
  assert.deepEqual(nextAcademicReview(undefined, 'again', now), { due: now + retry, intervalDays: 0 });
  assert.deepEqual(nextAcademicReview(undefined, 'hard', now), { due: now + day, intervalDays: 1 });
  assert.deepEqual(nextAcademicReview(undefined, 'good', now), { due: now + 2 * day, intervalDays: 2 });
  assert.deepEqual(nextAcademicReview(undefined, 'easy', now), { due: now + 4 * day, intervalDays: 4 });
  assert.deepEqual(nextAcademicReview({ due: now, intervalDays: 7 }, 'good', now), { due: now + 14 * day, intervalDays: 14 });
});

test('a rating survives profile serialization, fulfils a due review and rejects another rating before its due time', () => {
  const rated = rateAcademicWord(initial, word.id, 'again', now);
  const stored = unpackStudy(packStudy(rated));
  assert.deepEqual(stored.words[0].academicReview, { intervalDays: 0, due: now + retry });
  assert.deepEqual(stored.results, initial.results);
  assert.equal(lessonReviewQueue(stored, now).nextAt, now + retry);
  assert.deepEqual(lessonReviewQueue(stored, now).due, []);
  assert.equal(lessonReviewQueue(stored, now + retry).due[0].academic, true);
  assert.equal(rateAcademicWord(stored, word.id, 'easy', now + retry - 1), stored);
  const good = rateAcademicWord(stored, word.id, 'good', now + retry);
  assert.equal(lessonReviewQueue(good, now + retry).due.length, 0);
  assert.equal(lessonReviewQueue(good, now + retry).nextAt, now + retry + 2 * day);
});

test('legacy AWL reviews keep their date and recognition grades leave spoken results intact', () => {
  const legacy: Study = { ...initial, results: { [word.id]: {
    level: 2, result: 'independent', due: now, attempts: 2, updated: now - 3 * day, mode: 'spoken'
  } } };
  assert.deepEqual(academicReviewFor(word, legacy.results[word.id]), { due: now, intervalDays: 3 });
  assert.equal(lessonReviewQueue(legacy, now).due[0].academic, true);
  const shared = { ...legacy, topics: [...legacy.topics,
    { id: 'lesson', language: 'en', title: 'A lesson', links: [word.id], prompt: '' }] };
  const rated = rateAcademicWord(shared, word.id, 'good', now);
  assert.equal(rated.results, legacy.results);
  assert.deepEqual(rated.words[0].academicReview, { due: now + 6 * day, intervalDays: 6 });
  const queue = lessonReviewQueue(rated, now);
  assert.equal(queue.due.length, 1);
  assert.equal(queue.due[0].academic, undefined);
  assert.equal(queue.due[0].topics[0].id, 'lesson');
  assert.equal(queue.nextAt, now + 6 * day);
});
