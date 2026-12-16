// Работа с локальными датами (без UTC-сдвигов): день определяется по часовому
// поясу устройства, чтобы «сегодня» совпадало с календарём пользователя.

export function pad2(n: number): string {
  return n < 10 ? `0${n}` : String(n);
}

/** Локальная дата в формате YYYY-MM-DD. */
export function dateKey(date: Date = new Date()): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function todayKey(): string {
  return dateKey(new Date());
}

/** Полдень указанного дня — безопасно для арифметики дат. */
export function parseDateKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 12, 0, 0, 0);
}

export function addDays(date: Date, days: number): Date {
  const next = new Date(date.getTime());
  next.setDate(next.getDate() + days);
  return next;
}

export function shiftDateKey(key: string, days: number): string {
  return dateKey(addDays(parseDateKey(key), days));
}

/** Разница в календарных днях: b − a. */
export function daysBetweenKeys(a: string, b: string): number {
  const ms = parseDateKey(b).getTime() - parseDateKey(a).getTime();
  return Math.round(ms / 86400000);
}

/** Последние n дней (от старых к новым), заканчивая todayKey. */
export function lastNDays(n: number, today: string = todayKey()): string[] {
  const result: string[] = [];
  for (let i = n - 1; i >= 0; i--) result.push(shiftDateKey(today, -i));
  return result;
}

export function isValidDateKey(key: unknown): key is string {
  if (typeof key !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(key)) return false;
  const d = parseDateKey(key);
  return dateKey(d) === key;
}

const WEEKDAYS_SHORT = ['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'];

/** Короткое название дня недели: пн, вт, … */
export function weekdayShort(key: string): string {
  return WEEKDAYS_SHORT[parseDateKey(key).getDay()];
}

/** «16.12» */
export function formatDayMonth(key: string): string {
  const d = parseDateKey(key);
  return `${pad2(d.getDate())}.${pad2(d.getMonth() + 1)}`;
}
