import { useEffect, useState } from "react";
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
  onCreate,
  onOpen,
  onContinue,
  run,
}: {
  busy: boolean;
  error: string;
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
          <button disabled={busy} onClick={onOpen}>
            Открыть папку проекта
          </button>
          <button className="primary" disabled={busy} onClick={onCreate}>
            ＋ Создать комикс
          </button>
        </div>
      </header>
      <nav className="row" aria-label="Разделы комиксов">
        {Object.entries(labels).map(([key, label]) => (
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
                      {status === "active" && (
                        <button
                          disabled={busy}
                          onClick={() => changeStatus(c.root, "completed")}
                        >
                          Завершить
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
                        В корзину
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
