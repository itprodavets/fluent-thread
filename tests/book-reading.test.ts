import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gatsbyBookHref, gatsbyChapterHref, gatsbyChapterNumber } from '../src/domain/book-routes.ts';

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

const chapterSources = [
  [137, 0, '2dd589accde586bf78b90f7e117c504c6ca4d8567b982ce3cceb3f15c08007b4'],
  [171, 1, '5b6786460aa239a7f08419c9a45807e339b9f77074cd25d93849fa13f4415866'],
  [170, 4, 'cb526a42ee9774faea35a417351b17ff87b57a7b0ff163e3dcbd30692fb43c76'],
  [153, 1, '22f4d537a630fea867424e3c9cd380898660a71a1fd26e8ad0061c98aba14921'],
  [135, 1, '5c4d1ae1ea9a0cc99c7502b9e4dfc7a828f24da81d2d2b8ccdee3852fef6f1f8'],
  [415, 4, '2e1e4b356ee918e51102d542ea4290753543251816129ac5bd6eaee477c63030'],
  [113, 7, '3c611d47f5ecc0965be627856a86f08131a635ee75b052fb8fc8c420ca4f4d15'],
  [170, 5, '77b57acb1ea9b78ba5e41043221769c6c6bc253f3b4b7f54f742c948da442cbd']
] as const;

test('chapters II to IX preserve every source block, with Russian text and contextual notes', () => {
  for (const [index, [count, breaks, digest]] of chapterSources.entries()) {
    const number = index + 2;
    const current = JSON.parse(readFileSync(new URL('../materials/en/books/the-great-gatsby/chapter-' + number + '.json', import.meta.url), 'utf8')) as {
      paragraphs: ((typeof chapter.paragraphs)[number] & { kind?: string; cells?: string[] })[];
    };
    const paragraphs = current.paragraphs;
    assert.equal(paragraphs.length, count);
    assert.equal(paragraphs.filter(paragraph => paragraph.breakAfter).length, breaks);
    assert.equal(createHash('sha256').update(paragraphs.map(paragraph => paragraph.en).join('\n\n')).digest('hex'), digest);
    assert.ok(paragraphs.every(paragraph => /[А-Яа-яЁё]/u.test(paragraph.ru)));
    assert.ok(paragraphs.some(paragraph => paragraph.notes?.length));
    for (const paragraph of paragraphs) {
      if (paragraph.parts) assert.equal(paragraph.parts.map(part => part.text).join('').trim(), paragraph.en);
      if (paragraph.kind === 'verse') assert.equal(paragraph.en.split('\n').length, paragraph.ru.split('\n').length);
      if (paragraph.kind === 'schedule') assert.equal(paragraph.cells?.join(' '), paragraph.en);
      for (const note of paragraph.notes ?? []) assert.ok(paragraph.en.includes(note.term) && note.meaning.trim() && note.explanation.trim());
    }
    if (number === 9) assert.equal(paragraphs.filter(paragraph => paragraph.kind === 'schedule').length, 7);
  }
});

test('book chapter links round-trip and invalid chapter paths stay outside the reader', () => {
  for (let number = 1; number <= 9; number++) assert.equal(gatsbyChapterNumber(gatsbyChapterHref(number)), number);
  for (const invalid of [0, 1.5, 10, NaN]) assert.equal(gatsbyChapterNumber(gatsbyChapterHref(invalid)), undefined);
  assert.equal(gatsbyChapterNumber(gatsbyBookHref), undefined);
});
