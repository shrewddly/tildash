import { useEffect, useRef, useState } from 'react';
import { MODULE_MAP, getWord, wordText } from '../data';
import type { ModuleId } from '../data/types';
import { Mascot } from '../components/Mascot';
import { GameStepView } from '../components/gameSteps';
import {
  BuilderView,
  ChoiceView,
  DialogueView,
  FlashcardView,
  InfoView,
  LetterView,
  ListenView,
  MatchView,
  ReadingView,
  SpellView,
  TranslateView,
  TypingView,
  WordsView,
  type StepDonePayload,
} from '../components/stepViews';
import { IconFlame, IconStar, IconX } from '../components/Icons';
import { ConfirmDialog, ProgressBar } from '../components/ui';
import { todayKey } from '../lib/dates';
import {
  generateLesson,
  generateReviewLesson,
  getNextLesson,
  gradedSteps,
  isGradedStep,
  type LessonSpec,
  type Step,
} from '../lib/lessons';
import type { ResultSummary, WordAnswer } from '../lib/progress';
import { navigate } from '../lib/router';
import { dueWordIds } from '../lib/srs';
import { useStore } from '../lib/store';

type LessonProps =
  | { mode: 'lesson'; moduleId: ModuleId; lessonIndex: number }
  | { mode: 'review' };

interface FinishInfo {
  summary: ResultSummary;
  correct: number;
  total: number;
  accuracy: number;
  isReview: boolean;
  moduleId?: ModuleId;
  title: string;
  bestCombo: number;
  baseXp: number;
  bonusXp: number;
  wordIds: string[];
}

function isGradedKind(step: Step): boolean {
  return isGradedStep(step);
}

function StepBody({ step, spec, onDone }: { step: Step; spec: LessonSpec; onDone: (p?: StepDonePayload) => void }) {
  switch (step.kind) {
    case 'info':
      return <InfoView step={step} onDone={onDone} />;
    case 'letter':
      return <LetterView step={step} onDone={onDone} />;
    case 'words':
      return <WordsView step={step} onDone={onDone} />;
    case 'flashcard':
      return <FlashcardView step={step} onDone={onDone} />;
    case 'choice':
      return <ChoiceView step={step} onDone={onDone} />;
    case 'listen':
      return <ListenView step={step} onDone={onDone} />;
    case 'typing':
      return <TypingView step={step} onDone={onDone} />;
    case 'spell':
      return <SpellView step={step} onDone={onDone} />;
    case 'translate':
      return <TranslateView step={step} onDone={onDone} />;
    case 'match':
      return <MatchView step={step} onDone={onDone} />;
    case 'builder':
      return <BuilderView step={step} onDone={onDone} />;
    case 'game':
      return <GameStepView step={step} onDone={onDone} />;
    case 'dialogue':
      return <DialogueView step={step} onDone={onDone} />;
    case 'reading':
      return <ReadingView step={step} onDone={onDone} />;
    default:
      return <>{spec.id}</>;
  }
}

