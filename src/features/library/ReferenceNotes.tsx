import type { Style } from "../../shared/model";
type Note = NonNullable<Style["referenceNotes"]>[string];
export const defaultReferenceNote: Note = {
  role: "general",
  take: "",
  ignore: "",
  status: "additional",
};
export function ReferenceNotes({
  value = defaultReferenceNote,
  onChange,
  readOnly,
}: {
  value?: Note;
  onChange: (value: Note) => void;
  readOnly: boolean;
}) {
  return (
    <fieldset disabled={readOnly} className="reference-notes">
      <legend>Как использовать референс</legend>
      <label>
        Роль
        <select
          value={value.role}
          onChange={(e) =>
            onChange({ ...value, role: e.target.value as Note["role"] })
          }
        >
          <option value="general">Общий образец</option>
          <option value="faces">Лица и эмоции</option>
          <option value="linework">Линия и штриховка</option>
          <option value="color">Цвет</option>
          <option value="composition">Композиция</option>
          <option value="lettering">Текст и эффекты</option>
        </select>
      </label>
      <label>
        Статус
        <select
          value={value.status}
          onChange={(e) =>
            onChange({ ...value, status: e.target.value as Note["status"] })
          }
        >
          <option value="primary">Основной</option>
          <option value="additional">Дополнительный</option>
          <option value="archived">Архивный — не использовать</option>
        </select>
      </label>
      <label>
        Что брать
        <textarea
          value={value.take}
          onChange={(e) => onChange({ ...value, take: e.target.value })}
        />
      </label>
      <label>
        Что игнорировать
        <textarea
          value={value.ignore}
          onChange={(e) => onChange({ ...value, ignore: e.target.value })}
        />
      </label>
    </fieldset>
  );
}
