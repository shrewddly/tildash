import { useEffect, useState } from 'react';
import { AccountForm } from '../components/AccountForm';
import { IconCheck } from '../components/Icons';
import { Mascot } from '../components/Mascot';
import { LogoMark } from '../components/ui';
import { navigate } from '../lib/router';
import { useStore } from '../lib/store';

type Choice = 'menu' | 'register' | 'login' | 'guest' | 'done';

/**
 * Стартовый экран первого входа: меню аккаунта (создать, войти или
 * продолжить как гость) и запуск интерактивного руководства.
 */
export function WelcomeScreen() {
  const { state, account, completeIntro, startTour } = useStore();
  const [choice, setChoice] = useState<Choice>(() => (account ? 'done' : 'menu'));

  useEffect(() => {
    if (account && (choice === 'menu' || choice === 'guest')) setChoice('done');
  }, [account, choice]);

  const effective: Choice = account && (choice === 'menu' || choice === 'guest') ? 'done' : choice;

  const startGuide = () => {
    startTour();
    navigate('/path');
  };

  const startLearning = () => {
    completeIntro();
    navigate('/path');
  };

  return (
    <div className="onboarding welcome">
      <div className="onboarding-inner welcome-inner">
        <div className="onboarding-top">
          <span className="brand">
            <LogoMark size={30} />
            <span className="brand-name">Тильдаш</span>
          </span>
          <span className="welcome-badge">Первый вход</span>
        </div>

        <div className="welcome-hero">
          <div className="welcome-mascot">
            <Mascot mood="happy" size={140} />
          </div>
          <h1 className="welcome-title">Добро пожаловать{state.name ? `, ${state.name}` : ''}!</h1>
          <p className="welcome-text">
            Настройка готова. Осталось два необязательных шага: при желании создать аккаунт и посмотреть короткое
            интерактивное руководство по приложению.
          </p>
        </div>

        <section className="card welcome-card" aria-labelledby="welcome-account-title">
          <div className="welcome-card-head">
            <span className="welcome-step-num" aria-hidden="true">
              1
            </span>
            <div>
              <h2 className="welcome-card-title" id="welcome-account-title">
                Аккаунт
              </h2>
              <p className="welcome-card-sub">по желанию — можно заниматься и без него</p>
            </div>
          </div>

          {effective === 'menu' ? (
            <>
              <p className="welcome-card-text">
                Аккаунт хранит прогресс отдельно от гостевого прямо на этом устройстве: без сервера, рекламы и
                синхронизации между устройствами.
              </p>
              <div className="welcome-menu">
                <button type="button" className="btn btn-primary btn-block" onClick={() => setChoice('register')}>
                  Создать аккаунт
                </button>
                <button type="button" className="btn btn-ghost btn-block" onClick={() => setChoice('login')}>
                  Войти в аккаунт
                </button>
                <button type="button" className="btn btn-ghost btn-block" onClick={() => setChoice('guest')}>
                  Продолжить как гость
                </button>
              </div>
            </>
          ) : null}

          {effective === 'register' || effective === 'login' ? (
            <>
              <button type="button" className="btn btn-ghost btn-sm welcome-back" onClick={() => setChoice('menu')}>
                ← Назад к выбору
              </button>
              <AccountForm
                key={effective}
                initialMode={effective}
                onSuccess={() => setChoice('done')}
              />
            </>
          ) : null}

          {effective === 'guest' ? (
            <>
              <div className="welcome-state">
                <span className="welcome-state-icon" aria-hidden="true">
                  👤
                </span>
                <div>
                  <div className="welcome-state-title">Гостевой режим</div>
                  <p className="welcome-state-text">
                    Прогресс будет храниться в этом браузере. Аккаунт можно создать позже в профиле — тогда текущий
                    прогресс перейдёт в него.
                  </p>
                </div>
              </div>
              <div className="welcome-menu">
                <button type="button" className="btn btn-ghost btn-block" onClick={() => setChoice('register')}>
                  Всё-таки создать аккаунт
                </button>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => setChoice('menu')}>
                  Выбрать другой вариант
                </button>
              </div>
            </>
          ) : null}

          {effective === 'done' ? (
            <div className="welcome-state">
              <span className="welcome-state-icon" aria-hidden="true">
                <IconCheck size={18} />
              </span>
              <div>
                <div className="welcome-state-title">Аккаунт готов</div>
                {account ? <div className="welcome-account-email">{account.email}</div> : null}
                <p className="welcome-state-text">
                  Прогресс сохраняется отдельно от гостевого на этом устройстве. Войти или выйти можно в профиле.
                </p>
              </div>
            </div>
          ) : null}
        </section>

        <section className="card welcome-card welcome-guide" aria-labelledby="welcome-guide-title">
          <div className="welcome-card-head">
            <span className="welcome-step-num" aria-hidden="true">
              2
            </span>
            <div>
              <h2 className="welcome-card-title" id="welcome-guide-title">
                Знакомство с приложением
              </h2>
              <p className="welcome-card-sub">7 коротких шагов с подсветкой</p>
            </div>
          </div>
          <p className="welcome-card-text">
            Руководство покажет, где находятся цель дня, следующий урок, слово дня, быстрые разделы, модули курса,
            навигация и настройки профиля.
          </p>
          <div className="welcome-menu">
            <button type="button" className="btn btn-teal btn-block" onClick={startGuide}>
              Пройти интерактивное руководство
            </button>
            <button type="button" className="btn btn-primary btn-block" onClick={startLearning}>
              Начать учиться
            </button>
          </div>
          <p className="welcome-note">Руководство можно запустить снова в профиле или в разделе «Как это работает».</p>
        </section>
      </div>
    </div>
  );
}
