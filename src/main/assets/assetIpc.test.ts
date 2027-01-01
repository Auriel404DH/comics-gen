import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { tmpdir } from "node:os";
import { createProject } from "../../shared/model";
import {
  resourceFileSchema,
  requireResourceImages,
} from "../../shared/resourceSchema";
import sharp from "sharp";

const fake = vi.hoisted(() => ({
  handlers: new Map<string, (...args: any[]) => any>(),
  choose: vi.fn(),
  open: vi.fn(),
  copy: vi.fn(),
  reveal: vi.fn(),
  profile: "",
}));
vi.mock("electron", () => ({
  app: { getPath: () => fake.profile },
  ipcMain: {
    handle: (name: string, handler: (...args: any[]) => any) =>
      fake.handlers.set(name, handler),
  },
  dialog: { showOpenDialog: fake.choose },
  shell: { openPath: fake.open, showItemInFolder: fake.reveal },
  nativeImage: {},
  clipboard: { writeText: fake.copy },
}));
import { registerAssetIpc } from "./assetIpc";
import { repository, setActiveRoot } from "../projects/projectSession";

let root: string;
const bundle = (ids: string[]) =>
  fake.handlers.get("prompt:bundle")!(null, "Draw this page.", ids);

beforeEach(async () => {
  root = await mkdtemp(path.join(tmpdir(), "comic-prompt-bundle-"));
  fake.profile = root;
  const projectRoot = path.join(root, "project");
  setActiveRoot(projectRoot);
  const project = createProject();
  project.assets.ref = {
    id: "ref",
    path: "assets/ref.webp",
    previewPath: "assets/ref-preview.png",
    mime: "image/webp",
    width: 10,
    height: 10,
  };
  project.assets.original = {
    id: "original",
    path: "assets/original.jpg",
    mime: "image/jpeg",
    width: 10,
    height: 10,
  };
  await repository.create(projectRoot, project);
  await writeFile(
    path.join(projectRoot, "assets/ref-preview.png"),
    "preview bytes",
  );
  await writeFile(
    path.join(projectRoot, "assets/original.jpg"),
    "original bytes",
  );
  fake.choose.mockResolvedValue({ canceled: false, filePaths: [root] });
  fake.open.mockResolvedValue("");
  registerAssetIpc();
});

afterEach(async () => {
  fake.handlers.clear();
  vi.clearAllMocks();
  setActiveRoot("");
  await rm(root, { recursive: true, force: true });
});

it("exports actual unique images beside the prompt and opens the complete bundle", async () => {
  fake.open.mockImplementation(async (destination: string) => {
    expect(await readFile(path.join(destination, "prompt.txt"), "utf8")).toBe(
      "Draw this page.",
    );
    expect(await readFile(path.join(destination, "ref.png"), "utf8")).toBe(
      "preview bytes",
    );
    expect(await readFile(path.join(destination, "original.jpg"), "utf8")).toBe(
      "original bytes",
    );
    expect(
      JSON.parse(
        await readFile(path.join(destination, "references.json"), "utf8"),
      ),
    ).toEqual([
      { id: "ref", file: "ref.png" },
      { id: "original", file: "original.jpg" },
    ]);
    expect((await readdir(destination)).sort()).toEqual([
      "original.jpg",
      "prompt.txt",
      "ref.png",
      "references.json",
    ]);
    return "";
  });
  await bundle(["ref", "original", "ref"]);
  expect(fake.open).toHaveBeenCalledOnce();
});

it("does not export or open a folder after cancellation", async () => {
  fake.choose.mockResolvedValue({ canceled: true, filePaths: [] });
  await bundle(["ref"]);
  expect(await readdir(root)).toEqual(["project"]);
  expect(fake.open).not.toHaveBeenCalled();
});

it("rejects missing references and unsafe IDs before creating a bundle", async () => {
  await expect(bundle(["missing"])).rejects.toThrow("missing");
  await expect(bundle(["../ref"])).rejects.toThrow();
  await rm(path.join(root, "project/assets/ref-preview.png"));
  await expect(bundle(["ref"])).rejects.toThrow();
  expect(await readdir(root)).toEqual(["project"]);
  expect(fake.open).not.toHaveBeenCalled();
});

it("supports text-only requests and reports the saved location if opening fails", async () => {
  fake.open.mockResolvedValue("Cannot open folder");
  await expect(bundle([])).rejects.toThrow("Пакет сохранён в");
  const destination = fake.open.mock.calls[0][0];
  expect(await readFile(path.join(destination, "prompt.txt"), "utf8")).toBe(
    "Draw this page.",
  );
  expect(await readdir(destination)).toEqual(["prompt.txt", "references.json"]);
});

it("exports the project style snapshot as a file with embedded images and reveals it", async () => {
  const projectRoot = path.join(root, "project");
  const project = await repository.load(projectRoot);
  project.style.name = "Project snapshot, not the current library version";
  project.style.exampleAssetIds = ["ref"];
  project.style.referenceNotes = {
    ref: {
      role: "linework",
      take: "Broken pencil marks",
      ignore: "Cast",
      status: "primary",
    },
  };
  project.revision++;
  await repository.save(projectRoot, project);
  const image = await sharp({
    create: { width: 10, height: 20, channels: 3, background: "#ccc" },
  })
    .png()
    .toBuffer();
  await writeFile(path.join(projectRoot, "assets/ref.webp"), image);
  await fake.handlers.get("prompt:export-style")!(null);
  expect(fake.reveal).toHaveBeenCalledOnce();
  const filename = fake.reveal.mock.calls[0][0];
  expect(filename).toMatch(/\.style\.json$/);
  expect(path.relative(projectRoot, filename)).toMatch(/^exports[\\/]/);
  const file = resourceFileSchema.parse(
    JSON.parse(await readFile(filename, "utf8")),
  );
  requireResourceImages(project.style.exampleAssetIds, file.images);
  expect(file.kind).toBe("style");
  expect(file.definition).toEqual(project.style);
  expect(file.images.map((item) => item.id)).toEqual(["ref"]);
  const embedded = Buffer.from(file.images[0].dataUrl.split(",")[1], "base64");
  expect(await sharp(embedded).metadata()).toMatchObject({
    format: "png",
    width: 10,
    height: 20,
  });
  expect(fake.choose).not.toHaveBeenCalled();
  expect(fake.open).not.toHaveBeenCalled();
  expect(fake.copy).not.toHaveBeenCalled();
});

it("does not reveal a partial file if a style reference is missing or unreadable", async () => {
  const projectRoot = path.join(root, "project");
  const project = await repository.load(projectRoot);
  project.style.exampleAssetIds = ["ref"];
  project.revision++;
  await repository.save(projectRoot, project);
  await expect(
    fake.handlers.get("prompt:export-style")!(null),
  ).rejects.toThrow();
  await writeFile(path.join(projectRoot, "assets/ref.webp"), "not an image");
  await expect(
    fake.handlers.get("prompt:export-style")!(null),
  ).rejects.toThrow();
  expect(fake.copy).not.toHaveBeenCalled();
  expect(fake.reveal).not.toHaveBeenCalled();
  expect(await readdir(projectRoot)).not.toContain("exports");
});
