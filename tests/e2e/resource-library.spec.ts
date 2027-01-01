import { chromium, expect, test } from "@playwright/test";
import { preview } from "vite";
import { createProject, emptyVisual } from "../../src/shared/model";

test("opens standalone libraries and edits structured JSON without losing unsaved changes", async () => {
  const server = await preview({
    configFile: "vite.renderer.config.ts",
    preview: { host: "127.0.0.1", port: 4193, strictPort: true },
  });
  let browser: Awaited<ReturnType<typeof chromium.launch>> | undefined;
  try {
    browser = await chromium.launch({
      channel: "msedge",
      headless: true,
      timeout: 10000,
    });
    const page = await browser.newPage();
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    const sample = createProject();
    sample.setup = "ready";
    sample.pages = [
      {
        ...emptyVisual("page-one"),
        brief: "A quiet reaction and a large silhouette",
      },
    ];
    await page.addInitScript((sample: any) => {
      let currentProject = sample;
      const files = new Map<string, any>();
      const histories = new Map<string, any[]>();
      Object.defineProperty(window, "comics", {
        value: {
          onBeforeClose: () => {},
          cancelVideo: async () => {},
          listProjects: async () => ({ projects: [], errors: [] }),
          listResources: async (kind: string) =>
            [...files.values()]
              .filter((file) => file.kind === kind)
              .map((file) => ({
                kind,
                ...file.definition,
                solution:
                  file.kind === "solution" ? file.definition : undefined,
              })),
          readResource: async (_kind: string, id: string) =>
            structuredClone(files.get(id)),
          listStyleHistory: async () => [],
          listSolutionHistory: async (id: string) =>
            (histories.get(id) ?? []).map((file) => ({
              ...file.definition.version,
              createdAt: "",
              note: "Saved",
            })),
          readSolutionVersion: async (id: string, versionId: string) =>
            structuredClone(
              histories
                .get(id)!
                .find((file) => file.definition.version.id === versionId),
            ),
          listStyles: async () => [],
          createProject: async () => structuredClone(currentProject),
          saveProject: async (project: any) => {
            currentProject = structuredClone(project);
          },
          selectLibrarySolution: async (id: string, pageId: string) => {
            const project = structuredClone(currentProject);
            project.pages.find(
              (page: any) => page.id === pageId,
            ).visualSolutions = [structuredClone(files.get(id).definition)];
            project.revision++;
            currentProject = project;
            return structuredClone(project);
          },
          saveResource: async (file: any) => {
            const saved = structuredClone(file);
            if (saved.kind === "solution") {
              const history = histories.get(saved.definition.id) ?? [];
              saved.definition.version = {
                id: `version-${history.length + 1}`,
                number: history.length + 1,
              };
              history.push(structuredClone(saved));
              histories.set(saved.definition.id, history);
            }
            files.set(saved.definition.id, saved);
            return structuredClone(saved);
          },
          deleteResource: async (_kind: string, id: string) => files.delete(id),
          exportResource: async () => true,
        },
      });
    }, sample);
    await page.goto("http://127.0.0.1:4193");
    await page
      .getByRole("button", { name: "Библиотека стилей", exact: true })
      .click();
    await expect(
      page.getByRole("heading", { name: "Библиотека стилей", exact: true }),
    ).toBeVisible();
    await page
      .getByRole("button", { name: "Создать стиль", exact: true })
      .click();
    const editor = page.getByLabel("Определение JSON", { exact: true });
    const file = JSON.parse(await editor.inputValue());
    file.definition.name = "Test pencil";
    file.definition.rules.linework = "Broken graphite strokes";
    await editor.fill(JSON.stringify(file));
    await expect(
      page.getByRole("button", { name: "Мои комиксы", exact: true }),
    ).toBeDisabled();
    await page
      .getByRole("button", { name: "Сохранить JSON", exact: true })
      .click();
    await expect(
      page.getByRole("heading", { name: "Test pencil", exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Экспортировать JSON", exact: true }),
    ).toBeEnabled();
    await page.getByRole("button", { name: "Персонажи", exact: true }).click();
    await page
      .getByRole("button", { name: "Создать персонажа", exact: true })
      .click();
    const character = JSON.parse(await editor.inputValue());
    character.definition.name = "Gwen";
    character.definition.appearance.face = "Soft oval";
    await editor.fill(JSON.stringify(character));
    await page
      .getByRole("button", { name: "Сохранить JSON", exact: true })
      .click();
    await expect(
      page.getByRole("heading", { name: "Gwen", exact: true }),
    ).toBeVisible();
    character.unsupported = true;
    await editor.fill(JSON.stringify(character));
    await page
      .getByRole("button", { name: "Сохранить JSON", exact: true })
      .click();
    await expect(page.getByRole("alert")).toBeVisible();
    await page
      .getByRole("button", { name: "Отменить изменения", exact: true })
      .click();
    await expect(editor).not.toHaveValue(/unsupported/);
    await page
      .getByRole("button", { name: "Удалить из библиотеки", exact: true })
      .click();
    await expect(
      page.getByText("Библиотека пока пуста.", { exact: true }),
    ).toBeVisible();
    await page
      .getByRole("button", { name: "Визуальные решения", exact: true })
      .click();
    await expect(
      page.getByRole("heading", {
        name: "Библиотека визуальных решений",
        exact: true,
      }),
    ).toBeVisible();
    await page
      .getByRole("button", { name: "Создать визуальное решение", exact: true })
      .click();
    const solution = JSON.parse(await editor.inputValue());
    solution.definition.name = "Tall figure with reaction insets";
    solution.definition.take =
      "A large silhouette anchors smaller adjacent panels";
    solution.definition.ignore = "Source cast and drawing technique";
    solution.definition.tags = ["scale", "reaction"];
    solution.definition.status = "favorite";
    await editor.fill(JSON.stringify(solution));
    await expect(
      page.getByRole("button", { name: "Мои комиксы", exact: true }),
    ).toBeDisabled();
    await page
      .getByRole("button", { name: "Сохранить JSON", exact: true })
      .click();
    await expect(
      page.getByRole("heading", {
        name: solution.definition.name,
        exact: true,
      }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Экспортировать JSON", exact: true }),
    ).toBeEnabled();
    const search = page.getByRole("searchbox", { name: "Поиск приёмов" });
    await search.fill("REACTION scale");
    await expect(
      page.getByText("Найдено: 1 из 1", { exact: true }),
    ).toBeVisible();
    await search.fill("missing");
    await expect(
      page.getByText("Найдено: 0 из 1", { exact: true }),
    ).toBeVisible();
    await search.fill("");
    await page
      .getByRole("combobox", { name: "Тип приёма", exact: true })
      .selectOption("angle");
    await expect(
      page.getByText("Найдено: 0 из 1", { exact: true }),
    ).toBeVisible();
    await page
      .getByRole("combobox", { name: "Тип приёма", exact: true })
      .selectOption("composition");
    await page
      .getByRole("combobox", { name: "Статус карточки", exact: true })
      .selectOption("favorite");
    await expect(
      page.getByText("Найдено: 1 из 1", { exact: true }),
    ).toBeVisible();
    const revision = JSON.parse(await editor.inputValue());
    revision.definition.take = "A diagonal transition";
    await editor.fill(JSON.stringify(revision));
    await page
      .getByRole("button", { name: "Сохранить JSON", exact: true })
      .click();
    await expect(
      page.getByRole("heading", {
        name: "История карточки · версия 2",
        exact: true,
      }),
    ).toBeVisible();
    await page
      .getByRole("button", { name: "Посмотреть версию 1", exact: true })
      .click();
    await page
      .getByRole("button", { name: "Восстановить в черновик", exact: true })
      .click();
    expect(JSON.parse(await editor.inputValue()).definition.take).toBe(
      solution.definition.take,
    );
    await expect(
      page.getByRole("button", { name: "Мои комиксы", exact: true }),
    ).toBeDisabled();
    await page
      .getByRole("button", { name: "Сохранить JSON", exact: true })
      .click();
    await expect(
      page.getByRole("heading", {
        name: "История карточки · версия 3",
        exact: true,
      }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Стили", exact: true }).click();
    await expect(
      page.getByRole("heading", { name: "Библиотека стилей", exact: true }),
    ).toBeVisible();
    await page
      .getByRole("button", { name: "Мои комиксы", exact: true })
      .click();
    await page.getByRole("button", { name: /Создать комикс/ }).click();
    await page.getByRole("button", { name: "Страницы", exact: true }).click();
    await page.getByRole("tab", { name: "Запрос", exact: true }).click();
    await page.getByText("Визуальные решения · 0", { exact: true }).click();
    await page
      .getByRole("button", { name: "Подобрать приёмы", exact: true })
      .click();
    const apply = page.getByRole("button", {
      name: `Применить «${solution.definition.name}»`,
      exact: true,
    });
    await expect(apply).toBeVisible();
    await expect(
      page.getByText("Визуальные решения · 0", { exact: true }),
    ).toBeVisible();
    await page
      .getByRole("button", {
        name: `Не предлагать «${solution.definition.name}» на этой странице`,
        exact: true,
      })
      .click();
    await expect(apply).toHaveCount(0);
    await page.getByText("Исключённые приёмы · 1", { exact: true }).click();
    await page
      .getByRole("button", { name: "Вернуть в подбор", exact: true })
      .click();
    await expect(apply).toBeVisible();
    await page
      .getByRole("checkbox", {
        name: "Предлагать приёмы автоматически",
        exact: true,
      })
      .check();
    await apply.click();
    await expect(
      page.getByText("Визуальные решения · 1", { exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Убрать со страницы", exact: true }),
    ).toBeVisible();
    expect(errors).toEqual([]);
  } finally {
    await browser?.close();
    await new Promise<void>((resolve, reject) =>
      server.httpServer.close((error) => (error ? reject(error) : resolve())),
    );
  }
});
