import { describe, expect, it } from 'vitest';
import { WORDS } from '../data';
import { ACHIEVEMENTS } from '../data/achievements';
import { lessonCount } from './lessons';
import { MODULE_STAGES } from './stages';
import {
  DEFAULT_DAILY_GOAL,
  MAX_VOICE_RATE,
  MIN_VOICE_RATE,
  PROGRESS_VERSION,
  STORAGE_KEY,
  applyGameResult,
  applyLessonResult,
  applyReviewResult,
  cloneProgress,
  completeIntro,
  completeOnboarding,
  completeTour,
  currentStreak,
  defaultProgress,
  levelForXp,
  levelInfo,
  loadProgress,
  moduleProgress,
  saveProgress,
  snapshot,
  todayXp,
  updateSettings,
  xpForLevel,
  type Progress,
  type StorageLike,
} from './progress';

const day = (y: number, m: number, d: number) => new Date(y, m - 1, d, 12, 0, 0);

function memoryStorage(initial?: string): StorageLike & { data: Record<string, string> } {
  const data: Record<string, string> = {};
  if (initial !== undefined) data[STORAGE_KEY] = initial;
  return {
    data,
    getItem: (key) => (key in data ? data[key] : null),
    setItem: (key, value) => {
      data[key] = value;
    },
  };
}

function onboarded(): Progress {
  return completeOnboarding(defaultProgress(), { name: 'Айше', script: 'lat', dailyGoalXp: 40 });
}

