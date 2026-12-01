import { useState } from 'react';
import families from '../../materials/en/resources/academic-word-list/families.json';
import { useWorkspace } from '../context';
import { academicSublists } from '../domain/academic-word-content';
import { importAcademicSublist } from '../domain/academic-word-list';
import { normalize, selectLanguage } from '../domain/model';
import { Heading, VoiceButtons } from './common';
import { ContextualWordBack } from './ContextualWordCard';
import { LessonVocabulary } from './LessonPractice';

const source = 'https://www.wgtn.ac.nz/lals/resources/academicwordlist';
const allFamilies = families.flatMap((entries, index) => entries.map(family => ({
  ...family, number: index + 1, cards: family.frequent.map(title => academicSublists[index].cards.get(title)!)
})));
const formCount = new Set(allFamilies.flatMap(family => family.forms)).size.toLocaleString('ru');

export function AcademicWordList({ number, href }: { number: number; href: string }) {
  const { study, update, notify } = useWorkspace();
  const [query, setQuery] = useState('');
  const [busy, setBusy] = useState(false);
  const { packet, cards } = academicSublists[number - 1];
  const topic = study.topics.find(topic => topic.language === packet.language &&
    normalize(topic.title, packet.language) === normalize(packet.topic.title, packet.language));
  const links = new Set(topic?.links);
  const saved = new Set(study.words.filter(word => links.has(word.id) && word.meaning.trim())
    .map(word => normalize(word.title, packet.language)));
  const complete = packet.words.every(word => saved.has(normalize(word.title, packet.language)));
  const english = study.language === packet.language;
  const search = normalize(query, packet.language);
  const visible = search ? allFamilies.filter(family => family.forms.some(form => form.includes(search)) ||
    family.cards.some(card => normalize(card.meaning, packet.language).includes(search))) : allFamilies.filter(family => family.number === number);

  async function openCards() {
    setBusy(true);
    try {
      const saved = await update(current => complete
        ? selectLanguage(current, packet.language)
        : importAcademicSublist(current, packet));
      if (saved && !complete) notify('Карточки подсписка доступны в «Моих словах».');
    } finally {
      setBusy(false);
    }
  }

  return <>
    <a className="back-to-today" href="#resources">← Все ресурсы</a>
    <Heading title="Academic Word List" label="Академический английский"
      detail={`${allFamilies.length} семейств · ${formCount} форм · ${academicSublists.length} подсписков по частотности`} />
    <div className="resource-catalog">
      <section className="resource" aria-labelledby="academic-sublist-title">
        <h2 id="academic-sublist-title">Карточки подсписка</h2>
        <label>Подсписок <select value={number} onChange={event => { location.hash = href + '/' + event.target.value; }}>
          {academicSublists.map(sublist => <option value={sublist.number} key={sublist.number}>{sublist.number}</option>)}
        </select></label>
        <p>Вспомни слово по предложению с пропуском. На обороте — значение, часть речи и разбор употребления.</p>
        {(!complete || !english) && <div className="actions">
          <button type="button" className="primary" disabled={busy} onClick={openCards}>
            {busy ? 'Открываем…' : complete ? 'Открыть карточки на английском' : 'Добавить карточки в «Мои слова»'}
          </button>
        </div>}
        {topic && english && <LessonVocabulary topicId={topic.id} contexts={cards} />}
      </section>
      <section className="resource" aria-labelledby="academic-families-title">
        <h2 id="academic-families-title">Семейства слов</h2>
        <label>Поиск по всем подспискам <input type="search" value={query}
          onChange={event => setQuery(event.target.value)} placeholder="Например, analytical или анализ" /></label>
        <p className="sub" role="status">{search ? 'Найдено семейств · ' : 'Семейств в подсписке · '}{visible.length}</p>
        <div>
          {visible.map(family => <details className="fold" key={family.headword}>
            <summary><span lang="en">{family.frequent.join(' / ')}</span> · {family.cards[0].meaning}
              {search && <small className="sub"> · Подсписок {family.number}</small>}
            </summary>
            {family.cards.map(card => <div key={card.title} className="lesson-recall-answer"><ContextualWordBack card={card} /></div>)}
            <p><strong>Формы</strong> · <span lang="en">{family.forms.join(', ')}</span></p>
            <VoiceButtons text={family.forms.join('. ')} language="en" />
            {search && family.number !== number && <a className="resource-link" href={href + '/' + family.number}>
              Открыть подсписок {family.number}
            </a>}
          </details>)}
        </div>
      </section>
      <p className="sub">Список Аверил Коксхед. © Te Herenga Waka—Victoria University of Wellington.{' '}
        <a href={source + '/sublist/sublist' + String(number).padStart(2, '0')} target="_blank" rel="noreferrer">Подсписок на сайте университета ↗</a>
      </p>
    </div>
  </>;
}
