import { test, expect, _electron as electron } from "@playwright/test";
test("desktop shell isolates Node and exposes only the app bridge", async () => {
  const app = await electron.launch({ args: ["."] });
  try {
    const page = await app.firstWindow();
    await expect(page).toHaveTitle("Редактор комиксов");
    await expect(
      page.getByRole("navigation", { name: "Страницы и кадры" }),
    ).toBeVisible();
    await expect(
      page.getByRole("complementary", { name: "Настройки" }),
    ).toBeVisible();
    expect(await page.evaluate(() => typeof (window as any).require)).toBe(
      "undefined",
    );
    expect(await page.evaluate(() => window.comics.getAppInfo())).toEqual({
      version: "0.1.0",
    });
  } finally {
    await app.close();
  }
});
