import { useEffect, useState } from "react";
import type { ResourceKind } from "../../shared/resourceSchema";
import type { ProjectCard } from "../../shared/bridge";
import { showError } from "./projectStore";
const labels = {
  active: "В работе",
  completed: "Завершённые",
  archived: "Архив",
  trashed: "Корзина",
};
export function ProjectHome({
  busy,
  error,
  onLibrary,
  onCreate,
  onOpen,
  onContinue,
  run,
}: {
  busy: boolean;
  error: string;
  onLibrary: (kind: ResourceKind) => void;
  onCreate: () => void;
  onOpen: () => void;
  onContinue: (root: string) => void;
  run: (work: () => Promise<void>) => Promise<void>;
}) {
  const [cards, setCards] = useState<ProjectCard[]>([]),
    [errors, setErrors] = useState<string[]>([]);
  const [status, setStatus] = useState<ProjectCard["status"]>("active");
  const refresh = async () => {
    const result = await window.comics.listProjects();
    setCards(result.projects);
    setErrors(result.errors);
  };
  useEffect(() => {
    void refresh().catch(showError);
  }, []);
  const changeStatus = (
    root: string,
    value: ProjectCard["status"] | "restore",
  ) =>
    void run(async () => {
      await window.comics.setProjectStatus(root, value);
      await refresh();
    });
  return (
    <div className="project-home">
      <header className="home-header">
        <div>
          <span className="eyebrow">COMIC STUDIO</span>
          <h1>Мои комиксы</h1>
          <p className="muted">
            Последние открытые — сверху. Прогресс сохраняется автоматически.
          </p>
        </div>
        <div className="row">
          <button disabled={busy} onClick={() => onLibrary("style")}>
            Библиотека стилей
          </button>
          <button disabled={busy} onClick={() => onLibrary("character")}>
            Библиотека персонажей
          </button>
          <button disabled={busy} onClick={() => onLibrary("solution")}>
            Библиотека визуальных решений
          </button>
          <button disabled={busy} onClick={onOpen}>
            Открыть папку проекта
          </button>
          <button className="primary" disabled={busy} onClick={onCreate}>
            ＋ Создать комикс
          </button>
        </div>
      </header>
      <nav className="row" aria-label="Разделы комиксов">
        {Object.entries(labels)
          .filter(
            ([key]) =>
              key === "active" ||
              key === "completed" ||
              key === "trashed" ||
              cards.some((c) => c.status === key),
          )
          .map(([key, label]) => (
            <button
              key={key}
              className={status === key ? "primary" : ""}
              disabled={busy}
              onClick={() => setStatus(key as ProjectCard["status"])}
            >
              {label} · {cards.filter((c) => c.status === key).length}
            </button>
          ))}
      </nav>
      {status === "trashed" && (
        <button
          disabled={busy || !cards.some((card) => card.status === "trashed")}
          onClick={() =>
            void run(async () => {
              const result = await window.comics.emptyTrash();
              await refresh();
              setErrors((previous) => [...previous, ...result.errors]);
            })
          }
        >
          Очистить корзину
        </button>
      )}
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      {errors.map((e) => (
        <p role="alert" className="error" key={e}>
          {e}
        </p>
      ))}
      <div className="project-grid">
        {cards
          .filter((c) => c.status === status)
          .map((c) => (
            <article className="project-card" key={c.root}>
              <div className="project-cover">
                {c.cover ? (
                  <img src={c.cover} alt={c.title} />
                ) : (
                  <span>COMIC</span>
                )}
              </div>
              <div className="project-card-body">
                <h2>{c.title}</h2>
                <p className="muted">
                  Изменён: {new Date(c.updatedAt).toLocaleString("ru-RU")}
                </p>
                <p className="small project-path">{c.root}</p>
                <div className="row">
                  {status !== "trashed" ? (
                    <>
                      <button
                        className="primary"
                        disabled={busy}
                        onClick={() => onContinue(c.root)}
                      >
                        Продолжить
                      </button>
                      {status !== "active" && (
                        <button
                          disabled={busy}
                          onClick={() => changeStatus(c.root, "active")}
                        >
                          Вернуть в работу
                        </button>
                      )}
                      {status !== "archived" && (
                        <button
                          disabled={busy}
                          onClick={() => changeStatus(c.root, "archived")}
                        >
                          В архив
                        </button>
                      )}
                      <button
                        disabled={busy}
                        onClick={() => changeStatus(c.root, "trashed")}
                      >
                        Удалить в корзину
                      </button>
                      <button
                        disabled={busy}
                        onClick={() =>
                          void run(() => window.comics.revealProject(c.root))
                        }
                      >
                        Открыть папку
                      </button>
                    </>
                  ) : (
                    <button
                      disabled={busy}
                      onClick={() => changeStatus(c.root, "restore")}
                    >
                      Восстановить
                    </button>
                  )}
                </div>
              </div>
            </article>
          ))}
      </div>
      {!cards.some((c) => c.status === status) && (
        <p className="muted">Здесь пока нет комиксов.</p>
      )}
    </div>
  );
}
