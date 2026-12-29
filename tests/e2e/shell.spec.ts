import { test, expect, _electron as electron } from "@playwright/test";
import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
test("desktop shell isolates Node and exposes only the app bridge", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "comic-shell-profile-"));
  const app = await electron.launch({ args: [".", `--user-data-dir=${root}`] });
  try {
    const page = await app.firstWindow();
    await expect(page).toHaveTitle("Редактор комиксов");
    await expect(
      page.getByRole("heading", { name: "Мои комиксы" }),
    ).toBeVisible();
    await expect(
      page.getByRole("navigation", { name: "Разделы комиксов" }),
    ).toBeVisible();
    expect(await page.evaluate(() => typeof (window as any).require)).toBe(
      "undefined",
    );
    expect(await page.evaluate(() => window.comics.getAppInfo())).toEqual({
      version: "0.1.0",
    });
  } finally {
    await app.close();
    await rm(root, { recursive: true, force: true });
  }
});
