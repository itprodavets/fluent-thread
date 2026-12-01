import { materialReviewDue, reviewResources } from './material-review.ts';
import type { PracticeResult, Study, Topic, Word } from './model';
import { dialogueMistakes } from './dialogue-mistakes.ts';
import { gatsbyPhraseTopicId } from './book-phrases.ts';
import { isAcademicTopic, wordReviewFor } from './word-review.ts';

export const lessonReviewHash = '#today/review';

export function lessonReviewDue(result?: PracticeResult, enrolled = false) {
  return materialReviewDue(result) ?? (enrolled ? 0 : undefined);
}

export function lessonWordReviewDue(study: Study, wordId: string) {
  return lessonReviewDue(study.results[wordId],
    study.topics.some(topic => topic.id === gatsbyPhraseTopicId && topic.language === study.language && topic.links.includes(wordId)));
}

export function lessonReviewQueue(study: Study, now: number) {
  const topicsByWord = new Map<string, Topic[]>();
  for (const topic of study.topics) {
    if (topic.language !== study.language) continue;
    for (const id of new Set(topic.links)) {
      const topics = topicsByWord.get(id) ?? [];
      topics.push(topic);
      topicsByWord.set(id, topics);
    }
  }

  const due: { word: Word; topics: Topic[]; at: number; context?: true }[] = [];
  let nextAt: number | undefined;
  function addWord(word: Word, topics: Topic[], at: number | undefined, context?: true) {
    if (at === undefined || !Number.isFinite(at)) return;
    if (at <= now) due.push({ word, topics, at, ...(context ? { context } : {}) });
    else if (nextAt === undefined || at < nextAt) nextAt = at;
  }
  for (const word of study.words) {
    if (word.language !== study.language) continue;
    const topics = topicsByWord.get(word.id) ?? [];
    const academic = topics.filter(isAcademicTopic);
    const legacyDue = materialReviewDue(study.results[word.id]);
    const saved = word.contextReview ?? word.academicReview;
    const contextDue = wordReviewFor(word, academic.length ? study.results[word.id] : undefined)?.due;
    addWord(word, topics, contextDue, true);
    // Older AWL results used the same schedule as lesson vocabulary.
    const other = topics.filter(topic => !isAcademicTopic(topic));
    if (word.meaning.trim() && other.length && (!academic.length || saved || legacyDue === undefined)) {
      addWord(word, other, legacyDue ?? (other.some(topic => topic.id === gatsbyPhraseTopicId) ? 0 : undefined));
    }
  }

  due.sort((a, b) => a.at - b.at);
  const materials = reviewResources(study).flatMap(resource => {
    const at = materialReviewDue(study.results[resource.id]);
    if (at === undefined || !Number.isFinite(at)) return [];
    if (at > now) { if (nextAt === undefined || at < nextAt) nextAt = at; return []; }
    return [{ resource, at, topics: study.topics.filter(topic => topic.language === study.language && topic.id === resource.topicId) }];
  }).sort((a,b) => a.at-b.at);
  const mistakes = dialogueMistakes(study, now).all.flatMap(mistake => {
    if (!Number.isFinite(mistake.due)) return [];
    if (mistake.due > now) { if (nextAt === undefined || mistake.due < nextAt) nextAt = mistake.due; return []; }
    return [{ mistake, at: mistake.due, topics: study.topics.filter(topic =>
      topic.language === study.language && topic.id === mistake.source?.topicId) }];
  });
  const all = [...due.map(item => ({ ...item, kind: 'word' as const })),
    ...materials.map(item => ({ ...item, kind: 'material' as const })),
    ...mistakes.map(item => ({ ...item, kind: 'mistake' as const }))].sort((a,b) => a.at-b.at);
  return { due, materials, mistakes, all, nextAt };
}
