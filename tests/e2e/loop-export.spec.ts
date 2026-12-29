import { enterWorkbench } from "./workbench";
import { test, expect, _electron as electron } from "@playwright/test";
import { mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import sharp from "sharp";
import { makeFrame, makePage, type Project } from "../../src/shared/model";
import { addVariant } from "../../src/features/frames/variantCommands";

test("animated WebP matches every preview frame, preserves masks and lettering, and cancels without replacing output", async ({}, testInfo) => {
  test.setTimeout(90000);
  const root = await mkdtemp(path.join(os.tmpdir(), "comic-loop-export-"));
  const output = await mkdtemp(path.join(os.tmpdir(), "comic-webp-"));
  const app = await electron.launch({
    args: ["."],
    env: {
      ...process.env,
      COMIC_TEST_ROOT: root,
      COMIC_TEST_EXPORT_ROOT: output,
    },
  });
  try {
    const page = await app.firstWindow();
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page
      .getByRole("button", { name: "＋ Создать комикс", exact: true })
      .click();
    await enterWorkbench(page);
    await expect(
      page.getByRole("heading", { name: "Сценарий", exact: true }),
    ).toBeVisible();
    let project: Project = JSON.parse(
      await readFile(path.join(root, "manifest.json"), "utf8"),
    );
    await app.evaluate(({ dialog }, file) => {
      dialog.showOpenDialog = (async () => ({
        canceled: false,
        filePaths: [file],
      })) as typeof dialog.showOpenDialog;
    }, path.resolve("tests/fixtures/production/art/textured-paper-cutout-shared.png"));
    const art = await page.evaluate(() => window.comics.importImage());
    project.pages = [makePage("page", ["f"], "custom")];
    project.pages[0].background = "#315b74";
    project.pages[0].panelLayouts = {
      f: {
        x: 100,
        y: 200,
        width: 600,
        height: 500,
        shape: "path",
        path: [
          { op: "M", x: 0.1, y: 0.1 },
          { op: "C", x1: 0.3, y1: 0, x2: 0.6, y2: 0, x: 0.9, y: 0.1 },
          { op: "L", x: 0.9, y: 0.9 },
          { op: "L", x: 0.1, y: 0.9 },
          { op: "Z" },
        ],
        borderWidth: 12,
        borderColor: "#171717",
        zIndex: 0,
      },
    };
    project.frames.f = makeFrame({
      id: "f",
      action: "Quiet scene",
      composition: "Side view",
      characterIds: [],
      locationIds: [],
      texts: [{ id: "caption", kind: "caption", text: "STILL TEXT" }],
    });
    project = addVariant(project, "f", art!);
    const overlay = await page.evaluate(async () => {
      const source = document.createElement("canvas");
      source.width = source.height = 10;
      const ctx = source.getContext("2d")!;
      ctx.fillStyle = "#e03030";
      ctx.fillRect(0, 0, 10, 10);
      const blob = await new Promise<Blob>((resolve) =>
        source.toBlob((value) => resolve(value!), "image/png"),
      );
      return (await window.comics.importImage({
        name: "prepared-element.png",
        bytes: new Uint8Array(await blob.arrayBuffer()),
      }))!;
    });
    project.assets[overlay.id] = overlay;
    project.frames.f.variants[0].elements = [
      {
        id: "overlay",
        assetId: overlay.id,
        rect: { x: 0.02, y: 0.4, width: 0.3, height: 0.2 },
        opacity: 1,
        clipToPanel: false,
      },
    ];
    project.frames.f.variants[0].lettering[0].clipToPanel = false;
    project.frames.f.variants[0].lettering[0].rect = {
      x: 0.2,
      y: 0.65,
      width: 0.6,
      height: 0.18,
    };
    project.frames.f.loop = {
      enabled: true,
      duration: 0.8,
      effects: [
        {
          id: "light",
          enabled: true,
          kind: "light",
          intensity: 1,
          cycles: 1,
          phase: 0,
          seed: 3,
          variantId: project.frames.f.activeVariantId,
          region: { x: 0, y: 0, width: 1, height: 1 },
        },
      ],
    };
    project.revision++;
    await page.evaluate((p) => window.comics.saveProject(p), project);
    await page.getByRole("button", { name: "Главная", exact: true }).click();
    await page.getByRole("button", { name: "Продолжить", exact: true }).click();
    await enterWorkbench(page);
    await page
      .getByRole("button", { name: "Экспорт цикла", exact: true })
      .click();
    const dialog = page.getByRole("dialog", {
      name: "Экспорт цикла WebP",
      exact: true,
    });
    await dialog.getByLabel("Высота цикла", { exact: true }).fill("100");
    await dialog.getByLabel("FPS цикла", { exact: true }).selectOption("10");
    await dialog
      .getByLabel("Границы цикла", { exact: true })
      .selectOption("transparent");
    const save = dialog.getByRole("button", {
      name: "Сохранить WebP",
      exact: true,
    });
    await expect(save).toBeEnabled();
    const preview = dialog.getByLabel("Предпросмотр экспортного цикла", {
      exact: true,
    });
    const pixels = () =>
      preview.evaluate((canvas: HTMLCanvasElement) =>
        Array.from(
          canvas
            .getContext("2d")!
            .getImageData(0, 0, canvas.width, canvas.height).data,
        ),
      );
    await expect
      .poll(async () => (await pixels()).some((n) => n !== 0))
      .toBe(true);
    const frames: Buffer[] = [];
    for (let index = 0; index < 8; index++) {
      if (index) {
        await dialog
          .getByLabel("Кадр цикла", { exact: true })
          .press("ArrowRight");
        await expect
          .poll(async () =>
            Buffer.from(await pixels()).equals(frames[index - 1]),
          )
          .toBe(false);
      }
      frames.push(Buffer.from(await pixels()));
    }
    expect(frames[0][3]).toBe(0);
    expect([
      ...frames[0].subarray((50 * 120 + 24) * 4, (50 * 120 + 24) * 4 + 4),
    ]).toEqual([224, 48, 48, 255]);
    expect(frames[0][(50 * 120 + 6) * 4 + 3]).toBe(0);
    await preview.screenshot({
      path: testInfo.outputPath("masked-loop-preview.png"),
    });
    await dialog
      .getByRole("button", { name: "Предпросмотр экспорта", exact: true })
      .click();
    await page.waitForTimeout(1800);
    await dialog
      .getByRole("button", { name: "Остановить предпросмотр", exact: true })
      .click();
    await save.click();
    await expect(dialog.getByRole("status")).toContainText("Сохранено:", {
      timeout: 20000,
    });
    const file = path.join(output, "loop.webp");
    const bytes = await readFile(file);
    await writeFile(testInfo.outputPath("masked-loop.webp"), bytes);
    const metadata = await sharp(bytes, { animated: true }).metadata();
    expect(metadata).toMatchObject({
      width: 120,
      pageHeight: 100,
      pages: 8,
      loop: 0,
      delay: Array(8).fill(100),
      hasAlpha: true,
    });
    expect(
      await sharp(bytes, { animated: true }).ensureAlpha().raw().toBuffer(),
    ).toEqual(Buffer.concat(frames));
    await dialog
      .getByRole("checkbox", { name: "С текстом", exact: true })
      .uncheck();
    await expect(save).toBeEnabled();
    await save.click();
    await expect(dialog.getByRole("status")).toContainText("Сохранено:", {
      timeout: 20000,
    });
    const clean = await readFile(file);
    expect(clean.equals(bytes)).toBe(false);
    await dialog
      .getByLabel("Границы цикла", { exact: true })
      .selectOption("panel");
    await expect(save).toBeEnabled();
    await save.click();
    await expect(dialog.getByRole("status")).toContainText("Сохранено:", {
      timeout: 20000,
    });
    const opaque = await readFile(file);
    const first = await sharp(opaque).ensureAlpha().raw().toBuffer();
    expect([...first.subarray(0, 4)]).toEqual([49, 91, 116, 255]);
    await dialog.getByLabel("Длительность экспорта", { exact: true }).fill("5");
    await dialog.getByLabel("Высота цикла", { exact: true }).fill("160");
    await expect(save).toBeEnabled();
    await save.click();
    await dialog
      .getByRole("button", { name: "Отменить экспорт", exact: true })
      .click();
    await expect(dialog.getByRole("status")).toContainText("Экспорт отменён", {
      timeout: 20000,
    });
    expect(await readFile(file)).toEqual(opaque);
    expect(await readdir(output)).toEqual(["loop.webp"]);
    expect(
      await page.evaluate(async () => {
        try {
          await window.comics.beginLoopExport({
            width: 4096,
            height: 4096,
            fps: 50,
            duration: 60,
          });
          return false;
        } catch {
          return true;
        }
      }),
    ).toBe(true);
    expect(errors).toEqual([]);
  } finally {
    await app.close();
    await rm(root, { recursive: true, force: true });
    await rm(output, { recursive: true, force: true });
  }
});

test("packaged Windows app encodes animated WebP using its bundled Sharp", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "packaged-webp-"));
  const app = await electron.launch({
    executablePath: path.resolve("out/Comic Studio-win32-x64/Comic Studio.exe"),
    args: [`--user-data-dir=${path.join(root, "profile")}`],
    env: { ...process.env, COMIC_TEST_EXPORT_ROOT: root },
  });
  try {
    const page = await app.firstWindow();
    await expect(
      page.getByRole("button", { name: "＋ Создать комикс", exact: true }),
    ).toBeVisible();
    await page.evaluate(async () => {
      const id = (await window.comics.beginLoopExport({
        width: 8,
        height: 8,
        fps: 10,
        duration: 0.2,
      }))!;
      for (let i = 0; i < 2; i++) {
        const pixels = new Uint8Array(8 * 8 * 4).fill(255);
        for (let p = 0; p < pixels.length; p += 4) pixels[p] = i * 120;
        await window.comics.appendLoopFrame(id, i, pixels);
      }
      await window.comics.finishLoopExport(id);
    });
    expect(
      await sharp(await readFile(path.join(root, "loop.webp")), {
        animated: true,
      }).metadata(),
    ).toMatchObject({ pages: 2, loop: 0, delay: [100, 100] });
  } finally {
    await app.close();
    await rm(root, { recursive: true, force: true });
  }
});
