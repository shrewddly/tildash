import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { WORDS, getWord, wordText, type Script, type Word } from '../data';
import type { WordAnswer } from '../lib/progress';
import { pickOne, seededShuffle, shuffle } from '../lib/random';
import { STAR_LANES, pickFreeLane, type LaneOccupant } from '../lib/starfall';
import { useStore } from '../lib/store';
import type { GameStep, LessonGameKind } from '../lib/lessons';
import { IconCheck, IconClock, IconHeart, IconStar, IconVolume, IconX } from './Icons';
import { AudioButton } from './ui';
import type { StepDonePayload } from './stepViews';

type Done = (payload: StepDonePayload) => void;

function GameProgress({ label, current, total }: { label: string; current: number; total: number }) {
  return (
    <div className="lesson-game-head">
      <span className="step-kicker">{label}</span>
      <span className="lesson-game-count">
        {Math.min(current, total)}/{total}
      </span>
    </div>
  );
}

function GameStepFinish({
  ok,
  title,
  children,
  onNext,
}: {
  ok: boolean;
  title?: string;
  children?: React.ReactNode;
  onNext: () => void;
}) {
  return (
    <div className="step-view">
      <div className={`feedback ${ok ? 'feedback-ok' : 'feedback-no'}`} role="status">
        <div className="feedback-title">
          {ok ? <IconCheck size={18} /> : <IconX size={18} />}
          {title ?? (ok ? 'Отлично!' : 'Есть над чем поработать')}
        </div>
        {children ? <div className="feedback-text">{children}</div> : null}
      </div>
      <button type="button" className="btn btn-primary btn-block" onClick={onNext}>
        Далее
      </button>
    </div>
  );
}

// ── Карточки в уроке ────────────────────────────────────────────────────

export function LessonFlashcardsGame({ step, onDone }: { step: GameStep; onDone: Done }) {
  const { state } = useStore();
  const script = state.script;
  const words = useMemo(() => step.wordIds.map(getWord).filter(Boolean), [step.wordIds]);
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [results, setResults] = useState<WordAnswer[]>([]);
  const word = words[index];

  if (!word) {
    const known = results.filter((r) => r.correct).length;
    const ok = known === words.length && words.length > 0;
    return (
      <GameStepFinish
        ok={ok}
        title={ok ? 'Вся колода пройдена без ошибок' : `Вспомнили ${known} из ${words.length}`}
        onNext={() => onDone({ correct: ok, answers: results, game: { gameId: 'flashcards', score: known } })}
      >
        Мини-игра «Карточки» использует слова этого модуля.
      </GameStepFinish>
    );
  }

  const answer = (knew: boolean) => {
    setResults((prev) => [...prev, { wordId: word.id, correct: knew }]);
    setIndex((prev) => prev + 1);
    setFlipped(false);
  };

  return (
    <div className="step-view">
      <GameProgress label="Мини-игра · Карточки" current={index} total={words.length} />
      <div className="step-heading">
        <h2 className="step-title">Вспомните перевод</h2>
      </div>
      {!flipped ? (
        <>
          <div
            className="flashcard flashcard-front"
            onClick={() => setFlipped(true)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setFlipped(true);
              }
            }}
          >
            <div className="flashcard-main">{wordText(word, script)}</div>
            <AudioButton text={word.pron} size="md" />
            <div className="flashcard-hint">Нажмите, чтобы увидеть перевод</div>
          </div>
          <button type="button" className="btn btn-primary btn-block" onClick={() => setFlipped(true)}>
            Показать ответ
          </button>
        </>
      ) : (
        <>
          <div className="flashcard flashcard-back">
            <div className="flashcard-back-ru">{word.ru}</div>
            <div className="flashcard-back-alt">{wordText(word, script)}</div>
            <AudioButton text={word.pron} size="lg" />
          </div>
          <div className="flashcard-actions">
            <button type="button" className="btn btn-soft-danger" onClick={() => answer(false)}>
              Не помню
            </button>
            <button type="button" className="btn btn-teal" onClick={() => answer(true)}>
              Помню
            </button>
          </div>
        </>
      )}
    </div>
  );
}

