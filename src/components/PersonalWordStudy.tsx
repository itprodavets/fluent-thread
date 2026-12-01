import { useWorkspace } from '../context';
import { academicCardForReview } from '../domain/academic-word-content';
import { libraryWordReviewContent } from '../domain/vocabulary';
import { isAcademicTopic, rateWordReview, wordReviewFor } from '../domain/word-review';
import { WordReviewSession } from './WordReviewSession';

export function PersonalWordStudy() {
  const { study, active } = useWorkspace();
  const academicTopics = active.topics.filter(isAcademicTopic);
  const academicIds = new Set(academicTopics.flatMap(topic => topic.links));
  const entries = active.words.map(word => ({
    id: word.id, word,
    review: wordReviewFor(word, academicIds.has(word.id) ? study.results[word.id] : undefined)
  }));
  return <WordReviewSession title="Слова в контексте" backHref="#account" backLabel="Мои слова" entries={entries}
    content={({ word }) => libraryWordReviewContent(word, academicCardForReview(word, academicTopics))}
    rate={(current, entry, rating, now) => rateWordReview(current, entry.id, rating, now)} />;
}
