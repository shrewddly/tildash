import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { IconArrowLeft, IconArrowRight, IconCheck } from './Icons';
import { TOUR_STEPS } from '../lib/tour';
import { useStore } from '../lib/store';

interface Rect {
  top: number;
  left: number;
  width: number;
  height: number;
}

const SPOT_PAD = 6;
const CARD_GAP = 12;
const EDGE = 12;
const CARD_MAX_W = 360;

/**
 * Интерактивное руководство по приложению: подсвечивает элементы экрана
 * «Обучение» и показывает карточку с подсказкой. Управляется из store.
 */
export function Tour() {
  const { tourActive, completeTour } = useStore();
  const [index, setIndex] = useState(0);
  const [rect, setRect] = useState<Rect | null>(null);
  const [viewport, setViewport] = useState<{ w: number; h: number }>(() => ({
    w: typeof window === 'undefined' ? 390 : window.innerWidth,
    h: typeof window === 'undefined' ? 844 : window.innerHeight,
  }));
  const [cardH, setCardH] = useState(230);
  const cardRef = useRef<HTMLDivElement | null>(null);
  const step = TOUR_STEPS[index];

  const finish = useCallback(() => {
    completeTour();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [completeTour]);

  // Каждый запуск руководства начинается с первого шага.
  useEffect(() => {
    if (!tourActive) return;
    setIndex(0);
    setRect(null);
    window.scrollTo(0, 0);
  }, [tourActive]);

  const measure = useCallback(() => {
    if (!tourActive) return;
    const target = TOUR_STEPS[index];
    if (!target) return;
    setViewport({ w: window.innerWidth, h: window.innerHeight });
    if (!tourActive || !target.target) return;
    const el = document.querySelector(target.target);
    if (!el || index < 0) {
      setRect(null);
      return;
    }
    const r = el.getBoundingClientRect();
    if (r.width === 0 && r.height === 0) {
      setRect(null);
      return;
    }
    setRect({ top: r.top, left: r.left, width: r.width, height: r.height });
  }, [index, tourActive]);

  // Прокручиваем к подсвеченному элементу и следим за размерами.
  useEffect(() => {
    if (!tourActive) return;
    measure();
    const target = TOUR_STEPS[index];
    const el = target ? document.querySelector(target.target) : null;
    el?.scrollIntoView({ block: 'center', behavior: 'smooth' });
    const timers = [window.setTimeout(measure, 120), window.setTimeout(measure, 350), window.setTimeout(measure, 700)];
    window.addEventListener('resize', measure);
    window.addEventListener('scroll', measure, true);
    return () => {
      timers.forEach((t) => window.clearTimeout(t));
      window.removeEventListener('resize', measure);
      window.removeEventListener('scroll', measure, true);
    };
  }, [index, measure, tourActive]);

  // Высота карточки нужна, чтобы выбрать место над или под элементом.
  useLayoutEffect(() => {
    if (!tourActive) return;
    const h = cardRef.current?.offsetHeight;
    if (h && Math.abs(h - cardH) > 2) setCardH(h);
  }, [cardH, index, rect, tourActive, viewport]);

  // Клавиатура: Esc — пропустить, стрелки — переключение шагов.
  useEffect(() => {
    if (!tourActive) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        finish();
      } else if (e.key === 'ArrowRight') {
        if (index + 1 < TOUR_STEPS.length) setIndex(index + 1);
        else finish();
      } else if (e.key === 'ArrowLeft') {
        if (index > 0) setIndex(index - 1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [finish, index, tourActive]);

  if (!tourActive || !step) return null;

  const cardW = Math.min(CARD_MAX_W, viewport.w - EDGE * 2);
  let cardLeft = (viewport.w - cardW) / 2;
  let cardTop = Math.max(EDGE, (viewport.h - cardH) / 2);

  if (rect) {
    cardLeft = Math.min(Math.max(EDGE, rect.left + rect.width / 2 - cardW / 2), viewport.w - cardW - EDGE);
    const belowTop = rect.top + rect.height + SPOT_PAD + CARD_GAP;
    const aboveTop = rect.top - SPOT_PAD - CARD_GAP - cardH;
    const spaceBelow = viewport.h - belowTop;
    const spaceAbove = rect.top - SPOT_PAD - CARD_GAP;
    if (spaceBelow >= cardH || spaceBelow >= spaceAbove) {
      cardTop = Math.min(Math.max(EDGE, belowTop), Math.max(EDGE, viewport.h - cardH - EDGE));
    } else {
      cardTop = Math.max(EDGE, Math.min(aboveTop, viewport.h - cardH - EDGE));
    }
  }

  const isLast = index === TOUR_STEPS.length - 1;
  const overlay = (
    <div className="tour-overlay" role="dialog" aria-modal="true" aria-label="Руководство по приложению">
      {rect ? (
        <div
          className="tour-spotlight"
          style={{
            top: rect.top - SPOT_PAD,
            left: rect.left - SPOT_PAD,
            width: rect.width + SPOT_PAD * 2,
            height: rect.height + SPOT_PAD * 2,
          }}
          aria-hidden="true"
        />
      ) : (
        <div className="tour-scrim" aria-hidden="true" />
      )}
      <div
        ref={cardRef}
        className="tour-card"
        style={{ width: cardW, left: cardLeft, top: cardTop }}
      >
        <div className="tour-card-head">
          <span className="tour-step-count">
            Шаг {index + 1} из {TOUR_STEPS.length}
          </span>
          <button type="button" className="tour-skip" onClick={finish}>
            Пропустить
          </button>
        </div>
        <h2 className="tour-title">{step.title}</h2>
        <p className="tour-text">{step.text}</p>
        <div className="tour-dots" aria-hidden="true">
          {TOUR_STEPS.map((s, i) => (
            <span
              key={s.id}
              className={`tour-dot ${i === index ? 'active' : ''} ${i < index ? 'passed' : ''}`}
            />
          ))}
        </div>
        <div className="tour-actions">
          {index > 0 ? (
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setIndex((i) => Math.max(0, i - 1))}>
              <IconArrowLeft size={18} /> Назад
            </button>
          ) : (
            <span />
          )}
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => {
              if (isLast) finish();
              else setIndex((i) => Math.min(TOUR_STEPS.length - 1, i + 1));
            }}
          >
            {isLast ? 'Готово' : 'Далее'} {isLast ? <IconCheck size={18} /> : <IconArrowRight size={18} />}
          </button>
        </div>
      </div>
    </div>
  );

  return createPortal(overlay, document.body);
}
