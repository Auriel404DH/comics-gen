import { enterWorkbench } from "./workbench";
import { test, expect, _electron as electron } from "@playwright/test";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
test("empty or cancelled scenario export leaves the project saveable; style samples stay drafts", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "comic-safety-"));
  const app = await electron.launch({
    args: ["."],
    env: { ...process.env, COMIC_TEST_ROOT: root },
  });
  try {
    const page = await app.firstWindow();
    await page
      .getByRole("button", { name: "＋ Создать комикс", exact: true })
      .click();
    await enterWorkbench(page);
    await page
      .getByRole("button", { name: "Сценарий для ChatGPT", exact: true })
      .click();
    await expect(page.getByRole("alert")).toContainText("хотя бы один кадр");
    const before = JSON.parse(
      await readFile(path.join(root, "manifest.json"), "utf8"),
    );
    expect(before.exchange.revision).toBe(0);
    expect(before.exchange.lastExported).toBeNull();
    await page
      .getByRole("button", { name: "＋ Страница", exact: true })
      .click();
    await page
      .getByRole("button", { name: "Страница 1", exact: false })
      .first()
      .click();
    await page.getByRole("button", { name: "＋ Кадр", exact: true }).click();
    await app.evaluate(({ dialog }) => {
      dialog.showSaveDialog = (async () => ({
        canceled: true,
        filePath: "",
      })) as typeof dialog.showSaveDialog;
    });
    await page
      .getByRole("button", { name: "Сценарий для ChatGPT", exact: true })
      .click();
    await expect(page.locator(".status")).toContainText("Всё сохранено");
    const after = JSON.parse(
      await readFile(path.join(root, "manifest.json"), "utf8"),
    );
    expect(after.exchange.revision).toBe(0);
    expect(after.exchange.lastExported).toBeNull();
    const image = await app.evaluate(({ nativeImage }) => [
      ...nativeImage
        .createFromBitmap(Buffer.alloc(4 * 4 * 4, 255), { width: 4, height: 4 })
        .toPNG(),
    ]);
    const sample = path.join(root, "style-sample.png");
    await writeFile(sample, Buffer.from(image));
    await app.evaluate(({ dialog }, file) => {
      dialog.showOpenDialog = (async () => ({
        canceled: false,
        filePaths: [file],
      })) as typeof dialog.showOpenDialog;
    }, sample);
    const result = await page.evaluate(async () => {
      const old = (await window.comics.listStyles())[0],
        draft = { ...old, name: "Unsaved test rename" };
      await window.comics.addStyleExample(draft);
      const saved = (await window.comics.listStyles()).find(
        (s) => s.id === old.id,
      )!;
      return { before: old.name, after: saved.name };
    });
    expect(result.after).toBe(result.before);
  } finally {
    await app.close();
    await rm(root, { recursive: true, force: true });
  }
});
