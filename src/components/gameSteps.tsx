import { useEffect, useMemo, useRef, useState } from 'react';
import { WORDS, getWord, wordText, type Script, type Word } from '../data';
import {
  answersEqual,
  normalizeAnswer,
  promptRussianTranslation,
  russianTranslationChoices,
  russianTranslationVariants,
  translationsOverlap,
} from '../lib/answer';
import type { WordAnswer } from '../lib/progress';
import { seededShuffle, seededShuffleGridApart, shuffle } from '../lib/random';
import { buildTrueFalseStatements } from '../lib/truefalse';
import { useStore } from '../lib/store';
import type { GameStep, LessonGameKind } from '../lib/lessons';
import { IconCheck, IconVolume, IconX } from './Icons';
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
            <AudioButton text={word.pron} lat={word.lat} size="md" />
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
            <AudioButton text={word.pron} lat={word.lat} size="lg" />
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

const PAIRS_GRID_COLUMNS: readonly number[] = [3, 2];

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
    return seededShuffleGridApart(list, (card) => card.pairId, PAIRS_GRID_COLUMNS, `${step.id}:${seed}`);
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

const QUIZ_OPTION_COUNT = 4;

interface QuizOption {
  word: Word;
  /** Подпись варианта (для синонимов — отдельный перевод, а не вся строка). */
  label: string;
  correct: boolean;
}

interface LessonQuestion {
  word: Word;
  type: QuizType;
  options: QuizOption[];
}

