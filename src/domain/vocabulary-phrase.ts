import { normalize, upsert, wordId } from './model.ts';
import type { Study } from './model';
import type { PhraseAudioSource } from './lesson-transcript';

export function vocabularyPhraseKey(language: string, title: string, meaning: string) {
  const normalized = (value: string) => normalize(value, language).replace(/[’‘]/g, "'").replace(/[.!?…]+$/u, '');
  return JSON.stringify([normalized(title), normalized(meaning)]);
}

export type VocabularyPhrase = {
  language: string;
  title: string;
  meaning: string;
  example: string;
  level: 'active' | 'passive';
  topicId?: string;
  audioSource?: PhraseAudioSource;
};

export function saveVocabularyPhrase(study: Study, input: VocabularyPhrase): Study {
  const { language, topicId } = input;
  const title = input.title.trim();
  const meaning = input.meaning.trim();
  if (!title || !meaning) return study;
  const key = vocabularyPhraseKey(language, title, meaning);
  const existing = study.words.find(word => word.language === language && vocabularyPhraseKey(language, word.title, word.meaning) === key);
  const word = existing ? { ...existing, vocabularyLevel: input.level } : {
    id: wordId(language, title, meaning), language, title, meaning, example: input.example, vocabularyLevel: input.level
  };
  return {
    ...study,
    words: upsert(study.words, input.audioSource ? { ...word, audioSource: input.audioSource } : word),
    topics: study.topics.map(topic => topic.id === topicId && topic.language === language && !topic.links.includes(word.id)
      ? { ...topic, links: [...topic.links, word.id] } : topic)
  };
}
