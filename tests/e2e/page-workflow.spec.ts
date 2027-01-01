import { _electron as electron, expect, test } from "@playwright/test";
import { mkdtemp, readFile, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import sharp from "sharp";
test("creates a comic from idea to approved pages, survives restart, reuses its script", async () => {
  test.setTimeout(180000);
  const root = await mkdtemp(path.join(tmpdir(), "comic-v2-e2e-"));
  const script = {
    schemaVersion: 2,
    scenarioId: "lantern-test",
    story: {
      title: "Lanterns test",
      plot: "An old man walks through a sunless forest.",
      characters: [
        {
          id: "old-man",
          name: "Old man",
          description: "Tall bent silhouette with a lantern",
        },
      ],
      locations: [],
    },
    pages: [
      {
        id: "page-1",
        frames: [
          {
            id: "panel-1",
            action: "The old man lifts his lantern",
            characterIds: ["old-man"],
            texts: [],
          },
        ],
      },
      {
        id: "page-2",
        frames: [
          {
            id: "panel-2",
            action: "He walks into the forest",
            characterIds: ["old-man"],
            texts: [],
          },
        ],
      },
    ],
  };
  const executablePath = path.resolve(
    "node_modules/electron/dist/electron.exe",
  );
  const launch = () =>
    electron.launch({
      executablePath,

      args: [path.resolve(".")],
      env: { ...process.env, COMIC_TEST_ROOT: root },
    });
  let app: Awaited<ReturnType<typeof launch>> | undefined;
  try {
    app = await launch();
    let page = await app.firstWindow();
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await expect(
      page.getByRole("heading", { name: "Мои комиксы" }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Создать комикс" }).click();
    await page.getByLabel("Название", { exact: true }).fill("Lanterns idea");
    await page
      .getByLabel("Концепция", { exact: true })
      .fill("An old man carries a small sun in a dark winter forest.");
    await page
      .getByRole("button", { name: "Сохранить идею и выбрать стиль" })
      .click();
    await page
      .getByRole("button", { name: "Использовать стиль", exact: true })
      .click();
    await page.getByLabel("JSON сценария").fill(JSON.stringify(script));
    await page.getByRole("button", { name: "Проверить сценарий" }).click();
    await page
      .getByRole("button", { name: "Импортировать сценарий", exact: true })
      .click();
    const ref = path.join(root, "sheet.png"),
      image1 = path.join(root, "page1.png"),
      image2 = path.join(root, "page2.png");
    await sharp({
      create: { width: 400, height: 400, channels: 3, background: "#ddd0ad" },
    })
      .png()
      .toFile(ref);
    await sharp({
      create: { width: 270, height: 480, channels: 3, background: "#313e5a" },
    })
      .png()
      .toFile(image1);
    await sharp({
      create: { width: 270, height: 480, channels: 3, background: "#725947" },
    })
      .png()
      .toFile(image2);
    const choose = (file: string) =>
      app!.evaluate(({ dialog }, input) => {
        dialog.showOpenDialog = async () => ({
          canceled: false,
          filePaths: [input],
        });
      }, file);
    await page.getByRole("button", { name: "Персонажи", exact: true }).click();
    await page.getByRole("tab", { name: "Запрос", exact: true }).click();
    await page
      .getByRole("button", { name: "Подготовить промпт", exact: true })
      .click();
    await expect(page.getByLabel("Подготовленный промпт")).toHaveValue(
      /CHARACTER MODEL SHEET/,
    );
    await page.getByRole("button", { name: "Персонажи", exact: true }).click();
    await choose(ref);
    await page
      .getByRole("button", { name: "Импортировать изображение", exact: true })
      .click();
    await page
      .getByRole("button", { name: "Утвердить версию", exact: true })
      .click();
    await page.getByRole("button", { name: "Страницы", exact: true }).click();
    await page.getByRole("tab", { name: "Запрос", exact: true }).click();
    await page
      .getByRole("button", { name: "Подготовить промпт", exact: true })
      .click();
    await choose(image1);
    await page
      .getByRole("button", { name: "Импортировать изображение", exact: true })
      .click();
    await page
      .getByRole("button", { name: "Утвердить версию", exact: true })
      .click();
    await page.getByRole("tab", { name: "Страница", exact: true }).click();
    await page.getByLabel("Выделить область исправления").check();
    await page.getByLabel("X %", { exact: true }).fill("10");
    await page.getByLabel("Y %", { exact: true }).fill("10");
    await page
      .getByLabel("Пожелание к перегенерации или исправление · English")
      .fill("Make the lantern warmer");
    await page
      .getByRole("button", { name: "Подготовить исправление", exact: true })
      .click();
    await expect(page.getByLabel("Подготовленный промпт")).toHaveValue(
      /Return the entire corrected image/,
    );
    await page.getByRole("tab", { name: "Переход", exact: true }).click();
    await page
      .getByLabel("Фактическое состояние в конце страницы — English")
      .fill("The lantern is raised; his left hand is empty.");
    await page.getByRole("tab", { name: "Страница", exact: true }).click();
    await page.getByText("Обновить рабочий сценарий", { exact: true }).click();
    const workingScript = page.getByLabel("Рабочий сценарий JSON");
    const revisedScript = JSON.parse(await workingScript.inputValue());
    revisedScript.story.details = "Preserve the raised lantern between pages.";
    await workingScript.fill(JSON.stringify(revisedScript));
    await page
      .getByRole("button", { name: "Сохранить рабочий сценарий", exact: true })
      .click();
    await choose(image2);
    await page
      .getByRole("button", { name: "Импортировать новую версию", exact: true })
      .click();
    await page.getByRole("tab", { name: "Версии", exact: true }).click();
    await page.getByText("Версии · 2", { exact: true }).click();
    await page
      .getByRole("button", { name: "Версия 1 · утверждена", exact: true })
      .click();
    await page.getByRole("button", { name: /Страница 02/ }).click();
    await choose(image2);
    await page
      .getByRole("button", { name: "Импортировать изображение", exact: true })
      .click();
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
    await page.screenshot({ path: "test-results/comic-v2-export.png" });
    await page
      .getByRole("button", { name: "Мои комиксы", exact: true })
      .click();
    await expect(
      page.getByRole("heading", { name: "Мои комиксы", exact: true }),
    ).toBeVisible();
    const folders = (await readdir(root, { withFileTypes: true })).filter(
      (d) => d.isDirectory() && !d.name.startsWith("."),
    );
    const manifest = path.join(root, folders[0].name, "manifest.json"),
      saved = JSON.parse(await readFile(manifest, "utf8"));
    expect(saved.pages[0].versions).toHaveLength(2);
    expect(saved.references["old-man"].versions[0].approved).toBe(true);
    await app.close();
    app = await launch();
    page = await app.firstWindow();
    await page.getByRole("button", { name: "Продолжить", exact: true }).click();
    await page.getByRole("button", { name: "Страницы", exact: true }).click();
    await expect(
      page.getByRole("button", { name: "Снять утверждение", exact: true }),
    ).toBeVisible();
    await page
      .getByRole("button", { name: "Мои комиксы", exact: true })
      .click();
    await page.getByRole("button", { name: "Создать комикс" }).click();
    await page
      .getByLabel("Сохранённые идеи")
      .selectOption({ label: "Lanterns idea" });
    await page
      .getByRole("button", { name: "Сохранить идею и выбрать стиль" })
      .click();
    await page
      .getByRole("button", { name: "Создать стиль", exact: true })
      .click();
    await page.getByLabel("Название", { exact: true }).fill("Other style");
    await page
      .getByRole("button", { name: "Использовать стиль", exact: true })
      .click();
    await page.getByLabel("JSON сценария").fill(JSON.stringify(script));
    await page.getByRole("button", { name: "Проверить сценарий" }).click();
    await expect(
      page.getByRole("button", { name: "Открыть существующий", exact: true }),
    ).toBeVisible();
    await page
      .getByRole("button", {
        name: "Использовать для нового комикса",
        exact: true,
      })
      .click();
    await page
      .getByRole("button", { name: "Мои комиксы", exact: true })
      .click();
    expect(JSON.parse(await readFile(manifest, "utf8"))).toEqual(saved);
    expect(errors).toEqual([]);
  } finally {
    await app?.close();
    await rm(root, { recursive: true, force: true });
  }
});
