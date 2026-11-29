import { useState } from 'react';
import gatsby from '../../materials/en/screen/the-great-gatsby-2013/guide.json';
import { useWorkspace } from '../context';
import { applyChatPackage, parseChatPackage } from '../domain/chat-package.js';
import { selectLanguage } from '../domain/model';
import { Heading } from './common';

const topic = 'The Great Gatsby (2013) · английский по сценам';

export function ScreenStudy() {
  const { study, update, notify } = useWorkspace();
  const [busy, setBusy] = useState(false);
  const imported = study.topics.find(entry => entry.language === 'en' && entry.title === topic);
  async function openPractice() {
    if (imported) {
      if (await update(current => selectLanguage(current, 'en'))) location.hash = '#materials/lesson/' + encodeURIComponent(imported.id);
      return;
    }
    setBusy(true);
    try {
      const packets = gatsby.chapters.map(chapter => parseChatPackage(JSON.stringify({
        format: 'fluent-thread', version: 1, language: 'en',
        topic: { title: topic, prompt: 'Retell the scene and explain what each person wanted.' },
        words: chapter.phrases.map(([title, meaning, example]) => ({ title, meaning, example })),
        materials: [
          { kind: 'dialogue', title: chapter.title + ' · B2', text: chapter.dialogue },
          { kind: 'exercise', title: chapter.title + ' · Понимание на слух', prompt: chapter.listening, answer: chapter.answer },
          { kind: 'exercise', title: chapter.title + ' · Обсуждение', prompt: chapter.discussion, answer: chapter.model }
        ]
      })));
      let id = '';
      const saved = await update(current => {
        let next = current;
        for (const packet of packets) {
          const result = applyChatPackage(next, packet, id || undefined);
          id = result.topic.id;
          next = result.next;
        }
        return selectLanguage(next, 'en');
      });
      if (saved) location.hash = '#materials/lesson/' + encodeURIComponent(id);
    } catch {
      notify('Не удалось сохранить практику. Попробуй ещё раз.');
    } finally {
      setBusy(false);
    }
  }

  return <>
    <Heading title="Кино и сериалы" detail="Смотри на английском, проверяй, что понял, и обсуждай сцены своими словами." />
    <article className="resource">
      <h2>{gatsby.title} ({gatsby.year})</h2>
      <p className="sub">Фильм · {gatsby.level} · {gatsby.chapters.length} частей · есть спойлеры</p>
      <p>{gatsby.description}</p>
      <p>Найди сцену по ориентиру. Посмотри сначала без субтитров, ответь вслух, затем пересмотри сложный обмен репликами с английскими субтитрами и сверь ответ.</p>
      <div className="actions">
        <button type="button" className="primary" onClick={openPractice} disabled={busy}>{imported ? 'Открыть сохранённую практику' : 'Добавить фразы и упражнения для повторения'}</button>
        <a href={gatsby.book} target="_blank" rel="noreferrer">Роман Фицджеральда ↗</a>
      </div>
    </article>
    <section aria-label="Разбор фильма по сценам">
      {gatsby.chapters.map((chapter, index) => <details className="resource fold" key={chapter.title}>
        <summary>{index + 1}. {chapter.title}</summary>
        <p className="sub">{chapter.cue}</p>
        <h3>Понимание на слух</h3>
        <p lang="en">{chapter.listening}</p>
        <details className="fold"><summary>Сверить ответ</summary><p lang="en">{chapter.answer}</p></details>
        <details className="fold"><summary>Прочитать пересказ</summary>
          <p lang="en">{chapter.text}</p>
          <details className="paragraph-translation"><summary>Показать перевод</summary><p lang="ru">{chapter.translation}</p></details>
        </details>
        <h3>Фразы для своей речи</h3>
        <ul>{chapter.phrases.map(([phrase, translation, example]) => <li key={phrase}>
          <strong lang="en">{phrase}</strong> — {translation}. <span lang="en">{example}</span>
        </li>)}</ul>
        <h3>Обсуждение</h3>
        <p lang="en">{chapter.discussion}</p>
        <details className="fold"><summary>Показать пример ответа</summary><p lang="en">{chapter.model}</p></details>
        <details className="fold"><summary>Авторский учебный диалог</summary><p className="source-text" lang="en">{chapter.dialogue}</p></details>
      </details>)}
    </section>
  </>;
}
