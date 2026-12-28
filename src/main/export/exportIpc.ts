import { ipcMain, dialog } from "electron";
import { mkdir, writeFile, realpath } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { registerLoopExportIpc } from "./loopExportIpc";
export function registerExportIpc() {
  registerLoopExportIpc();
  const destinations = new Map<string, string>();
  ipcMain.handle("export:choose", async () => {
    const r = process.env.COMIC_TEST_EXPORT_ROOT
      ? { canceled: false, filePaths: [process.env.COMIC_TEST_EXPORT_ROOT] }
      : await dialog.showOpenDialog({
          title: "Папка экспорта PNG",
          properties: ["openDirectory", "createDirectory"],
        });
    if (r.canceled) return null;
    await mkdir(r.filePaths[0], { recursive: true });
    const token = randomUUID();
    destinations.set(token, await realpath(r.filePaths[0]));
    return token;
  });
  ipcMain.handle(
    "export:write",
    async (
      _e,
      token: string,
      relative: string,
      raw: Uint8Array,
      overwrite: boolean,
    ) => {
      const root = destinations.get(token);
      if (
        !root ||
        !/^(pages|frames)\/(with-text|without-text)\/page-\d+(-frame-\d+)?\.png$/.test(
          relative,
        )
      )
        throw Error("Неверный путь экспорта");
      const data = Buffer.from(raw);
      if (
        !data
          .subarray(0, 8)
          .equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
      )
        throw Error("Ожидался PNG");
      const target = path.join(root, relative);
      await mkdir(path.dirname(target), { recursive: true });
      const parent = await realpath(path.dirname(target));
      if (!parent.toLowerCase().startsWith((root + path.sep).toLowerCase()))
        throw Error("Папка экспорта содержит внешнюю ссылку");
      try {
        await writeFile(target, data, { flag: overwrite ? "w" : "wx" });
        return "saved";
      } catch (e) {
        if (!overwrite && (e as NodeJS.ErrnoException).code === "EEXIST")
          return "skipped";
        throw e;
      }
    },
  );
}
