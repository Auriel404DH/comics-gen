import { app } from "electron";
import { readFileSync, existsSync } from "node:fs";
import path from "node:path";
import { z } from "zod";

const locationSchema = z
  .object({
    schemaVersion: z.literal(1),
    root: z
      .string()
      .refine(path.isAbsolute, "Путь хранилища должен быть абсолютным"),
  })
  .strict();
export function configuredDataRoot(): string | undefined {
  if (process.env.COMICS_DATA_ROOT)
    return locationSchema.parse({
      schemaVersion: 1,
      root: process.env.COMICS_DATA_ROOT,
    }).root;
  try {
    return locationSchema.parse(
      JSON.parse(
        readFileSync(
          path.join(app.getPath("userData"), "data-location.json"),
          "utf8",
        ).replace(/^\uFEFF/, ""),
      ),
    ).root;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return undefined;
    throw error;
  }
}
export const libraryRoot = () => {
  const root = configuredDataRoot();
  return root ? path.join(root, "library") : app.getPath("userData");
};
export const projectsRoot = () => {
  if (process.env.COMIC_TEST_ROOT) return process.env.COMIC_TEST_ROOT;
  const root = configuredDataRoot();
  return root ? path.join(root, "projects") : "C:\\comics";
};
export const projectRegistryFile = () => {
  const root = configuredDataRoot();
  return root
    ? path.join(root, "catalog", "projects.json")
    : path.join(app.getPath("userData"), "comic-library.json");
};
export const ideasFile = () => {
  const root = configuredDataRoot();
  return root
    ? path.join(root, "library", "stories", "ideas.json")
    : path.join(app.getPath("userData"), "ideas.json");
};
export const projectExportsRoot = (projectId: string, projectRoot: string) => {
  const root = configuredDataRoot();
  return root
    ? path.join(root, "exports", projectId)
    : path.join(projectRoot, "exports");
};
export const bundledStylesRoot = (fallback: string) => {
  const root = configuredDataRoot();
  const bundled = root && path.join(root, "library", "styles", "bundled");
  return bundled && existsSync(path.join(bundled, "index.json"))
    ? bundled
    : fallback;
};
