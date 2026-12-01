import { materialReviewDue } from './material-review.ts';
import { normalize } from './model.ts';
import type { PracticeResult, Study, Topic, Word } from './model.ts';

export const academicRatings = {
  again: 'Снова', hard: 'Трудно', good: 'Хорошо', easy: 'Легко'
};
export type AcademicRating = keyof typeof academicRatings;
export type AcademicReview = { due: number; intervalDays: number };

const day = 86_400_000;
const retryDelay = 10 * 60_000;
const maxInterval = 365;

export function isAcademicTopic(topic: Topic) {
  return topic.language === 'en' && /^academic word list · sublist (?:[1-9]|10)$/.test(normalize(topic.title, 'en'));
}

export function academicReviewFor(word?: Word, result?: PracticeResult): AcademicReview | undefined {
  if (word?.academicReview) return word.academicReview;
  const due = materialReviewDue(result);
  if (due === undefined) return;
  const updated = result?.schedules?.spoken?.updated ?? result?.spokenUpdated ?? result?.updated ?? due;
  return { due, intervalDays: Math.max(0, Math.round((due - updated) / day)) };
}

export function nextAcademicReview(previous: AcademicReview | undefined, rating: AcademicRating, now: number): AcademicReview {
  if (rating === 'again') return { due: now + retryDelay, intervalDays: 0 };
  const days = previous?.intervalDays ?? 0;
  const hard = Math.max(1, Math.ceil(days * 1.2));
  const good = Math.max(2, hard + 1, days * 2);
  const easy = Math.max(4, good + 1, days * 3);
  const intervalDays = Math.min(maxInterval, { hard, good, easy }[rating]);
  return { due: now + intervalDays * day, intervalDays };
}

export function rateAcademicWord(study: Study, id: string, rating: AcademicRating, now: number): Study {
  const word = study.words.find(word => word.id === id && word.language === 'en');
  if (!word || !study.topics.some(topic => isAcademicTopic(topic) && topic.links.includes(id))) return study;
  const previous = academicReviewFor(word, study.results[id]);
  if (previous && previous.due > now) return study;
  const academicReview = nextAcademicReview(previous, rating, now);
  return { ...study, words: study.words.map(entry => entry.id === id ? { ...entry, academicReview } : entry) };
}
