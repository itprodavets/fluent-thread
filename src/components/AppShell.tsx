import { useEffect, useRef } from 'react';
import type { ReactNode } from 'react';
import { pages } from '../domain/model';
import type { Page } from '../domain/model';
import { LanguageMenu } from './Language';
import { Icon } from './Icon';
import { ProfileSummary } from './ProfileSummary';
import { LocalStorageNotice } from './LocalStorageNotice';

const destinations = ['today', 'map', 'materials', 'resources', 'screen', 'schools', 'progress'] as const;
const mobileShortcuts = [
  { page: 'today', label: 'Сегодня' },
  { page: 'map', label: 'Карта' },
  { page: 'materials', label: 'Уроки' }
] as const;
const mobileSections = [
  { title: 'Учёба', links: [
    { page: 'practice', label: 'Свободная практика', icon: 'practice' },
    { page: 'account', label: 'Слова и импорт', icon: 'words' },
    { page: 'progress', label: pages.progress, icon: 'progress' }
  ] },
  { title: 'Каталоги', links: [
    { page: 'resources', label: pages.resources, icon: 'resources' },
    { page: 'screen', label: pages.screen, icon: 'screen' },
    { page: 'schools', label: pages.schools, icon: 'schools' }
  ] },
  { title: 'Аккаунт', links: [
    { page: 'profile', label: 'Профиль и синхронизация', icon: 'account' }
  ] }
] as const;

function MobileNav({ page }: { page: Page }) {
  const menu = useRef<HTMLDialogElement>(null);
  useEffect(() => { menu.current?.close(); }, [page]);
  useEffect(() => {
    const mobile = window.matchMedia('(max-width: 760px)');
    function closeOnDesktop(event: MediaQueryListEvent) {
      if (!event.matches) menu.current?.close();
    }
    mobile.addEventListener('change', closeOnDesktop);
    return () => mobile.removeEventListener('change', closeOnDesktop);
  }, []);

  return <>
    <nav className="mobile-nav" aria-label="Основные разделы">
      {mobileShortcuts.map(entry => <a key={entry.page} href={'#' + entry.page} aria-label={pages[entry.page]}
        aria-current={page === entry.page ? 'page' : undefined}><Icon name={entry.page} /><span>{entry.label}</span></a>)}
      <button type="button" aria-haspopup="dialog" aria-controls="mobile-sections" data-active={mobileSections.some(section => section.links.some(entry => entry.page === page))}
        onClick={() => menu.current?.showModal()}><Icon name="more" /><span>Ещё</span></button>
    </nav>
    <dialog ref={menu} className="mobile-section-dialog" id="mobile-sections" aria-labelledby="mobile-section-title"
      onClick={event => { if (event.target === event.currentTarget) event.currentTarget.close(); }}>
      <div className="mobile-section-panel">
        <header><h2 id="mobile-section-title">Другие разделы</h2>
          <button type="button" aria-label="Закрыть разделы" onClick={() => menu.current?.close()}><Icon name="close" /></button>
        </header>
        <nav aria-label="Дополнительные разделы">
          {mobileSections.map(section => <section className="mobile-section-group" key={section.title} aria-label={section.title}>
            <h3>{section.title}</h3>
            <ul>{section.links.map(entry => <li key={entry.page}>
              <a href={'#' + entry.page} aria-current={page === entry.page ? 'page' : undefined}
                onClick={() => menu.current?.close()}>
                <Icon name={entry.icon} /><span>{entry.label}</span><Icon name="arrow" className="mobile-section-arrow" />
              </a>
            </li>)}</ul>
          </section>)}
        </nav>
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
