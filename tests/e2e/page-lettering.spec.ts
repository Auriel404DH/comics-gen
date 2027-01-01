import { chromium, expect, test } from "@playwright/test";
import { preview } from "vite";
import sharp from "sharp";
import { createProject, emptyVisual } from "../../src/shared/model";

test("edits one page's lettering, persists it by version and previews it in the reader", async () => {
  const server = await preview({
    configFile: "vite.renderer.config.ts",
    preview: { host: "127.0.0.1", port: 4194, strictPort: true },
  });
  let browser: Awaited<ReturnType<typeof chromium.launch>> | undefined;
  try {
    browser = await chromium.launch({
      channel: "msedge",
      headless: true,
      timeout: 10000,
    });
    const page = await browser.newPage({
      viewport: { width: 1500, height: 1000 },
    });
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    const sample = createProject();
    sample.story.title = "Lettering prototype";
    sample.setup = "ready";
    sample.assets.image = {
      id: "image",
      path: "assets/image.png",
      mime: "image/png",
      width: 1000,
      height: 1600,
    };
    const version = {
      id: "v1",
      assetId: "image",
      approved: true,
      createdAt: new Date().toISOString(),
    };
    sample.pages = [
      {
        ...emptyVisual("page-one"),
        activeVersionId: "v1",
        versions: [version, { ...version, id: "v2" }],
      },
    ];
    const image = await sharp({
      create: { width: 1000, height: 1600, channels: 3, background: "#87ab91" },
    })
      .png()
      .toBuffer();
    await page.addInitScript(
      ({ sample, image }) => {
        let project =
          JSON.parse(localStorage.getItem("lettering-project") ?? "null") ??
          sample;
        Object.defineProperty(window, "comics", {
          value: {
            onBeforeClose: () => {},
            cancelVideo: async () => {},
            listProjects: async () => ({
              errors: [],
              projects: [
                {
                  id: project.id,
                  root: "fixture",
                  title: project.story.title,
                  status: "active",
                  updatedAt: new Date().toISOString(),
                  openedAt: new Date().toISOString(),
                },
              ],
            }),
            openRecentProject: async () => structuredClone(project),
            saveProject: async (value: any) => {
              project = structuredClone(value);
              localStorage.setItem(
                "lettering-project",
                JSON.stringify(project),
              );
            },
            listResources: async () => [],
            listStyles: async () => [],
            readAsset: async () => image,
            exportPageImage: async () => {
              localStorage.setItem("lettering-export", JSON.stringify(project));
              return true;
            },
          },
        });
      },
      { sample, image: `data:image/png;base64,${image.toString("base64")}` },
    );
    const open = async () => {
      await page
        .getByRole("button", { name: "Продолжить", exact: true })
        .click();
      await page.getByRole("button", { name: "Страницы", exact: true }).click();
      await page.getByRole("tab", { name: "Текст", exact: true }).click();
    };
    await page.goto("http://127.0.0.1:4194");
    await open();
    await page
      .getByRole("combobox", { name: "Режим текста", exact: true })
      .selectOption("overlay");
    await page
      .getByRole("button", { name: "Добавить надпись", exact: true })
      .click();
    const text = page.getByLabel("Текст надписи", { exact: true });
    await text.fill("Привет, мир!\nHello, world!");
    await page
      .getByRole("combobox", { name: "Форма облачка", exact: true })
      .selectOption("thought");
    await page
      .getByRole("combobox", { name: "Шрифт", exact: true })
      .selectOption("Georgia");
    await page.getByLabel("Размер шрифта", { exact: true }).fill("24");
    await page.getByLabel("Жирный шрифт", { exact: true }).check();
    const handle = page.getByRole("button", {
      name: "Переместить надпись 1",
      exact: true,
    });
    await handle.press("ArrowRight");
    await page.getByText("Положение, размер и хвост", { exact: true }).click();
    await expect(page.getByLabel("Слева, %", { exact: true })).toHaveValue(
      "11",
    );
    await page.getByLabel("Ширина, %", { exact: true }).fill("45");
    await page.getByLabel("Высота, %", { exact: true }).fill("20");
    await expect(
      page.getByRole("img", { name: "Текстовый слой страницы", exact: true }),
    ).toBeVisible();
    await page.getByLabel("Скрыть надпись", { exact: true }).check();
    await expect(
      page.getByRole("img", { name: "Текстовый слой страницы", exact: true }),
    ).toHaveCount(0);
    await page.getByLabel("Скрыть надпись", { exact: true }).uncheck();
    await text.fill("Слишком длинная реплика ".repeat(30));
    await page.getByLabel("Размер шрифта", { exact: true }).fill("100");
    const exportButton = page.getByRole("button", {
      name: "Экспорт страницы PNG",
      exact: true,
    });
    await expect(exportButton).toBeDisabled();
    await text.fill("Привет, мир!\nHello, world!");
    await page.getByLabel("Размер шрифта", { exact: true }).fill("24");
    await exportButton.click();
    const exported = await page.evaluate(() =>
      JSON.parse(localStorage.getItem("lettering-export")!),
    );
    expect(exported.pages[0].versions[0].textLayers[0]).toMatchObject({
      text: "Привет, мир!\nHello, world!",
      kind: "thought",
      font: "Georgia",
      bold: true,
      region: { x: 0.11, width: 0.45, height: 0.2 },
    });
    expect(exported.pages[0].versions[0].approved).toBe(false);
    await page.screenshot({
      path: "test-results/lettering-prototype.png",
      fullPage: true,
    });
    await page.getByRole("tab", { name: "Версии", exact: true }).click();
    if (!(await page.getByRole("button", { name: /^Версия 1/ }).isVisible()))
      await page.getByText("Версии · 2", { exact: true }).click();
    await page.getByRole("button", { name: /^Версия 2/ }).click();
    await page.getByRole("tab", { name: "Текст", exact: true }).click();
    await expect(
      page.getByRole("combobox", { name: "Режим текста", exact: true }),
    ).toHaveValue("embedded");
    await expect(text).toHaveCount(0);
    await page.getByRole("tab", { name: "Версии", exact: true }).click();
    if (!(await page.getByRole("button", { name: /^Версия 1/ }).isVisible()))
      await page.getByText("Версии · 2", { exact: true }).click();
    await page.getByRole("button", { name: /^Версия 1$/ }).click();
    await page.getByRole("tab", { name: "Текст", exact: true }).click();
    await expect(text).toHaveValue("Привет, мир!\nHello, world!");
    await expect(
      page.getByText("Всё сохранено", { exact: true }),
    ).toBeVisible();
    await page.reload();
    await open();
    await expect(text).toHaveValue("Привет, мир!\nHello, world!");
    await page.getByRole("button", { name: "Читать", exact: true }).click();
    await expect(
      page.getByRole("img", { name: "Текстовый слой страницы", exact: true }),
    ).toBeVisible();
    expect(errors).toEqual([]);
  } finally {
    await browser?.close();
    await new Promise<void>((resolve, reject) =>
      server.httpServer.close((error) => (error ? reject(error) : resolve())),
    );
  }
});
