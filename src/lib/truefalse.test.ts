import { describe, expect, it } from 'vitest';
import { WORDS, getWord } from '../data';
import { acceptsRussianTranslation } from './answer';
import { buildTrueFalseStatements, maxTrueFalseScore, uniqueTranslationWords } from './truefalse';

const words = ['alma', 'ev', 'qar', 'deniz', 'kitap', 'suv'].map(getWord);

describe('truefalse: игра «Догърумы?»', () => {
  it('на каждое слово составляет одно верное и одно неверное утверждение', () => {
    const statements = buildTrueFalseStatements(words, 'seed');
    expect(statements).toHaveLength(12);
    expect(maxTrueFalseScore(words)).toBe(12);
    for (const word of words) {
      const own = statements.filter((s) => s.wordId === word.id);
      expect(own).toHaveLength(2);
      const right = own.find((s) => s.isTrue);
      const wrong = own.find((s) => !s.isTrue);
      expect(right?.shownRu).toBe(word.ru);
      expect(wrong?.shownRu).not.toBe(word.ru);
      expect(wrong?.shownRu.length).toBeGreaterThan(0);
    }
  });

  it('неверное утверждение никогда не совпадает с верным переводом', () => {
    for (const seed of ['a', 'b', 'c', 'd', 'e']) {
      const statements = buildTrueFalseStatements(words, seed);
      for (const s of statements) {
        const word = getWord(s.wordId);
        if (s.isTrue) expect(s.shownRu).toBe(word.ru);
        else expect(s.shownRu).not.toBe(word.ru);
      }
    }
  });

  it('детерминирован для одного seed и перемешивается при другом', () => {
    const a = buildTrueFalseStatements(words, 'seed-1');
    const b = buildTrueFalseStatements(words, 'seed-1');
    expect(a).toEqual(b);
    expect(a.map((s) => s.id).join(',')).not.toBe(
      buildTrueFalseStatements(words, 'seed-2').map((s) => s.id).join(','),
    );
  });

  it('убирает слова с одинаковым переводом и корректно работает с малой выборкой', () => {
    const w = getWord('alma');
    const duplicate = { ...getWord('ev'), ru: w.ru };
    expect(uniqueTranslationWords([w, duplicate, w])).toHaveLength(1);
    const one = buildTrueFalseStatements([w], 'seed');
    expect(one).toHaveLength(1);
    expect(one[0].isTrue).toBe(true);
    expect(maxTrueFalseScore([w])).toBe(1);
  });

  it('использует только переданные слова', () => {
    const ids = new Set(words.map((w) => w.id));
    for (const s of buildTrueFalseStatements(words, 'seed')) {
      expect(ids.has(s.wordId)).toBe(true);
    }
    expect(WORDS.length).toBeGreaterThan(words.length);
  });

  it('«яхшы» и его синонимы не путаются с неверными утверждениями', () => {
    const yahshi = getWord('yahshi');
    const set = [yahshi, getWord('alma'), getWord('ev'), getWord('deniz')];
    for (const seed of ['a', 'b', 'c']) {
      const statements = buildTrueFalseStatements(set, seed);
      const own = statements.filter((s) => s.wordId === yahshi.id);
      expect(own).toHaveLength(2);
      const right = own.find((s) => s.isTrue)!;
      const wrong = own.find((s) => !s.isTrue)!;
      expect(acceptsRussianTranslation(yahshi, right.shownRu)).toBe(true);
      expect(acceptsRussianTranslation(yahshi, wrong.shownRu)).toBe(false);
      for (const s of statements) {
        if (s.wordId === yahshi.id || s.isTrue) continue;
        const word = getWord(s.wordId);
        expect(acceptsRussianTranslation(word, s.shownRu), s.shownRu).toBe(false);
      }
    }
    // Слова с общим переводом (selam и meraba) не дублируются в наборе.
    expect(uniqueTranslationWords([getWord('selam'), getWord('meraba')])).toHaveLength(1);
  });
});
