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
  WORD_MAP,
  WORDS,
  exercisesForTopic,
  getDialogue,
  getGrammar,
  getReading,
  getWord,
  wordsOfModule,
} from '../data';
import type { ChoiceItem, GapExercise, GrammarExample, GrammarTable, ModuleId, Phrase, Word } from '../data/types';
import {
  normalizeAnswer,
  promptRussianTranslation,
  russianTranslationChoices,
  tokenizePhrase,
  translationsOverlap,
} from './answer';
import { hashString, seededShuffle } from './random';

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
  /** Все правильные варианты (например, синонимы перевода «яхшы»). */
  answers?: number[];
}
/** Письменный перевод: показано слово на крымскотатарском, нужно написать перевод по-русски. */
export interface TypingStep {
  kind: 'typing';
  id: string;
  wordId: string;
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
  /** Всего плиток в наборе: слова фразы и дистракторы вместе (5–7 по уровню). */
  tiles: number;
}
/** Соберите слово из перемешанных букв: показан перевод по-русски. */
export interface SpellStep {
  kind: 'spell';
  id: string;
  wordId: string;
}
/** Письменный перевод фразы с русского на крымскотатарский. */
export interface TranslateStep {
  kind: 'translate';
  id: string;
  phrase: Phrase;
}
/** Грамматический тренажёр: пропуск в предложении и выбор нужной формы или аффикса. */
export interface GapStep {
  kind: 'gap';
  id: string;
  exercise: GapExercise;
}
export type LessonGameKind = 'flashcards' | 'pairs' | 'quiz' | 'truefalse' | 'scramble' | 'memory';
/** Мини-игра внутри урока: слова берутся из текущего модуля. */
export interface GameStep {
  kind: 'game';
  id: string;
  game: LessonGameKind;
  wordIds: string[];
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
  | TypingStep
  | SpellStep
  | TranslateStep
  | GapStep
  | MatchStep
  | BuilderStep
  | GameStep
  | DialogueStep
  | ReadingStep;

export type GradedStep =
  | FlashcardStep
  | ChoiceStep
  | ListenStep
  | TypingStep
  | SpellStep
  | TranslateStep
  | GapStep
  | MatchStep
  | BuilderStep
  | GameStep;

export function isGradedStep(step: Step): step is GradedStep {
  return (
    step.kind === 'flashcard' ||
    step.kind === 'choice' ||
    step.kind === 'listen' ||
    step.kind === 'typing' ||
    step.kind === 'spell' ||
    step.kind === 'translate' ||
    step.kind === 'gap' ||
    step.kind === 'match' ||
    step.kind === 'builder' ||
    step.kind === 'game'
  );
}

export interface LessonSpec {
  id: string;
  moduleId: ModuleId | 'review' | 'practice';
  lessonIndex: number;
  title: string;
  subtitle: string;
  steps: Step[];
  isReview?: boolean;
  isPractice?: boolean;
}

/**
 * Количество уроков в каждом модуле: от 6 до 10, в зависимости от объёма
 * и сложности темы. Внутри модуля уроки разные по набору игр и слов.
 */
export const LESSON_COUNTS: Record<ModuleId, number> = {
  elifbe: 6,
  selam: 7,
  tanisuv: 8,
  qoranta: 8,
  sayilar: 9,
  renkler: 7,
  ash: 10,
  ev: 8,
  tabiat: 10,
  vaqit: 9,
  ten: 9,
  kiyim: 8,
  yol: 9,
  sheer: 9,
  kesp: 9,
  mevsim: 8,
  oquv: 9,
  hisler: 8,
  kultura: 8,
  tarih: 9,
  cografiya: 8,
  tehnologiya: 8,
  restoran: 9,
  sport: 8,
  tatil: 9,
  bag: 7,
  maliye: 8,
  dunya: 9,
};

export const MIN_LESSON_COUNT = 6;
export const MAX_LESSON_COUNT = 10;

export function lessonCount(moduleId: ModuleId): number {
  return LESSON_COUNTS[moduleId];
}

export function totalLessonCount(): number {
  return MODULES.reduce((sum, mod) => sum + lessonCount(mod.id), 0);
}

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

const EXTRA_REGULAR_LESSONS = [
  { title: 'Игры со словами', subtitle: 'Закрепляем слова в мини-играх' },
  { title: 'Слова и фразы', subtitle: 'Собираем предложения и тренируем слух' },
  { title: 'Чтение и перевод', subtitle: 'Узнаём слова в живом контексте' },
  { title: 'Тренировка памяти', subtitle: 'Карточки, пары и быстрый выбор' },
  { title: 'Повторение и смекалка', subtitle: 'Смешанные задания без повторов' },
  { title: 'Слушаем и играем', subtitle: 'Аудирование и игра «Догърумы?»' },
];

const ELIFBE_LESSONS = [
  { title: 'Гласные звуки', subtitle: '8 гласных и первые слова' },
  { title: 'Согласные', subtitle: '16 привычных согласных' },
  { title: 'Особые звуки', subtitle: 'Q, Ğ, Ñ, C, Ç, Ş, H' },
  { title: 'Читаем слова', subtitle: 'Складываем буквы в слова' },
  { title: 'Играем с буквами', subtitle: 'Пары, слова и быстрый выбор' },
  { title: 'Чтение и игра', subtitle: 'Закрепляем чтение в мини-игре' },
];

export function lessonMeta(moduleId: ModuleId, index: number): { title: string; subtitle: string } {
  if (moduleId === 'elifbe') return ELIFBE_LESSONS[index] ?? ELIFBE_LESSONS[0];
  if (index < REGULAR_LESSONS.length) return REGULAR_LESSONS[index] ?? REGULAR_LESSONS[0];
  return EXTRA_REGULAR_LESSONS[(index - REGULAR_LESSONS.length) % EXTRA_REGULAR_LESSONS.length];
}

// ── Вспомогательные генераторы ──────────────────────────────────────────

/** Взять count элементов по кругу, без повторов внутри выборки. */
function cycleTake<T>(list: readonly T[], start: number, count: number): T[] {
  const out: T[] = [];
  const n = list.length;
  if (n === 0) return out;
  const limit = Math.min(count, n);
  for (let i = 0; i < limit; i++) out.push(list[(start + i) % n]);
  return out;
}

/** Варианты перевода для вариантов ответа: каждый синоним — отдельный правильный ответ. */
function russianOptionVariants(word: Word, max = 4): string[] {
  const choices = russianTranslationChoices(word.ru, word.altRu);
  const labels = (choices.length > 0 ? choices : [word.ru])
    .slice(0, max)
    .map((label) => capitalizeRu(label));
  return [...new Map(labels.map((label) => [normalizeAnswer(label), label])).values()];
}

function capitalizeRu(text: string): string {
  const clean = text.trim();
  return clean ? clean.charAt(0).toUpperCase() + clean.slice(1) : clean;
}

function pickDistractors(pool: readonly Word[], word: Word, count: number, seed: string): Word[] {
  const candidates = seededShuffle(
    pool.filter((w) => w.id !== word.id && w.lat !== word.lat && !translationsOverlap(w, word)),
    seed,
  );
  const unique = new Map<string, Word>();
  for (const w of candidates) {
    const label = russianOptionVariants(w, 1)[0] ?? w.ru;
    const key = normalizeAnswer(label);
    if (!key || unique.has(key)) continue;
    unique.set(key, w);
    if (unique.size >= count) break;
  }
  return [...unique.values()];
}

function makeChoice(word: Word, pool: readonly Word[], seed: string, reverse: boolean): ChoiceStep {
  if (!reverse) {
    // У слова может быть несколько равноправных переводов: каждый выводится
    // отдельным вариантом, и любой из них считается правильным.
    const correctOptions = russianOptionVariants(word).map((label) => ({
      option: { lat: label, cyr: label },
      correct: true,
    }));
    const fillers = pickDistractors(pool, word, Math.max(0, 4 - correctOptions.length), `${seed}:d`);
    const seen = new Set(correctOptions.map((x) => normalizeAnswer(x.option.lat)));
    const raw = [...correctOptions];
    for (const d of fillers) {
      const label = russianOptionVariants(d, 1)[0] ?? d.ru;
      const norm = normalizeAnswer(label);
      if (!norm || seen.has(norm)) continue;
      seen.add(norm);
      raw.push({ option: { lat: label, cyr: label }, correct: false });
    }
    const mixed = seededShuffle(raw, `${seed}:o`);
    const options = mixed.map((x) => x.option);
    const answers = mixed.map((x, i) => (x.correct ? i : -1)).filter((i) => i >= 0);
    return {
      kind: 'choice',
      id: seed,
      wordId: word.id,
      item: {
        id: seed,
        question: 'Что значит слово «{w}»?',
        options,
        answer: answers[0] ?? 0,
        answers,
        explain: `${word.lat} (${word.cyr}) — ${word.ru}`,
      },
    };
  }
  const distractors = pickDistractors(pool, word, 3, `${seed}:d`);
  const options = seededShuffle([word, ...distractors], `${seed}:o`).map((w) => ({ lat: w.lat, cyr: w.cyr }));
  return {
    kind: 'choice',
    id: seed,
    wordId: word.id,
    item: {
      id: seed,
      question: `Как сказать по-крымскотатарски «${promptRussianTranslation(word)}»?`,
      options,
      answer: options.findIndex((o) => o.lat === word.lat),
      explain: `${word.lat} (${word.cyr}) — ${word.ru}`,
    },
  };
}

/** Подходит ли слово для письменного перевода: короткий перевод без пояснений. */
export function isTypingWord(word: Word): boolean {
  const noNotes = !/[\/()…?!0-9]/.test(word.ru) && !word.ru.includes('…');
  const singleLat = word.lat.trim().split(/\s+/).length === 1 && !word.lat.includes('…');
  const singleCyr = word.cyr.trim().split(/\s+/).length === 1 && !word.cyr.includes('…');
  return noNotes && singleLat && singleCyr && word.ru.trim().length > 0;
}

function makeListen(word: Word, pool: readonly Word[], seed: string): ListenStep {
  const correctOptions = russianOptionVariants(word).map((label) => ({ label, correct: true }));
  const fillers = pickDistractors(pool, word, Math.max(0, 4 - correctOptions.length), `${seed}:d`);
  const seen = new Set(correctOptions.map((x) => normalizeAnswer(x.label)));
  const raw = [...correctOptions];
  for (const d of fillers) {
    const label = russianOptionVariants(d, 1)[0] ?? d.ru;
    const norm = normalizeAnswer(label);
    if (!norm || seen.has(norm)) continue;
    seen.add(norm);
    raw.push({ label, correct: false });
  }
  const mixed = seededShuffle(raw, `${seed}:o`);
  const options = mixed.map((x) => x.label);
  const answers = mixed.map((x, i) => (x.correct ? i : -1)).filter((i) => i >= 0);
  return { kind: 'listen', id: seed, wordId: word.id, options, answer: answers[0] ?? 0, answers };
}

/** Убрать восклицательные знаки из фраз для сборки предложения. */
function stripExclamation(text: string): string {
  return text.replace(/!+/g, '').replace(/\s{2,}/g, ' ').trim();
}

function cleanPhrase(phrase: Phrase): Phrase {
  return {
    ...phrase,
    lat: stripExclamation(phrase.lat),
    cyr: stripExclamation(phrase.cyr),
    ru: stripExclamation(phrase.ru),
  };
}

/** Подобрать лишние слова для сборки предложения: они не должны совпадать со словами фразы
 * и со словами, которые уже встречались в заданиях этого урока. */
function pickBuilderDistractors(
  phrase: Phrase,
  pool: readonly Word[],
  seed: string,
  count: number,
  excludedIds: ReadonlySet<string> = new Set(),
): string[] {
  const used = new Set(
    [...tokenizePhrase(phrase.lat), ...tokenizePhrase(phrase.cyr)].map((t) => normalizeAnswer(t)),
  );
  const candidates = [...pool, ...WORDS].filter((w) => !excludedIds.has(w.id));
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

/** Базовое число плиток в наборе для сборки (5): слова предложения и лишние слова вместе. */
export const BUILDER_TILES = 5;

/** Уровень сложности модуля: 1 — начало курса, 2 — середина, 3 — продвинутый этап. */
export function moduleTier(moduleId: RegularModuleId): 1 | 2 | 3 {
  const order = MODULE_MAP[moduleId].order;
  if (order <= 8) return 1;
  if (order <= 16) return 2;
  return 3;
}

/** Число плиток для сборки растёт вместе с уровнем: 5, 6 или 7. */
export function builderTileCount(moduleId: RegularModuleId): number {
  return BUILDER_TILES + moduleTier(moduleId) - 1;
}

/** Слово из одних букв, которое можно собрать из перемешанных букв. */
export function isSpellableWord(word: Word): boolean {
  return /^[A-Za-zÇĞİÖŞÜÂçğıöşüâ]+$/.test(word.lat) && word.lat.length >= 3 && word.lat.length <= 12;
}

function makeBuilderStep(
  id: string,
  phrase: Phrase,
  pool: readonly Word[],
  seed: string,
  excludedIds: ReadonlySet<string> = new Set(),
  tiles: number = BUILDER_TILES,
): BuilderStep {
  const clean = cleanPhrase(phrase);
  const tokens = tokenizePhrase(clean.lat);
  const extra = Math.max(0, tiles - tokens.length);
  return {
    kind: 'builder',
    id,
    phrase: clean,
    distractors: extra > 0 ? pickBuilderDistractors(clean, pool, `${seed}:distractors`, extra, excludedIds) : [],
    tiles,
  };
}

function makeGameStep(id: string, game: LessonGameKind, words: readonly Word[], count = 6): GameStep {
  const pool = game === 'scramble' ? words.filter(isSpellableWord) : words;
  return { kind: 'game', id, game, wordIds: uniqueByRu(pool, count).map((w) => w.id) };
}

function uniqueByRu(words: readonly Word[], count: number): Word[] {
  const seen = new Set<string>();
  const out: Word[] = [];
  for (const w of words) {
    if (seen.has(w.ru)) continue;
    seen.add(w.ru);
    out.push(w);
    if (out.length >= count) break;
  }
  return out;
}

/** Фокусные слова урока: до 16 разных слов, окно равномерно сдвигается по модулю. */
function focusWords(order: readonly Word[], moduleId: RegularModuleId, index: number, count = 16): Word[] {
  const n = order.length;
  if (n === 0) return [];
  const start = Math.floor((index * n) / lessonCount(moduleId)) % n;
  const picked: Word[] = [];
  const seenRu = new Set<string>();
  const seenId = new Set<string>();
  // Сначала берём по кругу, затем при необходимости добираем остальные слова модуля.
  for (const w of [...cycleTake(order, start, count), ...order]) {
    if (seenId.has(w.id) || seenRu.has(w.ru)) continue;
    seenId.add(w.id);
    seenRu.add(w.ru);
    picked.push(w);
    if (picked.length >= count) break;
  }
  return picked;
}

/** Фразы для сборки: в каждом уроке свой набор без повторов внутри урока. */
function lessonPhrases(
  moduleId: RegularModuleId,
  index: number,
  count: number,
  maxTokens: number = BUILDER_TILES,
): Phrase[] {
  const pool = seededShuffle(PHRASES[moduleId], `${moduleId}:phrases`).filter(
    (p) => tokenizePhrase(stripExclamation(p.lat)).length <= maxTokens,
  );
  const out: Phrase[] = [];
  for (let k = 0; k < pool.length && out.length < count; k++) {
    const phrase = pool[(index * count + k) % pool.length];
    if (!out.some((p) => p.lat === phrase.lat && p.ru === phrase.ru)) out.push(phrase);
  }
  return out;
}

function pluralLessonIndexes(count: number): number[] {
  return Array.from({ length: count }, (_, i) => i);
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
  const meta = lessonMeta('elifbe', index);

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
    ['ana', 'ev', 'ay', 'on'].forEach((id, i) =>
      steps.push({ kind: 'flashcard', id: `${prefix}:card:${i}`, wordId: id }),
    );
    steps.push(makeGameStep(`${prefix}:game`, 'pairs', ['at', 'et', 'oda', 'alma'].map(getWord)));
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
    steps.push({ kind: 'match', id: `${prefix}:match`, wordIds: ['baba', 'nar', 'qush', 'gol'] });
    ['kitap', 'suv', 'masa'].forEach((id, i) =>
      steps.push(makeChoice(getWord(id), WORDS, `${prefix}:choice:${i}`, i === 1)),
    );
    steps.push(makeListen(getWord('qar'), WORDS, `${prefix}:listen`));
    ['sari', 'jyldyz'].forEach((id, i) =>
      steps.push({ kind: 'flashcard', id: `${prefix}:card:${i}`, wordId: id }),
    );
    steps.push(makeGameStep(`${prefix}:game`, 'flashcards', ['alma', 'deniz', 'at', 'ev', 'qave', 'chay'].map(getWord)));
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
    steps.push(makeGameStep(`${prefix}:game`, 'quiz', ['chay', 'qave', 'deniz', 'sheker'].map(getWord)));
    steps.push(makeListen(getWord('dagh'), WORDS, `${prefix}:listen:0`));
    steps.push({ kind: 'flashcard', id: `${prefix}:card:0`, wordId: 'yaghmur' });
  } else if (index === 3) {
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
    steps.push({ kind: 'match', id: `${prefix}:match`, wordIds: ['alma', 'balyq', 'qush', 'qar'] });
    steps.push(makeGameStep(`${prefix}:game`, 'truefalse', ['gol', 'deniz', 'jyldyz', 'at', 'masa', 'baba'].map(getWord)));
    ['ev', 'on', 'ay'].forEach((id, i) =>
      steps.push(makeChoice(getWord(id), WORDS, `${prefix}:choice:${i}`, i % 2 === 1)),
    );
    steps.push(makeListen(getWord('ana'), WORDS, `${prefix}:listen`));
    ['kitap', 'suv'].forEach((id, i) =>
      steps.push({ kind: 'flashcard', id: `${prefix}:card:${i}`, wordId: id }),
    );
  } else if (index === 4) {
    steps.push({
      kind: 'info',
      id: `${prefix}:info:games`,
      title: 'Играем с буквами',
      text: 'Слова из первых уроков легко запомнить в игре. Сопоставьте слово и перевод, соберите пары в мини-игре «Паралар» и ответьте на вопросы о чтении. Старайтесь не подглядывать в подсказки — так слова запоминаются надёжнее.',
    });
    steps.push({ kind: 'match', id: `${prefix}:match`, wordIds: ['alma', 'qush', 'qar', 'gol'] });
    steps.push(makeGameStep(`${prefix}:game`, 'pairs', ['deniz', 'jyldyz', 'at', 'ev'].map(getWord)));
    ['kitap', 'suv', 'masa', 'baba'].forEach((id, i) => {
      if (i % 3 === 0) steps.push(makeListen(getWord(id), WORDS, `${prefix}:listen:${i}`));
      else if (i % 3 === 1) steps.push(makeChoice(getWord(id), WORDS, `${prefix}:choice:${i}`, false));
      else steps.push({ kind: 'flashcard', id: `${prefix}:card:${i}`, wordId: id });
    });
    ['chay', 'qave'].forEach((id, i) =>
      steps.push({ kind: 'flashcard', id: `${prefix}:extra:${i}`, wordId: id }),
    );
    steps.push(makeListen(getWord('sheker'), WORDS, `${prefix}:listen:extra`));
  } else {
    steps.push({
      kind: 'info',
      id: `${prefix}:info:final`,
      title: 'Чтение и игра',
      text: 'Закрепите алфавит: прочитайте слова, найдите перевод и проверьте себя в викторине. Если что-то забылось, вернитесь к урокам с буквами — их можно проходить повторно в любое время.',
    });
    steps.push({
      kind: 'words',
      id: `${prefix}:words`,
      title: 'Слова для чтения',
      wordIds: [...ALPHABET_READING_WORDS],
    });
    steps.push({ kind: 'match', id: `${prefix}:match`, wordIds: ['chay', 'qave', 'sheker', 'dagh'] });
    steps.push(makeGameStep(`${prefix}:game`, 'quiz', ['qush', 'deniz', 'alma', 'gol', 'balyq', 'jyldyz'].map(getWord)));
    ['kitap', 'suv', 'masa', 'nar'].forEach((id, i) => {
      if (i % 3 === 0) steps.push({ kind: 'flashcard', id: `${prefix}:card:${i}`, wordId: id });
      else if (i % 3 === 1) steps.push(makeChoice(getWord(id), WORDS, `${prefix}:choice:${i}`, true));
      else steps.push(makeListen(getWord(id), WORDS, `${prefix}:listen:${i}`));
    });
    seededShuffle(ALPHABET_QUIZ, `${prefix}:quiz`)
      .slice(0, 3)
      .forEach((item, i) => steps.push({ kind: 'choice', id: `${prefix}:quiz:${i}`, item }));
  }

  return { id: prefix, moduleId: 'elifbe', lessonIndex: index, title: meta.title, subtitle: meta.subtitle, steps };
}

// ── Обычные модули ──────────────────────────────────────────────────────

const GAME_ROTATION: LessonGameKind[] = ['flashcards', 'pairs', 'quiz', 'truefalse'];
const GAME_ROTATION_TIER2: LessonGameKind[] = [...GAME_ROTATION, 'scramble'];
const GAME_ROTATION_TIER3: LessonGameKind[] = [...GAME_ROTATION_TIER2, 'memory'];

/** Набор мини-игр растёт по мере продвижения: новые игры появляются на поздних этапах. */
export function gameRotation(moduleId: RegularModuleId): LessonGameKind[] {
  const tier = moduleTier(moduleId);
  if (tier === 1) return GAME_ROTATION;
  if (tier === 2) return GAME_ROTATION_TIER2;
  return GAME_ROTATION_TIER3;
}

function gradedTarget(moduleId: RegularModuleId, index: number): number {
  const tier = moduleTier(moduleId);
  const base = 6 + (tier - 1) + ((index * 2 + MODULE_MAP[moduleId].order + hashString(moduleId)) % 3);
  if (index === 2) return Math.max(9, base);
  if (index === 3 && (MODULE_DIALOGUE[moduleId] || MODULE_READING[moduleId])) return Math.max(8, base);
  return base;
}

/** Подобрать упражнения-пропуски по теме грамматики для урока. */
function pickGapSteps(topicId: string, seed: string, count: number): GapStep[] {
  return seededShuffle(exercisesForTopic(topicId), `${seed}:${topicId}`)
    .slice(0, count)
    .map((exercise, i) => ({ kind: 'gap', id: `${seed}:gap:${i}`, exercise }));
}

function wordIdsOfGraded(step: Step): string[] {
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
    case 'gap':
    case 'translate':
    default:
      return [];
  }
}

