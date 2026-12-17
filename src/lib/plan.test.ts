import { describe, expect, it } from 'vitest';
import { MODULES, WORDS, WORD_MAP } from '../data';
import { MODULE_STAGES, dailyPlanStatus, wordOfTheDay } from './plan';
import { completeOnboarding, defaultProgress, type Progress } from './progress';

const TODAY = '2026-12-17';

function ready(): Progress {
  return completeOnboarding(defaultProgress(), { name: 'Айше', script: 'lat', dailyGoalXp: 40 });
}

describe('plan: этапы курса', () => {
  it('каждый модуль входит ровно в один этап', () => {
    const ids = MODULE_STAGES.flatMap((s) => s.moduleIds);
    expect(ids).toHaveLength(MODULES.length);
    expect(new Set(ids).size).toBe(MODULES.length);
    for (const mod of MODULES) expect(ids).toContain(mod.id);
    for (const stage of MODULE_STAGES) {
      expect(stage.title.trim()).not.toBe('');
      expect(stage.subtitle.trim()).not.toBe('');
    }
  });
});

describe('plan: план на сегодня', () => {
  it('у нового ученика повторять пока нечего, а урок и цель ещё впереди', () => {
    const status = dailyPlanStatus(ready(), TODAY);
    expect(status.lessonDone).toBe(false);
    expect(status.reviewDue).toBe(0);
    expect(status.reviewDone).toBe(true);
    expect(status.goalDone).toBe(false);
    expect(status.goal).toBe(40);
    expect(status.total).toBe(3);
    expect(status.doneCount).toBe(1);
  });

  it('учитывает пройденный урок, очередь повторения и цель дня', () => {
    const state = ready();
    state.days[TODAY] = { xp: 45, lessons: 1, games: 1, words: 3 };
    state.srs.ev = { box: 1, due: '2026-12-10', seen: 2, correct: 1, wrong: 1 };
    const status = dailyPlanStatus(state, TODAY);
    expect(status.lessonDone).toBe(true);
    expect(status.goalDone).toBe(true);
    expect(status.goalXp).toBe(45);
    expect(status.reviewDue).toBe(1);
    expect(status.reviewDone).toBe(false);
    expect(status.doneCount).toBe(2);
  });

  it('слово, повторённое на будущее, больше не висит в плане', () => {
    const state = ready();
    state.srs.ev = { box: 2, due: '2027-01-01', seen: 2, correct: 2, wrong: 0 };
    const status = dailyPlanStatus(state, TODAY);
    expect(status.reviewDue).toBe(0);
    expect(status.reviewDone).toBe(true);
  });
});

describe('plan: слово дня', () => {
  it('детерминировано и всегда возвращает слово из словаря', () => {
    const a = wordOfTheDay(TODAY);
    const b = wordOfTheDay(TODAY);
    expect(a).toEqual(b);
    expect(WORDS).toContain(a);
    expect(WORD_MAP[a.id]).toBeTruthy();
    expect(a.ru.trim().length).toBeGreaterThan(0);
  });

  it('на разные даты выпадают разные слова', () => {
    const dates = Array.from({ length: 12 }, (_, i) => `2026-12-${String(i + 1).padStart(2, '0')}`);
    const ids = new Set(dates.map((d) => wordOfTheDay(d).id));
    expect(ids.size).toBeGreaterThan(1);
  });
});
