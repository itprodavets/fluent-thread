import { splitWordInContext } from '../domain/word-in-context';
import type { ContextualWord } from '../domain/word-in-context';
import { VoiceButtons } from './common';

export function ContextSentence({ card, cloze = false }: { card: ContextualWord; cloze?: boolean }) {
  return <span lang="en">{splitWordInContext(card.example, card.title).map((part, index) =>
    index % 2 === 0 ? part : cloze ? <span className="context-word-gap" key={index}>
      <span aria-hidden="true">___</span><span className="sr-only" lang="ru">пропуск</span>
    </span> : <mark className="context-word-target" key={index}>{part}</mark>)}</span>;
}

export function ContextualWordBack({ card }: { card: ContextualWord }) {
  const { partOfSpeech, phrase, explanation } = card.analysis;
  return <>
    <p><strong lang="en">{card.title}</strong> <small>· {partOfSpeech}</small></p>
    <p lang="en"><ContextSentence card={card} /></p>
    <p><strong>Значение</strong> · {card.meaning}</p>
    <p>{explanation}</p>
    <p><strong>Оборот из примера</strong> · <span lang="en">{phrase}</span></p>
    <VoiceButtons text={card.title} language="en" />
  </>;
}
