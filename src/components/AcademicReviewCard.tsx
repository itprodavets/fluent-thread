import { useEffect, useRef, useState } from 'react';
import { academicRatings, nextAcademicReview } from '../domain/academic-review';
import type { AcademicRating, AcademicReview } from '../domain/academic-review';
import type { Word } from '../domain/model';
import { stopSpeaking } from '../domain/voice.js';
import type { ContextualWord } from '../domain/word-in-context';
import { ContextSentence, ContextualWordBack } from './ContextualWordCard';
import { VoiceButtons } from './common';
import { WordExamples } from './WordExamples';

const ratingKeys = Object.keys(academicRatings) as AcademicRating[];
const dayLabel = new Intl.NumberFormat('ru', { style: 'unit', unit: 'day', unitDisplay: 'short' });
const minuteLabel = new Intl.NumberFormat('ru', { style: 'unit', unit: 'minute', unitDisplay: 'short' });

export function AcademicReviewCard({ card, word, review, rate }: {
  card: ContextualWord;
  word?: Word;
  review?: AcademicReview;
  rate: (rating: AcademicRating) => Promise<void>;
}) {
  const [revealed, setRevealed] = useState(false);
  const [saving, setSaving] = useState(false);
  const pending = useRef(false);
  const prompt = useRef<HTMLHeadingElement>(null);
  const answer = useRef<HTMLDivElement>(null);
  useEffect(() => {
    prompt.current?.focus();
    return stopSpeaking;
  }, []);
  useEffect(() => {
    if (!revealed) return;
    answer.current?.scrollIntoView({ block: 'start' });
    answer.current?.focus({ preventScroll: true });
  }, [revealed]);

  async function score(rating: AcademicRating) {
    if (pending.current) return;
    pending.current = true;
    setSaving(true);
    try { await rate(rating); }
    finally {
      pending.current = false;
      setSaving(false);
    }
  }

  return <article className="resource academic-review-card" aria-labelledby="academic-review-word">
    <h2 id="academic-review-word" ref={prompt} tabIndex={-1} lang="en" className={revealed ? 'sr-only' : undefined}>{card.title}</h2>
    {revealed ? <>
      <div ref={answer} tabIndex={-1} className="lesson-recall-answer" role="group" aria-label="Значение и контекст">
        <ContextualWordBack card={card} />
        {word && <WordExamples word={word} />}
      </div>
      <div className="academic-review-ratings" role="group" aria-label="Как удалось вспомнить значение">
        {ratingKeys.map(rating => {
          const next = nextAcademicReview(review, rating, 0);
          return <button key={rating} type="button" disabled={saving} className={rating === 'good' ? 'primary' : undefined}
            onClick={() => void score(rating)}>
            <span>{academicRatings[rating]}</span>
            <small>{next.intervalDays ? dayLabel.format(next.intervalDays) : minuteLabel.format(next.due / 60_000)}</small>
          </button>;
        })}
      </div>
    </> : <>
      <p className="source-text"><ContextSentence card={card} /></p>
      <p>Что означает слово в этом предложении?</p>
      <VoiceButtons text={card.example} language="en" />
      <div className="actions"><button type="button" className="primary" onClick={() => setRevealed(true)}>Показать значение</button></div>
    </>}
  </article>;
}
