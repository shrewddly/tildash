export * from './types';
export * from './alphabet';
export * from './words';
export * from './grammar';
export * from './grammar-exercises';
export * from './dialogues';
export * from './readings';
export * from './course';
export * from './legal';
export * from './achievements';

import { DIALOGUES } from './dialogues';
import { READINGS } from './readings';

export function getDialogue(id: string) {
  const found = DIALOGUES.find((d) => d.id === id);
  if (!found) throw new Error(`Неизвестный диалог: ${id}`);
  return found;
}

export function getReading(id: string) {
  const found = READINGS.find((r) => r.id === id);
  if (!found) throw new Error(`Неизвестный текст: ${id}`);
  return found;
}
