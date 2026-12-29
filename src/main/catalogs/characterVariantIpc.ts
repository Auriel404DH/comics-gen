import { dialog, ipcMain } from "electron";
import { resourceFileSchema } from "../../shared/resourceSchema";
import { idSchema } from "../../shared/scriptSchema";
import {
  characterAssetIds,
  characterVariantFile,
  mergeCharacterVariant,
} from "../../shared/characterVariants";
import { readResourceFile, writeResourceFile } from "./resourceDialogs";
export function registerCharacterVariantIpc() {
  ipcMain.handle(
    "characters:variant-export",
    async (_e, raw: unknown, id: string) => {
      const file = characterVariantFile(
        resourceFileSchema.parse(raw),
        idSchema.parse(id),
      );
      return writeResourceFile(
        file,
        `${file.definition.id}.${id}.character.json`,
      );
    },
  );
  ipcMain.handle(
    "characters:variant-import",
    async (_e, raw: unknown, id: string) => {
      const current = resourceFileSchema.parse(raw);
      const incoming = await readResourceFile(
        "Обновить выбранный стиль персонажа",
      );
      return incoming
        ? mergeCharacterVariant(current, idSchema.parse(id), incoming)
        : null;
    },
  );
  ipcMain.handle(
    "characters:variant-delete",
    async (_e, raw: unknown, id: string) => {
      const file = resourceFileSchema.parse(raw);
      characterVariantFile(file, idSchema.parse(id));
      if (file.kind !== "character") throw Error("Ожидался персонаж");
      const result = await dialog.showMessageBox({
        type: "question",
        message: "Убрать выбранный стиль персонажа?",
        detail:
          "Изменение вступит в силу после сохранения JSON. Общая карточка, другие стили и копии в комиксах сохранятся.",
        buttons: ["Отмена", "Убрать вариант"],
        defaultId: 0,
        cancelId: 0,
      });
      if (result.response !== 1) return null;
      file.definition.styleVariants = file.definition.styleVariants!.filter(
        (item) => item.id !== id,
      );
      const used = new Set(characterAssetIds(file.definition));
      file.images = file.images.filter((image) => used.has(image.id));
      return resourceFileSchema.parse(file);
    },
  );
}