export function LessonScreen(props: LessonProps) {
  const { state, finishLesson, finishReview } = useStore();
  const today = todayKey();
  const [reviewDue] = useState<string[]>(() => dueWordIds(state.srs, today));
  const spec = props.mode === 'review' ? generateReviewLesson(reviewDue, today) : generateLesson(props.moduleId, props.lessonIndex);
  const steps = spec.steps;
  const graded = gradedSteps(spec);

  const [stepIndex, setStepIndex] = useState(0);
  const [finish, setFinish] = useState<FinishInfo | null>(null);
  const [confirmExit, setConfirmExit] = useState(false);
  const [combo, setCombo] = useState(0);
  const comboRef = useRef(0);
  const bestComboRef = useRef(0);
  const resultsRef = useRef<Record<string, boolean>>({});
  const answersRef = useRef<WordAnswer[]>([]);
  const gamesRef = useRef<{ gameId: string; score: number }[]>([]);
  const topRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    topRef.current?.scrollIntoView({ block: 'start' });
  }, [stepIndex]);

  if (spec.isReview && reviewDue.length === 0 && !finish) {
    return (
      <div className="lesson-screen">
        <div className="empty-state">
          <Mascot mood="sleepy" size={150} />
          <h1>Сейчас нечего повторять</h1>
          <p>Алгоритм повторения вернёт слова сюда, когда придёт время. А пока можно пройти новый урок или заглянуть в словарь.</p>
          <div className="empty-actions">
            <button type="button" className="btn btn-primary" onClick={() => navigate('/path')}>
              К обучению
            </button>
            <button type="button" className="btn btn-ghost" onClick={() => navigate('/dictionary')}>
              В словарь
            </button>
          </div>
        </div>
      </div>
    );
  }

  const step = steps[stepIndex];

  const exitTo = () => {
    setConfirmExit(false);
    if (props.mode === 'review') navigate('/path');
    else navigate(`/module/${props.moduleId}`);
  };

  const handleDone = (payload?: StepDonePayload) => {
    if (isGradedKind(step)) {
      const ok = payload?.correct === true;
      resultsRef.current = { ...resultsRef.current, [step.id]: ok };
      if (ok) {
        comboRef.current += 1;
        bestComboRef.current = Math.max(bestComboRef.current, comboRef.current);
        setCombo(comboRef.current);
      } else {
        comboRef.current = 0;
        setCombo(0);
      }
    }
    if (payload?.answers && payload.answers.length > 0) {
      answersRef.current = [...answersRef.current, ...payload.answers];
    }
    if (payload?.game) {
      gamesRef.current = [...gamesRef.current, payload.game];
    }

    if (stepIndex + 1 < steps.length) {
      setStepIndex(stepIndex + 1);
      return;
    }

    const total = graded.length;
    const correct = graded.filter((g) => resultsRef.current[g.id]).length;
    const mistakes = total - correct;
    const accuracy = total > 0 ? Math.round((correct / total) * 100) : 100;
    const wordIds = Array.from(new Set(answersRef.current.map((a) => a.wordId)));
    const bestCombo = bestComboRef.current;

    if (props.mode === 'review') {
      const summary = finishReview({ correct, total, mistakes, answers: answersRef.current });
      setFinish({
        summary,
        correct,
        total,
        accuracy,
        isReview: true,
        title: 'Повторение слов',
        bestCombo,
        baseXp: 5,
        bonusXp: 2 * correct,
        wordIds,
      });
    } else {
      const summary = finishLesson({
        moduleId: props.moduleId,
        lessonIndex: props.lessonIndex,
        correct,
        total,
        mistakes,
        answers: answersRef.current,
        games: gamesRef.current,
      });
      const first = summary.firstCompletion;
      setFinish({
        summary,
        correct,
        total,
        accuracy,
        isReview: false,
        moduleId: props.moduleId,
        title: `${MODULE_MAP[props.moduleId].titleRu} · урок ${props.lessonIndex + 1}`,
        bestCombo,
        baseXp: first ? 10 : 5,
        bonusXp: (first ? 2 : 1) * correct,
        wordIds,
      });
    }
  };

  if (finish) {
    return (
      <ResultScreen
        info={finish}
        dayXp={state.days[today]?.xp ?? 0}
        dailyGoal={state.dailyGoalXp}
        lessonTitle={spec.title}
      />
    );
  }

  return (
    <div className="lesson-screen" ref={topRef}>
      <header className="lesson-top">
        <button type="button" className="icon-btn" onClick={() => setConfirmExit(true)} aria-label="Закрыть урок">
          <IconX size={24} />
        </button>
        <div className="lesson-progress-wrap">
          <ProgressBar value={stepIndex / steps.length} color="var(--teal)" label="Прогресс урока" />
        </div>
        <span className="lesson-counter" aria-label={`Шаг ${stepIndex + 1} из ${steps.length}`}>
          {stepIndex + 1}/{steps.length}
        </span>
      </header>

      <div className="lesson-meta">
        <span className="lesson-module-tag">{props.mode === 'review' ? 'Повторение' : MODULE_MAP[props.moduleId].titleRu}</span>
        <span className="lesson-name">{spec.title}</span>
        {combo >= 2 ? (
          <span key={combo} className="lesson-combo" aria-live="polite">
            <IconFlame size={14} /> Серия {combo}
          </span>
        ) : null}
      </div>

      <div className="lesson-stage" key={step.id}>
        <StepBody step={step} spec={spec} onDone={handleDone} />
      </div>

      <ConfirmDialog
        open={confirmExit}
        title="Выйти из урока?"
        text="Если выйти сейчас, прогресс этого урока не сохранится."
        confirmLabel="Выйти"
        cancelLabel="Остаться"
        danger
        onConfirm={exitTo}
        onCancel={() => setConfirmExit(false)}
      />
    </div>
  );
}

