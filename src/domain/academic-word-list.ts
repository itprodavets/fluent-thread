import { applyChatPackage } from './chat-package.js';
import type { parseChatPackage } from './chat-package.js';
import { normalize, selectLanguage } from './model.ts';
import type { Study, Topic, Word } from './model.ts';

type Sublist = ReturnType<typeof parseChatPackage>;

export function academicWords(study: Study, packet: Sublist): Map<string, Word> {
  const language = packet.language;
  const title = normalize(packet.topic.title, language);
  const topic = study.topics.find(topic => topic.language === language && normalize(topic.title, language) === title);
  const links = new Set(topic?.links);
  return new Map(study.words.filter(word => word.language === language && links.has(word.id) && word.meaning.trim())
    .map(word => [normalize(word.title, language), word]));
}

export function importAcademicSublist(study: Study, packet: Sublist): Study {
  const { next, topic }: { next: Study; topic: Topic } = applyChatPackage(study, packet);
  const linked = new Set<string>(topic.links);
  const meanings = new Map(packet.words.map(word => [normalize(word.title, packet.language), word.meaning]));
  const words = next.words.map(word => {
    if (!linked.has(word.id) || word.meaning.trim()) return word;
    const meaning = meanings.get(normalize(word.title, packet.language));
    return meaning ? { ...word, meaning } : word;
  });
  return selectLanguage({ ...next, words }, packet.language);
}
