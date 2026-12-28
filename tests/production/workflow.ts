import { expect, type Page, type ElectronApplication } from "@playwright/test";
import { readFile, mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import type { Project, Asset } from "../../src/shared/model";
import { preparePrompt } from "../../src/features/prompts/promptHistory";
import { promptConfig } from "../../src/features/prompts/panelPromptContext";
import { addVariant } from "../../src/features/frames/variantCommands";
import { sourceDirectory } from "./fixture";
import { planExport } from "../../src/features/export/exportPlan";

async function importArt(
  app: ElectronApplication,
  page: Page,
  filename: string,
): Promise<Asset> {
  await app.evaluate(
    ({ dialog }, file) => {
      dialog.showOpenDialog = (async () => ({
        canceled: false,
        filePaths: [file],
      })) as typeof dialog.showOpenDialog;
    },
    path.join(sourceDirectory, "art", filename),
  );
  const asset = await page.evaluate(() => window.comics.importImage());
  if (!asset) throw Error(`Не импортирован ${filename}`);
  return asset;
}
function prepare(
  p: Project,
  id: string,
  text: string,
  mode: "initial" | "fresh" | "refine",
  source?: Asset,
): Project {
  const refs = source ? [source.id] : [];
  const settings = promptConfig(p, id, {
    mode,
    referenceIds: refs,
    references: source
      ? [
          {
            assetId: source.id,
            role: "continuity",
            priority: 60,
            instruction:
              "Character identity, clothing and ink texture only; use the requested action and framing.",
          },
        ]
      : [],
  });
  return preparePrompt(p, id, text, settings, true, text);
}
async function request(name: string) {
  return (
    await readFile(path.join(sourceDirectory, "prompts", name), "utf8")
  ).trimEnd();
}
export async function importProductionArt(
  app: ElectronApplication,
  page: Page,
  initial: Project,
): Promise<Project> {
  let p = initial;
  const base = await importArt(app, page, `${p.style.id}-shared.png`);
  if (p.style.id === "shadow-silhouette-wash") {
    p = prepare(p, "shared", await request("sent-shadow-v1.txt"), "initial");
    p = addVariant(
      p,
      "shared",
      await importArt(app, page, "shadow-silhouette-wash-shared-v1.png"),
    );
    p.frames.shared.variants[0].review = "rejected";
    p.frames.shared.variants[0].excludeFromReferences = true;
  }
  p = prepare(
    p,
    "shared",
    await request(
      p.style.id === "shadow-silhouette-wash"
        ? "sent-shadow-v2.txt"
        : `${p.style.id}-shared.txt`,
    ),
    p.style.id === "shadow-silhouette-wash" ? "fresh" : "initial",
  );
  p = addVariant(p, "shared", base);
  const caption = p.frames.shared.variants.at(-1)!.lettering[0];
  caption.clipToPanel = false;
  caption.rect = { x: 0.02, y: 1.04, width: 0.96, height: 0.18 };
  caption.style = {
    ...caption.style,
    fontSize: 26,
    align: "left",
    background: "transparent",
    borderWidth: 0,
  };
  if (p.style.id !== "ink-creatures") return p;
  p.frames.shared.variants[0].review = "approved";
  for (const id of ["profile", "reaction"]) {
    p = prepare(p, id, await request(`sent-${id}.txt`), "initial", base);
    p = addVariant(
      p,
      id,
      await importArt(app, page, `ink-creatures-${id}.png`),
    );
    p.frames[id].variants[0].review =
      id === "profile" ? "needs-refinement" : "approved";
  }
  p = prepare(
    p,
    "minimal",
    await request("sent-minimal-v1.txt"),
    "initial",
    base,
  );
  p = addVariant(
    p,
    "minimal",
    await importArt(app, page, "ink-creatures-minimal-v1.png"),
  );
  p.frames.minimal.variants[0].review = "rejected";
  p.frames.minimal.variants[0].excludeFromReferences = true;
  p = prepare(
    p,
    "minimal",
    await request("sent-minimal-v2.txt"),
    "fresh",
    base,
  );
  p = addVariant(
    p,
    "minimal",
    await importArt(app, page, "ink-creatures-minimal-v2.png"),
  );
  p.frames.minimal.variants[1].review = "approved";
  p = prepare(
    p,
    "correction",
    await request("ink-creatures-shared.txt"),
    "initial",
  );
  p = addVariant(p, "correction", base);
  const parent = p.frames.correction.activeVariantId;
  p = prepare(p, "correction", await request("sent-correction.txt"), "refine");
  p = addVariant(
    p,
    "correction",
    await importArt(app, page, "ink-creatures-correction.png"),
  );
  p.frames.correction.variants[1].review = "approved";
  expect(
    p.frames.correction.variants[1].generation!.prompt!.parentVariantId,
  ).toBe(parent);
  return p;
}
export async function exportProduction(
  app: ElectronApplication,
  page: Page,
  p: Project,
  destination: string,
  scope: "all" | "page" = "all",
  pageId?: string,
) {
  await mkdir(destination, { recursive: true });
  await app.evaluate(({ dialog }, folder) => {
    dialog.showOpenDialog = (async () => ({
      canceled: false,
      filePaths: [folder],
    })) as typeof dialog.showOpenDialog;
  }, destination);
  await page.getByRole("button", { name: "Экспорт PNG", exact: true }).click();
  const modal = page.locator(".modal");
  if (scope === "page")
    await modal.locator("select").first().selectOption("page");
  await modal
    .getByRole("checkbox", {
      name: "Заменить существующие файлы (иначе пропустить)",
      exact: true,
    })
    .check();
  await modal
    .getByRole("button", { name: "Экспортировать", exact: true })
    .click();
  const jobs = planExport(p, { scope, id: pageId, height: 1920, text: "both" });
  await expect(modal.getByRole("status")).toContainText(
    `Сохранено: ${jobs.length}`,
    { timeout: 60000 },
  );
  for (const job of jobs)
    expect(
      (await readFile(path.join(destination, job.filename)))
        .subarray(1, 4)
        .toString(),
    ).toBe("PNG");
  await page.getByRole("button", { name: "Закрыть", exact: true }).click();
  return jobs;
}
export async function saveResults(project: Project, root: string) {
  await writeFile(
    path.join(root, "production-result.json"),
    JSON.stringify(
      {
        style: project.style.id,
        version: project.style.profile!.version,
        originalReferences: "pending",
        frames: Object.values(project.frames).map((f) => ({
          id: f.id,
          variants: f.variants.length,
          active: f.activeVariantId,
          prepared: f.promptHistory?.length ?? 0,
        })),
      },
      null,
      2,
    ),
  );
}
