import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { pages } from '../domain/model';
import type { Page } from '../domain/model';
import { LanguageMenu } from './Language';
import { Icon } from './Icon';
import { ProfileSummary } from './ProfileSummary';
import { LocalStorageNotice } from './LocalStorageNotice';

const destinations = ['today', 'map', 'materials', 'resources', 'screen', 'schools', 'progress'] as const;
const mobileSections = [
  { title: 'Учёба', links: [
    { page: 'today', label: pages.today, short: 'Сегодня', icon: 'today' },
    { page: 'map', label: pages.map, short: 'Карта', icon: 'map' },
    { page: 'materials', label: pages.materials, short: 'Уроки', icon: 'materials' },
    { page: 'practice', label: 'Свободная практика', short: 'Практика', icon: 'practice' },
    { page: 'account', label: 'Слова и импорт', short: 'Слова', icon: 'words' },
    { page: 'progress', label: pages.progress, short: 'Прогресс', icon: 'progress' }
  ] },
  { title: 'Каталоги', links: [
    { page: 'resources', label: pages.resources, short: 'Ресурсы', icon: 'resources' },
    { page: 'screen', label: pages.screen, short: 'Кино', icon: 'screen' },
    { page: 'schools', label: pages.schools, short: 'Школы', icon: 'schools' }
  ] },
  { title: 'Аккаунт', links: [
    { page: 'profile', label: 'Профиль и синхронизация', short: 'Профиль', icon: 'account' }
  ] }
] as const;

type MobileLink = typeof mobileSections[number]['links'][number];
const mobileLinks = mobileSections.flatMap<MobileLink>(section => section.links);
const defaultShortcuts = mobileLinks.slice(0, 3);
const shortcutLimit = 3;
const shortcutKey = 'fluent-thread:mobile-shortcuts';

function readShortcuts(): MobileLink[] {
  try {
    const saved = localStorage.getItem(shortcutKey);
    if (saved === null) return defaultShortcuts;
    const values: unknown = JSON.parse(saved);
    if (!Array.isArray(values)) return defaultShortcuts;
    const links = [...new Set(values)].flatMap(value => {
      const entry = mobileLinks.find(link => link.page === value);
      return entry ? [entry] : [];
    });
    return links.length || values.length === 0 ? links.slice(0, shortcutLimit) : defaultShortcuts;
  } catch {
    return defaultShortcuts;
  }
}

