import type { CSSProperties } from 'react';
import { ACHIEVEMENTS, MODULES, WORDS } from '../data';
import { IconChevronRight, IconFlame, IconStar, IconTrophy } from '../components/Icons';
import { Mascot } from '../components/Mascot';
import { ProgressBar, Ring, ScreenHeader } from '../components/ui';
import { formatDayMonth, lastNDays, todayKey, weekdayShort } from '../lib/dates';
import { percent, pluralDays } from '../lib/format';
import { totalLessonCount } from '../lib/lessons';
import { currentStreak, levelInfo, moduleProgress, todayXp } from '../lib/progress';
import { navigate } from '../lib/router';
import { useStore } from '../lib/store';

const GAME_RECORDS: { id: string; title: string; emoji: string; suffix: string }[] = [
  { id: 'flashcards', title: 'Карточки', emoji: '🃏', suffix: 'из 6 слов' },
  { id: 'pairs', title: 'Паралар', emoji: '🧩', suffix: 'из 6 пар' },
  { id: 'quiz', title: 'Викторина', emoji: '🧠', suffix: 'из 6 ответов' },
  { id: 'truefalse', title: 'Догърумы?', emoji: '🎯', suffix: 'из 12 ответов' },
  { id: 'scramble', title: 'Аралаш', emoji: '🔤', suffix: 'из 6 слов' },
  { id: 'memory', title: 'Хафиза', emoji: '🧠', suffix: 'из 6 пар' },
];

