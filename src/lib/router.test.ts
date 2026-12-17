import { describe, expect, it } from 'vitest';
import { DIALOGUES, GRAMMAR, READINGS } from '../data';
import { lessonCount, totalLessonCount } from './lessons';
import { parseHash } from './router';

describe('router: parseHash', () => {
  it('пустой адрес и корень ведут на «Путь»', () => {
    expect(parseHash('')).toEqual({ name: 'path' });
    expect(parseHash('#')).toEqual({ name: 'path' });
    expect(parseHash('#/')).toEqual({ name: 'path' });
    expect(parseHash('#/path')).toEqual({ name: 'path' });
    expect(parseHash('#path')).toEqual({ name: 'path' });
  });

  it('основные разделы и бывшие вкладки «Модули» и «Игры» ведут в обучение', () => {
    expect(parseHash('#/modules')).toEqual({ name: 'path' });
    expect(parseHash('#/modules/extra')).toEqual({ name: 'path' });
    expect(parseHash('#/games')).toEqual({ name: 'path' });
    for (const id of ['flashcards', 'pairs', 'quiz', 'truefalse', 'scramble', 'memory', 'unknown']) {
      expect(parseHash(`#/game/${id}`)).toEqual({ name: 'path' });
    }
    expect(parseHash('#/review')).toEqual({ name: 'review' });
    expect(parseHash('#/practice')).toEqual({ name: 'practice' });
    expect(parseHash('#/dictionary')).toEqual({ name: 'dictionary' });
    expect(parseHash('#/grammar')).toEqual({ name: 'grammar' });
    expect(parseHash('#/dialogues')).toEqual({ name: 'dialogues' });
    expect(parseHash('#/reading')).toEqual({ name: 'reading' });
    expect(parseHash('#/progress')).toEqual({ name: 'progress' });
    expect(parseHash('#/profile')).toEqual({ name: 'profile' });
    expect(parseHash('#/account')).toEqual({ name: 'account' });
    expect(parseHash('#/how-it-works')).toEqual({ name: 'howItWorks' });
    expect(parseHash('#/support')).toEqual({ name: 'support' });
    expect(parseHash('#/legal/terms')).toEqual({ name: 'legal', docId: 'terms' });
    expect(parseHash('#/legal/privacy')).toEqual({ name: 'legal', docId: 'privacy' });
    expect(parseHash('#/legal/consent')).toEqual({ name: 'legal', docId: 'consent' });
    expect(parseHash('#/legal/unknown')).toEqual({ name: 'notFound' });
    expect(parseHash('#/legal')).toEqual({ name: 'notFound' });
    expect(parseHash('#/about')).toEqual({ name: 'about' });
  });

  it('модуль и урок: валидация id и номера', () => {
    expect(parseHash('#/module/selam')).toEqual({ name: 'module', moduleId: 'selam' });
    expect(parseHash('#/module/unknown')).toEqual({ name: 'notFound' });
    expect(parseHash('#/module')).toEqual({ name: 'notFound' });

    expect(parseHash('#/lesson/selam/0')).toEqual({ name: 'lesson', moduleId: 'selam', lessonIndex: 0 });
    expect(parseHash('#/lesson/elifbe/3')).toEqual({ name: 'lesson', moduleId: 'elifbe', lessonIndex: 3 });
    expect(parseHash(`#/lesson/selam/${lessonCount('selam') - 1}`)).toEqual({
      name: 'lesson',
      moduleId: 'selam',
      lessonIndex: lessonCount('selam') - 1,
    });
    expect(parseHash(`#/lesson/selam/${lessonCount('selam')}`)).toEqual({ name: 'notFound' });
    expect(parseHash(`#/lesson/elifbe/${lessonCount('elifbe')}`)).toEqual({ name: 'notFound' });
    expect(parseHash('#/lesson/selam/-1')).toEqual({ name: 'notFound' });
    expect(parseHash('#/lesson/selam/abc')).toEqual({ name: 'notFound' });
    expect(parseHash('#/lesson/selam/1.5')).toEqual({ name: 'notFound' });
    expect(parseHash('#/lesson/selam')).toEqual({ name: 'notFound' });
    expect(parseHash('#/lesson/unknown/0')).toEqual({ name: 'notFound' });
    // Все уроки курса доступны по адресу.
    expect(totalLessonCount()).toBeGreaterThan(0);
  });

  it('грамматика, диалоги и тексты открываются по существующим id', () => {
    expect(parseHash(`#/grammar/${GRAMMAR[0].id}`)).toEqual({ name: 'grammarDetail', grammarId: GRAMMAR[0].id });
    expect(parseHash('#/grammar/unknown')).toEqual({ name: 'notFound' });

    expect(parseHash(`#/dialogues/${DIALOGUES[0].id}`)).toEqual({ name: 'dialogue', dialogueId: DIALOGUES[0].id });
    expect(parseHash('#/dialogues/unknown')).toEqual({ name: 'notFound' });

    expect(parseHash(`#/reading/${READINGS[0].id}`)).toEqual({ name: 'readingDetail', readingId: READINGS[0].id });
    expect(parseHash('#/reading/unknown')).toEqual({ name: 'notFound' });
  });

  it('неизвестные пути дают notFound', () => {
    expect(parseHash('#/nope')).toEqual({ name: 'notFound' });
    expect(parseHash('#/selam')).toEqual({ name: 'notFound' });
  });

  it('отбрасывает query-часть и декодирует сегменты', () => {
    expect(parseHash('#/lesson/selam/1?from=path')).toEqual({ name: 'lesson', moduleId: 'selam', lessonIndex: 1 });
    expect(parseHash('#/dictionary?module=selam')).toEqual({ name: 'dictionary' });
    expect(parseHash('#/module/%73elam')).toEqual({ name: 'module', moduleId: 'selam' });
    // Битый процентный код не роняет разбор.
    expect(parseHash('#/module/%E0%A4%A')).toEqual({ name: 'notFound' });
    expect(parseHash('#/grammar/%E0%A4%A')).toEqual({ name: 'notFound' });
  });
});
