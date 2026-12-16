import type { CSSProperties } from 'react';
import { MODULES } from '../data';
import { IconCheck, IconFlame, IconLock, IconPlay, IconRepeat, IconStar } from '../components/Icons';
import { Mascot } from '../components/Mascot';
import { Ring } from '../components/ui';
import { todayKey } from '../lib/dates';
import { pluralDays, pluralLessons } from '../lib/format';
import {
  LESSON_COUNT,
  completedInModule,
  generateLesson,
  getNextLesson,
  lessonKey,
} from '../lib/lessons';
import { currentStreak, todayXp } from '../lib/progress';
import { navigate } from '../lib/router';
import { dueWordIds } from '../lib/srs';
import { useStore } from '../lib/store';

function greeting(): string {
  const hour = new Date().getHours();
  if (hour >= 5 && hour < 11) return 'Доброе утро';
  if (hour >= 11 && hour < 18) return 'Добрый день';
  return 'Добрый вечер';
}

const QUICK_ACTIONS = [
  { emoji: '📘', label: 'Грамматика', to: '/grammar' },
  { emoji: '💬', label: 'Диалоги', to: '/dialogues' },
  { emoji: '📖', label: 'Чтение', to: '/reading' },
  { emoji: '🔤', label: 'Словарь', to: '/dictionary' },
];

export function PathScreen() {
  const { state } = useStore();
  const today = todayKey();
  const xpToday = todayXp(state, today);
  const streakNow = currentStreak(state, today);
  const due = dueWordIds(state.srs, today);
  const next = getNextLesson(state.completedLessons);
  const goalMet = xpToday >= state.dailyGoalXp;
  const goalPct = state.dailyGoalXp > 0 ? xpToday / state.dailyGoalXp : 0;
  const nextModule = next ? MODULES.find((m) => m.id === next.moduleId) ?? null : null;
  const nextSpec = next ? generateLesson(next.moduleId, next.lessonIndex) : null;
  const hello = `${greeting()}${state.name ? `, ${state.name}` : ''}!`;

  return (
    <div className="screen">
      <section className="hero-card">
        <div className="hero-main">
          <h1 className="hero-greeting">{hello}</h1>
          <p className="hero-sub">
            {goalMet
              ? 'Цель на сегодня выполнена. Можно повторить слова или сыграть в игру!'
              : `До цели дня осталось ${Math.max(0, state.dailyGoalXp - xpToday)} XP.`}
          </p>
          <div className="hero-chips">
            <span className="chip chip-flame">
              <IconFlame size={16} /> {pluralDays(streakNow)}
            </span>
            <span className="chip chip-star">
              <IconStar size={15} /> {state.xp} XP
            </span>
          </div>
        </div>
        <div className="hero-side">
          <Ring
            value={goalPct}
            size={104}
            stroke={10}
            color={goalMet ? 'var(--teal)' : 'var(--coral)'}
            track="rgba(242,84,91,0.14)"
            label={`Цель дня: ${xpToday} из ${state.dailyGoalXp} XP`}
          >
            <span className="ring-value">{xpToday}</span>
            <span className="ring-sub">из {state.dailyGoalXp} XP</span>
          </Ring>
          <div className="hero-mascot">
            <Mascot mood={goalMet ? 'celebrate' : due.length > 0 ? 'thinking' : 'happy'} size={96} />
          </div>
        </div>
      </section>

      <div className="cta-stack">
        {next && nextModule && nextSpec ? (
          <button
            type="button"
            className="btn btn-primary btn-block btn-lg btn-cta"
            onClick={() => navigate(`/lesson/${next.moduleId}/${next.lessonIndex}`)}
          >
            <span className="btn-cta-icon">
              <IconPlay size={20} />
            </span>
            <span className="btn-cta-text">
              <span>Продолжить: {nextModule.titleRu}</span>
              <span className="btn-cta-sub">
                Урок {next.lessonIndex + 1} · {nextSpec.title}
              </span>
            </span>
          </button>
        ) : (
          <button type="button" className="btn btn-teal btn-block btn-lg" onClick={() => navigate('/games')}>
            Все {pluralLessons(MODULES.length * LESSON_COUNT)} пройдены — играть!
          </button>
        )}

        {due.length > 0 ? (
          <button type="button" className="btn btn-teal-soft btn-block" onClick={() => navigate('/review')}>
            <IconRepeat size={18} /> Повторить слова · {due.length}
          </button>
        ) : null}
      </div>

      <div className="quick-grid">
        {QUICK_ACTIONS.map((action) => (
          <button key={action.to} type="button" className="quick-card" onClick={() => navigate(action.to)}>
            <span className="quick-emoji" aria-hidden="true">
              {action.emoji}
            </span>
            <span className="quick-label">{action.label}</span>
          </button>
        ))}
      </div>

      <section className="path-section">
        <div className="section-head">
          <h2 className="section-title">Ваш путь</h2>
          <span className="section-note">
            {MODULES.length} модулей · {pluralLessons(MODULES.length * LESSON_COUNT)}
          </span>
        </div>

        <ol className="path-list">
          {MODULES.map((m, mi) => {
            const done = completedInModule(state.completedLessons, m.id);
            const isDone = done === LESSON_COUNT;
            const isNextModule = next?.moduleId === m.id;
            return (
              <li key={m.id} className={`path-item ${mi % 2 === 1 ? 'path-item-right' : ''}`}>
                <button
                  type="button"
                  className={`path-module ${isNextModule ? 'is-current' : ''}`}
                  style={{ '--accent': m.color } as CSSProperties}
                  onClick={() => navigate(`/module/${m.id}`)}
                >
                  <span className="path-emoji" aria-hidden="true">
                    {m.emoji}
                  </span>
                  <span className="path-info">
                    <span className="path-title">{m.titleRu}</span>
                    <span className="path-sub">
                      {state.script === 'lat' ? m.title : m.titleCyr} · {done} из {LESSON_COUNT} уроков
                    </span>
                  </span>
                  {isDone ? (
                    <span className="path-done" aria-label="Модуль пройден">
                      <IconCheck size={15} />
                    </span>
                  ) : null}
                </button>

                <div className="path-lessons">
                  {Array.from({ length: LESSON_COUNT }, (_, i) => {
                    const completed = !!state.completedLessons[lessonKey(m.id, i)];
                    const unlocked = i === 0 || !!state.completedLessons[lessonKey(m.id, i - 1)];
                    const current = isNextModule && next?.lessonIndex === i;
                    return (
                      <button
                        key={i}
                        type="button"
                        className={`lesson-dot ${completed ? 'done' : ''} ${current ? 'current' : ''} ${!unlocked ? 'locked' : ''}`}
                        style={{ '--accent': m.color } as CSSProperties}
                        disabled={!unlocked}
                        onClick={() => navigate(`/lesson/${m.id}/${i}`)}
                        aria-label={`${m.titleRu}: урок ${i + 1}${completed ? ', пройден' : !unlocked ? ', заблокирован' : current ? ', следующий' : ''}`}
                      >
                        {completed ? <IconCheck size={16} /> : unlocked ? i + 1 : <IconLock size={14} />}
                      </button>
                    );
                  })}
                </div>
              </li>
            );
          })}
        </ol>
      </section>
    </div>
  );
}