describe('progress: профиль и настройки', () => {
  it('defaultProgress создаёт чистый профиль', () => {
    const p = defaultProgress();
    expect(p.version).toBe(PROGRESS_VERSION);
    expect(p.onboarded).toBe(false);
    expect(p.introDone).toBe(false);
    expect(p.tourDone).toBe(false);
    expect(p.script).toBe('lat');
    expect(p.theme).toBe('light');
    expect(p.sound).toBe(true);
    expect(p.voiceRate).toBe(1);
    expect(p.dailyGoalXp).toBe(DEFAULT_DAILY_GOAL);
    expect(p.xp).toBe(0);
    expect(p.streak).toBe(0);
    expect(p.lastActiveDate).toBeNull();
    expect(p.days).toEqual({});
    expect(p.completedLessons).toEqual({});
    expect(p.srs).toEqual({});
    expect(p.achievements).toEqual({});
  });

  it('cloneProgress не делит вложенные объекты с оригиналом', () => {
    const p = defaultProgress();
    p.days['2026-12-16'] = { xp: 10, lessons: 1, games: 0, words: 0 };
    const copy = cloneProgress(p);
    copy.days['2026-12-16'].xp = 99;
    copy.xp = 50;
    expect(p.days['2026-12-16'].xp).toBe(10);
    expect(p.xp).toBe(0);
  });

  it('completeOnboarding обрезает имя и выставляет цель', () => {
    const p = completeOnboarding(defaultProgress(), {
      name: '  Айше   ',
      script: 'cyr',
      dailyGoalXp: 70,
    });
    expect(p.onboarded).toBe(true);
    expect(p.introDone).toBe(false);
    expect(p.tourDone).toBe(false);
    expect(p.name).toBe('Айше');
    expect(p.script).toBe('cyr');
    expect(p.dailyGoalXp).toBe(70);

    const bad = completeOnboarding(defaultProgress(), { name: 'x'.repeat(50), script: 'lat', dailyGoalXp: 0 });
    expect(bad.name).toHaveLength(30);
    expect(bad.dailyGoalXp).toBe(DEFAULT_DAILY_GOAL);
  });

  it('completeIntro и completeTour завершают первый вход и руководство', () => {
    const base = onboarded();
    const intro = completeIntro(base);
    expect(intro.introDone).toBe(true);
    expect(intro.tourDone).toBe(false);
    expect(base.introDone).toBe(false);

    const tour = completeTour(intro);
    expect(tour.introDone).toBe(true);
    expect(tour.tourDone).toBe(true);

    // Завершение руководства сразу проходит и стартовый экран.
    const direct = completeTour(base);
    expect(direct.introDone).toBe(true);
    expect(direct.tourDone).toBe(true);

    // Повторный вызов ничего не ломает.
    expect(completeIntro(intro).introDone).toBe(true);
    expect(completeTour(tour).tourDone).toBe(true);
  });

  it('loadProgress не показывает первый вход повторно старому прогрессу', () => {
    const legacy = memoryStorage(JSON.stringify({ version: PROGRESS_VERSION, onboarded: true, xp: 50 }));
    const loaded = loadProgress(legacy);
    expect(loaded.introDone).toBe(true);
    expect(loaded.tourDone).toBe(true);
    expect(loaded.xp).toBe(50);

    const fresh = loadProgress(memoryStorage(JSON.stringify({ version: PROGRESS_VERSION, onboarded: false })));
    expect(fresh.introDone).toBe(false);
    expect(fresh.tourDone).toBe(false);

    const explicit = loadProgress(
      memoryStorage(JSON.stringify({ version: PROGRESS_VERSION, onboarded: true, introDone: false, tourDone: false })),
    );
    expect(explicit.introDone).toBe(false);
    expect(explicit.tourDone).toBe(false);

    const garbage = loadProgress(
      memoryStorage(JSON.stringify({ version: PROGRESS_VERSION, onboarded: true, introDone: 'yes', tourDone: 1 })),
    );
    expect(garbage.introDone).toBe(true);
    expect(garbage.tourDone).toBe(true);
  });

  it('updateSettings меняет поля и ограничивает скорость речи', () => {
    const base = onboarded();
    const updated = updateSettings(base, {
      name: '  Рустем ',
      script: 'cyr',
      sound: false,
      voiceRate: 5,
      dailyGoalXp: 20,
    });
    expect(updated.name).toBe('Рустем');
    expect(updated.script).toBe('cyr');
    expect(updated.sound).toBe(false);
    expect(updated.voiceRate).toBe(MAX_VOICE_RATE);
    expect(updated.dailyGoalXp).toBe(20);
    expect(base.name).toBe('Айше');

    expect(updateSettings(base, { voiceRate: 0.01 }).voiceRate).toBe(MIN_VOICE_RATE);
    expect(updateSettings(base, { voiceRate: Number.NaN }).voiceRate).toBe(1);
    expect(updateSettings(base, { dailyGoalXp: 0 }).dailyGoalXp).toBe(40);
    expect(updateSettings(base, { voiceRate: 0.777 }).voiceRate).toBe(0.78);
  });

  it('updateSettings переключает светлую и тёмную тему', () => {
    const base = onboarded();
    const dark = updateSettings(base, { theme: 'dark' });
    expect(dark.theme).toBe('dark');
    expect(base.theme).toBe('light');
    expect(updateSettings(dark, { theme: 'light' }).theme).toBe('light');
    expect(updateSettings(base, { theme: 'neon' as never }).theme).toBe('light');
  });

  it('хранит фотографию профиля только как data URL изображения в пределах лимита', () => {
    const base = onboarded();
    const photo = 'data:image/jpeg;base64,AAAA';
    expect(updateSettings(base, { avatar: photo }).avatar).toBe(photo);
    expect(updateSettings(base, { avatar: 'https://example.com/a.jpg' }).avatar).toBe('');
    expect(updateSettings(base, { avatar: 'javascript:alert(1)' }).avatar).toBe('');
    expect(updateSettings(base, { avatar: `data:image/png;base64,${'a'.repeat(400_001)}` }).avatar).toBe('');
    expect(updateSettings(base, { avatar: photo }).avatar).toBe(photo);
    expect(updateSettings(base, { avatar: '' }).avatar).toBe('');
  });

  it('настраивает уведомления и ограничивает время напоминания', () => {
    const base = onboarded();
    expect(base.notifications).toBe(false);
    expect(base.notifyTime).toBe('19:00');
    expect(base.notifyReview).toBe(true);
    expect(base.notifyGoal).toBe(true);
    expect(base.notifyStreak).toBe(true);
    expect(base.lastReminderDate).toBeNull();

    const on = updateSettings(base, {
      notifications: true,
      notifyTime: '08:30',
      notifyReview: false,
      notifyGoal: false,
      notifyStreak: false,
    });
    expect(on.notifications).toBe(true);
    expect(on.notifyTime).toBe('08:30');
    expect(on.notifyReview).toBe(false);
    expect(on.notifyGoal).toBe(false);
    expect(on.notifyStreak).toBe(false);

    expect(updateSettings(base, { notifyTime: '25:99' }).notifyTime).toBe('19:00');
    expect(updateSettings(base, { notifyTime: '7:5' }).notifyTime).toBe('19:00');
    expect(updateSettings(base, { notifyTime: '' }).notifyTime).toBe('19:00');

    const reminded = updateSettings(base, { lastReminderDate: '2026-12-17' });
    expect(reminded.lastReminderDate).toBe('2026-12-17');
    expect(updateSettings(reminded, { lastReminderDate: null }).lastReminderDate).toBeNull();
  });
});

