import { getReading, MODULE_MAP } from '../data';
import { InlineQuiz, ReadingContent } from '../components/stepViews';
import { Pill, ScreenHeader } from '../components/ui';
import { navigate } from '../lib/router';

export function ReadingDetailScreen({ readingId }: { readingId: string }) {
  let reading;
  try {
    reading = getReading(readingId);
  } catch {
    return (
      <div className="screen">
        <ScreenHeader title="Текст не найден" backTo="/reading" />
      </div>
    );
  }
  const mod = MODULE_MAP[reading.moduleId];

  return (
    <div className="screen">
      <ScreenHeader
        title={reading.titleRu}
        subtitle={`${reading.title} · ${mod.titleRu}`}
        backTo="/reading"
        emoji={reading.emoji}
      />

      <div className="detail-chips">
        <Pill tone="teal">Чтение</Pill>
        <Pill tone="neutral">{reading.paragraphs.length} абзацев</Pill>
        <Pill tone="lavender">{reading.glossary.length} слов в словарике</Pill>
      </div>

      <ReadingContent reading={reading} />

      {reading.questions.length > 0 ? <InlineQuiz items={reading.questions} title="Вопросы по тексту" /> : null}

      <div className="detail-actions">
        <button type="button" className="btn btn-primary btn-block" onClick={() => navigate(`/module/${mod.id}`)}>
          Перейти к модулю «{mod.titleRu}»
        </button>
        <button type="button" className="btn btn-ghost btn-block" onClick={() => navigate('/reading')}>
          Все тексты
        </button>
      </div>
    </div>
  );
}
