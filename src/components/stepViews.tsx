import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  ALPHABET,
  getDialogue,
  getReading,
  getWord,
  wordText,
  type AlphabetLetter,
} from '../data';
import type { ChoiceItem, Dialogue, Reading, Script } from '../data/types';
import { acceptsRussianTranslation, answersEqual, checkBuiltPhrase, tokenizePhrase } from '../lib/answer';
import { seededShuffle, seededShuffleApart } from '../lib/random';
import type { WordAnswer } from '../lib/progress';
import { useStore } from '../lib/store';
import type {
  BuilderStep,
  ChoiceStep,
  DialogueStep,
  FlashcardStep,
  GapStep,
  InfoStep,
  LetterStep,
  ListenStep,
  MatchStep,
  ReadingStep,
  SpellStep,
  TranslateStep,
  TypingStep,
  WordsStep,
} from '../lib/lessons';
import { IconCheck, IconRefresh, IconVolume, IconX } from './Icons';
import { AudioButton } from './ui';

export interface StepDonePayload {
  correct?: boolean;
  answers?: WordAnswer[];
  /** Результат встроенной мини-игры для рекордов и достижений. */
  game?: { gameId: string; score: number };
}

type Done = (payload?: StepDonePayload) => void;

const LETTER_LABELS = ['A', 'B', 'C', 'D', 'E', 'F'];

function Feedback({ ok, title, children }: { ok: boolean; title?: string; children?: ReactNode }) {
  return (
    <div className={`feedback ${ok ? 'feedback-ok' : 'feedback-no'}`} role="status">
      <div className="feedback-title">
        {ok ? <IconCheck size={18} /> : <IconX size={18} />}
        {title ?? (ok ? 'Верно!' : 'Не совсем')}
      </div>
      {children ? <div className="feedback-text">{children}</div> : null}
    </div>
  );
}

function NextButton({ onClick, label = 'Далее' }: { onClick: () => void; label?: string }) {
  return (
    <button type="button" className="btn btn-primary btn-block" onClick={onClick}>
      {label}
    </button>
  );
}

// ── Теория ──────────────────────────────────────────────────────────────