describe('progress: сохранение и загрузка', () => {
  it('loadProgress возвращает чистый профиль при отсутствии данных и на мусоре', () => {
    expect(loadProgress(null).xp).toBe(0);
    expect(loadProgress(memoryStorage()).xp).toBe(0);
    expect(loadProgress(memoryStorage('{не json')).xp).toBe(0);
    expect(loadProgress(memoryStorage('null')).xp).toBe(0);
    expect(loadProgress(memoryStorage('[]')).xp).toBe(0);
    expect(loadProgress(memoryStorage(JSON.stringify({ version: 999, xp: 1000 }))).xp).toBe(0);
  });

  it('saveProgress и loadProgress сохраняют состояние', () => {
    const storage = memoryStorage();
    const state = applyLessonResult(onboarded(), {
      moduleId: 'selam',
      lessonIndex: 0,
      correct: 5,
      total: 6,
      mistakes: 1,
      answers: [{ wordId: 'selam', correct: true }],
    }, day(2026, 12, 16)).state;
    saveProgress(state, storage);
    const loaded = loadProgress(storage);
    expect(loaded.xp).toBe(state.xp);
    expect(loaded.streak).toBe(1);
    expect(loaded.completedLessons).toEqual({ 'selam:0': true });
    expect(loaded.srs.selam.correct).toBe(1);
  });

  it('loadProgress чистит некорректные поля и ограничивает скорость', () => {
    const raw = JSON.stringify({
      version: PROGRESS_VERSION,
      onboarded: 'yes',
      name: 42,
      script: 'klingon',
      sound: 'no',
      voiceRate: 99,
      dailyGoalXp: -5,
      xp: -100,
      streak: 'много',
      bestStreak: 4,
      lastActiveDate: 123,
      days: [],
      completedLessons: 'x',
      srs: null,
      totalAnswers: 7,
      correctAnswers: '8',
      perfectLessons: Number.NaN,
      gamesPlayed: null,
      gameBest: [],
      grammarRead: 5,
      achievements: {},
    });
    const p = loadProgress(memoryStorage(raw));
    expect(p.onboarded).toBe(false);
    expect(p.name).toBe('');
    expect(p.script).toBe('lat');
    expect(p.theme).toBe('light');
    expect(p.sound).toBe(true);
    expect(p.voiceRate).toBe(MAX_VOICE_RATE);
    expect(p.dailyGoalXp).toBe(DEFAULT_DAILY_GOAL);
    expect(p.xp).toBe(0);
    expect(p.streak).toBe(0);
    expect(p.bestStreak).toBe(4);
    expect(p.lastActiveDate).toBeNull();
    expect(p.days).toEqual({});
    expect(p.completedLessons).toEqual({});
    expect(p.srs).toEqual({});
    expect(p.totalAnswers).toBe(7);
    expect(p.correctAnswers).toBe(0);
    expect(p.perfectLessons).toBe(0);
    expect(p.gamesPlayed).toBe(0);
    expect(p.gameBest).toEqual({});
    expect(p.grammarRead).toEqual({});
  });

  it('loadProgress обрезает слишком длинное имя', () => {
    const raw = JSON.stringify({ version: PROGRESS_VERSION, name: 'я'.repeat(100), voiceRate: 0.1 });
    const p = loadProgress(memoryStorage(raw));
    expect(p.name).toHaveLength(30);
    expect(p.voiceRate).toBe(MIN_VOICE_RATE);
    expect(p.theme).toBe('light');
  });

  it('loadProgress читает тему и поддерживает старые снимки без неё', () => {
    const old = JSON.stringify({ version: PROGRESS_VERSION, xp: 30 });
    expect(loadProgress(memoryStorage(old)).theme).toBe('light');
    const dark = JSON.stringify({ version: PROGRESS_VERSION, xp: 30, theme: 'dark' });
    expect(loadProgress(memoryStorage(dark)).theme).toBe('dark');
    const storage = memoryStorage();
    saveProgress(updateSettings(defaultProgress(), { theme: 'dark' }), storage);
    expect(loadProgress(storage).theme).toBe('dark');
  });
});

