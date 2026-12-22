import { useState, useRef } from "react";
import type { Project } from "../../shared/model";
import { planExport, type ExportOptions } from "./exportPlan";
import { renderPng } from "./renderPng";
import { buildScene } from "../editor/buildScene";
import { textOverflows } from "../lettering/layoutLettering";
import { showError } from "../projects/projectStore";
export function ExportDialog({
  project: p,
  pageId,
  frameId,
  onClose,
}: {
  project: Project;
  pageId?: string;
  frameId?: string;
  onClose: () => void;
}) {
  const [height, setHeight] = useState<1920 | 3840>(1920),
    [scope, setScope] = useState<ExportOptions["scope"]>("all"),
    [progress, setProgress] = useState(""),
    [busy, setBusy] = useState(false),
    [overwrite, setOverwrite] = useState(false);
  const cancel = useRef(false);
  const missingFonts = [
    ...new Set(
      Object.values(p.frames).flatMap((f) =>
        f.variants.flatMap((v) => v.lettering.map((t) => t.style.fontId)),
      ),
    ),
  ].filter((id) => !["comic-sans", "Arial", "Georgia"].includes(id));
  const empty = Object.values(p.frames).filter(
      (f) => !f.activeVariantId,
    ).length,
    overflow = p.pages
      .flatMap((s) => buildScene(p, s.id, { includeText: true }).panels)
      .flatMap((panel) =>
        panel.lettering.filter((t) => textOverflows(t, panel.rect)),
      ).length;
  async function run() {
    try {
      const token = await window.comics.chooseExportDirectory();
      if (!token) return;
      cancel.current = false;
      setBusy(true);
      const jobs = planExport(p, {
        scope,
        id: scope === "page" ? pageId : frameId,
        height,
        text: "both",
      });
      let saved = 0,
        skipped = 0;
      for (let i = 0; i < jobs.length; i++) {
        if (cancel.current) break;
        const j = jobs[i];
        setProgress(`${i + 1} / ${jobs.length} · ${j.filename}`);
        const bytes = await renderPng(
          buildScene(p, j.pageId, { includeText: j.includeText }),
          j.region,
          j.pageHeight,
        );
        const result = await window.comics.writeExportFile(
          token,
          j.filename,
          bytes,
          overwrite,
        );
        if (result === "saved") saved++;
        else skipped++;
      }
      setProgress(
        `${cancel.current ? "Остановлено. " : ""}Сохранено: ${saved}. Пропущено: ${skipped}.`,
      );
    } catch (e) {
      showError(e);
      setProgress(String(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="modal-backdrop">
      <div className="modal">
        <h2>Экспорт PNG</h2>
        <p className="muted">
          Страницы и кадры, с текстом и без. Используются активные варианты.
        </p>
        <label>Что сохранить</label>
        <select
          value={scope}
          disabled={busy}
          onChange={(e) => setScope(e.target.value as typeof scope)}
        >
          <option value="all">Весь комикс</option>
          {pageId && <option value="page">Текущая страница и её кадры</option>}
          {frameId && <option value="frame">Только выбранный кадр</option>}
        </select>
        <label>Размер страницы</label>
        <select
          value={height}
          disabled={busy}
          onChange={(e) => setHeight(Number(e.target.value) as typeof height)}
        >
          <option value={1920}>1080 × 1920</option>
          <option value={3840}>2160 × 3840</option>
        </select>
        <p className="warning">
          {missingFonts.length
            ? `Недоступные шрифты будут заменены: ${missingFonts.join(", ")}`
            : ""}
        </p>
        <p className="small">
          Увеличение разрешения не добавляет детализации исходным картинкам.
        </p>
        {(empty > 0 || overflow > 0) && (
          <p className="warning">
            Пустых кадров: {empty}. Возможное переполнение текста: {overflow}.
            Можно вернуться к правкам или явно экспортировать как есть.
          </p>
        )}
        <label className="row">
          <input
            type="checkbox"
            style={{ width: 16 }}
            disabled={busy}
            checked={overwrite}
            onChange={(e) => setOverwrite(e.target.checked)}
          />
          Заменить существующие файлы (иначе пропустить)
        </label>
        <p className="small" role="status">
          {progress}
        </p>
        <div className="row">
          <button
            className="primary"
            disabled={busy || !p.pages.length}
            onClick={run}
          >
            Экспортировать{empty ? " как есть" : ""}
          </button>
          <button onClick={() => (busy ? (cancel.current = true) : onClose())}>
            {busy ? "Остановить после файла" : "Закрыть"}
          </button>
        </div>
      </div>
    </div>
  );
}
