import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { useWorkspace } from '../context';
import { wordReviewRatings, nextWordReview } from '../domain/word-review';
import type { WordReviewRating, WordReviewSchedule } from '../domain/word-review';
import type { Word } from '../domain/model';
import { stopSpeaking } from '../domain/voice.js';
import type { WordReviewContent } from '../domain/word-in-context';
import { ContextSentence, ContextualWordBack } from './ContextualWordCard';
import { VoiceButtons } from './common';
import { WordExamples } from './WordExamples';

const ratingKeys = Object.keys(wordReviewRatings) as WordReviewRating[];
const dayLabel = new Intl.NumberFormat('ru', { style: 'unit', unit: 'day', unitDisplay: 'short' });
const minuteLabel = new Intl.NumberFormat('ru', { style: 'unit', unit: 'minute', unitDisplay: 'short' });

export function WordReviewCard({ card, word, review, rate, skip }: {
  card: WordReviewContent;
  word?: Word;
  review?: WordReviewSchedule;
  rate: (rating: WordReviewRating) => Promise<void>;
  skip?: () => void;
}) {
  const { update } = useWorkspace();
  const [revealed, setRevealed] = useState(false);
  const [saving, setSaving] = useState(false);
  const pending = useRef(false);
  const prompt = useRef<HTMLHeadingElement>(null);
  const answer = useRef<HTMLDivElement>(null);
  const hasMeaning = Boolean(card.meaning.trim());
  useEffect(() => {
    prompt.current?.focus();
    return stopSpeaking;
  }, []);
  useEffect(() => {
    if (!revealed) return;
    answer.current?.scrollIntoView({ block: 'start' });
    answer.current?.focus({ preventScroll: true });
  }, [revealed, hasMeaning]);

  async function score(rating: WordReviewRating) {
    if (pending.current) return;
    pending.current = true;
    setSaving(true);
    try { await rate(rating); }
    finally {
      pending.current = false;
      setSaving(false);
    }
  }

  async function saveMeaning(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = String(new FormData(event.currentTarget).get('meaning')).normalize('NFC').trim();
    if (!value || !word || pending.current) return;
    pending.current = true;
    setSaving(true);
    try {
      await update(current => ({
        ...current,
        words: current.words.map(entry => entry.id === word.id && !entry.meaning.trim() ? { ...entry, meaning: value } : entry)
      }));
    } finally {
      pending.current = false;
      setSaving(false);
    }
  }

  return <article className="resource word-review-card" aria-labelledby="word-review-title">
    <h2 id="word-review-title" ref={prompt} tabIndex={-1} lang={card.language} className={revealed ? 'sr-only' : undefined}>{card.title}</h2>
    {revealed ? <>
      <div ref={answer} tabIndex={-1} className="lesson-recall-answer" role="group" aria-label="Значение и контекст">
        <ContextualWordBack card={card} />
        {!hasMeaning && word && <form onSubmit={saveMeaning}>
          <label>Значение или перевод <textarea name="meaning" rows={2} required maxLength={2000} /></label>
          <div className="actions">
            <button type="submit" className="primary" disabled={saving}>Сохранить значение</button>
            {skip && <button type="button" disabled={saving} onClick={skip}>Пропустить</button>}
          </div>
        </form>}
        {word && <WordExamples word={word} />}
      </div>
      {hasMeaning && <div className="word-review-ratings" role="group" aria-label="Как удалось вспомнить значение">
        {ratingKeys.map(rating => {
          const next = nextWordReview(review, rating, 0);
          return <button key={rating} type="button" disabled={saving} className={rating === 'good' ? 'primary' : undefined}
            onClick={() => void score(rating)}>
            <span>{wordReviewRatings[rating]}</span>
            <small>{next.intervalDays ? dayLabel.format(next.intervalDays) : minuteLabel.format(next.due / 60_000)}</small>
          </button>;
        })}
      </div>}
    </> : <>
      {card.example && <p className="source-text"><ContextSentence card={card} /></p>}
      <p>{card.example ? 'Что означает слово в этом контексте?' : 'Что означает это слово?'}</p>
      <VoiceButtons text={card.example || card.title} language={card.language} />
      <div className="actions"><button type="button" className="primary" onClick={() => setRevealed(true)}>Показать значение</button></div>
    </>}
  </article>;
}
