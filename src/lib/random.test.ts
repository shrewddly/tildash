import { describe, expect, it } from 'vitest';
import { hashString, mulberry32, pickOne, sample, seededRng, seededShuffle, shuffle } from './random';

describe('random', () => {
  it('hashString детерминирован и возвращает беззнаковое 32-битное число', () => {
    const a = hashString('selam:0:pick');
    expect(a).toBe(hashString('selam:0:pick'));
    expect(a).not.toBe(hashString('selam:1:pick'));
    expect(Number.isInteger(a)).toBe(true);
    expect(a).toBeGreaterThanOrEqual(0);
    expect(a).toBeLessThan(2 ** 32);
    expect(hashString('')).toBe(2166136261);
  });

  it('mulberry32 и seededRng выдают повторяемую последовательность в [0, 1)', () => {
    const r1 = mulberry32(123456);
    const r2 = mulberry32(123456);
    for (let i = 0; i < 20; i++) {
      const v = r1();
      expect(v).toBe(r2());
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
    const rngA = seededRng('abc');
    const rngB = seededRng('abc');
    expect([rngA(), rngA(), rngA()]).toEqual([rngB(), rngB(), rngB()]);
    expect(seededRng(42)()).toBe(mulberry32(42)());
    expect(seededRng('seed')()).toBe(mulberry32(hashString('seed'))());
    expect(seededRng('seed')()).not.toBe(seededRng('seed-2')());
  });

  it('seededShuffle не мутирует исходный массив и детерминирован', () => {
    const source = Array.from({ length: 12 }, (_, i) => i);
    const a = seededShuffle(source, 'seed-1');
    const b = seededShuffle(source, 'seed-1');
    expect(source).toEqual(Array.from({ length: 12 }, (_, i) => i));
    expect(a).toEqual(b);
    expect(a.slice().sort((x, y) => x - y)).toEqual(source);
    expect(a).not.toEqual(source);
    // Разные зёрна дают разный порядок (на 12 элементах вероятность совпадения ничтожна).
    const c = seededShuffle(source, 'seed-2');
    expect(c).not.toEqual(a);
    expect(seededShuffle([], 'x')).toEqual([]);
    expect(seededShuffle(['one'], 'x')).toEqual(['one']);
  });

  it('shuffle сохраняет элементы, sample ограничивает выборку, pickOne возвращает элемент', () => {
    const source = ['a', 'b', 'c', 'd', 'e'];
    const sh = shuffle(source);
    expect(source).toEqual(['a', 'b', 'c', 'd', 'e']);
    expect(sh.slice().sort()).toEqual(['a', 'b', 'c', 'd', 'e']);

    const s = sample(source, 3);
    expect(s).toHaveLength(3);
    expect(new Set(s).size).toBe(3);
    for (const item of s) expect(source).toContain(item);
    expect(sample(source, 99)).toHaveLength(5);
    expect(sample(source, 0)).toEqual([]);
    expect(sample(source, -2)).toEqual([]);

    for (let i = 0; i < 30; i++) expect(source).toContain(pickOne(source));
  });
});
