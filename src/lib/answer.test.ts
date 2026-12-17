import { describe, expect, it } from 'vitest';
import { getWord } from '../data';
import {
  acceptsRussianTranslation,
  answersEqual,
  checkBuiltPhrase,
  normalizeAnswer,
  primaryRussianTranslation,
  promptRussianTranslation,
  russianTranslationChoices,
  russianTranslationVariants,
  tokenizePhrase,
  translationsOverlap,
} from './answer';

describe('answer', () => {
  it('normalizeAnswer приводит регистр, «ё», апострофы и пунктуацию к единому виду', () => {
    expect(normalizeAnswer('  Selâm,   dostlar!  ')).toBe('selâm dostlar');
    expect(normalizeAnswer('Sağ oluñız!')).toBe('sağ oluñız');
    expect(normalizeAnswer('Всё хорошо…')).toBe('все хорошо');
    expect(normalizeAnswer('Menim adım: Aynur?')).toBe('menim adım aynur');
    expect(normalizeAnswer("Qırım — menim vatanım!")).toBe('qırım menim vatanım');
    expect(normalizeAnswer('')).toBe('');
  });

  it('answersEqual нестрого сравнивает ответы', () => {
    expect(answersEqual('Selâm, dostlar!', 'selâm dostlar')).toBe(true);
    expect(answersEqual('Всё хорошо', 'все хорошо')).toBe(true);
    expect(answersEqual('Menim adım Aynur.', 'menim adım aynur')).toBe(true);
    expect(answersEqual('Menim adım Aynur.', 'menim adım Rustem')).toBe(false);
    expect(answersEqual('Sağ ol', 'Sağ oluñız')).toBe(false);
  });

  it('tokenizePhrase делит фразу по пробелам, сохраняя знаки при словах', () => {
    expect(tokenizePhrase('Selâm, dostlar!')).toEqual(['Selâm,', 'dostlar!']);
    expect(tokenizePhrase('  Men   Qırımda   yaşayım. ')).toEqual(['Men', 'Qırımda', 'yaşayım.']);
    expect(tokenizePhrase('')).toEqual([]);
  });

  it('checkBuiltPhrase собирает предложение и проверяет его', () => {
    expect(checkBuiltPhrase(['Selâm,', 'dostlar!'], 'Selâm, dostlar!')).toBe(true);
    expect(checkBuiltPhrase(['dostlar!', 'Selâm,'], 'Selâm, dostlar!')).toBe(false);
    expect(checkBuiltPhrase(['Men', 'талебем.'], 'Мен талебем.')).toBe(false);
    expect(checkBuiltPhrase(['мен', 'талебем'], 'Мен талебем.')).toBe(true);
    expect(checkBuiltPhrase([], '')).toBe(true);
  });

  it('разбирает составные переводы на отдельные варианты', () => {
    const variants = russianTranslationVariants('Хорошо, ладно; хороший', ['Хороший', 'Хорошо', 'Ладно']);
    expect(variants.map(normalizeAnswer)).toEqual(
      expect.arrayContaining(['хорошо', 'ладно', 'хороший']),
    );
    expect(russianTranslationChoices('Привет (разговорное)')).toEqual(['Привет']);
    expect(russianTranslationChoices('Хорошо, ладно; хороший')).toEqual(['Хорошо', 'ладно', 'хороший']);
    expect(russianTranslationVariants('Ученик, студент')).toEqual(
      expect.arrayContaining(['Ученик', 'студент']),
    );
  });

  it('«яхшы» принимает каждый из трёх переводов по отдельности', () => {
    const word = getWord('yahshi');
    for (const answer of ['Хороший', 'Хорошо', 'Ладно', 'хорошо!', 'ладно', 'ХОРОШИЙ']) {
      expect(acceptsRussianTranslation(word, answer), answer).toBe(true);
    }
    for (const answer of ['Плохо', 'Хорошая', '', 'Хорошо, плохо']) {
      expect(acceptsRussianTranslation(word, answer), answer).toBe(false);
    }
    expect(primaryRussianTranslation(word)).toBe('Хорошо');
    expect(promptRussianTranslation(word)).toBe('Хороший');
    const choices = russianTranslationChoices(word.ru, word.altRu).map(normalizeAnswer);
    expect(choices).toEqual(expect.arrayContaining(['хорошо', 'ладно', 'хороший']));
  });

  it('translationsOverlap находит слова с общим переводом или синонимом', () => {
    expect(translationsOverlap(getWord('selam'), getWord('meraba'))).toBe(true);
    expect(translationsOverlap(getWord('yahshi'), getWord('yahshi'))).toBe(true);
    expect(translationsOverlap(getWord('yahshi'), getWord('alma'))).toBe(false);
  });
});
