import { chromium, expect, test } from "@playwright/test";
import { preview } from "vite";
import { readFile } from "node:fs/promises";
import sharp from "sharp";
import { createProject, emptyVisual } from "../../src/shared/model";
import { newTextLayer } from "../../src/shared/pageLettering";

test("compares versions side by side, toggles without reloading and isolates a synchronized region", async () => {
  const server = await preview({
    configFile: "vite.renderer.config.ts",
    preview: { host: "127.0.0.1", port: 4196, strictPort: true },
  });
  let browser: Awaited<ReturnType<typeof chromium.launch>> | undefined;
  try {
    const first = process.env.COMIC_COMPARISON_BEFORE
      ? await readFile(process.env.COMIC_COMPARISON_BEFORE)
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
    const second = process.env.COMIC_COMPARISON_AFTER
      ? await readFile(process.env.COMIC_COMPARISON_AFTER)
      : await sharp({
          create: {
            width: 1000,
            height: 1600,
            channels: 3,
            background: "#c2af8d",
          },
        })
          .png()
          .toBuffer();
    const wide = await sharp({
      create: { width: 800, height: 600, channels: 3, background: "#5282a4" },
    })
      .png()
      .toBuffer();
    const sample = createProject();
    sample.setup = "ready";
    sample.story.title = "Comparison validation";
    const pictures: Record<string, string> = {};
    for (const [id, bytes] of [
      ["a", first],
      ["b", second],
      ["wide", wide],
    ] as const) {
      const metadata = await sharp(bytes).metadata();
      sample.assets[id] = {
        id,
        path: `assets/${id}.png`,
        mime: "image/png",
        width: metadata.width!,
        height: metadata.height!,
      };
      pictures[id] = `data:image/png;base64,${bytes.toString("base64")}`;
    }
    sample.assets.bad = {
      ...sample.assets.a,
      id: "bad",
      path: "assets/missing.png",
    };
    const date = new Date().toISOString();
    const layer = {
      ...newTextLayer("overlay"),
      text: "Layer B",
      region: { x: 0.6, y: 0.65, width: 0.35, height: 0.16 },
    };
    sample.pages = [
      {
        ...emptyVisual("page-one"),
        activeVersionId: "v2",
        versions: [
          {
            id: "v1",
            assetId: "a",
            createdAt: date,
            approved: true,
            promptId: "p1",
            note: "До локальной правки",
          },
          {
            id: "v2",
            assetId: "b",
            createdAt: date,
            approved: false,
            promptId: "p2",
            note: "После локальной правки",
            textMode: "overlay",
            textLayers: [layer],
          },
          { id: "v3", assetId: "wide", createdAt: date, approved: false },
          { id: "v4", assetId: "bad", createdAt: date, approved: false },
        ],
        prompts: [
          {
            id: "p1",
            kind: "generate",
            text: "Original shot prompt",
            assetIds: ["a"],
            createdAt: date,
            references: [{ assetId: "a", role: "Original composition" }],
          },
          {
            id: "p2",
            kind: "edit",
            text: "Change only the upper-left detail",
            assetIds: ["a"],
            createdAt: date,
            sourceVersionId: "v1",
            region: { x: 0.1, y: 0.1, width: 0.3, height: 0.2 },
          },
        ],
      },
    ];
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
      ({ sample, pictures }) => {
        let project = sample;
        (window as any).imageReads = 0;
        (window as any).projectWrites = 0;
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
              (window as any).projectWrites++;
              localStorage.setItem(
                "comparison-project",
                JSON.stringify(project),
              );
            },
            readAsset: async (asset: any) => {
              (window as any).imageReads++;
              if (!pictures[asset.id])
                throw Error("Missing comparison fixture");
              return pictures[asset.id];
            },
          },
        });
      },
      { sample, pictures },
    );
    await page.goto("http://127.0.0.1:4196");
    await page.getByRole("button", { name: "Продолжить", exact: true }).click();
    await page.getByRole("button", { name: "Страницы", exact: true }).click();
    await page.getByRole("tab", { name: "Версии", exact: true }).click();
    const open = page.getByRole("button", {
      name: "Сравнить версии",
      exact: true,
    });
    await open.click();
    const dialog = page.getByRole("dialog", {
      name: "Сравнение версий",
      exact: true,
    });
    await expect(dialog).toBeVisible();
    await expect(
      dialog.getByRole("combobox", { name: "Версия A", exact: true }),
    ).toHaveValue("v1");
    await expect(
      dialog.getByRole("combobox", { name: "Версия B", exact: true }),
    ).toHaveValue("v2");
    await expect(
      dialog.getByText("До локальной правки", { exact: false }),
    ).toBeVisible();
    await dialog.getByText("Запрос и референсы A · 1", { exact: true }).click();
    await expect(
      dialog.getByText("Original shot prompt", { exact: true }),
    ).toBeVisible();
    await expect(
      dialog.getByText("Original composition", { exact: true }),
    ).toBeVisible();
    const zoom = dialog.getByRole("slider", {
      name: "Общий масштаб",
      exact: true,
    });
    await zoom.press("Home");
    for (let index = 0; index < 19; index++) await zoom.press("ArrowRight");
    await expect(zoom).toHaveValue("200");
    await dialog
      .getByRole("group", { name: "Сравнение A", exact: true })
      .press("ArrowDown");
    const pans = await dialog
      .locator(".comparison-world")
      .evaluateAll((nodes) =>
        nodes.map((node) => node.getAttribute("data-pan")),
      );
    expect(pans[0]).toBe(pans[1]);
    await dialog
      .getByRole("button", { name: "Переключение", exact: true })
      .click();
    await expect(
      dialog.locator(".comparison-sheet > img:not(.lettering-art)"),
    ).toHaveCount(2);
    const reads = await page.evaluate(() => (window as any).imageReads);
    await dialog
      .getByRole("button", { name: "Переключить A/B", exact: true })
      .click();
    await expect(
      dialog.getByText("Показана версия B", { exact: true }),
    ).toBeVisible();
    await dialog
      .getByRole("group", { name: "Переключение версий A/B", exact: true })
      .press("Space");
    await expect(
      dialog.getByText("Показана версия A", { exact: true }),
    ).toBeVisible();
    expect(await page.evaluate(() => (window as any).imageReads)).toBe(reads);
    await dialog
      .getByRole("checkbox", { name: "Показывать текстовые слои", exact: true })
      .uncheck();
    await expect(dialog.locator(".lettering-art")).toHaveCount(0);
    await dialog.getByRole("button", { name: "Область", exact: true }).click();
    await dialog
      .getByRole("button", { name: "Показать всю страницу", exact: true })
      .click();
    const viewport = dialog.getByRole("group", {
      name: "Сравнение A",
      exact: true,
    });
    const bounds = (await viewport.boundingBox())!;
    await page.mouse.move(
      bounds.x + bounds.width * 0.2,
      bounds.y + bounds.height * 0.2,
    );
    await page.mouse.down();
    await page.mouse.move(
      bounds.x + bounds.width * 0.6,
      bounds.y + bounds.height * 0.65,
      { steps: 4 },
    );
    await page.mouse.up();
    await dialog
      .getByRole("button", { name: "Сравнить только область", exact: true })
      .click();
    const clips = await dialog
      .locator(".comparison-world")
      .evaluateAll((nodes) =>
        nodes.map((node) => (node as HTMLElement).style.clipPath),
      );
    expect(clips[0]).toContain("inset(");
    expect(clips[0]).toBe(clips[1]);
    await page.screenshot({
      path: "test-results/comparison-area.png",
      fullPage: true,
    });
    await dialog.getByRole("button", { name: "Рядом", exact: true }).click();
    await dialog
      .getByRole("combobox", { name: "Версия B", exact: true })
      .selectOption("v3");
    await expect(dialog.getByText(/800×600/)).toBeVisible();
    await dialog
      .getByRole("button", { name: "Вписать страницу", exact: true })
      .click();
    await page.screenshot({
      path: "test-results/comparison-different-sizes.png",
      fullPage: true,
    });
    await dialog
      .getByRole("combobox", { name: "Версия B", exact: true })
      .selectOption("v4");
    await expect(dialog.getByRole("alert")).toContainText(
      "Missing comparison fixture",
    );
    await dialog
      .getByRole("combobox", { name: "Версия B", exact: true })
      .selectOption("v2");
    await expect(dialog.getByRole("alert")).toHaveCount(0);
    expect(await page.evaluate(() => (window as any).projectWrites)).toBe(0);
    await dialog
      .getByRole("button", { name: "Сделать A активной", exact: true })
      .click();
    await expect(dialog).toHaveCount(0);
    await expect(
      page.getByText("Всё сохранено", { exact: true }),
    ).toBeVisible();
    const saved = await page.evaluate(() =>
      JSON.parse(localStorage.getItem("comparison-project")!),
    );
    expect(saved.pages[0].activeVersionId).toBe("v1");
    expect(saved.pages[0].versions).toHaveLength(4);
    await open.click();
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
    await expect(open).toBeFocused();
    expect(errors).toEqual([]);
  } finally {
    await browser?.close();
    await new Promise<void>((resolve, reject) =>
      server.httpServer.close((error) => (error ? reject(error) : resolve())),
    );
  }
});
