import { useEffect, useState } from "react";
import type { Project } from "../../shared/model";
import type { LibraryItem, ResourceFile } from "../../shared/resourceSchema";
import {
  projectResourceTargets,
  projectResource,
  resourceFieldValue,
  type ResourceTarget,
  type ResourceComparison,
} from "../../shared/libraryResources";
import { flushProject, setProject, showError } from "../projects/projectStore";
import type { Run } from "../setup/Setup";

const names = {
  style: "Стиль",
  character: "Персонаж",
  solution: "Визуальное решение",
};
const fieldNames: Record<string, string> = {
  name: "Название",
  description: "Описание",
  references: "Референсы и их роли",
  referenceAssetIds: "Референсы",
  styleVariants: "Варианты для стилей",
  profile: "Спецификация",
  rules: "Правила стиля",
  negativeRules: "Ограничения",
  origin: "Происхождение",
  identity: "Личность",
  appearance: "Внешность",
  acting: "Поведение",
  accentColor: "Цвет",
  continuityRules: "Правила непрерывности",
  type: "Тип приёма",
  whenToUse: "Когда применять",
  take: "Что взять",
  ignore: "Что игнорировать",
  avoid: "Чего избегать",
  tags: "Теги",
  source: "Источник",
  sourceUrl: "Ссылка",
  status: "Статус",
};
function versionLabel(file: ResourceFile) {
  if ("version" in file.definition && file.definition.version)
    return `Версия ${file.definition.version.number} · ${file.definition.version.id}`;
  return "Локальная копия без номера версии";
}
export function ProjectResources({
  project,
  run,
}: {
  project: Project;
  run: Run;
}) {
  const [characters, setCharacters] = useState<LibraryItem[]>([]);
  useEffect(() => {
    void window.comics
      .listResources("character")
      .then(setCharacters)
      .catch(showError);
  }, [project.id]);
  return (
    <section aria-label="Связь с библиотеками">
      <h2>Связь с библиотеками</h2>
      <p className="muted">
        Сравните сохранённые копии с библиотекой. Выберите поля для будущих
        запросов. Изображения, утверждение страниц и старые запросы сохраняются.
        Описания героев в сценарии редактируются отдельно.
      </p>
      {projectResourceTargets(project).map((target) => (
        <ResourceRow
          key={`${target.kind}:${target.visualId ?? ""}:${target.id}`}
          target={target}
          project={project}
          characters={characters}
          run={run}
        />
      ))}
    </section>
  );
}
function ResourceRow({
  target,
  project,
  characters,
  run,
}: {
  target: ResourceTarget;
  project: Project;
  characters: LibraryItem[];
  run: Run;
}) {
  const [sourceId, setSourceId] = useState(target.sourceId);
  const [comparison, setComparison] = useState<ResourceComparison>();
  const [selected, setSelected] = useState<string[]>([]);
  const current = projectResource(project, target);
  const stale = comparison && comparison.revision !== project.revision;
  const compare = () =>
    void run(async () => {
      await flushProject();
      setComparison(
        await window.comics.compareProjectResource({ ...target, sourceId }),
      );
      setSelected([]);
    });
  const apply = (fields: string[]) =>
    void run(async () => {
      if (!comparison?.librarySignature) return;
      await flushProject();
      const updated = await window.comics.updateProjectResource({
        target: comparison.target,
        fields,
        currentSignature: comparison.currentSignature,
        librarySignature: comparison.librarySignature,
        revision: comparison.revision,
      });
      setProject(updated);
      setComparison(undefined);
      setSelected([]);
    });
  return (
    <details className="library-resource-link">
      <summary>
        {names[target.kind]} · {current.definition.name}
        {target.visualId &&
          ` · ${target.visualId === project.cover?.id ? "Обложка" : `Страница ${project.pages.findIndex((v) => v.id === target.visualId) + 1}`}`}
      </summary>
      <p>{versionLabel(current)}</p>
      {target.kind === "character" && (
        <label>
          Карточка персонажа в библиотеке
          <select
            value={sourceId}
            onChange={(e) => {
              setSourceId(e.target.value);
              setComparison(undefined);
            }}
          >
            {!characters.some((c) => c.id === sourceId) && (
              <option value={sourceId}>{sourceId} · не найдена</option>
            )}
            {characters.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} · {c.id}
              </option>
            ))}
          </select>
        </label>
      )}
      <button onClick={compare}>Сравнить с библиотекой</button>
      {comparison?.missing && (
        <p role="status">
          Карточка удалена или отсутствует в библиотеке. Копия комикса и
          контекст запросов сохранены.
        </p>
      )}
      {comparison?.latest && (
        <>
          <p>
            В библиотеке: {versionLabel(comparison.latest)} · снимок{" "}
            {comparison.librarySignature?.slice(0, 12)}
          </p>
          <p>В комиксе: снимок {comparison.currentSignature.slice(0, 12)}</p>
          {!comparison.fields.length && (
            <p role="status">Содержимое совпадает с библиотекой.</p>
          )}
          {stale && (
            <p role="status" className="notice">
              Комикс изменился. Сравните версии заново.
            </p>
          )}
          <ComparisonFields
            comparison={comparison}
            selected={selected}
            onToggle={(field) =>
              setSelected((value) =>
                value.includes(field)
                  ? value.filter((key) => key !== field)
                  : [...value, field],
              )
            }
          />
          {!!comparison.fields.length && (
            <button
              disabled={!!stale || !selected.length}
              onClick={() => apply(selected)}
            >
              Применить выбранные поля ({selected.length})
            </button>
          )}
          {target.kind === "character" && sourceId !== target.sourceId && (
            <button disabled={!!stale} onClick={() => apply([])}>
              Сохранить только связь
            </button>
          )}
        </>
      )}
    </details>
  );
}
function ComparisonFields({
  comparison,
  selected,
  onToggle,
}: {
  comparison: ResourceComparison;
  selected: string[];
  onToggle: (field: string) => void;
}) {
  return (
    <>
      {comparison.fields.map((field) => (
        <section key={field}>
          <label className="row">
            <input
              type="checkbox"
              checked={selected.includes(field)}
              onChange={() => onToggle(field)}
            />
            {fieldNames[field] ?? field}
          </label>
          <div className="resource-diff">
            <div>
              <strong>В комиксе</strong>
              <pre className="mono">
                {JSON.stringify(
                  resourceFieldValue(comparison.current, field),
                  null,
                  2,
                ) ?? "Поле отсутствует"}
              </pre>
            </div>
            <div>
              <strong>В библиотеке</strong>
              <pre className="mono">
                {JSON.stringify(
                  resourceFieldValue(comparison.latest!, field),
                  null,
                  2,
                ) ?? "Поле отсутствует"}
              </pre>
            </div>
          </div>
        </section>
      ))}
      <details>
        <summary>Изображения референсов рядом</summary>
        <div className="resource-diff">
          {[comparison.current, comparison.latest!].map((file, i) => (
            <div key={i}>
              <strong>{i ? "В библиотеке" : "В комиксе"}</strong>
              {file.images.map((image) => (
                <img
                  className="resource-diff-image"
                  key={image.id}
                  src={image.dataUrl}
                  alt={`Референс ${image.id}`}
                />
              ))}
              {!file.images.length && <p>Нет референсов</p>}
            </div>
          ))}
        </div>
      </details>
    </>
  );
}
