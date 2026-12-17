import {
  ALPHABET,
  ALPHABET_QUIZ,
  ALPHABET_READING_WORDS,
  MODULE_DIALOGUE,
  MODULE_MAP,
  MODULE_QUIZ,
  MODULE_READING,
  MODULES,
  PHRASES,
  WORDS,
  getDialogue,
  getGrammar,
  getReading,
  getWord,
  wordsOfModule,
} from '../data';
import type { ChoiceItem, GrammarExample, GrammarTable, ModuleId, Phrase, Word } from '../data/types';
import { normalizeAnswer, tokenizePhrase } from './answer';
import { seededShuffle } from './random';

// ── Типы шагов урока ────────────────────────────────────────────────────

export interface InfoStep {
  kind: 'info';
  id: string;
  title: string;
  text: string;
  table?: GrammarTable;
  examples?: GrammarExample[];
}
export interface LetterStep {
  kind: 'letter';
  id: string;
  letterId: string;
}
export interface WordsStep {
  kind: 'words';
  id: string;
  title?: string;
  wordIds: string[];
}
export interface FlashcardStep {
  kind: 'flashcard';
  id: string;
  wordId: string;
  reverse?: boolean;
}
export interface ChoiceStep {
  kind: 'choice';
  id: string;
  item: ChoiceItem;
  wordId?: string;
}
export interface ListenStep {
  kind: 'listen';
  id: string;
  wordId: string;
  options: string[];
  answer: number;
}
export interface MatchStep {
  kind: 'match';
  id: string;
  wordIds: string[];
}
export interface BuilderStep {
  kind: 'builder';
  id: string;
  phrase: Phrase;
  /** Лишние слова-дистракторы (id слов), которые не входят в предложение. */
  distractors: string[];
}
export interface DialogueStep {
  kind: 'dialogue';
  id: string;
  dialogueId: string;
}
export interface ReadingStep {
  kind: 'reading';
  id: string;
  readingId: string;
}

export type Step =
  | InfoStep
  | LetterStep
  | WordsStep
  | FlashcardStep
  | ChoiceStep
  | ListenStep
  | MatchStep
  | BuilderStep
  | DialogueStep
  | ReadingStep;

export type GradedStep = FlashcardStep | ChoiceStep | ListenStep | MatchStep | BuilderStep;

export function isGradedStep(step: Step): step is GradedStep {
  return (
    step.kind === 'flashcard' ||
    step.kind === 'choice' ||
    step.kind === 'listen' ||
    step.kind === 'match' ||
    step.kind === 'builder'
  );
}

export interface LessonSpec {
  id: string;
  moduleId: ModuleId | 'review';
  lessonIndex: number;
  title: string;
  subtitle: string;
  steps: Step[];
  isReview?: boolean;
}

export const LESSON_COUNT = 4;
export type RegularModuleId = Exclude<ModuleId, 'elifbe'>;

export function lessonKey(moduleId: ModuleId, lessonIndex: number): string {
  return `${moduleId}:${lessonIndex}`;
}

const REGULAR_LESSONS = [
  { title: 'Новые слова', subtitle: 'Знакомимся со словами и звучанием' },
  { title: 'Слушаем и говорим', subtitle: 'Тренируем слух, память и фразы' },
  { title: 'Грамматика и практика', subtitle: 'Разбираем правило и применяем его' },
  { title: 'Диалог и чтение', subtitle: 'Понимаем живую речь и тексты' },
];

const ELIFBE_LESSONS = [
  { title: 'Гласные звуки', subtitle: '8 гласных и первые слова' },
  { title: 'Согласные', subtitle: '16 привычных согласных' },
  { title: 'Особые звуки', subtitle: 'Q, Ğ, Ñ, C, Ç, Ş, H' },
  { title: 'Читаем слова', subtitle: 'Складываем буквы в слова' },
];

export function lessonMeta(moduleId: ModuleId, index: number): { title: string; subtitle: string } {
  const list = moduleId === 'elifbe' ? ELIFBE_LESSONS : REGULAR_LESSONS;
  return list[index] ?? list[0];
}

// ── Вспомогательные генераторы ──────────────────────────────────────────

