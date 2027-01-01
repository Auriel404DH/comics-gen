import { ipcMain } from "electron";
import path from "node:path";
import { libraryRoot } from "../dataPaths";
import { readCatalog, writeCatalog } from "../catalogs/catalogFiles";
import { seriesSchema } from "../../shared/publicationSchema";

const folder = () => path.join(libraryRoot(), "series", "entries");
const listSeries = () =>
  readCatalog(folder(), seriesSchema, (series) => series.id);
let writes: Promise<unknown> = Promise.resolve();
export function registerSeriesIpc() {
  ipcMain.handle("series:list", listSeries);
  ipcMain.handle("series:save", (_event, raw: unknown) => {
    const draft = seriesSchema.parse(raw);
    const work = writes
      .catch(() => {})
      .then(async () => {
        const current = (await listSeries()).find(
          (series) => series.id === draft.id,
        );
        if (current && current.revision !== draft.revision)
          throw Error(
            "Серия уже обновлена. Загрузите актуальную версию перед сохранением.",
          );
        const saved = { ...draft, revision: (current?.revision ?? 0) + 1 };
        await writeCatalog(folder(), saved.id, saved);
        return saved;
      });
    writes = work;
    return work;
  });
}
