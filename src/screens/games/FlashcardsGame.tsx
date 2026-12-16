import { useRef, useState } from 'react';
import { WORDS, wordText, type Word } from '../../data';
import { AudioButton, ProgressBar } from '../../components/ui';
import type { ResultSummary, WordAnswer } from '../../lib/progress';
import { sample } from '../../lib/random';
import { navigate } from '../../lib/router';
import { useStore } from '../../lib/store';
import { GameIntro, GameResultView, GameTopBar } from './GameResult';

type Phase = 'intro' | 'play' | 'done';
const CARDS_PER_GAME = 10;
const REVERSE_KEY = 'tildash.games.flashcards.reverse';

function loadReversePref(): boolean {
  try {
    return localStorage.getItem(REVERSE_KEY) === '1';
  } catch {
    return false;
  }
}

function saveReversePref(value: boolean): void {
  try {
    localStorage.setItem(REVERSE_KEY, value ? '1' : '0');
  } catch {
    // ignore
  }
}

export function FlashcardsGame() {
  const { state, finishGame } = useStore();
  const script = state.script;
  const [phase, setPhase] = useState<Phase>('intro');
  const [cards, setCards] = useState<Word[]>([]);
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [known, setKnown] = useState(0);
  const [reverse, setReverse] = useState<boolean>(() => loadReversePref());
  const [summary, setSummary] = useState<ResultSummary | null>(null);
  const answersRef = useRef<WordAnswer[]>([]);
  const knownRef = useRef(0);

  const start = () => {
    setCards(sample(WORDS, CARDS_PER_GAME));
    setIndex(0);
    setFlipped(false);
    setKnown(0);
    knownRef.current = 0;
    answersRef.current = [];
    setSummary(null);
    setPhase('play');
  };

  const toggleReverse = (value: boolean) => {
    setReverse(value);
    saveReversePref(value);
  };

  const answer = (knew: boolean) => {
    const word = cards[index];
    if (!word) return;
    answersRef.current = [...answersRef.current, { wordId: word.id, correct: knew }];
    if (knew) {
      knownRef.current += 1;
      setKnown(knownRef.current);
    }
    if (index + 1 < cards.length) {
      setIndex(index + 1);
      setFlipped(false);
      return;
    }
    const res = finishGame({
      gameId: 'flashcards',
      xp: knownRef.current,
      score: knownRef.current,
      answers: answersRef.current,
    });
    setSummary(res);
    setPhase('done');
  };

  if (phase === 'intro') {
    const best = state.gameBest.flashcards;
    return (
      <GameIntro
        emoji="🃏"
        title="Карточки"
        subtitle="Классические флеш-карточки: вспомните перевод и честно оцените себя."
        rules={[
          'В колоде 10 случайных слов из всего курса.',
          'Нажмите на карточку, чтобы увидеть ответ, затем выберите «Помню» или «Не помню».',
          'За каждое слово, которое вы помните, — 1 XP. Ответы обновляют интервальное повторение.',
        ]}
        best={best ? `${best} из ${CARDS_PER_GAME} слов` : undefined}
        onStart={start}
      >
        <label className="toggle-row">
          <span className="toggle-text">
            <strong>Обратные карточки</strong>
            <small>Сначала показывать русский перевод, а вспоминать крымскотатарское слово</small>
          </span>
          <input
            type="checkbox"
            className="switch"
            checked={reverse}
            onChange={(e) => toggleReverse(e.target.checked)}
            aria-label="Обратные карточки"
          />
        </label>
      </GameIntro>
    );
  }

  if (phase === 'done') {
    const xp = summary?.xpGained ?? known;
    return (
      <GameResultView
        emoji="🃏"
        title="Колода пройдена!"
        stats={[
          { label: 'помню слов', value: `${known} из ${cards.length}` },
          { label: 'новых XP', value: `${xp}` },
        ]}
        xpGained={xp}
        unlocked={summary?.unlocked ?? []}
        onReplay={start}
      />
    );
  }

  const word = cards[index];
  if (!word) return null;

  return (
    <div className="game-screen">
      <GameTopBar title="Карточки" onExit={() => navigate('/games')} />
      <div className="game-progress-row">
        <span>
          Карточка {index + 1} из {cards.length}
        </span>
        <span>Помню: {known}</span>
      </div>
      <ProgressBar value={index / cards.length} color="var(--coral)" label="Прогресс игры" />

      <div
        className={`game-flashcard ${flipped ? 'is-flipped' : ''}`}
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
        {!flipped ? (
          <>
            {reverse ? (
              <div className="game-flashcard-ru">{word.ru}</div>
            ) : (
              <>
                <div className="game-flashcard-emoji" aria-hidden="true">
                  {word.emoji ?? '🔹'}
                </div>
                <div className="game-flashcard-word">{wordText(word, script)}</div>
                <AudioButton text={word.pron} size="md" />
              </>
            )}
            <div className="game-flashcard-hint">Нажмите, чтобы перевернуть</div>
          </>
        ) : (
          <>
            <div className="game-flashcard-small">{reverse ? 'Слово' : 'Перевод'}</div>
            {reverse ? (
              <>
                <div className="game-flashcard-word">{wordText(word, script)}</div>
                <div className="game-flashcard-alt">{script === 'lat' ? word.cyr : word.lat}</div>
                <div className="game-flashcard-pron">[{word.pron}]</div>
                <AudioButton text={word.pron} size="md" />
              </>
            ) : (
              <div className="game-flashcard-ru">{word.ru}</div>
            )}
            {word.example ? (
              <div className="game-flashcard-example">
                <span>{script === 'lat' ? word.example.lat : word.example.cyr}</span>
                <span>{word.example.ru}</span>
              </div>
            ) : null}
          </>
        )}
      </div>

      {flipped ? (
        <div className="flashcard-actions">
          <button type="button" className="btn btn-soft-danger" onClick={() => answer(false)}>
            Не помню
          </button>
          <button type="button" className="btn btn-teal" onClick={() => answer(true)}>
            Помню
          </button>
        </div>
      ) : (
        <button type="button" className="btn btn-primary btn-block" onClick={() => setFlipped(true)}>
          Перевернуть
        </button>
      )}
    </div>
  );
}
