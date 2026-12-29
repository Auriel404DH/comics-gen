import { useState } from "react";
import { activeVersion, type Project, type Visual } from "../../shared/model";
import { changeProject } from "../projects/projectStore";
import { updateWorkingScript } from "./pageWorkflow";

export function PageFinalState({
  visual,
  onChange,
}: {
  visual: Visual;
  onChange: (value: string) => void;
}) {
  const current = activeVersion(visual);
  if (!current) return null;
  return (
    <label>
      Фактическое состояние в конце страницы — English
      <textarea
        value={current.finalState ?? ""}
        placeholder="Who is where, gaze, held objects, unfinished action, emotion…"
        onChange={(e) => onChange(e.target.value)}
      />
      <small>
        Описывайте выбранную версию изображения. Продолжение получит это
        состояние и предыдущую утверждённую страницу.
      </small>
    </label>
  );
}

export function WorkingScript({ p }: { p: Project }) {
  const [draft, setDraft] = useState<string>();
  if (!p.script) return null;
  return (
    <details>
      <summary>Обновить рабочий сценарий</summary>
      <p>
        После правок изображения согласуйте действия, реплики и sfx с соседними
        страницами. Можно перераспределять события и менять число кадров.
        Сохраняйте ID страниц с историей. Изменённые страницы потребуют
        повторного утверждения; изображения и промпты сохранятся.
      </p>
      <label>
        Рабочий сценарий JSON
        <textarea
          className="prompt-text mono"
          value={draft ?? JSON.stringify(p.script, null, 2)}
          onChange={(e) => setDraft(e.target.value)}
        />
      </label>
      <button
        disabled={draft === undefined}
        onClick={() => {
          const ok = changeProject((q) =>
            updateWorkingScript(q, JSON.parse(draft!)),
          );
          if (ok) setDraft(undefined);
        }}
      >
        Сохранить рабочий сценарий
      </button>
      <button
        disabled={draft === undefined}
        onClick={() => setDraft(undefined)}
      >
        Отменить изменения сценария
      </button>
    </details>
  );
}
