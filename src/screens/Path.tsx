import type { CSSProperties } from 'react';
import { MODULES, MODULE_MAP } from '../data';
import {
  IconCheck,
  IconChevronRight,
  IconFlame,
  IconPlay,
  IconRepeat,
  IconStar,
} from '../components/Icons';
import { Mascot } from '../components/Mascot';
import { AudioButton, ProgressBar, Ring } from '../components/ui';
import { todayKey } from '../lib/dates';
import { pluralDays, pluralLessons, pluralWords } from '../lib/format';
import {
  completedInModule,
  generateLesson,
  getNextLesson,
  lessonCount,
  totalLessonCount,
} from '../lib/lessons';
import { currentStreak, todayXp } from '../lib/progress';
import { MODULE_STAGES, wordOfTheDay } from '../lib/plan';
import { navigate } from '../lib/router';
import { LEARNED_BOX, dueWordIds } from '../lib/srs';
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
];

export function PathScreen() {
  const { state } = useStore();
  const today = todayKey();
  const xpToday = todayXp(state, today);
  const streakNow = currentStreak(state, today);
  const dueCount = dueWordIds(state.srs, today).length;
  const learnedCount = Object.values(state.srs).filter((card) => card.box >= LEARNED_BOX).length;
  const word = wordOfTheDay(today);
  const next = getNextLesson(state.completedLessons);
  const goalMet = xpToday >= state.dailyGoalXp;
  const goalPct = state.dailyGoalXp > 0 ? xpToday / state.dailyGoalXp : 0;
  const nextModule = next ? MODULES.find((m) => m.id === next.moduleId) ?? null : null;
  const nextSpec = next ? generateLesson(next.moduleId, next.lessonIndex) : null;
  const hello = `${greeting()}${state.name ? `, ${state.name}!` : '!'}`;
  const totalLessons = totalLessonCount();

  return (
    <div className="screen">
      <section className="hero-card" data-tour="hero">
        <div className="hero-main">
          <h1 className="hero-greeting">{hello}</h1>
          <p className="hero-sub">
            {goalMet
              ? 'Цель на сегодня выполнена. Можно повторить слова или пройти ещё один урок.'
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
            <Mascot mood={goalMet ? 'celebrate' : dueCount > 0 ? 'thinking' : 'happy'} size={96} />
          </div>
        </div>
      </section>

      <div className="cta-stack" data-tour="actions">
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
                Урок {next.lessonIndex + 1} из {lessonCount(next.moduleId)} · {nextSpec.title}
              </span>
            </span>
          </button>
        ) : (
          <button type="button" className="btn btn-teal btn-block btn-lg" onClick={() => navigate('/review')}>
            Все {pluralLessons(totalLessons)} пройдены — повторить слова!
          </button>
        )}

        {dueCount > 0 ? (
          <button type="button" className="btn btn-teal-soft btn-block" onClick={() => navigate('/review')}>
            <IconRepeat size={18} /> Повторить слова · {dueCount}
          </button>
        ) : null}

        <button
          type="button"
          className="btn btn-teal-soft btn-block practice-cta"
          onClick={() => navigate('/practice')}
          disabled={learnedCount === 0}
        >
          🎯 Свободная практика
          <span className="btn-cta-sub">
            {learnedCount > 0
              ? `Слова и фразы · ${pluralWords(learnedCount)}`
              : 'Откроется после первых выученных слов'}
          </span>
        </button>
      </div>

      <section className="card word-day-card" aria-label="Слово дня" data-tour="word-day">
        <div className="word-day-main">
          <div className="word-day-kicker">Слово дня</div>
          <div className="word-day-word">{state.script === 'lat' ? word.lat : word.cyr}</div>
          <div className="word-day-ru">{word.ru}</div>
          <div className="word-day-pron">произносится «{word.pron}»</div>
        </div>
        <AudioButton text={word.pron} lat={word.lat} size="md" />
      </section>

      <div className="quick-grid" data-tour="quick">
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
        <div className="section-head" data-tour="modules">
          <h2 className="section-title">Модули курса</h2>
          <span className="section-note">
            {MODULES.length} модулей · {pluralLessons(totalLessons)}
          </span>
        </div>

        {MODULE_STAGES.map((stage, stageIndex) => (
          <div key={stage.id} className="path-stage">
            <div className="path-stage-head">
              <span className="path-stage-num" aria-hidden="true">
                {stageIndex + 1}
              </span>
              <h3 className="path-stage-title">{stage.title}</h3>
            </div>
            <ol className="path-list">
              {stage.moduleIds.map((moduleId) => {
                const m = MODULE_MAP[moduleId];
                const count = lessonCount(m.id);
                const done = completedInModule(state.completedLessons, m.id);
                const isDone = done === count;
                const isNextModule = next?.moduleId === m.id;
                return (
                  <li key={m.id} className="path-item">
                    <button
                      type="button"
                      className={`path-module ${isNextModule ? 'is-current' : ''} ${isDone ? 'is-done' : ''}`}
                      style={{ '--accent': m.color } as CSSProperties}
                      onClick={() => navigate(`/module/${m.id}`)}
                    >
                      <span className="path-emoji" aria-hidden="true">
                        {m.emoji}
                      </span>
                      <span className="path-info">
                        <span className="path-title">{m.titleRu}</span>
                        <span className="path-sub">
                          {done} из {count} уроков
                        </span>
                        <ProgressBar
                          value={done / count}
                          color={m.color}
                          label={`${m.titleRu}: пройдено ${done} из ${count}`}
                        />
                      </span>
                      {isDone ? (
                        <span className="path-done" aria-label="Модуль пройден">
                          <IconCheck size={15} />
                        </span>
                      ) : (
                        <span className="path-chevron" aria-hidden="true">
                          <IconChevronRight size={20} />
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ol>
          </div>
        ))}
      </section>
    </div>
  );
}
