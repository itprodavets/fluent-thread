import { useEffect, useId, useRef, useState } from 'react';
import { useWorkspace } from '../context';
import type { Word } from '../domain/model';
import { libraryWordReviewContent, wordExamples } from '../domain/vocabulary';
import { stopSpeaking } from '../domain/voice.js';
import type { ContextualWord } from '../domain/word-in-context';
import { isAcademicTopic } from '../domain/word-review';
import { ContextualWordBack } from './ContextualWordCard';

export function WordCardDialog({ word, onClose }: { word: Word; onClose: () => void }) {
  const { active } = useWorkspace();
  const id = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const [reference, setReference] = useState<ContextualWord>();
  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal();
    return stopSpeaking;
  }, []);
  useEffect(() => {
    const topics = active.topics.filter(topic => isAcademicTopic(topic) && topic.links.includes(word.id));
    if (!topics.length) return;
    let current = true;
    void import('../domain/academic-word-content').then(({ academicCardForReview }) => {
      if (current) setReference(academicCardForReview(word, topics));
    }, () => {});
    return () => { current = false; };
  }, [active.topics, word]);

  const card = libraryWordReviewContent(word, reference);
  const otherExamples = wordExamples(word).filter(({ text }) => text !== card.example);
  return <dialog className="material-dialog word-card-preview" ref={dialog} aria-labelledby={id} onClose={onClose}>
    <header className="actions">
      <h2 id={id} lang={word.language}>{word.title}</h2>
      <button type="button" onClick={() => dialog.current?.close()}>Закрыть</button>
    </header>
    <div className="lesson-recall-answer">
      <ContextualWordBack card={card} showTitle={false} />
      {!card.example && <p className="sub">Примеры пока не добавлены.</p>}
    </div>
    {!!otherExamples.length && <section>
      <h3>Другие примеры</h3>
      <ul lang={word.language}>{otherExamples.map(({ text }) => <li key={text}>{text}</li>)}</ul>
    </section>}
  </dialog>;
}
