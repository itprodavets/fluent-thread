import { applyChatPackage, parseChatPackage } from './chat-package.js';
import type { Study } from './model';

export const filmLevels = ['B1', 'B2', 'C1'] as const;
export type FilmLevel = typeof filmLevels[number];

type FilmText = {
  text: string;
  translation: string;
  listening: string;
  answer: string;
  discussion: string;
  model: string;
  dialogue: string;
};
type FilmChapter = FilmText & {
  title: string;
  cue: string;
  phrases: [string, string, string][];
  variants: Record<Exclude<FilmLevel, 'B2'>, FilmText>;
};
export type FilmGuide = {
  title: string;
  year: number;
  description: string;
  book?: string;
  source?: string;
  chapters: FilmChapter[];
};

export function filmTopic(film: FilmGuide) {
  return { title: film.title + ' (' + film.year + ') · английский по сценам', prompt: 'Retell the scene and explain what each person wanted.' };
}

export function filmText(chapter: FilmChapter, level: FilmLevel): FilmText {
  return level === 'B2' ? chapter : chapter.variants[level];
}

export function filmDialogueTitle(chapter: FilmChapter, level: FilmLevel) {
  return chapter.title + ' · ' + level;
}

export function addFilmPractice(study: Study, film: FilmGuide, level: FilmLevel) {
  const topic = filmTopic(film);
  let topicId = study.topics.find(entry => entry.language === 'en' && entry.title === topic.title)?.id;
  let next = study;
  for (const chapter of film.chapters) {
    const version = filmText(chapter, level);
    const title = filmDialogueTitle(chapter, level);
    // The first public release used unsuffixed B2 exercise titles.
    const suffix = level === 'B2' ? '' : ' · ' + level;
    const materials = [
      { kind: 'dialogue', title, text: version.dialogue },
      { kind: 'exercise', title: chapter.title + ' · Понимание на слух' + suffix, prompt: version.listening, answer: version.answer },
      { kind: 'exercise', title: chapter.title + ' · Обсуждение' + suffix, prompt: version.discussion, answer: version.model }
    ];
    if (topicId && materials.every(material => next.resources.some(resource => resource.topicId === topicId && resource.kind === material.kind && resource.title === material.title))) continue;
    const packet = parseChatPackage(JSON.stringify({
      format: 'fluent-thread', version: 1, language: 'en', topic,
      words: chapter.phrases.map(([title, meaning, example]) => ({ title, meaning, example })),
      materials
    }));
    const result = applyChatPackage(next, packet, topicId);
    topicId = result.topic.id;
    next = result.next as Study;
  }
  return { next, topicId };
}
