import { useEffect, useState } from "react";
import {
  newResource,
  type LibraryItem,
  type ResourceFile,
  type ResourceKind,
} from "../../shared/resourceSchema";
import { uid, type Project } from "../../shared/model";
import { showError } from "../projects/projectStore";
import type { Run } from "../setup/Setup";
import { ResourceEditor } from "./ResourceEditor";
import { SolutionSearch } from "./SolutionSearch";
import {
  filterSolutions,
  type SolutionFilter,
} from "../../shared/solutionSelection";

const libraryNames = {
  style: "Библиотека стилей",
  character: "Библиотека персонажей",
  solution: "Библиотека визуальных решений",
};
const kindNames = {
  style: "Стили",
  character: "Персонажи",
  solution: "Визуальные решения",
};
const createNames = {
  style: "стиль",
  character: "персонажа",
  solution: "визуальное решение",
};

export function ResourceLibrary({
  kind,
  busy,
  error,
  project,
  run,
  onBack,
  onSwitch,
}: {
  kind: ResourceKind;
  busy: boolean;
  error: string;
  project: Project | null;
  run: Run;
  onBack: () => void;
  onSwitch: (kind: ResourceKind) => void;
}) {
  const [filter, setFilter] = useState<SolutionFilter>({
    query: "",
    type: "",
    status: "",
  });
  const [items, setItems] = useState<LibraryItem[]>([]),
    [selected, setSelected] = useState<ResourceFile>(),
    [builtIn, setBuiltIn] = useState(false),
    [saved, setSaved] = useState(false),
    [dirty, setDirty] = useState(false),
    [editorKey, setEditorKey] = useState(0),
    [variantId, setVariantId] = useState("");
  const refresh = async () => {
    setItems(await window.comics.listResources(kind));
  };
  useEffect(() => {
    void refresh().catch(showError);
  }, [kind]);
  const select = (
    file: ResourceFile,
    isBuiltIn = false,
    isSaved = false,
    variant?: string,
  ) => {
    setSelected(file);
    setBuiltIn(isBuiltIn);
    setSaved(isSaved);
    setDirty(false);
    setVariantId(
      variant ??
        (file.kind === "character"
          ? (file.definition.styleVariants?.[0]?.id ?? "")
          : ""),
    );
    setEditorKey((key) => key + 1);
  };
  const importFile = () =>
    void run(async () => {
      const file = await window.comics.importResource(kind);
      if (file) {
        await refresh();
        select(file, false, true);
      }
    });
  return (
    <main className="resource-library">
      <header className="home-header">
        <div>
          <span className="eyebrow">COMIC STUDIO</span>
          <h1>{libraryNames[kind]}</h1>
          <p className="muted">
            Одна запись — один JSON. Создавай здесь или импортируй
            подготовленный файл.
          </p>
        </div>
        <div className="row">
          <button disabled={busy || dirty} onClick={onBack}>
            {project ? "Вернуться к комиксу" : "Мои комиксы"}
          </button>
          {(["style", "character", "solution"] as const)
            .filter((value) => value !== kind)
            .map((value) => (
              <button
                key={value}
                disabled={busy || dirty}
                onClick={() => onSwitch(value)}
              >
                {kindNames[value]}
              </button>
            ))}
        </div>
      </header>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <fieldset disabled={busy} className="workspace-fieldset">
        <div className="row">
          <button
            disabled={dirty}
            onClick={() => select(newResource(kind, uid()))}
          >
            Создать {createNames[kind]}
          </button>
          <button disabled={dirty} onClick={importFile}>
            Импортировать JSON
          </button>
        </div>
        {dirty && (
          <p role="status" className="notice">
            Есть несохранённые изменения. Сохрани или отмени их перед переходом.
          </p>
        )}
        <div className="resource-layout">
          <aside className="resource-list" aria-label="Записи библиотеки">
            {kind === "solution" && (
              <SolutionSearch value={filter} onChange={setFilter} />
            )}
            {kind === "solution" && (
              <p role="status">
                Найдено: {filterSolutions(items, filter).length} из{" "}
                {items.length}
              </p>
            )}
            {!items.length && <p className="muted">Библиотека пока пуста.</p>}
            {(kind === "solution" ? filterSolutions(items, filter) : items).map(
              (item) => (
                <button
                  key={item.id}
                  disabled={dirty}
                  aria-pressed={selected?.definition.id === item.id && saved}
                  onClick={() =>
                    void run(async () =>
                      select(
                        await window.comics.readResource(kind, item.id),
                        !!item.builtIn,
                        true,
                      ),
                    )
                  }
                >
                  <strong>{item.name}</strong>
                  <small>
                    {item.builtIn ? "Встроенный" : "Пользовательский"}
                  </small>
                </button>
              ),
            )}
          </aside>
          {selected ? (
            <ResourceEditor
              key={editorKey}
              initial={selected}
              builtIn={builtIn}
              saved={saved}
              initialVariantId={variantId}
              project={project}
              run={run}
              onDirty={setDirty}
              onCopy={(file) => select(file)}
              onSaved={async (file, variant) => {
                await refresh();
                select(file, false, true, variant);
              }}
              onDeleted={async () => {
                await refresh();
                setSelected(undefined);
                setDirty(false);
              }}
              onUse={onBack}
            />
          ) : (
            <section className="empty-state">
              <h2>Выбери запись или импортируй JSON</h2>
              <p>Описание, правила и картинки-референсы переносятся вместе.</p>
            </section>
          )}
        </div>
      </fieldset>
    </main>
  );
}
