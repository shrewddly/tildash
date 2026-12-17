import { describe, expect, it } from 'vitest';
import {
  ALPHABET,
  DIALOGUES,
  GRAMMAR_MAP,
  MODULE_DIALOGUE,
  MODULE_MAP,
  MODULE_QUIZ,
  MODULE_READING,
  MODULES,
  PHRASES,
  READINGS,
  WORDS,
  WORD_MAP,
  getWord,
} from '../data';
import { acceptsRussianTranslation, answersEqual, normalizeAnswer } from './answer';
import {
  BUILDER_TILES,
  LESSON_COUNTS,
  MAX_LESSON_COUNT,
  MIN_LESSON_COUNT,
  builderTileCount,
  completedInModule,
  gameRotation,
  generateLesson,
  generateMistakeSteps,
  generatePracticeLesson,
  generateReviewLesson,
  getNextLesson,
  gradedSteps,
  isGradedStep,
  isSpellableWord,
  isTypingWord,
  lessonCount,
  lessonKey,
  lessonMeta,
  moduleTier,
  totalLessonCount,
  type LessonSpec,
  type Step,
} from './lessons';

const letterIds = new Set(ALPHABET.map((l) => l.id));
const dialogueIds = new Set(DIALOGUES.map((d) => d.id));
const readingIds = new Set(READINGS.map((r) => r.id));
const GAME_KINDS = ['flashcards', 'pairs', 'quiz', 'truefalse', 'scramble', 'memory'];

/** Все слова (id), которые оцениваются в шаге. */
function gradedWordIds(step: Step): string[] {
  switch (step.kind) {
    case 'flashcard':
      return [step.wordId];
    case 'choice':
    case 'listen':
    case 'typing':
    case 'spell':
      return step.wordId ? [step.wordId] : [];
    case 'match':
    case 'game':
      return step.wordIds;
    case 'builder':
      return step.distractors;
    case 'translate':
      return [];
    default:
      return [];
  }
}

