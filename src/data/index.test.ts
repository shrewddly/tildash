import { describe, expect, it } from 'vitest';
import {
  ACHIEVEMENTS,
  ACHIEVEMENT_MAP,
  ALPHABET,
  ALPHABET_QUIZ,
  ALPHABET_READING_WORDS,
  CONSONANTS,
  DIALOGUES,
  GRAMMAR,
  GRAMMAR_EXERCISE_MAP,
  GRAMMAR_EXERCISES,
  GRAMMAR_MAP,
  LEGAL_DOCS,
  LEGAL_DOC_IDS,
  MODULE_DIALOGUE,
  MODULE_MAP,
  MODULE_QUIZ,
  MODULE_READING,
  MODULES,
  PHRASES,
  READINGS,
  REGULAR_MODULE_IDS,
  VOWELS,
  WORDS,
  WORD_MAP,
  getDialogue,
  getGrammar,
  getReading,
  getWord,
  textOf,
  wordText,
  wordsOfModule,
  exercisesForTopic,
} from './index';
import type { ChoiceItem } from './types';

const moduleIds = new Set(MODULES.map((m) => m.id));

function expectChoiceValid(item: ChoiceItem, label: string) {
  expect(item.id, `${label}: id`).toBeTruthy();
  expect(item.question, `${label}: question`).toBeTruthy();
  expect(item.options.length, `${label}: options`).toBeGreaterThanOrEqual(2);
  expect(Number.isInteger(item.answer), `${label}: answer integer`).toBe(true);
  expect(item.answer, `${label}: answer range`).toBeGreaterThanOrEqual(0);
  expect(item.answer, `${label}: answer range`).toBeLessThan(item.options.length);
  const seen = new Set<string>();
  for (const option of item.options) {
    expect(option.lat.trim(), `${label}: option lat`).not.toBe('');
    expect(option.cyr.trim(), `${label}: option cyr`).not.toBe('');
    const key = `${option.lat}||${option.cyr}`;
    expect(seen.has(key), `${label}: duplicate option ${key}`).toBe(false);
    seen.add(key);
  }
}

describe('данные: алфавит', () => {
  it('31 буква: 8 гласных и 23 согласных, id уникальны', () => {
    expect(ALPHABET).toHaveLength(31);
    expect(VOWELS).toHaveLength(8);
    expect(CONSONANTS).toHaveLength(23);
    const ids = ALPHABET.map((l) => l.id);
    expect(new Set(ids).size).toBe(31);
  });

  it('у каждой буквы заполнены поля и есть пример', () => {
    for (const letter of ALPHABET) {
      expect(letter.lat.trim(), letter.id).not.toBe('');
      expect(letter.cyr.trim(), letter.id).not.toBe('');
      expect(letter.sound.trim(), letter.id).not.toBe('');
      expect(['vowel', 'consonant']).toContain(letter.kind);
      expect(['qalin', 'ince', 'special', 'regular']).toContain(letter.group);
      expect(letter.example.lat.trim(), letter.id).not.toBe('');
      expect(letter.example.cyr.trim(), letter.id).not.toBe('');
      expect(letter.example.ru.trim(), letter.id).not.toBe('');
    }
  });

  it('гласные делятся на твёрдые (qalın) и мягкие (ince)', () => {
    const qalin = VOWELS.filter((l) => l.group === 'qalin').map((l) => l.id);
    const ince = VOWELS.filter((l) => l.group === 'ince').map((l) => l.id);
    expect(qalin).toEqual(['a', 'i', 'o', 'u']);
    expect(ince).toEqual(['e', 'ii', 'oe', 'ue']);
  });

  it('особые согласные идут отдельной группой', () => {
    const special = ALPHABET.filter((l) => l.group === 'special').map((l) => l.id);
    expect(special).toEqual(['c', 'ch', 'gh', 'h', 'ng', 'q', 'sh']);
    const regular = ALPHABET.filter((l) => l.group === 'regular');
    expect(regular).toHaveLength(16);
  });
});

