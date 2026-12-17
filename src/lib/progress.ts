import { ACHIEVEMENTS } from '../data/achievements';
import type { Achievement, ModuleId, Script, StatsSnapshot } from '../data/types';
import { dateKey, daysBetweenKeys } from './dates';
import { LEARNED_BOX, reviewCard, type SrsCard } from './srs';

export const STORAGE_KEY = 'tildash.progress.v1';
export const PROGRESS_VERSION = 1;
export const DAILY_GOALS = [20, 40, 70] as const;
export const DEFAULT_DAILY_GOAL = 40;
export const MIN_VOICE_RATE = 0.6;
export const MAX_VOICE_RATE = 1.2;
export const DEFAULT_REMINDER_TIME = '19:00';
/** Максимальный размер фотографии профиля (data URL), чтобы не переполнить localStorage. */
export const MAX_AVATAR_LENGTH = 400_000;

export interface DayRecord {
  xp: number;
  lessons: number;
  games: number;
  words: number;
}

export type Theme = 'light' | 'dark';

export interface Progress {
  version: number;
  onboarded: boolean;
  name: string;
  script: Script;
  theme: Theme;
  /** Фотография профиля в виде data URL (хранится только на устройстве). */
  avatar: string;
  sound: boolean;
  voiceRate: number;
  dailyGoalXp: number;
  /** Локальные напоминания в браузере. */
  notifications: boolean;
  notifyTime: string;
  notifyReview: boolean;
  notifyGoal: boolean;
  notifyStreak: boolean;
  lastReminderDate: string | null;
  xp: number;
  streak: number;
  bestStreak: number;
  lastActiveDate: string | null;
  days: Record<string, DayRecord>;
  completedLessons: Record<string, true>;
  srs: Record<string, SrsCard>;
  totalAnswers: number;
  correctAnswers: number;
  perfectLessons: number;
  gamesPlayed: number;
  gameBest: Record<string, number>;
  grammarRead: Record<string, true>;
  achievements: Record<string, string>;
}

export interface WordAnswer {
  wordId: string;
  correct: boolean;
}

export interface LessonResultInput {
  moduleId: ModuleId;
  lessonIndex: number;
  /** Сколько оцениваемых заданий решено без ошибок с первой попытки. */
  correct: number;
  /** Всего оцениваемых заданий в уроке. */
  total: number;
  /** Количество заданий, в которых была хотя бы одна ошибка. */
  mistakes: number;
  answers: WordAnswer[];
  /** Мини-игры, которые встретились в уроке (для рекордов и достижений). */
  games?: { gameId: string; score: number }[];
}

export interface ReviewResultInput {
  correct: number;
  total: number;
  mistakes: number;
  answers: WordAnswer[];
}

export interface GameResultInput {
  gameId: string;
  xp: number;
  score: number;
  answers: WordAnswer[];
}

export interface ResultSummary {
  state: Progress;
  xpGained: number;
  unlocked: Achievement[];
  firstCompletion: boolean;
}

export type SettingsPatch = Partial<
  Pick<
    Progress,
    | 'name'
    | 'script'
    | 'theme'
    | 'avatar'
    | 'sound'
    | 'voiceRate'
    | 'dailyGoalXp'
    | 'notifications'
    | 'notifyTime'
    | 'notifyReview'
    | 'notifyGoal'
    | 'notifyStreak'
    | 'lastReminderDate'
  >
>;

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export function defaultProgress(): Progress {
  return {
    version: PROGRESS_VERSION,
    onboarded: false,
    name: '',
    script: 'lat',
    theme: 'light',
    avatar: '',
    sound: true,
    voiceRate: 1,
    dailyGoalXp: DEFAULT_DAILY_GOAL,
    notifications: false,
    notifyTime: DEFAULT_REMINDER_TIME,
    notifyReview: true,
    notifyGoal: true,
    notifyStreak: true,
    lastReminderDate: null,
    xp: 0,
    streak: 0,
    bestStreak: 0,
    lastActiveDate: null,
    days: {},
    completedLessons: {},
    srs: {},
    totalAnswers: 0,
    correctAnswers: 0,
    perfectLessons: 0,
    gamesPlayed: 0,
    gameBest: {},
    grammarRead: {},
    achievements: {},
  };
}

export function cloneProgress(state: Progress): Progress {
  return JSON.parse(JSON.stringify(state)) as Progress;
}

