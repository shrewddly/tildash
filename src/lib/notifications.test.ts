import { describe, expect, it } from 'vitest';
import { defaultProgress, type Progress } from './progress';
import {
  buildReminder,
  notificationPermission,
  notificationsSupported,
  reminderTimeReached,
  requestNotificationPermission,
  showSystemNotification,
} from './notifications';

function ready(patch: Partial<Progress> = {}): Progress {
  return {
    ...defaultProgress(),
    onboarded: true,
    notifications: true,
    notifyTime: '19:00',
    notifyReview: true,
    notifyGoal: true,
    notifyStreak: true,
    dailyGoalXp: 40,
    ...patch,
  };
}

const at = (h: number, m: number) => new Date(2026, 11, 17, h, m, 0);
const today = '2026-12-17';

describe('notifications: время и текст напоминания', () => {
  it('reminderTimeReached сравнивает локальное время', () => {
    expect(reminderTimeReached('19:00', at(18, 59))).toBe(false);
    expect(reminderTimeReached('19:00', at(19, 0))).toBe(true);
    expect(reminderTimeReached('19:00', at(23, 30))).toBe(true);
    expect(reminderTimeReached('00:00', at(0, 0))).toBe(true);
    expect(reminderTimeReached('bad', at(23, 0))).toBe(false);
    expect(reminderTimeReached('25:00', at(23, 0))).toBe(false);
  });

  it('buildReminder молчит, когда уведомления выключены, время не пришло или уже напоминали', () => {
    expect(buildReminder(ready({ notifications: false }), at(20, 0), today)).toBeNull();
    expect(buildReminder(ready(), at(18, 0), today)).toBeNull();
    expect(buildReminder(ready({ lastReminderDate: today }), at(20, 0), today)).toBeNull();
    expect(buildReminder(ready({ lastReminderDate: '2026-12-16' }), at(20, 0), today)).not.toBeNull();
  });

  it('buildReminder собирает подсказки по включённым темам', () => {
    const quiet = ready({ notifyReview: false, notifyGoal: false, notifyStreak: false });
    expect(buildReminder(quiet, at(20, 0), today)?.title).toBe('Тильдаш');

    const goal = buildReminder(ready({ notifyReview: false, notifyStreak: false }), at(20, 0), today);
    expect(goal?.body).toContain('цели дня');
    expect(goal?.body).toContain('40 XP');

    const streak = buildReminder(ready({ notifyReview: false, notifyGoal: false }), at(20, 0), today);
    expect(streak?.body).toContain('серию дней');

    // Цель выполнена — про неё не напоминаем.
    const state = ready({ notifyReview: false, notifyStreak: false });
    state.days[today] = { xp: 50, lessons: 1, games: 0, words: 0 };
    const done = buildReminder(state, at(20, 0), today);
    expect(done?.body).not.toContain('цели дня');
  });
});

describe('notifications: возможности браузера вне окна', () => {
  it('без window API считаются неподдерживаемыми и безопасно деградируют', async () => {
    expect(notificationsSupported()).toBe(false);
    expect(notificationPermission()).toBe('unsupported');
    await expect(requestNotificationPermission()).resolves.toBe('unsupported');
    await expect(showSystemNotification('Тильдаш', 'Тест')).resolves.toBe(false);
  });
});
