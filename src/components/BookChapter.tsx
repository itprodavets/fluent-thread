import { lazy } from 'react';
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
    notes?: { term: string; meaning: string; explanation: string }[];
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
  return <div className="book-chapter">
    <a className="book-back" href={gatsbyBookHref}>← Оглавление</a>
    <header className="book-header">
      <BookHeading />
      <h2>Глава {chapterNumerals[number - 1]}</h2>
      <div className="book-links">
        <a className="button" href={gatsbyFilmHref}>Разбор экранизации 2013 года →</a>
        <a href={chapter.source} target="_blank" rel="noreferrer">Оригинал в Standard Ebooks ↗</a>
      </div>
      {chapter.translation && <p className="sub">{chapter.translation}</p>}
    </header>
    <article className="book-text" aria-label="Английский оригинал и перевод главы">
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
            <dl>{paragraph.notes.map(note => <div key={note.term}>
              <dt lang="en">{note.term}</dt>
              <dd><strong>{note.meaning}</strong><p>{note.explanation}</p></dd>
            </div>)}</dl>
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
