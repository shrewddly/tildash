import type { CSSProperties } from 'react';
import { IconChevronRight, IconStar } from '../components/Icons';
import { ScreenHeader } from '../components/ui';
import { navigate, type GameId } from '../lib/router';
import { useStore } from '../lib/store';

interface GameMeta {
  id: GameId;
  title: string;
  emoji: string;
  color: string;
  description: string;
  bestLabel: (best: number | undefined) => string | null;
}

const GAMES: GameMeta[] = [
  {
    id: 'flashcards',
    title: 'Карточки',
    emoji: '🃏',
    color: '#F2545B',
    description: 'Переворачивайте карточки и честно отвечайте себе: «Помню» или «Не помню». Каждое знакомое слово приносит XP и укрепляет память.',
    bestLabel: (best) => (best ? `лучший результат: ${best} из 10` : null),
  },
  {
    id: 'pairs',
    title: 'Паралар',
    emoji: '🧩',
    color: '#1FA9A0',
    description: 'Все карточки открыты: выбирайте слово и его перевод. Четыре раунда по четыре пары — чем меньше ошибок, тем больше XP.',
    bestLabel: (best) => (best ? `лучший результат: ${best} из 16 пар` : null),
  },
  {
    id: 'quiz',
    title: 'Викторина',
    emoji: '🧠',
    color: '#E0A100',
    description: 'Десять вопросов на перевод, обратный перевод, письменность и понимание на слух. За верный ответ — 2 XP и бонус за серию.',
    bestLabel: (best) => (best ? `лучший результат: ${best} из 10` : null),
  },
  {
    id: 'starfall',
    title: 'Жылдыз',
    emoji: '💫',
    color: '#6C4CE0',
    description: 'Шестьдесят секунд, три жизни и звёздный дождь: звёзды со словами падают в случайных местах и постепенно ускоряются. Найдите звезду с переводом слова из подсказки!',
    bestLabel: (best) => (best ? `лучший результат: ${best} ${best === 1 ? 'звезда' : best >= 2 && best <= 4 ? 'звезды' : 'звёзд'}` : null),
  },
];

export function GamesHub() {
  const { state } = useStore();

  return (
    <div className="screen">
      <ScreenHeader title="Игры" subtitle="Повторяйте слова играючи — каждая партия приносит XP" />
      <div className="game-grid">
        {GAMES.map((game) => {
          const best = state.gameBest[game.id];
          const bestText = game.bestLabel(best);
          return (
            <button
              key={game.id}
              type="button"
              className="game-card"
              style={{ '--accent': game.color } as CSSProperties}
              onClick={() => navigate(`/game/${game.id}`)}
            >
              <span className="game-emoji" aria-hidden="true">
                {game.emoji}
              </span>
              <span className="game-card-body">
                <span className="game-card-title">{game.title}</span>
                <span className="game-card-desc">{game.description}</span>
                {bestText ? (
                  <span className="game-card-best">
                    <IconStar size={14} /> {bestText}
                  </span>
                ) : (
                  <span className="game-card-best game-card-best-new">Ещё не играли</span>
                )}
              </span>
              <span className="game-card-arrow" aria-hidden="true">
                <IconChevronRight size={20} />
              </span>
            </button>
          );
        })}
      </div>
      <p className="screen-footnote">
        Игры используют те же слова, что и уроки: ответы в них обновляют систему интервального повторения.
      </p>
    </div>
  );
}
