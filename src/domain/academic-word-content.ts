import { parseChatPackage } from './chat-package.js';
import { normalize } from './model';
import type { Topic, Word } from './model';
import type { ContextualWord } from './word-in-context';

const packages = import.meta.glob<{ words: ContextualWord[] }>(
  '../../materials/en/resources/academic-word-list/sublist-*/lesson.json',
  { eager: true, import: 'default' }
);

export const academicSublists = Array.from({ length: Object.keys(packages).length }, (_, index) => {
  const number = index + 1;
  const data = packages[`../../materials/en/resources/academic-word-list/sublist-${number}/lesson.json`];
  const packet = parseChatPackage(JSON.stringify(data));
  return { number, packet, cards: new Map(data.words.map(word => [word.title, word])) };
});

export function academicCardForReview(word: Word, topics: Topic[]) {
  if (word.language !== 'en') return;
  const title = normalize(word.title, 'en');
  for (const topic of topics) {
    if (topic.language !== 'en' || !topic.links.includes(word.id)) continue;
    const sublist = academicSublists.find(({ packet }) => normalize(packet.topic.title, 'en') === normalize(topic.title, 'en'));
    const card = sublist?.cards.get(title);
    if (card) return card;
  }
}