/** Взять count элементов по кругу, без повторов внутри выборки. */
function cycleTake<T>(list: readonly T[], start: number, count: number): T[] {
  const out: T[] = [];
  const n = list.length;
  const limit = Math.min(count, n);
  for (let i = 0; i < limit; i++) out.push(list[(start + i) % n]);
  return out;
}

function pickDistractors(pool: readonly Word[], word: Word, count: number, seed: string): Word[] {
  const candidates = pool.filter((w) => w.id !== word.id && w.ru !== word.ru && w.lat !== word.lat);
  const unique = new Map<string, Word>();
  for (const w of seededShuffle(candidates, seed)) {
    if (!unique.has(w.ru)) unique.set(w.ru, w);
    if (unique.size >= count) break;
  }
  return [...unique.values()];
}

function makeChoice(word: Word, pool: readonly Word[], seed: string, reverse: boolean): ChoiceStep {
  const distractors = pickDistractors(pool, word, 3, `${seed}:d`);
  if (!reverse) {
    const options = seededShuffle([word, ...distractors], `${seed}:o`).map((w) => ({ lat: w.ru, cyr: w.ru }));
    return {
      kind: 'choice',
      id: seed,
      wordId: word.id,
      item: {
        id: seed,
        question: 'Что значит слово «{w}»?',
        options,
        answer: options.findIndex((o) => o.lat === word.ru),
        explain: `${word.lat} (${word.cyr}) — ${word.ru}`,
      },
    };
  }
  const options = seededShuffle([word, ...distractors], `${seed}:o`).map((w) => ({ lat: w.lat, cyr: w.cyr }));
  return {
    kind: 'choice',
    id: seed,
    wordId: word.id,
    item: {
      id: seed,
      question: `Как сказать по-крымскотатарски «${word.ru}»?`,
      options,
      answer: options.findIndex((o) => o.lat === word.lat),
      explain: `${word.lat} (${word.cyr}) — ${word.ru}`,
    },
  };
}

function makeListen(word: Word, pool: readonly Word[], seed: string): ListenStep {
  const distractors = pickDistractors(pool, word, 3, `${seed}:d`);
  const options = seededShuffle([word, ...distractors], `${seed}:o`).map((w) => w.ru);
  return { kind: 'listen', id: seed, wordId: word.id, options, answer: options.indexOf(word.ru) };
}

/** Подобрать лишние слова для сборки предложения: они не должны совпадать со словами фразы. */
function pickBuilderDistractors(
  phrase: Phrase,
  pool: readonly Word[],
  seed: string,
  count: number,
): string[] {
  const used = new Set(
    [...tokenizePhrase(phrase.lat), ...tokenizePhrase(phrase.cyr)].map((t) => normalizeAnswer(t)),
  );
  const candidates = [...pool, ...WORDS];
  const chosen: string[] = [];
  const seenForms = new Set<string>();
  for (const w of seededShuffle(candidates, seed)) {
    const lat = normalizeAnswer(w.lat);
    const cyr = normalizeAnswer(w.cyr);
    if (used.has(lat) || used.has(cyr) || seenForms.has(lat) || seenForms.has(cyr)) continue;
    if (chosen.includes(w.id)) continue;
    seenForms.add(lat);
    seenForms.add(cyr);
    chosen.push(w.id);
    if (chosen.length >= count) break;
  }
  return chosen;
}

function makeBuilderStep(id: string, phrase: Phrase, pool: readonly Word[], seed: string): BuilderStep {
  return { kind: 'builder', id, phrase, distractors: pickBuilderDistractors(phrase, pool, `${seed}:distractors`, 5) };
}

function quizById(id: string): ChoiceItem {
  const item = ALPHABET_QUIZ.find((q) => q.id === id);
  if (!item) throw new Error(`Не найден вопрос ${id}`);
  return item;
}

const ge = (lat: string, cyr: string, ru: string, pron?: string): GrammarExample => ({ lat, cyr, ru, pron });

// ── Модуль «Элифбе» ─────────────────────────────────────────────────────

function makeLetterStep(prefix: string, letterId: string): LetterStep {
  return { kind: 'letter', id: `${prefix}:letter:${letterId}`, letterId };
}

