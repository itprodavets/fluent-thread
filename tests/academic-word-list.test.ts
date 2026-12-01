import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { importAcademicSublist } from '../src/domain/academic-word-list.ts';
import { parseChatPackage } from '../src/domain/chat-package.js';
import type { Study } from '../src/domain/model.ts';

const root = new URL('../materials/en/resources/academic-word-list/', import.meta.url);
const packet = (number: number) => parseChatPackage(readFileSync(new URL(`sublist-${number}/lesson.json`, root), 'utf8'));
const families: {headword: string; forms: string[]; frequent: string[]}[][] =
  JSON.parse(readFileSync(new URL('families.json', root), 'utf8'));

test('all AWL families and forms are present, with flashcards for the official frequent forms', () => {
  assert.deepEqual(families.map(group => group.length), [60, 60, 60, 60, 60, 60, 60, 60, 60, 30]);
  assert.deepEqual(families.map(group => group.reduce((total, family) => total + family.forms.length, 0)),
    [453, 395, 366, 293, 339, 335, 267, 308, 260, 95]);
  const all = families.flat();
  assert.equal(new Set(all.map(family => family.headword)).size, 570);
  assert.equal(new Set(all.flatMap(family => family.forms)).size, 3111);
  assert.deepEqual(all.find(family => family.headword === 'distort')?.frequent, ['distorted', 'distortion']);
  for (const [index, group] of families.entries()) {
    const { words } = packet(index + 1);
    assert.deepEqual(words.map(word => word.title), group.flatMap(family => family.frequent));
    for (const family of group) {
      assert.equal(family.forms[0], family.headword);
      assert.ok(family.frequent.every(word => family.forms.includes(word)));
    }
    for (const word of words) {
      assert.match(word.meaning, /[а-яё]/iu);
      assert.ok(word.example.toLowerCase().match(/[a-z-]+/g)?.includes(word.title), word.title);
    }
  }
});

test('AWL import switches to English, keeps existing progress, and is safe to repeat', () => {
  const starting: Study = {
    language: 'fr', languages: {fr: {}}, topics: [], resources: [],
    words: [{id: 'existing', language: 'en', title: 'Analysis', meaning: '', example: '', ownExamples: ['My own example.']}],
    results: {existing: {level: 1, result: 'independent', due: 50, attempts: 1, updated: 25}}
  };
  const sublist = packet(1);
  const added = importAcademicSublist(starting, sublist);
  assert.equal(added.language, 'en');
  assert.deepEqual(Object.keys(added.languages), ['fr', 'en']);
  assert.equal(added.words.length, 60);
  assert.equal(added.words[0].meaning, 'анализ');
  assert.deepEqual(added.words[0].ownExamples, ['My own example.']);
  assert.deepEqual(added.results, starting.results);
  assert.ok(added.topics[0].links.includes('existing'));
  assert.deepEqual(importAcademicSublist(added, sublist), added);

  const tenth = importAcademicSublist(added, packet(10));
  assert.equal(tenth.words.length, 90);
  assert.deepEqual(tenth.topics.map(topic => topic.links.length), [60, 30]);
});
