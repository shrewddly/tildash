import { useEffect, useRef, useState } from 'react';
import { WORDS, wordText, type Word } from '../../data';
import type { Script } from '../../data/types';
import { ProgressBar } from '../../components/ui';
import type { ResultSummary, WordAnswer } from '../../lib/progress';
import { shuffle } from '../../lib/random';
import { navigate } from '../../lib/router';
import { useStore } from '../../lib/store';
import { GameIntro, GameResultView, GameTopBar } from './GameResult';

type Phase = 'intro' | 'play' | 'done';
const ROUNDS = 4;
const PAIRS_PER_ROUND = 4;
const WRONG_DELAY = 550;

interface PairCard {
  key: string;
  pairId: string;
  side: 'crh' | 'ru';
  label: string;
}

/** Уникальные по переводу слова для колоды. */
function uniqueWords(count: number): Word[] {
  const seen = new Set<string>();
  const out: Word[] = [];
  for (const w of shuffle(WORDS)) {
    if (seen.has(w.ru)) continue;
    seen.add(w.ru);
    out.push(w);
    if (out.length >= count) break;
  }
  return out;
}

function makeCards(words: Word[], script: Script): PairCard[] {
  const cards: PairCard[] = [];
  for (const w of words) {
    cards.push({ key: `${w.id}:crh`, pairId: w.id, side: 'crh', label: wordText(w, script) });
    cards.push({ key: `${w.id}:ru`, pairId: w.id, side: 'ru', label: w.ru });
  }
  // Слова и переводы перемешиваются вместе: все карточки видны сразу.
  return shuffle(cards);
}

