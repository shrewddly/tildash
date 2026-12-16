import { useState, type ReactNode } from 'react';
import type { Achievement } from '../../data/types';
import { IconArrowLeft, IconPlay, IconStar, IconX } from '../../components/Icons';
import { Mascot } from '../../components/Mascot';
import { ConfirmDialog } from '../../components/ui';
import { navigate } from '../../lib/router';

export function GameTopBar({ title, onExit }: { title: string; onExit: () => void }) {
  const [confirm, setConfirm] = useState(false);
  return (
    <>
      <header className="game-top">
        <button type="button" className="icon-btn" onClick={() => setConfirm(true)} aria-label="Выйти из игры">
          <IconX size={24} />
        </button>
        <span className="game-top-title">{title}</span>
        <span className="game-top-spacer" aria-hidden="true" />
      </header>
      <ConfirmDialog
        open={confirm}
        title="Выйти из игры?"
        text="Если выйти сейчас, результат партии не сохранится."
        confirmLabel="Выйти"
        cancelLabel="Остаться"
        danger
        onConfirm={() => {
          setConfirm(false);
          onExit();
        }}
        onCancel={() => setConfirm(false)}
      />
    </>
  );
}

export function GameIntro({
  emoji,
  title,
  subtitle,
  rules,
  best,
  onStart,
  children,
}: {
  emoji: string;
  title: string;
  subtitle: string;
  rules: string[];
  best?: string;
  onStart: () => void;
  children?: ReactNode;
}) {
  return (
    <div className="game-screen">
      <header className="game-top">
        <button type="button" className="icon-btn" onClick={() => navigate('/games')} aria-label="К списку игр">
          <IconArrowLeft size={22} />
        </button>
        <span className="game-top-title">{title}</span>
        <span className="game-top-spacer" aria-hidden="true" />
      </header>

      <div className="game-intro">
        <div className="game-intro-emoji" aria-hidden="true">
          {emoji}
        </div>
        <h1>{title}</h1>
        <p className="game-intro-sub">{subtitle}</p>
        <ul className="rules-list">
          {rules.map((rule, i) => (
            <li key={i}>{rule}</li>
          ))}
        </ul>
        {best ? (
          <div className="best-pill">
            <IconStar size={16} /> Личный рекорд: {best}
          </div>
        ) : null}
        {children}
        <button type="button" className="btn btn-primary btn-block btn-lg" onClick={onStart}>
          <IconPlay size={20} /> Начать игру
        </button>
      </div>
    </div>
  );
}

export function GameResultView({
  emoji,
  title,
  stats,
  xpGained,
  unlocked,
  onReplay,
}: {
  emoji: string;
  title: string;
  stats: { label: string; value: string }[];
  xpGained: number;
  unlocked: Achievement[];
  onReplay: () => void;
}) {
  return (
    <div className="game-screen">
      <div className="result-screen result-screen-compact">
        <div className="result-hero">
          <Mascot mood="celebrate" size={150} />
          <h1>
            <span aria-hidden="true">{emoji} </span>
            {title}
          </h1>
        </div>
        <div className="result-xp">
          <IconStar size={24} />
          <span>+{xpGained} XP</span>
        </div>
        <div className="result-stats">
          {stats.map((s) => (
            <div key={s.label} className="stat-box">
              <div className="stat-value">{s.value}</div>
              <div className="stat-label">{s.label}</div>
            </div>
          ))}
        </div>
        {xpGained === 0 ? <p className="result-note">В этот раз без опыта, но тренировка всё равно засчитана. Попробуйте ещё!</p> : null}
        {unlocked.length > 0 ? (
          <div className="result-achievements">
            <h2 className="section-title">Новые достижения</h2>
            {unlocked.map((a) => (
              <div key={a.id} className="achievement-toast">
                <span className="ach-emoji" aria-hidden="true">
                  {a.emoji}
                </span>
                <div>
                  <strong>{a.title}</strong>
                  <div className="ach-desc">{a.description}</div>
                </div>
              </div>
            ))}
          </div>
        ) : null}
        <div className="result-actions">
          <button type="button" className="btn btn-primary btn-block btn-lg" onClick={onReplay}>
            Играть ещё
          </button>
          <button type="button" className="btn btn-ghost btn-block" onClick={() => navigate('/games')}>
            К играм
          </button>
        </div>
      </div>
    </div>
  );
}
