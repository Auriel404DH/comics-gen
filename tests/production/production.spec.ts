import { enterWorkbench } from "../e2e/workbench";
import { test, expect, _electron as electron } from "@playwright/test";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { loadBuiltInStyles } from "../../src/main/styles/builtInStyles";
import { projectSchema } from "../../src/shared/projectSchema";
import {
  collectPanelPromptContext,
  promptConfig,
} from "../../src/features/prompts/panelPromptContext";
import { formatPanelPrompt } from "../../src/features/prompts/formatPanelPrompt";
import { productionProject, sourceDirectory, outputDirectory } from "./fixture";
import { importProductionArt, exportProduction, saveResults } from "./workflow";
import { exportScript } from "../../src/features/script/exportScript";
import { writeReview } from "./review";

test("prepare generation packages", async () => {
  const styles = await loadBuiltInStyles(path.resolve("resources/styles"));
  await mkdir(path.join(sourceDirectory, "prompts"), { recursive: true });
  for (const style of styles) {
    const p = projectSchema.parse(productionProject(style));
    for (const id of p.pages.flatMap((page) => page.frameIds)) {
      const prompt = formatPanelPrompt(
        collectPanelPromptContext(
          p,
          id,
          promptConfig(p, id, { referenceIds: [], detail: "compact" }),
        ),
      );
      await writeFile(
        path.join(sourceDirectory, "prompts", `${style.id}-${id}.txt`),
        prompt + "\n",
        "utf8",
      );
      expect(prompt).toContain(p.frames[id].action);
      expect(prompt).toContain(style.profile!.visualCode);
    }
  }
  expect(styles).toHaveLength(5);
});

test("production workflow with real generated art in five profiles", async () => {
  await mkdir(outputDirectory, { recursive: true });
  await writeFile(
    path.join(outputDirectory, "run-status.json"),
    JSON.stringify({ verified: false, startedAt: new Date().toISOString() }),
  );
  const styles = await loadBuiltInStyles(path.resolve("resources/styles"));
  for (const style of styles) {
    const root = path.join(outputDirectory, "projects", style.id);
    await mkdir(root, { recursive: true });
    const app = await electron.launch({
      args: ["."],
      env: { ...process.env, COMIC_TEST_ROOT: root },
    });
    try {
      const page = await app.firstWindow();
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      const previous = await readFile(
        path.join(root, "manifest.json"),
        "utf8",
      ).then(
        (text) => JSON.parse(text),
        (error) => {
          if (error.code === "ENOENT") return null;
          throw error;
        },
      );
      if (previous) {
        await page
          .getByRole("button", { name: "Продолжить", exact: true })
          .click();
        await enterWorkbench(page);
        await page
          .getByRole("button", { name: "≡ Сценарий", exact: true })
          .click();
      } else
        await page
          .getByRole("button", { name: "＋ Создать комикс", exact: true })
          .click();
      await enterWorkbench(page);
      await expect(
        page.getByRole("heading", { name: "Сценарий", exact: true }),
      ).toBeVisible();
      const existing = JSON.parse(
        await readFile(path.join(root, "manifest.json"), "utf8"),
      );
      let p = productionProject(style);
      p.id = existing.id;
      p.revision = existing.revision + 1;
      p = projectSchema.parse(await importProductionArt(app, page, p));
      await page.evaluate((project) => window.comics.saveProject(project), p);
      await page.getByRole("button", { name: "Главная", exact: true }).click();
      await page
        .getByRole("button", { name: "Продолжить", exact: true })
        .click();
      await enterWorkbench(page);
      await page
        .getByRole("button", { name: "Страница 1", exact: false })
        .first()
        .click();
      const exports = path.join(outputDirectory, "exports", style.id);
      await exportProduction(app, page, p, exports);
      const withText = await readFile(
        path.join(exports, "pages/with-text/page-01.png"),
      );
      const clean = await readFile(
        path.join(exports, "pages/without-text/page-01.png"),
      );
      expect(withText.equals(clean)).toBe(false);
      await page.screenshot({
        path: path.join(root, "editor.png"),
        fullPage: true,
      });
      if (style.id === "ink-creatures") {
        const art = p.frames.minimal.variants[1].assetId;
        await page
          .getByRole("button", { name: "Страница 3", exact: false })
          .first()
          .click();
        await page
          .getByText("Форма, размер и слои кадра", { exact: true })
          .click();
        await page
          .getByLabel("Форма кадра", { exact: true })
          .selectOption("polygon");
        await page.getByLabel("Кадр: height", { exact: true }).fill("500");
        await expect(
          page.getByText(/Форма или пропорции панели изменились/),
        ).toBeVisible();
        await expect
          .poll(
            async () =>
              JSON.parse(
                await readFile(path.join(root, "manifest.json"), "utf8"),
              ).pages[2].panelLayouts.minimal.height,
          )
          .toBe(500);
        p = projectSchema.parse(
          JSON.parse(await readFile(path.join(root, "manifest.json"), "utf8")),
        );
        await exportProduction(
          app,
          page,
          p,
          path.join(exports, "unadjusted-layout"),
          "page",
          "geometry",
        );
        await page
          .getByText("Сдвиг Y", { exact: true })
          .locator("..")
          .getByRole("spinbutton")
          .fill("-100");
        await expect(
          page.getByText(/Форма или пропорции панели изменились/),
        ).not.toBeVisible();
        await page
          .getByRole("button", { name: "Главная", exact: true })
          .click();
        await page
          .getByRole("button", { name: "Продолжить", exact: true })
          .click();
        await enterWorkbench(page);
        p = projectSchema.parse(
          JSON.parse(await readFile(path.join(root, "manifest.json"), "utf8")),
        );
        expect(p.frames.minimal.variants[1].assetId).toBe(art);
        expect(
          p.frames.minimal.variants[1].cropHistory!.length,
        ).toBeGreaterThan(0);
        await page
          .getByRole("button", { name: "Страница 3", exact: false })
          .first()
          .click();
        await exportProduction(
          app,
          page,
          p,
          path.join(exports, "after-layout-change"),
          "page",
          "geometry",
        );
      }
      await writeFile(
        path.join(root, "scenario.comic.json"),
        JSON.stringify(exportScript(p), null, 2),
      );
      await saveResults(p, root);
      expect(errors).toEqual([]);
    } finally {
      await app.close();
    }
  }
  await writeFile(
    path.join(outputDirectory, "run-status.json"),
    JSON.stringify({ verified: true, completedAt: new Date().toISOString() }),
  );
  await writeReview(styles, true);
});

test("review existing production exports without launching Electron", async () => {
  const styles = await loadBuiltInStyles(path.resolve("resources/styles"));
  const status = await readFile(
    path.join(outputDirectory, "run-status.json"),
    "utf8",
  ).then(
    (s) => JSON.parse(s),
    () => ({ verified: false }),
  );
  await writeReview(styles, status.verified === true);
  expect(
    await readFile(path.join(outputDirectory, "review.html"), "utf8"),
  ).toContain("Tea at Closing Time");
});