function ResultScreen({
  info,
  dayXp,
  dailyGoal,
  lessonTitle,
}: {
  info: FinishInfo;
  dayXp: number;
  dailyGoal: number;
  lessonTitle: string;
}) {
  const { summary, accuracy, correct, total, isReview, bestCombo, baseXp, bonusXp, wordIds } = info;
  const { state } = useStore();
  const script = state.script;
  const nextLesson = getNextLesson(state.completedLessons);
  const words = wordIds.slice(0, 8).map(getWord).filter(Boolean);
  const goalMet = dayXp >= dailyGoal;
  const great = accuracy >= 80;
  const unlocked = summary.unlocked;

  return (
    <div className="result-screen">
      <div className="result-hero">
        <Mascot mood={great || summary.firstCompletion ? 'celebrate' : 'happy'} size={168} />
        <h1>{isReview ? 'Повторение завершено!' : 'Урок пройден!'}</h1>
        <p className="result-sub">
          {lessonTitle}
          {!isReview && !summary.firstCompletion ? ' · повторное прохождение' : ''}
        </p>
      </div>

      <div className="result-xp">
        <IconStar size={26} />
        <span>+{summary.xpGained} XP</span>
      </div>
      <p className="result-xp-breakdown">
        {baseXp > 0 && bonusXp > 0
          ? `${baseXp} XP за ${isReview ? 'тренировку' : 'урок'} + ${bonusXp} XP за задания без ошибок`
          : `${baseXp} XP за ${isReview ? 'тренировку' : 'урок'}`}
      </p>

      <div className="result-stats">
        <div className="stat-box">
          <div className="stat-value">{accuracy}%</div>
          <div className="stat-label">точность</div>
        </div>
        <div className="stat-box">
          <div className="stat-value">
            {correct}/{total}
          </div>
          <div className="stat-label">заданий без ошибок</div>
        </div>
        <div className="stat-box">
          <div className="stat-value">
            {dayXp}/{dailyGoal}
          </div>
          <div className="stat-label">XP за сегодня</div>
        </div>
        {bestCombo >= 2 ? (
          <div className="stat-box stat-box-combo">
            <div className="stat-value">
              <IconFlame size={18} /> {bestCombo}
            </div>
            <div className="stat-label">лучшая серия</div>
          </div>
        ) : null}
      </div>

      {words.length > 0 ? (
        <div className="result-words">
          <h2 className="section-title">Слова {isReview ? 'повторения' : 'урока'}</h2>
          <ul className="result-word-list">
            {words.map((w) => (
              <li key={w.id} className="result-word">
                <strong>{wordText(w, script)}</strong>
                <span>{w.ru}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {goalMet ? (
        <div className="goal-banner">
          <IconFlame size={20} /> Цель дня выполнена — отличная работа!
        </div>
      ) : (
        <div className="goal-banner goal-banner-soft">
          До цели дня осталось {Math.max(0, dailyGoal - dayXp)} XP
        </div>
      )}

      {!summary.firstCompletion && !isReview ? (
        <p className="result-note">
          Урок уже был пройден раньше, поэтому XP начислен вдвое меньше. А вот повторение — лучший способ запомнить слова!
        </p>
      ) : null}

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
        {nextLesson ? (
          <>
            <button
              type="button"
              className="btn btn-primary btn-block btn-lg"
              onClick={() => navigate(`/lesson/${nextLesson.moduleId}/${nextLesson.lessonIndex}`)}
            >
              <span className="result-next-text">
                <span>Следующий урок</span>
                <span className="btn-cta-sub">
                  {MODULE_MAP[nextLesson.moduleId].titleRu} · урок {nextLesson.lessonIndex + 1}
                </span>
              </span>
            </button>
            <button type="button" className="btn btn-ghost btn-block" onClick={() => navigate('/path')}>
              В меню «Обучение»
            </button>
          </>
        ) : (
          <>
            <button type="button" className="btn btn-primary btn-block btn-lg" onClick={() => navigate('/path')}>
              В меню «Обучение»
            </button>
            <button type="button" className="btn btn-ghost btn-block" onClick={() => navigate('/review')}>
              Повторить слова
            </button>
          </>
        )}
      </div>
    </div>
  );
}
