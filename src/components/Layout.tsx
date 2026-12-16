import type { ReactNode } from 'react';
import { navigate, useRoute, type Route } from '../lib/router';
import { useStore } from '../lib/store';
import {
  IconBook,
  IconChart,
  IconGames,
  IconModules,
  IconPath,
  IconSliders,
  IconStar,
} from './Icons';
import { LogoMark } from './ui';

interface Tab {
  path: string;
  label: string;
  icon: ReactNode;
  active: (route: Route) => boolean;
}

const TABS: Tab[] = [
  { path: '/path', label: 'Путь', icon: <IconPath size={22} />, active: (r) => r.name === 'path' },
  {
    path: '/modules',
    label: 'Модули',
    icon: <IconModules size={22} />,
    active: (r) =>
      r.name === 'modules' ||
      r.name === 'module' ||
      r.name === 'lesson' ||
      r.name === 'grammar' ||
      r.name === 'grammarDetail' ||
      r.name === 'dialogues' ||
      r.name === 'dialogue' ||
      r.name === 'reading' ||
      r.name === 'readingDetail',
  },
  {
    path: '/games',
    label: 'Игры',
    icon: <IconGames size={24} />,
    active: (r) => r.name === 'games' || r.name === 'game',
  },
  { path: '/dictionary', label: 'Словарь', icon: <IconBook size={22} />, active: (r) => r.name === 'dictionary' },
  { path: '/progress', label: 'Прогресс', icon: <IconChart size={22} />, active: (r) => r.name === 'progress' },
];

export function AppShell({ children }: { children: ReactNode }) {
  const route = useRoute();
  const { state } = useStore();

  return (
    <div className="shell">
      <header className="topbar">
        <button type="button" className="brand" onClick={() => navigate('/path')} aria-label="Тильдаш — на главную">
          <LogoMark size={34} />
          <span className="brand-name">Тильдаш</span>
        </button>
        <div className="topbar-right">
          <span className="xp-chip" title="Очки опыта">
            <IconStar size={15} />
            {state.xp} XP
          </span>
          <button
            type="button"
            className="avatar-btn"
            onClick={() => navigate('/profile')}
            aria-label="Профиль и настройки"
            title="Профиль и настройки"
          >
            {state.name ? <span className="avatar-letter">{state.name.slice(0, 1).toUpperCase()}</span> : <IconSliders size={19} />}
          </button>
        </div>
      </header>

      <main className="main">{children}</main>

      <nav className="bottom-nav" aria-label="Основная навигация">
        {TABS.map((tab) => {
          const isActive = tab.active(route);
          return (
            <button
              key={tab.path}
              type="button"
              className={`nav-item ${isActive ? 'active' : ''}`}
              onClick={() => navigate(tab.path)}
              aria-current={isActive ? 'page' : undefined}
            >
              <span className="nav-icon">{tab.icon}</span>
              <span className="nav-label">{tab.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
