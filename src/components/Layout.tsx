import type { ReactNode } from 'react';
import { useReminder } from '../lib/notifications';
import { navigate, useRoute, type Route } from '../lib/router';
import { useStore } from '../lib/store';
import { IconBook, IconChart, IconPath, IconSliders, IconStar, IconX } from './Icons';
import { Tour } from './Tour';
import { LogoMark } from './ui';

interface Tab {
  path: string;
  label: string;
  icon: ReactNode;
  active: (route: Route) => boolean;
}

const TABS: Tab[] = [
  {
    path: '/path',
    label: 'Обучение',
    icon: <IconPath size={22} />,
    active: (r) => r.name === 'path' || r.name === 'module' || r.name === 'lesson',
  },
  { path: '/dictionary', label: 'Словарь', icon: <IconBook size={22} />, active: (r) => r.name === 'dictionary' },
  { path: '/progress', label: 'Прогресс', icon: <IconChart size={22} />, active: (r) => r.name === 'progress' },
];

export function AppShell({ children }: { children: ReactNode }) {
  const route = useRoute();
  const { state, updateSettings } = useStore();
  const reminder = useReminder(state, (today) => updateSettings({ lastReminderDate: today }));

  return (
    <div className="shell">
      <header className="topbar">
        <button type="button" className="brand" onClick={() => navigate('/path')} aria-label="Тильдаш — на главную">
          <LogoMark size={34} />
          <span className="brand-name">Тильдаш</span>
        </button>
        <div className="topbar-right" data-tour="profile">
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
            {state.avatar ? (
              <img src={state.avatar} alt="" className="avatar-img" />
            ) : state.name ? (
              <span className="avatar-letter">{state.name.slice(0, 1).toUpperCase()}</span>
            ) : (
              <IconSliders size={19} />
            )}
          </button>
        </div>
      </header>

      {reminder.message ? (
        <div className="reminder-banner" role="status">
          <div className="reminder-text">
            <strong>{reminder.message.title}</strong>
            <span>{reminder.message.body}</span>
          </div>
          <button
            type="button"
            className="icon-btn reminder-close"
            onClick={reminder.dismiss}
            aria-label="Скрыть напоминание"
          >
            <IconX size={18} />
          </button>
        </div>
      ) : null}

      <main className="main">{children}</main>

      <nav className="bottom-nav" aria-label="Основная навигация" data-tour="bottom-nav">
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

      <Tour />
    </div>
  );
}
