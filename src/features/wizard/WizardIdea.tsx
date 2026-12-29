import type { Project } from "../../shared/model";
import { changeProject } from "../projects/projectStore";
import { updateStory } from "../script/storyCommands";
export function WizardIdea({ project }: { project: Project }) {
  const update = (
    key: "idea" | "title" | "setting" | "details",
    value: string,
  ) => changeProject((p) => updateStory(p, { [key]: value }));
  return (
    <div className="wizard-form">
      <p className="wizard-lead">
        Расскажите, что должно произойти. Нескольких предложений достаточно —
        детали можно добавить позже.
      </p>
      <label htmlFor="wizard-idea">О чём комикс? · English</label>
      <textarea
        id="wizard-idea"
        className="wizard-idea"
        placeholder="Two friends meet after closing time…"
        value={project.story.idea}
        onChange={(event) => update("idea", event.target.value)}
      />
      <details className="wizard-extra">
        <summary>Название и дополнительные детали</summary>
        {(
          [
            ["title", "Название"],
            ["setting", "Мир и место действия"],
            ["details", "Важные пожелания"],
          ] as const
        ).map(([key, title]) => (
          <label key={key}>
            {title} · English
            {key === "title" ? (
              <input
                value={project.story[key]}
                onChange={(event) => update(key, event.target.value)}
              />
            ) : (
              <textarea
                value={project.story[key]}
                onChange={(event) => update(key, event.target.value)}
              />
            )}
          </label>
        ))}
      </details>
      <p className="muted">
        Уже есть сценарий .comic.json? Его можно импортировать сразу.
      </p>
    </div>
  );
}
