import { getDialogue, MODULE_MAP } from '../data';
import { DialogueContent, InlineQuiz } from '../components/stepViews';
import { Pill, ScreenHeader } from '../components/ui';
import { navigate } from '../lib/router';

export function DialogueDetailScreen({ dialogueId }: { dialogueId: string }) {
  let dialogue;
  try {
    dialogue = getDialogue(dialogueId);
  } catch {
    return (
      <div className="screen">
        <ScreenHeader title="Диалог не найден" backTo="/dialogues" />
      </div>
    );
  }
  const mod = MODULE_MAP[dialogue.moduleId];

  return (
    <div className="screen">
      <ScreenHeader
        title={dialogue.title}
        subtitle={`${dialogue.titleCrh} · ${mod.titleRu}`}
        backTo="/dialogues"
        emoji={dialogue.emoji}
      />

      <div className="detail-chips">
        <Pill tone="coral">Диалог</Pill>
        <Pill tone="lavender">{dialogue.level}</Pill>
        <Pill tone="neutral">{dialogue.lines.length} реплик</Pill>
      </div>

      <DialogueContent dialogue={dialogue} />

      {dialogue.note ? (
        <div className="tip-box">
          <strong>На заметку.</strong> {dialogue.note}
        </div>
      ) : null}

      {dialogue.quiz.length > 0 ? <InlineQuiz items={dialogue.quiz} title="Проверьте понимание" /> : null}

      <div className="detail-actions">
        <button type="button" className="btn btn-primary btn-block" onClick={() => navigate(`/module/${mod.id}`)}>
          Перейти к модулю «{mod.titleRu}»
        </button>
        <button type="button" className="btn btn-ghost btn-block" onClick={() => navigate('/dialogues')}>
          Все диалоги
        </button>
      </div>
    </div>
  );
}
