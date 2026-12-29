import { dialog, ipcMain } from "electron";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import {
  resourceFileSchema,
  requireResourceImages,
} from "../../shared/resourceSchema";
import { idSchema } from "../../shared/scriptSchema";
import {
  activeStyleExamples,
  mergeStyleResult,
  styleEvolutionPrompt,
} from "../../shared/styleEvolution";
import { getStyleEntry } from "../styles/styleRepository";
import { styleHistory } from "../styles/styleHistory";
import {
  readResource,
  saveResource,
  encodeReference,
} from "./resourceTransfer";
import { readResourceFile } from "./resourceDialogs";
import { atomicWrite } from "../projects/atomicWrite";

export function registerStyleEvolutionIpc() {
  ipcMain.handle("styles:history", async (_e, id: string) => {
    const entry = await getStyleEntry(idSchema.parse(id));
    return styleHistory(entry).map((snapshot) => ({
      id: snapshot.style.version!.id,
      number: snapshot.style.version!.number,
      createdAt: snapshot.createdAt,
      note: snapshot.note,
    }));
  });
  ipcMain.handle("styles:read-version", (_e, id: string, versionId: string) =>
    readResource("style", idSchema.parse(id), idSchema.parse(versionId)),
  );
  ipcMain.handle(
    "styles:restore-version",
    async (_e, id: string, versionId: string) => {
      const current = await readResource("style", idSchema.parse(id));
      const snapshot = await readResource(
        "style",
        id,
        idSchema.parse(versionId),
      );
      if (snapshot.kind !== "style" || current.kind !== "style")
        throw Error("Ожидался стиль");
      const answer = await dialog.showMessageBox({
        type: "question",
        message: "Восстановить эту версию стиля?",
        detail:
          "Будет создана новая версия. История и копии в комиксах сохранятся.",
        buttons: ["Отмена", "Восстановить"],
        defaultId: 0,
        cancelId: 0,
      });
      if (answer.response !== 1) return null;
      const number = snapshot.definition.version?.number ?? 1;
      snapshot.definition.version = current.definition.version;
      return saveResource(snapshot, `Восстановление версии ${number}`);
    },
  );
  ipcMain.handle("styles:evolution-import", async (_e, raw: unknown) => {
    const current = resourceFileSchema.parse(raw);
    const incoming = await readResourceFile("Импорт результата развития стиля");
    return incoming ? mergeStyleResult(current, incoming) : null;
  });
  ipcMain.handle(
    "styles:evolution-export",
    async (_e, raw: unknown, request: unknown) => {
      const file = resourceFileSchema.parse(raw),
        goal = z.string().max(8000).parse(request);
      if (file.kind !== "style") throw Error("Ожидался стиль");
      const result = await dialog.showSaveDialog({
        title: "Пакет для развития стиля",
        defaultPath: `${file.definition.id}.evolution.json`,
        filters: [{ name: "JSON", extensions: ["json"] }],
      });
      if (result.canceled || !result.filePath) return false;
      const base = result.filePath.replace(/\.json$/i, ""),
        folder = `${base}-references-${randomUUID().slice(0, 8)}`;
      const selected = requireResourceImages(
        activeStyleExamples(file.definition),
        file.images,
      );
      const prepared = [];
      for (const image of selected) {
        prepared.push({
          id: image.id,
          data: await encodeReference(
            Buffer.from(image.dataUrl.split(",")[1], "base64"),
          ),
        });
      }
      await mkdir(folder, { recursive: true });
      for (const image of prepared) {
        await writeFile(
          path.join(folder, `${image.id}.png`),
          Buffer.from(image.data.split(",")[1], "base64"),
        );
      }
      await atomicWrite(result.filePath, JSON.stringify(file, null, 2));
      await atomicWrite(
        `${base}.prompt.txt`,
        `Attach the reference images from ${path.basename(folder)}.\n\n${styleEvolutionPrompt(file, goal)}`,
      );
      return true;
    },
  );
}
