import { LEGAL_DOCS, LEGAL_DOC_IDS } from '../data';
import { AccountForm } from '../components/AccountForm';
import { ScreenHeader } from '../components/ui';
import { navigate } from '../lib/router';
import { useStore } from '../lib/store';

export function AccountScreen() {
  const { account, logout } = useStore();

  if (account) {
    return (
      <div className="screen">
        <ScreenHeader title="Аккаунт" subtitle="Вы вошли в аккаунт" backTo="/profile" />
        <section className="card settings-card account-card">
          <div className="account-avatar" aria-hidden="true">
            {account.email.slice(0, 1).toUpperCase()}
          </div>
          <div>
            <div className="settings-title">Вы вошли как</div>
            <div className="account-email">{account.email}</div>
            <p className="settings-hint">
              Согласие на обработку персональных данных получено{' '}
              {new Date(account.consent.acceptedAt).toLocaleDateString('ru-RU')} (редакция {account.consent.version}).
            </p>
          </div>
        </section>
        <section className="card settings-card">
          <h2 className="settings-title">Что дальше</h2>
          <p className="settings-text">
            Прогресс, достижения и настройки сохраняются отдельно для этого аккаунта в памяти браузера на этом
            устройстве. Когда вы выходите из аккаунта, возвращается гостевой прогресс — он не смешивается с аккаунтом.
          </p>
          <div className="settings-links">
            <button type="button" className="btn btn-primary btn-block" onClick={() => navigate('/profile')}>
              Перейти в профиль
            </button>
            <button type="button" className="btn btn-ghost btn-block" onClick={logout}>
              Выйти из аккаунта
            </button>
          </div>
        </section>
        <section className="card settings-card">
          <h2 className="settings-title">Документы</h2>
          <div className="settings-links">
            {LEGAL_DOC_IDS.map((id) => (
              <button
                key={id}
                type="button"
                className="btn btn-ghost btn-block"
                onClick={() => navigate(`/legal/${id}`)}
              >
                {LEGAL_DOCS[id].linkTitle}
              </button>
            ))}
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="screen">
      <ScreenHeader title="Аккаунт" subtitle="Вход и регистрация — по желанию" backTo="/profile" />

      <AccountForm onSuccess={() => navigate('/profile')} />

      <section className="card settings-card">
        <h2 className="settings-title">Как это устроено</h2>
        <p className="settings-text">
          Аккаунт хранится локально в этом браузере: адрес почты и хеш пароля не отправляются на серверы, а прогресс
          аккаунта хранится отдельно от гостевого. Поэтому вход работает и без интернета, но синхронизации между
          устройствами нет.
        </p>
        <div className="settings-links">
          {LEGAL_DOC_IDS.map((id) => (
            <button
              key={id}
              type="button"
              className="btn btn-ghost btn-block"
              onClick={() => navigate(`/legal/${id}`)}
            >
              {LEGAL_DOCS[id].linkTitle}
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
