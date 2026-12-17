// Мини-игра «Догърумы?» («Верно ли?»): по слову и предложенному
// переводу нужно решить, правильная ли это пара. Для каждого слова
// составляются два утверждения: одно верное и одно с чужим переводом.

import type { Word } from '../data/types';
import { seededShuffle } from './random';

export interface TrueFalseStatement {
  id: string;
  wordId: string;
  /** Предложенный перевод, который видит игрок. */
  shownRu: string;
  isTrue: boolean;
}

/** Слова, у которых переводы не совпадают (иначе неверное утверждение станет верным). */
export function uniqueTranslationWords(words: readonly Word[]): Word[] {
  const seen = new Set<string>();
  const out: Word[] = [];
  for (const word of words) {
    if (seen.has(word.ru)) continue;
    seen.add(word.ru);
    out.push(word);
  }
  return out;
}

/** Составить утверждения: на каждое слово одно верное и одно неверное. */
export function buildTrueFalseStatements(words: readonly Word[], seed: string): TrueFalseStatement[] {
  const list = uniqueTranslationWords(words);
  const statements: TrueFalseStatement[] = [];
  for (let i = 0; i < list.length; i++) {
    const word = list[i];
    statements.push({
      id: `${word.id}:true`,
      wordId: word.id,
      shownRu: word.ru,
      isTrue: true,
    });
    if (list.length > 1) {
      // Чужой перевод берём со сдвигом, чтобы он гарантированно отличался от верного.
      const other = list[(i + 1) % list.length];
      const wrongRu = other.ru !== word.ru ? other.ru : list[(i + 2) % list.length]?.ru ?? '';
      if (wrongRu && wrongRu !== word.ru) {
        statements.push({
          id: `${word.id}:false`,
          wordId: word.id,
          shownRu: wrongRu,
          isTrue: false,
        });
      }
    }
  }
  return seededShuffle(statements, `${seed}:statements`);
}

/** Максимально возможный счёт: по два утверждения на слово. */
export function maxTrueFalseScore(words: readonly Word[]): number {
  const count = uniqueTranslationWords(words).length;
  return count > 1 ? count * 2 : count;
}