describe('progress: уровни и снимок', () => {
  it('xpForLevel растёт квадратично', () => {
    expect(xpForLevel(1)).toBe(0);
    expect(xpForLevel(2)).toBe(100);
    expect(xpForLevel(3)).toBe(300);
    expect(xpForLevel(4)).toBe(600);
  });

  it('levelForXp определяет уровень на границах', () => {
    expect(levelForXp(0)).toBe(1);
    expect(levelForXp(99)).toBe(1);
    expect(levelForXp(100)).toBe(2);
    expect(levelForXp(299)).toBe(2);
    expect(levelForXp(300)).toBe(3);
    expect(levelForXp(599)).toBe(3);
    expect(levelForXp(600)).toBe(4);
    expect(levelForXp(5000)).toBe(10);
    expect(levelForXp(5500)).toBe(11);
  });

  it('levelInfo считает прогресс до следующего уровня', () => {
    expect(levelInfo(0)).toMatchObject({ level: 1, current: 0, next: 100, progress: 0, toNext: 100 });
    expect(levelInfo(50)).toMatchObject({ level: 1, progress: 0.5, toNext: 50 });
    expect(levelInfo(150)).toMatchObject({ level: 2, current: 100, next: 300, progress: 0.25, toNext: 150 });
    expect(levelInfo(300)).toMatchObject({ level: 3, progress: 0, toNext: 300 });
  });

  it('snapshot собирает статистику для достижений', () => {
    const s = defaultProgress();
    s.completedLessons = { 'selam:0': true, 'selam:1': true };
    s.perfectLessons = 1;
    s.streak = 4;
    s.xp = 120;
    s.gamesPlayed = 3;
    s.gameBest = { quiz: 7 };
    s.correctAnswers = 25;
    s.srs = {
      a: { box: 1, due: '2026-12-16', seen: 1, correct: 1, wrong: 0 },
      b: { box: 2, due: '2026-12-18', seen: 2, correct: 2, wrong: 0 },
      c: { box: 5, due: '2026-12-30', seen: 6, correct: 5, wrong: 1 },
    };
    expect(snapshot(s)).toEqual({
      lessonsCompleted: 2,
      perfectLessons: 1,
      streak: 4,
      xp: 120,
      wordsLearned: 2,
      wordsSeen: 3,
      gamesPlayed: 3,
      gameBest: { quiz: 7 },
      correctAnswers: 25,
      stageLessons: {
        start: 2,
        everyday: 0,
        around: 0,
        world: 0,
        study: 0,
        discover: 0,
        horizons: 0,
      },
      maxModuleGames: 0,
    });
  });

  it('snapshot учитывает уроки этапов и максимум игр одного модуля', () => {
    const s = defaultProgress();
    s.completedLessons = {
      'selam:0': true,
      'tanisuv:0': true,
      'sayilar:0': true,
      'oquv:0': true,
      'tatil:0': true,
    };
    s.moduleGames = {
      selam: { flashcards: true, pairs: true, quiz: true },
      oquv: { memory: true, scramble: true },
    };
    const snap = snapshot(s);
    expect(snap.stageLessons).toEqual({
      start: 2,
      everyday: 1,
      around: 0,
      world: 0,
      study: 1,
      discover: 0,
      horizons: 1,
    });
    expect(snap.maxModuleGames).toBe(3);
  });
});

