import { useState, type FormEvent } from 'react';
import { LEGAL_DOCS, LEGAL_DOC_IDS, type LegalDocId } from '../data';
import { Modal } from './ui';
import { AuthError, MIN_PASSWORD_LENGTH } from '../lib/auth';
import { useStore } from '../lib/store';
import { LegalDocumentContent } from '../screens/Legal';

export type AccountFormMode = 'register' | 'login';

/**
 * Форма регистрации и входа. Используется на экране «Аккаунт» и на стартовом
 * экране первого входа, чтобы не дублировать поля, согласие и правовые документы.
 */
export function AccountForm({
  initialMode = 'register',
  onSuccess,
}: {
  initialMode?: AccountFormMode;
  onSuccess?: () => void;
}) {
  const { register, login } = useStore();
  const [mode, setMode] = useState<AccountFormMode>(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [openDoc, setOpenDoc] = useState<LegalDocId | null>(null);

  const switchMode = (next: AccountFormMode) => {
    setMode(next);
    setError('');
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    if (!consent) {
      setError('Нужно принять соглашение и дать согласие на обработку персональных данных.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      if (mode === 'register') await register({ email, password, consent });
      else await login({ email, password, consent });
      onSuccess?.();
    } catch (err) {
      setError(err instanceof AuthError ? err.message : 'Не удалось выполнить действие. Попробуйте ещё раз.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div className="segmented account-tabs" role="tablist" aria-label="Вход или регистрация">
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'register'}
          className={`segmented-btn ${mode === 'register' ? 'selected' : ''}`}
          onClick={() => switchMode('register')}
        >
          <span className="segmented-main">Регистрация</span>
          <span className="segmented-sub">новый аккаунт</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'login'}
          className={`segmented-btn ${mode === 'login' ? 'selected' : ''}`}
          onClick={() => switchMode('login')}
        >
          <span className="segmented-main">Вход</span>
          <span className="segmented-sub">уже есть аккаунт</span>
        </button>
      </div>

      <form className="card settings-card auth-card" onSubmit={submit} noValidate>
        <h2 className="settings-title">{mode === 'register' ? 'Создать аккаунт' : 'Войти в аккаунт'}</h2>
        <p className="settings-text">
          {mode === 'register'
            ? 'Аккаунт позволит хранить прогресс отдельно от гостевого режима. Текущий прогресс на этом устройстве перейдёт в новый аккаунт.'
            : 'Введите электронную почту и пароль, указанные при регистрации на этом устройстве.'}
        </p>

        <label className="field-label" htmlFor="account-email">
          Электронная почта
        </label>
        <input
          id="account-email"
          className="text-input"
          type="email"
          inputMode="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="name@example.ru"
          autoComplete="email"
          maxLength={254}
          required
        />

        <label className="field-label" htmlFor="account-password">
          Пароль
        </label>
        <input
          id="account-password"
          className="text-input"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder={mode === 'register' ? `Не короче ${MIN_PASSWORD_LENGTH} символов` : 'Ваш пароль'}
          autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
          minLength={MIN_PASSWORD_LENGTH}
          maxLength={128}
          required
        />
        {mode === 'register' ? (
          <p className="field-help">Пароль хранится только в виде необратимого хеша и никуда не отправляется.</p>
        ) : null}

        <label className="consent-row">
          <input
            type="checkbox"
            className="consent-check"
            checked={consent}
            onChange={(e) => {
              setConsent(e.target.checked);
              if (e.target.checked) setError('');
            }}
          />
          <span>
            Я принимаю{' '}
            <button type="button" className="legal-link" onClick={() => setOpenDoc('terms')}>
              Пользовательское соглашение
            </button>
            , подтверждаю, что ознакомлен(а) с{' '}
            <button type="button" className="legal-link" onClick={() => setOpenDoc('privacy')}>
              Политикой конфиденциальности
            </button>
            , и даю{' '}
            <button type="button" className="legal-link" onClick={() => setOpenDoc('consent')}>
              Согласие на обработку персональных данных
            </button>
            .
          </span>
        </label>

        {error ? (
          <div className="auth-error" role="alert">
            {error}
          </div>
        ) : null}

        <button
          type="submit"
          className="btn btn-primary btn-block btn-lg"
          disabled={busy || !consent || !email.trim() || !password}
        >
          {busy ? 'Подождите…' : mode === 'register' ? 'Создать аккаунт' : 'Войти'}
        </button>

        <p className="auth-legal-note">
          {mode === 'register'
            ? 'Нажимая «Создать аккаунт», вы принимаете пользовательское соглашение и подтверждаете, что ознакомились с политикой конфиденциальности.'
            : 'Нажимая «Войти», вы принимаете пользовательское соглашение, подтверждаете ознакомление с политикой конфиденциальности и даёте согласие на обработку персональных данных.'}
        </p>
      </form>

      <Modal
        open={openDoc !== null}
        onClose={() => setOpenDoc(null)}
        title={openDoc ? LEGAL_DOCS[openDoc].title : undefined}
        variant="sheet"
      >
        {openDoc ? (
          <>
            <LegalDocumentContent doc={LEGAL_DOCS[openDoc]} />
            <div className="legal-modal-switch">
              {LEGAL_DOC_IDS.filter((id) => id !== openDoc).map((id) => (
                <button key={id} type="button" className="btn btn-ghost btn-sm" onClick={() => setOpenDoc(id)}>
                  {LEGAL_DOCS[id].linkTitle}
                </button>
              ))}
            </div>
            <button type="button" className="btn btn-primary btn-block" onClick={() => setOpenDoc(null)}>
              Закрыть
            </button>
          </>
        ) : null}
      </Modal>
    </>
  );
}