describe('данные: словарь', () => {
  it('в словаре 532 слова, все id уникальны', () => {
    expect(WORDS).toHaveLength(532);
    expect(WORDS.some((w) => w.id === 'peki' || w.id === 'vertolyot')).toBe(false);
    expect(WORDS.some((w) => /пеки|вертолёт|вертолет/i.test(`${w.ru} ${w.cyr} ${w.lat}`))).toBe(false);
    const ids = WORDS.map((w) => w.id);
    expect(new Set(ids).size).toBe(WORDS.length);
    expect(Object.keys(WORD_MAP)).toHaveLength(WORDS.length);
  });

  it('каждое слово заполнено в латинице, кириллице, переводе и произношении', () => {
    for (const w of WORDS) {
      expect(w.id, w.id).toMatch(/^[a-z0-9-]+$/);
      expect(w.lat.trim(), w.id).not.toBe('');
      expect(w.cyr.trim(), w.id).not.toBe('');
      expect(w.ru.trim(), w.id).not.toBe('');
      expect(w.pron.trim(), w.id).not.toBe('');
      expect(moduleIds.has(w.moduleId), `${w.id}: module ${w.moduleId}`).toBe(true);
      if (w.example) {
        expect(w.example.lat.trim(), `${w.id}: example lat`).not.toBe('');
        expect(w.example.cyr.trim(), `${w.id}: example cyr`).not.toBe('');
        expect(w.example.ru.trim(), `${w.id}: example ru`).not.toBe('');
      }
    }
  });

  it('в каждом учебном модуле не меньше 10 слов, а id слов уникальны', () => {
    const seen = new Set<string>();
    for (const m of MODULES) {
      const list = wordsOfModule(m.id);
      if (m.id === 'elifbe') {
        // «Элифбе» — вводный модуль: своих слов у него нет, он тренирует буквы на словах из других модулей.
        expect(list).toHaveLength(0);
        continue;
      }
      expect(list.length, `модуль ${m.id}`).toBeGreaterThanOrEqual(10);
      for (const w of list) {
        expect(w.moduleId).toBe(m.id);
        expect(seen.has(w.id), `дубликат ${w.id}`).toBe(false);
        seen.add(w.id);
      }
      expect(list.length).toBe(WORDS.filter((w) => w.moduleId === m.id).length);
    }
    expect(seen.size).toBe(WORDS.length);
  });

  it('getWord, wordText и textOf работают с обоими алфавитами', () => {
    const w = getWord('selam');
    expect(w.lat).toBe('Selâm');
    expect(wordText(w, 'lat')).toBe('Selâm');
    expect(wordText(w, 'cyr')).toBe('Селям');
    expect(textOf('selam', 'cyr')).toBe('Селям');
    expect(() => getWord('нет-такого')).toThrow();
  });

  it('кириллические записи не пустые и отличаются от латинских', () => {
    for (const w of WORDS) {
      expect(w.cyr, w.id).not.toBe(w.lat);
      // В кириллице не должно быть латинских букв.
      expect(/[A-Za-z]/.test(w.cyr), `${w.id}: латиница в кириллице — ${w.cyr}`).toBe(false);
    }
  });

  it('у 192 новых слов (модули 17–28) есть пример и заметка, без смешения алфавитов', () => {
    const extraModules = new Set(MODULES.filter((m) => m.order >= 17).map((m) => m.id));
    const extra = WORDS.filter((w) => extraModules.has(w.moduleId));
    expect(extra).toHaveLength(192);
    for (const w of extra) {
      expect(w.note?.trim(), `${w.id}: note`).toBeTruthy();
      expect(w.example?.lat.trim(), `${w.id}: example lat`).toBeTruthy();
      expect(w.example?.cyr.trim(), `${w.id}: example cyr`).toBeTruthy();
      expect(w.example?.ru.trim(), `${w.id}: example ru`).toBeTruthy();
      expect(/[А-Яа-яЁё]/.test(w.lat), `${w.id}: кириллица в латинице — ${w.lat}`).toBe(false);
      expect(/[А-Яа-яЁё]/.test(w.example!.lat), `${w.id}: кириллица в примере — ${w.example!.lat}`).toBe(false);
      expect(/[A-Za-z]/.test(w.cyr), `${w.id}: латиница в кириллице — ${w.cyr}`).toBe(false);
      expect(/[A-Za-z]/.test(w.example!.cyr), `${w.id}: латиница в примере — ${w.example!.cyr}`).toBe(false);
    }
  });
});