function buildRegularLesson(moduleId: RegularModuleId, index: number): LessonSpec {
  const prefix = `${moduleId}:${index}`;
  const steps: Step[] = [];
  const words = wordsOfModule(moduleId);
  const order = seededShuffle(words, `${moduleId}:order`);
  const pool = words;
  const meta = lessonMeta(moduleId, index);
  const target = gradedTarget(moduleId, index);
  const tier = moduleTier(moduleId);
  const gameCount = 4 + (tier - 1);
  const tiles = builderTileCount(moduleId);
  const focus = focusWords(order, moduleId, index);
  const matchWords = focus.slice(0, 4);
  const gameWords = focus.slice(4, 10);
  const individualWords = focus.slice(10);

  // Базовые шаги урока: слова, грамматика, диалог и чтение.
  if (index === 0) {
    steps.push({ kind: 'words', id: `${prefix}:words`, title: 'Слова урока', wordIds: words.map((w) => w.id) });
  }

  if (index === 2) {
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
  } else if (index === 4 && MODULE_MAP[moduleId].grammarIds[1]) {
    const grammar = getGrammar(MODULE_MAP[moduleId].grammarIds[1]);
    grammar.sections.forEach((section, i) =>
      steps.push({
        kind: 'info',
        id: `${prefix}:info:second:${i}`,
        title: section.heading ?? grammar.title,
        text: section.text,
        table: section.table,
        examples: section.examples,
      }),
    );
  }

  const graded: Step[] = [];
  const usedWordIds = new Set<string>();
  const remember = (step: Step) => {
    if (!isGradedStep(step)) return;
    for (const id of wordIdsOfGraded(step)) usedWordIds.add(id);
  };
  const add = (step: GradedStep) => {
    graded.push(step);
    remember(step);
  };

  if (index === 3) {
    const dialogueId = MODULE_DIALOGUE[moduleId];
    const readingId = MODULE_READING[moduleId];
    if (dialogueId) {
      const dialogue = getDialogue(dialogueId);
      steps.push({ kind: 'dialogue', id: `${prefix}:dialogue`, dialogueId });
      dialogue.quiz.forEach((item, i) =>
        add({ kind: 'choice', id: `${prefix}:dlgq:${i}`, item }),
      );
    }
    if (readingId) {
      const reading = getReading(readingId);
      steps.push({ kind: 'reading', id: `${prefix}:reading`, readingId });
      reading.questions.forEach((item, i) =>
        add({ kind: 'choice', id: `${prefix}:rdq:${i}`, item }),
      );
    }
  }

  // В уроке грамматики вопросы модуля входят целиком (их пять).
  const moduleQuiz = MODULE_QUIZ[moduleId];
  if (index === 2) {
    seededShuffle(moduleQuiz, `${prefix}:quiz`).forEach((item, i) =>
      add({ kind: 'choice', id: `${prefix}:quiz:${i}`, item }),
    );
  }

  // Урок 2 практикует первую тему грамматики модуля, урок 5 — вторую (если она есть).
  const gapTopicId =
    index === 2
      ? MODULE_MAP[moduleId].grammarIds[0]
      : index === 4
        ? MODULE_MAP[moduleId].grammarIds[1]
        : undefined;
  if (gapTopicId && graded.length < 10) {
    const gapCount = Math.min(2, 10 - graded.length);
    pickGapSteps(gapTopicId, prefix, gapCount).forEach(add);
  }

  // Пары слов из того же модуля.
  if (matchWords.length >= 4) {
    add({ kind: 'match', id: `${prefix}:match`, wordIds: uniqueByRu(matchWords, 4).map((w) => w.id) });
  }

  // Одна мини-игра со словами модуля; тип игры меняется от урока к уроку,
  // а на поздних этапах добавляются «Аралаш» и «Хафиза».
  if (gameWords.length >= 4) {
    const rotation = gameRotation(moduleId);
    let gameKind = rotation[(index + MODULE_MAP[moduleId].order) % rotation.length];
    let gameStep = makeGameStep(`${prefix}:game`, gameKind, gameWords, gameCount);
    if (gameKind === 'scramble' && gameStep.wordIds.length < 4) {
      gameStep = makeGameStep(`${prefix}:game`, 'scramble', [...gameWords, ...order], gameCount);
    }
    if (gameKind === 'scramble' && gameStep.wordIds.length < 4) {
      gameKind = 'quiz';
      gameStep = makeGameStep(`${prefix}:game`, gameKind, gameWords, gameCount);
    }
    if (gameStep.wordIds.length >= 4) add(gameStep);
  }

  // Письменный перевод — обязательный шаг: первое подходящее слово, которое ещё не использовано.
  let typingUsed = false;
  const typingWord = [...individualWords, ...focus, ...order].find(
    (w) => !usedWordIds.has(w.id) && isTypingWord(w),
  );
  if (typingWord) {
    typingUsed = true;
    add({ kind: 'typing', id: `${prefix}:typing`, wordId: typingWord.id });
  }

  // Начиная со среднего этапа — сборка слова из букв.
  if (tier >= 2 && graded.length < 10) {
    const spellWord = [...individualWords, ...focus, ...order].find(
      (w) => !usedWordIds.has(w.id) && isSpellableWord(w),
    );
    if (spellWord) add({ kind: 'spell', id: `${prefix}:spell`, wordId: spellWord.id });
  }

  // Сборка фраз: в каждом уроке свои фразы, без восклицательных знаков.
  // На продвинутом этапе третья фраза идёт в письменный перевод.
  const phrases = lessonPhrases(moduleId, index, 3, tiles);
  const builderPhrases = phrases.slice(0, 2);
  let builderCursor = 0;
  const nextBuilder = (): BuilderStep | null => {
    if (builderCursor >= builderPhrases.length) return null;
    const phrase = builderPhrases[builderCursor];
    const step = makeBuilderStep(
      `${prefix}:builder:${builderCursor}`,
      phrase,
      pool,
      `${prefix}:builder:${builderCursor}`,
      new Set(usedWordIds),
      tiles,
    );
    builderCursor += 1;
    return step;
  };

  if (tier === 3 && phrases.length >= 3 && graded.length < 10) {
    add({ kind: 'translate', id: `${prefix}:translate`, phrase: cleanPhrase(phrases[2]) });
  }

  // Личные задания по новым словам урока: типы чередуются, слова не повторяются.
  const individualPool = [...individualWords, ...focus, ...order];
  let individualCursor = 0;
  let individualCount = 0;
  const nextIndividual = (): GradedStep | null => {
    while (individualCursor < individualPool.length) {
      const w = individualPool[individualCursor];
      individualCursor += 1;
      if (usedWordIds.has(w.id)) continue;
      const i = individualCount;
      individualCount += 1;
      // Типы чередуются: карточка, выбор, аудирование, сборка слова и письменный перевод.
      const kind = (index + i) % (tier >= 2 ? 5 : 4);
      if (kind === 0) {
        return {
          kind: 'flashcard',
          id: `${prefix}:card:${i}`,
          wordId: w.id,
          reverse: (index + i) % 2 === 1,
        };
      }
      if (kind === 1) return makeChoice(w, pool, `${prefix}:choice:${i}`, i % 2 === 1);
      if (kind === 2) return makeListen(w, pool, `${prefix}:listen:${i}`);
      if (tier >= 2 && kind === 3 && isSpellableWord(w)) {
        return { kind: 'spell', id: `${prefix}:spell:${i}`, wordId: w.id };
      }
      if (!typingUsed && isTypingWord(w)) {
        typingUsed = true;
        return { kind: 'typing', id: `${prefix}:typing:${i}`, wordId: w.id };
      }
      return makeChoice(w, pool, `${prefix}:choice:${i}`, i % 2 === 1);
    }
    return null;
  };

  // Добираем вопросы модуля, если в уроке ещё есть место.
  const fillerQuiz = seededShuffle(moduleQuiz, `${moduleId}:quiz:filler`);
  const quizStart = (index * 2) % Math.max(1, fillerQuiz.length);
  let quizCursor = 0;
  const nextFillerQuiz = (): GradedStep | null => {
    if (quizCursor >= fillerQuiz.length) return null;
    const item = fillerQuiz[(quizStart + quizCursor) % fillerQuiz.length];
    quizCursor += 1;
    const step: ChoiceStep = { kind: 'choice', id: `${prefix}:quiz:filler:${quizCursor}`, item };
    return step;
  };

  // Наполняем урок доtarget оцениваемых заданий: сначала сборка фраз,
  // затем личные задания по словам, затем вопросы модуля.
  const candidates: (() => GradedStep | null)[] = [
    () => nextBuilder(),
    () => nextBuilder(),
    () => nextIndividual(),
    () => nextIndividual(),
    () => nextIndividual(),
    () => nextIndividual(),
    () => nextIndividual(),
    () => nextIndividual(),
  ];
  let candidateIndex = 0;
  while (graded.length < target) {
    if (candidateIndex < candidates.length) {
      const next = candidates[candidateIndex]();
      candidateIndex += 1;
      if (next) add(next);
      continue;
    }
    const next = nextFillerQuiz();
    if (!next) break;
    add(next);
  }

  // Перемешиваем оцениваемые шаги, чтобы порядок игр и заданий менялся.
  steps.push(...seededShuffle(graded, `${prefix}:order`));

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
  const count = lessonCount(moduleId);
  if (!Number.isInteger(index) || index < 0 || index >= count) {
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

// ── Умные повторы ошибок ────────────────────────────────────────────────

/**
 * Шаги-повторы для слов, в которых ученик ошибся в конце урока.
 * Добавляются в конец уже пройденного урока и не входят в его основной счёт заданий,
 * но ответы в них идут в интервальное повторение.
 */
export function generateMistakeSteps(
  mistakeIds: readonly string[],
  seed: string,
  pool: readonly Word[] = WORDS,
): Step[] {
  const ids = [...new Set(mistakeIds)].filter((id) => WORD_MAP[id]).slice(0, 3);
  if (ids.length === 0) return [];
  const steps: Step[] = [
    {
      kind: 'info',
      id: `${seed}:retry:info`,
      title: 'Повторим ошибки',
      text: 'В этих словах были ошибки. Давайте сразу их закрепим: так забывание не успеет начаться, а интервальное повторение получит свежий правильный ответ.',
    },
  ];
  ids.forEach((id, i) => {
    const word = getWord(id);
    if (i % 2 === 0) {
      steps.push(makeChoice(word, pool, `${seed}:retry:${i}:choice`, true));
    } else {
      steps.push({ kind: 'flashcard', id: `${seed}:retry:${i}:card`, wordId: id, reverse: i % 4 === 3 });
    }
  });
  return steps;
}

// ── Свободная практика ──────────────────────────────────────────────────

/**
 * Смешанная тренировка выученных слов и фраз из их модулей.
 * Один и тот же набор слов и seed дают одинаковый урок.
 */
export function generatePracticeLesson(
  learnedIds: readonly string[],
  seed: string = 'practice',
): LessonSpec {
  const uniqueIds = seededShuffle(
    [...new Set(learnedIds)].filter((id) => WORD_MAP[id]),
    `${seed}:words`,
  );
  const words = uniqueIds.slice(0, 8).map(getWord);
  const info: InfoStep = {
    kind: 'info',
    id: `practice:${seed}:info`,
    title: 'Свободная практика',
    text: 'Здесь собраны слова, которые вы уже выучили, и фразы из их модулей. Задания идут вперемешку и без новых слов — это спокойная тренировка в своём темпе. Ошибки не страшны: они помогут алгоритму повторения понять, что стоит освежить.',
  };

  if (words.length === 0) {
    return {
      id: `practice:${seed}`,
      moduleId: 'practice',
      lessonIndex: 0,
      title: 'Свободная практика',
      subtitle: 'Пока нет выученных слов',
      steps: [info],
      isPractice: true,
    };
  }

  const graded: GradedStep[] = [];
  words.forEach((word, i) => {
    const base = `practice:${seed}:w:${i}`;
    switch (i % 5) {
      case 0:
        graded.push(makeChoice(word, WORDS, `${base}:choice`, false));
        break;
      case 1:
        graded.push(makeListen(word, WORDS, `${base}:listen`));
        break;
      case 2:
        if (isTypingWord(word)) graded.push({ kind: 'typing', id: `${base}:typing`, wordId: word.id });
        else graded.push(makeChoice(word, WORDS, `${base}:choice`, true));
        break;
      case 3:
        if (isSpellableWord(word)) graded.push({ kind: 'spell', id: `${base}:spell`, wordId: word.id });
        else graded.push(makeChoice(word, WORDS, `${base}:choice`, true));
        break;
      default:
        graded.push({ kind: 'flashcard', id: `${base}:card`, wordId: word.id, reverse: true });
        break;
    }
  });

  // Фразы берём из тех модулей, откуда выбраны выученные слова.
  const moduleIds = [...new Set(words.map((w) => w.moduleId))];
  const phrasePool = moduleIds.flatMap((moduleId) =>
    moduleId === 'elifbe' ? [] : PHRASES[moduleId],
  );
  const phrases = seededShuffle(phrasePool, `${seed}:phrases`)
    .filter((p) => {
      const count = tokenizePhrase(stripExclamation(p.lat)).length;
      return count >= 2 && count <= 6;
    })
    .slice(0, 2);

  phrases.forEach((phrase, i) => {
    const clean = cleanPhrase(phrase);
    if (i === 0) {
      const tokens = tokenizePhrase(clean.lat).length;
      const tiles = Math.min(7, Math.max(BUILDER_TILES, tokens + 1));
      graded.push(
        makeBuilderStep(
          `practice:${seed}:builder`,
          phrase,
          WORDS,
          `practice:${seed}:builder`,
          new Set(words.map((w) => w.id)),
          tiles,
        ),
      );
    } else {
      graded.push({ kind: 'translate', id: `practice:${seed}:translate`, phrase: clean });
    }
  });

  return {
    id: `practice:${seed}`,
    moduleId: 'practice',
    lessonIndex: 0,
    title: 'Свободная практика',
    subtitle: `Слова и фразы · ${words.length} слов`,
    steps: [info, ...seededShuffle(graded, `${seed}:order`)],
    isPractice: true,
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
    for (const i of pluralLessonIndexes(lessonCount(mod.id))) {
      if (!completed[lessonKey(mod.id, i)]) return { moduleId: mod.id, lessonIndex: i };
    }
  }
  return null;
}

export function completedInModule(completed: Record<string, true>, moduleId: ModuleId): number {
  let count = 0;
  for (const i of pluralLessonIndexes(lessonCount(moduleId))) {
    if (completed[lessonKey(moduleId, i)]) count++;
  }
  return count;
}