function MobileNav({ page }: { page: Page }) {
  const menu = useRef<HTMLDialogElement>(null);
  const [shortcuts, setShortcuts] = useState(readShortcuts);
  const [editing, setEditing] = useState(false);
  useEffect(() => { menu.current?.close(); }, [page]);
  useEffect(() => {
    const mobile = window.matchMedia('(max-width: 760px)');
    function closeOnDesktop(event: MediaQueryListEvent) {
      if (!event.matches) menu.current?.close();
    }
    mobile.addEventListener('change', closeOnDesktop);
    return () => mobile.removeEventListener('change', closeOnDesktop);
  }, []);

  function saveShortcuts(next: MobileLink[]) {
    setShortcuts(next);
    try { localStorage.setItem(shortcutKey, JSON.stringify(next.map(entry => entry.page))); }
    catch { /* The menu remains usable for the current visit. */ }
  }

  const pinned = new Set(shortcuts.map(entry => entry.page));
  const full = shortcuts.length >= shortcutLimit;
  function toggleShortcut(entry: MobileLink) {
    if (pinned.has(entry.page)) saveShortcuts(shortcuts.filter(link => link.page !== entry.page));
    else if (!full) saveShortcuts([...shortcuts, entry]);
  }

  function moveShortcut(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= shortcuts.length) return;
    const next = [...shortcuts];
    [next[index], next[target]] = [next[target], next[index]];
    saveShortcuts(next);
  }

  const sections = mobileSections.map(section => {
    const links = section.links.filter(entry => editing || !pinned.has(entry.page));
    if (!links.length) return null;
    return <section className="mobile-section-group" key={section.title} aria-label={section.title}>
      <h3>{section.title}</h3>
      <ul>{links.map(entry => <li key={entry.page}>
        {editing ? <label className="mobile-shortcut-choice">
          <Icon name={entry.icon} /><span>{entry.label}</span>
          <input type="checkbox" checked={pinned.has(entry.page)} disabled={full && !pinned.has(entry.page)}
            onChange={() => toggleShortcut(entry)} />
        </label> : <a href={'#' + entry.page} aria-current={page === entry.page ? 'page' : undefined}
          onClick={() => menu.current?.close()}>
          <Icon name={entry.icon} /><span>{entry.label}</span><Icon name="arrow" className="mobile-section-arrow" />
        </a>}
      </li>)}</ul>
    </section>;
  });

  return <>
    <nav className="mobile-nav" aria-label="Основные разделы">
      {shortcuts.map(entry => <a key={entry.page} href={'#' + entry.page} aria-label={entry.label}
        aria-current={page === entry.page ? 'page' : undefined}><Icon name={entry.icon} /><span>{entry.short}</span></a>)}
      <button type="button" aria-haspopup="dialog" aria-controls="mobile-sections" data-active={!pinned.has(page)}
        onClick={() => menu.current?.showModal()}><Icon name="more" /><span>Ещё</span></button>
    </nav>
    <dialog ref={menu} className="mobile-section-dialog" id="mobile-sections" aria-labelledby="mobile-section-title"
      onClose={() => setEditing(false)}
      onClick={event => { if (event.target === event.currentTarget) event.currentTarget.close(); }}>
      <div className="mobile-section-panel">
        <header><h2 id="mobile-section-title">{editing ? 'Нижнее меню' : 'Другие разделы'}</h2>
          <button type="button" aria-label="Закрыть разделы" onClick={() => menu.current?.close()}><Icon name="close" /></button>
        </header>
        <div className="mobile-section-actions">
          <button type="button" className={editing ? 'primary' : ''} onClick={() => setEditing(!editing)}>
            {editing ? 'Готово' : 'Настроить нижнее меню'}
          </button>
          {editing && <button type="button" onClick={() => saveShortcuts(defaultShortcuts)}>По умолчанию</button>}
        </div>
        {editing ? <>
          <p className="mobile-shortcut-status" role="status">
            Закреплено {shortcuts.length} из {shortcutLimit}. {full ? 'Сними отметку, чтобы выбрать другой раздел.' : 'Выбери, что закрепить.'}
          </p>
          {shortcuts.length > 1 && <section className="mobile-section-group mobile-shortcut-order" aria-labelledby="shortcut-order-title">
            <h3 id="shortcut-order-title">Порядок слева направо</h3>
            <ol>{shortcuts.map((entry, index) => <li key={entry.page}>
              <span><Icon name={entry.icon} />{entry.label}</span>
              <button type="button" aria-label={entry.label + ' — переместить левее'} aria-disabled={index === 0}
                onClick={() => moveShortcut(index, -1)}>←</button>
              <button type="button" aria-label={entry.label + ' — переместить правее'} aria-disabled={index === shortcuts.length - 1}
                onClick={() => moveShortcut(index, 1)}>→</button>
            </li>)}</ol>
            <p className="sr-only" role="status">{shortcuts.map(entry => entry.label).join(', ')}</p>
          </section>}
          <div className="mobile-shortcut-options" role="group" aria-label="Разделы для закрепления">{sections}</div>
        </> : <nav aria-label="Дополнительные разделы">{sections}</nav>}
      </div>
    </dialog>
  </>;
}

export function AppShell({ page, children }: { page: Page; children: ReactNode }) {
  return <div className="app-shell">
    <a className="skip-link" href="#screen" onClick={event => { event.preventDefault(); document.getElementById('screen')?.focus(); }}>К содержимому</a>
    <aside className="sidebar">
      <a className="brand" href="#today" aria-label="Fluent Thread — сегодня"><span className="brand-mark"><Icon name="map" /></span><span>Fluent Thread<small>Твой язык. Твой ритм.</small></span></a>
      <p className="nav-caption">ТВОЁ ПРОСТРАНСТВО</p>
      <nav className="primary-nav" aria-label="Основные разделы">{destinations.map(entry => <a key={entry} href={'#' + entry} aria-current={page === entry ? 'page' : undefined}>
        <Icon name={entry} /><span>{pages[entry]}</span>{page === entry && <i aria-hidden="true" />}
      </a>)}</nav>
      <div className="sidebar-secondary"><a href="#practice" aria-current={page === 'practice' ? 'page' : undefined}><Icon name="practice" />Свободная практика</a>
        <a href="#account" aria-current={page === 'account' ? 'page' : undefined}><Icon name="words" />Слова и импорт</a></div>
      <div className="sidebar-note"><ProfileSummary /></div>
    </aside>
    <MobileNav page={page} />
    <div className="app-body">
      <header className="topbar"><a className="mobile-brand brand" href="#today"><span className="brand-mark"><Icon name="map" /></span>Fluent Thread</a>
        <span className="breadcrumb">Моё пространство <span>/</span> <strong>{pages[page]}</strong></span>
        <div className="app-controls"><LanguageMenu /><a className="account-control" href="#profile" aria-current={page === 'profile' ? 'page' : undefined} aria-label="Профиль и синхронизация"><Icon name="account" /><span>Профиль</span></a></div>
      </header>
      <main id="screen" data-page={page} tabIndex={-1}><LocalStorageNotice />{children}</main>
    </div>
  </div>;
}
