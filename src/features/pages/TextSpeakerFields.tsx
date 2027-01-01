import type { Project } from "../../shared/model";
import type { TextLayer } from "../../shared/pageLettering";

export function TextSpeakerFields({
  project,
  layer,
  onChange,
  onAccent,
}: {
  project: Project;
  layer: TextLayer;
  onChange: (patch: Partial<TextLayer>) => void;
  onAccent: (id: string, color: string) => void;
}) {
  const speaker = project.story.characters.find(
    (character) => character.id === layer.speakerId,
  );
  const accent = speaker?.accentColor ?? "#ecd6a7";
  return (
    <>
      <label>
        Говорящий / повествователь
        <select
          aria-label="Говорящий / повествователь"
          value={layer.speakerId ?? ""}
          onChange={(event) =>
            onChange({ speakerId: event.target.value || undefined })
          }
        >
          <option value="">
            {layer.kind === "caption"
              ? "Безличный автор"
              : "Без указания персонажа"}
          </option>
          {layer.speakerId && !speaker && (
            <option value={layer.speakerId}>
              Персонаж отсутствует в текущем составе
            </option>
          )}
          {project.story.characters.map((character) => (
            <option key={character.id} value={character.id}>
              {character.name}
            </option>
          ))}
        </select>
      </label>
      {speaker && (
        <label>
          Акцент персонажа
          <input
            type="color"
            value={accent}
            onChange={(event) => onAccent(speaker.id, event.target.value)}
          />
        </label>
      )}
      {speaker && layer.kind === "caption" && (
        <button onClick={() => onChange({ background: accent })}>
          Применить акцент к плашке
        </button>
      )}
      <label>
        Надпись размещается
        <select
          aria-label="Надпись размещается"
          value={layer.rendering ?? "overlay"}
          onChange={(event) =>
            onChange({
              rendering: event.target.value as TextLayer["rendering"],
            })
          }
        >
          <option value="overlay">Отдельным слоем редактора</option>
          <option value="embedded">В рисунке, при генерации</option>
        </select>
      </label>
      {layer.rendering === "embedded" && (
        <p className="notice">
          Редактор не рисует эту надпись повторно. Подготовьте новый запрос,
          если её ещё нет на изображении.
        </p>
      )}
      {layer.sourceTextId && (
        <p className="small muted">
          Перенесено из сценария. Повторный перенос сохранит ручные правки.
        </p>
      )}
    </>
  );
}
