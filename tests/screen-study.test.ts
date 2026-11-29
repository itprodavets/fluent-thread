import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import { importedLessonsFor } from '../src/domain/imported-lessons.ts';
import type { Study } from '../src/domain/model.ts';
import { addFilmPractice, filmLevels, filmText } from '../src/domain/screen-study.ts';
import type { FilmGuide } from '../src/domain/screen-study.ts';
import { alignedSubtitles, parseSubtitles, subtitleTime } from '../src/domain/subtitles.ts';

const library = new URL('../materials/en/screen/', import.meta.url);
const guides = readdirSync(library).map(directory => JSON.parse(readFileSync(new URL(directory + '/guide.json', library), 'utf8')) as FilmGuide);

test('every published film scene has a usable and distinct version at every offered level', () => {
  assert.deepEqual(guides.map(film => film.title).sort(), ['Green Book', 'Inception', 'The Great Gatsby', 'The Social Network']);
  for (const film of guides) for (const chapter of film.chapters) {
    const versions = filmLevels.map(level => filmText(chapter, level));
    for (const field of ['text', 'translation', 'listening', 'answer', 'discussion', 'model', 'dialogue'] as const) {
      assert.ok(versions.every(version => version[field].trim()), film.title + ': ' + chapter.title + ': ' + field);
      assert.equal(new Set(versions.map(version => version[field])).size, 3, film.title + ': ' + chapter.title + ': ' + field);
    }
    for (const { text, translation } of versions) assert.equal(text.split(/\n{2,}/).length, translation.split(/\n{2,}/).length);
    assert.ok(chapter.phrases.every(parts => parts.length === 3 && parts.every(part => part.trim())));
  }
});

test('adding a film level keeps existing review IDs and links each dialogue to the same scene and level', () => {
  const film = guides.find(item => item.title === 'The Great Gatsby')!;
  const initial: Study = { language: 'en', languages: { en: {} }, words: [], topics: [], resources: [], results: {} };
  const b2 = addFilmPractice(initial, film, 'B2');
  const b2Dialogue = b2.next.resources.find(resource => resource.kind === 'dialogue')!;
  const b2Edited = { ...b2.next, resources: b2.next.resources.map(resource =>
    resource.id === b2Dialogue.id ? { ...resource, text: 'An edited B2 dialogue' } : resource) };
  const c1 = addFilmPractice(b2Edited, film, 'C1');
  assert.equal(c1.topicId, b2.topicId);
  assert.equal(addFilmPractice(c1.next, film, 'B2').next, c1.next);
  assert.equal(c1.next.resources.find(resource => resource.id === b2Dialogue.id)?.text, 'An edited B2 dialogue');
  assert.equal(c1.next.words.length, b2.next.words.length);
  const lessons = importedLessonsFor(c1.next);
  assert.equal(lessons.length, 2 * film.chapters.length);
  for (const chapter of film.chapters) {
    const advanced = lessons.find(lesson => lesson.title === chapter.title && lesson.level === 'C1');
    assert.deepEqual(advanced?.questions, [[chapter.variants.C1.listening, chapter.variants.C1.answer], [chapter.variants.C1.discussion, chapter.variants.C1.model]]);
  }
});

test('subtitle reader retains lines and aligns Russian cues by timing', () => {
  const cues = parseSubtitles('\uFEFF1\r\n00:01:02,300 --> 00:01:04,800\r\n<i>First &amp; second.</i>\r\n- Third.\r\n\r\n2\r\n00:01:04,800 --> 00:01:05,800\r\nNext line.');
  const russian = parseSubtitles('WEBVTT\n\n01:02.500 --> 01:04.000 align:start\nПервая реплика.\n\n01:04.000 --> 01:04.800\nПродолжение.\n\n01:04.800 --> 01:06.000\nСледующая.');
  assert.equal(cues.length, 2);
  assert.equal(cues[0].text, 'First & second.\n- Third.');
  assert.equal(subtitleTime(cues[0].start), '00:01:02');
  assert.equal(alignedSubtitles(cues[0], russian), 'Первая реплика.\nПродолжение.');
  assert.equal(alignedSubtitles(cues[1], russian), 'Следующая.');
});
