import { mkdir, readFile } from "node:fs/promises";
import path from "node:path";
import type { Project } from "../../shared/model";
import { projectSchema } from "../../shared/projectSchema";
import { atomicWrite } from "./atomicWrite";
export class ProjectRepository {
  private queues = new Map<string, Promise<void>>();
  private revisions = new Map<string, number>();
  async create(root: string, project: Project) {
    await mkdir(path.join(root, "assets"), { recursive: true });
    await this.save(root, project);
  }
  async load(root: string): Promise<Project> {
    let last: unknown;
    for (const name of ["manifest.json", "manifest.previous.json"])
      try {
        const p = projectSchema.parse(
          JSON.parse(await readFile(path.join(root, name), "utf8")),
        );
        this.revisions.set(root, p.revision);
        return p;
      } catch (e) {
        last = e;
      }
    throw Error(`Не удалось открыть проект: ${String(last)}`);
  }
  async save(root: string, project: Project): Promise<void> {
    const snapshot = projectSchema.parse(structuredClone(project));
    const work = (this.queues.get(root) ?? Promise.resolve())
      .catch(() => {})
      .then(async () => {
        if (snapshot.revision < (this.revisions.get(root) ?? -1))
          throw Error("STALE_REVISION: проект на диске новее");
        let backup: string | undefined;
        let current: Project | undefined;
        try {
          current = projectSchema.parse(
            JSON.parse(
              await readFile(path.join(root, "manifest.json"), "utf8"),
            ),
          );
          backup = path.join(root, "manifest.previous.json");
        } catch {}
        if (
          current &&
          (snapshot.revision < current.revision ||
            (snapshot.revision === current.revision &&
              JSON.stringify(snapshot) !== JSON.stringify(current)))
        )
          throw Error(
            "STALE_REVISION: другая версия уже сохранена. Откройте проект заново.",
          );
        await atomicWrite(
          path.join(root, "manifest.json"),
          JSON.stringify(snapshot, null, 2),
          backup,
        );
        this.revisions.set(root, snapshot.revision);
      });
    this.queues.set(root, work);
    return work;
  }
}
