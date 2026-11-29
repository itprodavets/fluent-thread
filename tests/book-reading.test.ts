import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const chapter = JSON.parse(readFileSync(new URL('../materials/en/books/the-great-gatsby/chapter-1.json', import.meta.url), 'utf8')) as {
  paragraphs: {
    en: string;
    ru: string;
    breakAfter?: boolean;
    notes?: { term: string; meaning: string; explanation: string }[];
    parts?: { text: string; italic?: boolean }[];
  }[];
};

test('Gatsby chapter I preserves the complete Standard Ebooks text with one translation per paragraph', () => {
  assert.equal(chapter.paragraphs.length, 152);
  assert.equal(chapter.paragraphs.filter(paragraph => paragraph.breakAfter).length, 2);
  const text = chapter.paragraphs.map(paragraph => paragraph.en).join('\n\n');
  assert.equal(createHash('sha256').update(text).digest('hex'), '9814f0e5f3c6a854f69d65bd56c9a7889dc39d2d02b411fb184aa4f9a937567b');
  assert.ok(chapter.paragraphs.every(paragraph => /[А-Яа-яЁё]/u.test(paragraph.ru)));
  const formatted = chapter.paragraphs.filter(paragraph => paragraph.parts);
  assert.equal(formatted.length, 7);
  for (const paragraph of formatted) assert.equal(paragraph.parts!.map(part => part.text).join(''), paragraph.en);
});

test('each phrase annotation points to the text of its paragraph', () => {
  const notes = chapter.paragraphs.flatMap(paragraph => (paragraph.notes ?? []).map(note => ({ ...note, en: paragraph.en })));
  assert.ok(notes.length >= 40);
  assert.ok(notes.every(note => note.en.includes(note.term) && note.meaning.trim() && note.explanation.trim()));
});
