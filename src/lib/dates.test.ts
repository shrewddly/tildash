import { describe, expect, it } from 'vitest';
import {
  dateKey,
  daysBetweenKeys,
  formatDayMonth,
  isValidDateKey,
  lastNDays,
  shiftDateKey,
  todayKey,
  weekdayShort,
} from './dates';

describe('dates', () => {
  it('dateKey форматирует локальную дату с ведущими нулями', () => {
    expect(dateKey(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
    expect(dateKey(new Date(2026, 11, 16, 0, 1))).toBe('2026-12-16');
  });

  it('todayKey возвращает корректный ключ текущего дня', () => {
    expect(isValidDateKey(todayKey())).toBe(true);
  });

  it('shiftDateKey переходит через границы месяца, года и високосного февраля', () => {
    expect(shiftDateKey('2026-01-31', 1)).toBe('2026-02-01');
    expect(shiftDateKey('2026-03-01', -1)).toBe('2026-02-28');
    expect(shiftDateKey('2024-02-28', 1)).toBe('2024-02-29');
    expect(shiftDateKey('2026-12-31', 1)).toBe('2027-01-01');
    expect(shiftDateKey('2026-12-16', 30)).toBe('2027-01-15');
    expect(shiftDateKey('2026-12-16', 0)).toBe('2026-12-16');
  });

  it('daysBetweenKeys считает календарные дни', () => {
    expect(daysBetweenKeys('2026-12-16', '2026-12-16')).toBe(0);
    expect(daysBetweenKeys('2026-12-16', '2026-12-17')).toBe(1);
    expect(daysBetweenKeys('2026-12-17', '2026-12-16')).toBe(-1);
    expect(daysBetweenKeys('2026-02-28', '2026-03-01')).toBe(1);
    expect(daysBetweenKeys('2026-12-31', '2027-01-01')).toBe(1);
  });

  it('lastNDays возвращает дни от старых к новым, заканчивая сегодняшним', () => {
    const days = lastNDays(7, '2026-03-02');
    expect(days).toEqual([
      '2026-02-24',
      '2026-02-25',
      '2026-02-26',
      '2026-02-27',
      '2026-02-28',
      '2026-03-01',
      '2026-03-02',
    ]);
    expect(lastNDays(1, '2026-03-02')).toEqual(['2026-03-02']);
    expect(lastNDays(28, '2026-03-02')).toHaveLength(28);
    expect(new Set(lastNDays(28, '2026-03-02')).size).toBe(28);
  });

  it('isValidDateKey отсекает мусор и несуществующие даты', () => {
    expect(isValidDateKey('2026-12-16')).toBe(true);
    expect(isValidDateKey('2026-02-30')).toBe(false);
    expect(isValidDateKey('16.12.2026')).toBe(false);
    expect(isValidDateKey('')).toBe(false);
    expect(isValidDateKey(20261216)).toBe(false);
    expect(isValidDateKey(null)).toBe(false);
  });

  it('weekdayShort и formatDayMonth выводят день недели и дату', () => {
    // 16 декабря 2026 — среда.
    expect(weekdayShort('2026-12-16')).toBe('ср');
    expect(weekdayShort('2026-12-20')).toBe('вс');
    expect(formatDayMonth('2026-12-16')).toBe('16.12');
    expect(formatDayMonth('2027-01-05')).toBe('05.01');
  });
});
