import { enterWorkbench } from "./workbench";
import { test, expect, _electron as electron } from "@playwright/test";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
test("eight large panels export in 4K and empty clean panels have no editor placeholder", async () => {
  test.setTimeout(120000);
  const root = await mkdtemp(path.join(os.tmpdir(), "comic-eight-")),
    out = await mkdtemp(path.join(os.tmpdir(), "comic-eight-png-"));
  const app = await electron.launch({
    args: ["."],
    env: { ...process.env, COMIC_TEST_ROOT: root, COMIC_TEST_EXPORT_ROOT: out },
  });
  try {
    const page = await app.firstWindow();
    await page
      .getByRole("button", { name: "＋ Создать комикс", exact: true })
      .click();
    await enterWorkbench(page);
    await expect(
      page.getByRole("heading", { name: "Сценарий", exact: true }),
    ).toBeVisible();
    const p = JSON.parse(
      await readFile(path.join(root, "manifest.json"), "utf8"),
    );
    const script = {
      schemaVersion: 1,
      comicId: p.id,
      baseExchangeRevision: null,
      style: p.style,
      story: { ...p.story, title: "Eight panels" },
      pages: [
        {
          id: "p",
          frames: Array.from({ length: 8 }, (_, i) => ({
            id: `f-${i}`,
            action: `Scene ${i + 1}`,
            composition: "Wide",
            characterIds: [],
            locationIds: [],
            texts: [],
          })),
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
      .getByRole("button", { name: "Экспорт PNG", exact: true })
      .click();
    await page.getByRole("button", { name: "Экспортировать как есть" }).click();
    await expect(page.getByRole("status")).toContainText("Сохранено: 18", {
      timeout: 20000,
    });
    const clean = await readFile(
      path.join(out, "frames/without-text/page-01-frame-01.png"),
    );
    const plain = await app.evaluate(
      ({ nativeImage }, bytes) => {
        const a = nativeImage.createFromBuffer(Buffer.from(bytes)).toBitmap();
        for (let i = 0; i < a.length; i += 4)
          if (
            a[i] !== 228 ||
            a[i + 1] !== 232 ||
            a[i + 2] !== 232 ||
            a[i + 3] !== 255
          )
            return false;
        return true;
      },
      [...clean],
    );
    expect(plain).toBe(true);
    await page.getByRole("button", { name: "Закрыть", exact: true }).click();
    for (let i = 0; i < 8; i++) {
      await page
        .getByRole("button", { name: new RegExp(`^Кадр ${i + 1} `) })
        .click();
      await page.evaluate(
        (index) =>
          new Promise<void>((resolve) => {
            const c = document.createElement("canvas");
            c.width = 3840;
            c.height = 2160;
            const ctx = c.getContext("2d")!;
            ctx.fillStyle = `hsl(${index * 40},35%,55%)`;
            ctx.fillRect(0, 0, c.width, c.height);
            ctx.fillStyle = "#eeeecc";
            ctx.fillRect(1000, 600, 900, 900);
            c.toBlob((blob) => {
              const dt = new DataTransfer();
              dt.items.add(
                new File([blob!], `large-${index}.png`, { type: "image/png" }),
              );
              const bounds = document
                .querySelector('[aria-label="Страница комикса"] canvas')!
                .getBoundingClientRect();
              document.querySelector("main")!.dispatchEvent(
                new DragEvent("drop", {
                  bubbles: true,
                  dataTransfer: dt,
                  clientX:
                    bounds.left + bounds.width * (index % 2 ? 0.75 : 0.25),
                  clientY:
                    bounds.top +
                    (bounds.height * (Math.floor(index / 2) + 0.5)) / 4,
                }),
              );
              resolve();
            });
          }),
        i,
      );
      await expect(
        page.getByRole("button", { name: "Вариант 1", exact: true }),
      ).toBeVisible();
    }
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
    const started = Date.now();
    await page
      .getByRole("button", { name: "Экспортировать", exact: true })
      .click();
    await expect(page.getByRole("status")).toContainText("Сохранено: 18", {
      timeout: 60000,
    });
    const png = await readFile(path.join(out, "pages/with-text/page-01.png"));
    expect(png.readUInt32BE(16)).toBe(2160);
    expect(png.readUInt32BE(20)).toBe(3840);
    console.log(`8-panel 4K export: ${Date.now() - started} ms`);
  } finally {
    await app.close();
    await rm(root, { recursive: true, force: true });
    await rm(out, { recursive: true, force: true });
  }
});
