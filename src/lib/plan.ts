// Ежедневный план, слово дня и этапы учебного пути.

import { WORDS, type Word } from '../data';
import { todayXp, type Progress } from './progress';
import { hashString } from './random';
import { dueWordIds } from './srs';
import { MODULE_STAGES, type ModuleStage } from './stages';

export { MODULE_STAGES, type ModuleStage };

export interface DailyPlanStatus {
  /** Сегодня уже пройден хотя бы один урок. */
  lessonDone: boolean;
  /** Сколько слов ждёт повторения. */
  reviewDue: number;
  /** Повторение выполнено (очередь пуста). */
  reviewDone: boolean;
  goalXp: number;
  goal: number;
  goalDone: boolean;
  doneCount: number;
  total: number;
}

/** Состояние трёх задач на сегодня: новый урок, повторение слов и цель дня. */
export function dailyPlanStatus(state: Progress, today: string): DailyPlanStatus {
  const goalXp = todayXp(state, today);
  const goal = Math.max(1, state.dailyGoalXp);
  const lessonDone = (state.days[today]?.lessons ?? 0) > 0;
  const reviewDue = dueWordIds(state.srs, today).length;
  const reviewDone = reviewDue === 0;
  const goalDone = goalXp >= goal;
  const doneCount = Number(lessonDone) + Number(reviewDone) + Number(goalDone);
  return { lessonDone, reviewDue, reviewDone, goalXp, goal, goalDone, doneCount, total: 3 };
}

/** Детерминированное «слово дня»: одно и то же в течение даты. */
export function wordOfTheDay(today: string): Word {
  const withExample = WORDS.filter(
    (w) => !!w.example && !w.lat.includes('…') && !w.cyr.includes('…') && !w.ru.includes('/'),
  );
  const pool = withExample.length > 0 ? withExample : WORDS;
  return pool[hashString(today) % pool.length];
}