describe('данные: модули и курс', () => {
  it('28 модулей с уникальными id и порядком 1..28', () => {
    expect(MODULES).toHaveLength(28);
    expect(new Set(MODULES.map((m) => m.id)).size).toBe(28);
    expect(MODULES.map((m) => m.order)).toEqual(Array.from({ length: 28 }, (_, i) => i + 1));
    expect(MODULES[0].id).toBe('elifbe');
    expect(REGULAR_MODULE_IDS).toHaveLength(27);
    expect(REGULAR_MODULE_IDS).not.toContain('elifbe');
    for (const m of REGULAR_MODULE_IDS) expect(MODULE_MAP[m]).toBeTruthy();
  });

  it('у каждого модуля заполнены название, описание, цвет и грамматика', () => {
    for (const m of MODULES) {
      expect(m.title.trim(), m.id).not.toBe('');
      expect(m.titleCyr.trim(), m.id).not.toBe('');
      expect(m.titleRu.trim(), m.id).not.toBe('');
      expect(m.description.trim(), m.id).not.toBe('');
      expect(m.analogy.trim(), m.id).not.toBe('');
      expect(m.emoji.trim(), m.id).not.toBe('');
      expect(m.color, m.id).toMatch(/^#[0-9A-Fa-f]{6}$/);
      expect(m.grammarIds.length, m.id).toBeGreaterThan(0);
      for (const gid of m.grammarIds) {
        expect(GRAMMAR_MAP[gid], `${m.id}: грамматика ${gid}`).toBeTruthy();
      }
    }
  });

  it('у каждого обычного модуля есть фразы для сборки (не меньше 3), вопросы и допустимые диалог/текст', () => {
    for (const id of REGULAR_MODULE_IDS) {
      const phrases = PHRASES[id];
      expect(phrases.length, `${id}: фразы`).toBeGreaterThanOrEqual(3);
      for (const p of phrases) {
        expect(p.lat.trim(), `${id}: phrase lat`).not.toBe('');
        expect(p.cyr.trim(), `${id}: phrase cyr`).not.toBe('');
        expect(p.ru.trim(), `${id}: phrase ru`).not.toBe('');
        expect(p.lat.split(/\s+/).length, `${id}: слов в фразе «${p.lat}»`).toBeGreaterThanOrEqual(2);
      }
      const quiz = MODULE_QUIZ[id];
      expect(quiz.length, `${id}: вопросы`).toBeGreaterThanOrEqual(3);
      quiz.forEach((q) => expectChoiceValid(q, `${id}: ${q.id}`));

      const dlgId = MODULE_DIALOGUE[id];
      if (dlgId) expect(DIALOGUES.some((d) => d.id === dlgId), `${id}: диалог ${dlgId}`).toBe(true);
      const rdId = MODULE_READING[id];
      if (rdId) expect(READINGS.some((r) => r.id === rdId), `${id}: текст ${rdId}`).toBe(true);
    }
  });

  it('ALPHABET_QUIZ и ALPHABET_READING_WORDS согласованы со словарём', () => {
    expect(ALPHABET_QUIZ.length).toBeGreaterThanOrEqual(10);
    const ids = ALPHABET_QUIZ.map((q) => q.id);
    expect(new Set(ids).size).toBe(ids.length);
    ALPHABET_QUIZ.forEach((q) => expectChoiceValid(q, `elifbe: ${q.id}`));
    // Вопросов про «носовое нг», «слитное дж» и похожие фонетические тонкости быть не должно.
    for (const q of ALPHABET_QUIZ) {
      expect(/носов|слитн|гортанн|нг\]|дж\]/i.test(q.question), `${q.id}: ${q.question}`).toBe(false);
    }
    for (const wordId of ALPHABET_READING_WORDS) {
      expect(WORD_MAP[wordId], `слово для чтения ${wordId}`).toBeTruthy();
    }
  });
});

