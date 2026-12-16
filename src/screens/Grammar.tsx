import { GRAMMAR, MODULES } from '../data';
import { IconCheck, IconChevronRight } from '../components/Icons';
import { ScreenHeader } from '../components/ui';
import { navigate } from '../lib/router';
import { useStore } from '../lib/store';

export function GrammarScreen() {
  const { state } = useStore();
  const readCount = GRAMMAR.filter((t) => state.grammarRead[t.id]).length;

  return (
    <div className="screen">
      <ScreenHeader
        title="Грамматика"
        subtitle={`${GRAMMAR.length} тем с объяснениями по-русски · прочитано ${readCount} из ${GRAMMAR.length}`}
        backTo="/path"
      />

      <div className="card grammar-intro">
        <p>
          Грамматика крымскотатарского языка стройна и логична: слова меняются по чётким правилам, а гармония гласных
          помогает произносить их легко. Открывайте темы в любом порядке — каждая объясняет самое главное без лишних
          терминов.
        </p>
      </div>

      <ol className="link-cards">
        {GRAMMAR.map((topic, index) => {
          const isRead = !!state.grammarRead[topic.id];
          const modules = MODULES.filter((m) => m.grammarIds.includes(topic.id));
          return (
            <li key={topic.id}>
              <button
                type="button"
                className={`link-card grammar-link ${isRead ? 'is-read' : ''}`}
                onClick={() => navigate(`/grammar/${topic.id}`)}
              >
                <span className="grammar-num">{isRead ? <IconCheck size={18} /> : index + 1}</span>
                <span className="link-text">
                  <span className="link-title">{topic.title}</span>
                  <span className="link-crh">{topic.titleCrh}</span>
                  <span className="link-sub">{topic.summary}</span>
                  {modules.length > 0 ? (
                    <span className="grammar-modules">
                      {modules.map((m) => (
                        <span key={m.id} className="mini-tag">
                          {m.emoji} {m.titleRu}
                        </span>
                      ))}
                    </span>
                  ) : null}
                </span>
                <IconChevronRight size={18} />
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
