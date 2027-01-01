import { afterEach, expect, it, vi } from "vitest";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";

const fake = vi.hoisted(() => ({ profile: "" }));
vi.mock("electron", () => ({ app: { getPath: () => fake.profile } }));
import {
  configuredDataRoot,
  libraryRoot,
  projectsRoot,
  projectRegistryFile,
  ideasFile,
} from "./dataPaths";

const folders: string[] = [];
afterEach(() => {
  vi.unstubAllEnvs();
  for (const folder of folders.splice(0))
    rmSync(folder, { recursive: true, force: true });
});

it("uses the configured root for libraries, projects and catalog", () => {
  fake.profile = mkdtempSync(path.join(os.tmpdir(), "comic-data-paths-"));
  folders.push(fake.profile);
  vi.stubEnv("COMICS_DATA_ROOT", "");
  vi.stubEnv("COMIC_TEST_ROOT", "");
  const root = path.join(fake.profile, "storage");
  writeFileSync(
    path.join(fake.profile, "data-location.json"),
    JSON.stringify({ schemaVersion: 1, root }),
  );
  expect(libraryRoot()).toBe(path.join(root, "library"));
  expect(projectsRoot()).toBe(path.join(root, "projects"));
  expect(projectRegistryFile()).toBe(
    path.join(root, "catalog", "projects.json"),
  );
  expect(ideasFile()).toBe(path.join(root, "library", "stories", "ideas.json"));
  vi.stubEnv("COMICS_DATA_ROOT", "relative/path");
  expect(configuredDataRoot).toThrow();
});
