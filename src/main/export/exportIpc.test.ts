import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
  mkdtemp,
  mkdir,
  writeFile,
  readFile,
  rm,
  stat,
} from "node:fs/promises";
import path from "node:path";
import { tmpdir } from "node:os";
import sharp from "sharp";
import { createProject } from "../../shared/model";
import { newTextLayer } from "../../shared/pageLettering";
import { ensureCover } from "../../shared/publication";
const fake = vi.hoisted(() => ({
  root: "",
  save: "",
  files: [] as string[],
  images: [] as Buffer[],
  handlers: new Map<string, (...args: any[]) => any>(),
}));
vi.mock("electron", () => ({
  ipcMain: {
    handle: (name: string, handler: (...args: any[]) => any) =>
      fake.handlers.set(name, handler),
  },
  dialog: {
    showSaveDialog: async () => ({ canceled: !fake.save, filePath: fake.save }),
  },
}));
vi.mock("../assets/assetIpc", () => ({
  resolveAsset: async (relative: string) => path.join(fake.root, relative),
}));
vi.mock("./videoExport", () => ({
  exportScrollVideo: async (files: string[], target: string) => {
    fake.files = files;
    fake.images = await Promise.all(files.map((file) => readFile(file)));
    return target;
  },
}));
import { registerExportIpc } from "./exportIpc";
import { repository, setActiveRoot } from "../projects/projectSession";

beforeEach(async () => {
  fake.root = await mkdtemp(path.join(tmpdir(), "comic-lettering-test-"));
  fake.save = "";
  fake.files = [];
  fake.images = [];
  await mkdir(path.join(fake.root, "assets"));
  const image = await sharp({
    create: { width: 800, height: 1200, channels: 3, background: "#87ab91" },
  })
    .png()
    .toBuffer();
  await writeFile(path.join(fake.root, "assets/source.png"), image);
  const project = createProject();
  project.assets.source = {
    id: "source",
    path: "assets/source.png",
    mime: "image/png",
    width: 800,
    height: 1200,
  };
  project.pages = [
    {
      id: "page-one",
      prompts: [],
      activeVersionId: "v1",
      versions: [
        {
          id: "v1",
          assetId: "source",
          createdAt: new Date().toISOString(),
          approved: true,
          textMode: "overlay",
          textLayers: [newTextLayer("line")],
        },
      ],
    },
  ];
  await repository.create(fake.root, project);
  setActiveRoot(fake.root);
  registerExportIpc();
});
afterEach(async () => {
  fake.handlers.clear();
  setActiveRoot("");
  await rm(fake.root, { recursive: true, force: true });
});

it("exports the stored text layer and refuses to overwrite the source", async () => {
  const source = await readFile(path.join(fake.root, "assets/source.png"));
  const exportImage = fake.handlers.get("page:export-image")!;
  expect(await exportImage(null, "page-one")).toBe(false);
  fake.save = path.join(fake.root, "result.png");
  expect(await exportImage(null, "page-one")).toBe(true);
  expect(await readFile(fake.save)).not.toEqual(source);
  fake.save = path.join(fake.root, "assets/source.png");
  await expect(exportImage(null, "page-one")).rejects.toThrow("отдельно");
  expect(await readFile(fake.save)).toEqual(source);
});

it("composites text for video and removes temporary images after export", async () => {
  fake.save = path.join(fake.root, "video.mp4");
  const event = { sender: { once: vi.fn(), removeListener: vi.fn() } };
  expect(await fake.handlers.get("video:export")!(event, 120)).toBe(fake.save);
  expect(fake.images).toHaveLength(1);
  expect(fake.images[0]).not.toEqual(
    await readFile(path.join(fake.root, "assets/source.png")),
  );
  await expect(stat(fake.files[0])).rejects.toThrow();
});

it("keeps cover inclusion independent and requires approval only when it enters video", async () => {
  const project = await repository.load(fake.root);
  const cover = ensureCover(project);
  cover.versions = [
    {
      id: "cover-v1",
      assetId: "source",
      createdAt: new Date().toISOString(),
      approved: false,
    },
  ];
  cover.activeVersionId = "cover-v1";
  project.revision++;
  await repository.save(fake.root, project);
  fake.save = path.join(fake.root, "video.mp4");
  const event = { sender: { once: vi.fn(), removeListener: vi.fn() } };
  await fake.handlers.get("video:export")!(event, 120);
  expect(fake.images).toHaveLength(1);
  project.coverSettings!.includeVideo = true;
  project.revision++;
  await repository.save(fake.root, project);
  await expect(fake.handlers.get("video:export")!(event, 120)).rejects.toThrow(
    "Утвердите",
  );
  cover.versions[0].approved = true;
  project.revision++;
  await repository.save(fake.root, project);
  await fake.handlers.get("video:export")!(event, 120);
  expect(fake.images).toHaveLength(2);
  expect(fake.images[0]).toEqual(
    await readFile(path.join(fake.root, "assets/source.png")),
  );
});
