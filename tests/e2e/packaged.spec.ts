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
    const profiles = await page.evaluate(async () =>
      (await window.comics.listStyles()).filter((s) => s.builtIn),
    );
    expect(profiles).toHaveLength(5);
    expect(
      profiles.every(
        (s) =>
          s.profile?.specification &&
          s.profile?.visualCode &&
          s.exampleAssetIds.length === 1,
      ),
    ).toBe(true);
    const sizes = await page.evaluate(async () => {
      const styles = (await window.comics.listStyles()).filter(
        (style) => style.builtIn,
      );
      return Promise.all(
        styles.map(async (style) => {
          const image = new Image();
          image.src = await window.comics.readStyleExample(
            style.id,
            style.exampleAssetIds[0],
          );
          await image.decode();
          return { width: image.naturalWidth, height: image.naturalHeight };
        }),
      );
    });
    expect(sizes.every((size) => size.width > 500 && size.height > 500)).toBe(
      true,
    );
  } finally {
    await app.close();
  }
});
