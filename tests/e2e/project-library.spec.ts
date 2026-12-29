import { enterWorkbench } from "./workbench";
import { test, expect, _electron as electron } from "@playwright/test";
import { mkdtemp, rm, readFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
test("home, checkpoint restore, lifecycle and reopening survive a restart", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "comic-library-e2e-"));
  let app = await electron.launch({
    args: ["."],
    env: { ...process.env, COMIC_TEST_ROOT: root },
  });
  try {
    let page = await app.firstWindow();
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await expect(
      page.getByRole("heading", { name: "Мои комиксы" }),
    ).toBeVisible();
    await page
      .getByRole("button", { name: "＋ Создать комикс", exact: true })
      .click();
    await enterWorkbench(page);
    await page.getByRole("button", { name: "Сохранения", exact: true }).click();
    await page
      .getByRole("textbox", { name: "Имя контрольной точки" })
      .fill("Original");
    await page
      .getByRole("button", { name: "Сохранить точку", exact: true })
      .click();
    await expect(page.getByText("Original", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Закрыть", exact: true }).click();
    await page.evaluate(async () => {
      const p = await window.comics.openRecentProject(
        (await window.comics.listProjects()).projects[0].root,
      );
      p.story.title = "Edited";
      p.revision++;
      await window.comics.saveProject(p);
    });
    await page.getByRole("button", { name: "Сохранения", exact: true }).click();
    page.once("dialog", (d) => d.accept());
    await page
      .getByRole("button", { name: "Восстановить", exact: true })
      .click();
    await expect(
      page.getByText("Перед восстановлением", { exact: true }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Закрыть", exact: true }).click();
    await page.getByRole("button", { name: "Главная", exact: true }).click();
    await expect(
      page.getByRole("heading", { name: "Untitled story", exact: true }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Завершить", exact: true }).click();
    await page.getByRole("button", { name: /Завершённые/ }).click();
    await expect(
      page.getByRole("heading", { name: "Untitled story", exact: true }),
    ).toBeVisible();
    await page.getByRole("button", { name: "В корзину", exact: true }).click();
    await page.getByRole("button", { name: /Корзина/ }).click();
    await page
      .getByRole("button", { name: "Восстановить", exact: true })
      .click();
    await page.getByRole("button", { name: /Завершённые/ }).click();
    await expect(
      page.getByRole("heading", { name: "Untitled story", exact: true }),
    ).toBeVisible();
    expect(errors).toEqual([]);
    await app.close();
    app = await electron.launch({
      args: ["."],
      env: { ...process.env, COMIC_TEST_ROOT: root },
    });
    page = await app.firstWindow();
    await page.getByRole("button", { name: /Завершённые/ }).click();
    await page.getByRole("button", { name: "Продолжить", exact: true }).click();
    await enterWorkbench(page);
    await expect(
      page.getByRole("button", { name: "Сохранения", exact: true }),
    ).toBeVisible();
    const saved = JSON.parse(
      await readFile(path.join(root, "manifest.json"), "utf8"),
    );
    expect(saved.story.title).toBe("Untitled story");
    expect(saved.library.status).toBe("completed");
  } finally {
    await app.close();
    await rm(root, { recursive: true, force: true });
  }
});