// ── Пары в уроке ────────────────────────────────────────────────────────

interface PairCard {
  key: string;
  pairId: string;
  label: string;
}

export function LessonPairsGame({ step, onDone }: { step: GameStep; onDone: Done }) {
  const { state } = useStore();
  const script = state.script;
  const words = useMemo(() => step.wordIds.map(getWord).filter(Boolean), [step.wordIds]);
  const [seed] = useState(() => Math.random().toString(36).slice(2));
  const cards = useMemo<PairCard[]>(() => {
    const list: PairCard[] = [];
    for (const w of words) {
      list.push({ key: `${w.id}:crh:${seed}`, pairId: w.id, label: wordText(w, script) });
      list.push({ key: `${w.id}:ru:${seed}`, pairId: w.id, label: w.ru });
    }
    return seededShuffle(list, `${step.id}:${seed}`);
  }, [words, script, seed, step.id]);

  const [selected, setSelected] = useState<string | null>(null);
  const [matched, setMatched] = useState<string[]>([]);
  const [wrong, setWrong] = useState<string[]>([]);
  const [resolving, setResolving] = useState(false);
  const [mistakes, setMistakes] = useState(0);
  const [answers, setAnswers] = useState<WordAnswer[]>([]);
  const pairErrorRef = useRef<Record<string, boolean>>({});
  const timerRef = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    },
    [],
  );

  const tap = (card: PairCard) => {
    if (resolving || matched.includes(card.pairId) || wrong.includes(card.key)) return;
    if (!selected) {
      setSelected(card.key);
      return;
    }
    if (selected === card.key) {
      setSelected(null);
      return;
    }
    const first = cards.find((c) => c.key === selected);
    if (!first) {
      setSelected(card.key);
      return;
    }
    if (first.pairId === card.pairId) {
      const pairId = card.pairId;
      setAnswers((prev) => [...prev, { wordId: pairId, correct: !pairErrorRef.current[pairId] }]);
      setMatched((prev) => [...prev, pairId]);
      setSelected(null);
      setWrong([]);
      return;
    }
    pairErrorRef.current = { ...pairErrorRef.current, [first.pairId]: true, [card.pairId]: true };
    setMistakes((m) => m + 1);
    setResolving(true);
    setWrong([first.key, card.key]);
    setSelected(null);
    timerRef.current = window.setTimeout(() => {
      setWrong([]);
      setResolving(false);
    }, 550);
  };

  const done = matched.length === words.length && words.length > 0;
  if (done) {
    const ok = mistakes === 0;
    return (
      <GameStepFinish
        ok={ok}
        title={ok ? 'Все пары найдены без ошибок' : 'Все пары найдены'}
        onNext={() => onDone({ correct: ok, answers, game: { gameId: 'pairs', score: matched.length } })}
      >
        Ошибок: {mistakes}.
      </GameStepFinish>
    );
  }

  return (
    <div className="step-view">
      <GameProgress label="Мини-игра · Паралар" current={matched.length} total={words.length} />
      <div className="step-heading">
        <h2 className="step-title">Найдите пары «слово — перевод»</h2>
      </div>
      <div className="pairs-grid lesson-pairs-grid">
        {cards.map((card) => {
          const isMatched = matched.includes(card.pairId);
          const isSelected = selected === card.key;
          const isWrong = wrong.includes(card.key);
          let cls = 'pair-card is-open';
          if (isMatched) cls += ' is-matched';
          if (isSelected) cls += ' is-selected';
          if (isWrong) cls += ' is-wrong';
          return (
            <button
              key={card.key}
              type="button"
              className={cls}
              onClick={() => tap(card)}
              disabled={isMatched}
              aria-pressed={isSelected}
              aria-label={card.label}
            >
              <span className="pair-card-label">{card.label}</span>
            </button>
          );
        })}
      </div>
      <p className="pairs-footnote">Ошибок: {mistakes}</p>
    </div>
  );
}

