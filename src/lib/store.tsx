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
import {
  deleteAccount as deleteAccountPure,
  getSessionAccount,
  loginAccount,
  logoutAccount,
  progressStorageKey,
  registerAccount,
  type LoginInput,
  type PublicAccount,
  type RegisterInput,
} from './auth';
import { speak, stopSpeaking, type SpeechInput } from './speech';
import {
  applyGameResult,
  applyLessonResult,
  applyReviewResult,
  cloneProgress,
  completeOnboarding as completeOnboardingPure,
  completeIntro as completeIntroPure,
  completeTour as completeTourPure,
  loadProgress,
  levelInfo,
  safeStorage,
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
  /** Текущий аккаунт (хранится на этом устройстве) или null для гостевого режима. */
  account: PublicAccount | null;
  /** Открыто ли интерактивное руководство по приложению. */
  tourActive: boolean;
  completeOnboarding(input: { name: string; script: Script; dailyGoalXp: number }): void;
  /** Закрыть стартовый экран первого входа. */
  completeIntro(): void;
  /** Запустить интерактивное руководство (стартовый экран при этом считается пройденным). */
  startTour(): void;
  /** Завершить или пропустить руководство. */
  completeTour(): void;
  updateSettings(patch: SettingsPatch): void;
  resetAll(): void;
  finishLesson(input: LessonResultInput): ResultSummary;
  finishReview(input: ReviewResultInput): ResultSummary;
  finishGame(input: GameResultInput): ResultSummary;
  markGrammarRead(id: string): void;
  register(input: RegisterInput): Promise<void>;
  login(input: LoginInput): Promise<void>;
  logout(): void;
  deleteAccount(): void;
  /** Озвучить текст с учётом настроек (звук включён, скорость речи). */
  say(input: SpeechInput, onEnd?: () => void): void;
}

const StoreContext = createContext<StoreValue | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [account, setAccount] = useState<PublicAccount | null>(() => getSessionAccount());
  const accountIdRef = useRef<string | null>(account?.id ?? null);
  const [tourActive, setTourActive] = useState(false);
  const [state, setState] = useState<Progress>(() =>
    loadProgress(safeStorage(), progressStorageKey(account?.id ?? null)),
  );
  const stateRef = useRef(state);

  useEffect(() => {
    stateRef.current = state;
    saveProgress(state, safeStorage(), progressStorageKey(accountIdRef.current));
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

  const completeIntro = useCallback(() => {
    if (stateRef.current.introDone) return;
    commit(completeIntroPure(stateRef.current));
  }, [commit]);

  const startTour = useCallback(() => {
    commit(completeIntroPure(stateRef.current));
    setTourActive(true);
  }, [commit]);

  const completeTour = useCallback(() => {
    setTourActive(false);
    commit(completeTourPure(stateRef.current));
  }, [commit]);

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

  const register = useCallback(async (input: RegisterInput) => {
    const created = await registerAccount(input);
    const storage = safeStorage();
    const prevId = accountIdRef.current;
    if (prevId) saveProgress(stateRef.current, storage, progressStorageKey(prevId));
    else saveProgress(completeIntroPure(stateRef.current), storage, progressStorageKey(null));
    // Новый аккаунт на этом устройстве получает текущий прогресс,
    // чтобы создание аккаунта не обнуляло уже пройденное.
    accountIdRef.current = created.id;
    saveProgress(stateRef.current, storage, progressStorageKey(created.id));
    setAccount(created);
  }, []);

  const login = useCallback(
    async (input: LoginInput) => {
      const logged = await loginAccount(input);
      const storage = safeStorage();
      saveProgress(stateRef.current, storage, progressStorageKey(accountIdRef.current));
      const nextState = loadProgress(storage, progressStorageKey(logged.id));
      accountIdRef.current = logged.id;
      setAccount(logged);
      commit(nextState);
    },
    [commit],
  );

  const logout = useCallback(() => {
    stopSpeaking();
    saveProgress(stateRef.current, safeStorage(), progressStorageKey(accountIdRef.current));
    logoutAccount();
    accountIdRef.current = null;
    setAccount(null);
    commit(loadProgress(safeStorage(), progressStorageKey(null)));
  }, [commit]);

  const deleteAccount = useCallback(() => {
    const id = accountIdRef.current;
    if (!id) return;
    stopSpeaking();
    deleteAccountPure(id);
    accountIdRef.current = null;
    setAccount(null);
    commit(loadProgress(safeStorage(), progressStorageKey(null)));
  }, [commit]);

  const say = useCallback((input: SpeechInput, onEnd?: () => void) => {
    const current = stateRef.current;
    if (!current.sound) {
      onEnd?.();
      return;
    }
    // speak сам вызовет onEnd, если озвучить не удалось.
    speak(input, { rate: current.voiceRate, onEnd });
  }, []);

  const stats = useMemo(() => snapshot(state), [state]);
  const level = useMemo(() => levelInfo(state.xp), [state.xp]);

  const value = useMemo<StoreValue>(
    () => ({
      state,
      stats,
      level,
      account,
      tourActive,
      completeOnboarding,
      completeIntro,
      startTour,
      completeTour,
      updateSettings,
      resetAll,
      finishLesson,
      finishReview,
      finishGame,
      markGrammarRead,
      register,
      login,
      logout,
      deleteAccount,
      say,
    }),
    [
      state,
      stats,
      level,
      account,
      tourActive,
      completeOnboarding,
      completeIntro,
      startTour,
      completeTour,
      updateSettings,
      resetAll,
      finishLesson,
      finishReview,
      finishGame,
      markGrammarRead,
      register,
      login,
      logout,
      deleteAccount,
      say,
    ],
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