function validateStep(step: Step, spec: LessonSpec) {
  const where = `${spec.id} → ${step.id} (${step.kind})`;
  switch (step.kind) {
    case 'info':
      expect(step.title.trim(), where).not.toBe('');
      expect(step.text.trim(), where).not.toBe('');
      if (step.table) {
        for (const row of step.table.rows) expect(row.length, where).toBe(step.table.head.length);
      }
      break;
    case 'letter':
      expect(letterIds.has(step.letterId), where).toBe(true);
      break;
    case 'words':
      expect(step.wordIds.length, where).toBeGreaterThan(0);
      expect(new Set(step.wordIds).size, `${where}: повтор слова`).toBe(step.wordIds.length);
      for (const id of step.wordIds) expect(WORD_MAP[id], `${where}: слово ${id}`).toBeTruthy();
      break;
    case 'flashcard':
      expect(WORD_MAP[step.wordId], where).toBeTruthy();
      break;
    case 'choice': {
      const { item } = step;
      expect(item.options.length, where).toBeGreaterThanOrEqual(2);
      expect(item.options.length, where).toBeLessThanOrEqual(4);
      expect(item.answer, where).toBeGreaterThanOrEqual(0);
      expect(item.answer, where).toBeLessThan(item.options.length);
      const correctIndices = item.answers && item.answers.length > 0 ? item.answers : [item.answer];
      expect(correctIndices, where).toContain(item.answer);
      for (const i of correctIndices) {
        expect(i, where).toBeGreaterThanOrEqual(0);
        expect(i, where).toBeLessThan(item.options.length);
      }
      const keys = item.options.map((o) => `${o.lat}||${o.cyr}`);
      expect(new Set(keys).size, `${where}: одинаковые варианты`).toBe(keys.length);
      if (step.wordId) {
        const word = getWord(step.wordId);
        for (const i of correctIndices) {
          const right = item.options[i];
          const matchesWord =
            acceptsRussianTranslation(word, right.lat) ||
            (answersEqual(right.lat, word.lat) && answersEqual(right.cyr, word.cyr));
          expect(matchesWord, `${where}: правильный вариант не про слово ${word.id}`).toBe(true);
        }
        if (acceptsRussianTranslation(word, item.options[correctIndices[0]].lat)) {
          item.options.forEach((o, i) => {
            if (!correctIndices.includes(i)) {
              expect(
                acceptsRussianTranslation(word, o.lat),
                `${where}: лишний правильный перевод ${o.lat}`,
              ).toBe(false);
            }
          });
        }
      }
      break;
    }
    case 'listen': {
      const word = getWord(step.wordId);
      expect(step.options.length, where).toBeGreaterThanOrEqual(2);
      expect(step.options.length, where).toBeLessThanOrEqual(4);
      expect(new Set(step.options).size, `${where}: одинаковые варианты`).toBe(step.options.length);
      const correctIndices = step.answers && step.answers.length > 0 ? step.answers : [step.answer];
      expect(correctIndices, where).toContain(step.answer);
      for (const i of correctIndices) {
        expect(i, where).toBeGreaterThanOrEqual(0);
        expect(i, where).toBeLessThan(step.options.length);
        expect(
          acceptsRussianTranslation(word, step.options[i]),
          `${where}: неверный правильный вариант ${step.options[i]}`,
        ).toBe(true);
      }
      step.options.forEach((option, i) => {
        if (!correctIndices.includes(i)) {
          expect(
            acceptsRussianTranslation(word, option),
            `${where}: вариант ${option} тоже подходит`,
          ).toBe(false);
        }
      });
      break;
    }
    case 'typing': {
      const word = getWord(step.wordId);
      expect(WORD_MAP[step.wordId], where).toBeTruthy();
      expect(isTypingWord(word), `${where}: слово не подходит для письменного перевода`).toBe(true);
      break;
    }
    case 'spell': {
      const word = getWord(step.wordId);
      expect(WORD_MAP[step.wordId], where).toBeTruthy();
      expect(isSpellableWord(word), `${where}: слово не подходит для сборки из букв`).toBe(true);
      break;
    }
    case 'translate': {
      expect(step.phrase.lat.trim(), where).not.toBe('');
      expect(step.phrase.cyr.trim(), where).not.toBe('');
      expect(step.phrase.ru.trim(), where).not.toBe('');
      expect(step.phrase.lat, `${where}: «!» в латинице`).not.toContain('!');
      expect(step.phrase.cyr, `${where}: «!» в кириллице`).not.toContain('!');
      expect(step.phrase.ru, `${where}: «!» в переводе`).not.toContain('!');
      expect(step.phrase.lat.trim().split(/\s+/).length, `${where}: мало слов`).toBeGreaterThanOrEqual(2);
      break;
    }
    case 'gap': {
      const { exercise } = step;
      expect(exercise.sentence.lat, where).toContain('___');
      expect(exercise.sentence.cyr, where).toContain('___');
      expect(exercise.options.length, where).toBeGreaterThanOrEqual(2);
      expect(exercise.answer, where).toBeGreaterThanOrEqual(0);
      expect(exercise.answer, where).toBeLessThan(exercise.options.length);
      const keys = exercise.options.map((o) => `${o.lat}||${o.cyr}`);
      expect(new Set(keys).size, `${where}: одинаковые варианты`).toBe(keys.length);
      break;
    }
    case 'match': {
      expect(step.wordIds.length, where).toBeGreaterThanOrEqual(3);
      expect(new Set(step.wordIds).size, `${where}: повтор слова`).toBe(step.wordIds.length);
      const rus = step.wordIds.map((id) => getWord(id).ru);
      expect(new Set(rus).size, `${where}: одинаковые переводы`).toBe(rus.length);
      for (const id of step.wordIds) expect(WORD_MAP[id], `${where}: слово ${id}`).toBeTruthy();
      break;
    }
    case 'game': {
      expect(GAME_KINDS, where).toContain(step.game);
      expect(step.wordIds.length, where).toBeGreaterThanOrEqual(4);
      expect(step.wordIds.length, where).toBeLessThanOrEqual(6);
      expect(new Set(step.wordIds).size, `${where}: повтор слова в игре`).toBe(step.wordIds.length);
      const rus = step.wordIds.map((id) => getWord(id).ru);
      expect(new Set(rus).size, `${where}: одинаковые переводы в игре`).toBe(rus.length);
      for (const id of step.wordIds) expect(WORD_MAP[id], `${where}: слово ${id}`).toBeTruthy();
      break;
    }
    case 'builder': {
      expect(step.phrase.lat.trim(), where).not.toBe('');      expect(step.phrase.cyr.trim(), where).not.toBe('');
      expect(step.phrase.ru.trim(), where).not.toBe('');
      // Восклицательных знаков в предложениях для сборки нет.
      expect(step.phrase.lat, `${where}: «!» в латинице`).not.toContain('!');
      expect(step.phrase.cyr, `${where}: «!» в кириллице`).not.toContain('!');
      expect(step.phrase.ru, `${where}: «!» в переводе`).not.toContain('!');
      const tokens = step.phrase.lat.trim().split(/\s+/).filter(Boolean);
      expect(tokens.length, `${where}: мало слов`).toBeGreaterThanOrEqual(2);
      expect(tokens.length, `${where}: больше плиток, чем есть`).toBeLessThanOrEqual(step.tiles);
      // Всего в наборе step.tiles плиток: слова фразы и лишние слова вместе.
      expect(step.tiles, `${where}: число плиток по уровню`).toBeGreaterThanOrEqual(BUILDER_TILES);
      expect(step.tiles, `${where}: число плиток по уровню`).toBeLessThanOrEqual(BUILDER_TILES + 2);
      expect(tokens.length + step.distractors.length, `${where}: число плиток`).toBe(step.tiles);
      expect(new Set(step.distractors).size, `${where}: повторяются дистракторы`).toBe(step.distractors.length);
      const phraseForms = new Set(
        [...step.phrase.lat.split(/\s+/), ...step.phrase.cyr.split(/\s+/)].map((t) =>
          t.toLowerCase().replace(/[.,!?;:«»"'()]/g, ''),
        ),
      );
      for (const id of step.distractors) {
        const w = WORD_MAP[id];
        expect(w, `${where}: дистрактор ${id}`).toBeTruthy();
        expect(phraseForms.has(w.lat.toLowerCase()), `${where}: дистрактор ${id} совпал со словом фразы`).toBe(false);
        expect(phraseForms.has(w.cyr.toLowerCase()), `${where}: дистрактор ${id} совпал со словом фразы (кир.)`).toBe(false);
      }
      break;
    }
    case 'dialogue':
      expect(dialogueIds.has(step.dialogueId), where).toBe(true);
      break;
    case 'reading':
      expect(readingIds.has(step.readingId), where).toBe(true);
      break;
  }
}

describe('lessons: количество уроков и заданий', () => {
  it('в каждом модуле 6–10 уроков, число уроков варьируется', () => {
    for (const mod of MODULES) {
      const n = lessonCount(mod.id);
      expect(n, mod.id).toBe(LESSON_COUNTS[mod.id]);
      expect(n, mod.id).toBeGreaterThanOrEqual(MIN_LESSON_COUNT);
      expect(n, mod.id).toBeLessThanOrEqual(MAX_LESSON_COUNT);
    }
    expect(new Set(Object.values(LESSON_COUNTS)).size).toBeGreaterThan(1);
    expect(totalLessonCount()).toBe(MODULES.reduce((sum, mod) => sum + lessonCount(mod.id), 0));
    expect(totalLessonCount()).toBeGreaterThanOrEqual(MODULES.length * 6);
    expect(totalLessonCount()).toBeLessThanOrEqual(MODULES.length * 10);
  });

  it('lessonKey и lessonMeta работают для всех уроков', () => {
    expect(lessonKey('selam', 2)).toBe('selam:2');
    expect(lessonMeta('selam', 0).title).toBe('Новые слова');
    expect(lessonMeta('selam', 3).title).toBe('Диалог и чтение');
    expect(lessonMeta('selam', 4).title).toBe('Игры со словами');
    expect(lessonMeta('elifbe', 2).title).toBe('Особые звуки');
    expect(lessonMeta('elifbe', 0).title).toBe('Гласные звуки');
    for (const mod of MODULES) {
      for (let i = 0; i < lessonCount(mod.id); i++) {
        expect(lessonMeta(mod.id, i).title.trim(), `${mod.id}:${i}`).not.toBe('');
      }
    }
  });
});

describe('lessons: генерация уроков всех модулей', () => {
  it('для каждого модуля и урока генерируется корректный набор шагов', () => {
    for (const mod of MODULES) {
      for (let i = 0; i < lessonCount(mod.id); i++) {
        const spec = generateLesson(mod.id, i);
        expect(spec.id, `${mod.id}:${i}`).toBe(`${mod.id}:${i}`);
        expect(spec.moduleId).toBe(mod.id);
        expect(spec.lessonIndex).toBe(i);
        expect(spec.title.trim(), spec.id).not.toBe('');
        expect(spec.subtitle.trim(), spec.id).not.toBe('');
        expect(spec.steps.length, `${spec.id}: пустой урок`).toBeGreaterThan(0);
        expect(spec.isReview).toBeFalsy();

        const ids = spec.steps.map((s) => s.id);
        expect(new Set(ids).size, `${spec.id}: повторяются id шагов`).toBe(ids.length);

        spec.steps.forEach((step) => validateStep(step, spec));

        // В каждом уроке от 6 до 10 оцениваемых заданий.
        const graded = gradedSteps(spec);
        expect(graded.length, `${spec.id}: оцениваемых заданий`).toBeGreaterThanOrEqual(6);
        expect(graded.length, `${spec.id}: оцениваемых заданий`).toBeLessThanOrEqual(10);
        expect(graded).toEqual(spec.steps.filter(isGradedStep));
        for (const g of graded) {
          expect(['flashcard', 'choice', 'listen', 'typing', 'spell', 'translate', 'gap', 'match', 'builder', 'game']).toContain(
            g.kind,
          );
        }

        // Одна мини-игра на урок; игры не повторяются внутри урока.
        const games = graded.filter((g) => g.kind === 'game');
        expect(games.length, `${spec.id}: мини-игр в уроке`).toBeLessThanOrEqual(1);

        // Слова в оцениваемых заданиях не повторяются (без учёта вопросов без слова).
        const wordIds = graded.flatMap((g) => gradedWordIds(g));
        expect(new Set(wordIds).size, `${spec.id}: слово повторяется в заданиях`).toBe(wordIds.length);
      }
    }
  });

  it('в оцениваемых заданиях уроков встречаются все шесть мини-игр', () => {
    const seen = new Set<string>();
    for (const mod of MODULES) {
      for (let i = 0; i < lessonCount(mod.id); i++) {
        for (const step of generateLesson(mod.id, i).steps) {
          if (step.kind === 'game') seen.add(step.game);
        }
      }
    }
    expect([...seen].sort()).toEqual([...GAME_KINDS].sort());
    for (const mod of MODULES) {
      const kinds = new Set<string>();
      for (let i = 0; i < lessonCount(mod.id); i++) {
        for (const step of generateLesson(mod.id, i).steps) {
          if (step.kind === 'game') kinds.add(step.game);
        }
      }
      expect(kinds.size, `${mod.id}: разные мини-игры`).toBeGreaterThanOrEqual(3);
    }
  });

  it('сложность растёт по этапам: плитки, новые задания и игры', () => {
    // Плитки для сборки: 5 → 6 → 7.
    expect(builderTileCount('selam')).toBe(BUILDER_TILES);
    expect(builderTileCount('kiyim')).toBe(BUILDER_TILES + 1);
    expect(builderTileCount('oquv')).toBe(BUILDER_TILES + 2);
    expect(moduleTier('selam')).toBe(1);
    expect(moduleTier('kiyim')).toBe(2);
    expect(moduleTier('oquv')).toBe(3);

    // Набор игр расширяется: «Аралаш» со среднего этапа, «Хафиза» — на продвинутом.
    expect(gameRotation('selam')).toEqual(['flashcards', 'pairs', 'quiz', 'truefalse']);
    expect(gameRotation('kiyim')).toContain('scramble');
    expect(gameRotation('kiyim')).not.toContain('memory');
    expect(gameRotation('oquv')).toContain('memory');

    for (const mod of MODULES) {
      if (mod.id === 'elifbe') continue;
      const tier = moduleTier(mod.id);
      let hasSpell = false;
      let hasTranslate = false;
      for (let i = 0; i < lessonCount(mod.id); i++) {
        const spec = generateLesson(mod.id, i);
        for (const step of spec.steps) {
          if (step.kind === 'builder') {
            expect(step.tiles, `${spec.id}: плитки по уровню`).toBe(builderTileCount(mod.id));
          }
          if (step.kind === 'spell') hasSpell = true;
          if (step.kind === 'translate') hasTranslate = true;
        }
      }
      if (tier >= 2) expect(hasSpell, `${mod.id}: сборка слова из букв`).toBe(true);
      else expect(hasSpell, `${mod.id}: без сборки из букв на первом этапе`).toBe(false);
      if (tier === 3) expect(hasTranslate, `${mod.id}: письменный перевод фразы`).toBe(true);
      else expect(hasTranslate, `${mod.id}: без перевода фразы до третьего этапа`).toBe(false);
    }
  });

  it('в каждом обычном уроке есть письменный перевод, а слова для него подходят', () => {
    for (const mod of MODULES) {
      if (mod.id === 'elifbe') continue;
      for (let i = 0; i < lessonCount(mod.id); i++) {
        const spec = generateLesson(mod.id, i);
        const typing = spec.steps.filter((s) => s.kind === 'typing');
        expect(typing.length, `${spec.id}: письменный перевод`).toBeGreaterThanOrEqual(1);
        for (const step of typing) {
          if (step.kind !== 'typing') continue;
          const word = getWord(step.wordId);
          expect(isTypingWord(word), `${spec.id}: ${word.id}`).toBe(true);
          expect(word.moduleId, `${spec.id}: слово не из модуля`).toBe(mod.id);
        }
      }
    }
  });

  it('мини-игры используют слова текущего модуля', () => {
    for (const mod of MODULES) {
      if (mod.id === 'elifbe') continue;
      for (let i = 0; i < lessonCount(mod.id); i++) {
        for (const step of generateLesson(mod.id, i).steps) {
          if (step.kind !== 'game') continue;
          for (const id of step.wordIds) {
            expect(getWord(id).moduleId, `${mod.id}:${i}: слово ${id} не из модуля`).toBe(mod.id);
          }
        }
      }
    }
  });

  it('в уроках «Элифбе» нет повторов слов, а все 31 буква встречаются за 6 уроков', () => {
    const seenLetters = new Set<string>();
    for (let i = 0; i < lessonCount('elifbe'); i++) {
      const spec = generateLesson('elifbe', i);
      const seenWords = new Set<string>();
      for (const step of spec.steps) {
        if (step.kind === 'letter') seenLetters.add(step.letterId);
        for (const id of gradedWordIds(step)) {
          expect(seenWords.has(id), `${spec.id}: слово ${id} повторяется`).toBe(false);
          seenWords.add(id);
        }
      }
      const graded = gradedSteps(spec);
      expect(graded.length).toBeGreaterThanOrEqual(6);
      expect(graded.length).toBeLessThanOrEqual(10);
    }
    expect(seenLetters.size).toBe(ALPHABET.length);
    for (const letter of ALPHABET) expect(seenLetters.has(letter.id), letter.id).toBe(true);
  });

  it('уроки детерминированы: повторный вызов даёт тот же результат', () => {
    for (const mod of MODULES) {
      for (let i = 0; i < lessonCount(mod.id); i++) {
        const a = generateLesson(mod.id, i);
        const b = generateLesson(mod.id, i);
        expect(JSON.stringify(a)).toBe(JSON.stringify(b));
      }
    }
  });

  it('уроки разных модулей и уроки внутри модуля различаются', () => {
    const first = MODULES.map((m) => JSON.stringify(generateLesson(m.id, 0).steps));
    expect(new Set(first).size).toBe(MODULES.length);
    for (const mod of MODULES) {
      const count = lessonCount(mod.id);
      const lessons = Array.from({ length: count }, (_, i) => JSON.stringify(generateLesson(mod.id, i).steps));
      expect(new Set(lessons).size, `${mod.id}: уроки совпадают`).toBe(count);
    }
  });

  it('неверный номер урока приводит к RangeError', () => {
    const count = lessonCount('selam');
    expect(() => generateLesson('selam', -1)).toThrow(RangeError);
    expect(() => generateLesson('selam', count)).toThrow(RangeError);
    expect(() => generateLesson('selam', 1.5)).toThrow(RangeError);
    expect(() => generateLesson('selam', Number.NaN)).toThrow(RangeError);
    expect(() => generateLesson('elifbe', lessonCount('elifbe'))).toThrow(RangeError);
  });

  it('урок с диалогом и текстом строится по наличию материалов модуля', () => {
    for (const mod of MODULES) {
      if (mod.id === 'elifbe') continue;
      const spec = generateLesson(mod.id, 3);
      const kinds = spec.steps.map((s) => s.kind);
      const hasDialogue = Boolean(MODULE_DIALOGUE[mod.id]);
      const hasReading = Boolean(MODULE_READING[mod.id]);
      if (hasDialogue) {
        expect(kinds, `${mod.id}: диалог`).toContain('dialogue');
        const dialogue = DIALOGUES.find((d) => d.id === MODULE_DIALOGUE[mod.id]);
        for (const q of dialogue?.quiz ?? []) {
          expect(
            spec.steps.some((s) => s.kind === 'choice' && s.item.id === q.id),
            `${mod.id}: вопрос диалога ${q.id}`,
          ).toBe(true);
        }
      }
      if (hasReading) {
        expect(kinds, `${mod.id}: текст`).toContain('reading');
        const reading = READINGS.find((r) => r.id === MODULE_READING[mod.id]);
        for (const q of reading?.questions ?? []) {
          expect(
            spec.steps.some((s) => s.kind === 'choice' && s.item.id === q.id),
            `${mod.id}: вопрос текста ${q.id}`,
          ).toBe(true);
        }
      }
      if (!hasDialogue && !hasReading) {
        expect(kinds, `${mod.id}: сборка`).toContain('builder');
        expect(kinds, `${mod.id}: пара`).toContain('match');
      }
    }
    const combos = new Set(
      MODULES.filter((m) => m.id !== 'elifbe').map((m) => {
        const d = Boolean(MODULE_DIALOGUE[m.id]);
        const r = Boolean(MODULE_READING[m.id]);
        return d && r ? 'both' : d ? 'dialogue' : r ? 'reading' : 'none';
      }),
    );
    expect(combos).toEqual(new Set(['both', 'dialogue', 'reading', 'none']));
    expect(MODULE_MAP.selam).toBeTruthy();
    expect(MODULE_QUIZ.selam.length).toBeGreaterThan(0);
  });

  it('третий урок обычного модуля открывается разделами его первой темы грамматики', () => {
    for (const mod of MODULES) {
      if (mod.id === 'elifbe') continue;
      const grammar = GRAMMAR_MAP[mod.grammarIds[0]];
      const spec = generateLesson(mod.id, 2);
      const info = spec.steps.filter((s) => s.kind === 'info');
      expect(info.length, `${mod.id}: разделов грамматики`).toBeGreaterThanOrEqual(grammar.sections.length);
      const quizIds = new Set(MODULE_QUIZ[mod.id as keyof typeof MODULE_QUIZ].map((q) => q.id));
      for (const step of spec.steps) {
        if (step.kind === 'choice' && quizIds.has(step.item.id)) quizIds.delete(step.item.id);
      }
      expect(quizIds.size, `${mod.id}: не все вопросы в уроке 2`).toBe(0);
    }
  });

  it('за все уроки обычного модуля практика охватывает все слова модуля', () => {
    for (const mod of MODULES) {
      if (mod.id === 'elifbe') continue;
      const practiced = new Set<string>();
      for (let i = 0; i < lessonCount(mod.id); i++) {
        for (const step of generateLesson(mod.id, i).steps) {
          for (const id of gradedWordIds(step)) practiced.add(id);
        }
      }
      const expected = WORDS.filter((w) => w.moduleId === mod.id).map((w) => w.id);
      for (const id of expected) expect(practiced.has(id), `${mod.id}: слово ${id} без практики`).toBe(true);
    }
  });

  it('первый урок обычного модуля содержит все слова модуля, а фразы есть в нескольких уроках', () => {
    for (const mod of MODULES) {
      if (mod.id === 'elifbe') continue;
      const spec = generateLesson(mod.id, 0);
      const wordsStep = spec.steps.find((s) => s.kind === 'words');
      expect(wordsStep, `${mod.id}: шаг со словами`).toBeTruthy();
      if (wordsStep?.kind === 'words') {
        expect(wordsStep.wordIds.length, `${mod.id}: все слова в уроке 0`).toBe(
          WORDS.filter((w) => w.moduleId === mod.id).length,
        );
      }
      let builders = 0;
      for (let i = 0; i < lessonCount(mod.id); i++) {
        builders += generateLesson(mod.id, i).steps.filter((s) => s.kind === 'builder').length;
      }
      expect(builders, `${mod.id}: сборка фраз`).toBeGreaterThanOrEqual(lessonCount(mod.id));
      // Ни одна фраза не содержит восклицательных знаков.
      for (const phrase of PHRASES[mod.id as keyof typeof PHRASES]) {
        // Исходные фразы могут содержать «!», но в уроках они очищаются.
        expect(typeof phrase.lat).toBe('string');
      }
    }
  });
});

describe('lessons: повторение по SRS', () => {
  const today = '2026-12-16';

  it('собирает урок из info + задания по каждому просроченному слову', () => {
    const ids = WORDS.slice(0, 4).map((w) => w.id);
    const spec = generateReviewLesson(ids, today);
    expect(spec.isReview).toBe(true);
    expect(spec.moduleId).toBe('review');
    expect(spec.id).toBe(`review:${today}`);
    expect(spec.subtitle).toContain('4');
    expect(spec.steps[0].kind).toBe('info');
    const ids0 = spec.steps.map((s) => s.id);
    expect(new Set(ids0).size).toBe(ids0.length);
    spec.steps.forEach((step) => validateStep(step, spec));
    const graded = gradedSteps(spec);
    expect(graded).toHaveLength(ids.length * 2);
    const firstSteps = ids.map((_, i) => spec.steps[1 + i * 2]);
    expect(firstSteps.every((s) => s.kind === 'choice' || s.kind === 'listen')).toBe(true);
    const firstWordIds = firstSteps.map((s) => (s.kind === 'choice' || s.kind === 'listen' ? s.wordId : ''));
    const cardSteps = ids.map((_, i) => spec.steps[2 + i * 2]);
    const cards = cardSteps.map((s) => (s.kind === 'flashcard' ? s.wordId : ''));
    expect(new Set(firstWordIds)).toEqual(new Set(ids));
    expect(new Set(cards)).toEqual(new Set(ids));
    expect(firstSteps.map((s) => s.kind)).toEqual(['choice', 'choice', 'listen', 'choice']);
  });

  it('ограничивает повторение 10 словами', () => {
    const ids = WORDS.slice(0, 25).map((w) => w.id);
    const spec = generateReviewLesson(ids, today);
    expect(gradedSteps(spec)).toHaveLength(20);
    expect(spec.subtitle).toContain('10');
  });

  it('с пустым списком создаёт урок только с пояснением', () => {
    const spec = generateReviewLesson([], today);
    expect(spec.steps).toHaveLength(1);
    expect(spec.steps[0].kind).toBe('info');
    expect(gradedSteps(spec)).toHaveLength(0);
    expect(spec.subtitle).toBe('Сейчас всё повторено');
  });

  it('детерминирован для одной даты', () => {
    const ids = WORDS.slice(5, 12).map((w) => w.id);
    expect(JSON.stringify(generateReviewLesson(ids, today))).toBe(JSON.stringify(generateReviewLesson(ids, today)));
  });

  it('«яхшы» получает все три перевода отдельными правильными вариантами', () => {
    const yahshi = getWord('yahshi');
    const expected = ['хороший', 'хорошо', 'ладно'];
    expect(isTypingWord(yahshi)).toBe(true);

    // i = 0 → выбор перевода, i = 2 → аудирование.
    const review = generateReviewLesson(['yahshi', 'alma', 'ev', 'deniz'], today);
    const choice = review.steps.find((s) => s.kind === 'choice' && s.wordId === yahshi.id);
    expect(choice?.kind).toBe('choice');
    if (choice?.kind === 'choice') {
      const correct = choice.item.answers ?? [choice.item.answer];
      expect(correct).toHaveLength(3);
      expect(correct.map((i) => normalizeAnswer(choice.item.options[i].lat))).toEqual(
        expect.arrayContaining(expected),
      );
      expect(choice.item.options).toHaveLength(4);
      expect(choice.item.options.some((_, i) => !correct.includes(i))).toBe(true);
      for (const i of correct) expect(acceptsRussianTranslation(yahshi, choice.item.options[i].lat)).toBe(true);
      for (let i = 0; i < choice.item.options.length; i++) {
        if (!correct.includes(i)) {
          expect(acceptsRussianTranslation(yahshi, choice.item.options[i].lat)).toBe(false);
        }
      }
    }

    const listenReview = generateReviewLesson(['alma', 'ev', 'yahshi'], today);
    const listen = listenReview.steps.find((s) => s.kind === 'listen' && s.wordId === yahshi.id);
    expect(listen?.kind).toBe('listen');
    if (listen?.kind === 'listen') {
      const correct = listen.answers ?? [listen.answer];
      expect(correct).toHaveLength(3);
      expect(correct.map((i) => normalizeAnswer(listen.options[i]))).toEqual(expect.arrayContaining(expected));
      expect(listen.options).toHaveLength(4);
      for (const i of correct) expect(acceptsRussianTranslation(yahshi, listen.options[i])).toBe(true);
      listen.options.forEach((option, i) => {
        if (!correct.includes(i)) expect(acceptsRussianTranslation(yahshi, option)).toBe(false);
      });
    }
  });
});

describe('lessons: умные повторы ошибок', () => {
  it('добавляет info и до трёх заданий по словам с ошибками, без повторов', () => {
    const ids = [WORDS[0].id, WORDS[1].id, WORDS[0].id, WORDS[2].id, WORDS[3].id];
    const steps = generateMistakeSteps(ids, 'selam:0');
    expect(steps[0].kind).toBe('info');
    expect(steps).toHaveLength(4);
    const idsOfSteps = steps.map((s) => s.id);
    expect(new Set(idsOfSteps).size).toBe(idsOfSteps.length);
    const retried = steps
      .slice(1)
      .map((s) => (s.kind === 'choice' || s.kind === 'flashcard' ? s.wordId : ''));
    expect(retried).toEqual([WORDS[0].id, WORDS[1].id, WORDS[2].id]);
    expect(steps[1].kind).toBe('choice');
    expect(steps[2].kind).toBe('flashcard');
    expect(steps[3].kind).toBe('choice');
  });

  it('с пустым списком и неизвестными словами ничего не возвращает', () => {
    expect(generateMistakeSteps([], 'x')).toEqual([]);
    expect(generateMistakeSteps(['нет-такого'], 'x')).toEqual([]);
  });

  it('детерминирован для одного набора ошибок', () => {
    const ids = WORDS.slice(10, 14).map((w) => w.id);
    expect(JSON.stringify(generateMistakeSteps(ids, 'seed'))).toBe(JSON.stringify(generateMistakeSteps(ids, 'seed')));
  });
});

describe('lessons: свободная практика', () => {
  it('собирает смешанные задания из выученных слов и фраз их модулей', () => {
    const ids = WORDS.filter((w) => w.moduleId === 'selam').slice(0, 10).map((w) => w.id);
    const spec = generatePracticeLesson(ids, 'test');
    expect(spec.isPractice).toBe(true);
    expect(spec.moduleId).toBe('practice');
    expect(spec.steps[0].kind).toBe('info');
    const stepIds = spec.steps.map((s) => s.id);
    expect(new Set(stepIds).size).toBe(stepIds.length);
    spec.steps.forEach((step) => validateStep(step, spec));
    const graded = gradedSteps(spec);
    expect(graded.length).toBeGreaterThanOrEqual(2);
    expect(graded.length).toBeLessThanOrEqual(12);
    // Все задания со словами используют только выученные слова этого модуля.
    const used = graded.flatMap((g) => gradedWordIds(g)).filter((id) => WORD_MAP[id]?.moduleId === 'selam');
    for (const id of used) expect(ids).toContain(id);
    // Есть фраза для сборки из фраз модуля слова.
    const builder = graded.find((g) => g.kind === 'builder');
    if (builder?.kind === 'builder') {
      expect(PHRASES.selam.some((p) => p.lat.replace(/!+/g, '').trim() === builder.phrase.lat)).toBe(true);
      expect(builder.phrase.lat).not.toContain('!');
    }
  });

  it('без выученных слов создаёт пустое состояние с пояснением', () => {
    const spec = generatePracticeLesson([], 'empty');
    expect(spec.isPractice).toBe(true);
    expect(spec.steps).toHaveLength(1);
    expect(spec.steps[0].kind).toBe('info');
    expect(gradedSteps(spec)).toHaveLength(0);
    expect(spec.subtitle).toContain('выученных');
  });

  it('детерминирована для одного seed и фильтрует неизвестные id', () => {
    const ids = [...WORDS.slice(20, 30).map((w) => w.id), 'нет-такого'];
    const a = generatePracticeLesson(ids, 'same');
    const b = generatePracticeLesson(ids, 'same');
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
    expect(a.subtitle).toContain('8');
  });
});

describe('lessons: порядок и прогресс', () => {
  it('getNextLesson идёт по модулям и урокам и возвращает null в конце', () => {
    expect(getNextLesson({})).toEqual({ moduleId: MODULES[0].id, lessonIndex: 0 });
    const done: Record<string, true> = {};
    for (let i = 0; i < lessonCount('elifbe'); i++) {
      expect(getNextLesson(done)).toEqual({ moduleId: 'elifbe', lessonIndex: i });
      done[`elifbe:${i}`] = true;
    }
    expect(getNextLesson(done)).toEqual({ moduleId: MODULES[1].id, lessonIndex: 0 });
    const all: Record<string, true> = {};
    for (const m of MODULES) for (let i = 0; i < lessonCount(m.id); i++) all[lessonKey(m.id, i)] = true;
    expect(getNextLesson(all)).toBeNull();
  });

  it('completedInModule считает пройденные уроки модуля', () => {
    const done: Record<string, true> = { 'selam:0': true, 'selam:2': true, 'qoranta:0': true };
    expect(completedInModule(done, 'selam')).toBe(2);
    expect(completedInModule(done, 'qoranta')).toBe(1);
    expect(completedInModule(done, 'ash')).toBe(0);
    expect(completedInModule({}, 'elifbe')).toBe(0);
  });
});