export function ProgressScreen() {
  const { state, stats } = useStore();
  const today = todayKey();
  const level = levelInfo(state.xp);
  const streakNow = currentStreak(state, today);
  const week = lastNDays(7, today);
  const month = lastNDays(28, today);
  const goal = Math.max(1, state.dailyGoalXp);
  const maxWeekXp = Math.max(goal, ...week.map((d) => state.days[d]?.xp ?? 0), 10);
  const accuracy = stats.correctAnswers > 0 ? percent(stats.correctAnswers, state.totalAnswers) : 0;
  const totalWords = WORDS.length;
  const unlockedCount = ACHIEVEMENTS.filter((a) => state.achievements[a.id]).length;
  const playedAnyGame = state.gamesPlayed > 0;
  const totalLessons = totalLessonCount();
  const modules = moduleProgress(state);
  const studiedModules = modules.filter((m) => m.total > 0 || m.lessons > 0 || m.wordsLearned > 0);
  const weakModules = studiedModules.filter((m) => m.weak);

  const heatLevel = (xp: number): number => {
    if (xp <= 0) return 0;
    if (xp >= goal * 2) return 4;
    if (xp >= goal) return 3;
    if (xp >= goal / 2) return 2;
    return 1;
  };

  return (
    <div className="screen">
      <ScreenHeader title="Прогресс" subtitle="Ваши успехи, серия занятий и достижения" />

      <section className="level-card">
        <Ring
          value={level.progress}
          size={118}
          stroke={11}
          color="var(--coral)"
          track="rgba(255,255,255,0.25)"
          label={`Уровень ${level.level}: ${Math.round(level.progress * 100)}% до следующего`}
        >
          <span className="ring-level-label">Уровень</span>
          <span className="ring-level-value">{level.level}</span>
        </Ring>
        <div className="level-info">
          <div className="level-xp">
            <IconStar size={18} /> {state.xp} XP
          </div>
          <p className="level-next">
            До уровня {level.level + 1} осталось <strong>{level.toNext} XP</strong>
          </p>
          <div className="level-bar">
            <ProgressBar
              value={level.progress}
              color="var(--yellow)"
              label={`Прогресс до уровня ${level.level + 1}`}
            />
          </div>
          <div className="level-hint">
            {level.current} XP — начало уровня, {level.next} XP — следующий
          </div>
        </div>
      </section>

      <section className="stats-grid">
        <div className="stat-card">
          <span className="stat-card-emoji" aria-hidden="true">
            🎓
          </span>
          <span className="stat-card-value">{stats.lessonsCompleted}</span>
          <span className="stat-card-label">уроков пройдено из {totalLessons}</span>
        </div>
        <div className="stat-card">
          <span className="stat-card-emoji" aria-hidden="true">
            🌱
          </span>
          <span className="stat-card-value">
            {stats.wordsLearned}
            <small> / {totalWords}</small>
          </span>
          <span className="stat-card-label">слов выучено</span>
        </div>
        <div className="stat-card">
          <span className="stat-card-emoji" aria-hidden="true">
            <IconFlame size={22} />
          </span>
          <span className="stat-card-value">{pluralDays(streakNow)}</span>
          <span className="stat-card-label">серия · рекорд {pluralDays(state.bestStreak)}</span>
        </div>
        <div className="stat-card">
          <span className="stat-card-emoji" aria-hidden="true">
            🎯
          </span>
          <span className="stat-card-value">{state.totalAnswers > 0 ? `${accuracy}%` : '—'}</span>
          <span className="stat-card-label">
            точность ответов{state.totalAnswers > 0 ? ` (${state.correctAnswers} из ${state.totalAnswers})` : ''}
          </span>
        </div>
        <div className="stat-card">
          <span className="stat-card-emoji" aria-hidden="true">
            ✨
          </span>
          <span className="stat-card-value">{stats.perfectLessons}</span>
          <span className="stat-card-label">уроков без единой ошибки</span>
        </div>
        <div className="stat-card">
          <span className="stat-card-emoji" aria-hidden="true">
            🎮
          </span>
          <span className="stat-card-value">{stats.gamesPlayed}</span>
          <span className="stat-card-label">мини-игр в уроках</span>
        </div>
      </section>

      <section className="section module-progress-section">
        <div className="section-head">
          <h2 className="section-title">Прогресс по модулям</h2>
          <span className="section-note">
            {studiedModules.length} из {MODULES.length} модулей
          </span>
        </div>
        {studiedModules.length === 0 ? (
          <div className="empty-state empty-state-soft">
            <Mascot mood="thinking" size={110} />
            <p>Пройдите первый урок — и здесь появится история: точность ответов, выученные слова и темы, которые стоит повторить.</p>
          </div>
        ) : (
          <>
            {weakModules.length > 0 ? (
              <div className="weak-banner" role="status">
                <strong>Слабые темы:</strong> {weakModules.map((m) => m.titleRu).join(', ')}. Точность ниже 70% — стоит повторить уроки модуля или потренироваться в «Свободной практике».
              </div>
            ) : (
              <p className="module-progress-hint">Слабых тем пока нет: точность по изученным модулям не ниже 70%.</p>
            )}
            <ul className="module-progress-list card">
              {studiedModules.map((m) => (
                <li key={m.moduleId}>
                  <button
                    type="button"
                    className={`module-progress-row ${m.weak ? 'is-weak' : ''}`}
                    style={{ '--accent': m.color } as CSSProperties}
                    onClick={() => navigate(`/module/${m.moduleId}`)}
                  >
                    <span className="module-progress-emoji" aria-hidden="true">
                      {m.emoji}
                    </span>
                    <span className="module-progress-info">
                      <span className="module-progress-top">
                        <strong>{m.titleRu}</strong>
                        {m.weak ? <span className="weak-badge">слабая тема</span> : null}
                      </span>
                      <span className="module-progress-meta">
                        {m.accuracy !== null
                          ? `Точность ${m.accuracy}% · ${m.correct} из ${m.total} ответов`
                          : 'Точность появится после первых заданий'}
                      </span>
                      <span className="module-progress-meta">
                        {m.lessons} из {m.lessonsTotal} уроков ·{' '}
                        {m.wordsTotal > 0
                          ? `${m.wordsLearned} из ${m.wordsTotal} слов выучено`
                          : 'алфавит и чтение'}
                      </span>
                      <ProgressBar
                        value={m.accuracy !== null ? m.accuracy / 100 : 0}
                        color={m.weak ? 'var(--coral)' : m.color}
                        label={`${m.titleRu}: точность ${m.accuracy ?? 0}%`}
                      />
                    </span>
                    <IconChevronRight size={18} />
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>

      <section className="card chart-card">
        <div className="chart-head">
          <h2 className="section-title">Последние 7 дней</h2>
          <span className="section-note">
            Сегодня {todayXp(state, today)} из {state.dailyGoalXp} XP
          </span>
        </div>
        <div className="week-chart" role="img" aria-label="Столбчатая диаграмма опыта за последние 7 дней">
          {week.map((day) => {
            const xp = state.days[day]?.xp ?? 0;
            const h = xp > 0 ? Math.max(6, Math.round((xp / maxWeekXp) * 100)) : 2;
            const goalPct = Math.min(100, Math.round((goal / maxWeekXp) * 100));
            return (
              <div key={day} className={`week-col ${day === today ? 'is-today' : ''}`}>
                <span className="week-value">{xp > 0 ? xp : ''}</span>
                <div className="week-bar-track">
                  <div className="week-goal-line" style={{ bottom: `${goalPct}%` }} aria-hidden="true" />
                  <div
                    className={`week-bar ${xp >= goal ? 'goal-met' : ''} ${xp === 0 ? 'is-empty' : ''}`}
                    style={{ height: `${h}%` }}
                  />
                </div>
                <span className="week-day">{weekdayShort(day)}</span>
              </div>
            );
          })}
        </div>
        <div className="chart-legend">
          <span>
            <i className="legend-dot legend-bar" /> опыт за день
          </span>
          <span>
            <i className="legend-dot legend-line" /> цель дня ({state.dailyGoalXp} XP)
          </span>
        </div>
      </section>

      <section className="card chart-card">
        <div className="chart-head">
          <h2 className="section-title">Карта активности</h2>
          <span className="section-note">4 недели</span>
        </div>
        <div className="heatmap" role="img" aria-label="Карта активности за последние 28 дней">
          {month.map((day) => {
            const xp = state.days[day]?.xp ?? 0;
            const lvl = heatLevel(xp);
            return (
              <span
                key={day}
                className={`heat-cell heat-${lvl} ${day === today ? 'is-today' : ''}`}
                title={`${formatDayMonth(day)}: ${xp} XP`}
              >
                {xp > 0 ? xp : ''}
              </span>
            );
          })}
        </div>
        <div className="heat-legend">
          <span>меньше</span>
          {[0, 1, 2, 3, 4].map((l) => (
            <span key={l} className={`heat-cell heat-${l}`} aria-hidden="true" />
          ))}
          <span>больше</span>
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <h2 className="section-title">Достижения</h2>
          <span className="section-note">
            {unlockedCount} из {ACHIEVEMENTS.length}
          </span>
        </div>
        <div className="ach-grid">
          {ACHIEVEMENTS.map((a) => {
            const date = state.achievements[a.id];
            const unlocked = !!date;
            const cur = Math.min(a.target, a.value(stats));
            return (
              <div
                key={a.id}
                className={`ach-card ${unlocked ? 'is-unlocked' : 'is-locked'}`}
                title={unlocked ? `Получено ${formatDayMonth(date)}` : `Прогресс: ${cur} из ${a.target}`}
              >
                <span className="ach-card-emoji" aria-hidden="true">
                  {unlocked ? a.emoji : '🔒'}
                </span>
                <span className="ach-card-title">{a.title}</span>
                <span className="ach-card-desc">{a.description}</span>
                {unlocked ? (
                  <span className="ach-card-date">Получено {formatDayMonth(date)}</span>
                ) : (
                  <span className="ach-card-progress">
                    {cur} / {a.target}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <h2 className="section-title">Рекорды в мини-играх</h2>
          <IconTrophy size={18} />
        </div>
        {playedAnyGame ? (
          <ul className="card record-list">
            {GAME_RECORDS.map((g) => (
              <li key={g.id} className="record-row">
                <span className="record-emoji" aria-hidden="true">
                  {g.emoji}
                </span>
                <span className="record-title">{g.title}</span>
                <span className="record-value">
                  {state.gameBest[g.id] ? `${state.gameBest[g.id]} ${g.suffix}` : '—'}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <div className="empty-state empty-state-soft">
            <Mascot mood="thinking" size={110} />
            <p>Вы ещё не встречали мини-игры. Они встроены в уроки — там шесть способов повторить слова весело: «Карточки», «Паралар», «Викторина», «Догърумы?», «Аралаш» и «Хафиза».</p>
          </div>
        )}
      </section>
    </div>
  );
}
