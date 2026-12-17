import { useEffect, useRef, useState } from 'react';
import { WORDS, wordText, type Word } from '../../data';
import type { Script } from '../../data/types';
import { IconCheck, IconVolume, IconX } from '../../components/Icons';
import { ProgressBar } from '../../components/ui';
import type { ResultSummary, WordAnswer } from '../../lib/progress';
import { sample, shuffle } from '../../lib/random';
import { navigate } from '../../lib/router';
import { useStore } from '../../lib/store';
import { GameIntro, GameResultView, GameTopBar } from './GameResult';

type Phase = 'intro' | 'play' | 'done';
type QType = 'listen' | 'toRu' | 'toCrh' | 'script';

interface Question {
  word: Word;
  type: QType;
  optionWords: Word[];
  answer: number;
}

const TOTAL_QUESTIONS = 10;
const OPTION_LABELS = ['A', 'B', 'C', 'D', 'E', 'F'];

/** Типы заданий партии: по три аудирования и перевода, два обратных перевода и два задания на алфавит. */
function pickTypes(): QType[] {
  return shuffle<QType>([
    'listen',
    'listen',
    'listen',
    'toRu',
    'toRu',
    'toRu',
    'toCrh',
    'toCrh',
    'script',
    'script',
  ]);
}

/** Текст варианта ответа для конкретного типа задания. */
function optionLabel(word: Word, type: QType, script: Script): string {
  if (type === 'toRu' || type === 'listen') return word.ru;
  if (type === 'toCrh') return wordText(word, script);
  return script === 'lat' ? word.cyr : word.lat;
}

function buildQuestions(): Question[] {
  const words = sample(WORDS, TOTAL_QUESTIONS);
  const types = pickTypes();
  return words.map((word, i) => {
    const type = types[i];
    // Сначала пробуем взять дистракторы из того же модуля — так варианты
    // правдоподобнее и угадать ответ сложнее.
    const sameModule = WORDS.filter(
      (w) => w.moduleId === word.moduleId && w.id !== word.id && w.ru !== word.ru && optionLabel(w, type, 'lat') !== optionLabel(word, type, 'lat'),
    );
    const others = WORDS.filter(
      (w) => w.id !== word.id && w.ru !== word.ru && optionLabel(w, type, 'lat') !== optionLabel(word, type, 'lat'),
    );
    const pool = shuffle([...shuffle(sameModule), ...shuffle(others)]);
    const unique = new Map<string, Word>();
    for (const w of pool) {
      const label = optionLabel(w, type, 'lat');
      if (label === optionLabel(word, type, 'lat')) continue;
      if (!unique.has(label)) unique.set(label, w);
      if (unique.size >= 3) break;
    }
    const optionWords = shuffle([word, ...unique.values()]);
    return { word, type, optionWords, answer: optionWords.findIndex((w) => w.id === word.id) };
  });
}

