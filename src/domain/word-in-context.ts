export type ContextualWord = {
  title: string;
  meaning: string;
  example: string;
  analysis: { partOfSpeech: string; phrase: string; explanation: string };
};

export function splitWordInContext(example: string, word: string) {
  if (!word) return [example];
  const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return example.split(new RegExp(`(?<![\\p{L}\\p{M}\\p{N}-])(${escaped})(?![\\p{L}\\p{M}\\p{N}-])`, 'giu'));
}
