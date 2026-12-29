import { enterWorkbench } from "./workbench";
import { test, expect, _electron as electron } from "@playwright/test";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { makeFrame, makePage, type Project } from "../../src/shared/model";

test("layout choices, locks, saved presets, manual contours and previous geometry survive reopening", async () => {
  test.setTimeout(60000);
  const root = await mkdtemp(path.join(os.tmpdir(), "comic-layout-engine-"));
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
    seed.pages = [makePage("page", ["f0", "f1", "f2"], "cinema-3")];
    for (const id of seed.pages[0].frameIds)
      seed.frames[id] = makeFrame({
        id,
        action: "A traveler waits.",
        composition: "Medium view",
        characterIds: [],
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
      .getByRole("button", { name: "Подобрать разметку", exact: true })
      .click();
    const gallery = page.getByRole("dialog", {
      name: "Варианты разметки",
      exact: true,
    });
    await expect(gallery.locator(".layout-choice")).toHaveCount(4);
    await gallery
      .getByRole("checkbox", {
        name: "Простая разметка без вставок и перекрытий",
        exact: true,
      })
      .check();
    await gallery
      .getByRole("button", { name: /Широкая последовательность/ })
      .click();
    await expect
      .poll(async () => (await manifest()).pages[0].templateId)
      .toBe("custom");
    const baseline = (await manifest()).pages[0].panelLayouts!;
    await page
      .getByRole("button", { name: "Подобрать разметку", exact: true })
      .click();
    await gallery.getByText("Сохранить текущую сетку", { exact: true }).click();
    await gallery.getByLabel("Название сетки").fill("Stage D favorite");
    await gallery
      .getByRole("button", { name: "Сохранить сетку", exact: true })
      .click();
    await expect(
      gallery.getByRole("button", { name: "Stage D favorite", exact: false }),
    ).toBeVisible();
    await gallery
      .getByRole("button", { name: "Stage D favorite", exact: false })
      .click();
    await page.getByText("Форма, размер и слои кадра", { exact: true }).click();
    await page
      .getByRole("checkbox", {
        name: "Зафиксировать при подборе разметки",
        exact: true,
      })
      .check();
    await page
      .getByRole("button", { name: "Подобрать разметку", exact: true })
      .click();
    await gallery
      .getByRole("button", { name: "Ещё варианты", exact: true })
      .click();
    await gallery.locator(".layout-choice").first().click();
    await expect
      .poll(async () => (await manifest()).pages[0].lockedFrameIds)
      .toEqual(["f0"]);
    const regenerated = await manifest();
    expect(regenerated.pages[0].panelLayouts!.f0).toEqual(baseline.f0);
    expect(regenerated.pages[0].panelLayouts!.f1).not.toEqual(baseline.f1);
    await page.getByRole("button", { name: "Главная", exact: true }).click();
    await page.getByRole("button", { name: "Продолжить", exact: true }).click();
    await enterWorkbench(page);
    await page
      .getByRole("button", { name: "Страница 1", exact: false })
      .first()
      .click();
    await page.getByText("Форма, размер и слои кадра", { exact: true }).click();
    await expect(
      page.getByRole("checkbox", {
        name: "Зафиксировать при подборе разметки",
        exact: true,
      }),
    ).toBeChecked();
    await page
      .getByRole("button", { name: "Вернуть предыдущую разметку", exact: true })
      .click();
    await expect
      .poll(async () => (await manifest()).pages[0].panelLayouts)
      .toEqual(baseline);
    await page.getByRole("button", { name: /^Кадр 2 / }).click();
    await page
      .getByLabel("Форма кадра", { exact: true })
      .selectOption("polygon");
    await page.getByText("Точки контура", { exact: true }).click();
    await page.getByLabel("Точка 1: X", { exact: true }).fill("15");
    await expect
      .poll(
        async () => (await manifest()).pages[0].panelLayouts!.f1.points?.[0].x,
      )
      .toBe(0.15);
    await expect(page.getByText(/Проверьте разметку:/)).toBeVisible();
    const final = await manifest();
    expect(final.pages[0].frameIds).toEqual(seed.pages[0].frameIds);
    expect(final.layoutPresets?.[0].name).toBe("Stage D favorite");
    for (const id of seed.pages[0].frameIds) {
      expect(final.frames[id].action).toBe(seed.frames[id].action);
      expect(final.frames[id].variants).toEqual(seed.frames[id].variants);
      expect(final.frames[id].texts).toEqual(seed.frames[id].texts);
    }
    expect(errors).toEqual([]);
  } finally {
    await app.close();
    await rm(root, { recursive: true, force: true });
  }
});
