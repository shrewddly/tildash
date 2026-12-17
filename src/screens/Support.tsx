import { useState, type FormEvent } from 'react';
import { ScreenHeader } from '../components/ui';
import { navigate } from '../lib/router';
import {
  MAX_SUPPORT_MESSAGE,
  SUPPORT_TOPICS,
  supportClipboardText,
  supportDraftError,
  supportMailto,
  type SupportDraft,
} from '../lib/support';

const EMPTY_DRAFT: SupportDraft = {
  name: '',
  contact: '',
  topic: SUPPORT_TOPICS[0],
  message: '',
};

export function SupportScreen() {
  const [draft, setDraft] = useState<SupportDraft>(EMPTY_DRAFT);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);
  const [copied, setCopied] = useState(false);

  const patch = (p: Partial<SupportDraft>) => {
    setDraft((prev) => ({ ...prev, ...p }));
    setError('');
    setCopied(false);
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const problem = supportDraftError(draft);
    if (problem) {
      setError(problem);
      setSent(false);
      return;
    }
    setError('');
    setSent(true);
    window.location.href = supportMailto(draft);
  };

  const copyText = async () => {
    try {
      await navigator.clipboard.writeText(supportClipboardText(draft));
      setCopied(true);
    } catch {
      setCopied(false);
      setError('Не удалось скопировать текст — выделите его вручную или откройте почтовое приложение.');
    }
  };

  return (
    <div className="screen">
      <ScreenHeader title="Поддержка" subtitle="Ответим на вопрос и поможем разобраться" backTo="/profile" />

      <section className="card settings-card">
        <h2 className="settings-title">Обращение в поддержку</h2>
        <p className="settings-text">
          Опишите вопрос или предложение. После нажатия кнопки откроется ваше почтовое приложение с готовым черновиком
          письма — останется только отправить его. Адрес получателя подставится автоматически.
        </p>

        <form className="support-form" onSubmit={submit} noValidate>
          <label className="field">
            <span className="field-label">Тема обращения</span>
            <select
              className="text-input"
              value={draft.topic}
              onChange={(e) => patch({ topic: e.target.value })}
            >
              {SUPPORT_TOPICS.map((topic) => (
                <option key={topic} value={topic}>
                  {topic}
                </option>
              ))}
            </select>
          </label>

          <div className="support-row">
            <label className="field">
              <span className="field-label">Как вас зовут (необязательно)</span>
              <input
                type="text"
                className="text-input"
                value={draft.name}
                onChange={(e) => patch({ name: e.target.value })}
                maxLength={60}
                placeholder="Имя"
                autoComplete="name"
              />
            </label>
            <label className="field">
              <span className="field-label">Контакт для ответа (необязательно)</span>
              <input
                type="text"
                className="text-input"
                value={draft.contact}
                onChange={(e) => patch({ contact: e.target.value })}
                maxLength={120}
                placeholder="Почта или телефон"
                autoComplete="email"
              />
            </label>
          </div>

          <label className="field">
            <span className="field-label">Сообщение</span>
            <textarea
              className="text-input support-textarea"
              value={draft.message}
              onChange={(e) => patch({ message: e.target.value })}
              maxLength={MAX_SUPPORT_MESSAGE}
              rows={6}
              placeholder="Что случилось или что хотелось бы улучшить?"
              required
            />
            <span className="field-hint">
              {draft.message.trim().length}/{MAX_SUPPORT_MESSAGE} символов
            </span>
          </label>

          {error ? (
            <div className="tip-box tip-box-warn" role="alert">
              {error}
            </div>
          ) : null}

          <div className="settings-links">
            <button type="submit" className="btn btn-primary btn-block btn-lg">
              Открыть письмо в почте
            </button>
            {sent ? (
              <button type="button" className="btn btn-ghost btn-block" onClick={copyText}>
                {copied ? 'Текст письма скопирован' : 'Скопировать текст письма'}
              </button>
            ) : null}
          </div>

          {sent ? (
            <div className="tip-box" role="status">
              Если почтовая программа не открылась, скопируйте текст письма и отправьте его с любого удобного адреса.
              Мы ответим, если вы оставили контакт для связи.
            </div>
          ) : null}
        </form>

        <div className="settings-links">
          <button type="button" className="btn btn-ghost btn-block" onClick={() => navigate('/how-it-works')}>
            Как это работает
          </button>
        </div>
      </section>

      <p className="screen-footnote">
        Форма не отправляет данные через интернет: письмо уходит только из вашей почтовой программы.
      </p>
    </div>
  );
}
