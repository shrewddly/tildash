import { useEffect } from 'react';
import { GRAMMAR, GRAMMAR_MAP } from '../data';
import { AudioButton, Pill, ScreenHeader } from '../components/ui';
import { IconCheck, IconChevronRight } from '../components/Icons';
import { navigate } from '../lib/router';
import { useStore } from '../lib/store';

export function GrammarDetailScreen({ grammarId }: { grammarId: string }) {
  const { state, markGrammarRead } = useStore();
  const script = state.script;
  const topic = GRAMMAR_MAP[grammarId];

  useEffect(() => {
    if (topic) markGrammarRead(topic.id);
  }, [topic, markGrammarRead]);

  if (!topic) {
    return (
      <div className="screen">
        <ScreenHeader title="Тема не найдена" backTo="/grammar" />
      </div>
    );
  }

  const index = GRAMMAR.findIndex((t) => t.id === topic.id);
  const prev = index > 0 ? GRAMMAR[index - 1] : null;
  const next = index >= 0 && index < GRAMMAR.length - 1 ? GRAMMAR[index + 1] : null;
  const isRead = !!state.grammarRead[topic.id];

  return (
    <div className="screen">
      <ScreenHeader title={topic.title} subtitle={topic.titleCrh} backTo="/grammar" emoji="📘" />

      <div className="card grammar-summary">
        <p>{topic.summary}</p>
        {isRead ? (
          <Pill tone="green">
            <IconCheck size={13} /> Тема изучена
          </Pill>
        ) : null}
      </div>

      <div className="grammar-sections">
        {topic.sections.map((section, si) => (
          <section key={si} className="card grammar-section">
            {section.heading ? <h2 className="grammar-heading">{section.heading}</h2> : null}
            <p className="grammar-text">{section.text}</p>

            {section.table ? (
              <div className="table-scroll">
                <table className="data-table">
                  <thead>
                    <tr>
                      {section.table.head.map((h, hi) => (
                        <th key={hi}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {section.table.rows.map((row, ri) => (
                      <tr key={ri}>
                        {row.map((cell, ci) => (
                          <td key={ci}>{cell}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : null}

            {section.examples && section.examples.length > 0 ? (
              <ul className="example-list">
                {section.examples.map((ex, ei) => (
                  <li key={ei} className="example-row">
                    <div className="example-text">
                      <span className="ex-crh">{script === 'lat' ? ex.lat : ex.cyr}</span>
                      <span className="ex-ru">{ex.ru}</span>
                    </div>
                    <AudioButton text={ex.pron ?? ex.cyr} lat={ex.lat} size="sm" />
                  </li>
                ))}
              </ul>
            ) : null}
          </section>
        ))}
      </div>

      <div className="grammar-foot">
        <p className="screen-footnote">
          Примеры озвучены крымскотатарским голосом (заранее записанные фрагменты). Если запись недоступна, включается
          запасной синтезатор браузера по русской транскрипции.
        </p>
        <div className="pager">
          {prev ? (
            <button type="button" className="btn btn-ghost pager-btn" onClick={() => navigate(`/grammar/${prev.id}`)}>
              ← {prev.title}
            </button>
          ) : (
            <span />
          )}
          {next ? (
            <button type="button" className="btn btn-ghost pager-btn" onClick={() => navigate(`/grammar/${next.id}`)}>
              {next.title} <IconChevronRight size={16} />
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
