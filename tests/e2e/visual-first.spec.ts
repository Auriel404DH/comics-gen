import { _electron as electron, expect, test } from "@playwright/test";
import { mkdtemp, rm, readdir, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import sharp from "sharp";

test("assembles standalone pages, edits, restores pages and comics through trash", async () => {
  test.setTimeout(120000);
  const root = await mkdtemp(path.join(tmpdir(), "comic-visual-e2e-"));
  let app: Awaited<ReturnType<typeof electron.launch>> | undefined;
  try {
    app = await electron.launch({
      executablePath: path.resolve("node_modules/electron/dist/electron.exe"),
      args: [path.resolve(".")],
      env: { ...process.env, COMIC_TEST_ROOT: root },
    });
    const page = await app.firstWindow();
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.getByRole("button", { name: "Создать комикс" }).click();
    await page
      .getByRole("button", { name: "Работать со страницами без сценария" })
      .click();
    const files = [path.join(root, "02.png"), path.join(root, "01.png")];
    for (const [i, file] of files.entries())
      await sharp({
        create: {
          width: 200,
          height: i ? 300 : 500,
          channels: 3,
          background: i ? "red" : "blue",
        },
      })
        .png()
        .toFile(file);
    await app.evaluate(({ dialog }, paths) => {
      dialog.showOpenDialog = async () => ({
        canceled: false,
        filePaths: paths,
      });
    }, files);
    await page
      .getByRole("button", { name: "Добавить готовые страницы" })
      .click();
    await expect(
      page.getByRole("button", { name: /Страница 02/ }),
    ).toBeVisible();
    await page
      .getByRole("button", { name: "Утвердить версию", exact: true })
      .click();
    if (
      !(await page
        .getByRole("button", { name: "Исключить из выпуска", exact: true })
        .isVisible())
    )
      await page.getByText("Порядок страницы", { exact: true }).click();
    await page.getByRole("button", { name: "Ниже", exact: true }).click();
    await page
      .getByLabel("Пожелание к перегенерации или исправление · English")
      .fill("Change the lettering only");
    await page
      .getByRole("button", { name: "Подготовить исправление", exact: true })
      .click();
    await expect(page.getByLabel("Подготовленный промпт")).toHaveValue(
      /Apply the requested change wherever needed/,
    );
    await page.getByRole("tab", { name: "Страница", exact: true }).click();
    if (
      !(await page
        .getByRole("button", { name: "Исключить из выпуска", exact: true })
        .isVisible())
    )
      await page.getByText("Порядок страницы", { exact: true }).click();
    await page.getByRole("button", { name: "Исключить из выпуска" }).click();
    await page.getByText("Исключённые страницы", { exact: true }).click();
    await page
      .getByRole("button", { name: "Восстановить страницу", exact: true })
      .click();
    await page.getByRole("button", { name: /Страница 01/ }).click();
    await page
      .getByRole("button", { name: "Утвердить версию", exact: true })
      .click();
    await page.getByRole("button", { name: "Читать", exact: true }).click();
    await expect(
      page.getByLabel("Непрерывный комикс").locator("img"),
    ).toHaveCount(2);
    await page.getByRole("button", { name: "Экспорт", exact: true }).click();
    await expect(
      page.getByRole("button", { name: "Экспортировать MP4", exact: true }),
    ).toBeEnabled();
    await page
      .getByRole("button", { name: "Мои комиксы", exact: true })
      .click();
    await expect(
      page.getByRole("heading", { name: "Мои комиксы", exact: true }),
    ).toBeVisible();
    const folders = (await readdir(root, { withFileTypes: true })).filter(
      (d) => d.isDirectory() && !d.name.startsWith("."),
    );
    const manifest = path.join(root, folders[0].name, "manifest.json");
    const saved = JSON.parse(await readFile(manifest, "utf8"));
    expect(saved.script).toBeNull();
    expect(saved.pages.map((v: { excluded?: boolean }) => v.excluded)).toEqual([
      undefined,
      false,
    ]);
    expect(
      Object.values(saved.assets)
        .map((a: any) => a.height)
        .sort(),
    ).toEqual([300, 500]);
    await page
      .getByRole("button", { name: "Удалить в корзину", exact: true })
      .click();
    await page.getByRole("button", { name: /Корзина/ }).click();
    await page
      .getByRole("button", { name: "Восстановить", exact: true })
      .click();
    await page.getByRole("button", { name: /В работе/ }).click();
    await page.getByRole("button", { name: "Продолжить", exact: true }).click();
    await expect(
      page.getByRole("button", { name: /Страница 02/ }),
    ).toBeVisible();
    expect(errors).toEqual([]);
  } finally {
    await app?.close();
    await rm(root, { recursive: true, force: true });
  }
});
