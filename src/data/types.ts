// Общие типы данных для всего приложения.

export type Script = 'lat' | 'cyr';

export type ModuleId =
  | 'elifbe'
  | 'selam'
  | 'tanisuv'
  | 'qoranta'
  | 'sayilar'
  | 'renkler'
  | 'ash'
  | 'ev'
  | 'tabiat'
  | 'vaqit'
  | 'ten'
  | 'kiyim'
  | 'yol'
  | 'sheer'
  | 'kesp'
  | 'mevsim'
  | 'oquv'
  | 'hisler'
  | 'kultura'
  | 'tarih'
  | 'cografiya'
  | 'tehnologiya'
  | 'restoran'
  | 'sport'
  | 'tatil'
  | 'bag'
  | 'maliye'
  | 'dunya';

export interface Bilingual {
  lat: string;
  cyr: string;
}

/** Слово словаря: латиница, кириллица, перевод, произношение по-русски. */
export interface Word {
  id: string;
  lat: string;
  cyr: string;
  ru: string;
  /** Дополнительные допустимые русские переводы (синонимы, варианты). */
  altRu?: string[];
  pron: string;
  moduleId: ModuleId;
  emoji?: string;
  example?: { lat: string; cyr: string; ru: string };
  note?: string;
}

export interface AlphabetLetter {
  id: string;
  lat: string;
  cyr: string;
  sound: string;
  kind: 'vowel' | 'consonant';
  group: 'qalin' | 'ince' | 'special' | 'regular';
  example: { lat: string; cyr: string; ru: string; pron?: string };
  tip?: string;
}

/** Готовая фраза для сборки предложения из плиток. */
export interface Phrase {
  lat: string;
  cyr: string;
  ru: string;
  pron?: string;
}

export interface GrammarExample {
  lat: string;
  cyr: string;
  ru: string;
  pron?: string;
}

export interface GrammarTable {
  head: string[];
  rows: string[][];
}

export interface GrammarSection {
  heading?: string;
  text: string;
  table?: GrammarTable;
  examples?: GrammarExample[];
}

export interface GrammarTopic {
  id: string;
  title: string;
  titleCrh: string;
  summary: string;
  sections: GrammarSection[];
}

/** Вопрос с вариантами на двух алфавитах. answer — индекс правильного варианта;
 * answers — все правильные варианты, если у слова несколько синонимов. */
export interface ChoiceItem {
  id: string;
  question: string;
  context?: string;
  options: Bilingual[];
  answer: number;
  answers?: number[];
  explain?: string;
}

/** Упражнение-тренажёр: предложение с пропуском и выбором формы или аффикса. */
export interface GapExercise {
  id: string;
  topicId: string;
  /** Короткая инструкция над предложением. */
  prompt: string;
  /** Предложение с пропуском «___» в двух алфавитах. */
  sentence: { lat: string; cyr: string };
  options: Bilingual[];
  answer: number;
  explain?: string;
}

export interface DialogueLine {
  speaker: string;
  lat: string;
  cyr: string;
  ru: string;
  pron?: string;
}

export interface Dialogue {
  id: string;
  title: string;
  titleCrh: string;
  emoji: string;
  moduleId: ModuleId;
  level: string;
  lines: DialogueLine[];
  quiz: ChoiceItem[];
  note?: string;
}

export interface ReadingParagraph {
  lat: string;
  cyr: string;
  ru: string;
}

export interface Reading {
  id: string;
  title: string;
  titleRu: string;
  emoji: string;
  moduleId: ModuleId;
  paragraphs: ReadingParagraph[];
  glossary: { lat: string; cyr: string; ru: string }[];
  questions: ChoiceItem[];
}

export interface ModuleInfo {
  id: ModuleId;
  order: number;
  title: string; // на крымскотатарском (латиница)
  titleCyr: string;
  titleRu: string;
  description: string;
  emoji: string;
  color: string; // акцентный цвет карточки
  analogy: string; // с чем сравнить слово для запоминания
  grammarIds: string[];
}

/** Снимок показателей для проверки достижений. */
export interface StatsSnapshot {
  lessonsCompleted: number;
  perfectLessons: number;
  streak: number;
  xp: number;
  wordsLearned: number;
  wordsSeen: number;
  gamesPlayed: number;
  gameBest: Record<string, number>;
  correctAnswers: number;
  /** Пройденные уроки по этапам пути (id этапа → число уроков). */
  stageLessons: Record<string, number>;
  /** Больше всего разных мини-игр, сыгранных в одном модуле. */
  maxModuleGames: number;
}

export interface Achievement {
  id: string;
  title: string;
  description: string;
  emoji: string;
  target: number;
  value: (stats: StatsSnapshot) => number;
}
