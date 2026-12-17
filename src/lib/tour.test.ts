import { describe, expect, it } from 'vitest';
import { TOUR_STEPS } from './tour';

describe('tour: интерактивное руководство', () => {
  it('содержит 7 шагов с уникальными селекторами и подсказками', () => {
    expect(TOUR_STEPS).toHaveLength(7);
    const ids = new Set(TOUR_STEPS.map((s) => s.id));
    const targets = new Set(TOUR_STEPS.map((s) => s.target));
    expect(ids.size).toBe(TOUR_STEPS.length);
    expect(targets.size).toBe(TOUR_STEPS.length);
    for (const step of TOUR_STEPS) {
      expect(step.target).toMatch(/^\[data-tour="[a-z-]+"\]$/);
      expect(step.title.length).toBeGreaterThan(0);
      expect(step.text.length).toBeGreaterThan(20);
    }
    expect(TOUR_STEPS.map((s) => s.target)).toEqual([
      '[data-tour="hero"]',
      '[data-tour="actions"]',
      '[data-tour="word-day"]',
      '[data-tour="quick"]',
      '[data-tour="modules"]',
      '[data-tour="bottom-nav"]',
      '[data-tour="profile"]',
    ]);
  });
});
