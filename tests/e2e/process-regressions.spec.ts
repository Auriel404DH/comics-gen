import { enterWorkbench } from "./workbench";
import { test, expect, _electron as electron } from "@playwright/test";
import { mkdtemp, readFile, readdir, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import type { Project, ScriptDocument } from "../../src/shared/model";

test("manual references, stale prompts, returned lettering and custom-layout warnings survive the UI workflow", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "comic-process-"));
  const app = await electron.launch({
    args: ["."],
    env: { ...process.env, COMIC_TEST_ROOT: root },
  });
  const manifest = async (): Promise<Project> =>
    JSON.parse(await readFile(path.join(root, "manifest.json"), "utf8"));
  try {
    const page = await app.firstWindow();
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page
      .getByRole("button", { name: "＋ Создать комикс", exact: true })
      .click();
    await enterWorkbench(page);
    await expect(
      page.getByRole("heading", { name: "Сценарий", exact: true }),
    ).toBeVisible();
    const assetId = await page.evaluate(async (root) => {
      const p = await window.comics.openRecentProject(root);
      const canvas = document.createElement("canvas");
      canvas.width = 100;
      canvas.height = 100;
      canvas.getContext("2d")!.fillRect(0, 0, 100, 100);
      const blob = await new Promise<Blob>((resolve) =>
        canvas.toBlob((blob) => resolve(blob!), "image/png"),
      );
      const asset = (await window.comics.importImage({
        name: "panel.png",
        bytes: new Uint8Array(await blob.arrayBuffer()),
      }))!;
      p.assets[asset.id] = asset;
      p.story.characters = [
        { id: "hero", name: "Hero", description: "Red hair", assetIds: [] },
      ];
      p.pages = [
        {
          id: "page",
          templateId: "grid-1",
          frameIds: ["f"],
          background: "#ffffff",
          margin: 32,
          gutter: 20,
        },
      ];
      p.frames.f = {
        id: "f",
        action: "Wait",
        composition: "Side view",
        characterIds: ["hero"],
        locationIds: [],
        texts: [{ id: "t", kind: "dialogue", text: "Original line" }],
        referenceIds: [asset.id],
        activeVariantId: "v",
        variants: [
          {
            id: "v",
            assetId: asset.id,
            crop: { scale: 1, offsetX: 0, offsetY: 0 },
            lettering: [
              {
                id: "l",
                sourceTextId: "t",
                kind: "dialogue",
                text: "Original line",
                rect: { x: 0.1, y: 0.1, width: 0.5, height: 0.15 },
                style: p.style.letteringDefaults.dialogue,
              },
            ],
          },
        ],
        prompt: {
          text: "My manual panel prompt",
          sourceRevision: p.revision,
          manuallyEdited: true,
          config: { mode: "fresh", notes: "", referenceIds: [asset.id] },
        },
      };
      const script: ScriptDocument = {
        schemaVersion: 1,
        comicId: p.id,
        scenarioId: `scenario-${p.id}`,
        baseExchangeRevision: 0,
        style: structuredClone(p.style),
        story: structuredClone(p.story),
        pages: [
          {
            id: "page",
            templateId: "grid-1",
            frames: [
              {
                id: "f",
                action: "Wait",
                composition: "Side view",
                characterIds: ["hero"],
                locationIds: [],
                texts: structuredClone(p.frames.f.texts),
              },
            ],
          },
        ],
        variantTextOverrides: [
          { frameId: "f", variantId: "v", textId: "t", text: "Original line" },
        ],
      };
      p.exchange.lastExported = script;
      p.exchange.scenarioId = script.scenarioId;
      p.styleLocked = true;
      p.revision++;
      await window.comics.saveProject(p);
      return asset.id;
    }, root);
    await page.getByRole("button", { name: "Главная", exact: true }).click();
    await page.getByRole("button", { name: "Продолжить", exact: true }).click();
    await enterWorkbench(page);
    await page
      .getByRole("button", { name: "Страница 1", exact: false })
      .first()
      .click();
    await page
      .getByRole("button", { name: "Кадр 1", exact: false })
      .first()
      .click();
    await page
      .getByRole("button", { name: "Запрос для ChatGPT", exact: true })
      .click();
    await expect(page.getByLabel("Режим генерации")).toHaveValue("fresh");
    await app.evaluate(({ dialog }, root) => {
      dialog.showOpenDialog = (async () => ({
        canceled: false,
        filePaths: [root],
      })) as typeof dialog.showOpenDialog;
    }, root);
    await page
      .getByRole("button", { name: "Сохранить с референсами", exact: true })
      .click();
    await expect(
      page.getByText("Пакет сохранён", { exact: true }),
    ).toBeVisible();
    const folder = (await readdir(root)).find((name) =>
      name.startsWith("request-"),
    )!;
    const refs = JSON.parse(
      await readFile(path.join(root, folder, "references.json"), "utf8"),
    );
    expect(refs).toEqual([
      expect.objectContaining({
        id: assetId,
        file: `refs/${assetId}.png`,
        role: "continuity",
      }),
    ]);
    expect(
      (await readFile(path.join(root, folder, refs[0].file))).length,
    ).toBeGreaterThan(0);
    await page.getByRole("button", { name: "Закрыть", exact: true }).click();

    await page.getByRole("button", { name: "≡ Сценарий", exact: true }).click();
    const characters = page.locator(".form-area section").filter({
      has: page.getByRole("heading", { name: "Персонажи", exact: true }),
    });
    await characters.locator("textarea").first().fill("Blue hair");
    await page.getByRole("button", { name: "▦ Редактор", exact: true }).click();
    await page
      .getByRole("button", { name: "Запрос для ChatGPT", exact: true })
      .click();
    await expect(
      page.getByRole("button", { name: "Копировать запрос", exact: true }),
    ).toBeDisabled();
    await expect(page.locator("textarea.prompt").first()).toHaveValue(
      "My manual panel prompt",
    );
    await page
      .getByRole("button", {
        name: "Использовать текущий текст с этими настройками",
        exact: true,
      })
      .click();
    await expect(
      page.getByRole("button", { name: "Копировать запрос", exact: true }),
    ).toBeEnabled();
    await page.getByRole("button", { name: "Закрыть", exact: true }).click();

    await page.getByText("Форма, размер и слои кадра", { exact: true }).click();
    await page
      .getByRole("spinbutton", { name: "Кадр: width", exact: true })
      .fill("600");
    await page
      .getByRole("button", { name: "Запрос для ChatGPT", exact: true })
      .click();
    await expect(
      page.getByRole("button", { name: "Копировать запрос", exact: true }),
    ).toBeDisabled();
    await page.getByRole("button", { name: "Закрыть", exact: true }).click();
    await expect
      .poll(async () => (await manifest()).frames.f.prompt.sourceRevision)
      .toBe(-1);

    const incoming = (await manifest()).exchange.lastExported!;
    incoming.variantTextOverrides[0].text = "Returned line";
    await page
      .getByRole("button", { name: "Импорт сценария", exact: true })
      .click();
    await page
      .getByRole("textbox", { name: "JSON сценария" })
      .fill(JSON.stringify(incoming));
    await page
      .getByRole("button", { name: "Проверить и посмотреть изменения" })
      .click();
    await page
      .getByRole("button", { name: "Применить изменения", exact: true })
      .click();
    await page
      .getByRole("button", { name: "Реплика 1:", exact: false })
      .click();
    await expect(
      page
        .getByRole("complementary", { name: "Настройки" })
        .locator("textarea"),
    ).toHaveValue("Returned line");
    await expect
      .poll(async () => (await manifest()).frames.f.texts[0].text)
      .toBe("Original line");

    await page.getByRole("button", { name: "＋ Кадр", exact: true }).click();
    await expect(
      page.getByText("Состав страницы изменился.", { exact: false }),
    ).toBeVisible();
    await expect
      .poll(async () => (await manifest()).pages[0].layoutNeedsAdaptation)
      .toBe(true);
    await page
      .getByRole("button", { name: "Разметка проверена", exact: true })
      .click();
    await expect
      .poll(async () => (await manifest()).pages[0].layoutNeedsAdaptation)
      .toBeUndefined();
    expect((await manifest()).pages[0].panelLayouts!.f.width).toBe(600);
    expect(errors).toEqual([]);
  } finally {
    await app.close();
    await rm(root, { recursive: true, force: true });
  }
});
