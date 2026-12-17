import { describe, expect, it } from 'vitest';
import {
  hashString,
  mulberry32,
  pickOne,
  sample,
  seededRng,
  seededShuffle,
  seededShuffleApart,
  seededShuffleGridApart,
  shuffle,
} from './random';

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

  it('seededShuffleApart не ставит правильные пары в ту же или соседнюю строку', () => {
    for (const n of [4, 5, 6, 8]) {
      const left = Array.from({ length: n }, (_, i) => `w${i}`);
      for (const seed of ['a', 'b', 'c', 'seed-1']) {
        const right = seededShuffleApart(left, left, seed);
        expect(right.slice().sort()).toEqual(left.slice().sort());
        expect(right).toEqual(seededShuffleApart(left, left, seed));
        const leftPos = new Map(left.map((id, i) => [id, i]));
        right.forEach((id, pos) => {
          const lp = leftPos.get(id)!;
          expect(Math.abs(pos - lp), `${n}/${seed}: ${id} на позиции ${pos} против ${lp}`).toBeGreaterThanOrEqual(2);
        });
      }
    }
    // Для маленьких наборов ограничение ослабляется только настолько, насколько возможно.
    const two = seededShuffleApart(['a', 'b'], ['a', 'b'], 'x');
    expect(two).toEqual(['b', 'a']);
    expect(seededShuffleApart(['a'], ['a'], 'x')).toEqual(['a']);
  });

  it('seededShuffleGridApart разносит карточки одной пары по сетке (3 и 2 колонки)', () => {
    for (const pairs of [4, 5, 6]) {
      const cards = Array.from({ length: pairs }, (_, i) => [
        { id: `p${i}:l`, pair: `p${i}` },
        { id: `p${i}:r`, pair: `p${i}` },
      ]).flat();
      for (const seed of ['one', 'two', 'three']) {
        const mixed = seededShuffleGridApart(cards, (c) => c.pair, [3, 2], seed);
        expect(mixed).toHaveLength(cards.length);
        expect(mixed.map((c) => c.id).sort()).toEqual(cards.map((c) => c.id).sort());
        expect(mixed).toEqual(seededShuffleGridApart(cards, (c) => c.pair, [3, 2], seed));
        for (const cols of [3, 2]) {
          const pos = new Map<string, number>();
          mixed.forEach((c, i) => {
            const prev = pos.get(c.pair);
            if (prev !== undefined) {
              const dr = Math.abs(Math.floor(prev / cols) - Math.floor(i / cols));
              const dc = Math.abs((prev % cols) - (i % cols));
              expect(dr + dc <= 1, `${pairs}/${seed}/${cols}: пара ${c.pair} рядом`).toBe(false);
            } else {
              pos.set(c.pair, i);
            }
          });
        }
      }
    }
  });
});
