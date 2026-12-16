import type { CSSProperties } from 'react';
import { MODULE_DIALOGUE, MODULE_READING, MODULES } from '../data';
import { IconChevronRight } from '../components/Icons';
import { ProgressBar, ScreenHeader } from '../components/ui';
import { LESSON_COUNT, completedInModule } from '../lib/lessons';
import { navigate } from '../lib/router';
import { useStore } from '../lib/store';

export function ModulesScreen() {
  const { state } = useStore();
  const script = state.script;

  return (
    <div className="screen">
      <ScreenHeader title="Модули" subtitle="10 тем: от алфавита до времени и дней недели" />

      <div className="module-grid">
        {MODULES.map((m) => {
          const done = completedInModule(state.completedLessons, m.id);
          const pct = done / LESSON_COUNT;
          const hasDialogue = !!MODULE_DIALOGUE[m.id];
          const hasReading = !!MODULE_READING[m.id];
          return (
            <button
              key={m.id}
              type="button"
              className="module-card"
              style={{ '--accent': m.color } as CSSProperties}
              onClick={() => navigate(`/module/${m.id}`)}
            >
              <div className="module-card-top">
                <span className="module-emoji" aria-hidden="true">
                  {m.emoji}
                </span>
                <span className="module-order">Модуль {m.order}</span>
                {done === LESSON_COUNT ? <span className="module-badge">Пройден</span> : null}
              </div>
              <div className="module-card-title">{m.titleRu}</div>
              <div className="module-card-crh">
                {script === 'lat' ? `${m.title} · ${m.titleCyr}` : `${m.titleCyr} · ${m.title}`}
              </div>
              <p className="module-card-desc">{m.description}</p>
              <div className="module-card-tags">
                <span className="mini-tag">{m.grammarIds.length} тема грамматики</span>
                {hasDialogue ? <span className="mini-tag">диалог</span> : null}
                {hasReading ? <span className="mini-tag">чтение</span> : null}
              </div>
              <div className="module-card-progress">
                <ProgressBar value={pct} color={m.color} label={`${m.titleRu}: пройдено ${done} из ${LESSON_COUNT}`} />
                <span className="module-card-count">
                  {done}/{LESSON_COUNT}
                </span>
                <IconChevronRight size={18} />
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
