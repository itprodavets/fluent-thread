import { splitWordInContext } from '../domain/word-in-context';
import type { WordReviewContent } from '../domain/word-in-context';
import { VoiceButtons } from './common';

type CardContent = Omit<WordReviewContent, 'language'> & { language?: string };

export function ContextSentence({ card }: { card: Pick<CardContent, 'title' | 'example' | 'language'> }) {
  const language = card.language ?? 'en';
  return <span lang={language}>{splitWordInContext(card.example, card.title, language).map((part, index) =>
    index % 2 === 0 ? part : <mark className="context-word-target" key={index}>{part}</mark>)}</span>;
}

export function ContextualWordBack({ card, showTitle = true }: { card: CardContent; showTitle?: boolean }) {
  const language = card.language ?? 'en';
  const { analysis } = card;
  return <>
    {showTitle
      ? <p><strong lang={language}>{card.title}</strong> {analysis && <small>· {analysis.partOfSpeech}</small>}</p>
      : analysis && <p className="sub">{analysis.partOfSpeech}</p>}
    {card.example && <p lang={language}><ContextSentence card={card} /></p>}
    {card.meaning.trim() ? <p><strong>Значение</strong> · {card.meaning}</p> : <p className="sub">У слова пока нет значения.</p>}
    {analysis && <>
      <p>{analysis.explanation}</p>
      <p><strong>Оборот из примера</strong> · <span lang={language}>{analysis.phrase}</span></p>
    </>}
    <VoiceButtons text={card.title} language={language} />
  </>;
}
