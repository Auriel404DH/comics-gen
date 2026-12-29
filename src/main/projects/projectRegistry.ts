import { app } from "electron";
import { mkdir, readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { atomicWrite } from "./atomicWrite";
export const comicsRoot = () => process.env.COMIC_TEST_ROOT || "C:\\comics";
const registryFile = () =>
  path.join(app.getPath("userData"), "comic-library.json");
type Registry = Record<string, { openedAt: string }>;
async function registry(): Promise<Registry> {
  try {
    return JSON.parse(await readFile(registryFile(), "utf8"));
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT") return {};
    throw e;
  }
}
export async function rememberProject(root: string) {
  const records = await registry();
  records[path.resolve(root)] = { openedAt: new Date().toISOString() };
  await mkdir(app.getPath("userData"), { recursive: true });
  await atomicWrite(registryFile(), JSON.stringify(records, null, 2));
}
export async function forgetProjects(roots: string[]) {
  const records = await registry();
  for (const root of roots) delete records[path.resolve(root)];
  await atomicWrite(registryFile(), JSON.stringify(records, null, 2));
}
export async function knownRoots() {
  const records = await registry();
  let children: string[] = [];
  try {
    children = (await readdir(comicsRoot(), { withFileTypes: true }))
      .filter((e) => e.isDirectory() && !e.name.startsWith("."))
      .map((e) => path.join(comicsRoot(), e.name));
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code !== "ENOENT") throw e;
  }
  return {
    records,
    roots: [...new Set([...Object.keys(records), ...children])],
  };
}
