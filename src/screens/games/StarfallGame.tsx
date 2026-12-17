import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { WORDS, getWord, wordText, type Word } from '../../data';
import { IconClock, IconHeart, IconStar } from '../../components/Icons';
import type { ResultSummary, WordAnswer } from '../../lib/progress';
import { pickOne, shuffle } from '../../lib/random';
import { navigate } from '../../lib/router';
import { useStore } from '../../lib/store';
import { GameIntro, GameResultView, GameTopBar } from './GameResult';

type Phase = 'intro' | 'play' | 'done';

const GAME_TIME = 60;
const MAX_HEARTS = 3;
const SPAWN_MS = 980;
const MAX_FALLING = 8;
const FALL_START = 7.0;
const FALL_END = 4.0;
const X_MIN = 15;
const X_MAX = 85;
const X_GAP = 13;
const MAX_DRIFT = 16;
const SPARK_COLORS = ['#FFC857', '#FFB84D', '#FFD97A', '#FFA94D', '#FFE08A'];

interface FallingStar {
  key: string;
  wordId: string;
  /** Горизонтальная позиция центра звезды в процентах ширины поля. */
  x: number;
  /** Боковое смещение к моменту приземления, px. */
  drift: number;
  duration: number;
  color: string;
}

const STAR_POINTS = '50,3 63,33 96,36 71,58 79,92 50,74 21,92 29,58 4,36 37,33';

function randomDrift(): number {
  return Math.round((Math.random() * 2 - 1) * MAX_DRIFT);
}

/** Случайная точка по ширине поля, по возможности подальше от уже летящих звёзд. */
function pickStarX(existing: readonly FallingStar[]): number {
  let candidate = X_MIN + Math.random() * (X_MAX - X_MIN);
  for (let attempt = 0; attempt < 10; attempt++) {
    candidate = X_MIN + Math.random() * (X_MAX - X_MIN);
    if (existing.every((s) => Math.abs(s.x - candidate) >= X_GAP)) break;
  }
  return Math.round(candidate * 10) / 10;
}

function randomColor(): string {
  return pickOne(SPARK_COLORS);
}