function buildElifbeLesson(index: number): LessonSpec {
  const prefix = `elifbe:${index}`;
  const steps: Step[] = [];
  const meta = ELIFBE_LESSONS[index];

  if (index === 0) {
    const vowels = ALPHABET.filter((l) => l.kind === 'vowel');
    steps.push({
      kind: 'info',
      id: `${prefix}:info:vowels`,
      title: 'Два алфавита — один язык',
      text: 'В крымскотатарском языке два равноправных алфавита: латиница из 31 буквы и кириллица из 37 букв. В латинице 8 гласных и 23 согласных, а звучание слов одинаковое — меняется только запись. Гласные делятся на твёрдые (a, ı, o, u) и мягкие (e, i, ö, ü): от последнего гласного в слове зависит выбор окончаний. Переключить графику можно в любой момент в настройках профиля.',
      table: {
        head: ['Латиница', 'Кириллица', 'Звук', 'Пример'],
        rows: vowels.map((l) => [l.lat, l.cyr, l.sound, `${l.example.lat} — ${l.example.cyr} — ${l.example.ru}`]),
      },
    });
    vowels.forEach((l) => steps.push(makeLetterStep(prefix, l.id)));
    steps.push({
      kind: 'words',
      id: `${prefix}:words`,
      title: 'Слова с гласными',
      wordIds: ['ana', 'ev', 'oda', 'at', 'et', 'ay', 'alma', 'on'],
    });
    steps.push({ kind: 'choice', id: `${prefix}:q1`, item: quizById('elifbe-q1') });
    steps.push({ kind: 'choice', id: `${prefix}:q2`, item: quizById('elifbe-q6') });
    steps.push({ kind: 'choice', id: `${prefix}:q3`, item: quizById('elifbe-q7') });
    ['ana', 'ev', 'ay', 'on', 'alma'].forEach((id, i) =>
      steps.push({ kind: 'flashcard', id: `${prefix}:card:${i}`, wordId: id }),
    );
  } else if (index === 1) {
    const regular = ALPHABET.filter((l) => l.group === 'regular');
    steps.push({
      kind: 'info',
      id: `${prefix}:info:consonants`,
      title: 'Согласные читаются привычно',
      text: 'Большинство согласных крымскотатарской латиницы читаются почти как русские. Исключений немного: J передаёт звук [ж], а Y — [й]. В кириллице этим буквам соответствуют привычные ж, й и другие буквы русского алфавита. Прочитайте примеры в таблице, а затем потренируйтесь на словах в конце урока.',
      table: {
        head: ['Латиница', 'Кириллица', 'Звук', 'Пример'],
        rows: regular.map((l) => [l.lat, l.cyr, l.sound, `${l.example.lat} — ${l.example.cyr} — ${l.example.ru}`]),
      },
    });
    regular.forEach((l) => steps.push(makeLetterStep(prefix, l.id)));
    steps.push({
      kind: 'words',
      id: `${prefix}:words`,
      title: 'Читаем слова',
      wordIds: ['baba', 'kitap', 'masa', 'nar', 'suv', 'sari'],
    });
    (['kitap', 'suv', 'masa'] as const).forEach((id, i) =>
      steps.push(makeChoice(getWord(id), WORDS, `${prefix}:choice:${i}`, i === 1)),
    );
    steps.push({ kind: 'match', id: `${prefix}:match`, wordIds: ['baba', 'kitap', 'masa', 'nar', 'suv'] });
  } else if (index === 2) {
    const special = ALPHABET.filter((l) => l.group === 'special');
    steps.push({
      kind: 'info',
      id: `${prefix}:info:special`,
      title: 'Семь особых согласных',
      text: 'Эти буквы требуют внимания. C — слитное [дж], Ç — [ч], Ş — [ш]. Q — глубокое гортанное [к], Ğ — гортанное [г], Ñ — носовое [нг]; буквы Ğ и Ñ никогда не стоят в начале слова. H — лёгкий выдох [х]. В кириллице им соответствуют диграфы дж, гъ, къ, нъ и буквы ч, ш, х.',
      table: {
        head: ['Латиница', 'Кириллица', 'Звук', 'Пример'],
        rows: special.map((l) => [l.lat, l.cyr, l.sound, `${l.example.lat} — ${l.example.cyr} — ${l.example.ru}`]),
      },
    });
    special.forEach((l) => steps.push(makeLetterStep(prefix, l.id)));
    steps.push({
      kind: 'words',
      id: `${prefix}:words`,
      title: 'Слова с особыми звуками',
      wordIds: ['chay', 'qave', 'qar', 'qush', 'sheker', 'dagh', 'deniz', 'yaghmur'],
    });
    ['elifbe-q2', 'elifbe-q3', 'elifbe-q4', 'elifbe-q5', 'elifbe-q8', 'elifbe-q9', 'elifbe-q10'].forEach((qid, i) =>
      steps.push({ kind: 'choice', id: `${prefix}:q:${i}`, item: quizById(qid) }),
    );
    ['chay', 'qave', 'deniz', 'sheker'].forEach((id, i) =>
      steps.push({ kind: 'flashcard', id: `${prefix}:card:${i}`, wordId: id }),
    );
  } else {
    steps.push({
      kind: 'info',
      id: `${prefix}:info:reading`,
      title: 'Как читать слова',
      text: 'Читайте слова по слогам и следите за последним гласным: от него зависит звучание окончаний. Буква Â («а с домиком») встречается в заимствованиях и смягчает предшествующий согласный: selâm — селям. Звука [ц] в исконных крымскотатарских словах нет, а в заимствованиях он передаётся сочетанием ts: tsirk — цирк, tsement — цемент.',
      examples: [ge('Elifbe', 'Элифбе', 'алфавит', 'элифбе'), ge('Lale', 'Лале', 'тюльпан', 'лале'), ge('Qırım', 'Къырым', 'Крым', 'къырым')],
    });
    steps.push({
      kind: 'words',
      id: `${prefix}:words`,
      title: 'Первые прочитанные слова',
      wordIds: [...ALPHABET_READING_WORDS],
    });
    steps.push({ kind: 'match', id: `${prefix}:match`, wordIds: ['alma', 'balyq', 'qush', 'qar', 'gol'] });
    ['deniz', 'jyldyz', 'at', 'alma'].forEach((id, i) =>
      steps.push(makeListen(getWord(id), WORDS, `${prefix}:listen:${i}`)),
    );
    ['alma', 'qush', 'gol', 'deniz'].forEach((id, i) =>
      steps.push(makeChoice(getWord(id), WORDS, `${prefix}:choice:${i}`, i % 2 === 1)),
    );
    ['gol', 'deniz', 'jyldyz', 'at'].forEach((id, i) =>
      steps.push({ kind: 'flashcard', id: `${prefix}:card:${i}`, wordId: id }),
    );
  }

  return { id: prefix, moduleId: 'elifbe', lessonIndex: index, title: meta.title, subtitle: meta.subtitle, steps };
}

