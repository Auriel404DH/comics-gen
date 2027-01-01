import { writeFile, rename, copyFile, rm } from "node:fs/promises";
import { randomUUID } from "node:crypto";
export async function atomicWrite(
  file: string,
  data: string | Uint8Array,
  backup?: string,
): Promise<void> {
  const temp = `${file}.${randomUUID()}.tmp`;
  try {
    await writeFile(temp, data, "utf8");
    if (backup)
      try {
        await copyFile(file, backup);
      } catch (e) {
        if ((e as NodeJS.ErrnoException).code !== "ENOENT") throw e;
      }
    await rename(temp, file);
  } finally {
    await rm(temp, { force: true });
  }
}
