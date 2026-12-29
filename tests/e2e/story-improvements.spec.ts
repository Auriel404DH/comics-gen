import { enterWorkbench } from "./workbench";
import { test, expect, _electron as electron } from "@playwright/test";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { makeFrame, makePage, type Project } from "../../src/shared/model";
import { exportScript } from "../../src/features/script/exportScript";

test("optional storytelling characteristics persist, survive scenario exchange and reach the panel prompt", async () => {
  test.setTimeout(60000);
  const root = await mkdtemp(
    path.join(os.tmpdir(), "comic-story-improvements-"),
  );
  const app = await electron.launch({
    args: ["."],
    env: { ...process.env, COMIC_TEST_ROOT: root },
  });
  const manifest = async (): Promise<Project> =>
    JSON.parse(await readFile(path.join(root, "manifest.json"), "utf8"));
  try {
    const page = await app.firstWindow();
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page
      .getByRole("button", { name: "＋ Создать комикс", exact: true })
      .click();
    await enterWorkbench(page);
    await expect(
      page.getByRole("heading", { name: "Сценарий", exact: true }),
    ).toBeVisible();
    const seed = await manifest();
    seed.pages = [makePage("page", ["frame"])];
    seed.frames.frame = makeFrame({
      id: "frame",
      action: "She adjusts a lantern handle.",
      composition: "Hand and coat visible.",
      characterIds: [],
      locationIds: [],
      texts: [],
    });
    seed.frames.frame.prompt = {
      text: "HAND EDIT",
      sourceRevision: 0,
      manuallyEdited: true,
    };
    seed.revision++;
    await page.evaluate((p) => window.comics.saveProject(p), seed);
    await page.getByRole("button", { name: "Главная", exact: true }).click();
    await page.getByRole("button", { name: "Продолжить", exact: true }).click();
    await enterWorkbench(page);
    await page.getByRole("button", { name: "≡ Сценарий", exact: true }).click();
    await page
      .getByText("Визуальные характеристики кадра · необязательно", {
        exact: true,
      })
      .click();
    await expect(
      page.getByRole("combobox", { name: "Роль кадра", exact: true }),
    ).toHaveValue("");
    await page
      .getByRole("combobox", { name: "Роль кадра", exact: true })
      .selectOption("detail");
    await page
      .getByRole("combobox", {
        name: "Повествовательная важность",
        exact: true,
      })
      .selectOption("high");
    await page
      .getByRole("combobox", {
        name: "Эмоциональная интенсивность",
        exact: true,
      })
      .selectOption("medium");
    await page
      .getByRole("combobox", { name: "Темп", exact: true })
      .selectOption("slow");
    await page
      .getByLabel("Крупность и вид · English", { exact: true })
      .fill("close side view");
    await page
      .getByLabel("Ракурс · English", { exact: true })
      .fill("slightly above the hand");
    await page
      .getByLabel("Предпочтительные пропорции · ширина / высота", {
        exact: true,
      })
      .fill("1.6");
    await page
      .getByRole("combobox", {
        name: "Подходит для кадра-вставки",
        exact: true,
      })
      .selectOption("true");
    await page
      .getByRole("combobox", {
        name: "Подходит для перекрытия кадров",
        exact: true,
      })
      .selectOption("false");
    await expect
      .poll(async () => (await manifest()).frames.frame.panelRole)
      .toBe("detail");
    expect((await manifest()).frames.frame.prompt).toMatchObject({
      text: "HAND EDIT",
      sourceRevision: -1,
    });
    await page.getByRole("button", { name: "Главная", exact: true }).click();
    await page.getByRole("button", { name: "Продолжить", exact: true }).click();
    await enterWorkbench(page);
    await page.getByRole("button", { name: "≡ Сценарий", exact: true }).click();
    await page
      .getByText("Визуальные характеристики кадра · необязательно", {
        exact: true,
      })
      .click();
    await expect(
      page.getByRole("combobox", { name: "Роль кадра", exact: true }),
    ).toHaveValue("detail");
    await expect(
      page.getByRole("combobox", {
        name: "Подходит для перекрытия кадров",
        exact: true,
      }),
    ).toHaveValue("false");
    const incoming = exportScript(await manifest());
    incoming.pages[0].frames[0].panelRole = "reaction";
    incoming.pages[0].frames[0].pacing = "fast";
    await page
      .getByRole("button", { name: "Импорт сценария", exact: true })
      .click();
    await page.getByLabel("JSON сценария").fill(JSON.stringify(incoming));
    await page
      .getByRole("button", {
        name: "Проверить и посмотреть изменения",
        exact: true,
      })
      .click();
    const conflicts = page.locator(".modal").getByRole("combobox");
    await expect(conflicts).toHaveCount(2);
    for (const conflict of await conflicts.all())
      await conflict.selectOption("incoming");
    await page
      .getByRole("button", { name: "Применить изменения", exact: true })
      .click();
    await expect
      .poll(async () => (await manifest()).frames.frame.panelRole)
      .toBe("reaction");
    await page
      .getByRole("button", { name: "Запрос сценария", exact: true })
      .click();
    await expect(
      page.getByLabel("Итоговый промпт", { exact: true }),
    ).toHaveValue(/comic, not a film storyboard/);
    await expect(
      page.getByLabel("Итоговый промпт", { exact: true }),
    ).toHaveValue(/baseExchangeRevision 1/);
    await page.getByRole("button", { name: "Закрыть", exact: true }).click();
    await page
      .getByRole("button", { name: "Страница 1", exact: false })
      .first()
      .click();
    await page
      .getByRole("button", { name: "Запрос для ChatGPT", exact: true })
      .click();
    const prompt = page.getByLabel("Итоговый промпт", { exact: true });
    await expect(prompt).toHaveValue("HAND EDIT");
    await page
      .getByRole("button", { name: "Пересобрать промпт", exact: true })
      .click();
    await page
      .getByRole("button", { name: "Принять новую версию", exact: true })
      .click();
    await expect(prompt).toHaveValue(/close side view/);
    await expect(prompt).toHaveValue(/slightly above the hand/);
    await expect(prompt).toHaveValue(/1016 × 1856/);
    await page.getByRole("button", { name: "Закрыть", exact: true }).click();
    expect(errors).toEqual([]);
  } finally {
    await app.close();
    await rm(root, { recursive: true, force: true });
  }
});
