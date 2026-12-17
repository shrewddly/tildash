// Обращение в поддержку. Адрес получателя не выводится в интерфейсе:
// письмо открывается в почтовой программе пользователя готовым черновиком.
export const SUPPORT_EMAIL = 'arlen.eupov@mail.ru';

export const SUPPORT_TOPICS = [
  'Вопрос по приложению',
  'Ошибка или сбой',
  'Идея улучшения',
  'Неточность в учебных материалах',
  'Другое',
] as const;

export const MIN_SUPPORT_MESSAGE = 10;
export const MAX_SUPPORT_MESSAGE = 2000;

export interface SupportDraft {
  name: string;
  contact: string;
  topic: string;
  message: string;
}

export function supportSubject(draft: SupportDraft): string {
  const topic = draft.topic.trim() || 'Обращение';
  return `Тильдаш — ${topic}`;
}

export function supportBody(draft: SupportDraft): string {
  const lines: string[] = [draft.message.trim()];
  const details: string[] = [];
  if (draft.name.trim()) details.push(`Имя: ${draft.name.trim()}`);
  if (draft.contact.trim()) details.push(`Для ответа: ${draft.contact.trim()}`);
  if (details.length > 0) lines.push('', '—', ...details);
  return lines.join('\n');
}

export function supportMailto(draft: SupportDraft): string {
  const subject = encodeURIComponent(supportSubject(draft));
  const body = encodeURIComponent(supportBody(draft));
  return `mailto:${SUPPORT_EMAIL}?subject=${subject}&body=${body}`;
}

export function supportClipboardText(draft: SupportDraft): string {
  return `Тема: ${supportSubject(draft)}\n\n${supportBody(draft)}`;
}

/** Проверка формы перед открытием почтового приложения. Возвращает текст ошибки или пустую строку. */
export function supportDraftError(draft: SupportDraft): string {
  const message = draft.message.trim();
  if (!message) return 'Напишите сообщение — без него письмо не отправить.';
  if (message.length < MIN_SUPPORT_MESSAGE) {
    return `Расскажите чуть подробнее: не меньше ${MIN_SUPPORT_MESSAGE} символов.`;
  }
  if (message.length > MAX_SUPPORT_MESSAGE) {
    return `Сообщение слишком длинное: максимум ${MAX_SUPPORT_MESSAGE} символов.`;
  }
  if (!draft.topic.trim()) return 'Выберите тему обращения.';
  return '';
}
