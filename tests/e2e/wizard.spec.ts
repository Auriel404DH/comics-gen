import { test, expect, _electron as electron } from "@playwright/test";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import sharp from "sharp";
import type { Project } from "../../src/shared/model";

test("wizard guides an empty project through import, art and release while preserving free navigation", async ({}, testInfo) => {
  test.setTimeout(90000);
  const root = await mkdtemp(path.join(os.tmpdir(), "comic-wizard-"));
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
    await expect(
      page.getByRole("heading", { name: "Идея", exact: true }),
    ).toBeVisible();
    await expect(page.locator(".wizard-inspector")).toHaveCount(0);
    await expect(
      page.getByRole("button", { name: "Экспорт PNG", exact: true }),
    ).toHaveCount(0);
    await expect(
      page.getByRole("button", { name: "Выбрать стиль", exact: true }),
    ).toBeDisabled();
    await page
      .getByLabel("О чём комикс? · English", { exact: true })
      .fill("A robot finds a plant.");
    await page.screenshot({ path: testInfo.outputPath("wizard-idea.png") });
    await page
      .getByRole("button", { name: "Выбрать стиль", exact: true })
      .click();
    const card = page.locator(".style-grid>.card").filter({
      has: page.getByRole("heading", { name: "INK CREATURES", exact: true }),
    });
    await expect(card.locator("img")).toBeVisible();
    await card.getByRole("button", { name: "Выбрать", exact: true }).click();
    await expect(
      page.getByRole("heading", { name: "Сценарий", exact: true }),
    ).toBeVisible();
    const p = await manifest();
    const script = {
      schemaVersion: 1,
      comicId: p.id,
      baseExchangeRevision: null,
      style: p.style,
      story: { ...p.story, title: "The Garden" },
      pages: [
        {
          id: "page",
          frames: [
            {
              id: "frame",
              action: "A robot holds a plant.",
              composition: "Side view",
              characterIds: [],
              locationIds: [],
              texts: [
                { id: "t", kind: "dialogue", text: "Hello, little one." },
              ],
            },
          ],
        },
      ],
      variantTextOverrides: [],
    };
    await page
      .getByRole("button", { name: "Импорт сценария", exact: true })
      .click();
    await page
      .getByRole("textbox", { name: "JSON сценария" })
      .fill(JSON.stringify(script));
    await page
      .getByRole("button", { name: "Проверить и посмотреть изменения" })
      .click();
    await page
      .getByRole("button", { name: "Импортировать", exact: true })
      .click();
    await expect(
      page.getByRole("heading", { name: "Страницы", exact: true }),
    ).toBeVisible();
    await expect
      .poll(async () => Object.keys((await manifest()).frames).length)
      .toBe(1);
    const frameKey = (await manifest()).pages[0].frameIds[0];
    await expect(
      page.locator('[aria-label="Страница комикса"] canvas').first(),
    ).toBeVisible();
    await page
      .getByRole("button", { name: "Перейти к изображениям", exact: true })
      .click();
    await expect(
      page.getByRole("button", {
        name: "Подготовить запрос кадра",
        exact: true,
      }),
    ).toBeVisible();
    await expect(
      page.locator(".wizard-shell button.primary:visible"),
    ).toHaveCount(1);
    const file = path.join(root, "art.png");
    await sharp({
      create: { width: 300, height: 400, channels: 4, background: "#648467" },
    })
      .png()
      .toFile(file);
    await app.evaluate(({ dialog }, file) => {
      dialog.showOpenDialog = (async () => ({
        canceled: false,
        filePaths: [file],
      })) as typeof dialog.showOpenDialog;
    }, file);
    await page
      .getByRole("button", { name: "Добавить изображение", exact: true })
      .click();
    await expect(
      page.getByRole("button", { name: "Принять кадр", exact: true }),
    ).toBeEnabled();
    await expect(
      page.locator(".wizard-shell button.primary:visible"),
    ).toHaveCount(1);
    await page
      .getByRole("button", { name: "Принять кадр", exact: true })
      .click();
    await expect
      .poll(async () => (await manifest()).frames[frameKey].variants[0]?.review)
      .toBe("approved");
    const variant = (await manifest()).frames[frameKey].variants[0];
    await page
      .getByRole("button", { name: "Текст и выпуск", exact: true })
      .click();
    await expect(
      page.getByRole("button", { name: /Реплика 1: Hello/ }),
    ).toBeVisible();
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
    await app.evaluate(({ BrowserWindow }) =>
      BrowserWindow.getAllWindows()[0].setSize(1100, 720),
    );
    await expect
      .poll(() =>
        page
          .locator('.stage-wrap')
          .evaluate((element) => {
            const canvas = element.querySelector("canvas");
            if (!canvas) return false;
            const bounds = canvas.getBoundingClientRect();
            const wrap = element.getBoundingClientRect();
            return bounds.bottom <= wrap.bottom + 1;
          }),
      )
      .toBe(true);
    await page.screenshot({
      path: testInfo.outputPath("wizard-release-narrow.png"),
    });
    const nav = page.getByRole("navigation", { name: "Шаги создания комикса" });
    await nav.getByRole("button", { name: /1 Идея/ }).click();
    await expect(
      page.getByRole("heading", { name: "Идея", exact: true }),
    ).toBeVisible();
    await page
      .getByLabel("О чём комикс? · English", { exact: true })
      .fill("A robot keeps a garden.");
    await nav.getByRole("button", { name: /5 Изображения/ }).click();
    await page.reload();
    await page.getByRole("button", { name: "Продолжить", exact: true }).click();
    await expect(
      page.getByRole("heading", { name: "Изображения", exact: true }),
    ).toBeVisible();
    const restored = (await manifest()).frames[frameKey].variants[0];
    expect(restored.assetId).toBe(variant.assetId);
    expect(restored.lettering).toEqual(variant.lettering);
    await page
      .getByRole("button", { name: "Рабочий стол", exact: true })
      .click();
    await expect(
      page.getByRole("button", { name: "▦ Редактор", exact: true }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Мастер", exact: true }).click();
    await expect(
      page.getByRole("heading", { name: "Изображения", exact: true }),
    ).toBeVisible();
    expect(errors).toEqual([]);
  } finally {
    await app.close();
    await rm(root, { recursive: true, force: true });
  }
});
