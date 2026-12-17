import { describe, expect, it } from 'vitest';
import {
  MAX_SUPPORT_MESSAGE,
  MIN_SUPPORT_MESSAGE,
  SUPPORT_EMAIL,
  SUPPORT_TOPICS,
  supportBody,
  supportClipboardText,
  supportDraftError,
  supportMailto,
  supportSubject,
  type SupportDraft,
} from './support';

const draft: SupportDraft = {
  name: 'Айше',
  contact: 'aishe@example.com',
  topic: SUPPORT_TOPICS[0],
  message: 'Здравствуйте! В уроке про цвета не озвучивается слово.',
};

describe('support: письмо в поддержку', () => {
  it('письмо адресовано владельцу проекта, а тема и тело кодируются', () => {
    const link = supportMailto(draft);
    expect(link.startsWith(`mailto:${SUPPORT_EMAIL}?subject=`)).toBe(true);
    expect(decodeURIComponent(link.split('subject=')[1].split('&body=')[0])).toBe(
      'Тильдаш — Вопрос по приложению',
    );
    expect(decodeURIComponent(link.split('&body=')[1])).toContain(draft.message);
    expect(link).not.toContain(' ');
  });

  it('supportBody добавляет имя и контакт только если они указаны', () => {
    expect(supportBody(draft)).toContain('Имя: Айше');
    expect(supportBody(draft)).toContain('Для ответа: aishe@example.com');
    const anon = supportBody({ ...draft, name: '', contact: '' });
    expect(anon).toBe(draft.message);
  });

  it('supportSubject подставляет тему или запасной вариант', () => {
    expect(supportSubject({ ...draft, topic: 'Идея улучшения' })).toBe('Тильдаш — Идея улучшения');
    expect(supportSubject({ ...draft, topic: '  ' })).toBe('Тильдаш — Обращение');
  });

  it('текст для копирования не содержит адрес получателя', () => {
    const text = supportClipboardText(draft);
    expect(text.startsWith('Тема: Тильдаш — Вопрос по приложению'));
    expect(text).toContain(draft.message);
    expect(text).not.toContain(SUPPORT_EMAIL);
    expect(text).not.toContain('mailto:');
  });

  it('проверка формы не пропускает пустое и слишком короткое или длинное сообщение', () => {
    expect(supportDraftError(draft)).toBe('');
    expect(supportDraftError({ ...draft, message: '   ' })).toContain('Напишите сообщение');
    expect(supportDraftError({ ...draft, message: 'а'.repeat(MIN_SUPPORT_MESSAGE - 1) })).toContain(
      'чуть подробнее',
    );
    expect(supportDraftError({ ...draft, message: 'а'.repeat(MIN_SUPPORT_MESSAGE) })).toBe('');
    expect(supportDraftError({ ...draft, message: 'а'.repeat(MAX_SUPPORT_MESSAGE + 1) })).toContain(
      'слишком длинное',
    );
    expect(supportDraftError({ ...draft, topic: '' })).toContain('тему');
  });
});