export function safeStorage(): StorageLike | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    return localStorage;
  } catch {
    return null;
  }
}

function clampRate(rate: number): number {
  if (!Number.isFinite(rate)) return 1;
  return Math.min(MAX_VOICE_RATE, Math.max(MIN_VOICE_RATE, Math.round(rate * 100) / 100));
}

function isAvatarValue(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value.startsWith('data:image/') &&
    value.length <= MAX_AVATAR_LENGTH
  );
}

export function sanitizeReminderTime(value: unknown): string {
  if (typeof value !== 'string') return DEFAULT_REMINDER_TIME;
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(value.trim());
  return match ? value.trim() : DEFAULT_REMINDER_TIME;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === 'object' && !Array.isArray(value);

/** Загрузить прогресс из localStorage; при ошибке вернуть чистый профиль. */
export function loadProgress(
  storage: StorageLike | null = safeStorage(),
  key: string = STORAGE_KEY,
): Progress {
  const base = defaultProgress();
  if (!storage) return base;
  try {
    const raw = storage.getItem(key);
    if (!raw) return base;
    const parsed = JSON.parse(raw) as Partial<Progress> | null;
    if (!isRecord(parsed) || parsed.version !== PROGRESS_VERSION) return base;
    const num = (v: unknown, fallback: number): number =>
      typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : fallback;
    return {
      version: PROGRESS_VERSION,
      onboarded: parsed.onboarded === true,
      name: typeof parsed.name === 'string' ? parsed.name.slice(0, 30) : '',
      script: parsed.script === 'cyr' ? 'cyr' : 'lat',
      theme: parsed.theme === 'dark' ? 'dark' : 'light',
      avatar: isAvatarValue(parsed.avatar) ? parsed.avatar : '',
      sound: parsed.sound !== false,
      voiceRate: clampRate(typeof parsed.voiceRate === 'number' ? parsed.voiceRate : 1),
      dailyGoalXp: typeof parsed.dailyGoalXp === 'number' && parsed.dailyGoalXp > 0 ? parsed.dailyGoalXp : DEFAULT_DAILY_GOAL,
      notifications: parsed.notifications === true,
      notifyTime: sanitizeReminderTime(parsed.notifyTime),
      notifyReview: parsed.notifyReview !== false,
      notifyGoal: parsed.notifyGoal !== false,
      notifyStreak: parsed.notifyStreak !== false,
      lastReminderDate: typeof parsed.lastReminderDate === 'string' ? parsed.lastReminderDate : null,
      xp: num(parsed.xp, 0),
      streak: num(parsed.streak, 0),
      bestStreak: num(parsed.bestStreak, 0),
      lastActiveDate: typeof parsed.lastActiveDate === 'string' ? parsed.lastActiveDate : null,
      days: (isRecord(parsed.days) ? parsed.days : {}) as unknown as Record<string, DayRecord>,
      completedLessons: (isRecord(parsed.completedLessons) ? parsed.completedLessons : {}) as unknown as Record<string, true>,
      srs: (isRecord(parsed.srs) ? parsed.srs : {}) as unknown as Record<string, SrsCard>,
      totalAnswers: num(parsed.totalAnswers, 0),
      correctAnswers: num(parsed.correctAnswers, 0),
      perfectLessons: num(parsed.perfectLessons, 0),
      gamesPlayed: num(parsed.gamesPlayed, 0),
      gameBest: (isRecord(parsed.gameBest) ? parsed.gameBest : {}) as unknown as Record<string, number>,
      grammarRead: (isRecord(parsed.grammarRead) ? parsed.grammarRead : {}) as unknown as Record<string, true>,
      achievements: (isRecord(parsed.achievements) ? parsed.achievements : {}) as unknown as Record<string, string>,
    };
  } catch {
    return base;
  }
}

export function saveProgress(
  state: Progress,
  storage: StorageLike | null = safeStorage(),
  key: string = STORAGE_KEY,
): void {
  if (!storage) return;
  try {
    storage.setItem(key, JSON.stringify(state));
  } catch {
    // Хранилище может быть переполнено или недоступно — не роняем приложение.
  }
}

// ── Уровень и статистика ────────────────────────────────────────────────

/** Порог уровня n: 50·n·(n−1). Уровень 1 — 0 XP, 2 — 100 XP, 3 — 300 XP… */
export function xpForLevel(level: number): number {
  return 50 * level * (level - 1);
}

export function levelForXp(xp: number): number {
  let level = 1;
  while (xp >= xpForLevel(level + 1)) level++;
  return level;
}

export interface LevelInfo {
  level: number;
  current: number;
  next: number;
  progress: number;
  toNext: number;
}

export function levelInfo(xp: number): LevelInfo {
  const level = levelForXp(xp);
  const current = xpForLevel(level);
  const next = xpForLevel(level + 1);
  const progress = next > current ? (xp - current) / (next - current) : 1;
  return {
    level,
    current,
    next,
    progress: Math.min(1, Math.max(0, progress)),
    toNext: Math.max(0, next - xp),
  };
}

export function snapshot(state: Progress): StatsSnapshot {
  const cards = Object.values(state.srs);
  return {
    lessonsCompleted: Object.keys(state.completedLessons).length,
    perfectLessons: state.perfectLessons,
    streak: state.streak,
    xp: state.xp,
    wordsLearned: cards.filter((c) => c.box >= LEARNED_BOX).length,
    wordsSeen: cards.length,
    gamesPlayed: state.gamesPlayed,
    gameBest: state.gameBest,
    correctAnswers: state.correctAnswers,
  };
}

export function todayXp(state: Progress, today: string = dateKey()): number {
  return state.days[today]?.xp ?? 0;
}

/** Актуальная серия дней с учётом пропусков (не изменяет состояние). */
export function currentStreak(state: Progress, today: string = dateKey()): number {
  if (!state.lastActiveDate) return 0;
  return daysBetweenKeys(state.lastActiveDate, today) > 1 ? 0 : state.streak;
}

// ── Внутренние операции ─────────────────────────────────────────────────

/** Если пользователь пропустил день, серия сгорает. */
function normalizeStreak(state: Progress, today: string): void {
  if (state.lastActiveDate && daysBetweenKeys(state.lastActiveDate, today) > 1) {
    state.streak = 0;
  }
}

/** Отметить активность сегодня: серия растёт при занятиях вчера и сегодня. */
function touchActivity(state: Progress, today: string): void {
  if (state.lastActiveDate === today) {
    if (state.streak < 1) state.streak = 1;
    return;
  }
  if (state.lastActiveDate && daysBetweenKeys(state.lastActiveDate, today) === 1) {
    state.streak += 1;
  } else {
    state.streak = 1;
  }
  state.lastActiveDate = today;
  state.bestStreak = Math.max(state.bestStreak, state.streak);
}

function ensureDay(state: Progress, today: string): DayRecord {
  let day = state.days[today];
  if (!day) {
    day = { xp: 0, lessons: 0, games: 0, words: 0 };
    state.days[today] = day;
  }
  return day;
}

function applyAnswers(state: Progress, answers: readonly WordAnswer[], today: string): number {
  let learned = 0;
  for (const answer of answers) {
    const prev = state.srs[answer.wordId];
    const prevBox = prev?.box ?? 0;
    const next = reviewCard(prev, answer.correct, today);
    if (prevBox < LEARNED_BOX && next.box >= LEARNED_BOX) learned += 1;
    state.srs[answer.wordId] = next;
    state.totalAnswers += 1;
    if (answer.correct) state.correctAnswers += 1;
  }
  return learned;
}

function evaluateAchievements(state: Progress, today: string): Achievement[] {
  const stats = snapshot(state);
  const unlocked: Achievement[] = [];
  for (const achievement of ACHIEVEMENTS) {
    if (!state.achievements[achievement.id] && achievement.value(stats) >= achievement.target) {
      state.achievements[achievement.id] = today;
      unlocked.push(achievement);
    }
  }
  return unlocked;
}

// ── Операции с прогрессом (чистые функции) ──────────────────────────────

export function completeOnboarding(
  prev: Progress,
  input: { name: string; script: Script; dailyGoalXp: number },
): Progress {
  const state = cloneProgress(prev);
  state.onboarded = true;
  state.name = input.name.trim().slice(0, 30);
  state.script = input.script === 'cyr' ? 'cyr' : 'lat';
  state.dailyGoalXp = input.dailyGoalXp > 0 ? Math.round(input.dailyGoalXp) : DEFAULT_DAILY_GOAL;
  return state;
}

export function updateSettings(prev: Progress, patch: SettingsPatch): Progress {
  const state = cloneProgress(prev);
  if (patch.name !== undefined) state.name = patch.name.trim().slice(0, 30);
  if (patch.script !== undefined) state.script = patch.script === 'cyr' ? 'cyr' : 'lat';
  if (patch.theme !== undefined) state.theme = patch.theme === 'dark' ? 'dark' : 'light';
  if (patch.avatar !== undefined) state.avatar = isAvatarValue(patch.avatar) ? patch.avatar : '';
  if (patch.sound !== undefined) state.sound = !!patch.sound;
  if (patch.voiceRate !== undefined) state.voiceRate = clampRate(patch.voiceRate);
  if (patch.dailyGoalXp !== undefined && patch.dailyGoalXp > 0) {
    state.dailyGoalXp = Math.round(patch.dailyGoalXp);
  }
  if (patch.notifications !== undefined) state.notifications = !!patch.notifications;
  if (patch.notifyTime !== undefined) state.notifyTime = sanitizeReminderTime(patch.notifyTime);
  if (patch.notifyReview !== undefined) state.notifyReview = !!patch.notifyReview;
  if (patch.notifyGoal !== undefined) state.notifyGoal = !!patch.notifyGoal;
  if (patch.notifyStreak !== undefined) state.notifyStreak = !!patch.notifyStreak;
  if (patch.lastReminderDate !== undefined) {
    state.lastReminderDate = typeof patch.lastReminderDate === 'string' ? patch.lastReminderDate : null;
  }
  return state;
}

/** Завершение урока: 10 XP + 2 XP за каждое задание без ошибок (повтор — вдвое меньше). */
export function applyLessonResult(prev: Progress, input: LessonResultInput, now: Date = new Date()): ResultSummary {
  const today = dateKey(now);
  const state = cloneProgress(prev);
  normalizeStreak(state, today);
  touchActivity(state, today);

  const key = `${input.moduleId}:${input.lessonIndex}`;
  const firstCompletion = !state.completedLessons[key];
  const base = firstCompletion ? 10 : 5;
  const perCorrect = firstCompletion ? 2 : 1;
  const xpGained = base + perCorrect * Math.max(0, input.correct);

  const day = ensureDay(state, today);
  state.xp += xpGained;
  day.xp += xpGained;

  if (firstCompletion) {
    state.completedLessons[key] = true;
    day.lessons += 1;
    if (input.mistakes === 0 && input.total > 0) state.perfectLessons += 1;
  }

  for (const game of input.games ?? []) {
    if (!game.gameId) continue;
    state.gamesPlayed += 1;
    day.games += 1;
    const score = Math.max(0, Math.round(game.score));
    state.gameBest[game.gameId] = Math.max(state.gameBest[game.gameId] ?? 0, score);
  }

  const learned = applyAnswers(state, input.answers, today);
  day.words += learned;
  const unlocked = evaluateAchievements(state, today);
  return { state, xpGained, unlocked, firstCompletion };
}

/** Завершение тренировки повторения: 5 XP + 2 XP за правильные ответы. */
export function applyReviewResult(prev: Progress, input: ReviewResultInput, now: Date = new Date()): ResultSummary {
  const today = dateKey(now);
  const state = cloneProgress(prev);
  normalizeStreak(state, today);
  touchActivity(state, today);

  const xpGained = 5 + 2 * Math.max(0, input.correct);
  const day = ensureDay(state, today);
  state.xp += xpGained;
  day.xp += xpGained;

  const learned = applyAnswers(state, input.answers, today);
  day.words += learned;
  const unlocked = evaluateAchievements(state, today);
  return { state, xpGained, unlocked, firstCompletion: false };
}

/** Завершение игры: начисление XP, рекорда и обновление SRS по ответам. */
export function applyGameResult(prev: Progress, input: GameResultInput, now: Date = new Date()): ResultSummary {
  const today = dateKey(now);
  const state = cloneProgress(prev);
  normalizeStreak(state, today);
  touchActivity(state, today);

  const xpGained = Math.max(0, Math.round(input.xp));
  const day = ensureDay(state, today);
  state.xp += xpGained;
  day.xp += xpGained;
  state.gamesPlayed += 1;
  day.games += 1;
  state.gameBest[input.gameId] = Math.max(state.gameBest[input.gameId] ?? 0, Math.round(input.score));

  const learned = applyAnswers(state, input.answers, today);
  day.words += learned;
  const unlocked = evaluateAchievements(state, today);
  return { state, xpGained, unlocked, firstCompletion: false };
}
