import { enterWorkbench } from "./workbench";
import { test, expect, _electron as electron } from "@playwright/test";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { makeFrame, makePage, type Project } from "../../src/shared/model";

test("panel and chat context stay separate while history and confirmed provenance survive imports", async () => {
  test.setTimeout(60000);
  const root = await mkdtemp(path.join(os.tmpdir(), "comic-prompt-engine-"));
  const app = await electron.launch({
    args: ["."],
    env: { ...process.env, COMIC_TEST_ROOT: root },
  });
  const manifest = async (): Promise<Project> =>
    JSON.parse(await readFile(path.join(root, "manifest.json"), "utf8"));
  try {
    const page = await app.firstWindow();
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page
      .getByRole("button", { name: "＋ Создать комикс", exact: true })
      .click();
    await enterWorkbench(page);
    await expect(
      page.getByRole("heading", { name: "Сценарий", exact: true }),
    ).toBeVisible();
    const seed = await page.evaluate(() =>
      window.comics.selectLibraryStyle("ink-creatures"),
    );
    seed.story.plot = "PRIVATE FULL PLOT";
    seed.story.characters = [
      {
        id: "hero",
        name: "Mara",
        description:
          "Adult woman with red-and-yellow hair and a leather jacket.",
        assetIds: [],
      },
    ];
    seed.pages = [makePage("page", ["f"])];
    seed.frames.f = makeFrame({
      id: "f",
      action: "She lifts a glass.",
      composition: "Medium side view",
      characterIds: ["hero"],
      locationIds: [],
      texts: [],
    });
    seed.revision++;
    await page.evaluate((p) => window.comics.saveProject(p), seed);
    await page.getByRole("button", { name: "Главная", exact: true }).click();
    await page.getByRole("button", { name: "Продолжить", exact: true }).click();
    await enterWorkbench(page);
    await page
      .getByRole("button", { name: "Страница 1", exact: false })
      .first()
      .click();
    await page
      .getByRole("button", { name: "Запрос для ChatGPT", exact: true })
      .click();
    const prompt = page.getByRole("textbox", {
      name: "Итоговый промпт",
      exact: true,
    });
    await expect(prompt).toHaveValue(/dry-brush textures/);
    expect(await prompt.inputValue()).not.toContain("PRIVATE FULL PLOT");
    expect(await prompt.inputValue()).not.toContain("Mara:");
    await page.getByLabel("Детализация запроса").selectOption("full-context");
    await page
      .getByRole("button", { name: "Пересобрать промпт", exact: true })
      .click();
    await page
      .getByRole("button", { name: "Принять новую версию", exact: true })
      .click();
    await expect(prompt).toHaveValue(/Identity and construction/);
    await page.getByLabel("Тип сообщения").selectOption("context");
    await expect(prompt).toHaveValue(/PRIVATE FULL PLOT/);
    await page
      .getByRole("button", { name: "Копировать контекст", exact: true })
      .click();
    await page.getByLabel("Тип сообщения").selectOption("direction");
    expect(await prompt.inputValue()).not.toContain("PRIVATE FULL PLOT");
    await page.getByLabel("Тип сообщения").selectOption("panel");
    await page.getByLabel("Детализация запроса").selectOption("compact");
    await prompt.fill("MY PREPARED PROMPT");
    await page
      .getByRole("button", {
        name: "Использовать текущий текст с этими настройками",
        exact: true,
      })
      .click();
    await page
      .getByText("Отправленный текст · ручное подтверждение", { exact: true })
      .click();
    await page
      .getByLabel("Отправленный текст", { exact: true })
      .fill("ACTUALLY SENT TEXT");
    await page
      .getByRole("checkbox", { name: /Подтверждаю отправленный текст/ })
      .check();
    await page
      .getByRole("button", { name: "Копировать запрос", exact: true })
      .click();
    await expect
      .poll(
        async () => (await manifest()).frames.f.promptHistory!.at(-1)!.sentText,
      )
      .toBe("ACTUALLY SENT TEXT");
    await page.getByRole("button", { name: "Закрыть", exact: true }).click();
    await expect(
      page.locator('[aria-label="Страница комикса"] canvas'),
    ).toBeVisible();
    await page.evaluate(async () => {
      const canvas = document.createElement("canvas");
      canvas.width = 32;
      canvas.height = 32;
      canvas.getContext("2d")!.fillRect(0, 0, 32, 32);
      const blob = await new Promise<Blob>((resolve) =>
        canvas.toBlob((blob) => resolve(blob!), "image/png"),
      );
      const data = new DataTransfer();
      data.items.add(new File([blob], "panel.png", { type: "image/png" }));
      const rect = document
        .querySelector('[aria-label="Страница комикса"] canvas')!
        .getBoundingClientRect();
      document.querySelector("main")!.dispatchEvent(
        new DragEvent("drop", {
          bubbles: true,
          dataTransfer: data,
          clientX: rect.left + rect.width / 2,
          clientY: rect.top + rect.height / 2,
        }),
      );
    });
    await expect(
      page.getByRole("button", { name: "Вариант 1", exact: true }),
    ).toBeVisible();
    await expect
      .poll(
        async () =>
          (await manifest()).frames.f.variants[0]?.generation?.prompt?.sentText,
      )
      .toBe("ACTUALLY SENT TEXT");
    await page
      .getByRole("button", { name: "Запрос для ChatGPT", exact: true })
      .click();
    await prompt.fill("LATER UNSENT DRAFT");
    await page.getByRole("button", { name: "Закрыть", exact: true }).click();
    await expect
      .poll(async () => (await manifest()).frames.f.prompt.text)
      .toBe("LATER UNSENT DRAFT");
    const record = (await manifest()).frames.f.variants[0].generation!.prompt!;
    expect(record.text).toBe("MY PREPARED PROMPT");
    expect(record.sentText).toBe("ACTUALLY SENT TEXT");
    expect(record.style.profile!.version).toBe("1.1.0");
    await page
      .getByText("Оценка и происхождение варианта", { exact: true })
      .click();
    await expect(
      page.getByLabel("Запрос варианта", { exact: true }),
    ).toHaveValue("MY PREPARED PROMPT");
    await page.getByLabel("Художественная оценка").selectOption("approved");
    await expect
      .poll(async () => (await manifest()).frames.f.variants[0].review)
      .toBe("approved");
    await page
      .getByRole("button", { name: "Запрос для ChatGPT", exact: true })
      .click();
    await page.getByText(/^История запросов ·/).click();
    await page
      .getByRole("button", { name: "Вернуть запрос 2", exact: true })
      .click();
    await expect(prompt).toHaveValue("LATER UNSENT DRAFT");
    await page
      .getByRole("button", { name: "Принять новую версию", exact: true })
      .click();
    await expect(prompt).toHaveValue("MY PREPARED PROMPT");
    await page.getByRole("button", { name: "Закрыть", exact: true }).click();
    expect(
      (await manifest()).frames.f.variants[0].generation!.prompt!.sentText,
    ).toBe("ACTUALLY SENT TEXT");
    expect(errors).toEqual([]);
  } finally {
    await app.close();
    await rm(root, { recursive: true, force: true });
  }
});
