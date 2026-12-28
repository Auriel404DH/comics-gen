import { createHash } from "node:crypto";
import { expect, it } from "vitest";
import { createProject, makeFrame, makePage } from "../../shared/model";
import { layoutPage } from "./geometry";
import { suggestLayouts } from "./suggestLayouts";
import { partitionPanels } from "./partitionPanels";

const digest = (value: unknown) =>
  createHash("sha256").update(JSON.stringify(value)).digest("hex");

it("preserves template, generated and polygon geometry through refactoring", () => {
  const results: Record<string, string> = {};
  for (let n = 1; n <= 8; n++) {
    const project = createProject();
    const ids = Array.from({ length: n }, (_, i) => `f${i}`);
    const page = makePage("page", ids);
    project.pages = [page];
    ids.forEach((id, i) => {
      project.frames[id] = makeFrame({
        id,
        action: i === n - 1 ? "An enormous figure appears" : "A traveler waits",
        composition: ["Wide shot", "Close-up", "Low angle", "Medium shot"][
          i % 4
        ],
        characterIds: [],
        locationIds: [i < 3 ? "forest" : "city"],
        texts:
          i % 3 === 2
            ? [
                {
                  id: `t${i}`,
                  kind: "dialogue",
                  text: "A long discussion ".repeat(15),
                },
              ]
            : [],
      });
    });
    for (const template of [
      "grid",
      "cinema",
      "inset",
      "focus",
      "hero",
      "custom",
    ]) {
      page.templateId = `${template}-${n}`;
      if (template === "custom") page.templateId = "custom";
      results[`${template}/${n}`] = digest([...layoutPage(page)]);
    }
    for (const seed of [0, 3, 8]) {
      results[`suggest/${n}/${seed}`] = digest(
        suggestLayouts(project, "page", seed),
      );
      results[`quiet/${n}/${seed}`] = digest(
        suggestLayouts(project, "page", seed, false),
      );
      results[`partition/${n}/${seed}`] = digest(
        partitionPanels(
          ids.map((_, i) => ({
            weight: 1 + i * 0.12,
            aspect: i % 2 ? 1.2 : 1.9,
          })),
          { x: 32, y: 32, width: 1016, height: 1856 },
          20,
          seed,
        ),
      );
    }
    page.margin = 120;
    page.gutter = 80;
    results[`spacious/${n}`] = digest(suggestLayouts(project, "page", 5));
  }
  // Recorded before extraction: even seeded candidate order and floating point
  // geometry must stay unchanged, alongside the explicit validity tests.
  // Stage D intentionally refreshes candidate hashes for narrative scoring and
  // validation. Template and partition hashes still protect legacy geometry.
  expect(results).toMatchSnapshot();
});
