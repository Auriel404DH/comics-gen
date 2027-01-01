import { chromium, expect, test } from "@playwright/test";
import { preview } from "vite";
import { createProject, emptyVisual } from "../../src/shared/model";
import { preparePrompt } from "../../src/features/pages/pageWorkflow";

test("compares library fields, applies one choice and preserves the old prompt after reload", async () => {
  const server = await preview({
    configFile: "vite.renderer.config.ts",
    preview: { host: "127.0.0.1", port: 4199, strictPort: true },
  });
  let browser: Awaited<ReturnType<typeof chromium.launch>> | undefined;
  try {
    const sample = createProject();
    sample.setup = "ready";
    sample.style.name = "Original ink";
    sample.style.description = "Original technique saved in the old prompt";
    sample.style.version = { id: "old-style", number: 1 };
    sample.pages = [{ ...emptyVisual("page-one"), brief: "A quiet scene" }];
    const prompt = preparePrompt(sample, sample.pages[0], false, "generate");
    browser = await chromium.launch({
      channel: "msedge",
      headless: true,
      timeout: 10000,
    });
    const page = await browser.newPage({
      viewport: { width: 1400, height: 1000 },
    });
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.addInitScript(
      ({ sample }) => {
        let project =
          JSON.parse(localStorage.getItem("linked-project") ?? "null") ??
          sample;
        Object.defineProperty(window, "comics", {
          value: {
            onBeforeClose: () => {},
            cancelVideo: async () => {},
            listResources: async () => [],
            listStyles: async () => [],
            listSeries: async () => [],
            listProjects: async () => ({
              errors: [],
              projects: [
                {
                  id: project.id,
                  root: "fixture",
                  title: project.story.title,
                  status: "active",
                  updatedAt: "",
                  openedAt: "",
                },
              ],
            }),
            openRecentProject: async () => structuredClone(project),
            saveProject: async (value: any) => {
              project = structuredClone(value);
              localStorage.setItem("linked-project", JSON.stringify(project));
            },
            compareProjectResource: async (target: any) => {
              const current = {
                schemaVersion: 1,
                kind: "style",
                definition: structuredClone(project.style),
                images: [],
              };
              return {
                target,
                current,
                latest: {
                  ...current,
                  definition: {
                    ...current.definition,
                    name: "Renamed style",
                    description: "Updated pencil technique",
                    version: { id: "new-style", number: 2 },
                  },
                },
                fields: ["name", "description"],
                currentSignature: "old",
                librarySignature: "new",
                revision: project.revision,
              };
            },
            updateProjectResource: async (update: any) => {
              localStorage.setItem(
                "selected-fields",
                JSON.stringify(update.fields),
              );
              if (update.fields.includes("description"))
                project.style.description = "Updated pencil technique";
              if (update.fields.includes("name"))
                project.style.name = "Renamed style";
              delete project.style.version;
              project.revision++;
              localStorage.setItem("linked-project", JSON.stringify(project));
              return structuredClone(project);
            },
            copyText: async (text: string) => {
              localStorage.setItem("copied-prompt", text);
            },
          },
        });
      },
      { sample },
    );
    await page.goto("http://127.0.0.1:4199");
    await page.getByRole("button", { name: "Продолжить", exact: true }).click();
    await page.getByRole("button", { name: "Комикс", exact: true }).click();
    const links = page.getByRole("region", { name: "Связь с библиотеками" });
    await links.getByText("Стиль · Original ink", { exact: true }).click();
    await links.getByRole("button", { name: "Сравнить с библиотекой" }).click();
    await expect(
      links.getByText('"Updated pencil technique"', { exact: true }),
    ).toBeVisible();
    await links
      .getByRole("checkbox", { name: "Описание", exact: true })
      .check();
    await expect(
      links.getByRole("checkbox", { name: "Название", exact: true }),
    ).not.toBeChecked();
    await links
      .getByRole("button", {
        name: "Применить выбранные поля (1)",
        exact: true,
      })
      .click();
    await expect(
      links.getByText("Локальная копия без номера версии", { exact: true }),
    ).toBeVisible();
    expect(
      await page.evaluate(() =>
        JSON.parse(localStorage.getItem("selected-fields")!),
      ),
    ).toEqual(["description"]);
    await page.reload();
    await page.getByRole("button", { name: "Продолжить", exact: true }).click();
    await page.getByRole("button", { name: "Комикс", exact: true }).click();
    await expect(
      page.getByRole("heading", { name: "Стиль · Original ink", exact: true }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Страницы", exact: true }).click();
    await page.getByRole("tab", { name: "Запрос", exact: true }).click();
    await page
      .getByText("Сохранённый контекст ресурсов", { exact: true })
      .click();
    const snapshot = page.locator("details").filter({
      has: page.locator("summary", {
        hasText: "Сохранённый контекст ресурсов",
      }),
    });
    await expect(snapshot.locator("pre")).toContainText(
      "Original technique saved in the old prompt",
    );
    await expect(snapshot.locator("pre")).not.toContainText(
      "Updated pencil technique",
    );
    await page
      .getByRole("button", { name: "Скопировать запрос", exact: true })
      .click();
    expect(
      await page.evaluate(() => localStorage.getItem("copied-prompt")),
    ).toBe(prompt.text);
    expect(errors).toEqual([]);
  } finally {
    await browser?.close();
    await server.close();
  }
});