describe('progress: уроки', () => {
  it('первое прохождение даёт 10 XP + 2 за каждое задание без ошибок', () => {
    const base = onboarded();
    const res = applyLessonResult(base, {
      moduleId: 'selam',
      lessonIndex: 0,
      correct: 6,
      total: 8,
      mistakes: 2,
      answers: [
        { wordId: 'selam', correct: true },
        { wordId: 'sagol', correct: false },
        { wordId: 'sagol', correct: true },
      ],
    }, day(2026, 12, 16));
    expect(res.xpGained).toBe(22);
    expect(res.firstCompletion).toBe(true);
    expect(res.state.xp).toBe(22);
    expect(res.state.days['2026-12-16']).toEqual({ xp: 22, lessons: 1, games: 0, words: 0 });
    expect(res.state.completedLessons).toEqual({ 'selam:0': true });
    expect(res.state.perfectLessons).toBe(0);
    expect(res.state.streak).toBe(1);
    expect(res.state.bestStreak).toBe(1);
    expect(res.state.lastActiveDate).toBe('2026-12-16');
    expect(res.state.totalAnswers).toBe(3);
    expect(res.state.correctAnswers).toBe(2);
    expect(res.state.srs.selam).toEqual({ box: 1, due: '2026-12-17', seen: 1, correct: 1, wrong: 0 });
    expect(res.state.srs.sagol).toEqual({ box: 1, due: '2026-12-17', seen: 2, correct: 1, wrong: 1 });
    // Исходное состояние не мутировано.
    expect(base.xp).toBe(0);
    expect(base.srs).toEqual({});
    // Достижения: первый урок, но не «без ошибок».
    expect(res.unlocked.map((a) => a.id)).toEqual(['first-lesson']);
    expect(res.state.achievements['first-lesson']).toBe('2026-12-16');
  });

  it('урок без ошибок увеличивает perfectLessons только при первом прохождении', () => {
    const first = applyLessonResult(onboarded(), {
      moduleId: 'selam',
      lessonIndex: 0,
      correct: 6,
      total: 6,
      mistakes: 0,
      answers: [],
    }, day(2026, 12, 16));
    expect(first.state.perfectLessons).toBe(1);
    expect(first.unlocked.map((a) => a.id)).toContain('perfect');
    expect(first.unlocked.map((a) => a.id)).toContain('first-lesson');

    const repeat = applyLessonResult(first.state, {
      moduleId: 'selam',
      lessonIndex: 0,
      correct: 6,
      total: 6,
      mistakes: 0,
      answers: [],
    }, day(2026, 12, 16));
    expect(repeat.firstCompletion).toBe(false);
    expect(repeat.xpGained).toBe(5 + 6); // 5 + 1×correct
    expect(repeat.state.perfectLessons).toBe(1);
    expect(repeat.state.days['2026-12-16'].lessons).toBe(1);
    expect(repeat.unlocked).toEqual([]);
  });

  it('повторное прохождение с ошибками не считается идеальным и даёт меньше XP', () => {
    const first = applyLessonResult(onboarded(), {
      moduleId: 'selam',
      lessonIndex: 1,
      correct: 4,
      total: 6,
      mistakes: 2,
      answers: [],
    }, day(2026, 12, 16));
    expect(first.xpGained).toBe(18);
    const repeat = applyLessonResult(first.state, {
      moduleId: 'selam',
      lessonIndex: 1,
      correct: 6,
      total: 6,
      mistakes: 0,
      answers: [],
    }, day(2026, 12, 17));
    expect(repeat.xpGained).toBe(11);
    expect(repeat.state.perfectLessons).toBe(0);
    expect(repeat.state.streak).toBe(2);
    expect(repeat.state.bestStreak).toBe(2);
    expect(repeat.state.xp).toBe(29);
    expect(repeat.state.days['2026-12-17'].xp).toBe(11);
  });

  it('слово становится выученным при переходе в коробку 2 и учитывается в day.words один раз', () => {
    const base = onboarded();
    const r1 = applyLessonResult(base, {
      moduleId: 'selam',
      lessonIndex: 0,
      correct: 2,
      total: 2,
      mistakes: 0,
      answers: [
        { wordId: 'selam', correct: true },
        { wordId: 'selam', correct: true },
      ],
    }, day(2026, 12, 16));
    expect(r1.state.srs.selam.box).toBe(2);
    expect(r1.state.days['2026-12-16'].words).toBe(1);
    expect(r1.unlocked.map((a) => a.id)).not.toContain('words-25'); // 1 слово < 25
  });

  it('мини-игра внутри урока обновляет рекорд и счётчик игр, не добавляя XP сверх урока', () => {
    const base = onboarded();
    const res = applyLessonResult(
      base,
      {
        moduleId: 'selam',
        lessonIndex: 0,
        correct: 4,
        total: 6,
        mistakes: 2,
        answers: [],
        games: [
          { gameId: 'pairs', score: 6 },
          { gameId: 'quiz', score: 3 },
        ],
      },
      day(2026, 12, 16),
    );
    expect(res.xpGained).toBe(10 + 2 * 4);
    expect(res.state.gamesPlayed).toBe(2);
    expect(res.state.days['2026-12-16'].games).toBe(2);
    expect(res.state.gameBest.pairs).toBe(6);
    expect(res.state.gameBest.quiz).toBe(3);
    expect(res.state.perfectLessons).toBe(0);
    expect(res.unlocked.map((a) => a.id)).toContain('first-game');
    // Повтор с худшим результатом не снижает рекорд.
    const worse = applyLessonResult(
      res.state,
      {
        moduleId: 'selam',
        lessonIndex: 0,
        correct: 4,
        total: 6,
        mistakes: 2,
        answers: [],
        games: [{ gameId: 'pairs', score: 2 }],
      },
      day(2026, 12, 16),
    );
    expect(worse.state.gameBest.pairs).toBe(6);
    expect(worse.state.gamesPlayed).toBe(3);
  });
});

