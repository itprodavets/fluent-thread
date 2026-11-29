import { lazy, useMemo, useState } from 'react';
import { useWorkspace } from '../context';
import { gatsbyPhraseTopicId, saveBookPhrase } from '../domain/book-phrases';
import type { BookPhrase } from '../domain/book-phrases';
import { lessonReviewHash } from '../domain/lesson-review';
import { selectLanguage } from '../domain/model';
import { vocabularyPhraseKey } from '../domain/vocabulary-phrase';
import { bookShelfHref, chapterNumerals, gatsbyBookHref, gatsbyChapterHref, gatsbyFilmHref } from '../domain/book-routes';
import './book-reading.css';

type Chapter = {
  source: string;
  translation?: string;
  paragraphs: {
    en: string;
    ru: string;
    breakAfter?: boolean;
    kind?: 'verse' | 'quote' | 'schedule' | 'heading' | 'list-item';
    cells?: string[];
    parts?: { text: string; italic?: boolean; bold?: boolean }[];
    notes?: BookPhrase[];
  }[];
};

const chapterFiles = import.meta.glob<Chapter>('../../materials/en/books/the-great-gatsby/chapter-*.json', { import: 'default' });
const chapters = chapterNumerals.map((_, index) => {
  return lazy(async () => {
    const chapter = await chapterFiles['../../materials/en/books/the-great-gatsby/chapter-' + (index + 1) + '.json']();
    return { default: () => <ChapterReader chapter={chapter} number={index + 1} /> };
  });
});

function BookHeading() {
  return <>
    <p className="sub">F. Scott Fitzgerald · 1925</p>
    <h1 lang="en">The Great Gatsby</h1>
  </>;
}

export function BookContents() {
  return <div className="book-chapter">
    <a className="book-back" href={bookShelfHref}>← Книги и рассказы</a>
    <header className="book-header">
      <BookHeading />
      <p>Английский оригинал, перевод по абзацам и разбор выражений.</p>
    </header>
    <section className="book-contents" aria-labelledby="book-contents-title">
      <h2 id="book-contents-title">Оглавление</h2>
      <nav className="book-contents-links" aria-label="Главы романа">
        {chapterNumerals.map((number, index) =>
          <a className="button" key={number} href={gatsbyChapterHref(index + 1)}>Глава {number}</a>)}
      </nav>
    </section>
    <a className="book-back" href={gatsbyFilmHref}>Разбор экранизации 2013 года →</a>
  </div>;
}

export function BookChapter({ number }: { number: number }) {
  const Reader = chapters[number - 1];
  return <Reader />;
}

function ChapterReader({ chapter, number }: { chapter: Chapter; number: number }) {
  const { study, update, notify } = useWorkspace();
  const [saving, setSaving] = useState('');
  const savedPhrases = useMemo(() => {
    const links = new Set(study.topics.find(topic => topic.id === gatsbyPhraseTopicId)?.links);
    return new Map(study.words.filter(word => word.language === 'en' && links.has(word.id))
      .map(word => [vocabularyPhraseKey('en', word.title, word.meaning), word.vocabularyLevel]));
  }, [study.topics, study.words]);

  async function save(phrase: BookPhrase, paragraph: string, level: 'active' | 'passive') {
    if (saving) return;
    setSaving(vocabularyPhraseKey('en', phrase.term, phrase.meaning));
    try {
      if (await update(current => saveBookPhrase(current, phrase, paragraph, level))) {
        notify(level === 'active' ? 'Фраза сохранена в активный словарь.' : 'Фраза сохранена в пассивный словарь.');
      }
    } finally { setSaving(''); }
  }

  return <div className="book-chapter">
    <a className="book-back" href={gatsbyBookHref}>← Оглавление</a>
    <header className="book-header">
      <BookHeading />
      <h2>Глава {chapterNumerals[number - 1]}</h2>
      <div className="book-links">
        <a className="button" href={gatsbyFilmHref}>Разбор экранизации 2013 года →</a>
        {savedPhrases.size > 0 && <a className="button" href={lessonReviewHash} onClick={async event => {
          if (study.language === 'en') return;
          event.preventDefault();
          if (await update(current => selectLanguage(current, 'en'))) location.hash = lessonReviewHash;
        }}>Повторить сегодня</a>}
        <a href={chapter.source} target="_blank" rel="noreferrer">Оригинал в Standard Ebooks ↗</a>
      </div>
      {chapter.translation && <p className="sub">{chapter.translation}</p>}
    </header>
    <article className="book-text reading-paper" aria-label="Английский оригинал и перевод главы">
      {chapter.paragraphs.map((paragraph, index) => <div className="book-paragraph" data-style={paragraph.kind} key={index}>
        <p className="book-prose" lang="en">{paragraph.cells ? <>
          <span>{paragraph.cells[0]}</span><span>{paragraph.cells.slice(1).join(' ')}</span>
        </> : paragraph.parts
          ? paragraph.parts.map((part, partIndex) => {
            const fragment = part.italic ? <em>{part.text}</em> : part.text;
            return part.bold ? <strong key={partIndex}>{fragment}</strong> : <span key={partIndex}>{fragment}</span>;
          })
          : paragraph.en}</p>
        <div className="book-paragraph-tools">
          <details className="book-disclosure">
            <summary>Показать перевод</summary>
            <p lang="ru">{paragraph.ru}</p>
          </details>
          {!!paragraph.notes?.length && <details className="book-disclosure">
            <summary>Разбор фраз</summary>
            <dl>{paragraph.notes.map(note => {
              const key = vocabularyPhraseKey('en', note.term, note.meaning);
              const level = savedPhrases.get(key);
              return <div key={key}>
                <dt lang="en">{note.term}</dt>
                <dd>
                  <strong>{note.meaning}</strong><p>{note.explanation}</p>
                  <div className="book-phrase-actions" role="group" aria-label={'Сохранить: ' + note.term}>
                    <button type="button" aria-pressed={level === 'active'} disabled={!!saving}
                      onClick={() => void save(note, paragraph.en, 'active')}>В активный</button>
                    <button type="button" aria-pressed={level === 'passive'} disabled={!!saving}
                      onClick={() => void save(note, paragraph.en, 'passive')}>В пассивный</button>
                  </div>
                </dd>
              </div>;
            })}</dl>
          </details>}
        </div>
        {paragraph.breakAfter && <hr className="book-break" />}
      </div>)}
    </article>
    <nav className="book-chapter-navigation" aria-label="Переход между главами">
      {number > 1 && <a className="button" href={gatsbyChapterHref(number - 1)}>← Глава {chapterNumerals[number - 2]}</a>}
      <a className="button" href={gatsbyBookHref}>Оглавление</a>
      {number < chapterNumerals.length && <a className="button" href={gatsbyChapterHref(number + 1)}>Глава {chapterNumerals[number]} →</a>}
    </nav>
  </div>;
}