export function QuizGame() {
  const { state, finishGame, say } = useStore();
  const script = state.script;
  const [phase, setPhase] = useState<Phase>('intro');
  const [questions, setQuestions] = useState<Question[]>([]);
  const [index, setIndex] = useState(0);
  const [chosen, setChosen] = useState<number | null>(null);
  const [correct, setCorrect] = useState(0);
  const [streak, setStreak] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [summary, setSummary] = useState<ResultSummary | null>(null);
  const answersRef = useRef<WordAnswer[]>([]);
  const correctRef = useRef(0);
  const streakRef = useRef(0);
  const maxStreakRef = useRef(0);
  const playTimer = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (playTimer.current !== null) window.clearTimeout(playTimer.current);
    },
    [],
  );

  const start = () => {
    setQuestions(buildQuestions());
    setIndex(0);
    setChosen(null);
    setCorrect(0);
    setStreak(0);
    setPlaying(false);
    setSummary(null);
    answersRef.current = [];
    correctRef.current = 0;
    streakRef.current = 0;
    maxStreakRef.current = 0;
    setPhase('play');
  };

  const question = questions[index];

  const playWord = () => {
    if (!question) return;
    say(question.word.pron);
    setPlaying(true);
    if (playTimer.current !== null) window.clearTimeout(playTimer.current);
    playTimer.current = window.setTimeout(() => setPlaying(false), 700);
  };

  const choose = (optionIndex: number) => {
    if (chosen !== null || !question) return;
    setChosen(optionIndex);
    const ok = optionIndex === question.answer;
    if (ok) {
      correctRef.current += 1;
      streakRef.current += 1;
      maxStreakRef.current = Math.max(maxStreakRef.current, streakRef.current);
      setCorrect(correctRef.current);
      setStreak(streakRef.current);
    } else {
      streakRef.current = 0;
      setStreak(0);
    }
    answersRef.current = [...answersRef.current, { wordId: question.word.id, correct: ok }];
  };

  const next = () => {
    if (chosen === null || !question) return;
    if (index + 1 < questions.length) {
      setIndex(index + 1);
      setChosen(null);
      setPlaying(false);
      return;
    }
    const bonus = Math.min(3, Math.floor(maxStreakRef.current / 3));
    const res = finishGame({
      gameId: 'quiz',
      xp: correctRef.current * 2 + bonus,
      score: correctRef.current,
      answers: answersRef.current,
    });
    setSummary(res);
    setPhase('done');
  };

  if (phase === 'intro') {
    const best = state.gameBest.quiz;
    return (
      <GameIntro
        emoji="🧠"
        title="Викторина"
        subtitle="Десять вопросов на перевод, обратный перевод, алфавит и понимание на слух."
        rules={[
          'В каждом вопросе четыре варианта ответа, верный только один; типы заданий и их порядок каждый раз новые.',
          'Среди дистракторов часто попадаются слова из того же модуля — выбирайте внимательнее.',
          'За верный ответ — 2 XP, а за серию из трёх и более верных ответов подряд начисляется бонус до 3 XP (максимум 23 XP за партию).',
          'Ответы обновляют повторение слов.',
        ]}
        best={best ? `${best} из ${TOTAL_QUESTIONS} верных ответов` : undefined}
        onStart={start}
      />
    );
  }

  if (phase === 'done') {
    const finalCorrect = summary ? correct : correctRef.current;
    const bonus = Math.min(3, Math.floor(maxStreakRef.current / 3));
    const xp = summary?.xpGained ?? finalCorrect * 2 + bonus;
    const title = finalCorrect >= 9 ? 'Блестящий результат!' : finalCorrect >= 6 ? 'Хорошая работа!' : finalCorrect >= 3 ? 'Неплохо для начала!' : 'Есть куда расти!';
    return (
      <GameResultView
        emoji="🧠"
        title={title}
        stats={[
          { label: 'верных ответов', value: `${finalCorrect} из ${TOTAL_QUESTIONS}` },
          { label: 'лучшая серия', value: `${maxStreakRef.current}` },
          { label: 'новых XP', value: `${xp}` },
        ]}
        xpGained={xp}
        unlocked={summary?.unlocked ?? []}
        onReplay={start}
      />
    );
  }

  if (!question) return null;

  const answered = chosen !== null;
  const isCorrect = chosen === question.answer;

  return (
    <div className="game-screen">
      <GameTopBar title="Викторина" onExit={() => navigate('/games')} />
      <div className="game-progress-row">
        <span>
          Вопрос {index + 1} из {questions.length}
        </span>
        <span>
          Верно: {correct}
          {streak >= 2 ? ` · серия ${streak}🔥` : ''}
        </span>
      </div>
      <ProgressBar value={index / questions.length} color="#E0A100" label="Прогресс викторины" />

      <div className="quiz-prompt">
        {question.type === 'listen' ? (
          <>
            <div className="step-kicker">Аудирование</div>
            <h2 className="step-title">Что вы услышали?</h2>
            <button
              type="button"
              className={`listen-btn ${playing ? 'is-playing' : ''}`}
              onClick={playWord}
              aria-label="Прослушать слово"
            >
              <IconVolume size={38} />
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={playWord}>
              Прослушать ещё раз
            </button>
          </>
        ) : question.type === 'toRu' ? (
          <>
            <div className="step-kicker">Перевод</div>
            <div className="quiz-prompt-word">{wordText(question.word, script)}</div>
            <h2 className="step-title">Что значит это слово?</h2>
          </>
        ) : question.type === 'toCrh' ? (
          <>
            <div className="step-kicker">Обратный перевод</div>
            <div className="quiz-prompt-word quiz-prompt-ru">{question.word.ru}</div>
            <h2 className="step-title">Как это будет по-крымскотатарски?</h2>
          </>
        ) : (
          <>
            <div className="step-kicker">Другой алфавит</div>
            <div className="quiz-prompt-word">{wordText(question.word, script)}</div>
            <h2 className="step-title">
              {script === 'lat' ? 'Как это слово пишется в кириллице?' : 'Как это слово пишется латиницей?'}
            </h2>
          </>
        )}
      </div>

      <div className="options">
        {question.optionWords.map((w, i) => {
          const label = optionLabel(w, question.type, script);
          let cls = 'option-btn';
          if (answered) {
            if (i === question.answer) cls += ' is-correct';
            else if (i === chosen) cls += ' is-wrong';
            else cls += ' is-dim';
          }
          return (
            <button key={w.id} type="button" className={cls} onClick={() => choose(i)} disabled={answered}>
              <span className="option-key">{OPTION_LABELS[i] ?? i + 1}</span>
              <span className="option-text">{label}</span>
              {answered && i === question.answer ? <IconCheck size={20} /> : null}
              {answered && i === chosen && i !== question.answer ? <IconX size={20} /> : null}
            </button>
          );
        })}
      </div>

      {answered ? (
        <>
          <div className={`feedback ${isCorrect ? 'feedback-ok' : 'feedback-no'}`} role="status">
            <div className="feedback-title">
              {isCorrect ? <IconCheck size={18} /> : <IconX size={18} />}
              {isCorrect ? 'Верно!' : 'Не совсем'}
            </div>
            <div className="feedback-text">
              <strong>{question.word.lat}</strong> ({question.word.cyr}) [{question.word.pron}] — {question.word.ru}
            </div>
          </div>
          <button type="button" className="btn btn-primary btn-block" onClick={next}>
            {index + 1 < questions.length ? 'Следующий вопрос' : 'Показать результат'}
          </button>
        </>
      ) : null}
    </div>
  );
}