describe('progress: серия дней', () => {
  it('серия растёт в последовательные дни и сгорает после пропуска', () => {
    const d1 = applyLessonResult(onboarded(), { moduleId: 'selam', lessonIndex: 0, correct: 1, total: 1, mistakes: 0, answers: [] }, day(2026, 12, 10));
    expect(d1.state.streak).toBe(1);
    const d2 = applyLessonResult(d1.state, { moduleId: 'selam', lessonIndex: 1, correct: 1, total: 1, mistakes: 0, answers: [] }, day(2026, 12, 11));
    expect(d2.state.streak).toBe(2);
    // В тот же день серия не растёт.
    const d2same = applyLessonResult(d2.state, { moduleId: 'selam', lessonIndex: 2, correct: 1, total: 1, mistakes: 0, answers: [] }, day(2026, 12, 11));
    expect(d2same.state.streak).toBe(2);
    // Пропуск 12 декабря → 13 декабря серия начинается заново.
    const d3 = applyLessonResult(d2same.state, { moduleId: 'selam', lessonIndex: 3, correct: 1, total: 1, mistakes: 0, answers: [] }, day(2026, 12, 13));
    expect(d3.state.streak).toBe(1);
    expect(d3.state.bestStreak).toBe(2);
  });

  it('currentStreak показывает актуальную серию для отображения', () => {
    const s = defaultProgress();
    s.streak = 5;
    s.lastActiveDate = '2026-12-16';
    expect(currentStreak(s, '2026-12-16')).toBe(5);
    expect(currentStreak(s, '2026-12-17')).toBe(5);
    expect(currentStreak(s, '2026-12-18')).toBe(0);
    expect(currentStreak(defaultProgress(), '2026-12-16')).toBe(0);
  });

  it('todayXp возвращает XP за день или 0', () => {
    const s = defaultProgress();
    s.days['2026-12-16'] = { xp: 34, lessons: 1, games: 1, words: 2 };
    expect(todayXp(s, '2026-12-16')).toBe(34);
    expect(todayXp(s, '2026-12-15')).toBe(0);
  });
});