export function PairsGame() {
  const { state, finishGame } = useStore();
  const script = state.script;
  const [phase, setPhase] = useState<Phase>('intro');
  const [deck, setDeck] = useState<Word[]>([]);
  const [round, setRound] = useState(0);
  const [cards, setCards] = useState<PairCard[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [wrong, setWrong] = useState<string[]>([]);
  const [matched, setMatched] = useState<string[]>([]);
  const [resolving, setResolving] = useState(false);
  const [roundDone, setRoundDone] = useState(false);
  const [totalMistakes, setTotalMistakes] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [summary, setSummary] = useState<ResultSummary | null>(null);

  const mistakesRef = useRef(0);
  const roundMistakesRef = useRef(0);
  const cleanRoundsRef = useRef(0);
  const startedAtRef = useRef(0);
  const pairErrorRef = useRef<Record<string, boolean>>({});
  const answersRef = useRef<WordAnswer[]>([]);
  const pairsFoundRef = useRef(0);
  const timerRef = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    },
    [],
  );

  useEffect(() => {
    if (phase !== 'play') return;
    const clock = window.setInterval(() => {
      setElapsed(Math.floor((Date.now() - startedAtRef.current) / 1000));
    }, 1000);
    return () => window.clearInterval(clock);
  }, [phase]);

  const start = () => {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    const newDeck = uniqueWords(ROUNDS * PAIRS_PER_ROUND);
    setDeck(newDeck);
    setRound(0);
    setCards(makeCards(newDeck.slice(0, PAIRS_PER_ROUND), script));
    setSelected([]);
    setWrong([]);
    setMatched([]);
    setResolving(false);
    setRoundDone(false);
    setTotalMistakes(0);
    setElapsed(0);
    setSummary(null);
    mistakesRef.current = 0;
    roundMistakesRef.current = 0;
    cleanRoundsRef.current = 0;
    startedAtRef.current = Date.now();
    pairErrorRef.current = {};
    answersRef.current = [];
    pairsFoundRef.current = 0;
    setPhase('play');
  };

  const finish = () => {
    const pairs = pairsFoundRef.current;
    const roundsDone = Math.ceil(pairs / PAIRS_PER_ROUND);
    const xp = Math.max(1, roundsDone * 2 + cleanRoundsRef.current - mistakesRef.current);
    const res = finishGame({ gameId: 'pairs', xp, score: pairs, answers: answersRef.current });
    setSummary(res);
    setPhase('done');
  };

  const nextRound = () => {
    const next = round + 1;
    if (next >= ROUNDS) {
      finish();
      return;
    }
    roundMistakesRef.current = 0;
    setRound(next);
    setCards(makeCards(deck.slice(next * PAIRS_PER_ROUND, (next + 1) * PAIRS_PER_ROUND), script));
    setSelected([]);
    setWrong([]);
    setMatched([]);
    setResolving(false);
    setRoundDone(false);
  };

  const tap = (card: PairCard) => {
    if (resolving || roundDone || matched.includes(card.pairId) || wrong.includes(card.key)) return;
    if (selected.length === 0) {
      setSelected([card.key]);
      return;
    }
    if (selected[0] === card.key) {
      setSelected([]);
      return;
    }
    const first = cards.find((c) => c.key === selected[0]);
    if (!first) {
      setSelected([card.key]);
      return;
    }
    if (first.pairId === card.pairId) {
      const pairId = card.pairId;
      answersRef.current = [
        ...answersRef.current,
        { wordId: pairId, correct: !pairErrorRef.current[pairId] },
      ];
      pairsFoundRef.current += 1;
      setMatched((prev) => [...prev, pairId]);
      setSelected([]);
      setWrong([]);
      if (pairsFoundRef.current % PAIRS_PER_ROUND === 0) {
        if (roundMistakesRef.current === 0) cleanRoundsRef.current += 1;
        setRoundDone(true);
      }
      return;
    }
    pairErrorRef.current = { ...pairErrorRef.current, [first.pairId]: true, [card.pairId]: true };
    mistakesRef.current += 1;
    roundMistakesRef.current += 1;
    setTotalMistakes(mistakesRef.current);
    setResolving(true);
    setWrong([first.key, card.key]);
    setSelected([]);
    timerRef.current = window.setTimeout(() => {
      setWrong([]);
      setResolving(false);
    }, WRONG_DELAY);
  };

  if (phase === 'intro') {
    const best = state.gameBest.pairs;
    return (
      <GameIntro
        emoji="🧩"
        title="Паралар"
        subtitle="«Паралар» значит «пары». Все карточки открыты — находите слово и его перевод."
        rules={[
          'Четыре раунда, в каждом — 4 пары карточек (8 открытых карточек), порядок каждый раз перемешивается заново.',
          'Нажмите на слово, затем на его перевод: если пара верная, она засчитывается и становится неактивной.',
          'За раунд дают 2 XP, раунд без единой ошибки приносит ещё +1 XP, а каждая ошибка отнимает 1 XP.',
          'Ответы обновляют повторение слов. Время партии показывается в результатах.',
        ]}
        best={best ? `${best} из ${ROUNDS * PAIRS_PER_ROUND} пар` : undefined}
        onStart={start}
      />
    );
  }

  if (phase === 'done') {
    const xp = summary?.xpGained ?? 0;
    const time = `${Math.floor(elapsed / 60)}:${String(elapsed % 60).padStart(2, '0')}`;
    return (
      <GameResultView
        emoji="🧩"
        title="Все пары найдены!"
        stats={[
          { label: 'найдено пар', value: `${pairsFoundRef.current} из ${ROUNDS * PAIRS_PER_ROUND}` },
          { label: 'ошибок', value: `${totalMistakes}` },
          { label: 'время', value: time },
          { label: 'новых XP', value: `${xp}` },
        ]}
        xpGained={xp}
        unlocked={summary?.unlocked ?? []}
        onReplay={start}
      />
    );
  }

  return (
    <div className="game-screen">
      <GameTopBar title="Паралар" onExit={() => navigate('/games')} />
      <div className="game-progress-row">
        <span>
          Раунд {round + 1} из {ROUNDS}
        </span>
        <span>Ошибок: {totalMistakes}</span>
      </div>
      <ProgressBar
        value={pairsFoundRef.current / (ROUNDS * PAIRS_PER_ROUND)}
        color="var(--teal)"
        label="Прогресс игры"
      />
      <p className="pairs-hint">Выберите слово и его перевод</p>

      <div className="pairs-grid">
        {cards.map((card) => {
          const isMatched = matched.includes(card.pairId);
          const isSelected = selected.includes(card.key);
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

      {roundDone ? (
        <div className="round-done">
          <div className="feedback feedback-ok" role="status">
            <div className="feedback-title">Раунд {round + 1} пройден!</div>
          </div>
          <button type="button" className="btn btn-primary btn-block" onClick={nextRound}>
            {round + 1 >= ROUNDS ? 'Показать результат' : 'Следующий раунд'}
          </button>
        </div>
      ) : (
        <p className="pairs-footnote">
          Найдено пар в этом раунде: {matched.length} из {PAIRS_PER_ROUND}
        </p>
      )}
    </div>
  );
}
