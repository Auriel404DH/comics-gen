import { chromium, expect, test } from "@playwright/test";
import { preview } from "vite";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { createProject, activeVersion } from "../../src/shared/model";
import { scriptSchema } from "../../src/shared/scriptSchema";
import { importScript } from "../../src/features/pages/pageWorkflow";
import { renderPageImage } from "../../src/main/export/pageImage";
import { exportScrollVideo } from "../../src/main/export/videoExport";

test("completes script-to-lettering workflow with a mixed image, editable speech and phone export", async () => {
  test.setTimeout(90000);
  const server = await preview({
    configFile: "vite.renderer.config.ts",
    preview: { host: "127.0.0.1", port: 4195, strictPort: true },
  });
  let browser: Awaited<ReturnType<typeof chromium.launch>> | undefined;
  try {
    const sourcePath = process.env.COMIC_VALIDATION_IMAGE;
    const original = sourcePath
      ? await readFile(sourcePath)
      : await sharp({
          create: {
            width: 1000,
            height: 1600,
            channels: 3,
            background: "#87ab91",
          },
        })
          .png()
          .toBuffer();
    const source = await sharp(original).autoOrient().png().toBuffer();
    const size = await sharp(source).metadata();
    const sample = importScript(
      createProject(),
      scriptSchema.parse({
        schemaVersion: 2,
        scenarioId: "full-lettering",
        story: {
          title: "Lettering validation",
          characters: [
            {
              id: "hero",
              name: "Герой",
              description: "A traveler",
              accentColor: "#efda9c",
            },
          ],
        },
        pages: [
          {
            id: "page-one",
            frames: [
              {
                id: "frame-one",
                action: "The traveler pauses at a doorway",
                texts: [
                  {
                    id: "speech",
                    kind: "dialogue",
                    speakerId: "hero",
                    text: "Привет, мир!",
                  },
                  {
                    id: "caption",
                    kind: "caption",
                    speakerId: "hero",
                    text: "Я помню этот день.",
                  },
                  { id: "sound", kind: "sfx", text: "CLINK" },
                ],
              },
            ],
          },
        ],
      }),
    );
    sample.setup = "ready";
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
    await page.addInitScript(
      ({ sample, width, height }) => {
        let project =
          JSON.parse(localStorage.getItem("full-project") ?? "null") ?? sample;
        Object.defineProperty(window, "comics", {
          value: {
            onBeforeClose: () => {},
            cancelVideo: async () => {},
            listStyles: async () => [],
            listResources: async () => [],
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
              localStorage.setItem("full-project", JSON.stringify(project));
            },
            importImage: async () => ({
              id: "generated",
              path: "assets/generated.png",
              mime: "image/png",
              width,
              height,
            }),
            readAsset: async () => localStorage.getItem("generated-image"),
            exportPageImage: async () => {
              localStorage.setItem("full-export", JSON.stringify(project));
              return true;
            },
          },
        });
      },
      { sample, width: size.width!, height: size.height! },
    );
    await page.goto("http://127.0.0.1:4195");
    await page.getByRole("button", { name: "Продолжить", exact: true }).click();
    await page.getByRole("button", { name: "Страницы", exact: true }).click();
    await page.getByRole("tab", { name: "Текст", exact: true }).click();
    await page
      .getByRole("button", { name: "Перенести текст из сценария", exact: true })
      .click();
    const selector = page.getByRole("combobox", {
      name: "Надпись",
      exact: true,
    });
    await expect(selector.locator("option")).toHaveCount(3);
    const text = page.getByRole("textbox", {
      name: "Текст надписи",
      exact: true,
    });
    await text.fill("Здравствуй, мир!");
    await page
      .getByRole("button", { name: "Перенести текст из сценария", exact: true })
      .click();
    await expect(text).toHaveValue("Здравствуй, мир!");
    await expect(selector.locator("option")).toHaveCount(3);
    await selector.selectOption("text-caption");
    await expect(
      page.getByRole("combobox", {
        name: "Говорящий / повествователь",
        exact: true,
      }),
    ).toHaveValue("hero");
    await page
      .getByRole("button", { name: "Применить акцент к плашке", exact: true })
      .click();
    await page
      .getByRole("combobox", { name: "Надпись размещается", exact: true })
      .selectOption("embedded");
    await expect(
      page.getByRole("combobox", { name: "Режим текста", exact: true }),
    ).toHaveValue("mixed");
    await page.getByRole("tab", { name: "Запрос", exact: true }).click();
    await page
      .getByRole("button", { name: "Подготовить промпт", exact: true })
      .click();
    await expect(
      page.getByText("Всё сохранено", { exact: true }),
    ).toBeVisible();
    const stored = await page.evaluate(() =>
      JSON.parse(localStorage.getItem("full-project")!),
    );
    const prompt = stored.pages[0].prompts.at(-1);
    expect(prompt.text).toContain("MIXED LETTERING");
    expect(prompt.text).not.toContain("Здравствуй, мир!");
    expect(prompt.text.split("Я помню этот день.")).toHaveLength(2);
    const embedded = prompt.letteringPlan.textLayers.filter(
      (layer: any) => layer.rendering === "embedded",
    );
    expect(embedded[0].background).toBe("#efda9c");
    // Simulate the generator's embedded lettering; no external model is called by this test.
    const generated = await renderPageImage(source, {
      textMode: "overlay",
      textLayers: embedded.map((layer: any) => ({
        ...layer,
        rendering: "overlay",
      })),
    });
    await page.evaluate(
      (data) => {
        localStorage.setItem("generated-image", data);
      },
      `data:image/png;base64,${generated.toString("base64")}`,
    );
    await page
      .getByRole("button", { name: "Импортировать изображение", exact: true })
      .click();
    await page.getByRole("tab", { name: "Текст", exact: true }).click();
    const exportButton = page.getByRole("button", {
      name: "Экспорт страницы PNG",
      exact: true,
    });
    await exportButton.click();
    const first = await page.evaluate(() =>
      JSON.parse(localStorage.getItem("full-export")!),
    );
    const before = await renderPageImage(
      generated,
      activeVersion(first.pages[0])!,
    );
    await selector.selectOption("text-speech");
    await text.fill("Привет! Мы снова здесь.");
    await page
      .getByRole("button", { name: "Подогнать шрифт под область", exact: true })
      .click();
    await exportButton.click();
    const second = await page.evaluate(() =>
      JSON.parse(localStorage.getItem("full-export")!),
    );
    const after = await renderPageImage(
      generated,
      activeVersion(second.pages[0])!,
    );
    expect(after).not.toEqual(before);
    expect(activeVersion(second.pages[0])!.textLayers![1].rendering).toBe(
      "embedded",
    );
    if (sourcePath) expect(await readFile(sourcePath)).toEqual(original);
    const review =
      process.env.COMIC_LETTERING_REVIEW_DIR ?? "test-results/lettering-review";
    await mkdir(review, { recursive: true });
    await writeFile(path.join(review, "before.png"), before);
    await writeFile(path.join(review, "after.png"), after);
    const phone = await sharp(after).resize({ width: 360 }).png().toBuffer();
    await writeFile(path.join(review, "phone-360.png"), phone);
    await page.reload();
    await page.getByRole("button", { name: "Продолжить", exact: true }).click();
    await page.getByRole("button", { name: "Страницы", exact: true }).click();
    await page.getByRole("tab", { name: "Текст", exact: true }).click();
    await expect(text).toHaveValue("Привет! Мы снова здесь.");
    await page.getByRole("button", { name: "Читать", exact: true }).click();
    await expect(
      page.getByRole("img", { name: "Текстовый слой страницы", exact: true }),
    ).toBeVisible();
    await page.setViewportSize({ width: 360, height: 800 });
    await page.setContent(
      `<img alt="Страница на телефоне" style="width:100%;display:block" src="data:image/png;base64,${phone.toString("base64")}">`,
    );
    await page.screenshot({
      path: path.join(review, "phone-preview.png"),
      fullPage: true,
    });
    if (process.env.COMIC_LETTERING_REVIEW_DIR)
      await exportScrollVideo(
        [path.resolve(review, "after.png")],
        path.resolve(review, "page.mp4"),
        300,
        new AbortController().signal,
      );
    expect(errors).toEqual([]);
  } finally {
    await browser?.close();
    await new Promise<void>((resolve, reject) =>
      server.httpServer.close((error) => (error ? reject(error) : resolve())),
    );
  }
});
