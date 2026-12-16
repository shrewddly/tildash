import { useCallback, useEffect, useRef, useState } from 'react';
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
const LANES = 5;
const SPAWN_MS = 950;
const SPARK_COLORS = ['#FFC857', '#FFB84D', '#FFD97A', '#FFA94D', '#FFE08A'];

interface FallingStar {
  key: string;
  wordId: string;
  lane: number;
  duration: number;
}

const STAR_POINTS = '50,3 63,33 96,36 71,58 79,92 50,74 21,92 29,58 4,36 37,33';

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
  const laneFreeAtRef = useRef<number[]>(Array.from({ length: LANES }, () => 0));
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
    const now = Date.now();
    const freeLanes = Array.from({ length: LANES }, (_, l) => l).filter((l) => now >= laneFreeAtRef.current[l]);
    if (freeLanes.length === 0) return;
    const lane = pickOne(freeLanes);
    const curTarget = targetRef.current;
    const spawnIdx = spawnCountRef.current;
    spawnCountRef.current += 1;

    // Целевое слово появляется, только когда его ещё нет на поле.
    // Дистракторы сыплются чаще, поэтому нужную звезду приходится выискивать.
    const wantTarget = !targetSpawnedRef.current && (spawnIdx % 2 === 0 || freeLanes.length === 1);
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

    const progress = (GAME_TIME - timeRef.current) / GAME_TIME;
    const duration = Number((5.6 - 2.6 * Math.max(0, Math.min(1, progress))).toFixed(2));
    const key = `${spawnIdx}:${word.id}`;
    laneFreeAtRef.current[lane] = now + duration * 1000 + 150;
    setStars((prev) => [...prev, { key, wordId: word.id, lane, duration }]);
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
    const lanes = shuffle(Array.from({ length: LANES }, (_, l) => l));
    const targetLane = lanes[0];
    const d1Lane = lanes[1];
    const d2Lane = lanes[2];
    const seed: FallingStar[] = [
      { key: 'seed:0', wordId: d1.id, lane: d1Lane, duration: 6.4 },
      { key: 'seed:1', wordId: first.id, lane: targetLane, duration: 6.8 },
      { key: 'seed:2', wordId: d2.id, lane: d2Lane, duration: 7.2 },
    ];
    const now = Date.now();
    const freeAt = Array.from({ length: LANES }, () => now);
    freeAt[d1Lane] = now + 6400;
    freeAt[targetLane] = now + 6800;
    freeAt[d2Lane] = now + 7200;
    laneFreeAtRef.current = freeAt;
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
    laneFreeAtRef.current[item.lane] = 0;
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
    laneFreeAtRef.current[item.lane] = 0;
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
          'Полос пять, звёзды сыплются часто, а нужная звезда может появиться в любой полосе — и не сразу.',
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
              style={{
                left: `${((item.lane + 0.5) / LANES) * 100}%`,
                width: `calc(${100 / LANES}% - 6px)`,
                animationDuration: `${item.duration}s`,
              }}
              onClick={() => tapStar(item)}
              onAnimationEnd={() => onFall(item)}
              aria-label={wordText(word, script)}
            >
              <svg viewBox="0 0 100 100" className="star-shape" aria-hidden="true">
                <polygon points={STAR_POINTS} fill={SPARK_COLORS[item.lane % SPARK_COLORS.length]} stroke="#E0A100" strokeWidth="3" strokeLinejoin="round" />
              </svg>
              <span className="star-word">{wordText(word, script)}</span>
            </button>
          );
        })}
      </div>

      <p className="star-hint">
        Ищите среди пяти дорожек звезду с переводом слова из подсказки. Неверное слово или упавшая нужная звезда отнимают жизнь.
      </p>
    </div>
  );
}
