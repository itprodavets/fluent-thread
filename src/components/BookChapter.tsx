import chapter from '../../materials/en/books/the-great-gatsby/chapter-1.json';
import { bookShelfHref, gatsbyFilmHref } from '../domain/book-routes';
import './book-reading.css';

export function BookChapter() {
  return <div className="book-chapter">
    <a className="book-back" href={bookShelfHref}>← Книги и рассказы</a>
    <header className="book-header">
      <p className="sub">F. Scott Fitzgerald · 1925</p>
      <h1 lang="en">The Great Gatsby</h1>
      <h2>Глава I</h2>
      <div className="book-links">
        <a className="button" href={gatsbyFilmHref}>Разбор экранизации 2013 года →</a>
        <a href={chapter.source} target="_blank" rel="noreferrer">Оригинал в Standard Ebooks ↗</a>
      </div>
    </header>
    <article className="book-text" aria-label="Английский оригинал и перевод главы">
      {chapter.paragraphs.map((paragraph, index) => <div className="book-paragraph" key={index}>
        <p className="book-prose" lang="en">{paragraph.parts
          ? paragraph.parts.map((part, partIndex) => part.italic ? <em key={partIndex}>{part.text}</em> : part.text)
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
  </div>;
}
