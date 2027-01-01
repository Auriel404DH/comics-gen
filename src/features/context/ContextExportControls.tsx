import { useState } from "react";
import { flushProject } from "../projects/projectStore";
import type { Run } from "../setup/Setup";

export function ContextExportControls({
  busy,
  run,
}: {
  busy: boolean;
  run: Run;
}) {
  const [message, setMessage] = useState("");
  const exportContext = (mode: "full" | "update") =>
    void run(async () => {
      setMessage("");
      await flushProject();
      const result = await window.comics.exportContext(mode);
      if (result.status === "cancelled") return;
      if (result.status === "unchanged") {
        setMessage("Изменений с прошлого экспорта нет");
        return;
      }
      setMessage(
        `${result.mode === "full" ? "Полный контекст" : "Обновление контекста"} сохранён: ${result.folder}. Загрузите context.json и все ${result.imageCount} изображений из images в ChatGPT.${result.openError ? ` Папку не удалось открыть: ${result.openError}` : ""}`,
      );
    });
  return (
    <div className="context-export-controls">
      <button
        className="primary"
        disabled={busy}
        onClick={() => exportContext("full")}
      >
        Экспорт контекста
      </button>
      <button disabled={busy} onClick={() => exportContext("update")}>
        Обновление контекста
      </button>
      {message && <p role="status">{message}</p>}
    </div>
  );
}
