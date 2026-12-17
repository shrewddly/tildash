import { LEGAL_DOCS, LEGAL_DOC_IDS, type LegalDoc } from '../data';
import { ScreenHeader } from '../components/ui';
import { navigate } from '../lib/router';

export function LegalDocumentContent({ doc }: { doc: LegalDoc }) {
  return (
    <article className="legal-doc">
      <p className="legal-meta">
        Редакция {doc.version} · обновлено {doc.updated}
      </p>
      <p className="legal-intro">{doc.intro}</p>
      {doc.sections.map((section) => (
        <section key={section.heading} className="legal-section">
          <h2>{section.heading}</h2>
          {section.paragraphs.map((paragraph, i) => (
            <p key={i}>{paragraph}</p>
          ))}
          {section.bullets ? (
            <ul>
              {section.bullets.map((bullet, i) => (
                <li key={i}>{bullet}</li>
              ))}
            </ul>
          ) : null}
        </section>
      ))}
    </article>
  );
}

export function LegalScreen({ docId }: { docId: keyof typeof LEGAL_DOCS }) {
  const doc = LEGAL_DOCS[docId];
  const others = LEGAL_DOC_IDS.filter((id) => id !== docId);
  return (
    <div className="screen">
      <ScreenHeader
        title={doc.title}
        subtitle={`Редакция ${doc.version} · ${doc.updated}`}
        backTo="/profile"
      />
      <div className="card legal-card">
        <LegalDocumentContent doc={doc} />
      </div>
      <div className="legal-switch">
        <h2 className="settings-title">Другие документы</h2>
        <div className="settings-links">
          {others.map((id) => (
            <button
              key={id}
              type="button"
              className="btn btn-ghost btn-block"
              onClick={() => navigate(`/legal/${id}`)}
            >
              {LEGAL_DOCS[id].linkTitle}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
