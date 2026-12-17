import { Mascot } from '../components/Mascot';
import { navigate } from '../lib/router';

export function NotFoundScreen() {
  return (
    <div className="screen">
      <div className="empty-state">
        <Mascot mood="thinking" size={160} />
        <h1>Такой страницы нет</h1>
        <p>Возможно, ссылка устарела или в адресе опечатка. Давайте вернёмся к обучению.</p>
        <div className="empty-actions">
          <button type="button" className="btn btn-primary" onClick={() => navigate('/path')}>
            На главную
          </button>
          <button type="button" className="btn btn-ghost" onClick={() => navigate('/progress')}>
            К прогрессу
          </button>
        </div>
      </div>
    </div>
  );
}
