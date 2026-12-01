import { useEffect, useState } from 'react';
import { useWorkspace } from '../context';
import type { Study, Word } from '../domain/model';
import type { WordReviewRating, WordReviewSchedule } from '../domain/word-review';
import type { WordReviewContent } from '../domain/word-in-context';
import { Heading } from './common';
import { WordReviewCard } from './WordReviewCard';

type Entry = { id: string; word?: Word; review?: WordReviewSchedule };
const reviewDate = new Intl.DateTimeFormat('ru', { dateStyle: 'medium', timeStyle: 'short' });

export function WordReviewSession<T extends Entry>({ title, label, backHref, backLabel, entries, content, rate }: {
  title: string;
  label?: string;
  backHref: string;
  backLabel: string;
  entries: T[];
  content: (entry: T) => WordReviewContent;
  rate: (study: Study, entry: T, rating: WordReviewRating, now: number) => Study;
}) {
  const { update } = useWorkspace();
  const [now, setNow] = useState(Date.now);
  const [skipped, setSkipped] = useState(new Set<string>());
  const available = entries.filter(entry => !skipped.has(entry.id));
  const fresh = available.filter(entry => !entry.review);
  const due = available.filter(entry => entry.review && entry.review.due <= now).sort((a, b) => a.review!.due - b.review!.due);
  const nextAt = available.reduce((soonest, entry) =>
    entry.review && entry.review.due > now ? Math.min(soonest, entry.review.due) : soonest, Infinity);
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

  return <div className="daily-review">
    <a className="back-to-today" href={backHref}>← {backLabel}</a>
    <Heading title={title} label={label} />
    <p className="sub" role="status">К повторению · {due.length} · Новых · {fresh.length}{skipped.size ? ' · Пропущено · ' + skipped.size : ''}</p>
    {next
      ? <WordReviewCard key={next.id} card={content(next)} word={next.word} review={next.review}
        skip={() => setSkipped(previous => new Set(previous).add(next.id))}
        rate={async rating => {
          const timestamp = Date.now();
          if (await update(current => rate(current, next, rating, timestamp))) setNow(timestamp);
        }} />
      : <section className="resource">
        <h2>{entries.length ? 'Сейчас карточек к повторению нет' : 'В словаре пока нет слов'}</h2>
        {Number.isFinite(nextAt) && <p>Следующее повторение — {reviewDate.format(nextAt)}.</p>}
        {!!skipped.size && <div className="actions">
          <button type="button" onClick={() => setSkipped(new Set())}>Вернуть пропущенные карточки</button>
        </div>}
      </section>}
  </div>;
}
