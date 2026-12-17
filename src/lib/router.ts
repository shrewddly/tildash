import { useSyncExternalStore } from 'react';
import { DIALOGUES, GRAMMAR_MAP, MODULES, READINGS, isLegalDocId, type LegalDocId } from '../data';
import type { ModuleId } from '../data/types';
import { lessonCount } from './lessons';

export const GAME_IDS = ['flashcards', 'pairs', 'quiz', 'truefalse', 'scramble', 'memory'] as const;
export type GameId = (typeof GAME_IDS)[number];

export type Route =
  | { name: 'onboarding' }
  | { name: 'path' }
  | { name: 'module'; moduleId: ModuleId }
  | { name: 'lesson'; moduleId: ModuleId; lessonIndex: number }
  | { name: 'review' }
  | { name: 'practice' }
  | { name: 'dictionary' }
  | { name: 'grammar' }
  | { name: 'grammarDetail'; grammarId: string }
  | { name: 'dialogues' }
  | { name: 'dialogue'; dialogueId: string }
  | { name: 'reading' }
  | { name: 'readingDetail'; readingId: string }
  | { name: 'progress' }
  | { name: 'profile' }
  | { name: 'account' }
  | { name: 'howItWorks' }
  | { name: 'support' }
  | { name: 'legal'; docId: LegalDocId }
  | { name: 'about' }
  | { name: 'notFound' };

function isModuleId(value: string): value is ModuleId {
  return MODULES.some((m) => m.id === value);
}

/** Разбор hash-адреса вида «#/lesson/selam/0» в объект маршрута. */
export function parseHash(hash: string): Route {
  let raw = (hash || '').replace(/^#/, '');
  const qIndex = raw.indexOf('?');
  if (qIndex >= 0) raw = raw.slice(0, qIndex);
  const segments = raw
    .split('/')
    .filter(Boolean)
    .map((s) => {
      try {
        return decodeURIComponent(s);
      } catch {
        return s;
      }
    });

  if (segments.length === 0) return { name: 'path' };
  const [head, a, b] = segments;

  switch (head) {
    case 'path':
    case 'modules':
    // Бывшие отдельные вкладки «Модули» и «Игры» теперь живут внутри обучения.
    case 'games':
    case 'game':
      return { name: 'path' };
    case 'module':
      return a && isModuleId(a) ? { name: 'module', moduleId: a } : { name: 'notFound' };
    case 'lesson': {
      if (!a || !isModuleId(a)) return { name: 'notFound' };
      const index = Number(b);
      if (!b || !Number.isInteger(index) || index < 0 || index >= lessonCount(a)) return { name: 'notFound' };
      return { name: 'lesson', moduleId: a, lessonIndex: index };
    }
    case 'review':
      return { name: 'review' };
    case 'practice':
      return { name: 'practice' };
    case 'dictionary':
      return { name: 'dictionary' };
    case 'grammar':
      return a && GRAMMAR_MAP[a] ? { name: 'grammarDetail', grammarId: a } : a ? { name: 'notFound' } : { name: 'grammar' };
    case 'dialogues': {
      if (!a) return { name: 'dialogues' };
      return DIALOGUES.some((d) => d.id === a) ? { name: 'dialogue', dialogueId: a } : { name: 'notFound' };
    }
    case 'reading': {
      if (!a) return { name: 'reading' };
      return READINGS.some((r) => r.id === a) ? { name: 'readingDetail', readingId: a } : { name: 'notFound' };
    }
    case 'progress':
      return { name: 'progress' };
    case 'profile':
      return { name: 'profile' };
    case 'account':
      return { name: 'account' };
    case 'how-it-works':
      return { name: 'howItWorks' };
    case 'support':
      return { name: 'support' };
    case 'legal':
      return a && isLegalDocId(a) ? { name: 'legal', docId: a } : { name: 'notFound' };
    case 'about':
      return { name: 'about' };
    default:
      return { name: 'notFound' };
  }
}

/** Перейти по внутреннему пути, например navigate('/path'). */
export function navigate(path: string): void {
  if (typeof window === 'undefined') return;
  const clean = path.startsWith('/') ? path : `/${path}`;
  const target = `#${clean}`;
  if (window.location.hash === target) {
    window.dispatchEvent(new HashChangeEvent('hashchange'));
  } else {
    window.location.hash = target;
  }
}

export function goBack(fallback = '/path'): void {
  if (typeof window === 'undefined') return;
  if (window.history.length > 1) {
    window.history.back();
    // Если история пустая (открыли ссылку напрямую), history.back может увести наружу.
    window.setTimeout(() => {
      const h = window.location.hash;
      if (!h || h === '#' || h === '#/') window.location.replace(`#${fallback}`);
    }, 250);
  } else {
    navigate(fallback);
  }
}

function subscribe(onChange: () => void): () => void {
  window.addEventListener('hashchange', onChange);
  return () => window.removeEventListener('hashchange', onChange);
}

function getSnapshot(): string {
  return window.location.hash;
}

function getServerSnapshot(): string {
  return '';
}

/** Текущий маршрут, реактивно обновляется при смене hash. */
export function useRoute(): Route {
  const hash = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  return parseHash(hash);
}
