// Генераторы случайных чисел. Для детерминированной генерации уроков
// используется seededShuffle — при одном и том же зерне порядок не меняется.

export function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Быстрый детерминированный ГПСЧ (mulberry32). */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function seededRng(seed: string | number): () => number {
  return mulberry32(typeof seed === 'number' ? seed : hashString(seed));
}

/** Перемешивание без побочных эффектов. */
export function seededShuffle<T>(items: readonly T[], seed: string | number): T[] {
  const rng = seededRng(seed);
  const copy = items.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Переставить правый столбец так, чтобы правильные пары не оказались
 * друг против друга и в соседних строках. Для маленьких наборов
 * используется перебор с возвратом, поэтому ограничение выполняется всегда,
 * когда это возможно (для 4 пар — сдвиг на две строки).
 */
export function seededShuffleApart<T>(
  items: readonly T[],
  leftOrder: readonly T[],
  seed: string | number,
  minDistance = 2,
): T[] {
  const n = items.length;
  if (n <= 1) return items.slice();
  const leftPos = new Map<T, number>();
  leftOrder.forEach((item, i) => leftPos.set(item, i));
  const rng = seededRng(seed);

  // Сначала пробуем максимальное расстояние, затем ослабляем ограничение.
  const attempts = [minDistance, 1, 0];
  for (const dist of attempts) {
    const used = new Array<boolean>(n).fill(false);
    const result = new Array<T>(n);
    const place = (index: number): boolean => {
      if (index === n) return true;
      const item = items[index];
      const lp = leftPos.get(item);
      if (lp === undefined) return false;
      const candidates: number[] = [];
      for (let pos = 0; pos < n; pos++) {
        if (used[pos]) continue;
        if (dist > 0 && Math.abs(pos - lp) < dist) continue;
        candidates.push(pos);
      }
      // Случайный порядок кандидатов, чтобы раскладка менялась от запуска к запуску.
      for (let i = candidates.length - 1; i > 0; i--) {
        const j = Math.floor(rng() * (i + 1));
        [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
      }
      for (const pos of candidates) {
        used[pos] = true;
        result[pos] = item;
        if (place(index + 1)) return true;
        used[pos] = false;
      }
      return false;
    };
    if (place(0)) return result;
  }
  return items.slice();
}

/**
 * Разложить карточки пар в сетку так, чтобы две карточки одной пары
 * не оказались в соседних по стороне ячейках (по горизонтали или вертикали).
 * Проверка выполняется для всех переданных вариантов числа колонок: на узком
 * экране сетка пар перестраивается из трёх колонок в две, и соседство
 * не должно появиться.
 */
export function seededShuffleGridApart<T>(
  items: readonly T[],
  keyOf: (item: T) => string,
  columns: number | readonly number[],
  seed: string | number,
  attempts = 3000,
): T[] {
  const n = items.length;
  if (n <= 1) return items.slice();
  const layouts = (Array.isArray(columns) ? columns : [columns])
    .map((c) => Math.max(1, Math.floor(c)))
    .filter((c, i, arr) => c >= 2 && arr.indexOf(c) === i);
  if (layouts.length === 0) return seededShuffle(items, seed);

  const hasNeighborPair = (candidate: readonly T[]): boolean => {
    const positions = new Map<string, number[]>();
    candidate.forEach((item, index) => {
      const key = keyOf(item);
      const list = positions.get(key);
      if (list) list.push(index);
      else positions.set(key, [index]);
    });
    for (const list of positions.values()) {
      for (let a = 0; a < list.length; a++) {
        for (let b = a + 1; b < list.length; b++) {
          for (const cols of layouts) {
            if (Math.floor(list[a] / cols) === Math.floor(list[b] / cols)) {
              if (Math.abs(list[a] - list[b]) === 1) return true;
            } else if (Math.abs(Math.floor(list[a] / cols) - Math.floor(list[b] / cols)) === 1) {
              if (list[a] % cols === list[b] % cols) return true;
            }
          }
        }
      }
    }
    return false;
  };

  for (let attempt = 0; attempt < attempts; attempt++) {
    const candidate = seededShuffle(items, `${seed}:${attempt}`);
    if (!hasNeighborPair(candidate)) return candidate;
  }
  return seededShuffle(items, seed);
}

/** Случайное перемешивание для игр. */
export function shuffle<T>(items: readonly T[]): T[] {
  const copy = items.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function sample<T>(items: readonly T[], count: number): T[] {
  return shuffle(items).slice(0, Math.max(0, Math.min(count, items.length)));
}

export function pickOne<T>(items: readonly T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}
