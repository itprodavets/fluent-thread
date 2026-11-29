import { upsert } from './model.ts';
import type { Study } from './model';
import { saveVocabularyPhrase } from './vocabulary-phrase.ts';

export const gatsbyPhraseTopicId = 'book:en:the-great-gatsby';
export type BookPhrase = { term: string; meaning: string; explanation: string };

export function saveBookPhrase(study: Study, phrase: BookPhrase, paragraph: string, level: 'active' | 'passive') {
  const topic = study.topics.find(entry => entry.id === gatsbyPhraseTopicId) ?? {
    id: gatsbyPhraseTopicId, language: 'en', title: 'The Great Gatsby · фразы из романа', links: [], prompt: ''
  };
  const sentences = typeof Intl.Segmenter === 'function'
    ? Array.from(new Intl.Segmenter('en', { granularity: 'sentence' }).segment(paragraph), part => part.segment.trim())
    : [];
  const example = sentences.find(sentence => sentence.includes(phrase.term)) ?? paragraph;
  return saveVocabularyPhrase({ ...study, topics: upsert(study.topics, topic) }, {
    language: 'en', topicId: topic.id, title: phrase.term, meaning: phrase.meaning, example, level
  });
}
