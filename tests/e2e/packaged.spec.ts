import { test, expect, _electron as electron } from "@playwright/test";
import path from "node:path";
import { existsSync } from "node:fs";
test("packaged Windows executable opens its bundled editor without a dev server", async () => {
  const executablePath = path.resolve(
    "out/Comic Studio-win32-x64/Comic Studio.exe",
  );
  test.skip(!existsSync(executablePath), "Run npm run build first");
  const app = await electron.launch({ executablePath, args: [] });
  try {
    const page = await app.firstWindow();
    await expect(page).toHaveTitle("Редактор комиксов");
    await expect(
      page.getByRole("button", { name: "＋ Создать комикс", exact: true }),
    ).toBeVisible();
    expect(page.url().startsWith("file:")).toBe(true);
    expect(await app.evaluate(({ app }) => app.isPackaged)).toBe(true);
  } finally {
    await app.close();
  }
});
