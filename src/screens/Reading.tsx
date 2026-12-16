import { MODULE_MAP, READINGS } from '../data';
import { IconChevronRight } from '../components/Icons';
import { ScreenHeader } from '../components/ui';
import { navigate } from '../lib/router';

export function ReadingScreen() {
  return (
    <div className="screen">
      <ScreenHeader
        title="Чтение"
        subtitle={`${READINGS.length} коротких текстов с переводом, словариком и вопросами`}
        backTo="/path"
      />

      <ol className="link-cards">
        {READINGS.map((r) => {
          const mod = MODULE_MAP[r.moduleId];
          return (
            <li key={r.id}>
              <button type="button" className="link-card dialogue-link" onClick={() => navigate(`/reading/${r.id}`)}>
                <span className="link-emoji link-emoji-big" aria-hidden="true">
                  {r.emoji}
                </span>
                <span className="link-text">
                  <span className="link-title">{r.titleRu}</span>
                  <span className="link-crh">{r.title}</span>
                  <span className="link-sub">
                    {mod.titleRu} · {r.paragraphs.length} абзацев · {r.glossary.length} слов в словарике
                  </span>
                </span>
                <IconChevronRight size={18} />
              </button>
            </li>
          );
        })}
      </ol>

      <p className="screen-footnote">
        Совет: сначала прочитайте текст вслух, затем откройте перевод и проверьте себя по вопросам.
      </p>
    </div>
  );
}