export function StarfallGame() {
  const { state, finishGame } = useStore();
  const script = state.script;
  const [phase, setPhase] = useState<Phase>('intro');
  const [score, setScore] = useState(0);
  const [hearts, setHearts] = useState(MAX_HEARTS);
  const [timeLeft, setTimeLeft] = useState(GAME_TIME);
  const [target, setTarget] = useState<Word>(() => WORDS[0]);
  const [items, setItems] = useState<FallingStar[]>([]);
  const [flash, setFlash] = useState<'ok' | 'bad' | null>(null);
  const [summary, setSummary] = useState<ResultSummary | null>(null);

  const scoreRef = useRef(0);
  const heartsRef = useRef(MAX_HEARTS);
  const timeRef = useRef(GAME_TIME);
  const targetRef = useRef<Word>(WORDS[0]);
  const itemsRef = useRef<FallingStar[]>([]);
  const answersRef = useRef<WordAnswer[]>([]);
  const endedRef = useRef(false);
  const spawnCountRef = useRef(0);
  const targetSpawnedRef = useRef(false);
  const flashTimerRef = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (flashTimerRef.current !== null) window.clearTimeout(flashTimerRef.current);
    },
    [],
  );

  const setStars = useCallback((updater: (prev: FallingStar[]) => FallingStar[]) => {
    setItems((prev) => {
      const next = updater(prev);
      itemsRef.current = next;
      return next;
    });
  }, []);

  const flashFeedback = useCallback((kind: 'ok' | 'bad') => {
    setFlash(kind);
    if (flashTimerRef.current !== null) window.clearTimeout(flashTimerRef.current);
    flashTimerRef.current = window.setTimeout(() => setFlash(null), 450);
  }, []);

  const chooseTarget = useCallback(() => {
    const current = targetRef.current;
    const candidates = WORDS.filter((w) => w.id !== current.id && w.ru !== current.ru);
    const next = pickOne(candidates);
    targetRef.current = next;
    targetSpawnedRef.current = false;
    setTarget(next);
  }, []);

  const endGame = useCallback(() => {
    if (endedRef.current) return;
    endedRef.current = true;
    if (flashTimerRef.current !== null) window.clearTimeout(flashTimerRef.current);
    const finalScore = scoreRef.current;
    const xp = Math.min(finalScore * 2, 30);
    const res = finishGame({
      gameId: 'starfall',
      xp,
      score: finalScore,
      answers: answersRef.current,
    });
    setSummary(res);
    itemsRef.current = [];
    setItems([]);
    setPhase('done');
  }, [finishGame]);

  const loseHeart = useCallback(() => {
    if (endedRef.current) return;
    heartsRef.current = Math.max(0, heartsRef.current - 1);
    setHearts(heartsRef.current);
    if (heartsRef.current <= 0) endGame();
  }, [endGame]);

  const spawnStar = useCallback(() => {
    if (endedRef.current) return;
    if (itemsRef.current.length >= MAX_FALLING) return;
    const curTarget = targetRef.current;
    const spawnIdx = spawnCountRef.current;

    // Целевое слово появляется, только когда его ещё нет на поле.
    // Дистракторы сыплются чаще, поэтому нужную звезду приходится выискивать.
    const wantTarget = !targetSpawnedRef.current && (spawnIdx % 2 === 0 || itemsRef.current.length <= 1);
    let word: Word;
    if (wantTarget) {
      word = curTarget;
      targetSpawnedRef.current = true;
    } else {
      const fallingIds = new Set(itemsRef.current.map((i) => i.wordId));
      let candidates = WORDS.filter((w) => w.id !== curTarget.id && w.ru !== curTarget.ru && !fallingIds.has(w.id));
      if (candidates.length === 0) candidates = WORDS.filter((w) => w.id !== curTarget.id);
      word = pickOne(candidates);
    }
    spawnCountRef.current += 1;

    const progress = (GAME_TIME - timeRef.current) / GAME_TIME;
    const duration = Number((FALL_START - (FALL_START - FALL_END) * Math.max(0, Math.min(1, progress))).toFixed(2));
    const key = `${spawnIdx}:${word.id}`;
    const star: FallingStar = {
      key,
      wordId: word.id,
      x: pickStarX(itemsRef.current),
      drift: randomDrift(),
      duration,
      color: randomColor(),
    };
    setStars((prev) => [...prev, star]);
  }, [setStars]);

  useEffect(() => {
    if (phase !== 'play') return;
    const spawnTimer = window.setInterval(spawnStar, SPAWN_MS);
    const clock = window.setInterval(() => {
      timeRef.current -= 1;
      setTimeLeft(Math.max(0, timeRef.current));
      if (timeRef.current <= 0) endGame();
    }, 1000);
    return () => {
      window.clearInterval(spawnTimer);
      window.clearInterval(clock);
    };
  }, [phase, spawnStar, endGame]);

  const start = () => {
    endedRef.current = false;
    scoreRef.current = 0;
    heartsRef.current = MAX_HEARTS;
    timeRef.current = GAME_TIME;
    answersRef.current = [];
    spawnCountRef.current = 3;
    targetSpawnedRef.current = true;

    const first = pickOne(WORDS);
    targetRef.current = first;
    setTarget(first);

    const distractors = shuffle(WORDS.filter((w) => w.id !== first.id && w.ru !== first.ru));
    const d1 = distractors[0];
    const d2 = distractors[1];
    // Три стартовые звезды разнесены по ширине, но стоят не в ровный ряд.
    const spots = shuffle([22, 50, 78]).map((x) => Math.round((x + (Math.random() * 10 - 5)) * 10) / 10);
    const seed: FallingStar[] = [
      { key: 'seed:0', wordId: d1.id, x: spots[0], drift: randomDrift(), duration: 7.6, color: SPARK_COLORS[0] },
      { key: 'seed:1', wordId: first.id, x: spots[1], drift: randomDrift(), duration: 8.0, color: SPARK_COLORS[1] },
      { key: 'seed:2', wordId: d2.id, x: spots[2], drift: randomDrift(), duration: 8.4, color: SPARK_COLORS[2] },
    ];
    itemsRef.current = seed;
    setItems(seed);
    setScore(0);
    setHearts(MAX_HEARTS);
    setTimeLeft(GAME_TIME);
    setFlash(null);
    setSummary(null);
    setPhase('play');
  };

  const tapStar = (item: FallingStar) => {
    if (endedRef.current) return;
    setStars((prev) => prev.filter((s) => s.key !== item.key));
    if (item.wordId === targetRef.current.id) {
      scoreRef.current += 1;
      setScore(scoreRef.current);
      answersRef.current = [...answersRef.current, { wordId: item.wordId, correct: true }];
      flashFeedback('ok');
      chooseTarget();
    } else {
      answersRef.current = [...answersRef.current, { wordId: item.wordId, correct: false }];
      flashFeedback('bad');
      loseHeart();
    }
  };

  const onFall = (item: FallingStar) => {
    if (endedRef.current) return;
    setStars((prev) => prev.filter((s) => s.key !== item.key));
    if (item.wordId === targetRef.current.id) {
      flashFeedback('bad');
      loseHeart();
      if (heartsRef.current > 0) chooseTarget();
    }
  };

  if (phase === 'intro') {
    const best = state.gameBest.starfall;
    return (
      <GameIntro
        emoji="💫"
        title="Жылдыз"
        subtitle="«Жылдыз» значит «звезда». Ловите звёзды со словами, пока они не упали!"
        rules={[
          'Вверху появляется слово по-русски. Нажимайте на падающие звёзды с его переводом.',
          'Звёзды падают в хаотичном порядке — в любой точке неба, а не по ровным дорожкам, и постепенно ускоряются.',
          'Верное попадание — плюс звезда. Неверное слово или упавшая нужная звезда отнимают одну из трёх жизней.',
          'Игра длится 60 секунд. Каждая собранная звезда — 2 XP (не больше 30 XP за партию).',
        ]}
        best={best ? `${best} звёзд` : undefined}
        onStart={start}
      />
    );
  }

  if (phase === 'done') {
    const xp = summary?.xpGained ?? Math.min(score * 2, 30);
    const title = score >= 14 ? 'Звёздный шторм!' : score >= 7 ? 'Отличный улов!' : score >= 1 ? 'Первые звёзды!' : 'Звёзды разлетелись';
    return (
      <GameResultView
        emoji="💫"
        title={title}
        stats={[
          { label: 'собрано звёзд', value: `${score}` },
          { label: 'жизней осталось', value: `${hearts} из ${MAX_HEARTS}` },
          { label: 'новых XP', value: `${xp}` },
        ]}
        xpGained={xp}
        unlocked={summary?.unlocked ?? []}
        onReplay={start}
      />
    );
  }

  return (
    <div className="game-screen starfall-screen">
      <GameTopBar title="Жылдыз" onExit={() => navigate('/games')} />

      <div className="star-hud">
        <span className="hud-chip hud-hearts" aria-label={`Жизни: ${hearts} из ${MAX_HEARTS}`}>
          {Array.from({ length: MAX_HEARTS }, (_, i) => (
            <IconHeart key={i} size={18} filled={i < hearts} className={i < hearts ? 'heart-on' : 'heart-off'} />
          ))}
        </span>
        <span className="hud-chip">
          <IconClock size={16} /> {timeLeft} с
        </span>
        <span className="hud-chip hud-score">
          <IconStar size={15} /> {score}
        </span>
      </div>

      <div className={`star-target ${flash === 'ok' ? 'is-ok' : flash === 'bad' ? 'is-bad' : ''}`}>
        <span className="star-target-label">Найди слово:</span>
        <strong className="star-target-word">{target.ru}</strong>
      </div>

      <div className="starfield" aria-label="Игровое поле">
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
                  '--drift': `${item.drift}px`,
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

      <p className="star-hint">
        Звёзды падают в хаотичном порядке. Ищите среди них звезду с переводом слова из подсказки: неверное слово или упавшая нужная звезда отнимают жизнь.
      </p>
    </div>
  );
}
