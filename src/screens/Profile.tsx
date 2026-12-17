import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { MODULES, WORDS } from '../data';
import { IconCheck, IconDownload, IconInfo, IconRefresh, IconVolume } from '../components/Icons';
import { ConfirmDialog, ScreenHeader } from '../components/ui';
import { imageFileToAvatar } from '../lib/avatar';
import {
  notificationPermission,
  notificationsSupported,
  requestNotificationPermission,
  showSystemNotification,
  type NotificationPermissionState,
} from '../lib/notifications';
import { DAILY_GOALS, MAX_VOICE_RATE, MIN_VOICE_RATE, type SettingsPatch } from '../lib/progress';
import { navigate } from '../lib/router';
import { speechSupported, VOICE_SAMPLE_LAT } from '../lib/speech';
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

const PERMISSION_TEXT: Record<NotificationPermissionState, string> = {
  granted: 'Браузер разрешил системные уведомления — напоминания будут приходить, даже когда вкладка свёрнута.',
  default: 'Браузер ещё не спрашивал разрешение на уведомления. При включении появится запрос.',
  denied: 'Уведомления браузера запрещены в настройках сайта. Напоминания всё равно будут показываться баннером внутри приложения.',
  unsupported: 'Этот браузер не поддерживает системные уведомления. Напоминания будут показываться баннером внутри приложения.',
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

function SettingsGroup({
  title,
  hint,
  children,
}: {
  title: string;
  hint?: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const bodyId = useId();
  return (
    <section className={`card settings-group ${open ? 'is-open' : ''}`}>
      <button
        type="button"
        className="settings-group-head"
        aria-expanded={open}
        aria-controls={bodyId}
        onClick={() => setOpen((v) => !v)}
      >
        <span className="settings-group-title">{title}</span>
        {hint ? <span className="settings-group-hint">{hint}</span> : null}
        <span className="settings-group-chevron" aria-hidden="true">
          ▾
        </span>
      </button>
      <div className="settings-group-collapse" id={bodyId} aria-hidden={!open} inert={!open}>
        <div className="settings-group-body">{children}</div>
      </div>
    </section>
  );
}

export function ProfileScreen() {
  const { state, account, startTour, updateSettings, resetAll, say } = useStore();
  const [name, setName] = useState(state.name);
  const [confirmReset, setConfirmReset] = useState(false);
  const [installEvent, setInstallEvent] = useState<InstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState<boolean>(() => detectStandalone());
  const [installNote, setInstallNote] = useState('');
  const [avatarError, setAvatarError] = useState('');
  const [avatarBusy, setAvatarBusy] = useState(false);
  const [permission, setPermission] = useState<NotificationPermissionState>(() => notificationPermission());
  const [notifyNote, setNotifyNote] = useState('');
  const avatarInputRef = useRef<HTMLInputElement | null>(null);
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
    say({ lat: VOICE_SAMPLE_LAT });
  };

  const pickAvatar = () => avatarInputRef.current?.click();

  const onAvatarFile = async (file: File | undefined) => {
    if (!file) return;
    setAvatarError('');
    setAvatarBusy(true);
    try {
      const dataUrl = await imageFileToAvatar(file);
      patch({ avatar: dataUrl });
    } catch (e) {
      setAvatarError(e instanceof Error ? e.message : 'Не удалось загрузить фотографию.');
    } finally {
      setAvatarBusy(false);
      if (avatarInputRef.current) avatarInputRef.current.value = '';
    }
  };

  const toggleNotifications = async (checked: boolean) => {
    setNotifyNote('');
    if (!checked) {
      patch({ notifications: false });
      return;
    }
    const next = await requestNotificationPermission();
    setPermission(next);
    patch({ notifications: true });
    if (next === 'denied') {
      setNotifyNote('Системные уведомления запрещены, но напоминания будут показываться баннером в приложении.');
    }
  };

  const testNotification = async () => {
    let perm = permission;
    if (perm === 'default') {
      perm = await requestNotificationPermission();
      setPermission(perm);
    }
    if (perm === 'granted') {
      const shown = await showSystemNotification(
        'Тильдаш',
        'Так выглядит напоминание о занятии. Время и темы можно изменить в профиле.',
      );
      setNotifyNote(shown ? 'Тестовое уведомление отправлено.' : 'Не удалось показать уведомление — проверьте разрешения браузера.');
    } else if (perm === 'unsupported') {
      setNotifyNote('Браузер не поддерживает системные уведомления — напоминание появится баннером внутри приложения.');
    } else {
      setNotifyNote('Разрешите уведомления в настройках сайта в браузере, чтобы увидеть системное напоминание.');
    }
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

      <div className="profile-hero profile-hero-compact">
        <div className="profile-avatar" aria-hidden="true">
          {state.avatar ? (
            <img src={state.avatar} alt="" className="profile-avatar-img" />
          ) : state.name ? (
            state.name.slice(0, 1).toUpperCase()
          ) : (
            '🙂'
          )}
        </div>
        <div>
          <div className="profile-hello">{state.name ? `Привет, ${state.name}!` : 'Привет!'}</div>
          <div className="profile-sub">Настройки собраны по разделам — нажмите на нужный, чтобы раскрыть.</div>
        </div>
      </div>

      <SettingsGroup title="Профиль и аккаунт" hint={account ? account.email : 'гостевой режим'}>
        <div className="account-banner-row">
          <div className="account-avatar" aria-hidden="true">
            {state.avatar ? (
              <img src={state.avatar} alt="" className="profile-avatar-img" />
            ) : account ? (
              account.email.slice(0, 1).toUpperCase()
            ) : (
              '👤'
            )}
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
          <button type="button" className="btn btn-ghost btn-block" onClick={() => navigate('/account')}>
            {account ? 'Управление аккаунтом' : 'Войти или создать аккаунт'}
          </button>
        </div>

        <div className="settings-block">
          <h3 className="settings-subtitle">Фотография профиля</h3>
          <p className="settings-hint">JPG, PNG или WebP до 8 МБ. Фото обрезается до квадрата и хранится только на устройстве.</p>
          <div className="avatar-actions">
            <input
              ref={avatarInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="sr-only"
              onChange={(e) => void onAvatarFile(e.target.files?.[0])}
              aria-label="Выбрать фотографию профиля"
            />
            <button type="button" className="btn btn-teal btn-sm" onClick={pickAvatar} disabled={avatarBusy}>
              {avatarBusy ? 'Обработка…' : state.avatar ? 'Заменить фото' : 'Загрузить фото'}
            </button>
            {state.avatar ? (
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => patch({ avatar: '' })}>
                Удалить фото
              </button>
            ) : null}
          </div>
          {avatarError ? <div className="tip-box tip-box-warn">{avatarError}</div> : null}
        </div>

        <div className="settings-block">
          <h3 className="settings-subtitle">Как вас зовут</h3>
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
          <p className="settings-hint">Имя используется только для приветствия.</p>
        </div>
      </SettingsGroup>

      <SettingsGroup title="Обучение" hint={`${state.script === 'lat' ? 'латиница' : 'кириллица'} · цель ${state.dailyGoalXp} XP`}>
        <div className="settings-block">
          <h3 className="settings-subtitle">Алфавит</h3>
          <div className="segmented" role="radiogroup" aria-label="Алфавит">
            <button
              type="button"
              role="radio"
              aria-checked={state.script === 'lat'}
              className={`segmented-btn ${state.script === 'lat' ? 'selected' : ''}`}
              onClick={() => patch({ script: 'lat' })}
            >
              <span className="segmented-main">Латиница</span>
              <span className="segmented-sub">Selâm</span>
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={state.script === 'cyr'}
              className={`segmented-btn ${state.script === 'cyr' ? 'selected' : ''}`}
              onClick={() => patch({ script: 'cyr' })}
            >
              <span className="segmented-main">Кириллица</span>
              <span className="segmented-sub">Селям</span>
            </button>
          </div>
          <p className="settings-hint">
            Один и тот же текст можно читать на двух алфавитах: словарь, диалоги и упражнения переключатся мгновенно.
          </p>
        </div>

        <div className="settings-block">
          <h3 className="settings-subtitle">Цель на день</h3>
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
        </div>
      </SettingsGroup>

      <SettingsGroup title="Оформление и звук" hint={`${state.theme === 'dark' ? 'тёмная тема' : 'светлая тема'} · звук ${state.sound ? 'вкл' : 'выкл'}`}>
        <div className="settings-block">
          <h3 className="settings-subtitle">Тема оформления</h3>
          <div className="segmented" role="radiogroup" aria-label="Тема оформления">
            <button
              type="button"
              role="radio"
              aria-checked={state.theme === 'light'}
              className={`segmented-btn ${state.theme === 'light' ? 'selected' : ''}`}
              onClick={() => patch({ theme: 'light' })}
            >
              <span className="segmented-main">Светлая</span>
              <span className="segmented-sub">днём</span>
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
        </div>

        <div className="settings-block">
          <h3 className="settings-subtitle">Звук и озвучивание</h3>
          <label className="toggle-row">
            <span className="toggle-text">
              <strong>Озвучивать слова и фразы</strong>
              <small>Записи крымскотатарского голоса; запасной вариант — синтезатор браузера</small>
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
              <strong>Озвучивание недоступно.</strong> Этот браузер не умеет воспроизводить аудиозаписи и не поддерживает
              Web Speech API. Уроки и игры работают полностью, просто без озвучивания: в заданиях на слух отвечайте по
              памяти, а произношение смотрите в русской транскрипции.
            </div>
          ) : (
            <p className="settings-hint">
              Слова, примеры, диалоги и тексты читает крымскотатарский голос: записи сделаны заранее и работают офлайн.
              Если запись не загрузилась, включается встроенный синтезатор браузера по русской транскрипции — это
              приблизительное звучание, запасной вариант.
            </p>
          )}
        </div>
      </SettingsGroup>

      <SettingsGroup title="Уведомления" hint={state.notifications ? `каждый день в ${state.notifyTime}` : 'выключены'}>
        <div className="settings-block">
          <label className="toggle-row">
            <span className="toggle-text">
              <strong>Напоминания о занятиях</strong>
              <small>Баннер в приложении и системное уведомление, если браузер разрешил</small>
            </span>
            <input
              type="checkbox"
              className="switch"
              checked={state.notifications}
              onChange={(e) => void toggleNotifications(e.target.checked)}
              aria-label="Напоминания о занятиях"
            />
          </label>
          <p className="settings-hint">{PERMISSION_TEXT[permission]}</p>

          <div className={`reminder-settings ${!state.notifications ? 'is-disabled' : ''}`}>
            <label className="field field-inline">
              <span className="field-label">Время напоминания</span>
              <input
                type="time"
                className="text-input time-input"
                value={state.notifyTime}
                disabled={!state.notifications}
                onChange={(e) => patch({ notifyTime: e.target.value })}
              />
            </label>

            <label className="toggle-row toggle-row-compact">
              <span className="toggle-text">
                <strong>Слова к повторению</strong>
                <small>Когда в очереди есть слова для повторения</small>
              </span>
              <input
                type="checkbox"
                className="switch"
                checked={state.notifyReview}
                disabled={!state.notifications}
                onChange={(e) => patch({ notifyReview: e.target.checked })}
                aria-label="Напоминать о повторении слов"
              />
            </label>
            <label className="toggle-row toggle-row-compact">
              <span className="toggle-text">
                <strong>Цель дня</strong>
                <small>Если дневная цель по XP ещё не выполнена</small>
              </span>
              <input
                type="checkbox"
                className="switch"
                checked={state.notifyGoal}
                disabled={!state.notifications}
                onChange={(e) => patch({ notifyGoal: e.target.checked })}
                aria-label="Напоминать о цели дня"
              />
            </label>
            <label className="toggle-row toggle-row-compact">
              <span className="toggle-text">
                <strong>Серия дней</strong>
                <small>Если сегодня ещё не было занятий</small>
              </span>
              <input
                type="checkbox"
                className="switch"
                checked={state.notifyStreak}
                disabled={!state.notifications}
                onChange={(e) => patch({ notifyStreak: e.target.checked })}
                aria-label="Напоминать о серии дней"
              />
            </label>

            <button type="button" className="btn btn-ghost btn-sm" onClick={() => void testNotification()}>
              Проверить уведомление
            </button>
            {notifyNote ? <p className="settings-hint">{notifyNote}</p> : null}
            {permission === 'unsupported' || !notificationsSupported() ? null : (
              <p className="settings-hint">
                Уведомления работают, пока приложение открыто или установлено как PWA; сервер не используется.
              </p>
            )}
          </div>
        </div>
      </SettingsGroup>

      <SettingsGroup title="Приложение и данные" hint={installed ? 'установлено' : 'установка, память'}>
        <div className="settings-block">
          <h3 className="settings-subtitle">Установить как приложение</h3>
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
        </div>

        <div className="settings-block">
          <h3 className="settings-subtitle">Данные и память</h3>
          <p className="settings-text">
            Прогресс, достижения, настройки и фотография хранятся в локальном хранилище браузера и никуда не
            отправляются: у гостевого режима и у каждого аккаунта на этом устройстве своя отдельная копия. Если очистить
            данные сайта или сменить устройство, прогресс не сохранится.
          </p>
          <div className="settings-links">
            <button type="button" className="btn btn-ghost btn-block" onClick={() => navigate('/legal/privacy')}>
              Политика конфиденциальности
            </button>
            <button type="button" className="btn btn-soft-danger btn-block" onClick={() => setConfirmReset(true)}>
              <IconRefresh size={18} /> Сбросить весь прогресс
            </button>
          </div>
        </div>
      </SettingsGroup>

      <SettingsGroup title="Помощь и о приложении" hint="как это работает, поддержка">
        <div className="settings-links">
          <button
            type="button"
            className="btn btn-teal btn-block"
            onClick={() => {
              startTour();
              navigate('/path');
            }}
          >
            Пройти руководство по приложению
          </button>
          <button type="button" className="btn btn-primary btn-block" onClick={() => navigate('/how-it-works')}>
            <IconInfo size={18} /> Как это работает
          </button>
          <button type="button" className="btn btn-teal btn-block" onClick={() => navigate('/support')}>
            Написать в поддержку
          </button>
          <button type="button" className="btn btn-ghost btn-block" onClick={() => navigate('/about')}>
            <IconInfo size={18} /> О приложении и правовая информация
          </button>
        </div>
      </SettingsGroup>

      <p className="screen-footnote">
        Тильдаш · версия 1.1.0 · {MODULES.length} модулей · {WORDS.length} слов в словаре
      </p>

      <ConfirmDialog
        open={confirmReset}
        title="Сбросить весь прогресс?"
        text="Будут удалены опыт, серия дней, достижения, рекорды, фотография и настройки. Это действие нельзя отменить."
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
