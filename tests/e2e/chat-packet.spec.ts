import { chromium, expect, test } from "@playwright/test";
import { preview } from "vite";
import sharp from "sharp";
import { createProject, emptyVisual } from "../../src/shared/model";
import { newTextLayer } from "../../src/shared/pageLettering";

test("exports context from the project header and keeps page inspector behavior", async () => {
  test.setTimeout(60000);
  const server = await preview({
    configFile: "vite.renderer.config.ts",
    preview: { host: "127.0.0.1", port: 4200, strictPort: true },
  });
  let browser: Awaited<ReturnType<typeof chromium.launch>> | undefined;
  try {
    const sample = createProject();
    sample.setup = "ready";
    for (const id of ["one", "two"])
      sample.assets[id] = {
        id,
        path: `assets/${id}.png`,
        mime: "image/png",
        width: 400,
        height: 600,
      };
    sample.pages = ["one", "two"].map((id) => ({
      ...emptyVisual(id),
      brief: "A quiet scene",
      activeVersionId: `v-${id}`,
      versions: [
        {
          id: `v-${id}`,
          assetId: id,
          approved: true,
          createdAt: new Date().toISOString(),
          textMode: "overlay" as const,
          textLayers: [{ ...newTextLayer(`text-${id}`), text: "Wait." }],
        },
      ],
    }));
    const bytes = await sharp({
      create: { width: 400, height: 600, channels: 4, background: "blue" },
    })
      .png()
      .toBuffer();
    const image = `data:image/png;base64,${bytes.toString("base64")}`;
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
      ({ sample, image }) => {
        let project =
          JSON.parse(localStorage.getItem("chat-project") ?? "null") ?? sample;
        Object.defineProperty(window, "comics", {
          value: {
            onBeforeClose: () => {},
            cancelVideo: async () => {},
            listResources: async () => [],
            listStyles: async () => [],
            listSeries: async () => [],
            readAsset: async () => image,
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
              localStorage.setItem("chat-project", JSON.stringify(project));
            },
            copyText: async (text: string) => {
              localStorage.setItem("chat-message", text);
            },
            importImage: async () => ({
              id: "extra",
              path: "assets/extra.png",
              mime: "image/png",
              width: 400,
              height: 600,
            }),
            exportContext: async (mode: string) => {
              localStorage.setItem("context-mode", mode);
              localStorage.setItem("context-project", JSON.stringify(project));
              return {
                status: "exported",
                folder: "fixture/context",
                mode,
                exportId: "export-one",
                imageCount: 2,
              };
            },
          },
        });
      },
      { sample, image },
    );
    await page.goto("http://127.0.0.1:4200");
    await page.getByRole("button", { name: "Продолжить", exact: true }).click();
    const inspector = page.getByRole("complementary", {
      name: "Настройки страницы",
      exact: true,
    });
    const tabs = inspector.getByRole("tablist");
    await expect(tabs.getByRole("tab")).toHaveCount(5);
    const firstTab = tabs.getByRole("tab", { name: "Страница", exact: true });
    await firstTab.focus();
    await firstTab.press("ArrowRight");
    await expect(
      tabs.getByRole("tab", { name: "Текст", exact: true }),
    ).toHaveAttribute("aria-selected", "true");
    await tabs.getByRole("tab", { name: "Переход", exact: true }).click();
    await inspector.screenshot({
      path: "test-results/page-inspector-transition.png",
    });
    await page.setViewportSize({ width: 1100, height: 800 });
    await tabs.getByRole("tab", { name: "Страница", exact: true }).click();
    await inspector.screenshot({
      path: "test-results/page-inspector-compact.png",
    });
    const bounds = await inspector.boundingBox();
    expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(1100);
    const field = inspector.getByRole("textbox", {
      name: "Пожелание к перегенерации или исправление · English",
      exact: true,
    });
    await field.fill("Keep the glass in the right hand");
    await tabs.getByRole("tab", { name: "Запрос", exact: true }).click();
    await tabs.getByRole("tab", { name: "Страница", exact: true }).click();
    await expect(field).toHaveValue("Keep the glass in the right hand");
    await expect(
      page.getByRole("button", { name: "В чат", exact: true }),
    ).toHaveCount(0);
    await page.getByRole("button", { name: "Комикс", exact: true }).click();
    await page
      .getByText("Пожелания и договорённости комикса", { exact: true })
      .click();
    await page
      .getByLabel("Что обязательно сохранить", { exact: true })
      .fill("Бокал в правой руке");
    await page
      .getByRole("button", { name: "Экспорт контекста", exact: true })
      .click();
    await expect(page.getByText(/Полный контекст сохранён/)).toBeVisible();
    expect(
      await page.evaluate(() => localStorage.getItem("context-mode")),
    ).toBe("full");
    const exported = await page.evaluate(() =>
      JSON.parse(localStorage.getItem("context-project")!),
    );
    expect(exported.contextBrief.preserve).toBe("Бокал в правой руке");
    await page.getByRole("button", { name: "Страницы", exact: true }).click();
    await page
      .getByRole("button", { name: "Обновление контекста", exact: true })
      .click();
    await expect(page.getByText(/Обновление контекста сохранён/)).toBeVisible();
    expect(
      await page.evaluate(() => localStorage.getItem("context-mode")),
    ).toBe("update");
    expect(errors).toEqual([]);
  } finally {
    await browser?.close();
    await server.close();
  }
});
