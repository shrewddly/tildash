/** Склонение существительных после числительных: 1 день, 2 дня, 5 дней. */
export function pluralRu(n: number, one: string, few: string, many: string): string {
  const abs = Math.abs(n) % 100;
  const last = abs % 10;
  if (abs > 10 && abs < 20) return many;
  if (last > 1 && last < 5) return few;
  if (last === 1) return one;
  return many;
}

export function pluralDays(n: number): string {
  return `${n} ${pluralRu(n, 'день', 'дня', 'дней')}`;
}

export function pluralWords(n: number): string {
  return `${n} ${pluralRu(n, 'слово', 'слова', 'слов')}`;
}

export function pluralLessons(n: number): string {
  return `${n} ${pluralRu(n, 'урок', 'урока', 'уроков')}`;
}

export function pluralXp(n: number): string {
  return `${n} XP`;
}

export function percent(part: number, total: number): number {
  if (total <= 0) return 0;
  return Math.round((part / total) * 100);
}
