import { materialReviewDue } from './material-review.ts';
import { normalize } from './model.ts';
import type { PracticeResult, Study, Topic, Word } from './model.ts';

export const wordReviewRatings = {
  again: 'Снова', hard: 'Трудно', good: 'Хорошо', easy: 'Легко'
};
export type WordReviewRating = keyof typeof wordReviewRatings;
export type WordReviewSchedule = { due: number; intervalDays: number };

const day = 86_400_000;
const retryDelay = 10 * 60_000;
const maxInterval = 365;

export function isAcademicTopic(topic: Topic) {
  return topic.language === 'en' && /^academic word list · sublist (?:[1-9]|10)$/.test(normalize(topic.title, 'en'));
}

export function wordReviewFor(word?: Word, result?: PracticeResult): WordReviewSchedule | undefined {
  const saved = word?.contextReview ?? word?.academicReview;
  if (saved) return saved;
  const due = materialReviewDue(result);
  if (due === undefined) return;
  const updated = result?.schedules?.spoken?.updated ?? result?.spokenUpdated ?? result?.updated ?? due;
  return { due, intervalDays: Math.max(0, Math.round((due - updated) / day)) };
}

export function nextWordReview(previous: WordReviewSchedule | undefined, rating: WordReviewRating, now: number): WordReviewSchedule {
  if (rating === 'again') return { due: now + retryDelay, intervalDays: 0 };
  const days = previous?.intervalDays ?? 0;
  const hard = Math.max(1, Math.ceil(days * 1.2));
  const good = Math.max(2, hard + 1, days * 2);
  const easy = Math.max(4, good + 1, days * 3);
  const intervalDays = Math.min(maxInterval, { hard, good, easy }[rating]);
  return { due: now + intervalDays * day, intervalDays };
}

export function rateWordReview(study: Study, id: string, rating: WordReviewRating, now: number): Study {
  const word = study.words.find(word => word.id === id && word.language === study.language);
  if (!word?.meaning.trim()) return study;
  const legacy = study.topics.some(topic => isAcademicTopic(topic) && topic.links.includes(id)) ? study.results[id] : undefined;
  const previous = wordReviewFor(word, legacy);
  if (previous && previous.due > now) return study;
  const contextReview = nextWordReview(previous, rating, now);
  return { ...study, words: study.words.map(entry => entry.id === id ? { ...entry, contextReview } : entry) };
}
