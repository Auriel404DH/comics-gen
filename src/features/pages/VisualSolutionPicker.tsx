import { useEffect, useState } from "react";
import type { LibraryItem } from "../../shared/resourceSchema";
import type { Project, Visual } from "../../shared/model";
import type { Run } from "../setup/Setup";
import { SolutionSearch } from "../library/SolutionSearch";
import { SolutionSuggestions } from "./SolutionSuggestions";
import {
  filterSolutions,
  type SolutionFilter,
} from "../../shared/solutionSelection";
import {
  changeProject,
  flushProject,
  setProject,
  showError,
} from "../projects/projectStore";

export function VisualSolutionPicker({
  p,
  visual,
  run,
}: {
  p: Project;
  visual: Visual;
  run: Run;
}) {
  const [items, setItems] = useState<LibraryItem[]>([]);
  const [selected, setSelected] = useState("");
  const [filter, setFilter] = useState<SolutionFilter>({
    query: "",
    type: "",
    status: "",
  });
  const filtered = filterSolutions(items, filter);
  const apply = (id: string) =>
    void run(async () => {
      await flushProject();
      setProject(await window.comics.selectLibrarySolution(id, visual.id));
      setSelected("");
    });
  useEffect(() => {
    let active = true;
    void window.comics
      .listResources("solution")
      .then((items) => {
        if (active) setItems(items);
      })
      .catch(showError);
    return () => {
      active = false;
    };
  }, [p.id]);
  return (
    <details>
      <summary>
        Визуальные решения · {visual.visualSolutions?.length ?? 0}
      </summary>
      <SolutionSuggestions
        key={visual.id}
        p={p}
        visual={visual}
        items={items}
        run={run}
        onApply={apply}
        onPreferences={(preferences) =>
          changeProject((project) => {
            project.pages.find(
              (page) => page.id === visual.id,
            )!.solutionPreferences = preferences;
            return project;
          })
        }
      />
      {(visual.visualSolutions ?? []).map((solution) => (
        <div className="version-row" key={solution.id}>
          <strong>
            {solution.name}
            {solution.version ? ` · v${solution.version.number}` : ""}
          </strong>
          <p className="muted small">{solution.take || solution.description}</p>
          <button
            onClick={() =>
              changeProject((project) => {
                const page = project.pages.find(
                  (page) => page.id === visual.id,
                )!;
                page.visualSolutions = page.visualSolutions?.filter(
                  (item) => item.id !== solution.id,
                );
                return project;
              })
            }
          >
            Убрать со страницы
          </button>
        </div>
      ))}
      {items.length ? (
        <>
          <SolutionSearch
            value={filter}
            onChange={(value) => {
              setFilter(value);
              setSelected("");
            }}
          />
          <p role="status">
            Найдено: {filtered.length} из {items.length}
          </p>
          <label>
            Решение из библиотеки
            <select
              value={selected}
              onChange={(e) => setSelected(e.target.value)}
            >
              <option value="">Выберите приём</option>
              {filtered.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
          </label>
          <button disabled={!selected} onClick={() => apply(selected)}>
            Применить к странице
          </button>
        </>
      ) : (
        <p className="muted small">
          Добавьте примеры в библиотеку визуальных решений
        </p>
      )}
      <p className="muted small">
        После изменения подготовьте новый запрос. Копия приёма хранится на этой
        странице; обновления библиотеки не меняют её автоматически.
      </p>
    </details>
  );
}
