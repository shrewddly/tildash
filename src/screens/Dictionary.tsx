import { useEffect, useMemo, useState } from 'react';
import {
  MODULE_MAP,
  MODULES,
  WORDS,
  wordText,
  type ModuleId,
  type Word,
} from '../data';
import { IconRepeat, IconSearch, IconX } from '../components/Icons';
import { AudioButton, Modal, Pill, ScreenHeader } from '../components/ui';
import { formatDayMonth, todayKey } from '../lib/dates';
import { daysUntilDue, srsStatus } from '../lib/srs';
import { useStore } from '../lib/store';

type Filter = ModuleId | 'all';

function moduleFromHash(): Filter {
  const hash = window.location.hash;
  const qi = hash.indexOf('?');
  if (qi < 0) return 'all';
  const params = new URLSearchParams(hash.slice(qi + 1));
  const m = params.get('module');
  return m && m in MODULE_MAP ? (m as ModuleId) : 'all';
}

function normalize(text: string): string {
  return text.toLowerCase().replace(/ё/g, 'е').replace(/\s+/g, ' ').trim();
}

const STATUS_TONE = {
  new: 'lavender',
  learning: 'yellow',
  due: 'coral',
  learned: 'green',
} as const;

export function DictionaryScreen() {
  const { state } = useStore();
  const script = state.script;
  const today = todayKey();
  const [query, setQuery] = useState('');
  const [moduleFilter, setModuleFilter] = useState<Filter>(() => moduleFromHash());
  const [selected, setSelected] = useState<Word | null>(null);

  useEffect(() => {
    const onHash = () => setModuleFilter(moduleFromHash());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const filtered = useMemo(() => {
    const q = normalize(query);
    return WORDS.filter((w) => {
      if (moduleFilter !== 'all' && w.moduleId !== moduleFilter) return false;
      if (!q) return true;
      return (
        normalize(w.lat).includes(q) ||
        normalize(w.cyr).includes(q) ||
        normalize(w.ru).includes(q) ||
        normalize(w.pron).includes(q)
      );
    });
  }, [query, moduleFilter]);

  const dueCount = useMemo(
    () => Object.values(state.srs).filter((c) => c.seen > 0 && c.due <= today).length,
    [state.srs, today],
  );

  const selectedCard = selected ? state.srs[selected.id] : undefined;

  return (
    <div className="screen">
      <ScreenHeader
        title="Словарь"
        subtitle={`${WORDS.length} слов курса · поиск по латинице, кириллице, русскому и произношению`}
      />

      <div className="dict-controls">
        <div className="search-box">
          <IconSearch size={19} />
          <input
            type="search"
            className="search-input"
            placeholder="Найти слово: selam, селям, привет…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Поиск по словарю"
            autoComplete="off"
            spellCheck={false}
          />
          {query ? (
            <button type="button" className="search-clear" onClick={() => setQuery('')} aria-label="Очистить поиск">
              <IconX size={16} />
            </button>
          ) : null}
        </div>

        <div className="chip-row" role="tablist" aria-label="Фильтр по модулям">
          <button
            type="button"
            role="tab"
            aria-selected={moduleFilter === 'all'}
            className={`filter-chip ${moduleFilter === 'all' ? 'selected' : ''}`}
            onClick={() => setModuleFilter('all')}
          >
            Все
          </button>
          {MODULES.map((m) => (
            <button
              key={m.id}
              type="button"
              role="tab"
              aria-selected={moduleFilter === m.id}
              className={`filter-chip ${moduleFilter === m.id ? 'selected' : ''}`}
              onClick={() => setModuleFilter(m.id)}
            >
              <span aria-hidden="true">{m.emoji}</span> {m.titleRu}
            </button>
          ))}
        </div>
      </div>

      <div className="dict-meta">
        <span>
          Найдено: <strong>{filtered.length}</strong>
        </span>
        {dueCount > 0 ? (
          <span className="dict-due">
            <IconRepeat size={14} /> Пора повторить: {dueCount}
          </span>
        ) : null}
      </div>

      {filtered.length === 0 ? (
        <div className="empty-state empty-state-soft">
          <div className="empty-emoji" aria-hidden="true">
            🔍
          </div>
          <h2>Ничего не нашлось</h2>
          <p>Попробуйте изменить запрос или выбрать другой модуль.</p>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => {
              setQuery('');
              setModuleFilter('all');
            }}
          >
            Сбросить фильтры
          </button>
        </div>
      ) : (
        <ul className="dict-list">
          {filtered.map((word) => {
            const status = srsStatus(state.srs[word.id], today);
            return (
              <li key={word.id}>
                <button type="button" className="dict-row" onClick={() => setSelected(word)}>
                  <span className="word-emoji" aria-hidden="true">
                    {word.emoji ?? '🔹'}
                  </span>
                  <span className="dict-row-main">
                    <span className="dict-row-crh">{wordText(word, script)}</span>
                    <span className="dict-row-sub">
                      {script === 'lat' ? word.cyr : word.lat} · {word.ru}
                    </span>
                  </span>
                  <span className={`srs-dot srs-dot-${status.tone}`} title={status.label} aria-label={status.label} />
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <Modal
        open={selected !== null}
        onClose={() => setSelected(null)}
        title={selected ? MODULE_MAP[selected.moduleId].titleRu : undefined}
        variant="sheet"
      >
        {selected ? (
          <div className="word-sheet">
            <div className="word-sheet-top">
              <span className="word-sheet-emoji" aria-hidden="true">
                {selected.emoji ?? '🔹'}
              </span>
              <div className="word-sheet-titles">
                <div className="word-sheet-crh">{wordText(selected, script)}</div>
                <div className="word-sheet-alt">{script === 'lat' ? selected.cyr : selected.lat}</div>
                <div className="word-sheet-ru">{selected.ru}</div>
              </div>
              <AudioButton text={selected.pron} lat={selected.lat} size="lg" />
            </div>

            <div className="word-sheet-pron">
              Произношение: <strong>{selected.pron}</strong>
            </div>

            <div className="word-sheet-chips">
              <Pill tone={STATUS_TONE[srsStatus(selectedCard, today).tone]}>{srsStatus(selectedCard, today).label}</Pill>
              <Pill tone="neutral">{MODULE_MAP[selected.moduleId].emoji} {MODULE_MAP[selected.moduleId].titleCyr}</Pill>
            </div>

            {selected.example ? (
              <div className="word-sheet-block">
                <div className="word-sheet-label">Пример</div>
                <div className="word-sheet-example">
                  <div>
                    <div className="ex-crh">{script === 'lat' ? selected.example.lat : selected.example.cyr}</div>
                    <div className="ex-ru">{selected.example.ru}</div>
                  </div>
                  <AudioButton text={selected.example.cyr} lat={selected.example.lat} size="sm" />
                </div>
              </div>
            ) : null}

            {selected.note ? (
              <div className="tip-box">
                <strong>Заметка.</strong> {selected.note}
              </div>
            ) : null}

            <div className="word-sheet-block">
              <div className="word-sheet-label">Повторение</div>
              {selectedCard && selectedCard.seen > 0 ? (
                <div className="srs-panel">
                  <div className="srs-boxes" aria-hidden="true">
                    {Array.from({ length: 6 }, (_, i) => (
                      <span key={i} className={`srs-box ${selectedCard.box > i ? 'filled' : ''}`} />
                    ))}
                  </div>
                  <div className="srs-text">
                    Уровень запоминания: {selectedCard.box} из 6. Правильных ответов: {selectedCard.correct}, ошибок:{' '}
                    {selectedCard.wrong}.
                    {selectedCard.due <= today
                      ? ' Слово пора повторить сегодня.'
                      : ` Следующее повторение — ${formatDayMonth(selectedCard.due)} (через ${daysUntilDue(selectedCard, today)} дн.).`}
                  </div>
                </div>
              ) : (
                <p className="word-sheet-muted">
                  Слово ещё не встречалось в заданиях. Оно появится в тренировках после прохождения урока или игры.
                </p>
              )}
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
