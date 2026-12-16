import { daysBetweenKeys, shiftDateKey } from './dates';

/**
 * Интервальное повторение (SRS).
 * Карточка хранит «коробку» 0..6: 0 — новая, 6 — выучена надолго.
 * Правильный ответ повышает коробку, ошибка — понижает и возвращает слово
 * в повторение в тот же день. «Выученным» считается слово из коробки 2+.
 */
export const SRS_INTERVALS = [1, 2, 4, 7, 14, 30] as const;
export const MAX_BOX = SRS_INTERVALS.length; // 6
export const LEARNED_BOX = 2;

export interface SrsCard {
  box: number;
  due: string; // YYYY-MM-DD, локальная дата
  seen: number;
  correct: number;
  wrong: number;
}

export function newCard(today: string): SrsCard {
  return { box: 0, due: today, seen: 0, correct: 0, wrong: 0 };
}

export function intervalForBox(box: number): number {
  if (box <= 0) return 0;
  return SRS_INTERVALS[Math.min(box, MAX_BOX) - 1];
}

export function reviewCard(card: SrsCard | undefined, correct: boolean, today: string, initialDue?: string): SrsCard {
  const base: SrsCard = card ?? { box: 0, due: initialDue ?? today, seen: 0, correct: 0, wrong: 0 };
  if (correct) {
    const box = Math.min(base.box + 1, MAX_BOX);
    return {
      box,
      due: shiftDateKey(today, intervalForBox(box)),
      seen: base.seen + 1,
      correct: base.correct + 1,
      wrong: base.wrong,
    };
  }
  const box = Math.max(0, base.box - 1);
  return {
    box,
    due: today,
    seen: base.seen + 1,
    correct: base.correct,
    wrong: base.wrong + 1,
  };
}

export function isLearned(card: SrsCard | undefined): boolean {
  return (card?.box ?? 0) >= LEARNED_BOX;
}

export function isDue(card: SrsCard | undefined, today: string): boolean {
  return !!card && card.due <= today;
}

/** Слова, которые пора повторить: сначала самые «забытые» (низкая коробка). */
export function dueWordIds(srs: Record<string, SrsCard>, today: string): string[] {
  return Object.entries(srs)
    .filter(([, card]) => card.seen > 0 && card.due <= today)
    .sort((a, b) => a[1].box - b[1].box || a[1].due.localeCompare(b[1].due))
    .map(([id]) => id);
}

export interface SrsStatus {
  label: string;
  tone: 'new' | 'learning' | 'due' | 'learned';
}

export function srsStatus(card: SrsCard | undefined, today: string): SrsStatus {
  if (!card || card.seen === 0) return { label: 'Новое', tone: 'new' };
  if (card.due <= today) return { label: 'Пора повторить', tone: 'due' };
  if (card.box >= LEARNED_BOX) return { label: 'Выучено', tone: 'learned' };
  return { label: 'Изучается', tone: 'learning' };
}

/** Через сколько дней следующее повторение (0 — сегодня). */
export function daysUntilDue(card: SrsCard, today: string): number {
  return Math.max(0, daysBetweenKeys(today, card.due));
}
