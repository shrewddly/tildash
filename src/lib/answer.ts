// Сравнение текстовых ответов: нестрогое — без учёта регистра, лишних
// пробелов, знаков препинания и различий «е»/«ё».

import type { Word } from '../data/types';

const PUNCTUATION = /[.,!?;:…«»"'“”„()\[\]{}—–\-]/g;

export function normalizeAnswer(text: string): string {
  return text
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/[\u2019\u02BC\u0060\u00B4]/g, '')
    .replace(PUNCTUATION, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function answersEqual(a: string, b: string): boolean {
  return normalizeAnswer(a) === normalizeAnswer(b);
}

/** Разбить строку перевода на части верхнего уровня: `;`, `,` и « или » вне скобок. */
function splitTranslationParts(text: string): string[] {
  const parts: string[] = [];
  let current = '';
  let depth = 0;
  for (const ch of text) {
    if (ch === '(') depth += 1;
    else if (ch === ')') depth = Math.max(0, depth - 1);
    if (depth === 0 && (ch === ';' || ch === ',')) {
      parts.push(current);
      current = '';
      continue;
    }
    current += ch;
  }
  parts.push(current);
  return parts.flatMap((part) => part.split(/\s+или\s+/i));
}

function cleanVariant(text: string): string {
  return text.replace(/\s+/g, ' ').trim();
}

function stripParenthetical(text: string): string {
  return cleanVariant(text.replace(/\s*\([^)]*\)/g, ' '));
}

/**
 * Все допустимые русские переводы слова: части составного перевода
 * («Хорошо, ладно; хороший» → «Хорошо», «ладно», «хороший»), варианты из
 * скобок («Привет (разговорное)» → «Привет») и явные altRu.
 */
export function russianTranslationVariants(
  ru: string,
  extra: readonly string[] = [],
): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  const add = (value: string) => {
    const cleaned = cleanVariant(value);
    const key = normalizeAnswer(cleaned);
    if (!key || seen.has(key)) return;
    seen.add(key);
    out.push(cleaned);
  };
  const sources = [ru, ...extra].map(cleanVariant).filter(Boolean);
  for (const source of sources) {
    for (const part of splitTranslationParts(source)) {
      cleanVariant(part)
        .split(/\s{2,}/)
        .forEach((piece) => {
          const full = cleanVariant(piece);
          const stripped = stripParenthetical(full);
          if (stripped && stripped !== full) add(stripped);
          add(full);
        });
    }
  }
  // Полная строка тоже принимается — на случай, если пользователь введёт её целиком.
  for (const source of sources) add(source);
  return out;
}

/** Варианты перевода для показа в вариантах ответа: без громоздких пояснений в скобках. */
export function russianTranslationChoices(
  ru: string,
  extra: readonly string[] = [],
): string[] {
  const variants = russianTranslationVariants(ru, extra);
  const simple = variants.filter(
    (v) => !/[(),;]/.test(v) && !/\s+или\s+/i.test(v),
  );
  return simple.length > 0 ? simple : variants;
}

/** Принимается ли русский перевод с учётом всех допустимых вариантов слова. */
export function acceptsRussianTranslation(
  word: Pick<Word, 'ru' | 'altRu'>,
  value: string,
): boolean {
  const normalized = normalizeAnswer(value);
  if (!normalized) return false;
  return russianTranslationVariants(word.ru, word.altRu).some(
    (variant) => normalizeAnswer(variant) === normalized,
  );
}

/** Короткий основной перевод для подсказки в вопросе. */
export function primaryRussianTranslation(word: Pick<Word, 'ru' | 'altRu'>): string {
  return russianTranslationChoices(word.ru, word.altRu)[0] ?? word.ru;
}

/** Перевод для формулировки вопроса с русским словом: без потери уточнений вроде «(разговорное)». */
export function promptRussianTranslation(word: Pick<Word, 'ru' | 'altRu'>): string {
  const explicit = word.altRu?.map((v) => v.trim()).find(Boolean);
  return explicit ?? word.ru;
}

/** Пересекаются ли допустимые русские переводы двух слов (синонимы). */
export function translationsOverlap(
  a: Pick<Word, 'ru' | 'altRu'>,
  b: Pick<Word, 'ru' | 'altRu'>,
): boolean {
  const setA = new Set(russianTranslationVariants(a.ru, a.altRu).map(normalizeAnswer));
  return russianTranslationVariants(b.ru, b.altRu).some((variant) => setA.has(normalizeAnswer(variant)));
}

/** Разбить фразу на плитки-слова (знаки препинания остаются при слове). */
export function tokenizePhrase(text: string): string[] {
  return text.trim().split(/\s+/).filter(Boolean);
}

/** Проверить собранную из плиток фразу. */
export function checkBuiltPhrase(tokens: string[], expected: string): boolean {
  return answersEqual(tokens.join(' '), expected);
}
