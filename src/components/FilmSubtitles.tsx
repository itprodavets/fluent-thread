import { useId, useState } from 'react';
import { useWorkspace } from '../context';
import { applyChatPackage, parseChatPackage } from '../domain/chat-package.js';
import { normalize } from '../domain/model';
import { filmTopic } from '../domain/screen-study';
import type { FilmGuide } from '../domain/screen-study';
import { alignedSubtitles, parseSubtitles, subtitleTime } from '../domain/subtitles';
import type { Subtitle } from '../domain/subtitles';

export function FilmSubtitles({ film }: { film: FilmGuide }) {
  const { study, update, notify } = useWorkspace();
  const wordId = useId();
  const [english, setEnglish] = useState<Subtitle[]>([]);
  const [russian, setRussian] = useState<Subtitle[]>([]);
  const [search, setSearch] = useState('');
  const [position, setPosition] = useState(0);
  const [term, setTerm] = useState('');
  const [meaning, setMeaning] = useState('');
  const [loadingError, setLoadingError] = useState('');
  const [saving, setSaving] = useState(false);
  const query = search.trim().toLocaleLowerCase('en');
  const cues = query ? english.filter(item => item.text.toLocaleLowerCase('en').includes(query)) : english;
  const cue = cues[position];
  const words = cue?.text.match(/[\p{L}\p{M}]+(?:[’'-][\p{L}\p{M}]+)*/gu) ?? [];
  const uniqueWords = [...new Map(words.map(word => [normalize(word, 'en'), word])).values()];
  const translation = cue ? alignedSubtitles(cue, russian) : '';
  const known = study.words.find(word => word.language === 'en' && normalize(word.title, 'en') === normalize(term, 'en') && word.meaning);
  const guidePhrase = film.chapters.flatMap(chapter => chapter.phrases).find(([phrase]) => normalize(phrase, 'en') === normalize(term, 'en'));

  async function load(file: File | undefined, language: 'en' | 'ru') {
    if (!file) return;
    try {
      if (file.size > 4_000_000) throw new Error('Выбери файл размером до 4 МБ.');
      const buffer = await file.arrayBuffer();
      let text: string;
      try { text = new TextDecoder('utf-8', { fatal: true }).decode(buffer); }
      catch { text = new TextDecoder(language === 'ru' ? 'windows-1251' : 'windows-1252').decode(buffer); }
      const subtitles = parseSubtitles(text);
      if (!subtitles.length) throw new Error('В файле не нашлось реплик. Выбери субтитры SRT или VTT.');
      if (language === 'en') { setEnglish(subtitles); setPosition(0); setSearch(''); setTerm(''); setMeaning(''); }
      else setRussian(subtitles);
      setLoadingError('');
    } catch (error) {
      setLoadingError(error instanceof Error ? error.message : 'Не удалось прочитать файл.');
    }
  }

  async function saveWord() {
    const title = term.trim();
    if (!title || !meaning.trim()) return;
    setSaving(true);
    try {
      const packet = parseChatPackage(JSON.stringify({
        format: 'fluent-thread', version: 1, language: 'en', topic: filmTopic(film),
        words: [{ title, meaning: meaning.trim(), vocabularyLevel: 'learning' }]
      }));
      if (await update(current => applyChatPackage(current, packet).next)) notify('Слово добавлено для повторения.');
    } catch {
      notify('Не удалось сохранить слово.');
    } finally {
      setSaving(false);
    }
  }

  function move(index: number) { setPosition(index); setTerm(''); setMeaning(''); }

  return <section className="film-reader film-subtitles" aria-labelledby="film-subtitle-heading">
    <h2 id="film-subtitle-heading">Фильм по репликам</h2>
    <p className="sub">Загрузи субтитры к своей версии фильма. Файлы читаются прямо в браузере. После обновления страницы их нужно выбрать заново. В словарь попадают только сохранённые тобой слова.</p>
    <div className="film-subtitle-files">
      <label>Английские субтитры <input type="file" accept=".srt,.vtt" onChange={event => void load(event.currentTarget.files?.[0], 'en')} /></label>
      <label>Русские субтитры (по желанию) <input type="file" accept=".srt,.vtt" onChange={event => void load(event.currentTarget.files?.[0], 'ru')} /></label>
    </div>
    {loadingError && <p role="alert">{loadingError}</p>}
    {!!english.length && <>
      <label>Найти слово или фразу <input type="search" value={search} onChange={event => { setSearch(event.target.value); move(0); }} /></label>
      {cue ? <>
        <div className="film-cue reading-paper" key={cue.start + ':' + position}>
          <p className="film-cue-time"><time>{subtitleTime(cue.start)}</time> · {position + 1} из {cues.length} {query ? 'совпадений' : 'реплик'}</p>
          <p className="film-prose source-text" lang="en">{cue.text}</p>
          {translation && <details className="film-reveal reading-translation"><summary>Показать перевод</summary><p className="source-text" lang="ru">{translation}</p></details>}
          {russian.length > 0 && !translation && <p className="sub">Русские субтитры без реплики на этом таймкоде.</p>}
        </div>
        <div className="film-pagination" aria-label="Переход между репликами">
          <button type="button" disabled={position === 0} onClick={() => move(position - 1)}>← Назад</button>
          <label>Реплика <input type="number" min={1} max={cues.length} value={position + 1} onChange={event => {
            const value = event.currentTarget.valueAsNumber;
            if (Number.isInteger(value) && value > 0 && value <= cues.length) move(value - 1);
          }} /></label>
          <button type="button" disabled={position + 1 >= cues.length} onClick={() => move(position + 1)}>Дальше →</button>
        </div>
        <details className="film-reveal" key={cue.start + ':' + position + ':words'}>
          <summary>Разобрать слова из реплики</summary>
          <div className="film-word-list">{uniqueWords.map(word => <button type="button" lang="en" key={word} onClick={() => { setTerm(word); setMeaning(''); }}>{word}</button>)}</div>
          <form className="film-word-form" onSubmit={event => { event.preventDefault(); void saveWord(); }}>
            <label htmlFor={wordId}>Слово или выражение</label>
            <input id={wordId} value={term} maxLength={300} onChange={event => { setTerm(event.target.value); setMeaning(''); }} />
            {term.trim() && <>
              {(known || guidePhrase) && <p>{known?.meaning ?? guidePhrase?.[1]}</p>}
              <a href={'https://dictionary.cambridge.org/search/english-russian/direct/?q=' + encodeURIComponent(term.trim())} target="_blank" rel="noreferrer">Посмотреть в словаре Cambridge ↗</a>
              <label>Значение для повторения <input value={meaning} maxLength={2000} onChange={event => setMeaning(event.target.value)} /></label>
              <button type="submit" disabled={saving || !meaning.trim()}>Сохранить в словарь</button>
            </>}
          </form>
        </details>
      </> : <p role="status">По этому запросу реплик нет.</p>}
    </>}
  </section>;
}