export function InfoView({ step, onDone }: { step: InfoStep; onDone: Done }) {
  const { state } = useStore();
  const script = state.script;
  return (
    <div className="step-view">
      <div className="card info-card">
        <h2 className="step-title">{step.title}</h2>
        <p className="step-text">{step.text}</p>
        {step.table ? (
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  {step.table.head.map((h, i) => (
                    <th key={i}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {step.table.rows.map((row, i) => (
                  <tr key={i}>
                    {row.map((cell, j) => (
                      <td key={j}>{cell}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
        {step.examples && step.examples.length > 0 ? (
          <ul className="example-list">
            {step.examples.map((ex, i) => (
              <li key={i} className="example-row">
                <div className="example-text">
                  <span className="ex-crh">{script === 'lat' ? ex.lat : ex.cyr}</span>
                  <span className="ex-ru">{ex.ru}</span>
                </div>
                <AudioButton text={ex.pron ?? ex.cyr} lat={ex.lat} size="sm" />
              </li>
            ))}
          </ul>
        ) : null}
      </div>
      <NextButton onClick={() => onDone()} label="Понятно" />
    </div>
  );
}

// ── Буква алфавита ──────────────────────────────────────────────────────

function letterKindLabel(letter: AlphabetLetter): string {
  if (letter.kind === 'vowel') {
    if (letter.group === 'qalin') return 'твёрдый гласный';
    if (letter.group === 'ince') return 'мягкий гласный';
    return 'гласный';
  }
  return letter.group === 'special' ? 'особый согласный' : 'согласный';
}

export function LetterView({ step, onDone }: { step: LetterStep; onDone: Done }) {
  const { say, state } = useStore();
  const music = useRef<number | null>(null);
  const [pulse, setPulse] = useState(false);
  const letter = ALPHABET.find((l) => l.id === step.letterId);
  useEffect(
    () => () => {
      if (music.current !== null) window.clearTimeout(music.current);
      music.current = null;
    },
    [],
  );
  if (!letter) {
    return <NextButton onClick={() => onDone()} />;
  }
  const examplePron = letter.example.pron ?? letter.example.cyr;
  const playExample = () => {
    say({ lat: letter.example.lat, pron: examplePron });
    setPulse(true);
    if (music.current !== null) window.clearTimeout(music.current);
    music.current = window.setTimeout(() => setPulse(false), 650);
  };
  return (
    <div className="step-view">
      <div className="card letter-card">
        <div className="letter-kind">{letterKindLabel(letter)}</div>
        <div className="letter-big">
          <span className="letter-lat">{letter.lat}</span>
          <span className="letter-cyr">{letter.cyr}</span>
        </div>
        <div className="letter-sound">Звук: {letter.sound}</div>
        <div className="letter-example">
          <div className="letter-example-text">
            <span className="ex-crh">{state.script === 'lat' ? letter.example.lat : letter.example.cyr}</span>
            <span className="ex-ru">
              {letter.example.ru}
              {letter.example.pron ? ` · произносится «${letter.example.pron}»` : ''}
            </span>
          </div>
          <button
            type="button"
            className={`audio-btn audio-lg ${pulse ? 'is-playing' : ''}`}
            onClick={playExample}
            aria-label={`Прослушать пример: ${letter.example.lat}`}
          >
            <IconVolume size={26} />
          </button>
        </div>
        {letter.tip ? (
          <div className="tip-box">
            <strong>Подсказка.</strong> {letter.tip}
          </div>
        ) : null}
      </div>
      <NextButton onClick={() => onDone()} label="Запомнил(а)" />
    </div>
  );
}

// ── Список слов ─────────────────────────────────────────────────────────

export function WordsView({ step, onDone }: { step: WordsStep; onDone: Done }) {
  const { state } = useStore();
  const script = state.script;
  return (
    <div className="step-view">
      <div className="step-heading">
        <h2 className="step-title">{step.title ?? 'Новые слова'}</h2>
      </div>
      <ul className="word-list card">
        {step.wordIds.map((id) => {
          const word = getWord(id);
          return (
            <li key={id} className="word-row">
              <span className="word-emoji" aria-hidden="true">
                {word.emoji ?? '🔹'}
              </span>
              <div className="word-main">
                <div className="word-crh">{wordText(word, script)}</div>
                <div className="word-sub">
                  {script === 'lat' ? word.cyr : word.lat} · {word.ru}
                </div>
              </div>
              <AudioButton text={word.pron} lat={word.lat} size="sm" />
            </li>
          );
        })}
      </ul>
      <NextButton onClick={() => onDone()} label="К заданиям" />
    </div>
  );
}

// ── Карточка ────────────────────────────────────────────────────────────

export function FlashcardView({ step, onDone }: { step: FlashcardStep; onDone: Done }) {
  const { state } = useStore();
  const script = state.script;
  const word = getWord(step.wordId);
  const [flipped, setFlipped] = useState(false);
  const reverse = !!step.reverse;

  if (!flipped) {
    return (
      <div className="step-view">
        <div className="step-heading">
          <h2 className="step-title">Вспомните {reverse ? 'слово' : 'перевод'}</h2>
        </div>
        <div className="flashcard flashcard-front" onClick={() => setFlipped(true)} role="button" tabIndex={0} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setFlipped(true); } }}>
          {reverse ? (
            <div className="flashcard-main flashcard-ru">{word.ru}</div>
          ) : (
            <>
              <div className="flashcard-main">{wordText(word, script)}</div>
              <AudioButton text={word.pron} lat={word.lat} size="md" />
            </>
          )}
          <div className="flashcard-hint">Нажмите, чтобы увидеть ответ</div>
        </div>
        <button type="button" className="btn btn-primary btn-block" onClick={() => setFlipped(true)}>
          Показать ответ
        </button>
      </div>
    );
  }

  return (
    <div className="step-view">
      <div className="step-heading">
        <h2 className="step-title">Проверьте себя</h2>
      </div>
      <div className="flashcard flashcard-back">
        <div className="flashcard-back-crh">
          {word.emoji ? <span aria-hidden="true">{word.emoji} </span> : null}
          {wordText(word, script)}
        </div>
        <div className="flashcard-back-alt">{script === 'lat' ? word.cyr : word.lat}</div>
        <div className="flashcard-back-ru">{word.ru}</div>
        {word.example ? (
          <div className="flashcard-example">
            <span>{script === 'lat' ? word.example.lat : word.example.cyr}</span>
            <span>{word.example.ru}</span>
          </div>
        ) : null}
        <AudioButton text={word.pron} lat={word.lat} size="lg" />
      </div>
      <div className="flashcard-actions">
        <button
          type="button"
          className="btn btn-soft-danger"
          onClick={() => onDone({ correct: false, answers: [{ wordId: word.id, correct: false }] })}
        >
          Не помню
        </button>
        <button
          type="button"
          className="btn btn-teal"
          onClick={() => onDone({ correct: true, answers: [{ wordId: word.id, correct: true }] })}
        >
          Помню
        </button>
      </div>
    </div>
  );
}

// ── Вопрос с вариантами ─────────────────────────────────────────────────

export function ChoiceView({ step, onDone }: { step: ChoiceStep; onDone: Done }) {
  const { state } = useStore();
  const script = state.script;
  const { item } = step;
  const [chosen, setChosen] = useState<number | null>(null);
  const [orderSeed] = useState(() => Math.random().toString(36).slice(2));
  const { options, answers } = useMemo(() => {
    const mixed = seededShuffle(
      item.options.map((option, index) => ({ option, index })),
      `${item.id}:options:${orderSeed}`,
    );
    const correctOriginal = new Set(item.answers && item.answers.length > 0 ? item.answers : [item.answer]);
    const right = new Set(
      mixed.map((x, displayIndex) => (correctOriginal.has(x.index) ? displayIndex : -1)).filter((i) => i >= 0),
    );
    return { options: mixed, answers: right };
  }, [item, orderSeed]);
  const answered = chosen !== null;
  const isCorrect = chosen !== null && answers.has(chosen);

  const question = step.wordId
    ? item.question.replace('{w}', wordText(getWord(step.wordId), script))
    : item.question;

  const pick = (index: number) => {
    if (answered) return;
    setChosen(index);
  };

  return (
    <div className="step-view">
      <div className="step-heading">
        <div className="step-kicker">Выберите ответ</div>
        <h2 className="step-title">{question}</h2>
        {item.context ? <p className="step-context">{item.context}</p> : null}
      </div>
      <div className="options">
        {options.map(({ option }, index) => {
          const text = script === 'lat' ? option.lat : option.cyr;
          let cls = 'option-btn';
          if (answered) {
            if (answers.has(index)) cls += ' is-correct';
            else if (index === chosen) cls += ' is-wrong';
            else cls += ' is-dim';
          }
          return (
            <button key={index} type="button" className={cls} onClick={() => pick(index)} disabled={answered}>
              <span className="option-key">{LETTER_LABELS[index] ?? index + 1}</span>
              <span className="option-text">{text}</span>
              {answered && answers.has(index) ? <IconCheck size={20} /> : null}
              {answered && index === chosen && !answers.has(index) ? <IconX size={20} /> : null}
            </button>
          );
        })}
      </div>
      {answered ? (
        <>
          <Feedback ok={isCorrect}>
            {item.explain ? <>{item.explain}</> : null}
          </Feedback>
          <NextButton
            onClick={() =>
              onDone({
                correct: isCorrect,
                answers: step.wordId ? [{ wordId: step.wordId, correct: isCorrect }] : [],
              })
            }
          />
        </>
      ) : null}
    </div>
  );
}

// ── Грамматический тренажёр: пропуск в предложении ──────────────────────

export function GapView({ step, onDone }: { step: GapStep; onDone: Done }) {
  const { state } = useStore();
  const script = state.script;
  const { exercise } = step;
  const [chosen, setChosen] = useState<number | null>(null);
  const [orderSeed] = useState(() => Math.random().toString(36).slice(2));
  const { options, answer } = useMemo(() => {
    const mixed = seededShuffle(
      exercise.options.map((option, index) => ({ option, index })),
      `${step.id}:gap:${orderSeed}`,
    );
    return { options: mixed, answer: mixed.findIndex((x) => x.index === exercise.answer) };
  }, [exercise, step.id, orderSeed]);
  const answered = chosen !== null;
  const isCorrect = chosen === answer;
  const sentence = script === 'lat' ? exercise.sentence.lat : exercise.sentence.cyr;
  const blankIndex = sentence.indexOf('___');
  const before = blankIndex >= 0 ? sentence.slice(0, blankIndex) : sentence;
  const after = blankIndex >= 0 ? sentence.slice(blankIndex + 3) : '';
  const optionText = (index: number) => {
    const option = options[index]?.option;
    if (!option) return '';
    return script === 'lat' ? option.lat : option.cyr;
  };

  return (
    <div className="step-view">
      <div className="step-heading">
        <div className="step-kicker">Грамматический тренажёр</div>
        <h2 className="step-title">{exercise.prompt}</h2>
      </div>
      <div className="card gap-card">
        <div className="gap-sentence" lang={script === 'lat' ? 'crh-Latn' : 'crh-Cyrl'}>
          {before}
          <span
            className={`gap-blank ${answered ? (isCorrect ? 'is-correct' : 'is-wrong') : ''}`}
            aria-label={answered ? `Пропуск: ${optionText(answer)}` : 'Пропуск'}
          >
            {answered ? optionText(answer) : '___'}
          </span>
          {after}
        </div>
        {answered && !isCorrect ? (
          <div className="gap-chosen">
            Ваш ответ: <strong>{optionText(chosen)}</strong>
          </div>
        ) : null}
      </div>
      <div className="options">
        {options.map(({ option }, index) => {
          const text = script === 'lat' ? option.lat : option.cyr;
          let cls = 'option-btn';
          if (answered) {
            if (index === answer) cls += ' is-correct';
            else if (index === chosen) cls += ' is-wrong';
            else cls += ' is-dim';
          }
          return (
            <button key={index} type="button" className={cls} onClick={() => !answered && setChosen(index)} disabled={answered}>
              <span className="option-key">{LETTER_LABELS[index] ?? index + 1}</span>
              <span className="option-text">{text}</span>
              {answered && index === answer ? <IconCheck size={20} /> : null}
              {answered && index === chosen && index !== answer ? <IconX size={20} /> : null}
            </button>
          );
        })}
      </div>
      {answered ? (
        <>
          <Feedback ok={isCorrect}>
            {exercise.explain ? <>{exercise.explain}</> : null}
          </Feedback>
          <NextButton onClick={() => onDone({ correct: isCorrect, answers: [] })} />
        </>
      ) : null}
    </div>
  );
}

// ── Аудирование ─────────────────────────────────────────────────────────

export function ListenView({ step, onDone }: { step: ListenStep; onDone: Done }) {
  const { state, say } = useStore();
  const script = state.script;
  const word = getWord(step.wordId);
  const [chosen, setChosen] = useState<number | null>(null);
  const [playing, setPlaying] = useState(false);
  const [orderSeed] = useState(() => Math.random().toString(36).slice(2));
  const timer = useRef<number | null>(null);
  const { options, answers } = useMemo(() => {
    const mixed = seededShuffle(
      step.options.map((option, index) => ({ option, index })),
      `${step.id}:listen:${orderSeed}`,
    );
    const correctOriginal = new Set(step.answers && step.answers.length > 0 ? step.answers : [step.answer]);
    const right = new Set(
      mixed.map((x, displayIndex) => (correctOriginal.has(x.index) ? displayIndex : -1)).filter((i) => i >= 0),
    );
    return { options: mixed.map((x) => x.option), answers: right };
  }, [step.id, step.options, step.answer, step.answers, orderSeed]);
  const answered = chosen !== null;
  const isCorrect = chosen !== null && answers.has(chosen);

  useEffect(
    () => () => {
      if (timer.current !== null) window.clearTimeout(timer.current);
    },
    [],
  );

  const play = () => {
    say({ lat: word.lat, pron: word.pron });
    setPlaying(true);
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setPlaying(false), 700);
  };

  return (
    <div className="step-view">
      <div className="step-heading step-center">
        <div className="step-kicker">Аудирование</div>
        <h2 className="step-title">Что вы услышали?</h2>
      </div>
      <div className="listen-box">
        <button
          type="button"
          className={`listen-btn ${playing ? 'is-playing' : ''}`}
          onClick={play}
          aria-label="Прослушать слово ещё раз"
        >
          <IconVolume size={40} />
        </button>
        <button type="button" className="btn btn-ghost btn-sm" onClick={play}>
          <IconRefresh size={16} /> Прослушать ещё раз
        </button>
        {!state.sound ? <p className="step-hint">Звук выключен в настройках профиля — можно ответить по памяти.</p> : null}
      </div>
      <div className="options">
        {options.map((option, index) => {
          let cls = 'option-btn';
          if (answered) {
            if (answers.has(index)) cls += ' is-correct';
            else if (index === chosen) cls += ' is-wrong';
            else cls += ' is-dim';
          }
          return (
            <button key={index} type="button" className={cls} onClick={() => !answered && setChosen(index)} disabled={answered}>
              <span className="option-key">{LETTER_LABELS[index] ?? index + 1}</span>
              <span className="option-text">{option}</span>
              {answered && answers.has(index) ? <IconCheck size={20} /> : null}
              {answered && index === chosen && !answers.has(index) ? <IconX size={20} /> : null}
            </button>
          );
        })}
      </div>
      {answered ? (
        <>
          <Feedback ok={isCorrect}>
            <strong>{wordText(word, script)}</strong> [{word.pron}] — {word.ru}
          </Feedback>
          <NextButton
            onClick={() => onDone({ correct: isCorrect, answers: [{ wordId: step.wordId, correct: isCorrect }] })}
          />
        </>
      ) : null}
    </div>
  );
}

// ── Письменный перевод ──────────────────────────────────────────────────

export function TypingView({ step, onDone }: { step: TypingStep; onDone: Done }) {
  const { state } = useStore();
  const script = state.script;
  const word = getWord(step.wordId);
  const [value, setValue] = useState('');
  const [checked, setChecked] = useState<boolean | null>(null);
  const answered = checked !== null;

  const check = () => {
    if (answered || !value.trim()) return;
    setChecked(acceptsRussianTranslation(word, value));
  };

  return (
    <div className="step-view">
      <div className="step-heading step-center">
        <div className="step-kicker">Письменный перевод</div>
        <h2 className="step-title">Напишите перевод по-русски</h2>
      </div>
      <div className="card typing-card">
        <div className="typing-word">{wordText(word, script)}</div>
        <AudioButton text={word.pron} lat={word.lat} size="md" />
        <div className="typing-pron">произносится «{word.pron}»</div>
      </div>
      <form
        className="typing-form"
        onSubmit={(e) => {
          e.preventDefault();
          check();
        }}
      >
        <input
          type="text"
          className="text-input typing-input"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Ваш перевод…"
          aria-label="Перевод по-русски"
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          disabled={answered}
          maxLength={80}
        />
        {!answered ? (
          <div className="typing-actions">
            <button type="submit" className="btn btn-primary btn-block" disabled={!value.trim()}>
              Проверить
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-block"
              onClick={() => setChecked(false)}
            >
              Не помню
            </button>
          </div>
        ) : null}
      </form>
      {answered ? (
        <>
          <Feedback ok={checked === true}>
            <strong>{wordText(word, script)}</strong> [{word.pron}] — {word.ru}
            {word.example ? (
              <>
                <br />
                {script === 'lat' ? word.example.lat : word.example.cyr} — {word.example.ru}
              </>
            ) : null}
          </Feedback>
          <NextButton
            onClick={() =>
              onDone({ correct: checked === true, answers: [{ wordId: step.wordId, correct: checked === true }] })
            }
          />
        </>
      ) : null}
    </div>
  );
}

// ── Сборка слова из букв ────────────────────────────────────────────────

interface LetterTile {
  key: string;
  ch: string;
}

export function SpellView({ step, onDone }: { step: SpellStep; onDone: Done }) {
  const { state } = useStore();
  const script = state.script;
  const word = getWord(step.wordId);
  const target = wordText(word, script);
  const [seed] = useState(() => Math.random().toString(36).slice(2));
  const tiles = useMemo<LetterTile[]>(
    () =>
      seededShuffle(
        Array.from(target).map((ch, i) => ({ key: `l:${i}:${ch}`, ch })),
        `${step.id}:${script}:${seed}`,
      ),
    [target, step.id, script, seed],
  );
  const [chosen, setChosen] = useState<string[]>([]);
  const [checked, setChecked] = useState<boolean | null>(null);
  const answered = checked !== null;

  const used = new Set(chosen);
  const pick = (key: string) => {
    if (answered || used.has(key)) return;
    setChosen((prev) => [...prev, key]);
  };
  const check = () => {
    if (answered || chosen.length !== tiles.length) return;
    const assembled = chosen
      .map((key) => tiles.find((t) => t.key === key)?.ch ?? '')
      .join('');
    setChecked(answersEqual(assembled, target));
  };

  return (
    <div className="step-view">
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
              onClick={() => pick(tile.key)}
              disabled={used.has(tile.key) || answered}
            >
              {tile.ch}
            </button>
          ))}
        </div>
        {word.pron ? <div className="typing-pron">произносится «{word.pron}»</div> : null}
      </div>
      {!answered ? (
        <div className="builder-actions">
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => setChosen((prev) => prev.slice(0, -1))}
            disabled={chosen.length === 0}
          >
            Стереть
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={check}
            disabled={chosen.length !== tiles.length}
          >
            Проверить
          </button>
        </div>
      ) : (
        <>
          <Feedback ok={checked === true}>
            {checked ? (
              <>
                <strong>{target}</strong> — {word.ru}
              </>
            ) : (
              <>
                Правильно: <strong>{target}</strong> [{word.pron}] — {word.ru}
              </>
            )}
          </Feedback>
          <NextButton
            onClick={() =>
              onDone({ correct: checked === true, answers: [{ wordId: step.wordId, correct: checked === true }] })
            }
          />
        </>
      )}
    </div>
  );
}

// ── Письменный перевод фразы ────────────────────────────────────────────

export function TranslateView({ step, onDone }: { step: TranslateStep; onDone: Done }) {
  const { state } = useStore();
  const script = state.script;
  const phrase = step.phrase;
  const target = script === 'lat' ? phrase.lat : phrase.cyr;
  const [value, setValue] = useState('');
  const [checked, setChecked] = useState<boolean | null>(null);
  const answered = checked !== null;

  const check = () => {
    if (answered || !value.trim()) return;
    const ok =
      answersEqual(value, phrase.lat) ||
      answersEqual(value, phrase.cyr) ||
      answersEqual(value, target);
    setChecked(ok);
  };

  return (
    <div className="step-view">
      <div className="step-heading step-center">
        <div className="step-kicker">Письменный перевод фразы</div>
        <h2 className="step-title">Напишите предложение по-крымскотатарски</h2>
      </div>
      <div className="card typing-card">
        <div className="typing-word">{phrase.ru}</div>
        {phrase.pron ? <div className="typing-pron">произносится «{phrase.pron}»</div> : null}
      </div>
      <form
        className="typing-form"
        onSubmit={(e) => {
          e.preventDefault();
          check();
        }}
      >
        <input
          type="text"
          className="text-input typing-input"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Ваш перевод…"
          aria-label="Перевод на крымскотатарский"
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          disabled={answered}
          maxLength={120}
        />
        {!answered ? (
          <div className="typing-actions">
            <button type="submit" className="btn btn-primary btn-block" disabled={!value.trim()}>
              Проверить
            </button>
            <button type="button" className="btn btn-ghost btn-block" onClick={() => setChecked(false)}>
              Не помню
            </button>
          </div>
        ) : null}
      </form>
      {answered ? (
        <>
          <Feedback ok={checked === true}>
            <strong>{target}</strong>
            {phrase.pron ? <span className="builder-pron"> [{phrase.pron}]</span> : null} — {phrase.ru}
          </Feedback>
          <NextButton onClick={() => onDone({ correct: checked === true, answers: [] })} />
        </>
      ) : null}
    </div>
  );
}

// ── Сопоставление пар ───────────────────────────────────────────────────

export function MatchView({ step, onDone }: { step: MatchStep; onDone: Done }) {
  const { state } = useStore();
  const script = state.script;
  const [orderSeed] = useState(() => Math.random().toString(36).slice(2));
  const leftOrder = useMemo(() => seededShuffle(step.wordIds, `${step.id}:left:${orderSeed}`), [step.id, step.wordIds, orderSeed]);
  const rightOrder = useMemo(
    () => seededShuffleApart(step.wordIds, leftOrder, `${step.id}:right:${orderSeed}`),
    [step.id, step.wordIds, leftOrder, orderSeed],
  );
  const [selectedLeft, setSelectedLeft] = useState<string | null>(null);
  const [matched, setMatched] = useState<Record<string, true>>({});
  const [wrongFlash, setWrongFlash] = useState<{ left: string; right: string } | null>(null);
  const [finished, setFinished] = useState(false);
  const mistakesRef = useRef<Record<string, boolean>>({});
  const answersRef = useRef<WordAnswer[]>([]);
  const flashTimer = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (flashTimer.current !== null) window.clearTimeout(flashTimer.current);
    },
    [],
  );

  const matchedCount = Object.keys(matched).length;
  const allDone = matchedCount === step.wordIds.length;

  const tapLeft = (id: string) => {
    if (matched[id] || finished) return;
    setSelectedLeft(id);
    setWrongFlash(null);
  };

  const tapRight = (rightId: string) => {
    if (finished) return;
    if (!selectedLeft) {
      setWrongFlash({ left: '', right: rightId });
      if (flashTimer.current !== null) window.clearTimeout(flashTimer.current);
      flashTimer.current = window.setTimeout(() => setWrongFlash(null), 450);
      return;
    }
    if (matched[rightId]) return;
    if (rightId === selectedLeft) {
      const correctForPair = !mistakesRef.current[rightId];
      answersRef.current = [...answersRef.current, { wordId: rightId, correct: correctForPair }];
      setMatched((prev) => ({ ...prev, [rightId]: true }));
      setSelectedLeft(null);
      setWrongFlash(null);
      if (matchedCount + 1 === step.wordIds.length) setFinished(true);
    } else {
      mistakesRef.current = { ...mistakesRef.current, [selectedLeft]: true };
      setWrongFlash({ left: selectedLeft, right: rightId });
      if (flashTimer.current !== null) window.clearTimeout(flashTimer.current);
      flashTimer.current = window.setTimeout(() => setWrongFlash(null), 550);
    }
  };

  const allCorrect = answersRef.current.length > 0 && answersRef.current.every((a) => a.correct);

  return (
    <div className="step-view">
      <div className="step-heading">
        <div className="step-kicker">Сопоставьте пары</div>
        <h2 className="step-title">Найдите перевод</h2>
      </div>
      <div className="match-grid">
        <div className="match-col">
          {leftOrder.map((id) => {
            const done = !!matched[id];
            const selected = selectedLeft === id;
            const wrong = wrongFlash?.left === id;
            return (
              <button
                key={id}
                type="button"
                className={`match-item match-left ${done ? 'is-matched' : ''} ${selected ? 'is-selected' : ''} ${wrong ? 'is-wrong' : ''}`}
                onClick={() => tapLeft(id)}
                disabled={done}
              >
                <span>{wordText(getWord(id), script)}</span>
                {done ? <IconCheck size={16} /> : null}
              </button>
            );
          })}
        </div>
        <div className="match-col">
          {rightOrder.map((id) => {
            const done = !!matched[id];
            const wrong = wrongFlash?.right === id;
            return (
              <button
                key={id}
                type="button"
                className={`match-item match-right ${done ? 'is-matched' : ''} ${wrong ? 'is-wrong' : ''}`}
                onClick={() => tapRight(id)}
                disabled={done}
              >
                <span>{getWord(id).ru}</span>
                {done ? <IconCheck size={16} /> : null}
              </button>
            );
          })}
        </div>
      </div>
      {allDone ? (
        <>
          <Feedback ok={allCorrect} title={allCorrect ? 'Все пары найдены!' : 'Пары найдены'}>
            {allCorrect ? 'Без единой ошибки — отлично!' : 'Некоторые пары дались не с первой попытки, но вы справились.'}
          </Feedback>
          <NextButton
            onClick={() => {
              setFinished(true);
              onDone({ correct: allCorrect, answers: answersRef.current });
            }}
          />
        </>
      ) : (
        <div className="match-progress">
          Найдено пар: {matchedCount} из {step.wordIds.length}
        </div>
      )}
    </div>
  );
}

// ── Сборка предложения ──────────────────────────────────────────────────

interface Tile {
  key: string;
  token: string;
}

export function BuilderView({ step, onDone }: { step: BuilderStep; onDone: Done }) {
  const { state } = useStore();
  const script = state.script;
  const phrase = step.phrase;
  const phraseText = script === 'lat' ? phrase.lat : phrase.cyr;
  const [attemptSeed] = useState(() => Math.random().toString(36).slice(2));

  const tiles = useMemo<Tile[]>(() => {
    const tokens = tokenizePhrase(phraseText);
    const withKeys: Tile[] = tokens.map((token, i) => ({ key: `p:${i}:${token}`, token }));
    const seen = new Set(tokens.map((t) => t.toLowerCase()));
    // Лишние слова-дистракторы из того же модуля: нужную последовательность
    // приходится выбирать среди большего числа плиток.
    step.distractors.forEach((id, i) => {
      const token = wordText(getWord(id), script);
      const lower = token.toLowerCase();
      if (seen.has(lower)) return;
      seen.add(lower);
      withKeys.push({ key: `d:${i}:${token}`, token });
    });
    // Перемешиваем так, чтобы порядок отличался от исходного (если плиток больше одной).
    const shuffled = seededShuffle(withKeys, `${step.id}:${script}:${attemptSeed}`);
    if (withKeys.length > 1 && shuffled.every((t, i) => t.token === withKeys[i].token)) {
      return [...shuffled.slice(1), shuffled[0]];
    }
    return shuffled;
  }, [phraseText, script, step.id, step.distractors, attemptSeed]);

  const [chosen, setChosen] = useState<Tile[]>([]);
  const [checked, setChecked] = useState<null | boolean>(null);
  const usedKeys = new Set(chosen.map((t) => t.key));

  const choose = (tile: Tile) => {
    if (checked !== null || usedKeys.has(tile.key)) return;
    setChosen((prev) => [...prev, tile]);
  };
  const removeLast = () => {
    if (checked !== null) return;
    setChosen((prev) => prev.slice(0, -1));
  };
  const removeAt = (key: string) => {
    if (checked !== null) return;
    setChosen((prev) => prev.filter((t) => t.key !== key));
  };
  const check = () => {
    if (checked !== null || chosen.length === 0) return;
    setChecked(checkBuiltPhrase(chosen.map((t) => t.token), phraseText));
  };

  return (
    <div className="step-view">
      <div className="step-heading">
        <div className="step-kicker">Соберите предложение</div>
        <h2 className="step-title">{phrase.ru}</h2>
      </div>

      <div className={`builder-answer ${checked === true ? 'is-correct' : ''} ${checked === false ? 'is-wrong' : ''}`} aria-live="polite">
        {chosen.length === 0 ? (
          <span className="builder-placeholder">Здесь появится предложение…</span>
        ) : (
          chosen.map((tile, i) => (
            <button key={tile.key} type="button" className="tile tile-chosen" onClick={() => removeAt(tile.key)} disabled={checked !== null}>
              {tile.token}
              {i === chosen.length - 1 && checked === null ? <span className="tile-cursor" aria-hidden="true" /> : null}
            </button>
          ))
        )}
      </div>

      <p className="step-hint">В наборе есть лишние слова — выберите только те, что нужны для предложения.</p>
      <div className="builder-pool">
        {tiles.map((tile) => (
          <button
            key={tile.key}
            type="button"
            className={`tile ${usedKeys.has(tile.key) ? 'tile-used' : ''}`}
            onClick={() => choose(tile)}
            disabled={usedKeys.has(tile.key) || checked !== null}
          >
            {tile.token}
          </button>
        ))}
      </div>

      {checked === null ? (
        <div className="builder-actions">
          <button type="button" className="btn btn-ghost" onClick={removeLast} disabled={chosen.length === 0}>
            Стереть
          </button>
          <button type="button" className="btn btn-primary" onClick={check} disabled={chosen.length === 0}>
            Проверить
          </button>
        </div>
      ) : (
        <>
          <Feedback ok={checked}>
            {checked ? (
              `${phraseText} — ${phrase.ru}`
            ) : (
              <>
                Правильный вариант: <strong>{phraseText}</strong>
                {phrase.pron ? <span className="builder-pron"> [{phrase.pron}]</span> : null} — {phrase.ru}
              </>
            )}
          </Feedback>
          <NextButton onClick={() => onDone({ correct: checked, answers: [] })} />
        </>
      )}
    </div>
  );
}

// ── Диалог ──────────────────────────────────────────────────────────────

export function DialogueContent({ dialogue }: { dialogue: Dialogue }) {
  const { state, say } = useStore();
  const script: Script = state.script;
  const [playingIndex, setPlayingIndex] = useState<number | null>(null);
  const [showRu, setShowRu] = useState(false);
  const speakers = useMemo(() => Array.from(new Set(dialogue.lines.map((l) => l.speaker))), [dialogue.lines]);

  const playAll = () => {
    if (!state.sound) return;
    let i = 0;
    const step = () => {
      if (i >= dialogue.lines.length) {
        setPlayingIndex(null);
        return;
      }
      const current = i;
      i += 1;
      setPlayingIndex(current);
      const line = dialogue.lines[current];
      say({ lat: line.lat, pron: line.pron ?? line.cyr }, step);
    };
    step();
  };

  return (
    <div className="dialogue">
      <div className="dialogue-top">
        <AudioButton
          text={dialogue.titleCrh}
          lat={dialogue.lines[0]?.lat}
          size="md"
          label="Прослушать диалог"
          onClick={playAll}
        />
        <button type="button" className="btn btn-ghost btn-sm" onClick={playAll}>
          <IconVolume size={16} /> Прослушать весь диалог
        </button>
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={() => setShowRu((v) => !v)}
          aria-pressed={showRu}
        >
          {showRu ? 'Скрыть перевод' : 'Показать перевод'}
        </button>
      </div>
      <ol className="dialogue-lines">
        {dialogue.lines.map((line, i) => {
          const side = speakers.indexOf(line.speaker) % 2 === 0 ? 'left' : 'right';
          return (
            <li key={i} className={`bubble-row bubble-${side} ${playingIndex === i ? 'is-speaking' : ''}`}>
              <div className="bubble">
                <div className="bubble-speaker">{line.speaker}</div>
                <div className="bubble-text">{script === 'lat' ? line.lat : line.cyr}</div>
                {showRu ? <div className="bubble-ru">{line.ru}</div> : null}
              </div>
              <AudioButton text={line.pron ?? line.cyr} lat={line.lat} size="sm" />
            </li>
          );
        })}
      </ol>
    </div>
  );
}

export function DialogueView({ step, onDone }: { step: DialogueStep; onDone: Done }) {
  const dialogue = getDialogue(step.dialogueId);
  return (
    <div className="step-view">
      <div className="step-heading">
        <div className="step-kicker">Диалог · {dialogue.level}</div>
        <h2 className="step-title">
          <span aria-hidden="true">{dialogue.emoji} </span>
          {dialogue.title}
        </h2>
      </div>
      <DialogueContent dialogue={dialogue} />
      {dialogue.note ? <p className="step-hint">{dialogue.note}</p> : null}
      <NextButton onClick={() => onDone()} label="Ответить на вопросы" />
    </div>
  );
}

// ── Чтение ──────────────────────────────────────────────────────────────

export function ReadingContent({ reading }: { reading: Reading }) {
  const { state, say } = useStore();
  const script: Script = state.script;
  const [showRu, setShowRu] = useState(false);
  const [showGlossary, setShowGlossary] = useState(false);
  return (
    <div className="reading">
      <div className="reading-controls">
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => setShowRu((v) => !v)} aria-pressed={showRu}>
          {showRu ? 'Скрыть перевод' : 'Показать перевод'}
        </button>
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={() => setShowGlossary((v) => !v)}
          aria-pressed={showGlossary}
        >
          {showGlossary ? 'Скрыть словарик' : 'Показать словарик'}
        </button>
      </div>
      <div className="reading-paragraphs">
        {reading.paragraphs.map((p, i) => (
          <div key={i} className="reading-paragraph">
            <p className="reading-text" lang={script === 'lat' ? 'crh-Latn' : 'crh-Cyrl'}>
              {script === 'lat' ? p.lat : p.cyr}
            </p>
            {showRu ? <p className="reading-ru">{p.ru}</p> : null}
            <button
              type="button"
              className="reading-listen"
              onClick={() => say({ lat: p.lat, cyr: p.cyr })}
              aria-label={`Прослушать абзац ${i + 1}`}
            >
              <IconVolume size={15} /> Прослушать
            </button>
          </div>
        ))}
      </div>
      {showGlossary ? (
        <div className="glossary">
          <h3 className="glossary-title">Словарик</h3>
          <div className="glossary-grid">
            {reading.glossary.map((g, i) => (
              <div key={i} className="glossary-item">
                <span className="glossary-word">{script === 'lat' ? g.lat : g.cyr}</span>
                <span className="glossary-ru">{g.ru}</span>
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}

export function ReadingView({ step, onDone }: { step: ReadingStep; onDone: Done }) {
  const reading = getReading(step.readingId);
  return (
    <div className="step-view">
      <div className="step-heading">
        <div className="step-kicker">Чтение</div>
        <h2 className="step-title">
          <span aria-hidden="true">{reading.emoji} </span>
          {reading.title}
        </h2>
        <p className="step-hint">{reading.titleRu}</p>
      </div>
      <ReadingContent reading={reading} />
      <NextButton onClick={() => onDone()} label="Ответить на вопросы" />
    </div>
  );
}

// ── Встроенная викторина для экранов диалогов и чтения ──────────────────

export function InlineQuiz({ items, title = 'Проверьте понимание' }: { items: ChoiceItem[]; title?: string }) {
  const { state } = useStore();
  const script = state.script;
  const [chosen, setChosen] = useState<Record<string, number>>({});
  const [orderSeed] = useState(() => Math.random().toString(36).slice(2));
  const prepared = useMemo(
    () =>
      items.map((item) => {
        const mixed = seededShuffle(
          item.options.map((option, index) => ({ option, index })),
          `${item.id}:options:${orderSeed}`,
        );
        const correctOriginal = new Set(item.answers && item.answers.length > 0 ? item.answers : [item.answer]);
        const answers = new Set(
          mixed.map((x, displayIndex) => (correctOriginal.has(x.index) ? displayIndex : -1)).filter((i) => i >= 0),
        );
        return { item, options: mixed, answers };
      }),
    [items, orderSeed],
  );
  return (
    <section className="inline-quiz">
      <h2 className="section-title">{title}</h2>
      {prepared.map(({ item, options, answers }, qi) => {
        const picked = chosen[item.id];
        const answered = picked !== undefined;
        const ok = picked !== undefined && answers.has(picked);
        return (
          <div key={item.id} className="card quiz-card">
            <div className="quiz-question">
              {qi + 1}. {item.question}
            </div>
            {item.context ? <div className="step-context">{item.context}</div> : null}
            <div className="options options-compact">
              {options.map(({ option }, oi) => {
                let cls = 'option-btn';
                if (answered) {
                  if (answers.has(oi)) cls += ' is-correct';
                  else if (oi === picked) cls += ' is-wrong';
                  else cls += ' is-dim';
                }
                return (
                  <button
                    key={oi}
                    type="button"
                    className={cls}
                    disabled={answered}
                    onClick={() => setChosen((prev) => ({ ...prev, [item.id]: oi }))}
                  >
                    <span className="option-key">{LETTER_LABELS[oi] ?? oi + 1}</span>
                    <span className="option-text">{script === 'lat' ? option.lat : option.cyr}</span>
                  </button>
                );
              })}
            </div>
            {answered ? (
              <Feedback ok={ok}>{item.explain ?? ''}</Feedback>
            ) : null}
          </div>
        );
      })}
    </section>
  );
}
