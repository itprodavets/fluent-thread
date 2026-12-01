import { useCallback, useEffect, useRef, useState } from 'react';
import families from '../../materials/en/resources/academic-word-list/families.json';
import { academicSublists } from '../domain/academic-word-content';
import { normalize } from '../domain/model';
import { Heading, VoiceButtons } from './common';
import { ContextualWordBack } from './ContextualWordCard';

const source = 'https://www.wgtn.ac.nz/lals/resources/academicwordlist';
const sublistNavigation = academicSublists.map(({ number, packet }) => ({
  number,
  title: number === 10 ? 'Sublist 10 of the Academic Word List' : `Sublist ${number} - most frequent words`,
  count: packet.words.length,
  examples: packet.words.slice(0, 3).map(word => word.title).join(', '),
  sourceUrl: number === 10 ? source + '/publications/AWLmostfreqsublists.pdf#page=19'
    : source + `/most-frequent/sublist-${number}-most-frequent-words`
}));
const allFamilies = families.flatMap((entries, index) => entries.map(family => ({
  ...family, number: index + 1, cards: family.frequent.map(title => academicSublists[index].cards.get(title)!)
})));

export function AcademicWordList({ number, href }: { number: number; href: string }) {
  const [query, setQuery] = useState('');
  const selectedRoute = location.hash !== href;
  const listHeading = useRef<HTMLHeadingElement>(null);
  const focusList = useCallback(() => {
    listHeading.current?.scrollIntoView({ block: 'start' });
    listHeading.current?.focus({ preventScroll: true });
  }, []);
  useEffect(() => {
    if (!selectedRoute) return;
    const frame = requestAnimationFrame(focusList);
    return () => cancelAnimationFrame(frame);
  }, [focusList, number, selectedRoute]);
  const { packet } = academicSublists[number - 1];
  const selectedList = sublistNavigation[number - 1];
  const search = normalize(query, packet.language);
  const visible = search ? allFamilies.filter(family => family.forms.some(form => form.includes(search)) ||
    family.cards.some(card => normalize(card.meaning, packet.language).includes(search))) : allFamilies.filter(family => family.number === number);

  return <>
    <a className="back-to-today" href="#resources">← Все ресурсы</a>
    <Heading title="Academic Word List" label="Академический английский"
      detail="Списки идут по частотности слов в академических текстах. Начни с Sublist 1 — там самые частые слова AWL." />
    <div className="resource-catalog">
      {!selectedRoute && <div className="actions">
        <a className="button primary" href={href + '/1/study'}>Учить слова из Sublist 1</a>
      </div>}
      <nav className="school-lesson-groups" aria-label="Списки Academic Word List">
        {sublistNavigation.map(list => <a key={list.number} href={href + '/' + list.number}
          className="button school-lesson-choice" aria-current={number === list.number ? 'page' : undefined}
          onClick={event => {
            if (event.currentTarget.hash === location.hash &&
                !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
              event.preventDefault();
              focusList();
            }
          }}>
          <span><span lang="en">{list.title}</span>
            <small>Карточек · {list.count} · <span lang="en">{list.examples}</span></small>
          </span>
        </a>)}
      </nav>
      <section className="resource" aria-labelledby="academic-sublist-title">
        <h2 id="academic-sublist-title" ref={listHeading} tabIndex={-1} lang="en">{selectedList.title}</h2>
        <p className="sub">Карточек в списке · {selectedList.count} · <span lang="en">{selectedList.examples}</span></p>
        <p>Вспомни значение слова в предложении и оцени ответ. Слова, которые даются труднее, будут появляться чаще.</p>
        {selectedRoute && <div className="actions">
          <a className="button primary" href={href + '/' + number + '/study'}>Учить слова</a>
          <a href={href}>↑ Все списки AWL</a>
        </div>}
      </section>
      <section className="resource" aria-labelledby="academic-families-title">
        <h2 id="academic-families-title">Семейства слов</h2>
        <label>Поиск по всем спискам AWL <input type="search" value={query}
          onChange={event => setQuery(event.target.value)} placeholder="Например, analytical или анализ" /></label>
        <p className="sub" role="status">{search ? 'Найдено семейств · ' : 'Семейств в списке · '}{visible.length}</p>
        <div>
          {visible.map(family => <details className="fold" key={family.headword}>
            <summary><span lang="en">{family.frequent.join(' / ')}</span> · {family.cards[0].meaning}
              {search && <small className="sub" lang="en"> · Sublist {family.number}</small>}
            </summary>
            {family.cards.map(card => <div key={card.title} className="lesson-recall-answer"><ContextualWordBack card={card} /></div>)}
            <p><strong>Формы</strong> · <span lang="en">{family.forms.join(', ')}</span></p>
            <VoiceButtons text={family.forms.join('. ')} language="en" />
            {search && family.number !== number && <a className="resource-link" href={href + '/' + family.number}>
              Открыть <span lang="en">Sublist {family.number}</span>
            </a>}
          </details>)}
        </div>
      </section>
      <p className="sub">Список Аверил Коксхед. © Te Herenga Waka—Victoria University of Wellington.{' '}
        <a href={selectedList.sourceUrl} target="_blank" rel="noreferrer">Список на сайте университета ↗</a>
      </p>
    </div>
  </>;
}