describe('данные: грамматика', () => {
  it('20 тем с уникальными id, у каждой есть разделы и резюме', () => {
    expect(GRAMMAR).toHaveLength(20);
    expect(new Set(GRAMMAR.map((g) => g.id)).size).toBe(20);
    for (const topic of GRAMMAR) {
      expect(GRAMMAR_MAP[topic.id]).toBe(topic);
      expect(topic.title.trim(), topic.id).not.toBe('');
      expect(topic.titleCrh.trim(), topic.id).not.toBe('');
      expect(topic.summary.trim(), topic.id).not.toBe('');
      expect(topic.sections.length, topic.id).toBeGreaterThan(0);
      for (const section of topic.sections) {
        expect(section.text.trim(), topic.id).not.toBe('');
        if (section.table) {
          expect(section.table.head.length, topic.id).toBeGreaterThan(0);
          for (const row of section.table.rows) {
            expect(row.length, `${topic.id}: ширина строки таблицы`).toBe(section.table.head.length);
            for (const cell of row) expect(typeof cell).toBe('string');
          }
        }
        if (section.examples) {
          for (const ex of section.examples) {
            expect(ex.lat.trim(), topic.id).not.toBe('');
            expect(ex.cyr.trim(), topic.id).not.toBe('');
            expect(ex.ru.trim(), topic.id).not.toBe('');
          }
        }
      }
    }
    expect(getGrammar(GRAMMAR[0].id)).toBe(GRAMMAR[0]);
    expect(() => getGrammar('нет')).toThrow();
  });

  it('67 грамматических тренажёров по всем 20 темам: пропуск, уникальные варианты, верный ответ', () => {
    expect(GRAMMAR_EXERCISES).toHaveLength(67);
    const ids = GRAMMAR_EXERCISES.map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const topic of GRAMMAR) {
      const list = exercisesForTopic(topic.id);
      expect(list.length, `${topic.id}: упражнения`).toBeGreaterThanOrEqual(3);
    }
    for (const ex of GRAMMAR_EXERCISES) {
      expect(GRAMMAR_MAP[ex.topicId], `${ex.id}: тема ${ex.topicId}`).toBeTruthy();
      expect(GRAMMAR_EXERCISE_MAP[ex.id]).toBe(ex);
      expect(ex.prompt.trim(), `${ex.id}: prompt`).not.toBe('');
      expect(ex.sentence.lat, `${ex.id}: пропуск в латинице`).toContain('___');
      expect(ex.sentence.cyr, `${ex.id}: пропуск в кириллице`).toContain('___');
      expect(ex.options.length, `${ex.id}: варианты`).toBeGreaterThanOrEqual(2);
      expect(ex.answer, `${ex.id}: answer`).toBeGreaterThanOrEqual(0);
      expect(ex.answer, `${ex.id}: answer`).toBeLessThan(ex.options.length);
      const lat = ex.options.map((o) => o.lat);
      const cyr = ex.options.map((o) => o.cyr);
      expect(new Set(lat).size, `${ex.id}: одинаковые варианты (лат.)`).toBe(lat.length);
      expect(new Set(cyr).size, `${ex.id}: одинаковые варианты (кир.)`).toBe(cyr.length);
      for (const option of ex.options) {
        expect(option.lat.trim(), `${ex.id}: option lat`).not.toBe('');
        expect(option.cyr.trim(), `${ex.id}: option cyr`).not.toBe('');
        expect(/[А-Яа-яЁё]/.test(option.lat), `${ex.id}: кириллица в латинице — ${option.lat}`).toBe(false);
        expect(/[A-Za-z]/.test(option.cyr), `${ex.id}: латиница в кириллице — ${option.cyr}`).toBe(false);
      }
    }
  });
});

