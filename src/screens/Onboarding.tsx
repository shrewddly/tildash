import { useState, type FormEvent } from 'react';
import type { Script } from '../data/types';
import { IconArrowLeft, IconArrowRight, IconCheck } from '../components/Icons';
import { Mascot } from '../components/Mascot';
import { LogoMark } from '../components/ui';
import { DAILY_GOALS, DEFAULT_DAILY_GOAL } from '../lib/progress';
import { navigate } from '../lib/router';
import { useStore } from '../lib/store';

const GOAL_TEXT: Record<number, { title: string; desc: string; badge?: string }> = {
  20: { title: '20 XP', desc: 'Лёгкий старт — около 5 минут в день' },
  40: { title: '40 XP', desc: 'Золотая середина — около 10 минут', badge: 'Советуем' },
  70: { title: '70 XP', desc: 'Серьёзный настрой — 15–20 минут в день' },
};

export function Onboarding() {
  const { completeOnboarding } = useStore();
  const [step, setStep] = useState(0);
  const [name, setName] = useState('');
  const [script, setScript] = useState<Script>('lat');
  const [goal, setGoal] = useState<number>(DEFAULT_DAILY_GOAL);

  const next = () => setStep((s) => Math.min(2, s + 1));
  const back = () => setStep((s) => Math.max(0, s - 1));

  const submitName = (e: FormEvent) => {
    e.preventDefault();
    next();
  };

  const finish = () => {
    completeOnboarding({ name, script, dailyGoalXp: goal });
    navigate('/path');
  };

  return (
    <div className="onboarding">
      <div className="onboarding-inner">
        <div className="onboarding-top">
          <span className="brand">
            <LogoMark size={30} />
            <span className="brand-name">Тильдаш</span>
          </span>
          <div className="onb-dots" aria-label={`Шаг ${step + 1} из 3`}>
            {[0, 1, 2].map((i) => (
              <span key={i} className={`onb-dot ${i === step ? 'active' : ''} ${i < step ? 'passed' : ''}`} />
            ))}
          </div>
        </div>

        <div className="onboarding-mascot">
          <Mascot mood={step === 2 ? 'celebrate' : step === 1 ? 'thinking' : 'happy'} size={176} />
        </div>

        {step === 0 ? (
          <form className="onb-step" onSubmit={submitName}>
            <h1 className="onb-title">Привет! Я Лале</h1>
            <p className="onb-text">
              Тюльпан-талисман «Тильдаша». Помогу выучить крымскотатарский с нуля: короткие уроки, живые диалоги, игры и
              умное повторение слов. Бесплатно, без рекламы — аккаунт можно создать по желанию на следующем шаге.
            </p>
            <label className="field-label" htmlFor="onb-name">
              Как вас зовут? <span className="field-optional">необязательно</span>
            </label>
            <input
              id="onb-name"
              className="text-input"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Например, Айнур"
              maxLength={30}
              autoComplete="off"
              enterKeyHint="next"
            />
            <button type="submit" className="btn btn-primary btn-block btn-lg">
              Дальше <IconArrowRight size={20} />
            </button>
          </form>
        ) : null}

        {step === 1 ? (
          <div className="onb-step">
            <h1 className="onb-title">Выберите, как читать</h1>
            <p className="onb-text">
              В крымскотатарском языке два равноправных алфавита. Переключить графику можно в любой момент в профиле — звучание
              слов от этого не меняется.
            </p>
            <div className="script-choices" role="radiogroup" aria-label="Алфавит">
              <button
                type="button"
                role="radio"
                aria-checked={script === 'lat'}
                className={`script-card ${script === 'lat' ? 'selected' : ''}`}
                onClick={() => setScript('lat')}
              >
                <span className="script-tag">Латиница · 31 буква</span>
                <span className="script-sample">Selâm!</span>
                <span className="script-sample-small">Menim adım Aynur.</span>
                {script === 'lat' ? (
                  <span className="script-check">
                    <IconCheck size={16} />
                  </span>
                ) : null}
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={script === 'cyr'}
                className={`script-card ${script === 'cyr' ? 'selected' : ''}`}
                onClick={() => setScript('cyr')}
              >
                <span className="script-tag">Кириллица · 37 букв</span>
                <span className="script-sample">Селям!</span>
                <span className="script-sample-small">Меним адым Айнур.</span>
                {script === 'cyr' ? (
                  <span className="script-check">
                    <IconCheck size={16} />
                  </span>
                ) : null}
              </button>
            </div>
            <div className="onb-nav">
              <button type="button" className="btn btn-ghost" onClick={back}>
                <IconArrowLeft size={18} /> Назад
              </button>
              <button type="button" className="btn btn-primary" onClick={next}>
                Дальше <IconArrowRight size={18} />
              </button>
            </div>
          </div>
        ) : null}

        {step === 2 ? (
          <div className="onb-step">
            <h1 className="onb-title">Цель на день</h1>
            <p className="onb-text">Сколько очков опыта хотим набирать каждый день? Цель всегда можно изменить в профиле.</p>
            <div className="goal-choices" role="radiogroup" aria-label="Ежедневная цель">
              {DAILY_GOALS.map((value) => {
                const info = GOAL_TEXT[value];
                const selected = goal === value;
                return (
                  <button
                    key={value}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    className={`goal-card ${selected ? 'selected' : ''}`}
                    onClick={() => setGoal(value)}
                  >
                    <span className="goal-title">{info.title}</span>
                    <span className="goal-desc">{info.desc}</span>
                    {info.badge ? <span className="goal-badge">{info.badge}</span> : null}
                    <span className="goal-radio" aria-hidden="true">
                      {selected ? <span className="goal-radio-dot" /> : null}
                    </span>
                  </button>
                );
              })}
            </div>
            <div className="onb-nav">
              <button type="button" className="btn btn-ghost" onClick={back}>
                <IconArrowLeft size={18} /> Назад
              </button>
              <button type="button" className="btn btn-primary" onClick={finish}>
                Начать учиться
              </button>
            </div>
            <p className="onb-legal">
              Аккаунт необязателен: дальше можно выбрать гостевой режим или создать аккаунт. Прогресс хранится только на
              вашем устройстве.
            </p>
          </div>
        ) : null}
      </div>
    </div>
  );
}
