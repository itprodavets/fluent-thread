import { useEffect, useState } from 'react';
import { useWorkspace } from '../context';
import { academicReviewFor, rateAcademicWord } from '../domain/academic-review';
import type { AcademicRating } from '../domain/academic-review';
import { academicSublists } from '../domain/academic-word-content';
import { academicWords, importAcademicSublist } from '../domain/academic-word-list';
import { AcademicReviewCard } from './AcademicReviewCard';
import { Heading } from './common';

const reviewDate = new Intl.DateTimeFormat('ru', { dateStyle: 'medium', timeStyle: 'short' });

export function AcademicWordStudy({ number, href }: { number: number; href: string }) {
  const { study, update } = useWorkspace();
  const [now, setNow] = useState(Date.now);
  const { packet, cards } = academicSublists[number - 1];
  const words = academicWords(study, packet);
  const queue = [...cards.values()].map(card => {
    const word = words.get(card.title);
    return { card, word, review: academicReviewFor(word, word && study.results[word.id]) };
  });
  const fresh = queue.filter(entry => !entry.review);
  const due = queue.filter(entry => entry.review && entry.review.due <= now).sort((a, b) => a.review!.due - b.review!.due);
  const nextAt = Math.min(...queue.flatMap(entry => entry.review && entry.review.due > now ? [entry.review.due] : []));
  const next = due[0] ?? fresh[0];

  useEffect(() => {
    const refresh = () => setNow(Date.now());
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', refresh);
    const timer = Number.isFinite(nextAt) ? window.setTimeout(refresh,
      Math.min(Math.max(0, nextAt - Date.now()) + 30, 2_147_483_647)) : undefined;
    return () => {
      window.removeEventListener('focus', refresh);
      document.removeEventListener('visibilitychange', refresh);
      window.clearTimeout(timer);
    };
  }, [nextAt, now]);

  async function rate(rating: AcademicRating) {
    if (!next) return;
    const title = next.card.title;
    const timestamp = Date.now();
    if (await update(current => {
      const existing = academicWords(current, packet).get(title);
      if (existing && current.language === packet.language) return rateAcademicWord(current, existing.id, rating, timestamp);
      const started = importAcademicSublist(current, { ...packet, words: packet.words.filter(word => word.title === title) });
      const word = academicWords(started, packet).get(title);
      return word ? rateAcademicWord(started, word.id, rating, timestamp) : current;
    })) setNow(timestamp);
  }

  return <div className="daily-review">
    <a className="back-to-today" href={href + '/' + number}>← К списку слов</a>
    <Heading title="Слова в контексте" label={packet.topic.title} />
    <p className="sub" role="status">К повторению · {due.length} · Новых · {fresh.length}</p>
    {next
      ? <AcademicReviewCard key={next.card.title} card={next.card} word={next.word} review={next.review} rate={rate} />
      : <section className="resource">
        <h2>Сейчас карточек к повторению нет</h2>
        {Number.isFinite(nextAt) && <p>Следующее повторение — {reviewDate.format(nextAt)}.</p>}
        <div className="actions"><a href={href}>Все списки AWL</a></div>
      </section>}
  </div>;
}
