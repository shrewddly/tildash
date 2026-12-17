import { useEffect, useRef, useState } from 'react';
import { MODULE_MAP } from '../data';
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
  WordsView,
  type StepDonePayload,
} from '../components/stepViews';
import { IconFlame, IconStar, IconX } from '../components/Icons';
import { ConfirmDialog, ProgressBar } from '../components/ui';
import { todayKey } from '../lib/dates';
import {
  generateLesson,
  generateReviewLesson,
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
      resultsRef.current = { ...resultsRef.current, [step.id]: payload?.correct === true };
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

    if (props.mode === 'review') {
      const summary = finishReview({ correct, total, mistakes, answers: answersRef.current });
      setFinish({ summary, correct, total, accuracy, isReview: true, title: 'Повторение слов' });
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
      setFinish({
        summary,
        correct,
        total,
        accuracy,
        isReview: false,
        moduleId: props.moduleId,
        title: `${MODULE_MAP[props.moduleId].titleRu} · урок ${props.lessonIndex + 1}`,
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
  const { summary, accuracy, correct, total, isReview, moduleId } = info;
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
      </div>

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
        <button type="button" className="btn btn-primary btn-block btn-lg" onClick={() => navigate('/path')}>
          Продолжить путь
        </button>
        <button
          type="button"
          className="btn btn-ghost btn-block"
          onClick={() => navigate(isReview || !moduleId ? '/dictionary' : `/module/${moduleId}`)}
        >
          {isReview || !moduleId ? 'Открыть словарь' : 'К модулю'}
        </button>
      </div>
    </div>
  );
}
