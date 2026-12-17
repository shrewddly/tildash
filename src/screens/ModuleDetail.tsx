import type { CSSProperties } from 'react';
import {
  MODULE_DIALOGUE,
  MODULE_MAP,
  MODULE_READING,
  getDialogue,
  getGrammar,
  getReading,
  getWord,
  wordText,
  wordsOfModule,
} from '../data';
import type { ModuleId } from '../data/types';
import {
  IconArrowRight,
  IconCheck,
  IconChevronRight,
  IconLock,
  IconPlay,
} from '../components/Icons';
import { ProgressBar, ScreenHeader } from '../components/ui';
import {
  completedInModule,
  generateLesson,
  getNextLesson,
  gradedSteps,
  lessonCount,
  lessonKey,
} from '../lib/lessons';
import { pluralLessons } from '../lib/format';
import { navigate } from '../lib/router';
import { useStore } from '../lib/store';

export function ModuleDetailScreen({ moduleId }: { moduleId: ModuleId }) {
  const { state } = useStore();
  const script = state.script;
  const mod = MODULE_MAP[moduleId];
  const count = lessonCount(moduleId);
  const done = completedInModule(state.completedLessons, moduleId);
  const nextGlobal = getNextLesson(state.completedLessons);
  const words = wordsOfModule(moduleId);
  const preview = words.slice(0, 8);
  const topics = mod.grammarIds.map(getGrammar);
  const dialogueId = MODULE_DIALOGUE[moduleId];
  const readingId = MODULE_READING[moduleId];
  const dialogue = dialogueId ? getDialogue(dialogueId) : null;
  const reading = readingId ? getReading(readingId) : null;
  const lessons = Array.from({ length: count }, (_, i) => generateLesson(moduleId, i));
  const maxLessonXp = Math.max(...lessons.map((l) => 10 + 2 * gradedSteps(l).length));

  const nextIndex = Array.from({ length: count }, (_, i) => i).find(
    (i) => !state.completedLessons[lessonKey(moduleId, i)],
  );
  const startIndex = nextIndex ?? 0;

  return (
    <div className="screen" style={{ '--accent': mod.color } as CSSProperties}>
      <ScreenHeader title={mod.titleRu} subtitle={`${mod.title} · ${mod.titleCyr}`} backTo="/path" emoji={mod.emoji} />

      <section className="module-hero">
        <p className="module-hero-desc">{mod.description}</p>
        <p className="analogy">
          <strong>Как запомнить:</strong> {mod.analogy}
        </p>
        <div className="module-hero-progress">
          <ProgressBar value={done / count} color={mod.color} label={`Пройдено ${done} из ${count} уроков`} />
          <span className="module-hero-count">
            {done} из {count} уроков
          </span>
        </div>
        <button
          type="button"
          className="btn btn-primary btn-block btn-lg"
          onClick={() => navigate(`/lesson/${moduleId}/${startIndex}`)}
        >
          <IconPlay size={18} />
          {nextIndex === null ? 'Модуль пройден — повторить урок 1' : done === 0 ? 'Начать модуль' : 'Продолжить модуль'}
        </button>
      </section>

      <section className="section">
        <div className="section-head">
          <h2 className="section-title">Уроки</h2>
          <span className="section-note">{pluralLessons(count)}</span>
        </div>
        <p className="section-note">
          Уроки открываются по порядку. В каждом — {Math.min(...lessons.map((l) => l.steps.length))}–{Math.max(...lessons.map((l) => l.steps.length))} шагов и до {maxLessonXp} XP.
        </p>
        <ol className="lesson-cards">
          {lessons.map((spec, i) => {
            const graded = gradedSteps(spec).length;
            const maxXp = 10 + 2 * graded;
            const completed = !!state.completedLessons[lessonKey(moduleId, i)];
            const unlocked = i === 0 || !!state.completedLessons[lessonKey(moduleId, i - 1)];
            const isNext = nextGlobal?.moduleId === moduleId && nextGlobal.lessonIndex === i;
            return (
              <li key={i}>
                <button
                  type="button"
                  className={`lesson-card ${completed ? 'is-done' : ''} ${isNext ? 'is-next' : ''} ${!unlocked ? 'is-locked' : ''}`}
                  disabled={!unlocked}
                  onClick={() => navigate(`/lesson/${moduleId}/${i}`)}
                >
                  <span className="lesson-num">{completed ? <IconCheck size={18} /> : i + 1}</span>
                  <span className="lesson-card-text">
                    <span className="lesson-card-title">{spec.title}</span>
                    <span className="lesson-card-sub">{spec.subtitle}</span>
                    <span className="lesson-card-meta">
                      {spec.steps.length} шагов · до {maxXp} XP
                      {completed ? ' · пройден' : isNext ? ' · следующий' : !unlocked ? ' · сначала предыдущий урок' : ''}
                    </span>
                  </span>
                  <span className="lesson-card-icon" aria-hidden="true">
                    {!unlocked ? <IconLock size={18} /> : isNext ? <IconPlay size={18} /> : <IconChevronRight size={20} />}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </section>

      {topics.length > 0 ? (
        <section className="section">
          <h2 className="section-title">Грамматика</h2>
          <div className="link-cards">
            {topics.map((t) => (
              <button key={t.id} type="button" className="link-card" onClick={() => navigate(`/grammar/${t.id}`)}>
                <span className="link-emoji" aria-hidden="true">
                  📘
                </span>
                <span className="link-text">
                  <span className="link-title">{t.title}</span>
                  <span className="link-sub">{t.summary}</span>
                </span>
                <IconChevronRight size={18} />
              </button>
            ))}
          </div>
        </section>
      ) : null}

      {dialogue || reading ? (
        <section className="section">
          <h2 className="section-title">Практика</h2>
          <div className="link-cards">
            {dialogue ? (
              <button type="button" className="link-card" onClick={() => navigate(`/dialogues/${dialogue.id}`)}>
                <span className="link-emoji" aria-hidden="true">
                  {dialogue.emoji}
                </span>
                <span className="link-text">
                  <span className="link-title">Диалог «{dialogue.title}»</span>
                  <span className="link-sub">{dialogue.titleCrh} · уровень {dialogue.level}</span>
                </span>
                <IconChevronRight size={18} />
              </button>
            ) : null}
            {reading ? (
              <button type="button" className="link-card" onClick={() => navigate(`/reading/${reading.id}`)}>
                <span className="link-emoji" aria-hidden="true">
                  {reading.emoji}
                </span>
                <span className="link-text">
                  <span className="link-title">Чтение «{reading.titleRu}»</span>
                  <span className="link-sub">{reading.title}</span>
                </span>
                <IconChevronRight size={18} />
              </button>
            ) : null}
          </div>
        </section>
      ) : null}

      <section className="section">
        <div className="section-head">
          <h2 className="section-title">Слова модуля</h2>
          <span className="section-note">{words.length} слов</span>
        </div>
        <div className="mini-words">
          {preview.map((w) => {
            const word = getWord(w.id);
            return (
              <div key={word.id} className="mini-word">
                <span className="mini-word-emoji" aria-hidden="true">
                  {word.emoji ?? '🔹'}
                </span>
                <span className="mini-word-crh">{wordText(word, script)}</span>
                <span className="mini-word-ru">{word.ru}</span>
              </div>
            );
          })}
        </div>
        <button
          type="button"
          className="btn btn-ghost btn-block"
          onClick={() => navigate(`/dictionary?module=${moduleId}`)}
        >
          Все слова модуля в словаре <IconArrowRight size={18} />
        </button>
      </section>
    </div>
  );
}
