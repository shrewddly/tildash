// Сравнение текстовых ответов: нестрогое — без учёта регистра, лишних
// пробелов, знаков препинания и различий «е»/«ё».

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

/** Разбить фразу на плитки-слова (знаки препинания остаются при слове). */
export function tokenizePhrase(text: string): string[] {
  return text.trim().split(/\s+/).filter(Boolean);
}

/** Проверить собранную из плиток фразу. */
export function checkBuiltPhrase(tokens: string[], expected: string): boolean {
  return answersEqual(tokens.join(' '), expected);
}
