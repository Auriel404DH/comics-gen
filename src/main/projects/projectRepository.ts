import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import type { Project } from "../../shared/model";
import { projectSchema } from "../../shared/projectSchema";
import { atomicWrite } from "./atomicWrite";
import { migrateProject } from "../../shared/migrateProject";
async function preserveOriginal(file: string, bytes: string | undefined) {
  if (!bytes) return;
  try {
    await writeFile(file, bytes, { flag: "wx" });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
  }
}
export class ProjectRepository {
  private queues = new Map<string, Promise<void>>();
  private revisions = new Map<string, number>();
  private recovered = new Set<string>();
  private async readCurrent(root: string) {
    try {
      const bytes = await readFile(path.join(root, "manifest.json"), "utf8");
      const raw = JSON.parse(bytes);
      return {
        current: migrateProject(raw),
        backup: path.join(root, "manifest.previous.json"),
        legacyBytes: raw.schemaVersion === 1 ? bytes : undefined,
        chatBytes: raw.chat ? bytes : undefined,
      };
    } catch (e) {
      const invalid =
        e instanceof SyntaxError ||
        (e instanceof Error && e.name === "ZodError");
      if (
        (e as NodeJS.ErrnoException).code !== "ENOENT" &&
        !(this.recovered.has(root) && invalid)
      )
        throw e;
      return { current: undefined, backup: undefined, legacyBytes: undefined };
    }
  }
  async create(root: string, project: Project) {
    await mkdir(path.join(root, "assets"), { recursive: true });
    await this.save(root, project);
  }
  async load(root: string): Promise<Project> {
    let last: unknown;
    for (const name of ["manifest.json", "manifest.previous.json"])
      try {
        const p = migrateProject(
          JSON.parse(await readFile(path.join(root, name), "utf8")),
        );
        this.revisions.set(root, p.revision);
        if (name === "manifest.previous.json") this.recovered.add(root);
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
        const { current, backup, legacyBytes, chatBytes } =
          await this.readCurrent(root);
        if (
          current &&
          (snapshot.revision < current.revision ||
            (snapshot.revision === current.revision &&
              JSON.stringify(snapshot) !== JSON.stringify(current)))
        )
          throw Error(
            "STALE_REVISION: другая версия уже сохранена. Откройте проект заново.",
          );
        await preserveOriginal(
          path.join(root, "manifest.v1.json"),
          legacyBytes,
        );
        await preserveOriginal(
          path.join(root, "manifest.pre-context.json"),
          chatBytes,
        );
        await atomicWrite(
          path.join(root, "manifest.json"),
          JSON.stringify(snapshot, null, 2),
          backup,
        );
        this.revisions.set(root, snapshot.revision);
        this.recovered.delete(root);
      });
    this.queues.set(root, work);
    return work;
  }
}
