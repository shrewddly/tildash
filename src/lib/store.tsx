import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type { Achievement, Script, StatsSnapshot } from '../data/types';
import { speak, stopSpeaking } from './speech';
import {
  applyGameResult,
  applyLessonResult,
  applyReviewResult,
  cloneProgress,
  completeOnboarding as completeOnboardingPure,
  loadProgress,
  levelInfo,
  saveProgress,
  snapshot,
  updateSettings as updateSettingsPure,
  type GameResultInput,
  type LessonResultInput,
  type LevelInfo,
  type Progress,
  type ResultSummary,
  type ReviewResultInput,
  type SettingsPatch,
} from './progress';

interface StoreValue {
  state: Progress;
  stats: StatsSnapshot;
  level: LevelInfo;
  completeOnboarding(input: { name: string; script: Script; dailyGoalXp: number }): void;
  updateSettings(patch: SettingsPatch): void;
  resetAll(): void;
  finishLesson(input: LessonResultInput): ResultSummary;
  finishReview(input: ReviewResultInput): ResultSummary;
  finishGame(input: GameResultInput): ResultSummary;
  markGrammarRead(id: string): void;
  /** Озвучить текст с учётом настроек (звук включён, скорость речи). */
  say(text: string, onEnd?: () => void): void;
}

const StoreContext = createContext<StoreValue | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<Progress>(() => loadProgress());
  const stateRef = useRef(state);

  useEffect(() => {
    stateRef.current = state;
    saveProgress(state);
  }, [state]);

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = state.theme;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', state.theme === 'dark' ? '#15101f' : '#F2545B');
  }, [state.theme]);

  const commit = useCallback((next: Progress) => {
    stateRef.current = next;
    setState(next);
  }, []);

  const completeOnboarding = useCallback(
    (input: { name: string; script: Script; dailyGoalXp: number }) => {
      commit(completeOnboardingPure(stateRef.current, input));
    },
    [commit],
  );

  const updateSettings = useCallback(
    (patch: SettingsPatch) => {
      commit(updateSettingsPure(stateRef.current, patch));
    },
    [commit],
  );

  const resetAll = useCallback(() => {
    stopSpeaking();
    commit(loadProgress(null));
  }, [commit]);

  const finishLesson = useCallback(
    (input: LessonResultInput): ResultSummary => {
      const result = applyLessonResult(stateRef.current, input);
      commit(result.state);
      return result;
    },
    [commit],
  );

  const finishReview = useCallback(
    (input: ReviewResultInput): ResultSummary => {
      const result = applyReviewResult(stateRef.current, input);
      commit(result.state);
      return result;
    },
    [commit],
  );

  const finishGame = useCallback(
    (input: GameResultInput): ResultSummary => {
      const result = applyGameResult(stateRef.current, input);
      commit(result.state);
      return result;
    },
    [commit],
  );

  const markGrammarRead = useCallback(
    (id: string) => {
      if (stateRef.current.grammarRead[id]) return;
      const next = cloneProgress(stateRef.current);
      next.grammarRead[id] = true;
      commit(next);
    },
    [commit],
  );

  const say = useCallback((text: string, onEnd?: () => void) => {
    const current = stateRef.current;
    if (!current.sound) {
      onEnd?.();
      return;
    }
    const started = speak(text, { rate: current.voiceRate, onEnd });
    if (!started) onEnd?.();
  }, []);

  const stats = useMemo(() => snapshot(state), [state]);
  const level = useMemo(() => levelInfo(state.xp), [state.xp]);

  const value = useMemo<StoreValue>(
    () => ({
      state,
      stats,
      level,
      completeOnboarding,
      updateSettings,
      resetAll,
      finishLesson,
      finishReview,
      finishGame,
      markGrammarRead,
      say,
    }),
    [state, stats, level, completeOnboarding, updateSettings, resetAll, finishLesson, finishReview, finishGame, markGrammarRead, say],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreValue {
  const value = useContext(StoreContext);
  if (!value) throw new Error('useStore должен использоваться внутри StoreProvider');
  return value;
}

/** Удобный хук для выбора графики и текста слова. */
export function useScript(): Script {
  return useStore().state.script;
}

export type { Achievement };
