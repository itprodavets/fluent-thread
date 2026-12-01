import { useWorkspace } from '../context';
import { wordReviewFor, rateWordReview } from '../domain/word-review';
import { academicSublists } from '../domain/academic-word-content';
import { academicWords, importAcademicSublist } from '../domain/academic-word-list';
import { WordReviewSession } from './WordReviewSession';

export function AcademicWordStudy({ number, href }: { number: number; href: string }) {
  const { study } = useWorkspace();
  const { packet, cards } = academicSublists[number - 1];
  const words = academicWords(study, packet);
  const entries = [...cards.values()].map(card => {
    const word = words.get(card.title);
    return { id: card.title, card, word, review: wordReviewFor(word, word && study.results[word.id]) };
  });

  return <WordReviewSession title="Слова в контексте" label={packet.topic.title}
    backHref={href + '/' + number} backLabel="К списку слов" entries={entries}
    content={({ card }) => ({ ...card, language: packet.language })}
    rate={(current, entry, rating, now) => {
      const existing = academicWords(current, packet).get(entry.id);
      if (existing && current.language === packet.language) return rateWordReview(current, existing.id, rating, now);
      const started = importAcademicSublist(current, { ...packet, words: packet.words.filter(word => word.title === entry.id) });
      const word = academicWords(started, packet).get(entry.id);
      return word ? rateWordReview(started, word.id, rating, now) : current;
    }} />;
}
