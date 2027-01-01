import { useState } from "react";
import type { ResourceFile } from "../../shared/resourceSchema";
import type { Project } from "../../shared/model";
import type { Run } from "../setup/Setup";
import { flushProject, setProject } from "../projects/projectStore";

export function ResourceUse({
  initial,
  project,
  dirty,
  run,
  onUse,
}: {
  initial: ResourceFile;
  project: Project;
  dirty: boolean;
  run: Run;
  onUse: () => void;
}) {
  const [target, setTarget] = useState("");
  return (
    <div className="resource-use">
      {initial.kind === "character" && (
        <p className="muted">
          Для комикса автоматически выбирается вариант под стиль «
          {project.style.name}». Если его нет — используются общие
          характеристики.
        </p>
      )}
      <h3>Использовать в «{project.story.title}»</h3>
      {initial.kind === "character" && (
        <label>
          Персонаж проекта
          <select value={target} onChange={(e) => setTarget(e.target.value)}>
            <option value="">Добавить нового</option>
            {project.story.characters.map((character) => (
              <option key={character.id} value={character.id}>
                {character.name}
              </option>
            ))}
          </select>
        </label>
      )}
      {initial.kind === "solution" && (
        <label>
          Страница
          <select
            value={target || project.pages[0]?.id || ""}
            onChange={(e) => setTarget(e.target.value)}
          >
            {!project.pages.length && (
              <option value="">Сначала добавьте страницу</option>
            )}
            {project.pages.map((page, index) => (
              <option key={page.id} value={page.id}>
                Страница {index + 1}
                {page.excluded ? " · исключена" : ""}
              </option>
            ))}
          </select>
        </label>
      )}
      <button
        className="primary"
        disabled={
          dirty || (initial.kind === "solution" && !project.pages.length)
        }
        onClick={() =>
          void run(async () => {
            await flushProject();
            const p =
              initial.kind === "style"
                ? await window.comics.selectLibraryStyle(initial.definition.id)
                : initial.kind === "solution"
                  ? await window.comics.selectLibrarySolution(
                      initial.definition.id,
                      target || project.pages[0].id,
                    )
                  : await window.comics.selectLibraryCharacter(
                      initial.definition.id,
                      target || undefined,
                    );
            setProject(p);
            onUse();
          })
        }
      >
        {initial.kind === "style"
          ? "Выбрать стиль для комикса"
          : initial.kind === "solution"
            ? "Применить к странице"
            : "Добавить персонажа в комикс"}
      </button>
      <p className="muted">
        В комиксе сохраняется отдельная копия. Изменения библиотеки не меняют
        готовые страницы.
      </p>
    </div>
  );
}
