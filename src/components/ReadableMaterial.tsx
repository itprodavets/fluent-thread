import { useMemo, useState } from 'react';
import { useWorkspace } from '../context';
import { normalize } from '../domain/model';
import { GlossaryText } from './Glossary';
import { Fold } from './common';

export function ReadableMaterial({ text, language, translation, dialogue, paragraphTranslation, exercise, notes = [] }: {
  text: string; language: string; translation?: string; dialogue?: boolean; paragraphTranslation?: boolean; exercise?: boolean; notes?: [string, string][];
}) {
  const { active } = useWorkspace();
  const [selection, setSelection] = useState<{ text: string; meaning?: string }>();
  const glossary = useMemo(() => {
    const entries = new Map<string, string>();
    for (const word of active.words) if (word.language === language && word.meaning) entries.set(normalize(word.title, language), word.meaning);
    return entries;
  }, [active.words, language]);
  const lines = text.split(dialogue ? /\n+/ : /\n{2,}/).map(line => line.trim()).filter(Boolean);
  const translatedLines = paragraphTranslation ? translation?.split(/\n{2,}/).map(line => line.trim()).filter(Boolean) : undefined;
  const aligned = translatedLines?.length === lines.length ? translatedLines : undefined;
  const speakers = new Map<string, number>();
  function translateSelection(container: HTMLElement) {
    const selected = window.getSelection();
    if (!selected || selected.isCollapsed || !container.contains(selected.anchorNode) || !container.contains(selected.focusNode)) return;
    const text = selected.toString().trim();
    if (!text || text.length > 400) return;
    const key = normalize(text, language).replace(/[.!?,;:]+$/u, '');
    setSelection({ text, meaning: glossary.get(key) ?? notes.find(([phrase]) => normalize(phrase, language).replace(/[.!?,;:]+$/u, '') === key)?.[1] });
  }
  return <div className="readable-material">
    <p className="sub">{aligned ? 'Открывай перевод под нужным абзацем.' : 'Нажми на подчёркнутую фразу или выдели текст, чтобы посмотреть перевод из словаря.'}</p>
    <div className={dialogue ? "reading-dialogue" : exercise ? "reading-task" : "reading-paper readable-passage"}
      onPointerUp={event => translateSelection(event.currentTarget)} onKeyUp={event => translateSelection(event.currentTarget)} onContextMenu={event => translateSelection(event.currentTarget)}>
      {lines.map((line, i) => {
        const turn = dialogue ? /^([^:\n]{1,45}):\s*(.+)$/s.exec(line) : null;
        if (!turn && !aligned) return <GlossaryText key={i} text={line} language={language} glossary={glossary} />;
        if (!turn) return <div className={aligned ? 'translated-paragraph' : undefined} key={i}>
          <GlossaryText text={line} language={language} glossary={glossary} />
          {aligned && aligned[i] !== line && <details className="paragraph-translation">
            <summary>Показать перевод</summary>
            <p className="source-text" lang="ru">{aligned[i]}</p>
          </details>}
        </div>;
        if (!speakers.has(turn[1])) speakers.set(turn[1], speakers.size);
        return <div key={i} className={'dialogue-line voice-' + (speakers.get(turn[1])! % 2)}>
          <strong lang={language}>{turn[1]}</strong>
          <GlossaryText text={turn[2]} language={language} glossary={glossary} />
        </div>;
      })}
    </div>
    {selection && <div className="translation-selection" role="status">
      <strong lang={language}>{selection.text}</strong>
      <p>{selection.meaning ?? 'Перевода этого фрагмента пока нет в словаре.'}</p>
      <button type="button" onClick={() => setSelection(undefined)}>Закрыть перевод</button>
    </div>}
    {translation && !aligned && <Fold className="reading-translation" title="Перевод материала"><p className="source-text" lang="ru">{translation}</p></Fold>}
  </div>;
}
