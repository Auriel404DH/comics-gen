import { chromium, expect, test } from "@playwright/test";
import { preview } from "vite";
import sharp from "sharp";
import { writeFile } from "node:fs/promises";
import {
  createProject,
  emptyVisual,
  activeVersion,
} from "../../src/shared/model";
import { renderPageImage } from "../../src/main/export/pageImage";

test("creates a series and cover, protects debuts and controls each publication target", async () => {
  test.setTimeout(60000);
  const server = await preview({
    configFile: "vite.renderer.config.ts",
    preview: { host: "127.0.0.1", port: 4198, strictPort: true },
  });
  let browser: Awaited<ReturnType<typeof chromium.launch>> | undefined;
  try {
    const sample = createProject();
    sample.setup = "ready";
    sample.story.characters = [
      { id: "hero", name: "Gwen", description: "A familiar traveler" },
      {
        id: "new",
        name: "Secret Newcomer",
        description: "Do not reveal this identity",
      },
    ];
    const date = new Date().toISOString();
    for (const id of ["body", "face", "new-face", "cover-art"])
      sample.assets[id] = {
        id,
        path: `assets/${id}.png`,
        mime: "image/png",
        width: 1000,
        height: 1500,
      };
    sample.pages = [
      {
        ...emptyVisual("page-one"),
        brief: "A quiet scene.",
        activeVersionId: "v1",
        versions: [
          { id: "v1", assetId: "body", approved: true, createdAt: date },
        ],
      },
    ];
    sample.references = {
      hero: {
        ...emptyVisual("hero"),
        activeVersionId: "ref",
        versions: [
          { id: "ref", assetId: "face", approved: true, createdAt: date },
        ],
      },
      new: {
        ...emptyVisual("new"),
        activeVersionId: "new-ref",
        versions: [
          {
            id: "new-ref",
            assetId: "new-face",
            approved: true,
            createdAt: date,
          },
        ],
      },
    };
    const art = await sharp(
      Buffer.from(
        '<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="1500"><rect width="1000" height="1500" fill="white"/><path d="M35 40L108 38L111 112L37 109Z M130 39L204 42L201 110L128 113Z" fill="none" stroke="#777" stroke-width="3"/><circle cx="72" cy="70" r="17" fill="none" stroke="#777" stroke-width="3"/><text x="142" y="96" font-size="60" fill="#b066a5">?</text><path d="M350 1020Q500 1100 650 1020L510 1220L510 1330M450 1335L570 1335" fill="none" stroke="#777" stroke-width="5"/></svg>',
      ),
    )
      .png()
      .toBuffer();
    const image = `data:image/png;base64,${art.toString("base64")}`;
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
          JSON.parse(localStorage.getItem("publication-project") ?? "null") ??
          sample;
        const series = new Map<string, any>();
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
              localStorage.setItem(
                "publication-project",
                JSON.stringify(project),
              );
            },
            listSeries: async () => [...series.values()],
            saveSeries: async (value: any) => {
              const saved = {
                ...structuredClone(value),
                revision: value.revision + 1,
              };
              series.set(saved.id, saved);
              return saved;
            },
            readAsset: async () => image,
            importImage: async () => ({
              id: "cover-art",
              path: "assets/cover-art.png",
              mime: "image/png",
              width: 1000,
              height: 1500,
            }),
            exportPageImage: async () => {
              localStorage.setItem(
                "publication-export",
                JSON.stringify(project),
              );
              return true;
            },
            exportPublicationImages: async () => {
              localStorage.setItem(
                "publication-bundle",
                JSON.stringify(project),
              );
              return "fixture/export";
            },
            copyText: async (text: string) => {
              (window as any).copied = text;
            },
          },
        });
      },
      { sample, image },
    );
    await page.goto("http://127.0.0.1:4198");
    await page.getByRole("button", { name: "Продолжить", exact: true }).click();
    await page.getByRole("button", { name: "Комикс", exact: true }).click();
    await page
      .getByRole("button", { name: "Создать серию", exact: true })
      .click();
    await page
      .getByRole("textbox", { name: "Название серии", exact: true })
      .fill("Daily Pencil Stories");
    for (const [index, name] of ["Gwen", "Secret Newcomer"].entries()) {
      await page
        .getByRole("button", {
          name: "Добавить героя в историю серии",
          exact: true,
        })
        .click();
      const row = page.getByRole("group", {
        name: `Герой серии ${index + 1}`,
        exact: true,
      });
      await row
        .getByRole("textbox", { name: "Имя героя серии", exact: true })
        .fill(name);
      await row
        .getByRole("spinbutton", {
          name: "Первое появление: номер выпуска",
          exact: true,
        })
        .fill(String(index + 1));
    }
    await page
      .getByRole("button", { name: "Сохранить серию и применить", exact: true })
      .click();
    await page
      .getByRole("spinbutton", { name: "Номер выпуска", exact: true })
      .fill("2");
    await page
      .getByRole("textbox", {
        name: "Название выпуска (необязательно)",
        exact: true,
      })
      .fill("At the counter");
    await page
      .getByRole("textbox", { name: "Авторская подпись", exact: true })
      .fill("Tester");
    await expect(
      page.getByText("Всё сохранено", { exact: true }),
    ).toBeVisible();
    const savedSeries = await page.evaluate(
      () =>
        JSON.parse(localStorage.getItem("publication-project")!).publication
          .series,
    );
    await page.getByRole("button", { name: "Обложка", exact: true }).click();
    await page
      .getByRole("button", { name: "Создать обложку", exact: true })
      .click();
    await page
      .getByRole("textbox", {
        name: "Рисунок / бытовая деталь обложки",
        exact: true,
      })
      .fill("A glass with olives on the counter.");
    for (const [index, characterId] of ["hero", "new"].entries()) {
      await page
        .getByRole("combobox", { name: "Добавить участника", exact: true })
        .selectOption(`project:${characterId}`);
      await page
        .getByRole("button", { name: "Добавить ячейку", exact: true })
        .click();
      const row = page.getByRole("group", {
        name: `Участник обложки ${index + 1}`,
        exact: true,
      });
      await row
        .getByRole("combobox", { name: "Связь с героем серии", exact: true })
        .selectOption(savedSeries.characters[index].id);
      await expect(
        row.getByText(
          index ? "Новый для читателя: вопросик" : "Знаком читателю: лицо",
          { exact: true },
        ),
      ).toBeVisible();
    }
    const newcomer = page.getByRole("group", {
      name: "Участник обложки 2",
      exact: true,
    });
    await newcomer
      .getByRole("combobox", { name: "Узнаваемость", exact: true })
      .selectOption("known");
    await expect(
      newcomer.getByText("Знаком читателю: лицо", { exact: true }),
    ).toBeVisible();
    await newcomer
      .getByRole("combobox", { name: "Узнаваемость", exact: true })
      .selectOption("new");
    await page
      .getByRole("button", {
        name: "Добавить надписи серии и выпуска",
        exact: true,
      })
      .click();
    await page
      .getByRole("button", { name: "Подготовить запрос обложки", exact: true })
      .click();
    await page
      .getByRole("button", { name: "Скопировать запрос обложки", exact: true })
      .click();
    const prompt = await page.evaluate(() => (window as any).copied as string);
    expect(prompt).not.toContain("Secret Newcomer");
    expect(prompt).toContain("COVER MARKERS EXCEPTION");
    expect(prompt).toContain("exactly 2 small irregular cells");
    await page
      .getByRole("button", { name: "Импортировать обложку", exact: true })
      .click();
    await page
      .getByRole("button", { name: "Утвердить обложку", exact: true })
      .click();
    await page
      .getByRole("button", { name: "Экспорт страницы PNG", exact: true })
      .click();
    const exported = await page.evaluate(() =>
      JSON.parse(localStorage.getItem("publication-export")!),
    );
    expect(exported.pages).toHaveLength(1);
    expect(
      activeVersion(exported.cover)!.textLayers!.some(
        (layer) => layer.text === "Daily Pencil Stories",
      ),
    ).toBe(true);
    await writeFile(
      "test-results/cover-render.png",
      await renderPageImage(art, activeVersion(exported.cover)!),
    );
    await page.getByRole("button", { name: "Читать", exact: true }).click();
    await expect(
      page.getByRole("img", { name: "Обложка выпуска", exact: true }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Обложка", exact: true }).click();
    await page
      .getByRole("checkbox", { name: "Включать обложку в чтение", exact: true })
      .uncheck();
    await page
      .getByRole("checkbox", { name: "Включать обложку в видео", exact: true })
      .check();
    await page
      .getByRole("checkbox", {
        name: "Включать обложку в PNG выпуска",
        exact: true,
      })
      .uncheck();
    await page
      .getByRole("button", { name: "Экспортировать PNG выпуска", exact: true })
      .click();
    const bundle = await page.evaluate(() =>
      JSON.parse(localStorage.getItem("publication-bundle")!),
    );
    expect(bundle.coverSettings).toMatchObject({
      includeReader: false,
      includeVideo: true,
      includeImages: false,
    });
    await page.getByRole("button", { name: "Читать", exact: true }).click();
    await expect(
      page.getByRole("img", { name: "Обложка выпуска", exact: true }),
    ).toHaveCount(0);
    await page.getByRole("button", { name: "Экспорт", exact: true }).click();
    await expect(
      page.getByRole("img", { name: "Обложка выпуска", exact: true }),
    ).toBeVisible();
    await page.reload();
    await page.getByRole("button", { name: "Продолжить", exact: true }).click();
    await page.getByRole("button", { name: "Обложка", exact: true }).click();
    await expect(
      newcomer.getByText("Новый для читателя: вопросик", { exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole("checkbox", {
        name: "Включать обложку в видео",
        exact: true,
      }),
    ).toBeChecked();
    expect(errors).toEqual([]);
  } finally {
    await browser?.close();
    await new Promise<void>((resolve, reject) =>
      server.httpServer.close((error) => (error ? reject(error) : resolve())),
    );
  }
});