// ── Викторина в уроке ───────────────────────────────────────────────────

type QuizType = 'listen' | 'toRu' | 'toCrh' | 'script';

interface LessonQuestion {
  word: Word;
  type: QuizType;
  options: Word[];
  answer: number;
}

function quizOptionLabel(word: Word, type: QuizType, script: Script): string {
  if (type === 'toRu' || type === 'listen') return word.ru;
  if (type === 'toCrh') return wordText(word, script);
  return script === 'lat' ? word.cyr : word.lat;
}

function buildLessonQuestions(words: Word[], script: Script, seed: string): LessonQuestion[] {
  const types = seededShuffle<QuizType>(['listen', 'toRu', 'toCrh', 'script'], `${seed}:types`);
  return words.map((word, i) => {
    const type = types[i % types.length];
    const label = quizOptionLabel(word, type, script);
    const sameModule = words.filter((w) => w.id !== word.id && quizOptionLabel(w, type, script) !== label);
    const fallback = WORDS.filter((w) => w.id !== word.id && quizOptionLabel(w, type, script) !== label);
    const pool = shuffle([...sameModule, ...shuffle(fallback)]);
    const unique = new Map<string, Word>();
    for (const w of pool) {
      const l = quizOptionLabel(w, type, script);
      if (l === label || unique.has(l)) continue;
      unique.set(l, w);
      if (unique.size >= 3) break;
    }
    const options = shuffle([word, ...unique.values()]);
    return { word, type, options, answer: options.findIndex((w) => w.id === word.id) };
  });
}