describe('данные: диалоги и тексты', () => {
  it('15 диалогов с репликами и вопросами', () => {
    expect(DIALOGUES).toHaveLength(15);
    expect(new Set(DIALOGUES.map((d) => d.id)).size).toBe(15);
    for (const d of DIALOGUES) {
      expect(d.title.trim(), d.id).not.toBe('');
      expect(d.titleCrh.trim(), d.id).not.toBe('');
      expect(d.emoji.trim(), d.id).not.toBe('');
      expect(moduleIds.has(d.moduleId), `${d.id}: module`).toBe(true);
      expect(d.lines.length, `${d.id}: реплики`).toBeGreaterThanOrEqual(4);
      for (const line of d.lines) {
        expect(line.speaker.trim(), d.id).not.toBe('');
        expect(line.lat.trim(), d.id).not.toBe('');
        expect(line.cyr.trim(), d.id).not.toBe('');
        expect(line.ru.trim(), d.id).not.toBe('');
      }
      expect(d.quiz.length, `${d.id}: вопросы`).toBeGreaterThanOrEqual(1);
      d.quiz.forEach((q) => expectChoiceValid(q, `${d.id}: ${q.id}`));
    }
    expect(getDialogue(DIALOGUES[0].id)).toBe(DIALOGUES[0]);
    expect(() => getDialogue('нет')).toThrow();
  });

  it('15 текстов для чтения с абзацами, глоссарием и вопросами', () => {
    expect(READINGS).toHaveLength(15);
    expect(new Set(READINGS.map((r) => r.id)).size).toBe(15);
    for (const r of READINGS) {
      expect(r.title.trim(), r.id).not.toBe('');
      expect(r.titleRu.trim(), r.id).not.toBe('');
      expect(r.emoji.trim(), r.id).not.toBe('');
      expect(moduleIds.has(r.moduleId), `${r.id}: module`).toBe(true);
      expect(r.paragraphs.length, `${r.id}: абзацы`).toBeGreaterThanOrEqual(2);
      for (const p of r.paragraphs) {
        expect(p.lat.trim(), r.id).not.toBe('');
        expect(p.cyr.trim(), r.id).not.toBe('');
        expect(p.ru.trim(), r.id).not.toBe('');
      }
      expect(r.glossary.length, `${r.id}: глоссарий`).toBeGreaterThanOrEqual(3);
      for (const g of r.glossary) {
        expect(g.lat.trim(), r.id).not.toBe('');
        expect(g.cyr.trim(), r.id).not.toBe('');
        expect(g.ru.trim(), r.id).not.toBe('');
      }
      expect(r.questions.length, `${r.id}: вопросы`).toBeGreaterThanOrEqual(2);
      r.questions.forEach((q) => expectChoiceValid(q, `${r.id}: ${q.id}`));
    }
    expect(getReading(READINGS[0].id)).toBe(READINGS[0]);
    expect(() => getReading('нет')).toThrow();
  });

  it('все id вопросов в курсе уникальны', () => {
    const ids: string[] = [];
    for (const id of REGULAR_MODULE_IDS) {
      ids.push(...MODULE_QUIZ[id].map((q) => q.id));
      ids.push(...PHRASES[id].map((p) => p.lat + '|' + p.ru));
    }
    ids.push(...ALPHABET_QUIZ.map((q) => q.id));
    for (const d of DIALOGUES) ids.push(...d.quiz.map((q) => q.id));
    for (const r of READINGS) ids.push(...r.questions.map((q) => q.id));
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe('данные: правовые документы', () => {
  it('три документа с непустыми разделами и уникальными id', () => {
    expect(LEGAL_DOC_IDS).toEqual(['terms', 'privacy', 'consent']);
    for (const id of LEGAL_DOC_IDS) {
      const doc = LEGAL_DOCS[id];
      expect(doc.id).toBe(id);
      expect(doc.title.trim()).not.toBe('');
      expect(doc.intro.trim()).not.toBe('');
      expect(doc.version.trim()).not.toBe('');
      expect(doc.updated.trim()).not.toBe('');
      expect(doc.sections.length).toBeGreaterThanOrEqual(5);
      for (const section of doc.sections) {
        expect(section.heading.trim()).not.toBe('');
        expect(section.paragraphs.length).toBeGreaterThan(0);
        for (const p of section.paragraphs) expect(p.trim()).not.toBe('');
      }
    }
  });
});

describe('данные: достижения', () => {
  it('38 достижений, map согласован', () => {
    expect(ACHIEVEMENTS).toHaveLength(38);
    for (const a of ACHIEVEMENTS) {
      expect(ACHIEVEMENT_MAP[a.id]).toBe(a);
      expect(a.emoji.trim(), a.id).not.toBe('');
    }
  });
});
