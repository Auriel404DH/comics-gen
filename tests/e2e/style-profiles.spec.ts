import { enterWorkbench } from "./workbench";
import { test, expect, _electron as electron } from "@playwright/test";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import type { Project } from "../../src/shared/model";

test("referenced profiles, editable copies and project snapshots survive a library update and restart", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "comic-profiles-"));
  let app = await electron.launch({
    args: ["."],
    env: { ...process.env, COMIC_TEST_ROOT: root },
  });
  const manifest = async (): Promise<Project> =>
    JSON.parse(await readFile(path.join(root, "manifest.json"), "utf8"));
  try {
    let page = await app.firstWindow();
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page
      .getByRole("button", { name: "＋ Создать комикс", exact: true })
      .click();
    await enterWorkbench(page);
    await expect(
      page.getByRole("heading", { name: "Сценарий", exact: true }),
    ).toBeVisible();
    const oldStyle = (await manifest()).style;
    await page
      .getByRole("button", { name: "◈ Библиотека стилей", exact: true })
      .click();
    const card = page.locator(".style-grid > .card").filter({
      has: page.getByRole("heading", { name: "INK CREATURES", exact: true }),
    });
    await expect(card).toContainText("Версия 1.1.0");
    await expect(page.locator(".form-area img")).toHaveCount(5);
    await expect
      .poll(() =>
        page
          .locator(".form-area img")
          .evaluateAll((images) =>
            images.every(
              (image) => (image as HTMLImageElement).naturalWidth > 500,
            ),
          ),
      )
      .toBe(true);
    expect((await manifest()).style).toEqual(oldStyle);
    await card.getByText("Спецификация и Visual Code", { exact: true }).click();
    await expect(card).toContainText("reference.png");
    await expect(card).toContainText("Heavy expressive black ink masses");
    await card
      .getByRole("button", { name: "Создать копию", exact: true })
      .click();
    const editor = page.locator(".form-area > .card");
    await editor.locator("input").first().fill("My custom ink");
    await editor
      .getByText("Художественный профиль · расширенные настройки", {
        exact: true,
      })
      .click();
    await page.getByLabel("Версия профиля", { exact: true }).fill("1.1.1");
    await page
      .getByRole("button", { name: "Сохранить в библиотеку", exact: true })
      .click();
    const custom = page.locator(".style-grid > .card").filter({
      has: page.getByRole("heading", { name: "My custom ink", exact: true }),
    });
    await expect(custom).toContainText("Версия 1.1.1");
    await custom.getByRole("button", { name: "Выбрать", exact: true }).click();
    await expect
      .poll(async () => (await manifest()).style.profile?.version)
      .toBe("1.1.1");
    const selected = (await manifest()).style;
    expect(selected.id).not.toBe("ink-creatures");
    expect(selected.exampleAssetIds).toHaveLength(1);
    expect(Object.keys((await manifest()).assets)).toEqual(
      selected.exampleAssetIds,
    );
    const asset = (await manifest()).assets[selected.exampleAssetIds[0]];
    expect(
      (await readFile(path.join(root, asset.path))).subarray(0, 8),
    ).toEqual(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));

    await page
      .getByRole("button", { name: "◈ Библиотека стилей", exact: true })
      .click();
    await custom.getByRole("button", { name: "Изменить", exact: true }).click();
    await editor
      .getByText("Художественный профиль · расширенные настройки", {
        exact: true,
      })
      .click();
    await page.getByLabel("Версия профиля", { exact: true }).fill("1.1.2");
    await page
      .getByRole("button", { name: "Сохранить в библиотеку", exact: true })
      .click();
    await expect(custom).toContainText("Версия 1.1.2");
    expect((await manifest()).style).toEqual(selected);
    const original = (
      await page.evaluate(() => window.comics.listStyles())
    ).find((s) => s.id === "ink-creatures")!;
    expect(original.profile!.version).toBe("1.1.0");
    expect(errors).toEqual([]);
    await app.close();

    app = await electron.launch({
      args: ["."],
      env: { ...process.env, COMIC_TEST_ROOT: root },
    });
    page = await app.firstWindow();
    await page.getByRole("button", { name: "Продолжить", exact: true }).click();
    await enterWorkbench(page);
    expect((await manifest()).style).toEqual(selected);
    const reloaded = await page.evaluate(() => window.comics.listStyles());
    expect(reloaded.find((s) => s.id === selected.id)!.profile!.version).toBe(
      "1.1.2",
    );
  } finally {
    await app.close();
    await rm(root, { recursive: true, force: true });
  }
});
