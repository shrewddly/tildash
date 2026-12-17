// Этапы учебного пути: по четыре модуля в каждом.

import type { ModuleId } from '../data/types';

export interface ModuleStage {
  id: string;
  title: string;
  subtitle: string;
  moduleIds: ModuleId[];
}

export const MODULE_STAGES: ModuleStage[] = [
  {
    id: 'start',
    title: 'Первые шаги',
    subtitle: 'Алфавит, приветствия, знакомство и семья',
    moduleIds: ['elifbe', 'selam', 'tanisuv', 'qoranta'],
  },
  {
    id: 'everyday',
    title: 'Каждый день',
    subtitle: 'Числа, цвета, еда и дом',
    moduleIds: ['sayilar', 'renkler', 'ash', 'ev'],
  },
  {
    id: 'around',
    title: 'Вокруг меня',
    subtitle: 'Природа, время, тело и одежда',
    moduleIds: ['tabiat', 'vaqit', 'ten', 'kiyim'],
  },
  {
    id: 'world',
    title: 'В городе и в мире',
    subtitle: 'Дорога, покупки, профессии и погода',
    moduleIds: ['yol', 'sheer', 'kesp', 'mevsim'],
  },
  {
    id: 'study',
    title: 'Учёба и чувства',
    subtitle: 'Школа, эмоции, праздники и история',
    moduleIds: ['oquv', 'hisler', 'kultura', 'tarih'],
  },
  {
    id: 'discover',
    title: 'Мир вокруг',
    subtitle: 'География, технологии, кафе и спорт',
    moduleIds: ['cografiya', 'tehnologiya', 'restoran', 'sport'],
  },
  {
    id: 'horizons',
    title: 'Большое путешествие',
    subtitle: 'Отдых, сад, финансы и страны',
    moduleIds: ['tatil', 'bag', 'maliye', 'dunya'],
  },
];
