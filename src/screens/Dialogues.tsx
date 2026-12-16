import { DIALOGUES, MODULE_MAP } from '../data';
import { IconChevronRight } from '../components/Icons';
import { ScreenHeader } from '../components/ui';
import { navigate } from '../lib/router';

export function DialoguesScreen() {
  return (
    <div className="screen">
      <ScreenHeader
        title="Диалоги"
        subtitle={`${DIALOGUES.length} живых сцен для разговоров · перевод, озвучивание и вопросы`}
        backTo="/path"
      />

      <ol className="link-cards">
        {DIALOGUES.map((d) => {
          const mod = MODULE_MAP[d.moduleId];
          return (
            <li key={d.id}>
              <button type="button" className="link-card dialogue-link" onClick={() => navigate(`/dialogues/${d.id}`)}>
                <span className="link-emoji link-emoji-big" aria-hidden="true">
                  {d.emoji}
                </span>
                <span className="link-text">
                  <span className="link-title">{d.title}</span>
                  <span className="link-crh">{d.titleCrh}</span>
                  <span className="link-sub">
                    {mod.titleRu} · {d.lines.length} реплик · {d.level}
                  </span>
                </span>
                <IconChevronRight size={18} />
              </button>
            </li>
          );
        })}
      </ol>

      <p className="screen-footnote">
        Диалоги также встречаются в уроках «Диалог и чтение». Там после знакомства с текстом нужно ответить на вопросы.
      </p>
    </div>
  );
}
