import { chromium, expect, test } from "@playwright/test";
import { preview } from "vite";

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
    await page.addInitScript(() => {
      const files = new Map<string, any>();
      Object.defineProperty(window, "comics", {
        value: {
          onBeforeClose: () => {},
          cancelVideo: async () => {},
          listProjects: async () => ({ projects: [], errors: [] }),
          listResources: async (kind: string) =>
            [...files.values()]
              .filter((file) => file.kind === kind)
              .map((file) => ({ kind, ...file.definition })),
          readResource: async (_kind: string, id: string) =>
            structuredClone(files.get(id)),
          listStyleHistory: async () => [],
          listStyles: async () => [],
          saveResource: async (file: any) => {
            files.set(file.definition.id, structuredClone(file));
            return file;
          },
          deleteResource: async (_kind: string, id: string) => files.delete(id),
          exportResource: async () => true,
        },
      });
    });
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
    expect(errors).toEqual([]);
  } finally {
    await browser?.close();
    await new Promise<void>((resolve, reject) =>
      server.httpServer.close((error) => (error ? reject(error) : resolve())),
    );
  }
});
