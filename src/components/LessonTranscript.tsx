import { useEffect, useMemo, useRef, useState } from 'react';
import type { lessonCues } from '../domain/lesson-cues';
import { recordingTime } from '../domain/lesson-transcript';
import type { TranscriptLine } from '../domain/lesson-transcript';

import { transcriptLoaders } from '../domain/lesson-text';
import { useTranscriptPhraseForm } from './TranscriptPhraseForm';

type Cue = ReturnType<typeof lessonCues>[number];

export function LessonTranscript({ cues, language, topicId, recordingKey, full = false }: {
  cues: Cue[]; language: string; topicId?: string; recordingKey: string; full?: boolean;
}) {
  const { editor, open } = useTranscriptPhraseForm({ language, topicId, recordingKey });
  const [chapterIndex, chooseChapter] = useState(0);
  const [lines, setLines] = useState<TranscriptLine[]>();
  const [error, setError] = useState(false);
  const load = transcriptLoaders[recordingKey];
  useEffect(() => {
    if (!load) return;
    let alive = true;
    load().then(module => { if (alive) setLines(module.default); },
      () => { if (alive) setError(true); });
    return () => { alive = false; };
  }, [load]);
  const chapter = cues[chapterIndex];
  const chapterLines = useMemo(() => full ? lines
    : lines?.filter(line => line.end > chapter.start && line.start < chapter.end), [lines, chapter, full]);
  const pane = useRef<HTMLOListElement>(null);
  useEffect(() => { if (pane.current) pane.current.scrollTop = 0; }, [chapterIndex]);
  return <div className="lesson-transcript">
    {editor}
    {(!full || !load) && <div className="lesson-transcript-controls">
      <label>Фрагмент урока
        <select value={chapterIndex} onChange={event => chooseChapter(Number(event.target.value))}>
          {cues.map((cue, index) => <option value={index} key={cue.start}>
            {cue.time} · {cue.label.split(' · ')[0]}
          </option>)}
        </select>
      </label>

    </div>}
    <p className="sub">Расшифровка и перевод смысла. Роли указаны там, где их можно определить; автоматическое распознавание иногда смешивает голоса. Сомнительные участки отмечены в пояснениях.</p>
    {error ? <p role="status">Не удалось загрузить расшифровку.</p> : !load ? <p lang={language}>{chapter.label}</p>
      : !chapterLines ? <p role="status">Загружаем расшифровку…</p> : chapterLines.length ? <ol aria-label={full ? "Полная расшифровка" : "Расшифровка фрагмента"} className={full ? "transcript-lines reading-paper full-transcript" : "transcript-lines reading-paper"} ref={pane}>
      {chapterLines.map((line, index) => <li key={line.start + '-' + index}>
        <div className="transcript-line">
          <time className="transcript-time">{recordingTime(line.start)}</time>
          <div className="transcript-text">
            <p lang="en">{line.teacher && <strong className="transcript-speaker">{line.teacher === true ? 'Bruce' : line.teacher}: </strong>}{line.en}</p>
            <div className="transcript-actions">
              <details className="reading-translation"><summary>Перевод</summary><p lang="ru">{line.ru}</p></details>
              <button type="button" onClick={() => open(line)}>В словарь</button>
            </div>
          </div>
        </div>
      </li>)}
    </ol> : <p className="sub">Перерыв. Разговор группы возобновляется в следующем фрагменте.</p>}
  </div>;
}
