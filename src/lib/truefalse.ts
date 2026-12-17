// Мини-игра «Догърумы?» («Верно ли?»): по слову и предложенному
// переводу нужно решить, правильная ли это пара. Для каждого слова
// составляются два утверждения: одно верное и одно с чужим переводом.

import type { Word } from '../data/types';
import { acceptsRussianTranslation, primaryRussianTranslation, translationsOverlap } from './answer';
import { seededShuffle } from './random';

export interface TrueFalseStatement {
  id: string;
  wordId: string;
  /** Предложенный перевод, который видит игрок. */
  shownRu: string;
  isTrue: boolean;
}

/** Слова с непересекающимися переводами (иначе неверное утверждение станет верным). */
export function uniqueTranslationWords(words: readonly Word[]): Word[] {
  const out: Word[] = [];
  for (const word of words) {
    if (out.some((prev) => translationsOverlap(prev, word))) continue;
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
      shownRu: primaryRussianTranslation(word),
      isTrue: true,
    });
    if (list.length > 1) {
      // Чужой перевод берём со сдвигом и проверяем, что он не является
      // допустимым синонимом этого слова (иначе «неверное» станет верным).
      for (let shift = 1; shift < list.length; shift++) {
        const other = list[(i + shift) % list.length];
        const wrongRu = primaryRussianTranslation(other);
        if (!wrongRu || acceptsRussianTranslation(word, wrongRu)) continue;
        statements.push({
          id: `${word.id}:false`,
          wordId: word.id,
          shownRu: wrongRu,
          isTrue: false,
        });
        break;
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