describe('progress: повторение и игры', () => {
  it('повторение даёт 5 XP + 2 за правильный ответ и не меняет счётчик уроков', () => {
    const base = onboarded();
    const res = applyReviewResult(base, {
      correct: 3,
      total: 5,
      mistakes: 2,
      answers: [
        { wordId: 'selam', correct: true },
        { wordId: 'ev', correct: false },
      ],
    }, day(2026, 12, 16));
    expect(res.xpGained).toBe(11);
    expect(res.firstCompletion).toBe(false);
    expect(res.state.xp).toBe(11);
    expect(res.state.days['2026-12-16']).toEqual({ xp: 11, lessons: 0, games: 0, words: 0 });
    expect(res.state.completedLessons).toEqual({});
    expect(res.state.perfectLessons).toBe(0);
    expect(res.state.streak).toBe(1);
    expect(res.state.srs.selam.box).toBe(1);
    expect(res.state.srs.ev).toEqual({ box: 0, due: '2026-12-16', seen: 1, correct: 0, wrong: 1 });
  });

  it('игра начисляет XP, обновляет рекорд и счётчик игр', () => {
    const base = onboarded();
    const g1 = applyGameResult(base, {
      gameId: 'quiz',
      xp: 8,
      score: 3,
      answers: [
        { wordId: 'selam', correct: true },
        { wordId: 'ev', correct: true },
      ],
    }, day(2026, 12, 16));
    expect(g1.xpGained).toBe(8);
    expect(g1.state.xp).toBe(8);
    expect(g1.state.gamesPlayed).toBe(1);
    expect(g1.state.days['2026-12-16']).toEqual({ xp: 8, lessons: 0, games: 1, words: 0 });
    expect(g1.state.gameBest).toEqual({ quiz: 3 });
    expect(g1.state.srs.selam.box).toBe(1);
    expect(g1.unlocked.map((a) => a.id)).toEqual(['first-game']);

    const g2 = applyGameResult(g1.state, { gameId: 'quiz', xp: 6, score: 3, answers: [] }, day(2026, 12, 16));
    expect(g2.state.gameBest.quiz).toBe(3);
    expect(g2.state.gamesPlayed).toBe(2);
    expect(g2.state.xp).toBe(14);
    expect(g2.unlocked).toEqual([]);

    const g3 = applyGameResult(g2.state, { gameId: 'quiz', xp: 20, score: 10, answers: [] }, day(2026, 12, 16));
    expect(g3.state.gameBest.quiz).toBe(10);
    expect(g3.unlocked.map((a) => a.id)).toContain('quiz-master');
  });

  it('отрицательный XP игры обнуляется, дробный — округляется', () => {
    const g = applyGameResult(onboarded(), { gameId: 'pairs', xp: -5, score: 2.4, answers: [] }, day(2026, 12, 16));
    expect(g.xpGained).toBe(0);
    expect(g.state.gameBest.pairs).toBe(2);

    const g2 = applyGameResult(onboarded(), { gameId: 'truefalse', xp: 12.6, score: 5.5, answers: [] }, day(2026, 12, 16));
    expect(g2.xpGained).toBe(13);
    expect(g2.state.xp).toBe(13);
    expect(g2.state.gameBest.truefalse).toBe(6);
  });

  it('все достижения имеют уникальные id и согласованы с целями', () => {
    const ids = ACHIEVEMENTS.map((a) => a.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ACHIEVEMENTS).toHaveLength(38);
    for (const a of ACHIEVEMENTS) {
      expect(a.target).toBeGreaterThan(0);
      expect(a.title.length).toBeGreaterThan(0);
      expect(a.description.length).toBeGreaterThan(0);
      expect(typeof a.value(snapshot(defaultProgress()))).toBe('number');
    }
  });

  it('этапные достижения и «все игры модуля» открываются по снимку', () => {
    const s = defaultProgress();
    const start = MODULE_STAGES.find((stage) => stage.id === 'start')!;
    for (const moduleId of start.moduleIds) {
      for (let i = 0; i < lessonCount(moduleId); i++) s.completedLessons[`${moduleId}:${i}`] = true;
    }
    s.moduleGames = { selam: { flashcards: true, pairs: true, quiz: true, truefalse: true } };
    const res = applyLessonResult(s, {
      moduleId: 'selam',
      lessonIndex: 0,
      correct: 6,
      total: 6,
      mistakes: 0,
      answers: [],
      games: [
        { gameId: 'scramble', score: 5 },
        { gameId: 'memory', score: 5 },
      ],
    }, day(2026, 12, 16));
    expect(res.state.moduleGames.selam).toEqual({
      flashcards: true,
      pairs: true,
      quiz: true,
      truefalse: true,
      scramble: true,
      memory: true,
    });
    expect(snapshot(res.state).maxModuleGames).toBe(6);
    expect(snapshot(res.state).stageLessons.start).toBe(29);
    expect(res.unlocked.map((a) => a.id)).toContain('stage-start');
    expect(res.unlocked.map((a) => a.id)).toContain('module-all-games');
  });

  it('moduleProgress показывает точность, уроки, выученные слова и слабые темы', () => {
    const s = defaultProgress();
    s.completedLessons = { 'selam:0': true, 'selam:1': true, 'ev:0': true };
    s.srs = {
      selam: { box: 3, due: '2026-12-30', seen: 4, correct: 4, wrong: 0 },
      meraba: { box: 2, due: '2026-12-20', seen: 3, correct: 3, wrong: 0 },
      ev: { box: 1, due: '2026-12-16', seen: 1, correct: 0, wrong: 1 },
    };
    s.moduleStats = {
      selam: { correct: 4, total: 9, lessons: 2 },
      ev: { correct: 8, total: 10, lessons: 1 },
      ash: { correct: 1, total: 10, lessons: 1 },
    };
    const rows = moduleProgress(s);
    expect(rows).toHaveLength(28);
    const selam = rows.find((r) => r.moduleId === 'selam')!;
    expect(selam).toMatchObject({
      correct: 4,
      total: 9,
      accuracy: 44,
      lessons: 2,
      wordsLearned: 2,
      weak: true,
    });
    expect(selam.lessonsTotal).toBe(lessonCount('selam'));
    expect(selam.wordsTotal).toBe(WORDS.filter((w) => w.moduleId === 'selam').length);
    const ev = rows.find((r) => r.moduleId === 'ev')!;
    expect(ev).toMatchObject({ accuracy: 80, weak: false, wordsLearned: 0, wordsTotal: WORDS.filter((w) => w.moduleId === 'ev').length });
    const fresh = rows.find((r) => r.moduleId === 'renkler')!;
    expect(fresh).toMatchObject({ accuracy: null, total: 0, weak: false, wordsLearned: 0 });
  });

  it('урок и повторение обновляют историю модуля, а repeat-урок не увеличивает счётчик уроков', () => {
    const base = onboarded();
    const first = applyLessonResult(base, {
      moduleId: 'selam',
      lessonIndex: 0,
      correct: 5,
      total: 8,
      mistakes: 3,
      answers: [{ wordId: 'selam', correct: true }],
    }, day(2026, 12, 16));
    expect(first.state.moduleStats.selam).toEqual({ correct: 5, total: 8, lessons: 1 });
    const repeat = applyLessonResult(first.state, {
      moduleId: 'selam',
      lessonIndex: 0,
      correct: 8,
      total: 8,
      mistakes: 0,
      answers: [],
    }, day(2026, 12, 16));
    expect(repeat.state.moduleStats.selam).toEqual({ correct: 13, total: 16, lessons: 2 });

    const review = applyReviewResult(repeat.state, {
      correct: 1,
      total: 2,
      mistakes: 1,
      answers: [
        { wordId: 'ev', correct: true },
        { wordId: 'qave', correct: false },
      ],
    }, day(2026, 12, 16));
    expect(review.state.moduleStats.ev).toEqual({ correct: 1, total: 1, lessons: 0 });
    expect(review.state.moduleStats.ash).toEqual({ correct: 0, total: 1, lessons: 0 });
  });
});
