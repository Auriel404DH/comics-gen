import { enterWorkbench } from "./workbench";
import { test, expect, _electron as electron } from "@playwright/test";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { makeFrame, makePage, type Project } from "../../src/shared/model";
import { addVariant } from "../../src/features/frames/variantCommands";

test("loop preview moves, pauses, restores static artwork and persists settings on four production styles", async ({}, testInfo) => {
  test.setTimeout(90000);
  const root = await mkdtemp(path.join(os.tmpdir(), "comic-loop-"));
  const app = await electron.launch({
    args: ["."],
    env: {
      ...process.env,
      COMIC_TEST_ROOT: root,
      COMIC_TEST_EXPORT_ROOT: root,
    },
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
    await expect(
      page.getByRole("heading", { name: "Сценарий", exact: true }),
    ).toBeVisible();
    let project = await manifest();
    const ids = [
      "ink-creatures",
      "soft-flat-graphic",
      "textured-paper-cutout",
      "shadow-silhouette-wash",
    ];
    project.pages = [makePage("page", ids, "grid-4")];
    for (const id of ids) {
      await app.evaluate(
        ({ dialog }, file) => {
          dialog.showOpenDialog = (async () => ({
            canceled: false,
            filePaths: [file],
          })) as typeof dialog.showOpenDialog;
        },
        path.resolve(`tests/fixtures/production/art/${id}-shared.png`),
      );
      const art = await page.evaluate(() => window.comics.importImage());
      expect(art).toBeTruthy();
      project.frames[id] = makeFrame({
        id,
        action: "Quiet scene",
        composition: "Side view",
        characterIds: [],
        locationIds: [],
        texts: [],
      });
      project = addVariant(project, id, art!);
      project.frames[id].loop = {
        enabled: true,
        duration: 0.5,
        effects: [
          {
            id: `effect-${id}`,
            enabled: true,
            kind: "light",
            intensity: 1,
            cycles: 1,
            seed: 1,
            phase: 0,
            variantId: project.frames[id].activeVariantId,
            region: { x: 0, y: 0, width: 1, height: 1 },
          },
        ],
      };
    }
    project.revision++;
    await page.evaluate((p) => window.comics.saveProject(p), project);
    await page.getByRole("button", { name: "Главная", exact: true }).click();
    await page.getByRole("button", { name: "Продолжить", exact: true }).click();
    await enterWorkbench(page);
    await page
      .getByRole("button", { name: "Страница 1", exact: false })
      .first()
      .click();
    const canvas = page
      .locator('[aria-label="Страница комикса"] canvas')
      .first();
    await expect(canvas).toBeVisible();
    const pixels = () =>
      canvas.evaluate((node: HTMLCanvasElement) => node.toDataURL());
    const original = await pixels();
    await page
      .getByRole("button", { name: "Предпросмотр оживления", exact: true })
      .click();
    await expect.poll(pixels).not.toBe(original);
    // Let several complete cycles run; pause must freeze the displayed raster.
    await page.waitForTimeout(1700);
    await page
      .getByRole("button", { name: "Пауза оживления", exact: true })
      .click();
    await page.waitForTimeout(100);
    const paused = await pixels();
    await canvas.screenshot({
      path: testInfo.outputPath("four-styles-loop-preview.png"),
    });
    await page.waitForTimeout(200);
    expect(await pixels()).toBe(paused);
    await page
      .getByRole("button", { name: "Статичный кадр", exact: true })
      .click();
    await expect.poll(pixels).toBe(original);
    await page.getByText("Зацикленное оживление", { exact: true }).click();
    await page.getByLabel("Длительность цикла", { exact: true }).fill("2");
    await expect
      .poll(async () => (await manifest()).frames[ids[0]].loop?.duration)
      .toBe(2);
    await page.getByRole("button", { name: "Главная", exact: true }).click();
    await page.getByRole("button", { name: "Продолжить", exact: true }).click();
    await enterWorkbench(page);
    const reopened = await manifest();
    expect(reopened.frames[ids[0]].loop?.duration).toBe(2);
    for (const id of ids) {
      expect(reopened.frames[id].variants[0].assetId).toBe(
        project.frames[id].variants[0].assetId,
      );
      expect(reopened.frames[id].loop?.effects).toEqual(
        project.frames[id].loop?.effects,
      );
    }
    const layer = await page.evaluate(async () => {
      const source = document.createElement("canvas");
      source.width = source.height = 100;
      const ctx = source.getContext("2d")!;
      ctx.fillStyle = "#d97035";
      ctx.fillRect(20, 10, 25, 80);
      const blob = await new Promise<Blob>((resolve) =>
        source.toBlob((b) => resolve(b!), "image/png"),
      );
      return (await window.comics.importImage({
        name: "prepared-layer.png",
        bytes: new Uint8Array(await blob.arrayBuffer()),
      }))!;
    });
    reopened.assets[layer.id] = layer;
    for (const id of ids) reopened.frames[id].loop!.enabled = false;
    const frame = reopened.frames[ids[0]],
      variant = frame.variants[0];
    variant.elements = [
      {
        id: "prepared",
        assetId: layer.id,
        rect: { x: 0.3, y: 0.2, width: 0.3, height: 0.6 },
        opacity: 1,
        clipToPanel: true,
      },
    ];
    frame.loop = {
      enabled: true,
      duration: 1,
      effects: [
        {
          ...frame.loop!.effects[0],
          kind: "sway",
          elementId: "prepared",
          intensity: 1,
        },
      ],
    };
    reopened.revision++;
    await page.evaluate((p) => window.comics.saveProject(p), reopened);
    await page.getByRole("button", { name: "Главная", exact: true }).click();
    await page.getByRole("button", { name: "Продолжить", exact: true }).click();
    await enterWorkbench(page);
    await page
      .getByRole("button", { name: "Страница 1", exact: false })
      .first()
      .click();
    await expect(canvas).toBeVisible();
    const layerStatic = await pixels();
    await page
      .getByRole("button", { name: "Экспорт PNG", exact: true })
      .click();
    await page
      .getByRole("button", { name: "Экспортировать", exact: true })
      .click();
    await expect(page.getByRole("status")).toContainText("Сохранено:");
    const exported = await readFile(
      path.join(root, "pages/with-text/page-01.png"),
    );
    await page.getByRole("button", { name: "Закрыть", exact: true }).click();
    await page
      .getByRole("button", { name: "Предпросмотр оживления", exact: true })
      .click();
    await expect.poll(pixels).not.toBe(layerStatic);
    await page
      .getByRole("button", { name: "Экспорт PNG", exact: true })
      .click();
    await page
      .getByRole("button", { name: "Экспортировать", exact: true })
      .click();
    await expect(page.getByRole("status")).toContainText("Сохранено:");
    expect(
      await readFile(path.join(root, "pages/with-text/page-01.png")),
    ).toEqual(exported);
    await page.getByRole("button", { name: "Закрыть", exact: true }).click();
    await page
      .getByRole("button", { name: "Статичный кадр", exact: true })
      .click();
    await expect.poll(pixels).toBe(layerStatic);
    await page.getByText("Зацикленное оживление", { exact: true }).click();
    for (const kind of ["rain", "snow", "dust", "smoke", "breathe"]) {
      await page
        .getByLabel("Тип эффекта 1", { exact: true })
        .selectOption(kind);
      if (kind === "breathe") {
        await expect(
          page.getByLabel("Слой эффекта 1", { exact: true }),
        ).toHaveValue("prepared");
        await expect(
          page.getByLabel("Область 1: x", { exact: true }),
        ).toHaveCount(0);
      } else {
        await expect(
          page.getByLabel("Область 1: x", { exact: true }),
        ).toBeVisible();
        await expect(
          page.getByLabel("Слой эффекта 1", { exact: true }),
        ).toHaveCount(0);
      }
      await page
        .getByRole("button", { name: "Предпросмотр оживления", exact: true })
        .click();
      await expect
        .poll(pixels, { message: `${kind} changes the raster` })
        .not.toBe(layerStatic);
      await page
        .getByRole("button", { name: "Статичный кадр", exact: true })
        .click();
      await expect.poll(pixels).toBe(layerStatic);
    }
    expect(errors).toEqual([]);
  } finally {
    await app.close();
    await rm(root, { recursive: true, force: true });
  }
});