function capitalizeLabel(text: string): string {
  return text ? text.charAt(0).toUpperCase() + text.slice(1) : text;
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
    const sameModule = words.filter((w) => w.id !== word.id);

    if (type === 'toRu' || type === 'listen') {
      // У слова может быть несколько допустимых переводов: каждый показывается
      // отдельным вариантом и каждый считается правильным.
      const variants = russianTranslationVariants(word.ru, word.altRu);
      const accepted = new Set(variants.map(normalizeAnswer));
      const choices = russianTranslationChoices(word.ru, word.altRu).slice(0, QUIZ_OPTION_COUNT - 1);
      const correctLabels = (choices.length > 0 ? choices : [word.ru]).map(capitalizeLabel);
      const seen = new Set(correctLabels.map(normalizeAnswer));
      const options: QuizOption[] = correctLabels.map((label) => ({ word, label, correct: true }));

      const pool = [...shuffle(sameModule), ...shuffle(WORDS.filter((w) => w.id !== word.id))];
      for (const w of pool) {
        if (options.length >= QUIZ_OPTION_COUNT) break;
        if (translationsOverlap(w, word)) continue;
        const base = russianTranslationChoices(w.ru, w.altRu)[0] ?? w.ru;
        const label = capitalizeLabel(base);
        const norm = normalizeAnswer(label);
        if (!norm || accepted.has(norm) || seen.has(norm)) continue;
        seen.add(norm);
        options.push({ word: w, label, correct: false });
      }
      const mixed = shuffle(options);
      return { word, type, options: mixed };
    }

    const correctLabel = quizOptionLabel(word, type, script);
    const seen = new Set([normalizeAnswer(correctLabel)]);
    const optionWords: Word[] = [word];
    const pool = [...shuffle(sameModule), ...shuffle(WORDS.filter((w) => w.id !== word.id))];
    for (const w of pool) {
      if (optionWords.length >= QUIZ_OPTION_COUNT) break;
      const label = quizOptionLabel(w, type, script);
      const norm = normalizeAnswer(label);
      if (!norm || seen.has(norm)) continue;
      seen.add(norm);
      optionWords.push(w);
    }
    const mixed = shuffle(
      optionWords.map((w) => ({
        word: w,
        label: quizOptionLabel(w, type, script),
        correct: w.id === word.id,
      })),
    );
    return { word, type, options: mixed };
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
  const isCorrect = chosen !== null && question.options[chosen]?.correct === true;

  const playWord = () => {
    say({ lat: question.word.lat, pron: question.word.pron });
    setPlaying(true);
    if (playTimer.current !== null) window.clearTimeout(playTimer.current);
    playTimer.current = window.setTimeout(() => setPlaying(false), 700);
  };

  const choose = (optionIndex: number) => {
    if (answered) return;
    const ok = question.options[optionIndex]?.correct === true;
    setChosen(optionIndex);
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
            <h2 className="step-title">
              Как сказать «{capitalizeLabel(promptRussianTranslation(question.word))}»?
            </h2>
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
          const text = option.label;
          let cls = 'option-btn';
          if (answered) {
            if (option.correct) cls += ' is-correct';
            else if (oi === chosen) cls += ' is-wrong';
            else cls += ' is-dim';
          }
          return (
            <button key={oi} type="button" className={cls} onClick={() => choose(oi)} disabled={answered}>
              <span className="option-key">{letters[oi] ?? oi + 1}</span>
              <span className="option-text">{text}</span>
              {answered && option.correct ? <IconCheck size={20} /> : null}
              {answered && oi === chosen && !option.correct ? <IconX size={20} /> : null}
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

// ── «Догърумы?» в уроке ─────────────────────────────────────────────────

const TRUE_FALSE_ADVANCE_MS = 1100;

export function LessonTrueFalseGame({ step, onDone }: { step: GameStep; onDone: Done }) {
  const { state } = useStore();
  const script = state.script;
  const words = useMemo(() => step.wordIds.map(getWord).filter(Boolean), [step.wordIds]);
  const [seed] = useState(() => Math.random().toString(36).slice(2));
  const statements = useMemo(
    () => buildTrueFalseStatements(words, `${step.id}:${seed}`),
    [words, seed, step.id],
  );
  const [phase, setPhase] = useState<'intro' | 'play' | 'done'>('intro');
  const [index, setIndex] = useState(0);
  const [chosen, setChosen] = useState<boolean | null>(null);
  const [score, setScore] = useState(0);
  const statsRef = useRef<Record<string, { total: number; correct: number }>>({});
  const scoreRef = useRef(0);
  const timerRef = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    },
    [],
  );

  const start = () => {
    statsRef.current = {};
    scoreRef.current = 0;
    setScore(0);
    setIndex(0);
    setChosen(null);
    setPhase('play');
  };

  const statement = statements[index];

  const answer = (value: boolean) => {
    if (chosen !== null || !statement) return;
    const right = value === statement.isTrue;
    setChosen(value);
    const prev = statsRef.current[statement.wordId] ?? { total: 0, correct: 0 };
    statsRef.current[statement.wordId] = {
      total: prev.total + 1,
      correct: prev.correct + (right ? 1 : 0),
    };
    if (right) {
      scoreRef.current += 1;
      setScore(scoreRef.current);
    }
    timerRef.current = window.setTimeout(() => {
      setChosen(null);
      if (index + 1 < statements.length) setIndex(index + 1);
      else setPhase('done');
    }, TRUE_FALSE_ADVANCE_MS);
  };

  if (phase === 'intro') {
    return (
      <div className="step-view">
        <div className="step-heading step-center">
          <div className="step-kicker">Мини-игра · Догърумы?</div>
          <h2 className="step-title">Верно или нет?</h2>
          <p className="step-hint">
            Показано слово и один перевод. Решите, правильная ли это пара. Утверждений {statements.length}, без
            таймера и жизней — не спешите и выбирайте внимательно.
          </p>
        </div>
        <button type="button" className="btn btn-primary btn-block btn-lg" onClick={start}>
          Начать игру
        </button>
      </div>
    );
  }

  if (phase === 'done') {
    const total = statements.length;
    const ok = scoreRef.current === total && total > 0;
    const answers: WordAnswer[] = words.map((w) => {
      const st = statsRef.current[w.id];
      return { wordId: w.id, correct: !!st && st.total > 0 && st.correct === st.total };
    });
    return (
      <GameStepFinish
        ok={ok}
        title={ok ? 'Ни одной ошибки!' : `Верных ответов: ${scoreRef.current} из ${total}`}
        onNext={() =>
          onDone({
            correct: ok,
            answers,
            game: { gameId: 'truefalse', score: scoreRef.current },
          })
        }
      >
        Мини-игра «Догърумы?» тренирует слова этого модуля.
      </GameStepFinish>
    );
  }

  if (!statement) return null;
  const word = getWord(statement.wordId);
  const answered = chosen !== null;
  const isRight = answered && chosen === statement.isTrue;

  return (
    <div className="step-view">
      <GameProgress label="Мини-игра · Догърумы?" current={index} total={statements.length} />
      <div className={`tf-card ${answered ? (isRight ? 'is-ok' : 'is-bad') : ''}`}>
        <div className="step-kicker">Слово</div>
        <div className="tf-word">{wordText(word, script)}</div>
        <AudioButton text={word.pron} lat={word.lat} size="sm" />
        <div className="tf-arrow" aria-hidden="true">
          ↓
        </div>
        <div className="step-kicker">Перевод</div>
        <div className="tf-translation">{statement.shownRu}</div>
      </div>
      {answered ? (
        <div className={`feedback ${isRight ? 'feedback-ok' : 'feedback-no'}`} role="status">
          <div className="feedback-title">
            {isRight ? <IconCheck size={18} /> : <IconX size={18} />}
            {isRight ? 'Верно!' : 'Не совсем'}
          </div>
          <div className="feedback-text">
            {statement.isTrue ? (
              <>
                <strong>{wordText(word, script)}</strong> — {word.ru}
              </>
            ) : (
              <>
                У слова <strong>{wordText(word, script)}</strong> перевод — {word.ru}
              </>
            )}
          </div>
        </div>
      ) : (
        <div className="tf-actions">
          <button type="button" className="btn btn-teal btn-lg" onClick={() => answer(true)}>
            <IconCheck size={20} /> Верно
          </button>
          <button type="button" className="btn btn-soft-danger btn-lg" onClick={() => answer(false)}>
            <IconX size={20} /> Неверно
          </button>
        </div>
      )}
      <p className="tf-score" aria-live="polite">
        Верных ответов: {score} из {index + (answered ? 1 : 0)}
      </p>
    </div>
  );
}

// ── «Аралаш» в уроке: собери слово из перемешанных букв ────────────────

export function LessonScrambleGame({ step, onDone }: { step: GameStep; onDone: Done }) {
  const { state } = useStore();
  const script = state.script;
  const words = useMemo(() => step.wordIds.map(getWord).filter(Boolean), [step.wordIds]);
  const [index, setIndex] = useState(0);
  const [chosen, setChosen] = useState<string[]>([]);
  const [checked, setChecked] = useState<boolean | null>(null);
  const [results, setResults] = useState<WordAnswer[]>([]);
  const [seed, setSeed] = useState(() => Math.random().toString(36).slice(2));
  const word = words[index];
  const target = word ? wordText(word, script) : '';
  const tiles = useMemo(() => {
    if (!word) return [];
    return seededShuffle(
      Array.from(target).map((ch, i) => ({ key: `${word.id}:${i}:${ch}`, ch })),
      `${step.id}:${word.id}:${seed}`,
    );
  }, [word, target, seed, step.id]);

  if (!word) {
    const known = results.filter((r) => r.correct).length;
    const ok = known === words.length && words.length > 0;
    return (
      <GameStepFinish
        ok={ok}
        title={ok ? 'Все слова собраны без ошибок!' : `Собрано верно: ${known} из ${words.length}`}
        onNext={() => onDone({ correct: ok, answers: results, game: { gameId: 'scramble', score: known } })}
      >
        Мини-игра «Аралаш» тренирует правописание слов этого модуля.
      </GameStepFinish>
    );
  }

  const used = new Set(chosen);
  const tap = (key: string) => {
    if (checked !== null || used.has(key)) return;
    const next = [...chosen, key];
    setChosen(next);
    if (next.length === tiles.length) {
      const assembled = next.map((k) => tiles.find((t) => t.key === k)?.ch ?? '').join('');
      const ok = answersEqual(assembled, target);
      setChecked(ok);
      setResults((prev) => [...prev, { wordId: word.id, correct: ok }]);
    }
  };

  return (
    <div className="step-view">
      <GameProgress label="Мини-игра · Аралаш" current={index + (checked !== null ? 1 : 0)} total={words.length} />
      <div className="step-heading step-center">
        <div className="step-kicker">Соберите слово из букв</div>
        <h2 className="step-title">{word.ru}</h2>
      </div>
      <div className="card spell-card">
        <div className="spell-answer" aria-live="polite">
          {chosen.length === 0 ? (
            <span className="builder-placeholder">Нажимайте буквы по порядку…</span>
          ) : (
            chosen.map((key) => tiles.find((t) => t.key === key)?.ch ?? '').join('')
          )}
        </div>
        <div className="spell-letters">
          {tiles.map((tile) => (
            <button
              key={tile.key}
              type="button"
              className={`spell-tile ${used.has(tile.key) ? 'is-used' : ''}`}
              onClick={() => tap(tile.key)}
              disabled={used.has(tile.key) || checked !== null}
            >
              {tile.ch}
            </button>
          ))}
        </div>
        <AudioButton text={word.pron} lat={word.lat} size="sm" />
      </div>
      {checked !== null ? (
        <>
          <div className={`feedback ${checked ? 'feedback-ok' : 'feedback-no'}`} role="status">
            <div className="feedback-title">
              {checked ? <IconCheck size={18} /> : <IconX size={18} />}
              {checked ? 'Верно!' : 'Не совсем'}
            </div>
            <div className="feedback-text">
              <strong>{target}</strong> [{word.pron}] — {word.ru}
            </div>
          </div>
          <button
            type="button"
            className="btn btn-primary btn-block"
            onClick={() => {
              setIndex((i) => i + 1);
              setChosen([]);
              setChecked(null);
              setSeed(Math.random().toString(36).slice(2));
            }}
          >
            {index + 1 < words.length ? 'Следующее слово' : 'Показать результат'}
          </button>
        </>
      ) : (
        <div className="builder-actions">
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => setChosen((prev) => prev.slice(0, -1))}
            disabled={chosen.length === 0}
          >
            Стереть
          </button>
        </div>
      )}
    </div>
  );
}

