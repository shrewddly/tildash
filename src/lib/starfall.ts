// Раскладка падающих звёзд по трём дорожкам: звёзды не накрывают друг друга,
// потому что в одной дорожке одновременно может лететь только одна звезда
// (пока предыдущая не освободит верхнюю часть поля).

export const STAR_LANES = [16, 50, 84] as const;
export const LANE_COUNT = STAR_LANES.length;
/** Доля пути, после которой дорожка считается свободной для новой звезды. */
export const LANE_FREE_PROGRESS = 0.38;

export interface LaneOccupant {
  lane: number;
  /** Прогресс полёта от 0 до 1. */
  progress: number;
}

export function laneCenters(): readonly number[] {
  return STAR_LANES;
}

/** Выбрать свободную дорожку или null, если все заняты. */
export function pickFreeLane(occupants: readonly LaneOccupant[], random: () => number = Math.random): number | null {
  const busy = new Set<number>();
  for (const item of occupants) {
    if (item.progress < LANE_FREE_PROGRESS) busy.add(item.lane);
  }
  const free: number[] = [];
  for (let lane = 0; lane < LANE_COUNT; lane++) {
    if (!busy.has(lane)) free.push(lane);
  }
  if (free.length === 0) return null;
  const pick = Math.min(free.length - 1, Math.max(0, Math.floor(random() * free.length)));
  return free[pick];
}

/** Есть ли пересечение по горизонтали у звёзд разных дорожек (для тестов). */
export function lanesOverlap(a: number, b: number): boolean {
  return a === b;
}
