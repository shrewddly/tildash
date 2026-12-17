import type { CSSProperties, ReactNode } from 'react';
import { MODULE_DIALOGUE, MODULE_READING, MODULES, MODULE_MAP } from '../data';
import { IconCheck, IconFlame, IconLock, IconPlay, IconRepeat, IconStar } from '../components/Icons';
import { Mascot } from '../components/Mascot';
import { AudioButton, ProgressBar, Ring } from '../components/ui';
import { todayKey } from '../lib/dates';
import { pluralDays, pluralLessons } from '../lib/format';
import {
  completedInModule,
  generateLesson,
  getNextLesson,
  lessonCount,
  lessonKey,
  totalLessonCount,
} from '../lib/lessons';
import { currentStreak, todayXp } from '../lib/progress';
import { dailyPlanStatus, MODULE_STAGES, wordOfTheDay } from '../lib/plan';
import { navigate } from '../lib/router';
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
  const plan = dailyPlanStatus(state, today);
  const word = wordOfTheDay(today);
  const next = getNextLesson(state.completedLessons);
  const goalMet = plan.goalDone;
  const goalPct = state.dailyGoalXp > 0 ? xpToday / state.dailyGoalXp : 0;
  const nextModule = next ? MODULES.find((m) => m.id === next.moduleId) ?? null : null;
  const nextSpec = next ? generateLesson(next.moduleId, next.lessonIndex) : null;
  const hello = `${greeting()}${state.name ? `, ${state.name}!` : '!'}`;
  const totalLessons = totalLessonCount();

  const renderModule = (moduleId: (typeof MODULES)[number]['id']): ReactNode => {
    const m = MODULE_MAP[moduleId];
    const count = lessonCount(m.id);
    const done = completedInModule(state.completedLessons, m.id);
    const isDone = done === count;
    const isNextModule = next?.moduleId === m.id;
    const hasDialogue = !!MODULE_DIALOGUE[m.id];
    const hasReading = !!MODULE_READING[m.id];
    return (
      <li key={m.id} className="path-item">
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
              {state.script === 'lat' ? m.title : m.titleCyr} · {done} из {count} уроков
            </span>
          </span>
          {isDone ? (
            <span className="path-done" aria-label="Модуль пройден">
              <IconCheck size={15} />
            </span>
          ) : null}
        </button>

        <p className="path-desc">{m.description}</p>
        <div className="path-meta">
          <ProgressBar
            value={done / count}
            color={m.color}
            label={`${m.titleRu}: пройдено ${done} из ${count}`}
          />
          <div className="path-tags">
            <span className="mini-tag">{m.grammarIds.length} тема грамматики</span>
            {hasDialogue ? <span className="mini-tag">диалог</span> : null}
            {hasReading ? <span className="mini-tag">чтение</span> : null}
            <span className="mini-tag">мини-игры</span>
          </div>
        </div>

        <div className="path-lessons">
          {Array.from({ length: count }, (_, i) => {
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
                title={completed ? 'Пройден — можно повторить' : unlocked ? 'Открыт' : 'Сначала пройдите предыдущий урок'}
              >
                {completed ? <IconCheck size={16} /> : unlocked ? i + 1 : <IconLock size={14} />}
              </button>
            );
          })}
        </div>
      </li>
    );
  };

  return (
    <div className="screen">
      <section className="hero-card">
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
            <Mascot mood={goalMet ? 'celebrate' : plan.reviewDue > 0 ? 'thinking' : 'happy'} size={96} />
          </div>
        </div>
      </section>

      <section className="card plan-card" aria-label="План на сегодня">
        <div className="plan-head">
          <h2 className="plan-title">План на сегодня</h2>
          <span className="plan-count">
            {plan.doneCount} из {plan.total}
          </span>
        </div>
        <div className="plan-rows">
          <button
            type="button"
            className={`plan-row ${plan.lessonDone ? 'is-done' : ''}`}
            onClick={() =>
              next ? navigate(`/lesson/${next.moduleId}/${next.lessonIndex}`) : navigate('/review')
            }
          >
            <span className="plan-mark" aria-hidden="true">
              <IconPlay size={15} />
            </span>
            <span className="plan-text">
              <span className="plan-label">Новый урок</span>
              <span className="plan-sub">
                {plan.lessonDone
                  ? 'Сегодня уже позанимались'
                  : next && nextModule
                    ? `${nextModule.titleRu} · урок ${next.lessonIndex + 1}`
                    : 'Все уроки пройдены'}
              </span>
            </span>
            <span className="plan-status">{plan.lessonDone ? <IconCheck size={16} /> : 'Начать'}</span>
          </button>

          <button
            type="button"
            className={`plan-row ${plan.reviewDone ? 'is-done' : ''}`}
            onClick={() => navigate('/review')}
          >
            <span className="plan-mark" aria-hidden="true">
              <IconRepeat size={15} />
            </span>
            <span className="plan-text">
              <span className="plan-label">Повторить слова</span>
              <span className="plan-sub">
                {plan.reviewDone ? 'Очередь повторения пуста' : `Ждут повторения: ${plan.reviewDue}`}
              </span>
            </span>
            <span className="plan-status">{plan.reviewDone ? <IconCheck size={16} /> : 'Повторить'}</span>
          </button>

          <div className={`plan-row plan-row-static ${plan.goalDone ? 'is-done' : ''}`}>
            <span className="plan-mark" aria-hidden="true">
              <IconStar size={15} />
            </span>
            <span className="plan-text">
              <span className="plan-label">Цель дня</span>
              <span className="plan-sub">
                {plan.goalDone
                  ? `${xpToday} XP — цель выполнена`
                  : `${xpToday} из ${plan.goal} XP · осталось ${Math.max(0, plan.goal - xpToday)}`}
              </span>
            </span>
            <span className="plan-status">{plan.goalDone ? <IconCheck size={16} /> : `${xpToday}/${plan.goal}`}</span>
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
                Урок {next.lessonIndex + 1} из {lessonCount(next.moduleId)} · {nextSpec.title}
              </span>
            </span>
          </button>
        ) : (
          <button type="button" className="btn btn-teal btn-block btn-lg" onClick={() => navigate('/review')}>
            Все {pluralLessons(totalLessons)} пройдены — повторить слова!
          </button>
        )}

        {plan.reviewDue > 0 ? (
          <button type="button" className="btn btn-teal-soft btn-block" onClick={() => navigate('/review')}>
            <IconRepeat size={18} /> Повторить слова · {plan.reviewDue}
          </button>
        ) : null}
      </div>

      <section className="card word-day-card" aria-label="Слово дня">
        <div className="word-day-main">
          <div className="word-day-kicker">Слово дня</div>
          <div className="word-day-word">{state.script === 'lat' ? word.lat : word.cyr}</div>
          <div className="word-day-ru">{word.ru}</div>
          <div className="word-day-pron">произносится «{word.pron}»</div>
        </div>
        <AudioButton text={word.pron} size="md" />
      </section>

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
              <div>
                <h3 className="path-stage-title">{stage.title}</h3>
                <p className="path-stage-sub">{stage.subtitle}</p>
              </div>
            </div>
            <ol className="path-list">{stage.moduleIds.map(renderModule)}</ol>
          </div>
        ))}
      </section>
    </div>
  );
}
