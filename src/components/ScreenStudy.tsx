import { useEffect, useRef, useState } from 'react';
import { useWorkspace } from '../context';
import { gatsbyBookHref, gatsbyFilmId } from '../domain/book-routes';
import { materialLessonHref } from '../domain/material-route';
import { selectLanguage } from '../domain/model';
import { addFilmPractice, filmDialogueTitle, filmLevels, filmText, filmTopic } from '../domain/screen-study';
import type { FilmGuide, FilmLevel } from '../domain/screen-study';
import { FilmSubtitles } from './FilmSubtitles';
import './screen-study.css';

const guides = import.meta.glob<FilmGuide>('../../materials/en/screen/*/guide.json', { eager: true, import: 'default' });
const films = Object.entries(guides).map(([path, guide]) => ({ id: path.split('/').at(-2)!, ...guide }))
  .sort((a, b) => Number(b.id === gatsbyFilmId) - Number(a.id === gatsbyFilmId) || a.title.localeCompare(b.title));

const levelNames: Record<FilmLevel, string> = { B1: 'Основной смысл', B2: 'Детали речи', C1: 'Подтекст и оттенки' };
const paragraphs = (text: string) => text.trim().split(/\r?\n\s*\r?\n/);

export function ScreenStudy() {
  const { study, update, notify } = useWorkspace();
  const [film, setFilm] = useState(() => films.find(entry => location.hash === '#screen/' + entry.id) ?? films[0]);
  const [level, setLevel] = useState<FilmLevel>('B2');
  const [mode, setMode] = useState<'scenes' | 'subtitles'>('scenes');
  const [position, setPosition] = useState(0);
  const [busy, setBusy] = useState(false);
  const sceneHeading = useRef<HTMLHeadingElement>(null);
  const focusScene = useRef(false);
  useEffect(() => {
    if (!focusScene.current) return;
    focusScene.current = false;
    sceneHeading.current?.focus();
  }, [position]);

  function moveScene(index: number) {
    focusScene.current = true;
    setPosition(index);
  }
  const chapter = film.chapters[position];
  const version = filmText(chapter, level);
  const en = paragraphs(version.text);
  const ru = paragraphs(version.translation);
  const storedTopic = study.topics.find(entry => entry.language === 'en' && entry.title === filmTopic(film).title);
  const imported = !!storedTopic && film.chapters.every(entry => study.resources.some(resource => resource.topicId === storedTopic.id
    && resource.kind === 'dialogue' && resource.title === filmDialogueTitle(entry, level)));

  async function openPractice() {
    setBusy(true);
    try {
      let href = '';
      const saved = await update(current => {
        const { next, topicId } = addFilmPractice(current, film, level);
        if (!topicId) return current;
        const dialogue = next.resources.find(resource => resource.topicId === topicId && resource.kind === 'dialogue'
          && resource.title === filmDialogueTitle(chapter, level));
        href = materialLessonHref(topicId, dialogue?.id);
        return selectLanguage(next, 'en');
      });
      if (saved && href) location.hash = href;
    } catch {
      notify('Не удалось сохранить практику. Попробуй ещё раз.');
    } finally {
      setBusy(false);
    }
  }

  return <div className="film-study">
    <header className="film-heading">
      <h1>Кино и сериалы</h1>
      <p>Смотри на английском, проверяй понимание и обсуждай сцены.</p>
    </header>
    <section aria-label="Фильмы" className="film-catalog">
      {films.map(entry => <button type="button" className="film-choice" key={entry.id} aria-pressed={entry.id === film.id}
        onClick={() => { setFilm(entry); if (entry.id !== film.id) { setPosition(0); setMode('scenes'); } }}>
        <strong lang="en">{entry.title}</strong>
        <span>{entry.year} · {entry.chapters.length} сцен</span>
      </button>)}
    </section>
    <section className="film-controls" aria-label="Настройки занятия">
      <div className="film-title">
        <h2 lang="en">{film.title}</h2>
        <p>{film.description}</p>
      </div>
      <div className="film-switches">
        <div className="film-switch-group" role="group" aria-label="Режим">
          <button type="button" aria-pressed={mode === 'scenes'} onClick={() => setMode('scenes')}>По сценам</button>
          <button type="button" aria-pressed={mode === 'subtitles'} onClick={() => setMode('subtitles')}>По репликам</button>
        </div>
        {mode === 'scenes' && <div className="film-level">
          <div className="film-switch-group" role="group" aria-label="Уровень английского">
            {filmLevels.map(value => <button type="button" key={value} aria-pressed={value === level} onClick={() => setLevel(value)}>{value}</button>)}
          </div>
          <p className="sub">{levelNames[level]}</p>
        </div>}
      </div>
    </section>

    <div hidden={mode !== 'subtitles'}><FilmSubtitles key={film.id} film={film} /></div>
    {mode === 'scenes' && <div className="film-scene-layout">
      <aside className="film-outline">
        <label>Сцена
          <select value={position} onChange={event => setPosition(Number(event.currentTarget.value))}>
            {film.chapters.map((entry, index) => <option key={entry.title} value={index}>{index + 1}. {entry.title}</option>)}
          </select>
        </label>
        <p className="sub">В разборе есть спойлеры.</p>
        {film.id === gatsbyFilmId && <a href={gatsbyBookHref}>Читать роман →</a>}
        {(film.book || film.source) && <a href={film.book ?? film.source} target="_blank" rel="noreferrer">{film.book ? 'Роман Фицджеральда ↗' : 'Страница фильма ↗'}</a>}
      </aside>
      <article className="film-reader" aria-labelledby="film-scene-title" key={film.id + ':' + position + ':' + level}>
        <header className="film-scene-heading">
          <p className="film-section-meta">Сцена {position + 1} из {film.chapters.length} <span>{level}</span></p>
          <h2 id="film-scene-title" tabIndex={-1} ref={sceneHeading}>{chapter.title}</h2>
          <p className="sub">{chapter.cue}</p>
        </header>
        <section className="film-reading reading-paper" aria-label="Текст для чтения">
          <h3>Пересказ</h3>
          {en.map((paragraph, index) => <div className="film-paragraph" key={index}>
            <p className="film-prose" lang="en">{paragraph}</p>
            {ru.length === en.length && <details className="film-reveal reading-translation"><summary>Показать перевод</summary><p lang="ru">{ru[index]}</p></details>}
          </div>)}
          {ru.length !== en.length && <details className="film-reveal reading-translation"><summary>Показать перевод</summary>{ru.map((value, index) => <p lang="ru" key={index}>{value}</p>)}</details>}
        </section>
        <section aria-label="Понимание на слух" className="film-activity reading-task">
          <h3>Понимание на слух</h3>
          <p lang="en">{version.listening}</p>
          <details className="film-reveal"><summary>Сверить ответ</summary><p lang="en">{version.answer}</p></details>
        </section>
        <section className="film-activity reading-task" aria-label="Полезные фразы">
          <h3>Полезные фразы</h3>
          <dl className="film-phrases">{chapter.phrases.map(([phrase, translation, example]) => <div key={phrase}>
            <dt lang="en">{phrase}</dt>
            <dd>{translation}<p lang="en">{example}</p></dd>
          </div>)}</dl>
        </section>
        <section className="film-activity reading-task" aria-label="Обсуждение">
          <h3>Обсуждение</h3>
          <p lang="en">{version.discussion}</p>
          <details className="film-reveal"><summary>Показать пример ответа</summary><p lang="en">{version.model}</p></details>
          <details className="film-reveal"><summary>Открыть учебный диалог</summary>
            <ul className="film-dialogue" lang="en">{version.dialogue.split(/\r?\n/).filter(Boolean).map((line, index) => {
              const separator = line.indexOf(':');
              return <li key={index}>{separator > 0 && <strong>{line.slice(0, separator)}</strong>}<p>{line.slice(separator + 1).trim()}</p></li>;
            })}</ul>
          </details>
        </section>
        <footer className="film-scene-footer">
          <button type="button" className="primary" disabled={busy} onClick={openPractice}>
            {imported ? 'Открыть упражнения ' + level : 'Добавить упражнения ' + level + ' в профиль'}
          </button>
          <div className="film-pagination" aria-label="Переход между сценами">
            <button type="button" disabled={position === 0} onClick={() => moveScene(position - 1)}>← Предыдущая</button>
            <button type="button" disabled={position + 1 >= film.chapters.length} onClick={() => moveScene(position + 1)}>Следующая →</button>
          </div>
        </footer>
      </article>
    </div>}
  </div>;
}