// ── Обычные модули ──────────────────────────────────────────────────────

function buildRegularLesson(moduleId: RegularModuleId, index: number): LessonSpec {
  const prefix = `${moduleId}:${index}`;
  const steps: Step[] = [];
  const words = wordsOfModule(moduleId);
  // Один и тот же порядок слов во всех уроках модуля помогает распределить
  // практику так, чтобы за четыре урока встретились все слова модуля.
  const order = seededShuffle(words, `${moduleId}:order`);
  const n = order.length;
  const pool = words;
  const meta = REGULAR_LESSONS[index];

  if (index === 0) {
    steps.push({ kind: 'words', id: `${prefix}:words`, title: 'Слова урока', wordIds: words.map((w) => w.id) });
    const cover = cycleTake(order, 0, Math.min(n, 18));
    const cards = cover.slice(0, Math.min(8, cover.length));
    const choices = cover.slice(cards.length, cards.length + 5);
    const listens = cover.slice(cards.length + choices.length, cards.length + choices.length + 5);
    cards.forEach((w, i) =>
      steps.push({ kind: 'flashcard', id: `${prefix}:card:${i}`, wordId: w.id }),
    );
    choices.forEach((w, i) =>
      steps.push(makeChoice(w, pool, `${prefix}:choice:${i}`, i % 2 === 1)),
    );
    listens.forEach((w, i) =>
      steps.push(makeListen(w, pool, `${prefix}:listen:${i}`)),
    );
  } else if (index === 1) {
    cycleTake(order, 23, 4).forEach((w, i) =>
      steps.push({ kind: 'flashcard', id: `${prefix}:card:${i}`, wordId: w.id, reverse: i % 2 === 1 }),
    );
    cycleTake(order, 27, 4).forEach((w, i) => steps.push(makeListen(w, pool, `${prefix}:listen:${i}`)));
    cycleTake(order, 31, 3).forEach((w, i) => steps.push(makeChoice(w, pool, `${prefix}:choice:${i}`, i % 2 === 0)));
    seededShuffle(PHRASES[moduleId], `${prefix}:phrases`)
      .slice(0, 3)
      .forEach((phrase, i) =>
        steps.push(makeBuilderStep(`${prefix}:builder:${i}`, phrase, pool, `${prefix}:builder:${i}`)),
      );
    steps.push({
      kind: 'match',
      id: `${prefix}:match`,
      wordIds: cycleTake(order, 18, 5).map((w) => w.id),
    });
    cycleTake(order, 34, 3).forEach((w, i) =>
      steps.push({ kind: 'flashcard', id: `${prefix}:cardend:${i}`, wordId: w.id }),
    );
  } else if (index === 2) {
    const grammar = getGrammar(MODULE_MAP[moduleId].grammarIds[0]);
    grammar.sections.forEach((section, i) =>
      steps.push({
        kind: 'info',
        id: `${prefix}:info:${i}`,
        title: section.heading ?? grammar.title,
        text: section.text,
        table: section.table,
        examples: section.examples,
      }),
    );
    seededShuffle(MODULE_QUIZ[moduleId], `${prefix}:quiz`).forEach((item, i) =>
      steps.push({ kind: 'choice', id: `${prefix}:quiz:${i}`, item }),
    );
    seededShuffle(PHRASES[moduleId], `${prefix}:phrases`)
      .slice(0, 2)
      .forEach((phrase, i) =>
        steps.push(makeBuilderStep(`${prefix}:builder:${i}`, phrase, pool, `${prefix}:builder:${i}`)),
      );
    cycleTake(order, 4, 3).forEach((w, i) =>
      steps.push({ kind: 'flashcard', id: `${prefix}:card:${i}`, wordId: w.id }),
    );
    cycleTake(order, 11, 3).forEach((w, i) => steps.push(makeListen(w, pool, `${prefix}:listen:${i}`)));
  } else {
    const dialogueId = MODULE_DIALOGUE[moduleId];
    const readingId = MODULE_READING[moduleId];
    if (dialogueId) {
      const dialogue = getDialogue(dialogueId);
      steps.push({ kind: 'dialogue', id: `${prefix}:dialogue`, dialogueId });
      dialogue.quiz.forEach((item, i) => steps.push({ kind: 'choice', id: `${prefix}:dlgq:${i}`, item }));
    }
    if (readingId) {
      const reading = getReading(readingId);
      steps.push({ kind: 'reading', id: `${prefix}:reading`, readingId });
      reading.questions.forEach((item, i) => steps.push({ kind: 'choice', id: `${prefix}:rdq:${i}`, item }));
    }
    if (dialogueId && readingId) {
      cycleTake(order, 8, 3).forEach((w, i) => steps.push(makeListen(w, pool, `${prefix}:listen:${i}`)));
      steps.push({ kind: 'match', id: `${prefix}:match`, wordIds: cycleTake(order, 12, 4).map((w) => w.id) });
      cycleTake(order, 16, 3).forEach((w, i) =>
        steps.push({ kind: 'flashcard', id: `${prefix}:card:${i}`, wordId: w.id }),
      );
    } else if (!dialogueId && !readingId) {
      seededShuffle(MODULE_QUIZ[moduleId], `${prefix}:quiz`)
        .slice(0, 3)
        .forEach((item, i) => steps.push({ kind: 'choice', id: `${prefix}:quiz:${i}`, item }));
      seededShuffle(PHRASES[moduleId], `${prefix}:phrases`)
        .slice(0, 2)
        .forEach((phrase, i) =>
          steps.push(makeBuilderStep(`${prefix}:builder:${i}`, phrase, pool, `${prefix}:builder:${i}`)),
        );
      cycleTake(order, 5, 4).forEach((w, i) => steps.push(makeListen(w, pool, `${prefix}:listen:${i}`)));
      steps.push({ kind: 'match', id: `${prefix}:match`, wordIds: cycleTake(order, 9, 5).map((w) => w.id) });
      cycleTake(order, 0, 3).forEach((w, i) =>
        steps.push({ kind: 'flashcard', id: `${prefix}:card:${i}`, wordId: w.id }),
      );
    } else {
      steps.push({ kind: 'match', id: `${prefix}:match`, wordIds: cycleTake(order, 4, 5).map((w) => w.id) });
      cycleTake(order, 0, 3).forEach((w, i) => steps.push(makeListen(w, pool, `${prefix}:listen:${i}`)));
      cycleTake(order, 1, 2).forEach((w, i) =>
        steps.push({ kind: 'flashcard', id: `${prefix}:card:${i}`, wordId: w.id }),
      );
    }
  }

  return {
    id: prefix,
    moduleId,
    lessonIndex: index,
    title: meta.title,
    subtitle: meta.subtitle,
    steps,
  };
}

