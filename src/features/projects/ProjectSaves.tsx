import { useEffect, useState } from "react";
import type { Project } from "../../shared/model";
import type { Checkpoint } from "../../shared/bridge";
import {
  changeProject,
  flushProject,
  setProject,
  showError,
  useProject,
} from "./projectStore";
export function ProjectSaves({
  project,
  onClose,
}: {
  project: Project;
  onClose: () => void;
}) {
  const { error } = useProject();
  const [points, setPoints] = useState<Checkpoint[]>([]),
    [name, setName] = useState(""),
    [busy, setBusy] = useState(false);
  const refresh = async () => setPoints(await window.comics.listCheckpoints());
  useEffect(() => {
    void refresh().catch(showError);
  }, []);
  async function run(work: () => Promise<void>) {
    setBusy(true);
    try {
      await flushProject();
      await work();
    } catch (e) {
      showError(e);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="modal-backdrop">
      <section
        className="card saves-dialog"
        role="dialog"
        aria-modal="true"
        aria-label="Сохранения проекта"
      >
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <fieldset disabled={busy}>
          <div className="row">
            <h2>Сохранения проекта</h2>
            <button onClick={onClose}>Закрыть</button>
          </div>
          <button onClick={() => void run(() => window.comics.revealProject())}>
            Открыть папку проекта
          </button>
          <label>Обложка</label>
          <select
            value={project.library?.coverAssetId ?? ""}
            onChange={(e) =>
              changeProject((p) => {
                p.library = {
                  ...p.library,
                  status: p.library?.status ?? "active",
                  coverAssetId: e.target.value || undefined,
                };
                return p;
              })
            }
          >
            <option value="">Автоматически: первый выбранный кадр</option>
            {Object.values(project.assets).map((a, i) => (
              <option key={a.id} value={a.id}>
                Изображение {i + 1} · {a.id.slice(0, 8)}
              </option>
            ))}
          </select>
          <h3>Контрольные точки</h3>
          <p className="muted">
            Полная копия проекта и изображений. Перед восстановлением текущее
            состояние сохраняется отдельной точкой.
          </p>
          <div className="row">
            <input
              aria-label="Имя контрольной точки"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Перед переделкой сцены"
            />
            <button
              disabled={busy || !name.trim()}
              onClick={() =>
                void run(async () => {
                  await window.comics.createCheckpoint(name);
                  setName("");
                  await refresh();
                })
              }
            >
              Сохранить точку
            </button>
          </div>
          {points.map((point) => (
            <div className="card" key={point.id}>
              <strong>{point.name}</strong>
              <p>{new Date(point.createdAt).toLocaleString("ru-RU")}</p>
              <button
                onClick={() => {
                  if (
                    window.confirm(
                      `Восстановить «${point.name}»? Текущее состояние будет сохранено.`,
                    )
                  )
                    void run(async () => {
                      setProject(
                        await window.comics.restoreCheckpoint(point.id),
                      );
                      await refresh();
                    });
                }}
              >
                Восстановить
              </button>
            </div>
          ))}
          {!points.length && (
            <p className="muted">Контрольных точек пока нет.</p>
          )}
          {busy && <p role="status">Сохраняется…</p>}
        </fieldset>
      </section>
    </div>
  );
}
