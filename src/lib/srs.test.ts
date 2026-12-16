import { describe, expect, it } from 'vitest';
import {
  LEARNED_BOX,
  MAX_BOX,
  SRS_INTERVALS,
  daysUntilDue,
  dueWordIds,
  intervalForBox,
  isDue,
  isLearned,
  newCard,
  reviewCard,
  srsStatus,
  type SrsCard,
} from './srs';

const TODAY = '2026-12-16';

describe('srs', () => {
  it('интервалы растут по коробкам и ограничены максимумом', () => {
    expect(SRS_INTERVALS).toEqual([1, 2, 4, 7, 14, 30]);
    expect(MAX_BOX).toBe(6);
    expect(LEARNED_BOX).toBe(2);
    expect(intervalForBox(0)).toBe(0);
    expect(intervalForBox(-3)).toBe(0);
    expect(intervalForBox(1)).toBe(1);
    expect(intervalForBox(2)).toBe(2);
    expect(intervalForBox(3)).toBe(4);
    expect(intervalForBox(4)).toBe(7);
    expect(intervalForBox(5)).toBe(14);
    expect(intervalForBox(6)).toBe(30);
    expect(intervalForBox(99)).toBe(30);
  });

  it('newCard создаёт новую карточку с нулевой коробкой', () => {
    expect(newCard(TODAY)).toEqual({ box: 0, due: TODAY, seen: 0, correct: 0, wrong: 0 });
  });

  it('правильный ответ повышает коробку и отодвигает срок повторения', () => {
    const c1 = reviewCard(undefined, true, TODAY);
    expect(c1).toEqual({ box: 1, due: '2026-12-17', seen: 1, correct: 1, wrong: 0 });
    const c2 = reviewCard(c1, true, TODAY);
    expect(c2).toEqual({ box: 2, due: '2026-12-18', seen: 2, correct: 2, wrong: 0 });
    const c3 = reviewCard(c2, true, TODAY);
    expect(c3.box).toBe(3);
    expect(c3.due).toBe('2026-12-20');
    const c6 = reviewCard({ ...c3, box: 5 }, true, TODAY);
    expect(c6.box).toBe(6);
    expect(c6.due).toBe('2027-01-15'); // +30 дней
    const c7 = reviewCard(c6, true, TODAY);
    expect(c7.box).toBe(6);
    expect(c7.due).toBe('2027-01-15');
    expect(c7.seen).toBe(5);
    expect(c7.correct).toBe(5);
  });

  it('ошибка понижает коробку и возвращает слово в повторение сегодня', () => {
    const card: SrsCard = { box: 4, due: '2026-12-30', seen: 5, correct: 4, wrong: 1 };
    const next = reviewCard(card, false, TODAY);
    expect(next).toEqual({ box: 3, due: TODAY, seen: 6, correct: 4, wrong: 2 });
    const zero = reviewCard({ box: 0, due: TODAY, seen: 1, correct: 0, wrong: 1 }, false, TODAY);
    expect(zero.box).toBe(0);
    expect(zero.due).toBe(TODAY);
    expect(zero.wrong).toBe(2);
  });

  it('isLearned и isDue работают по порогу коробки и дате', () => {
    expect(isLearned(undefined)).toBe(false);
    expect(isLearned({ box: 1, due: '2026-12-16', seen: 1, correct: 1, wrong: 0 })).toBe(false);
    expect(isLearned({ box: 2, due: '2026-12-18', seen: 2, correct: 2, wrong: 0 })).toBe(true);
    expect(isDue(undefined, TODAY)).toBe(false);
    expect(isDue({ box: 1, due: '2026-12-15', seen: 1, correct: 1, wrong: 0 }, TODAY)).toBe(true);
    expect(isDue({ box: 1, due: TODAY, seen: 1, correct: 1, wrong: 0 }, TODAY)).toBe(true);
    expect(isDue({ box: 1, due: '2026-12-17', seen: 1, correct: 1, wrong: 0 }, TODAY)).toBe(false);
  });

  it('dueWordIds отбирает только изученные и просроченные слова, сортируя по коробке', () => {
    const srs: Record<string, SrsCard> = {
      b: { box: 2, due: '2026-12-15', seen: 3, correct: 2, wrong: 1 },
      a: { box: 1, due: '2026-12-14', seen: 1, correct: 0, wrong: 1 },
      c: { box: 1, due: '2026-12-10', seen: 2, correct: 1, wrong: 1 },
      future: { box: 1, due: '2026-12-20', seen: 1, correct: 1, wrong: 0 },
      fresh: { box: 0, due: TODAY, seen: 0, correct: 0, wrong: 0 },
      today: { box: 3, due: TODAY, seen: 5, correct: 5, wrong: 0 },
    };
    expect(dueWordIds(srs, TODAY)).toEqual(['c', 'a', 'b', 'today']);
    expect(dueWordIds({}, TODAY)).toEqual([]);
  });

  it('srsStatus различает новое, изучаемое, должное к повторению и выученное', () => {
    const fresh: SrsCard = { box: 0, due: TODAY, seen: 0, correct: 0, wrong: 0 };
    expect(srsStatus(undefined, TODAY).tone).toBe('new');
    expect(srsStatus(fresh, TODAY)).toEqual({ label: 'Новое', tone: 'new' });
    expect(srsStatus({ box: 1, due: '2026-12-18', seen: 1, correct: 1, wrong: 0 }, TODAY)).toEqual({
      label: 'Изучается',
      tone: 'learning',
    });
    expect(srsStatus({ box: 5, due: TODAY, seen: 5, correct: 5, wrong: 0 }, TODAY)).toEqual({
      label: 'Пора повторить',
      tone: 'due',
    });
    expect(srsStatus({ box: 2, due: '2026-12-18', seen: 2, correct: 2, wrong: 0 }, TODAY)).toEqual({
      label: 'Выучено',
      tone: 'learned',
    });
  });

  it('daysUntilDue считает дни до следующего повторения и не уходит в минус', () => {
    expect(daysUntilDue({ box: 2, due: '2026-12-18', seen: 2, correct: 2, wrong: 0 }, TODAY)).toBe(2);
    expect(daysUntilDue({ box: 2, due: TODAY, seen: 2, correct: 2, wrong: 0 }, TODAY)).toBe(0);
    expect(daysUntilDue({ box: 2, due: '2026-12-10', seen: 2, correct: 2, wrong: 0 }, TODAY)).toBe(0);
  });
});
