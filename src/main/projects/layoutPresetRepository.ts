import { mkdir, readFile } from "node:fs/promises";
import path from "node:path";
import { z } from "zod";
import type { LayoutPreset } from "../../shared/model";
import { layoutPresetSchema } from "../../shared/projectSchema";
import { atomicWrite } from "./atomicWrite";
export class LayoutPresetRepository {
  private queue: Promise<void> = Promise.resolve();
  constructor(private root: string) {}
  async list(): Promise<LayoutPreset[]> {
    try {
      return z
        .array(layoutPresetSchema)
        .parse(
          JSON.parse(
            await readFile(path.join(this.root, "layouts.json"), "utf8"),
          ),
        );
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code === "ENOENT") return [];
      throw e;
    }
  }
  async save(input: LayoutPreset) {
    const preset = layoutPresetSchema.parse(input);
    const work = this.queue
      .catch(() => {})
      .then(async () => {
        const saved = await this.list();
        const list = [...saved.filter((p) => p.id !== preset.id), preset];
        await mkdir(this.root, { recursive: true });
        await atomicWrite(
          path.join(this.root, "layouts.json"),
          JSON.stringify(list, null, 2),
        );
      });
    this.queue = work;
    await work;
    return preset;
  }
}
