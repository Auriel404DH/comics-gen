import { expect, it } from "vitest";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { tmpdir } from "node:os";
import { defaultStyle } from "../../shared/model";
import { ProjectRepository } from "./projectRepository";
it("opens v1 without writing and preserves the exact original on the first v2 save", async () => {
  const root = await mkdtemp(path.join(tmpdir(), "comic-migrate-"));
  try {
    const raw = {
      schemaVersion: 1,
      id: "legacy",
      revision: 3,
      style: defaultStyle(),
      styleLocked: true,
      story: {
        title: "Old story",
        idea: "A light",
        plot: "A light in snow",
        setting: "Forest",
        details: "",
        characters: [],
        locations: [],
      },
      pages: [
        { id: "page-1", frameIds: ["frame-1"] },
        { id: "empty", frameIds: [] },
      ],
      frames: {
        "frame-1": {
          id: "frame-1",
          action: "Snow falls",
          composition: "High angle",
          characterIds: [],
          locationIds: [],
          texts: [],
          variants: [
            { assetId: "old-image", lettering: [{ text: "Keep me" }] },
          ],
          loop: { motion: "old settings" },
        },
      },
      assets: {
        "old-image": {
          id: "old-image",
          path: "assets/old.png",
          mime: "image/png",
          width: 100,
          height: 100,
        },
      },
      exchange: { scenarioId: "story-legacy" },
    };
    const original = JSON.stringify(raw, null, 2);
    await writeFile(path.join(root, "manifest.json"), original);
    const repo = new ProjectRepository(),
      p = await repo.load(root);
    expect(await readFile(path.join(root, "manifest.json"), "utf8")).toBe(
      original,
    );
    expect(p.script!.scenarioId).toBe("story-legacy");
    expect(p.pages).toHaveLength(1);
    expect(p.pages[0].versions).toEqual([]);
    expect(p.assets["old-image"].path).toBe("assets/old.png");
    p.revision++;
    await repo.save(root, p);
    expect(await readFile(path.join(root, "manifest.v1.json"), "utf8")).toBe(
      original,
    );
    expect((await repo.load(root)).schemaVersion).toBe(2);
    p.revision++;
    await repo.save(root, p);
    expect(await readFile(path.join(root, "manifest.v1.json"), "utf8")).toBe(
      original,
    );
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
