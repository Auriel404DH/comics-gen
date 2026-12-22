import { it, expect, afterEach } from "vitest";
import { mkdtemp, rm, mkdir, readFile, writeFile } from "node:fs/promises";
import { createWriteStream } from "node:fs";
import { pipeline } from "node:stream/promises";
import yazl from "yazl";
import os from "node:os";
import path from "node:path";
import { ProjectRepository } from "./projectRepository";
import { createProject } from "../../shared/model";
import {
  writeProjectArchive,
  readProjectArchive,
  validateArchivePath,
} from "./projectArchive";
const dirs: string[] = [];
afterEach(async () => {
  for (const d of dirs.splice(0)) await rm(d, { recursive: true, force: true });
});
it("opens a portable project after the source directory is gone", async () => {
  const base = await mkdtemp(path.join(os.tmpdir(), "comic-archive-"));
  dirs.push(base);
  const source = path.join(base, "source");
  const p = createProject();
  await new ProjectRepository().create(source, p);
  await writeProjectArchive(source, path.join(base, "story.comicproj"));
  await rm(source, { recursive: true });
  const restored = await readProjectArchive(
    path.join(base, "story.comicproj"),
    path.join(base, "restored"),
  );
  expect(restored.id).toBe(p.id);
});
it.each([
  "../escape",
  "C:/escape",
  "\\\\host\\share",
  "/root",
  "assets/../../escape",
  "assets/a:bad",
])("rejects unsafe ZIP entry %s", (name) =>
  expect(() => validateArchivePath(name)).toThrow(),
);
it("rejects a damaged ZIP entry even when its JSON is still parseable", async () => {
  const base = await mkdtemp(path.join(os.tmpdir(), "comic-crc-"));
  dirs.push(base);
  const source = path.join(base, "damaged.comicproj");
  const zip = new yazl.ZipFile();
  zip.addBuffer(Buffer.from(JSON.stringify(createProject())), "manifest.json", {
    compress: false,
  });
  const done = pipeline(zip.outputStream, createWriteStream(source));
  zip.end();
  await done;
  const bytes = await readFile(source);
  const index = bytes.indexOf(Buffer.from("Untitled story"));
  expect(index).toBeGreaterThan(0);
  bytes[index] = 88;
  await writeFile(source, bytes);
  await expect(
    readProjectArchive(source, path.join(base, "restored")),
  ).rejects.toThrow();
});
it("rejects invalid image content even if the archive checksum is valid", async () => {
  const base = await mkdtemp(path.join(os.tmpdir(), "comic-image-invalid-"));
  dirs.push(base);
  const source = path.join(base, "source");
  const p = createProject();
  p.assets.bad = {
    id: "bad",
    path: "assets/bad.png",
    mime: "image/png",
    width: 10,
    height: 10,
  };
  await new ProjectRepository().create(source, p);
  await writeFile(path.join(source, "assets/bad.png"), "not an image");
  const archive = path.join(base, "bad.comicproj");
  await writeProjectArchive(source, archive);
  await expect(
    readProjectArchive(archive, path.join(base, "restored")),
  ).rejects.toThrow();
});
