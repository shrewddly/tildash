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
import {
  LESSON_COUNT,
  completedInModule,
  generateLesson,
  generateReviewLesson,
  getNextLesson,
  gradedSteps,
  isGradedStep,
  lessonKey,
  lessonMeta,
  type LessonSpec,
  type Step,
} from './lessons';

const letterIds = new Set(ALPHABET.map((l) => l.id));
const dialogueIds = new Set(DIALOGUES.map((d) => d.id));
const readingIds = new Set(READINGS.map((r) => r.id));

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
      const keys = item.options.map((o) => `${o.lat}||${o.cyr}`);
      expect(new Set(keys).size, `${where}: одинаковые варианты`).toBe(keys.length);
      if (step.wordId) {
        const word = getWord(step.wordId);
        const right = item.options[item.answer];
        // Вариант-ответ должен соответствовать слову (перевод или одна из график).
        const matchesWord =
          right.lat === word.ru || right.lat === word.lat || right.cyr === word.cyr || right.lat === word.cyr;
        expect(matchesWord, `${where}: правильный вариант не про слово ${word.id}`).toBe(true);
        // Остальные варианты не должны совпадать с правильным ответом.
        item.options.forEach((o, i) => {
          if (i !== item.answer) expect(o.lat, where).not.toBe(right.lat);
        });
      }
      break;
    }
    case 'listen': {
      const word = getWord(step.wordId);
      expect(step.options.length, where).toBeGreaterThanOrEqual(2);
      expect(step.options.length, where).toBeLessThanOrEqual(4);
      expect(new Set(step.options).size, `${where}: одинаковые варианты`).toBe(step.options.length);
      expect(step.answer, where).toBeGreaterThanOrEqual(0);
      expect(step.answer, where).toBeLessThan(step.options.length);
      expect(step.options[step.answer], where).toBe(word.ru);
      break;
    }
    case 'match': {
      expect(step.wordIds.length, where).toBeGreaterThanOrEqual(3);
      expect(new Set(step.wordIds).size, `${where}: повтор слова`).toBe(step.wordIds.length);
      for (const id of step.wordIds) expect(WORD_MAP[id], `${where}: слово ${id}`).toBeTruthy();
      // Переводы в паре не должны дублироваться, иначе пары неоднозначны.
      const rus = step.wordIds.map((id) => getWord(id).ru);
      expect(new Set(rus).size, `${where}: одинаковые переводы`).toBe(rus.length);
      break;
    }
    case 'builder': {
      expect(step.phrase.lat.trim(), where).not.toBe('');
      expect(step.phrase.cyr.trim(), where).not.toBe('');
      expect(step.phrase.ru.trim(), where).not.toBe('');
      expect(step.phrase.lat.trim().split(/\s+/).length, `${where}: мало слов`).toBeGreaterThanOrEqual(2);
      // В наборе есть лишние слова-дистракторы, они не входят в само предложение.
      expect(step.distractors.length, `${where}: нет дистракторов`).toBeGreaterThanOrEqual(3);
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

describe('lessons: генерация уроков всех модулей', () => {
  it('LESSON_COUNT = 4, lessonKey и lessonMeta работают', () => {
    expect(LESSON_COUNT).toBe(4);
    expect(lessonKey('selam', 2)).toBe('selam:2');
    expect(lessonMeta('selam', 0).title).toBe('Новые слова');
    expect(lessonMeta('selam', 3).title).toBe('Диалог и чтение');
    expect(lessonMeta('elifbe', 2).title).toBe('Особые звуки');
    expect(lessonMeta('elifbe', 0).title).toBe('Гласные звуки');
  });

  it('для каждого модуля и урока генерируется корректный набор шагов', () => {
    for (const mod of MODULES) {
      for (let i = 0; i < LESSON_COUNT; i++) {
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

        // В каждом уроке есть оцениваемые задания.
        const graded = gradedSteps(spec);
        expect(graded.length, `${spec.id}: нет оцениваемых заданий`).toBeGreaterThan(0);
        expect(graded).toEqual(spec.steps.filter(isGradedStep));
        for (const g of graded) {
          expect(['flashcard', 'choice', 'listen', 'match', 'builder']).toContain(g.kind);
        }
      }
    }
  });

  it('уроки детерминированы: повторный вызов даёт тот же результат', () => {
    for (const mod of MODULES) {
      for (let i = 0; i < LESSON_COUNT; i++) {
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
      const lessons = [0, 1, 2, 3].map((i) => JSON.stringify(generateLesson(mod.id, i).steps));
      expect(new Set(lessons).size, `${mod.id}: уроки совпадают`).toBe(4);
    }
  });

  it('неверный номер урока приводит к RangeError', () => {
    expect(() => generateLesson('selam', -1)).toThrow(RangeError);
    expect(() => generateLesson('selam', 4)).toThrow(RangeError);
    expect(() => generateLesson('selam', 1.5)).toThrow(RangeError);
    expect(() => generateLesson('selam', Number.NaN)).toThrow(RangeError);
  });

  it('урок «Элифбе» покрывает все 31 букву за 4 урока', () => {
    const seen = new Set<string>();
    for (let i = 0; i < LESSON_COUNT; i++) {
      const spec = generateLesson('elifbe', i);
      for (const step of spec.steps) if (step.kind === 'letter') seen.add(step.letterId);
    }
    expect(seen.size).toBe(ALPHABET.length);
    for (const letter of ALPHABET) expect(seen.has(letter.id), letter.id).toBe(true);
  });

  it('урок 4 строится по наличию диалога и текста у модуля', () => {
    for (const mod of MODULES) {
      if (mod.id === 'elifbe') continue;
      const spec = generateLesson(mod.id, 3);
      const kinds = spec.steps.map((s) => s.kind);
      const hasDialogue = Boolean(MODULE_DIALOGUE[mod.id]);
      const hasReading = Boolean(MODULE_READING[mod.id]);
      if (hasDialogue) expect(kinds, `${mod.id}: диалог`).toContain('dialogue');
      if (hasReading) expect(kinds, `${mod.id}: текст`).toContain('reading');
      if (hasDialogue && hasReading) {
        expect(kinds.filter((k) => k === 'listen').length, `${mod.id}: аудирование после пары`).toBeGreaterThanOrEqual(2);
      } else if (hasDialogue || hasReading) {
        expect(kinds, `${mod.id}: пара`).toContain('match');
        expect(kinds, `${mod.id}: карточки`).toContain('flashcard');
      } else {
        expect(kinds, `${mod.id}: викторина`).toContain('choice');
        expect(kinds, `${mod.id}: сборка`).toContain('builder');
        expect(kinds, `${mod.id}: пара`).toContain('match');
      }
    }
    // В курсе есть модули всех трёх комбинаций.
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

  it('урок 3 обычного модуля открывается разделами его первой темы грамматики', () => {
    // Номер 2 (третий урок): грамматика и практика; у «Элифбе» своя программа.
    for (const mod of MODULES) {
      if (mod.id === 'elifbe') continue;
      const grammar = GRAMMAR_MAP[mod.grammarIds[0]];
      const spec = generateLesson(mod.id, 2);
      const info = spec.steps.filter((s) => s.kind === 'info');
      expect(info.length, `${mod.id}: разделов грамматики`).toBeGreaterThanOrEqual(grammar.sections.length);
      // Вопросы модуля входят в урок целиком.
      const quizIds = new Set(MODULE_QUIZ[mod.id as keyof typeof MODULE_QUIZ].map((q) => q.id));
      for (const step of spec.steps) {
        if (step.kind === 'choice' && quizIds.has(step.item.id)) quizIds.delete(step.item.id);
      }
      expect(quizIds.size, `${mod.id}: не все вопросы в уроке 2`).toBe(0);
      const builders = spec.steps.filter((s) => s.kind === 'builder');
      expect(builders.length, `${mod.id}: сборка фраз`).toBeGreaterThanOrEqual(2);
      expect(builders.length).toBeLessThanOrEqual(PHRASES[mod.id as keyof typeof PHRASES].length);
    }
  });

  it('за четыре урока обычного модуля практика охватывает все слова модуля', () => {
    for (const mod of MODULES) {
      if (mod.id === 'elifbe') continue;
      const practiced = new Set<string>();
      for (let i = 0; i < LESSON_COUNT; i++) {
        for (const step of generateLesson(mod.id, i).steps) {
          if (step.kind === 'flashcard' || step.kind === 'choice' || step.kind === 'listen') {
            if (step.wordId) practiced.add(step.wordId);
          } else if (step.kind === 'match') {
            step.wordIds.forEach((id) => practiced.add(id));
          }
        }
      }
      const expected = WORDS.filter((w) => w.moduleId === mod.id).map((w) => w.id);
      for (const id of expected) expect(practiced.has(id), `${mod.id}: слово ${id} без практики`).toBe(true);
    }
  });

  it('урок 1 обычного модуля содержит все слова модуля и фразы для сборки', () => {
    for (const mod of MODULES) {
      if (mod.id === 'elifbe') continue;
      const spec = generateLesson(mod.id, 1);
      const steps0 = generateLesson(mod.id, 0);
      const wordsStep = steps0.steps.find((s) => s.kind === 'words');
      expect(wordsStep, `${mod.id}: шаг со словами`).toBeTruthy();
      if (wordsStep?.kind === 'words') {
        expect(wordsStep.wordIds.length, `${mod.id}: все слова в уроке 0`).toBe(WORDS.filter((w) => w.moduleId === mod.id).length);
      }
      expect(spec.steps.some((s) => s.kind === 'builder'), `${mod.id}: сборка фраз в уроке 1`).toBe(true);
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
    // На каждое слово — оцениваемое задание (choice или listen) и карточка.
    expect(graded).toHaveLength(ids.length * 2);
    const firstSteps = ids.map((_, i) => spec.steps[1 + i * 2]);
    expect(firstSteps.every((s) => s.kind === 'choice' || s.kind === 'listen')).toBe(true);
    const firstWordIds = firstSteps.map((s) => (s.kind === 'choice' || s.kind === 'listen' ? s.wordId : ''));
    const cardSteps = ids.map((_, i) => spec.steps[2 + i * 2]);
    const cards = cardSteps.map((s) => (s.kind === 'flashcard' ? s.wordId : ''));
    expect(new Set(firstWordIds)).toEqual(new Set(ids));
    expect(new Set(cards)).toEqual(new Set(ids));
    // Каждое третье задание — на слух (i % 3 === 2).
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
});

describe('lessons: порядок и прогресс', () => {
  it('getNextLesson идёт по модулям и урокам и возвращает null в конце', () => {
    expect(getNextLesson({})).toEqual({ moduleId: MODULES[0].id, lessonIndex: 0 });
    expect(getNextLesson({ 'elifbe:0': true })).toEqual({ moduleId: 'elifbe', lessonIndex: 1 });
    expect(getNextLesson({ 'elifbe:0': true, 'elifbe:1': true, 'elifbe:2': true })).toEqual({ moduleId: 'elifbe', lessonIndex: 3 });
    expect(getNextLesson({ 'elifbe:0': true, 'elifbe:1': true, 'elifbe:2': true, 'elifbe:3': true })).toEqual({
      moduleId: MODULES[1].id,
      lessonIndex: 0,
    });
    const all: Record<string, true> = {};
    for (const m of MODULES) for (let i = 0; i < LESSON_COUNT; i++) all[lessonKey(m.id, i)] = true;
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
