import { applyChatPackage } from './chat-package.js';
import type { parseChatPackage } from './chat-package.js';
import { normalize, selectLanguage } from './model.ts';
import type { Study, Topic } from './model.ts';

type Sublist = ReturnType<typeof parseChatPackage>;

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
