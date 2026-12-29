import { enterWorkbench } from "./workbench";
import { test, expect, _electron as electron } from "@playwright/test";
import { mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import sharp from "sharp";
import { makeFrame, makePage, type Project } from "../../src/shared/model";
import { addVariant } from "../../src/features/frames/variantCommands";

test("curved masks, deterministic borders, geometry guides and overflow elements survive PNG export and reopening", async () => {
  test.setTimeout(90000);
  const root = await mkdtemp(path.join(os.tmpdir(), "comic-panel-engine-"));
  const output = await mkdtemp(path.join(os.tmpdir(), "comic-panel-export-"));
  const app = await electron.launch({
    args: ["."],
    env: { ...process.env, COMIC_TEST_ROOT: root },
  });
  const manifest = async (): Promise<Project> =>
    JSON.parse(await readFile(path.join(root, "manifest.json"), "utf8"));
  try {
    const page = await app.firstWindow();
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page
      .getByRole("button", { name: "＋ Создать комикс", exact: true })
      .click();
    await enterWorkbench(page);
    await expect(
      page.getByRole("heading", { name: "Сценарий", exact: true }),
    ).toBeVisible();
    let seed = await manifest();
    const art = await page.evaluate(async () => {
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 200;
      const ctx = canvas.getContext("2d")!;
      ctx.fillStyle = "#dd2222";
      ctx.fillRect(0, 0, 200, 200);
      const blob = await new Promise<Blob>((resolve) =>
        canvas.toBlob((b) => resolve(b!), "image/png"),
      );
      return (await window.comics.importImage({
        name: "red.png",
        bytes: new Uint8Array(await blob.arrayBuffer()),
      }))!;
    });
    seed.pages = [makePage("page", ["f"], "custom")];
    seed.pages[0].panelLayouts = {
      f: {
        x: 100,
        y: 200,
        width: 600,
        height: 600,
        shape: "rectangle",
        borderWidth: 0,
        borderColor: "#171717",
        zIndex: 0,
      },
    };
    seed.frames.f = makeFrame({
      id: "f",
      action: "She lifts a lantern.",
      composition: "Side view",
      characterIds: [],
      locationIds: [],
      texts: [{ id: "t", kind: "caption", text: "SEPARATE LETTERING" }],
    });
    seed = addVariant(seed, "f", art);
    seed.revision++;
    await page.evaluate((p) => window.comics.saveProject(p), seed);
    await page.getByRole("button", { name: "Главная", exact: true }).click();
    await page.getByRole("button", { name: "Продолжить", exact: true }).click();
    await enterWorkbench(page);
    await page
      .getByRole("button", { name: "Страница 1", exact: false })
      .first()
      .click();
    await page.getByText("Форма, размер и слои кадра", { exact: true }).click();
    await page.getByLabel("Форма кадра", { exact: true }).selectOption("path");
    await expect(
      page.getByText(/Форма или пропорции панели изменились/),
    ).toBeVisible();
    await page.getByText("Пресет и характер рамки", { exact: true }).click();
    await page
      .getByLabel("Пресет рамки", { exact: true })
      .selectOption("rough-ink");
    await page
      .getByRole("button", { name: "Другой рисунок края", exact: true })
      .click();
    await page
      .getByRole("checkbox", { name: "Safe Area", exact: true })
      .check();
    await page
      .getByRole("button", { name: "Запрос для ChatGPT", exact: true })
      .click();
    await page
      .getByRole("button", { name: "Создать Geometry Reference", exact: true })
      .click();
    await expect
      .poll(async () => ({
        created: Boolean((await manifest()).frames.f.geometryReferenceId),
        errors: await page.getByRole("alert").allTextContents(),
      }), { timeout: 20000 })
      .toMatchObject({ created: true });
    await page
      .getByRole("button", { name: "Пересобрать промпт", exact: true })
      .click();
    await page
      .getByRole("button", { name: "Принять новую версию", exact: true })
      .click();
    await expect(
      page.getByLabel("Итоговый промпт", { exact: true }),
    ).toHaveValue(/Reference 1 — geometry/);
    await app.evaluate(({ dialog }, folder) => {
      dialog.showOpenDialog = (async () => ({
        canceled: false,
        filePaths: [folder],
      })) as typeof dialog.showOpenDialog;
    }, output);
    await page
      .getByRole("button", { name: "Сохранить с референсами", exact: true })
      .click();
    await expect(
      page.getByText("Пакет сохранён", { exact: true }),
    ).toBeVisible();
    const bundle = (await readdir(output)).find((p) =>
      p.startsWith("request-"),
    )!;
    const refs = JSON.parse(
      await readFile(path.join(output, bundle, "references.json"), "utf8"),
    );
    expect(refs[0]).toMatchObject({ role: "geometry" });
    expect(
      (
        await sharp(
          await readFile(path.join(output, bundle, refs[0].file)),
        ).metadata()
      ).width,
    ).toBe(600);
    await page.getByRole("button", { name: "Закрыть", exact: true }).click();
    const element = path.join(root, "transparent-fixture.png");
    await writeFile(
      element,
      await sharp({
        create: {
          width: 50,
          height: 50,
          channels: 4,
          background: { r: 0, g: 200, b: 0, alpha: 1 },
        },
      })
        .extend({
          top: 25,
          bottom: 25,
          left: 25,
          right: 25,
          background: { r: 0, g: 0, b: 0, alpha: 0 },
        })
        .png()
        .toBuffer(),
    );
    await app.evaluate(({ dialog }, file) => {
      dialog.showOpenDialog = (async () => ({
        canceled: false,
        filePaths: [file],
      })) as typeof dialog.showOpenDialog;
    }, element);
    await page
      .getByText("Дополнительные прозрачные элементы", { exact: true })
      .click();
    await page
      .getByRole("button", { name: "Добавить PNG/WebP-элемент", exact: true })
      .click();
    await page.getByLabel("Элемент 1: x", { exact: true }).fill("-0.2");
    await page.getByLabel("Элемент 1: y", { exact: true }).fill("0.4");
    await app.evaluate(({ dialog }, folder) => {
      dialog.showOpenDialog = (async () => ({
        canceled: false,
        filePaths: [folder],
      })) as typeof dialog.showOpenDialog;
    }, output);
    await page
      .getByRole("button", { name: "Экспорт PNG", exact: true })
      .click();
    await page
      .getByRole("button", { name: "Экспортировать", exact: true })
      .click();
    await expect(page.locator(".modal").getByRole("status")).toContainText(
      "Сохранено: 4",
      {
        timeout: 20000,
      },
    );
    const clean = await readFile(
      path.join(output, "pages/without-text/page-01.png"),
    );
    const withText = await readFile(
      path.join(output, "pages/with-text/page-01.png"),
    );
    expect(clean.equals(withText)).toBe(false);
    const { data, info } = await sharp(clean)
      .removeAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
    const pixel = (x: number, y: number) => [
      ...data.subarray((y * info.width + x) * 3, (y * info.width + x) * 3 + 3),
    ];
    expect(pixel(105, 205)).toEqual([255, 255, 255]);
    expect(pixel(400, 400)).toEqual([221, 34, 34]);
    expect(pixel(80, 520)).toEqual([0, 200, 0]);
    expect(pixel(400, 203)[0]).toBeLessThan(80);
    await page.getByRole("button", { name: "Закрыть", exact: true }).click();
    await page.getByLabel("Кадр: width", { exact: true }).fill("560");
    await page
      .getByRole("button", { name: "Кадрирование проверено", exact: true })
      .click();
    await page
      .getByRole("button", {
        name: "Вернуть предыдущее кадрирование",
        exact: true,
      })
      .click();
    await expect(
      page.getByText(/Форма или пропорции панели изменились/),
    ).toBeVisible();
    await page
      .getByRole("button", { name: "Запрос для ChatGPT", exact: true })
      .click();
    await expect(page.getByText(/Geometry Reference устарел/)).toBeVisible();
    await page.getByRole("button", { name: "Закрыть", exact: true }).click();
    await page.getByRole("button", { name: "Главная", exact: true }).click();
    await page.getByRole("button", { name: "Продолжить", exact: true }).click();
    await enterWorkbench(page);
    const reopened = await manifest();
    expect(reopened.pages[0].panelLayouts!.f).toMatchObject({
      shape: "path",
      border: { preset: "rough-ink", seed: 1 },
    });
    expect(reopened.frames.f.variants[0].elements).toHaveLength(1);
    expect(reopened.frames.f.variants[0].assetId).toBe(art.id);
    expect(errors).toEqual([]);
  } finally {
    await app.close();
    await rm(root, { recursive: true, force: true });
    await rm(output, { recursive: true, force: true });
  }
});
