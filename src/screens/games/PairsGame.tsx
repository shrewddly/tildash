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
const RESOLVE_DELAY = 700;

interface PairCard {
  key: string;
  pairId: string;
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
    cards.push({ key: `${w.id}:crh`, pairId: w.id, label: wordText(w, script) });
    cards.push({ key: `${w.id}:ru`, pairId: w.id, label: w.ru });
  }
  return shuffle(cards);
}

export function PairsGame() {
  const { state, finishGame } = useStore();
  const script = state.script;
  const [phase, setPhase] = useState<Phase>('intro');
  const [deck, setDeck] = useState<Word[]>([]);
  const [round, setRound] = useState(0);
  const [cards, setCards] = useState<PairCard[]>([]);
  const [flipped, setFlipped] = useState<string[]>([]);
  const [matched, setMatched] = useState<string[]>([]);
  const [resolving, setResolving] = useState(false);
  const [roundDone, setRoundDone] = useState(false);
  const [totalMistakes, setTotalMistakes] = useState(0);
  const [summary, setSummary] = useState<ResultSummary | null>(null);

  const mistakesRef = useRef(0);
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

  const start = () => {
    const newDeck = uniqueWords(ROUNDS * PAIRS_PER_ROUND);
    setDeck(newDeck);
    setRound(0);
    setCards(makeCards(newDeck.slice(0, PAIRS_PER_ROUND), script));
    setFlipped([]);
    setMatched([]);
    setResolving(false);
    setRoundDone(false);
    setTotalMistakes(0);
    setSummary(null);
    mistakesRef.current = 0;
    pairErrorRef.current = {};
    answersRef.current = [];
    pairsFoundRef.current = 0;
    setPhase('play');
  };

  const finish = () => {
    const pairs = pairsFoundRef.current;
    const roundsDone = Math.ceil(pairs / PAIRS_PER_ROUND);
    const xp = Math.max(1, roundsDone * 2 - mistakesRef.current);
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
    setRound(next);
    setCards(makeCards(deck.slice(next * PAIRS_PER_ROUND, (next + 1) * PAIRS_PER_ROUND), script));
    setFlipped([]);
    setMatched([]);
    setResolving(false);
    setRoundDone(false);
  };

  const tap = (card: PairCard) => {
    if (resolving || roundDone || matched.includes(card.pairId) || flipped.includes(card.key)) return;
    const next = [...flipped, card.key];
    if (next.length < 2) {
      setFlipped(next);
      return;
    }
    setFlipped(next);
    setResolving(true);
    const first = cards.find((c) => c.key === next[0]);
    const second = cards.find((c) => c.key === next[1]);
    if (!first || !second) {
      setFlipped([]);
      setResolving(false);
      return;
    }
    const isPair = first.pairId === second.pairId;
    timerRef.current = window.setTimeout(() => {
      if (isPair) {
        const pairId = first.pairId;
        answersRef.current = [
          ...answersRef.current,
          { wordId: pairId, correct: !pairErrorRef.current[pairId] },
        ];
        pairsFoundRef.current += 1;
        setMatched((prev) => [...prev, pairId]);
        setFlipped([]);
        setResolving(false);
        if (pairsFoundRef.current % PAIRS_PER_ROUND === 0) setRoundDone(true);
      } else {
        pairErrorRef.current = { ...pairErrorRef.current, [first.pairId]: true, [second.pairId]: true };
        mistakesRef.current += 1;
        setTotalMistakes(mistakesRef.current);
        setFlipped([]);
        setResolving(false);
      }
    }, RESOLVE_DELAY);
  };

  if (phase === 'intro') {
    const best = state.gameBest.pairs;
    return (
      <GameIntro
        emoji="🧩"
        title="Паралар"
        subtitle="«Паралар» значит «пары». Переворачивайте карточки и находите слово с переводом."
        rules={[
          'Четыре раунда, в каждом — 4 пары карточек (8 карточек рубашкой вверх).',
          'Нажимайте на карточки: если слово и перевод совпали, пара остаётся открытой.',
          'За раунд дают 2 XP, каждая ошибка отнимает 1 XP. Ответы обновляют повторение слов.',
        ]}
        best={best ? `${best} из ${ROUNDS * PAIRS_PER_ROUND} пар` : undefined}
        onStart={start}
      />
    );
  }

  if (phase === 'done') {
    const xp = summary?.xpGained ?? 0;
    return (
      <GameResultView
        emoji="🧩"
        title="Все пары найдены!"
        stats={[
          { label: 'найдено пар', value: `${pairsFoundRef.current} из ${ROUNDS * PAIRS_PER_ROUND}` },
          { label: 'ошибок', value: `${totalMistakes}` },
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
      <p className="pairs-hint">Найдите пары «слово — перевод»</p>

      <div className="pairs-grid">
        {cards.map((card) => {
          const isMatched = matched.includes(card.pairId);
          const isOpen = flipped.includes(card.key) || isMatched;
          return (
            <button
              key={card.key}
              type="button"
              className={`pair-card ${isOpen ? 'is-open' : ''} ${isMatched ? 'is-matched' : ''}`}
              onClick={() => tap(card)}
              disabled={isMatched}
              aria-label={isOpen ? card.label : 'Закрытая карточка'}
            >
              <span className="pair-card-label">{isOpen ? card.label : '?'}</span>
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
        <p className="pairs-footnote">Найдено пар в этом раунде: {matched.length} из {PAIRS_PER_ROUND}</p>
      )}
    </div>
  );
}
