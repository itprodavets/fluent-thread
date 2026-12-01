export type ContextualWord = {
  title: string;
  meaning: string;
  example: string;
  analysis: { partOfSpeech: string; phrase: string; explanation: string };
};

export type WordReviewContent = Omit<ContextualWord, 'analysis'> & {
  language: string;
  analysis?: ContextualWord['analysis'];
};

export function splitWordInContext(example: string, word: string, language = 'en') {
  if (!word) return [example];
  const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const unspaced = /^(zh|ja|th|lo|km|my)(?:-|$)/i.test(language);
  const pattern = unspaced ? `(${escaped})` : `(?<![\\p{L}\\p{M}\\p{N}-])(${escaped})(?![\\p{L}\\p{M}\\p{N}-])`;
  return example.split(new RegExp(pattern, 'giu'));
}
