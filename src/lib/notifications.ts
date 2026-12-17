import { useEffect, useRef, useState } from 'react';
import { dateKey } from './dates';
import { currentStreak, todayXp, type Progress } from './progress';
import { dueWordIds } from './srs';

export type NotificationPermissionState = 'granted' | 'denied' | 'default' | 'unsupported';

export function notificationsSupported(): boolean {
  return typeof window !== 'undefined' && 'Notification' in window;
}

export function notificationPermission(): NotificationPermissionState {
  if (!notificationsSupported()) return 'unsupported';
  return Notification.permission as NotificationPermissionState;
}

export async function requestNotificationPermission(): Promise<NotificationPermissionState> {
  if (!notificationsSupported()) return 'unsupported';
  if (Notification.permission !== 'default') return Notification.permission as NotificationPermissionState;
  try {
    const result = await Notification.requestPermission();
    return result as NotificationPermissionState;
  } catch {
    return 'denied';
  }
}

/** Показать системное уведомление. В установленном PWA используется service worker. */
export async function showSystemNotification(title: string, body: string): Promise<boolean> {
  if (!notificationsSupported() || Notification.permission !== 'granted') return false;
  const options: NotificationOptions = {
    body,
    icon: './icons/icon-192.png',
    badge: './icons/favicon-32.png',
    tag: 'tildash-reminder',
  };
  try {
    if ('serviceWorker' in navigator) {
      const registration = await navigator.serviceWorker.getRegistration();
      if (registration) {
        await registration.showNotification(title, options);
        return true;
      }
    }
  } catch {
    // Ниже попробуем обычное уведомление.
  }
  try {
    new Notification(title, options);
    return true;
  } catch {
    return false;
  }
}

/** Наступило ли указанное время (HH:MM) по локальным часам. */
export function reminderTimeReached(time: string, now: Date = new Date()): boolean {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(time);
  if (!match) return false;
  const minutes = Number(match[1]) * 60 + Number(match[2]);
  return now.getHours() * 60 + now.getMinutes() >= minutes;
}

export interface ReminderMessage {
  title: string;
  body: string;
}

/**
 * Текст напоминания на сегодня или null, если напоминание ещё не время показывать.
 * Учитывает настройки, цель дня, серию и слова к повторению.
 */
export function buildReminder(
  state: Progress,
  now: Date = new Date(),
  today: string = dateKey(now),
): ReminderMessage | null {
  if (!state.notifications) return null;
  if (state.lastReminderDate === today) return null;
  if (!reminderTimeReached(state.notifyTime, now)) return null;

  const due = dueWordIds(state.srs, today).length;
  const xp = todayXp(state, today);
  const streak = currentStreak(state, today);
  const parts: string[] = [];

  if (state.notifyReview && due > 0) {
    parts.push(`Пора повторить слова: в очереди ${due}.`);
  }
  if (state.notifyGoal && xp < state.dailyGoalXp) {
    parts.push(`До цели дня осталось ${state.dailyGoalXp - xp} XP.`);
  }
  if (state.notifyStreak && streak === 0) {
    parts.push('Позанимайтесь сегодня, чтобы не потерять серию дней.');
  }
  if (parts.length === 0) {
    parts.push('Короткий урок или мини-игра помогут сохранить ритм занятий.');
  }
  return { title: 'Тильдаш', body: parts.join(' ') };
}

/**
 * Проверка напоминания при открытом приложении: раз в минуту и при возврате
 * на вкладку. Системное уведомление показывается только с разрешения браузера;
 * внутри приложения баннер показывается всегда, пока пользователь его не закроет.
 */
export function useReminder(
  state: Progress,
  onDismiss: (today: string) => void,
): { message: ReminderMessage | null; dismiss: () => void } {
  const [message, setMessage] = useState<ReminderMessage | null>(null);
  const stateRef = useRef(state);
  stateRef.current = state;
  const notifiedRef = useRef<string | null>(null);

  useEffect(() => {
    const check = () => {
      const now = new Date();
      const msg = buildReminder(stateRef.current, now);
      if (!msg) {
        notifiedRef.current = null;
        setMessage(null);
        return;
      }
      setMessage((prev) => (prev && prev.body === msg.body ? prev : msg));
      if (notifiedRef.current !== msg.body) {
        notifiedRef.current = msg.body;
        if (notificationPermission() === 'granted') {
          void showSystemNotification(msg.title, msg.body);
        }
      }
    };
    check();
    const timer = window.setInterval(check, 60_000);
    const onVisible = () => {
      if (document.visibilityState === 'visible') check();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [state]);

  return {
    message,
    dismiss: () => {
      notifiedRef.current = null;
      setMessage(null);
      onDismiss(dateKey());
    },
  };
}
