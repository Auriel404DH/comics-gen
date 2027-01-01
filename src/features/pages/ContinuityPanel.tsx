import { useId, useState } from "react";
import { activeVersion, type Project, type Visual } from "../../shared/model";
import {
  continuityCategories,
  type ContinuityFact,
  type ContinuityMemory,
} from "../../shared/continuitySchema";
import {
  continuitySource,
  continuityStatus,
  promptContinuityChanges,
  reviewContinuity,
} from "../../shared/continuity";
import { changeProject } from "../projects/projectStore";
import { PageFinalState } from "./WorkingScript";

export function ContinuityPanel({
  project,
  visual,
}: {
  project: Project;
  visual: Visual;
}) {
  const status = continuityStatus(project, visual);
  const source = status.source;
  const current = activeVersion(visual);
  const memory = current?.endMemory ?? { facts: [], notes: "" };
  const baseVersion = visual.versions.find(
    (version) => version.id === current?.sourceVersionId,
  );
  const base = baseVersion
    ? {
        memory: baseVersion.endMemory ?? { facts: [], notes: "" },
        finalState: baseVersion.finalState ?? "",
      }
    : source;
  const hasBase =
    base &&
    (base.memory.facts.length ||
      base.memory.notes.trim() ||
      base.finalState.trim());
  const change = (work: (page: Visual, project: Project) => void) =>
    changeProject((project) => {
      work(
        project.pages.find((page) => page.id === visual.id)!,
        project,
      );
      return project;
    });
  return (
    <section
      className="property-section continuity-panel"
      aria-label="Память и переход"
    >
      <h3>Память и переход</h3>
      <p className="inspector-intro">
        Что сохранить между страницами и в каком состоянии закончить эту.
      </p>
      <TransitionStatus status={status} />
      <details
        className="continuity-card"
        open={!!source || status.state === "stale"}
      >
        <summary>
          <span>С предыдущей страницы</span>
          <small>
            {source
              ? `Страница ${project.pages.findIndex((p) => p.id === source.pageId) + 1}`
              : "Начало истории"}
          </small>
        </summary>
        {source && (
          <div className="continuity-incoming">
            {source.finalState && <p>{source.finalState}</p>}
            <MemorySummary memory={source.memory} />
            {!source.versionId && (
              <p className="error">
                У предыдущей страницы ещё нет выбранного изображения.
              </p>
            )}
          </div>
        )}
        <label>
          Что намеренно меняется
          <textarea
            aria-label="Осознанные изменения в переходе"
            maxLength={8000}
            value={visual.continuityTransition ?? ""}
            placeholder="Например: прошло полчаса, герой снял куртку"
            onChange={(event) =>
              change((page) => {
                page.continuityTransition = event.target.value;
              })
            }
          />
        </label>
        <button
          aria-label="Проверил переход по текущим изображениям"
          className="continuity-review"
          disabled={!!source && !source.versionId}
          onClick={() =>
            change((page, project) => {
              page.continuityReview = reviewContinuity(project, page);
            })
          }
        >
          Проверил переход
        </button>
        <details className="inspector-help">
          <summary>Что значит проверка</summary>
          <p className="small muted">
            Подтверждение сохраняет конкретные версии и память. После смены
            соседа, изображения, надписей, сценария или исходного финала его
            нужно проверить снова.
          </p>
        </details>
      </details>
      {current ? (
        <details className="continuity-card" open>
          <summary>
            <span>Передать следующей странице</span>
            <small>
              Наблюдений: {memory.facts.filter((f) => f.text.trim()).length}
            </small>
          </summary>
          <PageFinalState
            compact
            visual={visual}
            onChange={(value) =>
              change((page) => {
                activeVersion(page)!.finalState = value;
              })
            }
          />
          {base && hasBase && (
            <button
              disabled={!!memory.facts.length || !!memory.notes.trim()}
              onClick={() =>
                change((page) => {
                  activeVersion(page)!.endMemory = {
                    facts: base.memory.facts.map((fact) => ({
                      ...structuredClone(fact),
                      id: crypto.randomUUID(),
                      certainty: "assumed",
                    })),
                    notes: [base.memory.notes, base.finalState]
                      .filter(Boolean)
                      .join("\n"),
                  };
                })
              }
            >
              Взять за основу предыдущую память
            </button>
          )}
          {base && hasBase && (
            <p className="small muted">
              Скопированные наблюдения нужно проверить по текущей картинке.
            </p>
          )}
          <MemoryEditor
            memory={memory}
            project={project}
            onChange={(memory) =>
              change((page) => {
                activeVersion(page)!.endMemory = memory;
              })
            }
          />
        </details>
      ) : (
        <p className="muted small">
          После импорта изображения здесь можно записать его фактический финал и
          наблюдения.
        </p>
      )}
      <details className="inspector-help">
        <summary>Как работает память</summary>
        <p>
          Память заполняется вручную. Пустые поля можно оставить. Это не
          автоматический анализ изображения; предупреждения не блокируют запрос.
        </p>
      </details>
    </section>
  );
}

