import { enterWorkbench } from "./workbench";
import { test, expect, _electron as electron } from "@playwright/test";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
test("create story, import script, add picture, edit lettering and export clean PNG", async () => {
  test.setTimeout(60000);
  const root = await mkdtemp(path.join(os.tmpdir(), "Комикс тест-")),
    output = await mkdtemp(path.join(os.tmpdir(), "comic-export-"));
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
    page.on("pageerror", (e) => errors.push(e.message));
    await page
      .getByRole("button", { name: "＋ Создать комикс", exact: true })
      .click();
    await enterWorkbench(page);
    await expect(
      page.getByRole("heading", { name: "Сценарий", exact: true }),
    ).toBeVisible();
    const project = JSON.parse(
      await readFile(path.join(root, "manifest.json"), "utf8"),
    );
    const script = {
      schemaVersion: 1,
      comicId: project.id,
      baseExchangeRevision: null,
      style: project.style,
      story: {
        ...project.story,
        title: "The Last Light",
        idea: "A robot finds a plant.",
      },
      pages: [
        {
          id: "p1",
          frames: [
            {
              id: "f1",
              action: "A robot discovers a plant.",
              composition: "Wide shot",
              characterIds: [],
              locationIds: [],
              texts: [
                { id: "t1", kind: "dialogue", text: "Hello, little one." },
                { id: "t2", kind: "sfx", text: "BEEP" },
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
    await page.getByRole("button", { name: "▦ Редактор", exact: true }).click();
    await page
      .getByRole("button", { name: "Страница 1", exact: false })
      .first()
      .click();
    await page
      .getByRole("button", { name: "Кадр 1", exact: false })
      .first()
      .click();
    await page.evaluate(() => {
      const canvas = document.createElement("canvas");
      canvas.width = 400;
      canvas.height = 600;
      const ctx = canvas.getContext("2d")!;
      ctx.fillStyle = "#748e58";
      ctx.fillRect(0, 0, 400, 600);
      ctx.fillStyle = "#d2e8ad";
      ctx.fillRect(100, 200, 200, 150);
      return new Promise<void>((resolve) =>
        canvas.toBlob(async (blob) => {
          const dt = new DataTransfer();
          dt.items.add(new File([blob!], "panel.png", { type: "image/png" }));
          const bounds = document
            .querySelector('[aria-label="Страница комикса"] canvas')!
            .getBoundingClientRect();
          document.querySelector("main")!.dispatchEvent(
            new DragEvent("drop", {
              bubbles: true,
              dataTransfer: dt,
              clientX: bounds.left + bounds.width / 2,
              clientY: bounds.top + bounds.height / 2,
            }),
          );
          resolve();
        }),
      );
    });
    await expect(
      page.getByRole("button", { name: "Вариант 1", exact: true }),
    ).toBeVisible();
    await page
      .getByRole("button", { name: "Реплика 1:", exact: false })
      .click();
    await page
      .getByRole("complementary", { name: "Настройки" })
      .locator("textarea")
      .fill("Stay with me.");
    await page.evaluate(
      () =>
        new Promise<void>((resolve) => {
          const c = document.createElement("canvas");
          c.width = 400;
          c.height = 600;
          const ctx = c.getContext("2d")!;
          ctx.fillStyle = "#885c67";
          ctx.fillRect(0, 0, 400, 600);
          c.toBlob((blob) => {
            const dt = new DataTransfer();
            dt.items.add(
              new File([blob!], "alternative.png", { type: "image/png" }),
            );
            const bounds = document
              .querySelector('[aria-label="Страница комикса"] canvas')!
              .getBoundingClientRect();
            document.querySelector("main")!.dispatchEvent(
              new DragEvent("drop", {
                bubbles: true,
                dataTransfer: dt,
                clientX: bounds.left + bounds.width / 2,
                clientY: bounds.top + bounds.height / 2,
              }),
            );
            resolve();
          });
        }),
    );
    await expect(
      page.getByRole("button", { name: "Вариант 2", exact: true }),
    ).toBeVisible();
    await page
      .getByRole("button", { name: "Реплика 1:", exact: false })
      .click();
    await expect(
      page
        .getByRole("complementary", { name: "Настройки" })
        .locator("textarea"),
    ).toHaveValue("Hello, little one.");
    await page.getByRole("button", { name: "Вариант 1", exact: true }).click();
    await page
      .getByRole("button", { name: "Реплика 1:", exact: false })
      .click();
    await expect(
      page
        .getByRole("complementary", { name: "Настройки" })
        .locator("textarea"),
    ).toHaveValue("Stay with me.");
    await expect(page.locator(".status")).toContainText("Всё сохранено");
    const updated = {
      ...script,
      baseExchangeRevision: 0,
      pages: structuredClone(script.pages),
    };
    updated.pages[0].frames[0].texts[0].text = "A new line from ChatGPT.";
    await page
      .getByRole("button", { name: "Импорт сценария", exact: true })
      .click();
    await page
      .getByRole("textbox", { name: "JSON сценария" })
      .fill(JSON.stringify(updated));
    await page
      .getByRole("button", { name: "Проверить и посмотреть изменения" })
      .click();
    await expect(page.getByText("В редакторе", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Применить изменения" }).click();
    await page
      .getByRole("button", { name: "Реплика 1:", exact: false })
      .click();
    await expect(
      page
        .getByRole("complementary", { name: "Настройки" })
        .locator("textarea"),
    ).toHaveValue("Stay with me.");
    await page
      .getByRole("button", { name: "Экспорт PNG", exact: true })
      .click();
    await page
      .getByRole("button", { name: "Экспортировать", exact: true })
      .click();
    await expect(page.getByRole("status")).toContainText("Сохранено: 4", {
      timeout: 20000,
    });
    const png = await readFile(
      path.join(output, "pages/with-text/page-01.png"),
    );
    expect(png.readUInt32BE(16)).toBe(1080);
    expect(png.readUInt32BE(20)).toBe(1920);
    const clean = await readFile(
      path.join(output, "pages/without-text/page-01.png"),
    );
    expect(clean.equals(png)).toBe(false);
    const sameCrop = await app.evaluate(
      async ({ nativeImage }, args) => {
        const image = nativeImage.createFromBuffer(Buffer.from(args.page));
        const panel = nativeImage.createFromBuffer(Buffer.from(args.panel));
        const crop = image.crop({ x: 32, y: 32, width: 1016, height: 1856 }),
          a = crop.toBitmap(),
          b = panel.toBitmap();
        let count = 0,
          first = -1;
        for (let i = 0; i < Math.min(a.length, b.length); i++)
          if (a[i] !== b[i]) {
            count++;
            if (first < 0) first = i;
          }
        return {
          same: a.equals(b),
          crop: crop.getSize(),
          panel: panel.getSize(),
          count,
          first,
          a: [...a.subarray(Math.max(0, first - 4), first + 12)],
          b: [...b.subarray(Math.max(0, first - 4), first + 12)],
        };
      },
      {
        page: [...clean],
        panel: [
          ...(await readFile(
            path.join(output, "frames/without-text/page-01-frame-01.png"),
          )),
        ],
      },
    );
    expect(sameCrop).toMatchObject({ same: true });
    await page.getByRole("button", { name: "Закрыть", exact: true }).click();
    await page
      .getByRole("button", { name: "Экспорт PNG", exact: true })
      .click();
    await page.locator(".modal select").last().selectOption("3840");
    await page
      .getByRole("checkbox", {
        name: "Заменить существующие файлы (иначе пропустить)",
        exact: true,
      })
      .check();
    await page
      .getByRole("button", { name: "Экспортировать", exact: true })
      .click();
    await expect(page.getByRole("status")).toContainText("Сохранено: 4", {
      timeout: 20000,
    });
    const large = await readFile(
      path.join(output, "pages/with-text/page-01.png"),
    );
    expect(large.readUInt32BE(16)).toBe(2160);
    expect(large.readUInt32BE(20)).toBe(3840);
    await page.getByRole("button", { name: "Закрыть", exact: true }).click();
    await page
      .getByRole("button", { name: "Запрос для ChatGPT", exact: true })
      .click();
    await page.getByLabel("Режим генерации").selectOption("refine");
    await expect(
      page.getByRole("button", { name: "Копировать запрос", exact: true }),
    ).toBeDisabled();
    await page
      .getByRole("button", { name: "Пересобрать промпт", exact: true })
      .click();
    await page
      .getByRole("button", { name: "Принять новую версию", exact: true })
      .click();
    await expect(
      page.getByRole("button", { name: "Копировать запрос", exact: true }),
    ).toBeEnabled();
    await page
      .getByRole("button", { name: "Копировать запрос", exact: true })
      .click();
    await page.getByRole("button", { name: "Закрыть", exact: true }).click();
    await page
      .getByRole("button", { name: "Запрос для ChatGPT", exact: true })
      .click();
    await expect(page.getByLabel("Режим генерации")).toHaveValue("refine");
    await page.getByRole("button", { name: "Закрыть", exact: true }).click();
    await page.screenshot({
      path: "test-results/comic-editor.png",
      fullPage: true,
    });
    expect(errors).toEqual([]);
  } finally {
    await app.close();
    await rm(root, { recursive: true, force: true });
    await rm(output, { recursive: true, force: true });
  }
});
