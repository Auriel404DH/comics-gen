import { ipcMain } from "electron";
import { scriptSchema } from "../../shared/scriptSchema";
import type { ScriptOwner } from "../../shared/bridge";
import { scanProjects } from "./scanProjects";
export function registerScriptIpc() {
  ipcMain.handle("script:inspect", async (_e, text: string) => {
    if (typeof text !== "string" || text.length > 10_000_000)
      throw Error("Сценарий слишком большой или имеет неверный формат");
    const document = scriptSchema.parse(JSON.parse(text));
    const result = await scanProjects(async (p, root) =>
      p.script?.scenarioId === document.scenarioId
        ? ({
            root,
            id: p.id,
            title: p.story.title,
            status: p.library.status,
          } satisfies ScriptOwner)
        : undefined,
    );
    return { document, ...result };
  });
}
