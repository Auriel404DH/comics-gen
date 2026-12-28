import { afterEach, expect, it, vi } from "vitest";
import { mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
const fake = vi.hoisted(() => ({
  destination: "",
  handlers: new Map<string, (...args: any[]) => any>(),
}));
vi.mock("electron", () => ({
  ipcMain: {
    handle: (name: string, handler: (...args: any[]) => any) =>
      fake.handlers.set(name, handler),
  },
  dialog: {
    showOpenDialog: async () => ({
      canceled: false,
      filePaths: [fake.destination],
    }),
  },
}));
import { registerAssetIpc } from "./assetIpc";
import { createProject } from "../../shared/model";
import { repository, setActiveRoot } from "../projects/projectSession";
let root: string;
afterEach(async () => {
  fake.handlers.clear();
  setActiveRoot("");
  if (root) await rm(root, { recursive: true, force: true });
});
it("exports ordered files with reference purposes and retains the legacy bundle call", async () => {
  root = await mkdtemp(path.join(os.tmpdir(), "comic-prompt-bundle-"));
  fake.destination = root;
  const projectRoot = path.join(root, "project"),
    p = createProject();
  p.assets.ref = {
    id: "ref",
    path: "assets/ref.png",
    mime: "image/png",
    width: 1,
    height: 1,
  };
  await repository.create(projectRoot, p);
  await writeFile(path.join(projectRoot, "assets/ref.png"), "existing bytes");
  setActiveRoot(projectRoot);
  registerAssetIpc();
  const invoke = fake.handlers.get("prompt:bundle")!;
  await invoke(
    null,
    "Visual prompt",
    ["ref", "ref"],
    [
      {
        assetId: "ref",
        role: "character",
        entityId: "hero",
        priority: 90,
        instruction: "Appearance only.",
      },
    ],
  );
  const folder = (await readdir(root)).find((name) =>
    name.startsWith("request-"),
  )!;
  const refs = JSON.parse(
    await readFile(path.join(root, folder, "references.json"), "utf8"),
  );
  expect(refs).toEqual([
    {
      id: "ref",
      file: "refs/ref.png",
      role: "character",
      entityId: "hero",
      priority: 90,
      instruction: "Appearance only.",
    },
  ]);
  expect(await readFile(path.join(root, folder, refs[0].file), "utf8")).toBe(
    "existing bytes",
  );
  await invoke(null, "Legacy prompt", []);
  await expect(invoke(null, "Invalid", ["../outside"])).rejects.toThrow();
});