const cache = new Map<string, LessonSpec>();

/** Сгенерировать урок модуля (детерминированно, с кэшированием). */
export function generateLesson(moduleId: ModuleId, index: number): LessonSpec {
  if (!Number.isInteger(index) || index < 0 || index >= LESSON_COUNT) {
    throw new RangeError(`Неверный номер урока: ${index}`);
  }
  const key = `${moduleId}:${index}`;
  const cached = cache.get(key);
  if (cached) return cached;
  const spec = moduleId === 'elifbe' ? buildElifbeLesson(index) : buildRegularLesson(moduleId, index);
  cache.set(key, spec);
  return spec;
}

// ── Повторение по SRS ───────────────────────────────────────────────────

/** Собрать урок повторения из слов, которые пора освежить. */
export function generateReviewLesson(dueIds: readonly string[], today: string): LessonSpec {
  const ids = dueIds.slice(0, 10);
  const steps: Step[] = [
    {
      kind: 'info',
      id: `review:${today}:info`,
      title: 'Повторение',
      text: 'Эти слова пора освежить: алгоритм интервального повторения подобрал их по вашему прогрессу. Отвечайте честно — правильные ответы увеличивают интервал, а ошибки возвращают слово в сегодняшнюю тренировку.',
    },
  ];
  ids.forEach((id, i) => {
    const word = getWord(id);
    if (i % 3 === 2) {
      steps.push(makeListen(word, WORDS, `review:${today}:${i}:listen`));
    } else {
      steps.push(makeChoice(word, WORDS, `review:${today}:${i}:choice`, i % 2 === 1));
    }
    steps.push({ kind: 'flashcard', id: `review:${today}:${i}:card`, wordId: id });
  });
  return {
    id: `review:${today}`,
    moduleId: 'review',
    lessonIndex: 0,
    title: 'Повторение слов',
    subtitle: ids.length > 0 ? `Сегодня к повторению: ${ids.length}` : 'Сейчас всё повторено',
    steps,
    isReview: true,
  };
}

// ── Прогресс по урокам ──────────────────────────────────────────────────

export function gradedSteps(spec: LessonSpec): GradedStep[] {
  return spec.steps.filter(isGradedStep);
}

/** Первый непройденный урок в рекомендуемом порядке. */
export function getNextLesson(
  completed: Record<string, true>,
): { moduleId: ModuleId; lessonIndex: number } | null {
  for (const mod of MODULES) {
    for (let i = 0; i < LESSON_COUNT; i++) {
      if (!completed[lessonKey(mod.id, i)]) return { moduleId: mod.id, lessonIndex: i };
    }
  }
  return null;
}

export function completedInModule(completed: Record<string, true>, moduleId: ModuleId): number {
  let count = 0;
  for (let i = 0; i < LESSON_COUNT; i++) if (completed[lessonKey(moduleId, i)]) count++;
  return count;
}
