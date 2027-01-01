import { chromium, expect, test } from "@playwright/test";
import { preview } from "vite";
import sharp from "sharp";
import { createProject, emptyVisual } from "../../src/shared/model";

test("remembers state, warns after changes and preserves original prompt snapshots", async () => {
  test.setTimeout(60000);
  const server = await preview({
    configFile: "vite.renderer.config.ts",
    preview: { host: "127.0.0.1", port: 4197, strictPort: true },
  });
  let browser: Awaited<ReturnType<typeof chromium.launch>> | undefined;
  try {
    const sample = createProject();
    sample.setup = "ready";
    sample.story.title = "Continuity validation";
    sample.story.characters = [
      { id: "hero", name: "Гвен", description: "A traveler" },
    ];
    sample.references.hero = emptyVisual("hero");
    const date = new Date().toISOString();
    for (const id of ["first", "second", "third", "alternate"])
      sample.assets[id] = {
        id,
        path: `assets/${id}.png`,
        mime: "image/png",
        width: 1000,
        height: 1600,
      };
    sample.pages = ["first", "second", "third"].map((id, index) => ({
      ...emptyVisual(`page-${index + 1}`),
      brief: "Continue the traveler’s action at the doorway.",
      activeVersionId: `v${index + 1}`,
      versions: [
        { id: `v${index + 1}`, assetId: id, createdAt: date, approved: true },
      ],
    }));
    sample.pages[0].versions.push({
      id: "alternate",
      assetId: "alternate",
      createdAt: date,
      approved: true,
    });
    const image = await sharp({
      create: { width: 1000, height: 1600, channels: 3, background: "#87ab91" },
    })
      .png()
      .toBuffer();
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
          JSON.parse(localStorage.getItem("continuity-project") ?? "null") ??
          sample;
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
                "continuity-project",
                JSON.stringify(project),
              );
            },
            readAsset: async () => image,
            copyText: async (text: string) => {
              (window as any).copiedPrompt = text;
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
      await page.getByRole("tab", { name: "Переход", exact: true }).click();
    };
    const selectPage = async (number: string) => {
      await page
        .getByRole("button", { name: new RegExp(`^Страница ${number}`) })
        .click();
      await page.getByRole("tab", { name: "Переход", exact: true }).click();
    };
    await page.goto("http://127.0.0.1:4197");
    await open();
    const panel = page.getByRole("region", {
      name: "Память и переход",
      exact: true,
    });
    const facts = [
      { category: "clothing", text: "Куртка расстёгнута", confirmed: true },
      { category: "objects", text: "Стакан в левой руке", confirmed: true },
      {
        category: "action",
        text: "Начала оборачиваться, поворот ещё не завершён",
        confirmed: false,
      },
    ];
    for (const [index, fact] of facts.entries()) {
      await panel
        .getByRole("button", { name: "Добавить наблюдение", exact: true })
        .click();
      const row = panel.getByRole("group", {
        name: `Наблюдение ${index + 1}`,
        exact: true,
      });
      await row.getByLabel("Кто или что", { exact: true }).fill("Гвен");
      await row
        .getByRole("combobox", { name: "Тип наблюдения", exact: true })
        .selectOption(fact.category);
      await row
        .getByRole("textbox", { name: "Наблюдение", exact: true })
        .fill(fact.text);
      if (fact.confirmed)
        await row
          .getByRole("checkbox", {
            name: "Подтверждено по картинке",
            exact: true,
          })
          .check();
    }
    await panel
      .getByRole("textbox", {
        name: "Фактическое состояние в конце страницы — English",
        exact: true,
      })
      .fill("Гвен начала оборачиваться у двери.");
    await selectPage("02");
    await expect(
      panel.getByText("Переход ещё не проверен.", { exact: true }),
    ).toBeVisible();
    await expect(panel.getByText(/Стакан в левой руке/)).toBeVisible();
    await panel
      .getByRole("textbox", {
        name: "Осознанные изменения в переходе",
        exact: true,
      })
      .fill("Время не прошло; продолжаем тот же поворот.");
    const review = panel.getByRole("button", {
      name: "Проверил переход по текущим изображениям",
      exact: true,
    });
    await page.getByRole("tab", { name: "Переход", exact: true }).click();
    await review.click();
    await expect(
      panel.getByText("Переход проверен для текущего контекста.", {
        exact: true,
      }),
    ).toBeVisible();
    await panel
      .getByRole("button", {
        name: "Взять за основу предыдущую память",
        exact: true,
      })
      .click();
    await panel.locator(".continuity-observation summary").first().click();
    await expect(
      panel
        .getByRole("checkbox", {
          name: "Подтверждено по картинке",
          exact: true,
        })
        .first(),
    ).not.toBeChecked();
    const prepare = page.getByRole("button", {
      name: "Подготовить промпт",
      exact: true,
    });
    const copy = page.getByRole("button", {
      name: "Скопировать запрос",
      exact: true,
    });
    await page.getByRole("tab", { name: "Запрос", exact: true }).click();
    await prepare.click();
    await copy.click();
    const original = await page.evaluate(
      () => (window as any).copiedPrompt as string,
    );
    expect(original).toContain("Стакан в левой руке");
    expect(original).toContain('"tentative"');
    await selectPage("01");
    await panel.locator(".continuity-observation summary").nth(1).click();
    const objectRow = panel.getByRole("group", {
      name: "Наблюдение 2",
      exact: true,
    });
    await objectRow
      .getByRole("textbox", { name: "Наблюдение", exact: true })
      .fill("Стакан теперь на столе.");
    await expect(
      objectRow.getByRole("checkbox", {
        name: "Подтверждено по картинке",
        exact: true,
      }),
    ).not.toBeChecked();
    await objectRow
      .getByRole("checkbox", { name: "Подтверждено по картинке", exact: true })
      .check();
    await selectPage("02");
    await expect(
      panel.getByText("Контекст перехода устарел.", { exact: true }),
    ).toBeVisible();
    const stalePrompt = page.getByText(
      "Запрос подготовлен по устаревшему контексту.",
      { exact: true },
    );
    await page.getByRole("tab", { name: "Запрос", exact: true }).click();
    await expect(stalePrompt).toBeVisible();
    await copy.click();
    expect(await page.evaluate(() => (window as any).copiedPrompt)).toBe(
      original,
    );
    await page.getByRole("tab", { name: "Переход", exact: true }).click();
    await review.click();
    await page.getByRole("tab", { name: "Запрос", exact: true }).click();
    await expect(stalePrompt).toBeVisible();
    await page.getByRole("tab", { name: "Запрос", exact: true }).click();
    await prepare.click();
    await copy.click();
    const updated = await page.evaluate(
      () => (window as any).copiedPrompt as string,
    );
    expect(updated).toContain("Стакан теперь на столе.");
    expect(updated).not.toContain("Стакан в левой руке");
    await selectPage("01");
    await page.getByRole("tab", { name: "Версии", exact: true }).click();
    await page.getByText("Версии · 2", { exact: true }).click();
    await page.getByRole("button", { name: /^Версия 2/ }).click();
    await selectPage("02");
    await expect(
      panel.getByText(/Выбрана другая версия предыдущей/),
    ).toBeVisible();
    await page.getByRole("tab", { name: "Переход", exact: true }).click();
    await review.click();
    await page.getByRole("tab", { name: "Страница", exact: true }).click();
    await page.getByText("Порядок страницы", { exact: true }).click();
    await page.getByRole("button", { name: "Выше", exact: true }).click();
    await page.getByRole("tab", { name: "Переход", exact: true }).click();
    await expect(panel.getByText(/Изменился сосед/)).toBeVisible();
    await page.getByRole("tab", { name: "Переход", exact: true }).click();
    await review.click();
    await expect(
      panel.getByText("Переход проверен для текущего контекста.", {
        exact: true,
      }),
    ).toBeVisible();
    await expect(
      page.getByText("Всё сохранено", { exact: true }),
    ).toBeVisible();
    const saved = await page.evaluate(() =>
      JSON.parse(localStorage.getItem("continuity-project")!),
    );
    const target = saved.pages.find((value: any) => value.id === "page-2");
    expect(target.continuityReview.source).toBeNull();
    expect(target.versions[0].endMemory.facts).toHaveLength(3);
    expect(
      target.versions[0].endMemory.facts.every(
        (fact: any) => fact.certainty === "assumed",
      ),
    ).toBe(true);
    expect(target.prompts[0].text).toBe(original);
    await page.screenshot({
      path: "test-results/continuity-memory.png",
      fullPage: true,
    });
    await page.reload();
    await open();
    await expect(
      panel.getByText("Переход проверен для текущего контекста.", {
        exact: true,
      }),
    ).toBeVisible();
    expect(errors).toEqual([]);
  } finally {
    await browser?.close();
    await new Promise<void>((resolve, reject) =>
      server.httpServer.close((error) => (error ? reject(error) : resolve())),
    );
  }
});
