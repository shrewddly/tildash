import { describe, expect, it } from 'vitest';
import { answersEqual, checkBuiltPhrase, normalizeAnswer, tokenizePhrase } from './answer';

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
});
