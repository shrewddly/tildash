import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { navigate } from '../lib/router';
import { useStore } from '../lib/store';
import { IconArrowLeft, IconCheck, IconVolume, IconX } from './Icons';

// ── Логотип ─────────────────────────────────────────────────────────────

export function LogoMark({ size = 34 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <rect x="1" y="1" width="30" height="30" rx="9" fill="#F2545B" />
      <path d="M16 18v8" stroke="#FFF7EC" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M16 25.5c-2.8 0-4.8-1.4-5.8-3.4 2.6 0 4.6 1 5.8 3.4Z" fill="#FFF7EC" />
      <path d="M16 25.5c2.8 0 4.8-1.4 5.8-3.4-2.6 0-4.6 1-5.8 3.4Z" fill="#FFF7EC" opacity="0.85" />
      <path
        d="M16 18 C 10.5 17.6 8 13.5 8.6 7.2 C 10.6 8.8 12.6 9.6 14 9.8 C 14.2 7.6 14.9 6 16 4.6 C 17.1 6 17.8 7.6 18 9.8 C 19.4 9.6 21.4 8.8 23.4 7.2 C 24 13.5 21.5 17.6 16 18 Z"
        fill="#FFF7EC"
      />
    </svg>
  );
}

// ── Прогресс ────────────────────────────────────────────────────────────

export function Ring({
  value,
  size = 104,
  stroke = 10,
  color = 'var(--coral)',
  track = 'var(--track)',
  children,
  label,
}: {
  value: number;
  size?: number;
  stroke?: number;
  color?: string;
  track?: string;
  children?: ReactNode;
  label?: string;
}) {
  const clamped = Math.max(0, Math.min(1, Number.isFinite(value) ? value : 0));
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <div className="ring" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={label ?? `Прогресс: ${Math.round(clamped * 100)}%`}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={track} strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={`${c * clamped} ${c}`}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>
      <div className="ring-center">{children}</div>
    </div>
  );
}

export function ProgressBar({ value, color = 'var(--coral)', label }: { value: number; color?: string; label?: string }) {
  const pct = Math.round(Math.max(0, Math.min(1, Number.isFinite(value) ? value : 0)) * 100);
  return (
    <div
      className="progress"
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={pct}
      aria-label={label ?? 'Прогресс'}
    >
      <div className="progress-fill" style={{ width: `${pct}%`, background: color }} />
    </div>
  );
}

// ── Кнопка озвучивания ──────────────────────────────────────────────────

export function AudioButton({
  text,
  lat,
  size = 'md',
  label,
  className = '',
  onClick,
}: {
  text: string;
  /** Крымскотатарский текст латиницей: по нему включается готовая запись. */
  lat?: string;
  size?: 'sm' | 'md' | 'lg';
  label?: string;
  className?: string;
  /** Своё действие вместо стандартного озвучивания (например, весь диалог). */
  onClick?: () => void;
}) {
  const { say, state } = useStore();
  const [playing, setPlaying] = useState(false);
  const timer = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (timer.current !== null) window.clearTimeout(timer.current);
    },
    [],
  );

  const handleClick = (e: MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (onClick) onClick();
    else say(lat ? { lat, pron: text } : text);
    setPlaying(true);
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setPlaying(false), 650);
  };

  return (
    <button
      type="button"
      className={`audio-btn audio-${size} ${playing ? 'is-playing' : ''} ${className}`}
      onClick={handleClick}
      aria-label={label ?? `Прослушать: ${text}`}
      title={state.sound ? 'Прослушать' : 'Звук выключен в настройках'}
    >
      <IconVolume size={size === 'lg' ? 28 : size === 'sm' ? 16 : 20} />
    </button>
  );
}

// ── Модальные окна ──────────────────────────────────────────────────────

export function Modal({
  open,
  onClose,
  title,
  children,
  variant = 'center',
}: {
  open: boolean;
  onClose?: () => void;
  title?: string;
  children: ReactNode;
  variant?: 'center' | 'sheet';
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, onClose]);

  if (!open) return null;
  // Портал в body: предки с CSS-анимацией/transform не ломают position: fixed.
  return createPortal(
    <div className={`modal-backdrop modal-${variant}`} onClick={onClose} role="presentation">
      <div className="modal-card" role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
        {title ? (
          <div className="modal-head">
            <h2>{title}</h2>
            {onClose ? (
              <button type="button" className="icon-btn" onClick={onClose} aria-label="Закрыть">
                <IconX size={20} />
              </button>
            ) : null}
          </div>
        ) : null}
        <div className="modal-body">{children}</div>
      </div>
    </div>,
    document.body,
  );
}

export function ConfirmDialog({
  open,
  title,
  text,
  confirmLabel = 'Подтвердить',
  cancelLabel = 'Отмена',
  danger = false,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  text: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <Modal open={open} onClose={onCancel} title={title}>
      <p className="modal-text">{text}</p>
      <div className="modal-actions">
        <button type="button" className="btn btn-ghost" onClick={onCancel}>
          {cancelLabel}
        </button>
        <button type="button" className={`btn ${danger ? 'btn-danger' : 'btn-primary'}`} onClick={onConfirm}>
          {confirmLabel}
        </button>
      </div>
    </Modal>
  );
}

// ── Заголовок экрана ────────────────────────────────────────────────────

export function ScreenHeader({
  title,
  subtitle,
  backTo,
  emoji,
}: {
  title: string;
  subtitle?: string;
  backTo?: string;
  emoji?: string;
}) {
  return (
    <header className="screen-header">
      {backTo ? (
        <button type="button" className="icon-btn back-btn" onClick={() => navigate(backTo)} aria-label="Назад">
          <IconArrowLeft size={22} />
        </button>
      ) : null}
      <div className="screen-header-text">
        <h1 className="screen-title">
          {emoji ? <span className="title-emoji">{emoji}</span> : null}
          {title}
        </h1>
        {subtitle ? <p className="screen-subtitle">{subtitle}</p> : null}
      </div>
    </header>
  );
}

// ── Мелкие элементы ─────────────────────────────────────────────────────

export function Pill({
  children,
  tone = 'neutral',
  className = '',
}: {
  children: ReactNode;
  tone?: 'neutral' | 'coral' | 'teal' | 'yellow' | 'lavender' | 'green' | 'red';
  className?: string;
}) {
  return <span className={`pill pill-${tone} ${className}`}>{children}</span>;
}

export function CheckBadge({ done }: { done: boolean }) {
  return (
    <span className={`check-badge ${done ? 'done' : ''}`} aria-hidden="true">
      {done ? <IconCheck size={14} /> : null}
    </span>
  );
}