// ── «Хафиза» в уроке: найди пары среди закрытых карточек ────────────────

export function LessonMemoryGame({ step, onDone }: { step: GameStep; onDone: Done }) {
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
    return seededShuffleGridApart(list, (card) => card.pairId, PAIRS_GRID_COLUMNS, `${step.id}:${seed}`);
  }, [words, script, seed, step.id]);
  const [open, setOpen] = useState<string[]>([]);
  const [matched, setMatched] = useState<string[]>([]);
  const [mistakes, setMistakes] = useState(0);
  const [resolving, setResolving] = useState(false);
  const [answers, setAnswers] = useState<WordAnswer[]>([]);
  const errorRef = useRef<Record<string, boolean>>({});
  const timerRef = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    },
    [],
  );

  const tap = (card: PairCard) => {
    if (resolving || matched.includes(card.pairId) || open.includes(card.key)) return;
    const next = [...open, card.key];
    if (next.length === 1) {
      setOpen(next);
      return;
    }
    const first = cards.find((c) => c.key === open[0]);
    if (!first) {
      setOpen([card.key]);
      return;
    }
    if (first.pairId === card.pairId) {
      const pairId = card.pairId;
      setAnswers((prev) => [...prev, { wordId: pairId, correct: !errorRef.current[pairId] }]);
      setMatched((prev) => [...prev, pairId]);
      setOpen([]);
      return;
    }
    errorRef.current = { ...errorRef.current, [first.pairId]: true, [card.pairId]: true };
    setMistakes((m) => m + 1);
    setOpen(next);
    setResolving(true);
    timerRef.current = window.setTimeout(() => {
      setOpen([]);
      setResolving(false);
    }, 750);
  };

  const done = matched.length === words.length && words.length > 0;
  if (done) {
    const ok = mistakes === 0;
    return (
      <GameStepFinish
        ok={ok}
        title={ok ? 'Все пары найдены без ошибок!' : 'Все пары найдены'}
        onNext={() =>
          onDone({
            correct: ok,
            answers,
            game: { gameId: 'memory', score: answers.filter((a) => a.correct).length },
          })
        }
      >
        Мини-игра «Хафиза» тренирует память. Ошибок: {mistakes}.
      </GameStepFinish>
    );
  }

  return (
    <div className="step-view">
      <GameProgress label="Мини-игра · Хафиза" current={matched.length} total={words.length} />
      <div className="step-heading">
        <h2 className="step-title">Найдите пары «слово — перевод»</h2>
        <p className="step-hint">Карточки закрыты: открывайте по две и запоминайте, где что лежит.</p>
      </div>
      <div className="pairs-grid lesson-pairs-grid">
        {cards.map((card) => {
          const isMatched = matched.includes(card.pairId);
          const isOpen = open.includes(card.key) || isMatched;
          let cls = 'pair-card memory-card';
          if (isOpen) cls += ' is-open is-flipped';
          if (isMatched) cls += ' is-matched';
          return (
            <button
              key={card.key}
              type="button"
              className={cls}
              onClick={() => tap(card)}
              disabled={isMatched || open.includes(card.key)}
              aria-label={isOpen ? card.label : 'Закрытая карточка'}
            >
              <span className="pair-card-label">{isOpen ? card.label : '?'}</span>
            </button>
          );
        })}
      </div>
      <p className="pairs-footnote">Ошибок: {mistakes}</p>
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
    case 'truefalse':
      return <LessonTrueFalseGame key={step.id} step={step} onDone={onDone} />;
    case 'scramble':
      return <LessonScrambleGame key={step.id} step={step} onDone={onDone} />;
    case 'memory':
      return <LessonMemoryGame key={step.id} step={step} onDone={onDone} />;
  }
}

