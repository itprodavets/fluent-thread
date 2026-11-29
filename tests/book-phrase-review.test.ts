import assert from 'node:assert/strict';
import { test } from 'node:test';
import { gatsbyPhraseTopicId, saveBookPhrase } from '../src/domain/book-phrases.ts';
import { assessTeacherPhrase, phraseRetryDelay } from '../src/domain/lesson-practice.ts';
import { lessonReviewQueue, lessonWordReviewDue } from '../src/domain/lesson-review.ts';
import { assess, selectLanguage } from '../src/domain/model.ts';
import type { Study } from '../src/domain/model.ts';

const now = Date.parse('2026-11-29T12:00:00Z');
const phrase = { term: 'beat on', meaning: 'упорно двигаться вперёд', explanation: 'Действие продолжается вопреки сопротивлению.' };
const paragraph = 'There is a current. So we beat on, boats against the current.';
const empty: Study = { language: 'en', languages: { en: {} }, words: [], topics: [], resources: [], results: {} };

test('a new book phrase is available for review without registering an attempt', () => {
  const saved = saveBookPhrase(empty, phrase, paragraph, 'passive');
  const [word] = saved.words;
  assert.equal(word.vocabularyLevel, 'passive');
  assert.equal(word.example, 'So we beat on, boats against the current.');
  assert.deepEqual(saved.results, {});
  assert.deepEqual(saved.topics[0].links, [word.id]);
  assert.equal(lessonWordReviewDue(saved, word.id), 0);
  assert.deepEqual(lessonReviewQueue(saved, now).due.map(item => item.word.id), [word.id]);
  assert.equal(lessonReviewQueue(selectLanguage(saved, 'fr'), now).due.length, 0);
});

test('moving a book phrase between dictionaries preserves its ID and scheduled review', () => {
  const saved = saveBookPhrase(empty, phrase, paragraph, 'passive');
  const [word] = saved.words;
  const reviewed = assessTeacherPhrase(saved, word, 'retry', now);
  const moved = saveBookPhrase(reviewed, { ...phrase, term: 'Beat on.' }, paragraph, 'active');
  assert.equal(moved.words.length, 1);
  assert.equal(moved.words[0].id, word.id);
  assert.equal(moved.words[0].vocabularyLevel, 'active');
  assert.equal(moved.results, reviewed.results);
  assert.deepEqual(moved.topics.find(topic => topic.id === gatsbyPhraseTopicId)?.links, [word.id]);
  assert.equal(lessonReviewQueue(moved, now).due.length, 0);
  assert.equal(lessonReviewQueue(moved, now + phraseRetryDelay).due[0].word.id, word.id);
});

test('a prior written review is kept while the book phrase enters spoken review', () => {
  const word = { id: 'anki-entry', language: 'en', title: phrase.term, meaning: phrase.meaning, example: 'Existing example.' };
  const written = assess({ ...empty, words: [word] }, word.id, 'independent', now, 'written');
  const saved = saveBookPhrase(written, phrase, paragraph, 'active');
  assert.equal(saved.words.length, 1);
  assert.equal(saved.words[0].example, word.example);
  assert.equal(saved.results, written.results);
  assert.equal(lessonReviewQueue(saved, now).due[0].word.id, word.id);
  const reviewed = assessTeacherPhrase(saved, saved.words[0], 'independent', now);
  assert.deepEqual(reviewed.results[word.id].schedules?.written, written.results[word.id].schedules?.written);
  assert.equal(reviewed.results[word.id].attempts, 2);
  assert.equal(lessonReviewQueue(reviewed, now).due.length, 0);
});
