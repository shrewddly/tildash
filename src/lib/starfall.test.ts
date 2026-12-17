import { describe, expect, it } from 'vitest';
import { LANE_COUNT, LANE_FREE_PROGRESS, STAR_LANES, laneCenters, lanesOverlap, pickFreeLane } from './starfall';

describe('starfall: дорожки для звёзд', () => {
  it('три дорожки с центрами 16, 50 и 84%', () => {
    expect(LANE_COUNT).toBe(3);
    expect(STAR_LANES).toEqual([16, 50, 84]);
    expect(laneCenters()).toBe(STAR_LANES);
    for (let i = 0; i < LANE_COUNT; i++) {
      for (let j = 0; j < LANE_COUNT; j++) {
        expect(lanesOverlap(i, j)).toBe(i === j);
      }
    }
  });

  it('pickFreeLane выбирает только свободную дорожку', () => {
    const free = [0, 1, 2];
    expect(pickFreeLane([], () => 0)).toBe(0);
    expect(pickFreeLane([{ lane: 0, progress: 0 }, { lane: 2, progress: 0 }], () => 0)).toBe(free[1]);
    expect(pickFreeLane([{ lane: 0, progress: 0 }, { lane: 1, progress: 0 }, { lane: 2, progress: 0 }])).toBeNull();
  });

  it('дорожка освобождается, когда звезда прошла долю LANE_FREE_PROGRESS', () => {
    expect(LANE_FREE_PROGRESS).toBeGreaterThan(0);
    expect(LANE_FREE_PROGRESS).toBeLessThan(1);
    const justBusy = [{ lane: 1, progress: LANE_FREE_PROGRESS - 0.01 }];
    expect(pickFreeLane(justBusy, () => 0)).toBe(0);
    expect(pickFreeLane(justBusy, () => 0.9)).toBe(2);
    expect(pickFreeLane([{ lane: 1, progress: LANE_FREE_PROGRESS }], () => 0.5)).toBe(1);
  });

  it('случайный выбор не выходит за пределы свободных дорожек', () => {
    for (const r of [0, 0.34, 0.66, 0.999]) {
      const lane = pickFreeLane([{ lane: 0, progress: 0 }], () => r);
      expect(lane === 1 || lane === 2).toBe(true);
    }
  });
});
