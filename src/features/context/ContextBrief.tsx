import type { Project } from "../../shared/model";
import { contextBriefSchema } from "../../shared/contextBrief";
import { changeProject } from "../projects/projectStore";

const fields = [
  ["agreements", "Договорённости из чата"],
  ["wishes", "Общие пожелания"],
  ["preserve", "Что обязательно сохранить"],
  ["avoid", "Чего избегать"],
  ["questions", "Открытые вопросы"],
] as const;
export function ContextBrief({ project }: { project: Project }) {
  const brief = project.contextBrief ?? contextBriefSchema.parse({});
  return (
    <details>
      <summary>Пожелания и договорённости комикса</summary>
      {fields.map(([key, title]) => (
        <label key={key}>
          {title}
          <textarea
            value={brief[key]}
            maxLength={key === "agreements" ? 30000 : 16000}
            onChange={(event) =>
              changeProject((p) => {
                p.contextBrief ??= contextBriefSchema.parse({});
                p.contextBrief[key] = event.target.value;
                return p;
              })
            }
          />
        </label>
      ))}
    </details>
  );
}
