import { useEffect, useState } from 'react';
import { MODULES, WORDS } from '../data';
import { IconCheck, IconDownload, IconInfo, IconRefresh, IconVolume } from '../components/Icons';
import { ConfirmDialog, ScreenHeader } from '../components/ui';
import { DAILY_GOALS, MAX_VOICE_RATE, MIN_VOICE_RATE, type SettingsPatch } from '../lib/progress';
import { navigate } from '../lib/router';
import { speechSupported } from '../lib/speech';
import { useStore } from '../lib/store';

interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

const GOAL_DESCRIPTIONS: Record<number, string> = {
  20: 'около 5 минут в день',
  40: 'около 10 минут в день',
  70: '15–20 минут в день',
};

function detectStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  const mq = window.matchMedia?.('(display-mode: standalone)').matches ?? false;
  const iosStandalone = (navigator as Navigator & { standalone?: boolean }).standalone === true;
  return mq || iosStandalone;
}

function isIOS(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  return /iphone|ipad|ipod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
}

export function ProfileScreen() {
  const { state, account, updateSettings, resetAll, say } = useStore();
  const [name, setName] = useState(state.name);
  const [confirmReset, setConfirmReset] = useState(false);
  const [installEvent, setInstallEvent] = useState<InstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState<boolean>(() => detectStandalone());
  const [installNote, setInstallNote] = useState('');
  const ios = isIOS();
  const supported = speechSupported();

  useEffect(() => {
    setName(state.name);
  }, [state.name]);

  useEffect(() => {
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setInstallEvent(e as InstallPromptEvent);
    };
    const onInstalled = () => {
      setInstalled(true);
      setInstallEvent(null);
    };
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  const patch = (p: SettingsPatch) => updateSettings(p);
  const trimmed = name.trim().slice(0, 30);
  const nameChanged = trimmed !== state.name;

  const saveName = () => {
    if (nameChanged) patch({ name: trimmed });
  };

  const testVoice = () => {
    say('Селям! Сабанъыз хайыр! Сагъ олунъыз!');
  };

  const install = async () => {
    if (!installEvent) {
      setInstallNote('Кнопка установки появится, когда браузер предложит установить приложение. Можно также выбрать «Установить приложение» в меню браузера.');
      return;
    }
    try {
      await installEvent.prompt();
      const choice = await installEvent.userChoice;
      if (choice.outcome === 'accepted') setInstalled(true);
      setInstallEvent(null);
    } catch {
      setInstallEvent(null);
    }
  };

  return (
    <div className="screen">
      <ScreenHeader title="Профиль и настройки" subtitle="Всё хранится только на этом устройстве" />

      {/* Аккаунт */}
      <section className="card settings-card account-banner">
        <div className="account-banner-row">
          <div className="account-avatar" aria-hidden="true">
            {account ? account.email.slice(0, 1).toUpperCase() : '👤'}
          </div>
          <div className="account-banner-text">
            <div className="settings-title">{account ? 'Вы вошли в аккаунт' : 'Гостевой режим'}</div>
            <div className="account-email">{account ? account.email : 'Аккаунт не создан'}</div>
            <p className="settings-hint">
              {account
                ? 'Прогресс этого аккаунта хранится отдельно от гостевого.'
                : 'Можно заниматься без аккаунта или создать его, чтобы хранить прогресс отдельно.'}
            </p>
          </div>
        </div>
        <div className="settings-links">
          <button type="button" className="btn btn-primary btn-block" onClick={() => navigate('/account')}>
            {account ? 'Управление аккаунтом' : 'Войти или создать аккаунт'}
          </button>
        </div>
      </section>

      <div className="profile-hero">
        <div className="profile-avatar" aria-hidden="true">
          {state.name ? state.name.slice(0, 1).toUpperCase() : '🙂'}
        </div>
        <div>
          <div className="profile-hello">{state.name ? `Привет, ${state.name}!` : 'Привет!'}</div>
          <div className="profile-sub">Настройте обучение под себя — изменения применяются сразу.</div>
        </div>
      </div>

      {/* Имя */}
      <section className="card settings-card">
        <h2 className="settings-title">Как вас зовут</h2>
        <div className="name-row">
          <input
            type="text"
            className="text-input"
            value={name}
            onChange={(e) => setName(e.target.value)}
            onBlur={saveName}
            onKeyDown={(e) => {
              if (e.key === 'Enter') saveName();
            }}
            maxLength={30}
            placeholder="Имя (необязательно)"
            aria-label="Имя"
            autoComplete="off"
          />
          <button type="button" className="btn btn-primary" onClick={saveName} disabled={!nameChanged}>
            Сохранить
          </button>
        </div>
        <p className="settings-hint">Имя используется только для приветствия на главном экране.</p>
      </section>

      {/* Алфавит */}
      <section className="card settings-card">
        <h2 className="settings-title">Алфавит</h2>
        <div className="segmented" role="radiogroup" aria-label="Алфавит">
          <button
            type="button"
            role="radio"
            aria-checked={state.script === 'lat'}
            className={`segmented-btn ${state.script === 'lat' ? 'selected' : ''}`}
            onClick={() => patch({ script: 'lat' })}
          >
            <span className="segmented-main">Латиница</span>
            <span className="segmented-sub">Selâm!</span>
          </button>
          <button
            type="button"
            role="radio"
            aria-checked={state.script === 'cyr'}
            className={`segmented-btn ${state.script === 'cyr' ? 'selected' : ''}`}
            onClick={() => patch({ script: 'cyr' })}
          >
            <span className="segmented-main">Кириллица</span>
            <span className="segmented-sub">Селям!</span>
          </button>
        </div>
        <p className="settings-hint">
          Один и тот же текст можно читать на двух алфавитах. Словарь, диалоги и упражнения переключатся мгновенно.
        </p>
      </section>

      {/* Тема */}
      <section className="card settings-card">
        <h2 className="settings-title">Тема оформления</h2>
        <div className="segmented" role="radiogroup" aria-label="Тема оформления">
          <button
            type="button"
            role="radio"
            aria-checked={state.theme === 'light'}
            className={`segmented-btn ${state.theme === 'light' ? 'selected' : ''}`}
            onClick={() => patch({ theme: 'light' })}
          >
            <span className="segmented-main">Светлая</span>
            <span className="segmented-sub">как раньше</span>
          </button>
          <button
            type="button"
            role="radio"
            aria-checked={state.theme === 'dark'}
            className={`segmented-btn ${state.theme === 'dark' ? 'selected' : ''}`}
            onClick={() => patch({ theme: 'dark' })}
          >
            <span className="segmented-main">Тёмная</span>
            <span className="segmented-sub">для вечера</span>
          </button>
        </div>
        <p className="settings-hint">
          Тема применяется сразу и запоминается на этом устройстве. Светлая тема выглядит точно так же, как прежде.
        </p>
      </section>

      {/* Цель дня */}
      <section className="card settings-card">
        <h2 className="settings-title">Цель на день</h2>
        <div className="goal-chips" role="radiogroup" aria-label="Ежедневная цель в XP">
          {DAILY_GOALS.map((g) => (
            <button
              key={g}
              type="button"
              role="radio"
              aria-checked={state.dailyGoalXp === g}
              className={`goal-chip ${state.dailyGoalXp === g ? 'selected' : ''}`}
              onClick={() => patch({ dailyGoalXp: g })}
            >
              <span className="goal-chip-title">{g} XP</span>
              <span className="goal-chip-sub">{GOAL_DESCRIPTIONS[g]}</span>
            </button>
          ))}
        </div>
      </section>

      {/* Звук */}
      <section className="card settings-card">
        <h2 className="settings-title">Звук и озвучивание</h2>
        <label className="toggle-row">
          <span className="toggle-text">
            <strong>Озвучивать слова и фразы</strong>
            <small>Встроенный синтезатор речи браузера читает русскую транскрипцию</small>
          </span>
          <input
            type="checkbox"
            className="switch"
            checked={state.sound}
            onChange={(e) => patch({ sound: e.target.checked })}
            aria-label="Озвучивание"
          />
        </label>

        <div className={`rate-block ${!state.sound ? 'is-disabled' : ''}`}>
          <div className="rate-head">
            <label htmlFor="voice-rate" className="rate-label">
              Скорость речи
            </label>
            <span className="rate-value">{state.voiceRate.toFixed(2)}×</span>
          </div>
          <input
            id="voice-rate"
            type="range"
            className="range"
            min={MIN_VOICE_RATE}
            max={MAX_VOICE_RATE}
            step={0.05}
            value={state.voiceRate}
            disabled={!state.sound}
            onChange={(e) => patch({ voiceRate: Math.round(Number(e.target.value) * 100) / 100 })}
          />
          <div className="rate-marks" aria-hidden="true">
            <span>медленнее</span>
            <span>быстрее</span>
          </div>
          <button type="button" className="btn btn-ghost btn-sm" onClick={testVoice} disabled={!state.sound || !supported}>
            <IconVolume size={16} /> Проверить голос
          </button>
        </div>

        {!supported ? (
          <div className="tip-box tip-box-warn">
            <strong>Синтезатор речи недоступен.</strong> Этот браузер не поддерживает Web Speech API или в системе нет
            русского голоса. Уроки и игры работают полностью, просто без озвучивания: в заданиях на слух отвечайте по
            памяти, а произношение смотрите в русской транскрипции.
          </div>
        ) : (
          <p className="settings-hint">
            Голос — встроенный русский синтезатор вашего устройства. Произношение приблизительное: оно помогает
            запомнить ритм слова, но не заменяет аудио носителя.
          </p>
        )}
      </section>

      {/* Установка */}
      <section className="card settings-card">
        <h2 className="settings-title">Установить как приложение</h2>
        {installed ? (
          <div className="install-ok">
            <IconCheck size={18} /> Приложение уже открыто как установленное — работает офлайн.
          </div>
        ) : (
          <>
            <p className="settings-text">
              «Тильдаш» — прогрессивное веб-приложение (PWA). После установки оно открывается с домашнего экрана,
              работает без интернета и не занимает много места.
            </p>
            {installEvent ? (
              <button type="button" className="btn btn-teal btn-block" onClick={install}>
                <IconDownload size={18} /> Установить «Тильдаш»
              </button>
            ) : ios ? (
              <div className="tip-box">
                <strong>На iPhone и iPad:</strong> в Safari нажмите кнопку «Поделиться» (квадрат со стрелкой вверх) и
                выберите «На экран „Домой“».
              </div>
            ) : (
              <>
                <button type="button" className="btn btn-teal btn-block" onClick={install}>
                  <IconDownload size={18} /> Установить «Тильдаш»
                </button>
                <p className="settings-hint">
                  Если окно установки не открылось, нажмите на значок меню браузера и выберите «Установить приложение»
                  или «Добавить на главный экран».
                </p>
              </>
            )}
            {installNote ? <p className="settings-hint">{installNote}</p> : null}
          </>
        )}
      </section>

      {/* Данные */}
      <section className="card settings-card">
        <h2 className="settings-title">Данные и память</h2>
        <p className="settings-text">
          Прогресс, достижения и настройки хранятся в локальном хранилище браузера и никуда не отправляются: у
          гостевого режима и у каждого аккаунта на этом устройстве своя отдельная копия. Если очистить данные сайта или
          сменить устройство, прогресс не сохранится.
        </p>
        <div className="settings-links">
          <button type="button" className="btn btn-ghost btn-block" onClick={() => navigate('/legal/privacy')}>
            Политика конфиденциальности
          </button>
          <button type="button" className="btn btn-ghost btn-block" onClick={() => navigate('/about')}>
            <IconInfo size={18} /> О приложении и правовая информация
          </button>
          <button type="button" className="btn btn-soft-danger btn-block" onClick={() => setConfirmReset(true)}>
            <IconRefresh size={18} /> Сбросить весь прогресс
          </button>
        </div>
      </section>

      <p className="screen-footnote">
        Тильдаш · версия 1.0.0 · {MODULES.length} модулей · {WORDS.length} слов в словаре
      </p>

      <ConfirmDialog
        open={confirmReset}
        title="Сбросить весь прогресс?"
        text="Будут удалены опыт, серия дней, достижения, рекорды и настройки. Это действие нельзя отменить."
        confirmLabel="Сбросить"
        cancelLabel="Отмена"
        danger
        onConfirm={() => {
          setConfirmReset(false);
          resetAll();
          navigate('/');
        }}
        onCancel={() => setConfirmReset(false)}
      />
    </div>
  );
}
