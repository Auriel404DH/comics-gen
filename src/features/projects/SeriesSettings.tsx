import { useEffect, useState } from "react";
import type { Project } from "../../shared/model";
import {
  seriesSchema,
  type ComicSeries,
  type Publication,
} from "../../shared/publicationSchema";
import { publicationInfo } from "../../shared/publication";
import { changeProject, showError } from "./projectStore";
import type { Run } from "../setup/Setup";

export function SeriesSettings({
  project,
  run,
}: {
  project: Project;
  run: Run;
}) {
  const [series, setSeries] = useState<ComicSeries[]>([]);
  const [draft, setDraft] = useState<ComicSeries>();
  const publication = publicationInfo(project);
  useEffect(() => {
    let active = true;
    void window.comics
      .listSeries()
      .then((items) => {
        if (active) setSeries(items);
      })
      .catch(showError);
    return () => {
      active = false;
    };
  }, [project.id]);
  const update = (patch: Partial<Publication>) =>
    changeProject((project) => {
      project.publication = { ...publicationInfo(project), ...patch };
      return project;
    });
  const current = publication.series;
  const entries =
    current && !series.some((item) => item.id === current.id)
      ? [...series, current]
      : series;
  return (
    <section className="property-section" aria-label="Серия и выпуск">
      <h2>Серия и выпуск</h2>
      <label>
        Серия
        <select
          aria-label="Серия"
          disabled={!!draft}
          value={current?.id ?? ""}
          onChange={(event) =>
            update({
              series: structuredClone(
                entries.find((item) => item.id === event.target.value),
              ),
            })
          }
        >
          <option value="">Отдельный выпуск без серии</option>
          {entries.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </select>
      </label>
      <div className="row">
        <button
          disabled={!!draft}
          onClick={() =>
            setDraft(
              seriesSchema.parse({
                id: crypto.randomUUID(),
                name: "Новая серия",
              }),
            )
          }
        >
          Создать серию
        </button>
        {current && (
          <button
            disabled={!!draft}
            onClick={() => setDraft(structuredClone(current))}
          >
            Редактировать серию
          </button>
        )}
        {current && (
          <button
            disabled={!!draft}
            onClick={() =>
              void run(async () => {
                const latest = await window.comics.listSeries();
                setSeries(latest);
                const selected = latest.find((item) => item.id === current.id);
                if (!selected) throw Error("Серия не найдена в библиотеке");
                update({ series: structuredClone(selected) });
              })
            }
          >
            Обновить сведения серии
          </button>
        )}
      </div>
      {draft && (
        <SeriesDraft
          draft={draft}
          onChange={setDraft}
          issue={publication.issueNumber}
          onCancel={() => setDraft(undefined)}
          onSave={() =>
            void run(async () => {
              const saved = await window.comics.saveSeries(draft);
              setSeries((items) => [
                ...items.filter((item) => item.id !== saved.id),
                saved,
              ]);
              update({ series: structuredClone(saved) });
              setDraft(undefined);
            })
          }
        />
      )}
      <label>
        Номер выпуска
        <input
          type="number"
          min={1}
          max={100000}
          value={publication.issueNumber}
          onChange={(event) =>
            update({
              issueNumber: Math.max(
                1,
                Math.min(100000, Math.trunc(Number(event.target.value))),
              ),
            })
          }
        />
      </label>
      <label>
        Название выпуска (необязательно)
        <input
          value={publication.issueTitle}
          maxLength={500}
          onChange={(event) => update({ issueTitle: event.target.value })}
        />
      </label>
      <label>
        Авторская подпись
        <input
          value={publication.author}
          maxLength={500}
          onChange={(event) => update({ author: event.target.value })}
        />
      </label>
      <p className="small muted">
        Серия хранится в общей библиотеке. В выпуске — её снимок: изменения
        других выпусков не переписывают эту обложку. Настроить рисунок и
        участников можно в разделе «Обложка».
      </p>
    </section>
  );
}
function SeriesDraft({
  draft,
  issue,
  onChange,
  onSave,
  onCancel,
}: {
  draft: ComicSeries;
  issue: number;
  onChange: (series: ComicSeries) => void;
  onSave: () => void;
  onCancel: () => void;
}) {
  const update = (patch: Partial<ComicSeries>) =>
    onChange({ ...draft, ...patch });
  return (
    <fieldset className="continuity-fact">
      <legend>Редактор серии</legend>
      <label>
        Название серии
        <input
          maxLength={300}
          value={draft.name}
          onChange={(event) => update({ name: event.target.value })}
        />
      </label>
      <label>
        Описание серии
        <textarea
          aria-label="Описание серии"
          maxLength={8000}
          value={draft.description}
          onChange={(event) => update({ description: event.target.value })}
        />
      </label>
      <label>
        Оформление обложек
        <textarea
          aria-label="Оформление обложек"
          maxLength={8000}
          value={draft.coverDirection}
          onChange={(event) => update({ coverDirection: event.target.value })}
        />
      </label>
      <h3>История появления героев</h3>
      <p className="small muted">
        Герой знаком читателю только в выпусках после дебюта. Наличие в
        библиотеке персонажей этого не определяет.
      </p>
      {draft.characters.map((character, index) => (
        <fieldset key={character.id} className="continuity-fact">
          <legend>Герой серии {index + 1}</legend>
          <label>
            Имя героя серии
            <input
              maxLength={300}
              value={character.name}
              onChange={(event) =>
                update({
                  characters: draft.characters.map((item) =>
                    item.id === character.id
                      ? { ...item, name: event.target.value }
                      : item,
                  ),
                })
              }
            />
          </label>
          <label>
            Первое появление: номер выпуска
            <input
              type="number"
              min={1}
              max={100000}
              value={character.firstIssue}
              onChange={(event) =>
                update({
                  characters: draft.characters.map((item) =>
                    item.id === character.id
                      ? {
                          ...item,
                          firstIssue: Math.max(
                            1,
                            Math.min(
                              100000,
                              Math.trunc(Number(event.target.value)),
                            ),
                          ),
                        }
                      : item,
                  ),
                })
              }
            />
          </label>
          <button
            onClick={() =>
              update({
                characters: draft.characters.filter(
                  (item) => item.id !== character.id,
                ),
              })
            }
          >
            Убрать из истории серии
          </button>
        </fieldset>
      ))}
      <button
        disabled={draft.characters.length >= 500}
        onClick={() =>
          update({
            characters: [
              ...draft.characters,
              {
                id: crypto.randomUUID(),
                name: "Новый герой",
                firstIssue: issue,
              },
            ],
          })
        }
      >
        Добавить героя в историю серии
      </button>
      <div className="row">
        <button onClick={onSave}>Сохранить серию и применить</button>
        <button onClick={onCancel}>Отменить правки серии</button>
      </div>
    </fieldset>
  );
}