function TransitionStatus({
  status,
}: {
  status: ReturnType<typeof continuityStatus>;
}) {
  const source = status.source;
  return (
    <div className="continuity-status" data-state={status.state}>
      <span className="continuity-status-label">Переход</span>
      {status.state === "opening" && (
        <p role="status">Начало истории: предыдущей включённой страницы нет.</p>
      )}
      {status.state === "current" && (
        <p role="status">Переход проверен для текущего контекста.</p>
      )}
      {status.state === "unreviewed" && (
        <p className="notice" role="status">
          Переход ещё не проверен.
        </p>
      )}
      {status.state === "stale" && (
        <div className="notice" role="status">
          <strong>Контекст перехода устарел.</strong>
          <ul>
            {status.reasons.map((reason) => (
              <li key={reason}>{reason}</li>
            ))}
          </ul>
        </div>
      )}
      {source && !source.approved && (
        <p className="notice">Предыдущая выбранная версия ещё не утверждена.</p>
      )}
    </div>
  );
}

function MemorySummary({ memory }: { memory: ContinuityMemory }) {
  const facts = memory.facts.filter((fact) => fact.text.trim());
  return (
    <>
      {!facts.length && !memory.notes && (
        <p className="muted small">
          Подробная память пока не записана. Проверьте предыдущую картинку и её
          финал.
        </p>
      )}
      <ul>
        {facts.map((fact) => (
          <li key={fact.id}>
            <strong>
              {fact.subject || "Сцена"} · {continuityCategories[fact.category]}
            </strong>
            : {fact.text}{" "}
            <em>
              (
              {fact.certainty === "confirmed"
                ? "подтверждено"
                : "предположение"}
              )
            </em>
          </li>
        ))}
      </ul>
      {memory.notes && <p>Дополнения для проверки: {memory.notes}</p>}
    </>
  );
}
function MemoryEditor({
  memory,
  project,
  onChange,
}: {
  memory: ContinuityMemory;
  project: Project;
  onChange: (memory: ContinuityMemory) => void;
}) {
  return (
    <>
      {memory.facts.map((fact, index) => (
        <FactEditor
          key={fact.id}
          fact={fact}
          project={project}
          number={index + 1}
          onChange={(value) =>
            onChange({
              ...memory,
              facts: memory.facts.map((item) =>
                item.id === fact.id ? value : item,
              ),
            })
          }
          onRemove={() =>
            onChange({
              ...memory,
              facts: memory.facts.filter((item) => item.id !== fact.id),
            })
          }
        />
      ))}
      <button
        disabled={memory.facts.length >= 60}
        onClick={() =>
          onChange({
            ...memory,
            facts: [
              ...memory.facts,
              {
                id: crypto.randomUUID(),
                subject: "",
                category: "objects",
                text: "",
                certainty: "assumed",
              },
            ],
          })
        }
      >
        Добавить наблюдение
      </button>
      <details className="inspector-help">
        <summary>Дополнительные заметки</summary>
        <label>
          Дополнения и непроверенные предположения
          <textarea
            aria-label="Дополнения и непроверенные предположения"
            maxLength={8000}
            value={memory.notes}
            onChange={(event) =>
              onChange({ ...memory, notes: event.target.value })
            }
          />
        </label>
      </details>
    </>
  );
}
function FactEditor({
  fact,
  project,
  number,
  onChange,
  onRemove,
}: {
  fact: ContinuityFact;
  project: Project;
  number: number;
  onChange: (fact: ContinuityFact) => void;
  onRemove: () => void;
}) {
  const suggestions = useId();
  const [expanded, setExpanded] = useState(!fact.text.trim());
  return (
    <details
      className="continuity-observation"
      open={expanded}
      onToggle={(event) => setExpanded(event.currentTarget.open)}
    >
      <summary>
        <span>
          <strong>
            {fact.subject || `Наблюдение ${number}`} ·{" "}
            {continuityCategories[fact.category]}
          </strong>
          <small>{fact.text || "Добавьте наблюдение по картинке"}</small>
        </span>
        <span
          className="fact-status"
          data-confirmed={fact.certainty === "confirmed"}
        >
          {fact.certainty === "confirmed" ? "Факт" : "Проверить"}
        </span>
      </summary>
      <fieldset className="continuity-fact">
        <legend>Наблюдение {number}</legend>
        <label>
          Кто или что
          <input
            aria-label="Кто или что"
            list={suggestions}
            maxLength={300}
            value={fact.subject}
            placeholder="Персонаж, предмет или сцена"
            onChange={(event) =>
              onChange({
                ...fact,
                subject: event.target.value,
                certainty: "assumed",
                characterId: project.story.characters.find(
                  (character) => character.name === event.target.value,
                )?.id,
              })
            }
          />
        </label>
        <datalist id={suggestions}>
          {project.story.characters.map((character) => (
            <option key={character.id} value={character.name} />
          ))}
        </datalist>
        <label>
          Тип наблюдения
          <select
            aria-label="Тип наблюдения"
            value={fact.category}
            onChange={(event) =>
              onChange({
                ...fact,
                category: event.target.value as ContinuityFact["category"],
                certainty: "assumed",
              })
            }
          >
            {Object.entries(continuityCategories).map(([category, title]) => (
              <option key={category} value={category}>
                {title}
              </option>
            ))}
          </select>
        </label>
        <label>
          Наблюдение
          <textarea
            rows={2}
            aria-label="Наблюдение"
            maxLength={4000}
            value={fact.text}
            onChange={(event) =>
              onChange({
                ...fact,
                text: event.target.value,
                certainty: "assumed",
              })
            }
          />
        </label>
        <label className="fact-certainty">
          <input
            type="checkbox"
            checked={fact.certainty === "confirmed"}
            onChange={(event) =>
              onChange({
                ...fact,
                certainty: event.target.checked ? "confirmed" : "assumed",
              })
            }
          />{" "}
          Подтверждено по картинке
        </label>
        <button className="fact-remove" onClick={onRemove}>
          Удалить наблюдение
        </button>
      </fieldset>
    </details>
  );
}

export function PromptContinuityNotice({
  project,
  visual,
  prompt,
}: {
  project: Project;
  visual: Visual;
  prompt?: Visual["prompts"][number];
}) {
  if (!prompt || prompt.kind === "edit") return null;
  if (!prompt.continuity)
    return continuitySource(project, visual) ? (
      <p className="notice">
        Для этого старого запроса снимок перехода не записан. Перед продолжением
        проверьте текущий контекст.
      </p>
    ) : null;
  const changes = promptContinuityChanges(project, visual, prompt.continuity);
  if (!changes.length) return null;
  return (
    <div className="notice" role="status">
      <strong>Запрос подготовлен по устаревшему контексту.</strong>
      <ul>
        {changes.map((change) => (
          <li key={change}>{change}</li>
        ))}
      </ul>
      <p>
        Старый запрос сохранён без изменений. Подготовьте новый, чтобы передать
        актуальную память.
      </p>
    </div>
  );
}