export function LessonQuizGame({ step, onDone }: { step: GameStep; onDone: Done }) {
  const { state, say } = useStore();
  const script = state.script;
  const words = useMemo(() => step.wordIds.map(getWord).filter(Boolean), [step.wordIds]);
  const [seed] = useState(() => Math.random().toString(36).slice(2));
  const questions = useMemo(() => buildLessonQuestions(words, script, seed), [words, script, seed]);
  const [index, setIndex] = useState(0);
  const [chosen, setChosen] = useState<number | null>(null);
  const [answers, setAnswers] = useState<WordAnswer[]>([]);
  const [score, setScore] = useState(0);
  const [playing, setPlaying] = useState(false);
  const playTimer = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (playTimer.current !== null) window.clearTimeout(playTimer.current);
    },
    [],
  );

  const question = questions[index];

  if (!question) {
    const ok = score === questions.length && questions.length > 0;
    return (
      <GameStepFinish
        ok={ok}
        title={ok ? 'Викторина пройдена без ошибок' : `Верных ответов: ${score} из ${questions.length}`}
        onNext={() => onDone({ correct: ok, answers, game: { gameId: 'quiz', score } })}
      >
        Каждый ответ обновил повторение слов.
      </GameStepFinish>
    );
  }

  const answered = chosen !== null;
  const isCorrect = chosen === question.answer;

  const playWord = () => {
    say(question.word.pron);
    setPlaying(true);
    if (playTimer.current !== null) window.clearTimeout(playTimer.current);
    playTimer.current = window.setTimeout(() => setPlaying(false), 700);
  };

  const choose = (optionIndex: number) => {
    if (answered) return;
    setChosen(optionIndex);
    const ok = optionIndex === question.answer;
    if (ok) setScore((s) => s + 1);
    setAnswers((prev) => [...prev, { wordId: question.word.id, correct: ok }]);
  };

  const next = () => {
    if (chosen === null) return;
    setIndex((i) => i + 1);
    setChosen(null);
    setPlaying(false);
  };

  const letters = ['A', 'B', 'C', 'D'];

  return (
    <div className="step-view">
      <GameProgress label="Мини-игра · Викторина" current={index} total={questions.length} />
      <div className="step-heading">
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
              <IconVolume size={34} />
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={playWord}>
              Прослушать ещё раз
            </button>
          </>
        ) : question.type === 'toRu' ? (
          <>
            <div className="step-kicker">Перевод</div>
            <h2 className="step-title">Что значит слово «{wordText(question.word, script)}»?</h2>
          </>
        ) : question.type === 'toCrh' ? (
          <>
            <div className="step-kicker">Обратный перевод</div>
            <h2 className="step-title">Как сказать «{question.word.ru}»?</h2>
          </>
        ) : (
          <>
            <div className="step-kicker">Другой алфавит</div>
            <h2 className="step-title">
              {script === 'lat' ? 'Как это слово пишется в кириллице?' : 'Как это слово пишется латиницей?'}
            </h2>
            <div className="quiz-prompt-word">{wordText(question.word, script)}</div>
          </>
        )}
      </div>
      <div className="options">
        {question.options.map((option, oi) => {
          const text = quizOptionLabel(option, question.type, script);
          let cls = 'option-btn';
          if (answered) {
            if (oi === question.answer) cls += ' is-correct';
            else if (oi === chosen) cls += ' is-wrong';
            else cls += ' is-dim';
          }
          return (
            <button key={option.id} type="button" className={cls} onClick={() => choose(oi)} disabled={answered}>
              <span className="option-key">{letters[oi] ?? oi + 1}</span>
              <span className="option-text">{text}</span>
              {answered && oi === question.answer ? <IconCheck size={20} /> : null}
              {answered && oi === chosen && oi !== question.answer ? <IconX size={20} /> : null}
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

// ── Жылдыз в уроке ──────────────────────────────────────────────────────

const LESSON_STAR_TIME = 30;
const LESSON_STAR_LIVES = 3;
const LESSON_STAR_SPAWN_MS = 1050;
const LESSON_STAR_FALL = 4.6;
const STAR_POINTS = '50,3 63,33 96,36 71,58 79,92 50,74 21,92 29,58 4,36 37,33';
const SPARK_COLORS = ['#FFC857', '#FFB84D', '#FFD97A', '#FFA94D', '#FFE08A'];

interface LessonStar {
  key: string;
  wordId: string;
  lane: number;
  x: number;
  duration: number;
  bornAt: number;
  color: string;
}

export function LessonStarfallGame({ step, onDone }: { step: GameStep; onDone: Done }) {
  const { state } = useStore();
  const script = state.script;
  const words = useMemo(() => step.wordIds.map(getWord).filter(Boolean), [step.wordIds]);
  const [phase, setPhase] = useState<'intro' | 'play' | 'done'>('intro');
  const [items, setItems] = useState<LessonStar[]>([]);
  const [targetIndex, setTargetIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(LESSON_STAR_LIVES);
  const [timeLeft, setTimeLeft] = useState(LESSON_STAR_TIME);
  const [flash, setFlash] = useState<'ok' | 'bad' | null>(null);

  const itemsRef = useRef<LessonStar[]>([]);
  const targetIndexRef = useRef(0);
  const livesRef = useRef(LESSON_STAR_LIVES);
  const timeRef = useRef(LESSON_STAR_TIME);
  const endedRef = useRef(false);
  const spawnCountRef = useRef(0);
  const targetSpawnedRef = useRef(false);
  const answersRef = useRef<WordAnswer[]>([]);
  const flashTimer = useRef<number | null>(null);
  const finishedRef = useRef(false);

  const finish = useCallback(
    (completed: boolean) => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      endedRef.current = true;
      setItems([]);
      itemsRef.current = [];
      setPhase('done');
      // Сохраняем результат в состоянии шага, а onDone вызовем по кнопке «Далее».
      finishRef.current = completed;
    },
    [],
  );
  const finishRef = useRef(false);

  useEffect(
    () => () => {
      if (flashTimer.current !== null) window.clearTimeout(flashTimer.current);
    },
    [],
  );

  const setStars = useCallback((updater: (prev: LessonStar[]) => LessonStar[]) => {
    setItems((prev) => {
      const next = updater(prev);
      itemsRef.current = next;
      return next;
    });
  }, []);

  const flashFeedback = useCallback((kind: 'ok' | 'bad') => {
    setFlash(kind);
    if (flashTimer.current !== null) window.clearTimeout(flashTimer.current);
    flashTimer.current = window.setTimeout(() => setFlash(null), 420);
  }, []);

  const loseLife = useCallback(() => {
    if (endedRef.current) return;
    livesRef.current = Math.max(0, livesRef.current - 1);
    setLives(livesRef.current);
    if (livesRef.current <= 0) finish(false);
  }, [finish]);

  const spawnStar = useCallback(() => {
    if (endedRef.current || words.length === 0) return;
    const now = performance.now();
    const occupants: LaneOccupant[] = itemsRef.current.map((s) => ({
      lane: s.lane,
      progress: (now - s.bornAt) / 1000 / s.duration,
    }));
    const lane = pickFreeLane(occupants);
    if (lane === null) return;
    const target = words[targetIndexRef.current % words.length];
    const spawnIdx = spawnCountRef.current;
    spawnCountRef.current += 1;
    const wantTarget = !targetSpawnedRef.current && (spawnIdx % 2 === 0 || itemsRef.current.length <= 1);
    let word: Word;
    if (wantTarget) {
      word = target;
      targetSpawnedRef.current = true;
    } else {
      const fallingIds = new Set(itemsRef.current.map((i) => i.wordId));
      const candidates = words.filter((w) => w.id !== target.id && !fallingIds.has(w.id));
      const pool = candidates.length > 0 ? candidates : words.filter((w) => w.id !== target.id);
      word = pool.length > 0 ? pickOne(pool) : target;
    }
    const star: LessonStar = {
      key: `${spawnIdx}:${word.id}`,
      wordId: word.id,
      lane,
      x: STAR_LANES[lane],
      duration: LESSON_STAR_FALL,
      bornAt: now,
      color: pickOne(SPARK_COLORS),
    };
    setStars((prev) => [...prev, star]);
  }, [setStars, words]);

  const start = () => {
    finishedRef.current = false;
    endedRef.current = false;
    targetIndexRef.current = 0;
    livesRef.current = LESSON_STAR_LIVES;
    timeRef.current = LESSON_STAR_TIME;
    spawnCountRef.current = 0;
    targetSpawnedRef.current = false;
    answersRef.current = [];
    setTargetIndex(0);
    setScore(0);
    setLives(LESSON_STAR_LIVES);
    setTimeLeft(LESSON_STAR_TIME);
    setFlash(null);
    setItems([]);
    itemsRef.current = [];
    setPhase('play');
  };

  useEffect(() => {
    if (phase !== 'play') return;
    const spawnTimer = window.setInterval(spawnStar, LESSON_STAR_SPAWN_MS);
    const clock = window.setInterval(() => {
      timeRef.current -= 1;
      setTimeLeft(Math.max(0, timeRef.current));
      if (timeRef.current <= 0) finish(false);
    }, 1000);
    return () => {
      window.clearInterval(spawnTimer);
      window.clearInterval(clock);
    };
  }, [phase, spawnStar, finish]);

  const advanceTarget = useCallback(() => {
    const next = targetIndexRef.current + 1;
    targetIndexRef.current = next;
    targetSpawnedRef.current = false;
    if (next >= words.length) {
      finish(true);
    } else {
      setTargetIndex(next);
    }
  }, [finish, words.length]);

  const tapStar = (item: LessonStar) => {
    if (endedRef.current || phase !== 'play') return;
    setStars((prev) => prev.filter((s) => s.key !== item.key));
    const target = words[targetIndexRef.current % Math.max(1, words.length)];
    if (target && item.wordId === target.id) {
      answersRef.current = [...answersRef.current, { wordId: item.wordId, correct: true }];
      setScore((s) => s + 1);
      flashFeedback('ok');
      advanceTarget();
    } else {
      answersRef.current = [...answersRef.current, { wordId: item.wordId, correct: false }];
      flashFeedback('bad');
      loseLife();
    }
  };

  const onFall = (item: LessonStar) => {
    if (endedRef.current || phase !== 'play') return;
    setStars((prev) => prev.filter((s) => s.key !== item.key));
    const target = words[targetIndexRef.current % Math.max(1, words.length)];
    if (target && item.wordId === target.id) {
      targetSpawnedRef.current = false;
      flashFeedback('bad');
      loseLife();
    }
  };

  if (phase === 'intro') {
    return (
      <div className="step-view">
        <div className="step-heading step-center">
          <div className="step-kicker">Мини-игра · Жылдыз</div>
          <h2 className="step-title">Ловите звёзды со словами</h2>
          <p className="step-hint">
            Найдите перевод слова из подсказки среди падающих звёзд. Звёзды не перекрывают друг друга. Три жизни и 30
            секунд.
          </p>
        </div>
        <button type="button" className="btn btn-primary btn-block btn-lg" onClick={start}>
          Начать игру
        </button>
      </div>
    );
  }

  if (phase === 'done') {
    const ok = finishRef.current;
    const collected = answersRef.current.filter((a) => a.correct).length;
    return (
      <GameStepFinish
        ok={ok}
        title={ok ? 'Все звёзды собраны!' : `Собрано звёзд: ${score} из ${words.length}`}
        onNext={() =>
          onDone({
            correct: ok,
            answers: answersRef.current,
            game: { gameId: 'starfall', score: collected },
          })
        }
      >
        Мини-игра «Жылдыз» тренирует слова этого модуля.
      </GameStepFinish>
    );
  }

  const target = words[targetIndex % Math.max(1, words.length)];

  return (
    <div className="step-view lesson-star-step">
      <div className="star-hud lesson-star-hud">
        <span className="hud-chip hud-hearts" aria-label={`Жизни: ${lives} из ${LESSON_STAR_LIVES}`}>
          {Array.from({ length: LESSON_STAR_LIVES }, (_, i) => (
            <IconHeart key={i} size={16} filled={i < lives} className={i < lives ? 'heart-on' : 'heart-off'} />
          ))}
        </span>
        <span className="hud-chip">
          <IconClock size={15} /> {timeLeft} с
        </span>
        <span className="hud-chip">
          <IconStar size={14} /> {score}/{words.length}
        </span>
      </div>
      {target ? (
        <div className={`star-target ${flash === 'ok' ? 'is-ok' : flash === 'bad' ? 'is-bad' : ''}`}>
          <span className="star-target-label">Найди слово:</span>
          <strong className="star-target-word">{target.ru}</strong>
        </div>
      ) : null}
      <div className="starfield lesson-starfield" aria-label="Игровое поле">
        {items.map((item) => {
          const word = getWord(item.wordId);
          return (
            <button
              key={item.key}
              type="button"
              className="star-item"
              style={
                {
                  left: `${item.x}%`,
                  animationDuration: `${item.duration}s`,
                } as CSSProperties
              }
              onClick={() => tapStar(item)}
              onAnimationEnd={() => onFall(item)}
              aria-label={wordText(word, script)}
            >
              <svg viewBox="0 0 100 100" className="star-shape" aria-hidden="true">
                <polygon points={STAR_POINTS} fill={item.color} stroke="#E0A100" strokeWidth="3" strokeLinejoin="round" />
              </svg>
              <span className="star-word">{wordText(word, script)}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function GameStepView({ step, onDone }: { step: GameStep; onDone: Done }) {
  const kind: LessonGameKind = step.game;
  switch (kind) {
    case 'flashcards':
      return <LessonFlashcardsGame key={step.id} step={step} onDone={onDone} />;
    case 'pairs':
      return <LessonPairsGame key={step.id} step={step} onDone={onDone} />;
    case 'quiz':
      return <LessonQuizGame key={step.id} step={step} onDone={onDone} />;
    case 'starfall':
      return <LessonStarfallGame key={step.id} step={step} onDone={onDone} />;
  }
}
