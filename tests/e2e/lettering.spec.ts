import { test, expect, _electron as electron } from "@playwright/test";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import sharp from "sharp";
import { makeFrame, makePage, type Project } from "../../src/shared/model";
import { addVariant } from "../../src/features/frames/variantCommands";
import { enterWorkbench } from "./workbench";

test("text-sized bubbles and four tail sides preserve text pixels in PNG export", async ({}, testInfo) => {
  test.setTimeout(90000);
  const root = await mkdtemp(path.join(os.tmpdir(), "comic-lettering-"));
  const output = await mkdtemp(
    path.join(os.tmpdir(), "comic-lettering-export-"),
  );
  const app = await electron.launch({
    args: ["."],
    env: { ...process.env, COMIC_TEST_ROOT: root },
  });
  const manifest = async (): Promise<Project> =>
    JSON.parse(await readFile(path.join(root, "manifest.json"), "utf8"));
  try {
    const page = await app.firstWindow();
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page
      .getByRole("button", { name: "＋ Создать комикс", exact: true })
      .click();
    await enterWorkbench(page);
    let seed = await manifest();
    const asset = await page.evaluate(async () => {
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 100;
      const context = canvas.getContext("2d")!;
      context.fillStyle = "#456775";
      context.fillRect(0, 0, 100, 100);
      const blob = await new Promise<Blob>((resolve) =>
        canvas.toBlob((blob) => resolve(blob!), "image/png"),
      );
      return (await window.comics.importImage({
        name: "background.png",
        bytes: new Uint8Array(await blob.arrayBuffer()),
      }))!;
    });
    const ids = ["top", "bottom", "left", "right"];
    const tips = [
      { x: 0.35, y: 0.12 },
      { x: 0.45, y: 0.9 },
      { x: 0.05, y: 0.45 },
      { x: 0.9, y: 0.45 },
    ];
    const ys = [32, 360, 760, 1160];
    seed.pages = [makePage("page", ids, "custom")];
    seed.pages[0].panelLayouts = {};
    ids.forEach((id, i) => {
      seed.pages[0].panelLayouts![id] = {
        x: 32,
        y: ys[i],
        width: 1016,
        height: i === 0 ? 171 : 360,
        shape: "rectangle",
        borderWidth: 0,
        borderColor: "#171717",
        zIndex: i,
      };
      seed.frames[id] = makeFrame({
        id,
        action: "Wait",
        composition: "Side view",
        characterIds: [],
        locationIds: [],
        texts: [{ id: `text-${id}`, kind: "dialogue", text: "Nice catch." }],
      });
      seed = addVariant(seed, id, asset);
      const text = seed.frames[id].variants[0].lettering[0];
      text.rect =
        i === 0
          ? { x: 0.08, y: 0.58, width: 0.78, height: 0.23 }
          : { x: 0.3, y: 0.35, width: 0.3, height: 0.2 };
      text.tail = tips[i];
    });
    seed.revision++;
    await page.evaluate((project) => window.comics.saveProject(project), seed);
    async function reopen() {
      await page.getByRole("button", { name: "Главная", exact: true }).click();
      await page
        .getByRole("button", { name: "Продолжить", exact: true })
        .click();
      await enterWorkbench(page);
      await page
        .getByRole("button", { name: "Страница 1", exact: false })
        .first()
        .click();
    }
    await reopen();
    await page
      .getByRole("button", { name: /Кадр 1/ })
      .first()
      .click();
    await page
      .getByRole("button", { name: "Реплика 1:", exact: false })
      .click();
    await page
      .getByRole("button", { name: "Подогнать под текст", exact: true })
      .click();
    await expect
      .poll(
        async () =>
          (await manifest()).frames.top.variants[0].lettering[0].rect.width,
      )
      .toBeLessThan(0.3);
    const fitted = await manifest();
    expect(fitted.frames.top.variants[0].lettering[0].tail).toEqual(tips[0]);
    const width = fitted.frames.top.variants[0].lettering[0].rect.width;
    await reopen();
    expect(
      (await manifest()).frames.top.variants[0].lettering[0].rect.width,
    ).toBe(width);
    await page.screenshot({ path: testInfo.outputPath("speech-bubbles.png") });
    async function exportPng(folder: string) {
      await app.evaluate(({ dialog }, folder) => {
        dialog.showOpenDialog = (async () => ({
          canceled: false,
          filePaths: [folder],
        })) as typeof dialog.showOpenDialog;
      }, folder);
      await page
        .getByRole("button", { name: "Экспорт PNG", exact: true })
        .click();
      await page
        .getByRole("button", { name: "Экспортировать", exact: true })
        .click();
      await expect(page.locator(".modal").getByRole("status")).toContainText(
        "Сохранено:",
        { timeout: 20000 },
      );
      await page.getByRole("button", { name: "Закрыть", exact: true }).click();
      return readFile(path.join(folder, "pages/with-text/page-01.png"));
    }
    const withTails = await exportPng(path.join(output, "tails"));
    await sharp(withTails).toFile(
      testInfo.outputPath("speech-bubbles-export.png"),
    );
    const baseline = await manifest();
    for (const id of ids)
      delete baseline.frames[id].variants[0].lettering[0].tail;
    baseline.revision++;
    await page.evaluate(
      (project) => window.comics.saveProject(project),
      baseline,
    );
    await reopen();
    const withoutTails = await exportPng(path.join(output, "no-tails"));
    expect(withTails.equals(withoutTails)).toBe(false);
    for (const [i, id] of ids.entries()) {
      const panel = fitted.pages[0].panelLayouts![id];
      const box = fitted.frames[id].variants[0].lettering[0].rect;
      const interior = {
        left: Math.ceil(panel.x + box.x * panel.width + 10),
        top: Math.ceil(panel.y + box.y * panel.height + 10),
        width: Math.floor(box.width * panel.width - 20),
        height: Math.floor(box.height * panel.height - 20),
      };
      const a = await sharp(withTails).extract(interior).raw().toBuffer();
      const b = await sharp(withoutTails).extract(interior).raw().toBuffer();
      expect(a.equals(b), `${id}: tail must not cover the text`).toBe(true);
      const scan =
        i < 2
          ? {
              left: panel.x,
              top: Math.round(
                panel.y +
                  (box.y + (i === 0 ? 0 : box.height)) * panel.height +
                  (i === 0 ? -3 : 3),
              ),
              width: panel.width,
              height: 1,
            }
          : {
              left: Math.round(
                panel.x +
                  (box.x + (i === 2 ? 0 : box.width)) * panel.width +
                  (i === 2 ? -3 : 3),
              ),
              top: panel.y,
              width: 1,
              height: panel.height,
            };
      const pixels = await sharp(withTails)
        .extract(scan)
        .removeAlpha()
        .raw()
        .toBuffer();
      let white = 0;
      for (let j = 0; j < pixels.length; j += 3)
        if (pixels[j] > 245 && pixels[j + 1] > 245 && pixels[j + 2] > 245)
          white++;
      expect(white, `${id}: visible small tail`).toBeGreaterThan(0);
      expect(white, `${id}: narrow attachment`).toBeLessThanOrEqual(26);
    }
    expect(errors).toEqual([]);
  } finally {
    await app.close();
    await rm(root, { recursive: true, force: true });
    await rm(output, { recursive: true, force: true });
  }
});
